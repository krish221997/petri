// Sealing for the One sign-in tokens, the way Scout does it (server/src/default-connect.ts):
// AES-256-GCM, the user id inside the payload and as additional data, so a row moved to another
// user does not open. The key never sits next to the tokens: the macOS Keychain (service
// `petri.tokens`), else data/seal.key (0600). Made once, read back, never replaced.
import { spawnSync } from "node:child_process";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { DATA } from "./env.mjs";

const SERVICE = "petri.tokens";
const ACCOUNT = "seal-key";
const FILE = DATA + "seal.key";
const PREFIX = "v1.";
let cached = null;
export let keyWhere = "none";

const parse = (t) => { const b = Buffer.from(String(t).trim(), "base64"); return b.length === 32 ? b : null; };
const keychain = process.platform === "darwin" && existsSync("/usr/bin/security") && process.env.PETRI_SECRETS !== "file";

function readKey() {
  if (keychain) {
    const r = spawnSync("/usr/bin/security", ["find-generic-password", "-s", SERVICE, "-a", ACCOUNT, "-w"], { encoding: "utf8" });
    if (r.status === 0) { const k = parse(r.stdout); if (k) { keyWhere = "keychain"; return k; } throw new Error("Petri could not read its seal key in the Keychain."); }
    if (r.status !== 44) throw new Error("Petri could not read the macOS Keychain. Allow it, then sign in again.");
  }
  if (existsSync(FILE)) { const k = parse(readFileSync(FILE, "utf8")); if (k) { keyWhere = "file"; return k; } throw new Error("data/seal.key is damaged."); }
  return null;
}

export function sealKey() {
  if (cached) return cached;
  cached = readKey();
  if (cached) return cached;
  const key = randomBytes(32);
  if (keychain) {
    // on stdin, never on a command line another process could read
    spawnSync("/usr/bin/security", ["-i"], { input: `add-generic-password -s "${SERVICE}" -a "${ACCOUNT}" -l "Petri: sign-in seal key" -w "${key.toString("base64")}"\n` });
  } else {
    writeFileSync(FILE, key.toString("base64") + "\n", { mode: 0o600, flag: "wx" });
  }
  cached = readKey();
  if (!cached) throw new Error("Petri could not keep the key that seals sign-ins.");
  return cached;
}

export function seal(userId, tokens) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", sealKey(), iv);
  c.setAAD(Buffer.from(userId));
  const body = JSON.stringify({ u: userId, a: tokens.accessToken, r: tokens.refreshToken, e: tokens.expiresAt });
  const ct = Buffer.concat([c.update(body, "utf8"), c.final()]);
  return PREFIX + Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64");
}

export function unseal(userId, sealed) {
  if (!sealed?.startsWith(PREFIX)) return null;
  try {
    const raw = Buffer.from(sealed.slice(PREFIX.length), "base64");
    const d = createDecipheriv("aes-256-gcm", sealKey(), raw.subarray(0, 12));
    d.setAAD(Buffer.from(userId));
    d.setAuthTag(raw.subarray(12, 28));
    const b = JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8"));
    return b.u === userId ? { accessToken: b.a, refreshToken: b.r, expiresAt: b.e } : null;
  } catch { return null; }
}

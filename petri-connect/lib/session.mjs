// Petri has no accounts of its own: each browser gets a signed id in an HttpOnly cookie, and
// that id is the user One Connect stores tokens for. The signing key lives in data/session.key (0600).
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { DATA } from "./env.mjs";

const KEY_FILE = DATA + "session.key";
if (!existsSync(KEY_FILE)) writeFileSync(KEY_FILE, randomBytes(32).toString("base64"), { mode: 0o600 });
const KEY = Buffer.from(readFileSync(KEY_FILE, "utf8").trim(), "base64");
const NAME = "petri_uid";
const mac = (id) => createHmac("sha256", KEY).update(id).digest("base64url").slice(0, 27);

export function userOf(req) {
  const raw = (req.headers.cookie ?? "").split(/;\s*/).find((c) => c.startsWith(NAME + "="))?.slice(NAME.length + 1);
  if (!raw) return null;
  const [id, sig] = raw.split(".");
  if (!id || !sig) return null;
  const want = Buffer.from(mac(id));
  const got = Buffer.from(sig);
  return got.length === want.length && timingSafeEqual(got, want) ? id : null;
}

/** The browser's id, made (and set on the response) when it has none yet. */
export function ensureUser(req, res) {
  const have = userOf(req);
  if (have) return have;
  const id = "usr_" + randomBytes(9).toString("base64url");
  res.appendHeader("Set-Cookie", `${NAME}=${id}.${mac(id)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`);
  return id;
}

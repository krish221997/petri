// Small JSON files under data/. Writes are atomic (temp file + rename); secret files are 0600.
import { appendFileSync, chmodSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { DATA } from "./env.mjs";

export const ensureDir = (d) => mkdirSync(d, { recursive: true, mode: 0o700 });
ensureDir(DATA);

export function readJson(file, fallback) {
  try { return JSON.parse(readFileSync(file, "utf8")); } catch { return fallback; }
}

export function writeJson(file, value, { secret = false } = {}) {
  ensureDir(dirname(file));
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, JSON.stringify(value, null, 1), { mode: secret ? 0o600 : 0o644 });
  renameSync(tmp, file);
  if (secret) chmodSync(file, 0o600);
}

export function appendLine(file, value) {
  ensureDir(dirname(file));
  appendFileSync(file, JSON.stringify(value) + "\n", { mode: 0o600 });
}

/** A file-system-safe name for a user id or a host. */
export const safe = (s) => String(s).toLowerCase().replace(/[^a-z0-9._-]/g, "_").slice(0, 80);

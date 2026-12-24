// Where Petri's server keeps things, and its settings. Secrets are read from ./.env (0600) and never logged.
import { existsSync, readFileSync } from "node:fs";

/** The Petri folder: app/, server/, video/, data/ and .env all live here. */
export const ROOT = new URL("../../", import.meta.url).pathname;
export const DATA = ROOT + "data/";
for (const line of (existsSync(ROOT + ".env") ? readFileSync(ROOT + ".env", "utf8") : "").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}
/** The app's pages (a Vite + React folder), served on this same port. */
export const APP = ROOT + "app/";
export const PORT = Number(process.env.PETRI_PORT || 3000);
/** Petri's rules for "went viral": a reel this many times its creator's usual, inside this window. */
export const RULES = { over: 5, windowDays: 90 };

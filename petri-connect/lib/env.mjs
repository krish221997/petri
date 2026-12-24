// Where Petri's server keeps things, and its settings. Secrets are read from ./.env (0600) and never logged.
import { existsSync, readFileSync } from "node:fs";

export const ROOT = new URL("..", import.meta.url).pathname;
export const DATA = ROOT + "data/";
for (const line of (existsSync(ROOT + ".env") ? readFileSync(ROOT + ".env", "utf8") : "").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}
/** The app's pages (a Vite + React folder), served on this same port. */
export const APP = process.env.PETRI_APP_DIR || new URL("../../petri/", import.meta.url).pathname;
export const PORT = Number(process.env.PETRI_PORT || 3000);
/** One Connect SDK build; defaults to a sibling checkout of withoneai/connect next to this repo. */
export const SDK = process.env.PETRI_CONNECT_SDK || new URL("../../../connect/dist", import.meta.url).pathname;
/** Petri's rules for "went viral": a reel this many times its creator's usual, inside this window. */
export const RULES = { over: 5, windowDays: 90 };

// Firecrawl on a key from ./.env (FIRECRAWL_API_KEY), for while a person's One connection to Firecrawl
// can't be made. Used only when they have no Firecrawl connection of their own. The key stays on this
// server; every call is logged like any other, so the activity page still lists it.
import { log } from "./one.mjs";

const API = "https://api.firecrawl.dev";
const PATHS = { "site.map": "/v2/map", "site.scrape": "/v2/scrape" };
const TITLES = { "site.map": "Map a website (Petri's Firecrawl key)", "site.scrape": "Scrape a page (Petri's Firecrawl key)" };

export const keyReady = () => !!process.env.FIRECRAWL_API_KEY;

/** One Firecrawl call on the key. Returns what the grant path returns: the payload, or throws. */
export async function onKey(uid, needId, body) {
  const path = PATHS[needId];
  if (!path || !keyReady()) throw Object.assign(new Error("No Firecrawl key on this server."), { code: "not_connected", platform: "firecrawl" });
  const t0 = Date.now();
  let r;
  try {
    const res = await fetch(API + path, {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(150_000),
    });
    const data = await res.json().catch(() => null);
    const ok = res.ok && data?.success !== false;
    r = { ok, status: res.status, data, error: ok ? null : `Firecrawl answered ${res.status}: ${String(data?.error ?? data?.message ?? "").slice(0, 200)}` };
  } catch (e) {
    r = { ok: false, status: 0, data: null, error: e?.name === "TimeoutError" ? "Firecrawl did not answer in 150 seconds" : e?.message ?? String(e) };
  }
  log(uid, needId, { title: TITLES[needId], method: "POST", path }, r, Date.now() - t0);
  if (!r.ok) throw new Error(r.error);
  return r.data?.data ?? r.data;
}

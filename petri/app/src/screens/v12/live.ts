// Petri v12, live: loads the person's own data from Petri's server into kit's `D`, polls while a read,
// a search or a make job runs, and wraps the server's actions. On Paper boards (paths under /v12)
// nothing loads and every action resolves without calling the server, so boards keep the snapshot.
import { useEffect } from "react";
import { D, PROTO, setD } from "./kit";

export class ApiError extends Error { code: string | null = null; platform: string | null = null; status = 0; }
export async function api<T = any>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const r = await fetch(path, { method: init.method ?? (init.body !== undefined ? "POST" : "GET"), credentials: "include", headers: init.body !== undefined ? { "content-type": "application/json" } : undefined, body: init.body !== undefined ? JSON.stringify(init.body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new ApiError(j.error || `Petri's server answered ${r.status}`); e.code = j.code ?? null; e.platform = j.platform ?? null; e.status = r.status; throw e; }
  return j as T;
}
/** One's sign-in and consent, coming back to `back`. */
export const authorizeUrl = (back = location.pathname + location.search) => `/api/one/authorize?one_return_to=${encodeURIComponent(back)}`;
const hq = (host?: string | null) => (host ?? D.host ? `?host=${encodeURIComponent(host ?? D.host)}` : "");

// ---- the site view --------------------------------------------------------------------------------
let viewTimer: ReturnType<typeof setTimeout> | undefined;
let wantAt: string | null = null;
/** Load the site (the person's chosen one unless named), and keep polling while a read or search runs. */
export async function loadView(opts: { host?: string | null; at?: string | null } = {}) {
  if (PROTO) return D;
  clearTimeout(viewTimer);
  if (opts.at !== undefined) wantAt = opts.at;
  const q = new URLSearchParams();
  const host = opts.host ?? (D.live ? D.host : null);
  if (host) q.set("host", host);
  if (wantAt) q.set("at", wantAt);
  try {
    const v = await api(`/api/view${q.toString() ? "?" + q : ""}`);
    const sameMake = D.live && D.make?.id;
    setD({ ...v, finds: v.finds ?? { breakout: [], counts: { breakout: 0 } }, make: sameMake ? D.make : null, breakdown: sameMake ? D.breakdown : null, bdThumbs: sameMake ? D.bdThumbs : [], loaded: true, error: null });
    if (v.status?.read === "running" || v.status?.search === "running") viewTimer = setTimeout(() => loadView(), 1500);
  } catch (e) { setD({ loaded: true, error: (e as Error).message }); }
  return D;
}

/** Who is signed in and which apps their grant reaches (the rail's "Your apps"). Slower, so loaded once. */
export async function loadMe() {
  if (PROTO) return;
  try { setD({ me: await api("/api/me") }); } catch { /* the rail shows nothing */ }
}

let booted = false;
/** Call once at the top of every live page: first load, and a refresh when the tab comes back. */
export function useLive() {
  useEffect(() => {
    if (PROTO) return;
    if (!booted) { booted = true; loadView(); loadMe(); }
    const back = () => loadView();
    window.addEventListener("focus", back);
    return () => window.removeEventListener("focus", back);
  }, []);
}

// ---- one make -------------------------------------------------------------------------------------
let makeTimer: ReturnType<typeof setTimeout> | undefined;
export async function loadMake(id: string) {
  if (PROTO) return D;
  clearTimeout(makeTimer);
  const v = await api(`/api/view/make/${encodeURIComponent(id)}`);
  setD(v);
  const running = Object.values(v.make?.jobs ?? {}).some((j: any) => j?.status === "running");
  if (running) makeTimer = setTimeout(() => loadMake(id), 1500);
  return D;
}

// ---- actions (each refreshes the view after) --------------------------------------------------------
const proto = <T,>(v: T) => Promise.resolve(v);

/** The rail and every page show a site the moment it is read or chosen, before the server answers
 *  (another site's finds never show under the new name). */
const EMPTY_FINDS = { breakout: [], counts: { breakout: 0 } };
function showSite(host: string, patch: any = {}) {
  if (host === D.host) { setD(patch); return; }
  setD({ host, at: null, scan: null, brief: null, search: null, videos: [], creators: [], finds: EMPTY_FINDS, status: { read: "none", reading: null, search: "none", searchJob: null }, ...patch });
}
/** The last read this tab started, so the Read page can say why it failed (a failed read leaves the view). */
export let lastRead: { id: string; host: string } | null = null;
/** Read a site (cached unless fresh). Signed out: One's sign-in first, coming back to /read. */
export async function readSite(raw: string, { fresh = false } = {}) {
  if (PROTO) return proto(null);
  const host = raw.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
  if (!D.signedIn) { await api("/api/me/site", { body: { host } }).catch(() => {}); location.assign(authorizeUrl(`/read?url=${encodeURIComponent(host)}`)); return null; }
  const prev = D.host;
  const known = !fresh && (D.sites ?? []).some((s: any) => s.host === host && s.pages > 0);
  showSite(host, known ? {} : { status: { read: "running", reading: { host, status: "mapping", pages: [], map: null }, search: host === prev ? D.status?.search ?? "none" : "none", searchJob: null } });
  try {
    const j = await api(`/api/scan/start?url=${encodeURIComponent(raw)}${fresh ? "&fresh=1" : ""}`);
    lastRead = { id: j.id, host };
    await loadView({ host, at: null });
    return j;
  } catch (e) { await loadView({ host: prev, at: null }); throw e; }
}
/** Switch to another site, and optionally one of its earlier searches. */
export async function chooseSite(host: string, at: string | null = null) {
  if (PROTO) return proto(null);
  showSite(host);
  await api("/api/me/site", { body: { host } });
  return loadView({ host, at });
}
/** Save the brief (topics, phrases, hashtags, markets...). Pass the whole brief with your changes. */
export async function saveBrief(brief: any) {
  if (PROTO) return proto(brief);
  const b = await api(`/api/brief${hq()}`, { method: "PUT", body: brief });
  await loadView();
  return b;
}
/** Phrases and hashtags for a topic the person typed: { name } -> { phrases, hashtags }. */
export const suggestTopic = (body: { name: string; feature?: string | null }) => (PROTO ? proto({ phrases: [], hashtags: [] }) : api(`/api/brief/suggest${hq()}`, { body }));
export const quoteSearch = (plan: any) => (PROTO ? proto(null) : api(`/api/space/quote${hq()}`, { body: plan }));
export async function startSearch(plan: any) {
  if (PROTO) return proto(null);
  setD({ status: { ...D.status, search: "running", searchJob: null } });
  try { await api(`/api/space/start${hq()}`, { body: plan }); } catch (e) { await loadView(); throw e; }
  return loadView({ at: null });
}
export async function stopSearch() { if (PROTO) return proto(null); await api(`/api/space/stop${hq()}`, { body: {} }); return loadView(); }
export const quoteMore = (body: any) => (PROTO ? proto(null) : api(`/api/space/more/quote${hq()}`, { body }));
export async function searchMore(body: any) { if (PROTO) return proto(null); await api(`/api/space/more${hq()}`, { body }); return loadView({ at: null }); }

/** Make yours: every call returns the server's answer; the page then calls loadMake(id). */
export const make = {
  start: (id: string) => (PROTO ? proto(null) : api(`/api/make/${encodeURIComponent(id)}/breakdown${hq()}`, { body: {} })),
  draftIdea: (id: string) => (PROTO ? proto(null) : api(`/api/make/${encodeURIComponent(id)}/idea${hq()}`, { body: {} })),
  saveIdea: (id: string, idea: any) => (PROTO ? proto(null) : api(`/api/make/${encodeURIComponent(id)}/idea${hq()}`, { method: "PUT", body: idea })),
  writeScript: (id: string) => (PROTO ? proto(null) : api(`/api/make/${encodeURIComponent(id)}/script${hq()}`, { body: {} })),
  saveScript: (id: string, beats: any[]) => (PROTO ? proto(null) : api(`/api/make/${encodeURIComponent(id)}/script${hq()}`, { method: "PUT", body: { beats } })),
  voices: () => (PROTO ? proto({ voices: [] }) : api("/api/make/voices")),
  sample: (id: string, voiceId: string, name: string) => (PROTO ? proto(null) : api(`/api/make/${encodeURIComponent(id)}/voice/hook`, { body: { voiceId, name } })),
  voice: (id: string, voiceId: string, name: string) => (PROTO ? proto(null) : api(`/api/make/${encodeURIComponent(id)}/voice`, { body: { voiceId, name } })),
  board: (id: string, route?: string) => (PROTO ? proto(null) : api(`/api/make/${encodeURIComponent(id)}/board${hq()}`, { body: { route } })),
  render: (id: string) => (PROTO ? proto(null) : api(`/api/make/${encodeURIComponent(id)}/render`, { body: {} })),
  change: (id: string, text: string) => (PROTO ? proto(null) : api(`/api/make/${encodeURIComponent(id)}/change`, { body: { text } })),
  how: (id: string, route: string) => (PROTO ? proto(null) : api(`/api/make/${encodeURIComponent(id)}/how`, { method: "PUT", body: { route } })),
  open: (id: string) => (PROTO ? proto(null) : api(`/api/make/${encodeURIComponent(id)}/open`, { body: {} })),
};

/** Creators: a work email (Hunter, priced), a note, a Gmail draft (never sent). */
export const creators = {
  email: (key: string) => (PROTO ? proto(null) : api(`/api/creators/${encodeURIComponent(key)}/email${hq()}`, { body: {} })),
  note: (key: string) => (PROTO ? proto(null) : api(`/api/creators/${encodeURIComponent(key)}/note${hq()}`, { body: {} })),
  draft: (key: string, body: any) => (PROTO ? proto(null) : api(`/api/creators/${encodeURIComponent(key)}/draft${hq()}`, { body })),
  outreach: () => (PROTO ? proto({ outreach: [] }) : api("/api/outreach")),
};

/** Results: links (Dub) and posts it watches. */
export const resultsApi = {
  get: () => (PROTO ? proto(null) : api(`/api/results${hq()}`)),
  link: (body: any) => (PROTO ? proto(null) : api(`/api/results/link${hq()}`, { body })),
  post: (url: string) => (PROTO ? proto(null) : api(`/api/results/post${hq()}`, { body: { url } })),
};

// Petri's live data. One store holds who this browser is on Petri's server (signed in with One or
// not, which apps their grant reaches, which site they read) and their space (the videos found on
// their own apps). Screens read the space through the live bindings below; until the person's own
// space is ready they show what is happening instead, never sample numbers.
import { useEffect, useSyncExternalStore } from "react";
import bundled from "../../lib/feed.json";
import { FORMAT_NAME, type Creator, type FVideo } from "../../components/shell";
import { LOGO } from "../../components/kit";

export type Video = FVideo & { sells?: boolean; transcript?: string | null };
export type Kind = { id: string; name: string; what?: string; n: number; views: number; ids?: string[] };
export type SpaceStats = { checked: number; window: number; over?: number; since: string; medianViews: number; medianCpk: number | null; medianSpk: number | null; medianSecs: number; commentCta: number; viral: number; sells?: number; creators?: number; sortedBy?: string; filtered: { handle: string; views: number; why: string }[] };
export type SpaceData = {
  host?: string; site?: string; builtAt?: string; terms?: { hashtags: string[]; phrases: string[]; topic: string; off: string; by: string };
  apps?: Record<string, { status: string; found: number; creators: number; error: string | null }>;
  videos: Video[]; creators: Record<string, Creator & { platform?: string; emailScore?: number | null }>; formats: Kind[]; space: SpaceStats;
};
export type Step = { id: string; label: string; status: "waiting" | "running" | "done" | "failed" | "skipped"; detail: string | null; n: number | null };
export type Job = { id: string; status: "running" | "done" | "failed"; error: string | null; steps: Step[]; ms: number };
export type Me = {
  signedIn: boolean; ended: string | null; error: string | null; ai: boolean; site: string | null; space: string;
  /** How the site gets read: their Firecrawl connection, the server's key, or not yet. */
  read?: "grant" | "key" | null;
  connections: { platform: string; title: string; account: string | null; access: string }[]; needs: Record<string, boolean>;
};
type SpaceState = { status: "loading" | "none" | "running" | "ready" | "failed"; job: Job | null; data: SpaceData | null };
type State = { me: Me | null; meError: string | null; space: SpaceState };

/** Every app Petri can use, what for, and the step it belongs to. */
export const APPS: { platform: string; logo: string; title: string; role: string; step: string; optional?: boolean }[] = [
  { platform: "firecrawl", logo: "firecrawl", title: "Firecrawl", role: "Reads your site", step: "Learn" },
  { platform: "apify", logo: "apify", title: "Apify", role: "Finds Instagram and TikTok videos", step: "Find" },
  { platform: "youtube-data", logo: "youtube", title: "YouTube", role: "Finds YouTube Shorts", step: "Find" },
  { platform: "x", logo: "x", title: "X", role: "Finds videos on X", step: "Find", optional: true },
  { platform: "hunter", logo: "hunter", title: "Hunter", role: "Finds creators' work emails", step: "Reach" },
  { platform: "gmail", logo: "gmail", title: "Gmail", role: "Saves drafts, never sends", step: "Reach" },
  { platform: "elevenlabs", logo: "elevenlabs", title: "ElevenLabs", role: "Hears videos, reads your script", step: "Make" },
  { platform: "higgsfield-ai", logo: "higgsfield", title: "Higgsfield", role: "Makes your clips", step: "Make" },
  { platform: "dub", logo: "dub", title: "Dub", role: "Counts clicks on your link", step: "Results" },
  { platform: "posthog", logo: "posthog", title: "PostHog", role: "Counts visits and sign-ups", step: "Results", optional: true },
];
export const appLogo = (platform: string) => LOGO[APPS.find((a) => a.platform === platform)?.logo ?? platform];

// ---- the server -----------------------------------------------------------------------
export class ApiError extends Error { code: string | null = null; platform: string | null = null; status = 0; }
export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const r = await fetch(path, { method: init.method ?? (init.body ? "POST" : "GET"), credentials: "include", headers: init.body ? { "content-type": "application/json" } : undefined, body: init.body ? JSON.stringify(init.body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new ApiError(j.error || `Petri's server answered ${r.status}`); e.code = j.code ?? null; e.platform = j.platform ?? null; e.status = r.status; throw e; }
  return j as T;
}
/** A path in the app. The design prototype (port 5830, for Paper boards) mounts the same screens under /v8. */
export const u = (p: string) => (location.pathname.startsWith("/v8") ? (p === "/" ? "/v8" : `/v8${p}`) : p);
/** One's sign-in and consent, coming back to `back` (this page unless named). */
export const authorizeUrl = (back = location.pathname + location.search) => `/api/one/authorize?one_return_to=${encodeURIComponent(back)}`;

// ---- the store ----------------------------------------------------------------------------
let state: State = { me: null, meError: null, space: { status: "loading", job: null, data: null } };
const subs = new Set<() => void>();
function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  // boards drawn for review (?still) keep the sample, so a redraw matches the last one
  // the server now sends the newer space shape; this page only reads the shape it was built for
  if (patch.space?.data?.space && !new URLSearchParams(location.search).has("still")) applySpace(patch.space.data);
  subs.forEach((f) => f());
}
let poll: ReturnType<typeof setTimeout> | undefined;
export async function loadSpace(host: string) {
  clearTimeout(poll);
  try {
    const s = await api<SpaceState>(`/api/space?host=${encodeURIComponent(host)}`);
    set({ space: s });
    if (s.status === "running") poll = setTimeout(() => loadSpace(host), 1500);
  } catch (e) { set({ space: { status: "failed", job: null, data: null } }); console.warn(e); }
}
export async function loadMe() {
  try {
    const me = await api<Me>("/api/me");
    set({ me, meError: null });
    if (me.site) await loadSpace(me.site);
    else set({ space: { status: "none", job: null, data: null } });
  } catch (e) { set({ meError: (e as Error).message, space: { status: "none", job: null, data: null } }); }
}
export async function startSpace() {
  const host = state.me?.site;
  if (!host) return;
  const s = await api<SpaceState>(`/api/space/start?host=${encodeURIComponent(host)}`, { method: "POST" });
  set({ space: s });
  if (s.status === "running") poll = setTimeout(() => loadSpace(host), 1500);
}
export async function chooseSite(host: string) { await api("/api/me/site", { body: { host } }); await loadMe(); }

let booted = false;
export function useLive() {
  useEffect(() => {
    if (!booted) { booted = true; loadMe(); }
    const back = () => loadMe();
    window.addEventListener("focus", back);
    return () => window.removeEventListener("focus", back);
  }, []);
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state);
}
export const liveNow = () => state;

// ---- the space, as the screens read it (live bindings) ----------------------------------------
const SAMPLE = bundled as unknown as SpaceData;
for (const v of SAMPLE.videos) v.sells = v.format === "connect";
for (const f of SAMPLE.formats) f.name = FORMAT_NAME[f.id];
const SAMPLE_ROTATION = ["Dg8vemVyLvN", "DerFZ3CuwUH", "DdrK2xeJY15", "DeR9G-JNf-8", "DeMoUFfOMdR", "DfSrDF-Riau"];

export let DATA: SpaceData = SAMPLE;
/** Every breakout, most past its creator's usual first. */
export let ALL: Video[] = [];
/** The feed: the three most about what the person sells first, then the rest by how far past usual. */
export let FEED: Video[] = [];
/** The videos the landing phone plays, in order, each with a playable file when there is one. */
export let ROTATION: Video[] = [];
export let KINDS: Kind[] = [];
export let IS_SAMPLE = true;

export function applySpace(d: SpaceData, sample = false) {
  DATA = d;
  IS_SAMPLE = sample;
  ALL = [...d.videos].sort((a, b) => (b.over ?? 0) - (a.over ?? 0));
  const first = ALL.filter((v) => v.sells).slice(0, 3);
  FEED = [...first, ...ALL.filter((v) => !first.includes(v))];
  ROTATION = sample
    ? SAMPLE_ROTATION.map((id) => d.videos.find((v) => v.id === id)!).filter(Boolean)
    : [...new Set([...ALL.filter((v) => v.video && v.sells), ...ALL.filter((v) => v.video), ...ALL])].slice(0, 6);
  KINDS = d.formats.map((f) => ({ ...f, name: f.name ?? FORMAT_NAME[f.id] ?? f.id })).sort((a, b) => b.views - a.views);
}
applySpace(SAMPLE, true);

export const V = (id: string) => DATA.videos.find((v) => v.id === id);
export const byH = (h: string) => DATA.videos.filter((v) => v.handle === h);
export const creatorOf = (h: string) => DATA.creators[h] ?? ({} as Partial<Creator>);
export const kindName = (id: string) => KINDS.find((k) => k.id === id)?.name ?? FORMAT_NAME[id] ?? id;
export const TOTAL = () => DATA.videos.reduce((a, v) => a + v.views, 0);
export const useSample = () => applySpace(SAMPLE, true);

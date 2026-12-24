// Petri's live data for the v9 screens: who this browser is (from the v8 store: sign-in, grant,
// site), the brief, the space and the read. Every screen reads only what the server sends; nothing
// here is sample data.
import { useEffect, useState, useSyncExternalStore } from "react";
import { api } from "../screens/v8/live";

export { api, authorizeUrl, useLive, loadMe, APPS } from "../screens/v8/live";

export type Box = { x: number; y: number; w: number; h: number; text: string } | null;
export type ScanPage = { url: string; path: string; title?: string; status: string; screenshot?: string; probe?: { h1: Box; sub: Box; cta: Box; vw: number }; headings?: string[]; description?: string; error?: string };
export type Feature = { name: string; what: string; from: string[]; on: boolean; star: boolean };
export type Market = { code: string; name: string; price: string; from: string | null; on: boolean };
/** What Petri searches for: phrases go to YouTube and TikTok, hashtags to Instagram. `yours`: the person made it. */
export type Topic = { id: string; name: string; from: string[]; feature: string | null; star: boolean; yours: boolean; phrases: string[]; hashtags: string[]; suggest?: { phrases: string[]; hashtags: string[] } };
export type Brief = {
  offer: string; offerFrom: string[]; features: Feature[]; audience: string[]; markets: Market[]; rivals: { name: string; from: string | null }[];
  leaveOut: string[]; phrases: { feature: string; items: string[] }[]; hashtags: string[]; language: string; rivalVideos: boolean; by?: string; edited?: boolean;
  /** v10: topics (phrases and hashtags per topic) and a 2–3 word kind ("Budgeting app"). Older servers send neither. */
  topics?: Topic[]; kind?: string | null; savedAt?: string | null;
};
export type Scan = {
  id: string; url: string; host: string; status: "mapping" | "reading" | "understanding" | "done" | "failed"; error?: string; cached?: boolean; startedAt: number; finishedAt?: number;
  map: { total: number; links: number; groups: { name: string; seg: string; n: number; skip: boolean; read: number }[] } | null;
  pages: ScanPage[]; brief?: Brief; briefError?: string;
};
export type Fit = { person: "face" | "hands" | "none" | null; screen?: boolean; text?: boolean; stock?: boolean; money?: boolean; aiSigns?: string[]; what?: string; from: string; route: "film" | "ask" | "ai" | "half"; sure: boolean; why: string;
  /** Is the screen split in two, what is in each half, which half looks AI-made (fits saved before this lack it). */
  split?: { on: boolean; top: string; bottom: string; aiHalf: "top" | "bottom" | null; personHalf?: "top" | "bottom" | null } };
export type Video = {
  id: string; code: string; platform: string; key: string; handle: string; name: string; title: string; caption: string; views: number; likes: number | null; comments: number | null; shares: number | null;
  lr: number | null; posted: string | null; secs: number | null; poster: string | null; url: string; video: string | null; usual: number; over: number; others: number;
  status: "breakout" | "check"; flag: string | null; ai: string | null; paid: boolean; lang: string | null; place: string | null; format: string | null; hook: string | null; sells: boolean; fit: Fit | null;
};
export type Creator = {
  key: string; platform: string; handle: string; name: string; pic: string | null; followers: number | null; country: string | null; profile: string | null; url: string | null; bio: string;
  email: string | null; emailFrom: string | null; usual: number; n: number; p30: number; hist: number[]; best: string; over: number; status: "breakout" | "check" | "normal"; flag: string | null; lr: number | null; views: number;
};
export type Find = "breakout" | "steady" | "rising" | "mostViewed";
export type Size = "small" | "growing" | "established" | "big";
/** `language` and `followers` stay for older readers: the first language, and the range the sizes cover. */
export type Plan = { apps: string[]; markets: string[]; language: string; windowDays: number; videos: number; creators: number; followers: [number, number | null]; capUsd: number; languages?: string[]; finds?: Find[]; sizes?: Size[] };
export type Quote = { per: Record<string, { videos: number; creators: number; usd: number; searches: number | null }>; usd: number; minutes: number; depths?: Record<"quick" | "standard" | "deep" | "min", number> };
export type Lane = { status: string; detail: string | null; found: number; onTopic: number; measured: number; toMeasure: number; breakouts: number; usd: number; runs: number; error: string | null };
export type Progress = {
  plan: Plan; quote: Quote; phase: string; phaseDetail?: string; spent: number; startedAt: number;
  counts: { found: number; onTopic: number; dropped: number; measured: number; toMeasure: number; breakouts: number; checks: number };
  lanes: Record<string, Lane>; log: { at: number; text: string }[]; first: { id: string; code: string; platform: string; name: string; views: number; over: number; usual: number; poster: string | null }[];
};
export type Space = {
  host: string; site: string; builtAt: string; plan: Plan; quote: Quote; spent: number; stopped: boolean; rule: { over: number; usual: number; liked: number; comments: number; history: number };
  terms: { phrases: string[]; hashtags: string[]; rivals: string[]; markets: string[] };
  apps: Record<string, { status: string; found: number; onTopic: number; measured: number; usd: number; error: string | null }>;
  counts: { found: number; onTopic: number; dropped: number; measured: number; breakouts: number; checks: number; creators: number };
  medians: { views: number; lr: number | null }; videos: Video[]; creators: Record<string, Creator>;
  formats: { id: string; name: string; what: string; ids: string[]; route: "film" | "ask" | "ai" | null }[]; dropped: { platform: string; name: string; views: number; why: string }[];
};
export type SpaceState = { status: "loading" | "none" | "running" | "ready" | "failed"; job: { id: string; status: string; error: string | null; ms: number; progress: Progress | null; stopping: boolean } | null; data: Space | null };

// ---- one small store per thing, polled while it runs -------------------------------------------
function cell<T>(initial: T) {
  let v = initial;
  const subs = new Set<() => void>();
  return {
    get: () => v,
    set: (x: T) => { v = x; subs.forEach((f) => f()); },
    use: () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => v),
  };
}

export const space = cell<SpaceState>({ status: "loading", job: null, data: null });
let spaceTimer: ReturnType<typeof setTimeout> | undefined;
export async function loadSpace(host: string) {
  clearTimeout(spaceTimer);
  try {
    const s = await api<SpaceState>(`/api/space?host=${encodeURIComponent(host)}`);
    space.set(s);
    if (s.status === "running") spaceTimer = setTimeout(() => loadSpace(host), 1500);
  } catch { space.set({ status: "failed", job: null, data: null }); }
}
export function useSpace(host: string | null | undefined) {
  const s = space.use();
  useEffect(() => { if (host) loadSpace(host); }, [host]);
  return s;
}
export async function startSearch(host: string, plan: Plan) {
  const s = await api<SpaceState>(`/api/space/start?host=${encodeURIComponent(host)}`, { body: plan });
  space.set(s);
  spaceTimer = setTimeout(() => loadSpace(host), 1200);
}
export async function stopSearch(host: string) { space.set(await api<SpaceState>(`/api/space/stop?host=${encodeURIComponent(host)}`, { method: "POST" })); }

export const brief = cell<{ host: string | null; data: Brief | null; error: string | null; saving: boolean }>({ host: null, data: null, error: null, saving: false });
export async function loadBrief(host: string) {
  try { brief.set({ host, data: await api<Brief>(`/api/brief?host=${encodeURIComponent(host)}`), error: null, saving: false }); }
  catch (e) { brief.set({ host, data: null, error: (e as Error).message, saving: false }); }
}
let saveTimer: ReturnType<typeof setTimeout> | undefined;
/** Change the brief on screen now; save it a moment later. */
export function editBrief(fn: (b: Brief) => Brief) {
  const cur = brief.get();
  if (!cur.data || !cur.host) return;
  const next = fn(structuredClone(cur.data));
  brief.set({ ...cur, data: next, saving: true });
  clearTimeout(saveTimer);
  const host = cur.host;
  saveTimer = setTimeout(async () => {
    try { const saved = await api<Brief>(`/api/brief?host=${encodeURIComponent(host)}`, { method: "PUT", body: brief.get().data }); brief.set({ ...brief.get(), data: { ...brief.get().data!, edited: saved.edited }, saving: false }); }
    catch (e) { brief.set({ ...brief.get(), error: (e as Error).message, saving: false }); }
  }, 600);
}
export function useBrief(host: string | null | undefined) {
  const b = brief.use();
  useEffect(() => { if (host && b.host !== host) loadBrief(host); }, [host]); // eslint-disable-line react-hooks/exhaustive-deps
  return b;
}

/** A read of the site: started (or picked up) once, then polled. */
export function useScan(url: string | null, fresh: boolean) {
  const [scan, setScan] = useState<Scan | null>(null);
  const [error, setError] = useState<{ message: string; code: string | null } | null>(null);
  useEffect(() => {
    if (!url) return;
    let stop = false;
    let t: ReturnType<typeof setTimeout>;
    (async () => {
      try {
        const first = await api<Scan>(`/api/scan/start?url=${encodeURIComponent(url)}${fresh ? "&fresh" : ""}`);
        if (stop) return;
        setScan(first);
        const tick = async (id: string) => {
          const s = await api<Scan>(`/api/scan/${id}`).catch(() => null);
          if (stop || !s) return;
          setScan(s);
          if (!["done", "failed"].includes(s.status)) t = setTimeout(() => tick(id), 1200);
        };
        if (!["done", "failed"].includes(first.status)) t = setTimeout(() => tick(first.id), 1200);
      } catch (e) { setError({ message: (e as Error).message, code: (e as { code?: string }).code ?? null }); }
    })();
    return () => { stop = true; clearTimeout(t); };
  }, [url, fresh]);
  return { scan, error };
}

// ---- numbers, the same way on every screen --------------------------------------------------------
export const k = (x: number | null | undefined) => (x === null || x === undefined ? "–" : x >= 1e6 ? `${(x / 1e6).toFixed(x >= 1e7 ? 0 : 1).replace(/\.0$/, "")}M` : x >= 1e3 ? `${(x / 1e3).toFixed(x >= 1e4 ? 0 : 1).replace(/\.0$/, "")}K` : String(x));
export const n = (x: number | null | undefined) => (x === null || x === undefined ? "–" : x.toLocaleString("en-US"));
export const mult = (x: number) => `${x >= 10 ? Math.round(x) : x.toFixed(1).replace(/\.0$/, "")}×`;
export const pct = (x: number | null | undefined) => (x === null || x === undefined ? "–" : `${(x * 100).toFixed(x * 100 >= 10 ? 0 : 2).replace(/\.?0+$/, "")}%`);
export const usd = (x: number) => (x < 0.01 && x > 0 ? "under $0.01" : `$${x.toFixed(2)}`);
export const ago = (iso: string | null) => { if (!iso) return ""; const d = Math.round((Date.now() - Date.parse(iso)) / 864e5); return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 45 ? `${d} days ago` : `${Math.round(d / 30)} months ago`; };
export const mmss = (s: number | null) => (s === null ? "" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`);
export const COUNTRY: Record<string, string> = { US: "United States", IN: "India", GB: "United Kingdom", CA: "Canada", AU: "Australia", DE: "Germany", FR: "France", BR: "Brazil", ES: "Spain", MX: "Mexico", SG: "Singapore", AE: "United Arab Emirates", PH: "Philippines", NG: "Nigeria", PK: "Pakistan", ZA: "South Africa", IE: "Ireland", NZ: "New Zealand" };
export const PLATFORM: Record<string, string> = { youtube: "YouTube", instagram: "Instagram", tiktok: "TikTok", x: "X" };
/** A tall cover: YouTube's own frame image for Shorts, else what the app sent. */
export const cover = (v: { platform: string; code: string; poster: string | null }) => (v.platform === "youtube" ? `https://i.ytimg.com/vi/${v.code}/oar2.jpg` : v.poster ?? "");
export const coverFallback = (v: { platform: string; code: string }) => (v.platform === "youtube" ? `https://i.ytimg.com/vi/${v.code}/hqdefault.jpg` : "");

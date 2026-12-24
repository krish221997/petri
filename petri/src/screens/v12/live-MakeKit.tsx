// Make yours, live: the model every live studio screen reads (built from D inside render), the server's make
// actions, one shared audio player and the small pieces the steps share. The Paper boards (Make*.tsx) keep
// reading the snapshot; nothing here runs on /v12.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { Check, Pause, Play, WarningCircle } from "@phosphor-icons/react";
import { D, useD, findsList, type Find } from "./kit";
import { api, loadMake } from "./live";
import { C, tm, beatName } from "./Make";

// ---------------------------------------------------------------- shapes
export type JobStep = { id: string; label: string; status: string; detail?: string | null; n?: number | null };
export type Job = { id: string; status: "running" | "done" | "failed"; error: string | null; steps: JobStep[]; ms: number; progress?: any } | null;
export type LMoment = { i: number; t: number; end: number; cut: boolean; kind: string; what: string; says: string; text: string; thumb: string };
export type LBeat = { label: string; start: number; end: number; note?: string; moments: LMoment[] };
export type LFrame = { i: number; start: number; end: number; beat: string; scene: string; what?: string | null; onScreen?: string | null; says: string; needs: string | null; theirs: string | null; warn?: string | null; prompt?: string | null };
export type LOurBeat = { label: string; start: number; end: number; frames: LFrame[] };
export type LLine = { k: number; beat: number; li: number; label: string; says: string; show: string; screen: string | null; ai: string; start: number | null; end: number | null };
export type Theirs = { id: string; platform: string; handle?: string | null; name: string; title?: string | null; caption?: string | null; views?: number | null; likes?: number | null; comments?: number | null; shares?: number | null; saves?: number | null; posted?: string | null; secs?: number | null; poster?: string | null; url?: string | null; usual?: number | null; over?: number | null; pic?: string | null; host?: string | null; video?: string | null };
export type StepKey = "theirs" | "idea" | "script" | "voice" | "storyboard" | "video";
export type SState = "done" | "now" | "update" | "todo" | "live";
export const STEP_LIST: { id: StepKey; label: string; short: string }[] = [
  { id: "theirs", label: "Their video", short: "Theirs" },
  { id: "idea", label: "Idea", short: "Idea" },
  { id: "script", label: "Script", short: "Script" },
  { id: "voice", label: "Voice", short: "Voice" },
  { id: "storyboard", label: "Storyboard", short: "Storyboard" },
  { id: "video", label: "Your video", short: "Video" },
];
export const isStep = (s?: string): s is StepKey => STEP_LIST.some((x) => x.id === s);
/** A step's name: when the person films themselves, the voice step is their own recording. */
export const stepName = (id: StepKey, film: boolean, short?: boolean) => {
  if (id === "voice" && film) return short ? "Record" : "Record yourself";
  const s = STEP_LIST.find((x) => x.id === id)!;
  return short ? s.short : s.label;
};

// ---------------------------------------------------------------- small helpers
/** The make id on disk for a video id (petri-connect's safe()). */
export const safeId = (s: string) => String(s).toLowerCase().replace(/[^a-z0-9._-]/g, "_").slice(0, 80);
export const enc = encodeURIComponent;
export const bdSrc = (t?: string | null) => (t ? `/api/make/bd/${t}` : "");
export const n2 = (n: number) => n.toLocaleString("en-US");
export const chars = (n?: number | null) => (n == null ? "" : `${n2(n)} characters`);
export const fmtDay = (s?: string | null) => (s ? new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");
export const fmtTime = (s?: string | null) => (s ? new Date(s).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "");
export const mb = (b?: number | null) => (b ? `${(b / 1e6).toFixed(1)} MB` : "");
export const shortVoice = (n?: string | null) => String(n ?? "").split(" - ")[0];
export const voiceDesc = (n?: string | null) => String(n ?? "").split(" - ")[1] ?? "";
export const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));
const STOP = new Set("the and for you your that thats this with are but its from into just about here there have has was which what who how any all can out get they them".split(" "));
export const sigWords = (s: string) => s.toLowerCase().replace(/(\d),(\d)/g, "$1$2").replace(/['’]/g, "").replace(/[^a-z0-9$ ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

/** Width of the window, live. */
export function useWinW() {
  const [w, setW] = useState(() => (typeof window === "undefined" ? 1440 : window.innerWidth));
  useEffect(() => { const f = () => setW(window.innerWidth); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  return w;
}
/** Width of an element, live (for the drawings that need pixels). */
export function useBoxW<T extends HTMLElement>(fallback = 480) {
  // a callback ref, so a box that mounts after a loading or empty state is still measured
  const [w, setW] = useState(fallback);
  const ro = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: T | null) => {
    ro.current?.disconnect(); ro.current = null;
    if (!el) return;
    setW(el.clientWidth || fallback);
    ro.current = new ResizeObserver(() => setW(el.clientWidth || fallback));
    ro.current.observe(el);
  }, [fallback]);
  useEffect(() => () => ro.current?.disconnect(), []);
  return [ref, w] as const;
}

// ---------------------------------------------------------------- the server's make actions (host = the site their video came from)
const hq = (host?: string | null) => (host ? `?host=${enc(host)}` : "");
export const MK = {
  start: (id: string, host?: string | null) => api(`/api/make/${enc(id)}/breakdown${hq(host)}`, { body: {} }),
  draftIdea: (id: string, host?: string | null) => api(`/api/make/${enc(id)}/idea${hq(host)}`, { body: {} }),
  saveIdea: (id: string, patch: any) => api(`/api/make/${enc(id)}/idea`, { method: "PUT", body: patch }),
  writeScript: (id: string, host?: string | null) => api(`/api/make/${enc(id)}/script${hq(host)}`, { body: {} }),
  saveScript: (id: string, beats: any[]) => api(`/api/make/${enc(id)}/script`, { method: "PUT", body: { beats } }),
  voices: () => api<{ voices: Voice[] }>("/api/make/voices"),
  hook: (id: string, voiceId: string, name: string) => api(`/api/make/${enc(id)}/voice/hook`, { body: { voiceId, name } }),
  heard: (id: string, voiceId: string | null, kind: "sample" | "hook") => api(`/api/make/${enc(id)}/heard`, { method: "PUT", body: { voiceId, kind } }),
  voice: (id: string, voiceId: string, name: string) => api(`/api/make/${enc(id)}/voice`, { body: { voiceId, name } }),
  how: (id: string, route: string) => api(`/api/make/${enc(id)}/how`, { method: "PUT", body: { route } }),
  /** Your own take (you on camera), sent to Petri on this Mac; progress 0..1 while it uploads. Petri then hears every word with whisper, here. */
  take: (id: string, file: File, onProgress?: (f: number) => void) => new Promise<unknown>((resolve, reject) => {
    const ext = (file.name.split(".").pop() || "mp4").toLowerCase();
    const x = new XMLHttpRequest();
    x.open("POST", `/api/make/${enc(id)}/own?kind=you&ext=${encodeURIComponent(ext)}`);
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
    x.onload = () => { let j: any = null; try { j = JSON.parse(x.responseText); } catch { /* not JSON */ } return x.status < 300 ? resolve(j) : reject(new Error(j?.error ?? "The upload didn't finish.")); };
    x.onerror = () => reject(new Error("The upload didn't finish."));
    x.send(file);
  }),
  board: (id: string, host?: string | null, route?: string | null) => api(`/api/make/${enc(id)}/board${hq(host)}`, { body: { route: route ?? undefined } }),
  render: (id: string) => api(`/api/make/${enc(id)}/render`, { body: {} }),
  change: (id: string, text: string) => api(`/api/make/${enc(id)}/change`, { body: { text } }),
  open: (id: string) => api(`/api/make/${enc(id)}/open`, { body: {} }),
  prices: (id: string) => api<Prices>(`/api/make/${enc(id)}/shots/prices`),
  shots: (id: string) => api(`/api/make/${enc(id)}/shots`),
  sheet: (id: string) => api(`/api/make/${enc(id)}/sheet`, { body: {} }),
  still: (id: string, i: number) => api(`/api/make/${enc(id)}/shots/${i}/still`, { body: {} }),
  approve: (id: string, what: string, i?: number) => api(`/api/make/${enc(id)}/approve`, { method: "PUT", body: { what, i } }),
  animate: (id: string, i: number, endpoint: string) => api(`/api/make/${enc(id)}/shots/${i}/animate`, { body: { endpoint } }),
};
export type Voice = { id: string; name: string; labels?: Record<string, string>; description?: string | null; preview?: string | null; category?: string | null };
export type Prices = { studio?: string | null; ready: boolean; still?: { usd: number | null; unit?: string } | null; animate?: { endpoint: string; name: string; allowed: boolean; rate: number | null; unit: string | null }[]; aiFrames?: number };

/** One action at a time per screen: what is busy, and the last error in plain words. */
export function useAct() {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<unknown>, after?: () => Promise<unknown> | unknown) => {
    setBusy(key); setErr(null);
    try { await fn(); await after?.(); return true; } catch (e) { setErr(errText(e)); return false; } finally { setBusy(null); }
  };
  return { busy, err, run, setErr };
}

// ---------------------------------------------------------------- the model
export type Model = ReturnType<typeof buildModel>;
function buildModel(d: any, param: string, ready: boolean) {
  const mk = d.make && safeId(d.make.id) === safeId(param) ? d.make : null;
  const m = ready ? mk : null;
  const start = ready && !m && d.start && safeId(d.start.id) === safeId(param) ? d.start : null;
  const bd = m ? d.breakdown : start?.breakdown ?? null;
  const fromD = (d.videos as any[] | undefined)?.find((v) => v.id === param || safeId(v.id) === safeId(param)) ?? null;
  const theirs: Theirs | null = m?.theirs ?? start?.theirs ?? fromD ?? null;
  const apiId: string = m?.from ?? start?.id ?? theirs?.id ?? param;
  const host: string | null = theirs?.host ?? d.host ?? null;
  const moments: LMoment[] = bd?.moments ?? [];
  const theirSecs: number = bd?.secs ?? m?.board?.theirs?.secs ?? (moments.length ? moments[moments.length - 1].end : null) ?? theirs?.secs ?? 0;
  const beats: LBeat[] = ((bd?.beats ?? []) as any[]).map((b) => ({ label: String(b.label), start: Number(b.start) || 0, end: Number(b.end) || theirSecs, note: b.note }))
    .map((b) => ({ ...b, moments: moments.filter((x) => x.t >= b.start - 1e-6 && x.t < b.end - 1e-6) }));
  const frames: LFrame[] = m?.board?.frames ?? [];
  const ourBeats: LOurBeat[] = [];
  for (const f of frames) {
    const l = beatName(f.beat);
    let b = ourBeats[ourBeats.length - 1];
    if (!b || b.label !== l) { b = { label: l, start: f.start, end: f.end, frames: [] }; ourBeats.push(b); }
    b.frames.push(f); b.end = f.end;
  }
  const lines: LLine[] = ((m?.lines ?? []) as any[]).map((l, k) => ({ ...l, k }));
  // how it's made (the server's pick: the person's choice, else what their video needs) and, when they film
  // themselves, their own take, which then plays the voice's part
  const route: string = m?.route ?? bd?.grammar?.route ?? "graphics";
  const film = route === "film";
  const take: { src: string; secs: number | null; words: number | null; at: string | null } | null = m?.you ?? null;
  // a storyboard drawn for another route (a drawn board for a video you film) doesn't count as this make's
  const boardFits = !m?.boardRoute || m.boardRoute === route;
  const scriptChars: number = m?.scriptChars ?? 0;
  const words = lines.reduce((a, l) => a + l.says.split(/\s+/).filter(Boolean).length, 0);
  // your length: the storyboard's when there is one, else the voice's, else about 2.5 words a second
  const ourSecs: number = (boardFits ? m?.board?.secs : null) ?? (film ? take?.secs : m?.voice?.secs) ?? (words ? words / 2.5 : 0);
  const stills: string[] = m?.stills ?? [];
  const still = (i: number) => (m?.stillBase && stills[i] ? `${m.stillBase}${stills[i]}` : null);
  const videos: any[] = m?.videos ?? [];
  const jobs: { breakdown: Job; board: Job; render: Job; change: Job } = { breakdown: m?.jobs?.breakdown ?? start?.jobs?.breakdown ?? null, board: m?.jobs?.board ?? null, render: m?.jobs?.render ?? null, change: m?.jobs?.change ?? null };
  const run = (j: Job) => j?.status === "running";
  // out of date, cascading: a newer idea dates the script, a changed script dates the voice, and so on
  const s0 = m?.stale ?? {};
  // theirs has no voice: yours has none either (music and words on screen), so there is no voice to make
  const noVoice = !film && !!m?.noVoice;
  const stale = { script: !!s0.script, voice: !film && !noVoice && !!(m?.voice && (s0.voice || s0.script)), board: false, video: false };
  stale.board = !!(frames.length && boardFits && (s0.board || stale.voice));
  stale.video = !!(videos.length && (s0.video || stale.board));
  const has = { theirs: !!bd, idea: !!m?.idea, script: lines.length > 0, voice: film ? !!take : noVoice || !!m?.voice, storyboard: boardFits && frames.length > 0 && stills.length > 0, video: videos.length > 0 };
  const states = (at: StepKey): Record<StepKey, SState> => {
    const o = {} as Record<StepKey, SState>;
    for (const s of STEP_LIST) {
      const live = (s.id === "theirs" && run(jobs.breakdown)) || (s.id === "storyboard" && run(jobs.board)) || (s.id === "video" && (run(jobs.render) || run(jobs.change)));
      const up = (s.id === "script" && stale.script) || (s.id === "voice" && stale.voice) || (s.id === "storyboard" && stale.board) || (s.id === "video" && stale.video);
      o[s.id] = live ? "live" : s.id === at ? "now" : up ? "update" : has[s.id] ? "done" : "todo";
    }
    return o;
  };
  const title: string = m?.script?.title ?? theirs?.title?.split(/[.!?\n]/)[0]?.trim() ?? "A video like theirs";
  return { param, apiId, ready, m, start, bd, theirs, host, moments, theirSecs, beats, frames, ourBeats, lines, scriptChars, words, ourSecs, stills, still, videos, jobs, stale, has, states, title, running: run, route, film, take, noVoice };
}

/** Load the make for this page (after the site view, so the first view load can't wipe it), poll a new video's breakdown, and build the model. */
export function useMake(param: string) {
  const d = useD();
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!d.loaded) return;
    let alive = true;
    if (loadedFor.current !== param) setReady(false);
    loadMake(param).then(() => { if (alive) { loadedFor.current = param; setReady(true); setErr(null); } }).catch((e) => alive && setErr(errText(e)));
    return () => { alive = false; };
  }, [param, d.loaded]);
  // a video with no make yet: loadMake only polls make jobs, so poll the breakdown here
  const startJob = d.start?.jobs?.breakdown;
  useEffect(() => {
    if (!ready || d.make || startJob?.status !== "running") return;
    const t = setTimeout(() => loadMake(param).catch(() => undefined), 1500);
    return () => clearTimeout(t);
  }, [ready, d.make, d.start, startJob?.status, param]);
  const model = useMemo(() => buildModel(d, param, ready), [d.make, d.breakdown, d.start, d.videos, d.host, param, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const reload = () => loadMake(model.apiId).then(() => undefined);
  return { ...model, err, reload };
}
export type MakeM = ReturnType<typeof useMake>;

/** The finds a new make can start from (breakouts first), from the live search. */
export function startFinds(): (Find & { vid: string })[] {
  const out: (Find & { vid: string })[] = [];
  const seen = new Set<string>();
  for (const f of findsList()) {
    const vid = f.videoId ?? (f.kind === "breakout" ? f.id : null);
    if (!vid || seen.has(vid) || !f.poster) continue;
    seen.add(vid); out.push({ ...f, vid });
  }
  return out;
}

// ---------------------------------------------------------------- one audio player for the whole studio
let audio: HTMLAudioElement | null = null;
let cur: string | null = null;
let onEnd: (() => void) | null = null;
let aver = 0;
const asubs = new Set<() => void>();
const aemit = () => { aver++; asubs.forEach((f) => f()); };
export function playAudio(src: string, ended?: () => void) {
  if (!audio) {
    audio = new Audio();
    audio.addEventListener("timeupdate", aemit); audio.addEventListener("pause", aemit); audio.addEventListener("play", aemit); audio.addEventListener("loadedmetadata", aemit);
    audio.addEventListener("ended", () => { const f = onEnd; onEnd = null; aemit(); f?.(); });
    audio.addEventListener("error", aemit);
  }
  if (cur === src && !audio.paused) { audio.pause(); return; }
  if (cur !== src) { audio.src = src; cur = src; }
  onEnd = ended ?? null;
  audio.play().catch(aemit);
  aemit();
}
export function stopAudio() { if (audio) { audio.pause(); } cur = null; onEnd = null; aemit(); }
export function useAudio() {
  useSyncExternalStore((cb) => { asubs.add(cb); return () => asubs.delete(cb); }, () => aver);
  return { cur, playing: !!audio && !audio.paused, t: audio?.currentTime ?? 0, dur: audio && Number.isFinite(audio.duration) ? audio.duration : 0, failed: !!audio?.error };
}

// ---------------------------------------------------------------- shared pieces
export function PlayDot({ src, s = 32, dark, onEnded, label }: { src?: string | null; s?: number; dark?: boolean; onEnded?: () => void; label?: string }) {
  const a = useAudio();
  const on = !!src && a.cur === src && a.playing;
  return (
    <button type="button" aria-label={`${on ? "Pause" : "Play"}${label ? ` ${label}` : ""}`} disabled={!src} onClick={(e) => { e.stopPropagation(); if (src) playAudio(src, onEnded); }}
      style={{ width: s, height: s, borderRadius: 99, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", background: on ? (dark ? C.mint : C.forest) : dark ? C.stone : "#fff", border: on || dark ? "none" : `1px solid ${C.strong}`, opacity: src ? 1 : 0.4 }}>
      {on ? <Pause size={s * 0.42} weight="fill" color={dark ? C.ink : "#fff"} /> : <Play size={s * 0.4} weight="fill" color={C.ink} style={{ marginLeft: 2 }} />}
    </button>
  );
}
/** How far the shared player is through this sound, 0..1. */
export function useProgress(src?: string | null) {
  const a = useAudio();
  return src && a.cur === src && a.dur ? { p: a.t / a.dur, t: a.t, dur: a.dur, on: a.playing } : { p: 0, t: 0, dur: 0, on: false };
}

/** A failure in one line: what happened, and the one fix when there is one. */
export function ErrLine({ children, dark, style, action }: { children: ReactNode; dark?: boolean; style?: CSSProperties; action?: ReactNode }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex items-center gap-2" style={{ fontSize: 13, lineHeight: "18px", padding: "10px 12px", borderRadius: 12, background: dark ? "rgba(233,201,174,.12)" : "#FDECEC", color: dark ? "#E9C9AE" : "#B42318", ...style }}>
      <WarningCircle size={16} style={{ flexShrink: 0 }} /><span className="flex-1">{children}</span>{action}
    </div>
  );
}

/** A running job's steps, from the server's job, as they happen. */
export function JobSteps({ job, dark }: { job: Job; dark?: boolean }) {
  if (!job) return null;
  return (
    <div className="flex flex-col" style={{ gap: 8 }}>
      {job.steps.map((s) => {
        const done = s.status === "done", now = s.status === "running", bad = s.status === "failed";
        return (
          <div key={s.id} className="flex items-start gap-2.5" style={{ fontSize: 13, lineHeight: "18px", color: done || now ? (dark ? C.stone : C.ink) : dark ? C.sMuted : C.faint }}>
            <span style={{ width: 16, height: 16, marginTop: 1, borderRadius: 99, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", background: done ? (dark ? C.mint : C.forest) : "transparent", border: done ? "none" : `1px solid ${bad ? "#E9C9AE" : dark ? "rgba(247,247,242,.3)" : C.strong}` }}>
              {done ? <Check size={9} weight="bold" color={dark ? C.ink : "#fff"} /> : now ? <span className="live-dot" style={{ width: 6, height: 6 }} /> : null}
            </span>
            <span className="min-w-0 flex-1">
              <span style={{ fontWeight: now ? 600 : 500 }}>{s.label}</span>
              {s.detail && <span className="clamp2" style={{ display: "block", fontSize: 12, color: dark ? C.sMuted : C.muted }}>{s.detail}</span>}
            </span>
          </div>
        );
      })}
      <div className="mono" style={{ fontSize: 11, color: dark ? C.sMuted : C.faint }}>{tm(job.ms / 1000)} so far</div>
    </div>
  );
}

/** A link that looks like the kit's button (Download needs a real link). */
export function LinkBtn({ href, children, icon, kind = "primary", download, size = "md", full }: { href: string; children: ReactNode; icon?: ReactNode; kind?: "primary" | "secondary"; download?: string; size?: "md" | "lg"; full?: boolean }) {
  const h = size === "lg" ? 48 : 40;
  return (
    <a href={href} download={download} className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap" style={{ height: h, padding: `0 ${size === "lg" ? 20 : 16}px`, borderRadius: 10, fontSize: 14, fontWeight: 500, lineHeight: "20px", textDecoration: "none", width: full ? "100%" : undefined, ...(kind === "primary" ? { background: "#447D5D", color: "#fff" } : { background: "#fff", color: "#0B0C0A", border: "1px solid #D6D3CA" }) }}>
      {icon}{children}
    </a>
  );
}

export { D };

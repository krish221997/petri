// Make yours: what the pages read from Petri's server, and the calls that change it.
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../store";

export type Line = { says: string; show: "ai" | "screen"; screen: string | null; ai: string };
export type Beat = { label: string; theirs: string; shot: string; ours: string; lines?: Line[]; ai?: string; screen?: string | null };
export type Ref = { id: string; kind: "this" | "find" | "link" | "file"; vid?: string; name: string; poster?: string | null; platform?: string; frames?: string[]; on: boolean; note?: string; url?: string };
export type ClipJob = {
  studio?: string; endpoint?: string; request?: string | null; status: string; url: string | null; error?: string | null; model?: string; prompt?: string; line?: string; label?: string;
  secs?: number; usd?: number | null; refs?: { from: string; thumb: string | null; screen: number | null }[]; request_body?: unknown; at?: string; doneAt?: string; older?: boolean; takes?: boolean;
};
export type Idea = {
  text: string; theirs: { hook: string; setup: string; proof: string; items: string[]; payoff: string; ask: string | null; why: string };
  keep: { label: string; on: boolean }[]; lead: string[]; mention: string[]; out: string[]; dont: string; tone: "Calm and clear" | "Upbeat" | "Blunt"; length: 30 | 60 | "theirs";
  from: "caption" | "transcript"; at: string; edited: boolean;
};
export type Cut = { file: string; secs: number; bytes: number; voice: "eleven" | "mac" | "yours"; sig: string; clips: number; screens: number; planned: number; at: string };
export type MakeFile = {
  idea?: Idea; prompt?: { edited: string | null };
  script?: { title: string; beats: Beat[]; caption: string; ask: string | null; length?: number; at?: string };
  scripts?: { title: string; replacedAt: string }[];
  voice?: { id: string; name: string | null; file: string; chars: number; secs?: number | null; sig?: string; text?: string; at: string };
  tries?: Record<string, { file: string; name: string | null; chars: number; text: string; at: string }>;
  heard?: Record<string, boolean>; samples?: boolean;
  clips?: Record<string, ClipJob>; refs?: Ref[]; cuts?: Cut[]; route?: string; half?: { file: string; secs: number | null };
  model?: string; models?: Record<string, string>; sent?: { claude?: { model: string; system: string; user: string; edited?: boolean } };
  make?: { route?: Route }; board?: Board; boards?: { at: string; sig: string; frames: number }[]; videos?: Made[]; changes?: { ask: string; reply: string; at: string; sig: string }[];
  music?: { file: string; name: string; secs: number | null; gain: number } | null; you?: { file: string; secs: number | null; words: number; at: string } | null;
  sheet?: FalJob | null; shots?: Record<string, { still?: FalJob | null; clip?: FalJob | null }>; presenter?: FalJob | null; avatar?: { clips?: Record<string, FalJob> };
};
export type Slot = {
  i: number; lines: number[]; beat: number; label: string; kind: "ai" | "screen"; start: number; end: number; says: string; ai: string;
  screen: { i: number | null; name: string } | null; clip: ClipJob | null; model: string; clipSecs: number; usd?: number | null; rate?: number | null;
  prompt?: string; pics?: { from: string; thumb: string | null; screen: number | null }[];
  modelName?: string | null; takes?: boolean; maxImages?: number;
};
export type PlanLine = { i: number; beat: number; label: string; says: string; show: "ai" | "screen"; screen: string | null; start: number; end: number };
export type Plan = { sig: string; timed: boolean; voiceFits: boolean; secs: number; look: boolean; studio: "fal" | "higgs" | null; refs: Ref[]; lookLine: string; lines: PlanLine[]; slots: Slot[] };
export type Look = {
  folderShown?: string; app?: string | null; files?: { path: string; kind?: string; bytes?: number; job: string }[];
  palette?: { name: string; hex: string; job: string; note?: string }[]; type?: { family: string; detail: string }; rules?: string[]; line?: string;
  screensShown?: string; screens?: { i: number; name: string; bytes: number; thumb: boolean }[]; readAt?: string;
};
export type Model = { actionId: string; title: string; endpoint: string; refs: boolean; rate: number | null; unit: string | null; priceable?: boolean; secs?: [number, number]; maxImages?: number };
export type Models = { studio: "fal" | "higgs"; models: Model[]; missing: { endpoint: string; title: string; rate: number | null; unit: string | null; newer: boolean }[] };
export type Voice = { id: string; name: string; labels: Record<string, string>; description: string | null; preview: string | null; category: string | null };
export type Plans = { elevenlabs: { tier: string | null; used: number | null; limit: number | null; resetAt: string | null; video: boolean } | null };
export type ReadOf = { app: string; caption: string; secs: number | null; hasFile: boolean; transcript: { lines: { t: number; text: string }[]; source: string; chapters: unknown[]; at: string } | null };
export type Watch = { status?: string; job?: { status: string; error: string | null; steps?: { id: string; label: string; status: string; detail: string | null }[] } | null };

export const STEPS = [["read", "Their video"], ["idea", "The idea"], ["script", "Script"], ["voice", "Voice"], ["board", "Storyboard"], ["video", "Your video"]] as const;
/** The older clip studio and rough cut stay reachable by link, but are no longer steps. */
export type Step = (typeof STEPS)[number][0] | "clips" | "together";

// ---- v11: their video frame by frame, the storyboard, one video ------------------------------------
export type Route = "graphics" | "film" | "avatar" | "story" | "creator";
export type Word = { w: string; s: number; e: number };
export type Job = { id: string; status: "running" | "done" | "failed"; error: string | null; steps: { id: string; label: string; status: string; detail: string | null }[]; ms: number; result: unknown; progress: number | null };
export type Moment = { i: number; t: number; end: number; cut: boolean; thumb: string; what: string; kind: string; text?: string; motion?: string; people?: boolean; says?: string };
export type Grammar = {
  summary: string; rules: string[]; recurring: { name: string; share: number }[]; captions: string; palette: string[]; music: string;
  beats: { label: string; start: number; end: number; moments?: number; note?: string }[]; kind: string; needsPerson: boolean; route: string; why: string;
};
export type Breakdown = { id: string; at: string; source: { file?: string; secs: number; w?: number; h?: number; fps?: number }; stats: { moments: number; shots: number; avgShot: number; cutsPer10s: number; longestHold: number; hardCuts?: number; changesPer10s?: number; captionChanges?: number; captionEvery?: number }; moments: Moment[]; words?: Word[]; grammar: Grammar | null };
export type Cast = { id: string; name: string; skin: string; hair: string; hairStyle: string; top: string; bottom: string; extra: string };
export type Frame = { i: number; start: number; end: number; beat: string; scene: string; props: Record<string, unknown>; captions: boolean; enter: string; theirs: string | null; needs: "ai" | "you" | null; says?: string; warn?: string };
export type Board = {
  v: number; at: string; route: Route; fps: number; w: number; h: number; secs: number; sig: string; direction?: string;
  theirs: { moments: number; shots: number; avgShot: number; secs: number | null } | null;
  look: { mode: string; bg: string; surface: string; ink: string; inkOnBg: string; muted: string; accent: string; accentInk: string; action: string; good: string; bad: string; warn: string; fonts: Record<string, string | null>; radius: number };
  cast: Cast[]; audio: { voice: { key: string; source: "eleven" | "you"; file: string } | null; music: { key: string; gain: number } | null; sfx: boolean };
  words: Word[]; captions: { style: "words" | "pill" | "off"; place: "lower" | "low" | "middle" }; frames: Frame[];
  lines: { i: number; beat: number; label: string; says: string; start: number; end: number }[]; stills?: string[];
};
export type Made = { v: number; file: string; secs: number; bytes: number; sig: string; frames: number; ms: number; at: string; ask: string | null };
export type FalJob = { request?: string | null; status: string; url: string | null; file?: string | null; usd?: number | null; prompt?: string; approved?: boolean; error?: string | null; secs?: number; model?: string; start?: number; end?: number };
export const stillUrl = (id: string, b: Board, i: number) => (b.stills?.[i] ? `/api/make/board/${encodeURIComponent(id)}/${b.sig}/${b.stills[i]}` : null);
export const bdThumb = (thumb: string) => `/api/make/bd/${thumb}`;
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export const isBusy = (j?: ClipJob | null) => !!j && !j.url && !["completed", "failed", "nsfw", "canceled"].includes(j.status);
export const money = (x: number | null | undefined) => (x === null || x === undefined ? "–" : `$${x.toFixed(2)}`);
export const secs = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const shortVoice = (n: string | null | undefined) => String(n ?? "").split(/\s+-\s+/)[0];
export const linesOf = (beats: Beat[] = []): (Line & { beat: number; label: string; i: number })[] => {
  const out: (Line & { beat: number; label: string; i: number })[] = [];
  beats.forEach((b, bi) => {
    const ls = b.lines?.length ? b.lines : (b.ours.match(/[^.!?]+[.!?]+["']?|[^.!?]+$/g) ?? []).map((x) => ({ says: x.trim(), show: "ai" as const, screen: null, ai: b.ai ?? "" }));
    ls.forEach((l) => { if (l.says.trim()) out.push({ ...l, beat: bi, label: b.label, i: out.length }); });
  });
  return out;
};
export const media = (file: string) => `/api/media/${file}`;
export const err = (e: unknown) => (e as Error).message;

/** Everything one video's make needs, loaded once and refreshed on demand. */
export function useMake(id: string | null, host: string | null | undefined) {
  const [m, setM] = useState<MakeFile | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [look, setLook] = useState<Look | null>(null);
  const [error, setError] = useState<string | null>(null);
  const q = host ? `?host=${encodeURIComponent(host)}` : "";
  const load = useCallback(async () => {
    if (!id) return;
    try { setM(await api<MakeFile>(`/api/make/${id}`)); } catch (e) { setError(err(e)); }
  }, [id]);
  const loadPlan = useCallback(async () => {
    if (!id) return;
    try { setPlan(await api<Plan>(`/api/make/${id}/plan`)); } catch (e) { setError(err(e)); }
  }, [id]);
  useEffect(() => { setM(null); setPlan(null); load(); api<Look>("/api/look").then(setLook).catch(() => setLook({})); }, [id, load]);
  return { m, setM, plan, setPlan, look, setLook, load, loadPlan, error, setError, q };
}

/** Ask again every few seconds while something is still being made. */
export function usePoll(on: boolean, fn: () => void, ms = 5000) {
  const f = useRef(fn);
  f.current = fn;
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => f.current(), ms);
    return () => clearInterval(t);
  }, [on, ms]);
}

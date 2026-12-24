// Pieces the v11 steps share: a job that is polled while it runs, its steps, the barcode of a video
// (every moment as a coloured stripe on one dark strip), and a small drawing of a cast member.
import { useCallback, useEffect, useState } from "react";
import { api } from "../store";
import { err, mmss, type Cast, type Frame, type Job, type Moment } from "./data";
import { Spin } from "./ui";

/** GET a `{ job }` state, again every few seconds while the job runs. */
export function useJob<T extends { job: Job | null }>(url: string | null, ms = 2500) {
  const [s, setS] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => { if (url) api<T>(url).then(setS).catch((e) => setError(err(e))); }, [url]);
  useEffect(() => { setS(null); load(); }, [load]);
  const running = s?.job?.status === "running";
  useEffect(() => {
    if (!running) return;
    const t = setInterval(load, ms);
    return () => clearInterval(t);
  }, [running, load, ms]);
  const start = useCallback(async (body: unknown = {}) => {
    if (!url) return;
    setError(null);
    try { setS(await api<T>(url, { method: "POST", body })); } catch (e) { setError(err(e)); }
  }, [url]);
  return { s, setS, load, start, running, error, setError };
}

export function JobSteps({ job, dark = false }: { job: Job; dark?: boolean }) {
  return (
    <div className="space-y-2">
      {job.steps.map((st) => (
        <div key={st.id} className={`flex items-center gap-2.5 text-[13px] ${dark ? "text-[#C9C6BC]" : ""}`}>
          {st.status === "running" ? <Spin tone={dark ? "#B8E0C6" : "#4F48B8"} /> : <span className={`w-[14px] text-center text-[12px] font-bold ${st.status === "done" ? (dark ? "text-[#B8E0C6]" : "text-green") : st.status === "failed" ? "text-[#C93C33]" : dark ? "text-[#5F5D57]" : "text-faint"}`}>{st.status === "done" ? "✓" : st.status === "failed" ? "!" : "·"}</span>}
          <span className={st.status === "waiting" ? (dark ? "text-[#77756E]" : "text-faint") : dark ? "text-white" : "text-ink"}>{st.label}</span>
          {st.detail && <span className={dark ? "text-[#8F8B80]" : "text-faint"}>· {st.detail}</span>}
        </div>
      ))}
    </div>
  );
}

// ---- kinds of pictures, one colour each ------------------------------------------------------------
export const KINDS: [string, string, string][] = [
  ["drawn character", "Drawn characters", "#9D8CFF"],
  ["person talking", "A person talking", "#F2A07B"],
  ["text card", "Words on screen", "#ECE8DA"],
  ["number", "Numbers", "#7FD1A3"],
  ["chart", "Charts and lists", "#5BB6D9"],
  ["app screen", "App screens", "#F6D26B"],
  ["footage", "Footage", "#C9A27E"],
  ["AI footage", "AI footage", "#E57FB5"],
  ["screen recording", "Screen recordings", "#8FA3B8"],
  ["other", "Other", "#6E6C66"],
];
const KIND_KEYS = KINDS.map(([k]) => k.toLowerCase());
export const kindKey = (k: string | undefined) => { const x = String(k ?? "").toLowerCase(); return KIND_KEYS.find((y) => x === y) ?? KIND_KEYS.find((y) => x.includes(y) || y.includes(x)) ?? "other"; };
export const kindColor = (k: string | undefined) => KINDS[KIND_KEYS.indexOf(kindKey(k))]?.[2] ?? "#6E6C66";
export const kindName = (k: string | undefined) => KINDS[KIND_KEYS.indexOf(kindKey(k))]?.[1] ?? "Other";
/** What kind of picture one of our frames is, in the same colours as theirs. */
export function frameKind(f: Frame) {
  if (f.scene === "clip") return String(f.props.src ?? "") === "you" ? "person talking" : "AI footage";
  return ({ headline: "text card", quote: "text card", character: "drawn character", duo: "drawn character", counter: "number", number: "number", rule: "number", split: "number", bars: "chart", ring: "chart", list: "chart", calendar: "chart", screen: "app screen", end: "app screen", notification: "app screen", stage: "drawn character" } as Record<string, string>)[f.scene] ?? "other";
}
export const SCENE_WORDS: Record<string, string> = {
  stage: "The stage", headline: "Big words", character: "Character", duo: "Two characters", counter: "A number moving", number: "A number lands", rule: "Rule card",
  split: "Side by side", bars: "Bars", ring: "Ring", list: "List", notification: "Phone alert", calendar: "Days passing", quote: "Quote",
  screen: "Your app's screen", end: "End card", clip: "Footage",
};

/** Shares of each kind across a timeline, biggest first. */
export function shares(items: { kind: string; secs: number }[]) {
  const total = items.reduce((a, x) => a + x.secs, 0) || 1;
  const by = new Map<string, number>();
  for (const x of items) by.set(kindKey(x.kind), (by.get(kindKey(x.kind)) ?? 0) + x.secs);
  return [...by.entries()].map(([k, s]) => ({ kind: k, share: s / total })).sort((a, b) => b.share - a.share);
}

/** The barcode: every moment a stripe in its kind's colour, cuts as hairlines, beats above. */
export function Barcode({ items, secs, beats, at, onPick, h = 44, label }: { items: { t: number; end: number; kind: string; cut?: boolean; i: number }[]; secs: number; beats?: { label: string; start: number; end: number }[]; at?: number | null; onPick?: (i: number) => void; h?: number; label?: string }) {
  const W = (x: number) => `${(Math.max(0, x) / Math.max(0.01, secs)) * 100}%`;
  return (
    <div className="w-full">
      {beats && beats.length > 0 && (
        <div className="relative mb-1.5 h-[18px]">
          {beats.map((b, k) => (
            <div key={k} className="absolute top-0 flex h-full items-end" style={{ left: W(b.start), width: W(b.end - b.start) }}>
              <div className="w-full border-l border-[#4A4944] pl-1.5"><span className="block truncate text-[11px] font-semibold leading-[14px] text-[#C9C6BC]">{b.label}</span></div>
            </div>
          ))}
        </div>
      )}
      <div className="relative w-full overflow-hidden rounded-[8px] bg-[#1B1B1A]" style={{ height: h }}>
        {items.map((x) => (
          <button key={x.i} type="button" onClick={() => onPick?.(x.i)} title={`${mmss(x.t)} · ${kindName(x.kind)}`} className="absolute top-0 h-full transition-opacity hover:opacity-80" style={{ left: W(x.t), width: W(x.end - x.t), background: kindColor(x.kind), boxShadow: x.cut === false ? "inset 1px 0 0 rgba(11,12,10,0.18)" : "inset 2px 0 0 #0B0C0A" }} />
        ))}
        {at != null && <div className="pointer-events-none absolute top-0 h-full w-[2px] bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)]" style={{ left: W(at) }} />}
      </div>
      {label && <div className="mt-1 flex justify-between font-mono text-[11px] text-[#8F8B80]"><span>0:00</span><span>{label}</span><span>{mmss(secs)}</span></div>}
    </div>
  );
}

export function KindLegend({ list, dark = false }: { list: { kind: string; share: number }[]; dark?: boolean }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5">
      {list.map((x) => (
        <span key={x.kind} className={`inline-flex items-center gap-1.5 text-[12px] ${dark ? "text-[#C9C6BC]" : "text-muted"}`}>
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: kindColor(x.kind) }} />
          {kindName(x.kind)} <b className={`font-semibold ${dark ? "text-white" : "text-ink"}`}>{Math.round(x.share * 100)}%</b>
        </span>
      ))}
    </div>
  );
}

export const momentItems = (ms: Moment[]) => ms.map((m) => ({ i: m.i, t: m.t, end: m.end, kind: m.kind, cut: m.cut }));

/** A cast member, drawn small in their own colours (the engine draws the real one). */
export function Figure({ c, size = 56, mood = "happy" }: { c: Cast; size?: number; mood?: "happy" | "neutral" | "worried" }) {
  const hair = c.hairStyle === "bald" ? null : c.hairStyle === "long" ? "M13 22 Q12 5 28 5 Q44 5 43 22 L44 38 Q40 30 41 20 Q36 12 28 13 Q20 12 15 20 Q16 30 12 38Z" : c.hairStyle === "bun" ? "M13 21 Q14 6 28 6 Q43 6 43 21 Q37 13 28 14 Q19 14 13 21Z M23 4 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0" : c.hairStyle === "curly" ? "M12 22 Q10 12 16 9 Q18 3 25 5 Q30 1 35 5 Q42 4 42 11 Q47 15 44 22 Q40 14 34 15 Q30 12 26 15 Q20 13 16 17 Q13 19 12 22Z" : "M13 21 Q14 6 28 6 Q43 6 43 21 Q37 13 28 14 Q19 14 13 21Z";
  const mouth = mood === "worried" ? "M23 32 Q28 28.5 33 32" : mood === "neutral" ? "M24 30.5 L32 30.5" : "M23 29.5 Q28 33 33 29.5";
  return (
    <svg width={size} height={(size * 96) / 56} viewBox="0 0 56 96" fill="none">
      <circle cx="28" cy="22" r="15" fill={c.skin} />
      {hair && <path d={hair} fill={c.hair} />}
      <circle cx="22.5" cy="23" r="1.8" fill="#14152B" /><circle cx="33.5" cy="23" r="1.8" fill="#14152B" />
      {c.extra === "glasses" && <g stroke="#14152B" strokeWidth="1.2" fill="none"><circle cx="22.5" cy="23" r="4" /><circle cx="33.5" cy="23" r="4" /><path d="M26.5 23 L29.5 23" /></g>}
      <path d={mouth} stroke="#14152B" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <rect x="11" y="39" width="34" height="40" rx="12" fill={c.top} />
      <rect x="17" y="76" width="8" height="20" rx="4" fill={c.bottom} /><rect x="31" y="76" width="8" height="20" rx="4" fill={c.bottom} />
    </svg>
  );
}

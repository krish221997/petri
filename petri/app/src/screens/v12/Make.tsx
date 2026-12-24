// Make yours: the studio. One layout on every step: their video on the left, the step's editor in the middle,
// Ask Petri on the right, the six steps on top with the one primary button. Real data from D.make + D.breakdown.
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, ArrowUp, Check, Play } from "@phosphor-icons/react";
import { Avatar, Btn, Cover, D, Frame, Header, Label, PetriMark, Stage, findsList, mmss, k, times, still, bdThumb, KindChip, type Find } from "./kit";

// ---------------------------------------------------------------- the real case
export const FIND = findsList().find((f) => f.id === D.make.from) as Find;
export const THEIR = (D.videos as any[]).find((v) => v.id === D.make.from);
export const TITLE: string = D.make.script.title;
export const BOARD = D.make.board;
export const THEIR_SECS: number = BOARD.theirs.secs; // 143.1
export const OUR_SECS: number = BOARD.secs; // 107.23
export const VOICE = D.make.voice as { name: string; chars: number };
export const VIDEO = D.make.videos[0];
export const CHANGE = D.make.changes[0];
export const STATS = D.breakdown.stats;
export const shortVoice = (n: string) => n.split(" - ")[0];
export const voiceDesc = (n: string) => n.split(" - ")[1] ?? "";
export const C = { stone: "#F7F7F2", ink: "#0B0C0A", forest: "#447D5D", lav: "#C5C5FB", warm: "#F0EFEA", mint: "var(--sGood)", line: "#E6E4DE", strong: "#D6D3CA", muted: "#57564F", faint: "#7C7A72", clay: "#8A5A3B", clayBg: "#F6EEE6", sMuted: "var(--sMuted)", sLine: "rgba(247,247,242,.14)" };
export const fmtTime = (s: string) => new Date(s).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
export const fmtDay = (s: string) => new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
export const mb = (b: number) => `${(b / 1e6).toFixed(1)} MB`;
export const n2 = (n: number) => n.toLocaleString("en-US");
/** m:ss, rounded to the whole second first (the kit rounds only the seconds, so 59.9 s read "0:60"). */
export const tm = (s: number) => mmss(Math.round(s));

export type BFrame = { i: number; start: number; end: number; beat: string; scene: string; says: string; theirs: string };
export type Moment = { i: number; t: number; end: number; cut: boolean; kind: string; what: string; says: string; text: string; thumb: string; motion: string };
export const FRAMES: BFrame[] = BOARD.frames;
export const MOMENTS: Moment[] = D.breakdown.moments;

// ---------------------------------------------------------------- beats: ours (from the storyboard) and theirs (from the breakdown)
const NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
export const beatName = (b: string) => (b === "Payoff (more)" ? "Payoff" : b.replace(/^Rule (\w+)$/, (_, w: string) => `Rule ${NUM[w.toLowerCase()] ?? w}`));
export type Beat = { label: string; start: number; end: number; frames: BFrame[] };
export const OUR_BEATS: Beat[] = (() => {
  const out: Beat[] = [];
  for (const f of FRAMES) {
    const l = beatName(f.beat);
    let b = out[out.length - 1];
    if (!b || b.label !== l) { b = { label: l, start: f.start, end: f.end, frames: [] }; out.push(b); }
    b.frames.push(f); b.end = f.end;
  }
  return out;
})();
// Their "Payoff" beat holds the curtain + rule six, then the payoff: split it where the keyword line starts.
const SPLIT = MOMENTS.find((m) => /keyword/i.test(m.says))?.t ?? 120.3;
export type TBeat = { label: string; start: number; end: number; note?: string; moments: Moment[] };
export const THEIR_BEATS: TBeat[] = (() => {
  const out: { label: string; start: number; end: number; note?: string }[] = [];
  for (const b of D.breakdown.beats as any[]) {
    if (b.label === "Payoff") { out.push({ label: "Rule 6", start: b.start, end: SPLIT, note: b.note }); out.push({ label: "Payoff", start: SPLIT, end: b.end }); }
    else out.push({ label: b.label, start: b.start, end: b.end, note: b.note });
  }
  return out.map((b) => ({ ...b, moments: MOMENTS.filter((m) => m.t >= b.start - 1e-6 && m.t < b.end - 1e-6) }));
})();
export const theirSays = (b: TBeat) => b.moments.map((m) => m.says).filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
export const momentAt = (t: number) => MOMENTS.find((m) => t >= m.t && t < m.end) ?? MOMENTS[MOMENTS.length - 1];
export const beatOf = (f: BFrame) => OUR_BEATS.findIndex((b) => b.frames.includes(f));

/** Their moment that says the same thing as one of our frames (shared words, then nearest in the matching beat). */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9$ ]/g, " ").split(/\s+/).filter((w) => w.length > 2);
export function theirsFor(f: BFrame): Moment {
  const bi = beatOf(f); const ob = OUR_BEATS[bi]; const tb = THEIR_BEATS[bi];
  const tp = tb.start + ((f.start - ob.start) / (ob.end - ob.start || 1)) * (tb.end - tb.start);
  const fw = new Set(norm(f.says));
  let best = momentAt(tp); let score = -1;
  for (const m of MOMENTS) {
    const ov = norm(m.says).filter((w) => fw.has(w)).length;
    const s = ov * 10 - Math.abs(m.t - tp) / 10;
    if (ov > 1 && s > score) { score = s; best = m; }
  }
  return best;
}

// ---------------------------------------------------------------- script lines, timed by the voice (through the storyboard)
export type Line = { says: string; beat: string; start: number; end: number; n: number };
export const LINES: Line[] = (() => {
  let rule = 0;
  const raw = (D.make.script.beats as any[]).flatMap((b) => (b.lines as any[]).map((l) => {
    let beat = b.label as string;
    if (beat === "Proof") { const m = String(l.says).match(/^Rule (one|two|three|four|five|six)\b/i); if (m) rule = NUM[m[1].toLowerCase()]; beat = `Rule ${rule}`; }
    return { says: l.says as string, beat };
  }));
  const out: Line[] = [];
  for (const b of OUR_BEATS) {
    const ls = raw.filter((l) => l.beat === b.label);
    const fl = b.frames.map((f) => f.says.length + 1); const ft = fl.reduce((a, x) => a + x, 0);
    const lt = ls.reduce((a, l) => a + l.says.length + 1, 0);
    const at = (c: number) => { let acc = 0; for (let j = 0; j < b.frames.length; j++) { if (c <= acc + fl[j] || j === b.frames.length - 1) { const p = Math.min(1, Math.max(0, (c - acc) / fl[j])); return b.frames[j].start + p * (b.frames[j].end - b.frames[j].start); } acc += fl[j]; } return b.end; };
    let c = 0;
    for (const l of ls) { const s = at((c / lt) * ft); c += l.says.length + 1; out.push({ ...l, start: s, end: at((c / lt) * ft), n: out.length }); }
  }
  return out;
})();
export const SCRIPT_CHARS = LINES.map((l) => l.says).join(" ").length; // 1,516, the same as the voice
export const SCRIPT_WORDS = LINES.map((l) => l.says).join(" ").split(/\s+/).length;
export const HOOK = LINES.filter((l) => l.beat === "Hook").map((l) => l.says).join(" ");

/** Words as the voice said them (the storyboard's transcript), timed inside each frame by length. */
export type Word = { w: string; start: number; end: number; frame: number };
export const WORDS: Word[] = FRAMES.flatMap((f) => {
  const ws = f.says.split(/\s+/).filter(Boolean); const tot = ws.reduce((a, w) => a + w.length + 1, 0); let c = 0;
  return ws.map((w) => { const s = f.start + (c / tot) * (f.end - f.start); c += w.length + 1; return { w, start: s, end: f.start + (c / tot) * (f.end - f.start), frame: f.i }; });
});
/** Caption pills: 1 to 3 words at a time, never across a frame. */
export const CAPTIONS: { text: string; start: number; end: number }[] = (() => {
  const out: { text: string; start: number; end: number }[] = [];
  for (const f of FRAMES) {
    const ws = WORDS.filter((w) => w.frame === f.i);
    for (let i = 0; i < ws.length; i += 3) { const g = ws.slice(i, i + 3); out.push({ text: g.map((w) => w.w).join(" "), start: g[0].start, end: g[g.length - 1].end }); }
  }
  return out;
})();

// ---------------------------------------------------------------- small drawing helpers
export const nz = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

/** A voice waveform: bars, louder inside words, quieter at frame edges. Purely a picture of the sound. */
export function Wave({ w, h, from = 0, to = OUR_SECS, played, color = "rgba(247,247,242,.38)", playedColor = C.mint, bar = 2, gap = 1.5, style }: { w: number; h: number; from?: number; to?: number; played?: number; color?: string; playedColor?: string; bar?: number; gap?: number; style?: CSSProperties }) {
  const n = Math.floor(w / (bar + gap));
  const bars = Array.from({ length: n }, (_, i) => {
    const t = from + ((i + 0.5) / n) * (to - from);
    const fr = FRAMES.find((f) => t >= f.start && t < f.end);
    const edge = fr ? Math.min(t - fr.start, fr.end - t) : 0;
    const env = fr ? Math.min(1, edge / 0.18) : 0.1;
    const a = (0.18 + 0.82 * (0.35 + 0.65 * nz(Math.round(t * 22)))) * (0.25 + 0.75 * env);
    return { a, t };
  });
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", ...style }}>
      {bars.map((b, i) => { const bh = Math.max(2, b.a * h); return <rect key={i} x={i * (bar + gap)} y={(h - bh) / 2} width={bar} height={bh} rx={bar / 2} fill={played != null && b.t <= played ? playedColor : color} />; })}
    </svg>
  );
}

// ---------------------------------------------------------------- the stepper
export type StepId = "theirs" | "idea" | "script" | "voice" | "board" | "video";
export type SState = "done" | "now" | "update" | "todo" | "live";
export const STEPS: { id: StepId; label: string; href: string }[] = [
  { id: "theirs", label: "Their video", href: "/v12/make/theirs" },
  { id: "idea", label: "Idea", href: "/v12/make/idea" },
  { id: "script", label: "Script", href: "/v12/make/script" },
  { id: "voice", label: "Voice", href: "/v12/make/voice" },
  { id: "board", label: "Storyboard", href: "/v12/make/storyboard" },
  { id: "video", label: "Your video", href: "/v12/make/video" },
];
export function statesAt(at: StepId, over: Partial<Record<StepId, SState>> = {}): Record<StepId, SState> {
  const i = STEPS.findIndex((s) => s.id === at);
  const o = {} as Record<StepId, SState>;
  STEPS.forEach((s, j) => { o[s.id] = j < i ? "done" : j === i ? "now" : "todo"; });
  return { ...o, ...over };
}
export function StepIcon({ st, n, dark }: { st: SState; n: number; dark?: boolean }) {
  const s = 20;
  const base: CSSProperties = { width: s, height: s, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 };
  if (st === "done") return <span style={{ ...base, background: dark ? C.mint : C.forest }}><Check size={11} weight="bold" color={dark ? C.ink : "#fff"} /></span>;
  if (st === "now") return <span className="mono" style={{ ...base, background: dark ? C.stone : C.ink, color: dark ? C.ink : C.stone, fontSize: 11 }}>{n}</span>;
  if (st === "live") return <span style={{ ...base, background: dark ? "rgba(155,227,191,.14)" : "#E6F0EA" }}><span className="live-dot" style={{ background: dark ? C.mint : C.forest }} /></span>;
  if (st === "update") return <span style={{ ...base, background: C.clayBg, border: "1px solid #E2CDB8" }}><span style={{ width: 7, height: 7, borderRadius: 99, background: C.clay }} /></span>;
  return <span className="mono" style={{ ...base, border: `1px solid ${dark ? "rgba(247,247,242,.25)" : C.strong}`, color: dark ? C.sMuted : C.faint, fontSize: 11 }}>{n}</span>;
}
export function Stepper({ states, style }: { states: Record<StepId, SState>; style?: CSSProperties }) {
  return (
    <div className="flex items-stretch" style={{ height: 48, borderBottom: `1px solid ${C.line}`, ...style }}>
      {STEPS.map((s, i) => {
        const st = states[s.id];
        return (
          <Fragment key={s.id}>
            {i > 0 && <div className="flex items-center" style={{ flex: 1, padding: "0 14px" }}><div style={{ height: 1, width: "100%", background: states[STEPS[i - 1].id] === "done" && st !== "todo" ? "#A9C7B5" : C.line }} /></div>}
            <a href={s.href} className="flex items-center gap-2" style={{ position: "relative", fontSize: 14, fontWeight: st === "now" || st === "live" ? 600 : 500, color: st === "todo" ? C.faint : C.ink, whiteSpace: "nowrap" }}>
              <StepIcon st={st} n={i + 1} />
              {s.label}
              {st === "update" && <span className="mono" style={{ fontSize: 11, color: C.clay }}>Update</span>}
              {(st === "now" || st === "live") && <span style={{ position: "absolute", left: 0, right: 0, bottom: -1, height: 2, borderRadius: 2, background: C.forest }} />}
            </a>
          </Fragment>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- their video, always on the left
export function TheirsColumn({ hi }: { hi?: number | null }) {
  const W = 232;
  return (
    <div className="flex flex-col" style={{ width: W, flexShrink: 0 }}>
      <Label style={{ marginBottom: 10 }}>Their video</Label>
      <div style={{ position: "relative" }}>
        <Cover f={FIND} w={W} />
        <span style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", width: 56, height: 56, borderRadius: 99, background: "rgba(11,12,10,.55)", backdropFilter: "blur(6px)", display: "inline-flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 0 1px rgba(255,255,255,.25)" }}><Play size={22} weight="fill" color="#fff" style={{ marginLeft: 3 }} /></span>
        <span className="mono" style={{ position: "absolute", right: 8, bottom: 8, color: "#fff", fontSize: 11, lineHeight: "16px", padding: "0 6px", borderRadius: 6, background: "rgba(11,12,10,.55)" }}>{tm(THEIR_SECS)}</span>
      </div>
      <div className="flex items-center gap-2.5" style={{ marginTop: 12 }}>
        <Avatar src={FIND.pic} s={32} name={FIND.name} />
        <div className="min-w-0">
          <div className="clamp1" style={{ fontSize: 14, fontWeight: 600, lineHeight: "18px" }}>{FIND.name}</div>
          <div className="mono" style={{ fontSize: 12, color: C.muted }}>{times(FIND.over)} their average</div>
        </div>
      </div>
      <div style={{ marginTop: 20 }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 6 }}><Label>Their beats</Label><span className="t-tiny faint">{THEIR_BEATS.length} beats</span></div>
        {THEIR_BEATS.map((b, i) => {
          const on = hi === i;
          return (
            <div key={b.label} className="flex items-center gap-2.5" style={{ height: 34, padding: "0 8px", margin: "0 -8px", borderRadius: 8, background: on ? "#fff" : "transparent", boxShadow: on ? `inset 0 0 0 1px ${C.line}` : undefined }}>
              <img src={bdThumb(b.moments[0].thumb)} alt="" style={{ width: 16, height: 28, objectFit: "cover", borderRadius: 3, flexShrink: 0, display: "block", background: C.warm }} />
              <span className="clamp1" style={{ fontSize: 13, fontWeight: on ? 600 : 500 }}>{b.label}</span>
              <span className="mono" style={{ marginLeft: "auto", fontSize: 11, color: on ? C.ink : C.faint }}>{tm(b.start)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Ask Petri (right column)
export type Msg = { who: "you" | "petri"; body: ReactNode; cost?: string; meta?: string };
export type Version = { tag: string; what: string; meta: string; on?: boolean };
export function PetriSays({ children, cost, meta }: { children: ReactNode; cost?: string; meta?: string }) {
  return (
    <div className="flex gap-2.5">
      <span style={{ width: 26, height: 26, borderRadius: 99, background: C.warm, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><PetriMark s={15} /></span>
      <div className="min-w-0 flex-1" style={{ fontSize: 13, lineHeight: "19px", paddingTop: 3 }}>
        {children}
        {(cost || meta) && <div className="flex items-center gap-2" style={{ marginTop: 6 }}>{cost && <span className="mono" style={{ fontSize: 11, color: C.muted, background: C.warm, padding: "1px 6px", borderRadius: 6 }}>{cost}</span>}{meta && <span className="t-tiny faint">{meta}</span>}</div>}
      </div>
    </div>
  );
}
export function YouSay({ children, meta }: { children: ReactNode; meta?: string }) {
  return (
    <div className="flex flex-col items-end">
      <div style={{ maxWidth: 236, background: C.warm, borderRadius: "14px 14px 4px 14px", padding: "8px 12px", fontSize: 13, lineHeight: "19px" }}>{children}</div>
      {meta && <span className="t-tiny faint" style={{ marginTop: 4 }}>{meta}</span>}
    </div>
  );
}
export function AskBox({ placeholder = "Ask for a change in plain words", chips = [], dark }: { placeholder?: string; chips?: ReactNode[]; dark?: boolean }) {
  return (
    <div className="flex flex-col gap-2.5">
      {chips.length > 0 && <div className="flex flex-wrap gap-1.5">{chips.map((c, i) => <span key={i} className="inline-flex items-center" style={{ minHeight: 28, padding: "4px 10px", borderRadius: 999, fontSize: 12, lineHeight: "16px", fontWeight: 500, background: dark ? "rgba(247,247,242,.08)" : "#fff", border: `1px solid ${dark ? C.sLine : C.strong}`, color: dark ? C.stone : C.ink }}>{c}</span>)}</div>}
      <div className="flex items-center gap-2" style={{ height: 44, padding: "0 6px 0 14px", borderRadius: 12, background: dark ? "rgba(247,247,242,.06)" : C.warm, border: `1px solid ${dark ? C.sLine : "transparent"}` }}>
        <span className="flex-1 clamp1" style={{ fontSize: 13, color: dark ? C.sMuted : C.faint }}>{placeholder}</span>
        <span style={{ width: 32, height: 32, borderRadius: 9, background: dark ? C.stone : C.ink, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><ArrowUp size={15} weight="bold" color={dark ? C.ink : C.stone} /></span>
      </div>
    </div>
  );
}
export function Versions({ items, title = "Versions" }: { items: Version[]; title?: string }) {
  return (
    <div>
      <Label style={{ marginBottom: 8 }}>{title}</Label>
      <div className="flex flex-col">
        {items.map((v, i) => (
          <div key={i} className="flex items-center gap-2.5" style={{ height: 34, borderTop: i ? `1px solid ${C.line}` : undefined }}>
            <span className="mono" style={{ minWidth: 26, height: 20, padding: "0 6px", borderRadius: 6, fontSize: 11, lineHeight: "20px", textAlign: "center", background: v.on ? C.ink : C.warm, color: v.on ? C.stone : C.muted }}>{v.tag}</span>
            <span className="clamp1 flex-1" style={{ fontSize: 13, fontWeight: v.on ? 600 : 500 }}>{v.what}</span>
            <span className="mono" style={{ fontSize: 11, color: C.faint }}>{v.meta}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
export function AskPetri({ title = "Ask Petri", msgs, chips, placeholder, versions, top, style }: { title?: string; msgs: Msg[]; chips?: ReactNode[]; placeholder?: string; versions?: Version[]; top?: ReactNode; style?: CSSProperties }) {
  return (
    <div className="card flex flex-col" style={{ padding: 20, gap: 16, flex: 1, ...style }}>
      <div className="flex items-center justify-between"><span style={{ fontSize: 15, fontWeight: 600 }}>{title}</span><span className="t-tiny faint">in plain words</span></div>
      {top}
      <div className="flex flex-col" style={{ gap: 14 }}>
        {msgs.map((m, i) => m.who === "you" ? <YouSay key={i} meta={m.meta}>{m.body}</YouSay> : <PetriSays key={i} cost={m.cost} meta={m.meta}>{m.body}</PetriSays>)}
      </div>
      <div style={{ flex: 1 }} />
      <AskBox chips={chips} placeholder={placeholder} />
      {versions && versions.length > 0 && <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 14 }}><Versions items={versions} /></div>}
    </div>
  );
}

/** The real "ask for a change": what was asked, and Petri's answer as the list of fixes it made. */
export const FIXES: { f: string; what: string }[] = [
  { f: "41", what: "$4,000 against $3,000, side by side" },
  { f: "43", what: "Spending against income, income struck out" },
  { f: "2", what: "A red cross, nothing over the title" },
  { f: "13", what: "No 65: the rest of the pay, unlabelled" },
  { f: "14, 18", what: "Rule cards show the title alone" },
  { f: "9, 53", what: "Lists name the six real rules" },
  { f: "26", what: "Months of costs on the calendar" },
];
export const FIXED_FRAMES = Array.from(new Set(FIXES.flatMap((x) => x.f.split(", ").map(Number)))).sort((a, b) => a - b);
export function ChangeThread({ rendered, compact }: { rendered?: boolean; compact?: boolean }) {
  if (compact) return (
    <>
      <YouSay meta={fmtTime(CHANGE.at)}><span className="clamp2">{CHANGE.ask}</span></YouSay>
      <PetriSays meta="redrawn on this Mac">
        <div style={{ fontWeight: 600 }}>Made your {FIXES.length} fixes</div>
        <div className="flex flex-wrap" style={{ gap: 4, marginTop: 6 }}>{FIXED_FRAMES.map((f) => <span key={f} className="mono" style={{ fontSize: 11, lineHeight: "18px", padding: "0 6px", borderRadius: 5, background: "#E6F0EA", color: C.forest }}>{f}</span>)}</div>
        <div style={{ marginTop: 6, fontSize: 12, lineHeight: "17px", color: C.clay }}>Frame 26 counts days 1 to 30. Preview it and frame 2.</div>
      </PetriSays>
    </>
  );
  return (
    <>
      <YouSay meta={fmtTime(CHANGE.at)}><span className="clamp3">{CHANGE.ask}</span></YouSay>
      <PetriSays meta="redrawn on this Mac">
        <div style={{ fontWeight: 600 }}>Made your {FIXES.length} fixes</div>
        <div className="flex flex-col" style={{ gap: 3, marginTop: 6 }}>
          {FIXES.map((x) => (
            <div key={x.f} className="flex gap-2" style={{ fontSize: 12, lineHeight: "17px" }}>
              <Check size={12} weight="bold" color={C.forest} style={{ marginTop: 3, flexShrink: 0 }} />
              <span className="mono" style={{ color: C.faint, minWidth: 40, flexShrink: 0 }}>{x.f}</span>
              <span className="clamp1">{x.what}</span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 8, fontSize: 12, lineHeight: "17px", color: C.clay }}>Frame 26 counts days 1 to 30. Preview it and frame 2.</div>
      </PetriSays>
      {rendered && <PetriSays meta={`${fmtTime(VIDEO.at)} · on this Mac`}><span style={{ fontWeight: 600 }}>v1 is ready.</span> {tm(VIDEO.secs)} long, made in {tm(VIDEO.ms / 1000)}.</PetriSays>}
    </>
  );
}

// ---------------------------------------------------------------- the studio layout
export const EYEBROW = `Make yours · like ${FIND.name}'s`;
export function Studio({ states, actions, banner, center, right, hi, title = TITLE }: { states: Record<StepId, SState>; actions?: ReactNode; banner?: ReactNode; center: ReactNode; right: ReactNode; hi?: number | null; title?: ReactNode }) {
  return (
    <Frame nav="make">
      <Header eyebrow={EYEBROW} title={title} actions={actions} />
      <Stepper states={states} style={{ marginTop: 16 }} />
      {banner}
      <div className="flex" style={{ gap: 20, marginTop: 24, alignItems: "stretch" }}>
        <TheirsColumn hi={hi} />
        <div className="flex min-w-0 flex-1 flex-col" style={{ gap: 16 }}>{center}</div>
        <div className="flex flex-col" style={{ width: 304, flexShrink: 0, gap: 16 }}>{right}</div>
      </div>
    </Frame>
  );
}

/** One line under the stepper when an earlier step changed: what changed, what needs an update, what it costs. */
export function UpdateBanner({ children, cost, undo = true }: { children: ReactNode; cost?: string; undo?: boolean }) {
  return (
    <div className="flex items-center gap-3" style={{ marginTop: 16, height: 44, padding: "0 8px 0 14px", borderRadius: 12, background: C.clayBg, border: "1px solid #E2CDB8" }}>
      <span style={{ width: 8, height: 8, borderRadius: 99, background: C.clay, flexShrink: 0 }} />
      <span className="flex-1 clamp1" style={{ fontSize: 14 }}>{children}</span>
      {cost && <span className="mono" style={{ fontSize: 12, color: C.clay }}>{cost}</span>}
      {undo && <Btn kind="ghost" size="sm">Undo</Btn>}
    </div>
  );
}

// ---------------------------------------------------------------- D13 · Make yours (the list)
export function MakeList() {
  const others = findsList().filter((f) => f.kind === "breakout" && f.id !== D.make.from && f.poster).slice(0, 7);
  const done = statesAt("video", { video: "done" });
  return (
    <Frame nav="make">
      <Header eyebrow="Your finds" title="Make yours" lead="Your version of a video that worked, made on this Mac." actions={<Btn kind="secondary">See what's working</Btn>} />
      <div style={{ marginTop: 28 }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 12 }}><Label>In the making · 1</Label></div>
        <Stage style={{ padding: 28, display: "flex", gap: 32, alignItems: "center" }}>
          <div className="flex items-center" style={{ gap: 14, flexShrink: 0 }}>
            <div style={{ position: "relative" }}>
              <Cover f={FIND} w={132} views={false} />
              <span className="mono" style={{ position: "absolute", left: 8, bottom: 8, color: "#fff", fontSize: 11 }}>Theirs · {tm(THEIR_SECS)}</span>
            </div>
            <ArrowRight size={20} color={C.sMuted} />
            <div style={{ position: "relative", width: 132, height: 235, borderRadius: 12, overflow: "hidden", boxShadow: "0 0 0 1px rgba(247,247,242,.18)" }}>
              <img src={still(0)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              <span className="mono" style={{ position: "absolute", left: 8, bottom: 8, fontSize: 11, color: C.ink, background: "rgba(255,255,255,.85)", padding: "0 6px", borderRadius: 6 }}>Yours · {tm(OUR_SECS)}</span>
              <span className="mono" style={{ position: "absolute", right: 8, top: 8, fontSize: 11, color: C.stone, background: C.ink, padding: "0 6px", borderRadius: 6 }}>v1</span>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="t-label" style={{ color: C.mint }}>Like {FIND.name}'s · {times(FIND.over)} their average</div>
            <div className="serif" style={{ fontSize: 32, lineHeight: "38px", marginTop: 10 }}>{TITLE}</div>
            <div className="flex items-center" style={{ gap: 18, marginTop: 20, flexWrap: "wrap" }}>
              {STEPS.map((s, i) => <span key={s.id} className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 500 }}><StepIcon st={done[s.id]} n={i + 1} dark />{s.label}</span>)}
            </div>
            <div className="mono" style={{ fontSize: 12, color: C.sMuted, marginTop: 18 }}>v1 ready · {tm(VIDEO.secs)} · 1080×1920 · {mb(VIDEO.bytes)} · made {fmtDay(VIDEO.at)} on this Mac</div>
          </div>
          <div className="flex flex-col items-end" style={{ gap: 10, flexShrink: 0, alignSelf: "flex-end" }}>
            <Btn size="lg" arrow>Open</Btn>
          </div>
        </Stage>
      </div>
      <div style={{ marginTop: 36 }}>
        <div className="flex items-end justify-between" style={{ marginBottom: 14 }}>
          <div><Label>Start from a find</Label><div className="t-small muted" style={{ marginTop: 6 }}>Breakouts on your topics, each ready to make yours</div></div>
          <span className="t-tiny faint">{others.length} of {findsList().filter((f) => f.kind === "breakout").length} breakouts</span>
        </div>
        <div className="flex" style={{ gap: 16 }}>
          {others.map((f) => (
            <div key={f.id} className="flex flex-col" style={{ width: 144 }}>
              <Cover f={f} w={144} />
              <div className="clamp1" style={{ fontSize: 13, fontWeight: 600, marginTop: 10, lineHeight: "18px" }}>{f.name}</div>
              <div className="mono" style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{times(f.over)} their average</div>
              <a className="flex items-center gap-1" style={{ marginTop: 8, fontSize: 13, fontWeight: 500, color: C.forest }}>Make one like it <ArrowRight size={13} weight="bold" /></a>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

export { k, KindChip, bdThumb };

// Make yours, live: the studio frame every step sits in. Desktop: their video on the left, the step in the
// middle, Ask Petri on the right (it moves under the step below 1320px, and their video becomes a strip below
// 1100px). Phone (under 900px): the same pieces stacked, the one primary button stuck to the bottom.
import { Fragment, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, CaretLeft, Check, Copy, Play } from "@phosphor-icons/react";
import { Avatar, Btn, Frame, Header, Label, MFrame, PetriMark, Watch, reelOf, times, to } from "./kit";
import { api } from "./live";
import { C, tm } from "./Make";
import { STEP_LIST, bdSrc, enc, stepName, type MakeM, type SState, type StepKey } from "./live-MakeKit";

export const stepHref = (M: MakeM, s: StepKey) => to(`/make/${enc(M.apiId)}/${s}`);

// ---------------------------------------------------------------- the stepper
export function StepIcon({ st, n }: { st: SState; n: number }) {
  const s = 20;
  const base: CSSProperties = { width: s, height: s, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 };
  if (st === "done") return <span style={{ ...base, background: C.forest }}><Check size={11} weight="bold" color="#fff" /></span>;
  if (st === "now") return <span className="mono" style={{ ...base, background: C.forest, color: "#fff", fontSize: 11 }}>{n}</span>;
  if (st === "live") return <span style={{ ...base, background: "#E6F0EA" }}><span className="live-dot" style={{ background: C.forest }} /></span>;
  if (st === "update") return <span style={{ ...base, background: C.clayBg, border: "1px solid #E2CDB8" }}><span style={{ width: 7, height: 7, borderRadius: 99, background: C.clay }} /></span>;
  return <span className="mono" style={{ ...base, border: `1px solid ${C.strong}`, color: C.faint, fontSize: 11 }}>{n}</span>;
}
function Stepper({ M, at, compact }: { M: MakeM; at: StepKey; compact?: boolean }) {
  const states = M.states(at);
  return (
    <div className="flex items-stretch no-scrollbar" style={{ height: 48, borderBottom: `1px solid ${C.line}`, marginTop: 16, overflowX: "auto" }}>
      {STEP_LIST.map((s, i) => {
        const st = states[s.id];
        return (
          <Fragment key={s.id}>
            {i > 0 && <div className="flex items-center" style={{ flex: 1, minWidth: compact ? 10 : 18, padding: compact ? "0 4px" : "0 12px" }}><div style={{ height: 1, width: "100%", background: states[STEP_LIST[i - 1].id] === "done" && st !== "todo" ? "#A9C7B5" : C.line }} /></div>}
            <Link to={stepHref(M, s.id)} className="flex items-center gap-2" style={{ position: "relative", fontSize: 14, fontWeight: st === "now" || st === "live" ? 600 : 500, color: st === "todo" ? C.faint : C.ink, whiteSpace: "nowrap", textDecoration: "none", flexShrink: 0 }}>
              <StepIcon st={st} n={i + 1} />
              {stepName(s.id, M.film, compact)}
              {st === "update" && <span className="mono" style={{ fontSize: 11, color: C.clay }}>Update</span>}
              {at === s.id && <span style={{ position: "absolute", left: 0, right: 0, bottom: -1, height: 2, borderRadius: 2, background: C.forest }} />}
            </Link>
          </Fragment>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- their video
function TheirCover({ M, w, radius = 12 }: { M: MakeM; w: number; radius?: number }) {
  const t = M.theirs;
  const [watch, setWatch] = useState(false);
  const [bad, setBad] = useState(false);
  const h = Math.round((w * 16) / 9);
  const poster = !bad && t?.poster ? t.poster : bdSrc(M.moments[0]?.thumb) || null;
  return (
    <div style={{ width: w, height: h, borderRadius: radius, overflow: "hidden", position: "relative", background: "#1B1B19", flexShrink: 0 }}>
      {poster && <img src={poster} alt="" onError={() => setBad(true)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
      {t && w >= 120 && <button type="button" aria-label="Play their video" onClick={() => setWatch(true)} style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", width: 56, height: 56, borderRadius: 99, background: "rgba(11,12,10,.55)", backdropFilter: "blur(6px)", display: "inline-flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 0 1px rgba(255,255,255,.25)" }}><Play size={22} weight="fill" color="#fff" style={{ marginLeft: 3 }} /></button>}
      {M.theirSecs > 0 && <span className="mono" style={{ position: "absolute", right: 6, bottom: 6, color: "#fff", fontSize: 11, lineHeight: "16px", padding: "0 6px", borderRadius: 6, background: "rgba(11,12,10,.55)" }}>{tm(M.theirSecs)}</span>}
      {watch && t && <Watch f={reelOf({ ...t, poster: t.poster ?? poster })} onClose={() => setWatch(false)} />}
    </div>
  );
}
function Creator({ M, s = 32 }: { M: MakeM; s?: number }) {
  const t = M.theirs;
  if (!t) return null;
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Avatar src={t.pic} s={s} name={t.name} />
      <div className="min-w-0">
        <div className="clamp1" style={{ fontSize: 14, fontWeight: 600, lineHeight: "18px" }}>{t.name}</div>
        {t.over != null && <div className="mono clamp1" style={{ fontSize: 12, color: C.muted }}>{times(t.over)} their average</div>}
      </div>
    </div>
  );
}
function BeatRow({ M, i, on, onBeat }: { M: MakeM; i: number; on: boolean; onBeat?: (i: number) => void }) {
  const b = M.beats[i];
  const inner = <>
    <img src={bdSrc(b.moments[0]?.thumb)} alt="" style={{ width: 16, height: 28, objectFit: "cover", borderRadius: 3, flexShrink: 0, display: "block", background: C.warm }} />
    <span className="clamp1" style={{ fontSize: 13, fontWeight: on ? 600 : 500 }}>{b.label}</span>
    <span className="mono" style={{ marginLeft: "auto", fontSize: 11, color: on ? C.ink : C.faint }}>{tm(b.start)}</span>
  </>;
  const st: CSSProperties = { height: 34, padding: "0 8px", margin: "0 -8px", borderRadius: 8, background: on ? "#fff" : "transparent", boxShadow: on ? `inset 0 0 0 1px ${C.line}` : undefined, width: "calc(100% + 16px)", textAlign: "left" };
  return onBeat ? <button type="button" onClick={() => onBeat(i)} className="flex items-center gap-2.5 v12-nav" style={st}>{inner}</button> : <div className="flex items-center gap-2.5" style={st}>{inner}</div>;
}
export function TheirsColumn({ M, hi, onBeat, w = 232 }: { M: MakeM; hi?: number | null; onBeat?: (i: number) => void; w?: number }) {
  return (
    <div className="flex flex-col" style={{ width: w, flexShrink: 0 }}>
      <Label style={{ marginBottom: 10 }}>Their video</Label>
      <TheirCover M={M} w={w} />
      <div style={{ marginTop: 12 }}><Creator M={M} /></div>
      {M.beats.length > 0 ? (
        <div style={{ marginTop: 20 }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 6 }}><Label>Their beats</Label><span className="t-tiny faint">{M.beats.length} beats</span></div>
          {M.beats.map((_, i) => <BeatRow key={i} M={M} i={i} on={hi === i} onBeat={onBeat} />)}
        </div>
      ) : M.running(M.jobs.breakdown) ? (
        <div className="flex items-center gap-2" style={{ marginTop: 18, fontSize: 13, color: C.muted }}><span className="live-dot" style={{ background: C.forest }} />Reading their video</div>
      ) : null}
    </div>
  );
}
/** Their video as one row: the cover, the creator, then the beats as chips you can scroll. */
export function TheirsStrip({ M, hi, onBeat, phone }: { M: MakeM; hi?: number | null; onBeat?: (i: number) => void; phone?: boolean }) {
  return (
    <div className="card flex items-center" style={{ padding: 12, gap: 12, margin: phone ? "12px 12px 0" : "20px 0 0" }}>
      <TheirCover M={M} w={phone ? 48 : 54} radius={8} />
      <div className="flex min-w-0 flex-col" style={{ gap: 8, flex: 1 }}>
        <div className="flex items-center justify-between gap-2"><Creator M={M} s={26} />{M.theirSecs > 0 && <span className="mono" style={{ fontSize: 11, color: C.faint, flexShrink: 0 }}>{M.beats.length ? `${M.beats.length} beats · ` : ""}{tm(M.theirSecs)}</span>}</div>
        {M.beats.length > 0 && (
          <div className="flex no-scrollbar" style={{ gap: 6, overflowX: "auto" }}>
            {M.beats.map((b, i) => {
              const on = hi === i;
              const inner = <><img src={bdSrc(b.moments[0]?.thumb)} alt="" style={{ width: 12, height: 21, objectFit: "cover", borderRadius: 2 }} /><span style={{ fontSize: 12, fontWeight: on ? 600 : 500 }}>{b.label}</span><span className="mono" style={{ fontSize: 10.5, color: on ? C.stone : C.faint }}>{tm(b.start)}</span></>;
              const st: CSSProperties = { height: 30, padding: "0 10px 0 5px", borderRadius: 99, background: on ? C.ink : C.warm, color: on ? C.stone : C.ink, flexShrink: 0, whiteSpace: "nowrap" };
              return onBeat ? <button key={i} type="button" onClick={() => onBeat(i)} className="inline-flex items-center gap-1.5" style={st}>{inner}</button> : <span key={i} className="inline-flex items-center gap-1.5" style={st}>{inner}</span>;
            })}
          </div>
        )}
        {!M.beats.length && M.running(M.jobs.breakdown) && <span className="flex items-center gap-2" style={{ fontSize: 12, color: C.muted }}><span className="live-dot" style={{ background: C.forest }} />Reading their video</span>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Ask Petri (right column)
export function PetriSays({ children, cost, meta }: { children: ReactNode; cost?: string; meta?: string }) {
  return (
    <div className="flex gap-2.5">
      <span style={{ width: 26, height: 26, borderRadius: 99, background: C.warm, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><PetriMark s={15} /></span>
      <div className="min-w-0 flex-1" style={{ fontSize: 13, lineHeight: "19px", paddingTop: 3 }}>
        {children}
        {(cost || meta) && <div className="flex flex-wrap items-center gap-2" style={{ marginTop: 6 }}>{cost && <span className="mono" style={{ fontSize: 11, color: C.muted, background: C.warm, padding: "1px 6px", borderRadius: 6 }}>{cost}</span>}{meta && <span className="t-tiny faint">{meta}</span>}</div>}
      </div>
    </div>
  );
}
export function YouSay({ children, meta }: { children: ReactNode; meta?: string }) {
  return (
    <div className="flex flex-col items-end">
      <div style={{ maxWidth: "88%", background: C.warm, borderRadius: "14px 14px 4px 14px", padding: "8px 12px", fontSize: 13, lineHeight: "19px" }}>{children}</div>
      {meta && <span className="t-tiny faint" style={{ marginTop: 4 }}>{meta}</span>}
    </div>
  );
}
/** The column's card: Petri's notes, and (where Petri can act on it) a box to ask for a change. */
export function AskCard({ title = "Ask Petri", sub = "in plain words", children, box, foot, style }: { title?: string; sub?: string; children?: ReactNode; box?: ReactNode; foot?: ReactNode; style?: CSSProperties }) {
  return (
    <div className="card flex flex-col" style={{ padding: 20, gap: 16, ...style }}>
      <div className="flex items-center justify-between"><span style={{ fontSize: 15, fontWeight: 600 }}>{title}</span><span className="t-tiny faint">{sub}</span></div>
      {children && <div className="flex flex-col" style={{ gap: 14 }}>{children}</div>}
      {box}
      {foot && <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 14 }}>{foot}</div>}
    </div>
  );
}
/** A real input: chips fill it, Enter (or the arrow) sends. */
export function AskInput({ value, onChange, onSend, placeholder, chips = [], busy, disabled }: { value: string; onChange: (s: string) => void; onSend: () => void; placeholder: string; chips?: string[]; busy?: boolean; disabled?: boolean }) {
  const off = disabled || busy || !value.trim();
  return (
    <div className="flex flex-col gap-2.5">
      {chips.length > 0 && <div className="flex flex-wrap gap-1.5">{chips.map((c) => <button key={c} type="button" onClick={() => onChange(c)} className="inline-flex items-center" style={{ minHeight: 28, padding: "4px 10px", borderRadius: 999, fontSize: 12, lineHeight: "16px", fontWeight: 500, background: "#fff", border: `1px solid ${C.strong}`, color: C.ink }}>{c}</button>)}</div>}
      <div className="flex items-end gap-2" style={{ minHeight: 44, padding: "6px 6px 6px 14px", borderRadius: 12, background: C.warm }}>
        <textarea value={value} rows={value.length > 60 ? 3 : 1} disabled={disabled || busy} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (!off) onSend(); } }} placeholder={placeholder}
          style={{ flex: 1, resize: "none", background: "transparent", border: "none", outline: "none", fontSize: 13, lineHeight: "19px", padding: "6px 0", color: C.ink, fontFamily: "inherit" }} />
        <button type="button" aria-label="Send" disabled={off} onClick={onSend} style={{ width: 32, height: 32, borderRadius: 9, background: off ? C.strong : C.ink, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><ArrowUp size={15} weight="bold" color={C.stone} /></button>
      </div>
    </div>
  );
}

/** One line under the stepper when an earlier step changed: what changed, what needs an update, what it costs. */
export function UpdateBanner({ children, cost, action }: { children: ReactNode; cost?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3" style={{ marginTop: 16, minHeight: 44, padding: "6px 8px 6px 14px", borderRadius: 12, background: C.clayBg, border: "1px solid #E2CDB8" }}>
      <span style={{ width: 8, height: 8, borderRadius: 99, background: C.clay, flexShrink: 0 }} />
      <span className="min-w-0 flex-1" style={{ fontSize: 14, lineHeight: "20px" }}>{children}</span>
      {cost && <span className="mono" style={{ fontSize: 12, color: C.clay }}>{cost}</span>}
      {action}
    </div>
  );
}

// ---------------------------------------------------------------- the frames
export type StudioProps = { M: MakeM; at: StepKey; phone?: boolean; actions?: ReactNode; bottom?: ReactNode; banner?: ReactNode; center: ReactNode; right?: ReactNode; hi?: number | null; onBeat?: (i: number) => void; winW: number };
type Tool = { id: string; name: string; why: string; command: string; ready: boolean };
let toolsSeen: Promise<Tool[]> | null = null;
/** What this Mac still needs to make a video, each with the one command that installs it.
 *  Draws nothing when everything is there. */
function Needs({ phone }: { phone?: boolean }) {
  const [missing, setMissing] = useState<Tool[]>([]);
  const [copied, setCopied] = useState("");
  useEffect(() => {
    toolsSeen ??= api<{ tools: Tool[] }>("/api/tools").then((r) => r.tools).catch(() => []);
    let live = true;
    toolsSeen.then((t) => live && setMissing(t.filter((x) => !x.ready)));
    return () => { live = false; };
  }, []);
  if (!missing.length) return null;
  const copy = (t: Tool) => navigator.clipboard?.writeText(t.command).then(() => { setCopied(t.id); setTimeout(() => setCopied(""), 1600); }).catch(() => {});
  return (
    <div style={{ marginTop: phone ? 12 : 20, background: "#fff", border: `1px solid ${C.line}`, borderLeft: "4px solid #B07A52", borderRadius: 16, padding: phone ? "16px 16px" : "20px 24px" }}>
      <div style={{ fontSize: 17, fontWeight: 600, lineHeight: "24px" }}>Petri makes your video on this Mac. It needs {missing.length === 1 ? missing[0].name : `${missing.length} things`} first.</div>
      <div style={{ fontSize: 14, lineHeight: "20px", color: C.muted, marginTop: 4 }}>Run {missing.length === 1 ? "this" : "each"} in Terminal from the Petri folder, then open this page again.</div>
      <div className="flex flex-col" style={{ gap: 12, marginTop: 14 }}>
        {missing.map((t) => (
          <div key={t.id} className={phone ? "flex flex-col" : "flex items-center"} style={{ gap: phone ? 8 : 16 }}>
            <div style={{ width: phone ? undefined : 220, flexShrink: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{t.name}</div>
              <div style={{ fontSize: 13, lineHeight: "18px", color: C.muted }}>{t.why}</div>
            </div>
            <code className="mono min-w-0 flex-1" style={{ fontSize: 12, lineHeight: "18px", background: C.warm, borderRadius: 8, padding: "8px 10px", wordBreak: "break-all" }}>{t.command}</code>
            <div className="flex-none"><Btn kind="secondary" size="sm" icon={copied === t.id ? <Check size={14} /> : <Copy size={14} />} onClick={() => copy(t)}>{copied === t.id ? "Copied" : "Copy"}</Btn></div>
          </div>
        ))}
      </div>
    </div>
  );
}
export function Studio(p: StudioProps) {
  return p.phone ? <PhoneStudio {...p} /> : <DeskStudio {...p} />;
}
function DeskStudio({ M, at, actions, banner, center, right, hi, onBeat, winW }: StudioProps) {
  const mode = winW >= 1320 ? 3 : winW >= 1100 ? 2 : 1;
  const name = M.theirs?.name;
  return (
    <Frame nav="make">
      <Header eyebrow={<Link to={to("/make")} style={{ color: "inherit", textDecoration: "none" }}>Make yours{name ? ` · like ${name}'s` : ""}</Link>} title={M.title} actions={actions} style={{ minHeight: 0, flexWrap: mode === 1 ? "wrap" : undefined, rowGap: 12 }} />
      <Stepper M={M} at={at} compact={mode === 1} />
      <Needs />
      {banner}
      {mode === 1 && <TheirsStrip M={M} hi={hi} onBeat={onBeat} />}
      <div className="flex" style={{ gap: 20, marginTop: mode === 1 ? 16 : 24, alignItems: "flex-start" }}>
        {mode > 1 && <TheirsColumn M={M} hi={hi} onBeat={onBeat} w={mode === 3 ? 232 : 196} />}
        <div className="flex min-w-0 flex-1 flex-col" style={{ gap: 16 }}>
          {center}
          {mode < 3 && right && <div className="flex flex-col" style={{ gap: 16 }}>{right}</div>}
        </div>
        {mode === 3 && right && <div className="flex flex-col" style={{ width: 304, flexShrink: 0, gap: 16 }}>{right}</div>}
      </div>
    </Frame>
  );
}
function PhoneStudio({ M, at, bottom, banner, center, right, hi, onBeat }: StudioProps) {
  const states = M.states(at);
  const i = STEP_LIST.findIndex((s) => s.id === at);
  return (
    <MFrame tabs tab="make" bottom={bottom}>
      <div style={{ padding: "14px 16px 0" }}>
        <Link to={to("/make")} className="flex items-center gap-1.5" style={{ textDecoration: "none" }}><CaretLeft size={14} color={C.forest} /><span className="t-label" style={{ color: C.forest }}>Make yours · step {i + 1} of 6</span></Link>
        <div className="flex items-end justify-between gap-3" style={{ marginTop: 8 }}>
          <h1 className="t-title">{stepName(STEP_LIST[i].id, M.film)}</h1>
          <span className="mono clamp1" style={{ fontSize: 11, color: C.faint, paddingBottom: 6, minWidth: 0 }}>{M.title}</span>
        </div>
        <div className="flex" style={{ gap: 4, marginTop: 12 }}>
          {STEP_LIST.map((s) => <Link key={s.id} to={stepHref(M, s.id)} aria-label={stepName(s.id, M.film)} style={{ flex: 1, height: 20, display: "flex", alignItems: "center" }}><span style={{ width: "100%", height: 4, borderRadius: 4, background: s.id === at ? C.ink : states[s.id] === "update" ? C.clay : states[s.id] === "done" ? C.forest : states[s.id] === "live" ? C.mint : C.line }} /></Link>)}
        </div>
      </div>
      <div style={{ padding: "0 12px" }}><Needs phone /></div>
      {banner && <div style={{ padding: "0 12px" }}>{banner}</div>}
      <TheirsStrip M={M} hi={hi} onBeat={onBeat} phone />
      <div className="flex flex-col" style={{ gap: 12, padding: "12px 12px 0" }}>{center}{right}</div>
      <div style={{ height: 16 }} />
    </MFrame>
  );
}

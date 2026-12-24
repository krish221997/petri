// Make yours, live: the six steps. Every step reads the live make (useMake) and every edit saves to Petri's
// server; a later step that an edit dated shows "Update", with its cost where money is spent (ElevenLabs
// characters, a fal price). Claude Code and Remotion run on this Mac and carry no cost tag.
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ArrowCounterClockwise, Check, Copy, DownloadSimple, FilmSlate, FolderOpen, MagicWand, Minus, MusicNotes, PencilSimple, Plus, Sparkle, UserFocus, VideoCamera, Waveform, X } from "@phosphor-icons/react";
import { Btn, D, Label, PLATFORM_NAME, Stage, k, to, useD } from "./kit";
import { loadView } from "./live";
import { C, tm } from "./Make";
import { AskCard, AskInput, PetriSays, Studio, UpdateBanner, YouSay, stepHref, type StudioProps } from "./live-MakeShell";
import { ErrLine, JobSteps, LinkBtn, MK, PlayDot, bdSrc, chars, errText, fmtDay, fmtTime, mb, n2, shortVoice, sigWords, useAct, useBoxW, useProgress, voiceDesc, type LFrame, type LMoment, type MakeM, type Prices, type StepKey, type Voice } from "./live-MakeKit";

type StepProps = { M: MakeM; phone?: boolean; winW: number };
type Shell = Omit<StudioProps, "M" | "phone" | "winW" | "at">;
const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** The step's one primary action, top right on desktop and stuck to the bottom on the phone. */
function useShell({ M, phone, winW }: StepProps, at: StepKey) {
  return (p: Shell & { primary?: ReactNode; secondary?: ReactNode }) => (
    <Studio M={M} phone={phone} winW={winW} at={at} {...p}
      actions={p.actions ?? <>{p.secondary}{p.primary}</>}
      bottom={p.bottom ?? (p.primary ? <div className="flex gap-2">{p.secondary && <div className="flex-none">{p.secondary}</div>}<div className="flex-1 [&>*]:w-full">{p.primary}</div></div> : undefined)} />
  );
}
/** A forward link that looks like the primary button. */
function Next({ M, to: step, children }: { M: MakeM; to: StepKey; children: ReactNode }) {
  const nav = useNavigate();
  return <Btn arrow onClick={() => nav(stepHref(M, step))}>{children}</Btn>;
}
/** One quiet line, one serif sentence, one action: what a step looks like before it has anything. */
function Empty({ art, line, children, dark = false }: { art: string; line: ReactNode; children?: ReactNode; dark?: boolean }) {
  return (
    <Stage night={dark} style={{ padding: "40px 28px", minHeight: 300, display: "flex", flexDirection: "column", justifyContent: "center", gap: 18, background: dark ? undefined : "#fff", color: dark ? undefined : C.ink, border: dark ? undefined : `1px solid ${C.line}` }}>
      <div className="serif" style={{ fontSize: 26, lineHeight: "33px", maxWidth: 460, position: "relative" }}>{line}</div>
      {children && <div className="flex flex-col items-start" style={{ gap: 14, position: "relative" }}>{children}</div>}
    </Stage>
  );
}
/** A step before it has anything: one sentence, the steps Petri will run, the step's button (inside the card on
 *  desktop; the phone keeps it stuck to the bottom), and a preview built from this make's own data. */
function Before({ phone, line, steps, live, action, note, preview, children }: { phone?: boolean; line: ReactNode; steps?: string[]; live?: boolean; action?: ReactNode; note?: ReactNode; preview?: ReactNode; children?: ReactNode }) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 24, padding: phone ? "24px 20px" : 32, display: "grid", gridTemplateColumns: phone || !preview ? "minmax(0, 1fr)" : "minmax(300px, 5fr) minmax(0, 7fr)", gap: phone ? 28 : 48, alignItems: "start" }}>
      <div className="flex flex-col" style={{ gap: 22, minWidth: 0 }}>
        <div className="serif" style={{ fontSize: 26, lineHeight: "33px", maxWidth: 480 }}>{line}</div>
        {steps && (
          <ol className="flex flex-col" style={{ gap: 10, margin: 0, padding: 0, listStyle: "none" }}>
            {steps.map((x, i) => (
              <li key={x} className="flex items-center gap-3" style={{ fontSize: 15, lineHeight: "22px" }}>
                <span className="mono" style={{ width: 22, height: 22, borderRadius: 99, border: `1px solid ${C.strong}`, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: C.muted, flexShrink: 0 }}>{i + 1}</span>{x}
              </li>
            ))}
          </ol>
        )}
        {((action && !phone) || note) && (
          <div className="flex items-center flex-wrap" style={{ gap: "10px 16px" }}>
            {!phone && action}
            {note && <span className="flex items-center gap-2 t-small muted">{live && <span className="live-dot" style={{ background: C.forest }} />}{note}</span>}
          </div>
        )}
        {children}
      </div>
      {preview && <div style={{ minWidth: 0 }}>{preview}</div>}
    </div>
  );
}
/** A preview's heading row: a label, and a quiet fact on the right. */
const PreviewHead = ({ label, meta }: { label: ReactNode; meta?: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-3" style={{ marginBottom: 10 }}><Label>{label}</Label>{meta && <span className="mono" style={{ fontSize: 11, color: C.faint, whiteSpace: "nowrap" }}>{meta}</span>}</div>
);
const beatThumb = (M: MakeM, bi: number) => bdSrc(M.beats[bi]?.moments[0]?.thumb) || null;
/** Their beats as rows (picture, name, when), each holding what goes in it: your script lines when there are
 *  some (timed once the voice has timed them), else what happens in theirs. */
function BeatRows({ M, timed }: { M: MakeM; timed?: boolean }) {
  const byBeat = new Map<number, typeof M.lines>();
  for (const l of M.lines) byBeat.set(l.beat, [...(byBeat.get(l.beat) ?? []), l]);
  const n = Math.max(M.beats.length, ...M.lines.map((l) => l.beat + 1), 0);
  const rows = Array.from({ length: n }, (_, bi) => ({ bi, b: M.beats[bi] ?? null, lines: byBeat.get(bi) ?? [] })).filter((r) => r.b || r.lines.length);
  return (
    <div className="flex flex-col" style={{ borderTop: `1px solid ${C.line}` }}>
      {rows.map(({ bi, b, lines }) => {
        const src = beatThumb(M, bi);
        return (
          <div key={bi} className="flex gap-4" style={{ padding: "14px 0", borderBottom: `1px solid ${C.line}` }}>
            <div style={{ width: 36, height: 64, borderRadius: 6, overflow: "hidden", background: C.warm, flexShrink: 0 }}>{src && <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}</div>
            <div style={{ width: 84, flexShrink: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 600, lineHeight: "22px" }}>{lines[0]?.label ?? b?.label}</div>
              {b && <div className="mono" style={{ fontSize: 11, color: C.faint }}>theirs {tm(b.start)}</div>}
            </div>
            <div className="flex-1 flex flex-col" style={{ gap: 8, minWidth: 0 }}>
              {lines.length ? lines.map((l) => (
                <div key={l.k} className="flex gap-3">
                  {timed && <span className="mono" style={{ fontSize: 12, lineHeight: "22px", color: C.faint, width: 34, flexShrink: 0 }}>{l.start != null ? tm(l.start) : ""}</span>}
                  <span style={{ fontSize: 15, lineHeight: "22px" }}>{l.says}</span>
                </div>
              )) : <span className="clamp3" style={{ fontSize: 14, lineHeight: "21px", color: C.muted }}>{b?.note}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
/** Chips in a row under a small heading (the idea's features, your site's features). */
const ChipRow = ({ label, items }: { label: string; items: string[] }) => (items.length ? (
  <div style={{ marginTop: 18 }}>
    <PreviewHead label={label} />
    <div className="flex flex-wrap" style={{ gap: 6 }}>{items.map((x) => <span key={x} style={{ fontSize: 13, lineHeight: "18px", padding: "5px 10px", borderRadius: 99, background: C.warm }}>{x}</span>)}</div>
  </div>
) : null);
/** The storyboard's stills, small, filling the width; the last tile says how many more. */
function StillStrip({ M }: { M: MakeM }) {
  const [box, w] = useBoxW<HTMLDivElement>(520);
  const per = Math.max(6, Math.floor((w + 6) / (54 + 6)));
  const n = M.frames.length;
  const show = n > per * 2 ? per * 2 - 1 : n;
  return (
    <div ref={box} style={{ display: "grid", gridTemplateColumns: `repeat(${per}, minmax(0, 1fr))`, gap: 6 }}>
      {M.frames.slice(0, show).map((f, i) => {
        const src = M.still(i);
        return <div key={f.i} style={{ aspectRatio: "9 / 16", borderRadius: 6, overflow: "hidden", background: C.warm }}>{src && <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}</div>;
      })}
      {n > show && <div className="mono" style={{ aspectRatio: "9 / 16", borderRadius: 6, background: C.warm, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: C.muted }}>+{n - show}</div>}
    </div>
  );
}
/** What the idea is drafted from: their beats, and what your site sells. */
function IdeaReads({ M }: { M: MakeM }) {
  const d = useD();
  const feats = ((d.brief?.features ?? []) as any[]).filter((f) => f?.name && f.on !== false).sort((a, b) => Number(!!b.star) - Number(!!a.star)).map((f) => String(f.name)).slice(0, 10);
  return (
    <>
      <PreviewHead label="It reads their video" meta={`${M.beats.length} beats · ${tm(M.theirSecs)}`} />
      <BeatRows M={M} />
      <ChipRow label={`And what ${M.host ?? "your site"} sells`} items={feats} />
    </>
  );
}
// The steps the server's jobs run (pipelines/board.mjs startBoard / startRender), in the same words.
const BOARD_STEPS = ["Time every word of the voice", "Your Claude Code writes the plan and the Remotion code", "Check the code and draw every frame", "Claude Code looks at its frames and polishes"];
const RENDER_STEPS = ["Gather the voice, music, screens and fonts", "Draw every frame", "Save the video"];
const FILM_BOARD_STEPS = ["Hear every word of your take", "Your Claude Code writes everything around your take", "Check the code and draw every frame", "Claude Code looks at its frames and polishes"];

const busyLabel = (b: string | null, key: string, idle: string, doing: string) => (b === key ? doing : idle);

/** After an action that makes or changes a make: reload the make, and the site view (the rail and the Make yours list). */
const refresh = async (M: MakeM) => { await M.reload(); await loadView().catch(() => undefined); };

// ---------------------------------------------------------------- 1 · their video
const WAYS = [
  { route: "graphics", icon: MagicWand, t: "Claude Code + Remotion", d: "Your Claude Code writes the whole video in code, drawn like theirs", cost: "Your Claude plan" },
  { route: "film", icon: VideoCamera, t: "You on camera", d: "You film the human part; Claude Code builds everything around it" },
  // only when theirs needs a person, and never the default
  { route: "avatar", icon: UserFocus, t: "AI presenter", d: "A made-up face instead of you. Not recommended: real people do better", cost: "fal · per beat", ai: true },
] as const;
const KIND_NAME: Record<string, string> = { "person talking": "a person talking to camera", "drawn character": "drawn characters", number: "number cards", chart: "charts", "text card": "text cards", person: "a person on camera", screen: "app screens", footage: "filmed footage", "AI footage": "AI footage", "app screen": "app screens", "screen recording": "screen recordings", other: "other pictures" };
const kindName = (x: string) => KIND_NAME[x] ?? (x.endsWith("s") ? x : `${x}s`);
/** Petri's pick from what was measured in theirs: the same rule as measuredRoute in
 *  petri-connect/pipelines/board.mjs, so the words here always match the route the server uses. */
function measuredPick(bd: any): { route: string; why: string } | null {
  const kinds: { kind: string; share: number }[] = bd?.grammar?.kinds ?? [];
  if (!kinds.length) return null;
  const share = (names: string[]) => kinds.filter((k) => names.includes(k.kind)).reduce((a, k) => a + (+k.share || 0), 0);
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const person = share(["person talking"]);
  if (person >= 0.1) return { route: "film", why: `A real person talks to camera in theirs (${pct(person)} of the time), so you film that part yourself. Your Claude Code builds everything around your take in Remotion.` };
  return { route: "graphics", why: `Nobody needs to be on camera in theirs, so your Claude Code writes the whole video in Remotion, drawn like theirs. AI shots only where code can't draw something, each approved first.${bd?.noVoice ? " Theirs has no voice, so yours has none: music and words on screen." : ""}` };
}
/** Twelve moments spread across their video (a chapter's first picture is already in the chapters row). */
const sample = (ms: LMoment[], n = 12) => (ms.length <= n ? ms : Array.from({ length: n }, (_, i) => ms[Math.min(ms.length - 1, Math.round(((i + 0.5) * ms.length) / n))]));

export function TheirsStep(p: StepProps) {
  const { M, phone } = p;
  const shell = useShell(p, "theirs");
  const nav = useNavigate();
  const A = useAct();
  const [sel, setSel] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const [box, bw] = useBoxW<HTMLDivElement>(520);
  const t = M.theirs;
  const bd = M.bd;
  const job = M.jobs.breakdown;
  const watch = t?.url ? <a href={t.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2" style={{ height: 40, padding: "0 16px", borderRadius: 10, border: `1px solid ${C.strong}`, background: "#fff", color: C.ink, fontSize: 14, fontWeight: 500, textDecoration: "none", whiteSpace: "nowrap" }}>Watch on {PLATFORM_NAME[t.platform] ?? "their app"}</a> : undefined;
  const draft = () => A.run("idea", () => MK.draftIdea(M.apiId, M.host), async () => { await refresh(M); nav(stepHref(M, "idea")); });
  const primary = !bd ? undefined : M.m?.idea ? <Next M={M} to="idea">Idea</Next> : <Btn arrow onClick={draft}>{busyLabel(A.busy, "idea", "Draft the idea", "Drafting the idea")}</Btn>;

  if (!M.ready) return shell({ center: <Empty art="magnifier" line="Opening this make" /> });
  if (!bd && !t) return shell({ center: <Empty art="stream" line="This video isn't in any of your sites' finds."><Btn onClick={() => nav(to("/working"))} arrow>See what's working</Btn></Empty> });
  if (!bd) {
    const failed = job?.status === "failed";
    return shell({
      secondary: watch,
      center: (
        <Stage night style={{ padding: 28, minHeight: 340 }}>
          <div style={{ position: "relative", maxWidth: 460 }}>
            <span className="flex items-center gap-2" style={{ fontSize: 13, color: failed ? "#E9C9AE" : C.mint }}>{!failed && <span className="live-dot" />}{failed ? "Petri stopped reading" : "Reading on this Mac"}</span>
            <div className="serif" style={{ fontSize: 30, lineHeight: "37px", marginTop: 12 }}>{failed ? "Their video couldn't be read." : "Reading their video, frame by frame."}</div>
            <div style={{ marginTop: 22 }}>{job ? <JobSteps job={job} dark /> : <span className="t-small" style={{ color: C.sMuted }}>Starting</span>}</div>
            {failed && <ErrLine dark style={{ marginTop: 18 }} action={<Btn size="sm" dark kind="secondary" onClick={() => A.run("start", () => MK.start(M.apiId, M.host), M.reload)}>Try again</Btn>}>{job?.error}</ErrLine>}
            <ErrLine dark style={{ marginTop: 12 }}>{A.err}</ErrLine>
          </div>
        </Stage>
      ),
    });
  }
  const st = bd.stats ?? {};
  const stats: [string, string][] = [[String(st.moments ?? M.moments.length), "moments"], [st.avgShot != null ? `${st.avgShot} s` : "–", "between new things"], [String(st.hardCuts ?? "–"), "hard cuts"], [st.captionEvery != null ? `${st.captionEvery} s` : "–", "per caption word"], [st.longestHold != null ? `${st.longestHold} s` : "–", "longest hold"]];
  const IW = Math.max(200, bw - 48);
  const sx = (x: number) => (M.theirSecs ? (x / M.theirSecs) * IW : 0);
  const step = M.theirSecs > 240 ? 60 : M.theirSecs > 90 ? 30 : M.theirSecs > 40 ? 10 : 5;
  const ticks: number[] = []; for (let x = 0; x < M.theirSecs - step * 0.6; x += step) ticks.push(x);
  const list = sel != null ? M.beats[sel].moments : all ? M.moments : sample(M.moments);
  const kinds = Object.entries(M.moments.reduce<Record<string, number>>((a, x) => { a[x.kind] = (a[x.kind] ?? 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]);
  const recurs = ((bd.grammar?.recurring ?? []) as { name: string; share: number }[]).slice(0, 4);
  const route = M.route;
  const measured = measuredPick({ ...bd, noVoice: M.noVoice });
  const pick = measured?.route ?? (bd.grammar?.needsPerson ? "film" : "graphics");
  const why = measured?.why || (pick === bd.grammar?.route ? bd.grammar?.why ?? "" : "");
  const toggle = (i: number) => setSel((s) => (s === i ? null : i));
  const two = bw >= 520;
  return shell({
    hi: sel, onBeat: toggle, secondary: watch, primary,
    center: <>
      <div ref={box}>
        <Stage style={{ padding: phone ? 18 : 24 }}>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${bw < 460 ? 3 : 5}, minmax(0, 1fr))`, gap: 8, rowGap: 14 }}>
            {stats.map(([n, l]) => <div key={l}><div style={{ fontSize: 22, lineHeight: "28px", fontWeight: 500, color: C.stone }}>{n}</div><div style={{ fontSize: 12, lineHeight: "16px", color: C.sMuted, marginTop: 2 }}>{l}</div></div>)}
          </div>
          <div style={{ height: 1, background: C.sLine, margin: "18px 0 14px" }} />
          <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
            <Label style={{ color: C.sMuted }}>Chapters</Label>
            <span className="mono" style={{ fontSize: 11, color: C.sMuted }}>{M.beats.length} chapters · {tm(M.theirSecs)}</span>
          </div>
          <div className="no-scrollbar" style={{ overflowX: "auto", margin: "0 -4px", padding: "2px 4px" }}>
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${M.beats.length}, minmax(44px, 1fr))`, gap: 5 }}>
              {M.beats.map((b, i) => (
                <button key={i} type="button" onClick={() => toggle(i)} className="min-w-0" style={{ textAlign: "left" }}>
                  <img src={bdSrc(b.moments[0]?.thumb)} alt="" style={{ width: "100%", aspectRatio: "9 / 16", objectFit: "cover", borderRadius: 6, display: "block", background: "#1B1B19", boxShadow: i === sel ? `0 0 0 2px ${C.mint}` : undefined }} />
                  <div className="clamp1" style={{ fontSize: 12, lineHeight: "16px", marginTop: 7, fontWeight: i === sel ? 600 : 500, color: i === sel ? C.mint : C.stone }}>{b.label}</div>
                  <div className="mono" style={{ fontSize: 10.5, color: C.sMuted }}>{tm(b.start)}</div>
                </button>
              ))}
            </div>
          </div>
          <div style={{ position: "relative", height: 12, marginTop: 16, width: IW }}>
            {M.beats.map((b, i) => <span key={i} style={{ position: "absolute", left: sx(b.start) + 1, width: Math.max(2, sx(b.end - b.start) - 2), top: i === sel ? 1 : 3, height: i === sel ? 10 : 6, borderRadius: 3, background: i === sel ? C.mint : "rgba(247,247,242,.28)" }} />)}
            {sel != null && <span style={{ position: "absolute", left: sx(M.beats[sel].start) - 6, top: 0, width: 12, height: 12, borderRadius: 99, background: C.stone }} />}
          </div>
          <div style={{ position: "relative", height: 14, marginTop: 6, width: IW }}>
            {ticks.map((x) => <span key={x} className="mono" style={{ position: "absolute", left: sx(x), fontSize: 10.5, color: C.sMuted }}>{tm(x)}</span>)}
            <span className="mono" style={{ position: "absolute", right: 0, fontSize: 10.5, color: C.sMuted }}>{tm(M.theirSecs)}</span>
          </div>
        </Stage>
      </div>
      <div className="card" style={{ padding: "16px 18px 18px" }}>
        <div className="flex items-center justify-between gap-3">
          <span style={{ fontSize: 15, fontWeight: 600 }}>{sel != null ? `${M.beats[sel].label} · ${tm(M.beats[sel].start)} to ${tm(M.beats[sel].end)}` : "Key moments"}</span>
          {sel != null ? <Btn kind="ghost" size="sm" onClick={() => setSel(null)}>Every chapter</Btn>
            : M.moments.length > 12 && <Btn kind="ghost" size="sm" onClick={() => setAll((x) => !x)}>{all ? "Show 12" : `Show all ${M.moments.length}`}</Btn>}
        </div>
        {sel != null && M.beats[sel].note && <div className="t-small muted" style={{ marginTop: 4 }}>{M.beats[sel].note}</div>}
        <div style={{ display: "grid", gridTemplateColumns: two ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)", columnGap: 18, rowGap: 12, marginTop: 14 }}>
          {list.map((x) => {
            const b = M.beats.find((y) => x.t >= y.start && x.t < y.end);
            return (
              <div key={x.i} className="flex gap-3">
                <img src={bdSrc(x.thumb)} alt="" style={{ width: 36, height: 64, objectFit: "cover", borderRadius: 6, flexShrink: 0, display: "block", background: C.warm }} />
                <div className="min-w-0">
                  <div className="mono" style={{ fontSize: 11, lineHeight: "16px" }}>{tm(x.t)}{b && <span style={{ color: C.faint }}> · {b.label}</span>}</div>
                  <div className="clamp2" style={{ fontSize: 13, lineHeight: "18px", marginTop: 3 }}>{x.what}</div>
                  {x.says && <div className="clamp1" style={{ fontSize: 12, lineHeight: "17px", color: C.muted, marginTop: 3 }}>“{x.says}”</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 10 }}><Label>How to make yours</Label><span className="t-tiny faint">Petri's pick: {WAYS.find((w) => w.route === pick)?.t.toLowerCase() ?? pick}, like theirs</span></div>
        {why && <div style={{ fontSize: 14, lineHeight: "21px", color: C.muted, marginBottom: 12, maxWidth: 720 }}>{why}</div>}
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${bw < 460 ? 2 : 3}, minmax(0, 1fr))`, gap: 8, maxWidth: 720 }}>
          {WAYS.filter((w) => w.route !== "avatar" || pick === "film" || route === "avatar").map((w) => {
            const on = route === w.route;
            return (
              <button key={w.route} type="button" aria-pressed={on} disabled={!!A.busy} onClick={() => !on && A.run("how", () => MK.how(M.apiId, w.route), () => refresh(M))} className="card flex flex-col v12-hover" style={{ padding: 12, borderRadius: 14, border: on ? `1.5px solid ${C.forest}` : undefined, background: on ? "#F3F7F4" : "#fff", textAlign: "left", minHeight: 120 }}>
                <div className="flex w-full items-center justify-between">
                  <w.icon size={18} color={on ? C.forest : C.ink} />
                  {on && <span style={{ width: 18, height: 18, borderRadius: 99, background: C.forest, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Check size={10} weight="bold" color="#fff" /></span>}
                  {"ai" in w && w.ai && <span style={{ fontSize: 10.5, fontWeight: 500, color: C.clay, border: "1px solid #E2CDB8", background: C.clayBg, borderRadius: 99, padding: "0 6px", lineHeight: "16px" }}>Not recommended</span>}
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, lineHeight: "18px", marginTop: 10 }}>{w.t}</div>
                <div style={{ fontSize: 12, lineHeight: "16px", color: C.muted, marginTop: 4 }}>{w.d}</div>
                <div style={{ flex: 1, minHeight: 8 }} />
                {"cost" in w && <span className="mono" style={{ fontSize: 11, color: C.muted }}>{w.cost}</span>}
              </button>
            );
          })}
        </div>
        <ErrLine style={{ marginTop: 10 }}>{A.err}</ErrLine>
      </div>
    </>,
    right: (
      <AskCard>
        {kinds.length > 0 && <PetriSays>
          <div>Mostly {kindName(kinds[0][0])}{kinds.length > 1 ? `, then ${kinds.slice(1, 3).map(([x]) => kindName(x)).join(" and ")}` : ""}. {bd.grammar?.needsPerson === false && <b style={{ fontWeight: 600 }}>Nothing to film.</b>}</div>
          <div className="flex flex-col" style={{ gap: 3, marginTop: 8 }}>
            {kinds.slice(0, 5).map(([x, n]) => <div key={x} className="flex justify-between" style={{ fontSize: 12 }}><span>{cap(kindName(x))}</span><span className="mono" style={{ color: C.muted }}>{n}</span></div>)}
          </div>
          <div className="t-tiny faint" style={{ marginTop: 4 }}>pictures out of {M.moments.length}</div>
        </PetriSays>}
        {recurs.length > 0 && <PetriSays>
          <div style={{ fontWeight: 600 }}>What repeats through it</div>
          <div className="flex flex-col" style={{ gap: 8, marginTop: 8 }}>
            {recurs.map((r) => (
              <div key={r.name}>
                <div className="flex justify-between gap-2" style={{ fontSize: 12 }}><span className="clamp2">{cap(r.name)}</span><span className="mono" style={{ color: C.muted }}>{Math.round(r.share * 100)}%</span></div>
                <div style={{ height: 4, borderRadius: 4, background: C.warm, marginTop: 3 }}><div style={{ width: `${r.share * 100}%`, height: "100%", borderRadius: 4, background: C.forest }} /></div>
              </div>
            ))}
          </div>
          <div className="t-tiny faint" style={{ marginTop: 6 }}>share of the video</div>
        </PetriSays>}
        {t && <PetriSays meta={t.posted ? `posted ${fmtDay(t.posted)}` : undefined}>
          <div style={{ fontWeight: 600 }}>How it did</div>
          <div className="mono" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", rowGap: 6, columnGap: 12, marginTop: 8, fontSize: 12 }}>
            {([[t.views, "views"], [t.likes, "likes"], [t.shares, "shares"], [t.comments, "comments"]] as [number | null | undefined, string][]).map(([n, l]) => <span key={l}><span style={{ color: C.ink }}>{n == null ? "not public" : k(n)}</span> <span style={{ color: C.faint }}>{l}</span></span>)}
          </div>
          {t.usual != null && <div style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>Averages {k(t.usual)} views a reel</div>}
        </PetriSays>}
        {M.m?.idea?.theirs?.why && <PetriSays><div style={{ fontWeight: 600 }}>Why it worked</div><div style={{ marginTop: 4 }}>{M.m.idea.theirs.why}</div></PetriSays>}
      </AskCard>
    ),
  });
}

// ---------------------------------------------------------------- 2 · the idea
/** Text you click to edit: Enter (or Cmd+Enter in long text) saves, Esc puts it back. */
function EditText({ value, onSave, dark, multi, size = 15, line = 22, serif, placeholder, max, open, onClose }: { value: string; onSave: (s: string) => Promise<unknown>; dark?: boolean; multi?: boolean; size?: number; line?: number; serif?: boolean; placeholder?: string; max?: number; open?: boolean; onClose?: () => void }) {
  const [on, setOnRaw] = useState(!!open);
  const setOn = (x: boolean) => { setOnRaw(x); if (!x) onClose?.(); };
  const [v, setV] = useState(value);
  const [saving, setSaving] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (!on) setV(value); }, [value, on]);
  useEffect(() => { const el = ref.current; if (on && el) { el.style.height = "0px"; el.style.height = `${el.scrollHeight}px`; } }, [on, v]);
  const save = async () => { if (v.trim() === value.trim()) { setOn(false); return; } setSaving(true); try { await onSave(v.trim()); setOn(false); } catch { /* stays open; the step shows why */ } finally { setSaving(false); } };
  const font = { fontSize: size, lineHeight: `${line}px`, fontFamily: serif ? '"Roboto Serif", Georgia, serif' : "inherit" };
  if (!on) return (
    <button type="button" onClick={() => setOn(true)} className="group" style={{ ...font, textAlign: "left", width: "100%", color: value ? "inherit" : dark ? C.sMuted : C.faint, position: "relative", padding: "2px 22px 2px 0" }}>
      {value || placeholder}
      <PencilSimple size={14} color={dark ? C.mint : C.forest} style={{ position: "absolute", right: 0, top: 4, opacity: 0.7 }} />
    </button>
  );
  return (
    <div style={{ background: dark ? "rgba(247,247,242,.06)" : "#fff", boxShadow: `inset 0 0 0 1.5px ${dark ? C.mint : C.forest}`, borderRadius: 10, padding: "8px 12px", margin: "0 -12px" }}>
      <textarea ref={ref} autoFocus value={v} maxLength={max} disabled={saving} onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Escape") { setV(value); setOn(false); } if (e.key === "Enter" && (!multi || e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } }}
        style={{ ...font, width: "100%", resize: "none", background: "transparent", border: "none", outline: "none", color: dark ? C.stone : C.ink, padding: 0, overflow: "hidden" }} />
      <div className="mono flex flex-wrap items-center justify-between gap-2" style={{ fontSize: 11, lineHeight: "16px", marginTop: 4, color: dark ? C.sMuted : C.muted }}>
        <span>{n2(v.length)} characters · {multi ? "Cmd+Enter" : "Enter"} to save · Esc to cancel</span>
        <span className="flex gap-1.5"><Btn kind="ghost" size="sm" dark={dark} onClick={() => { setV(value); setOn(false); }}>Cancel</Btn><Btn size="sm" onClick={save}>{saving ? "Saving" : "Save"}</Btn></span>
      </div>
    </div>
  );
}
function Seg<T extends string | number>({ value, options, onPick, disabled }: { value: T; options: [T, string][]; onPick: (v: T) => void; disabled?: boolean }) {
  return (
    <div className="inline-flex flex-wrap" style={{ padding: 3, borderRadius: 10, background: C.warm, gap: 2 }}>
      {options.map(([v, l]) => <button key={String(v)} type="button" disabled={disabled} aria-pressed={v === value} onClick={() => v !== value && onPick(v)} style={{ height: 30, padding: "0 12px", borderRadius: 8, fontSize: 13, fontWeight: 500, background: v === value ? "#fff" : "transparent", boxShadow: v === value ? "0 1px 2px rgba(11,12,10,.08)" : undefined, color: v === value ? C.ink : C.muted, whiteSpace: "nowrap" }}>{l}</button>)}
    </div>
  );
}

export function IdeaStep(p: StepProps) {
  const { M } = p;
  const shell = useShell(p, "idea");
  const nav = useNavigate();
  const A = useAct();
  const [showOut, setShowOut] = useState(false);
  const idea = M.m?.idea;
  const draft = () => A.run("idea", () => MK.draftIdea(M.apiId, M.host), () => refresh(M));
  const write = () => A.run("script", () => MK.writeScript(M.apiId, M.host), async () => { await refresh(M); nav(stepHref(M, "script")); });
  const save = (patch: any) => A.run("save", () => MK.saveIdea(M.apiId, patch), M.reload);
  if (!idea) return shell({
    primary: M.ready ? <Btn arrow onClick={draft}>{busyLabel(A.busy, "idea", "Draft the idea", "Drafting the idea")}</Btn> : undefined,
    actions: <></>,
    center: (
      <Before phone={p.phone} line={A.busy === "idea" ? "Claude Code is reading their video and drafting your idea." : "Petri drafts your idea from their video: what it teaches, what you keep, where your product comes in."}
        action={A.busy !== "idea" && M.ready ? <Btn arrow onClick={draft}>Draft the idea</Btn> : undefined} live={A.busy === "idea"} note="On this Mac, about a minute" preview={<IdeaReads M={M} />}>
        <ErrLine>{A.err}</ErrLine>
      </Before>
    ),
  });
  const th = idea.theirs ?? {};
  const feats: [string, "lead" | "mention" | "out"][] = [...(idea.lead ?? []).map((f: string) => [f, "lead"]), ...(idea.mention ?? []).map((f: string) => [f, "mention"]), ...(idea.out ?? []).map((f: string) => [f, "out"])] as any;
  const moveFeat = (name: string, to: "lead" | "mention" | "out") => {
    const g = { lead: [...(idea.lead ?? [])], mention: [...(idea.mention ?? [])], out: [...(idea.out ?? [])] } as Record<string, string[]>;
    for (const key of Object.keys(g)) g[key] = g[key].filter((x) => x !== name);
    g[to].push(name);
    save(g);
  };
  const rows: [string, ReactNode][] = ([["Hook", th.hook && `“${th.hook}”`], ["Setup", th.setup], ["The middle", th.proof], ["Points", (th.items ?? []).length ? <div className="flex flex-col" style={{ gap: 4 }}>{(th.items as string[]).map((x, i) => <span key={i}>{x}</span>)}</div> : null], ["Payoff", th.payoff], ["Ask", th.ask]] as [string, ReactNode][]).filter(([, v]) => !!v);
  const primary = !M.has.script ? <Btn arrow onClick={write}>{busyLabel(A.busy, "script", "Write the script", "Writing the script")}</Btn>
    : M.stale.script ? <Btn onClick={write}>{busyLabel(A.busy, "script", "Write the script again", "Writing the script")}</Btn>
    : <Next M={M} to="script">Script</Next>;
  const shown = feats.filter(([, g]) => g !== "out" || showOut);
  const outN = feats.filter(([, g]) => g === "out").length;
  return shell({
    primary,
    banner: M.stale.script ? <UpdateBanner>You changed the idea. The script, voice, storyboard and video need an update.</UpdateBanner> : undefined,
    center: <>
      <Stage style={{ padding: p.phone ? 20 : 28 }}>
        {th.hook && <><Label style={{ color: C.sMuted }}>Their hook · said at 0:00</Label><div className="serif" style={{ fontSize: 19, lineHeight: "26px", color: C.sMuted, marginTop: 8 }}>“{th.hook}”</div><div style={{ height: 1, background: C.sLine, margin: "20px 0" }} /></>}
        <div className="flex items-center justify-between gap-3"><Label style={{ color: C.mint }}>Your idea</Label><span className="t-tiny" style={{ color: C.sMuted }}>click to edit</span></div>
        <div style={{ marginTop: 10 }}><EditText dark multi serif size={p.phone ? 18 : 21} line={p.phone ? 26 : 30} value={idea.text ?? ""} max={1500} onSave={(text) => save({ text })} /></div>
        {M.m?.hook && <div className="mono" style={{ fontSize: 11, color: C.sMuted, marginTop: 14 }}>Your hook in the script: “{M.m.hook.text}”</div>}
      </Stage>
      <div className="card" style={{ padding: "16px 18px" }}>
        <div className="flex items-center justify-between"><span style={{ fontSize: 15, fontWeight: 600 }}>What you keep from theirs</span><span className="t-tiny faint">click to keep or drop</span></div>
        <div className="flex flex-wrap" style={{ gap: 6, marginTop: 12 }}>
          {(idea.keep ?? []).map((x: { label: string; on: boolean }, i: number) => (
            <button key={i} type="button" aria-pressed={x.on} disabled={!!A.busy} onClick={() => save({ keep: idea.keep.map((y: any, j: number) => (j === i ? { ...y, on: !y.on } : y)) })} className="inline-flex items-center gap-1.5"
              style={{ minHeight: 32, padding: "4px 12px", borderRadius: 99, fontSize: 13, fontWeight: 500, background: x.on ? "#E6F0EA" : "#fff", color: x.on ? C.forest : C.faint, border: `1px solid ${x.on ? "#BFD8C8" : C.line}`, textDecoration: x.on ? undefined : "line-through" }}>
              {x.on && <Check size={12} weight="bold" />}{x.label}
            </button>
          ))}
        </div>
      </div>
      <div className="card" style={{ padding: "16px 18px" }}>
        <div className="flex items-center justify-between"><span style={{ fontSize: 15, fontWeight: 600 }}>Your product in it</span><span className="t-tiny faint">{(idea.lead ?? []).length} to lead with · {(idea.mention ?? []).length} to mention</span></div>
        <div className="flex flex-col" style={{ marginTop: 8 }}>
          {shown.map(([f, g]) => (
            <div key={f} className="flex flex-wrap items-center justify-between gap-2" style={{ minHeight: 44, borderTop: `1px solid ${C.line}`, padding: "6px 0" }}>
              <span style={{ fontSize: 14, fontWeight: g === "out" ? 400 : 500, color: g === "out" ? C.muted : C.ink }}>{f}</span>
              <Seg value={g} disabled={!!A.busy} options={[["lead", "Lead with"], ["mention", "Mention"], ["out", "Leave out"]]} onPick={(v) => moveFeat(f, v)} />
            </div>
          ))}
        </div>
        {outN > 0 && <Btn kind="ghost" size="sm" onClick={() => setShowOut((x) => !x)} style={{ marginTop: 6, marginLeft: -12 }}>{showOut ? "Hide the ones left out" : `Show the ${outN} left out`}</Btn>}
      </div>
      <div className="card" style={{ padding: "16px 18px" }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>How it sounds</span>
        <div className="flex flex-wrap items-center justify-between gap-3" style={{ marginTop: 12 }}><span className="t-small muted">Tone</span><Seg value={idea.tone ?? "Calm and clear"} disabled={!!A.busy} options={[["Calm and clear", "Calm and clear"], ["Upbeat", "Upbeat"], ["Blunt", "Blunt"]]} onPick={(tone) => save({ tone })} /></div>
        <div className="flex flex-wrap items-center justify-between gap-3" style={{ marginTop: 10 }}><span className="t-small muted">Length</span><Seg<string | number> value={idea.length ?? 60} disabled={!!A.busy} options={[[30, "30 s"], [60, "60 s"], ["theirs", M.theirSecs ? `Like theirs · ${tm(M.theirSecs)}` : "Like theirs"]]} onPick={(length) => save({ length })} /></div>
        <div style={{ marginTop: 14 }}><Label style={{ marginBottom: 6 }}>Never</Label><EditText multi value={idea.dont ?? ""} placeholder="What the video must not do" max={600} onSave={(dont) => save({ dont })} /></div>
      </div>
      <ErrLine>{A.err}</ErrLine>
    </>,
    right: (
      <AskCard title="Petri's notes" sub={idea.from === "transcript" ? "from their transcript" : "from their caption"} foot={
        <div>
          <Label style={{ marginBottom: 8 }}>Versions</Label>
          <VRow tag="1" what="Drafted by Claude" meta={`${fmtDay(idea.at)} · ${fmtTime(idea.at)}`} on={!idea.edited} />
          {idea.edited && <VRow tag="2" what="Edited by you" meta={idea.editedAt ? `${fmtDay(idea.editedAt)} · ${fmtTime(idea.editedAt)}` : ""} on />}
        </div>
      }>
        <PetriSays meta={`drafted ${fmtDay(idea.at)} · ${fmtTime(idea.at)}`}>Kept {(idea.keep ?? []).filter((x: any) => x.on).length} of {(idea.keep ?? []).length} things from theirs.</PetriSays>
        {th.why && <PetriSays><div style={{ fontWeight: 600 }}>Why theirs worked</div><div style={{ marginTop: 4 }}>{th.why}</div></PetriSays>}
        {rows.length > 0 && <PetriSays>
          <div style={{ fontWeight: 600 }}>Their video, read by Petri</div>
          <div className="flex flex-col" style={{ gap: 8, marginTop: 8 }}>{rows.map(([l, v]) => <div key={l}><div className="t-tiny faint">{l}</div><div style={{ fontSize: 12, lineHeight: "17px", color: C.muted, marginTop: 2 }}>{v}</div></div>)}</div>
        </PetriSays>}
      </AskCard>
    ),
  });
}
function VRow({ tag, what, meta, on, action }: { tag: string; what: ReactNode; meta?: string; on?: boolean; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5" style={{ minHeight: 34, borderTop: `1px solid ${C.line}` }}>
      <span className="mono" style={{ minWidth: 26, height: 20, padding: "0 6px", borderRadius: 6, fontSize: 11, lineHeight: "20px", textAlign: "center", background: on ? C.forest : C.warm, color: on ? "#fff" : C.muted, flexShrink: 0 }}>{tag}</span>
      <span className="clamp1 flex-1" style={{ fontSize: 13, fontWeight: on ? 600 : 500 }}>{what}</span>
      {meta && <span className="mono" style={{ fontSize: 11, color: C.faint }}>{meta}</span>}
      {action}
    </div>
  );
}

// ---------------------------------------------------------------- 3 · the script
/** Their sentences, timed by the moment each starts in. */
function theirSentences(ms: LMoment[], end: number) {
  const out: { s: string; t: number; end: number }[] = []; let cur = ""; let t0: number | null = null;
  for (const m of ms) for (const part of (m.says || "").split(/(?<=[.?!])\s+/)) {
    if (!part) continue; if (t0 == null) t0 = m.t; cur += (cur ? " " : "") + part;
    if (/[.?!]$/.test(part)) { out.push({ s: cur.trim(), t: t0, end: m.end }); cur = ""; t0 = null; }
  }
  if (cur && t0 != null) out.push({ s: cur.trim(), t: t0, end });
  return out;
}
function LengthMeter({ M, w, ours, hi }: { M: MakeM; w: number; ours: { label: string; start: number; end: number }[]; hi: number | null }) {
  const LW = Math.max(120, w - 44);
  const total = Math.max(M.theirSecs, M.ourSecs, 1);
  const px = LW / total;
  const bh = 18;
  const row = (items: { label: string; start: number; end: number }[], y: number, lit: number | null, end: number, tag: string, c: string) => (
    <div style={{ position: "relative", height: bh, marginTop: y }}>
      {items.map((b, i) => { const x = b.start * px + 1, ww = Math.max(2, (b.end - b.start) * px - 2); return <span key={i} className="mono clamp1" style={{ position: "absolute", left: x, width: ww, height: bh, borderRadius: 4, background: i === lit ? C.mint : "rgba(247,247,242,.2)", color: i === lit ? C.ink : C.stone, fontSize: 10.5, lineHeight: `${bh}px`, padding: ww > b.label.length * 6.4 + 10 ? "0 6px" : 0 }}>{ww > b.label.length * 6.4 + 10 ? b.label : ""}</span>; })}
      <span className="mono" style={{ position: "absolute", left: end * px + 6, fontSize: 11, lineHeight: `${bh}px`, color: c }}>{tm(end)}</span>
      <span className="mono" style={{ position: "absolute", left: 0, top: -17, fontSize: 10.5, lineHeight: "12px", color: C.sMuted }}>{tag}</span>
    </div>
  );
  return <div style={{ paddingTop: 18 }}>{row(M.beats, 0, null, M.theirSecs, "THEIRS", C.stone)}{row(ours, 36, hi, M.ourSecs, "YOURS", C.mint)}</div>;
}

const sticky = new Map<string, unknown>();
function useSticky<T>(key: string, init: T): [T, (f: T | ((x: T) => T)) => void] {
  const [, bump] = useState(0);
  const v = (sticky.has(key) ? sticky.get(key) : init) as T;
  const set = (f: T | ((x: T) => T)) => { const cur = (sticky.has(key) ? sticky.get(key) : init) as T; sticky.set(key, typeof f === "function" ? (f as (x: T) => T)(cur) : f); bump((n) => n + 1); };
  return [v, set];
}
export function ScriptStep(p: StepProps) {
  const { M } = p;
  const shell = useShell(p, "script");
  const nav = useNavigate();
  const A = useAct();
  const [edit, setEdit] = useState<number | null>(null);
  const script = M.m?.script;
  // kept for the session, so Undo and "was" survive a visit to another step (a fresh script starts clean)
  const memo = `${M.apiId}:${script?.at ?? ""}`;
  const [was, setWas] = useSticky<Record<number, string>>(`was:${memo}`, {});
  const [last, setLast] = useSticky<{ k: number; old: string } | null>(`last:${memo}`, null);
  const [box, bw] = useBoxW<HTMLDivElement>(520);
  const write = () => A.run("script", () => MK.writeScript(M.apiId, M.host), () => refresh(M));
  // line times: the voice's when it reads this script, else spread by length over about 2.5 words a second
  const timed = useMemo(() => {
    const tot = M.lines.reduce((a, l) => a + l.says.length + 1, 0) || 1; let c = 0;
    return M.lines.map((l) => { const s = l.start ?? (c / tot) * M.ourSecs; c += l.says.length + 1; return { ...l, t0: s, t1: l.end ?? (c / tot) * M.ourSecs }; });
  }, [M.lines, M.ourSecs]);
  const blocks = useMemo(() => (script?.beats ?? []).map((b: any, bi: number) => { const ls = timed.filter((l) => l.beat === bi); return { label: String(b.label), lines: ls, start: ls[0]?.t0 ?? 0, end: ls[ls.length - 1]?.t1 ?? 0 }; }).filter((b: any) => b.lines.length), [script, timed]);
  const sentences = useMemo(() => theirSentences(M.moments, M.theirSecs), [M.moments, M.theirSecs]);
  const theirLine = useMemo(() => timed.map((l) => {
    // the sentence of theirs this line adapts: two or more words that matter in common, nearer the same point in the video first
    const lw = new Set(sigWords(l.says)); let best: { s: string; t: number } | null = null; let sc = -Infinity;
    const lp = M.ourSecs ? l.t0 / M.ourSecs : 0;
    for (const x of sentences) { const ov = sigWords(x.s).filter((w) => lw.has(w)).length; if (ov < 2) continue; const score = ov - 3 * Math.abs((M.theirSecs ? x.t / M.theirSecs : 0) - lp); if (score > sc) { sc = score; best = x; } }
    return best;
  }), [timed, sentences, M.ourSecs, M.theirSecs]);
  if (!script) return shell({
    primary: M.m?.idea ? <Btn arrow onClick={write}>{busyLabel(A.busy, "script", "Write the script", "Writing the script")}</Btn> : <Next M={M} to="idea">Draft the idea first</Next>,
    actions: <></>,
    center: (
      <Before phone={p.phone} line={A.busy === "script" ? "Claude Code is writing your script from the idea." : M.m?.idea ? "Petri writes your script from the idea, beat by beat against theirs." : "The script comes from your idea. Draft the idea first."}
        action={!M.m?.idea ? <Next M={M} to="idea">Draft the idea</Next> : A.busy !== "script" ? <Btn arrow onClick={write}>Write the script</Btn> : undefined}
        live={A.busy === "script"} note={M.m?.idea ? "On this Mac, about a minute" : undefined}
        preview={<><PreviewHead label="It follows their beats" meta={`${M.beats.length} beats · ${tm(M.theirSecs)}`} /><BeatRows M={M} /><ChipRow label="Leads with" items={(M.m?.idea?.lead ?? []) as string[]} /></>}>
        <ErrLine>{A.err}</ErrLine>
      </Before>
    ),
  });
  const saveLine = async (k: number, says: string) => {
    const l = M.lines[k];
    const beats = (script.beats as any[]).map((_, bi) => ({ lines: M.lines.filter((x) => x.beat === bi).map((x) => ({ says: x.k === k ? says : x.says, show: x.show, screen: x.screen, ai: x.ai })) }));
    const ok = await A.run("line", () => MK.saveScript(M.apiId, beats), M.reload);
    if (ok) { setWas((w) => ({ ...w, [k]: w[k] ?? l.says })); setLast({ k, old: l.says }); setEdit(null); }
    else throw new Error("not saved");
  };
  const undo = () => last && saveLine(last.k, last.old).then(() => { setWas((w) => { const n = { ...w }; delete n[last.k]; return n; }); setLast(null); }).catch(() => undefined);
  const hiBeat = edit != null ? blocks.findIndex((b: any) => b.lines.some((l: any) => l.k === edit)) : null;
  const diff = Math.round(M.theirSecs - M.ourSecs);
  const voiceName = shortVoice(M.m?.voice?.name);
  const primary = M.film ? <Next M={M} to="voice">{M.has.voice ? "Your take" : "Record yourself"}</Next>
    : !M.has.voice ? <Next M={M} to="voice">Choose a voice</Next> : M.stale.voice ? <Next M={M} to="voice">Update the voice</Next> : <Next M={M} to="voice">Voice</Next>;
  return shell({
    primary,
    banner: M.stale.voice ? <UpdateBanner cost={`ElevenLabs ${chars(M.scriptChars)}`} action={last ? <Btn kind="ghost" size="sm" icon={<ArrowCounterClockwise size={14} />} onClick={undo}>Undo</Btn> : undefined}>You changed the script. Voice, storyboard and video need an update.</UpdateBanner>
      : M.stale.script ? <UpdateBanner action={<Btn kind="secondary" size="sm" onClick={write}>{busyLabel(A.busy, "script", "Write it again", "Writing")}</Btn>}>Your idea changed after this script was written.</UpdateBanner> : undefined,
    center: <>
      <div ref={box}>
        <Stage style={{ padding: "20px 24px 22px" }}>
          <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 14 }}>
            <Label style={{ color: C.sMuted }}>Beat by beat, against theirs</Label>
            <span className="mono" style={{ fontSize: 11, color: C.sMuted }}>yours <span style={{ color: C.mint }}>{tm(M.ourSecs)}</span> · theirs {tm(M.theirSecs)}{M.theirSecs ? ` · ${Math.abs(diff)} s ${diff >= 0 ? "shorter" : "longer"}` : ""}</span>
          </div>
          <LengthMeter M={M} w={bw - 48} ours={blocks} hi={hiBeat} />
        </Stage>
      </div>
      <div className="card" style={{ padding: p.phone ? "16px 16px 6px" : "18px 22px 8px" }}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span style={{ fontSize: 15, fontWeight: 600 }}>Script</span>
          <span className="mono" style={{ fontSize: 11, color: C.muted }}>{M.lines.length} lines · {M.words} words · {chars(M.scriptChars)}</span>
          <span className="t-small faint" style={{ marginLeft: "auto" }}>Click a line to edit</span>
        </div>
        {blocks.map((b: any, i: number) => {
          const on = i === hiBeat;
          const firstTheirs = b.lines.map((l: any) => theirLine[l.k]).find(Boolean);
          return (
            <div key={i} style={{ padding: "13px 0 15px", borderTop: `1px solid ${C.line}`, marginTop: i ? 0 : 14 }}>
              <div className="flex flex-wrap items-center gap-2" style={{ marginBottom: 10 }}>
                <span style={{ fontSize: 12, fontWeight: 600, lineHeight: "20px", padding: "0 8px", borderRadius: 6, background: on ? C.forest : C.warm, color: on ? "#fff" : C.ink }}>{b.label}</span>
                <span style={{ fontSize: 13, color: C.muted }}>{b.lines.length} {b.lines.length === 1 ? "line" : "lines"}</span>
                <span className="mono" style={{ marginLeft: "auto", fontSize: 11, color: C.muted }}>{tm(b.start)}–{tm(b.end)}</span>
                {firstTheirs && <span className="mono" style={{ fontSize: 11, color: C.faint }}>theirs {tm(firstTheirs.t)}</span>}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "44px minmax(0, 1fr)", rowGap: 9 }}>
                {b.lines.map((l: any) => {
                  const th = theirLine[l.k];
                  return (
                    <Fragment key={l.k}>
                      <span className="mono" style={{ fontSize: 11, lineHeight: "23px", color: C.faint, paddingTop: edit === l.k ? 8 : 0 }}>{tm(l.t0)}</span>
                      <div className="min-w-0">
                        {edit === l.k ? <EditText open onClose={() => setEdit(null)} value={l.says} size={15} line={23} max={400} onSave={(s) => saveLine(l.k, s)} />
                          : <button type="button" onClick={() => setEdit(l.k)} style={{ fontSize: 15, lineHeight: "23px", textAlign: "left", width: "100%" }} className="v12-nav">
                            {l.says}
                            {!th && <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 500, color: C.forest, background: "#E6F0EA", borderRadius: 99, padding: "1px 7px", whiteSpace: "nowrap", verticalAlign: "1px" }}>New</span>}
                          </button>}
                        {was[l.k] && edit !== l.k && <div className="mono clamp1" style={{ fontSize: 11, lineHeight: "16px", color: C.clay, marginTop: 2 }}>was “{was[l.k]}” · {Math.abs(was[l.k].length - l.says.length)} characters {was[l.k].length >= l.says.length ? "fewer" : "more"}</div>}
                        {th && <div className="clamp1" style={{ fontSize: 12.5, lineHeight: "18px", color: C.faint, marginTop: 1 }}><span className="mono" style={{ fontSize: 10.5, marginRight: 6 }}>THEIRS {tm(th.t)}</span>{th.s}</div>}
                      </div>
                    </Fragment>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <ErrLine>{A.err}</ErrLine>
    </>,
    right: (
      <AskCard title="Petri's notes" sub={script.at ? `written ${fmtDay(script.at)}` : ""} foot={<div><Label style={{ marginBottom: 8 }}>Versions</Label><VRow tag="1" what="Written from the idea" meta={`${fmtDay(script.at)} · ${fmtTime(script.at)}`} on /></div>}>
        <PetriSays>{M.lines.length} lines, {M.words} words. About {tm(M.ourSecs)}{M.theirSecs ? `, ${Math.abs(diff)} s ${diff >= 0 ? "shorter" : "longer"} than theirs` : ""}.</PetriSays>
        {M.stale.voice ? <PetriSays cost={chars(M.scriptChars)} meta="ElevenLabs">{voiceName ? `${voiceName} reads` : "The voice reads"} the whole script again, then the storyboard and video follow.</PetriSays>
          : M.has.voice ? <PetriSays>{voiceName}'s voice reads this script as it is.</PetriSays> : <PetriSays cost={chars(M.scriptChars)} meta="ElevenLabs">Voicing the whole script</PetriSays>}
        {script.caption && <PetriSays><div style={{ fontWeight: 600 }}>Caption</div><div className="clamp3" style={{ marginTop: 4 }}>{script.caption}</div></PetriSays>}
      </AskCard>
    ),
  });
}

// ---------------------------------------------------------------- 4 · the voice
// ---------------------------------------------------------------- 4 · you on camera
/** Your take, as a phone-shaped player. */
function TakeVideo({ M, w }: { M: MakeM; w: number }) {
  return M.take ? <video src={M.take.src} controls playsInline preload="metadata" style={{ width: w, maxWidth: "100%", aspectRatio: "9 / 16", borderRadius: 16, background: "#0B0C0A", objectFit: "cover", display: "block" }} /> : null;
}
/** Pick a video and send it as your take: progress while it uploads, then while whisper hears it on this Mac. */
function TakePicker({ M, label, kind = "primary", setErr }: { M: MakeM; label: string; kind?: "primary" | "secondary"; setErr: (e: string | null) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [prog, setProg] = useState<number | null>(null);
  const send = async (f?: File) => {
    if (!f) return;
    setErr(null); setProg(0);
    try { await MK.take(M.apiId, f, setProg); setProg(1); await refresh(M); }
    catch (e) { setErr(errText(e)); }
    finally { setProg(null); if (ref.current) ref.current.value = ""; }
  };
  return (
    <>
      <input ref={ref} type="file" accept="video/*" hidden onChange={(e) => send(e.target.files?.[0])} />
      <Btn kind={kind} arrow={kind === "primary" && prog == null} onClick={() => prog == null && ref.current?.click()}>{prog == null ? label : prog < 1 ? `Uploading ${Math.round(prog * 100)}%` : "Hearing every word"}</Btn>
    </>
  );
}
/** The script full screen, scrolling at a speaking pace, to read to the lens from behind the phone.
 *  Space or a click starts and pauses, the arrows change the pace, Esc closes. */
function Teleprompter({ M, onClose }: { M: MakeM; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [pace, setPace] = useState(1);
  // the whole script passes in about their video's length (else 2.5 words a second), faster or slower by the pace
  const secs = Math.max(8, (M.theirSecs || M.words / 2.5 || 20) / pace);
  const faster = (d: number) => setPace((x) => Math.min(2, Math.max(0.5, Math.round((x + d) * 10) / 10)));
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopImmediatePropagation(); onClose(); }
      else if (e.key === " ") { e.preventDefault(); setOn((v) => !v); }
      else if (e.key === "ArrowUp") faster(0.1);
      else if (e.key === "ArrowDown") faster(-0.1);
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  useEffect(() => {
    if (!on) return;
    let raf = 0, last = performance.now();
    const tick = (t: number) => {
      const el = box.current;
      if (el) {
        const dist = el.scrollHeight - el.clientHeight;
        el.scrollTop = Math.min(dist, el.scrollTop + (dist / secs) * ((t - last) / 1000));
        if (el.scrollTop >= dist - 1) setOn(false);
      }
      last = t; raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, secs]);
  const round = { width: 40, height: 40, borderRadius: 99, border: "1px solid rgba(255,255,255,.3)", background: "transparent", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" } as const;
  return createPortal(
    <div className="v12 stage" role="dialog" aria-label="Teleprompter" style={{ position: "fixed", inset: 0, zIndex: 200, minHeight: 0, borderRadius: 0, display: "flex", flexDirection: "column" }}>
      <div className="flex items-center justify-between gap-3" style={{ padding: "16px 24px", position: "relative", zIndex: 2 }}>
        <span className="t-label clamp1" style={{ color: "var(--sMuted)" }}>Teleprompter · {M.title}</span>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Slower" onClick={() => faster(-0.1)} style={round}><Minus size={16} /></button>
          <span className="mono" style={{ fontSize: 13, width: 44, textAlign: "center" }}>{pace.toFixed(1)}×</span>
          <button type="button" aria-label="Faster" onClick={() => faster(0.1)} style={round}><Plus size={16} /></button>
          <Btn onClick={() => setOn((v) => !v)} style={{ marginLeft: 8, minWidth: 88 }}>{on ? "Pause" : "Start"}</Btn>
          <button type="button" aria-label="Close" onClick={onClose} style={{ ...round, marginLeft: 4 }}><X size={16} /></button>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: "38vh", height: 2, background: "rgba(255,255,255,.3)", zIndex: 1 }} />
      <div ref={box} onClick={() => setOn((v) => !v)} className="no-scrollbar" style={{ flex: 1, overflowY: "auto", padding: "calc(38vh - 72px) max(24px, 12vw) 62vh", cursor: "pointer" }}>
        {M.lines.map((l) => <p key={l.k} className="serif" style={{ fontSize: "clamp(30px, 4.2vw, 56px)", lineHeight: 1.25, margin: "0 0 0.8em" }}>{l.says}</p>)}
      </div>
    </div>,
    document.body,
  );
}
/** Step 4 when you film it yourself: read the script to the camera in one take, upload it, and Petri cuts the storyboard on it. */
function RecordStep(p: StepProps) {
  const { M, phone } = p;
  const shell = useShell(p, "voice");
  const [err, setErr] = useState<string | null>(null);
  const [prompt, setPrompt] = useState(false);
  const who = M.theirs?.name || (M.theirs?.handle ? `@${M.theirs.handle}` : "they");
  const tele = prompt ? <Teleprompter M={M} onClose={() => setPrompt(false)} /> : null;
  if (!M.m?.script) return shell({ primary: <Next M={M} to="script">Write the script first</Next>, actions: <></>, center: (
    <Before phone={phone} line="You read your script to the camera. Write the script first." action={<Next M={M} to="script">Write the script</Next>}
      preview={<><PreviewHead label="Their beats" meta={`${M.beats.length} beats · ${tm(M.theirSecs)}`} /><BeatRows M={M} /></>} />
  ) });
  if (!M.take) return shell({
    primary: <TakePicker M={M} label="Upload your take" setErr={setErr} />,
    actions: <></>,
    center: (
      <>
        <Before phone={phone} line={`Film yourself reading the script, the way ${who} did.`}
          steps={["Phone upright at eye level, head and shoulders in frame", "Read the lines in one take, looking at the lens", "Upload the take. Petri hears every word and adds the text on screen and captions"]}
          action={<><TakePicker M={M} label="Upload your take" setErr={setErr} /><Btn kind="secondary" onClick={() => setPrompt(true)}>Read it full screen</Btn></>}
          note="mp4, mov or webm · stays on this Mac"
          preview={<><PreviewHead label="Your lines, beat by beat" meta={`theirs ${tm(M.theirSecs)}`} /><BeatRows M={M} /></>}>
          <ErrLine>{err}</ErrLine>
        </Before>
        {tele}
      </>
    ),
  });
  const heard = M.take.words ?? null;
  const low = heard != null && M.words > 0 && heard < M.words * 0.6;
  return shell({
    primary: <Next M={M} to="storyboard">{M.has.storyboard ? "Storyboard" : "Plan the storyboard"}</Next>,
    secondary: phone ? <TakePicker M={M} label="New take" kind="secondary" setErr={setErr} /> : undefined,
    actions: <></>,
    center: (
      <>
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 24, padding: phone ? "24px 20px" : 32, display: "grid", gridTemplateColumns: phone ? "minmax(0, 1fr)" : "auto minmax(0, 1fr)", gap: phone ? 24 : 40, alignItems: "start" }}>
          <TakeVideo M={M} w={phone ? 320 : 260} />
          <div className="flex flex-col" style={{ gap: 22, minWidth: 0 }}>
            <div className="serif" style={{ fontSize: 26, lineHeight: "33px", maxWidth: 480 }}>Your take is in. The storyboard is cut on it next.</div>
            <div className="mono flex flex-wrap" style={{ gap: "6px 20px", fontSize: 13 }}>
              {M.take.secs != null && <span><span style={{ color: C.faint }}>Yours </span>{tm(M.take.secs)}</span>}
              {M.theirSecs > 0 && <span><span style={{ color: C.faint }}>Theirs </span>{tm(M.theirSecs)}</span>}
              {heard != null && <span><span style={{ color: C.faint }}>Words heard </span>{heard}{M.words ? ` of ${M.words}` : ""}</span>}
              {M.take.at && <span><span style={{ color: C.faint }}>Uploaded </span>{fmtDay(M.take.at)} · {fmtTime(M.take.at)}</span>}
            </div>
            {low && <div className="t-small" style={{ color: C.clay }}>Petri heard fewer words than the script has. Check the sound, or record again.</div>}
            {!phone && <div className="flex items-center flex-wrap" style={{ gap: "10px 12px" }}><Next M={M} to="storyboard">{M.has.storyboard ? "Storyboard" : "Plan the storyboard"}</Next><TakePicker M={M} label="Upload a new take" kind="secondary" setErr={setErr} /><Btn kind="ghost" onClick={() => setPrompt(true)}>Read it full screen</Btn></div>}
            <ErrLine>{err}</ErrLine>
          </div>
        </div>
        {tele}
      </>
    ),
  });
}
/** Step 4 is the made voice, or, when you film it yourself, your own take. */
export function VoiceStep(p: StepProps) {
  return p.M.film ? <RecordStep {...p} /> : p.M.noVoice ? <NoVoiceStep {...p} /> : <MadeVoiceStep {...p} />;
}
/** Theirs has no voice, so yours has none: copy the format. The script's lines go on screen instead. */
function NoVoiceStep(p: StepProps) {
  const shell = useShell(p, "voice");
  return shell({
    center: (
      <Empty art="stream" line="Theirs has no voice, so yours has none. Music and your words on screen, like theirs.">
        <div style={{ fontSize: 14, lineHeight: "21px", color: C.muted, maxWidth: 460 }}>Your Claude Code puts each line of your script on screen, held long enough to read.</div>
        {!p.phone && <Next M={p.M} to="storyboard">Draw the storyboard</Next>}
      </Empty>
    ),
    primary: p.phone ? <Next M={p.M} to="storyboard">Draw the storyboard</Next> : undefined,
  });
}
function MadeVoiceStep(p: StepProps) {
  const { M } = p;
  const shell = useShell(p, "voice");
  const A = useAct();
  const nav = useNavigate();
  const [list, setList] = useState<Voice[] | null>(null);
  const [listErr, setListErr] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [box, bw] = useBoxW<HTMLDivElement>(520);
  const m = M.m;
  const tries = (m?.tries ?? {}) as Record<string, { name: string; chars: number; src: string; heard: boolean; at: string }>;
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => { MK.voices().then((r) => setList(r.voices ?? [])).catch((e) => setListErr(errText(e))); }, []);
  const chosen = sel ?? m?.voice?.id ?? Object.keys(tries)[0] ?? list?.[0]?.id ?? null;
  const vname = (id: string | null) => (id ? list?.find((v) => v.id === id)?.name ?? (m?.voice?.id === id ? m.voice.name : tries[id]?.name) ?? "" : "");
  const name = vname(chosen);
  const tri = chosen ? tries[chosen] : null;
  const hookChars = m?.hook?.chars ?? 0;
  const done = !!(m?.voice && m.voice.id === chosen && !M.stale.voice);
  const voiceIt = () => chosen && A.run("voice", () => MK.voice(M.apiId, chosen, name), () => refresh(M));
  const tryHook = () => chosen && A.run("hook", () => MK.hook(M.apiId, chosen, name), M.reload);
  const heardHook = () => chosen && MK.heard(M.apiId, chosen, "hook").then(M.reload).catch((e) => A.setErr(errText(e)));
  const heardSample = () => { if (!m?.samples && m) MK.heard(M.apiId, null, "sample").then(M.reload).catch(() => undefined); };
  const fullProg = useProgress(m?.voice?.src);
  const hookProg = useProgress(tri?.src);
  if (!m?.script) return shell({ primary: <Next M={M} to="script">Write the script first</Next>, actions: <></>, center: (
    <Before phone={p.phone} line="The voice reads your script. Write the script first." action={<Next M={M} to="script">Write the script</Next>}
      preview={<><PreviewHead label="Their beats" meta={`${M.beats.length} beats · ${tm(M.theirSecs)}`} /><BeatRows M={M} /></>} />
  ) });
  const order = (list ?? []).slice().sort((a, b) => (b.id === m.voice?.id ? 1 : 0) - (a.id === m.voice?.id ? 1 : 0) || (tries[b.id] ? 1 : 0) - (tries[a.id] ? 1 : 0));
  const shown = all ? order : order.slice(0, 10);
  const voiceBtn = (full?: boolean) => <Btn full={full} cost={chars(M.scriptChars)} onClick={voiceIt} style={!tri?.heard || A.busy ? { opacity: 0.5, pointerEvents: "none" } : undefined}>{busyLabel(A.busy, "voice", m.voice ? (M.stale.voice && m.voice.id === chosen ? "Voice it again" : "Voice it") : "Voice it", "Voicing the script")}</Btn>;
  const primary = done ? (M.has.storyboard && !M.stale.board ? <Next M={M} to="storyboard">Storyboard</Next> : <Next M={M} to="storyboard">Draw the storyboard</Next>) : voiceBtn();
  const desc = (v: Voice) => voiceDesc(v.name) || Object.values(v.labels ?? {}).filter(Boolean).slice(0, 3).join(", ");
  return shell({
    primary,
    banner: M.stale.voice ? <UpdateBanner cost={`ElevenLabs ${chars(M.scriptChars)}`}>The script changed since {shortVoice(m.voice?.name)} read it.</UpdateBanner> : undefined,
    center: <>
      <div ref={box} className="card" style={{ padding: 16 }}>
        <div className="flex items-center justify-between" style={{ margin: "0 4px 10px" }}><Label>Voices</Label><span className="t-tiny faint">your ElevenLabs{list ? ` · ${list.length}` : ""}</span></div>
        {!list && !listErr && <div className="t-small muted" style={{ padding: "8px 4px" }}>Getting your voices</div>}
        <ErrLine>{listErr}</ErrLine>
        <div style={{ display: "grid", gridTemplateColumns: bw >= 520 ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)", gap: 6 }}>
          {shown.map((v) => {
            const on = v.id === chosen;
            const stt = v.id === m.voice?.id ? "Yours" : tries[v.id] ? "Hook tried" : "Sample";
            return (
              <div key={v.id} role="button" tabIndex={0} onClick={() => setSel(v.id)} onKeyDown={(e) => e.key === "Enter" && setSel(v.id)} className="flex items-center gap-2.5" style={{ height: 56, padding: "0 12px", borderRadius: 12, cursor: "pointer", background: on ? "#F3F7F4" : "transparent", boxShadow: on ? `inset 0 0 0 1.5px ${C.forest}` : `inset 0 0 0 1px ${C.line}` }}>
                <PlayDot src={v.preview} onEnded={heardSample} label={`${shortVoice(v.name)}'s sample`} />
                <div className="min-w-0 flex-1">
                  <div className="clamp1" style={{ fontSize: 14, fontWeight: 600, lineHeight: "18px" }}>{shortVoice(v.name)}</div>
                  <div className="clamp1" style={{ fontSize: 12, color: C.muted, lineHeight: "16px" }}>{desc(v)}</div>
                </div>
                <span className="mono" style={{ fontSize: 11, color: on ? C.forest : C.faint }}>{stt}</span>
              </div>
            );
          })}
        </div>
        {order.length > 10 && <Btn kind="ghost" size="sm" onClick={() => setAll((x) => !x)} style={{ marginTop: 8 }}>{all ? "Show fewer" : `Show all ${order.length}`}</Btn>}
      </div>
      {chosen && <Stage style={{ padding: p.phone ? 20 : 28 }}>
        <div className="flex flex-wrap items-center justify-between gap-2" style={{ position: "relative" }}><Label style={{ color: C.mint }}>{shortVoice(name)} · your hook</Label><span className="mono" style={{ fontSize: 11, color: C.sMuted }}>{chars(hookChars)} · ElevenLabs</span></div>
        <div className="serif" style={{ fontSize: p.phone ? 22 : 26, lineHeight: p.phone ? "29px" : "33px", marginTop: 12, maxWidth: 460, position: "relative" }}>“{m.hook?.text}”</div>
        {tri ? <>
          <div className="flex items-center gap-3" style={{ marginTop: 24, position: "relative" }}>
            <PlayDot src={tri.src} dark s={40} onEnded={heardHook} label={`${shortVoice(name)} reading your hook`} />
            <div style={{ flex: 1, height: 6, borderRadius: 6, background: "rgba(247,247,242,.14)" }}><div style={{ width: `${hookProg.p * 100}%`, height: "100%", borderRadius: 6, background: C.mint }} /></div>
            <span className="mono" style={{ fontSize: 11, color: C.sMuted, minWidth: 34, textAlign: "right" }}>{tm(hookProg.t)}</span>
          </div>
          <div className="mono flex flex-wrap justify-between gap-2" style={{ fontSize: 11, color: C.sMuted, marginTop: 12, marginLeft: 52 }}>
            <span style={{ color: tri.heard ? C.mint : C.sMuted }}>{tri.heard ? "Heard to the end" : "Play it to the end to choose this voice"}</span>
            <button type="button" onClick={tryHook} disabled={!!A.busy} style={{ color: C.sMuted, textDecoration: "underline" }}>{busyLabel(A.busy, "hook", `Read it again · ${chars(hookChars)}`, "Reading")}</button>
          </div>
        </> : <div style={{ marginTop: 22, position: "relative" }}><Btn dark cost={chars(hookChars)} onClick={tryHook}>{busyLabel(A.busy, "hook", `Try ${shortVoice(name)} on your hook`, "Reading your hook")}</Btn></div>}
      </Stage>}
      {chosen && <div className="card" style={{ padding: "6px 20px" }}>
        {[
          { ok: !!m.samples, t: "Listen to samples", c: "" },
          { ok: !!tri?.heard, t: `Try ${shortVoice(name)} on your hook`, c: chars(hookChars) },
          { ok: done, t: "Voice the whole script", c: chars(M.scriptChars), act: !done },
        ].map((r, i) => (
          <div key={r.t} className="flex flex-wrap items-center gap-3" style={{ minHeight: 48, borderTop: i ? `1px solid ${C.line}` : undefined, padding: "6px 0" }}>
            {r.ok ? <span style={{ width: 20, height: 20, borderRadius: 99, background: C.forest, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Check size={11} weight="bold" color="#fff" /></span> : <span className="mono" style={{ width: 20, height: 20, borderRadius: 99, border: `1px solid ${C.strong}`, color: C.faint, fontSize: 11, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</span>}
            <span style={{ fontSize: 14, fontWeight: 500 }}>{r.t}</span>
            <span className="mono" style={{ marginLeft: "auto", fontSize: 12, color: C.ink }}>{r.c}</span>
          </div>
        ))}
        {!done && !tri?.heard && <div className="t-small muted" style={{ padding: "0 0 12px 32px" }}>Hear {shortVoice(name)} read your hook to the end, then voice the whole script.</div>}
      </div>}
      {m.voice && <div className="card flex flex-wrap items-center gap-3" style={{ padding: "12px 16px" }}>
        <PlayDot src={m.voice.src} label="Play your voice" />
        <div className="min-w-0 flex-1">
          <div className="clamp1" style={{ fontSize: 14, fontWeight: 600 }}>{shortVoice(m.voice.name)} · the whole script</div>
          <div className="mono" style={{ fontSize: 11, color: M.stale.voice ? C.clay : C.muted }}>{M.stale.voice ? "reads an older script · " : ""}ElevenLabs · {chars(m.voice.chars)}{m.voice.secs ? ` · ${tm(m.voice.secs)}` : ""}</div>
          <div style={{ height: 3, borderRadius: 3, background: C.warm, marginTop: 6 }}><div style={{ width: `${fullProg.p * 100}%`, height: "100%", borderRadius: 3, background: C.forest }} /></div>
        </div>
      </div>}
      <ErrLine>{A.err}</ErrLine>
    </>,
    right: (
      <AskCard title="Petri's notes" sub="ElevenLabs" foot={
        <div>
          <Label style={{ marginBottom: 8 }}>Versions</Label>
          {m.voice && <VRow tag="Full" what={shortVoice(m.voice.name)} meta={m.voice.secs ? tm(m.voice.secs) : chars(m.voice.chars)} on action={<PlayDot src={m.voice.src} s={24} />} />}
          {(m.voices ?? []).slice().reverse().map((v: any, i: number) => <VRow key={i} tag="Full" what={shortVoice(v.name)} meta={v.at ? fmtDay(v.at) : ""} action={<PlayDot src={v.src} s={24} />} />)}
          {Object.entries(tries).map(([id, t]) => <VRow key={id} tag="Hook" what={shortVoice(t.name)} meta={chars(t.chars)} action={<PlayDot src={t.src} s={24} />} />)}
        </div>
      }>
        <PetriSays>Each hook try uses {chars(hookChars)}.</PetriSays>
        <PetriSays>The whole script is {chars(M.scriptChars)}, about {tm(M.ourSecs)} read aloud.</PetriSays>
        {done && <PetriSays meta={m.voice?.at ? `${fmtDay(m.voice.at)} · ${fmtTime(m.voice.at)}` : undefined}>{shortVoice(m.voice?.name)} reads your script. The storyboard takes its timing from this voice.</PetriSays>}
        {done && !M.has.storyboard && <Btn kind="secondary" onClick={() => nav(stepHref(M, "storyboard"))} arrow>Draw the storyboard</Btn>}
      </AskCard>
    ),
  });
}

// ---------------------------------------------------------------- 5 · the storyboard
/** Their moment for one of your frames: shared words first, else the same point in time. */
function theirsFor(M: MakeM, f: LFrame): LMoment | null {
  if (!M.moments.length) return null;
  const tp = M.ourSecs ? (f.start / M.ourSecs) * M.theirSecs : 0;
  const at = M.moments.find((x) => tp >= x.t && tp < x.end) ?? M.moments[M.moments.length - 1];
  const fw = new Set(sigWords(f.says)); let best = at; let score = -1;
  for (const x of M.moments) { const ov = sigWords(x.says || "").filter((w) => fw.has(w)).length; const s = ov * 10 - Math.abs(x.t - tp) / 10; if (ov > 1 && s > score) { score = s; best = x; } }
  return best;
}
function Density({ M, w, sel }: { M: MakeM; w: number; sel: number }) {
  const LBL = 52, TXT = w > 420 ? 92 : 0;
  const LW = Math.max(100, w - LBL - TXT - 20);
  const total = Math.max(M.theirSecs, M.ourSecs, 1);
  const px = LW / total;
  const f = M.frames[sel]; const mo = f ? theirsFor(M, f) : null;
  const rows = [
    { l: "Theirs", ticks: M.moments.map((x) => x.t), end: M.theirSecs, c: "rgba(247,247,242,.62)", a: `${M.moments.length} moments`, b: M.bd?.stats?.avgShot ? `one every ${M.bd.stats.avgShot} s` : "" },
    { l: "Yours", ticks: M.frames.map((x) => x.start), end: M.ourSecs, c: C.mint, a: `${M.frames.length} frames`, b: M.frames.length ? `one every ${(M.ourSecs / M.frames.length).toFixed(1)} s` : "" },
  ];
  const H = 24, G = 18;
  return (
    <div className="flex" style={{ gap: 10 }}>
      <div className="flex flex-col" style={{ width: LBL, gap: G, flexShrink: 0 }}>{rows.map((r) => <span key={r.l} className="mono" style={{ height: H, lineHeight: `${H}px`, fontSize: 10.5, color: r.l === "Yours" ? C.mint : C.sMuted }}>{r.l.toUpperCase()}</span>)}</div>
      <svg width={LW} height={H * 2 + G} viewBox={`0 0 ${LW} ${H * 2 + G}`} style={{ display: "block", overflow: "visible", flexShrink: 0 }}>
        {rows.map((r, j) => (
          <g key={r.l} transform={`translate(0 ${j * (H + G)})`}>
            <rect x={0} y={H / 2 - 0.5} width={r.end * px} height={1} fill="rgba(247,247,242,.18)" />
            {r.ticks.map((x, i) => <rect key={i} x={x * px} y={3} width={1.5} height={H - 6} rx={0.75} fill={r.c} />)}
          </g>
        ))}
        {f && mo && <>
          <path d={`M ${mo.t * px} ${H} C ${mo.t * px} ${H + G / 2 + 4}, ${f.start * px} ${H + G / 2 - 4}, ${f.start * px} ${H + G}`} stroke={C.lav} strokeWidth={1.5} fill="none" strokeDasharray="3 3" />
          <circle cx={mo.t * px} cy={H / 2} r={4} fill={C.lav} />
          <circle cx={f.start * px} cy={H + G + H / 2} r={4} fill={C.lav} />
        </>}
      </svg>
      {TXT > 0 && <div className="flex flex-col" style={{ width: TXT, gap: G }}>{rows.map((r) => <div key={r.l} className="mono" style={{ height: H, fontSize: 10.5, lineHeight: "12px", whiteSpace: "nowrap" }}><div style={{ color: r.l === "Yours" ? C.mint : C.stone }}>{r.a}</div><div style={{ color: C.sMuted }}>{r.b}</div></div>)}</div>}
    </div>
  );
}
function BoardGrid({ M, cols, sel, onPick }: { M: MakeM; cols: number; sel: number; onPick: (i: number) => void }) {
  const shade = ["rgba(247,247,242,.55)", "rgba(247,247,242,.22)"];
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, columnGap: 6, rowGap: 10 }}>
      {M.frames.map((f, idx) => {
        const bi = M.ourBeats.findIndex((b) => b.frames.includes(f));
        const first = M.ourBeats[bi]?.frames[0] === f;
        const on = idx === sel;
        const src = M.still(idx);
        return (
          <button key={f.i} type="button" onClick={() => onPick(idx)} aria-label={`Frame ${f.i + 1}`} title={`${f.i + 1} · ${f.says}`} style={{ minWidth: 0, textAlign: "left" }}>
            <div style={{ position: "relative", height: 14 }}>
              {(first || idx % cols === 0) && <span className="mono" style={{ position: "absolute", left: 0, top: 0, fontSize: 9.5, lineHeight: "10px", color: first ? C.stone : C.sMuted, whiteSpace: "nowrap", zIndex: 1 }}>{first || idx === 0 ? M.ourBeats[bi]?.label : ""}</span>}
              <span style={{ position: "absolute", left: 0, right: -6, bottom: 0, height: 2, background: shade[bi % 2], borderRadius: first ? "2px 0 0 2px" : 0 }} />
            </div>
            <div style={{ position: "relative", marginTop: 4, borderRadius: 6, overflow: "hidden", aspectRatio: "9 / 16", background: "#1B1B19", boxShadow: on ? `0 0 0 2px ${C.lav}` : undefined }}>
              {src && <img src={src} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
              {f.needs === "ai" && <span style={{ position: "absolute", right: 3, top: 3, width: 18, height: 18, borderRadius: 99, background: C.lav, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Sparkle size={11} weight="fill" color={C.ink} /></span>}
              {f.warn && <span style={{ position: "absolute", left: 3, top: 3, width: 8, height: 8, borderRadius: 99, background: "#E9C9AE" }} />}
            </div>
            <div className="mono flex justify-between" style={{ fontSize: 10, lineHeight: "14px", marginTop: 3, color: C.sMuted }}><span style={{ color: on ? C.lav : C.stone }}>{f.i + 1}</span><span>{tm(f.start)}</span></div>
          </button>
        );
      })}
    </div>
  );
}
const usd = (n?: number | null) => (n == null ? null : `$${n.toFixed(2)}`);
/** AI shots: a character first, then a still per shot you approve, then it moves. Every button shows fal's price first. */
function AIShot({ M, f, prices, A }: { M: MakeM; f: LFrame; prices: Prices | null; A: ReturnType<typeof useAct> }) {
  const m = M.m;
  const sheet = m?.sheet; const s = m?.shots?.[f.i];
  const p = prices?.still?.usd;
  const anim = (prices?.animate ?? []).find((a) => a.allowed);
  const secs = Math.max(3, Math.round(f.end - f.start));
  const go = (key: string, fn: () => Promise<unknown>) => A.run(key, fn, M.reload);
  return (
    <div style={{ marginTop: 14, padding: 14, borderRadius: 14, background: C.lav }}>
      <div className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 600 }}><Sparkle size={15} weight="fill" />AI shot</div>
      {f.prompt && <div style={{ fontSize: 13, lineHeight: "19px", marginTop: 6 }}>{f.prompt}</div>}
      {!prices ? <div className="t-tiny" style={{ marginTop: 8, color: "#3A3A52" }}>Getting fal's price</div>
        : !prices.ready ? <div className="t-small" style={{ marginTop: 8, color: "#3A3A52" }}>AI shots are made with fal. Connect fal and pick it as your studio to make them.</div>
        : <div className="flex flex-wrap items-center gap-2" style={{ marginTop: 10 }}>
          {!sheet?.url ? <Btn kind="secondary" size="sm" icon={<Sparkle size={13} />} cost={usd(p) ?? undefined} onClick={() => go("sheet", () => MK.sheet(M.apiId))}>{sheet?.waiting || A.busy === "sheet" ? "Making the character" : "Make the character first"}</Btn>
            : !sheet.approved ? <><img src={sheet.url} alt="" style={{ height: 64, borderRadius: 8 }} /><Btn size="sm" onClick={() => go("ok", () => MK.approve(M.apiId, "sheet"))}>Approve the character</Btn></>
            : !s?.still?.url ? <Btn kind="secondary" size="sm" icon={<Sparkle size={13} />} cost={usd(p) ?? undefined} onClick={() => go("still", () => MK.still(M.apiId, f.i))}>{s?.still?.waiting || A.busy === "still" ? "Making it" : "Make it"}</Btn>
            : !s.still.approved ? <><img src={s.still.url} alt="" style={{ height: 64, borderRadius: 8 }} /><Btn size="sm" onClick={() => go("ok", () => MK.approve(M.apiId, "still", f.i))}>Approve</Btn><Btn kind="ghost" size="sm" cost={usd(p) ?? undefined} onClick={() => go("still", () => MK.still(M.apiId, f.i))}>Again</Btn></>
            : !s.clip ? (anim ? <Btn kind="secondary" size="sm" cost={anim.rate != null ? `about $${(anim.rate * secs).toFixed(2)}` : undefined} onClick={() => go("anim", () => MK.animate(M.apiId, f.i, anim.endpoint))}>Move it</Btn> : <span className="t-small">fal has no model your key can use to move it.</span>)
            : s.clip.file ? <span className="t-small" style={{ fontWeight: 600 }}>In the video</span> : <span className="t-small">Moving on fal</span>}
        </div>}
      <div className="t-tiny" style={{ marginTop: 6, color: "#3A3A52" }}>Pictures and clips from your fal</div>
    </div>
  );
}
function FrameDetail({ M, sel, A }: { M: MakeM; sel: number; A: ReturnType<typeof useAct> }) {
  const f = M.frames[sel];
  const [prices, setPrices] = useState<Prices | null>(null);
  const needsAI = f?.needs === "ai";
  useEffect(() => { if (needsAI && !prices) MK.prices(M.apiId).then(setPrices).catch(() => setPrices({ ready: false })); }, [needsAI]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!f) return null;
  const mo = theirsFor(M, f);
  const bi = M.ourBeats.findIndex((b) => b.frames.includes(f));
  return (
    <div className="card" style={{ padding: 16 }}>
      <div className="flex flex-wrap items-center gap-2">
        <span style={{ fontSize: 15, fontWeight: 600 }}>Frame {f.i + 1}</span>
        <span className="mono" style={{ fontSize: 11, color: C.muted }}>{tm(f.start)}–{tm(f.end)} · {(f.end - f.start).toFixed(1)} s</span>
        <span className="mono" style={{ marginLeft: "auto", fontSize: 11, padding: "1px 8px", borderRadius: 99, background: C.warm, color: C.muted }}>{f.scene}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 104px))", gap: 14, marginTop: 12 }}>
        {[{ src: M.still(sel), l: "Yours", r: M.ourBeats[bi]?.label ?? "" }, { src: mo ? bdSrc(mo.thumb) : null, l: "Theirs here", r: mo ? tm(mo.t) : "" }].map((x) => (
          <div key={x.l}>
            <div style={{ width: "100%", aspectRatio: "9 / 16", borderRadius: 10, border: `1px solid ${C.line}`, overflow: "hidden", background: C.warm }}>{x.src && <img src={x.src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}</div>
            <div className="flex justify-between gap-1" style={{ marginTop: 6, fontSize: 12, fontWeight: 500 }}><span className="clamp1">{x.l}</span><span className="mono" style={{ fontSize: 11, color: C.faint }}>{x.r}</span></div>
          </div>
        ))}
      </div>
      {f.what && <div style={{ fontSize: 14, lineHeight: "20px", marginTop: 12 }}>{f.what}</div>}
      {f.onScreen ? <div className="t-small" style={{ marginTop: 4 }}>On screen: “{f.onScreen}”</div> : !f.what && <div style={{ fontSize: 14, lineHeight: "20px", marginTop: 12 }}>“{f.says}”</div>}
      {(f.theirs || mo?.what) && <div className="t-small muted clamp2" style={{ marginTop: 4 }}>Theirs: {f.theirs ?? mo?.what}</div>}
      {f.warn && <div className="t-small" style={{ marginTop: 6, color: C.clay }}>{f.warn}</div>}
      {needsAI && <AIShot M={M} f={f} prices={prices} A={A} />}
    </div>
  );
}
/** Ask for a change in plain words: Claude Code edits the storyboard, Remotion redraws, a new version renders. */
function ChangeCard({ M, title = "Ask for a change", sel }: { M: MakeM; title?: string; sel?: number }) {
  const A = useAct();
  const [text, setText] = useState("");
  const job = M.jobs.change;
  const running = M.running(job) || M.running(M.jobs.render) || M.running(M.jobs.board);
  const send = () => A.run("change", () => MK.change(M.apiId, text.trim()), async () => { setText(""); await M.reload(); });
  const changes = (M.m?.changes ?? []) as { ask: string; reply: string; at: string; changed?: number | null }[];
  const n = M.videos.length;
  return (
    <AskCard title={title} sub="on this Mac" box={<>
      {job && job.status !== "done" && <div style={{ padding: 12, borderRadius: 12, background: C.warm }}><JobSteps job={job} /></div>}
      {job?.status === "failed" && <ErrLine>{job.error}</ErrLine>}
      <AskInput value={text} onChange={setText} onSend={send} busy={A.busy === "change"} disabled={running || !M.has.storyboard} placeholder={running ? "Petri is on the last change" : n ? `What should v${n + 1} change?` : "What should change?"} chips={sel != null && M.frames[sel] ? [`Frame ${M.frames[sel].i + 1}: `] : []} />
      <ErrLine>{A.err}</ErrLine>
    </>}>
      {changes.length === 0 && <PetriSays>Name a frame and say what to change. Petri edits only that, redraws it and makes the next version.</PetriSays>}
      {changes.slice(-3).map((c, i) => (
        <Fragment key={i}>
          <YouSay meta={`${fmtDay(c.at)} · ${fmtTime(c.at)}`}><span className="clamp3">{c.ask}</span></YouSay>
          <PetriSays meta={c.changed != null ? `${c.changed} ${c.changed === 1 ? "frame" : "frames"} changed · redrawn on this Mac` : "redrawn on this Mac"}>{c.reply}</PetriSays>
        </Fragment>
      ))}
    </AskCard>
  );
}

export function BoardStep(p: StepProps) {
  const { M } = p;
  const shell = useShell(p, "storyboard");
  const nav = useNavigate();
  const A = useAct();
  const [sel, setSel] = useState(0);
  const [box, bw] = useBoxW<HTMLDivElement>(520);
  const job = M.jobs.board;
  const draw = () => A.run("board", () => MK.board(M.apiId, M.host, M.m?.route), M.reload);
  const render = () => A.run("render", () => MK.render(M.apiId), async () => { await M.reload(); nav(stepHref(M, "video")); });
  const voice = shortVoice(M.m?.voice?.name);
  if (!M.has.storyboard) {
    const running = M.running(job);
    return shell({
      primary: !M.has.voice ? <Next M={M} to="voice">{M.film ? "Record yourself first" : "Voice the script first"}</Next> : running ? undefined : <Btn arrow onClick={draw}>{busyLabel(A.busy, "board", M.film ? "Plan the storyboard" : "Draw the storyboard", "Starting")}</Btn>,
      center: running || job?.status === "failed" ? (
        <Stage night style={{ padding: 28, minHeight: 340 }}>
          <div style={{ position: "relative", maxWidth: 460 }}>
            <div className="serif" style={{ fontSize: 30, lineHeight: "37px" }}>{job?.status === "failed" ? "The storyboard stopped." : "Your Claude Code is writing your video."}</div>
            <div style={{ marginTop: 22 }}><JobSteps job={job} dark /></div>
            {job?.status === "failed" && <ErrLine dark style={{ marginTop: 16 }} action={<Btn size="sm" dark kind="secondary" onClick={draw}>Try again</Btn>}>{job.error}</ErrLine>}
          </div>
        </Stage>
      ) : M.film && M.has.voice ? (
        <Before phone={p.phone} line="Your Claude Code writes everything around your take in Remotion: the words on screen, captions and cutaways, like theirs." steps={FILM_BOARD_STEPS}
          action={<Btn arrow onClick={draw}>{busyLabel(A.busy, "board", "Plan the storyboard", "Starting")}</Btn>} note="On this Mac, with Claude Code and Remotion"
          preview={<><PreviewHead label="Your take" meta={M.take?.secs ? tm(M.take.secs) : undefined} /><TakeVideo M={M} w={180} /></>}>
          <ErrLine>{A.err}</ErrLine>
        </Before>
      ) : M.film ? (
        <Before phone={p.phone} line="The storyboard is cut on your own take. Record yourself first." action={<Next M={M} to="voice">Record yourself</Next>}
          preview={<><PreviewHead label={M.lines.length ? "Your lines" : "Their beats"} /><BeatRows M={M} /></>} />
      ) : M.has.voice ? (
        <Before phone={p.phone} line={M.noVoice ? "Your Claude Code writes the whole video in Remotion, like theirs: music and your words on screen." : `Your Claude Code writes the whole video in Remotion, like theirs, timed to ${voice}'s voice.`} steps={M.noVoice ? BOARD_STEPS.slice(1) : BOARD_STEPS}
          action={<Btn arrow onClick={draw}>{busyLabel(A.busy, "board", "Draw the storyboard", "Starting")}</Btn>} note="On this Mac, with Claude Code and Remotion"
          preview={<><PreviewHead label={M.noVoice ? "Your lines, on screen" : `Your lines, timed to ${voice}'s voice`} meta={tm(M.ourSecs)} /><BeatRows M={M} timed={!M.noVoice} /></>}>
          <ErrLine>{A.err}</ErrLine>
        </Before>
      ) : (
        <Before phone={p.phone} line="The storyboard is timed to your voice. Voice the script first." action={<Next M={M} to="voice">Voice the script</Next>}
          preview={<><PreviewHead label={M.lines.length ? "Your lines" : "Their beats"} /><BeatRows M={M} /></>} />
      ),
      actions: running ? undefined : <></>,
    });
  }
  const cols = Math.max(4, Math.min(12, Math.floor((bw - 40) / 46)));
  const i = Math.min(sel, M.frames.length - 1);
  const busyRender = M.running(M.jobs.render) || M.running(M.jobs.change);
  const primary = M.stale.board ? <Btn onClick={draw}>{busyLabel(A.busy, "board", "Draw it again", "Starting")}</Btn>
    : busyRender ? <Next M={M} to="video">Making the video</Next>
    : !M.has.video || M.stale.video ? <Btn arrow onClick={render}>{busyLabel(A.busy, "render", "Make the video", "Starting")}</Btn>
    : <Next M={M} to="video">Your video</Next>;
  const fbeat = M.ourBeats.findIndex((b) => b.frames.includes(M.frames[i]));
  return shell({
    primary,
    hi: null,
    banner: M.stale.board ? <UpdateBanner>{M.stale.voice ? "The script changed. Voice it again, then draw the storyboard again." : "The voice changed since this storyboard was drawn."}</UpdateBanner> : undefined,
    center: <>
      <div ref={box}>
        <Stage style={{ padding: "20px 20px 22px" }}>
          {M.running(job) && <div style={{ marginBottom: 16, padding: 14, borderRadius: 14, background: "rgba(247,247,242,.06)", border: `1px solid ${C.sLine}` }}><JobSteps job={job} dark /></div>}
          <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 14 }}>
            <Label style={{ color: C.sMuted }}>{M.frames.length} frames{M.film ? ", cut on your take" : M.noVoice ? ", no voice, like theirs" : voice ? `, timed to ${voice}'s voice` : ""}</Label>
            <span className="mono" style={{ fontSize: 11, color: C.sMuted }}>{fbeat >= 0 ? `${M.ourBeats[fbeat].label} · ` : ""}{tm(M.ourSecs)}</span>
          </div>
          <Density M={M} w={bw - 40} sel={i} />
          <div style={{ height: 1, background: C.sLine, margin: "18px 0 12px" }} />
          <BoardGrid M={M} cols={p.phone ? Math.max(4, Math.min(7, cols)) : cols} sel={i} onPick={setSel} />
        </Stage>
      </div>
      <ErrLine>{A.err}</ErrLine>
    </>,
    right: <><FrameDetail M={M} sel={i} A={A} /><ChangeCard M={M} sel={i} /></>,
  });
}

// ---------------------------------------------------------------- 6 · your video
/** The timeline under the player, like an editor's: about ten seconds around the playhead, one row each for
 *  the frames, the voice (its lines, as timed) and the music, and the whole video as a thin bar under it.
 *  Click a frame, a line or the bar to jump there. */
function Strip({ M, t, onSeek, w }: { M: MakeM; t: number; onSeek: (s: number) => void; w: number }) {
  const total = M.ourSecs || 1;
  const win = Math.min(total, 10);
  const from = Math.max(0, Math.min(total - win, t - win * 0.3));
  const to = from + win;
  const LBL = w >= 440 ? 76 : 0;
  const W = Math.max(160, w - LBL);
  const sx = (x: number) => ((x - from) / win) * W;
  const span = (a: number, b: number) => { const l = Math.max(0, sx(a)); return { left: l, width: Math.max(2, Math.min(W, sx(b)) - l - 2) }; };
  const inWin = M.frames.map((f, idx) => ({ f, idx })).filter(({ f }) => f.end > from && f.start < to);
  const lines = M.lines.filter((l) => l.start != null && l.end != null && l.end > from && l.start < to);
  const music = M.m?.music?.name as string | undefined;
  const ticks: number[] = []; for (let x = Math.ceil(from); x <= to + 1e-6; x += 1) ticks.push(x);
  const seekBar = (e: React.MouseEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); onSeek(Math.max(0, Math.min(total, ((e.clientX - r.left) / r.width) * total))); };
  const row = (label: string, icon: ReactNode, h: number, body: ReactNode, gap = 6) => (
    <div className="flex" style={{ marginTop: gap }}>
      {LBL > 0 && <span className="flex items-center gap-1.5" style={{ width: LBL, flexShrink: 0, fontSize: 12, color: C.sMuted }}>{icon}{label}</span>}
      <div style={{ position: "relative", height: h, width: W, overflow: "hidden" }}>{body}</div>
    </div>
  );
  const chip: React.CSSProperties = { position: "absolute", top: 0, bottom: 0, borderRadius: 4, fontSize: 11, lineHeight: "22px", padding: "0 5px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textAlign: "left" };
  return (
    <div>
      <div style={{ position: "relative" }}>
        <div style={{ position: "relative", height: 14, width: W, marginLeft: LBL }}>
          {ticks.filter((x) => sx(to) - sx(x) > 44).map((x) => <span key={x} className="mono" style={{ position: "absolute", left: sx(x), fontSize: 10, color: C.sMuted }}>{tm(x)}</span>)}
          <span className="mono" style={{ position: "absolute", right: 0, fontSize: 10, color: C.sMuted }}>{tm(to)}</span>
        </div>
        {row("Frames", <FilmSlate size={13} />, 76, inWin.map(({ f, idx }) => {
          const src = M.still(idx);
          return <button key={f.i} type="button" aria-label={`Go to frame ${f.i + 1}`} onClick={() => onSeek(Math.max(f.start, 0.01))} style={{ position: "absolute", top: 0, bottom: 0, ...span(f.start, f.end), borderRadius: 4, overflow: "hidden", background: "#1B1B19", padding: 0 }}>
            {src && <img src={src} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 30%", display: "block" }} />}
            <span className="mono" style={{ position: "absolute", left: 3, bottom: 2, fontSize: 9, color: C.ink, background: "rgba(255,255,255,.85)", borderRadius: 3, padding: "0 3px" }}>{f.i + 1}</span>
          </button>;
        }), 4)}
        {lines.length > 0 && row("Voice", <Waveform size={13} />, 22, lines.map((l) => {
          const on = t >= (l.start as number) && t < (l.end as number);
          return <button key={l.k} type="button" title={l.says} onClick={() => onSeek((l.start as number) + 0.01)} style={{ ...chip, ...span(l.start as number, l.end as number), background: on ? C.mint : "rgba(247,247,242,.14)", color: on ? C.ink : C.stone }}>{l.says}</button>;
        }))}
        {music && row("Music", <MusicNotes size={13} />, 22, <span className="mono" style={{ ...chip, left: 0, right: 0, background: "rgba(247,247,242,.08)", color: C.sMuted, boxShadow: "inset 0 0 0 1px rgba(247,247,242,.12)" }}>{music}</span>)}
        <span style={{ position: "absolute", left: LBL + sx(t), top: 16, bottom: 0, width: 2, borderRadius: 2, background: C.stone, pointerEvents: "none" }} />
      </div>
      <div style={{ position: "relative", height: 14, marginTop: 6, width: W, marginLeft: LBL, overflow: "hidden" }}>
        {M.ourBeats.filter((b) => b.end > from && b.start < to).map((b) => { const l = Math.max(0, sx(b.start)); const ww = Math.min(W, sx(b.end)) - l; return <span key={b.label + b.start} className="mono" style={{ position: "absolute", left: l, width: ww, fontSize: 9.5, lineHeight: "14px", color: C.sMuted, borderLeft: `1px solid ${C.sLine}`, paddingLeft: 3, whiteSpace: "nowrap", overflow: "hidden" }}>{ww > b.label.length * 6 + 8 ? b.label : ""}</span>; })}
      </div>
      <div className="flex items-center" style={{ gap: 10, marginTop: 12 }}>
        <span className="mono" style={{ fontSize: 10, color: C.sMuted, flexShrink: 0, width: LBL ? LBL - 10 : undefined }}>Whole video</span>
        <div role="slider" aria-label="Whole video" aria-valuemin={0} aria-valuemax={Math.round(total)} aria-valuenow={Math.round(t)} tabIndex={0} onClick={seekBar} style={{ position: "relative", flex: 1, height: 16, cursor: "pointer" }}>
          {M.frames.map((f) => <span key={f.i} style={{ position: "absolute", left: `${(f.start / total) * 100}%`, width: `calc(${((f.end - f.start) / total) * 100}% - 1px)`, top: 3, bottom: 3, borderRadius: 2, background: "rgba(247,247,242,.2)" }} />)}
          <span style={{ position: "absolute", left: `${(from / total) * 100}%`, width: `${(win / total) * 100}%`, top: 0, bottom: 0, borderRadius: 4, boxShadow: `inset 0 0 0 1.5px ${C.stone}`, pointerEvents: "none" }} />
        </div>
        <span className="mono" style={{ fontSize: 10, color: C.sMuted, flexShrink: 0 }}>{tm(total)}</span>
      </div>
    </div>
  );
}
function CaptionCard({ M }: { M: MakeM }) {
  const d = useD();
  const [copied, setCopied] = useState(false);
  const cap0 = M.m?.script?.caption as string | undefined;
  if (!cap0) return null;
  const tags = M.theirs?.host && M.theirs.host === d.host ? ((d.brief?.hashtags ?? []) as string[]).slice(0, 4).map((h) => `#${h}`).join(" ") : "";
  const copy = () => navigator.clipboard?.writeText(tags ? `${cap0}\n\n${tags}` : cap0).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); }).catch(() => undefined);
  return (
    <div className="card" style={{ padding: 18 }}>
      <div className="flex items-center justify-between"><Label>Caption to post</Label><Btn kind="secondary" size="sm" icon={copied ? <Check size={14} /> : <Copy size={14} />} onClick={copy}>{copied ? "Copied" : "Copy"}</Btn></div>
      <div style={{ fontSize: 14, lineHeight: "21px", marginTop: 10, whiteSpace: "pre-line" }}>{cap0}</div>
      {tags && <div className="mono" style={{ fontSize: 11, color: C.muted, marginTop: 8 }}>{tags}</div>}
    </div>
  );
}
export function VideoStep(p: StepProps) {
  const { M } = p;
  const shell = useShell(p, "video");
  const A = useAct();
  const nav = useNavigate();
  const [pick, setPick] = useState<number | null>(null);
  const [t, setT] = useState(0);
  const vref = useRef<HTMLVideoElement>(null);
  const [box, bw] = useBoxW<HTMLDivElement>(520);
  const rjob = M.running(M.jobs.render) ? M.jobs.render : M.running(M.jobs.change) ? M.jobs.change : null;
  const render = () => A.run("render", () => MK.render(M.apiId), M.reload);
  const n = M.videos.length;
  if (!n) {
    return shell({
      primary: !M.has.storyboard ? <Next M={M} to="storyboard">Draw the storyboard first</Next> : rjob ? undefined : <Btn arrow onClick={render}>{busyLabel(A.busy, "render", "Make the video", "Starting")}</Btn>,
      center: rjob || M.jobs.render?.status === "failed" ? (
        <Stage night style={{ padding: 28, minHeight: 360 }}>
          <div style={{ position: "relative", maxWidth: 460 }}>
            <span className="flex items-center gap-2" style={{ fontSize: 13, color: C.mint }}>{rjob && <span className="live-dot" />}{rjob ? "Making v1 on this Mac" : "The video stopped"}</span>
            <div className="serif" style={{ fontSize: 30, lineHeight: "37px", marginTop: 12 }}>{rjob ? `Drawing all ${M.frames.length} frames.` : "Remotion couldn't finish."}</div>
            <div style={{ marginTop: 22 }}><JobSteps job={rjob ?? M.jobs.render} dark /></div>
            {!rjob && <ErrLine dark style={{ marginTop: 16 }} action={<Btn size="sm" dark kind="secondary" onClick={render}>Try again</Btn>}>{M.jobs.render?.error}</ErrLine>}
          </div>
        </Stage>
      ) : M.has.storyboard ? (
        <Before phone={p.phone} line={`Remotion renders the video your Claude Code wrote, all ${M.frames.length} frames, on this Mac.`} steps={RENDER_STEPS}
          action={<Btn arrow onClick={render}>{busyLabel(A.busy, "render", "Make the video", "Starting")}</Btn>} note="On this Mac, with Remotion"
          preview={<><PreviewHead label="Your storyboard" meta={`${M.frames.length} frames · ${tm(M.ourSecs)}`} /><StillStrip M={M} /></>}>
          <ErrLine>{A.err}</ErrLine>
        </Before>
      ) : (
        <Before phone={p.phone} line="Your video is drawn from the storyboard. Draw the storyboard first." action={<Next M={M} to="storyboard">Draw the storyboard</Next>}
          preview={<><PreviewHead label={M.lines.length ? "Your lines" : "Their beats"} meta={M.has.voice ? tm(M.ourSecs) : undefined} /><BeatRows M={M} timed={M.has.voice} /></>} />
      ),
      actions: rjob ? undefined : <></>,
    });
  }
  const vi = Math.min(pick ?? n - 1, n - 1);
  const v = M.videos[vi];
  const board = M.m?.board ?? {};
  const facts: [string, string][] = [
    ["Length", `${tm(v.secs)}${M.theirSecs ? ` · theirs ${tm(M.theirSecs)}` : ""}`],
    ...(board.w && board.h ? [["Size", `${board.w}×${board.h}`] as [string, string]] : []),
    ["File", `${mb(v.bytes)} · mp4`],
    ...(v.ms ? [["Made", `in ${tm(v.ms / 1000)} on this Mac`] as [string, string]] : []),
  ];
  const side = !p.phone && bw >= 500;
  const playerW = p.phone ? Math.min(260, bw - 40) : side ? (bw >= 560 ? 264 : 232) : Math.min(264, bw - 48);
  const file = `${(M.title || "video").replace(/[^\w ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "video"}-v${v.v}.mp4`;
  const download = <LinkBtn href={`${v.src}?download=1`} download={file} icon={<DownloadSimple size={16} weight="bold" />} size={p.phone ? "lg" : "md"} full={p.phone}>Download</LinkBtn>;
  const finder = <Btn kind="secondary" icon={<FolderOpen size={16} />} onClick={() => A.run("open", () => MK.open(M.apiId))}>{p.phone ? "Finder" : "Show in Finder"}</Btn>;
  const seek = (s: number) => { const el = vref.current; if (el) { el.currentTime = s; setT(s); } };
  return shell({
    primary: download, secondary: finder,
    banner: M.stale.video ? <UpdateBanner action={<Btn kind="secondary" size="sm" onClick={render} style={rjob ? { opacity: 0.5, pointerEvents: "none" } : undefined}>{busyLabel(A.busy, "render", `Make v${n + 1}`, "Starting")}</Btn>}>{M.stale.board ? "Earlier steps changed. Update the storyboard, then make the video again." : `The storyboard changed since v${M.videos[n - 1].v}.`}</UpdateBanner> : undefined,
    center: <>
      <div ref={box}>
        <Stage style={{ padding: p.phone ? 16 : 24 }}>
          {rjob && <div style={{ marginBottom: 16, padding: 14, borderRadius: 14, background: "rgba(247,247,242,.06)", border: `1px solid ${C.sLine}` }}><div className="flex items-center gap-2" style={{ fontSize: 13, color: C.mint, marginBottom: 10 }}><span className="live-dot" />Making v{n + 1} on this Mac</div><JobSteps job={rjob} dark /></div>}
          <div className={side ? "flex" : "flex flex-col items-center"} style={{ gap: 24 }}>
            <video ref={vref} key={v.src} src={v.src} poster={M.still(0) ?? undefined} controls playsInline preload="metadata" onTimeUpdate={(e) => setT((e.target as HTMLVideoElement).currentTime)}
              style={{ width: playerW, aspectRatio: "9 / 16", borderRadius: 16, background: "#1B1B19", flexShrink: 0, boxShadow: "0 0 0 1px rgba(247,247,242,.12), 0 24px 48px -16px rgba(0,0,0,.6)" }} />
            <div className="flex min-w-0 flex-1 flex-col" style={{ width: side ? undefined : "100%" }}>
              <Label style={{ color: C.sMuted }}>Versions</Label>
              <div className="flex flex-wrap items-center gap-2" style={{ marginTop: 10 }}>
                {M.videos.map((x: any, j: number) => <button key={j} type="button" aria-pressed={j === vi} onClick={() => setPick(j)} className="mono inline-flex items-center gap-1.5" style={{ height: 30, padding: "0 12px", borderRadius: 99, background: j === vi ? C.stone : "rgba(247,247,242,.08)", color: j === vi ? C.ink : C.stone, fontSize: 12, fontWeight: 500 }}>{j === vi && <Check size={12} weight="bold" />}v{x.v}</button>)}
                <span className="mono" style={{ fontSize: 11, color: C.sMuted }}>{fmtDay(v.at)} · {fmtTime(v.at)}</span>
              </div>
              {v.ask && <div className="clamp2" style={{ fontSize: 12, lineHeight: "17px", color: C.sMuted, marginTop: 10 }}>After: “{v.ask}”</div>}
              <div className="flex flex-col" style={{ marginTop: 16 }}>
                {facts.map(([a, b]) => <div key={a} className="flex items-center justify-between gap-3" style={{ height: 34, borderTop: `1px solid ${C.sLine}` }}><span style={{ fontSize: 13, color: C.sMuted }}>{a}</span><span className="mono" style={{ fontSize: 12, color: C.stone }}>{b}</span></div>)}
              </div>
              <div style={{ flex: 1, minHeight: 14 }} />
              <div style={{ padding: 14, borderRadius: 14, background: "rgba(247,247,242,.05)", border: `1px solid ${C.sLine}` }}>
                <div className="mono" style={{ fontSize: 10.5, color: C.sMuted }}>MADE FROM</div>
                <div className="flex flex-col" style={{ gap: 4, marginTop: 8, fontSize: 12, lineHeight: "17px" }}>
                  <span>{v.frames ?? M.frames.length} frames · {M.ourBeats.length} beats</span>
                  {M.m?.voice && <span>{shortVoice(M.m.voice.name)}'s voice · {chars(M.m.voice.chars)}</span>}
                  {M.m?.music?.name && <span className="clamp1">{M.m.music.name}</span>}
                </div>
              </div>
            </div>
          </div>
          {M.frames.length > 0 && <><div style={{ height: 1, background: C.sLine, margin: "22px 0 16px" }} /><Strip M={M} t={t} onSeek={seek} w={bw - (p.phone ? 32 : 48)} /></>}
        </Stage>
      </div>
      <ErrLine>{A.err}</ErrLine>
    </>,
    right: <><ChangeCard M={M} /><CaptionCard M={M} /></>,
  });
}


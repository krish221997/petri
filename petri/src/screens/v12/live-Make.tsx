// Make yours in the app: /make (what you're making, and finds to start from), /make/:id and /make/:id/:step.
// :id is the video's id (What's working sends it); the make on disk is its lowercased safe() id, and the page
// switches to the video's own id once the make says it. Opening a video with no make starts reading it.
import { useEffect, useRef } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowRight } from "@phosphor-icons/react";
import { Ascii, Btn, Cover, Frame, Header, Label, MFrame, Pick, Stage, times, to, useD } from "./kit";
import { useLive } from "./live";
import { C, tm } from "./Make";
import type { LiveRoute } from "./app-routes";
import { MK, enc, fmtDay, isStep, safeId, startFinds, stopAudio, useMake, useWinW, STEP_LIST, type StepKey } from "./live-MakeKit";
import { BoardStep, IdeaStep, ScriptStep, TheirsStep, VideoStep, VoiceStep } from "./live-MakeSteps";

// ---------------------------------------------------------------- one make
const STEP_VIEW = { theirs: TheirsStep, idea: IdeaStep, script: ScriptStep, voice: VoiceStep, storyboard: BoardStep, video: VideoStep } as const;
/** Where a make opens: the furthest step it has reached. */
const furthest = (has: Record<StepKey, boolean>): StepKey => (has.video ? "video" : has.storyboard ? "storyboard" : has.voice ? "voice" : has.script ? "script" : has.idea ? "idea" : "theirs");

function MakePage() {
  useLive();
  const { id = "", step } = useParams();
  const nav = useNavigate();
  const M = useMake(id);
  const winW = useWinW();
  const started = useRef<string | null>(null);
  useEffect(() => () => stopAudio(), []);
  // the make says its video's own id (case matters for the server's jobs and their video): use it in the URL
  useEffect(() => { if (M.ready && M.apiId && M.apiId !== id) nav(to(`/make/${enc(M.apiId)}${step ? `/${step}` : ""}`), { replace: true }); }, [M.ready, M.apiId, id, step]); // eslint-disable-line react-hooks/exhaustive-deps
  // a video with no make and no breakdown yet: start reading it (once)
  useEffect(() => {
    if (!M.ready || M.m || !M.start || M.bd || M.jobs.breakdown || !M.theirs || started.current === M.apiId) return;
    started.current = M.apiId;
    MK.start(M.apiId, M.host).then(M.reload).catch(() => M.reload());
  }, [M.ready, M.m, M.start, M.bd, M.jobs.breakdown, M.theirs, M.apiId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (step && !isStep(step)) return <Navigate to={to(`/make/${enc(id)}`)} replace />;
  if (!step && M.ready) return <Navigate to={to(`/make/${enc(M.apiId)}/${furthest(M.has)}`)} replace />;
  const at: StepKey = isStep(step) ? step : "theirs";
  const View = STEP_VIEW[at];
  return <Pick d={() => <View M={M} winW={winW} />} m={() => <View M={M} winW={winW} phone />} />;
}

// ---------------------------------------------------------------- the list
type MakeRow = { id: string; from: string | null; title: string | null; step: StepKey; videos: number; updatedAt: string | null; name?: string | null; poster?: string | null; over?: number | null; platform?: string | null; theirSecs?: number | null; still?: string | null; secs?: number | null; frames?: number };
const reached = (r: MakeRow) => STEP_LIST.findIndex((s) => s.id === r.step);
const hrefOf = (r: MakeRow) => to(`/make/${enc(r.from ?? r.id)}`);

function Thumb({ src, w, label, dark }: { src?: string | null; w: number; label?: string; dark?: boolean }) {
  return (
    <div style={{ position: "relative", width: w, height: Math.round((w * 16) / 9), borderRadius: 12, overflow: "hidden", background: dark ? "#1B1B19" : C.warm, flexShrink: 0, boxShadow: dark ? "0 0 0 1px rgba(247,247,242,.18)" : undefined }}>
      {src && <img src={src} alt="" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      {label && <span className="mono" style={{ position: "absolute", left: 8, bottom: 8, fontSize: 11, color: C.ink, background: "rgba(255,255,255,.85)", padding: "0 6px", borderRadius: 6 }}>{label}</span>}
    </div>
  );
}
function MakeCard({ r, phone }: { r: MakeRow; phone?: boolean }) {
  const nav = useNavigate();
  const n = reached(r);
  return (
    <Stage style={{ padding: phone ? 18 : 28, display: "flex", gap: phone ? 16 : 32, alignItems: phone ? "stretch" : "center", flexDirection: phone ? "column" : "row" }}>
      <div className="flex items-center" style={{ gap: 14, flexShrink: 0 }}>
        <Thumb src={r.poster} w={phone ? 96 : 132} label={r.theirSecs ? `Theirs · ${tm(r.theirSecs)}` : "Theirs"} dark />
        <ArrowRight size={20} color={C.sMuted} />
        <Thumb src={r.still} w={phone ? 96 : 132} label={r.secs ? `Yours · ${tm(r.secs)}` : "Yours"} dark />
      </div>
      <div className="min-w-0 flex-1">
        {r.name && <div className="t-label" style={{ color: C.mint }}>Like {r.name}'s{r.over != null ? ` · ${times(r.over)} their average` : ""}</div>}
        <div className="serif" style={{ fontSize: phone ? 26 : 32, lineHeight: phone ? "32px" : "38px", marginTop: 10 }}>{r.title ?? "Not written yet"}</div>
        <div className="flex items-center" style={{ gap: phone ? 10 : 18, marginTop: 18, flexWrap: "wrap" }}>
          {STEP_LIST.map((s, i) => <span key={s.id} className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 500, color: i <= n ? C.stone : C.sMuted }}><DarkStep done={i <= n} n={i + 1} />{phone ? s.short : s.label}</span>)}
        </div>
        <div className="mono" style={{ fontSize: 12, color: C.sMuted, marginTop: 16 }}>{r.videos ? `v${r.videos} ready · ` : ""}{r.frames ? `${r.frames} frames · ` : ""}{r.updatedAt ? `changed ${fmtDay(r.updatedAt)}` : ""}</div>
      </div>
      <div className="flex flex-col items-end" style={{ gap: 10, flexShrink: 0, alignSelf: phone ? "stretch" : "flex-end" }}>
        <Btn size="lg" arrow full={phone} onClick={() => nav(hrefOf(r))}>Open</Btn>
      </div>
    </Stage>
  );
}
function DarkStep({ done, n }: { done: boolean; n: number }) {
  return done ? <span style={{ width: 20, height: 20, borderRadius: 99, background: C.mint, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><svg width="10" height="10" viewBox="0 0 10 10"><path d="M2 5.2 4.1 7.3 8 3" stroke={C.ink} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
    : <span className="mono" style={{ width: 20, height: 20, borderRadius: 99, border: "1px solid rgba(247,247,242,.25)", color: C.sMuted, fontSize: 11, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{n}</span>;
}
function Starts({ phone }: { phone?: boolean }) {
  const d = useD();
  const nav = useNavigate();
  const made = new Set(((d.makes ?? []) as MakeRow[]).map((r) => safeId(r.from ?? r.id)));
  const finds = startFinds().filter((f) => !made.has(safeId(f.vid)));
  const shown = finds.slice(0, phone ? 6 : 12);
  if (!finds.length) return null;
  const w = phone ? 0 : 144;
  return (
    <div style={{ marginTop: phone ? 24 : 36 }}>
      <div className="flex items-end justify-between" style={{ marginBottom: 14 }}>
        <div><Label>Start from a find</Label><div className="t-small muted" style={{ marginTop: 6 }}>Videos that worked on your topics, each ready to make yours</div></div>
        <span className="t-tiny faint">{shown.length} of {finds.length}</span>
      </div>
      <div style={phone ? { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 } : { display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${w}px, 1fr))`, gap: 16 }}>
        {shown.map((f) => (
          <button key={f.vid} type="button" onClick={() => nav(to(`/make/${enc(f.vid)}`))} className="flex min-w-0 flex-col" style={{ textAlign: "left" }}>
            <Cover f={f} w={phone ? 170 : w} style={{ width: "100%", height: "auto", aspectRatio: "9 / 16" }} />
            <div className="clamp1" style={{ fontSize: 13, fontWeight: 600, marginTop: 10, lineHeight: "18px", width: "100%" }}>{f.name}</div>
            <div className="mono" style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{f.over != null ? `${times(f.over)} their average` : f.line}</div>
            <span className="flex items-center gap-1" style={{ marginTop: 8, fontSize: 13, fontWeight: 500, color: C.forest }}>Make one like it <ArrowRight size={13} weight="bold" /></span>
          </button>
        ))}
      </div>
    </div>
  );
}
function EmptyMakes({ phone }: { phone?: boolean }) {
  const nav = useNavigate();
  return (
    <div className="card" style={{ position: "relative", overflow: "hidden", padding: phone ? 24 : 40, minHeight: 240, display: "flex", flexDirection: "column", justifyContent: "center", gap: 16 }}>
      <Ascii name="stream" tone="ink" size={420} style={{ right: -120, top: -80 }} opacity={0.08} />
      <div className="serif" style={{ fontSize: 28, lineHeight: "35px", position: "relative", maxWidth: 440 }}>Nothing in the making yet.</div>
      <div style={{ position: "relative" }}><Btn arrow onClick={() => nav(to("/working"))}>See what's working</Btn></div>
    </div>
  );
}
function MakeListDesk() {
  const d = useD();
  const nav = useNavigate();
  const rows = (d.makes ?? []) as MakeRow[];
  return (
    <Frame nav="make">
      <Header eyebrow="Your finds" title="Make yours" lead="Your version of a video that worked, made on this Mac." actions={<Btn kind="secondary" onClick={() => nav(to("/working"))}>See what's working</Btn>} style={{ minHeight: 0 }} />
      <div style={{ marginTop: 28 }}>
        {rows.length ? <>
          <div className="flex items-center justify-between" style={{ marginBottom: 12 }}><Label>In the making · {rows.length}</Label></div>
          <div className="flex flex-col" style={{ gap: 16 }}>{rows.map((r) => <MakeCard key={r.id} r={r} />)}</div>
        </> : d.loaded ? <EmptyMakes /> : null}
      </div>
      <Starts />
    </Frame>
  );
}
function MakeListPhone() {
  const d = useD();
  const rows = (d.makes ?? []) as MakeRow[];
  return (
    <MFrame tabs tab="make">
      <div style={{ padding: "16px 16px 24px" }}>
        <div className="t-label" style={{ color: C.forest }}>Your finds</div>
        <h1 className="t-title" style={{ marginTop: 8 }}>Make yours</h1>
        <div style={{ marginTop: 18 }}>
          {rows.length ? <>
            <Label style={{ marginBottom: 10 }}>In the making · {rows.length}</Label>
            <div className="flex flex-col" style={{ gap: 12 }}>{rows.map((r) => <MakeCard key={r.id} r={r} phone />)}</div>
          </> : d.loaded ? <EmptyMakes phone /> : null}
        </div>
        <Starts phone />
      </div>
    </MFrame>
  );
}
function MakeListPage() {
  useLive();
  return <Pick d={() => <MakeListDesk />} m={() => <MakeListPhone />} />;
}

export const liveMake: LiveRoute[] = [
  { path: "/make", el: MakeListPage },
  { path: "/make/:id", el: MakePage },
  { path: "/make/:id/:step", el: MakePage },
];


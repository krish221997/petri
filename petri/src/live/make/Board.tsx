// Step 5 · Storyboard: every frame of yours, drawn by the engine, timed to the voice, planned against
// theirs. Step 6 · Your video: one Remotion render, versions, and "ask for a change" in plain words.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ArrowsClockwise, Copy, DownloadSimple, FolderOpen, MusicNotes, PaperPlaneRight, Play, UploadSimple, Warning, X } from "@phosphor-icons/react";
import { api } from "../store";
import { bdThumb, err, media, mmss, stillUrl, type Board, type Breakdown, type FalJob, type Frame, type Job, type Look, type MakeFile, type Route } from "./data";
import { Barcode, Figure, JobSteps, KindLegend, SCENE_WORDS, frameKind, momentItems, shares, useJob } from "./kit";
import { Act, Note, Panel, Pill, Spin } from "./ui";

type BoardState = { job: Job | null };
type BdState = { job: Job | null; breakdown: Breakdown | null };
const enc = encodeURIComponent;

// ---- step 5 ------------------------------------------------------------------------------------------
export function BoardStep({ id, host, m, load, look, route, next }: { id: string; host: string; m: MakeFile; load: () => void; look: Look | null; route: Route; next: () => void }) {
  const q = `?host=${enc(host)}`;
  const J = useJob<BoardState>(`/api/make/${enc(id)}/board${q}`, 2500);
  const bdS = useJob<BdState>(`/api/make/${enc(id)}/breakdown${q}`, 0);
  const bd = bdS.s?.breakdown ?? null;
  const job = J.s?.job ?? null;
  const b = m.board ?? null;
  const [sel, setSel] = useState<number | null>(null);
  const wasRunning = useRef(false);
  useEffect(() => { if (J.running) wasRunning.current = true; else if (wasRunning.current) { wasRunning.current = false; load(); } }, [J.running]); // eslint-disable-line react-hooks/exhaustive-deps
  const write = () => J.start({ route });
  const missingVoice = route !== "film" && !m.voice?.file;
  const missingYou = route === "film" && !m.you?.file;

  return (
    <div className="mt-6 flex flex-col gap-6">
      <MadeFrom id={id} m={m} b={b} bd={bd} look={look} route={route} load={load} />
      {route === "film" && <FilmPanel id={id} m={m} load={load} />}
      {!b || J.running ? (
        <div className="overflow-hidden rounded-[20px] bg-[#0B0C0A] px-8 py-8">
          <div className="text-[12px] font-semibold tracking-[0.06em] text-[#B8E0C6]">THE STORYBOARD</div>
          <div className="mt-2 text-[26px] font-bold leading-[1.15] tracking-[-0.02em] text-white">Every frame, before anything is rendered</div>
          <div className="mt-2 max-w-[640px] text-[14px] leading-relaxed text-[#C9C6BC]">Your Claude Code lines the script up with every word of the voice, then plans each frame against the same moment in theirs: as often changing, the same kinds of pictures, in your app's colors and type. The engine draws a still of every frame so you see the real thing.</div>
          {job?.status === "running" ? (
            <div className="mt-6 max-w-[560px] rounded-[12px] border border-[#2A2A27] bg-[#151514] px-4 py-3.5"><JobSteps job={job} dark /></div>
          ) : (
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Act kind="mint" onClick={write} disabled={missingVoice || missingYou}>Write the storyboard</Act>
              <span className="text-[13px] text-[#8F8B80]">{missingVoice ? "Make the voice first: every frame is timed to it." : missingYou ? "Upload your recording first: every frame is timed to your words." : `Free · uses your Claude Code plan · about ${Math.max(2, Math.round((m.voice?.secs ?? 60) / 30))} min`}</span>
            </div>
          )}
          {(J.error || job?.status === "failed") && <div className="mt-4 max-w-[640px]"><Note tone="bad">{J.error ?? job?.error}</Note></div>}
        </div>
      ) : (
        <>
          <Density b={b} bd={bd} />
          {route === "story" && <StoryPanel id={id} m={m} b={b} load={load} />}
          {route === "avatar" && <AvatarPanel id={id} m={m} b={b} load={load} />}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-[20px] font-bold tracking-[-0.01em]">{b.frames.length} frames · {mmss(b.secs)}</div>
              <div className="mt-0.5 text-[13px] text-muted">Click a frame to see what theirs did there. {b.frames.some((f) => f.warn) ? "Frames with a warning show a number the script never says." : ""}</div>
            </div>
            <div className="flex gap-2">
              <Act kind="line" onClick={write}><ArrowsClockwise size={14} /> Write it again</Act>
              <Act onClick={next}>Make the video <ArrowRight size={14} weight="bold" className="text-[#B8E0C6]" /></Act>
            </div>
          </div>
          <Frames id={id} b={b} bd={bd} sel={sel} setSel={setSel} />
        </>
      )}
    </div>
  );
}

/** What the video is made from: theirs, the voice, the look, the cast, the music. */
function MadeFrom({ id, m, b, bd, look, route, load }: { id: string; m: MakeFile; b: Board | null; bd: Breakdown | null; look: Look | null; route: Route; load: () => void }) {
  const palette = b ? [b.look.bg, b.look.surface, b.look.accent, b.look.action, b.look.good, b.look.bad] : (look?.palette ?? []).slice(0, 6).map((p) => p.hex);
  const fonts = b ? [...new Set(Object.values(b.look.fonts).filter(Boolean))].join(", ") : look?.type?.family ?? null;
  const cell = "min-w-0 flex-1 basis-[180px] px-5 py-4";
  return (
    <Panel pad={false} className="flex flex-wrap divide-x divide-line overflow-hidden">
      <div className={cell}>
        <div className="text-[12px] font-semibold text-faint">Their video</div>
        {bd ? <><div className="mt-1 text-[15px] font-bold">{bd.stats.moments} moments</div><div className="text-[12px] text-muted">something new every {bd.stats.avgShot.toFixed(1)} s</div></> : <div className="mt-1 text-[13px] text-muted">Not broken down yet</div>}
      </div>
      <div className={cell}>
        <div className="text-[12px] font-semibold text-faint">{route === "film" ? "Your recording" : "The voice"}</div>
        {route === "film" ? (m.you ? <><div className="mt-1 text-[15px] font-bold">{m.you.secs ? mmss(m.you.secs) : "Uploaded"}</div><div className="text-[12px] text-muted">your own voice · {m.you.words} words</div></> : <div className="mt-1 text-[13px] text-muted">Upload it below</div>)
          : m.voice ? <><div className="mt-1 truncate text-[15px] font-bold">{m.voice.name}</div><div className="text-[12px] text-muted">{m.voice.secs ? mmss(m.voice.secs) : ""} · ElevenLabs</div></> : <div className="mt-1 text-[13px] text-muted">Not made yet</div>}
      </div>
      <div className={cell}>
        <div className="text-[12px] font-semibold text-faint">Your look</div>
        {palette.length ? <div className="mt-1.5 flex gap-1">{palette.map((c, k) => <span key={k} title={c} className="h-5 w-5 rounded-[5px] border border-black/10" style={{ background: c }} />)}</div> : <div className="mt-1 text-[13px] text-muted">Add your code on the idea step</div>}
        {fonts && <div className="mt-1 truncate text-[12px] text-muted">{fonts}</div>}
      </div>
      <div className={cell}>
        <div className="text-[12px] font-semibold text-faint">Cast</div>
        {b?.cast.length ? <div className="mt-1 flex items-end gap-3">{b.cast.map((c) => <div key={c.id} className="flex items-end gap-1.5"><Figure c={c} size={20} /><span className="text-[13px] font-semibold">{c.name}</span></div>)}</div> : <div className="mt-1 text-[13px] text-muted">{b ? "No characters" : "Picked with the storyboard"}</div>}
      </div>
      <Music id={id} m={m} load={load} cell={cell} />
    </Panel>
  );
}

function Music({ id, m, load, cell }: { id: string; m: MakeFile; load: () => void; cell: string }) {
  const [open, setOpen] = useState(false);
  const [path, setPath] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const fromPath = async () => { setBusy(true); setError(null); try { await api(`/api/make/${enc(id)}/music`, { method: "PUT", body: { path } }); setOpen(false); load(); } catch (e) { setError(err(e)); } setBusy(false); };
  const upload = async (f: File) => {
    setBusy(true); setError(null);
    try { const r = await fetch(`/api/make/${enc(id)}/own?kind=music&ext=${enc(f.name.split(".").pop() ?? "")}`, { method: "POST", body: f }); if (!r.ok) throw new Error((await r.json()).error); setOpen(false); load(); } catch (e) { setError(err(e)); }
    setBusy(false);
  };
  return (
    <div className={`${cell} relative`}>
      <div className="text-[12px] font-semibold text-faint">Music</div>
      {m.music ? (
        <div className="mt-1 flex items-center gap-2"><MusicNotes size={14} className="shrink-0" /><span className="min-w-0 truncate text-[13px] font-semibold">{m.music.name}</span><button type="button" onClick={() => api(`/api/make/${enc(id)}/music`, { method: "DELETE" }).then(load)} className="text-faint hover:text-ink"><X size={12} /></button></div>
      ) : <button type="button" onClick={() => setOpen(!open)} className="mt-1 text-[13px] font-semibold text-indigo hover:underline">Add your music</button>}
      {m.music && <div className="text-[12px] text-muted">under the voice, quiet</div>}
      {open && (
        <div className="absolute right-3 top-[64px] z-20 w-[340px] rounded-[14px] border border-line bg-card p-4 shadow-[0_12px_40px_rgba(11,12,10,0.14)]">
          <div className="text-[13px] font-semibold">Music you have the rights to</div>
          <div className="mt-2 flex gap-2"><input value={path} onChange={(e) => setPath(e.target.value)} placeholder="~/Music/track.mp3" className="h-9 min-w-0 flex-1 rounded-[9px] border border-line bg-white px-2.5 font-mono text-[12px] outline-none focus:border-strong" /><Act h={36} onClick={fromPath} disabled={!path.trim() || busy}>Use</Act></div>
          <div className="mt-2 flex items-center gap-2 text-[12px] text-muted"><span>or</span><button type="button" onClick={() => file.current?.click()} className="inline-flex items-center gap-1 font-semibold text-ink hover:underline"><UploadSimple size={12} /> upload a file</button>{busy && <Spin size={12} />}</div>
          <input ref={file} type="file" accept=".mp3,.wav,.m4a,.aac" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          {error && <div className="mt-2 text-[12px] text-[#8A2B22]">{error}</div>}
        </div>
      )}
    </div>
  );
}

/** Theirs and yours, side by side: how often the picture changes and what kinds of pictures. */
function Density({ b, bd }: { b: Board; bd: Breakdown | null }) {
  const ours = b.frames.map((f) => ({ i: f.i, t: f.start, end: f.end, kind: frameKind(f), cut: f.enter === "cut" }));
  const ourAvg = b.secs / Math.max(1, b.frames.length);
  const theirSh = useMemo(() => (bd ? shares(bd.moments.map((x) => ({ kind: x.kind, secs: x.end - x.t }))) : []), [bd]);
  const ourSh = useMemo(() => shares(ours.map((x) => ({ kind: x.kind, secs: x.end - x.t }))), [b.sig]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="overflow-hidden rounded-[20px] bg-[#0B0C0A] px-7 py-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {bd && (
          <div>
            <div className="flex items-baseline justify-between"><span className="text-[13px] font-semibold text-[#C9C6BC]">Theirs</span><span className="text-[13px] text-[#8F8B80]"><b className="text-white">{bd.stats.moments}</b> moments · every <b className="text-white">{bd.stats.avgShot.toFixed(1)} s</b></span></div>
            <div className="mt-2"><Barcode items={momentItems(bd.moments)} secs={bd.source.secs} h={36} /></div>
            <div className="mt-2.5"><KindLegend list={theirSh.slice(0, 5)} dark /></div>
          </div>
        )}
        <div>
          <div className="flex items-baseline justify-between"><span className="text-[13px] font-semibold text-[#B8E0C6]">Yours</span><span className="text-[13px] text-[#8F8B80]"><b className="text-white">{b.frames.length}</b> frames · every <b className="text-white">{ourAvg.toFixed(1)} s</b></span></div>
          <div className="mt-2"><Barcode items={ours} secs={b.secs} h={36} /></div>
          <div className="mt-2.5"><KindLegend list={ourSh.slice(0, 5)} dark /></div>
        </div>
      </div>
      {b.direction && <Direction text={b.direction} />}
    </div>
  );
}

function Direction({ text }: { text: string }) {
  const [all, setAll] = useState(false);
  return (
    <div className="mt-5 border-t border-[#2A2A27] pt-4 text-[13px] leading-relaxed text-[#C9C6BC]">
      <div className={all ? "" : "line-clamp-2"}><span className="font-semibold text-white">Direction · </span>{text}</div>
      <button type="button" onClick={() => setAll(!all)} className="mt-1 text-[12px] font-semibold text-[#8F8B80] hover:text-white">{all ? "Show less" : "Show all"}</button>
    </div>
  );
}

function Frames({ id, b, bd, sel, setSel }: { id: string; b: Board; bd: Breakdown | null; sel: number | null; setSel: (i: number | null) => void }) {
  const beats = useMemo(() => {
    const out: { label: string; frames: Frame[] }[] = [];
    for (const f of b.frames) { const last = out[out.length - 1]; if (last && last.label === f.beat) last.frames.push(f); else out.push({ label: f.beat, frames: [f] }); }
    return out;
  }, [b.sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const theirAt = (t: number) => {
    if (!bd || !b.theirs?.secs) return null;
    const tt = (t / b.secs) * bd.source.secs;
    return bd.moments.find((x) => tt >= x.t && tt < x.end) ?? null;
  };
  return (
    <div className="flex flex-col gap-6">
      {beats.map((bt, k) => (
        <div key={k}>
          <div className="mb-2.5 flex items-baseline gap-2"><span className="text-[15px] font-bold">{bt.label}</span><span className="font-mono text-[11px] text-faint">{mmss(bt.frames[0].start)}–{mmss(bt.frames[bt.frames.length - 1].end)}</span><span className="text-[12px] text-muted">· {bt.frames.length} frame{bt.frames.length === 1 ? "" : "s"}</span></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {bt.frames.map((f) => {
              const src = stillUrl(id, b, f.i);
              const on = sel === f.i;
              const th = on ? theirAt(f.start + (f.end - f.start) / 2) : null;
              return (
                <button key={f.i} type="button" onClick={() => setSel(on ? null : f.i)} className={`group flex flex-col overflow-hidden rounded-[14px] border bg-card text-left transition ${on ? "border-ink shadow-[0_0_0_1px_#0B0C0A]" : "border-line hover:border-strong"}`}>
                  <div className="relative w-full overflow-hidden" style={{ aspectRatio: "9 / 16", background: b.look.bg }}>
                    {src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center p-3 text-center text-[12px] font-semibold" style={{ color: b.look.inkOnBg }}>{SCENE_WORDS[f.scene] ?? f.scene}</div>}
                    <span className="absolute left-2 top-2 rounded-full bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-white">{f.i + 1} · {mmss(f.start)}</span>
                    {f.needs === "ai" && <span className="absolute right-2 top-2 rounded-full bg-[#E57FB5] px-1.5 py-0.5 text-[10px] font-semibold text-ink">AI shot</span>}
                    {f.needs === "you" && <span className="absolute right-2 top-2 rounded-full bg-[#F2A07B] px-1.5 py-0.5 text-[10px] font-semibold text-ink">You</span>}
                    {f.warn && <span className="absolute bottom-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#B4561C] text-white" title={f.warn}><Warning size={11} weight="bold" /></span>}
                    {th && <div className="absolute inset-x-2 bottom-2 overflow-hidden rounded-[10px] bg-black/75 p-1.5 backdrop-blur"><div className="flex gap-1.5"><img src={bdThumb(th.thumb)} alt="" className="h-[52px] w-[29px] shrink-0 rounded-[4px] object-cover" /><div className="min-w-0 text-[10px] leading-[13px] text-white"><div className="font-semibold text-[#B8E0C6]">Theirs here</div><div className="line-clamp-3 text-[#E6E4DE]">{f.theirs || th.what}</div></div></div></div>}
                  </div>
                  <div className="flex flex-1 flex-col gap-1 px-2.5 py-2">
                    <div className="text-[11px] font-semibold text-muted">{SCENE_WORDS[f.scene] ?? f.scene}{f.scene === "clip" ? (String(f.props.src) === "you" ? " · your recording" : " · AI") : ""}</div>
                    <div className="line-clamp-3 text-[12px] leading-[16px]">{f.says ? `"${f.says}"` : <span className="text-faint">No words here</span>}</div>
                    {on && f.warn && <div className="mt-1 text-[11px] leading-snug text-[#8A4A1E]">{f.warn}</div>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---- the ways that need footage --------------------------------------------------------------------
function Teleprompter({ m, onClose }: { m: MakeFile; onClose: () => void }) {
  const lines = (m.script?.beats ?? []).flatMap((b) => (b.lines ?? []).map((l) => l.says)).filter(Boolean);
  const [size, setSize] = useState(44);
  const [run, setRun] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!run) return; const t = setInterval(() => box.current?.scrollBy({ top: 1 }), 40); return () => clearInterval(t); }, [run]);
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0B0C0A]">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="text-[13px] text-[#8F8B80]">Read it to the camera in one take. Petri cuts around you and adds the rest.</div>
        <div className="flex items-center gap-2">
          <Act kind="line" h={32} onClick={() => setSize((s) => Math.max(28, s - 6))}>Smaller</Act>
          <Act kind="line" h={32} onClick={() => setSize((s) => Math.min(80, s + 6))}>Bigger</Act>
          <Act kind="mint" h={32} onClick={() => setRun(!run)}>{run ? "Pause" : "Scroll"}</Act>
          <Act kind="line" h={32} onClick={onClose}><X size={14} /> Close</Act>
        </div>
      </div>
      <div ref={box} className="flex-1 overflow-y-auto px-[12vw] pb-[60vh] pt-[30vh]">
        {lines.map((l, k) => <p key={k} className="mb-[0.7em] font-semibold leading-[1.25] text-white" style={{ fontSize: size }}>{l}</p>)}
      </div>
    </div>
  );
}

function FilmPanel({ id, m, load }: { id: string; m: MakeFile; load: () => void }) {
  const [prompt, setPrompt] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const upload = async (f: File) => {
    setBusy(true); setError(null);
    try { const r = await fetch(`/api/make/${enc(id)}/own?kind=you&ext=${enc(f.name.split(".").pop() ?? "")}`, { method: "POST", body: f }); if (!r.ok) throw new Error((await r.json()).error); load(); } catch (e) { setError(err(e)); }
    setBusy(false);
  };
  return (
    <Panel className="flex flex-wrap items-center gap-5">
      {m.you ? <video src={media(m.you.file)} className="h-[120px] w-[68px] shrink-0 rounded-[10px] bg-ink object-cover" muted /> : <div className="flex h-[120px] w-[68px] shrink-0 items-center justify-center rounded-[10px] bg-ground2 text-faint"><UploadSimple size={20} /></div>}
      <div className="min-w-0 flex-1">
        <div className="text-[16px] font-bold">{m.you ? "Your recording" : "Film yourself saying the script"}</div>
        <div className="mt-1 max-w-[620px] text-[13px] leading-snug text-muted">{m.you ? `${m.you.secs ? mmss(m.you.secs) : ""} · Petri wrote down ${m.you.words} words from it on this Mac. Your own voice is the video's voice; no ElevenLabs.` : "Hold your phone upright, read from the teleprompter in one take, then upload it. Your own voice is used, never an AI voice. Petri times every frame to your words and adds the captions, numbers and screens."}</div>
        {error && <div className="mt-2"><Note tone="bad">{error}</Note></div>}
      </div>
      <div className="flex gap-2">
        <Act kind="line" onClick={() => setPrompt(true)}>Open the teleprompter</Act>
        <Act onClick={() => file.current?.click()} disabled={busy}>{busy ? <><Spin tone="#B8E0C6" /> Uploading</> : <><UploadSimple size={14} /> {m.you ? "Upload again" : "Upload your recording"}</>}</Act>
      </div>
      <input ref={file} type="file" accept="video/mp4,video/quicktime,video/webm,.m4v" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      {prompt && <Teleprompter m={m} onClose={() => setPrompt(false)} />}
    </Panel>
  );
}

type Prices = { studio: string | null; ready: boolean; still?: { usd: number | null } | null; animate?: { endpoint: string; name: string; allowed: boolean; rate: number | null; unit: string | null }[]; talk?: { rate: number | null; unit: string | null } | null; aiFrames?: number };
const usd = (x: number | null | undefined) => (x == null ? "price unknown" : `$${x.toFixed(2)}`);

function FalThumb({ j, w = 72 }: { j: FalJob | null | undefined; w?: number }) {
  const h = Math.round((w * 16) / 9);
  if (!j) return <div className="shrink-0 rounded-[8px] bg-ground2" style={{ width: w, height: h }} />;
  if (!j.url) return <div className="flex shrink-0 items-center justify-center rounded-[8px] bg-ground2" style={{ width: w, height: h }}>{j.status === "failed" ? <Warning size={14} className="text-[#C93C33]" /> : <Spin />}</div>;
  return /\.(mp4|mov|webm)(\?|$)/i.test(j.url) || j.file ? <video src={j.file ? media(j.file) : j.url} muted loop autoPlay playsInline className="shrink-0 rounded-[8px] object-cover" style={{ width: w, height: h }} /> : <img src={j.url} alt="" className="shrink-0 rounded-[8px] object-cover" style={{ width: w, height: h }} />;
}

function StoryPanel({ id, m, b, load }: { id: string; m: MakeFile; b: Board; load: () => void }) {
  const [p, setP] = useState<Prices | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [engine, setEngine] = useState<string | null>(null);
  useEffect(() => { api<Prices>(`/api/make/${enc(id)}/shots/prices`).then(setP).catch(() => undefined); }, [id, b.sig]);
  const pending = !!(m.sheet && !m.sheet.url) || Object.values(m.shots ?? {}).some((s) => (s.still && !s.still.url) || (s.clip && !s.clip.file));
  useEffect(() => { if (!pending) return; const t = setInterval(() => api(`/api/make/${enc(id)}/shots`).then(load).catch(() => undefined), 5000); return () => clearInterval(t); }, [pending]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (key: string, path: string, method = "POST", body?: unknown) => { setBusy(key); setError(null); try { await api(path, { method, body }); load(); } catch (e) { setError(err(e)); } setBusy(null); };
  const ai = b.frames.filter((f) => f.needs === "ai");
  const anim = (p?.animate ?? []).filter((a) => a.allowed);
  const pick = engine ?? anim[0]?.endpoint ?? null;
  if (p && !p.ready) return <Note>These AI shots are made with fal. Pick fal as your studio in Make yours, or switch to "Drawn, no camera" on step 1.</Note>;
  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><div className="text-[16px] font-bold">AI shots · {ai.length} of {b.frames.length} frames</div><div className="mt-0.5 max-w-[640px] text-[13px] leading-snug text-muted">One character first. Then a still for each shot, which you approve before anything moves. Only approved stills are animated, each from the character and its still. Pictures from text can drift from shot to shot; reject any that don't match.</div></div>
        {anim.length > 1 && <select value={pick ?? ""} onChange={(e) => setEngine(e.target.value)} className="h-9 rounded-[9px] border border-line bg-white px-2 text-[12px] font-medium">{anim.map((a) => <option key={a.endpoint} value={a.endpoint}>{a.name} · {a.rate != null ? `$${a.rate.toFixed(2)}/${a.unit}` : "price unknown"}</option>)}</select>}
      </div>
      <div className="mt-4 flex flex-wrap gap-4">
        <div className="flex w-[260px] gap-3 rounded-[14px] border border-line p-3">
          <FalThumb j={m.sheet} w={64} />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold">The character</div>
            <div className="mt-0.5 text-[12px] text-muted">{b.cast.map((c) => c.name).join(", ") || "From the storyboard"}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {!m.sheet?.url ? <Act h={30} className="!px-3 !text-[12px]" onClick={() => act("sheet", `/api/make/${enc(id)}/sheet`)} disabled={!!busy || !!(m.sheet && !m.sheet.url)}>{m.sheet && !m.sheet.url ? "Making" : `Make it · ${usd(p?.still?.usd)}`}</Act>
                : m.sheet.approved ? <Pill>Approved</Pill> : <><Act h={30} className="!px-3 !text-[12px]" onClick={() => act("ok", `/api/make/${enc(id)}/approve`, "PUT", { what: "sheet" })}>Approve</Act><Act kind="line" h={30} className="!px-3 !text-[12px]" onClick={() => act("sheet", `/api/make/${enc(id)}/sheet`)}>Again · {usd(p?.still?.usd)}</Act></>}
            </div>
          </div>
        </div>
        {ai.map((f) => {
          const s = m.shots?.[f.i];
          return (
            <div key={f.i} className="flex w-[300px] gap-3 rounded-[14px] border border-line p-3">
              <FalThumb j={s?.clip?.url ? s.clip : s?.still} w={64} />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold">Frame {f.i + 1} · {mmss(f.start)}</div>
                <div className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-muted">{String(f.props.prompt ?? f.says ?? "")}</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {!m.sheet?.approved ? <span className="text-[12px] text-faint">Approve the character first</span>
                    : !s?.still?.url ? <Act h={30} className="!px-3 !text-[12px]" onClick={() => act(`s${f.i}`, `/api/make/${enc(id)}/shots/${f.i}/still`)} disabled={!!busy || !!(s?.still && !s.still.url)}>{s?.still && !s.still.url ? "Making" : `Still · ${usd(p?.still?.usd)}`}</Act>
                    : !s.still.approved ? <><Act h={30} className="!px-3 !text-[12px]" onClick={() => act("ok", `/api/make/${enc(id)}/approve`, "PUT", { what: "still", i: f.i })}>Approve</Act><Act kind="line" h={30} className="!px-3 !text-[12px]" onClick={() => act(`s${f.i}`, `/api/make/${enc(id)}/shots/${f.i}/still`)}>Again</Act></>
                    : !s.clip ? <Act h={30} className="!px-3 !text-[12px]" onClick={() => act(`a${f.i}`, `/api/make/${enc(id)}/shots/${f.i}/animate`, "POST", { endpoint: pick })} disabled={!!busy || !pick}>Animate · {(() => { const a = anim.find((x) => x.endpoint === pick); return a?.rate != null ? `about $${(a.rate * Math.max(3, Math.round(f.end - f.start))).toFixed(2)}` : "price unknown"; })()}</Act>
                    : s.clip.file ? <Pill>In the video</Pill> : <span className="inline-flex items-center gap-1.5 text-[12px] text-muted"><Spin size={12} /> Moving</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {error && <div className="mt-3"><Note tone="bad">{error}</Note></div>}
    </Panel>
  );
}

function AvatarPanel({ id, m, b, load }: { id: string; m: MakeFile; b: Board; load: () => void }) {
  const [rate, setRate] = useState<number | null>(null);
  const [still, setStill] = useState<number | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { api<{ rate: number | null }>(`/api/make/${enc(id)}/avatar`).then((x) => { setRate(x.rate); load(); }).catch(() => undefined); api<Prices>(`/api/make/${enc(id)}/shots/prices`).then((p) => setStill(p.still?.usd ?? null)).catch(() => undefined); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!m.presenter || m.presenter.url) return; const t = setInterval(() => api(`/api/make/${enc(id)}/avatar`).then(load).catch(() => undefined), 4000); return () => clearInterval(t); }, [m.presenter?.url, !!m.presenter]); // eslint-disable-line react-hooks/exhaustive-deps
  const talkBeats = [...new Set(b.frames.filter((f) => f.scene === "clip" && String(f.props.src ?? "").startsWith("talk-")).map((f) => Number(String(f.props.src).slice(5))))];
  const beatSecs = (k: number) => { const ls = b.lines.filter((l) => l.beat === k); const next = b.lines.find((l) => l.beat > k); return ls.length ? Math.max(1, Math.round((next ? next.start : b.secs) - (k === 0 ? 0 : ls[0].start))) : 0; };
  const pending = Object.values(m.avatar?.clips ?? {}).some((c) => !c.file && c.status !== "failed");
  useEffect(() => { if (!pending) return; const t = setInterval(() => api(`/api/make/${enc(id)}/avatar`).then(load).catch(() => undefined), 6000); return () => clearInterval(t); }, [pending]); // eslint-disable-line react-hooks/exhaustive-deps
  const make = async (k: number) => { setBusy(k); setError(null); try { await api(`/api/make/${enc(id)}/avatar/${k}`, { method: "POST" }); load(); } catch (e) { setError(err(e)); } setBusy(null); };
  return (
    <Panel>
      <div className="flex gap-2 rounded-[10px] bg-amberbg px-3 py-2 text-[12px] leading-snug text-[#6B4A33]"><Warning size={14} weight="bold" className="mt-[1px] shrink-0" />An AI presenter won't look fully natural, and some viewers won't find it genuine. The video says it's made with AI, and the presenter never claims to be a customer.</div>
      <div className="mt-4 flex flex-wrap gap-4">
        <div className="flex w-[260px] gap-3 rounded-[14px] border border-line p-3">
          <FalThumb j={m.presenter} w={64} />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold">The presenter</div>
            <div className="mt-0.5 text-[12px] text-muted">{m.presenter?.url ? (m.presenter.approved ? "Approved" : "Approve them, or make another") : m.presenter ? "Making" : "One picture, made with fal"}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {m.presenter?.url && !m.presenter.approved && <Act h={30} className="!px-3 !text-[12px]" onClick={() => api(`/api/make/${enc(id)}/approve`, { method: "PUT", body: { what: "presenter" } }).then(load)}>Approve</Act>}
              {!m.presenter?.approved && (!m.presenter || m.presenter.url) && <Act kind={m.presenter ? "line" : "ink"} h={30} className="!px-3 !text-[12px]" onClick={() => { setError(null); api(`/api/make/${enc(id)}/presenter`, { method: "POST" }).then(load).catch((e) => setError(err(e))); }}>{m.presenter ? "Another" : "Make one"} · {still != null ? `$${still.toFixed(2)}` : "price unknown"}</Act>}
            </div>
          </div>
        </div>
        {talkBeats.map((k) => {
          const c = m.avatar?.clips?.[k];
          const n = beatSecs(k);
          return (
            <div key={k} className="flex w-[280px] gap-3 rounded-[14px] border border-line p-3">
              <FalThumb j={c} w={64} />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold">{m.script?.beats[k]?.label ?? `Beat ${k + 1}`}</div>
                <div className="mt-0.5 text-[12px] text-muted">{n} s of your voice, lip-synced</div>
                <div className="mt-2">{c?.file ? <Pill>In the video</Pill> : c && c.status !== "failed" ? <span className="inline-flex items-center gap-1.5 text-[12px] text-muted"><Spin size={12} /> Talking</span> : <Act h={30} className="!px-3 !text-[12px]" onClick={() => make(k)} disabled={busy !== null || !m.presenter?.approved}>Make it · {rate != null ? `$${(rate * n).toFixed(2)}` : "price unknown"}</Act>}</div>
              </div>
            </div>
          );
        })}
      </div>
      {error && <div className="mt-3"><Note tone="bad">{error}</Note></div>}
    </Panel>
  );
}

// ---- step 6 ------------------------------------------------------------------------------------------
export function VideoStep({ id, host, m, load, back }: { id: string; host: string; m: MakeFile; load: () => void; back: () => void }) {
  const R = useJob<{ job: Job | null }>(`/api/make/${enc(id)}/render`, 2000);
  const C = useJob<{ job: Job | null }>(`/api/make/${enc(id)}/change`, 2500);
  const videos = m.videos ?? [];
  const [pick, setPick] = useState<number | null>(null);
  const cur = videos.find((x) => x.v === pick) ?? videos[videos.length - 1] ?? null;
  const b = m.board ?? null;
  const vid = useRef<HTMLVideoElement>(null);
  const [t, setT] = useState(0);
  const [ask, setAsk] = useState("");
  const [copied, setCopied] = useState(false);
  const chat = useRef<HTMLDivElement>(null);
  useEffect(() => { chat.current?.scrollTo({ top: chat.current.scrollHeight }); }, [m.changes?.length, C.running]);
  const busy = R.running || C.running;
  const was = useRef(false);
  useEffect(() => { if (busy) was.current = true; else if (was.current) { was.current = false; setPick(null); load(); } }, [busy]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (C.running) { const tm = setInterval(() => R.load(), 2500); return () => clearInterval(tm); } }, [C.running]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!b) return <div className="mt-6"><Note>Make the storyboard first. <button type="button" onClick={back} className="font-semibold underline">Go to the storyboard</button></Note></div>;
  const rj = R.s?.job;
  const cj = C.s?.job;
  const pct = rj?.status === "running" ? Math.round((rj.progress ?? 0) * 100) : null;
  const send = async () => { if (!ask.trim()) return; await C.start({ text: ask.trim() }); setAsk(""); };
  const stale = cur && cur.sig !== b.sig;
  const copy = () => { navigator.clipboard.writeText(m.script?.caption ?? "").then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }).catch(() => undefined); };
  const frameAt = b.frames.find((f) => t >= f.start && t < f.end);
  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="overflow-hidden rounded-[20px] bg-[#0B0C0A] p-6">
          <div className="flex flex-col items-center gap-5 md:flex-row md:items-start">
            <div className="relative w-[300px] shrink-0 overflow-hidden rounded-[18px] bg-black" style={{ aspectRatio: "9 / 16" }}>
              {cur ? <video ref={vid} key={cur.file} src={media(cur.file)} poster={cur.sig === b.sig ? stillUrl(id, b, 0) ?? undefined : undefined} controls playsInline preload="metadata" className="h-full w-full object-contain" onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} /> : (
                <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                  {pct !== null ? <><Spin size={20} tone="#B8E0C6" /><div className="text-[14px] font-semibold text-white">Drawing frame by frame · {pct}%</div><div className="h-1.5 w-full overflow-hidden rounded-full bg-[#2A2A27]"><div className="h-full rounded-full bg-[#B8E0C6] transition-all" style={{ width: `${pct}%` }} /></div></> : <><Play size={28} className="text-[#B8E0C6]" /><div className="text-[14px] text-[#C9C6BC]">{b.frames.length} frames, {mmss(b.secs)}, rendered on this Mac</div></>}
                </div>
              )}
              {cur && pct !== null && <div className="absolute inset-x-0 top-0 h-1 bg-[#2A2A27]"><div className="h-full bg-[#B8E0C6]" style={{ width: `${pct}%` }} /></div>}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-4 self-stretch">
              <div>
                <div className="text-[12px] font-semibold tracking-[0.06em] text-[#B8E0C6]">YOUR VIDEO</div>
                <div className="mt-1.5 text-[24px] font-bold leading-tight tracking-[-0.02em] text-white">{cur ? `Version ${cur.v}` : "Not rendered yet"}</div>
                {cur && <div className="mt-1 text-[13px] text-[#C9C6BC]">{mmss(cur.secs)} · {cur.frames} frames · {(cur.bytes / 1e6).toFixed(1)} MB · drawn on this Mac in {Math.round(cur.ms / 1000)} s{cur.ask ? " · after your change" : ""}</div>}
              </div>
              {(!cur || stale) && !busy && <div className="flex flex-wrap items-center gap-3"><Act kind="mint" onClick={() => R.start()}>{cur ? "Render the new storyboard" : "Render the video"}</Act><span className="text-[13px] text-[#8F8B80]">Free · on this Mac · about {Math.max(1, Math.round(b.secs / 25))} min</span></div>}
              {rj?.status === "running" && <div className="max-w-[440px] rounded-[12px] border border-[#2A2A27] bg-[#151514] px-4 py-3"><JobSteps job={rj} dark /></div>}
              {(R.error || rj?.status === "failed") && <Note tone="bad">{R.error ?? rj?.error}</Note>}
              {videos.length > 1 && (
                <div className="flex flex-wrap gap-1.5">{videos.map((x) => <button key={x.v} type="button" onClick={() => setPick(x.v)} className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${cur?.v === x.v ? "bg-[#B8E0C6] text-ink" : "bg-[#1F1F1D] text-[#C9C6BC] hover:text-white"}`}>v{x.v}</button>)}</div>
              )}
              {frameAt && cur && (
                <div className="mt-auto rounded-[12px] border border-[#2A2A27] bg-[#151514] px-4 py-3">
                  <div className="text-[12px] text-[#8F8B80]">Now · frame {frameAt.i + 1} of {b.frames.length} · {SCENE_WORDS[frameAt.scene] ?? frameAt.scene}</div>
                  {frameAt.says && <div className="mt-1 text-[13px] leading-snug text-white">"{frameAt.says}"</div>}
                </div>
              )}
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-2.5">
            <Track label="Frames"><Barcode items={b.frames.map((f) => ({ i: f.i, t: f.start, end: f.end, kind: frameKind(f), cut: f.enter === "cut" }))} secs={b.secs} at={cur ? t : null} onPick={(i) => { if (vid.current) vid.current.currentTime = b.frames[i].start + 0.05; }} h={30} /></Track>
            <Track label={b.audio.voice?.source === "you" ? "Your voice" : "Voice"}><Words b={b} t={cur ? t : null} /></Track>
            {b.audio.music && <Track label="Music"><div className="h-[14px] w-full rounded-[4px] bg-[#2C2A3F]" /></Track>}
            {b.captions.style !== "off" && <Track label="Captions"><div className="relative h-[14px] w-full rounded-[4px] bg-[#1B1B1A]">{b.frames.filter((f) => f.captions).map((f) => <span key={f.i} className="absolute top-0 h-full bg-[#ECE8DA]/70" style={{ left: `${(f.start / b.secs) * 100}%`, width: `${((f.end - f.start) / b.secs) * 100}%`, boxShadow: "inset 1px 0 0 #0B0C0A" }} />)}</div></Track>}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <Panel className="flex flex-col">
          <div className="text-[16px] font-bold">Ask for a change</div>
          <div className="mt-0.5 text-[12px] text-muted">In plain words. Your Claude Code edits the storyboard and the video renders again.</div>
          <div ref={chat} className="mt-3 flex max-h-[440px] flex-col gap-2.5 overflow-y-auto">
            {(m.changes ?? []).map((c, k) => (
              <div key={k} className="flex flex-col gap-1.5">
                <div className="self-end rounded-[12px] rounded-br-[4px] bg-ink px-3 py-2 text-[13px] leading-snug text-white">{c.ask}</div>
                <div className="self-start rounded-[12px] rounded-bl-[4px] bg-ground px-3 py-2 text-[13px] leading-snug">{c.reply}</div>
              </div>
            ))}
            {cj?.status === "running" && <div className="rounded-[12px] bg-ground px-3 py-2.5"><JobSteps job={cj} /></div>}
            {(C.error || cj?.status === "failed") && <Note tone="bad">{C.error ?? cj?.error}</Note>}
          </div>
          <div className="mt-3 flex items-end gap-2">
            <textarea value={ask} onChange={(e) => setAsk(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} rows={2} placeholder={'Like "make the hook faster" or "use the lilac more"'} className="min-h-[60px] flex-1 resize-none rounded-[12px] border border-line bg-white px-3 py-2 text-[13px] leading-snug outline-none focus:border-strong" />
            <Act h={40} onClick={send} disabled={!ask.trim() || busy}><PaperPlaneRight size={15} weight="fill" /></Act>
          </div>
          {!m.changes?.length && <div className="mt-2.5 flex flex-wrap gap-1.5">{["Make the hook faster", "Bigger captions", "Quieter music", "Use the app screen sooner"].map((s) => <button key={s} type="button" onClick={() => setAsk(s)} className="rounded-full border border-line px-2.5 py-1 text-[12px] text-muted hover:border-strong hover:text-ink">{s}</button>)}</div>}
        </Panel>
        {m.script?.caption && (
          <Panel>
            <div className="flex items-center justify-between"><div className="text-[16px] font-bold">Caption to post</div><button type="button" onClick={copy} className="inline-flex items-center gap-1 text-[12px] font-semibold text-muted hover:text-ink"><Copy size={12} /> {copied ? "Copied" : "Copy"}</button></div>
            <div className="mt-2 whitespace-pre-line text-[13px] leading-[19px]">{m.script.caption}</div>
          </Panel>
        )}
        {cur && (
          <Panel className="flex flex-col gap-2">
            <a href={media(cur.file)} download className="inline-flex h-[38px] items-center justify-center gap-2 rounded-[10px] bg-ink text-[14px] font-medium text-white"><DownloadSimple size={15} /> Download version {cur.v}</a>
            <Act kind="line" onClick={() => api(`/api/make/${enc(id)}/open`, { method: "POST" })}><FolderOpen size={15} /> Show it in Finder</Act>
          </Panel>
        )}
      </div>
    </div>
  );
}

const Track = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-center gap-3"><span className="w-[70px] shrink-0 text-[11px] font-semibold text-[#8F8B80]">{label}</span><div className="min-w-0 flex-1">{children}</div></div>
);
function Words({ b, t }: { b: Board; t: number | null }) {
  return (
    <div className="relative h-[14px] w-full overflow-hidden rounded-[4px] bg-[#1B1B1A]">
      {b.words.map((w, k) => <span key={k} className="absolute top-[3px] h-[8px] rounded-[2px]" style={{ left: `${(w.s / b.secs) * 100}%`, width: `${Math.max(0.15, ((w.e - w.s) / b.secs) * 100)}%`, background: t != null && t >= w.s && t < w.e + 0.05 ? "#FFFFFF" : "#B8E0C6", opacity: t != null && t >= w.s ? 1 : 0.55 }} />)}
    </div>
  );
}

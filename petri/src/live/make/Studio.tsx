// Steps 5 and 6: the studio. The script on the left, the picture in the middle, what's happening on the
// right, and the timeline under it: beats, voice, AI clips, your real screens, captions.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { DownloadSimple, Pause, Play, UploadSimple } from "@phosphor-icons/react";
import { api } from "../store";
import { err, isBusy, media, money, secs, shortVoice, usePoll, type ClipJob, type Look, type MakeFile, type Models, type Plan, type Slot } from "./data";
import { Act, Note, Pill, Spin } from "./ui";

type CutState = { job: { status: string; error: string | null; steps: { id: string; label: string; status: string; detail: string | null }[] } | null; cuts: NonNullable<MakeFile["cuts"]> };
type Tab = "script" | "voice" | "look" | "idea";
const elapsed = (iso?: string) => (iso ? secs(Math.max(0, (Date.now() - Date.parse(iso)) / 1000)) : "");

export function Studio({ id, m, setM, plan, loadPlan, look, step, route, app, go }: {
  id: string; m: MakeFile; setM: (x: MakeFile) => void; plan: Plan | null; loadPlan: () => void; look: Look | null; step: "clips" | "together"; route: string; app: string; go: (s: "idea" | "voice" | "script") => string;
}) {
  const [models, setModels] = useState<Models | null>(null);
  const [sel, setSel] = useState<number>(0);
  const [picks, setPicks] = useState<number[] | null>(null);
  const [tab, setTab] = useState<Tab>("script");
  const [busy, setBusy] = useState<string | null>(null);
  const [e, setE] = useState<string | null>(null);
  const [cut, setCut] = useState<CutState | null>(null);
  const [wave, setWave] = useState<{ secs: number; peaks: number[] } | null>(null);
  const [full, setFull] = useState<number | null>(null);
  const [, tick] = useState(0);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [showCut, setShowCut] = useState<string | null>(null);
  const [allReady, setAllReady] = useState(false);

  useEffect(() => { api<Models>("/api/make/models").then(setModels).catch((x) => setE(err(x))); api<CutState>(`/api/make/${id}/cut`).then(setCut).catch(() => undefined); }, [id]);
  useEffect(() => { if (plan?.voiceFits) api<{ secs: number; peaks: number[] }>(`/api/make/${id}/wave`).then((w) => setWave(w.peaks ? w : null)).catch(() => undefined); else setWave(null); }, [id, plan?.voiceFits, m.voice?.file]);
  const slots = plan?.slots ?? [];
  const planned = slots.filter((s) => s.kind === "ai" && !s.clip);
  useEffect(() => {
    if (!plan) return;
    if (picks === null) setPicks(planned.slice(0, 3).map((s) => s.i));
    if (!slots.some((s) => s.i === sel)) setSel(slots[0]?.i ?? 0);
  }, [plan]); // eslint-disable-line react-hooks/exhaustive-deps

  const clips = Object.entries(m.clips ?? {});
  const making = clips.filter(([, c]) => isBusy(c));
  usePoll(making.length > 0, async () => { try { setM(await api<MakeFile>(`/api/make/${id}/clips`)); loadPlan(); } catch { /* next time */ } }, 6000);
  usePoll(making.length > 0, () => tick((x) => x + 1), 1000);
  const cutRunning = cut?.job?.status === "running";
  usePoll(cutRunning, () => api<CutState>(`/api/make/${id}/cut`).then((c) => { setCut(c); if (c.job?.status !== "running") { setShowCut(c.cuts.at(-1)?.file ?? null); api<MakeFile>(`/api/make/${id}`).then(setM); } }).catch(() => undefined), 3000);

  const total = Math.max(plan?.secs ?? 1, 1);
  const s = slots.find((x) => x.i === sel) ?? slots[0];
  const lastCut = cut?.cuts.at(-1) ?? null;
  const stageCut = step === "together" ? showCut ?? lastCut?.file ?? null : null;
  const modelOf = (endpoint: string) => models?.models.find((x) => x.endpoint === endpoint);

  // playing the voice moves the playhead across the timeline
  const play = () => {
    if (!plan?.voiceFits || !m.voice) return;
    if (!audio.current) {
      audio.current = new Audio(media(m.voice.file));
      audio.current.ontimeupdate = () => { const now = audio.current!.currentTime; setT(now); const at = slots.find((x) => now >= x.start && now < x.end); if (at) setSel(at.i); };
      audio.current.onpause = () => setPlaying(false);
      audio.current.onplay = () => setPlaying(true);
    }
    if (!audio.current.paused) { audio.current.pause(); return; }
    audio.current.currentTime = s?.start ?? 0;
    audio.current.play().catch(() => undefined);
  };
  useEffect(() => () => audio.current?.pause(), []);
  const head = playing ? t : s?.start ?? 0;

  const makeOne = async (slot: number, endpoint?: string) => {
    setE(null); setBusy(`clip${slot}`);
    try { setM(await api<MakeFile>(`/api/make/${id}/clip`, { method: "POST", body: { slot, endpoint } })); loadPlan(); } catch (x) { setE(err(x)); } finally { setBusy(null); }
  };
  const makePicked = async () => {
    const list = planned.filter((x) => picks?.includes(x.i));
    setE(null); setBusy("many");
    for (const x of list) {
      try { setM(await api<MakeFile>(`/api/make/${id}/clip`, { method: "POST", body: { slot: x.i } })); } catch (y) { setE(err(y)); break; }
    }
    setBusy(null); setPicks([]); loadPlan();
  };
  const setModel = async (slot: number | "all", endpoint: string) => { try { setM(await api<MakeFile>(`/api/make/${id}/model`, { method: "PUT", body: { slot, endpoint } })); loadPlan(); } catch (x) { setE(err(x)); } };
  const stop = async (slot: string) => { try { setM(await api<MakeFile>(`/api/make/${id}/stop`, { method: "POST", body: { slot } })); loadPlan(); } catch (x) { setE(err(x)); } };
  const useClip = async (slot: number, use: boolean) => { try { setM(await api<MakeFile>(`/api/make/${id}/clip`, { method: "PUT", body: { slot, use } })); loadPlan(); } catch (x) { setE(err(x)); } };
  const together = async (voice: "eleven" | "mac") => { setE(null); try { setCut(await api<CutState>(`/api/make/${id}/cut`, { method: "POST", body: { voice } })); } catch (x) { setE(err(x)); } };
  const uploadHalf = async (f: File) => {
    setE(null); setBusy("half");
    try { const r = await fetch(`/api/make/${id}/upload?kind=half&ext=${encodeURIComponent(f.name.split(".").pop() ?? "")}`, { method: "POST", body: f, credentials: "include" }); const j = await r.json(); if (!r.ok) throw new Error(j.error); setM(j); } catch (x) { setE(err(x)); } finally { setBusy(null); }
  };

  const pickedUsd = planned.filter((x) => picks?.includes(x.i)).reduce((a, x) => a + (x.usd ?? 0), 0);
  const unpriced = planned.some((x) => picks?.includes(x.i) && x.usd == null);
  const nShot = (x: Slot) => slots.findIndex((y) => y.i === x.i) + 1;
  const beats = useMemo(() => {
    const out: { label: string; start: number; end: number; beat: number }[] = [];
    for (const l of plan?.lines ?? []) { const b = out.at(-1); if (b && b.beat === l.beat) b.end = l.end; else out.push({ label: l.label, start: l.start, end: l.end, beat: l.beat }); }
    return out;
  }, [plan]);
  const selBeat = s?.beat;
  const pct = (x: number) => `${Math.min(100, (x / total) * 100)}%`;
  const ticks = Array.from({ length: Math.floor(total / 15) + 1 }, (_, i) => i * 15);
  const fal = plan?.studio === "fal";
  // what the person picked to guide the look: ticked references and the app's screens
  const picked = { refs: (plan?.refs ?? []).filter((r) => r.on).map((r) => r.name), screens: look?.screens?.length ?? 0 };
  // the cheapest model that takes pictures, offered when the chosen one takes words only
  const alt = models?.models.filter((x) => x.refs && x.priceable !== false && x.rate != null).sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0))[0] ?? null;

  const ShotVisual = () => {
    if (stageCut) return <video key={stageCut} src={media(stageCut)} controls playsInline className="h-full w-full bg-black object-contain" />;
    if (!s) return null;
    if (s.clip?.url) return <video key={s.clip.url} src={`${s.clip.url}#t=0.1`} autoPlay muted loop playsInline preload="auto" className="h-full w-full object-cover" />;
    if (s.kind === "screen" && s.screen?.i != null) return <img src={`/api/look/screen/${s.screen.i}?full`} alt="" className="h-full w-full object-contain" />;
    return (
      <div className="flex h-full flex-col justify-center gap-2 p-5 text-left">
        <span className="text-[12px] font-semibold text-[#C5C5FB]">{s.kind === "ai" ? "AI clip, not made yet" : "Your screen, not picked"}</span>
        <span className="text-[12px] leading-[17px] text-[#8F8B80]">{s.kind === "ai" ? s.ai : "Add your screenshots in Your app's look."}</span>
      </div>
    );
  };

  return (
    <div className="mt-6 overflow-hidden rounded-[20px] border border-line bg-card">
      <div className="flex" style={{ height: 600 }}>
        {/* the script */}
        <div className="flex w-[290px] shrink-0 flex-col border-r border-line">
          <div className="flex gap-1 border-b border-line px-3.5 py-3">
            {(["script", "voice", "look", "idea"] as Tab[]).map((x) => <button key={x} type="button" onClick={() => setTab(x)} className={`rounded-[8px] px-2.5 py-[5px] text-[13px] ${tab === x ? "bg-ground2 font-semibold" : "text-muted hover:text-ink"}`}>{x === "idea" ? "The idea" : x[0].toUpperCase() + x.slice(1)}</button>)}
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {tab === "script" && beats.map((b) => {
              const on = b.beat === selBeat;
              const first = slots.find((x) => x.beat === b.beat);
              return (
                <button key={b.beat} type="button" onClick={() => first && setSel(first.i)} className={`mb-0.5 block w-full rounded-[10px] px-3 py-2.5 text-left ${on ? "border-l-[3px] border-green bg-agar" : "hover:bg-ground"}`}>
                  <div className="flex items-center gap-2"><span className={`font-mono text-[11px] ${on ? "text-greenink" : "text-faint"}`}>{secs(b.start)}</span><span className={`text-[12px] font-semibold ${on ? "text-greenink" : ""}`}>{b.label}</span></div>
                  <div className="mt-1 line-clamp-4 text-[13px] leading-[19px]">{(plan?.lines ?? []).filter((l) => l.beat === b.beat).map((l) => l.says).join(" ")}</div>
                </button>
              );
            })}
            {tab === "voice" && (
              <div className="space-y-3 p-2 text-[13px] leading-[19px]">
                {m.voice ? <div><b>{shortVoice(m.voice.name)}</b>, ElevenLabs · <span className="font-mono">{m.voice.chars.toLocaleString("en-US")}</span> characters</div> : <div className="text-muted">No voice read yet.</div>}
                <div className={plan?.voiceFits ? "text-greenink" : "text-amber"}>{plan?.voiceFits ? "It reads this script, so the timeline follows its real timing." : "It doesn't read this script yet. The timeline is estimated from the words."}</div>
                <Link to={go("voice")} className="font-semibold text-ink underline decoration-strong underline-offset-2">Go to the voice</Link>
              </div>
            )}
            {tab === "look" && (
              <div className="space-y-3 p-2">
                {look?.palette?.length ? (
                  <>
                    <div className="flex flex-wrap gap-1.5">{look.palette.slice(0, 8).map((c) => <span key={c.hex} title={`${c.name} · ${c.job}`} className="h-6 w-6 rounded-[6px] shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]" style={{ background: c.hex }} />)}</div>
                    <div className="text-[12px] leading-[17px] text-muted">{look.line}</div>
                    <div className="text-[12px] text-faint">Every AI clip prompt gets this. Models that take references get your screens too.</div>
                  </>
                ) : <div className="text-[13px] text-muted">Petri hasn't read your app's look yet.</div>}
                <Link to={`/make?look=1&from=${encodeURIComponent(id)}`} className="text-[13px] font-semibold underline decoration-strong underline-offset-2">Your app's look</Link>
              </div>
            )}
            {tab === "idea" && (
              <div className="space-y-3 p-2 text-[13px] leading-[19px]">
                <div>{m.idea?.text ?? "No idea yet."}</div>
                <Link to={go("idea")} className="font-semibold underline decoration-strong underline-offset-2">Change the idea</Link>
              </div>
            )}
          </div>
        </div>

        {/* the stage */}
        <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-4 bg-ink">
          <div className="relative h-[448px] w-[252px] overflow-hidden rounded-[22px] border border-[#2A2B28] bg-[#1A1B19]">
            <ShotVisual />
            {!stageCut && s && <div className="pointer-events-none absolute inset-x-3 bottom-[22%] rounded-[8px] bg-[#0B0C0A]/75 px-2.5 py-1.5 text-center text-[12px] font-semibold leading-[16px] text-[#F7F7F2]">{s.says.length > 110 ? `${s.says.slice(0, 108)}…` : s.says}</div>}
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[12px] text-[#C9C6BC]">{secs(head)} / {secs(stageCut ? lastCut?.secs ?? total : total)}</span>
            {!stageCut && <button type="button" onClick={play} disabled={!plan?.voiceFits} title={plan?.voiceFits ? "Play the voice from here" : "Read the whole script in a voice to play it here"} className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#F7F7F2] disabled:opacity-40">{playing ? <Pause size={14} weight="fill" /> : <Play size={14} weight="fill" />}</button>}
            <span className="text-[12px] text-[#C9C6BC]">{stageCut ? "Put together" : s ? (s.kind === "screen" ? `Your screen · ${s.screen?.name ?? "not picked"}` : `AI clip · ${s.label}`) : ""}</span>
          </div>
        </div>

        {/* what's happening */}
        <div className="flex w-[340px] shrink-0 flex-col border-l border-line">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3.5">
            <span className={`h-2 w-2 rounded-full ${making.length || cutRunning ? "bg-green" : "bg-strong"}`} />
            <span className="text-[14px] font-bold">What's happening</span>
            <span className="ml-auto text-[12px] text-muted">{step === "together" ? (cutRunning ? "putting it together" : `${cut?.cuts.length ?? 0} made`) : `${making.length} making · ${planned.length} ready`}</span>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            <div className="space-y-1.5">
              <Row ok={!!m.idea} text={m.idea?.edited ? "The idea, edited by you" : "The idea"} right="Claude Code" />
              <Row ok text={`Script written, ${plan?.lines.length ?? 0} lines`} right="Claude Code" />
              <Row ok={!!plan?.voiceFits} text={m.voice ? (plan?.voiceFits ? `Voice: ${shortVoice(m.voice.name)}` : "Voice reads an older script") : "Voice not read yet"} right="ElevenLabs" />
              <Row ok={!!look?.palette?.length} text={look?.palette?.length ? "Your app's look read" : "Your app's look not read"} right="this Mac" />
              {clips.filter(([, c]) => c.url).map(([k, c]) => <Row key={k} ok text={`Clip ${shotNo(slots, +k)}, ${c.label ?? "clip"}`} right={c.usd != null ? money(c.usd) : c.model ?? ""} mono={c.usd != null} />)}
            </div>

            {making.map(([k, c]) => (
              <div key={k} className="space-y-2.5 rounded-[12px] bg-[#FAFAF7] p-3.5">
                <div className="flex items-center gap-2"><Spin /><span className="text-[13px] font-bold">Clip {shotNo(slots, +k)}, {c.label} · {c.secs ?? "?"} s</span>{c.usd != null && <span className="ml-auto font-mono text-[12px]">{money(c.usd)}</span>}</div>
                <div className="text-[12px] text-muted">{c.studio === "fal" ? "fal" : "Higgsfield"} · {c.model}</div>
                <div className="flex items-center justify-between"><span className="text-[12px] font-semibold text-indigo">In progress at {c.studio === "fal" ? "fal" : "Higgsfield"}</span><span className="font-mono text-[11px] text-muted">{elapsed(c.at)} so far</span></div>
                <Sent c={c} />
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => setFull(full === +k ? null : +k)} className="text-[12px] font-semibold">{full === +k ? "Hide request" : "Full request"}</button>
                  <button type="button" onClick={() => stop(k)} className="text-[12px] text-muted hover:text-ink" title="fal can't be asked to cancel through One yet, so fal may still finish and bill it">Stop waiting</button>
                </div>
                {full === +k && <pre className="max-h-48 overflow-auto rounded-[8px] bg-white p-2 font-mono text-[10px] leading-[14px] text-muted">{JSON.stringify({ endpoint: c.endpoint, request_id: c.request, body: c.request_body }, null, 2)}</pre>}
              </div>
            ))}
            {clips.filter(([, c]) => c.status === "failed").map(([k, c]) => <Note key={k} tone="bad">Clip {shotNo(slots, +k)} didn't work at {c.studio === "fal" ? "fal" : "Higgsfield"}: {c.error ?? "no reason given"}. <button type="button" className="font-semibold underline" onClick={() => makeOne(+k)}>Try again</button></Note>)}

            {step === "clips" && s && (
              <div className="space-y-2.5 rounded-[12px] border border-line p-3.5">
                <div className="flex items-baseline justify-between"><span className="text-[13px] font-bold">Shot {nShot(s)}, {s.label}</span><span className="font-mono text-[11px] text-faint">{secs(s.start)}–{secs(s.end)}</span></div>
                {s.kind === "screen" ? (
                  <div className="text-[12px] leading-[17px] text-muted">Your real {s.screen?.name ?? ""} screen, as it is. Costs nothing.</div>
                ) : s.clip ? (
                  <>
                    <div className="text-[12px] text-muted">{s.clip.url ? "Made" : s.clip.status === "canceled" ? "Petri stopped waiting" : "Being made"} · {s.clip.model}{s.clip.usd != null ? <> · <span className="font-mono">{money(s.clip.usd)}</span></> : null}</div>
                    {s.clip.older && <div className="rounded-[10px] bg-amberbg px-3 py-2 text-[12px] leading-[17px] text-[#6B4A33]">Made for an older line: "{(s.clip.line ?? "").slice(0, 90)}". <button type="button" className="font-semibold underline" onClick={() => useClip(s.i, true)}>Keep it here</button> or <button type="button" className="font-semibold underline" onClick={() => useClip(s.i, false)}>set it aside</button>.</div>}
                    {s.clip.prompt && <Gets studio={s.clip.studio === "fal" ? "fal" : "Higgsfield"} sent takes={s.clip.takes ?? null} maxImages={0} name={s.clip.model ?? ""} shot={null} words={s.clip.prompt} look={plan?.look && plan.lookLine && s.clip.prompt.includes(plan.lookLine.slice(0, 40)) ? look : null} pics={s.clip.refs ?? []} picked={picked} clipSecs={s.clip.secs ?? s.clipSecs} shotSecs={s.end - s.start} />}
                    {(s.clip.status === "canceled" || s.clip.status === "failed") && <Act h={34} className="w-full" onClick={() => makeOne(s.i)} disabled={busy === `clip${s.i}`}>Make it again{s.usd != null && <> · <span className="font-mono">{money(s.usd)}</span></>}</Act>}
                  </>
                ) : (
                  <>
                    {fal && models && (
                      <select value={s.model} onChange={(x) => setModel(s.i, x.target.value)} className="h-8 w-full rounded-[8px] border border-line bg-white px-2 text-[12px] outline-none">
                        {models.models.map((x) => <option key={x.endpoint} value={x.endpoint} disabled={x.priceable === false}>{x.title}{x.refs ? " · takes references" : ""}{x.rate != null ? ` · $${x.rate}/${x.unit === "seconds" ? "s" : x.unit}` : ""}{x.priceable === false ? " · can't price ahead" : ""}</option>)}
                      </select>
                    )}
                    <Gets studio={fal ? "fal" : "Higgsfield"} sent={false} takes={s.takes ?? null} maxImages={s.maxImages ?? 0} name={s.modelName ?? models?.models.find((x) => x.endpoint === s.model)?.title ?? s.model} shot={s.ai} words={s.prompt ?? s.ai} look={plan?.look ? look : null} pics={s.pics ?? []} picked={picked} clipSecs={s.clipSecs} shotSecs={s.end - s.start} alt={alt} onAlt={alt ? () => setModel(s.i, alt.endpoint) : undefined} />
                    <Act h={36} className="w-full" onClick={() => makeOne(s.i)} disabled={busy === `clip${s.i}` || s.usd == null}>{busy === `clip${s.i}` ? <><Spin tone="#B8E0C6" /> Sending</> : <>Make this clip · <span className="font-mono">{s.clipSecs} s</span> · <span className="font-mono">{money(s.usd)}</span></>}</Act>
                  </>
                )}
              </div>
            )}

            {step === "clips" && planned.length > 0 && (
              <div className="space-y-2">
                <div className="text-[12px] font-semibold text-faint">Ready when you are</div>
                {(allReady ? planned : planned.slice(0, 6)).map((x) => {
                  const on = !!picks?.includes(x.i);
                  return (
                    <label key={x.i} className="flex cursor-pointer items-center gap-2 text-[13px]">
                      <input type="checkbox" checked={on} onChange={() => setPicks((p) => (on ? (p ?? []).filter((y) => y !== x.i) : [...(p ?? []), x.i]))} className="h-3 w-3 accent-ink" />
                      <span className="min-w-0 flex-1 truncate">Shot {nShot(x)}, {x.label} · {x.clipSecs} s</span>
                      <span className="font-mono text-[12px]">{money(x.usd)}</span>
                    </label>
                  );
                })}
                <Act h={36} className="w-full" onClick={makePicked} disabled={!picks?.length || unpriced || busy === "many"}>
                  {busy === "many" ? <><Spin tone="#B8E0C6" /> Sending</> : <>Make {picks?.length === planned.length ? "all" : "these"} {picks?.length ?? 0} · <span className="font-mono">{money(pickedUsd)}</span></>}
                </Act>
                <div className="flex gap-3 text-[11px] font-medium text-muted">{planned.length > 6 && <button type="button" onClick={() => setAllReady(!allReady)}>{allReady ? "Show fewer" : `Show all ${planned.length}`}</button>}<button type="button" onClick={() => { setPicks(planned.map((x) => x.i)); setAllReady(true); }}>Pick all</button><button type="button" onClick={() => setPicks([])}>Pick none</button></div>
                {fal && models && <select value="" onChange={(x) => x.target.value && setModel("all", x.target.value)} className="h-8 w-full rounded-[8px] border border-line bg-white px-2 text-[12px] text-muted outline-none"><option value="">Use one model for every clip…</option>{models.models.filter((x) => x.priceable !== false).map((x) => <option key={x.endpoint} value={x.endpoint}>{x.title}{x.rate != null ? ` · $${x.rate}/s` : ""}</option>)}</select>}
                <div className="text-[11px] leading-[15px] text-faint">Prices are {fal ? "fal's" : "Higgsfield's"} own, for your account. Lines on your real screens cost nothing.</div>
                {!!models?.missing.filter((x) => x.newer).length && <div className="text-[11px] leading-[15px] text-faint">Newer at fal, not in One's fal list yet: {models.missing.filter((x) => x.newer).map((x) => `${x.title}${x.rate != null && x.unit === "seconds" ? ` ($${x.rate}/s)` : ""}`).join(", ")}.</div>}
              </div>
            )}

            {step === "together" && (
              <div className="space-y-3">
                {route === "half" && (
                  <div className="space-y-2 rounded-[12px] border border-line p-3.5">
                    <div className="text-[13px] font-bold">Your half</div>
                    <div className="text-[12px] leading-[17px] text-muted">{m.half ? `Your clip is in, ${m.half.secs ? secs(m.half.secs) : ""} long. Its sound is the video's sound.` : "Film yourself saying the script, then add the clip. Petri stacks it with the AI half."}</div>
                    <label className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-strong text-[13px] font-medium">{busy === "half" ? <Spin /> : <UploadSimple size={14} />}{m.half ? "Use another clip" : "Add your clip"}<input type="file" accept="video/*" className="hidden" onChange={(x) => { const f = x.target.files?.[0]; if (f) uploadHalf(f); }} /></label>
                  </div>
                )}
                <div className="space-y-2 rounded-[12px] border border-line p-3.5">
                  <div className="text-[13px] font-bold">Put it together on this Mac</div>
                  <div className="text-[12px] leading-[17px] text-muted">Voice, made clips, your real screens and captions, cut to 1080×1920. Clips not made yet show as plain dark cards with their prompt. Free.</div>
                  {cutRunning ? (
                    <div className="space-y-1.5 pt-1">{cut!.job!.steps.map((x) => <div key={x.id} className="flex items-center gap-2 text-[13px]">{x.status === "running" ? <Spin /> : <span className={`w-[14px] text-center ${x.status === "done" ? "text-green" : "text-faint"}`}>{x.status === "done" ? "✓" : "·"}</span>}<span>{x.label}</span>{x.detail && <span className="ml-auto text-[12px] text-faint">{x.detail}</span>}</div>)}</div>
                  ) : (
                    <div className="space-y-2 pt-1">
                      {route !== "half" && <Act h={36} className="w-full" onClick={() => together("eleven")} disabled={!plan?.voiceFits}>{plan?.voiceFits ? `Put it together · ${shortVoice(m.voice?.name)}'s voice` : "Read the whole script first"}</Act>}
                      {route !== "half" && <Act h={36} kind="line" className="w-full" onClick={() => together("mac")}>A rough cut with this Mac's voice</Act>}
                      {route === "half" && <Act h={36} className="w-full" onClick={() => together("eleven")} disabled={!m.half}>Put it together</Act>}
                    </div>
                  )}
                  {cut?.job?.status === "failed" && <Note tone="bad">{cut.job.error ?? "It didn't work."}</Note>}
                </div>
                {!!cut?.cuts.length && (
                  <div className="space-y-1.5">
                    <div className="text-[12px] font-semibold text-faint">Made on this Mac</div>
                    {[...cut.cuts].reverse().map((c) => (
                      <div key={c.file} className={`flex items-center gap-2 rounded-[10px] px-2 py-1.5 text-[12px] ${stageCut === c.file ? "bg-ground2" : ""}`}>
                        <button type="button" onClick={() => setShowCut(c.file)} className="min-w-0 flex-1 text-left"><span className="font-mono">{secs(c.secs)}</span> · {c.voice === "mac" ? "Mac voice" : c.voice === "yours" ? "your sound" : "ElevenLabs"} · {c.clips} clip{c.clips === 1 ? "" : "s"}, {c.screens} screen{c.screens === 1 ? "" : "s"}{c.planned ? `, ${c.planned} not made yet` : ""}{c.sig !== plan?.sig && <span className="text-amber"> · older script</span>}</button>
                        <a href={media(c.file)} download className="text-muted hover:text-ink" title="Download"><DownloadSimple size={14} /></a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {e && <Note tone="bad">{e}</Note>}
          </div>
        </div>
      </div>

      {/* the timeline */}
      <div className="relative border-t border-line bg-[#FAFAF7] px-4 pb-[18px] pt-3.5">
        <div className="grid grid-cols-[96px_1fr] gap-x-3 gap-y-2">
          <div />
          <div className="relative h-4">{ticks.map((x) => <span key={x} className="absolute -translate-x-1/2 font-mono text-[10px] text-faint" style={{ left: pct(x) }}>{secs(x)}</span>)}</div>

          <Lab t="Beats" />
          <div className="relative h-[26px]">{beats.map((b) => <button type="button" key={b.beat} onClick={() => { const f = slots.find((x) => x.beat === b.beat); if (f) setSel(f.i); }} className={`absolute inset-y-0 truncate rounded-[6px] border-r-2 border-[#FAFAF7] px-2 text-left text-[11px] font-semibold leading-[26px] ${b.beat === selBeat ? "bg-[#B8E0C6]" : "bg-line"}`} style={{ left: pct(b.start), width: pct(b.end - b.start) }}>{b.label}</button>)}</div>

          <Lab t="Voice" sub={m.voice ? shortVoice(m.voice.name) : "not read"} />
          <div className="relative h-7 overflow-hidden rounded-[6px]">
            {wave ? (
              <div className="absolute inset-0 flex items-center gap-[3px] bg-agar px-1">{wave.peaks.filter((_, i) => i % 2 === 0).map((p, i) => <span key={i} className="w-[3px] shrink-0 rounded-full bg-green" style={{ height: `${Math.max(8, p * 100)}%` }} />)}</div>
            ) : (
              <div className="absolute inset-0 flex items-center rounded-[6px] border-[1.5px] border-dashed border-strong px-2 text-[11px] text-faint">{m.voice ? "Reads an older script. Read this one to see it here." : `Not read yet · about ${secs(total)}`}</div>
            )}
          </div>

          <Lab t="AI clips" sub={`${slots.filter((x) => x.kind === "ai" && x.clip?.url).length} of ${slots.filter((x) => x.kind === "ai").length} made`} />
          <div className="relative h-10">{slots.filter((x) => x.kind === "ai").map((x) => <ClipBlock key={x.i} x={x} n={nShot(x)} on={x.i === sel} onClick={() => setSel(x.i)} pct={pct} />)}</div>

          <Lab t="Your screens" sub={`${slots.filter((x) => x.kind === "screen").length} shot${slots.filter((x) => x.kind === "screen").length === 1 ? "" : "s"} · free`} />
          <div className="relative h-10">{slots.filter((x) => x.kind === "screen").map((x) => <button type="button" key={x.i} onClick={() => setSel(x.i)} className={`absolute inset-y-0 overflow-hidden rounded-[7px] border-[1.5px] border-[#4B55E6] bg-[#FDFBF1] px-1.5 text-left text-[10px] font-semibold leading-[14px] text-[#2E35A8] ${x.i === sel ? "ring-2 ring-ink" : ""}`} style={{ left: pct(x.start), width: pct(x.end - x.start) }}><span className="block truncate pt-1.5">{x.screen?.name ?? "Pick a screen"}</span></button>)}</div>

          {route === "half" && <><Lab t="Your half" sub={m.half ? "your clip" : "not added"} /><div className={`relative h-8 rounded-[7px] ${m.half ? "bg-[#B8E0C6]" : "border-[1.5px] border-dashed border-strong"}`} /></>}

          <Lab t="Captions" sub={`${plan?.lines.length ?? 0} lines`} />
          <div className="relative h-2">{(plan?.lines ?? []).map((l) => <span key={l.i} className="absolute inset-y-0 rounded-[4px] border-r-2 border-[#FAFAF7] bg-strong" style={{ left: pct(l.start), width: pct(l.end - l.start) }} />)}</div>
        </div>
        <div className="pointer-events-none absolute bottom-3 top-8" style={{ left: `calc(16px + 96px + 12px + (100% - 16px - 96px - 12px - 16px) * ${Math.min(1, head / total)})` }}><div className="h-full w-0.5 bg-ink" /></div>
      </div>
      {!plan?.voiceFits && <div className="border-t border-line bg-[#FAFAF7] px-4 py-2 text-[11px] text-faint">Times are estimated from the words until your voice reads this script.</div>}
    </div>
  );
}

const shotNo = (slots: Slot[], i: number) => { const k = slots.findIndex((x) => x.i === i); return k >= 0 ? k + 1 : i + 1; };
const Lab = ({ t, sub }: { t: string; sub?: string }) => <div className="flex flex-col justify-center"><span className="text-[12px] font-semibold text-muted">{t}</span>{sub && <span className="truncate text-[10px] text-faint">{sub}</span>}</div>;
function Row({ ok, text, right, mono }: { ok: boolean; text: string; right: string; mono?: boolean }) {
  return <div className="flex items-center gap-2 text-[13px]"><span className={`w-4 text-center ${ok ? "text-green" : "text-faint"}`}>{ok ? "✓" : "·"}</span><span className={`min-w-0 flex-1 truncate ${ok ? "" : "text-muted"}`}>{text}</span><span className={`text-[12px] text-faint ${mono ? "font-mono" : ""}`}>{right}</span></div>;
}
/** Exactly what one clip request carries: the model, the words, the pictures, the length. */
function Gets({ studio, sent, takes: takesIn, maxImages, name, shot, words, look, pics, picked, clipSecs, shotSecs, alt, onAlt }: {
  studio: string; sent: boolean; takes: boolean | null; maxImages: number; name: string; shot: string | null; words: string; look: Look | null;
  pics: { from: string; thumb: string | null; screen: number | null }[]; picked: { refs: string[]; screens: number };
  clipSecs: number; shotSecs: number; alt?: Models["models"][number] | null; onAlt?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const takes = takesIn ?? pics.length > 0;
  const left = [...picked.refs.map((r) => `"${r}"`), ...(picked.screens ? [`your ${picked.screens} screen${picked.screens === 1 ? "" : "s"}`] : [])];
  const frames = pics.filter((p) => p.screen == null);
  const screens = pics.filter((p) => p.screen != null);
  const shotS = Math.max(1, Math.round(shotSecs));
  return (
    <div className="space-y-2.5 rounded-[10px] border border-line bg-white p-2.5">
      <div className="flex items-baseline justify-between"><span className="text-[11px] font-semibold text-faint">{sent ? `What ${studio} got` : `What ${studio} gets`}</span><button type="button" onClick={() => setOpen(!open)} className="text-[11px] font-semibold text-muted hover:text-ink">{open ? "Hide the exact words" : "The exact words"}</button></div>
      <GetsRow k="Model">{name}{takesIn != null && <span className="text-muted"> · {takesIn ? (maxImages ? `takes up to ${maxImages} pictures` : "takes pictures") : "words only"}</span>}</GetsRow>
      <GetsRow k="Words">
        {open ? <div className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-[6px] bg-ground p-2 font-mono text-[11px] leading-[15px]">{words}</div> : <div className="line-clamp-3">{shot ?? words}</div>}
        {look?.palette?.length ? <div className="mt-1.5 flex items-center gap-1.5"><span className="flex gap-0.5">{look.palette.slice(0, 6).map((c) => <span key={c.hex} className="h-3 w-3 rounded-[3px] shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]" style={{ background: c.hex }} />)}</span><span className="text-[11px] text-muted">+ your app's colors and rules, as words</span></div> : null}
      </GetsRow>
      <GetsRow k="Pictures">
        {pics.length ? (
          <>
            <div className="flex flex-wrap gap-1.5">{pics.map((p, i) => <img key={i} title={p.from} src={p.thumb ? `/api/make/ref/${p.thumb}` : `/api/look/screen/${p.screen}`} alt="" className="h-10 w-[28px] rounded-[4px] object-cover" />)}</div>
            <div className="mt-1 text-[11px] text-muted">{[frames.length ? `${frames.length} frame${frames.length === 1 ? "" : "s"} from ${[...new Set(frames.map((p) => `"${p.from}"`))].join(", ")}` : "", screens.length ? `${screens.length} of your screens` : ""].filter(Boolean).join(" · ")}</div>
          </>
        ) : (
          <>
            <div>None.{!takes && " This model takes words only."}</div>
            {!takes && left.length > 0 && <div className="mt-0.5 text-[11px] text-muted">{left.join(" and ")} {sent ? "weren't" : "won't be"} sent.</div>}
            {!sent && !takes && alt && onAlt && <button type="button" onClick={onAlt} className="mt-1 text-left text-[11px] font-semibold underline decoration-strong underline-offset-2">Send them with {alt.title} · ${(alt.rate ?? 0).toFixed(2)}/s</button>}
          </>
        )}
      </GetsRow>
      <GetsRow k="Length">{clipSecs} s, 9:16{clipSecs > shotS && <span className="text-muted"> · the shot is {shotS} s, so the video uses the first {shotS}</span>}</GetsRow>
    </div>
  );
}
function GetsRow({ k, children }: { k: string; children: ReactNode }) {
  return <div className="flex gap-2.5"><span className="w-[58px] shrink-0 pt-px text-[11px] font-semibold text-faint">{k}</span><div className="min-w-0 flex-1 text-[12px] leading-[17px]">{children}</div></div>;
}
function Sent({ c }: { c: ClipJob }) {
  return (
    <div className="rounded-[10px] border border-line bg-white p-2.5">
      <div className="text-[11px] font-semibold text-faint">What Petri sent {c.studio === "fal" ? "fal" : "Higgsfield"}</div>
      <div className="mt-1 line-clamp-5 text-[12px] leading-[17px]">{c.prompt}</div>
      {!c.refs?.length && <div className="mt-1.5 text-[11px] text-muted">Words only, no pictures.</div>}
      {!!c.refs?.length && <div className="mt-2 flex items-center gap-1.5">{c.refs.map((r, i) => r.thumb ? <img key={i} src={`/api/make/ref/${r.thumb}`} alt="" className="h-8 w-[22px] rounded-[4px] object-cover" /> : r.screen != null ? <img key={i} src={`/api/look/screen/${r.screen}`} alt="" className="h-8 w-[22px] rounded-[4px] object-cover" /> : null)}<span className="text-[11px] text-muted">{c.refs.length} reference{c.refs.length === 1 ? "" : "s"}</span></div>}
    </div>
  );
}
function ClipBlock({ x, n, on, onClick, pct }: { x: Slot; n: number; on: boolean; onClick: () => void; pct: (v: number) => string }) {
  const c = x.clip;
  const done = !!c?.url;
  const busy = isBusy(c);
  const cls = done ? "bg-ink text-white" : busy ? "border-[1.5px] border-indigo bg-indigobg text-[#3F39A0]" : "border-[1.5px] border-dashed border-strong text-muted";
  return (
    <button type="button" onClick={onClick} className={`absolute inset-y-0 overflow-hidden rounded-[7px] px-1.5 text-left ${cls} ${on ? "ring-2 ring-ink ring-offset-1" : ""}`} style={{ left: pct(x.start), width: `calc(${pct(x.end - x.start)} - 2px)` }}>
      <span className="block truncate pt-1 text-[10px] font-semibold leading-[13px]">{n} · {x.label}</span>
      <span className={`block truncate text-[9px] leading-[12px] ${done ? "text-[#B8E0C6]" : busy ? "" : "font-mono text-faint"}`}>{done ? (c?.older ? "Done · older line" : "Done") : busy ? "Making" : money(x.usd)}</span>
    </button>
  );
}

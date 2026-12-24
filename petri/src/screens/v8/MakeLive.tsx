// Make yours, live: the viral video's beats rewritten about the person's product by their own Claude
// Code, read out by ElevenLabs, and filmed beat by beat by Higgsfield. Nothing that costs credits
// runs until the person presses its button, and the price is shown first.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowsClockwise, CircleNotch, FilmStrip, Pause, Play, Scissors, SpeakerHigh, Warning } from "@phosphor-icons/react";
import { AppLogo, k } from "../../components/shell";
import { api, authorizeUrl, FEED, u, useLive, V } from "./live";
import { ConnectCard } from "./Status";
import { Crumbs, Header, q } from "./ui";

type Beat = { start: number; end: number; label: string; theirs: string; ours: string; shot: string };
type Clip = { request?: string; status: string; model: string; url: string | null; at: string };
type MakeDoc = { script?: { title: string; beats: Beat[]; caption: string; ask: string | null }; voice?: { id: string; name: string | null; file: string; chars: number }; clips?: Record<string, Clip> };
type Voice = { id: string; name: string; labels: Record<string, string>; preview: string | null; category: string | null };
type Model = { actionId: string; title: string; endpoint: string };

const TONE = ["#D6D3CA", "#C9C3B3", "#8F8B80", "#447D5D", "#B07A52", "#6B8F78", "#A9A396"];
const ts = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const has = (me: ReturnType<typeof useLive>["me"], p: string) => !!me?.connections.some((c) => c.platform === p);
const DONE = ["completed", "failed", "nsfw", "canceled"];

export default function MakeLive() {
  const L = useLive();
  const id = q().get("id") ?? FEED[0]?.id;
  const v = V(id) ?? FEED[0];
  const [doc, setDoc] = useState<MakeDoc>({});
  const [sel, setSel] = useState<number | "voice">(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [voices, setVoices] = useState<Voice[] | null>(null);
  const [voice, setVoice] = useState<string>("");
  const [models, setModels] = useState<Model[] | null>(null);
  const [model, setModel] = useState<string>("");
  const [price, setPrice] = useState<Record<string, { credits: number | null; usd: number | null }>>({});
  const run = async (what: string, f: () => Promise<unknown>) => { setBusy(what); setErr(null); try { await f(); } catch (e) { setErr((e as Error).message); } finally { setBusy(null); } };

  useEffect(() => { api<MakeDoc>(`/api/make/${encodeURIComponent(v.id)}`).then(setDoc).catch(() => {}); }, [v.id]);
  useEffect(() => {
    if (has(L.me, "elevenlabs") && !voices) api<{ voices: Voice[] }>("/api/make/voices").then((x) => { setVoices(x.voices); setVoice((s) => s || x.voices[0]?.id || ""); }).catch((e) => setErr(e.message));
    if (has(L.me, "higgsfield-ai") && !models) api<{ models: Model[] }>("/api/make/models").then((x) => { setModels(x.models); setModel((s) => s || x.models[0]?.actionId || ""); }).catch((e) => setErr(e.message));
  }, [L.me, voices, models]);
  // clips being made: ask Higgsfield how they are doing
  const waiting = Object.values(doc.clips ?? {}).some((c) => !DONE.includes(c.status));
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => api<MakeDoc>(`/api/make/${encodeURIComponent(v.id)}/clips`).then(setDoc).catch(() => {}), 6000);
    return () => clearInterval(t);
  }, [waiting, v.id]);

  const beats = doc.script?.beats ?? [];
  const beat = typeof sel === "number" ? beats[sel] : undefined;
  const LEN = Math.max(beats.at(-1)?.end ?? 0, 1);
  const words = beats.reduce((a, b) => a + b.ours.split(/\s+/).filter(Boolean).length, 0);
  const m = models?.find((x) => x.actionId === model);
  const priceKey = (i: number) => `${i}:${m?.endpoint}`;

  const write = () => run("script", async () => { setDoc(await api<MakeDoc>(`/api/make/${encodeURIComponent(v.id)}/script`, { method: "POST" })); setSel(0); });
  const saveLine = () => run("save", async () => {
    if (draft == null || typeof sel !== "number") return;
    const next = beats.map((b, i) => ({ ours: i === sel ? draft : b.ours }));
    setDoc(await api<MakeDoc>(`/api/make/${encodeURIComponent(v.id)}/script`, { method: "PUT", body: { beats: next } }));
    setDraft(null);
  });
  const speak = () => run("voice", async () => { setDoc(await api<MakeDoc>(`/api/make/${encodeURIComponent(v.id)}/voice`, { body: { voiceId: voice, name: voices?.find((x) => x.id === voice)?.name } })); });
  const estimate = (i: number) => run("estimate", async () => { if (!m) return; const p = await api<{ credits: number | null; usd: number | null }>(`/api/make/${encodeURIComponent(v.id)}/estimate`, { body: { beat: i, endpoint: m.endpoint } }); setPrice((x) => ({ ...x, [priceKey(i)]: p })); });
  const film = (i: number) => run("clip", async () => { if (!m) return; setDoc(await api<MakeDoc>(`/api/make/${encodeURIComponent(v.id)}/clip`, { body: { beat: i, actionId: m.actionId } })); });

  const W = 1440 - 64 - 170;
  const x = (t: number) => (t / LEN) * W;

  return (
    <div className="flex h-screen min-h-[900px] flex-col bg-ground">
      <Header sec="make" />
      <div className="flex h-[60px] shrink-0 items-center gap-4 border-b border-line bg-white px-8">
        <Crumbs items={[["Make yours", u("/make")], [doc.script?.title ?? "Your version"]]} />
        <Link to={u(`/watch?id=${v.id}`)} className="flex items-center gap-2 rounded-full bg-ground2 py-1 pl-1 pr-3 text-12 text-muted">
          <img src={v.poster} alt="" className="h-5 w-5 rounded-full object-cover" /> {`From @${v.handle}’s ${k(v.views)} video${beats.length > 1 ? `, same ${beats.length} beats` : ""}`}
        </Link>
        <span className="ml-auto flex items-center gap-3 text-13 text-muted">
          {beats.length > 0 && <span className="tnum">{`${words} words · ${Math.round(LEN)}s`}</span>}
          {busy && <span className="flex items-center gap-1.5"><CircleNotch size={13} className="animate-spin" /> {busy === "script" ? "Your Claude Code is writing" : busy === "voice" ? "ElevenLabs is reading" : busy === "clip" ? "Sending to Higgsfield" : "Working"}</span>}
        </span>
      </div>
      {err && <div className="flex items-center gap-2 border-b border-line bg-[#FBF4EE] px-8 py-2 text-13 text-[#8A5A36]"><Warning size={14} /> {err}</div>}

      <div className="relative grid min-h-0 flex-1 grid-cols-[360px_minmax(0,1fr)_380px]">
        {/* script */}
        <div className="flex flex-col overflow-auto border-r border-line bg-white">
          <div className="flex items-center justify-between px-5 pb-2 pt-4">
            <span className="label text-faint">{beats.length ? `Script · ${beats.length} beats` : "Script"}</span>
            {beats.length > 0 && L.me?.signedIn && <button type="button" onClick={write} disabled={!!busy} className="flex items-center gap-1 text-12 text-muted"><ArrowsClockwise size={12} /> Rewrite</button>}
          </div>
          {beats.length === 0 ? (
            <div className="px-5 pb-5">
              <p className="text-[14px] leading-[21px] text-muted">Your Claude Code rewrites this video about what you sell, beat by beat, at the same pace. It uses only what your site says.</p>
              {L.me?.signedIn ? (
                <button type="button" onClick={write} disabled={!!busy || !L.me?.ai} className="mt-3 inline-flex h-10 items-center gap-2 rounded-[10px] bg-green px-4 text-13 font-medium text-white disabled:opacity-60">{busy === "script" && <CircleNotch size={14} className="animate-spin" />} Write our version</button>
              ) : (
                <a href={authorizeUrl()} className="mt-3 inline-flex h-10 items-center gap-2 rounded-[10px] bg-green px-4 text-13 font-medium text-white"><img src="/logos/logo-dark.svg" alt="" className="h-4 w-4" /> Connect with One to write it</a>
              )}
              {!L.me?.ai && <div className="mt-2 text-12 text-[#B07A52]">Claude Code isn’t installed on this computer.</div>}
              <div className="mt-3 text-12 leading-[17px] text-muted">For beat-by-beat timing, open <Link to={u(`/watch?id=${v.id}`)} className="underline underline-offset-2">Second by second</Link> first.</div>
            </div>
          ) : beats.map((b, i) => (
            <button key={i} type="button" onClick={() => { setSel(i); setDraft(null); }} className={`mx-3 mb-1.5 rounded-[12px] p-3 text-left ${sel === i ? "bg-ground shadow-[0_0_0_1.5px_#0B0C0A]" : "hover:bg-ground"}`}>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: TONE[i % TONE.length] }} />
                <span className="text-13 font-semibold">{b.label}</span>
                <span className="tnum ml-auto font-mono text-[11.5px] text-muted">{ts(b.start)}–{ts(b.end)}</span>
              </div>
              {b.theirs && <div className="mt-1.5 line-clamp-2 text-12 leading-[17px] text-faint">They said: “{b.theirs}”</div>}
              <div className={`mt-1 text-[14px] leading-5 ${sel === i ? "line-clamp-6" : "line-clamp-2"}`}>“{b.ours}”</div>
            </button>
          ))}
          {doc.script?.caption && <div className="mx-5 mb-5 mt-2 rounded-[12px] border border-line p-3 text-13 leading-[19px]"><div className="text-12 text-muted">Caption</div>{doc.script.caption}</div>}
        </div>

        {/* preview */}
        <div className="relative flex flex-col items-center justify-center gap-4 bg-[#E9E7E0]">
          <Preview v={v} beat={beat} clip={typeof sel === "number" ? doc.clips?.[sel] : undefined} />
          {doc.voice && <VoicePlayer file={doc.voice.file} name={doc.voice.name} />}
        </div>

        {/* inspector */}
        <div className="flex flex-col overflow-auto border-l border-line bg-white p-5">
          {sel === "voice" || !beat ? (
            <>
              <div className="text-12 text-muted">Voice · whole video</div>
              <div className="mt-1.5 text-[18px] font-semibold leading-6">Read the script out</div>
              {!has(L.me, "elevenlabs") ? (
                <div className="mt-3"><ConnectCard title="Connect ElevenLabs" sub="It reads your script in a voice from your ElevenLabs account." only={["elevenlabs"]} /></div>
              ) : (
                <>
                  <div className="mt-3 flex items-center gap-2.5 rounded-[12px] border border-line p-3">
                    <AppLogo k="elevenlabs" size={22} />
                    <div className="min-w-0 flex-1"><div className="text-[14px] font-medium">ElevenLabs</div><div className="text-12 text-muted">Multilingual v2, on your account</div></div>
                  </div>
                  <label className="label mt-4 text-faint">Voice</label>
                  <select value={voice} onChange={(e) => setVoice(e.target.value)} className="mt-2 h-10 rounded-[10px] border border-line bg-white px-3 text-13">
                    {(voices ?? []).map((x) => <option key={x.id} value={x.id}>{x.name}{x.labels?.accent ? ` · ${x.labels.accent}` : ""}{x.category === "cloned" ? " · your clone" : ""}</option>)}
                  </select>
                  <div className="mt-3 text-12 leading-[17px] text-muted">{beats.length ? `${beats.reduce((a, b) => a + b.ours.length, 0)} characters of your ElevenLabs allowance.` : "Write the script first."}</div>
                  <button type="button" onClick={speak} disabled={!!busy || !beats.length || !voice} className="mt-3 inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-green px-4 text-13 font-medium text-white disabled:opacity-50">{busy === "voice" ? <CircleNotch size={14} className="animate-spin" /> : <SpeakerHigh size={14} />} {doc.voice ? "Read it again" : "Read it out"}</button>
                </>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 text-12 text-muted">
                <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: TONE[(sel as number) % TONE.length] }} /> {`Beat ${(sel as number) + 1} of ${beats.length} · ${ts(beat.start)}–${ts(beat.end)}`}
              </div>
              <div className="mt-1.5 text-[18px] font-semibold leading-6">{beat.label}</div>
              <div className="label mt-4 text-faint">What you say</div>
              <textarea value={draft ?? beat.ours} onChange={(e) => setDraft(e.target.value)} rows={4} className="mt-2 w-full resize-none rounded-[12px] border border-line p-3 text-[14px] leading-5 outline-none focus:border-ink" />
              {draft != null && draft !== beat.ours && <button type="button" onClick={saveLine} disabled={!!busy} className="mt-2 h-9 self-start rounded-[10px] border border-ink px-3 text-13 font-medium">Save line</button>}
              <div className="label mt-4 text-faint">The shot</div>
              <div className="mt-2 rounded-[12px] bg-ground p-3.5 font-mono text-[12.5px] leading-[19px] text-ink">{beat.shot}</div>
              {!has(L.me, "higgsfield-ai") ? (
                <div className="mt-4"><ConnectCard title="Connect Higgsfield to film it" sub="Each beat becomes a 9:16 clip, made on your Higgsfield account." only={["higgsfield-ai"]} /></div>
              ) : (
                <>
                  <label className="label mt-4 text-faint">Model</label>
                  <select value={model} onChange={(e) => setModel(e.target.value)} className="mt-2 h-10 rounded-[10px] border border-line bg-white px-3 text-13">
                    {(models ?? []).map((x) => <option key={x.actionId} value={x.actionId}>{x.title}</option>)}
                  </select>
                  {models && !models.length && <div className="mt-2 text-12 text-[#B07A52]">Your Higgsfield access in One doesn’t include a video model.</div>}
                  <ClipState clip={doc.clips?.[sel as number]} />
                  <div className="mt-auto flex flex-col gap-2 pt-4">
                    {price[priceKey(sel as number)] ? (
                      <div className="tnum text-13 text-muted">{`This clip costs ${price[priceKey(sel as number)].credits ?? "?"} credits${price[priceKey(sel as number)].usd != null ? ` (about $${price[priceKey(sel as number)].usd})` : ""}.`}</div>
                    ) : (
                      <button type="button" onClick={() => estimate(sel as number)} disabled={!!busy || !m} className="h-10 rounded-[10px] border border-line text-13 font-medium disabled:opacity-50">{busy === "estimate" ? "Asking Higgsfield" : "See the price"}</button>
                    )}
                    <button type="button" onClick={() => film(sel as number)} disabled={!!busy || !m || !price[priceKey(sel as number)]} className="flex h-10 items-center justify-center gap-1.5 rounded-[10px] bg-green text-13 font-medium text-white disabled:opacity-50"><FilmStrip size={14} /> {doc.clips?.[sel as number] ? "Make another take" : "Make this clip"}</button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* timeline */}
      {beats.length > 0 && (
        <div className="shrink-0 border-t border-line bg-white px-8 pb-4 pt-2">
          <div className="flex items-center gap-3 pb-1 text-12 text-muted">
            <Scissors size={13} /> Timeline
            <span className="ml-auto">Their timing kept: each beat runs about as long as in the original</span>
          </div>
          <div className="relative" style={{ paddingLeft: 170 }}>
            <div className="relative h-6 border-b border-line">
              {Array.from({ length: Math.floor(LEN / 2) + 1 }, (_, i) => i * 2).map((t) => (
                <span key={t} className="absolute bottom-0" style={{ left: x(t) }}>
                  <span className={`block w-px bg-strong ${t % 10 === 0 ? "h-3" : "h-1.5"}`} />
                  {t % 10 === 0 && <span className="tnum absolute -top-[2px] left-1 font-mono text-[10.5px] text-muted">{ts(t)}</span>}
                </span>
              ))}
            </div>
            {(["video", "voice", "caps"] as const).map((kind) => (
              <div key={kind} className="relative mt-1.5" style={{ height: kind === "video" ? 54 : 34 }}>
                <span className="absolute top-1/2 flex -translate-y-1/2 items-center gap-1.5 text-12 font-medium text-muted" style={{ left: -170 }}>
                  {kind === "voice" ? <AppLogo k="elevenlabs" size={13} /> : kind === "video" ? <AppLogo k="higgsfield" size={13} /> : <span className="font-mono text-[11px]">Aa</span>}
                  {kind === "video" ? "Video" : kind === "voice" ? "Voice" : "Captions"}
                </span>
                {kind === "video" && beats.map((b, i) => {
                  const c = doc.clips?.[i];
                  return (
                    <button key={i} type="button" onClick={() => setSel(i)} className="absolute inset-y-0 flex items-center justify-center overflow-hidden rounded-[8px] text-[11px] font-medium" style={{ left: x(b.start) + 1, width: Math.max(4, x(b.end) - x(b.start) - 2), background: c?.url ? "#0B0C0A" : "#F1F0EA", color: c?.url ? "#fff" : "#57564F", boxShadow: sel === i ? "0 0 0 2px #0B0C0A, 0 0 0 4px #F7F7F2" : undefined, borderTop: `3px solid ${TONE[i % TONE.length]}` }}>
                      <span className="truncate px-1.5">{c ? (c.url ? "Clip ready" : DONE.includes(c.status) ? `Clip ${c.status}` : "Being made") : b.label}</span>
                    </button>
                  );
                })}
                {kind === "voice" && (
                  <button type="button" onClick={() => setSel("voice")} className="absolute inset-y-0 flex items-center overflow-hidden rounded-[8px] px-2 text-[11px] font-medium" style={{ left: 1, width: x(LEN) - 2, background: doc.voice ? "#DCEAE1" : "#F4F3EE", color: doc.voice ? "#2F5C43" : "#8F8B80", boxShadow: sel === "voice" ? "0 0 0 2px #447D5D" : undefined }}>
                    {doc.voice ? `Read by ${doc.voice.name ?? "your voice"}` : "Not read out yet"}
                  </button>
                )}
                {kind === "caps" && beats.map((b, i) => (
                  <span key={i} className="absolute inset-y-[3px] flex items-center overflow-hidden rounded-[6px] border border-line bg-white px-2 text-[11.5px] font-medium" style={{ left: x(b.start) + 1, width: Math.max(4, x(b.end) - x(b.start) - 2) }}>
                    <span className="truncate">{b.ours}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** The selected beat: our clip when it is made, else the original at that second. */
function Preview({ v, beat, clip }: { v: NonNullable<ReturnType<typeof V>>; beat?: Beat; clip?: Clip }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { const el = ref.current; if (el && beat && !clip?.url) { el.currentTime = beat.start; el.play().catch(() => {}); } }, [beat, clip?.url]);
  useEffect(() => {
    const el = ref.current;
    if (!el || !beat || clip?.url) return;
    const on = () => { if (el.currentTime >= beat.end) el.currentTime = beat.start; };
    el.addEventListener("timeupdate", on);
    return () => el.removeEventListener("timeupdate", on);
  }, [beat, clip?.url]);
  const src = clip?.url ?? v.video;
  return (
    <div className="flex flex-col items-center">
      <div className="relative overflow-hidden rounded-[22px] bg-black shadow-[0_30px_60px_-30px_rgba(11,12,10,.6)]" style={{ width: 234, height: 416 }}>
        {src ? <video ref={ref} key={src} src={src} poster={v.poster} muted playsInline loop autoPlay className="h-full w-full object-cover" /> : <img src={v.poster} alt="" className="h-full w-full object-cover" />}
        {beat && <div className="absolute inset-x-3 bottom-4 line-clamp-3 rounded-[10px] bg-black/55 px-3 py-2 text-center text-[12.5px] font-semibold leading-[16px] text-white backdrop-blur">{beat.ours}</div>}
      </div>
      <div className="mt-3 text-13 text-muted">{clip?.url ? "Your clip" : beat ? `Theirs, ${ts(beat.start)}–${ts(beat.end)}, until your clip is made` : "The original"}</div>
    </div>
  );
}

function VoicePlayer({ file, name }: { file: string; name: string | null }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-full bg-white px-4 py-2 text-13 shadow-[0_0_0_1px_#E6E4DE]">
      <audio ref={ref} src={`/api/media/${file}`} onEnded={() => setOn(false)} />
      <button type="button" onClick={() => { const a = ref.current; if (!a) return; if (on) a.pause(); else a.play(); setOn(!on); }}>{on ? <Pause size={14} weight="fill" /> : <Play size={14} weight="fill" />}</button>
      <span>{`Voice: ${name ?? "your voice"}`}</span>
      <a href={`/api/media/${file}`} className="text-muted underline underline-offset-2">MP3</a>
    </div>
  );
}

function ClipState({ clip }: { clip?: Clip }) {
  if (!clip) return null;
  const done = DONE.includes(clip.status);
  return (
    <div className="mt-4 flex items-center gap-2.5 rounded-[12px] border border-line p-3 text-13">
      {clip.url ? <FilmStrip size={16} className="text-green" /> : done ? <Warning size={16} className="text-[#B07A52]" /> : <CircleNotch size={16} className="animate-spin" />}
      <div className="min-w-0 flex-1">
        <div className="font-medium">{clip.url ? "Clip ready" : done ? `Higgsfield said ${clip.status}` : "Higgsfield is making it"}</div>
        <div className="truncate text-12 text-muted">{clip.model}</div>
      </div>
      {clip.url && <a href={clip.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-12 font-medium">Open <ArrowRight size={11} /></a>}
    </div>
  );
}

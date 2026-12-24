// Step 4: the voice. Free samples first, then the hook alone, then the whole script: each priced in characters.
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play } from "@phosphor-icons/react";
import { api } from "../store";
import { err, linesOf, media, secs, shortVoice, type MakeFile, type Plan, type Plans, type Voice } from "./data";
import { Act, Note, Spin } from "./ui";

/** One audio element for the whole step: a sample, a hook try or the full read. */
function usePlayer() {
  const a = useRef<HTMLAudioElement | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [on, setOn] = useState(false);
  const ended = useRef<(() => void) | null>(null);
  useEffect(() => () => { a.current?.pause(); }, []);
  const play = (url: string, onEnd?: () => void) => {
    if (!a.current) {
      a.current = new Audio();
      a.current.ontimeupdate = () => setT(a.current!.currentTime);
      a.current.onloadedmetadata = () => setDur(a.current!.duration);
      a.current.onended = () => { setOn(false); ended.current?.(); };
      a.current.onpause = () => setOn(false);
      a.current.onplay = () => setOn(true);
    }
    if (src === url && !a.current.paused) { a.current.pause(); return; }
    if (src !== url) { a.current.src = url; setSrc(url); setT(0); }
    ended.current = onEnd ?? null;
    a.current.play().catch(() => setOn(false));
  };
  return { play, src, t, dur, on };
}

const PlayBtn = ({ on, onClick, size = 28, dark = false }: { on: boolean; onClick: () => void; size?: number; dark?: boolean }) => (
  <button type="button" onClick={onClick} style={{ width: size, height: size }} className={`flex shrink-0 items-center justify-center rounded-full ${on ? "bg-ink" : dark ? "bg-[#F7F7F2]" : "border border-strong bg-card"}`}>
    {on ? <Pause size={size * 0.42} weight="fill" className="text-[#B8E0C6]" /> : <Play size={size * 0.4} weight="fill" className="text-ink" />}
  </button>
);

export function VoiceStep({ id, m, setM, plan, next }: { id: string; m: MakeFile; setM: (x: MakeFile) => void; plan: Plan | null; next: () => void }) {
  const [voices, setVoices] = useState<Voice[] | null>(null);
  const [plans, setPlans] = useState<Plans | null>(null);
  const [pick, setPick] = useState<string>(m.voice?.id ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [e, setE] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const p = usePlayer();
  useEffect(() => {
    api<{ voices: Voice[] }>("/api/make/voices").then((x) => { setVoices(x.voices); setPick((c) => c || x.voices[0]?.id || ""); }).catch((x) => { setVoices([]); setE(err(x)); });
    api<Plans>("/api/make/plans").then(setPlans).catch(() => setPlans({ elevenlabs: null }));
  }, []);
  const lines = linesOf(m.script?.beats);
  const hook = lines.filter((l) => l.beat === lines[0]?.beat).map((l) => l.says).join(" ");
  const whole = lines.map((l) => l.says).join(" ").length;
  const v = voices?.find((x) => x.id === pick) ?? null;
  const name = shortVoice(v?.name ?? m.voice?.name);
  const tried = m.tries?.[pick];
  const heard = !!m.heard?.[pick];
  const fits = !!plan?.voiceFits && m.voice?.id === pick;
  const canWhole = heard;
  const el = plans?.elevenlabs;
  const left = el?.limit != null && el.used != null ? el.limit - el.used : null;
  const sample = (x: Voice) => { if (!x.preview) return; setPick(x.id); p.play(x.preview, () => { if (!m.samples) api<MakeFile>(`/api/make/${id}/heard`, { method: "PUT", body: { kind: "sample" } }).then(setM).catch(() => undefined); }); };
  const heardHook = () => api<MakeFile>(`/api/make/${id}/heard`, { method: "PUT", body: { voiceId: pick, kind: "hook" } }).then(setM).catch(() => undefined);
  const tryHook = async () => {
    setE(null); setBusy("hook");
    try { const x = await api<MakeFile>(`/api/make/${id}/voice/hook`, { method: "POST", body: { voiceId: pick, name: v?.name ?? null } }); setM(x); const f = x.tries?.[pick]?.file; if (f) p.play(media(f), heardHook); } catch (x) { setE(err(x)); } finally { setBusy(null); }
  };
  const readAll = async () => {
    setE(null); setBusy("whole");
    try { setM(await api<MakeFile>(`/api/make/${id}/voice`, { method: "POST", body: { voiceId: pick, name: v?.name ?? null } })); } catch (x) { setE(err(x)); } finally { setBusy(null); }
  };
  const shown = all ? voices ?? [] : (voices ?? []).slice(0, 9);
  const hookSrc = tried ? media(tried.file) : null;
  const playingHook = !!hookSrc && p.src === hookSrc;
  const steps = [
    { done: !!m.samples, now: !m.samples, title: "Listen to samples", right: <span className="text-[12px] font-semibold text-greenink">Free</span>, sub: "ElevenLabs' own samples of each voice." },
    { done: !!tried, now: !!m.samples && !tried, title: "Try it on your hook", right: <span className="font-mono text-[12px]">{hook.length} chars</span>, sub: `Only your hook, in ${name || "the voice you pick"}.` },
    { done: fits, now: canWhole && !fits, locked: !canWhole, title: "Read the whole script", right: <span className="font-mono text-[12px]">{whole.toLocaleString("en-US")} chars</span>, sub: canWhole ? `Every line, in ${name || "this voice"}.` : "Opens once you've heard the hook in this voice." },
  ];
  return (
    <div className="mt-6">
      <div className="flex h-[640px] overflow-hidden rounded-[20px] border border-line bg-card">
        <div className="flex min-h-0 w-[290px] shrink-0 flex-col border-r border-line">
          <div className="flex items-center justify-between px-4 py-3.5"><span className="text-[14px] font-bold">Your ElevenLabs voices</span>{voices && voices.length > 9 && <button type="button" onClick={() => setAll(!all)} className="text-[12px] font-medium text-muted hover:text-ink">{all ? "Fewer" : `All ${voices.length}`}</button>}</div>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-2 pb-2">
            {!voices && <div className="flex items-center gap-2 px-2 py-3 text-[13px] text-muted"><Spin /> Reading your voices</div>}
            {shown.map((x) => {
              const sel = x.id === pick;
              const playing = p.on && p.src === x.preview;
              return (
                <div key={x.id} onClick={() => setPick(x.id)} className={`flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-[9px] ${sel ? "border-[1.5px] border-green bg-agar" : "border-[1.5px] border-transparent hover:bg-ground"}`}>
                  <PlayBtn on={playing} onClick={() => sample(x)} />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold">{shortVoice(x.name)}{m.voice?.id === x.id && <span className="ml-1.5 text-[11px] font-medium text-greenink">yours</span>}</div>
                    <div className={`truncate text-[11px] ${playing ? "text-greenink" : "text-faint"}`}>{playing ? "playing sample" : [x.labels.gender, x.labels.accent, x.labels.use_case ?? x.labels.description].filter(Boolean).map((t) => String(t).replace(/_/g, " ")).join(" · ") || x.category}</div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="border-t border-line px-4 py-3 text-[12px] leading-snug text-faint">Samples come from ElevenLabs and cost nothing.</div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center gap-[22px] bg-ink p-10">
          <div className="text-[12px] font-semibold text-[#B8E0C6]">{name || "A voice"} · your hook</div>
          <div className="max-w-[560px] text-[26px] font-semibold leading-[33px] tracking-[-0.02em] text-[#F7F7F2]">"{hook}"</div>
          <div className="flex max-w-[560px] items-center gap-3">
            <PlayBtn on={playingHook && p.on} dark size={40} onClick={() => hookSrc && p.play(hookSrc, heardHook)} />
            <div className="relative h-7 flex-1 overflow-hidden rounded-[6px] bg-[#1F201D]">
              {hookSrc ? <div className="absolute inset-y-0 left-0 bg-[#447D5D]/60" style={{ width: playingHook && p.dur ? `${(p.t / p.dur) * 100}%` : heard ? "100%" : "0%" }} /> : <span className="absolute inset-0 flex items-center px-3 text-[12px] text-faint">Not read yet</span>}
              {hookSrc && <span className="absolute inset-y-0 right-3 flex items-center font-mono text-[11px] text-[#C9C6BC]">{playingHook ? secs(p.t) : heard ? "heard" : "ready"}</span>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={tryHook} disabled={!pick || busy === "hook"} className="flex h-10 items-center gap-2 rounded-[10px] bg-[#B8E0C6] px-4 text-[14px] font-semibold text-ink disabled:opacity-50">
              {busy === "hook" ? <><Spin tone="#0B0C0A" /> Reading the hook</> : <>{tried ? "Read the hook again" : `Try ${name || "it"} on the hook`} · <span className="font-mono">{hook.length}</span> characters</>}
            </button>
          </div>
          <div className="max-w-[560px] text-[12px] leading-snug text-faint">Uses {hook.length} of your ElevenLabs characters. Listen to the samples first; they're free.</div>
          {m.voice && !plan?.voiceFits && (
            <div className="max-w-[560px] rounded-[12px] border border-[#2A2B28] px-4 py-3 text-[13px] leading-snug text-[#C9C6BC]">
              {shortVoice(m.voice.name)} read an older script ({m.voice.chars.toLocaleString("en-US")} characters). Your script changed, so read it again to use it.
              <button type="button" onClick={() => p.play(media(m.voice!.file))} className="ml-2 font-semibold text-[#B8E0C6]">Play the old one</button>
            </div>
          )}
          {fits && m.voice && (
            <div className="flex max-w-[560px] items-center gap-3 rounded-[12px] border border-[#2A2B28] px-4 py-3">
              <PlayBtn on={p.on && p.src === media(m.voice.file)} dark onClick={() => p.play(media(m.voice!.file))} />
              <div className="text-[13px] text-[#F7F7F2]">{shortVoice(m.voice.name)} read the whole script{m.voice.secs ? <> · <span className="font-mono">{secs(m.voice.secs)}</span></> : null}</div>
            </div>
          )}
        </div>

        <div className="flex min-h-0 w-[340px] shrink-0 flex-col overflow-y-auto border-l border-line">
          <div className="px-4 py-3.5 text-[14px] font-bold">What it costs, step by step</div>
          <div className="flex-1 space-y-4 px-4 pb-4">
            {steps.map((s, i) => (
              <div key={s.title} className="flex gap-3">
                <span className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${s.done ? "bg-green text-white" : s.now ? "border-[1.5px] border-ink" : "border-[1.5px] border-strong text-faint"}`}>{s.done ? "✓" : i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2"><span className={`text-[13px] font-semibold ${s.locked ? "text-faint" : ""}`}>{s.title}</span>{s.right}</div>
                  <div className="mt-0.5 text-[12px] leading-snug text-muted">{s.sub}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-3 border-t border-line p-4">
            {el ? (
              <>
                <div className="flex items-center justify-between text-[12px]"><span className="font-semibold">Your ElevenLabs {el.tier ? el.tier.charAt(0).toUpperCase() + el.tier.slice(1) : ""} plan</span>{el.resetAt && <span className="text-faint">resets {new Date(el.resetAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>}</div>
                {el.limit != null && el.used != null && <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-green" style={{ width: `${Math.max(1, Math.min(100, (el.used / el.limit) * 100))}%` }} /></div>}
                {el.limit != null && el.used != null && <div className="text-[12px] text-muted"><span className="font-mono text-ink">{el.used.toLocaleString("en-US")}</span> of <span className="font-mono text-ink">{el.limit.toLocaleString("en-US")}</span> characters used this month</div>}
                {left !== null && whole > left && <Note tone="warn">The whole script is more than you have left this month.</Note>}
              </>
            ) : plans ? <div className="text-[12px] text-faint">Petri couldn't read your ElevenLabs plan.</div> : <div className="flex items-center gap-2 text-[12px] text-muted"><Spin /> Reading your plan</div>}
            {fits ? (
              <Act className="w-full" onClick={next}>Next: the storyboard <ArrowRight size={14} weight="bold" className="text-[#B8E0C6]" /></Act>
            ) : (
              <button type="button" onClick={readAll} disabled={!canWhole || busy === "whole"} className={`flex h-10 w-full items-center justify-center gap-2 rounded-[10px] text-[14px] font-medium ${canWhole ? "bg-ink text-white" : "border border-strong bg-ground text-faint"} disabled:cursor-not-allowed`}>
                {busy === "whole" ? <><Spin tone="#B8E0C6" /> Reading it</> : <>Read the whole script · <span className="font-mono">{whole.toLocaleString("en-US")}</span> characters</>}
              </button>
            )}
            {!fits && <button type="button" onClick={next} className="w-full text-center text-[12px] text-muted hover:text-ink">Skip for now. A rough cut can use this Mac's voice, free.</button>}
          </div>
        </div>
      </div>
      {e && <div className="mt-3"><Note tone="bad">{e}</Note></div>}
    </div>
  );
}

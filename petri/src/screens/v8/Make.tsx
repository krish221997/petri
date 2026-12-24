import { useState } from "react";
import { ArrowRight, ArrowsClockwise, Check, FileCode, FileText, Monitor, PencilSimple, Play, Scissors, UploadSimple, Waveform } from "@phosphor-icons/react";
import { AppLogo, V, k } from "../../components/shell";
import { Frame, OURS, ROWS, SHOTS, THEIRS } from "../v6/Make";
import { BEATS } from "../v7/Scope";
import { Crumbs, Header, q, still } from "./ui";
import { SpaceGate } from "./Status";
import MakeLive from "./MakeLive";
import { u } from "./live";

const LEN = 38;
const TONE = ["#D6D3CA", "#C9C3B3", "#8F8B80", "#447D5D", "#B07A52"];
const ts = (s: number) => `0:${String(Math.floor(s)).padStart(2, "0")}`;
const CAPS = ["Claude just got all your apps.", "Gmail, Slack, Stripe and 600 more", "One CLI · one init · sign in once", "Who paid and never got a thank-you?", "Comment ONE"];
// A steady, speech-like waveform: same bars every render.
const WAVE = Array.from({ length: 150 }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.37) + 0.35 * Math.sin(i * 2.3)) / 1.35);

/** The person's own editor; the review boards keep the drawn storyboard. */
export default function Make() {
  if (still()) return <MakeBoard />;
  return <SpaceGate sec="make">{() => <MakeLive />}</SpaceGate>;
}

function MakeBoard() {
  const v = V("Dg8vemVyLvN")!;
  const [sel, setSel] = useState<number | "voice">(q().get("sel") === "voice" ? "voice" : Number(q().get("sel") ?? 1));
  const [brand, setBrand] = useState(q().has("brand"));
  const credits = SHOTS.reduce((a, s) => a + (s.credits ?? 0), 0);
  const shot = typeof sel === "number" ? SHOTS[sel] : null;
  const at = typeof sel === "number" ? OURS[sel][0] : 0;
  const TW = 1440 - 64 - 170; // timeline track width
  const x = (t: number) => (t / LEN) * TW;

  return (
    <div className="flex h-screen min-h-[900px] flex-col bg-ground">
      <Header sec="make" />
      <div className="flex h-[60px] shrink-0 items-center gap-4 border-b border-line bg-white px-8">
        <Crumbs items={[["Make yours", u("/make")], ["Claude just got all your apps"]]} />
        <span className="flex items-center gap-2 rounded-full bg-ground2 py-1 pl-1 pr-3 text-12 text-muted">
          <img src={v.poster} alt="" className="h-5 w-5 rounded-full object-cover" /> {`From @${v.handle}’s ${k(v.views)} reel, same five beats`}
        </span>
        <span className="ml-auto flex items-center gap-2">
          <button type="button" onClick={() => setBrand((b) => !b)} className={`flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-13 font-medium ${brand ? "border-ink bg-ground2" : "border-line bg-white"}`}><UploadSimple size={14} /> Brand kit <span className="font-normal text-muted">optional</span></button>
          <span className="tnum px-2 text-13 text-muted">{credits} credits · 575 voice characters</span>
          <span className="flex h-9 items-center gap-1.5 rounded-[10px] bg-green px-4 text-13 font-medium text-white">Make 3 shots <ArrowRight size={13} weight="bold" /></span>
        </span>
      </div>

      <div className="relative grid min-h-0 flex-1 grid-cols-[360px_minmax(0,1fr)_380px]">
        {/* script */}
        <div className="flex flex-col overflow-auto border-r border-line bg-white">
          <div className="flex items-center justify-between px-5 pb-2 pt-4">
            <span className="label text-faint">Script · 111 words · 38s</span>
            <span className="flex items-center gap-1 text-12 text-muted"><ArrowsClockwise size={12} /> Rewrite</span>
          </div>
          {ROWS.map((r, i) => (
            <button key={i} type="button" onClick={() => setSel(i)} className={`mx-3 mb-1.5 rounded-[12px] p-3 text-left ${sel === i ? "bg-ground shadow-[0_0_0_1.5px_#0B0C0A]" : "hover:bg-ground"}`}>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: TONE[i] }} />
                <span className="text-13 font-semibold">{BEATS[i].name}</span>
                <span className="tnum ml-auto font-mono text-[11.5px] text-muted">{ts(OURS[i][0])}–{ts(OURS[i][1])}</span>
              </div>
              <div className="mt-1.5 line-clamp-2 text-12 leading-[17px] text-faint">They said: “{r.theirs}”</div>
              <div className={`mt-1 text-[14px] leading-5 ${sel === i ? "line-clamp-4" : "line-clamp-2"}`}>“{r.ours}”</div>
            </button>
          ))}
        </div>

        {/* preview */}
        <div className="relative flex flex-col items-center justify-center bg-[#E9E7E0]">
          <div className="relative overflow-hidden rounded-[22px] bg-black shadow-[0_30px_60px_-30px_rgba(11,12,10,.6)]">
            <Frame i={typeof sel === "number" ? sel : 0} w={208} />
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-full bg-white px-4 py-2 text-13 shadow-[0_0_0_1px_#E6E4DE]">
            <Play size={14} weight="fill" />
            <span className="tnum font-mono">{ts(at)} / 0:38</span>
            <span className="h-4 w-px bg-line" />
            <span className="text-muted">Storyboard until the shots are made</span>
          </div>
        </div>

        {/* inspector */}
        <div className="flex flex-col overflow-auto border-l border-line bg-white p-5">
          {shot ? (
            <>
              <div className="flex items-center gap-2 text-12 text-muted">
                <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: TONE[shot.i] }} /> Shot {shot.i + 1} of 5 · {BEATS[shot.i].name} · {shot.time.replace(" to ", "–")}
              </div>
              <div className="mt-1.5 text-[18px] font-semibold leading-6">{shot.title}</div>
              <div className="mt-3 flex items-center gap-2.5 rounded-[12px] border border-line p-3">
                {shot.by === "higgsfield" ? <AppLogo k="higgsfield" size={22} /> : <Monitor size={22} />}
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-medium">{shot.by === "higgsfield" ? "Higgsfield" : "You record this one"}</div>
                  <div className="text-12 leading-4 text-muted">{shot.settings}</div>
                </div>
                {shot.credits && <span className="tnum shrink-0 rounded-full bg-ground2 px-2 py-0.5 text-12 font-medium">{shot.credits} credits</span>}
              </div>
              <div className="label mt-4 text-faint">{shot.by === "higgsfield" ? "Prompt" : "What to record"}</div>
              <div className="mt-2 rounded-[12px] bg-ground p-3.5 font-mono text-[12.5px] leading-[19px] text-ink">{shot.prompt.join(" ")}</div>
              <div className="label mt-4 text-faint">Why it’s made this way</div>
              <div className="mt-2 flex flex-col gap-1.5">
                {shot.marks.map((m) => <div key={m} className="flex gap-2 text-13 leading-[18px]"><Check size={13} className="mt-0.5 shrink-0 text-green" />{m}</div>)}
              </div>
              <div className="mt-auto flex gap-2 pt-4">
                <span className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-line text-13 font-medium"><PencilSimple size={13} /> Edit prompt</span>
                <span className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-line text-13 font-medium"><ArrowsClockwise size={13} /> Another take</span>
              </div>
            </>
          ) : (
            <>
              <div className="text-12 text-muted">Voice · whole reel</div>
              <div className="mt-1.5 text-[18px] font-semibold leading-6">Your voice, at the pace of the original</div>
              <div className="mt-3 flex items-center gap-2.5 rounded-[12px] border border-line p-3">
                <AppLogo k="elevenlabs" size={22} />
                <div className="flex-1"><div className="text-[14px] font-medium">ElevenLabs</div><div className="text-12 text-muted">Eleven v3 · reads the tags in brackets</div></div>
              </div>
              <div className="mt-3 rounded-[12px] bg-ground p-3.5 font-mono text-[12.5px] leading-[19px]">
                <span className="text-green">[excited]</span> Claude just got all your apps. <span className="text-green">[pause]</span> You can now connect Claude to Gmail, Slack, Stripe and 600 more… <span className="text-green">[faster]</span> Here’s the setup in 30 seconds.
              </div>
              <div className="mt-3 flex flex-col">
                {[["Voice", "Maya, your cloned voice"], ["Stability", "0.40, livelier"], ["Speed", "1.1, about 2.9 words a second"], ["Length", "111 words, about 38s"], ["Pace from", "The original, 0:00 to 0:33"]].map(([a, b]) => (
                  <div key={a} className="flex justify-between border-b border-line py-2 text-13"><span className="text-muted">{a}</span><span>{b}</span></div>
                ))}
              </div>
            </>
          )}
        </div>

        {brand && (
          <div className="petri-rise absolute right-[392px] top-3 z-20 w-[340px] rounded-[16px] border border-line bg-white p-4" style={{ boxShadow: "0 30px 60px -24px rgba(11,12,10,.4)" }}>
            <div className="flex items-center justify-between"><span className="text-[15px] font-semibold">Brand kit</span><span className="text-12 text-muted">Optional</span></div>
            <div className="mt-3 rounded-[12px] border border-dashed border-strong px-4 py-4 text-center">
              <UploadSimple size={18} className="mx-auto text-muted" />
              <div className="mt-1.5 text-13 font-medium">Drop DESIGN.md, a design skill, CSS or a Tailwind config</div>
              <div className="mt-0.5 text-12 text-muted">Your colours, fonts and words go into every prompt and caption</div>
            </div>
            <div className="mt-3 flex flex-col gap-1.5">
              {[[<FileText size={13} />, "DESIGN.md", "voice and rules"], [<FileCode size={13} />, "globals.css", "300 tokens"], [<FileCode size={13} />, "tailwind.config.ts", "radii, fonts"]].map(([ic, f, d]) => (
                <div key={f as string} className="flex items-center gap-2 rounded-[9px] bg-ground px-3 py-2 text-13">{ic}<span>{f}</span><span className="text-muted">{d}</span><Check size={12} weight="bold" className="ml-auto text-green" /></div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              {["#0B0C0A", "#F7F7F2", "#447D5D", "#57564F", "#E6E4DE"].map((c) => <span key={c} className="h-5 w-5 rounded-full ring-1 ring-line" style={{ background: c }} />)}
              <span className="ml-1.5 text-12 text-muted">Inter · DM Mono</span>
            </div>
          </div>
        )}
      </div>

      {/* timeline */}
      <div className="shrink-0 border-t border-line bg-white px-8 pb-4 pt-2">
        <div className="flex items-center gap-3 pb-1 text-12 text-muted">
          <Scissors size={13} /> Timeline
          <span className="ml-auto">Their timing kept: each beat runs about as long as in the original</span>
        </div>
        <div className="relative" style={{ paddingLeft: 170 }}>
          <div className="relative h-6 border-b border-line">
            {Array.from({ length: LEN / 2 + 1 }, (_, i) => i * 2).map((t) => (
              <span key={t} className="absolute bottom-0" style={{ left: x(t) }}>
                <span className={`block w-px bg-strong ${t % 10 === 0 ? "h-3" : "h-1.5"}`} />
                {t % 10 === 0 && <span className="tnum absolute -top-[2px] left-1 font-mono text-[10.5px] text-muted">{ts(t)}</span>}
              </span>
            ))}
          </div>
          {[
            ["Original", "ref"],
            ["Video", "video"],
            ["Voice", "voice"],
            ["Captions", "caps"],
          ].map(([label, kind]) => (
            <div key={kind} className="relative mt-1.5" style={{ height: kind === "video" ? 62 : kind === "ref" ? 22 : 34 }}>
              <span className="absolute top-1/2 flex -translate-y-1/2 items-center gap-1.5 text-12 font-medium text-muted" style={{ left: -170 }}>
                {kind === "voice" ? <AppLogo k="elevenlabs" size={13} /> : kind === "video" ? <AppLogo k="higgsfield" size={13} /> : kind === "ref" ? <img src={v.poster} alt="" className="h-3.5 w-3.5 rounded-full object-cover" /> : <span className="font-mono text-[11px]">Aa</span>}
                {label}
              </span>
              {kind === "ref" &&
                OURS.map(([a, b], i) => (
                  <span key={i} className="absolute inset-y-0 flex items-center overflow-hidden rounded-[6px] px-2 text-[11px] text-muted" style={{ left: x(a) + 1, width: x(b) - x(a) - 2, background: "#F1F0EA" }}>
                    <span className="truncate">{BEATS[i].name} · theirs {(THEIRS[i][1] - THEIRS[i][0]).toFixed(1).replace(/\.0$/, "")}s</span>
                  </span>
                ))}
              {kind === "video" &&
                OURS.map(([a, b], i) => (
                  <button key={i} type="button" onClick={() => setSel(i)} className="absolute inset-y-0 overflow-hidden rounded-[8px] bg-ink" style={{ left: x(a) + 1, width: x(b) - x(a) - 2, boxShadow: sel === i ? "0 0 0 2px #0B0C0A, 0 0 0 4px #F7F7F2" : undefined, borderTop: `3px solid ${TONE[i]}` }}>
                    <span className="absolute inset-0 flex gap-[2px] opacity-90">
                      {Array.from({ length: Math.max(1, Math.round((x(b) - x(a)) / 34)) }, (_, j) => (
                        <span key={j} className="h-full w-[33px] shrink-0 overflow-hidden"><Frame i={i} w={33} /></span>
                      ))}
                    </span>
                    <span className="absolute left-1.5 top-1 flex items-center gap-1 rounded-[4px] bg-black/60 px-1 text-[10px] font-medium text-white">{SHOTS[i].by === "higgsfield" ? "AI" : <Monitor size={10} />} {SHOTS[i].by === "higgsfield" ? "" : "You"}</span>
                  </button>
                ))}
              {kind === "voice" && (
                <button type="button" onClick={() => setSel("voice")} className="absolute inset-y-0 flex items-center gap-[2px] overflow-hidden rounded-[8px] px-1.5" style={{ left: 1, width: x(37.4), background: sel === "voice" ? "#DCEAE1" : "#EEF4F0", boxShadow: sel === "voice" ? "0 0 0 2px #447D5D" : undefined }}>
                  {WAVE.map((h, i) => <span key={i} className="min-w-[2px] flex-1 rounded-full" style={{ height: `${h * 80}%`, background: "#447D5D", opacity: 0.75 }} />)}
                </button>
              )}
              {kind === "caps" &&
                OURS.map(([a, b], i) => (
                  <span key={i} className="absolute inset-y-[3px] flex items-center overflow-hidden rounded-[6px] border border-line bg-white px-2 text-[11.5px] font-medium" style={{ left: x(a) + 1, width: x(b) - x(a) - 2 }}>
                    <span className="truncate">{CAPS[i]}</span>
                  </span>
                ))}
            </div>
          ))}
          <span className="pointer-events-none absolute bottom-0 top-0 w-[2px] bg-[#B07A52]" style={{ left: 170 + x(at) }}>
            <span className="absolute -left-[5px] -top-0.5 h-3 w-3 rounded-full bg-[#B07A52]" />
          </span>
        </div>
      </div>
      {false && Waveform}
    </div>
  );
}

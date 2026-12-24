import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, BookmarkSimple, EnvelopeSimple, Pause, Play, SpeakerSimpleSlash, SpeakerSimpleHigh } from "@phosphor-icons/react";
import { AppLogo, F, FORMAT_NAME, HERO, V, date, k, n } from "../../components/shell";
import { BenchBar, Crumbs, Tape, param, still } from "./ui";

export const BEATS = [
  { t: [0, 1.8], name: "Claim", tone: "#F7F7F2", ink: "#0B0C0A" },
  { t: [1.8, 8.2], name: "Promise", tone: "#C9C3B3", ink: "#0B0C0A" },
  { t: [8.3, 33], name: "Steps", tone: "#8F8B80", ink: "#F7F7F2" },
  { t: [33.1, 53.9], name: "The trick", tone: "#447D5D", ink: "#F7F7F2" },
  { t: [54.1, 62], name: "Ask", tone: "#B07A52", ink: "#F7F7F2" },
];
export const LINES: [number, string, number][] = [
  [0, "Claude just killed YouTube.", 0],
  [1.8, "So you can now connect Claude to YouTube and it runs your entire channel for you.", 1],
  [5.5, "So here's exactly how to set it up in the next 30 seconds.", 1],
  [8.4, "First, you want to go over to Claude, choose code, then paste in this link and say install this skill.", 2],
  [13.6, "This is going to give Claude 12 YouTube skills and every single one does a different job.", 2],
  [18.1, "So now just ask it for a video and it writes the entire script, gives you 10 titles using 30 proven formulas, and even makes three thumbnails to test.", 2],
  [33.2, "And now, here's the trick.", 3],
  [34.4, "You want to go to customize, then connectors and connect to Google Chrome.", 3],
  [45.3, "Claude then goes through every video on your channel, finds the exact moment viewers click away and fixes it in your next script…", 3],
  [54.1, "So if you want the full guide on exactly how to set this up, just follow me and drop tube in the comments.", 4],
];
const ts = (s: number) => `0:${String(Math.floor(s)).padStart(2, "0")}`;
const LEN = 62;

/** The reel at the centre of the eyepiece; its own timeline runs round it like a dial. */
function Eyepiece({ size, at, setAt, playing, toggle, muted, toggleMute, vid }: { size: number; at: number; setAt: (t: number) => void; playing: boolean; toggle: () => void; muted: boolean; toggleMute: () => void; vid: React.RefObject<HTMLVideoElement> }) {
  const v = V(HERO);
  const c = size / 2;
  const R = size * 0.415;
  const pt = (t: number, r = R) => {
    const a = (t / LEN) * Math.PI * 2 - Math.PI / 2;
    return [c + r * Math.cos(a), c + r * Math.sin(a)] as const;
  };
  const arc = (t0: number, t1: number, r = R) => {
    const [x0, y0] = pt(t0, r), [x1, y1] = pt(t1, r);
    return `M ${x0} ${y0} A ${r} ${r} 0 ${t1 - t0 > LEN / 2 ? 1 : 0} 1 ${x1} ${y1}`;
  };
  const cardW = size * 0.36;
  const beat = BEATS.findIndex((b) => at >= b.t[0] && at < b.t[1] + 0.2);
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(closest-side, #242522 0%, #1A1B18 70%, #121311 100%)", boxShadow: "0 50px 120px -30px rgba(0,0,0,.9), inset 0 0 0 1px rgba(247,247,242,.08)" }} />
      <div className="absolute rounded-full" style={{ inset: size * 0.06, background: "radial-gradient(closest-side, rgba(247,247,242,.07), rgba(247,247,242,0))", boxShadow: "inset 0 0 0 1px rgba(247,247,242,.06)" }} />
      <svg className="absolute inset-0" width={size} height={size}>
        {Array.from({ length: LEN + 1 }).map((_, i) => {
          const [x0, y0] = pt(i, R + 18), [x1, y1] = pt(i, R + (i % 10 === 0 ? 30 : 24));
          return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke="rgba(247,247,242,.28)" strokeWidth={i % 10 === 0 ? 1.5 : 1} />;
        })}
        {[0, 10, 20, 30, 40, 50].map((t) => {
          const [x, y] = pt(t, R + 44);
          return <text key={t} x={x} y={y + 4} textAnchor="middle" fontFamily="DM Mono" fontSize="11" fill="rgba(247,247,242,.45)">{ts(t)}</text>;
        })}
        <circle cx={c} cy={c} r={R} fill="none" stroke="rgba(247,247,242,.08)" strokeWidth={16} />
        {BEATS.map((b, i) => (
          <path key={b.name} d={arc(b.t[0] + 0.25, b.t[1] - 0.25)} fill="none" stroke={b.tone} strokeWidth={i === beat ? 18 : 12} strokeLinecap="round" opacity={beat === -1 || i === beat ? 1 : 0.5} style={{ cursor: "pointer", transition: "all .3s" }} onClick={() => setAt(b.t[0])} />
        ))}
        {(() => { const [x, y] = pt(at); return <circle cx={x} cy={y} r={9} fill="#F7F7F2" stroke="#0B0C0A" strokeWidth={3} />; })()}
      </svg>
      {BEATS.map((b, i) => {
        const mid = (b.t[0] + b.t[1]) / 2;
        const [x, y] = pt(b.name === "Claim" ? 0.9 : mid, R);
        return (
          <span key={b.name} onClick={() => setAt(b.t[0])} className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer whitespace-nowrap rounded-full px-2.5 py-[3px] text-[12px] font-semibold" style={{ left: x, top: y, background: b.tone, color: b.ink, boxShadow: i === beat ? "0 0 0 3px #0B0C0A, 0 0 0 5px " + b.tone : "0 0 0 3px #1A1B18", transition: "box-shadow .3s" }}>
            {b.name}
          </span>
        );
      })}
      <div className="absolute overflow-hidden rounded-[16px] bg-black" style={{ width: cardW, height: (cardW * 16) / 9, left: c - cardW / 2, top: c - (cardW * 16) / 18, boxShadow: "0 30px 60px -20px rgba(0,0,0,.9), 0 0 0 1px rgba(247,247,242,.12)" }}>
        {v.video ? (
          <video ref={vid} src={v.video} poster={v.poster} muted={muted} playsInline loop className="h-full w-full object-cover" />
        ) : (
          <img src={v.poster} alt="" className="h-full w-full object-cover" />
        )}
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 p-2.5" style={{ background: "linear-gradient(to top, rgba(0,0,0,.7), rgba(0,0,0,0))" }}>
          <button type="button" onClick={toggle} className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F7F2] text-[#0B0C0A]">{playing ? <Pause size={13} weight="fill" /> : <Play size={13} weight="fill" />}</button>
          <span className="tnum font-mono text-[12px] text-white">{ts(at)} / 1:02</span>
          <button type="button" onClick={toggleMute} className="ml-auto text-white">{muted ? <SpeakerSimpleSlash size={16} /> : <SpeakerSimpleHigh size={16} />}</button>
        </div>
      </div>
    </div>
  );
}

export function Scope() {
  const nav = useNavigate();
  const v = V(param("id") && F.videos.some((x) => x.id === param("id")) ? param("id")! : HERO);
  const hero = V(HERO);
  const vid = useRef<HTMLVideoElement>(null);
  const [at, setAtS] = useState(still() ? 36 : 0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    const el = vid.current;
    if (!el || still()) return;
    const on = () => setAtS(el.currentTime % LEN);
    el.addEventListener("timeupdate", on);
    el.play().then(() => setPlaying(true)).catch(() => {});
    return () => el.removeEventListener("timeupdate", on);
  }, []);
  const setAt = (t: number) => { setAtS(t); if (vid.current) vid.current.currentTime = t; };
  const toggle = () => { const el = vid.current; if (!el) return; if (el.paused) { el.play(); setPlaying(true); } else { el.pause(); setPlaying(false); } };
  const fam = ["DerFZ3CuwUH", "De7V3pbTWX6", HERO].map(V);
  const sp = F.space;
  const reasons: [string, string, string][] = [
    ["A big claim in 1.8 seconds", "Two famous names and one bold verb, before anyone can scroll.", `The same opener got @ai.zygis ${k(fam[0].views)} in October.`],
    ["A promise with a clock", "“Set it up in the next 30 seconds.” You know the payoff and how long it takes.", "Said at 0:05, before the first step."],
    ["A number every 5 seconds", "12 skills, 10 titles, 30 formulas, 3 thumbnails. Specific numbers read as proof.", "5 numbers between 0:08 and 0:33."],
    ["The best part held back", "At 0:33 he connects Chrome, and Claude finds the second viewers leave.", `${Math.round(hero.secs!)} seconds long, ${Math.round(hero.secs!) - sp.medianSecs} more than the middle reel here. People stay for the trick.`],
    ["A one-word ask", "“Drop TUBE in the comments.” The easiest thing a viewer can do, and he sends the guide back.", `${n(hero.comments!)} comments, ${hero.cpk} per 1,000 views. The middle reel gets ${sp.medianCpk}.`],
  ];
  const beat = BEATS.findIndex((b) => at >= b.t[0] && at < b.t[1] + 0.2);
  return (
    <div className="bench min-h-screen pb-16">
      <BenchBar sec="viral" />
      <div className="mx-auto max-w-[1360px] px-10 pt-2">
        <Crumbs items={[["What's viral", "/v7/viral"], ["The plate", "/v7"], ["Claude just killed YouTube"]]} />
      </div>
      <main className="mx-auto grid max-w-[1360px] grid-cols-[640px_minmax(0,1fr)] gap-12 px-10 pt-6">
        <div className="sticky top-6 self-start">
          <Eyepiece size={640} at={at} setAt={setAt} playing={playing} toggle={toggle} muted={muted} toggleMute={() => setMuted((m) => !m)} vid={vid} />
          <div className="absolute left-0 top-2"><Tape rotate={-4}>Specimen · @{v.handle} · {date(v.posted)}</Tape></div>
          <div className="absolute bottom-6 right-0 rounded-[12px] bg-[#F7F7F2] px-3.5 py-2.5 text-[#0B0C0A]" style={{ transform: "rotate(3deg)", boxShadow: "0 10px 30px -10px rgba(0,0,0,.7)" }}>
            <div className="tnum text-[28px] font-semibold leading-8 tracking-[-0.03em]">{hero.over}×</div>
            <div className="text-12 text-[#57564F]">his usual views</div>
          </div>
        </div>

        <div className="min-w-0 text-[#F7F7F2]">
          <div className="flex items-center gap-2 text-[13px] text-[#F7F7F2]/60">
            <AppLogo k="instagramW" size={14} /> @pedrambuilds · posted {date(hero.posted)} · {Math.round(hero.secs!)} seconds · {FORMAT_NAME[hero.format]}
          </div>
          <h1 className="mt-3 text-[44px] font-semibold leading-[48px] tracking-[-0.035em]" style={{ textWrap: "balance" as never }}>Why “Claude just killed YouTube” went viral</h1>
          <div className="mt-6 grid grid-cols-4 gap-px overflow-hidden rounded-[14px] bg-[#F7F7F2]/10">
            {[
              [k(hero.views), "views"],
              [`${hero.over}×`, `his usual ${k(hero.usual!)}`],
              [k(hero.perDay), "views a day"],
              [`${hero.cpk}`, "comments per 1K"],
            ].map(([a, b]) => (
              <div key={b} className="bg-[#0B0C0A]/60 px-4 py-3">
                <div className="tnum text-[22px] font-semibold tracking-[-0.02em]">{a}</div>
                <div className="text-12 text-[#F7F7F2]/50">{b}</div>
              </div>
            ))}
          </div>

          <div className="label mt-9 text-[#F7F7F2]/45">Why it worked, beat by beat</div>
          <div className="mt-3 flex flex-col">
            {reasons.map(([t, d, e], i) => (
              <button key={t} type="button" onClick={() => setAt(BEATS[i].t[0])} className="flex gap-4 border-t border-[#F7F7F2]/10 py-4 text-left transition-opacity" style={{ opacity: beat === -1 || beat === i ? 1 : 0.55 }}>
                <span className="tnum mt-1 w-10 shrink-0 font-mono text-[12px] text-[#F7F7F2]/45">{ts(BEATS[i].t[0])}</span>
                <span className="mt-[7px] h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: BEATS[i].tone }} />
                <span className="min-w-0">
                  <span className="block text-[17px] font-semibold leading-6">{t}</span>
                  <span className="mt-1 block text-[15px] leading-[23px] text-[#F7F7F2]/65">{d}</span>
                  <span className="mt-1.5 block text-[13px] text-[#F7F7F2]/90">{e}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="mt-8 rounded-[20px] bg-[#F7F7F2] p-5 text-[#0B0C0A]">
            <div className="flex items-baseline justify-between">
              <div className="text-[15px] font-semibold">Same idea, three separate reels</div>
              <div className="text-12 text-[#57564F]">{k(fam.reduce((a, x) => a + x.views, 0))} views between them</div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {fam.map((f) => (
                <div key={f.id} className="flex gap-3">
                  <img src={f.poster} alt="" className="h-[72px] w-[40px] shrink-0 rounded-[8px] object-cover" />
                  <div className="min-w-0">
                    <div className="text-13 font-medium leading-[17px]">{f.hook.replace(/[“”"]/g, "").slice(0, 34)}</div>
                    <div className="tnum mt-1 text-12 text-[#57564F]">@{f.handle}</div>
                    <div className="tnum text-12 font-semibold">{k(f.views)} · {f.over}×</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-[#E6E4DE] pt-3 text-[14px]">None of the 55 reels we checked used it to sell a product like yours.</div>
          </div>

          <div className="label mt-9 text-[#F7F7F2]/45">What he says</div>
          <div className="mt-3 flex flex-col">
            {LINES.map(([t, line, b]) => (
              <button key={t} type="button" onClick={() => setAt(t)} className="flex gap-4 py-2 text-left">
                <span className="tnum w-10 shrink-0 font-mono text-[12px] leading-[23px] text-[#F7F7F2]/45">{ts(t)}</span>
                <span className="mt-[8px] h-2 w-2 shrink-0 rounded-full" style={{ background: BEATS[b].tone }} />
                <span className={`text-[15px] leading-[23px] ${b === beat ? "text-[#F7F7F2]" : "text-[#F7F7F2]/55"} ${b === 0 ? "font-semibold" : ""}`}>{line}</span>
              </button>
            ))}
          </div>

          <div className="sticky bottom-4 mt-8 flex gap-2 rounded-[16px] bg-[#1B1C19]/90 p-2 ring-1 ring-[#F7F7F2]/10 backdrop-blur">
            <button type="button" onClick={() => nav("/v7/make")} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#447D5D] text-[15px] font-medium text-white">Make our version <ArrowRight size={15} weight="bold" /></button>
            <button type="button" onClick={() => nav("/v7/creators")} className="flex h-12 items-center gap-2 rounded-[12px] px-4 text-[15px] text-[#F7F7F2] ring-1 ring-[#F7F7F2]/20"><EnvelopeSimple size={16} /> Ask Pedram for one</button>
            <button type="button" className="flex h-12 w-12 items-center justify-center rounded-[12px] text-[#F7F7F2] ring-1 ring-[#F7F7F2]/20" aria-label="Save"><BookmarkSimple size={17} /></button>
          </div>
        </div>
      </main>
    </div>
  );
}

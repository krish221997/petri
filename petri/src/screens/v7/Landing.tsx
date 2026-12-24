import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ArrowCounterClockwise, Pause, Play, SquaresFour } from "@phosphor-icons/react";
import { AppLogo, F, FORMAT_NAME, HERO, Logo, k, type FVideo } from "../../components/shell";
import { PLACED, Plate, WINDOW, dayLabel, useTimelapse, type Placed } from "./plate";

const q = () => new URLSearchParams(location.search);
export const useWide = () => {
  const [w, setW] = useState(() => window.innerWidth);
  useEffect(() => {
    const f = () => setW(window.innerWidth);
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);
  return w;
};

/** The one card a colony opens into: the reel itself, playing, and the numbers that made it a breakout. */
export function Specimen({ v, onOpen, style, compact = false }: { v: FVideo; onOpen?: () => void; style?: React.CSSProperties; compact?: boolean }) {
  const w = compact ? 150 : 196;
  return (
    <div className="petri-rise flex gap-4 rounded-[20px] bg-[#F7F7F2] p-3 text-[#0B0C0A]" style={{ boxShadow: "0 30px 80px -20px rgba(0,0,0,.75), 0 0 0 1px rgba(11,12,10,.08)", ...style }}>
      <div className="relative shrink-0 overflow-hidden rounded-[14px] bg-[#0B0C0A]" style={{ width: w, height: Math.round((w * 16) / 9) }}>
        {v.video ? (
          <video src={v.video} poster={v.poster} muted autoPlay loop playsInline className="h-full w-full object-cover" />
        ) : (
          <img src={v.poster} alt="" className="h-full w-full object-cover" />
        )}
        <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/55 px-2 py-[3px] text-[11px] font-medium text-white backdrop-blur">
          <AppLogo k={`${v.platform}W`} size={11} /> Playing, sound off
        </span>
      </div>
      <div className="flex w-[232px] flex-col py-1 pr-1">
        <div className="flex items-center gap-2 text-[13px] text-[#57564F]">
          <AppLogo k={v.platform} size={14} />@{v.handle}
        </div>
        <div className="mt-3 text-[19px] font-semibold leading-[25px] tracking-[-0.01em]">“{v.hook.replace(/[“”"]/g, "")}”</div>
        <div className="mt-4 grid grid-cols-2 gap-y-3 border-t border-[#E6E4DE] pt-3">
          <div>
            <div className="tnum text-[22px] font-semibold leading-7 tracking-[-0.02em]">{k(v.views)}</div>
            <div className="text-12 text-[#57564F]">views</div>
          </div>
          <div>
            <div className="tnum text-[22px] font-semibold leading-7 tracking-[-0.02em]">{v.over ? `${v.over}×` : "New"}</div>
            <div className="text-12 text-[#57564F]">{v.over ? "their usual" : "no usual yet"}</div>
          </div>
          <div className="col-span-2 text-12 text-[#57564F]">
            {Math.round(v.days) < 1 ? "Posted today" : `Posted ${Math.round(v.days)} days ago`} · {FORMAT_NAME[v.format]}
          </div>
        </div>
        {(() => {
          const kin = F.videos.filter((x) => x.format === v.format && x.id !== v.id).sort((a, b) => b.views - a.views).slice(0, 3);
          return kin.length ? (
            <div className="mt-4 flex items-center gap-2.5">
              <div className="flex">
                {kin.map((x, i) => <img key={x.id} src={x.poster} alt="" className="h-7 w-7 rounded-full object-cover ring-2 ring-[#F7F7F2]" style={{ marginLeft: i ? -8 : 0 }} />)}
              </div>
              <div className="text-12 leading-4 text-[#57564F]">{kin.length} more like it on the plate, {k(kin.reduce((a, x) => a + x.views, 0))} views</div>
            </div>
          ) : null;
        })()}
        <div className="flex-1" />
        <button type="button" onClick={onOpen} className="mt-4 flex h-10 items-center justify-center gap-2 rounded-[10px] bg-[#0B0C0A] text-[14px] font-medium text-[#F7F7F2]">
          See why it worked <ArrowRight size={14} weight="bold" />
        </button>
      </div>
    </div>
  );
}

function Key() {
  const row = "flex items-center gap-3 text-[13px] text-[#F7F7F2]/70";
  return (
    <div className="flex flex-col gap-2.5">
      <div className={row}>
        <span className="flex w-7 items-end justify-center gap-[3px]">
          <i className="block h-[7px] w-[7px] rounded-full bg-[#F7F7F2]/70" />
          <i className="block h-[15px] w-[15px] rounded-full bg-[#F7F7F2]/70" />
        </span>
        Bigger circle, more views
      </div>
      <div className={row}>
        <span className="relative flex h-[18px] w-7 items-center justify-center">
          <i className="absolute h-[18px] w-[18px] rounded-full border border-dashed border-[#F7F7F2]/50" />
          <i className="block h-[6px] w-[6px] rounded-full bg-[#F7F7F2]/80" />
        </span>
        The middle is this week. Older reels sit further out.
      </div>
      <div className={row}>
        <span className="relative flex h-[18px] w-7 items-center justify-center">
          <i className="absolute h-[18px] w-[18px] rounded-full border border-[#F7F7F2]/50" />
          <i className="absolute h-[18px] w-px bg-[#F7F7F2]/50" />
          <i className="absolute h-px w-[18px] bg-[#F7F7F2]/50" />
        </span>
        Each quarter is one kind of video
      </div>
    </div>
  );
}

export default function Landing() {
  const nav = useNavigate();
  const W = useWide();
  const phone = W < 760;
  const still = q().has("still");
  const tl = useTimelapse(5600, !still && !q().get("t"));
  const t = q().get("t") ? Number(q().get("t")) : tl.t;
  const [hover, setHover] = useState<string | null>(q().get("open") ?? null);
  const [pinned, setPinned] = useState<string | null>(q().get("open") ?? null);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [site, setSite] = useState("");

  const size = phone ? W - 24 : Math.min(window.innerHeight - 64 - 28, 860, Math.round(W * 0.58));
  const open = pinned ?? hover;
  const ov = open ? F.videos.find((v) => v.id === open) : null;
  const op = open ? PLACED.find((p) => p.v.id === open) : null;
  const hero = PLACED.find((p) => p.v.id === HERO)!;
  const s = size / 900;
  const xy = (p: Placed) => ({ x: size / 2 + p.r * s * Math.cos((p.a * Math.PI) / 180), y: size / 2 + p.r * s * Math.sin((p.a * Math.PI) / 180) });

  const pick = (p: Placed) => {
    if (pinned !== p.v.id) return setPinned(p.v.id);
    dive(p);
  };
  const dive = (p: Placed) => {
    const { x, y } = xy(p);
    setZoom({ x, y });
    setTimeout(() => nav(`/v7/video?id=${p.v.id}`), 650);
  };
  const go = () => nav(`/v7/reading${site ? `?site=${encodeURIComponent(site)}` : ""}`);

  const plate = (
    <div
      className="relative"
      style={{ width: size, height: size, transformOrigin: zoom ? `${zoom.x}px ${zoom.y}px` : "50% 50%", transform: zoom ? "scale(7)" : "none", transition: "transform .7s cubic-bezier(.6,0,.2,1), opacity .7s", opacity: zoom ? 0 : 1 }}
      onMouseLeave={() => setHover(null)}
    >
      <Plate size={size} t={t} hover={open} onHover={(id) => !pinned && setHover(id)} onPick={(p) => pick(p)} />
      {t >= WINDOW - 0.2 && !open && !phone && (() => {
        const { x, y } = xy(hero);
        return (
          <div className="petri-rise pointer-events-none absolute z-[80]" style={{ left: x - 64, top: y - (hero.d * s) / 2 - 50 }}>
            <div className="relative whitespace-nowrap rounded-[12px] bg-[#0B0C0A] px-3 py-2 text-[13px] font-medium text-[#F7F7F2]" style={{ boxShadow: "0 10px 30px -8px rgba(0,0,0,.6)" }}>
              Go on, poke one
              <span className="absolute -bottom-[5px] left-[58px] h-2.5 w-2.5 rotate-45 bg-[#0B0C0A]" />
            </div>
          </div>
        );
      })()}
      {ov && op && !phone && (() => {
        const { x, y } = xy(op);
        const cardW = 476, cardH = 380, r = (op.d * s) / 2;
        const below = y + r + 16 + cardH < size + 40;
        const top = below ? y + r + 16 : y - r - 16 - cardH;
        const left = Math.max(-40, Math.min(size - cardW + 20, x - cardW / 2));
        return (
          <div className="absolute z-[90]" style={{ top, left }} onMouseEnter={() => setHover(ov.id)}>
            <Specimen v={ov} onOpen={() => dive(op)} style={{ width: cardW }} />
          </div>
        );
      })()}
    </div>
  );

  const scrubber = (
    <div className="flex items-center gap-3 rounded-full bg-[#F7F7F2]/[.06] py-1.5 pl-1.5 pr-4 ring-1 ring-[#F7F7F2]/10 backdrop-blur" style={{ width: phone ? "100%" : 420 }}>
      <button type="button" onClick={() => (tl.playing ? tl.scrub(tl.t) : tl.replay())} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F7F7F2] text-[#0B0C0A]">
        {tl.playing ? <Pause size={13} weight="fill" /> : t >= WINDOW - 0.2 ? <ArrowCounterClockwise size={14} weight="bold" /> : <Play size={13} weight="fill" />}
      </button>
      <div className="relative h-1 flex-1 rounded-full bg-[#F7F7F2]/15">
        <div className="absolute inset-y-0 left-0 rounded-full bg-[#F7F7F2]" style={{ width: `${(t / WINDOW) * 100}%` }} />
        <input type="range" min={0} max={WINDOW} step={0.5} value={t} onChange={(e) => tl.scrub(Number(e.target.value))} className="absolute inset-0 w-full cursor-pointer opacity-0" aria-label="Day on the plate" />
      </div>
      <span className="tnum w-[104px] shrink-0 text-right font-mono text-[12px] text-[#F7F7F2]/80">{t >= WINDOW - 0.2 ? "Today, 22 Dec" : dayLabel(t)}</span>
    </div>
  );

  return (
    <div className="bench relative min-h-screen overflow-hidden">
      <header className="relative z-[100] flex h-16 items-center justify-between px-6 md:px-8">
        <span className="flex items-center gap-2.5">
          <Logo size={17} white />
          <span className="rounded-full px-2 py-[2px] text-[12px] text-[#F7F7F2]/60 ring-1 ring-[#F7F7F2]/15">by One</span>
        </span>
        <nav className="flex items-center gap-2">
          {!phone && <a className="px-3 text-[14px] text-[#F7F7F2]/70" href="#how">How it works</a>}
          <button type="button" onClick={() => nav("/v7/viral/list")} className="flex h-9 items-center gap-2 rounded-[10px] px-3 text-[14px] text-[#F7F7F2] ring-1 ring-[#F7F7F2]/20">
            <SquaresFour size={15} /> {phone ? "List" : "List view"}
          </button>
          <button type="button" className="h-9 rounded-[10px] bg-[#F7F7F2] px-3.5 text-[14px] font-medium text-[#0B0C0A]">Sign in</button>
        </nav>
      </header>

      {phone ? (
        <main className="px-3 pb-10">
          <Copy phone site={site} setSite={setSite} go={go} />
          <div className="mt-8 flex justify-center">{plate}</div>
          <div className="mt-4">{scrubber}</div>
          <div className="mt-6 px-2"><Key /></div>
        </main>
      ) : (
        <main className="relative mx-auto flex max-w-[1440px] items-center" style={{ height: Math.max(size + 28, 760) }}>
          <div className="relative z-[95] flex w-[44%] max-w-[560px] flex-col pl-12 xl:pl-[72px]">
            <Copy site={site} setSite={setSite} go={go} />
            <div className="mt-10"><Key /></div>
            <div className="mt-8">{scrubber}</div>
          </div>
          <div className="absolute" style={{ right: Math.max(24, Math.round((W - size) * 0.05)), top: 4 }}>{plate}</div>
        </main>
      )}
    </div>
  );
}

function Copy({ phone = false, site, setSite, go }: { phone?: boolean; site: string; setSite: (s: string) => void; go: () => void }) {
  return (
    <div className="petri-rise">
      <div className="label flex items-center gap-2 text-[#F7F7F2]/55">
        <span className="relative flex h-2 w-2"><span className="petri-pulse absolute inset-0 rounded-full bg-[#F7F7F2]" /><span className="relative h-2 w-2 rounded-full bg-[#F7F7F2]" /></span>
        Live plate · AI agents · last 90 days
      </div>
      <h1 className="mt-5 font-semibold tracking-[-0.045em] text-[#F7F7F2]" style={{ fontSize: phone ? 44 : 68, lineHeight: phone ? "46px" : "68px", textWrap: "balance" as never }}>
        Catch what’s going{" "}
        <span className="relative inline-block">
          viral
          <svg className="pointer-events-none absolute" style={{ left: "-12%", top: "-8%", width: "124%", height: "122%" }} viewBox="0 0 120 70" preserveAspectRatio="none">
            <path d="M8 38 C 6 14, 46 4, 78 8 C 108 12, 118 30, 110 48 C 100 66, 50 68, 22 58 C 6 52, 4 40, 14 30" fill="none" stroke="#F7F7F2" strokeWidth="2.2" strokeLinecap="round" opacity=".9" />
          </svg>
        </span>
        . Grow your own.
      </h1>
      <p className="mt-6 max-w-[460px] text-[17px] leading-[27px] text-[#F7F7F2]/70">
        Every circle on this plate is a real reel about AI agents. The big ones broke out. Petri shows you why each one worked, who made it, and makes one for your product.
      </p>
      <form
        className="mt-8 flex h-[58px] max-w-[480px] items-center rounded-[16px] bg-[#F7F7F2] p-1.5 pl-4"
        onSubmit={(e) => { e.preventDefault(); go(); }}
      >
        <span className="font-mono text-[14px] text-[#8F8B80]">https://</span>
        <input value={site} onChange={(e) => setSite(e.target.value)} placeholder="yourproduct.com" className="min-w-0 flex-1 bg-transparent px-1.5 text-[16px] text-[#0B0C0A] outline-none placeholder:text-[#8F8B80]" />
        <button type="submit" className="flex h-full items-center gap-2 rounded-[11px] bg-[#447D5D] px-4 text-[15px] font-medium text-white">
          Find mine <ArrowRight size={15} weight="bold" />
        </button>
      </form>
      <div className="mt-3 text-[13px] text-[#F7F7F2]/50">Free first look, no sign-in. About 20 seconds.</div>
    </div>
  );
}

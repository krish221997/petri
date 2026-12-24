import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { F, FORMAT_NAME, k, type FVideo } from "../../components/shell";

/**
 * The plate. One rule per axis, so every position means something:
 *  - which quarter  = which kind of video (format)
 *  - distance out   = age (the middle is this week, the rim is 90 days ago)
 *  - size           = views
 * Small specks are the reels that got their creator's usual views.
 */

export const WINDOW = 90;
export const QUARTERS: { id: string; a0: number; a1: number }[] = [
  { id: "connect", a0: 180, a1: 270 },
  { id: "list", a0: 270, a1: 360 },
  { id: "agents", a0: 0, a1: 90 },
  { id: "versus", a0: 90, a1: 180 },
];
const BASE = 900; // layout is computed once at this diameter, then scaled
const R = BASE / 2;
const R_IN = 70;
const VMAX = Math.max(...F.videos.map((v) => v.views));

export const colonySize = (v: number) => 40 + 104 * Math.sqrt(v / VMAX);
const radiusFor = (days: number, d: number) => R_IN + (R - 22 - d / 2 - R_IN) * Math.min(1, days / WINDOW);
const rad = (a: number) => (a * Math.PI) / 180;

type Placed = { v: FVideo; d: number; a: number; r: number; dr: number };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** Greedy packing: biggest first, each keeps its quarter and stays close to its age ring. */
function layout(): Placed[] {
  const out: Placed[] = [];
  const items = [...F.videos].sort((a, b) => b.views - a.views);
  for (const v of items) {
    const q = QUARTERS.find((x) => x.id === v.format) ?? QUARTERS[1];
    const d = colonySize(v.views);
    const r0 = radiusFor(v.days, d);
    let best = { cost: Infinity, a: (q.a0 + q.a1) / 2, r: r0 };
    for (let a = q.a0 + 6; a <= q.a1 - 6; a += 1.5) {
      for (const dr of [0, -12, 12, -24, 24, -36, 36, -50, 50, -66, 66, -84, 84]) {
        const r = r0 + dr;
        if (r < R_IN * 0.6 || r + d / 2 > R - 16) continue;
        const x = r * Math.cos(rad(a)), y = r * Math.sin(rad(a));
        // keep clear of the two dividers
        const edge = Math.min(Math.abs(x), Math.abs(y));
        let cost = Math.abs(dr) * 0.35 + (edge < d / 2 + 6 ? (d / 2 + 6 - edge) * 8 : 0);
        for (const p of out) {
          const px = p.r * Math.cos(rad(p.a)), py = p.r * Math.sin(rad(p.a));
          const gap = Math.hypot(x - px, y - py) - (d + p.d) / 2 - 5;
          if (gap < 0) cost += -gap * 20;
        }
        if (cost < best.cost) best = { cost, a, r };
      }
    }
    out.push({ v, d, a: best.a, r: best.r, dr: best.r - r0 });
  }
  return out;
}

type Speck = { d: number; a: number; s: number; v: number };
function specks(): Speck[] {
  const rand = rng(7);
  return F.dots
    .filter((x) => x.x < 5 && x.d >= 0 && x.d <= WINDOW)
    .map((x) => ({ d: x.d, a: rand() * 360, s: 3 + 6 * Math.sqrt(Math.min(1, x.v / 400000)), v: x.v }));
}

export const PLACED = layout();

/** The emptiest point in a quarter, for the space where your reel will grow. */
export function freeSpot(format: string, d: number) {
  const q = QUARTERS.find((x) => x.id === format)!;
  let best = { a: (q.a0 + q.a1) / 2, r: 200, score: -1 };
  for (let a = q.a0 + 10; a <= q.a1 - 10; a += 2) {
    for (let r = R_IN + d / 2; r <= R - 40 - d / 2; r += 6) {
      const x = r * Math.cos(rad(a)), y = r * Math.sin(rad(a));
      if (Math.min(Math.abs(x), Math.abs(y)) < d / 2 + 10) continue;
      let m = Infinity;
      for (const p of PLACED) {
        const px = p.r * Math.cos(rad(p.a)), py = p.r * Math.sin(rad(p.a));
        m = Math.min(m, Math.hypot(x - px, y - py) - p.d / 2 - d / 2);
      }
      const score = Math.min(m, 60) - r * 0.02;
      if (score > best.score) best = { a, r, score };
    }
  }
  return best;
}
export const SPECKS = specks();
export const SINCE = new Date(F.space.since + "T12:00:00Z");
export const dayLabel = (t: number) =>
  new Date(SINCE.getTime() + t * 864e5).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).replace("Sept", "Sep");

/** Plays the 90 days once, like a time-lapse under the scope. */
export function useTimelapse(ms = 5200, start = true) {
  const [t, setT] = useState(start ? 0 : WINDOW);
  const [playing, setPlaying] = useState(start);
  const raf = useRef(0);
  const from = useRef(0);
  useEffect(() => {
    if (!playing) return;
    const t0 = performance.now() - (from.current / WINDOW) * ms;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - p, 2.2);
      setT(e * WINDOW);
      if (p < 1) raf.current = requestAnimationFrame(tick);
      else { setPlaying(false); from.current = 0; }
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing, ms]);
  return {
    t, playing,
    replay: () => { from.current = 0; setT(0); setPlaying(true); },
    scrub: (x: number) => { setPlaying(false); setT(x); },
  };
}

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.04  0 0 0 0 0.05  0 0 0 0 0.04  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

/** Organic edge: each colony gets its own slightly uneven circle. */
const blob = (seed: number) => {
  const r = rng(seed * 97 + 13);
  const p = () => 46 + Math.round(r() * 8);
  return `${p()}% ${100 - p()}% ${p()}% ${100 - p()}% / ${p()}% ${p()}% ${100 - p()}% ${100 - p()}%`;
};

export type PlateProps = {
  size: number;
  t?: number;
  focus?: string[];
  hover?: string | null;
  onHover?: (id: string | null) => void;
  onPick?: (p: Placed, x: number, y: number) => void;
  quarterLabels?: boolean;
  rings?: boolean;
  views?: "big" | "all" | "none";
  slot?: { format: string; label: string } | null;
  you?: { views: number; days: number; poster?: string; label: string; art?: ReactNode } | null;
  children?: ReactNode;
  style?: CSSProperties;
};

export function Plate({ size, t = WINDOW, focus, hover, onHover, onPick, quarterLabels = true, rings = true, views = "big", slot, you, children, style }: PlateProps) {
  const s = size / BASE;
  const c = size / 2;
  const sp = useMemo(() => SPECKS, []);
  const pos = (r: number, a: number) => ({ x: c + r * s * Math.cos(rad(a)), y: c + r * s * Math.sin(rad(a)) });
  const ring = (days: number) => radiusFor(days, 0) * s;

  return (
    <div className="relative shrink-0 select-none" style={{ width: size, height: size, ...style }}>
      {/* light from the box below */}
      <div className="pointer-events-none absolute rounded-full" style={{ inset: -size * 0.12, background: "radial-gradient(closest-side, rgba(247,247,242,.22), rgba(247,247,242,.07) 70%, rgba(247,247,242,0))" }} />
      {/* glass wall */}
      <div className="absolute inset-0 rounded-full" style={{ background: "linear-gradient(140deg, rgba(255,255,255,.55), rgba(255,255,255,.10) 40%, rgba(255,255,255,.28) 75%, rgba(255,255,255,.08))", boxShadow: "0 40px 120px -20px rgba(0,0,0,.8), inset 0 0 0 1px rgba(255,255,255,.35)" }} />
      {/* agar */}
      <div className="absolute overflow-hidden rounded-full" style={{ inset: 12 * s + 4, background: "radial-gradient(circle at 42% 38%, #FFFFFD 0%, #FAF9F3 50%, #F1EEE4 86%, #E6E1D3 100%)", boxShadow: "inset 0 0 0 1px rgba(11,12,10,.10), inset 0 18px 40px rgba(11,12,10,.10), inset 0 -10px 30px rgba(255,255,255,.6)" }}>
        <div className="absolute inset-0 opacity-[.22] mix-blend-multiply" style={{ backgroundImage: NOISE }} />
        <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(255,255,255,0) 90%, rgba(11,12,10,.07) 95.5%, rgba(255,255,255,.85) 98.6%, rgba(255,255,255,0) 100%)" }} />
      </div>

      {/* quarter ridges */}
      <div className="pointer-events-none absolute" style={{ left: c - 1.5, top: 16 * s + 4, bottom: 16 * s + 4, width: 3, background: "linear-gradient(to right, rgba(11,12,10,.13), rgba(255,255,255,.9) 50%, rgba(11,12,10,.08))" }} />
      <div className="pointer-events-none absolute" style={{ top: c - 1.5, left: 16 * s + 4, right: 16 * s + 4, height: 3, background: "linear-gradient(to bottom, rgba(11,12,10,.13), rgba(255,255,255,.9) 50%, rgba(11,12,10,.08))" }} />

      {/* age rings, labelled along the top ridge */}
      {rings &&
        [7, 30, 60, 90].map((d) => (
          <div key={d} className="pointer-events-none absolute rounded-full" style={{ left: c - ring(d), top: c - ring(d), width: ring(d) * 2, height: ring(d) * 2, border: "1px dashed rgba(11,12,10,.13)" }} />
        ))}
      {rings && size >= 560 &&
        [[7, "This week"], [30, "1 month"], [60, "2 months"], [90, "3 months ago"]].map(([d, l]) => (
          <span key={d as number} className="label pointer-events-none absolute whitespace-nowrap rounded-[4px] px-1.5 py-[1px] text-[10px] text-[#57564F]" style={{ left: c - ring(d as number), top: c + 6, transform: "translateX(-50%)", background: "rgba(250,249,243,.94)", zIndex: 2 }}>
            {l}
          </span>
        ))}

      {/* the usual: specks */}
      {sp.map((p, i) => {
        if (t < WINDOW - p.d) return null;
        const age = t - (WINDOW - p.d);
        const g = 1 - Math.exp(-age / 2);
        const { x, y } = pos(radiusFor(age, 0), p.a);
        const d = Math.max(1.5, p.s * g * Math.max(0.7, s));
        return <span key={i} className="pointer-events-none absolute rounded-full" style={{ left: x - d / 2, top: y - d / 2, width: d, height: d, background: "radial-gradient(circle at 35% 35%, #CFC9BA, #A49D8C)", boxShadow: "0 0 0 1px rgba(11,12,10,.06)" }} />;
      })}

      {/* a slot for your reel */}
      {slot && (() => {
        const f = freeSpot(slot.format, 110);
        const d = 110 * s;
        const { x, y } = pos(f.r, f.a);
        return (
          <div className="absolute flex items-center justify-center rounded-full text-center" style={{ left: x - d / 2, top: y - d / 2, width: d, height: d, border: "2px dashed #0B0C0A", background: "rgba(247,247,242,.7)", zIndex: 3 }}>
            <span className="label px-2 text-[10px] leading-[13px] text-[#0B0C0A]">{slot.label}</span>
          </div>
        );
      })()}

      {/* the breakouts: colonies */}
      {PLACED.map((p, i) => {
        const posted = WINDOW - p.v.days;
        if (t < posted) return null;
        const age = t - posted;
        const g = 1 - Math.exp(-age / 2.2);
        const r = radiusFor(age, p.d) + p.dr * Math.min(1, age / Math.max(1, p.v.days));
        const { x, y } = pos(r, p.a);
        const d = p.d * s * Math.max(0.12, g);
        const dim = focus && !focus.includes(p.v.id);
        const on = hover === p.v.id;
        const fresh = p.v.days < 14 && t >= WINDOW - 0.5;
        const showViews = views === "all" || (views === "big" && p.d * s >= 64) || on;
        return (
          <button
            key={p.v.id}
            type="button"
            onMouseEnter={() => onHover?.(p.v.id)}
            onMouseLeave={() => onHover?.(null)}
            onClick={() => onPick?.(p, x, y)}
            className="absolute cursor-pointer p-0"
            style={{ left: x - d / 2, top: y - d / 2, width: d, height: d, zIndex: on ? 20 : 4 + i, transition: "transform .25s cubic-bezier(.2,.8,.2,1), opacity .4s", transform: on ? "scale(1.12)" : "scale(1)", opacity: dim ? 0.22 : 1, filter: dim ? "grayscale(1)" : undefined }}
          >
            {fresh && <span className="petri-pulse pointer-events-none absolute inset-[-6px] rounded-full" style={{ border: "1.5px solid rgba(11,12,10,.35)" }} />}
            <span className="absolute inset-[-3px]" style={{ borderRadius: blob(i), background: "rgba(255,255,255,.95)", boxShadow: on ? "0 18px 40px -10px rgba(11,12,10,.55), 0 0 0 1px rgba(11,12,10,.18)" : "0 6px 16px -6px rgba(11,12,10,.45), 0 0 0 1px rgba(11,12,10,.12)" }} />
            <span className="absolute inset-0 overflow-hidden" style={{ borderRadius: blob(i) }}>
              <img src={p.v.poster} alt="" className="h-full w-full object-cover" draggable={false} style={{ objectPosition: "50% 30%" }} />
              <span className="absolute inset-0" style={{ background: "radial-gradient(circle at 30% 25%, rgba(255,255,255,.28), rgba(255,255,255,0) 45%)" }} />
            </span>
            {showViews && g > 0.6 && (
              <span className="tnum absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0B0C0A] px-1.5 py-[1px] font-mono text-[10px] font-medium text-[#F7F7F2]" style={{ bottom: -8 }}>
                {k(p.v.views)}
              </span>
            )}
          </button>
        );
      })}

      {/* your reel, once it exists */}
      {you && (() => {
        const f = freeSpot("connect", 110);
        const d = colonySize(you.views) * s;
        const { x, y } = pos(f.r, f.a);
        return (
          <div className="absolute" style={{ left: x - d / 2, top: y - d / 2, width: d, height: d, zIndex: 40 }}>
            <span className="petri-pulse pointer-events-none absolute inset-[-8px] rounded-full" style={{ border: "2px solid #447D5D" }} />
            <span className="absolute inset-[-4px] rounded-full" style={{ background: "#447D5D", boxShadow: "0 18px 40px -10px rgba(11,12,10,.55)" }} />
            <span className="absolute inset-0 overflow-hidden rounded-full bg-[#0B0C0A]">
              {you.poster && <img src={you.poster} alt="" className="h-full w-full object-cover" />}
              {you.art && <span className="absolute left-1/2 top-1/2" style={{ transform: `translate(-50%, -38%) scale(${d / 120})`, transformOrigin: "50% 50%" }}>{you.art}</span>}
            </span>
            <span className="tnum absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#447D5D] px-2 py-[2px] font-mono text-[11px] font-medium text-white" style={{ bottom: -10 }}>{you.label}</span>
          </div>
        );
      })()}

      {/* labelling tape on each quarter */}
      {quarterLabels &&
        QUARTERS.map((q) => {
          const f = F.formats.find((x) => x.id === q.id)!;
          const a = (q.a0 + q.a1) / 2;
          const { x, y } = pos(R + 4, a);
          const top = y < c;
          const left = x < c;
          const small = size < 520;
          return (
            <div
              key={q.id}
              className="pointer-events-none absolute z-[60] whitespace-nowrap"
              style={{ left: x, top: y, transform: `translate(${small ? (left ? "-22%" : "-78%") : left ? "-62%" : "-38%"}, ${top ? "-88%" : "-12%"}) rotate(${left === top ? -5 : 5}deg)` }}
            >
              <div className="rounded-[3px] px-2.5 py-1.5" style={{ background: "rgba(250,248,240,.96)", boxShadow: "0 2px 6px rgba(0,0,0,.35), inset 0 0 0 1px rgba(11,12,10,.06)" }}>
                <div className={`label leading-[13px] text-[#0B0C0A] ${small ? "text-[9px]" : "text-[10px]"}`}>{small ? FORMAT_NAME[q.id].split(",")[0] : FORMAT_NAME[q.id]}</div>
                {!small && <div className="tnum font-mono text-[10px] leading-[13px] text-[#57564F]">{f.n} reels · {k(f.views)} views</div>}
              </div>
            </div>
          );
        })}

      {/* glass lid glare */}
      <div className="pointer-events-none absolute inset-0 rounded-full" style={{ background: "radial-gradient(ellipse 60% 34% at 30% 16%, rgba(255,255,255,.36), rgba(255,255,255,0) 70%)", mixBlendMode: "screen", zIndex: 70 }} />
      <div className="pointer-events-none absolute rounded-full" style={{ inset: 6, border: "1px solid rgba(255,255,255,.45)", zIndex: 70 }} />
      {children}
    </div>
  );
}

export type { Placed };

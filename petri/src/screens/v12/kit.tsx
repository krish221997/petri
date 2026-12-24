// Petri v12 kit: the shared pieces every v12 screen is built from. Follows ~/.claude/skills/petri-design.
// Data is real (src/screens/v12/data.json, built from Petri's saved files by scratchpad/v12data.mjs).
import type { CSSProperties, ReactNode } from "react";
import { ReelMedia } from "./player";
import { createPortal } from "react-dom";
import { CaretDown, CaretUpDown, ChartBar, FilmSlate, House, MagnifyingGlass, Plus, SquaresFour, UsersThree, List as ListIcon, ArrowRight, Check, Sparkle, X as XIcon } from "@phosphor-icons/react";
import { LOGO } from "../../components/kit";
import "./v12.css";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import RAW from "./data.json";

// ---------------------------------------------------------------- the data every screen reads
// Paper boards (paths under /v12) read the snapshot in data.json. The app (localhost:3000) reads the
// person's own data from /api/view, swapped in here; screens read `D` inside render (call useD()).
export const PROTO = typeof location !== "undefined" && location.pathname.startsWith("/v12");
export let D = RAW as any;
let ver = 0;
const subs = new Set<() => void>();
export function setD(patch: any) { D = { ...D, ...patch }; ver++; subs.forEach((f) => f()); }
/** Re-render when the data changes; returns D. */
export function useD() { useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => ver); return D; }
/** The path for a screen: /v12/... on Paper boards, plain in the app. */
export const to = (p: string) => (PROTO ? (p === "/" ? "/v12" : `/v12${p}`) : p);
/** Phone layout under 900px wide (phones and small tablets). */
export function useNarrow() {
  const q = "(max-width: 899px)";
  const [n, setN] = useState(() => typeof matchMedia !== "undefined" && matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q); const f = () => setN(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return n;
}

// ---------------------------------------------------------------- numbers
export const k = (n?: number | null) => {
  if (n == null || !Number.isFinite(n)) return "–";
  const a = Math.abs(n);
  if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M";
  if (a >= 1e3) return (n / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace(/\.0$/, "") + "K";
  return String(Math.round(n));
};
export const times = (x?: number | null) => (x == null ? "–" : x >= 10 ? `${Math.round(x).toLocaleString("en-US")}×` : `${x.toFixed(1).replace(/\.0$/, "")}×`);
export const mmss = (s?: number | null) => (s == null ? "–" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`);
export const usd = (n?: number | null) => (n == null ? "–" : n === 0 ? "" : `$${n.toFixed(2)}`);
export const median = (a: number[]) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return 0; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// ---------------------------------------------------------------- data helpers
/** Petri shows one kind of find: a breakout, one video at 5× or more its creator's own average. */
export type Kind = "breakout";
export const PLATFORM_NAME: Record<string, string> = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", x: "X" };
export const logo = (p: string) => LOGO[p] ?? LOGO[p.replace(/-.*/, "")];
/** The snapshot the landing always shows (real finds from one search), whatever the person's own data is. */
export const SNAP = RAW as any;
export const creatorOf = (key: string) => (D.creators as any[]).find((c) => c.key === key) ?? (SNAP.creators as any[]).find((c) => c.key === key);
export const videoOf = (id: string) => (D.videos as any[]).find((v) => v.id === id) ?? (SNAP.videos as any[]).find((v) => v.id === id);
export const still = (i: number) => `${D.make?.stillBase ?? "/v12/board/"}${D.make?.stills?.[i]}`;
export const bdThumb = (t?: string) => (!t ? "" : D.breakdown?.thumbBase ? `${D.breakdown.thumbBase}${t}` : `/v12/bd/${t.split("/").pop()}`);

/** One find, the way every page draws it. */
export type Find = { key?: string; also?: Kind[]; kind: Kind; id: string; name: string; handle: string; platform: string; pic?: string | null; followers?: number | null; poster?: string | null; title?: string | null; views?: number | null; over?: number | null; usual?: number | null; hist: number[]; line: string; short: string; secs?: number | null; url?: string | null; reason?: string | null; videoId?: string | null; likes?: number | null; comments?: number | null; shares?: number | null; video?: string | null };

/** Captions some apps send with emoji written out as "\\ud83d\\udcbb": turned back into the emoji. */
export const unescape = (t?: string | null) => (t ? t.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))) : t ?? null);

/** A list from the data, or empty when the server left it out. */
const L = (x: any): any[] => (Array.isArray(x) ? x : []);

/** Every breakout in the data (D.finds.breakout), the only finds Petri shows. Never list D.videos as finds:
 *  it also holds videos that failed a check. */
export function findsList(): Find[] {
  return L(D.finds?.breakout).map((b) => {
    const c = creatorOf(b.key); const v = videoOf(b.id);
    // YouTube's own thumbnail of the real video when Petri kept no poster
    const poster = b.poster || (String(b.id ?? "").startsWith("yt-") ? `https://i.ytimg.com/vi/${String(b.id).slice(3)}/hqdefault.jpg` : null);
    return { key: b.key, kind: "breakout" as const, id: b.id, name: b.name, handle: c?.handle ?? "", platform: b.platform, pic: b.pic, followers: b.followers, poster, title: unescape(b.title), views: b.views, over: b.over, usual: b.usual, hist: c?.hist ?? [], line: `${times(b.over)} their average`, short: times(b.over), secs: v?.secs, url: b.url, videoId: b.id, likes: v?.likes ?? null, comments: v?.comments ?? null, shares: v?.shares ?? null, video: v?.video ?? null };
  });
}

/** The feed: one card per video that has a cover, in the order the search ranked the breakouts. */
export function feed(): Find[] {
  const seen = new Set<string>();
  return findsList().filter((f) => { const key = f.videoId ?? f.id; if (!f.poster || seen.has(key)) return false; seen.add(key); return true; });
}
/** The breakouts, one card per video: all that What's working and the rail count. */
export const breakouts = (): Find[] => feed();
/** Keys of the measured creators behind a breakout: all that Creators lists and the rail counts. */
export function breakoutKeys(): Set<string> {
  const have = new Set(L(D.creators).map((c) => c.key));
  return new Set(L(D.finds?.breakout).map((b) => b.key).filter((key) => have.has(key)));
}
/** The line under a breakout's number: the creator's own average it is measured against. */
export const subOf = (f: Find) => `their average of ${k(f.usual)} views a reel`;

// ---------------------------------------------------------------- the breakout's colours
export const KIND: Record<Kind, { name: string; bg: string; fg: string; bar: string; border?: string }> = {
  breakout: { name: "Breakout", bg: "#447D5D", fg: "#FFFFFF", bar: "#447D5D" },
};

/** Kept for imports only: every find is a breakout, so no screen should show a chip that says so. */
export function KindChip({ kind, size = "md", style }: { kind: Kind; size?: "sm" | "md"; style?: CSSProperties }) {
  const c = KIND[kind];
  return (
    <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full font-medium"
      style={{ background: c.bg, color: c.fg, border: c.border ? `1px solid ${c.border}` : undefined, fontSize: size === "sm" ? 11 : 12, lineHeight: "16px", padding: size === "sm" ? "2px 8px" : "4px 10px", ...style }}>
      {c.name}
    </span>
  );
}

/** A breakout's 10-bar signature from the creator's real posts: short warm-grey bars, the find one tall Forest bar. */
export function KindBars({ f, w = 120, h = 40, dark = false, n = 10 }: { f: Find; w?: number; h?: number; dark?: boolean; n?: number }) {
  if (!f) return null;
  const hist = f.hist.filter(Number.isFinite);
  const vIdx = f.views ? hist.lastIndexOf(f.views) : -1;
  const at = vIdx >= 0 ? vIdx : hist.indexOf(Math.max(...hist));
  const start = Math.max(0, Math.min(at - Math.floor(n / 2), hist.length - n));
  let bars = hist.slice(start, start + n);
  const hi = at - start;
  if (!bars.length) bars = [1];
  const max = Math.max(...bars, f.usual ?? 0) || 1;
  const gap = 3, bw = (w - gap * (bars.length - 1)) / bars.length;
  const base = dark ? "rgba(247,247,242,.22)" : "#DAD8D0";
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", flexShrink: 0 }}>
      {bars.map((v, i) => {
        const bh = Math.max(2, (v / max) * h);
        return <rect key={i} x={i * (bw + gap)} y={h - bh} width={bw} height={bh} rx={Math.min(2, bw / 3)} fill={i === hi ? KIND.breakout.bar : base} />;
      })}
    </svg>
  );
}

/** A creator's last 30 posts as thin bars; the found post in Forest. When the found post is not among
 *  them, one old giant post would flatten the rest, so the chart caps at 6× the median (or 1.2× their average). */
export function Bars30({ hist, mark, w = 180, h = 28, color = "#447D5D", dark = false, usual }: { hist: number[]; mark?: number | null; w?: number; h?: number; color?: string; dark?: boolean; usual?: number | null }) {
  const bars = hist.filter(Number.isFinite).slice(-30);
  let at = mark != null ? bars.lastIndexOf(mark) : -1;
  if (mark != null && at < 0) at = bars.indexOf(Math.max(...bars));
  const real = Math.max(...bars, 1);
  const capped = at < 0;
  const max = capped ? Math.min(real, Math.max(median(bars) * 6, (usual ?? 0) * 1.2, 1)) : real;
  const gap = 2, bw = Math.max(1.5, (w - gap * (bars.length - 1)) / bars.length);
  const grey = dark ? "rgba(247,247,242,.25)" : "#D6D3CA";
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", flexShrink: 0 }}>
      {bars.map((v, i) => {
        const bh = Math.max(1.5, Math.min(1, v / max) * h);
        const cut = v > max;
        return <g key={i}><rect x={i * (bw + gap)} y={h - bh} width={bw} height={bh} rx={1} fill={i === at ? color : grey} />{cut && <rect x={i * (bw + gap)} y={3} width={bw} height={2} fill={dark ? "#0B0C0A" : "#fff"} />}</g>;
      })}
    </svg>
  );
}

// ---------------------------------------------------------------- basics
export function Btn({ children, kind = "primary", size = "md", cost, icon, arrow, onClick, style, full, dark }: { children: ReactNode; kind?: "primary" | "secondary" | "ghost"; size?: "sm" | "md" | "lg"; cost?: string; icon?: ReactNode; arrow?: boolean; onClick?: () => void; style?: CSSProperties; full?: boolean; dark?: boolean }) {
  const h = size === "sm" ? 32 : size === "lg" ? 48 : 40;
  const pad = size === "sm" ? 12 : size === "lg" ? 20 : 16;
  const base: CSSProperties = { height: h, padding: `0 ${pad}px`, borderRadius: 10, fontSize: size === "sm" ? 13 : 14, fontWeight: 500, lineHeight: "20px", width: full ? "100%" : undefined };
  const look: CSSProperties = kind === "primary" ? { background: "var(--btnBg)", color: "var(--btnFg)" }
    : kind === "secondary" ? (dark ? { background: "rgba(247,247,242,.06)", color: "#F7F7F2", border: "1px solid rgba(247,247,242,.22)" } : { background: "#fff", color: "#0B0C0A", border: "1px solid #D6D3CA" })
    : { background: "transparent", color: dark ? "#F7F7F2" : "#0B0C0A" };
  return (
    <button onClick={onClick} className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap" style={{ ...base, ...look, ...style }}>
      {icon}{children}
      {cost && <span className="mono" style={{ fontSize: 12, opacity: kind === "primary" ? 0.85 : 0.6 }}>· {cost}</span>}
      {arrow && <ArrowRight size={15} weight="bold" />}
    </button>
  );
}

export function Chip({ children, on, count, onClick, dark, style }: { children: ReactNode; on?: boolean; count?: number | string; onClick?: () => void; dark?: boolean; style?: CSSProperties }) {
  const look: CSSProperties = on ? { background: dark ? "#F7F7F2" : "#0B0C0A", color: dark ? "#0B0C0A" : "#F7F7F2" } : dark ? { background: "rgba(247,247,242,.08)", color: "#F7F7F2" } : { background: "#F0EFEA", color: "#0B0C0A" };
  return (
    <button onClick={onClick} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full" style={{ height: 32, padding: "0 12px", fontSize: 13, fontWeight: 500, ...look, ...style }}>
      {children}{count != null && <span className="mono" style={{ fontSize: 11, opacity: 0.6 }}>{count}</span>}
    </button>
  );
}

export const Label = ({ children, style, className = "" }: { children: ReactNode; style?: CSSProperties; className?: string }) => <div className={`t-label faint ${className}`} style={style}>{children}</div>;
export const Cost = ({ v, style }: { v: string; style?: CSSProperties }) => (v ? <span className="mono" style={{ fontSize: 12, color: "#57564F", ...style }}>{v}</span> : null);
export function Stat({ n, label, dark, size = "big" }: { n: ReactNode; label: ReactNode; dark?: boolean; size?: "big" | "head" }) {
  return (<div><div className={size === "big" ? "t-big" : "t-head"}>{n}</div><div className="t-small" style={{ color: dark ? "var(--sMuted)" : "#57564F", marginTop: 2 }}>{label}</div></div>);
}
export const Dot = ({ c = "#447D5D", s = 7 }: { c?: string; s?: number }) => <span style={{ width: s, height: s, borderRadius: 99, background: c, display: "inline-block", flexShrink: 0 }} />;
export const PLogo = ({ p, s = 16, white }: { p: string; s?: number; white?: boolean }) => <img src={white ? (LOGO[p + "W"] ?? logo(p)) : logo(p)} alt="" style={{ width: s, height: s, objectFit: "contain", flexShrink: 0 }} />;
export const Avatar = ({ src, s = 28, name }: { src?: string | null; s?: number; name?: string }) => src
  ? <img src={src} alt="" style={{ width: s, height: s, borderRadius: 999, objectFit: "cover", flexShrink: 0, background: "#E6E4DE" }} />
  : <span style={{ width: s, height: s, borderRadius: 999, background: "#E6E4DE", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: s * 0.4, fontWeight: 600, color: "#57564F", flexShrink: 0 }}>{(name ?? "?").slice(0, 1)}</span>;

/** One faint, large ASCII drawing from the brand, cropped by its container's edge. */
export function Ascii({ name, tone = "white", size = 420, style, opacity }: { name: string; tone?: "white" | "ink"; size?: number; style?: CSSProperties; opacity?: number }) {
  return <img src={`/brand/ascii/${name}-${tone}.png`} alt="" className="drift" style={{ position: "absolute", width: size, height: size, objectFit: "contain", pointerEvents: "none", opacity: opacity ?? (tone === "white" ? 0.16 : 0.1), ...style }} />;
}

export const Stage = ({ children, night, style, className = "" }: { children: ReactNode; night?: boolean; style?: CSSProperties; className?: string }) => <div className={`stage ${night ? "night" : ""} ${className}`} style={style}>{children}</div>;
export const Card = ({ children, style, className = "" }: { children: ReactNode; style?: CSSProperties; className?: string }) => <div className={`card ${className}`} style={style}>{children}</div>;

// ---------------------------------------------------------------- reel cover
/** A find's 9:16 cover: platform logo, views. No kind chip (every find is a breakout); `chip` is ignored, kept for callers. */
export function Cover({ f, w = 160, views = true, radius = 12, style }: { f: Find; w?: number; chip?: boolean; views?: boolean; radius?: number; style?: CSSProperties }) {
  const h = Math.round((w * 16) / 9);
  return (
    <div style={{ width: w, height: h, borderRadius: radius, overflow: "hidden", position: "relative", background: "#1B1B19", flexShrink: 0, ...style }}>
      {f.poster && <img src={f.poster} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 62%, rgba(0,0,0,.7) 100%)" }} />
      <div style={{ position: "absolute", left: 8, top: 8 }}><PLogo p={f.platform} s={14} white /></div>
      {views && f.views != null && <div className="mono" style={{ position: "absolute", left: 8, bottom: 8, color: "#fff", fontSize: 11 }}>{k(f.views)} views</div>}
    </div>
  );
}

// ---------------------------------------------------------------- the phone (landing + What's working)
/** No kind chip on the screen (every find is a breakout); `chip` is ignored, kept for callers. */
/** The video's real likes, comments and shares, down the side of a reel like the apps show them. A count the
 *  platform keeps private shows the icon alone. */
export function ReelCounts({ f, size = 24 }: { f: Pick<Find, "likes" | "comments" | "shares">; size?: number }) {
  const icon = (d: string) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8"><path d={d} /></svg>;
  const rows: [string, number | null | undefined, string][] = [
    ["M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z", f.likes, "likes"],
    ["M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z", f.comments, "comments"],
    ["M21 3 3 10.5l7 2.5 2.5 7z", f.shares, "shares"],
  ];
  return <>{rows.map(([d, n, label]) => (
    <div key={label} title={n != null ? `${n.toLocaleString("en-US")} ${label}` : `${label} not public`} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, color: "#fff", filter: "drop-shadow(0 1px 2px rgba(0,0,0,.5))" }}>
      {icon(d)}
      {n != null && <span className="mono" style={{ fontSize: 11, lineHeight: "14px", fontWeight: 500 }}>{k(n)}</span>}
    </div>
  ))}</>;
}

/** A reel the way the apps show it: the video playing (with sound, play and pause) when `play` is on, the
 *  creator's real likes, comments and shares down the side, the caption at the foot. */
export function Phone({ f, w = 320, children, next, play }: { f: Find; w?: number; children?: ReactNode; next?: Find | null; play?: boolean; chip?: boolean }) {
  const h = Math.round(w * 2.03);
  const box = { w: w - 20, h: h - 20 };
  const over: CSSProperties = { pointerEvents: "none", zIndex: 2 };
  return (
    <div className="float" style={{ width: w, height: h, borderRadius: 48, background: "#0B0C0A", padding: 10, position: "relative", flexShrink: 0 }}>
      <div style={{ width: "100%", height: "100%", borderRadius: 38, overflow: "hidden", position: "relative", background: "#1B1B19", isolation: "isolate" }}>
        {play ? <ReelMedia key={f.videoId ?? f.id} v={{ id: f.videoId ?? f.id, platform: f.platform, video: f.video, url: f.url, poster: f.poster }} box={box} top={48} />
          : f.poster && <img src={f.poster} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
        <div style={{ ...over, position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 55%, rgba(0,0,0,.78) 100%)" }} />
        <div style={{ ...over, position: "absolute", top: 10, left: "50%", transform: "translateX(-50%)", width: 96, height: 28, borderRadius: 20, background: "#000", zIndex: 4 }} />
        <div className="mono" style={{ ...over, position: "absolute", top: 15, left: 26, color: "#fff", fontSize: 13, fontWeight: 500, zIndex: 4 }}>9:41</div>
        <div style={{ ...over, position: "absolute", top: 52, left: 18, color: "#fff", fontSize: 18, fontWeight: 600 }}>Reels</div>
        <div style={{ ...over, position: "absolute", right: 10, bottom: 104, display: "flex", flexDirection: "column", alignItems: "center", gap: 12, color: "#fff", zIndex: 4 }}>
          <ReelCounts f={f} />
          <Avatar src={f.pic} s={30} name={f.name} />
        </div>
        <div style={{ ...over, position: "absolute", left: 16, right: 64, bottom: 22, color: "#fff" }}>
          <div className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 600 }}><Avatar src={f.pic} s={22} name={f.name} /><span className="clamp1">{f.handle || f.name}</span><span style={{ border: "1px solid rgba(255,255,255,.7)", borderRadius: 6, padding: "0 6px", fontSize: 11, lineHeight: "18px" }}>Follow</span></div>
          <div className="clamp2" style={{ fontSize: 12, lineHeight: "16px", marginTop: 8, opacity: 0.92 }}>{f.title}</div>
        </div>
        {children}
      </div>
      {next && <div style={{ position: "absolute", left: 0, right: 0, top: h + 18, height: 120, borderRadius: "48px 48px 0 0", background: "#0B0C0A", padding: "10px 10px 0", boxShadow: "0 -1px 0 rgba(247,247,242,.12)" }}><div style={{ width: "100%", height: "100%", borderRadius: "38px 38px 0 0", overflow: "hidden", position: "relative" }}>{next.poster && <img src={next.poster} alt="" style={{ width: "100%", height: 400, objectFit: "cover", objectPosition: "top", opacity: 0.75 }} />}</div></div>}
    </div>
  );
}

/** A video record (D.videos) as a reel the Phone can play. */
export function reelOf(v: any, creator?: { name?: string; handle?: string; pic?: string | null }): Find {
  return { kind: "breakout", id: v.id, videoId: v.id, name: creator?.name ?? v.name ?? v.handle ?? "", handle: creator?.handle ?? v.handle ?? "", platform: v.platform, pic: creator?.pic ?? v.pic ?? null,
    poster: v.poster ?? null, title: unescape(v.title ?? v.caption ?? null), views: v.views ?? null, url: v.url ?? null, video: v.video ?? null, likes: v.likes ?? null, comments: v.comments ?? null, shares: v.shares ?? null,
    hist: [], line: "", short: "", secs: v.secs ?? null };
}

/** Watch one video: the Phone, playing with sound, over a dimmed page. Escape, the dim or the X closes it. */
export function Watch({ f, onClose }: { f: Find; onClose: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  const w = Math.min(360, Math.round((window.innerHeight - 96) / 2.03), window.innerWidth - 48);
  return createPortal(
    <div className="v12" onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 200, minHeight: 0, background: "rgba(11,12,10,.72)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ position: "relative" }}>
        <Phone f={f} w={w} play />
        <button type="button" aria-label="Close" onClick={onClose} style={{ position: "absolute", right: -52, top: 0, width: 40, height: 40, borderRadius: 99, border: 0, background: "#fff", color: "#0B0C0A", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><XIcon size={18} /></button>
      </div>
    </div>,
    document.body,
  );
}

// ---------------------------------------------------------------- the browser (reading a site)
export function Browser({ url, status, children, w, h, style }: { url: string; status?: ReactNode; children?: ReactNode; w?: number | string; h?: number | string; style?: CSSProperties }) {
  return (
    <div className="float" style={{ width: w ?? "100%", height: h, borderRadius: 14, background: "#fff", overflow: "hidden", border: "1px solid rgba(11,12,10,.08)", display: "flex", flexDirection: "column", ...style }}>
      <div className="flex items-center gap-3" style={{ height: 40, padding: "0 14px", borderBottom: "1px solid #E6E4DE", background: "#F7F7F2", flexShrink: 0 }}>
        <div className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} style={{ width: 10, height: 10, borderRadius: 99, background: "#D6D3CA" }} />)}</div>
        <div className="mono clamp1 flex-1" style={{ height: 26, lineHeight: "26px", borderRadius: 8, background: "#fff", border: "1px solid #E6E4DE", padding: "0 10px", fontSize: 12, color: "#57564F" }}>{url}</div>
        {status && <div className="mono" style={{ fontSize: 11, color: "#57564F" }}>{status}</div>}
      </div>
      <div style={{ position: "relative", flex: 1, overflow: "hidden" }}>{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------- the app frame (desktop)
export type Nav = "read" | "search" | "searching" | "working" | "creators" | "make" | "results" | "sites" | "look" | "none";

/** Your look (the app's design files and screens), for the rail: read once per page load, updated by /look. */
let lookState: { read: boolean; screens: number } | null = null;
let lookAsked = false;
export function setLookState(l: any) { lookState = { read: !!l?.palette?.length, screens: l?.screens?.length ?? 0 }; ver++; subs.forEach((f) => f()); }
function useLookState() {
  useEffect(() => {
    if (PROTO || lookAsked) return;
    lookAsked = true;
    fetch("/api/look", { credentials: "include" }).then((r) => (r.ok ? r.json() : null)).then((l) => { if (l) setLookState(l); }).catch(() => undefined);
  }, []);
  return lookState;
}

const BADGE = ["#0B0C0A", "#1E3A8A", "#447D5D", "#B07A52", "#5B4FD6", "#1E4234"];
export function SiteBadge({ host, size = 32 }: { host: string; size?: number }) {
  const name = (host || "?").replace(/^(www|app|get|try|use)\.?/, "");
  const bg = host.includes("nummo") ? BADGE[0] : host.includes("forkable") ? BADGE[1] : BADGE[[...host].reduce((a, c) => a + c.charCodeAt(0), 0) % BADGE.length];
  return <span style={{ width: size, height: size, borderRadius: size * 0.28, background: bg, color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: size * 0.44, flexShrink: 0, fontFamily: "Instrument Sans" }}>{name[0]?.toUpperCase() ?? "?"}</span>;
}

export function PetriMark({ s = 22, white }: { s?: number; white?: boolean }) {
  return <img src={white ? "/brand/logos/one-mark-white.svg" : "/brand/logos/one-mark-ink.svg"} alt="" style={{ width: s, height: s }} />;
}

function NavRow({ icon, label, on, count, done, live, sub, href }: { icon?: ReactNode; label: string; on?: boolean; count?: ReactNode; done?: boolean; live?: boolean; sub?: boolean; href?: string }) {
  return (
    <Link to={href ? to(href) : "#"} className="flex items-center gap-2.5 v12-nav" style={{ textDecoration: "none", height: 36, padding: "0 10px", borderRadius: 10, background: on ? "#E6F0EA" : "transparent", color: on ? "#2F5E45" : "#0B0C0A", fontSize: 14, fontWeight: on ? 600 : 500 }}>
      <span style={{ width: 18, display: "inline-flex", justifyContent: "center", color: on ? "#2F5E45" : done ? "#447D5D" : "#7C7A72" }}>
        {done ? <span style={{ width: 16, height: 16, borderRadius: 99, background: "#447D5D", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Check size={10} weight="bold" color="#fff" /></span> : live ? <span className="live-dot" style={{ background: "#447D5D" }} /> : icon}
      </span>
      <span className="flex-1 clamp1" style={{ opacity: sub ? 0.8 : 1 }}>{label}</span>
      {count != null && <span className="mono" style={{ fontSize: 11, color: on ? "#2F5E45" : "#7C7A72" }}>{count}</span>}
    </Link>
  );
}

export function Rail({ nav, host, reading, switcher }: { nav: Nav; host?: string; reading?: boolean; switcher?: boolean }) {
  useD();
  const h = host ?? (PROTO ? "getnummo.com" : D.host);
  const site = (D.sites as any[]).find((s) => s.host === h) ?? (h && !PROTO ? { host: h, kind: null, pages: 0 } : D.sites?.[0]) ?? { host: h ?? "Add your site", kind: null, pages: 0 };
  const readingNow = reading ?? (!PROTO && D.status?.read === "running");
  const searchingNow = PROTO ? nav === "searching" : D.status?.search === "running";
  const hasFinds = PROTO ? !["read", "search", "searching"].includes(nav) && !reading : (D.videos?.length ?? 0) > 0;
  const total = hasFinds ? breakouts().length || null : null;
  const people = hasFinds ? breakoutKeys().size || null : null;
  const conns: string[] = PROTO ? ["youtube", "apify", "firecrawl", "elevenlabs", "fal"] : (D.me?.connections ?? []).map((c: any) => c.platform);
  const shown = [...new Set(conns.map((p) => (p === "youtube-data" ? "youtube" : p === "higgsfield-ai" ? "higgsfield" : p)))].filter((p) => !!logo(p));
  const spent = (D.sites as any[] ?? []).reduce((a, s) => a + (s.spent || 0), 0);
  const look = useLookState();
  return (
    <aside className="v12-rail" style={{ position: PROTO ? "absolute" : "fixed", left: 0, top: 0, bottom: 0, width: 248, background: "#fff", borderRight: "1px solid #E6E4DE", display: "flex", flexDirection: "column", padding: "18px 14px 14px", zIndex: 20, overflowY: "auto" }}>
      <Link to={to("/")} className="flex items-center gap-2" style={{ padding: "0 6px", height: 32, textDecoration: "none", color: "inherit" }}>
        <PetriMark s={22} /><span style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.01em" }}>Petri</span>
        <span className="t-tiny faint" style={{ marginLeft: 2 }}>by One</span>
      </Link>
      <Link to={to("/sites")} style={{ marginTop: 16, position: "relative", textDecoration: "none", color: "inherit" }}>
        <div className="flex items-center gap-2.5 v12-hover" style={{ height: 56, padding: "0 10px", borderRadius: 12, border: `1px solid ${switcher || nav === "sites" ? "#0B0C0A" : "#E6E4DE"}`, background: "#fff" }}>
          <SiteBadge host={site.host} size={32} />
          <div className="min-w-0 flex-1">
            <div className="clamp1" style={{ fontSize: 14, fontWeight: 600, lineHeight: "18px" }}>{site.host}</div>
            <div className="clamp1 flex items-center gap-1.5" style={{ fontSize: 12, color: "#57564F", lineHeight: "16px" }}>{readingNow ? <><span className="live-dot" style={{ background: "#447D5D", width: 6, height: 6 }} />Reading now</> : site.kind ?? (D.sites?.length > 1 ? `${D.sites.length} sites` : "Your site")}</div>
          </div>
          <CaretUpDown size={16} color="#7C7A72" />
        </div>
      </Link>
      <div style={{ marginTop: 22 }}>
        <Label style={{ padding: "0 10px 6px" }}>Set up</Label>
        <NavRow href="/read" label="Read your site" on={nav === "read"} done={!readingNow && (site.pages > 0 || hasFinds)} live={readingNow} count={readingNow ? null : site.pages ? `${site.pages} pages` : null} />
        <NavRow href={searchingNow ? "/searching" : "/search"} label="Your search" on={nav === "search" || nav === "searching"} done={hasFinds && !searchingNow} live={searchingNow} count={searchingNow ? "running" : null} />
        <NavRow href="/look" label="Your look" on={nav === "look"} done={!!look?.read} count={look?.screens ? `${look.screens} screens` : null} />
      </div>
      <div style={{ marginTop: 18 }}>
        <Label style={{ padding: "0 10px 6px" }}>Your finds</Label>
        <NavRow href="/working" icon={<SquaresFour size={17} />} label="What's working" on={nav === "working"} count={total} />
        <NavRow href="/creators" icon={<UsersThree size={17} />} label="Creators" on={nav === "creators"} count={people} />
        <NavRow href="/make" icon={<FilmSlate size={17} />} label="Make yours" on={nav === "make"} count={PROTO ? (hasFinds ? 1 : null) : D.makes?.length || null} />
        <NavRow href="/results" icon={<ChartBar size={17} />} label="Results" on={nav === "results"} />
      </div>
      <div style={{ flex: 1, minHeight: 16 }} />
      {(PROTO || D.me) && (
        <Link to={to("/activity")} className="card" style={{ padding: 12, borderRadius: 12, textDecoration: "none", color: "inherit" }}>
          <div className="flex items-center justify-between"><span style={{ fontSize: 13, fontWeight: 600 }}>Your apps</span><span className="t-tiny faint flex items-center gap-1.5"><Dot s={6} c={PROTO || D.me?.signedIn ? "#447D5D" : "#B07A52"} />{PROTO ? 15 : conns.length} on One</span></div>
          <div className="flex gap-1.5" style={{ marginTop: 10 }}>
            {shown.slice(0, 5).map((p) => <span key={p} style={{ width: 28, height: 28, borderRadius: 8, border: "1px solid #E6E4DE", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><PLogo p={p} s={15} /></span>)}
            {(PROTO ? 10 : shown.length - 5) > 0 && <span className="mono" style={{ width: 28, height: 28, borderRadius: 8, background: "#F0EFEA", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#57564F" }}>+{PROTO ? 10 : shown.length - 5}</span>}
          </div>
          {spent > 0 && <div className="flex items-center justify-between" style={{ marginTop: 12, fontSize: 12, color: "#57564F" }}><span>Spent on searches</span><span className="mono" style={{ color: "#0B0C0A" }}>${spent.toFixed(2)}</span></div>}
        </Link>
      )}
    </aside>
  );
}

export function Header({ eyebrow, title, lead, actions, style }: { eyebrow?: ReactNode; title: ReactNode; lead?: ReactNode; actions?: ReactNode; style?: CSSProperties }) {
  return (
    <div className="flex items-end justify-between gap-8" style={{ ...style }}>
      <div className="min-w-0">
        {eyebrow && <div className="t-label" style={{ color: "#447D5D", marginBottom: 10 }}>{eyebrow}</div>}
        <h1 className="t-title">{title}</h1>
        {lead && <p className="t-lead" style={{ marginTop: 6 }}>{lead}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Desktop page: rail + content, using the full width of the screen. */
export function Frame({ nav, host, reading, switcher, children, pad = 40 }: { nav: Nav; host?: string; reading?: boolean; switcher?: boolean; children: ReactNode; wide?: boolean; pad?: number }) {
  return (
    <div className="v12" style={{ paddingLeft: 248, position: "relative", minHeight: "100vh" }}>
      <Rail nav={nav} host={host} reading={reading} switcher={switcher} />
      <main style={{ padding: `32px ${pad}px 48px` }}>{children}</main>
    </div>
  );
}

// ---------------------------------------------------------------- the phone frame (390 boards)
export function MFrame({ children, tabs, tab, title, bottom, dark, top = true, host: given }: { children: ReactNode; tabs?: boolean; tab?: "working" | "creators" | "make" | "results"; title?: ReactNode; bottom?: ReactNode; dark?: boolean; top?: boolean; host?: string }) {
  useD();
  const host = given ?? (PROTO ? "getnummo.com" : D.host ?? "Add your site");
  const pos = PROTO ? "absolute" : "fixed";
  return (
    <div className={`v12 phone`} style={{ width: PROTO ? 390 : "100%", minHeight: PROTO ? 844 : "100dvh", background: dark ? "#0B0C0A" : "#F7F7F2", color: dark ? "#F7F7F2" : "#0B0C0A", position: "relative", paddingBottom: (tabs ? 64 : 0) + (bottom ? 80 : 0) }}>
      {top && (
        <div className="flex items-center gap-2" style={{ height: 56, padding: "0 16px", borderBottom: dark ? "1px solid rgba(247,247,242,.1)" : "1px solid #E6E4DE", background: dark ? "#0B0C0A" : "#fff" }}>
          <PetriMark s={20} white={dark} />
          <Link to={to("/sites")} className="flex min-w-0 flex-1 items-center gap-2" style={{ marginLeft: 6, height: 34, padding: "0 10px 0 4px", borderRadius: 10, background: dark ? "rgba(247,247,242,.08)" : "#F0EFEA", color: "inherit", textDecoration: "none" }}>
            <SiteBadge host={host} size={24} /><span className="clamp1" style={{ fontSize: 13, fontWeight: 600 }}>{host}</span><CaretDown size={13} style={{ marginLeft: "auto" }} />
          </Link>
          <Link to={to("/search")} aria-label="Your search" style={{ width: 34, height: 34, display: "inline-flex", alignItems: "center", justifyContent: "center", color: "inherit" }}><ListIcon size={20} /></Link>
        </div>
      )}
      {title}
      {children}
      {bottom && <div style={{ position: pos, left: 0, right: 0, bottom: tabs ? 64 : 0, zIndex: 30, padding: "12px 16px 16px", background: dark ? "linear-gradient(180deg, rgba(11,12,10,0), #0B0C0A 30%)" : "linear-gradient(180deg, rgba(247,247,242,0), #F7F7F2 30%)" }}>{bottom}</div>}
      {tabs && (
        <div className="flex" style={{ position: pos, left: 0, right: 0, bottom: 0, height: 64, zIndex: 30, paddingBottom: PROTO ? 0 : "env(safe-area-inset-bottom)", background: dark ? "#0B0C0A" : "#fff", borderTop: dark ? "1px solid rgba(247,247,242,.1)" : "1px solid #E6E4DE" }}>
          {([["working", "Finds", <SquaresFour size={20} />], ["creators", "Creators", <UsersThree size={20} />], ["make", "Make", <FilmSlate size={20} />], ["results", "Results", <ChartBar size={20} />]] as const).map(([id, l, ic]) => (
            <Link key={id} to={to("/" + id)} className="flex flex-1 flex-col items-center justify-center gap-1" style={{ color: tab === id ? (dark ? "var(--sGood)" : "#447D5D") : dark ? "var(--sMuted)" : "#7C7A72", fontSize: 11, fontWeight: 600, textDecoration: "none" }}>{ic}{l}</Link>
          ))}
        </div>
      )}
    </div>
  );
}

/** The app picks the phone layout under 700px; Paper boards render each one on its own. */
export function Pick({ d: Desk, m: Mob }: { d: () => ReactNode; m?: () => ReactNode }) {
  const narrow = useNarrow();
  return <>{narrow && Mob && !PROTO ? Mob() : Desk()}</>;
}

export { ArrowRight, Check, Plus, Sparkle, MagnifyingGlass, House };

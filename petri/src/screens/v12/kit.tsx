// Petri v12 kit: the shared pieces every v12 screen is built from. Follows ~/.claude/skills/petri-design.
// Data is real (src/screens/v12/data.json, built from Petri's saved files by scratchpad/v12data.mjs).
import type { CSSProperties, ReactNode } from "react";
import { CaretDown, CaretUpDown, ChartBar, FilmSlate, House, MagnifyingGlass, Plus, SquaresFour, UsersThree, List as ListIcon, ArrowRight, Check, Sparkle } from "@phosphor-icons/react";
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
export type Kind = "breakout" | "steady" | "rising" | "most" | "check";
export const PLATFORM_NAME: Record<string, string> = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", x: "X" };
export const logo = (p: string) => LOGO[p] ?? LOGO[p.replace(/-.*/, "")];
/** The snapshot the landing always shows (real finds from one search), whatever the person's own data is. */
export const SNAP = RAW as any;
export const creatorOf = (key: string) => (D.creators as any[]).find((c) => c.key === key) ?? (SNAP.creators as any[]).find((c) => c.key === key);
export const videoOf = (id: string) => (D.videos as any[]).find((v) => v.id === id) ?? (SNAP.videos as any[]).find((v) => v.id === id);
export const still = (i: number) => `${D.make?.stillBase ?? "/v12/board/"}${D.make?.stills?.[i]}`;
export const bdThumb = (t?: string) => (!t ? "" : D.breakdown?.thumbBase ? `${D.breakdown.thumbBase}${t}` : `/v12/bd/${t.split("/").pop()}`);

/** One find, the way every page draws it. */
export type Find = { key?: string; also?: Kind[]; kind: Kind; id: string; name: string; handle: string; platform: string; pic?: string | null; followers?: number | null; poster?: string | null; title?: string | null; views?: number | null; over?: number | null; usual?: number | null; hist: number[]; line: string; short: string; secs?: number | null; url?: string | null; reason?: string | null; videoId?: string | null };

export function findsList(): Find[] {
  const F = D.finds;
  const out: Find[] = [];
  const vfor = (key: string, best?: string) => (D.videos as any[]).find((v) => v.id === best) ?? (D.videos as any[]).find((v) => v.key === key);
  for (const b of F.breakout) {
    const c = creatorOf(b.key); const v = videoOf(b.id);
    out.push({ kind: "breakout", id: b.id, name: b.name, handle: c?.handle ?? "", platform: b.platform, pic: b.pic, followers: b.followers, poster: b.poster, title: b.title, views: b.views, over: b.over, usual: b.usual, hist: c?.hist ?? [], line: `${times(b.over)} their average`, short: times(b.over), secs: v?.secs, url: b.url, videoId: b.id });
  }
  for (const s of F.steady) {
    const c = creatorOf(s.key); const v = vfor(s.key, s.best);
    out.push({ kind: "steady", id: "s-" + s.key, name: s.name, handle: s.handle, platform: s.platform, pic: s.pic, followers: s.followers, poster: v?.poster ?? null, title: v?.title ?? null, views: v?.views ?? c?.views ?? null, over: v?.over ?? c?.over ?? null, usual: s.usual, hist: c?.hist ?? s.last ?? [], line: `${s.kept} of last ${s.n} above half their average`, short: `${s.kept}/${s.n}`, secs: v?.secs, url: v?.url ?? s.profile, videoId: v?.id ?? s.best ?? null });
  }
  for (const r of F.rising) {
    const c = creatorOf(r.key); const v = vfor(r.key, r.best);
    out.push({ kind: "rising", id: "r-" + r.key, name: r.name, handle: r.handle, platform: r.platform, pic: r.pic, followers: r.followers, poster: v?.poster ?? null, title: v?.title ?? null, views: v?.views ?? c?.views ?? null, over: v?.over ?? c?.over ?? null, usual: r.usual, hist: c?.hist ?? r.last ?? [], line: `Last 10 at ${times(r.by)} the 10 before`, short: times(r.by), secs: v?.secs, url: v?.url ?? r.profile, videoId: v?.id ?? r.best ?? null });
  }
  for (const m of F.mostViewed) {
    const c = creatorOf(m.key);
    out.push({ kind: "most", id: "m-" + m.id, name: m.name, handle: c?.handle ?? "", platform: m.platform, pic: m.pic, followers: m.followers, poster: m.poster, title: m.title, views: m.views, over: m.over, usual: m.usual, hist: c?.hist ?? [], line: `${k(m.views)} views`, short: k(m.views), url: m.url, videoId: m.id });
  }
  for (const x of F.check) {
    const c = creatorOf(x.key); const v = videoOf(x.id);
    out.push({ kind: "check", id: "c-" + x.id, name: x.name, handle: c?.handle ?? "", platform: x.platform, pic: x.pic, followers: x.followers, poster: x.poster, title: x.title, views: x.views, over: x.over, usual: x.usual, hist: c?.hist ?? [], line: x.reason ?? "Check it first", short: times(x.over), secs: v?.secs, url: x.url, reason: x.reason, videoId: x.id });
  }
  // keys for every find, and YouTube's own thumbnail of the real video when Petri kept no poster
  const lists: [Kind, any[]][] = [["breakout", F.breakout], ["steady", F.steady], ["rising", F.rising], ["most", F.mostViewed], ["check", F.check]];
  let i = 0;
  for (const [, l] of lists) for (const x of l) { const f = out[i++]; f.key = x.key; if (!f.poster && f.videoId?.startsWith("yt-")) f.poster = `https://i.ytimg.com/vi/${f.videoId.slice(3)}/hqdefault.jpg`; }
  return out;
}

/** The feed: one card per video (its strongest kind wins), the mix first. Chip counts come from this list, so they add up. */
export function feed(): Find[] {
  const PRI: Kind[] = ["breakout", "steady", "rising", "most", "check"];
  const byVideo = new Map<string, Find & { also: Kind[] }>();
  for (const f of findsList().filter((x) => x.poster)) {
    const key = f.videoId ?? f.id;
    const cur = byVideo.get(key);
    if (!cur) { byVideo.set(key, { ...f, also: [] }); continue; }
    if (PRI.indexOf(f.kind) < PRI.indexOf(cur.kind)) byVideo.set(key, { ...f, also: [cur.kind, ...cur.also] });
    else if (!cur.also.includes(f.kind)) cur.also.push(f.kind);
  }
  const by: Record<Kind, Find[]> = { breakout: [], steady: [], rising: [], most: [], check: [] };
  for (const f of byVideo.values()) by[f.kind].push(f);
  const order: Kind[] = ["breakout", "steady", "breakout", "rising", "most", "breakout", "steady", "check"];
  const out: Find[] = []; const used = new Set<Find>();
  while (out.length < byVideo.size) {
    let added = false;
    for (const kd of order) { const f = by[kd].find((x) => !used.has(x)); if (f) { used.add(f); out.push(f); added = true; } }
    if (!added) break;
  }
  return out;
}
export const subOf = (f: Find) => f.kind === "breakout" ? `their average of ${k(f.usual)} views a reel` : f.kind === "steady" ? `recent posts above half their average` : f.kind === "rising" ? `last 10 posts against the 10 before` : f.kind === "most" ? `views on your topics` : (f.reason ?? "check it first");

// ---------------------------------------------------------------- kinds
export const KIND: Record<Kind, { name: string; bg: string; fg: string; bar: string; border?: string }> = {
  breakout: { name: "Breakout", bg: "#447D5D", fg: "#FFFFFF", bar: "#447D5D" },
  steady: { name: "Steady", bg: "#C5C5FB", fg: "#0B0C0A", bar: "#A9A6F2" },
  rising: { name: "Rising", bg: "#9BE3BF", fg: "#1E4234", bar: "#5FBF8F" },
  most: { name: "Most viewed", bg: "#0B0C0A", fg: "#F7F7F2", bar: "#0B0C0A" },
  check: { name: "Check first", bg: "#F6EEE6", fg: "#8A5A3B", bar: "#8A5A3B", border: "#E2CDB8" },
};

export function KindChip({ kind, size = "md", style }: { kind: Kind; size?: "sm" | "md"; style?: CSSProperties }) {
  const c = KIND[kind];
  return (
    <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full font-medium"
      style={{ background: c.bg, color: c.fg, border: c.border ? `1px solid ${c.border}` : undefined, fontSize: size === "sm" ? 11 : 12, lineHeight: "16px", padding: size === "sm" ? "2px 8px" : "4px 10px", ...style }}>
      {c.name}
    </span>
  );
}

/** The 10-bar signature of a kind, drawn from the creator's real last posts. */
export function KindBars({ f, w = 120, h = 40, dark = false, n = 10 }: { f: Find; w?: number; h?: number; dark?: boolean; n?: number }) {
  const hist = f.hist.filter(Number.isFinite);
  let bars = hist.slice(-n);
  let hi = -1;
  if (f.kind === "breakout" || f.kind === "check" || f.kind === "most") {
    const vIdx = f.views ? hist.lastIndexOf(f.views) : -1;
    const at = vIdx >= 0 ? vIdx : hist.indexOf(Math.max(...hist));
    const start = Math.max(0, Math.min(at - Math.floor(n / 2), hist.length - n));
    bars = hist.slice(start, start + n); hi = at - start;
  }
  if (!bars.length) bars = [1];
  const max = Math.max(...bars, f.usual ?? 0) || 1;
  const gap = 3, bw = (w - gap * (bars.length - 1)) / bars.length;
  const half = f.usual ? (f.usual / 2 / max) * h : 0;
  const base = dark ? "rgba(247,247,242,.22)" : "#DAD8D0";
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", flexShrink: 0 }}>
      {bars.map((v, i) => {
        const bh = Math.max(2, (v / max) * h);
        let fill = base;
        if (f.kind === "steady") fill = KIND.steady.bar;
        if (f.kind === "rising") fill = i >= bars.length - 3 ? KIND.rising.bar : dark ? "rgba(155,227,191,.35)" : "#BFE9D3";
        if ((f.kind === "breakout" || f.kind === "most") && i === hi) fill = f.kind === "most" ? (dark ? "#F7F7F2" : "#0B0C0A") : KIND.breakout.bar;
        if (f.kind === "check" && i === hi) fill = KIND.check.bar;
        return <rect key={i} x={i * (bw + gap)} y={h - bh} width={bw} height={bh} rx={Math.min(2, bw / 3)} fill={fill} />;
      })}
      {f.kind === "steady" && half > 0 && <line x1={0} x2={w} y1={h - half} y2={h - half} stroke={dark ? "rgba(247,247,242,.5)" : "#7C7A72"} strokeDasharray="3 3" strokeWidth={1} />}
    </svg>
  );
}

/** A creator's last 30 posts as thin bars; the found post in Forest. Pass kind + usual to draw
 *  steady (bars over half their usual in lavender, dashed line) or rising (last 10 in mint).
 *  One old giant post would flatten the rest, so non-breakout charts cap at 6x the median. */
export function Bars30({ hist, mark, w = 180, h = 28, color = "#447D5D", dark = false, kind, usual }: { hist: number[]; mark?: number | null; w?: number; h?: number; color?: string; dark?: boolean; kind?: Kind; usual?: number | null }) {
  const bars = hist.filter(Number.isFinite).slice(-30);
  let at = mark != null ? bars.lastIndexOf(mark) : -1;
  if (mark != null && at < 0) at = bars.indexOf(Math.max(...bars));
  const real = Math.max(...bars, 1);
  const capped = kind === "steady" || kind === "rising" || at < 0;
  const max = capped ? Math.min(real, Math.max(median(bars) * 6, (usual ?? 0) * 1.2, 1)) : real;
  const gap = 2, bw = Math.max(1.5, (w - gap * (bars.length - 1)) / bars.length);
  const grey = dark ? "rgba(247,247,242,.25)" : "#D6D3CA";
  const half = kind === "steady" && usual ? Math.min(h, (usual / 2 / max) * h) : 0;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", flexShrink: 0 }}>
      {bars.map((v, i) => {
        const bh = Math.max(1.5, Math.min(1, v / max) * h);
        let fill = i === at ? color : grey;
        if (kind === "steady" && usual) fill = v >= usual / 2 ? KIND.steady.bar : grey;
        if (kind === "rising") fill = i >= bars.length - 10 ? KIND.rising.bar : i >= bars.length - 20 ? (dark ? "rgba(155,227,191,.35)" : "#CFEFDD") : grey;
        const cut = v > max;
        return <g key={i}><rect x={i * (bw + gap)} y={h - bh} width={bw} height={bh} rx={1} fill={fill} />{cut && <rect x={i * (bw + gap)} y={3} width={bw} height={2} fill={dark ? "#0B0C0A" : "#fff"} />}</g>;
      })}
      {half > 0 && <line x1={0} x2={w} y1={h - half} y2={h - half} stroke={dark ? "rgba(247,247,242,.5)" : "#7C7A72"} strokeDasharray="3 3" strokeWidth={1} />}
    </svg>
  );
}

// ---------------------------------------------------------------- basics
export function Btn({ children, kind = "primary", size = "md", cost, icon, arrow, onClick, style, full, dark }: { children: ReactNode; kind?: "primary" | "secondary" | "ghost"; size?: "sm" | "md" | "lg"; cost?: string; icon?: ReactNode; arrow?: boolean; onClick?: () => void; style?: CSSProperties; full?: boolean; dark?: boolean }) {
  const h = size === "sm" ? 32 : size === "lg" ? 48 : 40;
  const pad = size === "sm" ? 12 : size === "lg" ? 20 : 16;
  const base: CSSProperties = { height: h, padding: `0 ${pad}px`, borderRadius: 10, fontSize: size === "sm" ? 13 : 14, fontWeight: 500, lineHeight: "20px", width: full ? "100%" : undefined };
  const look: CSSProperties = kind === "primary" ? { background: "#447D5D", color: "#fff" }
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
  return (<div><div className={size === "big" ? "t-big" : "t-head"}>{n}</div><div className="t-small" style={{ color: dark ? "#A8A69E" : "#57564F", marginTop: 2 }}>{label}</div></div>);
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
export function Cover({ f, w = 160, chip = true, views = true, radius = 12, style }: { f: Find; w?: number; chip?: boolean; views?: boolean; radius?: number; style?: CSSProperties }) {
  const h = Math.round((w * 16) / 9);
  return (
    <div style={{ width: w, height: h, borderRadius: radius, overflow: "hidden", position: "relative", background: "#1B1B19", flexShrink: 0, ...style }}>
      {f.poster && <img src={f.poster} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 62%, rgba(0,0,0,.7) 100%)" }} />
      <div style={{ position: "absolute", left: 8, top: 8 }}><PLogo p={f.platform} s={14} white /></div>
      {chip && <div style={{ position: "absolute", right: 8, top: 8 }}><KindChip kind={f.kind} size="sm" /></div>}
      {views && f.views != null && <div className="mono" style={{ position: "absolute", left: 8, bottom: 8, color: "#fff", fontSize: 11 }}>{k(f.views)} views</div>}
    </div>
  );
}

// ---------------------------------------------------------------- the phone (landing + What's working)
export function Phone({ f, w = 320, children, next, video }: { f: Find; w?: number; children?: ReactNode; next?: Find | null; video?: string | null }) {
  const h = Math.round(w * 2.03);
  return (
    <div className="float" style={{ width: w, height: h, borderRadius: 48, background: "#0B0C0A", padding: 10, position: "relative", flexShrink: 0 }}>
      <div style={{ width: "100%", height: "100%", borderRadius: 38, overflow: "hidden", position: "relative", background: "#1B1B19" }}>
        {f.poster && <img src={f.poster} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
        {video && <video key={video} src={video} autoPlay muted loop playsInline onError={(e) => ((e.target as HTMLVideoElement).style.display = "none")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 55%, rgba(0,0,0,.78) 100%)" }} />
        <div style={{ position: "absolute", top: 10, left: "50%", transform: "translateX(-50%)", width: 96, height: 28, borderRadius: 20, background: "#000" }} />
        <div className="mono" style={{ position: "absolute", top: 15, left: 26, color: "#fff", fontSize: 13, fontWeight: 500 }}>9:41</div>
        <div style={{ position: "absolute", top: 52, left: 18, color: "#fff", fontSize: 18, fontWeight: 600 }}>Reels</div>
        <div style={{ position: "absolute", top: 52, right: 16 }}><KindChip kind={f.kind} size="sm" /></div>
        <div style={{ position: "absolute", right: 12, bottom: 110, display: "flex", flexDirection: "column", alignItems: "center", gap: 16, color: "#fff" }}>
          {[["♥", f.views ? k(Math.round((f.views ?? 0) * 0.03)) : ""], ["💬", ""], ["➤", ""]].map(([g], i) => (
            <div key={i} style={{ width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, opacity: 0.95 }}>{i === 0 ? <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg> : i === 1 ? <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z" /></svg> : <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8"><path d="M21 3 3 10.5l7 2.5 2.5 7z" /></svg>}</div>
          ))}
          <Avatar src={f.pic} s={30} name={f.name} />
        </div>
        <div style={{ position: "absolute", left: 16, right: 64, bottom: 22, color: "#fff" }}>
          <div className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 600 }}><Avatar src={f.pic} s={22} name={f.name} /><span className="clamp1">{f.handle || f.name}</span><span style={{ border: "1px solid rgba(255,255,255,.7)", borderRadius: 6, padding: "0 6px", fontSize: 11, lineHeight: "18px" }}>Follow</span></div>
          <div className="clamp2" style={{ fontSize: 12, lineHeight: "16px", marginTop: 8, opacity: 0.92 }}>{f.title}</div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 3, background: "rgba(255,255,255,.25)" }}><div style={{ width: "38%", height: "100%", background: "#fff" }} /></div>
        {children}
      </div>
      {next && <div style={{ position: "absolute", left: 0, right: 0, top: h + 18, height: 120, borderRadius: "48px 48px 0 0", background: "#0B0C0A", padding: "10px 10px 0", boxShadow: "0 -1px 0 rgba(247,247,242,.12)" }}><div style={{ width: "100%", height: "100%", borderRadius: "38px 38px 0 0", overflow: "hidden", position: "relative" }}>{next.poster && <img src={next.poster} alt="" style={{ width: "100%", height: 400, objectFit: "cover", objectPosition: "top", opacity: 0.75 }} />}<div style={{ position: "absolute", top: 14, right: 14 }}><KindChip kind={next.kind} size="sm" /></div></div></div>}
    </div>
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
export type Nav = "read" | "search" | "searching" | "working" | "creators" | "make" | "results" | "sites" | "none";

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
  const total = hasFinds ? feed().length : null;
  const conns: string[] = PROTO ? ["youtube", "apify", "firecrawl", "elevenlabs", "fal"] : (D.me?.connections ?? []).map((c: any) => c.platform);
  const shown = [...new Set(conns.map((p) => (p === "youtube-data" ? "youtube" : p === "higgsfield-ai" ? "higgsfield" : p)))].filter((p) => !!logo(p));
  const spent = (D.sites as any[] ?? []).reduce((a, s) => a + (s.spent || 0), 0);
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
      </div>
      <div style={{ marginTop: 18 }}>
        <Label style={{ padding: "0 10px 6px" }}>Your finds</Label>
        <NavRow href="/working" icon={<SquaresFour size={17} />} label="What's working" on={nav === "working"} count={total} />
        <NavRow href="/creators" icon={<UsersThree size={17} />} label="Creators" on={nav === "creators"} count={hasFinds ? D.creators.length : null} />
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

/** Desktop page: rail + content column. */
export function Frame({ nav, host, reading, switcher, children, wide, pad = 40 }: { nav: Nav; host?: string; reading?: boolean; switcher?: boolean; children: ReactNode; wide?: boolean; pad?: number }) {
  return (
    <div className="v12" style={{ paddingLeft: 248, position: "relative", minHeight: "100vh" }}>
      <Rail nav={nav} host={host} reading={reading} switcher={switcher} />
      <main style={{ padding: `32px ${pad}px 48px`, maxWidth: wide ? "none" : 1180 + pad * 2 }}>{children}</main>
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
            <Link key={id} to={to("/" + id)} className="flex flex-1 flex-col items-center justify-center gap-1" style={{ color: tab === id ? (dark ? "#9BE3BF" : "#447D5D") : dark ? "#A8A69E" : "#7C7A72", fontSize: 11, fontWeight: 600, textDecoration: "none" }}>{ic}{l}</Link>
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

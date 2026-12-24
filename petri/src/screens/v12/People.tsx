// Creators: every measured creator, grouped by what their own last 30 posts say (breakout, steady, rising),
// and one creator open in a side sheet with a Gmail draft to ask them for a video. Real data only.
// Everything reads D at call time (rowsOf), so the app shows the person's own creators and the Paper
// boards (paths under /v12) keep the snapshot. Filters live in the URL (?kind=&p=&size=&email=1).
import type { CSSProperties, ReactNode } from "react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUpRight, CaretDown, CaretUp, Check, EnvelopeSimple, LockSimple, Minus, X, ArrowsOutSimple, SlidersHorizontal } from "@phosphor-icons/react";
import { Ascii, Avatar, Bars30, Btn, Chip, D, Frame, Header, KIND, KindChip, type Kind, Label, MFrame, PLogo, PLATFORM_NAME, PROTO, k, median, mmss, times, to, useD, videoOf, MagnifyingGlass } from "./kit";
import { authorizeUrl, creators as creatorsApi, loadView } from "./live";

// ---------------------------------------------------------------- data (read at call time)
/** A creator's kinds in strength order; "usual" = measured, nothing stood out. Each creator is counted once, by its first kind. */
export type PK = Kind | "usual";
const FD = () => (D.finds ?? {}) as any;
const L = (x: any): any[] => (Array.isArray(x) ? x : []);
const has = (list: any, key: string) => L(list).find((x) => x.key === key);
/** Petri's check reasons say "Usual"; on screen it is always "average". */
const reasonOf = (x: any) => String(x?.reason ?? "Check it first").replace(/^Usual/, "Average");

export type CRow = { c: any; kinds: Kind[]; pk: PK; n: string; m: string; line: string; sort: number; cover: string | null; views: number | null };

export function rowOf(c: any): CRow {
  const F = FD();
  const b = has(F.breakout, c.key), s = has(F.steady, c.key), r = has(F.rising, c.key), x = has(F.check, c.key);
  const kinds = [b && "breakout", s && "steady", r && "rising", x && "check"].filter(Boolean) as Kind[];
  const pk: PK = kinds[0] ?? "usual";
  const v = videoOf(c.best);
  const mv = L(F.mostViewed).find((m) => m.key === c.key && m.poster);
  // YouTube's own thumbnail of their real best video when Petri kept no poster for it.
  const yt = c.platform === "youtube" && String(c.best ?? "").startsWith("yt-") ? `https://i.ytimg.com/vi/${String(c.best).slice(3)}/hqdefault.jpg` : null;
  const cover = v?.poster ?? mv?.poster ?? (b?.poster || null) ?? yt;
  const base = { c, kinds, pk, cover, views: c.views ?? null };
  if (pk === "breakout") return { ...base, n: times(b.over), m: "their average", line: `${times(b.over)} their average`, sort: b.over };
  if (pk === "steady") return { ...base, n: `${s.kept}/${s.n}`, m: "above half", line: `${s.kept} of ${s.n} above half their average`, sort: s.share * 100 + s.kept };
  if (pk === "rising") return { ...base, n: times(r.by), m: "lately", line: `${times(r.by)} · last 10 vs the 10 before`, sort: r.by };
  if (pk === "check") return { ...base, n: times(x.over), m: reasonOf(x), line: reasonOf(x), sort: x.over };
  return { ...base, n: times(c.over), m: "best post", line: `Best post ${times(c.over)} their average`, sort: c.over ?? 0 };
}

let memo: { d: any; rows: CRow[] } = { d: null, rows: [] };
/** Every measured creator of the data loaded now (the snapshot on Paper boards, the person's own in the app). */
export function rowsOf(): CRow[] {
  if (!PROTO && !D.loaded) return []; // the app never shows the bundled snapshot while its own data loads
  if (memo.d !== D) memo = { d: D, rows: L(D.creators).map(rowOf) };
  return memo.rows;
}
/** One creator's row by key, from the data loaded now. */
export const rowByKey = (key?: string | null) => (key ? rowsOf().find((r) => r.c.key === key) : undefined);
/** Kept for Working.tsx's import until it moves to rowByKey(key): reads the data loaded now, never a frozen copy. */
export const ROWS = { find: (p: (r: CRow) => boolean) => rowsOf().find(p) };
export const byKind = (pk: PK, rows: CRow[] = rowsOf()) => rows.filter((r) => r.pk === pk).sort((a, b) => b.sort - a.sort);

/** The one-line reading of a creator for one kind (a breakout who is also steady reads as steady in the Steady list). */
export function lineOf(r: CRow, kd: PK): string {
  const F = FD(), key = r.c.key;
  if (kd === "breakout") { const b = has(F.breakout, key); return b ? `${times(b.over)} their average` : r.line; }
  if (kd === "steady") { const s = has(F.steady, key); return s ? `${s.kept} of ${s.n} above half their average` : r.line; }
  if (kd === "rising") { const x = has(F.rising, key); return x ? `${times(x.by)} · last 10 vs the 10 before` : r.line; }
  if (kd === "check") { const x = has(F.check, key); return x ? reasonOf(x) : r.line; }
  return r.line;
}
function sortFor(r: CRow, kd: PK): number {
  const F = FD(), key = r.c.key;
  if (kd === "breakout") return has(F.breakout, key)?.over ?? 0;
  if (kd === "steady") { const s = has(F.steady, key); return s ? s.share * 100 + s.kept : 0; }
  if (kd === "rising") return has(F.rising, key)?.by ?? 0;
  if (kd === "check") return has(F.check, key)?.over ?? 0;
  return r.sort;
}

export const followersOf = (c: any) => `${k(c.followers)} ${c.platform === "youtube" ? "subscribers" : "followers"}`;

/** A business email is never shown whole: first letter + domain, or where Petri found it. */
const EMAIL = /([A-Z0-9•][A-Z0-9._%+•-]*)@([A-Z0-9.-]+\.[A-Z]{2,})/i; // • = an address the data already masks
export const maskEmail = (e: string) => { const m = String(e).match(EMAIL); return m ? `${m[1][0]}•••@${m[2]}` : "Email found"; };
/** Any email inside a bio, masked the same way. */
export const maskText = (s: string) => String(s ?? "").replace(new RegExp(EMAIL.source, "gi"), (_: string, a: string, d: string) => `${a[0]}•••@${d}`);
export function maskedEmail(c: any): { to: string; from: string } | null {
  if (!c.hasEmail) return null;
  const m = String(c.bio ?? "").match(EMAIL);
  if (m) return { to: `${m[1][0]}•••@${m[2]}`, from: "From their bio" };
  if (c.emailFrom === "hunter") return { to: "Email found by Hunter", from: "Hidden until saved" };
  return { to: "Email in their bio", from: "From their bio" };
}

const RULE: Record<PK, string> = {
  breakout: "A post at 5× their average or more",
  steady: "8 of their last 10 at half their average",
  rising: "Last 10 at 1.5× the 10 before",
  most: "",
  check: "Too little history, or few likes for the views",
  usual: "No breakout, steady or rising pattern",
};
const KIND_CHIPS: [PK, string][] = [["breakout", "Breakout"], ["steady", "Steady"], ["rising", "Rising"], ["check", "Check first"], ["usual", "Nothing stood out"]];
const PLAT_ORDER = ["instagram", "youtube", "tiktok", "x"];

// ---------------------------------------------------------------- filters (in the URL, so the list stays put behind an open creator)
type KindF = PK | "all";
type SizeF = "any" | "small" | "mid" | "big";
const SIZES: [SizeF, string, (n: number) => boolean][] = [
  ["any", "Any size", () => true],
  ["small", "Under 10K", (n) => n < 1e4],
  ["mid", "10K to 100K", (n) => n >= 1e4 && n < 1e5],
  ["big", "100K or more", (n) => n >= 1e5],
];
export type Flt = { kind: KindF; plat: string | null; size: SizeF; email: boolean };
const CLEAR: Flt = { kind: "all", plat: null, size: "any", email: false };

function useFlt(): [Flt, (patch: Partial<Flt>) => void] {
  const [sp, setSp] = useSearchParams();
  const kind = sp.get("kind") as KindF | null;
  const size = sp.get("size") as SizeF | null;
  const f: Flt = {
    kind: kind && KIND_CHIPS.some(([kd]) => kd === kind) ? kind : "all",
    plat: sp.get("p"),
    size: size && SIZES.some(([s]) => s === size) ? size : "any",
    email: sp.get("email") === "1",
  };
  const set = (patch: Partial<Flt>) => {
    if (PROTO) return;
    const n = { ...f, ...patch };
    const q = new URLSearchParams();
    if (n.kind !== "all") q.set("kind", n.kind);
    if (n.plat) q.set("p", n.plat);
    if (n.size !== "any") q.set("size", n.size);
    if (n.email) q.set("email", "1");
    setSp(q, { replace: true });
  };
  return [f, set];
}
const sizeOk = (r: CRow, s: SizeF) => SIZES.find(([id]) => id === s)![2](r.c.followers ?? 0);
const passBase = (r: CRow, f: Flt, skip?: "plat" | "size" | "email") =>
  (skip === "plat" || !f.plat || r.c.platform === f.plat) && (skip === "size" || sizeOk(r, f.size)) && (skip === "email" || !f.email || !!r.c.hasEmail);
const passKind = (r: CRow, kd: KindF) => kd === "all" || (kd === "usual" ? r.pk === "usual" : r.kinds.includes(kd as Kind));

function useMinWidth(px: number) {
  const q = `(min-width: ${px}px)`;
  const [n, setN] = useState(() => typeof matchMedia !== "undefined" && matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q); const f = () => setN(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, [q]);
  return n;
}

// ---------------------------------------------------------------- drafts already saved (GET /api/outreach)
let OUT: any[] | null = null;
let outVer = 0;
const outSubs = new Set<() => void>();
async function loadOutreach() {
  if (PROTO) return;
  try { const j: any = await creatorsApi.outreach(); OUT = L(j?.outreach); } catch { OUT = OUT ?? []; }
  outVer++; outSubs.forEach((f) => f());
}
/** Creators the person already has a Gmail draft for, on this site: key -> { at, subject }. */
function useOutreach(): Map<string, any> {
  useSyncExternalStore((cb) => { outSubs.add(cb); return () => outSubs.delete(cb); }, () => outVer);
  useEffect(() => { if (!PROTO && OUT === null) loadOutreach(); }, []);
  const m = new Map<string, any>();
  for (const o of OUT ?? []) if ((!o.host || o.host === D.host) && !m.has(o.handle)) m.set(o.handle, o);
  return m;
}

// ---------------------------------------------------------------- small pieces
export function UsualChip({ size = "md" }: { size?: "sm" | "md" }) {
  return <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full font-medium" style={{ background: "#F0EFEA", color: "#57564F", fontSize: size === "sm" ? 11 : 12, lineHeight: "16px", padding: size === "sm" ? "2px 8px" : "4px 10px" }}>Nothing stood out</span>;
}
export const PChip = ({ pk, size = "sm" }: { pk: PK; size?: "sm" | "md" }) => (pk === "usual" ? <UsualChip size={size} /> : <KindChip kind={pk} size={size} />);

/** Their 30-post signature: the kit's Bars30. A breakout's found post is often not among the 30 others
 *  Petri measured them on; then it stands after a small gap, on the same scale, in Forest. */
export function Sig({ r, w, h, dark, detail, fluid }: { r: CRow; w: number; h: number; dark?: boolean; detail?: boolean; fluid?: boolean }) {
  const c = r.c;
  const hist: number[] = (c.hist ?? []).filter(Number.isFinite).slice(-30);
  const kind = r.pk === "usual" ? undefined : r.pk;
  const color = r.pk === "usual" ? "#A8A69E" : KIND[r.pk].bar;
  const outside = (r.pk === "breakout" || r.pk === "check") && r.views != null && hist.lastIndexOf(r.views) < 0;
  if (detail) return <SigDetail r={r} w={w} h={h} hist={hist} outside={outside} color={color} fluid={fluid && !PROTO} />;
  if (!outside) return <Bars30 hist={hist} mark={r.views} w={w} h={h} color={color} kind={kind} usual={c.usual} dark={dark} />;
  const n = hist.length + 1, gap = 2, sep = 6;
  const bw = Math.max(1.5, (w - sep - gap * (n - 1)) / n);
  const max = Math.max(...hist, r.views!, 1);
  const grey = dark ? "rgba(247,247,242,.25)" : "#D6D3CA";
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", flexShrink: 0 }}>
      {hist.map((v, i) => { const bh = Math.max(1.5, (v / max) * h); return <rect key={i} x={i * (bw + gap)} y={h - bh} width={bw} height={bh} rx={1} fill={grey} />; })}
      <rect x={w - bw} y={0} width={bw} height={h} rx={1} fill={color} />
    </svg>
  );
}

/** A creator's 30-post signature, every kind at once. Their rhythm sits on the kit's capped scale (max of 6×
 *  median and 1.2× their average; taller posts get the kit's white cut notch): steady bars in lavender over a
 *  dashed half-average line, rising's last 10 in mint. A find bigger than that scale rises above it (the top 30% is kept
 *  for it), in its kind's colour, notched as cut. If it is not among the 30 others, it stands after a small gap.
 *  `fluid` (the app) stretches it to its box's width. */
function SigDetail({ r, w, h, hist, outside, color, fluid }: { r: CRow; w: number; h: number; hist: number[]; outside: boolean; color: string; fluid?: boolean }) {
  const c = r.c, usual = c.usual ?? 0;
  const steady = r.kinds.includes("steady"), rising = r.kinds.includes("rising");
  const at = !outside && r.views != null ? hist.lastIndexOf(r.views) : -1;
  const n = Math.max(1, hist.length + (outside ? 1 : 0)), gap = 2, sep = outside ? 6 : 0;
  const bw = Math.max(1.5, (w - sep - gap * (n - 1)) / n);
  const cap = Math.min(Math.max(...hist, 1), Math.max(median(hist) * 6, usual * 1.2, 1));
  const find = r.views ?? 0;
  const soars = (r.pk === "breakout" || r.pk === "check") && find > cap && (outside || at >= 0);
  const top = soars ? h * 0.7 : h; // height the capped scale maps to
  const half = steady && usual ? Math.min(top, (usual / 2 / cap) * top) : 0;
  const bar = (x: number, v: number, fill: string, key: string | number, isFind?: boolean) => {
    const bh = isFind && soars ? h : Math.max(1.5, Math.min(1, v / cap) * top);
    const cut = isFind ? soars : v > cap;
    return <g key={key}><rect x={x} y={h - bh} width={bw} height={bh} rx={1} fill={fill} />{cut && <rect x={x} y={h - bh + 3} width={bw} height={2} fill="#fff" />}</g>;
  };
  return (
    <svg width={fluid ? "100%" : w} height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio={fluid ? "none" : undefined} style={{ display: "block", flexShrink: 0 }}>
      {hist.map((v, i) => bar(i * (bw + gap), v, i === at ? color : steady && v >= usual / 2 ? KIND.steady.bar : rising && i >= hist.length - 10 ? KIND.rising.bar : rising && i >= hist.length - 20 ? "#CFEFDD" : "#D6D3CA", i, i === at))}
      {outside && bar(w - bw, find, color, "find", true)}
      {half > 0 && <line x1={0} x2={w - (outside ? bw + sep : 0)} y1={h - half} y2={h - half} stroke="#7C7A72" strokeDasharray="3 3" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}

/** Their best on-topic video, as a small 9:16 cover. */
export function Thumb({ r, w = 54, radius = 10, style, children, src }: { r: CRow; w?: number; radius?: number; style?: CSSProperties; children?: ReactNode; src?: string | null }) {
  const h = Math.round((w * 16) / 9);
  const [bad, setBad] = useState<string | null>(null);
  const img = (src ?? r.cover) || null;
  const show = img && bad !== img ? img : null;
  return (
    <div style={{ width: w, height: h, borderRadius: radius, overflow: "hidden", position: "relative", background: "#1B1B19", flexShrink: 0, ...style }}>
      {show
        ? <img src={show} alt="" onError={() => setBad(show)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        : r.c.pic && <img src={r.c.pic} alt="" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = "none"; }} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: "blur(10px) saturate(1.1) brightness(.75)", transform: "scale(1.4)" }} />}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 60%, rgba(0,0,0,.55) 100%)" }} />
      <div style={{ position: "absolute", left: 6, top: 6 }}><PLogo p={r.c.platform} s={w > 80 ? 14 : 11} white /></div>
      {!show && r.views != null && <div className="mono" style={{ position: "absolute", left: 6, right: 4, bottom: 6, color: "#fff", fontSize: 10 }}>{k(r.views)}</div>}
      {children}
    </div>
  );
}

const fmtDate = (s?: string | null) => (s ? new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");

const AskLink = ({ dim, drafted }: { dim?: boolean; drafted?: any }) => drafted
  ? <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap" style={{ fontSize: 13, fontWeight: 500, color: "#447D5D", height: 24 }}><Check size={14} weight="bold" />Draft saved</span>
  : (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap" style={{ fontSize: 13, fontWeight: 500, color: dim ? "#57564F" : "#0B0C0A", height: 24 }}>
      <EnvelopeSimple size={15} />Ask for a video
    </span>
  );

const press = (fn?: () => void) => (fn ? {
  role: "button", tabIndex: 0, onClick: fn,
  onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } },
} : {});

/** One creator, the way every Creators view draws them. In the app the whole card opens them. */
export function CreatorCard({ r, on, style, kind, onOpen, drafted }: { r: CRow; on?: boolean; style?: CSSProperties; kind?: PK; onOpen?: () => void; drafted?: any }) {
  const c = r.c;
  const kd = kind ?? r.pk;
  const line = kd !== r.pk ? lineOf(r, kd) : r.line;
  return (
    <div {...press(onOpen)} className={`card flex${onOpen ? " v12-hover" : ""}`} style={{ gap: 12, padding: "10px 12px", cursor: onOpen ? "pointer" : undefined, borderColor: on ? "#447D5D" : undefined, boxShadow: on ? "0 0 0 1px #447D5D" : undefined, ...style }}>
      <Thumb r={r} w={54} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-1.5" style={{ height: 20 }}>
          <Avatar src={c.pic} s={18} name={c.name} />
          <span className="clamp1" style={{ fontSize: 14, fontWeight: 600, lineHeight: "20px" }}>{c.name}</span>
          <PLogo p={c.platform} s={12} />
          {c.hasEmail && <EnvelopeSimple size={13} color="#57564F" style={{ flexShrink: 0 }} />}
        </div>
        <div className="flex items-baseline gap-2" style={{ marginTop: 1, height: 18 }}>
          <span className="t-small muted clamp1 min-w-0 flex-1"><span className="mono" style={{ fontSize: 12 }}>{k(c.followers)}</span> {c.platform === "youtube" ? "subscribers" : "followers"}</span>
          <span className="shrink-0 whitespace-nowrap"><span className="mono" style={{ fontSize: 13, fontWeight: 500 }}>{k(c.usual)}</span><span className="t-tiny faint"> avg views / reel</span></span>
        </div>
        <div style={{ marginTop: 6 }}><Sig r={r} w={266} h={24} detail fluid /></div>
        <div className="mono clamp1" style={{ fontSize: 12, lineHeight: "16px", marginTop: 4, color: kd === "check" ? KIND.check.fg : "#0B0C0A" }}>{line}</div>
        <div className="flex items-center gap-1" style={{ marginTop: 6, minWidth: 0, overflow: PROTO ? undefined : "hidden" }}>
          {r.kinds.length ? r.kinds.map((x) => <KindChip key={x} kind={x} size="sm" />) : <UsualChip size="sm" />}
          <div className="flex-1" />
          <AskLink dim={!c.hasEmail} drafted={drafted} />
        </div>
      </div>
    </div>
  );
}

type Open = ((r: CRow) => void) | undefined;

/** Check first and Nothing stood out: compact rows in two columns, still measured, kept out of the way. */
function Group({ pk, rows, open, cols = 2 }: { pk: PK; rows: CRow[]; open?: Open; cols?: 1 | 2 }) {
  const half = Math.ceil(rows.length / cols);
  const parts = cols === 2 ? [rows.slice(0, half), rows.slice(half)] : [rows];
  return (
    <div>
      <LaneHead pk={pk} />
      <div className="card grid" style={{ gridTemplateColumns: cols === 2 ? "1fr 1fr" : "1fr", padding: "2px 0" }}>
        {parts.map((col, ci) => (
          <div key={ci} className="min-w-0" style={{ borderLeft: ci ? "1px solid #F0EFEA" : "none" }}>
            {col.map((r, i) => <GroupRow key={r.c.key} r={r} pk={pk} first={i === 0} open={open} />)}
          </div>
        ))}
      </div>
    </div>
  );
}
function GroupRow({ r, pk, first, open }: { r: CRow; pk: PK; first: boolean; open?: Open }) {
  return (
    <div {...press(open && (() => open(r)))} className={`flex items-center gap-2.5${open ? " v12-row" : ""}`} style={{ height: 46, padding: "0 14px", borderTop: first ? "none" : "1px solid #F0EFEA", cursor: open ? "pointer" : undefined }}>
      <Avatar src={r.c.pic} s={28} name={r.c.name} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5"><span className="clamp1" style={{ fontSize: 13, fontWeight: 600, lineHeight: "18px" }}>{r.c.name}</span><PLogo p={r.c.platform} s={11} /></div>
        <div className="clamp1" style={{ fontSize: 12, lineHeight: "16px", color: "#7C7A72" }}>{pk === "check" ? r.m : followersOf(r.c)}</div>
      </div>
      <div className="shrink-0 text-right">
        <div className="mono" style={{ fontSize: 12, lineHeight: "16px" }}>{k(r.c.usual)}</div>
        <div className="t-tiny faint">avg views</div>
      </div>
    </div>
  );
}

function LaneHead({ pk }: { pk: PK }) {
  return (
    <div className="flex items-center gap-2" style={{ padding: "0 2px 12px" }}>
      <PChip pk={pk} size="md" />
      <span className="t-small muted clamp1" style={{ marginLeft: 4 }}>{RULE[pk]}</span>
    </div>
  );
}

type ListProps = { on?: string; open?: Open; out: Map<string, any> };
function Lane({ pk, rows, on, open, out }: { pk: PK; rows: CRow[] } & ListProps) {
  return (
    <div>
      <LaneHead pk={pk} />
      <div className="flex flex-col" style={{ gap: 8 }}>{rows.map((r) => <CreatorCard key={r.c.key} r={r} on={on === r.c.key} onOpen={open && (() => open(r))} drafted={out.get(r.c.key)} />)}</div>
    </div>
  );
}
/** Cards in as many columns as fit (the app, when lanes would be too narrow). */
function CardGrid({ rows, kind, on, open, out, min = 340 }: { rows: CRow[]; kind?: PK; min?: number } & ListProps) {
  return (
    <div className="grid items-start" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(${min}px, 100%), 1fr))`, gap: "8px 16px" }}>
      {rows.map((r) => <CreatorCard key={r.c.key} r={r} kind={kind} on={on === r.c.key} onOpen={open && (() => open(r))} drafted={out.get(r.c.key)} />)}
    </div>
  );
}

function SizeChip({ f, set, rows }: { f: Flt; set: (p: Partial<Flt>) => void; rows: CRow[] }) {
  const [open, setOpen] = useState(false);
  const cur = SIZES.find(([id]) => id === f.size)!;
  return (
    <div style={{ position: "relative" }}>
      <Chip on={f.size !== "any"} onClick={() => !PROTO && setOpen(!open)}>{cur[1]}<CaretDown size={12} /></Chip>
      {open && <>
        <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 50 }} />
        <div className="card float" style={{ position: "absolute", right: 0, top: 38, zIndex: 51, padding: 6, minWidth: 200 }}>
          {SIZES.map(([id, l]) => (
            <button key={id} onClick={() => { set({ size: id }); setOpen(false); }} className="flex w-full items-center justify-between" style={{ height: 34, padding: "0 10px", borderRadius: 8, border: 0, background: f.size === id ? "#F0EFEA" : "transparent", fontSize: 13, fontWeight: 500, color: "#0B0C0A" }}>
              <span>{l}</span><span className="mono" style={{ fontSize: 11, color: "#7C7A72" }}>{rows.filter((r) => passBase(r, f, "size") && sizeOk(r, id)).length}</span>
            </button>
          ))}
        </div>
      </>}
    </div>
  );
}

function Filters({ rows, f, set }: { rows: CRow[]; f: Flt; set: (p: Partial<Flt>) => void }) {
  const base = rows.filter((r) => passBase(r, f));
  const n = (kd: KindF) => base.filter((r) => passKind(r, kd)).length;
  const plats = PLAT_ORDER.filter((p) => rows.some((r) => r.c.platform === p));
  const pn = (p: string) => rows.filter((r) => passBase(r, f, "plat") && r.c.platform === p).length;
  const emails = rows.filter((r) => passBase(r, f, "email") && r.c.hasEmail).length;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Chip on={f.kind === "all"} count={base.length} onClick={() => set({ kind: "all" })}>Everyone</Chip>
      {KIND_CHIPS.filter(([kd]) => PROTO || n(kd) > 0 || f.kind === kd).map(([kd, l]) => <Chip key={kd} on={f.kind === kd} count={n(kd)} onClick={() => set({ kind: f.kind === kd ? "all" : kd })}>{l}</Chip>)}
      <div className="flex-1" />
      {plats.length > 1 && plats.map((p) => <Chip key={p} on={f.plat === p} count={pn(p)} onClick={() => set({ plat: f.plat === p ? null : p })}><PLogo p={p} s={14} white={f.plat === p && p === "x"} /></Chip>)}
      <SizeChip f={f} set={set} rows={rows} />
      {(PROTO || emails > 0 || f.email) && <Chip on={f.email} count={emails} onClick={() => set({ email: !f.email })}><EnvelopeSimple size={14} />Has an email</Chip>}
    </div>
  );
}

function NoMatch({ set, phone }: { set: (p: Partial<Flt>) => void; phone?: boolean }) {
  return (
    <div className="card flex flex-col items-center" style={{ marginTop: phone ? 16 : 28, padding: phone ? "32px 16px" : 48, textAlign: "center" }}>
      <div className="serif" style={{ fontSize: phone ? 24 : 28, lineHeight: 1.2 }}>No one matches these filters</div>
      <div style={{ marginTop: 16 }}><Btn kind="secondary" onClick={() => set(CLEAR)}>Clear filters</Btn></div>
    </div>
  );
}

/** No creators yet: one ASCII drawing, one serif line, one button. */
function Empty({ phone }: { phone?: boolean }) {
  const nav = useNavigate();
  const running = D.status?.search === "running";
  return (
    <div style={{ position: "relative", overflow: "hidden", minHeight: phone ? 480 : 560, borderRadius: phone ? 0 : 24, background: "radial-gradient(ellipse 60% 55% at 50% 42%, #FFFFFF 0%, rgba(255,255,255,0) 100%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 24 }}>
      <Ascii name="flock" tone="ink" size={phone ? 320 : 460} opacity={0.1} style={{ left: "50%", top: "50%", transform: "translate(-50%,-50%)" }} />
      <div style={{ position: "relative" }}>
        <div className="serif" style={{ fontSize: phone ? 28 : 36, lineHeight: 1.15 }}>{running ? "Creators land here as the search runs" : D.host ? "Your creators appear after a search" : "Add your site first"}</div>
        <div style={{ marginTop: 20, display: "inline-flex" }}><Btn arrow onClick={() => nav(to(running ? "/searching" : D.host ? "/search" : "/"))}>{running ? "Watch the search" : D.host ? "Set up your search" : "Add your site"}</Btn></div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- D11 Creators
function Body({ rows, f, set, on, open, out, wide }: { rows: CRow[]; f: Flt; set: (p: Partial<Flt>) => void; wide: boolean } & ListProps) {
  const shown = rows.filter((r) => passBase(r, f) && passKind(r, f.kind));
  if (!shown.length) return <NoMatch set={set} />;
  const lp = { on, open, out };
  if (f.kind !== "all") {
    const kd = f.kind;
    const list = [...shown].sort((a, b) => sortFor(b, kd) - sortFor(a, kd));
    return <div style={{ marginTop: 28 }}><LaneHead pk={kd} /><CardGrid rows={list} kind={kd} {...lp} /></div>;
  }
  const lanes = (["breakout", "steady", "rising"] as PK[]).map((pk) => [pk, byKind(pk, shown)] as const).filter(([, l]) => l.length);
  const groups = (["check", "usual"] as PK[]).map((pk) => [pk, byKind(pk, shown)] as const).filter(([, l]) => l.length);
  if (wide && lanes.length === 3) return (
    <div className="flex items-start" style={{ gap: 16, marginTop: 28 }}>
      <div style={{ flex: "0 0 calc((100% - 32px) / 3)", minWidth: 0 }}><Lane pk="breakout" rows={lanes[0][1]} {...lp} /></div>
      <div className="flex min-w-0 flex-1 flex-col" style={{ gap: 28 }}>
        <div className="grid items-start" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 16 }}><Lane pk="steady" rows={lanes[1][1]} {...lp} /><Lane pk="rising" rows={lanes[2][1]} {...lp} /></div>
        {groups.map(([pk, l]) => <Group key={pk} pk={pk} rows={l} open={open} />)}
      </div>
    </div>
  );
  return (
    <div className="flex flex-col" style={{ gap: 28, marginTop: 28 }}>
      {lanes.map(([pk, l]) => <div key={pk}><LaneHead pk={pk} /><CardGrid rows={l} kind={pk} {...lp} /></div>)}
      {groups.map(([pk, l]) => <Group key={pk} pk={pk} rows={l} open={open} />)}
    </div>
  );
}

/** The list. `on` = the creator open in the sheet. */
export function Creators({ on }: { on?: string }) {
  useD();
  const nav = useNavigate();
  const [f, set] = useFlt();
  const out = useOutreach();
  const wide = useMinWidth(1400);
  const rows = rowsOf();
  const ready = PROTO || D.loaded;
  const open: Open = PROTO ? undefined : (r) => nav(`/creators/${encodeURIComponent(r.c.key)}${location.search}`);
  return (
    <Frame nav="creators">
      <Header
        eyebrow="Your finds"
        title="Creators"
        lead={ready && rows.length ? <>{rows.length} measured against their own last 30 posts</> : undefined}
        actions={<Btn kind="secondary" icon={<MagnifyingGlass size={16} />} onClick={() => nav(to("/search"))}>Search for more</Btn>}
      />
      {!ready ? null : !rows.length ? <div style={{ marginTop: 20 }}><Empty /></div> : <>
        <div style={{ marginTop: 20 }}><Filters rows={rows} f={f} set={set} /></div>
        <Body rows={rows} f={f} set={set} on={on} open={open} out={out} wide={PROTO || wide} />
      </>}
    </Frame>
  );
}

// ---------------------------------------------------------------- the video a creator was found by, as measured
const pct = (x?: number | null) => (x == null ? "–" : `${(x * 100).toFixed(1).replace(/\.0$/, "")}%`);
/** Numbers each app keeps private; anything else missing was not measured. */
const NOT_PUBLIC: Record<string, string[]> = { instagram: ["saves", "shares"], youtube: ["shares", "saves"], x: ["saves"] };

/** The video the sheet shows: their breakout when they have one, else their best on your topics. Petri keeps the
 *  full record (likes, comments, shares) for some videos; for the rest it has the find's own numbers. */
export function videoFacts(r: CRow) {
  const c = r.c, F = FD();
  const b = has(F.breakout, c.key);
  const id = b?.id ?? c.best;
  const rec = videoOf(id) ?? (id === c.best ? null : videoOf(c.best));
  const fnd = [...L(F.breakout), ...L(F.mostViewed), ...L(F.check)].find((x) => x.id === (rec?.id ?? id));
  return {
    id: rec?.id ?? id, rec, breakout: !!b,
    title: rec?.title ?? fnd?.title ?? null,
    poster: rec?.poster ?? fnd?.poster ?? r.cover,
    views: rec?.views ?? fnd?.views ?? r.views,
    posted: rec?.posted ?? fnd?.posted ?? null,
    url: rec?.url ?? fnd?.url ?? null,
    secs: rec?.secs ?? null,
    hook: rec?.hook ?? null,
    over: (b && (rec?.id ?? id) === b.id ? b.over : null) ?? rec?.over ?? fnd?.over ?? c.over,
  };
}

/** The draft: Gmail's compose window, filled in, saved as a draft only. In the app the subject and words are editable. */
export function Draft({ r, compact, ask }: { r: CRow; compact?: boolean; ask?: Ask }) {
  const c = r.c;
  const em = ask ? ask.em : maskedEmail(c);
  const v = videoOf(c.best);
  const hook = (v?.hook ?? v?.title ?? "").split(".")[0];
  const field = (l: string, body: ReactNode) => (
    <div className="flex items-center gap-3" style={{ minHeight: compact ? 36 : 38, padding: "0 14px", borderBottom: "1px solid #F0EFEA", fontSize: 13 }}>
      <span style={{ width: 52, color: "#7C7A72", flexShrink: 0 }}>{l}</span><div className="flex min-w-0 flex-1 items-center gap-2">{body}</div>
    </div>
  );
  const toLine = ask ? <AskTo ask={ask} /> : <><span className="mono" style={{ fontSize: 12.5, background: "#F0EFEA", borderRadius: 999, padding: "2px 10px" }}>{em?.to ?? "Email on their site"}</span><span className="t-tiny faint">{em?.from ?? "Petri finds it when you save"}</span></>;
  return (
    <div style={{ border: "1px solid #E6E4DE", borderRadius: 12, overflow: "hidden", background: "#fff" }}>
      <div className="flex items-center gap-2" style={{ height: 36, padding: "0 12px 0 14px", background: "#F0EFEA" }}>
        <PLogo p="gmail" s={15} /><span style={{ fontSize: 13, fontWeight: 600 }}>New message</span>
        <div className="flex-1" />
        {ask ? (
          <button onClick={ask.rewrite} disabled={ask.busy === "writing"} className="t-small" style={{ border: 0, background: "none", color: "#447D5D", fontWeight: 500, padding: 0 }}>{ask.busy === "writing" ? "Writing…" : "Rewrite with Claude"}</button>
        ) : <><Minus size={14} color="#57564F" /><ArrowsOutSimple size={14} color="#57564F" style={{ marginLeft: 8 }} /><X size={14} color="#57564F" style={{ marginLeft: 8 }} /></>}
      </div>
      {field("To", toLine)}
      {field("Subject", ask
        ? <input value={ask.subject} onChange={(e) => ask.setSubject(e.target.value)} aria-label="Subject" style={{ flex: 1, minWidth: 0, border: 0, outline: "none", fontWeight: 500, fontSize: 13, background: "transparent", height: compact ? 34 : 36 }} />
        : <span style={{ fontWeight: 500 }}>One paid video for Nummo?</span>)}
      {ask ? (
        <textarea value={ask.body} onChange={(e) => ask.setBody(e.target.value)} aria-label="Message" rows={compact ? 5 : 4} style={{ display: "block", width: "100%", border: 0, outline: "none", resize: "vertical", padding: compact ? "10px 14px 12px" : "12px 14px 14px", fontSize: 13, lineHeight: "20px", fontFamily: "inherit", color: "#0B0C0A", background: "transparent" }} />
      ) : (
        <div style={{ padding: compact ? "10px 14px 12px" : "12px 14px 14px", fontSize: 13, lineHeight: "20px" }}>
          <p>Hi, your “{hook}” reel got {k(r.views)} views. We loved it.</p>
          <p>We make Nummo: one number for what you can spend today.</p>
          <p>Would you make one paid video about it?</p>
        </div>
      )}
    </div>
  );
}

/** The To line in the app: the masked address, or what Petri knows about finding one. */
function AskTo({ ask }: { ask: Ask }) {
  if (ask.em) return <><span className="mono clamp1" style={{ fontSize: 12.5, background: "#F0EFEA", borderRadius: 999, padding: "2px 10px" }}>{ask.em.to}</span><span className="t-tiny faint clamp1">{ask.em.from}</span></>;
  if (ask.busy === "finding") return <span className="t-small muted flex items-center gap-2"><span className="live-dot" style={{ background: "#447D5D" }} />Hunter is looking on {ask.domain}</span>;
  if (ask.note) return <span className="t-small clamp2" style={{ color: "#8A5A3B", padding: "6px 0" }}>{ask.note}</span>;
  if (!ask.domain) return <span className="t-small muted clamp1">No email or website in their profile</span>;
  return <span className="t-small muted clamp1">No email yet · Hunter can look on <span className="mono" style={{ fontSize: 12 }}>{ask.domain}</span></span>;
}

/** The sheet's foot: the one action for where this creator stands (save the draft, find the email first, or connect an app). */
export function SaveDraft({ full, ask, r }: { full?: boolean; ask?: Ask; r?: CRow }) {
  const lock = <span className={`t-small muted flex items-center gap-1.5 ${full ? "justify-center" : ""}`}><LockSimple size={14} />Petri never sends · drafts only</span>;
  const gm = <span style={{ width: 22, height: 22, borderRadius: 6, background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><PLogo p="gmail" s={14} /></span>;
  const wrap = (btn: ReactNode, side?: ReactNode) => <div className={full ? "flex flex-col gap-2" : "flex flex-wrap items-center gap-x-4 gap-y-2"}>{btn}{side}</div>;
  if (!ask) return wrap(<Btn size="lg" full={full} icon={gm}>Save as Gmail draft</Btn>, lock);
  const err = ask.error ? <div className="t-small" style={{ color: "#8A5A3B", marginBottom: 10 }}>{ask.error}</div> : null;
  const connect = (p: string, name: string) => <>{err}{wrap(<Btn size="lg" full={full} onClick={() => location.assign(authorizeUrl())}>Connect {name}</Btn>, <span className={`t-small muted ${full ? "text-center" : ""}`}>{p === "gmail" ? "Petri saves drafts in your Gmail, never sends" : "Hunter finds work emails on their website"}</span>)}</>;
  if (ask.needs === "gmail" && ask.em) return connect("gmail", "Gmail");
  if (ask.em) {
    if (ask.busy === "saved" || ask.drafted) return <>{err}{wrap(
      <Btn size="lg" full={full} kind="secondary" icon={<Check size={16} weight="bold" color="#447D5D" />} onClick={() => window.open("https://mail.google.com/mail/u/0/#drafts", "_blank")}>Open your Gmail drafts</Btn>,
      <span className={`t-small muted flex items-center gap-1.5 ${full ? "justify-center" : ""}`}>Saved {fmtDate(ask.drafted?.at) || "now"} · <button onClick={ask.save} style={{ border: 0, background: "none", padding: 0, color: "#447D5D", fontWeight: 500 }}>{ask.busy === "saving" ? "Saving…" : "Save again"}</button></span>,
    )}</>;
    return <>{err}{wrap(<Btn size="lg" full={full} icon={gm} onClick={ask.save} style={ask.busy === "saving" ? { opacity: 0.7 } : undefined}>{ask.busy === "saving" ? "Saving in Gmail…" : "Save as Gmail draft"}</Btn>, lock)}</>;
  }
  if (ask.domain && !ask.note) {
    if (ask.needs === "hunter") return connect("hunter", "Hunter");
    return <>{err}{wrap(<Btn size="lg" full={full} cost="1 Hunter search" icon={<MagnifyingGlass size={16} />} onClick={ask.find} style={ask.busy === "finding" ? { opacity: 0.7 } : undefined}>{ask.busy === "finding" ? "Looking…" : "Find their email"}</Btn>, <span className={`t-small muted ${full ? "text-center" : ""}`}>Runs on your Hunter, only when you click</span>)}</>;
  }
  const c = r?.c;
  return <>{err}{wrap(<Btn size="lg" full={full} kind="secondary" icon={<ArrowUpRight size={16} />} onClick={() => c?.profile && window.open(c.profile, "_blank")}>Message them on {PLATFORM_NAME[c?.platform] ?? "their app"}</Btn>, <span className={`t-small muted ${full ? "text-center" : ""}`}>No email to draft to</span>)}</>;
}

// ---------------------------------------------------------------- asking, live (POST /api/creators/:key/email, /note, /draft)
const LINK_PAGES = /(^|\.)(linktr\.ee|beacons\.ai|stan\.store|bio\.link|lnk\.bio|linkin\.bio|campsite\.bio|taplink\.cc|hoo\.be|msha\.ke|solo\.to|komi\.io|snipfeed\.co|instagram\.com|tiktok\.com|youtube\.com|youtu\.be|x\.com|twitter\.com|linkedin\.com|skool\.com|whop\.com|gumroad\.com|t\.me|wa\.me|discord\.gg|patreon\.com|substack\.com|bit\.ly|geni\.us)$/i;
const domainOf = (u?: string | null) => { if (!u) return null; try { const d = new URL(/^https?:/.test(u) ? u : `https://${u}`).hostname.replace(/^www\./, ""); return LINK_PAGES.test(d) ? null : d; } catch { return null; } };
const brandOf = () => {
  const m = String(D.brief?.offer ?? "").match(/^([A-Z][\w.&'’-]*(?: [A-Z][\w.&'’-]*)?) (?:is|helps|lets|makes|gives|shows|turns)\b/);
  if (m) return m[1];
  const h = String(D.host ?? "").replace(/^(www|app|get|try|use)\.?/, "").split(".")[0];
  return h ? h[0].toUpperCase() + h.slice(1) : "our app";
};
function firstDraft(r: CRow) {
  const vf = videoFacts(r);
  const brand = brandOf();
  const word = r.c.platform === "instagram" ? "reel" : r.c.platform === "youtube" ? "short" : "video";
  const hook = String(vf.hook ?? vf.title ?? "").split(/[.\n]/)[0].trim().slice(0, 80);
  const kind = String(D.brief?.kind ?? "").trim().toLowerCase();
  const what = kind ? `We make ${brand}, ${/^[aeiou]/.test(kind) ? "an" : "a"} ${kind}.` : `We make ${brand}.`;
  return {
    subject: `One paid video for ${brand}?`,
    // cite the views only when they stand out against the creator's own average
    body: [(vf.over ?? 0) >= 2 && vf.views ? `Hi, your ${hook ? `“${hook}” ` : ""}${word} got ${k(vf.views)} views, ${times(vf.over)} your average. We loved it.` : `Hi, we came across your ${hook ? `“${hook}” ` : ""}${word} and loved it.`, what, "Would you make one paid video about it?"].join("\n"),
  };
}

export type Ask = {
  em: { to: string; from: string } | null; domain: string | null; note: string | null; error: string | null;
  busy: "" | "finding" | "saving" | "saved" | "writing"; needs: "gmail" | "hunter" | null; drafted: any;
  subject: string; body: string; setSubject: (s: string) => void; setBody: (s: string) => void;
  find: () => void; save: () => void; rewrite: () => void;
};
function useAsk(r: CRow, drafted: any): Ask {
  const c = r.c;
  const [subject, setSubject] = useState(() => firstDraft(r).subject);
  const [body, setBody] = useState(() => firstDraft(r).body);
  const [found, setFound] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<Ask["busy"]>("");
  const conns: Set<string> | null = D.me?.connections ? new Set((D.me.connections as any[]).map((x) => x.platform)) : null;
  const em = found ? { to: found, from: "Found by Hunter" } : maskedEmail(c);
  const domain = domainOf(c.url);
  const needs: Ask["needs"] = conns && em && !conns.has("gmail") ? "gmail" : conns && !em && domain && !conns.has("hunter") ? "hunter" : null;
  const fail = (e: any) => { setBusy(""); setError(e?.code === "not_connected" ? `Connect ${e.platform === "gmail" ? "Gmail" : e.platform === "hunter" ? "Hunter" : "that app"} on One first.` : e?.message ?? String(e)); };
  return {
    em, domain, note, error, busy, needs, drafted, subject, body, setSubject, setBody,
    find: async () => {
      if (busy) return;
      setBusy("finding"); setError(null); setNote(null);
      try {
        const j: any = await creatorsApi.email(c.key);
        if (j?.email) { setFound(maskEmail(j.email)); loadView(); } else setNote(j?.note ?? "Hunter found no email.");
        setBusy("");
      } catch (e) { fail(e); }
    },
    save: async () => {
      if (busy === "saving") return;
      setBusy("saving"); setError(null);
      try { await creatorsApi.draft(c.key, { subject, body }); await loadOutreach(); setBusy("saved"); } catch (e) { fail(e); }
    },
    rewrite: async () => {
      if (busy) return;
      setBusy("writing"); setError(null);
      try { const j: any = await creatorsApi.note(c.key); if (j?.subject) setSubject(j.subject); if (j?.body) setBody(j.body); setBusy(""); } catch (e) { fail(e); }
    },
  };
}

// ---------------------------------------------------------------- D12 Creator · open
export const OPEN_KEY = "instagram:walletpsychology";

function ProfileTop({ r, pic = 84 }: { r: CRow; pic?: number }) {
  const c = r.c;
  const bio = maskText(String(c.bio ?? "").split("\n")[0]);
  const stat = (n: ReactNode, l: string) => <div><div className="mono" style={{ fontSize: 16, fontWeight: 500, lineHeight: "22px" }}>{n}</div><div className="t-small muted">{l}</div></div>;
  return (
    <div>
      <div className="flex items-center" style={{ gap: 20 }}>
        <div style={{ padding: 3, borderRadius: 999, border: "1px solid #D6D3CA", flexShrink: 0 }}><Avatar src={c.pic} s={pic} name={c.name} /></div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2"><span className="clamp1" style={{ fontSize: 17, fontWeight: 600 }}>{c.handle}</span><PLogo p={c.platform} s={15} /></div>
          <div className="flex" style={{ gap: 24, marginTop: 10 }}>
            {stat(c.followers?.toLocaleString("en-US") ?? "–", c.platform === "youtube" ? "subscribers" : "followers")}
            {stat(c.usual?.toLocaleString("en-US") ?? "–", "avg views / reel")}
            {stat(c.hist?.length ?? 0, "posts measured")}
          </div>
        </div>
      </div>
      <div style={{ marginTop: 14 }}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>{c.name}</div>
        {bio && <div className="t-small muted clamp1" style={{ marginTop: 2 }}>{bio}</div>}
      </div>
    </div>
  );
}

/** The creator's other kinds, one mono line each. The breakout line sits with the breakout video instead. */
function KindLines({ r, compact }: { r: CRow; compact?: boolean }) {
  const c = r.c, F = FD();
  const s = has(F.steady, c.key), ri = has(F.rising, c.key), x = has(F.check, c.key);
  const lines: [Kind, string][] = [];
  if (s) lines.push(["steady", `${s.kept} of ${s.n} above half their average`]);
  if (ri) lines.push(["rising", `${times(ri.by)} · last 10 vs the 10 before`]);
  if (x) lines.push(["check", reasonOf(x)]);
  if (!lines.length) return null;
  return (
    <div className="flex flex-col" style={{ gap: 8 }}>
      {lines.map(([kd, l]) => <div key={kd} className="flex items-center gap-3"><span style={{ width: compact ? 70 : 84, flexShrink: 0 }}><KindChip kind={kd} size="sm" /></span><span className="mono" style={{ fontSize: compact ? 12 : 12.5 }}>{l}</span></div>)}
    </div>
  );
}

function Playing({ r, w }: { r: CRow; w: number }) {
  const vf = videoFacts(r);
  const inner = (
    <Thumb r={r} w={w} radius={12} src={vf.poster}>
      {w >= 90 && vf.secs && <div className="mono" style={{ position: "absolute", left: 8, bottom: 14, color: "#fff", fontSize: 11 }}>{mmss(vf.secs * 0.4)} / {mmss(vf.secs)}</div>}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 3, background: "rgba(255,255,255,.3)" }}><div style={{ width: "40%", height: "100%", background: "#fff" }} /></div>
    </Thumb>
  );
  return !PROTO && vf.url ? <a href={vf.url} target="_blank" rel="noreferrer" aria-label="Watch it" style={{ display: "block", flexShrink: 0 }}>{inner}</a> : inner;
}

/** What the platform reported for that one video, field by field. A number the platform keeps private shows
 *  faint as "not public"; one Petri did not keep for this video is left out. Never invented. */
function Measured({ r, size = 14 }: { r: CRow; size?: number }) {
  const vf = videoFacts(r);
  const v = vf.rec;
  const full = (x?: number | null) => (x == null ? null : x.toLocaleString("en-US"));
  const priv = NOT_PUBLIC[r.c.platform] ?? [];
  const cells: [string, string, string | null][] = [
    ["views", "Views", full(vf.views)], ["likes", "Likes", full(v?.likes)], ["comments", "Comments", full(v?.comments)], ["shares", "Shares", full(v?.shares)],
    ["saves", "Saves", full(v?.saves)], ["secs", "Length", vf.secs ? mmss(vf.secs) : null], ["posted", "Posted", vf.posted ? fmtDate(vf.posted) : null], ["lr", "Like rate", v?.lr != null ? pct(v.lr) : null],
  ];
  // show what was measured, plus what the app keeps private; skip what Petri simply didn't keep
  const shown = cells.filter(([id, , val]) => val != null || priv.includes(id));
  return (
    <div className="grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))", columnGap: 10, rowGap: 10 }}>
      {shown.map(([id, l, val]) => (
        <div key={l} className="min-w-0">
          {val != null ? <div className="mono clamp1" style={{ fontSize: size, lineHeight: "20px", fontWeight: 500 }}>{val}</div> : <div className="clamp1" style={{ fontSize: 12, lineHeight: "20px", color: "#A8A69E" }}>{priv.includes(id) ? "not public" : "not measured"}</div>}
          <div className="clamp1" style={{ fontSize: 12, lineHeight: "16px", color: "#7C7A72" }}>{l}</div>
        </div>
      ))}
    </div>
  );
}

/** One plain line comparing the video with the creator's own average. */
function Compare({ r }: { r: CRow }) {
  const c = r.c;
  const vf = videoFacts(r);
  const pk = r.pk === "usual" ? null : r.pk;
  return (
    <div className="flex items-center gap-2" style={{ fontSize: 13, lineHeight: "18px" }}>
      {pk && <KindChip kind={pk} size="sm" />}
      <span><span className="mono" style={{ fontSize: 12.5 }}>{times(vf.over)}</span> their average of <span className="mono" style={{ fontSize: 12.5 }}>{k(c.usual)}</span> views a {c.platform === "instagram" ? "reel" : "video"}</span>
    </div>
  );
}

function Sheet({ r, onClose, ask }: { r: CRow; onClose?: () => void; ask?: Ask }) {
  const c = r.c;
  const vf = videoFacts(r);
  const live = !PROTO;
  return (
    <div className="float" role={live ? "dialog" : undefined} aria-label={live ? c.name : undefined} style={{ position: live ? "fixed" : "absolute", top: 0, right: 0, bottom: 0, width: live ? "min(520px, 100vw)" : 520, background: "#fff", zIndex: 40, borderRadius: "16px 0 0 16px", display: "flex", flexDirection: "column", overflowY: live ? "auto" : undefined }}>
      <div className="flex items-center gap-3" style={{ height: 60, padding: "0 20px 0 24px", borderBottom: "1px solid #E6E4DE", flexShrink: 0, position: live ? "sticky" : undefined, top: 0, background: "#fff", zIndex: 1 }}>
        <Label>Creator</Label>
        <div className="flex-1" />
        <a href={live ? c.profile ?? undefined : undefined} target="_blank" rel="noreferrer" className="t-small flex items-center gap-1" style={{ color: "#447D5D", fontWeight: 500, textDecoration: "none" }}>Open on {PLATFORM_NAME[c.platform] ?? "their app"}<ArrowUpRight size={13} /></a>
        <button onClick={onClose} aria-label="Close" style={{ width: 32, height: 32, borderRadius: 8, display: "inline-flex", alignItems: "center", justifyContent: "center", border: "1px solid #E6E4DE", marginLeft: 8, background: "#fff", padding: 0 }}><X size={15} /></button>
      </div>
      <div className="flex flex-1 flex-col" style={{ padding: "20px 24px 24px", gap: 20 }}>
        <ProfileTop r={r} />
        <div>
          <Label>Last 30 posts, then the find</Label>
          <div style={{ marginTop: 10 }}><Sig r={r} w={472} h={56} detail fluid /></div>
          <div className="flex justify-between t-tiny faint" style={{ marginTop: 6 }}><span>30 posts ago</span>{r.kinds.includes("steady") && <span>- - half their average</span>}<span>the find</span></div>
          <div style={{ marginTop: 12 }}><KindLines r={r} /></div>
        </div>
        <div style={{ height: 1, background: "#E6E4DE" }} />
        <div>
          <div className="flex items-center justify-between"><Label>{vf.breakout ? "The breakout video" : "Best on your topics"}</Label><span className="t-tiny faint flex items-center gap-1.5"><PLogo p={c.platform} s={11} />measured on {PLATFORM_NAME[c.platform] ?? c.platform}</span></div>
          <div className="flex" style={{ gap: 20, marginTop: 12 }}>
            <Playing r={r} w={104} />
            <div className="flex min-w-0 flex-1 flex-col">
              {vf.title && <div className="clamp2" style={{ fontSize: 15, fontWeight: 600, lineHeight: "21px", marginBottom: 8 }}>{vf.title}</div>}
              <Compare r={r} />
              <div style={{ marginTop: vf.title ? "auto" : 16, paddingTop: 12 }}><Measured r={r} /></div>
            </div>
          </div>
        </div>
        <div style={{ height: 1, background: "#E6E4DE" }} />
        <div className="flex flex-1 flex-col">
          <Label>Ask for a video</Label>
          <div style={{ marginTop: 10 }}><Draft r={r} ask={ask} /></div>
          <div className="flex-1" style={{ minHeight: 16 }} />
          {live
            ? <div style={{ position: "sticky", bottom: 0, background: "#fff", margin: "0 -24px -24px", padding: "14px 24px 20px", borderTop: "1px solid #F0EFEA" }}><SaveDraft ask={ask} r={r} /></div>
            : <SaveDraft />}
        </div>
      </div>
    </div>
  );
}

/** The open creator in the app: the sheet with its own draft state, closed by Escape, the dim or the X. */
function LiveSheet({ r, onClose, phone }: { r: CRow; onClose: () => void; phone?: boolean }) {
  const out = useOutreach();
  const ask = useAsk(r, out.get(r.c.key));
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !(e.target as HTMLElement)?.closest?.("input,textarea")) onClose(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  return <>
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: phone ? "rgba(11,12,10,.4)" : "rgba(11,12,10,.34)", zIndex: 39 }} />
    {phone ? <PhoneSheet r={r} ask={ask} onClose={onClose} /> : <Sheet r={r} ask={ask} onClose={onClose} />}
  </>;
}

export function CreatorOpen() {
  const r = rowByKey(OPEN_KEY)!;
  return (
    <div className="v12" style={{ position: "relative", height: 1040, minHeight: 0, overflow: "hidden" }}>
      <Creators on={OPEN_KEY} />
      <div style={{ position: "absolute", inset: 0, background: "rgba(11,12,10,.34)", zIndex: 30 }} />
      <Sheet r={r} />
    </div>
  );
}

/** The app's desktop page: the list, and the creator in the URL open in the sheet. */
export function CreatorsDesk({ openKey }: { openKey?: string }) {
  useD();
  const nav = useNavigate();
  const r = rowByKey(openKey);
  const close = () => nav(`/creators${location.search}`);
  return <>
    <Creators on={r ? openKey : undefined} />
    {r && <div className="v12" style={{ minHeight: 0, background: "none" }}><LiveSheet key={r.c.key} r={r} onClose={close} /></div>}
  </>;
}

// ---------------------------------------------------------------- phone
function MTitle({ n }: { n: number }) {
  return (
    <div style={{ padding: "20px 16px 0" }}>
      <h1 className="t-title">Creators</h1>
      {n > 0 && <p className="t-small muted" style={{ marginTop: 4 }}>{n} measured against their own last 30 posts</p>}
    </div>
  );
}

function MChips({ rows, f, set, more, setMore }: { rows: CRow[]; f: Flt; set: (p: Partial<Flt>) => void; more: boolean; setMore: (b: boolean) => void }) {
  const base = rows.filter((r) => passBase(r, f));
  const n = (kd: KindF) => base.filter((r) => passKind(r, kd)).length;
  const kinds = PROTO ? KIND_CHIPS.slice(0, 4) : KIND_CHIPS.filter(([kd]) => n(kd) > 0 || f.kind === kd);
  const plats = PLAT_ORDER.filter((p) => rows.some((r) => r.c.platform === p));
  const extra = f.plat || f.size !== "any" || f.email;
  return (
    <>
      <div className="flex gap-2 no-scrollbar" style={{ padding: PROTO ? "16px 0 0 16px" : "16px 16px 0 16px", overflowX: PROTO ? "hidden" : "auto" }}>
        <Chip on={more || !!extra} onClick={() => setMore(!more)} style={{ padding: "0 10px" }}><SlidersHorizontal size={15} /></Chip>
        <Chip on={f.kind === "all"} count={base.length} onClick={() => set({ kind: "all" })}>Everyone</Chip>
        {kinds.map(([kd, l]) => <Chip key={kd} on={f.kind === kd} count={n(kd)} onClick={() => set({ kind: f.kind === kd ? "all" : kd })}>{l}</Chip>)}
      </div>
      {more && !PROTO && (
        <div className="flex gap-2 no-scrollbar" style={{ padding: "8px 16px 0", overflowX: "auto" }}>
          {plats.length > 1 && plats.map((p) => <Chip key={p} on={f.plat === p} count={rows.filter((r) => passBase(r, f, "plat") && r.c.platform === p).length} onClick={() => set({ plat: f.plat === p ? null : p })}><PLogo p={p} s={14} /></Chip>)}
          {SIZES.slice(1).map(([id, l]) => <Chip key={id} on={f.size === id} onClick={() => set({ size: f.size === id ? "any" : id })}>{l}</Chip>)}
          <Chip on={f.email} count={rows.filter((r) => passBase(r, f, "email") && r.c.hasEmail).length} onClick={() => set({ email: !f.email })}><EnvelopeSimple size={14} />Has an email</Chip>
        </div>
      )}
    </>
  );
}

function MSection({ pk, rows, show = 2, onAll, open, out, all }: { pk: PK; rows: CRow[]; show?: number; onAll?: () => void; open?: Open; out: Map<string, any>; all?: number }) {
  const total = all ?? rows.length; // the app: as many as the kind's filter shows
  return (
    <div style={{ padding: "0 16px" }}>
      <div className="flex items-end justify-between" style={{ padding: "0 2px 10px" }}>
        <div><div className="flex items-center gap-2"><PChip pk={pk} size="md" /></div><div className="t-small muted" style={{ marginTop: 4 }}>{RULE[pk]}</div></div>
        {total > show && <button onClick={onAll} style={{ fontSize: 13, fontWeight: 500, color: "#447D5D", whiteSpace: "nowrap", border: 0, background: "none", padding: PROTO ? 0 : "8px 0 0" }}>See all {total}</button>}
      </div>
      {PROTO
        ? <div className="flex flex-col" style={{ gap: 8 }}>{rows.slice(0, show).map((r) => <CreatorCard key={r.c.key} r={r} />)}</div>
        : <CardGrid rows={rows.slice(0, show)} kind={pk} open={open} out={out} />}
    </div>
  );
}

function MRest({ rows, open }: { rows: CRow[]; open?: Open }) {
  const [shown, setShown] = useState(false);
  const check = byKind("check", rows), usual = byKind("usual", rows);
  const rest = [...check, ...usual];
  if (!rest.length) return null;
  return (
    <div style={{ padding: "0 16px" }}>
      <div {...press(PROTO ? undefined : () => setShown(!shown))} className="card flex items-center gap-3" style={{ padding: "12px 14px", cursor: PROTO ? undefined : "pointer" }}>
        <div className="flex" style={{ paddingLeft: 6 }}>{rest.slice(0, 5).map((r) => <span key={r.c.key} style={{ marginLeft: -6, borderRadius: 99, border: "2px solid #fff", display: "inline-flex" }}><Avatar src={r.c.pic} s={26} name={r.c.name} /></span>)}</div>
        <div className="min-w-0 flex-1"><div style={{ fontSize: 14, fontWeight: 600 }}>{rest.length} more measured</div><div className="t-small muted">{[check.length ? <><span className="mono" style={{ fontSize: 12 }}>{check.length}</span> check first</> : null, usual.length ? <><span className="mono" style={{ fontSize: 12 }}>{usual.length}</span> nothing stood out</> : null].filter(Boolean).map((x, i) => <span key={i}>{i ? " · " : ""}{x}</span>)}</div></div>
        {shown ? <CaretUp size={16} color="#7C7A72" /> : <CaretDown size={16} color="#7C7A72" />}
      </div>
      {shown && (
        <div className="flex flex-col" style={{ gap: 20, marginTop: 16 }}>
          {check.length > 0 && <Group pk="check" rows={check} open={open} cols={1} />}
          {usual.length > 0 && <Group pk="usual" rows={usual} open={open} cols={1} />}
        </div>
      )}
    </div>
  );
}

function MCreatorsBody() {
  useD();
  const nav = useNavigate();
  const [f, set] = useFlt();
  const out = useOutreach();
  const [more, setMore] = useState(false);
  const rows = rowsOf();
  const ready = PROTO || D.loaded;
  const open: Open = PROTO ? undefined : (r) => nav(`/creators/${encodeURIComponent(r.c.key)}${location.search}`);
  if (!ready) return <MTitle n={0} />;
  if (!rows.length) return <><MTitle n={0} /><Empty phone /></>;
  const shown = rows.filter((r) => passBase(r, f) && passKind(r, f.kind));
  const lanes = (["breakout", "steady", "rising"] as PK[]).map((pk) => [pk, byKind(pk, shown)] as const).filter(([, l]) => l.length);
  return (
    <>
      <MTitle n={rows.length} />
      <MChips rows={rows} f={f} set={set} more={more} setMore={setMore} />
      {!shown.length ? <div style={{ padding: "0 16px" }}><NoMatch set={set} phone /></div> : f.kind !== "all" ? (
        <div style={{ marginTop: 24, paddingBottom: 24 }}>
          <MSection pk={f.kind} rows={[...shown].sort((a, b) => sortFor(b, f.kind as PK) - sortFor(a, f.kind as PK))} show={shown.length} open={open} out={out} />
        </div>
      ) : (
        <div className="flex flex-col" style={{ gap: 28, marginTop: 24, paddingBottom: 24 }}>
          {lanes.map(([pk, l]) => <MSection key={pk} pk={pk} rows={l} all={PROTO ? undefined : shown.filter((r) => passKind(r, pk)).length} onAll={() => { set({ kind: pk }); window.scrollTo(0, 0); }} open={open} out={out} />)}
          <MRest rows={shown} open={open} />
        </div>
      )}
    </>
  );
}

export function MCreators() {
  return <MFrame tabs tab="creators"><MCreatorsBody /></MFrame>;
}

/** The phone sheet's content, shared by the Paper board and the app. */
function PhoneSheetBody({ r, ask, onClose }: { r: CRow; ask?: Ask; onClose?: () => void }) {
  const c = r.c;
  const vf = videoFacts(r);
  return (
    <>
      <div className="flex items-center gap-3">
        <div style={{ padding: 2, borderRadius: 999, border: "1px solid #D6D3CA", flexShrink: 0 }}><Avatar src={c.pic} s={44} name={c.name} /></div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5"><span className="clamp1" style={{ fontSize: 15, fontWeight: 600 }}>{c.name}</span><PLogo p={c.platform} s={13} /></div>
          <div className="t-small muted clamp1">{followersOf(c)} · <span className="mono" style={{ fontSize: 12 }}>{k(c.usual)}</span> avg views / reel</div>
        </div>
        <button onClick={onClose} aria-label="Close" style={{ width: 32, height: 32, borderRadius: 99, background: "#F0EFEA", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, border: 0, padding: 0 }}><X size={15} /></button>
      </div>
      <div style={{ marginTop: 14 }}>
        <Sig r={r} w={358} h={40} detail fluid />
        <div className="flex justify-between t-tiny faint" style={{ marginTop: 4 }}><span>Last 30 posts</span>{r.kinds.includes("steady") && <span>- - half their average</span>}<span>the find</span></div>
      </div>
      <div style={{ marginTop: 10 }}><KindLines r={r} compact /></div>
      <div style={{ marginTop: 14, padding: 12, borderRadius: 12, background: "#F7F7F2" }}>
        <div className="flex items-center" style={{ gap: 12 }}>
          <Playing r={r} w={40} />
          <div className="min-w-0 flex-1">
            <div className="t-tiny faint">{vf.breakout ? "The breakout video" : "Best on your topics"}</div>
            <div className="clamp2" style={{ fontSize: 13, fontWeight: 600, lineHeight: "18px", marginTop: 2 }}>{vf.title}</div>
          </div>
        </div>
        <div style={{ marginTop: 10 }}><Compare r={r} /></div>
        <div style={{ marginTop: 12 }}><Measured r={r} size={13} /></div>
      </div>
      <div style={{ marginTop: 14 }}><Label>Ask for a video</Label></div>
      <div style={{ marginTop: 8 }}><Draft r={r} compact ask={ask} /></div>
    </>
  );
}

/** The app's phone sheet: full height, scrolls, its one action pinned to the bottom. */
function PhoneSheet({ r, ask, onClose }: { r: CRow; ask: Ask; onClose: () => void }) {
  return (
    <div role="dialog" aria-label={r.c.name} className="v12 phone" style={{ position: "fixed", left: 0, right: 0, bottom: 0, top: 48, background: "#fff", borderRadius: "20px 20px 0 0", zIndex: 40, display: "flex", flexDirection: "column", boxShadow: "0 -12px 40px -12px rgba(11,12,10,.3)", minHeight: 0 }}>
      <button onClick={onClose} aria-label="Close" style={{ border: 0, background: "none", padding: "8px 0 12px", flexShrink: 0 }}><div style={{ width: 36, height: 4, borderRadius: 4, background: "#D6D3CA", margin: "0 auto" }} /></button>
      <div style={{ flex: 1, overflowY: "auto", padding: "0 16px 16px" }}>
        <div style={{ maxWidth: 600, margin: "0 auto" }}><PhoneSheetBody r={r} ask={ask} onClose={onClose} /></div>
      </div>
      <div style={{ flexShrink: 0, padding: "12px 16px calc(16px + env(safe-area-inset-bottom))", borderTop: "1px solid #F0EFEA" }}>
        <div style={{ maxWidth: 600, margin: "0 auto" }}><SaveDraft full ask={ask} r={r} /></div>
      </div>
    </div>
  );
}

export function MCreatorOpen() {
  const r = rowByKey(OPEN_KEY)!;
  return (
    <div className="v12 phone" style={{ position: "relative", width: 390, height: 844, minHeight: 0, overflow: "hidden" }}>
      <MFrame tabs tab="creators"><MCreatorsBody /></MFrame>
      <div style={{ position: "absolute", inset: 0, background: "rgba(11,12,10,.4)", zIndex: 30 }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, top: 60, background: "#fff", borderRadius: "20px 20px 0 0", zIndex: 40, padding: "8px 16px 16px", display: "flex", flexDirection: "column", boxShadow: "0 -12px 40px -12px rgba(11,12,10,.3)" }}>
        <div style={{ width: 36, height: 4, borderRadius: 4, background: "#D6D3CA", margin: "0 auto 12px", flexShrink: 0 }} />
        <PhoneSheetBody r={r} />
        <div className="flex-1" style={{ minHeight: 10 }} />
        <SaveDraft full />
      </div>
    </div>
  );
}

/** The app's phone page: the list, and the creator in the URL open in a full-height sheet. */
export function MCreatorsLive({ openKey }: { openKey?: string }) {
  useD();
  const nav = useNavigate();
  const r = rowByKey(openKey);
  const close = () => nav(`/creators${location.search}`);
  return <>
    <MCreators />
    {r && <div className="v12 phone" style={{ minHeight: 0, background: "none" }}><LiveSheet key={r.c.key} r={r} onClose={close} phone /></div>}
  </>;
}

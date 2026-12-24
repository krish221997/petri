import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import { CaretDown } from "@phosphor-icons/react";
import { cover, coverFallback } from "./store";
import { Rail } from "./rail";

export { Logo, Label, Flag, Toggle, Check, Avatar, Mark, Dot } from "../screens/v9/kit";

const NAV: [string, string, string][] = [["viral", "What's viral", "/first-look"], ["creators", "Creators", "/creators"], ["make", "Make yours", "/make"], ["results", "Results", "/results"]];

export function SiteChip({ host }: { host: string | null | undefined }) {
  if (!host) return null;
  return (
    <Link to="/brief" className="flex h-8 shrink-0 items-center gap-2 rounded-control border border-line bg-ground pl-2 pr-2.5 text-13 hover:border-strong" title="Your brief">
      <img src={`https://www.google.com/s2/favicons?domain=${host}&sz=64`} alt="" className="h-4 w-4 rounded-[4px]" />
      <span className="font-medium">{host}</span>
    </Link>
  );
}

/** The app header once a search exists: the workspace rail on the left. */
export function Header({ sec }: { sec?: string }) {
  return <Rail sec={sec} />;
}

/** The first run's four steps live in the same rail. */
export function Steps({ at }: { at: number }) {
  return <Rail at={at} />;
}

const SIZES = { lg: "h-12 px-5 text-[15px]", md: "h-10 px-4 text-[14px]", sm: "h-8 px-3 text-[13px]" };
const KINDS = { primary: "bg-green text-white hover:brightness-[1.05]", ink: "bg-ink text-white", secondary: "border border-strong bg-card text-ink hover:bg-ground", ghost: "text-ink hover:bg-ground2" };
type BtnProps = { children: ReactNode; kind?: keyof typeof KINDS; size?: keyof typeof SIZES; className?: string; to?: string; href?: string; onClick?: () => void; disabled?: boolean; title?: string };
/** A button, a link in the app, or a link out (new tab). */
export function Btn({ children, kind = "primary", size = "md", className = "", to, href, onClick, disabled, title }: BtnProps) {
  const cls = `inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium transition ${SIZES[size]} ${KINDS[kind]} ${disabled ? "pointer-events-none opacity-40" : ""} ${className}`;
  if (to) return <Link to={to} className={cls} title={title}>{children}</Link>;
  if (href) return <a href={href} target="_blank" rel="noreferrer" className={cls} title={title}>{children}</a>;
  return <button type="button" onClick={onClick} disabled={disabled} className={cls} title={title}>{children}</button>;
}

/** A video's tall cover; YouTube's frame image falls back to its wide one. */
export function Cover({ v, className = "", style }: { v: { platform: string; code: string; poster: string | null }; className?: string; style?: React.CSSProperties }) {
  // YouTube answers a missing cover with a small grey picture rather than an error, so both count as missing
  const swap = (img: HTMLImageElement) => { const f = coverFallback(v); if (f && img.src !== f) img.src = f; };
  return <img src={cover(v)} alt="" referrerPolicy="no-referrer" className={`object-cover ${className}`} style={style} onError={(e) => swap(e.currentTarget)} onLoad={(e) => { if (e.currentTarget.naturalWidth <= 120) swap(e.currentTarget); }} />;
}

/** Their last posts as bars on a square-root scale, the one that broke out in ink, their usual dashed. */
export function History({ vals, usual, hit, w = 300, h = 64, dark = false, fluid = false }: { vals: number[]; usual: number; hit: number; w?: number; h?: number; dark?: boolean; fluid?: boolean }) {
  if (!vals.length) return null;
  const max = Math.max(...vals, 1);
  const bw = w / vals.length;
  const y = (v: number) => h - Math.max(2, (Math.sqrt(v) / Math.sqrt(max)) * h);
  return (
    <svg width={fluid ? "100%" : w} height={h + 2} viewBox={`0 0 ${w} ${h + 2}`} preserveAspectRatio={fluid ? "none" : undefined} className="block">
      {vals.map((v, i) => <rect key={i} x={i * bw + 1} y={y(v)} width={Math.max(1, bw - 2)} height={h - y(v)} rx={1.5} fill={v >= hit * 0.98 && v === Math.max(...vals.filter((x) => x <= hit * 1.02)) ? (dark ? "#F7F7F2" : "#0B0C0A") : dark ? "#3A3A36" : "#D6D3CA"} />)}
      <line x1={0} x2={w} y1={y(usual)} y2={y(usual)} stroke={dark ? "#A8A69E" : "#57564F"} strokeDasharray="3 3" strokeWidth={1} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function Empty({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mx-auto mt-28 max-w-[520px] px-6 text-center">
      <div className="text-[24px] font-semibold tracking-[-0.02em]">{title}</div>
      {sub && <div className="mt-2 text-[15px] leading-relaxed text-muted">{sub}</div>}
      {action && <div className="mt-6 flex justify-center gap-3">{action}</div>}
    </div>
  );
}

/** The one page width every screen uses. */
export function Main({ children, className = "", wide = false }: { children: ReactNode; className?: string; wide?: boolean }) {
  return <main className={`mx-auto w-full ${wide ? "max-w-[1360px]" : "max-w-[1240px]"} px-6 pb-20 pt-9 lg:px-10 ${className}`}>{children}</main>;
}

/** A page's title row: the title, a line under it, and what to do on the right. */
export function PageHead({ title, sub, right, kicker }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; kicker?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="min-w-0 max-w-[760px]">
        {kicker && <div className="mb-2 text-13 text-muted">{kicker}</div>}
        <h1 className="text-[40px] font-semibold leading-[1.05] tracking-[-0.04em]" style={{ textWrap: "balance" as never }}>{title}</h1>
        {sub && <p className="mt-3 text-[16px] leading-relaxed text-muted">{sub}</p>}
      </div>
      {right && <div className="flex shrink-0 items-center gap-3">{right}</div>}
    </div>
  );
}

/** A dropdown that looks like the chips beside it: its own caret, room on both sides. */
export function Select({ value, onChange, options, className = "", label }: { value: string; onChange: (v: string) => void; options: [string, string][]; className?: string; label?: string }) {
  const on = options.findIndex(([v]) => v === value) > 0;
  return (
    <label className={`relative inline-flex h-9 shrink-0 items-center ${className}`}>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`h-9 cursor-pointer appearance-none rounded-full border pl-4 pr-9 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-green/30 ${on ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-strong"}`}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <CaretDown size={12} weight="bold" className={`pointer-events-none absolute right-3.5 ${on ? "text-white/80" : "text-muted"}`} />
    </label>
  );
}

/** A filter chip: a count beside the word, filled when on. */
export function Chip({ on, children, count, onClick, dashed }: { on?: boolean; children: ReactNode; count?: number; onClick?: () => void; dashed?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-[13px] font-medium transition-colors ${on ? "border-ink bg-ink text-white" : dashed ? "border-dashed border-strong bg-transparent text-muted hover:text-ink" : "border-line bg-white text-ink hover:border-strong"}`}>
      {children}{count !== undefined && <span className={`tnum text-[12px] ${on ? "text-white/60" : "text-faint"}`}>{count}</span>}
    </button>
  );
}

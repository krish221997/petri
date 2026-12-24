import type { CSSProperties, ReactNode } from "react";
import { CaretDown, MagnifyingGlass } from "@phosphor-icons/react";
import { LOGO } from "../../components/kit";
import RAW from "./creators.json";

/* v9: the redesign drawn for Paper. Static screens on real data: the getnummo.com read,
   a YouTube pull on Krish's grant (6 searches, 286 videos) and 23 creators re-measured
   from their last 30 uploads. */

export type Creator = {
  k: string; name: string; handle: string; country: string | null; subs: number; pic: string; vid: string; title: string; at: string; secs: number;
  views: number; likes: number | null; comments: number | null; usual: number; mult: number; lr: number | null; p30: number; hist: number[];
  status: "breakout" | "check" | "normal"; why: string; lang: string | null;
};
export const CREATORS = RAW as unknown as Creator[];
export const C = (k: string) => CREATORS.find((c) => c.k === k)!;
export const BREAKOUTS = CREATORS.filter((c) => c.status === "breakout");

const NO_TALL = new Set(["WGvsk0LIveU"]);
export const cover = (vid: string, tall = true) => `https://i.ytimg.com/vi/${vid}/${tall && !NO_TALL.has(vid) ? "oar2" : "hqdefault"}.jpg`;
export const k = (x: number) => (x >= 1e6 ? `${(x / 1e6).toFixed(x >= 1e7 ? 0 : 1).replace(/\.0$/, "")}M` : x >= 1e3 ? `${(x / 1e3).toFixed(x >= 1e4 ? 0 : 1).replace(/\.0$/, "")}K` : String(x));
export const n = (x: number) => x.toLocaleString("en-US");
export const mult = (x: number) => `${x >= 100 ? Math.round(x) : x >= 10 ? Math.round(x) : x.toFixed(1).replace(/\.0$/, "")}×`;
export const COUNTRY: Record<string, string> = { US: "United States", IN: "India", CA: "Canada", GB: "United Kingdom", AU: "Australia" };
export const ago = (iso: string) => { const d = Math.round((Date.parse("2026-12-23") - Date.parse(iso)) / 864e5); return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 30 ? `${d} days ago` : `${Math.round(d / 30)} mo ago`; };
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export const APPLOGO: Record<string, string> = {
  ...LOGO, youtube: LOGO.youtube, x: "https://cdn.simpleicons.org/x/000000", claude: "https://cdn.simpleicons.org/claude/D97757",
};

export function Logo({ id, size = 20, round = false }: { id: string; size?: number; round?: boolean }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center bg-white ${round ? "rounded-full" : "rounded-[7px]"}`} style={{ width: size + 8, height: size + 8, boxShadow: "0 0 0 1px #E6E4DE" }}>
      <img src={APPLOGO[id]} alt="" style={{ width: size * 0.78, height: size * 0.78 }} />
    </span>
  );
}

export const Label = ({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) => (
  <div className={`label text-faint ${className}`} style={style}>{children}</div>
);

export function Btn({ children, kind = "primary", className = "", size = "md" }: { children: ReactNode; kind?: "primary" | "secondary" | "ghost" | "ink"; className?: string; size?: "sm" | "md" | "lg" }) {
  const s = size === "lg" ? "h-12 px-5 text-[15px]" : size === "sm" ? "h-8 px-3 text-[13px]" : "h-10 px-4 text-[14px]";
  const k2 = kind === "primary" ? "bg-green text-white" : kind === "ink" ? "bg-ink text-white" : kind === "secondary" ? "border border-strong bg-card text-ink" : "text-ink";
  return <span className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium ${s} ${k2} ${className}`}>{children}</span>;
}

export function Dot({ tone }: { tone: "ok" | "warn" | "off" | "bad" }) {
  const c = tone === "ok" ? "#447D5D" : tone === "warn" ? "#B7791F" : tone === "bad" ? "#B42318" : "#B9B5AA";
  return <span className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: c }} />;
}

export function Avatar({ src, size = 32 }: { src: string; size?: number }) {
  return <img src={src} alt="" referrerPolicy="no-referrer" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size, boxShadow: "0 0 0 1px rgba(11,12,10,.08)" }} />;
}

export function Mark({ size = 22 }: { size?: number }) {
  return <img src="/logos/logo-light.svg" alt="" style={{ width: size, height: size }} className="shrink-0" />;
}

const NAV: [string, string][] = [["viral", "What's viral"], ["creators", "Creators"], ["make", "Make yours"], ["results", "Results"]];

/** The app header once a search exists. */
export function Header({ sec }: { sec?: string }) {
  return (
    <div className="flex h-16 shrink-0 items-center gap-7 border-b border-line bg-white px-8">
      <span className="flex items-center gap-2"><Mark /><span className="text-[17px] font-semibold tracking-[-0.02em]">Petri</span></span>
      <span className="flex h-8 items-center gap-2 rounded-control border border-line bg-ground pl-2 pr-2.5 text-13">
        <img src="https://www.google.com/s2/favicons?domain=getnummo.com&sz=64" alt="" className="h-4 w-4 rounded-[4px]" />
        <span className="font-medium">getnummo.com</span><CaretDown size={11} className="text-faint" />
      </span>
      <nav className="flex items-center gap-1">
        {NAV.map(([key, label]) => (
          <span key={key} className={`rounded-control px-3 py-1.5 text-[14px] font-medium ${key === sec ? "bg-ground2 text-ink" : "text-muted"}`}>{label}</span>
        ))}
      </nav>
      <span className="ml-auto flex h-9 w-[260px] items-center gap-2 rounded-control border border-line bg-ground px-3 text-13 text-faint">
        <MagnifyingGlass size={14} /> Search videos and creators <span className="ml-auto font-mono text-11">⌘K</span>
      </span>
      <span className={`flex h-9 items-center gap-2 rounded-full border pl-1.5 pr-3 text-13 ${sec === "apps" ? "border-ink bg-ground2" : "border-line bg-card"}`}>
        <Mark size={22} />
        <span>Your apps</span>
        <span className="h-1.5 w-1.5 rounded-full bg-green" />
      </span>
    </div>
  );
}

const STEPS = ["Read your site", "Your brief", "Search setup", "Searching"];
/** The header during the first run: four steps, then the app. */
export function Steps({ at }: { at: number }) {
  return (
    <div className="flex h-16 shrink-0 items-center gap-8 border-b border-line bg-white px-8">
      <span className="flex items-center gap-2"><Mark /><span className="text-[17px] font-semibold tracking-[-0.02em]">Petri</span></span>
      <div className="mx-auto flex items-center gap-2">
        {STEPS.map((s, i) => (
          <span key={s} className="flex items-center gap-2">
            {i > 0 && <span className="h-px w-8" style={{ background: i <= at ? "#0B0C0A" : "#D6D3CA" }} />}
            <span className={`flex items-center gap-2 text-[13px] ${i === at ? "font-semibold text-ink" : i < at ? "text-ink" : "text-faint"}`}>
              <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] ${i < at ? "bg-ink text-white" : i === at ? "border-[1.5px] border-ink text-ink" : "border border-strong text-faint"}`}>{i < at ? "✓" : i + 1}</span>
              {s}
            </span>
          </span>
        ))}
      </div>
      <span className="flex h-9 items-center gap-2 rounded-full border border-line bg-card pl-1.5 pr-3 text-13"><Mark size={22} /> Your apps</span>
    </div>
  );
}

/** Their last uploads as bars, the breakout in ink, their usual as a dashed line. */
export function History({ c, w = 300, h = 64, dark = false }: { c: Creator; w?: number; h?: number; dark?: boolean }) {
  const vals = c.hist;
  const max = Math.max(...vals);
  const bw = w / vals.length;
  const y = (v: number) => h - Math.max(2, (Math.sqrt(v) / Math.sqrt(max)) * h);
  const uy = y(c.usual);
  return (
    <svg width={w} height={h + 2} viewBox={`0 0 ${w} ${h + 2}`}>
      {vals.map((v, i) => {
        const hit = v >= c.views * 0.98;
        return <rect key={i} x={i * bw + 1} y={y(v)} width={bw - 2} height={h - y(v)} rx={1.5} fill={hit ? (dark ? "#F7F7F2" : "#0B0C0A") : dark ? "#3A3A36" : "#D6D3CA"} />;
      })}
      <line x1={0} x2={w} y1={uy} y2={uy} stroke={dark ? "#A8A69E" : "#57564F"} strokeDasharray="3 3" strokeWidth={1} />
    </svg>
  );
}

export function Page({ children, w = 1440, bg = "bg-ground" }: { children: ReactNode; w?: number; bg?: string }) {
  return <div className={`flex min-h-screen flex-col ${bg} text-ink`} style={{ width: w }}>{children}</div>;
}

export function Flag({ children, tone = "warn" }: { children: ReactNode; tone?: "warn" | "ok" | "info" }) {
  const s = tone === "ok" ? "bg-agar text-greenink" : tone === "info" ? "bg-indigobg text-indigo" : "bg-amberbg text-amber";
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium ${s}`}>{children}</span>;
}

export function Toggle({ on = true }: { on?: boolean }) {
  return (
    <span className="relative inline-block h-5 w-9 shrink-0 rounded-full" style={{ background: on ? "#447D5D" : "#D6D3CA" }}>
      <span className="absolute top-0.5 h-4 w-4 rounded-full bg-white" style={{ left: on ? 18 : 2, boxShadow: "0 1px 2px rgba(0,0,0,.2)" }} />
    </span>
  );
}

export function Check({ on = true }: { on?: boolean }) {
  return <span className={`inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] text-[11px] ${on ? "bg-ink text-white" : "border border-strong bg-white"}`}>{on ? "✓" : ""}</span>;
}

import type { CSSProperties, ReactNode } from "react";
import { CaretDown, CaretLeft, CaretRight, MagnifyingGlass, Play } from "@phosphor-icons/react";
import feed from "../lib/feed.json";
import { LOGO, isDark } from "./kit";

export type FVideo = {
  id: string; platform: "instagram" | "tiktok" | "youtube" | "x" | "linkedin"; handle: string; name: string; views: number;
  comments?: number | null; likes?: number | null; shares?: number | null; posted: string; days: number; poster: string; avatar?: string | null;
  url: string; video?: string | null; caption: string; hook: string; format: string; secs?: number | null; verified?: boolean;
  over?: number | null; usual?: number | null; perDay: number; rising: boolean; cpk?: number | null; spk?: number | null;
};
export type Creator = { name: string | null; followers: number | null; posts: number | null; verified: boolean | null; bio: string | null; url: string | null; email: string | null; emailFrom: string | null; pic: string | null; usual: number | null; n: number | null; recent?: { code: string; plays: number; days: number }[] };
export const F = feed as unknown as {
  creators: Record<string, Creator>;
  videos: FVideo[];
  space: { checked: number; window: number; since: string; medianViews: number; medianCpk: number; medianSpk: number; medianSecs: number; commentCta: number; viral: number; filtered: { handle: string; views: number; why: string }[] };
  formats: { id: string; n: number; views: number; ids: string[] }[];
  dots: { h: string; d: number; x: number; v: number }[];
};
export const V = (id: string) => F.videos.find((v) => v.id === id)!;
export const byH = (h: string) => F.videos.filter((v) => v.handle === h);
export const HERO = "Dg8vemVyLvN";

export const FORMAT_NAME: Record<string, string> = {
  connect: "Connect Claude to an app",
  agents: "Agents doing a real job",
  list: "Free tools, comment a word",
  versus: "This one or that one",
};

export const n = (x: number) => x.toLocaleString("en-US");
export const k = (x: number) =>
  x >= 1e6 ? `${trim((x / 1e6).toFixed(x >= 1e7 ? 0 : 2))}M` : x >= 1e3 ? `${trim((x / 1e3).toFixed(x >= 1e5 ? 0 : 1))}K` : `${x}`;
const trim = (s: string) => (s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, "") : s);
export const ago = (d: number) => (d < 1 ? "today" : d < 2 ? "1 day ago" : `${Math.round(d)} days ago`);
export const date = (iso: string) => {
  if (!/^\d{4}-/.test(iso)) return iso;
  const dt = new Date(iso + "T12:00:00Z");
  return dt.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).replace("Sept", "Sep");
};

/** One's Ink ring: black on light, white on dark. */
export function Ring({ size = 20, white }: { size?: number; white?: boolean }) {
  const w = white ?? isDark();
  return <img src={w ? "/logos/logo-dark.svg" : "/logos/logo-light.svg"} alt="" style={{ width: size, height: size }} className="shrink-0" />;
}

export function Logo({ size = 16, white }: { size?: number; white?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <Ring size={size + 6} white={white} />
      <span className="font-semibold tracking-[-0.02em]" style={{ fontSize: size, color: white ? "#F7F7F2" : undefined }}>Petri</span>
    </span>
  );
}

export function AppLogo({ k: key, size = 20, className = "" }: { k: string; size?: number; className?: string }) {
  const src = key === "instagram" && isDark() ? LOGO.instagramW : key === "tiktok" && isDark() ? LOGO.tiktokW : key === "x" && isDark() ? LOGO.xW : LOGO[key];
  return <img src={src} alt="" className={`shrink-0 object-contain ${className}`} style={{ width: size, height: size }} />;
}

export function Chip({ children, tone = "line", className = "" }: { children: ReactNode; tone?: "line" | "ink" | "rise" | "soft"; className?: string }) {
  const t = tone === "ink" ? "bg-ink text-ground" : tone === "rise" ? "bg-amberbg text-amber" : tone === "soft" ? "bg-ground2 text-muted" : "border border-line bg-card text-muted";
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-[2px] text-12 font-medium ${t} ${className}`}>{children}</span>;
}

export function Button({ children, kind = "primary", size = "md", className = "", style }: { children: ReactNode; kind?: "primary" | "line" | "ink" | "ghost"; size?: "sm" | "md" | "lg"; className?: string; style?: CSSProperties }) {
  const h = size === "sm" ? "h-8 px-3 text-13" : size === "lg" ? "h-12 px-5 text-[15px]" : "h-10 px-4 text-[14px]";
  const t = kind === "primary" ? "bg-green text-white" : kind === "ink" ? "bg-ink text-ground" : kind === "line" ? "border border-strong bg-card text-ink" : "text-ink";
  return <span className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium ${h} ${t} ${className}`} style={style}>{children}</span>;
}

export type Section = "viral" | "creators" | "make" | "results";
const SECTIONS: [Section, string][] = [["viral", "What's viral"], ["creators", "Creators"], ["make", "Make yours"], ["results", "Results"]];

export function TopNav({ active }: { active: Section }) {
  return (
    <div className="flex h-16 items-center gap-6 border-b border-line bg-card px-8">
      <Logo />
      <nav className="flex items-center gap-1">
        {SECTIONS.map(([key, label]) => (
          <span key={key} className={`rounded-control px-3 py-1.5 text-[14px] font-medium ${key === active ? "bg-ground2 text-ink" : "text-muted"}`}>{label}</span>
        ))}
      </nav>
      <span className="ml-auto flex h-9 w-[280px] items-center gap-2 rounded-control border border-line bg-ground px-3 text-13 text-faint">
        <MagnifyingGlass size={14} /> Search videos and creators <span className="ml-auto font-mono text-11">⌘K</span>
      </span>
      <span className="flex h-9 items-center gap-2 rounded-full border border-line bg-card pl-1 pr-2.5 text-13">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-ground2 text-11 font-semibold">M</span>
        <span className="text-ink">maya@withone.ai</span>
        <span className="text-faint">· One</span>
        <CaretDown size={12} className="text-muted" />
      </span>
    </div>
  );
}

/** Section header: breadcrumbs back to the section's first page, the title, and the section's own tabs. */
export function SectionHead({ crumbs, title, sub, tabs, tab, right }: { crumbs: string[]; title: ReactNode; sub?: ReactNode; tabs: [string, ReactNode?][]; tab: string; right?: ReactNode }) {
  return (
    <div className="border-b border-line bg-card">
      <div className="mx-auto max-w-[1280px] px-8 pt-5">
        <div className="flex items-center gap-1.5 text-13">
          {crumbs.length > 1 && <CaretLeft size={12} className="text-faint" />}
          {crumbs.map((c, i) => (
            <span key={i} className="flex items-center gap-1.5">
              {i > 0 && <span className="text-strong">/</span>}
              <span className={i === crumbs.length - 1 ? "text-ink" : "text-muted underline decoration-line underline-offset-4"}>{c}</span>
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-end gap-6">
          <div className="min-w-0 flex-1">
            <h1 className="text-[28px] font-semibold leading-[34px] tracking-[-0.02em]">{title}</h1>
            {sub && <div className="mt-1.5 text-[14px] leading-[21px] text-muted">{sub}</div>}
          </div>
          {right && <div className="flex shrink-0 items-center gap-2 pb-1">{right}</div>}
        </div>
        <div className="mt-4 flex items-center gap-6">
          {tabs.map(([t, count]) => (
            <span key={t} className={`flex items-center gap-1.5 border-b-2 pb-3 text-[14px] font-medium ${t === tab ? "border-ink text-ink" : "border-transparent text-muted"}`}>
              {t}
              {count != null && <span className="tnum text-12 text-faint">{count}</span>}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export const VIRAL_TABS: [string, ReactNode?][] = [["Feed", 21], ["Formats", 4], ["Saved", 3], ["How Petri picks"]];
export const CREATOR_TABS: [string, ReactNode?][] = [["All", new Set(F.videos.map((v) => v.handle)).size], ["Shortlist", 3], ["Outreach", 2]];
export const MAKE_TABS: [string, ReactNode?][] = [["Script"], ["Shots and voice"], ["Brand kit"]];
export const RESULT_TABS: [string, ReactNode?][] = [["Overview"], ["By video", 5], ["By creator", 3]];

export function Page({ active, children }: { active: Section; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-ground">
      <TopNav active={active} />
      {children}
    </div>
  );
}

/** A real short video as a 9:16 card. */
export function Thumb({ v, w = 180, over = true, meta = true, play = false, className = "", style }: { v: FVideo; w?: number; over?: boolean; meta?: boolean; play?: boolean; className?: string; style?: CSSProperties }) {
  const h = Math.round((w * 16) / 9);
  const s = w < 120;
  return (
    <div className={`relative shrink-0 overflow-hidden rounded-card bg-ink ${className}`} style={{ width: w, height: h, ...style }}>
      <img src={v.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-x-0 bottom-0 h-1/2" style={{ backgroundImage: "linear-gradient(to top, rgba(0,0,0,.75), rgba(0,0,0,0))" }} />
      {over && v.over ? (
        <span className="absolute left-2 top-2 rounded-full bg-white px-1.5 py-[1px] text-12 font-semibold text-[#0B0C0A]">{v.over}×</span>
      ) : null}
      {play && (
        <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90">
          <Play size={18} weight="fill" className="text-[#0B0C0A]" />
        </span>
      )}
      {meta && (
        <div className="absolute bottom-2 left-2 right-2 flex items-center gap-1.5">
          <img src={v.platform === "instagram" ? LOGO.instagramW : v.platform === "tiktok" ? LOGO.tiktokW : v.platform === "youtube" ? LOGO.youtubeW : LOGO.xW} alt="" style={{ width: s ? 12 : 14, height: s ? 12 : 14 }} />
          <span className="tnum font-semibold text-white" style={{ fontSize: s ? 11 : 12 }}>{k(v.views)}</span>
        </div>
      )}
    </div>
  );
}

export function Avatar({ v, size = 32 }: { v: FVideo; size?: number }) {
  return v.avatar ? (
    <img src={v.avatar} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-ground2 text-12 font-semibold" style={{ width: size, height: size }}>{v.name[0]}</span>
  );
}

export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`label text-faint ${className}`}>{children}</div>;
}

export function Card({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={`rounded-card border border-line bg-card ${className}`} style={style}>{children}</div>;
}

export { CaretRight };

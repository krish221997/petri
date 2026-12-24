import type { CSSProperties, ReactNode } from "react";
import { CaretDown, MagnifyingGlass, Play, ChatCircle, Sparkle } from "@phosphor-icons/react";
import raw from "../lib/videos.json";

export type Video = {
  id: string; platform: "instagram" | "tiktok" | "youtube" | "x" | "linkedin"; handle: string; name: string; views: number;
  comments?: number; likes?: number; followers?: number; posted: string; poster: string; avatar?: string; url: string; caption: string;
  hook: string; strain: string; over?: number | null; zero?: boolean; copyOf?: string; rising?: boolean; secs?: number;
};
export const VIDEOS = raw as Video[];
export const byHandle = (h: string, i = 0) => VIDEOS.filter((v) => v.handle === h)[i];

export const isDark = () => document.documentElement.classList.contains("dark");
export const isPhone = () => window.innerWidth < 760;

export const fmt = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "")}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : `${n}`);

const CDN = "https://assets.withone.ai/connectors/";
export const LOGO: Record<string, string> = {
  slack: CDN + "slack.svg", stripe: CDN + "stripe.svg", notion: CDN + "notion.svg", github: CDN + "github.svg", claude: "https://cdn.simpleicons.org/claude/D97757",
  youtube: CDN + "youtube.svg", x: CDN + "x.svg", apify: CDN + "apify.svg", firecrawl: CDN + "firecrawl.svg", hunter: CDN + "hunter.svg",
  apollo: CDN + "apollo.svg", higgsfield: CDN + "higgsfield-ai.svg", elevenlabs: CDN + "elevenlabs.svg", heygen: CDN + "hey-gen.svg", fal: CDN + "fal-ai.svg",
  posthog: CDN + "posthog.svg", dub: CDN + "dub.svg", gmail: CDN + "gmail.svg", linkedin: CDN + "linked-in.svg",
  tiktok: "https://cdn.simpleicons.org/tiktok/000000", instagram: "https://cdn.simpleicons.org/instagram/FF0069",
  tiktokW: "https://cdn.simpleicons.org/tiktok/FFFFFF", instagramW: "https://cdn.simpleicons.org/instagram/FFFFFF", xW: "https://cdn.simpleicons.org/x/FFFFFF", youtubeW: "https://cdn.simpleicons.org/youtube/FFFFFF",
};
export const PLATFORM_NAME: Record<string, string> = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", x: "X", linkedin: "LinkedIn" };

/** Petri's mark is One's Ink ring (black on light, white on dark). */
export function PetriMark({ size = 24, className = "" }: { size?: number; className?: string }) {
  return <img src={isDark() ? "/logos/logo-dark.svg" : "/logos/logo-light.svg"} alt="Petri" className={className} style={{ width: size, height: size }} />;
}

export function OneRing({ size = 14, white = false }: { size?: number; white?: boolean }) {
  const dark = white || isDark();
  return <img src={dark ? "/logos/logo-dark.svg" : "/logos/logo-light.svg"} alt="One" style={{ width: size, height: size }} />;
}

export function Wordmark({ by = true, size = 17 }: { by?: boolean; size?: number }) {
  return (
    <span className="flex items-center gap-2">
      <PetriMark size={size + 7} className="text-ink" />
      <span className="font-semibold tracking-[-0.02em] text-ink" style={{ fontSize: size }}>Petri</span>
      {by && (
        <span className="ml-1 hidden items-center gap-1 rounded-full border border-line px-2 py-0.5 text-11 text-muted sm:flex">
          by <OneRing size={11} /> <span className="font-medium text-ink">One</span>
        </span>
      )}
    </span>
  );
}

export function PlatformDot({ p, size = 18, ring = true }: { p: string; size?: number; ring?: boolean }) {
  const dark = isDark();
  const src = p === "tiktok" ? (dark ? LOGO.tiktokW : LOGO.tiktok) : p === "x" && dark ? LOGO.xW : LOGO[p];
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-card" style={{ width: size, height: size, boxShadow: ring ? "0 0 0 1px var(--line)" : undefined }}>
      <img src={src} alt={PLATFORM_NAME[p]} style={{ width: size * 0.58, height: size * 0.58 }} />
    </span>
  );
}

export function AppTile({ k, size = 36, radius = 10 }: { k: string; size?: number; radius?: number }) {
  const local: Record<string, string> = {};
  return (
    <span className="inline-flex shrink-0 items-center justify-center border border-line bg-white" style={{ width: size, height: size, borderRadius: radius }}>
      <img src={local[k] || LOGO[k]} alt={k} style={{ width: size * 0.55, height: size * 0.55 }} />
    </span>
  );
}

export function Btn({ children, kind = "primary", size = "md", className = "", style }: { children: ReactNode; kind?: "primary" | "ink" | "ghost" | "line" | "glass"; size?: "sm" | "md" | "lg"; className?: string; style?: CSSProperties }) {
  const h = size === "sm" ? "h-8 px-3 text-13" : size === "lg" ? "h-12 px-5 text-[15px]" : "h-10 px-4 text-[14px]";
  const k =
    kind === "primary" ? "bg-green text-white" : kind === "ink" ? "bg-ink text-ground" : kind === "line" ? "border border-strong bg-card text-ink" : kind === "glass" ? "border border-white/25 bg-white/15 text-white backdrop-blur" : "text-ink";
  return <span className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium ${h} ${k} ${className}`} style={style}>{children}</span>;
}

/** A sample slide: one real short video, as a glass slide with a specimen tag. */
export function Slide({ v, w = 150, tilt = 0, caption = false, tag = true, className = "", style, label }: { v: Video; w?: number; tilt?: number; caption?: boolean; tag?: boolean; className?: string; style?: CSSProperties; label?: ReactNode }) {
  const h = Math.round((w * 16) / 9);
  const small = w < 130;
  return (
    <div data-rot={tilt || undefined} className={`absolute ${className}`} style={{ width: w, transform: tilt ? `rotate(${tilt}deg)` : undefined, ...style }}>
      <div className="relative overflow-hidden rounded-[14px] bg-ink" style={{ width: w, height: h, boxShadow: "var(--shadow), 0 0 0 3px var(--card)" }}>
        <img src={v.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 h-1/2" style={{ backgroundImage: "linear-gradient(to top, rgba(0,0,0,.72), rgba(0,0,0,0))" }} />
        {caption && !small && (
          <div className="absolute inset-x-2.5 bottom-9 text-[12px] font-bold leading-[15px] text-white" style={{ textShadow: "0 1px 2px rgba(0,0,0,.6)" }}>{clip(v.hook, w > 170 ? 70 : 48)}</div>
        )}
        <div className="absolute bottom-2 left-2 right-2 flex items-center gap-1.5">
          <PlatformDot p={v.platform} size={small ? 16 : 18} ring={false} />
          <span className="tnum text-[12px] font-semibold text-white">{fmt(v.views)}</span>
          {!small && <Play size={10} weight="fill" className="ml-auto text-white/80" />}
        </div>
      </div>
      {tag && label}
    </div>
  );
}
export const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).replace(/[\s,.]+\S*$/, "") + "…" : s);

/** The specimen tag that hangs under a slide. */
export function Tag({ children, tone = "plain", className = "" }: { children: ReactNode; tone?: "plain" | "green" | "amber" | "indigo"; className?: string }) {
  const t = tone === "green" ? "bg-agar text-agarink" : tone === "amber" ? "bg-amberbg text-amber" : tone === "indigo" ? "bg-indigobg text-indigo" : "bg-card text-muted border border-line";
  return <span className={`label inline-flex items-center gap-1 whitespace-nowrap rounded-[6px] px-1.5 py-[3px] ${t} ${className}`}>{children}</span>;
}

export function Over({ v, className = "" }: { v: Video; className?: string }) {
  if (!v.over) return null;
  return <Tag tone="green" className={className}>{v.over}× usual</Tag>;
}

/** Signed-in app chrome: a floating pill nav. */
export function AppNav({ active }: { active: "viral" | "creators" | "make" | "results" }) {
  const items = [
    ["viral", "What's viral"],
    ["creators", "Creators"],
    ["make", "Make yours"],
    ["results", "Results"],
  ] as const;
  return (
    <div className="flex h-16 items-center gap-3 px-4 md:px-8">
      <Wordmark by={false} />
      <div className="mx-auto hidden items-center gap-1 rounded-full border border-line bg-card p-1 md:flex" style={{ boxShadow: "0 1px 2px rgba(11,12,10,.04)" }}>
        {items.map(([k, l]) => (
          <span key={k} className={`rounded-full px-4 py-1.5 text-13 font-medium ${k === active ? "bg-ink text-ground" : "text-muted"}`}>{l}</span>
        ))}
      </div>
      <div className="ml-auto flex items-center gap-2 md:ml-0">
        <span className="hidden h-9 items-center gap-2 rounded-full border border-line bg-card px-3 text-13 text-muted lg:flex"><MagnifyingGlass size={14} />Search videos</span>
        <span className="flex h-9 items-center gap-2 rounded-full border border-line bg-card pl-1 pr-2.5 text-13 text-ink">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-ground2 text-11 font-semibold">K</span>
          <span className="hidden sm:inline">One</span>
          <CaretDown size={12} className="text-muted" />
        </span>
      </div>
    </div>
  );
}

/** Phone tab bar for the signed-in app. */
export function PhoneTabs({ active }: { active: "viral" | "creators" | "make" | "results" }) {
  const items = [["viral", "Viral"], ["creators", "Creators"], ["make", "Make"], ["results", "Results"]] as const;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex h-[72px] items-start justify-around border-t border-line bg-card px-2 pt-2 md:hidden">
      {items.map(([k, l]) => (
        <span key={k} className={`flex flex-col items-center gap-1 text-11 font-medium ${k === active ? "text-ink" : "text-faint"}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${k === active ? "bg-green" : "bg-transparent"}`} />
          {l}
        </span>
      ))}
    </div>
  );
}

export function Dish({ size, className = "", style, children }: { size: number; className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div className={`absolute rounded-full ${className}`} style={{ width: size, height: size, background: "var(--dish-fill)", boxShadow: "inset 0 0 0 1.5px var(--rim), var(--glow)", ...style }}>
      <div className="absolute rounded-full" style={{ inset: Math.max(8, size * 0.022), boxShadow: "inset 0 0 0 1px var(--rim2)" }} />
      {children}
    </div>
  );
}

export { ChatCircle, Sparkle };

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { CaretDown, ChatCircle, DotsThree, Heart, MagnifyingGlass, MusicNotesSimple, PaperPlaneTilt, SpeakerHigh, SpeakerSimpleSlash, Camera } from "@phosphor-icons/react";
import { k, n, type FVideo } from "../../components/shell";
import { ALL, authorizeUrl, byH, creatorOf, DATA, FEED, KINDS, ROTATION, u, useLive } from "./live";

export { ALL, FEED, KINDS, ROTATION };
import { LOGO } from "../../components/kit";

export const q = () => new URLSearchParams(location.search);
export const still = () => q().has("still");

const num = (x: unknown) => Number(x) || 0;

/** The one word a reel asks viewers to comment, read from its caption. */
export function askWord(v: FVideo): string | null {
  const t = `${v.hook ?? ""} ${(v as unknown as { caption?: string }).caption ?? ""}`;
  const m = t.match(/comment\s*[“"'‘]?([A-Za-z0-9]{2,16})[”"'’]?/i) || t.match(/drop\s+[“"'‘]?([A-Za-z0-9]{2,16})[”"'’]?\s+in the comments/i);
  if (!m) return null;
  const w = m[1];
  return /^(and|for|below|the|this|it|to|on|with|if|me)$/i.test(w) ? null : w.toUpperCase();
}

export type Why = { title: string; body: string };
/** Why a reel went viral, only from its real numbers and words. */
export function reasons(v: FVideo): Why[] {
  const out: Why[] = [];
  const x = v as unknown as { caption?: string; secs?: number; spk?: number; cpk?: number; comments?: number; shares?: number; perDay?: number; rising?: boolean };
  if (v.hook && !/comment|link in bio|^\W/i.test(v.hook)) out.push({ title: "The first line does the work", body: `“${v.hook.replace(/\s+/g, " ").slice(0, 90)}${v.hook.length > 90 ? "…" : ""}”` });
  const w = askWord(v);
  if (w) out.push({ title: "It asks for one word", body: `Comment “${w}” to get the guide. ${n(num(x.comments))} people did.` });
  const spk = num(x.spk);
  const S = DATA.space;
  if (spk && S.medianSpk && spk > S.medianSpk * 1.2) out.push({ title: "People sent it to friends", body: `${spk} shares per 1,000 views, ${(spk / S.medianSpk).toFixed(1).replace(/\.0$/, "")}× the usual in this space.` });
  if (x.rising && num(x.perDay) > 20000) out.push({ title: "Still growing", body: `${k(num(x.perDay))} views a day, ${Math.max(1, Math.round(v.days))} days after it went up.` });
  const secs = num(x.secs);
  if (secs) out.push({ title: secs <= S.medianSecs ? "Short and fast" : "Long enough to teach", body: `${secs} seconds. The middle breakout here runs ${S.medianSecs}.` });
  return out.slice(0, 3);
}


export function Mark({ size = 22 }: { size?: number }) {
  return <img src="/logos/logo-light.svg" alt="" style={{ width: size, height: size }} className="shrink-0" />;
}

export function Brand() {
  return (
    <Link to={u("/")} className="flex items-center gap-2">
      <Mark />
      <span className="text-[17px] font-semibold tracking-[-0.02em]">Petri</span>
    </Link>
  );
}

const SECS: [string, string, string][] = [["viral", "What's viral", u("/viral")], ["creators", "Creators", u("/creators")], ["make", "Make yours", u("/make")], ["results", "Results", u("/results")]];

export function Header({ sec }: { sec: string }) {
  return (
    <div className="sticky top-0 z-[200] flex h-16 items-center gap-8 border-b border-line bg-white/90 px-8 backdrop-blur">
      <Brand />
      <nav className="flex items-center gap-1">
        {SECS.map(([key, label, to]) => (
          <Link key={key} to={to} className={`rounded-control px-3 py-1.5 text-[14px] font-medium ${key === sec ? "bg-ground2 text-ink" : "text-muted hover:text-ink"}`}>{label}</Link>
        ))}
      </nav>
      <span className="ml-auto flex h-9 w-[300px] items-center gap-2 rounded-control border border-line bg-ground px-3 text-13 text-faint">
        <MagnifyingGlass size={14} /> Search reels and creators <span className="ml-auto font-mono text-11">⌘K</span>
      </span>
      <Account />
    </div>
  );
}

/** Who this is on Petri: the persona on review boards, else their One sign-in and how many apps it reaches. */
function Account() {
  const L = useLive();
  if (still()) return (
    <span className="flex h-9 items-center gap-2 rounded-full border border-line bg-card pl-1 pr-2.5 text-13">
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-ink text-11 font-semibold text-white">M</span>
      <span className="text-ink">maya@withone.ai</span>
      <CaretDown size={12} className="text-muted" />
    </span>
  );
  if (!L.me?.signedIn) return (
    <a href={authorizeUrl()} className="flex h-9 items-center gap-2 rounded-full bg-green pl-2.5 pr-3.5 text-13 font-medium text-white">
      <img src="/logos/logo-dark.svg" alt="" className="h-4 w-4" /> Connect with One
    </a>
  );
  return (
    <Link to={u("/activity")} className="flex h-9 items-center gap-2 rounded-full border border-line bg-card pl-1.5 pr-3 text-13">
      <img src="/logos/logo-light.svg" alt="" className="h-6 w-6" />
      <span className="text-ink">{L.me.connections.length} apps connected</span>
      <span className="h-1.5 w-1.5 rounded-full bg-green" />
    </Link>
  );
}

export function Crumbs({ items }: { items: [string, string?][] }) {
  return (
    <div className="flex items-center gap-1.5 text-13">
      {items.map(([label, to], i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <span className="text-strong">/</span>}
          {to ? <Link to={to} className="text-muted underline decoration-line underline-offset-4 hover:text-ink">{label}</Link> : <span className="text-ink">{label}</span>}
        </span>
      ))}
    </div>
  );
}

export function PlatformIcon({ p, size = 14, white = false }: { p: string; size?: number; white?: boolean }) {
  const src = white ? (p === "instagram" ? LOGO.instagramW : p === "tiktok" ? LOGO.tiktokW : p === "youtube" ? LOGO.youtubeW : LOGO.xW) : LOGO[p];
  return <img src={src} alt="" style={{ width: size, height: size }} className="shrink-0 object-contain" />;
}

/** A playing reel: the real file when we have it, the cover when we don't. */
export function Reel({ v, play = true, muted = true, className = "", style, interactive = false }: { v: FVideo; play?: boolean; muted?: boolean; className?: string; style?: CSSProperties; interactive?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.muted = muted;
    if (play && !still()) el.play().catch(() => {});
    else el.pause();
  }, [play, muted]);
  const yt = !v.video && v.id.startsWith("yt-") ? v.id.slice(3) : null;
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    // YouTube gives no video file, only its player: mute, unmute, play and pause go to it as messages.
    const w = frame.current?.contentWindow;
    if (!w) return;
    const cmd = (func: string) => w.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");
    cmd(muted ? "mute" : "unMute");
    cmd(play && !still() ? "playVideo" : "pauseVideo");
  }, [play, muted]);
  if (yt) {
    const src = `https://www.youtube.com/embed/${yt}?autoplay=${play && !still() ? 1 : 0}&mute=1&loop=1&playlist=${yt}&controls=${interactive ? 1 : 0}&playsinline=1&rel=0&enablejsapi=1`;
    return (
      <div className={`relative h-full w-full overflow-hidden bg-black ${className}`} style={style}>
        <img src={v.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <iframe ref={frame} src={src} title={v.hook ?? "YouTube video"} allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => { const w = frame.current?.contentWindow; if (w && !muted) w.postMessage(JSON.stringify({ event: "command", func: "unMute", args: [] }), "*"); }}
          className={`${interactive ? "" : "pointer-events-none "}absolute left-1/2 top-1/2 h-full -translate-x-1/2 -translate-y-1/2`} style={{ aspectRatio: "9 / 16", minWidth: "100%" }} />
      </div>
    );
  }
  return v.video ? (
    <video ref={ref} src={v.video} poster={v.poster} muted={muted} loop playsInline className={`h-full w-full object-cover ${className}`} style={style} />
  ) : (
    <img src={v.poster} alt="" className={`h-full w-full object-cover ${className}`} style={style} />
  );
}

/** YouTube sends no video file, only its own player, which draws its own name, title and buttons. */
export const isPlayer = (v: FVideo) => !v.video && v.id.startsWith("yt-");

/** The Reels screen people know: actions down the right, who posted it and the caption at the bottom. */
export function ReelsOverlay({ v, scale = 1 }: { v: FVideo; scale?: number }) {
  const x = v as unknown as { likes?: number; comments?: number; shares?: number };
  const s = (px: number) => Math.round(px * scale);
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%]" style={{ background: "linear-gradient(to top, rgba(0,0,0,.72), rgba(0,0,0,0))" }} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[16%]" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,.42), rgba(0,0,0,0))" }} />
      <div className="absolute flex items-center justify-between text-white" style={{ left: s(16), right: s(16), top: s(46) }}>
        <span className="font-semibold" style={{ fontSize: s(19) }}>Reels</span>
        <Camera size={s(22)} />
      </div>
      <div className="absolute flex flex-col items-center text-white" style={{ right: s(10), bottom: s(92), gap: s(16) }}>
        {[[<Heart size={s(26)} />, k(Number(x.likes) || 0)], [<ChatCircle size={s(26)} />, k(Number(x.comments) || 0)], [<PaperPlaneTilt size={s(25)} />, k(Number(x.shares) || 0)]].map(([ic, label], i) => (
          <span key={i} className="flex flex-col items-center" style={{ gap: s(3) }}>
            {ic}
            <span className="tnum font-medium" style={{ fontSize: s(11.5) }}>{label as string}</span>
          </span>
        ))}
        <DotsThree size={s(22)} weight="bold" />
        <img src={v.avatar || v.poster} alt="" className="rounded-[6px] object-cover ring-2 ring-white" style={{ width: s(26), height: s(26) }} />
      </div>
      <div className="absolute text-white" style={{ left: s(14), right: s(64), bottom: s(22) }}>
        <div className="flex items-center" style={{ gap: s(8) }}>
          <img src={v.avatar || v.poster} alt="" className="rounded-full object-cover" style={{ width: s(30), height: s(30) }} />
          <span className="truncate font-semibold" style={{ fontSize: s(13.5) }}>{v.handle}</span>
          <span className="shrink-0 rounded-[7px] border border-white/70 font-semibold" style={{ fontSize: s(12), padding: `${s(2)}px ${s(8)}px` }}>Follow</span>
        </div>
        <div className="line-clamp-2" style={{ marginTop: s(8), fontSize: s(13), lineHeight: `${s(18)}px` }}>{v.hook}</div>
        <div className="flex items-center opacity-90" style={{ marginTop: s(8), gap: s(6), fontSize: s(12) }}>
          <MusicNotesSimple size={s(12)} /> {v.handle} · Original audio
        </div>
      </div>
    </>
  );
}

/** An iPhone. Children fill the screen. */
export function Phone({ w = 300, children, className = "", style, statusDark = false }: { w?: number; children: ReactNode; className?: string; style?: CSSProperties; statusDark?: boolean }) {
  const h = Math.round(w * 2.06);
  const bez = Math.max(6, Math.round(w * 0.032));
  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: w, height: h, borderRadius: w * 0.17, background: "#0B0C0A", padding: bez, boxShadow: "0 0 0 1.5px #2B2C28, 0 50px 90px -30px rgba(11,12,10,.55), 0 20px 40px -20px rgba(11,12,10,.35)", ...style }}>
      <div className="relative h-full w-full overflow-hidden bg-black" style={{ borderRadius: w * 0.14 }}>
        {children}
        <div className="pointer-events-none absolute left-0 right-0 top-0 z-20 flex items-center justify-between font-semibold" style={{ height: w * 0.12, padding: `0 ${w * 0.085}px`, fontSize: w * 0.048, color: statusDark ? "#0B0C0A" : "#fff" }}>
          <span>9:41</span>
          <span className="flex items-center" style={{ gap: w * 0.015 }}>
            <span className="inline-block rounded-[2px]" style={{ width: w * 0.055, height: w * 0.03, border: `1.5px solid currentColor` }} />
          </span>
        </div>
        <div className="pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 rounded-full bg-black" style={{ top: w * 0.03, width: w * 0.3, height: w * 0.085 }} />
      </div>
    </div>
  );
}

export function MutedPill({ className = "", muted = true, onClick }: { className?: string; muted?: boolean; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur ${className}`}>
      {muted ? <SpeakerSimpleSlash size={14} /> : <SpeakerHigh size={14} />}
    </button>
  );
}

export function Stat({ value, label, tone }: { value: ReactNode; label: string; tone?: string }) {
  return (
    <div>
      <div className="tnum text-[22px] font-semibold leading-7 tracking-[-0.02em]" style={{ color: tone }}>{value}</div>
      <div className="mt-0.5 text-12 text-muted">{label}</div>
    </div>
  );
}

/** Their last reels as bars, oldest left. The breakout is green, so the gap is plain to see. */
export function Bars({ h, w = 300, ht = 64 }: { h: string; w?: number; ht?: number }) {
  const c = creatorOf(h);
  const vids = byH(h);
  if (!c?.recent?.length) return <div className="flex items-center text-12 text-faint" style={{ height: ht }}>Petri reads their last reels when you open them</div>;
  const bars = c.recent.filter((r) => !vids.some((v) => v.url?.includes(r.code))).map((r) => ({ plays: r.plays, days: r.days, viral: false }));
  vids.forEach((v) => bars.push({ plays: v.views, days: v.days, viral: true }));
  bars.sort((a, b) => b.days - a.days);
  const max = Math.max(...bars.map((b) => b.plays));
  const gap = 3;
  const bw = (w - gap * (bars.length - 1)) / bars.length;
  return (
    <div className="flex items-end" style={{ width: w, height: ht, gap }}>
      {bars.map((b, i) => <span key={i} style={{ width: bw, height: Math.max(3, (b.plays / max) * ht), borderRadius: 3, background: b.viral ? "#447D5D" : "#D6D3CA" }} />)}
    </div>
  );
}


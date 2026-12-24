// Petri v12: the one video player. Every place that shows a breakout's video plays it here, with sound,
// play and pause. Petri keeps no media files: it plays the platform's own file link while that is valid
// (Instagram's links expire about two days after a search), and otherwise the platform's own embedded player.
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { ArrowSquareOut, Play, SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";

/** What a player needs from a video record (D.videos) or a find. */
export type Playable = { id: string; platform?: string | null; video?: string | null; url?: string | null; poster?: string | null };
type Embed = { kind: "youtube"; id: string } | { kind: "tiktok"; id: string } | { kind: "instagram"; code: string };
export type Source = { kind: "file"; src: string; embed: Embed | null } | Embed | { kind: "none" };

const igCode = (v: Playable) => String(v.url ?? "").match(/instagram\.com\/(?:p|reels?)\/([^/?#]+)/)?.[1] ?? (v.id.startsWith("ig-") ? v.id.slice(3) : null);

/** How this video can play: its file link first, then the platform's embedded player. */
export function sourceOf(v?: Playable | null): Source {
  if (!v?.id) return { kind: "none" };
  const id = String(v.id);
  const code = igCode(v);
  const embed: Embed | null = id.startsWith("yt-") ? { kind: "youtube", id: id.slice(3) }
    : id.startsWith("tt-") ? { kind: "tiktok", id: id.slice(3) }
    : code && (v.platform === "instagram" || id.startsWith("ig-")) ? { kind: "instagram", code } : null;
  if (v.video && /^https?:/.test(v.video)) return { kind: "file", src: v.video, embed };
  return embed ?? { kind: "none" };
}

// TikTok's player only loads where tiktok.com is reachable (it is blocked in India). Asked once per tab.
let tiktokOk: boolean | null = null;
let tiktokAsk: Promise<boolean> | null = null;
function askTikTok(): Promise<boolean> {
  if (tiktokOk !== null) return Promise.resolve(tiktokOk);
  if (!tiktokAsk) {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 5000);
    tiktokAsk = fetch("https://www.tiktok.com/favicon.ico", { mode: "no-cors", cache: "no-store", signal: stop.signal })
      .then(() => true, () => false)
      .then((ok) => { clearTimeout(timer); tiktokOk = ok; return ok; });
  }
  return tiktokAsk;
}
function useTikTok(on: boolean) {
  const [ok, setOk] = useState<boolean | null>(on ? tiktokOk : null);
  useEffect(() => { if (on) askTikTok().then(setOk); }, [on]);
  return ok;
}

const FILL: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 };
const NAME: Record<string, string> = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", x: "X" };

/**
 * The video, filling its box (the parent is position: relative with overflow hidden).
 * `box` is the box's size in px, needed to fit Instagram's embedded player. Controls sit at zIndex 3,
 * so overlays drawn above (the reel's caption and counts) must use pointerEvents: "none".
 */
export function ReelMedia({ v, box, autoPlay = true, top = 48 }: { v: Playable; box: { w: number; h: number }; autoPlay?: boolean; top?: number }) {
  const first = sourceOf(v);
  const [fileFailed, setFileFailed] = useState(false);
  const src: Source = first.kind === "file" && fileFailed ? first.embed ?? { kind: "none" } : first;
  const tt = useTikTok(src.kind === "tiktok");
  const poster = v.poster ? <img src={v.poster} alt="" style={{ ...FILL, objectFit: "cover" }} /> : null;
  const name = NAME[v.platform ?? ""] ?? "the app";

  if (src.kind === "file") return <>{poster}<FileVideo src={src.src} poster={v.poster} autoPlay={autoPlay} top={top} onFail={() => setFileFailed(true)} /></>;
  if (src.kind === "youtube") {
    const q = `autoplay=${autoPlay ? 1 : 0}&playsinline=1&rel=0&loop=1&playlist=${src.id}&modestbranding=1`;
    // YouTube's player needs to know the page it is on (error 153 without it); the app sends no referrer by default
    return <>{poster}<iframe title="Their video on YouTube" src={`https://www.youtube.com/embed/${src.id}?${q}&origin=${encodeURIComponent(window.location.origin)}`} referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" style={{ ...FILL, zIndex: 3, background: "#000" }} /></>;
  }
  if (src.kind === "instagram") {
    // Instagram's player: a 54px header, then the video in a 4:5 box. Sized so the video covers the box.
    const w = Math.max(box.w, Math.ceil(box.h / 1.25));
    return <>{poster}<iframe title="Their video on Instagram" src={`https://www.instagram.com/reel/${src.code}/embed/`} allow="autoplay; encrypted-media" scrolling="no"
      style={{ position: "absolute", border: 0, zIndex: 3, width: w, height: 54 + w * 1.25 + 8, left: Math.round((box.w - w) / 2), top: -54, background: "#000" }} /></>;
  }
  if (src.kind === "tiktok" && tt) {
    const q = "autoplay=1&loop=1&controls=1&progress_bar=1&play_button=1&volume_control=1&fullscreen_button=0&timestamp=1&music_info=0&description=0&rel=0&native_context_menu=0&closed_caption=0";
    return <>{poster}<iframe title="Their video on TikTok" src={`https://www.tiktok.com/player/v1/${src.id}?${q.replace("autoplay=1", `autoplay=${autoPlay ? 1 : 0}`)}`} allow="autoplay; fullscreen; encrypted-media" style={{ ...FILL, zIndex: 3, background: "#000" }} /></>;
  }
  // can't play here: say why in one line, and link to the video
  const why = src.kind === "tiktok" ? (tt === false ? "TikTok doesn't load on this network, so it can't play here" : null) : `${name} didn't give a video to play`;
  return (
    <>
      {poster}
      {why && (
        <div style={{ position: "absolute", left: 12, right: 12, top: "42%", zIndex: 3, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textAlign: "center" }}>
          <div style={{ fontSize: 13, lineHeight: "18px", color: "#fff", background: "rgba(11,12,10,.72)", borderRadius: 12, padding: "8px 12px", backdropFilter: "blur(6px)" }}>{why}</div>
          {v.url && <a href={v.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5" style={{ fontSize: 13, fontWeight: 500, color: "#0B0C0A", background: "#fff", borderRadius: 99, padding: "6px 12px", textDecoration: "none" }}>Open on {name}<ArrowSquareOut size={14} /></a>}
        </div>
      )}
    </>
  );
}

/** The platform's file link in a video element: tap to play or pause, a sound button, a progress bar you can click. */
function FileVideo({ src, poster, autoPlay, top, onFail }: { src: string; poster?: string | null; autoPlay: boolean; top: number; onFail: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || !autoPlay) return;
    // with sound when the browser allows it (after a click in the app), muted otherwise
    el.muted = false;
    el.play().catch(() => { el.muted = true; setMuted(true); el.play().catch(() => {}); });
  }, [src, autoPlay]);
  const toggle = () => { const el = ref.current; if (!el) return; if (el.paused) el.play().catch(() => {}); else el.pause(); };
  const sound = (e: React.MouseEvent) => { e.stopPropagation(); const el = ref.current; if (!el) return; el.muted = !el.muted; if (!el.muted && el.paused) el.play().catch(() => {}); };
  const seek = (e: React.MouseEvent<HTMLDivElement>) => { e.stopPropagation(); const el = ref.current; const r = e.currentTarget.getBoundingClientRect(); if (el && dur) el.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur; };
  const round: CSSProperties = { border: 0, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center", color: "#fff", background: "rgba(11,12,10,.55)", backdropFilter: "blur(6px)", cursor: "pointer" };
  return (
    <>
      <video ref={ref} src={src} poster={poster ?? undefined} loop playsInline preload="metadata" onClick={toggle} onError={onFail}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 0)} onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        style={{ ...FILL, objectFit: "cover", zIndex: 1, cursor: "pointer" }} />
      {!playing && <button type="button" aria-label="Play" onClick={toggle} style={{ ...round, position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", width: 64, height: 64, zIndex: 3 }}><Play size={28} weight="fill" style={{ marginLeft: 3 }} /></button>}
      <button type="button" aria-label={muted ? "Turn sound on" : "Turn sound off"} onClick={sound} style={{ ...round, position: "absolute", right: 12, top, width: 34, height: 34, zIndex: 3 }}>{muted ? <SpeakerSlash size={17} weight="fill" /> : <SpeakerHigh size={17} weight="fill" />}</button>
      <div role="slider" aria-label="Seek" aria-valuemin={0} aria-valuemax={Math.round(dur)} aria-valuenow={Math.round(t)} onClick={seek} className="petri-seek" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 14, zIndex: 3, cursor: "pointer", display: "flex", alignItems: "flex-end" }}>
        <div style={{ width: "100%", height: 3, background: "rgba(255,255,255,.28)" }}><div style={{ width: `${dur ? (t / dur) * 100 : 0}%`, height: "100%", background: "#fff" }} /></div>
      </div>
    </>
  );
}

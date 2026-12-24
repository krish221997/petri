// One caption style for the whole video: a few words at a time on a soft box, the spoken word lit.
import React, { useMemo } from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { alpha, capTopOf, type Theme } from "../theme";
import { CL, settle } from "../time";
import type { Board, Word } from "../types";

type Chunk = { words: Word[]; s: number; e: number };
export function chunk(words: Word[], max = 4): Chunk[] {
  const out: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => { if (cur.length) out.push({ words: cur, s: cur[0].s, e: cur[cur.length - 1].e }); cur = []; };
  for (const w of words) {
    const prev = cur[cur.length - 1];
    if (prev && (w.s - prev.e > 0.45 || cur.length >= max)) flush();
    cur.push(w);
    if (/[.?!]$/.test(w.w) || (/[,;:]$/.test(w.w) && cur.length >= 2)) flush();
  }
  flush();
  return out;
}

export function Captions({ board, theme }: { board: Board; theme: Theme }) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const chunks = useMemo(() => chunk(board.words ?? []), [board.words]);
  if (board.captions?.style === "off") return null;
  const fr = board.frames.find((x) => t >= x.start && t < x.end);
  if (!fr || fr.captions === false) return null;
  const idx = chunks.findIndex((c, i) => t >= c.s - 0.06 && t < (chunks[i + 1] ? Math.min(chunks[i + 1].s - 0.06, c.e + 0.7) : c.e + 0.7));
  if (idx < 0) return null;
  const c = chunks[idx];
  // a chunk can straddle a cut: keep only the words whose frame shows captions
  const inFrame = c.words.filter((w) => { const g = board.frames.find((x) => w.s >= x.start - 0.02 && w.s < x.end); return !g || g.captions !== false; });
  if (!inFrame.length) return null;
  const prevChunk = chunks[idx - 1];
  const fresh = !prevChunk || c.s - prevChunk.e > 0.35;
  const p = fresh ? settle(f, fps, Math.round((c.s - 0.06) * fps), 260, 24) : 1;
  const top = capTopOf(board.captions?.place);
  if (board.captions?.style === "pill") {
    // a white pill, ink words, the spoken word on a lilac (accent) chip: the way the app sets a highlight
    return (
      <div style={{ position: "absolute", left: 60, right: 60, top, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
        <div style={{
          maxWidth: 940, padding: "14px 22px 16px", borderRadius: 999, background: "#FFFFFF", color: theme.look.ink,
          fontFamily: theme.font.display, fontWeight: 600, fontSize: 56, lineHeight: 1.12, letterSpacing: "-0.02em", textAlign: "center",
          transform: `translateY(${(1 - p) * 14}px) scale(${0.94 + p * 0.06})`, opacity: interpolate(p, [0, 0.3], [0, 1], CL),
          boxShadow: `0 16px 40px ${alpha("#000", 0.35)}`, display: "flex", flexWrap: "wrap", justifyContent: "center", rowGap: 2,
        }}>
          {inFrame.map((w, i) => {
            const on = t >= w.s - 0.03;
            const now = on && t < Math.max(w.e, w.s + 0.18);
            return <span key={i} style={{ padding: "2px 10px 4px", borderRadius: 14, background: now ? theme.accent : "transparent", color: on ? theme.look.ink : alpha(theme.look.ink, 0.35) }}>{w.w}</span>;
          })}
        </div>
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{
        maxWidth: 900, padding: "16px 30px 20px", borderRadius: 26, background: alpha(theme.dark ? theme.bg : "#0B0B0D", 0.86),
        fontFamily: theme.font.display, fontWeight: 600, fontSize: 60, lineHeight: 1.16, letterSpacing: "-0.02em", textAlign: "center",
        color: "#FFFFFF", transform: `translateY(${(1 - p) * 18}px) scale(${0.96 + p * 0.04})`, opacity: interpolate(p, [0, 0.3], [0, 1], CL),
        boxShadow: `0 18px 40px ${alpha("#000", 0.3)}`,
      }}>
        {inFrame.map((w, i) => {
          const on = t >= w.s - 0.03;
          const now = on && t < Math.max(w.e, w.s + 0.18);
          return <span key={i} style={{ color: now ? theme.accentOnBg : on ? "#FFFFFF" : alpha("#FFFFFF", 0.5), marginRight: i < inFrame.length - 1 ? "0.26em" : 0, display: "inline-block", transform: now ? "translateY(-2px)" : undefined }}>{w.w}</span>;
        })}
      </div>
    </div>
  );
}

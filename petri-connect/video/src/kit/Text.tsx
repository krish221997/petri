// Type pieces every scene shares: words that rise as they are said, a small label, money set large.
import React from "react";
import { interpolate } from "remotion";
import { useScene } from "../ctx";
import { CL, easeOut, ramp, settle, timeWords } from "../time";

/** Font size that fits the longest line into the width, between min and max. */
export const fitSize = (lines: string[], width: number, max: number, min: number, k = 0.54) => {
  const longest = Math.max(1, ...lines.map((l) => l.length));
  return Math.round(Math.max(min, Math.min(max, width / (longest * k))));
};

type RevealProps = {
  lines: string[]; size: number; color: string; accent?: string; accentColor?: string; weight?: number;
  lead?: number; align?: "left" | "center"; track?: string; family?: string; startAt?: number; italic?: boolean;
};
/** Each word rises out of its own line mask when the voice says it (or in a quick stagger when it isn't said). */
export function WordReveal({ lines, size, color, accent, accentColor, weight = 600, lead = 1.02, align = "left", track = "-0.035em", family, startAt = 0, italic }: RevealProps) {
  const { f, fps, words, theme } = useScene();
  const flat = lines.flatMap((l) => l.split(/\s+/).filter(Boolean));
  const times = timeWords(flat, words, startAt, Math.min(1.2, 0.12 * flat.length));
  const acc = String(accent ?? "").toLowerCase().split(/\s+/).filter(Boolean).map((w) => w.replace(/[^a-z0-9$%,.']/g, ""));
  let k = 0;
  return (
    <div style={{ fontFamily: family ?? theme.font.display, fontSize: size, fontWeight: weight, lineHeight: lead, letterSpacing: track, color, textAlign: align, fontStyle: italic ? "italic" : "normal" }}>
      {lines.map((line, li) => (
        <div key={li} style={{ display: "flex", flexWrap: "wrap", justifyContent: align === "center" ? "center" : "flex-start", columnGap: "0.24em" }}>
          {line.split(/\s+/).filter(Boolean).map((w, wi) => {
            const at = Math.max(0, times[k++] - 0.06) * fps;
            const p = settle(f, fps, at, 210, 24);
            const isAcc = acc.includes(w.toLowerCase().replace(/[^a-z0-9$%,.']/g, ""));
            return (
              <span key={wi} style={{ display: "inline-block", overflow: "hidden", paddingBottom: "0.08em", marginBottom: "-0.08em" }}>
                <span style={{ display: "inline-block", transform: `translateY(${(1 - p) * 105}%)`, opacity: interpolate(p, [0, 0.35], [0, 1], CL), color: isAcc ? accentColor ?? theme.accentOnBg : undefined }}>{w}</span>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** A small uppercase label, in the mono face. */
export function Kicker({ children, color, delay = 0, size = 30 }: { children: React.ReactNode; color?: string; delay?: number; size?: number }) {
  const { f, theme } = useScene();
  const p = ramp(f, delay, 10);
  return <div style={{ fontFamily: theme.font.mono, fontSize: size, fontWeight: 500, letterSpacing: "0.14em", textTransform: "uppercase", color: color ?? theme.muted, opacity: p, transform: `translateY(${(1 - p) * 14}px)` }}>{children}</div>;
}

/** "$5,000" set like the app sets money: a small raised currency sign and a light, large figure. */
export function Money({ text, size, color, weight = 300 }: { text: string; size: number; color: string; weight?: number }) {
  const { theme } = useScene();
  const m = String(text).match(/^([−-]?)([$€£₹¥]?)(.*)$/) ?? ["", "", "", text];
  return (
    <span style={{ fontFamily: theme.font.num, fontSize: size, fontWeight: weight, letterSpacing: "-0.045em", color, lineHeight: 1, display: "inline-flex", alignItems: "flex-start", fontVariantNumeric: "tabular-nums" }}>
      {m[1] && <span>{m[1]}</span>}
      {m[2] && <span style={{ fontSize: size * 0.42, marginTop: size * 0.12, marginRight: size * 0.06, opacity: 0.6, letterSpacing: 0 }}>{m[2]}</span>}
      <span>{m[3]}</span>
    </span>
  );
}

/** A pill-shaped chip. */
export function Chip({ children, bg, color, size = 30 }: { children: React.ReactNode; bg: string; color: string; size?: number }) {
  const { theme } = useScene();
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 10, background: bg, color, fontFamily: theme.font.body, fontWeight: 600, fontSize: size, padding: `${size * 0.32}px ${size * 0.7}px`, borderRadius: 999, lineHeight: 1.1 }}>{children}</span>;
}

/** Enter motion for a whole block: rise and fade, landing at frame `at`. */
export function useRise(at = 0, dist = 40, stiff = 180) {
  const { f, fps } = useScene();
  const p = settle(f, fps, at, stiff, 22);
  return { p, style: { opacity: interpolate(p, [0, 0.4], [0, 1], CL), transform: `translateY(${(1 - p) * dist}px)` } as React.CSSProperties };
}

export const fadeOutLast = (f: number, dur: number, n = 5) => interpolate(f, [dur - n, dur], [1, 1], { ...CL, easing: easeOut });

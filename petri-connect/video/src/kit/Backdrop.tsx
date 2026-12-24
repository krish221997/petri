// The ground under every frame, kept for the whole video so cuts feel like one place:
// the look's background, two slow light pools in the accent colours, and a soft vignette.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { alpha, type Theme } from "../theme";

export function Backdrop({ theme }: { theme: Theme }) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const a = theme.dark ? 0.16 : 0.22;
  const x1 = 30 + Math.sin(t * 0.21) * 16, y1 = 26 + Math.cos(t * 0.17) * 10;
  const x2 = 72 + Math.cos(t * 0.19) * 14, y2 = 74 + Math.sin(t * 0.23) * 10;
  return (
    <AbsoluteFill style={{ background: theme.bg }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 900px at ${x1}% ${y1}%, ${alpha(theme.accent, a)}, transparent 70%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(800px 800px at ${x2}% ${y2}%, ${alpha(theme.action, a * 0.6)}, transparent 70%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(130% 90% at 50% 45%, transparent 55%, ${alpha("#000000", theme.dark ? 0.45 : 0.08)} 100%)` }} />
    </AbsoluteFill>
  );
}

/** A full-bleed colour plate for impact frames, wiping in from the bottom. */
export function Plate({ color, p }: { color: string; p: number }) {
  const k = Math.min(1, p / 0.97);
  return <AbsoluteFill style={{ background: color, clipPath: k >= 1 ? undefined : `inset(${(1 - k) * 100}% 0 0 0 round ${(1 - k) * 80}px)` }} />;
}

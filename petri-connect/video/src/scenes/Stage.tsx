// Every scene sits in a Stage: the content zone (inside the safe area, above the captions),
// the frame's enter move, and a slow camera push so nothing is ever perfectly still.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { useScene } from "../ctx";
import { SAFE, zone } from "../theme";
import { CL, settle } from "../time";

export function Stage({ children, justify = "center", push = 0.03, pad = true, style }: { children: React.ReactNode; justify?: "center" | "flex-start" | "space-between" | "flex-end"; push?: number; pad?: boolean; style?: React.CSSProperties }) {
  const { f, fps, dur, frame, captions, capPlace } = useScene();
  const z = zone(captions, capPlace);
  const enter = frame.enter ?? "cut";
  const p = settle(f, fps, 0, enter === "pop" ? 240 : 200, enter === "pop" ? 20 : 24);
  const cam = 1 + interpolate(f, [0, dur], [0, push], CL);
  let transform = `scale(${cam})`;
  let opacity = 1;
  if (enter === "pop") { transform = `scale(${cam * (0.9 + 0.1 * p)})`; opacity = interpolate(p, [0, 0.3], [0, 1], CL); }
  if (enter === "slide") { transform = `translateX(${(1 - p) * 160}px) scale(${cam})`; opacity = interpolate(p, [0, 0.3], [0, 1], CL); }
  if (enter === "zoom") { transform = `scale(${cam * (1.14 - 0.14 * p)})`; opacity = interpolate(p, [0, 0.25], [0, 1], CL); }
  return (
    <AbsoluteFill style={{ transform, opacity, transformOrigin: "50% 45%" }}>
      <div style={{ position: "absolute", top: z.top, bottom: 1920 - z.bottom, left: pad ? SAFE.left : 0, right: pad ? 1080 - SAFE.right : 0, display: "flex", flexDirection: "column", justifyContent: justify, ...style }}>
        {children}
      </div>
    </AbsoluteFill>
  );
}

/** The zone's own height, for scenes that size things to fit. */
export const useZoneH = () => { const { captions, capPlace } = useScene(); const z = zone(captions, capPlace); return z.bottom - z.top; };

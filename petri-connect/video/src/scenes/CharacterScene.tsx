// character: one cast member acting a moment, with an optional big label above and a speech bubble.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { castOf, useScene } from "../ctx";
import { Character, type Action, type Mood } from "../kit/Character";
import { PlaceArt, type Place } from "../kit/Places";
import { fitSize, WordReveal } from "../kit/Text";
import { alpha, zone } from "../theme";
import { CL, pop, settle, whenSaid } from "../time";

export const propColors = (theme: ReturnType<typeof useScene>["theme"]) => ({ accent: theme.accent, accentInk: theme.accentInk, ink: theme.ink, paper: theme.surface, good: theme.look.good });

export function Bubble({ text, at, x, y, align = "left", maxW = 560 }: { text: string; at: number; x: number; y: number; align?: "left" | "right"; maxW?: number }) {
  const { f, fps, theme } = useScene();
  const p = pop(f, fps, at);
  const size = text.length > 40 ? 40 : text.length > 24 ? 46 : 52;
  return (
    <div style={{ position: "absolute", left: align === "left" ? x : undefined, right: align === "right" ? 1080 - x : undefined, top: y, maxWidth: maxW, transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})`, transformOrigin: align === "left" ? "0% 100%" : "100% 100%", opacity: interpolate(p, [0, 0.2], [0, 1], CL) }}>
      <div style={{ background: theme.surface, color: theme.ink, fontFamily: theme.font.display, fontWeight: 600, fontSize: size, lineHeight: 1.12, letterSpacing: "-0.02em", padding: "26px 34px 30px", borderRadius: 40, boxShadow: `0 24px 50px ${alpha("#000", 0.3)}` }}>{text}</div>
      <svg width={60} height={44} style={{ position: "absolute", bottom: -36, [align === "left" ? "left" : "right"]: 50 } as React.CSSProperties}><path d={align === "left" ? "M0 0 L60 0 L8 44 Z" : "M0 0 L60 0 L52 44 Z"} fill={theme.surface} /></svg>
    </div>
  );
}

export function CharacterScene() {
  const { frame, theme, f, fps, words, cast, captions, dur, index, capPlace } = useScene();
  const pr = frame.props ?? {};
  const c = castOf(cast, pr.who);
  const z = zone(captions, capPlace);
  const label: string = pr.label ?? "";
  const labelSize = label ? fitSize([label], 900, 132, 78, 0.5) : 0;
  const labelH = label ? labelSize * 1.1 + 40 : 0;
  const floorY = z.bottom - 6;
  const h = Math.min(720, floorY - (z.top + labelH) - (pr.bubble ? 150 : 20));
  const walk = pr.action === "walk-in";
  const arrive = settle(f, fps, 0, 90, 18);
  const x = walk ? interpolate(arrive, [0, 1], [-420, 540]) : 540;
  const action: Action = walk ? (arrive > 0.97 ? "stand" : "walk-in") : (pr.action ?? "stand");
  const poseIn = settle(f, fps, walk ? fps * 0.6 : 2, 160, 20);
  const bubbleAt = pr.bubble ? Math.max(2, ((whenSaid(words, String(pr.bubble).split(" ").slice(0, 2).join(" ")) ?? 0.25) - 0.05) * fps) : 0;
  const talking = !!pr.bubble && words.some((w) => f / fps >= w.s && f / fps <= w.e + 0.05) && f >= bubbleAt;
  const entry = walk ? 1 : settle(f, fps, 0, 200, 22);
  return (
    <AbsoluteFill>
      <PlaceArt place={(pr.place ?? "plain") as Place} theme={theme} floorY={floorY} t={f / fps} />
      {label && <div style={{ position: "absolute", top: z.top, left: 84, right: 84 }}><WordReveal lines={[label]} size={labelSize} color={theme.onBg} accent={pr.accent ?? c.name} accentColor={theme.accentOnBg} /></div>}
      <div style={{ position: "absolute", left: x - h * 0.22, top: floorY - h * 0.02, width: h * 0.44, height: h * 0.05, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(0,0,0,0.45), transparent)", opacity: entry }} />
      <div style={{ position: "absolute", left: x - (h * 400 / 640) / 2, top: floorY - h * 0.975, transform: `translateY(${(1 - entry) * 60}px)`, opacity: interpolate(entry, [0, 0.3], [0, 1], CL) }}>
        <Character c={c} f={f} fps={fps} mood={pr.mood ?? "neutral"} action={action} holds={pr.holds ?? "none"} talking={talking} height={h} seed={index} poseIn={poseIn} propColors={propColors(theme)} />
      </div>
      {pr.bubble && <Bubble text={pr.bubble} at={bubbleAt} x={560} y={floorY - h - 120} />}
      {dur > 0 && null}
    </AbsoluteFill>
  );
}

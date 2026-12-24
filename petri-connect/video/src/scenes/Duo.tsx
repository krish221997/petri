// duo: two cast members on one floor; the speaker talks under a bubble, the other turns to listen.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { castOf, useScene } from "../ctx";
import { Character, type Mood } from "../kit/Character";
import { PlaceArt } from "../kit/Places";
import { zone } from "../theme";
import { CL, settle, whenSaid } from "../time";
import { Bubble, propColors } from "./CharacterScene";

export function Duo() {
  const { frame, theme, f, fps, words, cast, captions, index, capPlace } = useScene();
  const pr = frame.props ?? {};
  const z = zone(captions, capPlace);
  const floorY = z.bottom - 6;
  const left = castOf(cast, pr.left, 0);
  const right = castOf(cast, pr.right, 1);
  const speaker = pr.speaker === "right" ? "right" : "left";
  const h = Math.min(600, floorY - z.top - 300);
  const w = (h * 400) / 640;
  const t = f / fps;
  const speaking = words.some((x) => t >= x.s && t <= x.e + 0.05);
  const bubbleAt = pr.bubble ? Math.max(2, ((whenSaid(words, String(pr.bubble).split(" ").slice(0, 2).join(" ")) ?? 0.2) - 0.05) * fps) : 2;
  const inL = settle(f, fps, 0, 180, 22);
  const inR = settle(f, fps, 4, 180, 22);
  const person = (c: typeof left, side: "left" | "right", p: number, cx: number) => {
    const isSpk = side === speaker;
    const mood: Mood = (side === "left" ? pr.moodLeft : pr.moodRight) ?? (isSpk ? "happy" : "neutral");
    return (
      <div style={{ position: "absolute", left: cx - w / 2, top: floorY - h * 0.975, transform: `translateX(${(1 - p) * (side === "left" ? -200 : 200)}px) scale(${isSpk ? 1.03 : 0.97})`, transformOrigin: "50% 100%", opacity: interpolate(p, [0, 0.3], [0, isSpk ? 1 : 0.92], CL) }}>
        <Character c={c} f={f} fps={fps} mood={mood} action={isSpk ? "point" : "stand"} talking={isSpk && speaking && f >= bubbleAt} height={h} seed={index + (side === "left" ? 0 : 3)} poseIn={settle(f, fps, 6, 160, 20)} propColors={propColors(theme)} look={side === "left" ? "right" : "left"} />
      </div>
    );
  };
  return (
    <AbsoluteFill>
      <PlaceArt place={pr.place ?? "plain"} theme={theme} floorY={floorY} t={t} />
      {person(left, "left", inL, 300)}
      {person(right, "right", inR, 780)}
      {pr.bubble && <Bubble text={pr.bubble} at={bubbleAt} x={speaker === "left" ? 120 : 960} y={z.top + 20} align={speaker === "left" ? "left" : "right"} maxW={760} />}
    </AbsoluteFill>
  );
}

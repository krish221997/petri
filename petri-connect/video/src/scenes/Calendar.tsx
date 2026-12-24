// calendar: time running through a month. Days fill from `from` to `to` while the big day counter runs.
import React from "react";
import { interpolate } from "remotion";
import { castOf, useScene } from "../ctx";
import { Character } from "../kit/Character";
import { Kicker } from "../kit/Text";
import { alpha } from "../theme";
import { CL, easeInOut, settle } from "../time";
import { propColors } from "./CharacterScene";
import { Stage } from "./Stage";

export function Calendar() {
  const { frame, theme, f, fps, dur, cast, index } = useScene();
  const pr = frame.props ?? {};
  const from = Math.max(1, Number(pr.from ?? 1)), to = Math.min(31, Math.max(from, Number(pr.to ?? 30)));
  const k = interpolate(f, [6, Math.max(12, dur - 10)], [0, 1], { ...CL, easing: easeInOut });
  const day = Math.round(from + (to - from) * k);
  const inP = settle(f, fps, 0, 190, 24);
  const who = pr.who ? castOf(cast, pr.who) : null;
  const tone = pr.tone === "bad" ? theme.badSolid : pr.tone === "good" ? theme.goodSolid : theme.accent;
  return (
    <Stage>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", opacity: inP }}>
        <div>
          <Kicker size={30}>{pr.label ?? "This month"}</Kicker>
          <div style={{ marginTop: 10, fontFamily: theme.font.num, fontSize: 150, fontWeight: 300, letterSpacing: "-0.05em", color: theme.onBg, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>Day {day}</div>
        </div>
        {who && <div style={{ marginBottom: -20 }}><Character c={who} f={f} fps={fps} mood={pr.mood ?? (pr.tone === "bad" && k > 0.5 ? "worried" : "neutral")} height={300} seed={index} propColors={propColors(theme)} holds={pr.holds ?? "none"} /></div>}
      </div>
      <div style={{ marginTop: 40, display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 14, transform: `translateY(${(1 - inP) * 40}px)`, opacity: inP }}>
        {Array.from({ length: 31 }, (_, i) => {
          const d = i + 1;
          const done = d >= from && d <= day;
          const now = d === day;
          return (
            <div key={i} style={{ aspectRatio: "1 / 1", borderRadius: 22, background: done ? alpha(tone, now ? 1 : 0.55) : theme.panel, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: theme.font.num, fontSize: 38, fontWeight: now ? 600 : 400, color: done ? (tone === theme.accent ? theme.accentInk : "#FFFFFF") : theme.muted, transform: now ? "scale(1.08)" : undefined, boxShadow: now ? `0 12px 30px ${alpha("#000", 0.35)}` : undefined }}>{d}</div>
          );
        })}
      </div>
    </Stage>
  );
}

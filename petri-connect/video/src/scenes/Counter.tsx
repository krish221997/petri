// counter: a money number on the move. It settles on the moment its number is said; the bar and the
// day marker move with it, and the colour turns to the tone as it travels.
import React from "react";
import { interpolate, interpolateColors } from "remotion";
import { castOf, useScene } from "../ctx";
import { Character } from "../kit/Character";
import { Kicker, Money } from "../kit/Text";
import { CL, easeInOut, landOn, money, settle } from "../time";
import { propColors } from "./CharacterScene";
import { Stage } from "./Stage";

export function Counter() {
  const { frame, theme, f, fps, words, dur, cast, index } = useScene();
  const pr = frame.props ?? {};
  const from = Number(pr.from ?? 0), to = Number(pr.to ?? 0);
  const prefix = pr.prefix ?? "$", suffix = pr.suffix ?? "";
  // endText: words that replace the figure as it lands ("Almost zero"), so no made-up amount is ever shown
  const endText = pr.endText ? String(pr.endText) : null;
  const said = landOn(words, pr.say ?? endText ?? money(to, prefix, suffix));
  const land = said !== null ? Math.min(dur - 4, (said + 0.35) * fps) : dur * 0.72;
  const start = Math.min(land - 6, Math.max(4, said !== null ? (said - 1.1) * fps : 6));
  const k = interpolate(f, [start, land], [0, 1], { ...CL, easing: easeInOut });
  const v = from + (to - from) * k;
  const tone = theme.tone(pr.tone);
  const color = pr.tone && pr.tone !== "neutral" ? interpolateColors(k, [0, 1], [theme.onBg, tone.fg]) : theme.onBg;
  const bf = Number(pr.barFrom ?? (to >= from ? 0 : 1)), bt = Number(pr.barTo ?? (to >= from ? 1 : 0.04));
  const fill = bf + (bt - bf) * k;
  const inP = settle(f, fps, 0, 200, 24);
  const day = Math.round(1 + 29 * k);
  const who = pr.who ? castOf(cast, pr.who) : null;
  const size = String(money(Math.max(Math.abs(from), Math.abs(to)), prefix, suffix)).length > 8 ? 200 : 250;
  return (
    <Stage justify="center">
      <div style={{ opacity: inP, transform: `translateY(${(1 - inP) * 30}px)` }}>
        <Kicker size={32}>{pr.label}</Kicker>
        <div style={{ marginTop: 22, marginLeft: -8, position: "relative", height: size * 1.02 }}>
          <div style={{ position: "absolute", left: 0, top: 0, opacity: endText ? interpolate(k, [0.86, 0.95], [1, 0], CL) : 1, filter: endText ? `blur(${interpolate(k, [0.86, 0.95], [0, 10], CL)}px)` : undefined }}><Money text={money(v, prefix, suffix)} size={size} color={color} /></div>
          {endText && <div style={{ position: "absolute", left: 8, top: size * 0.12, whiteSpace: "nowrap", fontFamily: theme.font.display, fontWeight: 600, fontSize: Math.min(size * 0.62, 1700 / Math.max(6, endText.length)), letterSpacing: "-0.04em", lineHeight: 1, color: tone.fg === theme.onBg ? theme.onBg : tone.fg, opacity: interpolate(k, [0.9, 1], [0, 1], CL), transform: `translateY(${interpolate(k, [0.9, 1], [24, 0], CL)}px)` }}>{endText}</div>}
        </div>
        {pr.bar !== false && (
          <div style={{ marginTop: 46 }}>
            <div style={{ height: 30, borderRadius: 15, background: theme.panel2, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${Math.max(0.02, Math.min(1, fill)) * 100}%`, borderRadius: 15, background: pr.tone === "bad" ? interpolateColors(k, [0, 1], [theme.look.good, theme.badSolid]) : pr.tone === "good" ? theme.goodSolid : theme.accent }} />
            </div>
            {pr.days && (
              <div style={{ marginTop: 18, display: "flex", justifyContent: "space-between", fontFamily: theme.font.mono, fontSize: 28, letterSpacing: "0.1em", color: theme.muted }}>
                <span>DAY 1</span>
                <span style={{ color: theme.onBg, opacity: k > 0.02 && k < 0.98 ? 1 : 0 }}>DAY {day}</span>
                <span>DAY 30</span>
              </div>
            )}
          </div>
        )}
      </div>
      {who && (
        <div style={{ marginTop: 40, alignSelf: "center", opacity: inP }}>
          <Character c={who} f={f} fps={fps} mood={pr.tone === "bad" ? (k > 0.6 ? "worried" : "neutral") : pr.tone === "good" ? (k > 0.6 ? "happy" : "neutral") : "neutral"} height={400} seed={index} propColors={propColors(theme)} holds={pr.holds ?? "none"} />
        </div>
      )}
    </Stage>
  );
}

// number: one figure that lands hard, on its word. A range ("$1,500–$1,750") stacks as two figures
// with a small "to". "stage" sets it on the accent card (ink on lilac).
import React from "react";
import { interpolate } from "remotion";
import { useScene } from "../ctx";
import { Kicker, Money, useRise } from "../kit/Text";
import { alpha } from "../theme";
import { CL, landOn, pop } from "../time";
import { Stage } from "./Stage";

const isFigure = (s: string) => /^[−-]?[$€£₹¥]?[\d,.]+[kKmM%]?$/.test(s);
/** rough width of a figure in em, with the small raised currency sign */
const emOf = (s: string) => s.replace(/[$€£₹¥]/g, "").length * 0.56 + (/[$€£₹¥]/.test(s) ? 0.5 : 0);

export function NumberScene() {
  const { frame, theme, f, fps, words } = useScene();
  const pr = frame.props ?? {};
  const value = String(pr.value ?? "");
  const said = landOn(words, pr.say ?? value);
  const at = Math.max(3, ((said ?? 0.25) - 0.08) * fps);
  const p = pop(f, fps, at);
  const stage = pr.tone === "stage";
  const tone = theme.tone(pr.tone);
  const color = stage ? theme.accentInk : pr.tone === "good" || pr.tone === "bad" ? tone.fg : theme.onBg;
  const avail = stage ? 792 : 912;
  const parts = value.split(/\s*[–—]\s*|\s+to\s+/);
  const range = parts.length === 2 && parts.every(isFigure) && emOf(value) * 200 > avail;
  const sub = useRise(at + 8, 24);
  const lab = useRise(0, 20);
  const second = pop(f, fps, at + 7);
  let figure: React.ReactNode;
  if (range) {
    const size = Math.min(230, Math.floor(avail / Math.max(...parts.map(emOf))));
    figure = (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <Money text={parts[0]} size={size} color={color} />
        <div style={{ display: "flex", alignItems: "center", gap: 22, opacity: interpolate(second, [0, 0.3], [0, 1], CL), transform: `translateY(${(1 - second) * 30}px)` }}>
          <span style={{ fontFamily: theme.font.mono, fontSize: 34, letterSpacing: "0.12em", textTransform: "uppercase", color: stage ? alpha(theme.accentInk, 0.6) : theme.muted }}>to</span>
          <Money text={parts[1]} size={size} color={color} />
        </div>
      </div>
    );
  } else if (isFigure(value)) {
    figure = <Money text={value} size={Math.min(270, Math.floor(avail / emOf(value)))} color={color} />;
  } else {
    figure = <div style={{ fontFamily: theme.font.num, fontSize: Math.min(220, Math.floor(avail / Math.max(1, value.length * 0.52))), fontWeight: 400, letterSpacing: "-0.045em", lineHeight: 1, color }}>{value}</div>;
  }
  const body = (
    <>
      <div style={lab.style}><Kicker size={34} color={stage ? alpha(theme.accentInk, 0.7) : theme.muted}>{pr.label}</Kicker></div>
      <div style={{ marginTop: 24, transform: `scale(${interpolate(p, [0, 1], [1.3, 1])})`, transformOrigin: "0% 60%", opacity: interpolate(p, [0, 0.25], [0, 1], CL), filter: `blur(${interpolate(p, [0, 0.6], [12, 0], CL)}px)` }}>{figure}</div>
      {pr.sub && <div style={{ ...sub.style, marginTop: 30, fontFamily: theme.font.body, fontSize: 48, lineHeight: 1.2, color: stage ? alpha(theme.accentInk, 0.75) : theme.muted, maxWidth: 820 }}>{pr.sub}</div>}
    </>
  );
  return (
    <Stage>
      {stage ? <div style={{ background: theme.accent, borderRadius: theme.radius * 1.6, padding: "60px 60px 66px", boxShadow: `0 40px 90px ${alpha("#000", 0.35)}` }}>{body}</div> : body}
    </Stage>
  );
}

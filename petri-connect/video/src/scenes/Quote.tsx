// quote: a line said with weight, set large between oversized marks.
import React from "react";
import { useScene } from "../ctx";
import { fitSize, WordReveal } from "../kit/Text";
import { settle } from "../time";
import { Stage } from "./Stage";

const wrap = (text: string, per = 16) => {
  const out: string[] = [];
  let cur = "";
  for (const w of text.split(/\s+/).filter(Boolean)) { if ((cur + " " + w).trim().length > per && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
  if (cur) out.push(cur);
  return out;
};

export function Quote() {
  const { frame, theme, f, fps } = useScene();
  const pr = frame.props ?? {};
  const text = String(pr.text ?? "");
  const per = text.length > 70 ? 20 : 16;
  const lines = wrap(text, per).slice(0, 6);
  const size = fitSize(lines, 900, 104, 66, 0.5);
  const m = settle(f, fps, 0, 160, 22);
  return (
    <Stage>
      <div style={{ fontFamily: theme.font.display, fontSize: 300, lineHeight: 0.6, height: 130, color: theme.accentOnBg, opacity: m, transform: `translateY(${(1 - m) * 40}px)` }}>“</div>
      <WordReveal lines={lines} size={size} color={theme.onBg} accent={pr.accent} accentColor={theme.accentOnBg} weight={500} lead={1.08} />
      {pr.by && <div style={{ marginTop: 34, fontFamily: theme.font.mono, fontSize: 28, letterSpacing: "0.12em", textTransform: "uppercase", color: theme.muted }}>{pr.by}</div>}
    </Stage>
  );
}

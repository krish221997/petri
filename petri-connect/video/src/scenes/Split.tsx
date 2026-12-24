// split: two things, one above the other (more room for words in a tall frame). Each lands when said;
// a "vs" sits on the seam; the verdict follows.
import React from "react";
import { interpolate } from "remotion";
import { useScene } from "../ctx";
import { Kicker, useRise, WordReveal } from "../kit/Text";
import { alpha } from "../theme";
import { CL, landOn, pop } from "../time";
import { Stage } from "./Stage";

type Side = { label?: string; value?: string; tone?: string; say?: string };

export function Split() {
  const { frame, theme, f, fps, words, dur } = useScene();
  const pr = frame.props ?? {};
  const sides: Side[] = [pr.left ?? {}, pr.right ?? {}];
  const ats = sides.map((s, i) => Math.max(3 + i * 8, ((landOn(words, s.say ?? s.value ?? s.label) ?? 0.25 + i * 0.6) - 0.08) * fps));
  const vAt = Math.min(dur - 12, Math.max(Math.max(...ats) + 12, ((pr.verdict ? landOn(words, pr.verdict) : null) ?? 0) * fps));
  const vs = pop(f, fps, Math.min(...ats) + 6);
  const verdict = useRise(vAt, 30);
  return (
    <Stage>
      <div style={{ display: "flex", flexDirection: "column", gap: 22, position: "relative" }}>
        {sides.map((s, i) => {
          const p = pop(f, fps, ats[i]);
          const strong = s.tone === "good" || s.tone === "bad";
          const stage = s.tone === "stage";
          const fg = stage ? theme.accentInk : strong ? theme.tone(s.tone).fg : theme.onBg;
          const v = String(s.value ?? "");
          const size = Math.min(150, Math.floor(780 / Math.max(1, v.length * 0.56)));
          return (
            <div key={i} style={{ background: stage ? theme.accent : theme.panel, borderRadius: theme.radius * 1.3, padding: "34px 44px 42px", border: stage ? "none" : `2px solid ${theme.line}`, transform: `translateX(${(1 - p) * (i ? 140 : -140)}px)`, opacity: interpolate(p, [0, 0.3], [0, 1], CL), boxShadow: stage ? `0 30px 70px ${alpha("#000", 0.35)}` : undefined }}>
              <Kicker size={30} color={stage ? alpha(theme.accentInk, 0.7) : theme.muted}>{s.label}</Kicker>
              <div style={{ marginTop: 18, fontFamily: theme.font.display, fontWeight: stage ? 600 : 500, fontSize: size, letterSpacing: "-0.045em", lineHeight: 1, color: fg, textDecoration: !stage && pr.strike === i ? `line-through ${alpha(theme.bad, 0.9)} 8px` : undefined }}>{v}</div>
            </div>
          );
        })}
        <div style={{ position: "absolute", right: 56, top: "50%", width: 104, height: 104, marginTop: -52, borderRadius: 52, background: theme.bg, border: `2px solid ${theme.line}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: theme.font.mono, fontSize: 32, color: theme.muted, transform: `scale(${vs})` }}>vs</div>
      </div>
      {pr.verdict && <div style={{ ...verdict.style, marginTop: 50 }}><WordReveal lines={[pr.verdict]} size={68} color={theme.onBg} accent={pr.accent} startAt={vAt / fps} /></div>}
    </Stage>
  );
}

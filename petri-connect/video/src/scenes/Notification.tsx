// notification: a phone alert dropping in over a quiet lock screen.
import React from "react";
import { interpolate } from "remotion";
import { useScene } from "../ctx";
import { alpha, mix } from "../theme";
import { CL, landOn, settle } from "../time";
import { Stage } from "./Stage";

export function Notification() {
  const { frame, theme, f, fps, words } = useScene();
  const pr = frame.props ?? {};
  const said = landOn(words, pr.say ?? pr.amount ?? pr.title);
  const at = Math.max(3, ((said ?? 0.35) - 0.35) * fps);
  const p = settle(f, fps, at, 190, 20);
  const clock = settle(f, fps, 0, 140, 24);
  const tone = theme.tone(pr.tone);
  const amountColor = pr.tone === "good" ? theme.look.good : pr.tone === "bad" ? theme.look.bad : theme.ink;
  const app = String(pr.app ?? "Bank");
  return (
    <Stage justify="center">
      <div style={{ textAlign: "center", opacity: clock, transform: `translateY(${(1 - clock) * 20}px)` }}>
        <div style={{ fontFamily: theme.font.body, fontSize: 36, color: alpha(theme.onBg, 0.6), fontWeight: 500 }}>{pr.date ?? "Friday"}</div>
        <div style={{ fontFamily: theme.font.num, fontSize: 230, fontWeight: 300, letterSpacing: "-0.04em", color: alpha(theme.onBg, 0.85), lineHeight: 1 }}>{pr.time ?? "9:41"}</div>
      </div>
      <div style={{ marginTop: 120, transform: `translateY(${(1 - p) * -120}px) scale(${interpolate(p, [0, 1], [0.92, 1])})`, opacity: interpolate(p, [0, 0.25], [0, 1], CL) }}>
        <div style={{ background: alpha(theme.surface, 0.96), borderRadius: 56, padding: "40px 40px", display: "flex", gap: 28, alignItems: "center", boxShadow: `0 40px 80px ${alpha("#000", 0.4)}` }}>
          <div style={{ width: 130, height: 130, borderRadius: 32, background: theme.accent, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: theme.font.display, fontWeight: 700, fontSize: 56, color: theme.accentInk, flexShrink: 0 }}>{app.slice(0, 1).toUpperCase()}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: theme.font.body, fontSize: 30, color: mix(theme.ink, theme.surface, 0.45), fontWeight: 500 }}><span style={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>{app}</span><span>now</span></div>
            <div style={{ marginTop: 6, fontFamily: theme.font.body, fontSize: 52, color: theme.ink, fontWeight: 600, letterSpacing: "-0.02em" }}>{pr.title}</div>
            <div style={{ marginTop: 4, fontFamily: theme.font.body, fontSize: 42, color: mix(theme.ink, theme.surface, 0.3), lineHeight: 1.2 }}>{pr.body}</div>
          </div>
          {pr.amount && <div style={{ fontFamily: theme.font.num, fontSize: 64, fontWeight: 500, letterSpacing: "-0.03em", color: amountColor, flexShrink: 0 }}>{pr.amount}</div>}
        </div>
      </div>
      {tone && null}
    </Stage>
  );
}

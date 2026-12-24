// list: items that arrive and tick as they are said. upTo keeps later items as quiet placeholders.
import React from "react";
import { Audio, interpolate, Sequence } from "remotion";
import { useScene } from "../ctx";
import { useRise } from "../kit/Text";
import { alpha } from "../theme";
import { CL, landOn, pop, settle } from "../time";
import { Stage } from "./Stage";

export function List() {
  const { frame, theme, f, fps, words, dur, assetBase, sfx } = useScene();
  const pr = frame.props ?? {};
  const items: string[] = (pr.items ?? []).slice(0, 6).map(String);
  const upTo = Math.min(items.length, Number(pr.upTo ?? items.length));
  const head = useRise(0, 20);
  const gap = Math.max(4, Math.min(12, (dur * 0.42) / Math.max(1, upTo)));
  let last = 4;
  const ats = items.map((it, i) => {
    const s = landOn(words, it, last / fps - 0.2);
    const at = s !== null ? Math.max(last, (s - 0.12) * fps) : last + (i ? gap : 0);
    last = at + 3;
    return at;
  });
  const size = items.length > 5 ? 54 : items.length > 3 ? 60 : 68;
  return (
    <Stage>
      <div style={{ ...head.style, fontFamily: theme.font.display, fontSize: String(pr.title ?? "").length > 22 ? 76 : 92, fontWeight: 600, letterSpacing: "-0.035em", color: theme.onBg, marginBottom: 44, lineHeight: 1.04 }}>{pr.title}</div>
      {items.map((it, i) => {
        const shown = i < upTo;
        const p = settle(f, fps, ats[i], 200, 22);
        const tk = pop(f, fps, ats[i] + 4);
        const on = shown && f >= ats[i];
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 28, padding: "20px 0", borderTop: i ? `2px solid ${theme.line}` : "none", opacity: shown ? interpolate(p, [0, 0.3], [0.32, 1], CL) : 0.36, transform: `translateX(${shown ? (1 - p) * 40 : 0}px)` }}>
            <div style={{ width: 64, height: 64, borderRadius: 32, flexShrink: 0, background: on ? theme.accent : "transparent", border: on ? "none" : `3px solid ${alpha(theme.onBg, 0.3)}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {pr.tick !== false && on ? (
                <svg width={34} height={34} viewBox="0 0 34 34"><path d="M7 18 L14 25 L28 9" stroke={theme.accentInk} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={40} strokeDashoffset={40 * (1 - tk)} /></svg>
              ) : <span style={{ fontFamily: theme.font.mono, fontSize: 28, color: on ? theme.accentInk : theme.muted }}>{i + 1}</span>}
            </div>
            <span style={{ fontFamily: theme.font.body, fontSize: size, fontWeight: 500, color: theme.onBg, letterSpacing: "-0.02em", lineHeight: 1.12 }}>{it}</span>
            {sfx && shown && <Sequence from={Math.round(ats[i] + 4)} durationInFrames={10}><Audio src={`${assetBase}/sfx/tick.wav`} volume={0.25} /></Sequence>}
          </div>
        );
      })}
    </Stage>
  );
}

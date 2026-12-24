// bars: where money goes. Each bar fills when its line is said; the highlighted one wears the accent.
import React from "react";
import { interpolate } from "remotion";
import { useScene } from "../ctx";
import { Kicker, Money, useRise } from "../kit/Text";
import { CL, landOn, settle } from "../time";
import { Stage } from "./Stage";

export function Bars() {
  const { frame, theme, f, fps, words, dur } = useScene();
  const pr = frame.props ?? {};
  const items: { label: string; value: number; display?: string; tone?: string; say?: string }[] = (pr.items ?? []).slice(0, 6);
  const max = Math.max(1, ...items.map((x) => Number(x.value) || 0));
  const head = useRise(0, 24);
  const spread = Math.max(6, Math.min(16, (dur * 0.5) / Math.max(1, items.length)));
  let last = 4;
  const ats = items.map((it, i) => {
    const s = it.say ? landOn(words, it.say, last / fps - 0.2) : landOn(words, it.label, last / fps - 0.2) ?? landOn(words, it.display, last / fps - 0.2);
    const at = s !== null ? Math.max(last, (s - 0.1) * fps) : last + (i ? spread : 0);
    last = at + 3;
    return at;
  });
  const few = items.length <= 3;
  const rowH = few ? 210 : items.length > 4 ? 124 : 156;
  return (
    <Stage>
      <div style={{ ...head.style, display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 40 }}>
        <div style={{ fontFamily: theme.font.display, fontSize: 80, fontWeight: 600, letterSpacing: "-0.035em", color: theme.onBg, lineHeight: 1.04, maxWidth: pr.total ? 600 : 912 }}>{pr.title}</div>
        {pr.total && <div style={{ textAlign: "right" }}><Kicker size={24}>Total</Kicker><Money text={String(pr.total)} size={76} color={theme.onBg} /></div>}
      </div>
      {items.map((it, i) => {
        const p = settle(f, fps, ats[i], 150, 22);
        const hi = pr.highlight === i;
        const tone = it.tone ? theme.tone(it.tone) : null;
        const color = hi ? theme.accent : tone ? tone.solid : theme.panel2;
        const txt = hi ? theme.accentOnBg : tone ? tone.fg : theme.onBg;
        return (
          <div key={i} style={{ height: rowH, opacity: interpolate(p, [0, 0.3], [0.25, 1], CL) }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontFamily: theme.font.body, fontSize: few ? 50 : 42, color: theme.onBg, marginBottom: 16 }}>
              <span style={{ fontWeight: hi ? 600 : 500 }}>{it.label}</span>
              <span style={{ fontFamily: theme.font.num, fontWeight: few ? 400 : 500, fontSize: few ? 76 : undefined, letterSpacing: "-0.03em", color: txt, fontVariantNumeric: "tabular-nums" }}>{it.display ?? it.value}</span>
            </div>
            <div style={{ height: few ? 48 : 28, borderRadius: 24, background: theme.panel, overflow: "hidden" }}>
              <div style={{ width: `${p * (Number(it.value) / max) * 100}%`, height: "100%", borderRadius: 24, background: color === theme.panel2 ? theme.muted : color }} />
            </div>
          </div>
        );
      })}
    </Stage>
  );
}

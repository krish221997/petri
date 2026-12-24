// ring: shares of a whole. Segments draw one after another as each is said; the centre holds the figure.
import React from "react";
import { interpolate } from "remotion";
import { useScene } from "../ctx";
import { Money, useRise } from "../kit/Text";
import { alpha, mix } from "../theme";
import { CL, landOn, settle } from "../time";
import { Stage } from "./Stage";

export function Ring() {
  const { frame, theme, f, fps, words, dur } = useScene();
  const pr = frame.props ?? {};
  const items: { label: string; value: number; display?: string; tone?: string; say?: string }[] = (pr.items ?? []).slice(0, 6);
  const total = items.reduce((a, x) => a + (Number(x.value) || 0), 0) || 1;
  const palette = [theme.accent, theme.look.action, theme.goodSolid, theme.look.warn, mix(theme.onBg, theme.bg, 0.45), mix(theme.accent, theme.bg, 0.5)];
  const head = useRise(0, 20);
  const R = items.length > 3 ? 230 : 260, SW = 86, C = 2 * Math.PI * R;
  let last = 4;
  const ats = items.map((it, i) => { const s = landOn(words, it.say ?? it.label, last / fps - 0.2); const at = s !== null ? Math.max(last, (s - 0.1) * fps) : last + (i ? Math.max(6, (dur * 0.4) / items.length) : 0); last = at + 3; return at; });
  const colorOf = (it: (typeof items)[number], i: number) => (it.tone ? theme.tone(it.tone).solid : i === 0 ? theme.accent : i === 1 && items.length === 2 ? alpha(theme.onBg, 0.16) : palette[i % palette.length]);
  let acc = 0;
  const center = String(pr.center ?? "");
  const cIn = settle(f, fps, ats[0] + 4, 170, 22);
  return (
    <Stage>
      <div style={{ ...head.style, fontFamily: theme.font.display, fontSize: 70, fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1.05, color: theme.onBg, marginBottom: 40, textAlign: "center" }}>{pr.title}</div>
      <div style={{ position: "relative", width: 2 * R + SW, height: 2 * R + SW, alignSelf: "center" }}>
        <svg width={2 * R + SW} height={2 * R + SW} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={R + SW / 2} cy={R + SW / 2} r={R} stroke={theme.panel} strokeWidth={SW} fill="none" />
          {items.map((it, i) => {
            const share = (Number(it.value) || 0) / total;
            const p = settle(f, fps, ats[i], 110, 22);
            const off = acc; acc += share;
            const hi = pr.highlight === undefined || pr.highlight === i;
            return <circle key={i} cx={R + SW / 2} cy={R + SW / 2} r={R} stroke={colorOf(it, i)} strokeWidth={hi ? SW : SW * 0.62} fill="none" strokeDasharray={`${Math.max(0, share * C * p - 8)} ${C}`} strokeDashoffset={-off * C} />;
          })}
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: cIn, transform: `scale(${0.9 + 0.1 * cIn})` }}>
          <Money text={center} size={Math.min(150, Math.floor(((2 * R - SW) * 0.86) / Math.max(1, center.replace(/[$€£₹¥]/g, "").length * 0.58)))} color={theme.onBg} />
        </div>
      </div>
      <div style={{ marginTop: 44, display: "flex", flexDirection: "column", gap: 18 }}>
        {items.map((it, i) => {
          const p = settle(f, fps, ats[i], 160, 22);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 20, opacity: interpolate(p, [0, 0.4], [0.25, 1], CL), fontFamily: theme.font.body, fontSize: 46, color: theme.onBg }}>
              <span style={{ width: 28, height: 28, borderRadius: 14, background: colorOf(it, i), flexShrink: 0, boxShadow: `inset 0 0 0 2px ${alpha(theme.onBg, 0.15)}` }} />
              <span style={{ fontWeight: 500 }}>{it.label}</span>
              <span style={{ marginLeft: "auto", fontFamily: theme.font.num, color: pr.highlight === i ? theme.accentOnBg : theme.muted, fontWeight: 500 }}>{it.display ?? ""}</span>
            </div>
          );
        })}
      </div>
    </Stage>
  );
}

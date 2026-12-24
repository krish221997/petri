// rule: a numbered rule, step or tip, set like a chapter card: progress pips, a huge numeral that
// rises out of its mask, the title, and (when said) the figure on its accent card.
import React from "react";
import { interpolate } from "remotion";
import { castOf, useScene } from "../ctx";
import { Character } from "../kit/Character";
import { Chip, fitSize, Kicker, useRise, WordReveal } from "../kit/Text";
import { alpha } from "../theme";
import { CL, landOn, pop, ramp, settle } from "../time";
import { propColors } from "./CharacterScene";
import { Stage } from "./Stage";

export function Rule() {
  const { frame, theme, f, fps, words, cast, index } = useScene();
  const pr = frame.props ?? {};
  const n = Number(pr.n ?? 1), of = Math.max(n, Number(pr.of ?? n));
  const title = String(pr.title ?? "");
  const figure = pr.figure ? String(pr.figure) : null;
  const figAt = figure ? Math.max(8, ((landOn(words, pr.say ?? figure) ?? 0.9) - 0.1) * fps) : 0;
  const fp = pop(f, fps, figAt);
  const detail = useRise(Math.round(fps * 0.5), 24);
  const num = settle(f, fps, 2, 150, 20);
  const who = pr.who ? castOf(cast, pr.who) : null;
  const titleLines = title.length > 18 ? (() => { const w = title.split(" "); let best = [title], d = 1e9; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(" "), b = w.slice(i).join(" "); if (Math.abs(a.length - b.length) < d) { d = Math.abs(a.length - b.length); best = [a, b]; } } return best; })() : [title];
  const titleSize = fitSize(titleLines, 912, 128, 76, 0.5);
  const numSize = figure ? 300 : 440;
  return (
    <Stage justify="center">
      <div style={{ display: "flex", gap: 12, marginBottom: 30 }}>
        {Array.from({ length: of }, (_, i) => {
          const fill = i === n - 1 ? ramp(f, 4, 12) : i < n - 1 ? 1 : 0;
          return <div key={i} style={{ width: 84, height: 12, borderRadius: 6, background: theme.panel2, overflow: "hidden" }}><div style={{ width: `${fill * 100}%`, height: "100%", background: theme.accent, borderRadius: 6 }} /></div>;
        })}
      </div>
      <Kicker color={theme.muted} size={32}>{pr.kicker ?? `Rule ${n} of ${of}`}</Kicker>
      <div style={{ overflow: "hidden", height: numSize * 0.86, marginTop: 6, marginLeft: -numSize * 0.04 }}>
        <div style={{ fontFamily: theme.font.num, fontWeight: 300, fontSize: numSize, lineHeight: 0.86, letterSpacing: "-0.06em", color: theme.accentOnBg, transform: `translateY(${(1 - num) * 100}%)` }}>{n}</div>
      </div>
      <div style={{ marginTop: 26 }}><WordReveal lines={titleLines} size={titleSize} color={theme.onBg} weight={600} /></div>
      {pr.detail && <div style={{ ...detail.style, marginTop: 26, fontFamily: theme.font.body, fontSize: 46, lineHeight: 1.25, color: theme.muted, maxWidth: 880 }}>{pr.detail}</div>}
      {figure && (
        <div style={{ marginTop: 40, display: "flex", alignItems: "flex-end", gap: 24 }}>
          <div style={{ background: theme.accent, color: theme.accentInk, borderRadius: theme.radius * 1.3, padding: "28px 40px 34px", transform: `translateY(${(1 - fp) * 60}px) scale(${interpolate(fp, [0, 1], [0.92, 1])})`, transformOrigin: "0% 100%", opacity: interpolate(fp, [0, 0.25], [0, 1], CL), boxShadow: `0 30px 70px ${alpha("#000", 0.35)}`, maxWidth: who ? 640 : 912 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20 }}>
              <span style={{ fontFamily: theme.font.mono, fontSize: 26, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.7 }}>{pr.figureLabel ?? (who ? `For ${who.name}` : "That is")}</span>
              {pr.pct && <Chip bg={alpha(theme.accentInk, 0.12)} color={theme.accentInk} size={26}>{pr.pct}</Chip>}
            </div>
            <div style={{ marginTop: 12, fontFamily: theme.font.num, fontWeight: 400, fontSize: figure.length > 16 ? 70 : 92, letterSpacing: "-0.04em", lineHeight: 1.02 }}>{figure}</div>
          </div>
          {who && <div style={{ marginBottom: -10, opacity: fp }}><Character c={who} f={f} fps={fps} mood={pr.mood ?? "happy"} height={300} seed={index} propColors={propColors(theme)} action={pr.holds ? "hold" : "stand"} holds={pr.holds ?? "none"} /></div>}
        </div>
      )}
    </Stage>
  );
}

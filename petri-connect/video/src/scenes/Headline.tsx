// headline: big words alone. plain = on the ground; stage = the accent colour wipes in full bleed;
// alert = the warning colour carries the accent words and a line sweeps under the last line.
import React from "react";
import { AbsoluteFill } from "remotion";
import { useScene } from "../ctx";
import { Plate } from "../kit/Backdrop";
import { fitSize, Kicker, WordReveal } from "../kit/Text";
import { ramp, settle } from "../time";
import { Stage } from "./Stage";

export function Headline() {
  const { frame, theme, f, fps, dur } = useScene();
  const pr = frame.props ?? {};
  const lines: string[] = (Array.isArray(pr.lines) ? pr.lines : [String(pr.lines ?? pr.text ?? "")]).filter(Boolean).slice(0, 3);
  const tone = pr.tone ?? "plain";
  const stage = tone === "stage";
  const size = fitSize(lines, 912, lines.length === 1 ? 240 : 190, 92, 0.5);
  const ink = stage ? theme.accentInk : theme.onBg;
  const acc = stage ? theme.look.action : tone === "alert" ? theme.bad : theme.accentOnBg;
  const plate = settle(f, fps, 0, 220, 26);
  const sweep = ramp(f, Math.min(dur * 0.55, fps * 1.1), Math.round(fps * 0.5));
  return (
    <>
      {stage && <Plate color={theme.accent} p={plate} />}
      {stage && <AbsoluteFill style={{ background: `radial-gradient(700px 700px at 80% 20%, rgba(255,255,255,0.25), transparent 70%)`, opacity: plate }} />}
      <Stage>
        {pr.kicker && <div style={{ marginBottom: 34 }}><Kicker color={stage ? theme.accentInk : theme.muted}>{pr.kicker}</Kicker></div>}
        <WordReveal lines={lines} size={size} color={ink} accent={pr.accent} accentColor={acc} weight={600} />
        {tone === "alert" && <div style={{ marginTop: 30, height: 12, width: `${sweep * 72}%`, borderRadius: 6, background: theme.bad }} />}
      </Stage>
    </>
  );
}

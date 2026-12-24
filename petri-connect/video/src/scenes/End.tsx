// end: the last card. The line, the app's real screen, its name and the ask, laid out so nothing touches.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { useScene } from "../ctx";
import { Device, type FrameKind } from "../kit/Phone";
import { fitSize, WordReveal } from "../kit/Text";
import { alpha, zone } from "../theme";
import { CL, settle } from "../time";

export const halves = (line: string): string[] => {
  if (line.length <= 20) return [line];
  const words = line.split(/\s+/);
  let best = [line], diff = Infinity;
  for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(" "), b = words.slice(i).join(" "); const d = Math.abs(a.length - b.length); if (d < diff) { diff = d; best = [a, b]; } }
  return best;
};

export function End() {
  const { frame, theme, f, fps, dur, assetBase, manifest, captions, capPlace } = useScene();
  const pr = frame.props ?? {};
  const lines = halves(String(pr.line ?? ""));
  const size = fitSize(lines, 912, 112, 64, 0.52);
  const z = zone(captions, capPlace);
  const n = Math.max(0, Math.min(Math.max(0, manifest.screens - 1), Number(pr.screen ?? 0)));
  const lineH = size * 1.05 * lines.length;
  const tagH = (pr.app ? 84 : 0) + (pr.cta ? 86 : 0);
  const phoneTop = z.top + lineH + 46;
  const phoneH = z.bottom - tagH - 30 - phoneTop;
  const w = Math.min(420, phoneH / 2.17);
  const rise = settle(f, fps, 4, 140, 22);
  const tag = settle(f, fps, Math.round(fps * 0.7), 170, 22);
  const push = 1 + interpolate(f, [0, dur], [0, 0.03], CL);
  const kind: FrameKind = pr.frame === "card" ? "card" : "phone";
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(700px 900px at 50% 52%, ${alpha(theme.accent, 0.3)}, transparent 70%)` }} />
      <div style={{ position: "absolute", top: z.top, left: 84, right: 84 }}><WordReveal lines={lines} size={size} color={theme.onBg} accent={pr.accent} align="center" /></div>
      <div style={{ position: "absolute", top: phoneTop + (phoneH - w * 2.17) / 2, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ transform: `translateY(${(1 - rise) * 200}px) scale(${push})`, opacity: interpolate(rise, [0, 0.2], [0, 1], CL) }}>
          {manifest.screens > 0 ? <Device src={`${assetBase}/screens/${n}`} width={w} kind={kind} glow={theme.accent} /> : null}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: z.bottom - tagH, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, opacity: tag, transform: `translateY(${(1 - tag) * 30}px)` }}>
        {pr.app && <div style={{ fontFamily: theme.font.display, fontSize: 68, fontWeight: 600, letterSpacing: "-0.03em", color: theme.onBg, lineHeight: 1 }}>{pr.app}</div>}
        {pr.cta && <div style={{ background: theme.accent, color: theme.accentInk, fontFamily: theme.font.body, fontWeight: 600, fontSize: 38, padding: "16px 36px 18px", borderRadius: 999, lineHeight: 1.1 }}>{pr.cta}</div>}
      </div>
    </AbsoluteFill>
  );
}

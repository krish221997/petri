// screen: the real app. The phone rises and stays put; the camera pushes in on the part of the screen
// that matters, and a callout lands on its word.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { useScene } from "../ctx";
import { Device, type FrameKind } from "../kit/Phone";
import { fitSize, WordReveal } from "../kit/Text";
import { alpha, zone } from "../theme";
import { CL, easeInOut, landOn, pop, settle } from "../time";

// focus -> [x%, y%, zoom] inside the screen
const FOCUS: Record<string, [number, number, number]> = { whole: [50, 45, 1.03], top: [50, 4, 1.42], middle: [50, 50, 1.4], bottom: [50, 96, 1.42] };

export function Screen() {
  const { frame, theme, f, fps, dur, words, assetBase, manifest, captions, capPlace, prev } = useScene();
  const pr = frame.props ?? {};
  const n = Math.max(0, Math.min(Math.max(0, manifest.screens - 1), Number(pr.screen ?? 0)));
  const z = zone(captions, capPlace);
  const caption: string = pr.caption ?? "";
  const capSize = caption ? fitSize([caption], 900, 84, 56, 0.5) : 0;
  const capH = caption ? capSize * 1.1 * Math.ceil(caption.length / 22) + 36 : 0;
  const availH = z.bottom - z.top - capH;
  const kind: FrameKind = pr.frame === "card" ? "card" : "phone";
  const w = Math.min(560, (availH * 0.96) / 2.17);
  // the same screen as the frame before: no rise, the phone just keeps going
  const same = prev?.scene === "screen" && Number(prev.props?.screen ?? 0) === Number(pr.screen ?? 0);
  const rise = same ? 1 : settle(f, fps, 0, 150, 22);
  const [fx, fy, fz] = FOCUS[pr.focus ?? "whole"] ?? FOCUS.whole;
  const startZ: [number, number, number] = same ? (FOCUS[prev?.props?.focus ?? "whole"] ?? FOCUS.whole) : [50, 40, 1];
  const k = interpolate(f, [same ? 0 : Math.min(dur * 0.25, fps * 0.6), same ? Math.min(dur * 0.6, fps * 1.2) : Math.min(dur * 0.85, fps * 2)], [0, 1], { ...CL, easing: easeInOut });
  const zoom = startZ[2] + (fz - startZ[2]) * k;
  const ox = startZ[0] + (fx - startZ[0]) * k, oy = startZ[1] + (fy - startZ[1]) * k;
  const calloutAt = pr.callout ? Math.max(10, ((landOn(words, pr.say ?? pr.callout) ?? (dur / fps) * 0.45) - 0.1) * fps) : 0;
  const cp = pop(f, fps, calloutAt);
  const src = manifest.screens > 0 ? `${assetBase}/screens/${n}` : "";
  const phoneTop = z.top + capH + (availH - w * 2.17) / 2;
  const calloutY = pr.focus === "top" ? z.top + capH + availH * 0.34 : pr.focus === "bottom" ? z.top + capH + availH * 0.62 : phoneTop + w * 2.17 * 0.5;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(620px 900px at 50% ${((phoneTop + w * 1.08) / 1920) * 100}%, ${alpha(theme.accent, 0.24)}, transparent 70%)` }} />
      {caption && <div style={{ position: "absolute", top: z.top, left: 84, right: 84 }}><WordReveal lines={[caption]} size={capSize} color={theme.onBg} accent={pr.accent} align="center" /></div>}
      {/* the camera pushes in on the whole phone; the zone is a window with soft top and bottom edges, so it never runs into the captions */}
      <div style={{ position: "absolute", top: z.top + capH, height: availH, left: 0, right: 0, overflow: "hidden", WebkitMaskImage: zoom > 1.06 ? "linear-gradient(180deg, transparent 0, #000 70px, #000 calc(100% - 70px), transparent 100%)" : undefined }}>
        <div style={{ position: "absolute", top: phoneTop - (z.top + capH), left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div style={{ transform: `translateY(${(1 - rise) * 260}px) scale(${zoom})`, transformOrigin: `${ox}% ${oy}%`, opacity: interpolate(rise, [0, 0.2], [0, 1], CL) }}>
            {src ? <Device src={src} width={w} kind={kind} glow={theme.accent} /> : <div style={{ width: w, height: w * 2.17, borderRadius: w * 0.16, background: theme.panel2 }} />}
          </div>
        </div>
      </div>
      {pr.callout && (
        <div style={{ position: "absolute", left: 60, right: 60, top: calloutY - 44, display: "flex", justifyContent: "flex-end", transform: `scale(${interpolate(cp, [0, 1], [0.7, 1])})`, transformOrigin: "85% 50%", opacity: interpolate(cp, [0, 0.2], [0, 1], CL) }}>
          <div style={{ background: theme.accent, color: theme.accentInk, fontFamily: theme.font.body, fontWeight: 600, fontSize: 44, padding: "20px 32px 22px", borderRadius: 999, boxShadow: `0 20px 44px ${alpha("#000", 0.45)}`, maxWidth: 560 }}>{pr.callout}</div>
        </div>
      )}
    </AbsoluteFill>
  );
}

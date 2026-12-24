// clip: footage made outside Remotion (the person's own recording, or an AI shot), with an optional overlay.
import React from "react";
import { AbsoluteFill, interpolate, OffthreadVideo } from "remotion";
import { useScene } from "../ctx";
import { Money, WordReveal } from "../kit/Text";
import { alpha, zone } from "../theme";
import { CL, landOn, pop } from "../time";

export function Clip() {
  const { frame, theme, f, fps, words, assetBase, manifest, captions, capPlace } = useScene();
  const pr = frame.props ?? {};
  const key = String(pr.src ?? "");
  const has = manifest.clips.includes(key);
  const z = zone(captions, capPlace);
  const ov = pr.overlay as { kind?: string; text?: string } | undefined;
  const at = ov?.text ? Math.max(4, ((landOn(words, ov.text) ?? 0.3) - 0.08) * fps) : 0;
  const p = pop(f, fps, at);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {has ? (
        <OffthreadVideo src={`${assetBase}/clips/${encodeURIComponent(key)}`} startFrom={Math.round(Number(pr.from ?? 0) * fps)} muted={!pr.audio} style={{ width: "100%", height: "100%", objectFit: pr.fit === "contain" ? "contain" : "cover" }} />
      ) : (
        <AbsoluteFill style={{ background: theme.panel, alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontFamily: theme.font.mono, fontSize: 32, letterSpacing: "0.12em", color: theme.muted, textTransform: "uppercase" }}>{frame.needs === "you" ? "Your recording goes here" : "AI shot goes here"}</div>
        </AbsoluteFill>
      )}
      {ov?.text && ov.kind !== "none" && (
        <>
          <AbsoluteFill style={{ background: `linear-gradient(180deg, ${alpha("#000", 0.55)} 0%, transparent 35%)` }} />
          <div style={{ position: "absolute", top: z.top, left: 84, right: 84, transform: `scale(${interpolate(p, [0, 1], [0.85, 1])})`, transformOrigin: "0% 0%", opacity: interpolate(p, [0, 0.25], [0, 1], CL) }}>
            {ov.kind === "number" ? (
              <div style={{ display: "inline-block", background: theme.accent, borderRadius: theme.radius * 1.2, padding: "24px 36px 30px" }}><Money text={ov.text} size={150} color={theme.accentInk} weight={400} /></div>
            ) : (
              <div style={{ textShadow: `0 4px 30px ${alpha("#000", 0.55)}` }}><WordReveal lines={[ov.text]} size={ov.text.length > 26 ? 116 : 140} color="#FFFFFF" accent={pr.accent} /></div>
            )}
          </div>
        </>
      )}
    </AbsoluteFill>
  );
}

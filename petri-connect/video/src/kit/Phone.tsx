// The app's real screen: inside a drawn phone, or as a floating card for pictures that already show a phone.
// `zoom` pushes in on the screen itself (the device keeps its size), toward `origin` ("50% 20%").
import React from "react";
import { Img } from "remotion";
import { alpha } from "../theme";

export type FrameKind = "phone" | "card";

export function Device({ src, width, kind = "phone", glow, shadow = true, zoom = 1, origin = "50% 50%" }: { src: string; width: number; kind?: FrameKind; glow?: string; shadow?: boolean; zoom?: number; origin?: string }) {
  const h = width * 2.17;
  const img = <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: kind === "card" ? "50% 50%" : "50% 0%", transform: `scale(${zoom})`, transformOrigin: origin }} />;
  if (kind === "card") {
    return (
      <div style={{ width, height: h, borderRadius: width * 0.075, overflow: "hidden", position: "relative", boxShadow: shadow ? `0 40px 90px ${alpha("#000000", 0.45)}${glow ? `, 0 0 140px ${alpha(glow, 0.35)}` : ""}` : undefined }}>{img}</div>
    );
  }
  const bezel = width * 0.035;
  return (
    <div style={{ width, height: h, borderRadius: width * 0.16, background: "#0E0E12", padding: bezel, position: "relative", boxShadow: shadow ? `0 40px 90px ${alpha("#000000", 0.5)}, inset 0 0 0 3px #2A2A31${glow ? `, 0 0 160px ${alpha(glow, 0.3)}` : ""}` : undefined }}>
      <div style={{ width: "100%", height: "100%", borderRadius: width * 0.13, overflow: "hidden", position: "relative", background: "#000" }}>
        {img}
        <div style={{ position: "absolute", top: width * 0.03, left: "50%", width: width * 0.3, height: width * 0.085, marginLeft: -width * 0.15, borderRadius: 999, background: "#000" }} />
      </div>
    </div>
  );
}

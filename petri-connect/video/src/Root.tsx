import React from "react";
import { Composition } from "remotion";
import { Video } from "./Video";
import type { InputProps } from "./types";

const empty: InputProps = {
  board: { fps: 30, w: 1080, h: 1920, secs: 3, look: { bg: "#0B0B0D", surface: "#FDFBF1", ink: "#14152B", inkOnBg: "#FFFFFF", muted: "#8F8B80", accent: "#BAB2FF", accentInk: "#14152B", action: "#4B55E6", good: "#13865A", bad: "#C93C33", warn: "#B4561C", fonts: {} }, cast: [], words: [], frames: [] },
  assetBase: "", manifest: { voice: false, music: false, screens: 0, clips: [], fonts: [] },
};

export const Root: React.FC = () => (
  <Composition
    id="Board"
    component={Video as unknown as React.FC<Record<string, unknown>>}
    defaultProps={empty as unknown as Record<string, unknown>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={90}
    calculateMetadata={({ props }) => {
      const b = (props as unknown as InputProps).board;
      const fps = b.fps || 30;
      return { durationInFrames: Math.max(1, Math.ceil((b.secs || 3) * fps)), fps, width: b.w || 1080, height: b.h || 1920 };
    }}
  />
);

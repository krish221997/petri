// What every scene can read: its frame, the voice words inside it, the theme, the cast, the assets.
import React, { createContext, useContext } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { Theme } from "./theme";
import type { CastMember, Frame, Manifest, Word } from "./types";

export type SceneInfo = {
  frame: Frame; words: Word[]; dur: number; theme: Theme; cast: CastMember[];
  assetBase: string; manifest: Manifest; captions: boolean; sfx: boolean; index: number;
  /** where the captions sit ("lower" | "low" | "middle"), so scenes keep clear of them */
  capPlace?: string;
  /** the frames either side, so a scene can carry its stage across a cut */
  prev?: Frame | null; next?: Frame | null;
};
const Ctx = createContext<SceneInfo | null>(null);
export const SceneProvider = ({ value, children }: { value: SceneInfo; children: React.ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;

/** The scene, plus the current frame and seconds inside it. */
export function useScene() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useScene outside a scene");
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { ...s, f, fps, t: f / fps, sec: (x: number) => Math.round(x * fps) };
}

export const castOf = (cast: CastMember[], id?: string, n = 0): CastMember =>
  cast.find((c) => c.id === id) ?? cast[n] ?? cast[0] ?? { id: "x", name: "Sam", skin: "#E3A882", hair: "#2B2118", hairStyle: "short", top: "#4B55E6", bottom: "#14152B" };

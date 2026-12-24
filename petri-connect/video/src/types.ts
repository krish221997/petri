// The board: one video, as the storyboard writer hands it over (see ../CONTRACT.md §3).
export type Word = { w: string; s: number; e: number };

export type Tone = "neutral" | "good" | "bad" | "stage" | "plain" | "alert";

export type Look = {
  bg: string; surface: string; ink: string; inkOnBg: string; muted: string;
  accent: string; accentInk: string; action: string; good: string; bad: string; warn: string;
  fonts: { display?: string; body?: string; numbers?: string; mono?: string };
  radius?: number; mode?: "dark" | "light";
};

export type CastMember = {
  id: string; name: string; skin: string; hair: string;
  hairStyle?: "curly" | "short" | "long" | "bun" | "bald"; top: string; bottom: string; extra?: "glasses" | "none";
};

export type Frame = {
  i: number; start: number; end: number; beat?: string; scene: string;
  props: Record<string, any>; captions?: boolean; enter?: "cut" | "pop" | "slide" | "zoom";
  theirs?: string; needs?: "ai" | "you" | null;
};

export type Board = {
  v?: number; at?: string; route?: string; fps: number; w: number; h: number; secs: number;
  theirs?: { moments?: number; avgShot?: number };
  look: Look; cast: CastMember[];
  audio?: { voice?: { key: string; source?: string } | null; music?: { key: string; gain?: number } | null; sfx?: boolean };
  words: Word[];
  captions?: { style?: "words" | "pill" | "off"; place?: "lower" | "low" | "middle" };
  frames: Frame[];
};

/** What the render actually has, by key only (no paths): built by render.mjs. */
export type Manifest = {
  voice: boolean; music: boolean; screens: number; clips: string[];
  fonts: { family: string; weight: string; style: string }[];
};

export type InputProps = { board: Board; assetBase: string; manifest: Manifest };

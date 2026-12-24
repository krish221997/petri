// board.look -> one theme every scene reads. Works for dark and light grounds.
import type { Look } from "./types";

const hex = (h: string) => {
  const s = String(h || "#000").replace("#", "");
  const f = s.length === 3 ? s.split("").map((c) => c + c).join("") : s.padEnd(6, "0").slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
};
const toHex = (rgb: number[]) => "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const mix = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
export const alpha = (c: string, a: number) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };
export const lum = (c: string) => { const [r, g, b] = hex(c).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** The colour itself when it reads on the ground, else nudged toward the ground's opposite until it does. */
const readable = (c: string, ground: string, min = 3.2) => {
  const toward = lum(ground) < 0.4 ? "#FFFFFF" : "#000000";
  let out = c;
  for (let t = 0.12; t <= 0.9 && contrast(out, ground) < min; t += 0.12) out = mix(c, toward, t);
  return out;
};

const stack = (f?: string) => `${f ? `"${f}", ` : ""}"Geist", "Inter", -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif`;
const monoStack = (f?: string) => `${f ? `"${f}", ` : ""}"Geist Mono", "SF Mono", Menlo, monospace`;

export type Theme = ReturnType<typeof makeTheme>;

export function makeTheme(look: Look) {
  const dark = look.mode ? look.mode === "dark" : lum(look.bg) < 0.4;
  const onBg = look.inkOnBg || (dark ? "#FFFFFF" : look.ink);
  const line = alpha(onBg, dark ? 0.14 : 0.12);
  const tone = (t?: string) => {
    switch (t) {
      case "good": return { fg: readable(look.good, look.bg, 3.4), solid: look.good, ink: "#FFFFFF" };
      case "bad": case "alert": return { fg: readable(look.bad, look.bg, 3.4), solid: look.bad, ink: "#FFFFFF" };
      case "stage": return { fg: readable(look.accent, look.bg, 3), solid: look.accent, ink: look.accentInk };
      case "warn": return { fg: readable(look.warn, look.bg, 3.4), solid: look.warn, ink: "#FFFFFF" };
      default: return { fg: onBg, solid: look.surface, ink: look.ink };
    }
  };
  return {
    dark, look,
    bg: look.bg, onBg, muted: readable(look.muted || mix(onBg, look.bg, 0.45), look.bg, 3),
    faint: mix(onBg, look.bg, dark ? 0.72 : 0.78), line,
    surface: look.surface, ink: look.ink, inkSoft: mix(look.ink, look.surface, 0.38),
    accent: look.accent, accentInk: look.accentInk, accentOnBg: readable(look.accent, look.bg, 3),
    action: look.action, good: tone("good").fg, bad: tone("bad").fg, warn: tone("warn").fg,
    goodSolid: look.good, badSolid: look.bad,
    /** A raised panel on the ground: a step lighter on dark, a step darker on light. */
    panel: dark ? mix(look.bg, "#FFFFFF", 0.07) : mix(look.bg, "#000000", 0.04),
    panel2: dark ? mix(look.bg, "#FFFFFF", 0.13) : mix(look.bg, "#000000", 0.08),
    tone,
    radius: look.radius ?? 28,
    font: { display: stack(look.fonts?.display), body: stack(look.fonts?.body), num: stack(look.fonts?.numbers ?? look.fonts?.display), mono: monoStack(look.fonts?.mono) },
  };
}

/** Safe area for Instagram/TikTok: the top bar, the right-hand buttons and the bottom caption block. */
export const SAFE = { top: 250, bottom: 1540, left: 84, right: 996, capTop: 1318 };
/** The content zone, which stops above the captions when they are on. */
export const capTopOf = (place?: string) => (place === "low" ? 1436 : place === "middle" ? 880 : SAFE.capTop);
export const zone = (captions: boolean, place?: string) => ({ top: SAFE.top, bottom: captions && place !== "middle" ? capTopOf(place) - 34 : SAFE.bottom });

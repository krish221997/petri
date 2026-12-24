// Timing helpers: springs that settle (never bounce), and finding when a word is said.
import { Easing, interpolate, spring } from "remotion";
import type { Word } from "./types";

export const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeIn = Easing.bezier(0.7, 0, 0.84, 0);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

/** 0 -> 1 between frame a and a + d. */
export const ramp = (f: number, a: number, d: number, e = easeOut) => interpolate(f, [a, a + Math.max(1, d)], [0, 1], { ...CL, easing: e });
/** A settling spring starting at frame a (no overshoot past ~2%). */
export const settle = (f: number, fps: number, a = 0, stiff = 170, damp = 22) => spring({ frame: f - a, fps, config: { stiffness: stiff, damping: damp, mass: 0.9 } });
/** A spring with a little life, for pops. */
export const pop = (f: number, fps: number, a = 0) => spring({ frame: f - a, fps, config: { stiffness: 260, damping: 18, mass: 0.7 } });

/** Normalise a word for matching: "$5,000" -> "5000", "Rule" -> "rule", "35%" -> "35". */
export const norm = (s: string) => String(s ?? "").toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9']/g, "");
const NUMS: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", twenty: "20" };
const same = (a: string, b: string) => { const x = norm(a), y = norm(b); return !!x && (x === y || NUMS[x] === y || NUMS[y] === x); };

/** Seconds (relative to the frame) when a run of words is first said, or null. */
export function whenSaid(words: Word[], phrase: string | number, after = 0): number | null {
  const want = String(phrase).split(/\s+/).map(norm).filter(Boolean);
  if (!want.length) return null;
  for (let i = 0; i < words.length; i++) {
    if (words[i].s < after - 0.01) continue;
    let ok = true;
    for (let k = 0; k < want.length && ok; k++) ok = !!words[i + k] && same(words[i + k].w, want[k]);
    if (ok) return words[i].s;
  }
  // a number said in another form ("$1,500" said as "1,500"): match its digits alone
  const digits = norm(String(phrase)).replace(/[^0-9]/g, "");
  if (digits.length >= 2) for (const w of words) if (w.s >= after - 0.01 && norm(w.w).replace(/[^0-9]/g, "") === digits) return w.s;
  return null;
}

/**
 * Times for each display word in order, matched to what is said; unmatched words are spread
 * evenly between their neighbours (or across `spread` seconds from `from`).
 */
export function timeWords(display: string[], words: Word[], from = 0, spread = 0.9): number[] {
  const out: (number | null)[] = [];
  let p = 0;
  for (const d of display) {
    let hit: number | null = null;
    for (let k = p; k < Math.min(words.length, p + 6); k++) if (same(words[k].w, d)) { hit = words[k].s; p = k + 1; break; }
    out.push(hit);
  }
  const n = out.length;
  return out.map((t, i) => {
    if (t !== null) return Math.max(0, t);
    let a = i - 1; while (a >= 0 && out[a] === null) a--;
    let b = i + 1; while (b < n && out[b] === null) b++;
    const ta = a >= 0 ? (out[a] as number) : from;
    const tb = b < n ? (out[b] as number) : (a >= 0 ? (out[a] as number) + spread : from + spread);
    const ia = a >= 0 ? a : -1, ib = b < n ? b : n;
    return ta + ((tb - ta) * (i - ia)) / (ib - ia);
  });
}

/** "$5,000" style money, keeping the sign and grouping. */
export const money = (v: number, prefix = "$", suffix = "") => `${v < 0 ? "−" : ""}${prefix}${Math.round(Math.abs(v)).toLocaleString("en-US")}${suffix}`;

/** When a prop's text is said: the whole text, else its first word, else its first number. */
export function landOn(words: Word[], text: unknown, after = 0): number | null {
  if (text === null || text === undefined || text === "") return null;
  const s = String(text);
  const whole = whenSaid(words, s, after);
  if (whole !== null) return whole;
  const first = whenSaid(words, s.split(/[\s–-]+/)[0], after);
  if (first !== null) return first;
  const m = s.match(/\d[\d,.]*/);
  return m ? whenSaid(words, m[0], after) : null;
}

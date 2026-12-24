// The storyboard and the video: one Remotion project per video (video/), never 14 separate clips.
//   1 time     every word of the voice gets its second (local whisper, free); the script's lines are
//              lined up with those words, so each frame starts on a real word
//   2 plan     the person's own Claude Code plans every frame from the video they liked: its breakdown
//              (every cut and change, what is on screen) is the North Star for density, pacing and the
//              kinds of pictures, never its words, characters or exact visuals; numbers only from the
//              script; the app's look from its own design files
//   3 stills   the engine draws one still of every frame, so the storyboard shows the real thing
//   4 render   on a click, the whole video on this Mac (free), then "ask for a change" in plain words
// Footage Remotion can't draw (the person's own recording, an AI shot) comes in as a `clip` frame.
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { ROOT } from "../lib/env.mjs";
import { ensureDir, readJson, safe } from "../lib/files.mjs";
import { askJson, aiReady } from "../lib/ai.mjs";
import { jobFor, startJob, view } from "../lib/jobs.mjs";
import { wordsOf } from "../lib/words.mjs";
import { savedBreakdown } from "./breakdown.mjs";
import { linesOf, MEDIA, savedMake, saveMake } from "./make.mjs";
import { savedLook, screenFile } from "./look.mjs";
import { duration } from "./assemble.mjs";

const engine = () => import("../video/render.mjs");
const err = (message, status = 400) => Object.assign(new Error(message), { status });
const mediaDir = (uid) => { const d = `${MEDIA}${safe(uid)}`; ensureDir(d); return d; };
const abs = (uid, file) => (file ? `${mediaDir(uid)}/${file}` : null);
const r2 = (x) => Math.round(x * 100) / 100;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const str = (x, n = 200) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);

export const ROUTES = ["graphics", "film", "avatar", "story", "scenes", "creator"];
const SCENE_NAMES = ["headline", "character", "duo", "counter", "number", "rule", "split", "bars", "ring", "list", "notification", "calendar", "quote", "screen", "end", "clip"];
const catalog = () => readJson(`${ROOT}video/scenes.json`, null);
const sceneNames = () => { const c = catalog(); const s = c?.scenes; return s ? (Array.isArray(s) ? s.map((x) => x.name ?? x.scene).filter(Boolean) : Object.keys(s)) : SCENE_NAMES; };

// ---- 1 · the voice, word by word, and the script lined up with it ---------------------------------
const norm = (w) => String(w ?? "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]/g, "");
const tokens = (t) => String(t ?? "").split(/\s+/).map(norm).filter(Boolean);
/** Line up the script's words with the words heard (Needleman-Wunsch); each script word gets a time when it was heard. */
function align(scriptToks, heard) {
  const n = scriptToks.length, m = heard.length;
  const H = heard.map((h) => norm(h.w));
  const sc = (a, b) => (a === b ? 2 : a.length > 2 && b.length > 2 && (a.startsWith(b) || b.startsWith(a)) ? 1 : -1);
  const D = Array.from({ length: n + 1 }, () => new Float32Array(m + 1));
  for (let i = 1; i <= n; i++) D[i][0] = -i;
  for (let j = 1; j <= m; j++) D[0][j] = -j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.max(D[i - 1][j - 1] + sc(scriptToks[i - 1], H[j - 1]), D[i - 1][j] - 1, D[i][j - 1] - 1);
  const at = new Array(n).fill(null);
  let i = n, j = m;
  while (i > 0 && j > 0) {
    if (D[i][j] === D[i - 1][j - 1] + sc(scriptToks[i - 1], H[j - 1])) { if (sc(scriptToks[i - 1], H[j - 1]) > 0) at[i - 1] = j - 1; i--; j--; }
    else if (D[i][j] === D[i - 1][j] - 1) i--;
    else j--;
  }
  return at;
}
/** Each script line with the second it starts and ends on the real voice. */
export function timeLines(lines, heard, secs) {
  const toks = [];
  lines.forEach((l, li) => tokens(l.says).forEach((t) => toks.push({ t, li })));
  const at = align(toks.map((x) => x.t), heard);
  const out = lines.map((l) => ({ ...l, start: null, end: null }));
  toks.forEach((x, k) => { const j = at[k]; if (j == null) return; const o = out[x.li]; o.start = o.start == null ? heard[j].s : Math.min(o.start, heard[j].s); o.end = o.end == null ? heard[j].e : Math.max(o.end, heard[j].e); });
  // a line no word of which was heard sits between its neighbours
  for (let k = 0; k < out.length; k++) {
    if (out[k].start != null) continue;
    const prev = out.slice(0, k).reverse().find((o) => o.end != null)?.end ?? 0;
    const next = out.slice(k + 1).find((o) => o.start != null)?.start ?? secs;
    out[k].start = prev; out[k].end = Math.max(prev, next);
  }
  return out.map((o) => ({ ...o, start: r2(o.start), end: r2(o.end) }));
}

// ---- the app's look, turned into the engine's roles, and its fonts found on disk ----------------
const famSlug = (f) => String(f ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const weightOf = (name) => { const m = name.match(/(\d{3})/); if (m) return m[1]; const w = { thin: 100, extralight: 200, light: 300, regular: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800, black: 900 }; const k = Object.keys(w).sort((a, b) => b.length - a.length).find((x) => name.toLowerCase().replace(/[^a-z]/g, "").includes(x)); return k ? String(w[k]) : "400"; };
/** Font files for the look's families, found in the app's own folder (static files first, then variable latin woff2). */
export function fontsFor(uid, families) {
  const look = savedLook(uid);
  const root = look?.folder;
  if (!root || !existsSync(root)) return [];
  const found = [];
  const walk = (dir, depth) => {
    if (depth > 7 || found.length > 400) return;
    let list = [];
    try { list = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (!e.name.startsWith(".") && !["node_modules", "Pods", "DerivedData", "build", ".next"].includes(e.name)) walk(p, depth + 1); continue; }
      if (/\.(ttf|otf|woff2)$/i.test(e.name)) found.push(p);
    }
  };
  walk(root, 0);
  const out = [];
  for (const family of [...new Set(families.filter(Boolean))]) {
    const slug = famSlug(family);
    const mine = found.filter((f) => { const b = famSlug(path.basename(f).replace(/\.(ttf|otf|woff2)$/i, "")); return b.startsWith(slug) && !(slug === "geist" && b.startsWith("geistmono")); });
    const statics = mine.filter((f) => /\.(ttf|otf)$/i.test(f) && !/italic/i.test(f));
    if (statics.length) {
      const byW = new Map();
      for (const f of statics) { const w = weightOf(path.basename(f)); if (!byW.has(w)) byW.set(w, f); }
      for (const [w, f] of byW) out.push({ family, weight: w, style: "normal", file: f });
      continue;
    }
    const variable = mine.find((f) => /latin-wght-normal/i.test(f)) ?? mine.find((f) => /wght/i.test(f)) ?? mine[0];
    if (variable) out.push({ family, weight: "100 900", style: "normal", file: variable });
  }
  return out;
}

// ---- 2 · the plan ------------------------------------------------------------------------------
const DIRECTOR = "You are the director and motion designer of a short vertical video for a product. You plan one Remotion video frame by frame, timed to a voice that is already recorded. A video the person liked is your North Star: match its density (how often the picture changes), its pacing, its structure and the kinds of pictures it uses, and the feeling it gives, but never copy its words, its characters, its names, its jokes or its exact pictures. Use only the scenes in the catalog, with their props. Numbers on screen must come from the script; when the script says something like 'almost zero', show those words, never a made-up figure. Everything is in the app's own look. Plain words, no emojis. Answer with JSON only.";

const compactMoments = (bd, from = 0, to = Infinity) => (bd?.moments ?? []).filter((x) => x.t >= from - 0.01 && x.t < to).map((x) => `${x.t.toFixed(1)}s ${x.cut ? "cut" : "change"} · ${x.kind}${x.motion ? ` · ${x.motion}` : ""} · ${str(x.what, 90)}${x.text ? ` · on screen: "${str(x.text, 50)}"` : ""}`).join("\n");
/** The same part of their video: their beat by name when it matches, else the same share of its length. */
const theirBeat = (bd, beat, ourSecs) => {
  const beats = bd?.grammar?.beats ?? [];
  const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const name = (x) => String(x ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g, (w) => String(NUM[w]));
  const hit = beats.find((b) => name(b.label) === name(beat.label));
  if (hit) return hit;
  const secs = bd?.source?.secs ?? 0;
  if (!secs || !ourSecs) return null;
  const k = secs / ourSecs;
  const near = beats.filter((b) => b.end > beat.start * k && b.start < beat.end * k).map((b) => b.label);
  return { label: near.join(" + ") || beat.label, start: beat.start * k, end: beat.end * k };
};

const SKINS = ["#F1C7A5", "#E0AC84", "#C98E62", "#A86B45", "#7A4A2E", "#5A3622"];
/** A skin colour that is a human tone: the nearest of six, so a palette colour (white, lilac) never lands on a face. */
function skinTone(h) {
  const rgb = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const [r, g, b] = rgb(h);
  const human = r > g && g >= b && r - b > 40 && r < 250;
  if (human) return h;
  const d = (x) => { const [a, c, e] = rgb(x); return (a - r) ** 2 + (c - g) ** 2 + (e - b) ** 2; };
  const near = SKINS.reduce((a, x) => (d(x) < d(a) ? x : a), SKINS[2]);
  return r > 245 && g > 245 && b > 245 ? SKINS[2] : near;
}

/** Pick the engine's roles from the app's palette, and the cast, once per video. */
async function direct(uid, m, bd, look, route) {
  const user = `The product: ${str(m.idea?.text ?? m.script?.title, 900)}

How the video they liked is built (the North Star; never copy it):
${bd?.grammar ? JSON.stringify({ summary: bd.grammar.summary, rules: bd.grammar.rules, recurring: bd.grammar.recurring, captions: bd.grammar.captions, palette: bd.grammar.palette, kind: bd.grammar.kind }, null, 1) : "No breakdown yet: use what the script asks for."}

The app's own look (from its design files):
${JSON.stringify({ palette: look?.palette ?? [], type: look?.type ?? null, rules: look?.rules ?? [], line: look?.line ?? "" }, null, 1)}

How it is made: ${route === "film" ? "the person films themselves saying the script; graphics go over and between their footage" : route === "avatar" ? "an AI presenter says the script; graphics go between" : route === "story" ? "a few AI shots of one character, in the app's colors, between drawn frames" : route === "scenes" ? "AI shots like theirs, the same scene idea carrying this app's message; the words on screen go over the shots" : "drawn in Remotion only: characters, numbers, cards and the app's real screens"}.
The script mentions these people: ${str((m.script?.beats ?? []).map((b) => b.ours).join(" "), 1500)}

Return {"look": {"mode": "dark or light (which ground suits the app and the North Star)", "bg": "#hex ground", "surface": "#hex cards on the ground", "ink": "#hex text on surface", "inkOnBg": "#hex text on the ground", "muted": "#hex quiet text", "accent": "#hex the app's signature highlight", "accentInk": "#hex text on accent", "action": "#hex", "good": "#hex money kept", "bad": "#hex over the line", "warn": "#hex", "fonts": {"display": "family", "body": "family", "numbers": "family", "mono": "family or null"}, "radius": number}, "cast": [0 to 2 characters the script needs: its example person, by the name the script uses, drawn in our own way (never the North Star's look for them): {"id": "lowercase", "name": "Name", "skin": "#hex", "hair": "#hex", "hairStyle": "curly|short|long|bun|bald", "top": "#hex in the app's palette", "bottom": "#hex", "extra": "glasses|none"}], "captions": {"style": "pill (white pill, the spoken word on an accent chip), words (dark box, lit word) or off: match the North Star", "place": "low (75% down), lower (69%) or middle: match the North Star"}, "direction": "4 to 6 sentences every frame must follow: the visual idea, how often the picture changes, motion, how characters and numbers are used, what the North Star does that we keep in spirit"}. Every color must be one of the app's palette colors or white or near-black, except skin and hair, which are natural human tones.`;
  const a = await askJson(DIRECTOR, user, "sonnet");
  const hex = (h, d) => (/^#[0-9a-f]{6}$/i.test(String(h ?? "").trim()) ? String(h).trim().toUpperCase() : d);
  const L = a.look ?? {};
  const fam = look?.type?.family || "Inter";
  return {
    look: {
      mode: L.mode === "light" ? "light" : "dark", bg: hex(L.bg, "#0B0B0D"), surface: hex(L.surface, "#FDFBF1"), ink: hex(L.ink, "#14152B"), inkOnBg: hex(L.inkOnBg, "#FFFFFF"), muted: hex(L.muted, "#8F8B80"),
      accent: hex(L.accent, "#BAB2FF"), accentInk: hex(L.accentInk, "#14152B"), action: hex(L.action, "#4B55E6"), good: hex(L.good, "#13865A"), bad: hex(L.bad, "#C93C33"), warn: hex(L.warn, "#B4561C"),
      fonts: { display: str(L.fonts?.display || fam, 40), body: str(L.fonts?.body || fam, 40), numbers: str(L.fonts?.numbers || fam, 40), mono: L.fonts?.mono ? str(L.fonts.mono, 40) : null }, radius: clamp(Number(L.radius) || 28, 0, 60),
    },
    cast: (a.cast ?? []).slice(0, 2).map((c) => ({ id: norm(c.id || c.name) || "alex", name: str(c.name, 24) || "Alex", skin: skinTone(hex(c.skin, "#C98E62")), hair: hex(c.hair, "#2B2118"), hairStyle: ["curly", "short", "long", "bun", "bald"].includes(c.hairStyle) ? c.hairStyle : "short", top: hex(c.top, "#4B55E6"), bottom: hex(c.bottom, "#14152B"), extra: c.extra === "glasses" ? "glasses" : "none" })),
    captions: { style: ["words", "pill", "off"].includes(a.captions?.style) ? a.captions.style : "pill", place: ["lower", "low", "middle"].includes(a.captions?.place) ? a.captions.place : "low" },
    direction: str(a.direction, 1400),
  };
}

const routeLine = (route) => ({
  graphics: "Every frame is drawn by Remotion. No `clip` frames.",
  film: "The person films themselves saying the script in one take. Most frames are `clip` with src \"you\", from = the frame's start (their recording runs continuously), with an overlay where it helps; cut away to drawn frames where the North Star cuts away. Never put words in their mouth: the voice is their own recording.",
  avatar: "An AI presenter says the script. Frames where the presenter talks are `clip` with src \"talk-<beat index>\" and from = seconds since that beat began; set needs \"ai\". Cut away to drawn frames often, like the North Star.",
  scenes: "Theirs is AI footage, so every frame is an AI shot remade from the same part of theirs: `clip` with src \"ai-<frame number>\", needs \"ai\", and props.prompt = one plain sentence keeping their shot's subject, setting and motion, changed only as far as needed to carry this app's message (no text, no logos in the picture). Keep their visual idea; never replace it with text cards or charts. Words on screen go over the shot as an overlay, the way theirs shows them.",
  story: "A few frames (at most one in four, only where a moving shot of the character truly beats a drawn frame) are AI shots: `clip` with src \"ai-<frame number>\", needs \"ai\", and props.prompt = one plain sentence describing the shot (the character, the place, the action; no text on screen). All other frames are drawn.",
}[route] ?? "");

/** Frames for one beat of our script, planned against the same part of theirs. */
async function planBeat({ dir, bd, screens, catalogText, beat, secs, lines, heard, target, route, app }) {
  const theirs = theirBeat(bd, beat, secs);
  const words = heard.filter((w) => w.s >= beat.start - 0.05 && w.s < beat.end).map((w) => `${w.s.toFixed(2)} ${w.w}`).join(" | ");
  const user = `Creative direction for the whole video:
${dir.direction}

Their video at this point (the North Star, ${theirs ? `"${theirs.label}", ${theirs.start.toFixed(1)}s to ${theirs.end.toFixed(1)}s` : "no breakdown"}): every cut and change, what was on screen. Match how often it changes and the kinds of pictures, never the words or characters:
${theirs ? compactMoments(bd, theirs.start, theirs.end) || "(no moments here)" : "(no breakdown: change the picture about every 2 seconds)"}

Our beat "${beat.label}" runs ${beat.start.toFixed(2)}s to ${beat.end.toFixed(2)}s on the voice. Its lines with their times:
${lines.map((l) => `${l.start.toFixed(2)}-${l.end.toFixed(2)}: ${l.says}`).join("\n")}
Every word heard, with its start second:
${words}

Plan about ${target} frames for this beat (a new frame every ${(Math.max(0.5, beat.end - beat.start) / Math.max(1, target)).toFixed(1)}s on average). Theirs puts something new on screen every ${(bd?.stats?.avgShot ?? 1.8).toFixed(1)}s, so inside a frame things should also build in step with the words (list items, bars, counts, lines of a headline). Frames must cover ${beat.start.toFixed(2)} to ${beat.end.toFixed(2)} with no gaps, each starting on a word's start second, none shorter than 0.7s or longer than 4.5s.
${routeLine(route)}
The cast (ids for "who"): ${JSON.stringify(dir.cast)}
The app is ${app}. Its real screens, by index, for the "screen" and "end" scenes: ${screens.length ? screens.map((s) => `${s.i}: ${s.name}`).join("; ") : "none (do not use screen or end)"}.
The app may only appear where the idea allows it.

The scene catalog (use only these scenes and props):
${catalogText}

Return {"frames": [{"start": s, "end": s, "scene": "name", "props": {...}, "captions": true or false (false when the frame already shows the words being said), "enter": "cut|pop|slide|zoom", "theirs": "what their video did at this point, in a few words (structure only)", "needs": null or "ai" or "you"}]}`;
  const a = await askJson(DIRECTOR, user, "sonnet");
  return (a.frames ?? []).map((f) => ({ ...f, beat: beat.label }));
}

/** Planning units: each beat, with a long one split at its "Rule N" lines (or every ~16 s), so each part is
 *  planned against the same part of theirs and no single Claude call plans dozens of frames. */
function units(beats, lines) {
  const out = [];
  beats.forEach((b, k) => {
    const ls = lines.filter((l) => l.beat === k);
    let cur = null;
    for (const l of ls) {
      const head = String(l.says).match(/^(rule|step|tip|item|number)\s+(\w+)/i);
      if (!cur || (head && cur.lines.length) || l.end - cur.lines[0].start > 16) {
        cur = { label: head ? `${head[1][0].toUpperCase()}${head[1].slice(1).toLowerCase()} ${head[2].toLowerCase()}` : out.some((u) => u.k === k) ? `${b.label} (more)` : b.label, k, lines: [] };
        out.push(cur);
      }
      cur.lines.push(l);
    }
  });
  return out;
}

/** The numbers the script says, so a frame can't show one it doesn't. */
const numbersIn = (t) => [...String(t ?? "").replace(/(\d),(\d{3})/g, "$1$2").matchAll(/\d+(?:\.\d+)?/g)].map((x) => Number(x[0]));
function checkNumbers(f, allowed) {
  const seen = [];
  const walk = (v, key) => {
    if (v == null) return;
    // numbers as numbers are positions, counts and bar lengths (never shown), except a counter's from and to
    if (typeof v === "number") { if (["from", "to"].includes(key)) seen.push(v); return; }
    if (typeof v === "string") { numbersIn(v).forEach((x) => seen.push(x)); return; }
    if (Array.isArray(v)) { v.forEach((x) => walk(x, key)); return; }
    if (typeof v === "object") for (const [kk, vv] of Object.entries(v)) if (!["src", "prompt", "who", "left", "right", "speaker"].includes(kk)) walk(vv, kk);
  };
  walk(f.props, "");
  const bad = [...new Set(seen.filter((x) => x > 31 && !allowed.has(x) && !(x <= 1 && x >= 0)))];
  return bad.length ? `Shows ${bad.map((x) => x.toLocaleString("en-US")).join(", ")}, which the script never says` : null;
}

/** Frames in order, covering 0 to the end with no gaps, only real scenes and real cast. */
function tidy(frames, secs, cast, screens, allowed) {
  const names = new Set(sceneNames());
  const ids = new Set(cast.map((c) => c.id));
  let fs = frames.filter((f) => f && Number.isFinite(+f.start) && Number.isFinite(+f.end)).map((f) => ({ ...f, start: clamp(+f.start, 0, secs), end: clamp(+f.end, 0, secs) })).filter((f) => f.end > f.start).sort((a, b) => a.start - b.start);
  const out = [];
  for (const f of fs) {
    const prev = out[out.length - 1];
    if (prev && f.start < prev.end - 0.05) { if (f.end <= prev.end) continue; f.start = prev.end; }
    out.push(f);
  }
  if (!out.length) return [];
  out[0].start = 0;
  for (let k = 0; k < out.length - 1; k++) out[k].end = out[k + 1].start;
  out[out.length - 1].end = secs;
  return out.filter((f) => f.end - f.start > 0.05).map((f, i) => {
    const props = typeof f.props === "object" && f.props ? { ...f.props } : {};
    // cast ids live in who/talks everywhere, and in left/right only for duo (split's left/right are cards)
    for (const k of f.scene === "duo" ? ["who", "left", "right", "talks"] : ["who", "talks"]) {
      if (Array.isArray(props[k])) { props[k] = props[k].filter((x) => ids.has(x)); if (!props[k].length) props[k] = cast[0]?.id ?? undefined; }
      else if (props[k] && !ids.has(props[k])) props[k] = cast[0]?.id ?? undefined;
    }
    if (props.screen != null && !(Number(props.screen) >= 0 && Number(props.screen) < screens.length)) props.screen = screens.length ? 0 : undefined;
    const scene = names.has(f.scene) ? f.scene : "headline";
    if (scene === "headline" && !Array.isArray(props.lines)) props.lines = [str(f.says ?? "", 60)];
    const frame = { i, start: r2(f.start), end: r2(f.end), beat: str(f.beat, 20), scene, props, captions: f.captions !== false, enter: ["cut", "pop", "slide", "zoom"].includes(f.enter) ? f.enter : "cut", theirs: str(f.theirs, 140) || null, needs: ["ai", "you"].includes(f.needs) ? f.needs : scene === "clip" && String(props.src ?? "").startsWith("ai-") ? "ai" : null };
    if (frame.scene === "clip" && String(props.src ?? "").startsWith("ai-")) props.src = `ai-${i}`;
    const warn = checkNumbers(frame, allowed);
    return warn ? { ...frame, warn } : frame;
  });
}

const boardSig = (b) => createHash("sha1").update(JSON.stringify({ f: b.frames, l: b.look, c: b.cast, cap: b.captions })).digest("hex").slice(0, 10);

/** Where the voice (or the person's own recording) is, and its words. */
async function voiceOf(uid, m, route) {
  if (route === "film") {
    if (!m.you?.file) throw err("Upload your recording first. Petri uses your own voice from it.");
    return { file: abs(uid, m.you.file), source: "you", key: m.you.file };
  }
  if (!m.voice?.file) throw err("Make the voice first. Every frame is timed to it.");
  return { file: abs(uid, m.voice.file), source: "eleven", key: m.voice.file };
}

export function startBoard(uid, host, id, { route: wanted } = {}) {
  if (!aiReady()) throw err("Claude Code is not installed on this computer, so Petri can't plan the frames.");
  const m0 = savedMake(uid, id);
  if (!m0?.script) throw err("Write the script first.");
  const route = ROUTES.includes(wanted) ? wanted : routeOf(m0, savedBreakdown(uid, id));
  const film = route === "film";
  return startJob(`board:${uid}:${id}`, [["words", film ? "Hear every word of your take" : "Time every word of the voice"], ["direct", film ? "Pick the look for the text on screen" : "Pick the look and the cast"], ["plan", "Plan every frame against theirs"], ["stills", "Draw a still of every frame"]], async ({ step, job }) => {
    const m = savedMake(uid, id);
    step("words", "running");
    const v = await voiceOf(uid, m, route);
    const heard = await wordsOf(v.file);
    const secs = r2((await duration(v.file).catch(() => null)) ?? heard.at(-1)?.e ?? 0);
    const lines = timeLines(linesOf(m.script), heard, secs);
    step("words", { status: "done", detail: `${heard.length} words, ${secs.toFixed(1)} s` });

    step("direct", "running");
    const bd = savedBreakdown(uid, id);
    const look = savedLook(uid);
    const dir = await direct(uid, m, bd, look, route);
    step("direct", { status: "done", detail: dir.cast.map((c) => c.name).join(", ") || "no characters" });

    step("plan", "running");
    // their avgShot counts every change on screen; a frame of ours also builds inside itself (items, counts, lines), so one frame ≈ 1.25 of their changes
    const avg = clamp((bd?.stats?.avgShot ?? 1.8) * 1.25, 1.4, 4);
    const beatsRaw = units(m.script.beats, lines);
    const beats = beatsRaw.map((b, k) => ({ ...b, start: k === 0 ? 0 : b.lines[0].start, end: k === beatsRaw.length - 1 ? secs : beatsRaw[k + 1].lines[0].start }));
    const screens = look?.screens ?? [];
    const cat = catalog();
    const catalogText = cat ? JSON.stringify(cat) : readFileSync(`${ROOT}video/CONTRACT.md`, "utf8").split("## 4")[1]?.split("## 5")[0] ?? "";
    let done = 0;
    const planned = await Promise.all(beats.map((b) => planBeat({ dir, bd, screens, catalogText, beat: b, secs, lines: b.lines, heard, target: Math.max(1, Math.round((b.end - b.start) / avg)), route, app: m.idea?.text ? (str(m.idea.text, 400)) : "the app" })
      .then((fs) => { done++; step("plan", { detail: `${done} of ${beats.length} beats` }); return fs; })));
    const said = (f) => heard.filter((w) => w.s >= f.start - 0.02 && w.s < f.end - 0.02).map((w) => w.w).join(" ");
    const allowed = new Set([...numbersIn(m.script.beats.map((b) => b.ours + " " + (b.lines ?? []).map((l) => l.says).join(" ")).join(" ")), ...numbersIn(m.idea?.text), 0, 100]);
    const frames = tidy(planned.flat(), secs, dir.cast, screens, allowed).map((f) => ({ ...f, says: str(said(f), 200) }));
    if (!frames.length) throw new Error("Claude Code planned no frames. Try again.");
    step("plan", { status: "done", detail: `${frames.length} frames, a new picture every ${(secs / frames.length).toFixed(1)} s` });

    const board = {
      v: 1, at: new Date().toISOString(), route, fps: 30, w: 1080, h: 1920, secs,
      theirs: bd?.stats ? { moments: bd.stats.moments, shots: bd.stats.shots, avgShot: bd.stats.avgShot, secs: bd.source?.secs ?? null } : null,
      look: dir.look, cast: dir.cast, direction: dir.direction,
      audio: { voice: { key: "voice", source: v.source, file: v.key }, music: m.music?.file ? { key: "music", gain: m.music.gain ?? 0.12 } : null, sfx: true },
      words: heard, captions: dir.captions, frames, lines: lines.map((l) => ({ i: l.i, beat: l.beat, label: l.label, says: l.says, start: l.start, end: l.end })),
    };
    board.sig = boardSig(board);
    const prev = savedMake(uid, id);
    saveMake(uid, id, { board, boards: [...(prev?.boards ?? []), ...(prev?.board ? [{ at: prev.board.at, sig: prev.board.sig, frames: prev.board.frames.length }] : [])].slice(-10), make: { ...(prev?.make ?? {}), route } });

    step("stills", "running");
    await drawStills(uid, id, board, (d) => step("stills", { detail: d }));
    step("stills", "done");
    return { frames: frames.length };
  });
}
export const boardState = (uid, id) => ({ job: view(jobFor(`board:${uid}:${id}`)) });

// ---- 3 · stills and the whole video ------------------------------------------------------------
const boardDir = (uid, id, sig) => { const d = `${mediaDir(uid)}/board/${safe(id)}/${sig}`; ensureDir(d); return d; };
/** Everything the engine reads: the voice, the music, the app's screens, its fonts and any clips. */
export function assetsOf(uid, m, board) {
  const look = savedLook(uid);
  // by index, so frame props.screen N is the app's screen N even if one picture went missing
  const screens = (look?.screens ?? []).map((s) => screenFile(uid, s.i, true) ?? screenFile(uid, s.i, false));
  const clips = {};
  if (m.you?.file) clips.you = abs(uid, m.you.file);
  for (const [k, s] of Object.entries(m.shots ?? {})) if (s.clip?.file) clips[`ai-${k}`] = abs(uid, s.clip.file);
  for (const [k, t] of Object.entries(m.avatar?.clips ?? {})) if (t.file) clips[`talk-${k}`] = abs(uid, t.file);
  const fonts = fontsFor(uid, Object.values(board.look?.fonts ?? {}));
  return { voice: board.audio?.voice?.file ? abs(uid, board.audio.voice.file) : null, music: m.music?.file ? abs(uid, m.music.file) : null, screens, fonts, clips };
}
async function drawStills(uid, id, board, say = () => {}) {
  const m = savedMake(uid, id);
  const outDir = boardDir(uid, id, board.sig);
  const want = board.frames.map((f) => ({ i: f.i, at: r2(f.start + Math.min(Math.max(0.6, (f.end - f.start) * 0.7), f.end - f.start - 0.05)) }));
  say(`${want.length} stills`);
  const { renderStills } = await engine();
  const files = await renderStills({ board, assets: assetsOf(uid, m, board), frames: want, outDir, scale: 0.3 });
  const names = files.map((f) => path.basename(f));
  const cur = savedMake(uid, id);
  if (cur?.board?.sig === board.sig) saveMake(uid, id, { board: { ...cur.board, stills: names } });
  return names;
}
export function stillFile(uid, id, sig, name) {
  if (!/^[a-f0-9]{10}$/.test(sig) || !/^[\w.-]+\.(png|jpe?g)$/.test(name)) return null;
  const f = `${mediaDir(uid)}/board/${safe(id)}/${sig}/${name}`;
  return existsSync(f) ? f : null;
}

export function startRender(uid, id) {
  const m0 = savedMake(uid, id);
  if (!m0?.board?.frames?.length) throw err("Make the storyboard first.");
  const missing = m0.board.frames.filter((f) => f.scene === "clip" && !assetsOf(uid, m0, m0.board).clips[f.props?.src]);
  if (missing.length) throw err(`${missing.length} frame${missing.length === 1 ? "" : "s"} still need${missing.length === 1 ? "s" : ""} footage: ${missing.slice(0, 3).map((f) => `frame ${f.i + 1}`).join(", ")}.`);
  return startJob(`render:${uid}:${id}`, [["assets", "Gather the voice, music, screens and fonts"], ["render", "Draw every frame"], ["save", "Save the video"]], async ({ step, job }) => {
    const m = savedMake(uid, id);
    const board = m.board;
    step("assets", "running");
    const assets = assetsOf(uid, m, board);
    step("assets", { status: "done", detail: [assets.voice && "voice", assets.music && "music", `${assets.screens.length} screens`, `${assets.fonts.length} font files`, Object.keys(assets.clips).length ? `${Object.keys(assets.clips).length} clips` : null].filter(Boolean).join(" · ") });
    step("render", "running");
    const name = `${safe(id)}-video-${Date.now()}.mp4`;
    const t0 = Date.now();
    const { renderVideo } = await engine();
    const r = await renderVideo({ board, assets, out: abs(uid, name), onProgress: (p) => { job.progress = Math.round(p * 1000) / 1000; step("render", { detail: `${Math.round(p * 100)}%` }); } });
    step("render", { status: "done", detail: `${Math.round((Date.now() - t0) / 1000)} s` });
    step("save", "running");
    const cur = savedMake(uid, id);
    const videos = [...(cur.videos ?? []), { v: (cur.videos?.length ?? 0) + 1, file: name, secs: r.secs ?? board.secs, bytes: r.bytes ?? statSync(abs(uid, name)).size, sig: board.sig, frames: board.frames.length, ms: Date.now() - t0, at: new Date().toISOString(), ask: cur.pendingAsk ?? null }];
    saveMake(uid, id, { videos, pendingAsk: null });
    step("save", "done");
    return { file: name };
  });
}
export const renderState = (uid, id) => ({ job: view(jobFor(`render:${uid}:${id}`)) });

// ---- 4 · ask for a change ----------------------------------------------------------------------
const CHANGE = "You edit the storyboard of a short vertical video that Remotion draws, frame by frame, from the person's request in plain words. Change only what they ask for, keep every other frame as it is, keep the scene catalog's props, keep frames covering the whole voice with no gaps, never invent numbers the script doesn't say. Answer with JSON only.";
export function startChange(uid, id, text) {
  const ask = str(text, 600);
  if (!ask) throw err("Say what should change.");
  const m0 = savedMake(uid, id);
  if (!m0?.board) throw err("Make the storyboard first.");
  return startJob(`change:${uid}:${id}`, [["edit", "Your Claude Code edits the storyboard"], ["stills", "Draw the changed frames"], ["render", "Render the video again"]], async ({ step }) => {
    const m = savedMake(uid, id);
    const b = m.board;
    step("edit", "running");
    const cat = catalog();
    const user = `The storyboard (${b.secs}s, ${b.frames.length} frames; times in seconds on the voice):
${b.frames.map((f) => JSON.stringify({ i: f.i, start: f.start, end: f.end, beat: f.beat, scene: f.scene, props: f.props, captions: f.captions, says: f.says })).join("\n")}

The look: ${JSON.stringify(b.look)}
Music gain: ${b.audio?.music?.gain ?? "no music"} · Captions: ${JSON.stringify(b.captions)}
The scene catalog: ${cat ? JSON.stringify(cat) : "as in the frames"}

The person sees frames numbered from 1, so their "frame 1" is i 0 and "frame 14" is i 13.
The person asks: "${ask}"

Return {"reply": "one or two plain sentences on what you changed (or why you can't)", "frames": [only the frames you change or add, each complete: {"i": index or null for a new frame, "start", "end", "beat", "scene", "props", "captions", "enter"}], "remove": [indexes of frames to remove], "look": null or the full look if colors or fonts change, "captions": null or {"style", "place"}, "musicGain": null or a number 0 to 0.4}`;
    const a = await askJson(CHANGE, user, "sonnet");
    const byI = new Map(b.frames.map((f) => [f.i, f]));
    for (const i of a.remove ?? []) byI.delete(Number(i));
    const extra = [];
    for (const f of a.frames ?? []) { if (f.i != null && byI.has(Number(f.i))) byI.set(Number(f.i), { ...byI.get(Number(f.i)), ...f }); else extra.push(f); }
    const allowed = new Set([...numbersIn(m.script.beats.map((x) => x.ours + " " + (x.lines ?? []).map((l) => l.says).join(" ")).join(" ")), ...numbersIn(m.idea?.text), 0, 100]);
    const said = (f) => b.words.filter((w) => w.s >= f.start - 0.02 && w.s < f.end - 0.02).map((w) => w.w).join(" ");
    const frames = tidy([...byI.values(), ...extra], b.secs, b.cast, savedLook(uid)?.screens ?? [], allowed).map((f) => ({ ...f, says: str(said(f), 200) }));
    const next = { ...b, frames, at: new Date().toISOString(), look: a.look && typeof a.look === "object" ? { ...b.look, ...a.look } : b.look, captions: a.captions && typeof a.captions === "object" ? { ...b.captions, ...a.captions } : b.captions, audio: { ...b.audio, music: b.audio?.music && Number.isFinite(+a.musicGain) && a.musicGain !== null ? { ...b.audio.music, gain: clamp(+a.musicGain, 0, 0.4) } : b.audio?.music } };
    next.sig = boardSig(next);
    const changes = [...(m.changes ?? []), { ask, reply: str(a.reply, 400) || "Done.", at: new Date().toISOString(), sig: next.sig, changed: (a.frames ?? []).length + (a.remove ?? []).length }];
    saveMake(uid, id, { board: next, changes, pendingAsk: ask, boards: [...(m.boards ?? []), { at: b.at, sig: b.sig, frames: b.frames.length }].slice(-10) });
    step("edit", { status: "done", detail: str(a.reply, 120) });
    step("stills", "running");
    await drawStills(uid, id, next, (d) => step("stills", { detail: d }));
    step("stills", "done");
    step("render", "running");
    const r = startRender(uid, id);
    await new Promise((res) => { const t = setInterval(() => { const j = jobFor(`render:${uid}:${id}`); if (!j || j.status !== "running") { clearInterval(t); res(); } }, 1500); });
    const j = jobFor(`render:${uid}:${id}`);
    if (j?.status === "failed") throw new Error(j.error ?? "The render stopped.");
    step("render", "done");
    return { reply: changes.at(-1).reply, render: r.id };
  });
}
export const changeState = (uid, id) => ({ job: view(jobFor(`change:${uid}:${id}`)) });

// ---- the person's own footage and music --------------------------------------------------------
const AUDIO = ["mp3", "wav", "m4a", "aac"];
const VIDEO = ["mp4", "mov", "m4v", "webm"];
export function ownUploadPath(uid, id, kind, ext) {
  const e = String(ext ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (kind === "music" && !AUDIO.includes(e) && !VIDEO.includes(e)) throw err("Music can be mp3, wav, m4a or aac.");
  if (kind === "you" && !VIDEO.includes(e)) throw err("Your recording can be mp4, mov, m4v or webm.");
  const name = `${safe(id)}-${kind}-${Date.now()}.${e}`;
  return { name, path: abs(uid, name) };
}
export async function saveOwn(uid, id, kind, name) {
  const f = abs(uid, name);
  const secs = await duration(f).catch(() => null);
  if (kind === "music") return saveMake(uid, id, { music: { file: name, name: str(name, 60), secs, gain: 0.12, at: new Date().toISOString() } });
  const words = await wordsOf(f).catch(() => []);
  return saveMake(uid, id, { you: { file: name, secs, words: words.length, at: new Date().toISOString() } });
}
/** A music file already on this Mac, copied in (the person's own file, by its path). */
export async function musicFromPath(uid, id, raw) {
  const p = String(raw ?? "").trim().replace(/^~(?=\/)/, process.env.HOME ?? "");
  if (!p || !existsSync(p) || !statSync(p).isFile()) throw err("No file at that path.");
  const e = path.extname(p).slice(1).toLowerCase();
  if (!AUDIO.includes(e)) throw err("Music can be mp3, wav, m4a or aac.");
  const name = `${safe(id)}-music-${Date.now()}.${e}`;
  copyFileSync(p, abs(uid, name));
  return saveMake(uid, id, { music: { file: name, name: path.basename(p).slice(0, 60), secs: await duration(abs(uid, name)).catch(() => null), gain: 0.12, at: new Date().toISOString() } });
}
export const noMusic = (uid, id) => saveMake(uid, id, { music: null });
/** How this make is made: the person's own pick (saved with a time), else what their video needs (the
 *  breakdown's route: a real person talking = "film", the person films themselves), else drawn.
 *  A route saved with no time was a fallback from before 24 Dec, never a pick, so it doesn't count. */
export function routeOf(m, bd) {
  const chosen = m?.make?.at && ROUTES.includes(m.make.route) ? m.make.route : null;
  const pick = ROUTES.includes(bd?.grammar?.route) ? bd.grammar.route : null;
  return chosen ?? measuredRoute(bd) ?? pick ?? "graphics";
}
/** The one route the numbers settle on their own: a real person talking a good part of the time
 *  means you on camera (your take is the spine, drawn cutaways where theirs cuts away). Everything
 *  else is drawn by Remotion unless the breakdown says code cannot draw it; AI files only for those
 *  genuine cases, or when the person picks AI scenes. Null when the numbers don't settle it. */
export function measuredRoute(bd) {
  const kinds = bd?.grammar?.kinds;
  if (!Array.isArray(kinds) || !kinds.length) return null;
  const person = kinds.filter((k) => k.kind === "person talking").reduce((a, k) => a + (+k.share || 0), 0);
  return person >= 0.4 ? "film" : null;
}
export function setMakeRoute(uid, id, route) {
  if (!ROUTES.includes(route)) throw err("Pick how to make it.");
  const m = savedMake(uid, id) ?? {};
  return saveMake(uid, id, { make: { ...(m.make ?? {}), route, at: new Date().toISOString() } });
}
/** Open the folder that holds this video's files, in Finder (this is the person's own Mac). */
export function openFolder(uid, id) {
  const m = savedMake(uid, id);
  const v = m?.videos?.at(-1);
  const target = v ? abs(uid, v.file) : mediaDir(uid);
  spawn("open", v ? ["-R", target] : [target], { stdio: "ignore", detached: true }).unref();
  return { ok: true };
}

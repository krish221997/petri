// The storyboard and the video, written by the person's own Claude Code and drawn by Remotion, on this Mac.
//   1 time     every word of the voice gets its second (local whisper); with no voice (theirs has none),
//              the script's lines are held on screen instead
//   2 write    one prompt: the video they liked measured moment by moment (the North Star), the product,
//              the script, the words, the app's look and screens. Claude Code answers with a plan and one
//              complete Remotion file. No fixed scenes: it draws whatever the idea needs
//   3 check    Petri bundles the file and draws a still of every frame; any error goes back to Claude Code
//   4 polish   Claude Code looks at its own stills once and fixes what looks wrong
//   5 render   on a click, the whole video; "ask for a change" edits the same file
// A real person is never drawn or faked by default: their part is filmed (route "film"). AI shots (fal)
// only for a frame code truly can't draw, each still approved first.
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { ensureDir, safe } from "../lib/files.mjs";
import { askCode, aiReady, extractJson } from "../lib/ai.mjs";
import { jobFor, startJob, view } from "../lib/jobs.mjs";
import { wordsOf } from "../lib/words.mjs";
import { savedBreakdown } from "./breakdown.mjs";
import { linesOf, MEDIA, savedMake, saveMake } from "./make.mjs";
import { savedLook, screenFile } from "./look.mjs";
import { duration } from "./assemble.mjs";

const err = (message, status = 400) => Object.assign(new Error(message), { status });
const mediaDir = (uid) => { const d = `${MEDIA}${safe(uid)}`; ensureDir(d); return d; };
const abs = (uid, file) => (file ? `${mediaDir(uid)}/${file}` : null);
const r2 = (x) => Math.round(x * 100) / 100;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const str = (x, n = 200) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);

// graphics = Claude Code writes the whole video in Remotion; film = the person films the human part and
// Claude Code builds everything around it; avatar = an AI presenter instead (not recommended);
// creator = ask a creator to make it. AI shots (fal) are per frame, only where code can't draw it.
export const ROUTES = ["graphics", "film", "avatar", "creator"];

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

// ---- 2 · the plan and the code, both written by the person's Claude Code ----------------------
const compactMoments = (bd, from = 0, to = Infinity) => (bd?.moments ?? []).filter((x) => x.t >= from - 0.01 && x.t < to).map((x) => `${x.t.toFixed(1)}s ${x.cut ? "cut" : "change"} · ${x.kind}${x.motion ? ` · ${x.motion}` : ""} · ${str(x.what, 90)}${x.text ? ` · on screen: "${str(x.text, 50)}"` : ""}`).join("\n");
/** Theirs has no voice when whisper heard almost nothing but music. */
export const noSpeech = (bd) => !!bd && (bd.words ?? []).filter((w) => !/^(\[.*\]|\(.*\)|music|♪+)$/i.test(String(w.w).trim())).length < 3;

const WRITER = `You are a motion designer who writes short vertical videos as Remotion code, for a product's own social accounts.
You get a video that worked (the North Star), measured moment by moment, plus the product, its script, the voice's words with their times, the app's look and its real screens.
Copy the format, change the message: keep their pacing, their kinds of pictures, their visual idea and metaphor, their structure, their length and how the words sit on screen; carry this product's message instead of theirs.
Remotion can draw anything React, SVG and CSS can: characters, animals, objects, scenes, charts, phones, type. Draw it; never fall back to plain text cards where theirs shows a picture.
Never show a number the script doesn't say. Never write "Demo". Plain words on screen.
Answer with two fenced blocks and nothing else: first \`\`\`json with the plan, then \`\`\`tsx with one complete Remotion file.`;

const CONTRACT = `The file (TypeScript, React 19, Remotion 4) must export \`export const Video: React.FC<Props>\`, 1080x1920 at 30 fps, and may import only from "react", "remotion", "@remotion/paths" and "@remotion/media-utils". No fetch, no Math.random (use random() from remotion with a seed), no other files: everything is drawn in code or comes from these props.
type Props = {
  secs: number;                       // the video's length
  voice: string | null;               // URL of the voice (null: no voice; then the words live on screen)
  take: string | null;                // URL of the person's own video, when they film themselves; its sound is the voice
  music: string | null; musicGain: number;
  words: { w: string; s: number; e: number }[];   // every word of the voice, seconds
  lines: { says: string; start: number; end: number }[];
  frames: { i: number; start: number; end: number; what: string; onScreen: string; needs: null | "you" | "ai"; clip: string | null }[]; // your plan; clip = URL of footage once it exists, else null
  screens: { name: string; url: string }[];         // the app's real screenshots (portrait phone screens)
  look: { palette: { name: string; hex: string; job: string }[]; type: { family?: string } | null; rules: string[] };
  fonts: { family: string }[];        // loaded before the first frame; use these families
  sfx: { pop: string | null; tick: string | null; swoosh: string | null };  // short sounds, use sparingly
};
Play <Audio src={voice}/> when voice is set (or the take's own sound), and <Audio src={music} volume={musicGain}/> when music is set.
A frame with needs "you" shows the take: <Sequence from={start*30} durationInFrames={(end-start)*30}><OffthreadVideo src={take} startFrom={Math.round(start*30)} muted={!!voice} style={{width:"100%",height:"100%",objectFit:"cover"}}/></Sequence> (the take runs on one clock with the voice). A frame with needs "ai" shows its clip with <OffthreadVideo muted/> when clip is set; while clip is null, draw that moment in code as close to the planned shot as you can, so stills and drafts still look finished.
Keep words inside a safe area (top 220 px, bottom 360 px, sides 72 px clear) and at least 44 px tall. Use the look's colours and fonts. Make it move: things build in step with the words, nothing sits still for long.`;

const planRules = (route, secs, voiceless) => `Plan frames that cover 0 to ${secs.toFixed(2)} s with no gaps, changing about as often as theirs (a frame may build inside itself). ${voiceless ? "There is no voice: the script's lines go on screen as words, held long enough to read, the way theirs shows its words." : "Each frame starts on a word's start second."}
${route === "film" ? `Theirs needs a real person on camera, so the person films themselves reading the whole script; that take is the voice. Every moment where theirs shows the person is needs "you". Everything else (cutaways, words on screen, the app, transitions) you draw in code around the take, so it looks as good as theirs.` : route === "avatar" ? `The person chose an AI presenter (made with fal, labelled Made with AI) instead of filming themselves. Moments where theirs shows a person are needs "ai" with a prompt for the presenter's shot; everything else you draw in code.` : `Nothing in theirs needs a real person, so you draw every frame in code. Use needs "ai" only for a moment code truly can't draw (a photoreal place or person, a product photo, a cinematic real-world shot), with a one-sentence prompt (no text in the picture) and why. Most videos need none.`}
The plan: {"summary": "one sentence: how yours copies theirs and what it says instead", "frames": [{"start": s, "end": s, "beat": "the script beat", "what": "the picture, concretely, in one sentence", "onScreen": "the exact words on screen, or empty", "needs": null or "you" or "ai", "prompt": "only for ai", "why": "only for ai", "theirs": "what theirs does at this point, a few words"}]}`;

/** Everything Claude Code needs to know about the video, in plain text. */
function brief({ m, bd, look, route, secs, lines, heard, voiceless }) {
  const g = bd?.grammar ?? {};
  return `THE PRODUCT
${str(m.idea?.text, 1200) || "(no idea text)"}
Script title: ${m.script?.title ?? ""}

THE NORTH STAR (theirs: copy the format, never the words)
${bd ? `${bd.source?.secs ?? "?"} s, ${bd.stats?.shots ?? "?"} changes on screen (a new one every ${bd.stats?.avgShot ?? "?"} s), ${bd.stats?.hardCuts ?? "?"} hard cuts. ${noSpeech(bd) ? "No voice: music and words on screen only." : "Voiced."}
What fills it: ${(g.kinds ?? []).map((k) => `${k.kind} ${Math.round((+k.share || 0) * 100)}%`).join(", ") || "unknown"}
${JSON.stringify({ summary: g.summary, rules: g.rules, recurring: g.recurring, captions: g.captions, palette: g.palette }, null, 1)}
Every moment:
${compactMoments(bd) || "(none)"}` : "No breakdown: change the picture about every 2 seconds."}

YOURS
${secs.toFixed(2)} s. ${voiceless ? "No voice (theirs has none): music and words on screen." : route === "film" ? "The voice is the person's own take." : "A recorded voice reads the script."}
The script's lines, timed:
${lines.map((l) => `${l.start.toFixed(2)}-${l.end.toFixed(2)} [${l.label ?? ""}] ${l.says}`).join("\n")}
${heard.length ? `Every word heard, with its start second:\n${heard.map((w) => `${w.s.toFixed(2)} ${w.w}`).join(" | ")}` : ""}

THE APP'S LOOK (from its own design files)
${JSON.stringify({ palette: look?.palette ?? [], type: look?.type ?? null, rules: look?.rules ?? [], line: look?.line ?? "" }, null, 1)}
Its real screens, in order: ${(look?.screens ?? []).map((s, k) => `${k}: ${s.name}`).join("; ") || "none"}`;
}

const blocks = (text) => {
  const all = [...String(text).matchAll(/```(\w*)\s*\n([\s\S]*?)```/g)].map((x) => ({ lang: x[1].toLowerCase(), body: x[2] }));
  const json = all.find((b) => b.lang === "json")?.body ?? null;
  const code = all.filter((b) => ["tsx", "ts", "jsx", "typescript"].includes(b.lang)).sort((a, b) => b.body.length - a.body.length)[0]?.body ?? null;
  return { json, code };
};

/** The plan's frames, in order, covering the whole video, with the fields the studio reads. */
function framesOf(plan, secs, allowed) {
  let fs = (plan?.frames ?? []).filter((f) => f && Number.isFinite(+f.start) && Number.isFinite(+f.end)).map((f) => ({ ...f, start: clamp(+f.start, 0, secs), end: clamp(+f.end, 0, secs) })).sort((a, b) => a.start - b.start);
  if (!fs.length) return [];
  fs[0].start = 0;
  for (let k = 0; k < fs.length - 1; k++) fs[k].end = Math.max(fs[k].start + 0.1, fs[k + 1].start);
  fs[fs.length - 1].end = secs;
  return fs.filter((f) => f.end - f.start > 0.05).map((f, i) => {
    const needs = ["you", "ai"].includes(f.needs) ? f.needs : null;
    const shown = numbersIn(f.onScreen).filter((x) => x > 31 && !allowed.has(x));
    return {
      i, start: r2(f.start), end: r2(f.end), beat: str(f.beat, 24), what: str(f.what, 300), onScreen: str(f.onScreen, 200), needs,
      scene: needs === "you" ? "you on camera" : needs === "ai" ? "AI shot" : "drawn in code",
      props: needs === "ai" ? { src: `ai-${i}`, prompt: str(f.prompt || f.what, 400), why: str(f.why, 200) } : needs === "you" ? { src: "you" } : {},
      theirs: str(f.theirs, 140) || null, warn: shown.length ? `Shows ${shown.join(", ")}, which the script never says` : null,
    };
  });
}

const numbersIn = (t) => [...String(t ?? "").replace(/(\d),(\d{3})/g, "$1$2").matchAll(/\d+(?:\.\d+)?/g)].map((x) => Number(x[0]));
const allowedNumbers = (m) => new Set([...numbersIn((m.script?.beats ?? []).map((b) => b.ours + " " + (b.lines ?? []).map((l) => l.says).join(" ")).join(" ")), ...numbersIn(m.idea?.text), 0, 100]);
const codeSig = (code, frames) => createHash("sha1").update(code).update(JSON.stringify(frames.map((f) => [f.start, f.end, f.needs]))).digest("hex").slice(0, 10);

/** Where the voice is and its words: the person's take, a made voice, or none when theirs has none. */
async function voiceOf(uid, m, route, bd) {
  if (route === "film") {
    if (!m.you?.file) throw err("Record yourself first. Petri uses your own voice from your take.");
    return { file: abs(uid, m.you.file), source: "you", key: m.you.file };
  }
  if (noSpeech(bd)) return null;
  if (!m.voice?.file) throw err("Make the voice first. Every frame is timed to it.");
  return { file: abs(uid, m.voice.file), source: "eleven", key: m.voice.file };
}

/** The made engine's input: every asset on disk and the props the code is written against. */
export function inputOf(uid, m, board) {
  const look = savedLook(uid);
  const screens = (look?.screens ?? []).map((s) => screenFile(uid, s.i, true) ?? screenFile(uid, s.i, false));
  const clips = {};
  if (m.you?.file) clips.you = abs(uid, m.you.file);
  for (const [k, s] of Object.entries(m.shots ?? {})) if (s.clip?.file) clips[`ai-${k}`] = abs(uid, s.clip.file);
  const fonts = fontsFor(uid, [look?.type?.family, look?.type?.mono].filter(Boolean));
  const voice = board.audio?.voice?.file ? abs(uid, board.audio.voice.file) : null;
  return {
    assets: { voice, music: m.music?.file ? abs(uid, m.music.file) : null, screens, fonts, clips },
    props: {
      secs: board.secs, voice: !!voice, musicGain: m.music?.gain ?? 0.12, words: board.words ?? [], lines: (board.lines ?? []).map((l) => ({ says: l.says, start: l.start, end: l.end })),
      frames: board.frames.map((f) => ({ i: f.i, start: f.start, end: f.end, what: f.what ?? "", onScreen: f.onScreen ?? "", needs: f.needs, clip: f.props?.src ?? null })),
      screens: (look?.screens ?? []).map((s) => ({ name: s.name })), look: { palette: look?.palette ?? [], type: look?.type ?? null, rules: look?.rules ?? [] },
    },
  };
}

const made = () => import("../../video/made.mjs");
const stillTimes = (frames) => frames.map((f) => ({ i: f.i, s: r2(f.start + Math.min(Math.max(0.6, (f.end - f.start) * 0.7), f.end - f.start - 0.05)) }));

/** Write the file, bundle it and draw every frame's still. Any error goes back to the person's
 *  Claude Code with the file, up to three times, so what reaches the storyboard always renders. */
async function settle(uid, id, m, board, code, say) {
  const M = await made();
  let tries = 0;
  for (;;) {
    const bad = M.badImports(code);
    let problem = bad.length ? `It imports ${bad.join(", ")}, which is not installed here. Use only react, remotion, @remotion/paths and @remotion/media-utils.` : null;
    if (!problem) {
      M.writeMade(uid, id, code);
      board.sig = codeSig(code, board.frames);
      try {
        say(tries ? `Checking the fixed code (${tries} of 3)` : "Checking the code");
        const files = await M.madeStills(uid, id, inputOf(uid, m, board), { at: stillTimes(board.frames), outDir: boardDir(uid, id, board.sig), scale: 0.3 });
        return { stills: files.map((f) => path.basename(f)), code };
      } catch (e) {
        if (!e.compile && !e.runtime) throw e;
        problem = `${e.compile ? "It doesn't compile" : "It fails while drawing"}:\n${e.message}`;
      }
    }
    if (++tries > 3) throw new Error(`Claude Code's video still fails after 3 fixes. ${problem.split("\n").slice(0, 2).join(" ").slice(0, 300)}`);
    say(`Claude Code is fixing the code (${tries} of 3)`);
    const { text } = await askCode(WRITER, `${CONTRACT}\n\nThis Remotion file fails.\n${problem}\n\nThe file:\n\`\`\`tsx\n${code}\n\`\`\`\n\nReturn the whole corrected file in one \`\`\`tsx block.`);
    code = blocks(text).code ?? code;
  }
}

/** One look at the stills: Claude Code sees its own frames and fixes what looks wrong. */
async function review(uid, id, m, board, code, stills, say) {
  const dir = boardDir(uid, id, board.sig);
  const pick = stills.length <= 8 ? stills : Array.from({ length: 8 }, (_, k) => stills[Math.round((k * (stills.length - 1)) / 7)]);
  const images = pick.map((f) => readFileSync(path.join(dir, f)).toString("base64"));
  say(`Claude Code is checking ${images.length} stills`);
  const { text } = await askCode(WRITER, `${CONTRACT}\n\nThese are stills of your video, in order, at ${pick.map((f) => f.match(/_(\d+\.\d+)s/)?.[1] + " s").join(", ")}. The plan:\n${board.frames.map((f) => `${f.start}-${f.end} ${f.what} | on screen: ${f.onScreen}`).join("\n")}\n\nLook hard: words cut off, overlapping or too small, empty or unbalanced frames, weak contrast, anything that doesn't feel like the North Star or doesn't move. If it is already good, answer with the single word OK. Otherwise return the whole improved file in one \`\`\`tsx block.\n\n\`\`\`tsx\n${code}\n\`\`\``, images);
  return /^\s*OK\b/i.test(text) ? null : blocks(text).code;
}

export function startBoard(uid, host, id, { route: wanted } = {}) {
  if (!aiReady()) throw err("Claude Code is not installed on this computer, so Petri can't write the video.");
  const m0 = savedMake(uid, id);
  if (!m0?.script) throw err("Write the script first.");
  const bd0 = savedBreakdown(uid, id);
  const route = ROUTES.includes(wanted) ? wanted : routeOf(m0, bd0);
  const film = route === "film";
  return startJob(`board:${uid}:${id}`, [["words", film ? "Hear every word of your take" : noSpeech(bd0) ? "Time the words on screen" : "Time every word of the voice"], ["write", "Your Claude Code writes the plan and the Remotion code"], ["stills", "Check the code and draw every frame"], ["review", "Claude Code looks at its frames and polishes"]], async ({ step }) => {
    const m = savedMake(uid, id);
    const bd = savedBreakdown(uid, id);
    step("words", "running");
    const v = await voiceOf(uid, m, route, bd);
    let heard = [], secs, lines;
    const scriptLines = linesOf(m.script);
    if (v) {
      heard = await wordsOf(v.file);
      secs = r2((await duration(v.file).catch(() => null)) ?? heard.at(-1)?.e ?? 0);
      lines = timeLines(scriptLines, heard, secs);
    } else {
      // no voice: the lines go on screen, each held in proportion to its words, over at least theirs' length
      const counts = scriptLines.map((l) => Math.max(1, String(l.says).split(/\s+/).filter(Boolean).length));
      const total = counts.reduce((a, b) => a + b, 0);
      secs = r2(clamp(Math.max(bd?.source?.secs ?? 0, total / 2.6), 6, 90));
      let t = 0;
      lines = scriptLines.map((l, k) => { const d = (counts[k] / total) * secs; const o = { ...l, start: r2(t), end: r2(t + d) }; t += d; return o; });
    }
    step("words", { status: "done", detail: v ? `${heard.length} words, ${secs.toFixed(1)} s` : `no voice, like theirs · ${secs.toFixed(1)} s` });

    step("write", "running");
    const look = savedLook(uid);
    const { text, model } = await askCode(WRITER, `${brief({ m, bd, look, route, secs, lines, heard, voiceless: !v })}\n\n${planRules(route, secs, !v)}\n\n${CONTRACT}`);
    const { json, code: code0 } = blocks(text);
    if (!json || !code0) throw new Error("Claude Code's answer had no plan or no code. Try again.");
    let plan;
    try { plan = extractJson(json); } catch { throw new Error("Claude Code's plan wasn't readable. Try again."); }
    const said = (f) => heard.filter((w) => w.s >= f.start - 0.02 && w.s < f.end - 0.02).map((w) => w.w).join(" ");
    const frames = framesOf(plan, secs, allowedNumbers(m)).map((f) => ({ ...f, says: str(said(f) || f.onScreen, 200) }));
    if (!frames.length) throw new Error("Claude Code planned no frames. Try again.");
    step("write", { status: "done", detail: `${frames.length} frames · ${model.replace(/^claude-/, "").replace(/-\d{8}$/, "")}` });

    const board = {
      v: 2, engine: "code", at: new Date().toISOString(), route, fps: 30, w: 1080, h: 1920, secs, model,
      theirs: bd?.stats ? { moments: bd.stats.moments, shots: bd.stats.shots, avgShot: bd.stats.avgShot, secs: bd.source?.secs ?? null } : null,
      direction: str(plan.summary, 600), look: null, cast: [], captions: null,
      audio: { voice: v ? { key: "voice", source: v.source, file: v.key } : null, music: m.music?.file ? { key: "music", gain: m.music.gain ?? 0.12 } : null },
      words: heard, frames, lines: lines.map((l) => ({ i: l.i, beat: l.beat, label: l.label, says: l.says, start: l.start, end: l.end })),
    };
    step("stills", "running");
    let { stills, code } = await settle(uid, id, m, board, code0, (d) => step("stills", { detail: d }));
    step("stills", { status: "done", detail: `${stills.length} stills` });

    step("review", "running");
    let skipped = null;
    const better = await review(uid, id, m, board, code, stills, (d) => step("review", { detail: d })).catch((e) => { skipped = e; return null; });
    if (better && better !== code) {
      const before = { ...board };
      try { ({ stills, code } = await settle(uid, id, m, board, better, (d) => step("review", { detail: d }))); }
      catch { Object.assign(board, before); (await made()).writeMade(uid, id, code); }
    }
    step("review", { status: "done", detail: skipped ? `skipped: ${str(skipped.message, 100)}` : better ? "polished" : "looked right" });

    board.stills = stills;
    const prev = savedMake(uid, id);
    saveMake(uid, id, { board, boards: [...(prev?.boards ?? []), ...(prev?.board ? [{ at: prev.board.at, sig: prev.board.sig, frames: prev.board.frames?.length ?? 0 }] : [])].slice(-10), make: { ...(prev?.make ?? {}), route } });
    return { frames: frames.length };
  });
}
export const boardState = (uid, id) => ({ job: view(jobFor(`board:${uid}:${id}`)) });
const readMadeCode = async (uid, id) => (await made()).readMade(uid, id);

// ---- 3 · stills and the whole video ------------------------------------------------------------
const boardDir = (uid, id, sig) => { const d = `${mediaDir(uid)}/board/${safe(id)}/${sig}`; ensureDir(d); return d; };
export function stillFile(uid, id, sig, name) {
  if (!/^[a-f0-9]{10}$/.test(sig) || !/^[\w.-]+\.(png|jpe?g)$/.test(name)) return null;
  const f = `${mediaDir(uid)}/board/${safe(id)}/${sig}/${name}`;
  return existsSync(f) ? f : null;
}

export function startRender(uid, id) {
  const m0 = savedMake(uid, id);
  if (!m0?.board?.frames?.length) throw err("Make the storyboard first.");
  if (m0.board.engine !== "code") throw err("This storyboard was drawn the old way. Draw it again: your Claude Code writes it now.");
  if (m0.board.frames.some((f) => f.needs === "you") && !m0.you?.file) throw err("Record yourself first: some frames show you.");
  return startJob(`render:${uid}:${id}`, [["assets", "Gather the voice, music, screens and fonts"], ["render", "Draw every frame"], ["save", "Save the video"]], async ({ step, job }) => {
    const m = savedMake(uid, id);
    const board = m.board;
    step("assets", "running");
    const input = inputOf(uid, m, board);
    const a = input.assets;
    const waiting = board.frames.filter((f) => f.needs === "ai" && !a.clips[f.props?.src]).length;
    step("assets", { status: "done", detail: [a.voice ? "voice" : "no voice", a.music && "music", `${a.screens.length} screens`, `${a.fonts.length} font files`, Object.keys(a.clips).length ? `${Object.keys(a.clips).length} clips` : null, waiting ? `${waiting} AI shot${waiting === 1 ? "" : "s"} drawn in code for now` : null].filter(Boolean).join(" · ") });
    step("render", "running");
    const name = `${safe(id)}-video-${Date.now()}.mp4`;
    const t0 = Date.now();
    const { madeVideo } = await made();
    const r = await madeVideo(uid, id, input, { out: abs(uid, name), onProgress: (p) => { job.progress = Math.round(p * 1000) / 1000; step("render", { detail: `${Math.round(p * 100)}%` }); } });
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

// ---- 4 · ask for a change: Claude Code edits its own code ----------------------------------------
export function startChange(uid, id, text) {
  const ask = str(text, 600);
  if (!ask) throw err("Say what should change.");
  const m0 = savedMake(uid, id);
  if (!m0?.board) throw err("Make the storyboard first.");
  if (m0.board.engine !== "code") throw err("This storyboard was drawn the old way. Draw it again first.");
  return startJob(`change:${uid}:${id}`, [["edit", "Your Claude Code edits the video's code"], ["stills", "Check it and draw every frame"], ["render", "Render the video again"]], async ({ step }) => {
    const m = savedMake(uid, id);
    const b = m.board;
    const code0 = await readMadeCode(uid, id);
    if (!code0) throw new Error("The video's code is missing. Draw the storyboard again.");
    step("edit", "running");
    const { text: answer } = await askCode(WRITER, `${CONTRACT}\n\nThe video (${b.secs} s). Its plan (frames numbered from 1 for the person, i from 0):\n${b.frames.map((f) => JSON.stringify({ i: f.i, start: f.start, end: f.end, beat: f.beat, what: f.what, onScreen: f.onScreen, needs: f.needs })).join("\n")}\n\nThe code:\n\`\`\`tsx\n${code0}\n\`\`\`\n\nThe person asks: "${ask}"\nChange only what they ask for. Answer with \`\`\`json {"reply": "one or two plain sentences on what you changed (or why you can't)", "frames": null, or the whole new plan if frames change} and then the whole new file in one \`\`\`tsx block.`);
    const { json, code } = blocks(answer);
    if (!code) throw new Error("Claude Code returned no code. Try again.");
    let a = {};
    try { a = json ? extractJson(json) : {}; } catch {}
    const frames = Array.isArray(a.frames) && a.frames.length ? framesOf({ frames: a.frames }, b.secs, allowedNumbers(m)).map((f) => ({ ...f, says: str(f.onScreen, 200) })) : b.frames;
    const next = { ...b, frames, at: new Date().toISOString() };
    step("edit", { status: "done", detail: str(a.reply, 120) || "edited" });
    step("stills", "running");
    next.stills = (await settle(uid, id, m, next, code, (d) => step("stills", { detail: d }))).stills;
    step("stills", "done");
    const changes = [...(m.changes ?? []), { ask, reply: str(a.reply, 400) || "Done.", at: new Date().toISOString(), sig: next.sig, changed: frames === b.frames ? 0 : frames.length }];
    saveMake(uid, id, { board: next, changes, pendingAsk: ask, boards: [...(m.boards ?? []), { at: b.at, sig: b.sig, frames: b.frames.length }].slice(-10) });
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
/** How this make is made: the person's own pick (saved with a time), else what theirs needs. A pick
 *  from before 25 Dec of a route that no longer exists (AI scenes, drawn + AI shots) is Claude Code. */
export function routeOf(m, bd) {
  const chosen = m?.make?.at ? (ROUTES.includes(m.make.route) ? m.make.route : "graphics") : null;
  return chosen ?? measuredRoute(bd) ?? (bd?.grammar?.needsPerson ? "film" : "graphics");
}
/** From what was measured in theirs: a real person talking for any real part of it (a tenth or more)
 *  means a human is needed, so the person films that part; anything else is Claude Code + Remotion. */
export function measuredRoute(bd) {
  const kinds = bd?.grammar?.kinds;
  if (!Array.isArray(kinds) || !kinds.length) return null;
  const person = kinds.filter((k) => k.kind === "person talking").reduce((a, k) => a + (+k.share || 0), 0);
  return person >= 0.1 ? "film" : "graphics";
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

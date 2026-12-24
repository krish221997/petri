// How a video someone liked is built, moment by moment, so the new one can match it without copying.
// All on this Mac except the looking, which is their own Claude Code with every tool off:
//   1 file     the reel's file, copied once into Petri's private data folder (or their uploaded file)
//   2 cuts     every cut and every smaller change (a number moving, words popping in), from ffmpeg's
//              scene scores, plus a look every ~2 s inside long holds
//   3 words    every spoken word with its time, from whisper on this Mac (lib/words.mjs)
//   4 look     numbered contact sheets of the moments; Claude says what each one shows
//   5 learn    Claude turns the moments into the rules a new video follows to feel the same: pace,
//              density, layout, kinds of pictures. Never their words, never their characters.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { DATA } from "../lib/env.mjs";
import { ensureDir, readJson, safe, writeJson } from "../lib/files.mjs";
import { aiReady, askJson, askVision } from "../lib/ai.mjs";
import { jobFor, startJob, view } from "../lib/jobs.mjs";
import { wordsOf } from "../lib/words.mjs";
import { reelOf } from "./watch.mjs";

const MEDIA = `${DATA}media/`;
const fileFor = (uid, id) => `${DATA}breakdowns/${safe(uid)}/${safe(id)}.json`;
const bdRoot = (uid) => `${MEDIA}${safe(uid)}/bd/`;
const refsDir = (uid) => `${MEDIA}${safe(uid)}/refs/`;
const r2 = (x) => Math.round(x * 100) / 100;
const r1 = (x) => Math.round(x * 10) / 10;

/** How big a change has to be: a cut is a new picture; a change is something moving on the same one. */
const MERGE = 0.35;
const FILL = 2.0;
const CAP = 180;
const KINDS = ["drawn character", "person talking", "text card", "number", "chart", "app screen", "footage", "AI footage", "screen recording", "other"];
const MOTIONS = ["pop", "slide", "zoom", "count", "cut", "still", "other"];

export const savedBreakdown = (uid, id) => readJson(fileFor(uid, id), null);

/** A thumb or sheet under the person's breakdown folder, or null for anything else. */
export function bdFile(uid, name) {
  const root = path.resolve(bdRoot(uid));
  const f = path.resolve(root, String(name ?? ""));
  if (!f.startsWith(root + path.sep) || !/\.jpg$/i.test(f) || !existsSync(f)) return null;
  return f;
}

/** Run a program; resolve with what it printed (stdout, or stderr when asked), reject when it fails. */
function run(bin, args, { timeoutMs = 300_000, out = "stdout" } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"] });
    const chunks = [];
    let se = "";
    const t = setTimeout(() => p.kill("SIGKILL"), timeoutMs);
    p.stdout.on("data", (d) => { chunks.push(d); });
    p.stderr.on("data", (d) => { se += d; if (se.length > 4_000_000) se = se.slice(-2_000_000); });
    p.on("error", (e) => { clearTimeout(t); reject(e); });
    p.on("close", (c) => { clearTimeout(t); c === 0 ? resolve(out === "stderr" ? se : out === "buffer" ? Buffer.concat(chunks) : Buffer.concat(chunks).toString("utf8")) : reject(new Error(`${path.basename(bin)}: ${se.trim().split("\n").pop() ?? c}`)); });
  });
}
/** Run many small jobs, a few at a time. */
async function pool(items, n, fn) {
  const out = new Array(items.length);
  let k = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (k < items.length) { const i = k++; out[i] = await fn(items[i], i); } }));
  return out;
}

async function probe(file) {
  const j = JSON.parse(await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate:format=duration", "-of", "json", file]));
  const s = j.streams?.[0] ?? {};
  const [a, b] = String(s.r_frame_rate ?? "30/1").split("/").map(Number);
  return { secs: r2(+j.format?.duration || 0), w: s.width ?? null, h: s.height ?? null, fps: b ? r2(a / b) : 30 };
}

// ---- 1 the file ------------------------------------------------------------------------------------
async function sourceFile(uid, host, id, given) {
  if (given) {
    const f = path.resolve(given);
    if (!f.startsWith(path.resolve(MEDIA)) || !existsSync(f)) throw new Error("That file isn't in Petri's folder.");
    return f;
  }
  const v = reelOf(uid, host, id);
  if (!v) throw new Error("This video is not in your space.");
  if (v.platform === "youtube" || !v.video) throw new Error(v.platform === "youtube" ? "Petri can't read every frame of a YouTube video yet. Upload the file to break it down." : "This app doesn't share the video's file. Upload the file to break it down.");
  ensureDir(refsDir(uid));
  const f = `${refsDir(uid)}${safe(id)}.mp4`;
  if (existsSync(f) && statSync(f).size > 10_000) return f;
  const tmp = `${f}.part.mp4`;
  try {
    await run("ffmpeg", ["-loglevel", "error", "-y", "-i", v.video, "-c", "copy", "-movflags", "+faststart", tmp], { timeoutMs: 240_000 });
  } catch (e) {
    rmSync(tmp, { force: true });
    throw new Error(/403|404|expired|Forbidden|Not Found/i.test(e.message) ? "The video's link has run out. Search again to refresh it, or upload the file." : `Couldn't get the video: ${e.message.slice(0, 120)}`);
  }
  renameSync(tmp, f);
  return f;
}

// ---- 2 cuts and changes --------------------------------------------------------------------------
// Many short videos never cut: one fixed stage where icons, numbers and cards pop in while captions
// tick along. A whole-frame score can't see that, so Petri looks at the frame as a grid of blocks,
// ten times a second, and notes which blocks changed. A burst of changed blocks is a moment; every
// block changing at once is a cut. The band where spoken words pop in all the time (the captions)
// is counted on its own, so captions don't drown out the pictures.
const GW = 72, GH = 128, GX = 6, GY = 16;
const LIT = 8;
const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

/** For every tenth of a second: how much changed, and how many blocks changed in each band of rows. */
export async function activity(file) {
  const buf = await run("ffmpeg", ["-loglevel", "error", "-i", file, "-an", "-vf", `fps=10,scale=${GW}:${GH},format=gray`, "-f", "rawvideo", "-"], { out: "buffer", timeoutMs: 300_000 });
  const size = GW * GH, bw = GW / GX, bh = GH / GY;
  const frames = Math.floor(buf.length / size);
  const out = [];
  for (let f = 1; f < frames; f++) {
    const a = f * size, b = (f - 1) * size;
    const blocks = new Float64Array(GX * GY);
    let tot = 0;
    for (let y = 0; y < GH; y++) {
      const row = Math.floor(y / bh) * GX;
      for (let x = 0; x < GW; x++) { const d = Math.abs(buf[a + y * GW + x] - buf[b + y * GW + x]); tot += d; blocks[row + Math.floor(x / bw)] += d; }
    }
    const lb = new Array(GY).fill(0);
    let n = 0;
    for (let k = 0; k < GX * GY; k++) if (blocks[k] / (bw * bh) > LIT) { lb[Math.floor(k / GX)]++; n++; }
    out.push({ t: f / 10, mean: tot / size, n, lb });
  }
  return out;
}

/** The rows in the lower part of the frame that change far more often than the rest: where captions appear. */
function captionRows(samples) {
  const counts = Array.from({ length: GY }, (_, r) => samples.filter((s) => s.lb[r]).length);
  const low = Math.floor(GY * 0.5);
  const best = counts.map((c, r) => ({ r, c })).filter((x) => x.r >= low).sort((a, b) => b.c - a.c)[0];
  const rest = median(counts.filter((_, r) => r !== best?.r));
  if (!best || best.c < Math.max(40, rest * 1.25)) return [];
  return counts.map((c, r) => (r >= low && c >= best.c * 0.6 ? r : -1)).filter((r) => r >= 0);
}
const third = (r) => (r < GY / 3 ? "top" : r < (GY * 2) / 3 ? "middle" : "bottom");

/** Activity → moments. Each burst of change on the picture is a moment; captions are counted apart. */
export function momentsFrom(samples, secs) {
  const capRows = captionRows(samples);
  const pic = samples.map((s) => s.lb.reduce((a, c, r) => a + (capRows.includes(r) ? 0 : c), 0));
  const cap = samples.map((s) => capRows.reduce((a, r) => a + s.lb[r], 0));
  const events = [{ k: -1, t: 0, cut: true }];
  for (let k = 0; k < samples.length; k++) {
    const s = samples[k];
    const cut = s.mean > 22 && s.n >= GX * GY * 0.55;
    const base = median(pic.slice(Math.max(0, k - 20), k));
    const T = Math.max(LIT, base * 1.6 + 2);
    const rising = pic[k] >= T && (k === 0 || pic[k - 1] < T);
    if (cut || rising) events.push({ k, t: s.t, cut });
  }
  // merge bursts that start close together; a cut anywhere in the burst makes it a cut
  const real = [];
  for (const e of events) {
    const last = real.at(-1);
    if (last && e.t - last.t <= MERGE) { last.cut ||= e.cut; continue; }
    real.push({ ...e });
  }
  // where each burst happened, and a moment a little later when it has settled (for its picture)
  for (const [j, m] of real.entries()) {
    const stop = real[j + 1]?.k ?? samples.length;
    const rows = new Set();
    let settle = null;
    for (let k = Math.max(0, m.k); k < stop; k++) {
      if (k - m.k <= 6) samples[k].lb.forEach((c, r) => { if (c && !capRows.includes(r)) rows.add(r); });
      if (settle === null && k > m.k + 1 && pic[k] < 3 && (pic[k + 1] ?? 0) < 3) settle = samples[k].t;
    }
    m.area = [...new Set([...rows].map(third))];
    m.look = settle;
  }
  let longestHold = 0;
  real.forEach((m, i) => { longestHold = Math.max(longestHold, (real[i + 1]?.t ?? secs) - m.t); });
  const all = [];
  real.forEach((m, i) => {
    all.push({ ...m, fill: false });
    const next = real[i + 1]?.t ?? secs;
    for (let at = m.t + FILL; next - at > 0.8; at += FILL) all.push({ t: at, cut: false, fill: true, area: [], look: null });
  });
  const moments = all.slice(0, CAP).map((m, i, a) => {
    const end = a[i + 1]?.t ?? secs;
    const look = m.look && m.look < end - 0.05 ? m.look : m.t + Math.min(0.6, Math.max(0.05, (end - m.t) / 2));
    return { i, t: r2(m.t), end: r2(end), cut: !!m.cut, fill: m.fill, area: m.area, look: r2(look) };
  });
  // caption changes: each time new words pop into the caption rows
  let captions = 0, lastCap = -1;
  cap.forEach((c, k) => { if (c > 0 && (k === 0 || cap[k - 1] === 0) && samples[k].t - lastCap > 0.25) { captions++; lastCap = samples[k].t; } });
  return { moments, longestHold: r1(longestHold), captions, captionRows: capRows.length ? [r2(capRows[0] / GY), r2((capRows.at(-1) + 1) / GY)] : null };
}

async function thumbs(file, uid, id, moments) {
  const dir = `${bdRoot(uid)}${safe(id)}/`;
  rmSync(dir, { recursive: true, force: true });
  ensureDir(dir);
  await pool(moments, 6, async (m) => {
    const at = m.look ?? m.t + Math.min(0.25, Math.max(0.04, (m.end - m.t) / 2));
    const name = `m${String(m.i).padStart(3, "0")}.jpg`;
    await run("ffmpeg", ["-loglevel", "error", "-y", "-ss", String(at), "-i", file, "-frames:v", "1", "-vf", "scale=270:-2", "-q:v", "4", `${dir}${name}`], { timeoutMs: 30_000 }).catch(() => null);
    m.thumb = existsSync(`${dir}${name}`) ? `${safe(id)}/${name}` : null;
  });
  return dir;
}

/** The colours that cover the most of the video, read from the thumbs (no AI). */
async function paletteOf(dir) {
  const buf = await run("ffmpeg", ["-loglevel", "error", "-i", `${dir}m%03d.jpg`, "-vf", "scale=24:42", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { timeoutMs: 60_000, out: "buffer" }).catch(() => Buffer.alloc(0));
  if (!buf.length) return [];
  const bins = new Map();
  for (let p = 0; p + 2 < buf.length; p += 3) {
    const k = ((buf[p] >> 4) << 8) | ((buf[p + 1] >> 4) << 4) | (buf[p + 2] >> 4);
    const b = bins.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
    b.n++; b.r += buf[p]; b.g += buf[p + 1]; b.b += buf[p + 2];
    bins.set(k, b);
  }
  const ranked = [...bins.values()].sort((a, b) => b.n - a.n).map((b) => [b.r / b.n, b.g / b.n, b.b / b.n]);
  const picked = [];
  for (const c of ranked) {
    if (picked.length >= 6) break;
    if (picked.every((q) => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) > 48)) picked.push(c);
  }
  return picked.map((c) => "#" + c.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("").toUpperCase());
}

// ---- 4 look -------------------------------------------------------------------------------------------
/**
 * A tile's number drawn as seven-segment digits from plain boxes (this Mac's ffmpeg has no text
 * drawing), white on a black tab in the tile's top left corner.
 */
const SEGS = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
export function numberTab(n) {
  const digits = String(n).split("");
  const w = 16, h = 28, th = 4, gap = 6, pad = 7;
  const boxes = [`drawbox=x=4:y=4:w=${pad * 2 + digits.length * w + (digits.length - 1) * gap}:h=${h + pad * 2}:color=black@0.85:t=fill`];
  digits.forEach((d, k) => {
    const x = 4 + pad + k * (w + gap), y = 4 + pad;
    const seg = { a: [x, y, w, th], b: [x + w - th, y, th, h / 2], c: [x + w - th, y + h / 2, th, h / 2], d: [x, y + h - th, w, th], e: [x, y + h / 2, th, h / 2], f: [x, y, th, h / 2], g: [x, y + h / 2 - th / 2, w, th] };
    for (const c of SEGS[d]) { const [bx, by, bw, bh] = seg[c]; boxes.push(`drawbox=x=${bx}:y=${by}:w=${bw}:h=${bh}:color=white:t=fill`); }
  });
  return boxes.join(",");
}
/** One numbered contact sheet (5 across, 4 down) per twenty moments. */
async function sheets(dir, moments) {
  const groups = [];
  for (let k = 0; k < moments.length; k += 20) groups.push(moments.slice(k, k + 20));
  const tmp = mkdtempSync(path.join(os.tmpdir(), "petri-bd-"));
  try {
    return await pool(groups, 2, async (g, gi) => {
      const sub = `${tmp}/${gi}/`;
      ensureDir(sub);
      await pool(g, 6, async (m, k) => {
        const src = m.thumb ? `${dir}${path.basename(m.thumb)}` : null;
        const label = numberTab(m.i);
        const fit = "scale=216:384:force_original_aspect_ratio=decrease,pad=216:384:(ow-iw)/2:(oh-ih)/2:color=0x808080";
        const args = src && existsSync(src) ? ["-i", src] : ["-f", "lavfi", "-i", "color=c=gray:s=216x384"];
        await run("ffmpeg", ["-loglevel", "error", "-y", ...args, "-frames:v", "1", "-vf", `${fit},${label}`, "-q:v", "3", `${sub}t${String(k).padStart(3, "0")}.jpg`], { timeoutMs: 30_000 });
      });
      const sheet = `${dir}sheet-${gi}.jpg`;
      await run("ffmpeg", ["-loglevel", "error", "-y", "-framerate", "1", "-i", `${sub}t%03d.jpg`, "-vf", "tile=5x4:padding=4:color=white", "-frames:v", "1", "-q:v", "3", sheet], { timeoutMs: 30_000 });
      return { sheet, moments: g };
    });
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

const LOOK_SYSTEM = "You study frames from one short vertical video so a designer can learn how it is built. Each tile is numbered in its top left corner (white digits on a black tab); tiles are in time order, left to right, top to bottom. Describe only what is visible, in plain words. Answer with JSON only.";
async function lookAt(sheet, group) {
  const lines = group.map((m) => `${m.i}: ${m.t.toFixed(1)}-${m.end.toFixed(1)} s, ${m.cut ? "whole frame changed (cut)" : m.fill ? "nothing new, a later look" : `something changed${m.area?.length ? ` (${m.area.join(" and ")} of the frame)` : ""}`}; said: "${(m.says || "").slice(0, 160)}"`).join("\n");
  const text = `Moments on this sheet, with what is said during each:\n${lines}\n\nFor every numbered tile return one entry. Compare each tile with the one before it to judge motion.\nReturn {"moments": [{"i": number, "what": "one plain line, at most 14 words: what the viewer sees", "kind": one of ${JSON.stringify(KINDS)}, "text": "the words on screen, short, empty if none (leave out burned-in subtitles of the speech)", "subtitles": true or false (spoken words shown as captions), "motion": one of ${JSON.stringify(MOTIONS)}, "people": true when a real human is on screen}]}`;
  const b64 = readFileSync(sheet).toString("base64");
  let last;
  for (let k = 0; k < 2; k++) {
    try { return (await askVision(LOOK_SYSTEM, [b64], text, "sonnet"))?.moments ?? []; } catch (e) { last = e; }
  }
  throw last;
}

/** The visual language, from two sheets: captions, type, drawing style, colour, layout. One call. */
const STYLE_SYSTEM = "You describe the visual language of a short vertical video from frames, so a designer can make a different video that feels as polished, without copying it. Generic terms only: never names of people, brands or characters. Answer with JSON only.";
async function styleOf(sheetFiles) {
  const imgs = sheetFiles.map((f) => readFileSync(f).toString("base64"));
  const text = `These are numbered frames from one video, in time order.\nReturn {"captions": "how the spoken words appear: box or no box, colours, weight, which word is emphasised and how, position, how many words at a time", "type": "the kinds of fonts (serif, sans, rounded, mono), weights and sizes, and what each is used for (titles, numbers, labels)", "art": "illustration style: line weight, fills, shading, proportions, how detailed", "color": "how colour is used: ground, ink, accents, colour meaning (gain, loss, highlight)", "layout": "the zones of the frame and what lives in each", "motion": "how things seem to arrive and leave, as far as frames show", "numbers": "how money and figures are shown"}`;
  return askVision(STYLE_SYSTEM, imgs, text, "sonnet");
}

// ---- 5 learn -----------------------------------------------------------------------------------------
const LEARN_SYSTEM = "You are a video editor who studies a short video that went viral so a new one, for a different product, can be built the same way without copying it. You see every moment of it, measured. Write rules about structure, pacing, density, layout, motion, captions and the kinds of pictures. Never repeat its exact words, names, jokes or characters in the rules. Plain words, no emojis. Answer with JSON only.";
async function learn(meta, moments, words, stats, shares, palette, style) {
  const said = words.map((w) => w.w).join(" ");
  const rows = moments.map((m) => `${m.i} ${m.t.toFixed(1)}-${m.end.toFixed(1)} ${m.cut ? "CUT" : m.fill ? "hold" : `new${m.area?.length ? `:${m.area.join("+")}` : ""}`} | ${m.kind} | ${m.motion} | ${m.what}${m.text ? ` | on screen: ${m.text.slice(0, 60)}` : ""}${m.subtitles ? " | subtitles" : ""}`).join("\n");
  const user = `Video: ${meta.secs} s, ${meta.w}x${meta.h}.\nMeasured: ${stats.shots} changes on screen (a new picture, or something new popping onto the same picture) = one every ${stats.avgShot} s, ${stats.changesPer10s} per 10 s; ${stats.hardCuts} hard cuts (whole frame changes); longest stretch with nothing new ${stats.longestHold} s; captions: new words pop in ${stats.captionChanges} times (every ${stats.captionEvery ?? "?"} s)${stats.captionBand ? ` in a band ${Math.round(stats.captionBand[0] * 100)}-${Math.round(stats.captionBand[1] * 100)}% down the frame` : ""}.\nShare of time by kind of picture: ${shares.map((s) => `${s.kind} ${Math.round(s.share * 100)}%`).join(", ")}.\nMain colours measured from the frames: ${palette.join(", ")}.${style ? `\nIts look, from the frames: ${Object.entries(style).map(([k, v]) => `${k}: ${v}`).join("; ")}` : ""}\n\nEvery moment (index, seconds, cut/change/hold, kind, motion, what is seen):\n${rows}\n\nEverything said, in order:\n${said.slice(0, 9000)}\n\nReturn {"summary": "one paragraph: how this video is built, so someone who never saw it could picture it", "rules": ["8 to 12 rules a new video must follow to feel the same: pace with the measured numbers (how often something new appears, how long anything holds), what is on screen and how it moves, how numbers and lists are shown, captions, layout, colour use, the hook's first seconds, the ending. Never its words or characters."], "recurring": [{"name": "an element that keeps coming back, described generically", "share": 0-1 of moments it appears in}], "captions": "how spoken words appear on screen", "music": "what plays under the voice, as far as the frames and speech suggest; say unknown if you can't tell", "beats": [{"label": "Hook | Setup | Proof | Payoff | Ask or similar", "start": seconds, "end": seconds, "moments": number, "note": "how this beat is shown and paced"}], "kind": "graphics | person | story | mixed", "needsPerson": true only when a real person on camera is essential, "route": "graphics (all drawn, Remotion can make it) | film (the person films themselves) | story (a character in scenes, needs AI shots) | avatar (a talking presenter)", "why": "one sentence: why that route"}`;
  return askJson(LEARN_SYSTEM, user, "sonnet");
}

// ---- the job ---------------------------------------------------------------------------------------
async function build(uid, host, id, { file: given } = {}, step) {
  const t0 = Date.now();
  const took = {};
  const mark = (k, t) => { took[k] = r1((Date.now() - t) / 1000); };

  step("file", "running");
  let t = Date.now();
  const file = await sourceFile(uid, host, id, given);
  const meta = await probe(file);
  if (!meta.secs) throw new Error("That file has no video in it.");
  mark("file", t);
  step("file", { status: "done", detail: `${Math.floor(meta.secs / 60)}:${String(Math.round(meta.secs % 60)).padStart(2, "0")} long, ${meta.w}x${meta.h}` });

  step("cuts", "running");
  t = Date.now();
  const samples = await activity(file);
  const { moments, longestHold, captions, captionRows: capBand } = momentsFrom(samples, meta.secs);
  const dir = await thumbs(file, uid, id, moments);
  const palette = await paletteOf(dir);
  // "shots" = every new picture or new thing on the picture (what the eye gets every so often);
  // hard cuts (the whole frame changing) are counted apart, since many videos never cut at all
  const shots = moments.filter((m) => !m.fill).length;
  const hardCuts = moments.filter((m) => m.cut).length;
  const stats = {
    moments: moments.length, shots, avgShot: r1(meta.secs / Math.max(1, shots)), changesPer10s: r1((shots / meta.secs) * 10),
    hardCuts, cutsPer10s: r1((hardCuts / meta.secs) * 10), longestHold,
    captionChanges: captions, captionEvery: captions ? r1(meta.secs / captions) : null, captionBand: capBand,
  };
  mark("cuts", t);
  step("cuts", { status: "done", n: moments.length, detail: `${shots} changes on screen (a new one every ${stats.avgShot} s), ${hardCuts} hard cuts` });

  step("words", "running");
  t = Date.now();
  let words = [];
  try { words = await wordsOf(file); } catch (e) { step("words", { detail: e.message }); }
  for (const m of moments) m.says = words.filter((w) => w.s >= m.t - 0.05 && w.s < m.end - 0.05).map((w) => w.w).join(" ");
  mark("words", t);
  step("words", words.length ? { status: "done", n: words.length, detail: `${words.length} words` } : { status: "done", detail: "No speech found" });

  if (!aiReady()) throw new Error("Claude Code isn't installed on this computer, so Petri can't look at the moments.");
  step("look", "running");
  t = Date.now();
  const sh = await sheets(dir, moments);
  let calls = 0, seen = 0;
  // a second run over the same file and the same moments keeps what was already seen
  const kept = savedBreakdown(uid, id);
  const same = kept?.source?.file === path.relative(MEDIA + safe(uid) + "/", file) && kept.moments?.length === moments.length && kept.moments.every((k, j) => k.t === moments[j].t && k.what);
  if (same) {
    kept.moments.forEach((k, j) => Object.assign(moments[j], { what: k.what, kind: k.kind, text: k.text, subtitles: k.subtitles, motion: k.motion, people: k.people }));
    seen = moments.length;
    step("look", { detail: "Kept what was seen last time: the moments haven't changed" });
  } else {
    await pool(sh, 2, async ({ sheet, moments: g }) => {
      const got = await lookAt(sheet, g).catch(() => []);
      calls++;
      for (const x of got) {
        const m = moments[Number(x?.i)];
        if (!m || !g.includes(m)) continue;
        m.what = String(x.what ?? "").slice(0, 140);
        m.kind = KINDS.includes(x.kind) ? x.kind : "other";
        m.text = String(x.text ?? "").slice(0, 120);
        m.subtitles = !!x.subtitles;
        m.motion = MOTIONS.includes(x.motion) ? x.motion : m.cut ? "cut" : "other";
        m.people = !!x.people;
        seen++;
      }
      step("look", { detail: `${seen} of ${moments.length} moments looked at` });
    });
  }
  let style = same && kept.grammar?.style ? kept.grammar.style : null;
  if (!style && sh.length) {
    try { style = await styleOf([sh[0].sheet, sh[Math.floor(sh.length / 2)].sheet].filter((f, j, a) => a.indexOf(f) === j)); calls++; } catch { style = null; }
  }
  for (const m of moments) {
    m.what ??= ""; m.kind ??= "other"; m.text ??= ""; m.motion ??= m.cut ? "cut" : "still"; m.people ??= false; m.subtitles ??= false;
  }
  mark("look", t);
  step("look", { status: seen ? "done" : "failed", n: seen, detail: `${seen} of ${moments.length} moments looked at` });

  step("learn", "running");
  t = Date.now();
  const byKind = new Map();
  for (const m of moments) byKind.set(m.kind, (byKind.get(m.kind) ?? 0) + (m.end - m.t));
  const shares = [...byKind.entries()].map(([kind, s]) => ({ kind, share: r2(s / meta.secs) })).sort((a, b) => b.share - a.share);
  let g = {};
  try { g = await learn(meta, moments, words, stats, shares, palette, style); calls++; } catch (e) { step("learn", { detail: e.message }); }
  const grammar = {
    summary: String(g.summary ?? ""),
    rules: (g.rules ?? []).map(String).slice(0, 14),
    recurring: (g.recurring ?? []).filter((x) => x?.name).map((x) => ({ name: String(x.name), share: r2(Math.max(0, Math.min(1, +x.share || 0))) })),
    captions: String(g.captions || style?.captions || ""),
    style: style ? Object.fromEntries(Object.entries(style).map(([k, v]) => [k, String(v ?? "").slice(0, 1200)])) : null,
    palette,
    music: String(g.music ?? "unknown"),
    beats: (g.beats ?? []).filter((b) => b?.label && Number.isFinite(+b.start)).map((b) => ({ label: String(b.label), start: r1(+b.start), end: r1(+b.end), moments: moments.filter((m) => m.t >= +b.start && m.t < +b.end).length, note: String(b.note ?? "") })),
    kinds: shares,
    kind: ["graphics", "person", "story", "mixed"].includes(g.kind) ? g.kind : "mixed",
    needsPerson: !!g.needsPerson,
    route: ["graphics", "film", "story", "avatar"].includes(g.route) ? g.route : "graphics",
    why: String(g.why ?? ""),
  };
  mark("learn", t);
  step("learn", { status: grammar.rules.length ? "done" : "failed", n: grammar.rules.length, detail: grammar.rules.length ? `${grammar.rules.length} rules learned` : "Claude didn't answer; the moments are still here" });

  const rel = path.relative(MEDIA + safe(uid) + "/", file);
  const out = {
    id, at: new Date().toISOString(),
    source: { file: rel, secs: meta.secs, w: meta.w, h: meta.h, fps: meta.fps },
    stats, moments: moments.map(({ fill, ...m }) => ({ ...m, hold: fill })), words, grammar,
    sheets: sh.map((s) => path.relative(bdRoot(uid), s.sheet)),
    took: { ...took, total: r1((Date.now() - t0) / 1000) }, calls,
  };
  writeJson(fileFor(uid, id), out);
  return out;
}

const STEPS = [["file", "Get the video"], ["cuts", "Find every cut and change"], ["words", "Write down every word"], ["look", "Look at every moment"], ["learn", "Learn how it is built"]];
const keyOf = (uid, id) => `bd:${uid}:${id}`;

/** Break a video down; a second ask while it runs returns the same job. A saved breakdown is kept unless fresh. */
export function startBreakdown(uid, host, id, { fresh = false, file } = {}) {
  const kept = savedBreakdown(uid, id);
  if (kept && !fresh && !file) return { job: null, breakdown: kept };
  const job = startJob(keyOf(uid, id), STEPS, ({ step }) => build(uid, host, id, { file }, step));
  return { job: view(job), breakdown: kept };
}

export function breakdownState(uid, host, id) {
  const job = jobFor(keyOf(uid, id));
  return { job: job ? view(job) : null, breakdown: savedBreakdown(uid, id) };
}

/** Every breakdown thumb folder for a video, for cleaning up. */
export const bdThumbs = (uid, id) => { const d = `${bdRoot(uid)}${safe(id)}/`; return existsSync(d) ? readdirSync(d).filter((f) => /^m\d+\.jpg$/.test(f)) : []; };

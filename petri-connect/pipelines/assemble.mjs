// Put together: the voice, the AI clips, the app's real screens and the captions on one vertical
// 1080×1920 video, cut on this Mac with ffmpeg. Free: nothing here calls a paid app. Captions are
// drawn by the same Chrome the screenshots use (this ffmpeg has no text filter), one picture a line.
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { APP, DATA } from "../lib/env.mjs";
import { ensureDir, readJson, safe, writeJson } from "../lib/files.mjs";

export const MEDIA = `${DATA}media/`;
const W = 1080, H = 1920, FPS = 30;
const CAP_H = 420;

/** ffmpeg or ffprobe, its stderr kept for the reason when it fails. */
function run(bin, args, { input, timeoutMs = 300_000 } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { stdio: [input ? "pipe" : "ignore", "pipe", "pipe"] });
    const out = [];
    let err = "";
    const t = setTimeout(() => p.kill("SIGKILL"), timeoutMs);
    p.stdout.on("data", (d) => out.push(d));
    p.stderr.on("data", (d) => { err += d; if (err.length > 200_000) err = err.slice(-100_000); });
    p.on("error", (e) => { clearTimeout(t); reject(e); });
    p.on("close", (code) => { clearTimeout(t); code === 0 ? resolve({ out: Buffer.concat(out), err }) : reject(new Error(`${bin} failed: ${err.trim().split("\n").slice(-2).join(" ").slice(0, 300)}`)); });
    if (input) p.stdin.end(input);
  });
}
export async function duration(file) {
  const { out } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  return Number(String(out).trim()) || 0;
}

/** The voice's loudness as bars for the timeline, worked out once per file. */
export async function peaks(file, n = 480) {
  const cache = `${file}.peaks.json`;
  if (existsSync(cache) && statSync(cache).mtimeMs >= statSync(file).mtimeMs) return readJson(cache, null);
  const { out } = await run("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", "2000", "-f", "s16le", "-"]);
  const s = new Int16Array(out.buffer, out.byteOffset, Math.floor(out.length / 2));
  const per = Math.max(1, Math.floor(s.length / n));
  const bars = [];
  for (let i = 0; i < n && i * per < s.length; i++) {
    let m = 0;
    for (let j = i * per; j < Math.min(s.length, (i + 1) * per); j++) m = Math.max(m, Math.abs(s[j]));
    bars.push(Math.round((m / 32768) * 100) / 100);
  }
  const top = Math.max(0.05, ...bars);
  const res = { secs: Math.round((s.length / 2000) * 10) / 10, peaks: bars.map((b) => Math.round((b / top) * 100) / 100) };
  writeJson(cache, res);
  return res;
}

/** Where each line starts in a voice that reads them in order: by its share of the words, moved to the nearest pause. */
export async function lineTimes(file, texts) {
  const D = await duration(file);
  const { err } = await run("ffmpeg", ["-hide_banner", "-i", file, "-af", "silencedetect=noise=-32dB:d=0.18", "-f", "null", "-"]);
  const starts = [...err.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]);
  const ends = [...err.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
  const gaps = starts.map((s, i) => (ends[i] ? (s + ends[i]) / 2 : null)).filter((x) => x !== null && x > 0.2 && x < D - 0.2);
  const w = texts.map((t) => Math.max(1, String(t).length));
  const total = w.reduce((a, b) => a + b, 0);
  const cuts = [0];
  let acc = 0;
  for (let i = 0; i < texts.length - 1; i++) {
    acc += w[i];
    const guess = (acc / total) * D;
    const prev = cuts[cuts.length - 1];
    const room = Math.max(0.8, ((w[i] / total) * D) * 0.3);
    const near = gaps.filter((g) => g > prev + 0.4 && Math.abs(g - guess) <= room).sort((a, b) => Math.abs(a - guess) - Math.abs(b - guess))[0];
    cuts.push(Math.round((near ?? guess) * 100) / 100);
  }
  return { secs: D, times: texts.map((_, i) => ({ start: cuts[i], end: i < texts.length - 1 ? cuts[i + 1] : Math.round(D * 100) / 100 })) };
}

/** A rough voice from this Mac's own speech, free, so the whole cut can be watched before paying for a voice. */
export async function macVoice(uid, id, text) {
  const dir = `${MEDIA}${safe(uid)}`;
  ensureDir(dir);
  const sig = createHash("sha1").update(text).digest("hex").slice(0, 10);
  const mp3 = `${dir}/${safe(id)}-mac-${sig}.mp3`;
  if (existsSync(mp3)) return mp3;
  const txt = `${dir}/${safe(id)}-mac-${sig}.txt`, aiff = `${dir}/${safe(id)}-mac-${sig}.aiff`;
  writeFileSync(txt, text);
  await run("say", ["-r", "185", "-o", aiff, "-f", txt]);
  await run("ffmpeg", ["-v", "error", "-y", "-i", aiff, "-codec:a", "libmp3lame", "-q:a", "4", mp3]);
  rmSync(aiff, { force: true }); rmSync(txt, { force: true });
  return mp3;
}

/** One transparent picture per caption, drawn by Chrome. */
async function captionPictures(lines, dir) {
  const { chromium } = await import(APP + "node_modules/playwright/index.mjs");
  const b = await chromium.launch({ channel: "chrome" });
  try {
    // every caption on the same transparent canvas, so they play as one timed track
    const page = await b.newPage({ viewport: { width: W, height: CAP_H }, deviceScaleFactor: 1 });
    const files = [];
    for (const [i, text] of lines.entries()) {
      const esc = String(text ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
      await page.setContent(`<html><body style="margin:0;background:transparent;width:${W}px;height:${CAP_H}px;display:flex;align-items:center;justify-content:center">${esc ? `<div style="max-width:900px;padding:22px 34px;border-radius:28px;background:rgba(11,12,10,.78);color:#F7F7F2;font:600 54px/1.22 Inter,-apple-system,Helvetica,sans-serif;letter-spacing:-0.01em;text-align:center">${esc}</div>` : ""}</body></html>`);
      const f = `${dir}/cap-${i}.png`;
      await page.screenshot({ path: f, omitBackground: true });
      files.push(f);
    }
    return files;
  } finally { await b.close(); }
}

/** A plain dark card for a line whose AI clip isn't made yet, so the rough cut still runs end to end. */
async function placeholder(dir, label, prompt) {
  const { chromium } = await import(APP + "node_modules/playwright/index.mjs");
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
    await page.setContent(`<html><body style="margin:0;width:${W}px;height:${H}px;background:#141412;display:flex;align-items:center;justify-content:center"><div style="width:820px;border:3px dashed #3A3A36;border-radius:40px;padding:56px;color:#A8A69E;font:500 40px/1.35 Inter,-apple-system,Helvetica,sans-serif"><div style="color:#C5C5FB;font-weight:600;margin-bottom:24px">${esc(label)}</div>${esc(prompt)}</div></body></html>`);
    const f = `${dir}/placeholder-${createHash("sha1").update(label + prompt).digest("hex").slice(0, 8)}.png`;
    await page.screenshot({ path: f });
    return f;
  } finally { await b.close(); }
}

async function fetchTo(url, file) {
  if (existsSync(file) && statSync(file).size > 1000) return file;
  const r = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw new Error(`Couldn't fetch a clip back (${r.status})`);
  writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  return file;
}

/** One part of the cut, d seconds long, at w×h: a clip (held on its last frame if short) or a still (a slow push in). */
async function part(src, kind, d, out, w = W, h = H, bg = "0B0C0A") {
  const frames = Math.max(1, Math.round(d * FPS));
  // every part the same pixels and color tags: a JPEG (full range) beside a PNG would make ffmpeg rebuild
  // the filters mid-video when the parts are joined, and drop the captions it had read ahead
  const same = `,scale=out_range=tv:out_color_matrix=bt709,format=yuv420p`;
  const enc = ["-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-r", String(FPS), "-frames:v", String(frames), "-y", out];
  if (kind === "video") {
    await run("ffmpeg", ["-v", "error", "-i", src, "-vf", `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1,fps=${FPS},tpad=stop_mode=clone:stop_duration=${Math.ceil(d) + 1}${same}`, ...enc]);
  } else {
    // the screenshot whole, on the app's ground, pushing in a little
    await run("ffmpeg", ["-v", "error", "-loop", "1", "-i", src, "-vf", `scale=${w * 2}:${h * 2}:force_original_aspect_ratio=decrease,pad=${w * 2}:${h * 2}:(ow-iw)/2:(oh-ih)/2:color=${bg},zoompan=z='min(1+0.0009*on,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${w}x${h}:fps=${FPS},setsar=1${same}`, ...enc]);
  }
  return out;
}

/**
 * The whole cut. slots: [{ start, end, text, video|image|card: {label, prompt} }] in order, covering the voice.
 * half: { file, aiHalf: "top"|"bottom" } stacks the person's own clip with the AI half, their sound kept.
 */
export async function cut({ uid, id, voice, slots, captions, half, bg = "0B0C0A", step = () => {} }) {
  const dir = `${MEDIA}${safe(uid)}/cut-${safe(id)}`;
  ensureDir(dir);
  const cache = `${MEDIA}${safe(uid)}/cache`;
  ensureDir(cache);
  const ph = half ? H / 2 : H;

  step("parts", "running");
  const parts = [];
  for (const [i, s] of slots.entries()) {
    const d = Math.max(0.4, s.end - s.start);
    let src = s.image ?? null, kind = "image";
    if (s.video) { src = /^https?:/.test(s.video) ? await fetchTo(s.video, `${cache}/${createHash("sha1").update(s.video).digest("hex").slice(0, 16)}.mp4`) : s.video; kind = "video"; }
    if (!src) src = await placeholder(dir, s.card?.label ?? "AI clip, not made yet", s.card?.prompt ?? "");
    parts.push(await part(src, kind, d, `${dir}/part-${i}.mp4`, W, ph, bg));
    step("parts", { detail: `${i + 1} of ${slots.length}`, n: i + 1 });
  }
  writeFileSync(`${dir}/parts.txt`, parts.map((p) => `file '${p}'`).join("\n"));
  await run("ffmpeg", ["-v", "error", "-f", "concat", "-safe", "0", "-i", `${dir}/parts.txt`, "-c", "copy", "-y", `${dir}/visual.mp4`]);
  step("parts", { status: "done", detail: `${slots.length} parts` });

  step("captions", "running");
  const lines = captions?.length ? captions : slots;
  const caps = await captionPictures(lines.map((s) => s.text), dir);
  step("captions", { status: "done", detail: `${caps.length} captions` });

  step("mix", "running");
  const total = slots.at(-1).end;
  const inputs = ["-i", `${dir}/visual.mp4`];
  let chain = "";
  let base = "[0:v]";
  if (half) {
    inputs.push("-i", half.file);
    chain += `[1:v]scale=${W}:${ph}:force_original_aspect_ratio=increase,crop=${W}:${ph},setsar=1,fps=${FPS}[me];`;
    chain += half.aiHalf === "bottom" ? `[me][0:v]vstack=inputs=2[st];` : `[0:v][me]vstack=inputs=2[st];`;
    base = "[st]";
  } else inputs.push("-i", voice);
  // one caption track: each caption's picture held for its line, back to back from 0
  const capList = `${dir}/caps.txt`;
  writeFileSync(capList, caps.map((c, i) => `file '${c}'\nduration ${Math.max(0.05, (lines[i + 1]?.start ?? lines[i].end) - (i === 0 ? 0 : lines[i].start)).toFixed(3)}`).join("\n") + `\nfile '${caps.at(-1)}'\n`);
  const capAt = inputs.length / 2;
  inputs.push("-f", "concat", "-safe", "0", "-i", capList);
  const y = half ? `${H / 2}-h/2` : `H*0.70-h/2`;
  chain += `[${capAt}:v]fps=${FPS},format=rgba[cap];${base}[cap]overlay=x=0:y=${y}:eof_action=pass[vc];`;
  base = "[vc]";
  chain = chain.replace(/;$/, "");
  const file = `${safe(id)}-cut-${Date.now()}.mp4`;
  const out = `${MEDIA}${safe(uid)}/${file}`;
  await run("ffmpeg", ["-v", "error", ...inputs, ...(chain ? ["-filter_complex", chain, "-map", base] : ["-map", "0:v"]), "-map", "1:a", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", String(FPS), "-c:a", "aac", "-b:a", "160k", "-t", total.toFixed(2), "-movflags", "+faststart", "-y", out], { timeoutMs: 900_000 });
  step("mix", { status: "done", detail: `${Math.round(total)} s, 1080×1920` });
  if (!process.env.PETRI_KEEP_CUT) rmSync(dir, { recursive: true, force: true });
  return { file, secs: Math.round(total * 10) / 10, bytes: statSync(out).size };
}

export const readBytes = (f) => readFileSync(f);

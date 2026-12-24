// Every spoken word with its start and end, from whisper running on this Mac (free, nothing sent
// anywhere). Used for a video someone liked (to know what is said over each picture) and for the
// voice of their own video (so captions and pictures land on the spoken word).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { readJson, writeJson } from "./files.mjs";

const WHISPER = ["/opt/homebrew/bin/whisper-cli", "/usr/local/bin/whisper-cli"].find((f) => existsSync(f)) ?? "whisper-cli";
const MODEL = `${os.homedir()}/.cache/whisper/ggml-large-v3-turbo-q5_0.bin`;

/** Run a program to the end; reject with the tail of what it said when it fails. */
function run(bin, args, timeoutMs = 600_000) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    const t = setTimeout(() => p.kill("SIGKILL"), timeoutMs);
    p.stderr.on("data", (d) => { err = (err + d).slice(-2000); });
    p.on("error", (e) => { clearTimeout(t); reject(e); });
    p.on("close", (c) => { clearTimeout(t); c === 0 ? resolve() : reject(new Error(`${path.basename(bin)} stopped: ${err.trim().split("\n").pop() ?? c}`)); });
  });
}

/** Tags whisper writes for sounds, not words: [MUSIC], (applause), ♪. */
const isTag = (t) => /^\s*[[(].*[\])]\s*$/.test(t) || /^[\s♪♫*-]+$/.test(t);

/** whisper's pieces → whole words: a piece without a leading space belongs to the word before it. */
export function piecesToWords(segments) {
  const out = [];
  for (const seg of segments ?? []) {
    for (const tok of seg.tokens ?? []) {
      const text = String(tok.text ?? "");
      if (/^\[_/.test(text) || isTag(text)) continue;
      const s = (tok.offsets?.from ?? 0) / 1000;
      const e = (tok.offsets?.to ?? 0) / 1000;
      const glue = !/^\s/.test(text) && out.length && !isTag(out[out.length - 1].w);
      if (glue) { const w = out[out.length - 1]; w.w += text; w.e = Math.max(w.e, e); continue; }
      const w = text.trim();
      if (w) out.push({ w, s, e: Math.max(s, e) });
    }
  }
  return out
    .map((x) => ({ w: x.w.trim(), s: Math.round(x.s * 100) / 100, e: Math.round(x.e * 100) / 100 }))
    .filter((x) => x.w && !isTag(x.w) && /[\p{L}\p{N}$%]/u.test(x.w));
}

/**
 * The words in a sound or video file, each with its start and end in seconds. Kept beside the file
 * as <file>.words.json, so asking twice costs nothing; a newer file is read again.
 */
export async function wordsOf(file) {
  if (!existsSync(file)) throw new Error("There is no file to listen to.");
  if (!existsSync(MODEL)) throw new Error("whisper's model isn't on this Mac (~/.cache/whisper).");
  const cache = `${file}.words.json`;
  const kept = readJson(cache, null);
  if (kept?.mtime === statSync(file).mtimeMs && Array.isArray(kept.words)) return kept.words;
  const dir = mkdtempSync(path.join(os.tmpdir(), "petri-words-"));
  try {
    const wav = `${dir}/a.wav`;
    await run("ffmpeg", ["-loglevel", "error", "-y", "-i", file, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", wav]);
    await run(WHISPER, ["-m", MODEL, "-f", wav, "-l", "auto", "-ojf", "-of", `${dir}/out`, "-np"]);
    const json = JSON.parse(readFileSync(`${dir}/out.json`, "utf8"));
    const words = piecesToWords(json.transcription);
    writeJson(cache, { mtime: statSync(file).mtimeMs, at: new Date().toISOString(), words });
    return words;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

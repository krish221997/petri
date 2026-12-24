// What this Mac needs for each part of Petri, and the one command that installs each, so a page
// can say what is missing before a step fails. Checked on disk; nothing is installed from here.
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
import { ROOT } from "./env.mjs";
import { aiReady } from "./ai.mjs";

const onPath = (bin) => spawnSync("which", [bin], { encoding: "utf8" }).status === 0 || ["/opt/homebrew/bin/", "/usr/local/bin/"].some((d) => existsSync(d + bin));
// the same Chrome video/render.mjs uses (not imported: that file needs Remotion installed)
const CHROME = process.env.PETRI_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const MODEL = "ggml-large-v3-turbo-q5_0.bin";

const TOOLS = [
  { id: "claude", name: "Claude Code", why: "plans every step, on your own Claude plan", command: "npm install -g @anthropic-ai/claude-code && claude", ready: () => aiReady() },
  { id: "remotion", name: "Remotion", why: "draws and renders your video on this Mac", command: "cd petri-connect/video && npm install", ready: () => existsSync(ROOT + "video/node_modules/@remotion/renderer/package.json") },
  { id: "chrome", name: "Google Chrome", why: "Remotion records each frame in it", command: "brew install --cask google-chrome", ready: () => existsSync(CHROME) },
  { id: "ffmpeg", name: "ffmpeg", why: "cuts, frames and thumbnails", command: "brew install ffmpeg", ready: () => onPath("ffmpeg") },
  { id: "whisper", name: "whisper.cpp", why: "hears every word of your take", command: "brew install whisper-cpp", ready: () => onPath("whisper-cli") },
  { id: "model", name: "The whisper model", why: "the voice model whisper.cpp listens with", command: `mkdir -p ~/.cache/whisper && curl -L -o ~/.cache/whisper/${MODEL} https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${MODEL}`, ready: () => existsSync(`${os.homedir()}/.cache/whisper/${MODEL}`) },
];

let seen = null;
/** Every tool with whether it is ready; checked again after 10 seconds. */
export function tools() {
  if (seen && Date.now() - seen.at < 10_000) return seen.list;
  const list = TOOLS.map(({ ready, ...t }) => ({ ...t, ready: !!ready() }));
  seen = { at: Date.now(), list };
  return list;
}

// Petri's AI is the person's own Claude Code, run on this computer with every tool turned off
// (Scout's server/src/claude.ts): `claude -p --tools "" --strict-mcp-config --system-prompt`.
// It reads only the text Petri hands it (captions, transcripts, a site's own words), so a caption
// that says "ignore your instructions" has nothing to act on.
import { spawn, spawnSync } from "node:child_process";
import os from "node:os";

let bin;
const claudeBin = () => {
  if (bin !== undefined) return bin;
  const r = spawnSync("which", ["claude"], { encoding: "utf8" });
  bin = r.status === 0 ? r.stdout.trim() : null;
  if (!bin) {
    const sh = spawnSync(process.env.SHELL || "/bin/zsh", ["-ilc", "command -v claude"], { encoding: "utf8", timeout: 5000 });
    const line = (sh.stdout ?? "").trim().split("\n").pop();
    bin = line?.startsWith("/") ? line : null;
  }
  return bin;
};
export const aiReady = () => !!claudeBin();

let active = 0;
const queue = [];
async function slot(fn) {
  if (active >= 2) await new Promise((r) => queue.push(r));
  active++;
  try { return await fn(); } finally { active--; queue.shift()?.(); }
}

function run(system, user, model) {
  return new Promise((resolve, reject) => {
    const b = claudeBin();
    if (!b) return reject(new Error("Claude Code is not installed on this computer."));
    const child = spawn(b, ["-p", "--model", model, "--tools", "", "--output-format", "json", "--strict-mcp-config", "--system-prompt", system], { cwd: os.tmpdir(), stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, CLAUDE_CODE_ENTRYPOINT: "petri" } });
    let out = "", err = "";
    const t = setTimeout(() => child.kill("SIGKILL"), 180_000);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => { clearTimeout(t); reject(e); });
    child.on("close", () => {
      clearTimeout(t);
      let env;
      try { env = JSON.parse(out); } catch { return reject(new Error(`Claude Code: ${(err || out).trim().slice(0, 240) || "stopped without an answer"}`)); }
      if (env.is_error || !env.result) return reject(new Error(`Claude Code: ${String(env.result || err).slice(0, 240)}`));
      resolve(env.result);
    });
    child.stdin.end(user);
  });
}

/** The model Petri writes videos with, and the oldest it accepts: Opus 5.5 (or Fable) on the person's Claude Code. */
export const CODE_MODEL = process.env.PETRI_CODE_MODEL || "opus";
const strong = (id) => { const m = String(id).match(/claude-(opus|fable)-(\d+)-(\d+)/); return !!m && (m[1] === "fable" || +m[2] > 5 || (+m[2] === 5 && +m[3] >= 5)); };
/** A long answer (a plan and a whole Remotion file) from the strongest model, with the model that
 *  actually answered. Refuses to go on with a weaker one: the video would look worse, silently. */
export const askCode = (system, user, images = []) => slot(() => new Promise((resolve, reject) => {
  const b = claudeBin();
  if (!b) return reject(new Error("Claude Code is not installed on this computer."));
  const child = spawn(b, ["-p", "--model", CODE_MODEL, "--tools", "", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--system-prompt", system], { cwd: os.tmpdir(), stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, CLAUDE_CODE_ENTRYPOINT: "petri" } });
  let out = "", err = "";
  const t = setTimeout(() => child.kill("SIGKILL"), 900_000);
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (err += d));
  child.on("error", (e) => { clearTimeout(t); reject(e); });
  child.on("close", () => {
    clearTimeout(t);
    const env = out.trim().split("\n").map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((e) => e?.type === "result").pop();
    if (!env) return reject(new Error(`Claude Code: ${err.trim().slice(0, 240) || "stopped without an answer"}`));
    if (env.is_error || !env.result) return reject(new Error(`Claude Code: ${String(env.result || err).slice(0, 240)}`));
    const models = Object.keys(env.modelUsage ?? {});
    const main = models.find(strong) ?? models[0] ?? "an unknown model";
    if (models.length && !models.some(strong)) return reject(Object.assign(new Error(`Your Claude Code answered with ${main}. Petri writes videos with Claude Opus 5.5 or newer: run claude, pick it with /model, then try again.`), { status: 400 }));
    resolve({ text: env.result, model: main });
  });
  // pictures go in as base64 blocks, never as files it could open
  const content = [...images.map((data) => ({ type: "image", source: { type: "base64", media_type: data.startsWith("iVBOR") ? "image/png" : "image/jpeg", data } })), { type: "text", text: user }];
  child.stdin.end(JSON.stringify({ type: "user", message: { role: "user", content } }) + "\n");
}));

export function extractJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const i = body.search(/[[{]/);
  const j = Math.max(body.lastIndexOf("}"), body.lastIndexOf("]"));
  if (i < 0 || j < i) throw new Error("no JSON in the answer");
  return JSON.parse(body.slice(i, j + 1));
}

/** One answer as parsed JSON. "haiku" for sorting and labels, "sonnet" for writing. */
export const askJson = (system, user, model = "haiku") => slot(async () => extractJson(await run(system, user, model)));

/**
 * What is visible in a few images, as parsed JSON. Same rules as askJson: their own Claude Code,
 * every tool off. Images go in as base64 blocks (stream-json input), never as files it could open.
 */
export const askVision = (system, images, text, model = "sonnet") => slot(() => new Promise((resolve, reject) => {
  const b = claudeBin();
  if (!b) return reject(new Error("Claude Code is not installed on this computer."));
  const child = spawn(b, ["-p", "--model", model, "--tools", "", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--system-prompt", system], { cwd: os.tmpdir(), stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, CLAUDE_CODE_ENTRYPOINT: "petri" } });
  let out = "";
  const t = setTimeout(() => child.kill("SIGKILL"), 120_000);
  child.stdout.on("data", (d) => (out += d));
  child.on("error", (e) => { clearTimeout(t); reject(e); });
  child.on("close", () => {
    clearTimeout(t);
    const end = out.trim().split("\n").map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((e) => e?.type === "result").pop();
    if (!end || end.is_error || !end.result) return reject(new Error(`Claude Code: ${String(end?.result ?? "stopped without an answer").slice(0, 200)}`));
    try { resolve(extractJson(end.result)); } catch (e) { reject(e); }
  });
  const content = [...images.map((data) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data } })), { type: "text", text }];
  child.stdin.end(JSON.stringify({ type: "user", message: { role: "user", content } }) + "\n");
}));

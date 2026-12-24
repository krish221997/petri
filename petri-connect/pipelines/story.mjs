// The two ways that need AI footage, each only on the person's click and priced first by fal's own list.
// Whatever fal makes is brought back to this Mac and goes into the one Remotion video as a `clip` frame.
//   story    one character sheet, approved once; then a still for each AI frame, approved; then only
//            approved stills are animated, each from the sheet and its own still (reference models)
//   avatar   an AI presenter from Petri's picture library (made with fal), lip-synced per beat to the
//            person's own ElevenLabs voice: the same voice file the video uses, cut at the beat, so
//            nothing is read twice. It won't look fully natural; the screen says so.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { safe } from "../lib/files.mjs";
import { call, resolver } from "../lib/one.mjs";
import { FAL, MEDIA, explain, falCheck, falJob, falPrice, savedMake, saveMake, studioOf } from "./make.mjs";
import { lookLine, savedLook } from "./look.mjs";

const err = (message, status = 400) => Object.assign(new Error(message), { status });
const abs = (uid, file) => `${MEDIA}${safe(uid)}/${file}`;
const pending = (j) => j?.request && !j.url && !["completed", "failed", "nsfw", "canceled"].includes(j.status);
const ANIMATE = ["fal-ai/wan/v2.7/reference-to-video", "fal-ai/kling-video/o3/standard/reference-to-video"];

async function needFal(uid) {
  if ((await studioOf(uid)) !== "fal") throw err("For now these AI shots are made with fal. Pick fal as your studio in Make yours.");
}
const castLine = (board) => (board?.cast ?? []).map((c) => `${c.name}: a flat illustrated person with ${c.hairStyle} hair (${c.hair}), ${c.skin} skin, a ${c.top} top and ${c.bottom} trousers${c.extra === "glasses" ? ", glasses" : ""}`).join("; ");

/** Every price these ways can cost, read for free from fal's list. */
export async function storyPrices(uid, id) {
  const studio = await studioOf(uid);
  if (studio !== "fal") return { studio, ready: false };
  const m = savedMake(uid, id);
  const still = await falPrice(uid, FAL.image, 1).catch(() => null);
  const animate = [];
  for (const e of ANIMATE) {
    const spec = FAL.video[e];
    const act = (await resolver.resolveAll(uid, spec.need).catch(() => [])).find((a) => a.path.replace(/^\//, "") === e);
    const p = await falPrice(uid, e, 1).catch(() => null);
    animate.push({ endpoint: e, name: spec.name, allowed: !!act, rate: p?.rate ?? null, unit: p?.unit ?? null, secs: [spec.secs(0.1), spec.secs(99)] });
  }
  const talk = await falPrice(uid, FAL.talk, 1).catch(() => null);
  const aiFrames = (m?.board?.frames ?? []).filter((f) => f.needs === "ai" && String(f.props?.src ?? "").startsWith("ai-"));
  return { studio, ready: true, still: still ? { usd: still.usd, unit: still.unit } : null, animate, talk: talk ? { rate: talk.rate, unit: talk.unit } : null, aiFrames: aiFrames.length };
}

// ---- story: the character sheet, stills, then animate approved stills ---------------------------
async function image(uid, prompt) {
  const price = await falPrice(uid, FAL.image, 1);
  if (price.usd === null) throw err("fal doesn't price this picture per image, so Petri can't show the price first.");
  const r = await call(uid, "fal.image", { body: { prompt, image_size: "portrait_16_9", output_format: "jpeg", num_inference_steps: 8 } });
  if (!r.ok) throw explain(r);
  return { ...falJob(FAL.image, r), prompt, usd: price.usd };
}
export async function makeSheet(uid, id) {
  await needFal(uid);
  const m = savedMake(uid, id);
  if (!m?.board?.cast?.length) throw err("Make the storyboard first, so Petri knows the character.");
  const look = savedLook(uid);
  const prompt = `Character sheet for a short video: ${castLine(m.board)}. Three poses side by side on one plain ${m.board.look?.bg ?? "light"} background: facing front, three quarters, waving. Clean flat vector illustration, soft shading, friendly proportions. ${lookLine(look)} No text, no words, no logos.`.slice(0, 1500);
  return saveMake(uid, id, { sheet: { ...(await image(uid, prompt)), approved: false } });
}
export async function makeStill(uid, id, i) {
  await needFal(uid);
  const m = savedMake(uid, id);
  const f = m?.board?.frames?.[i];
  if (!f || f.needs !== "ai") throw err("That frame doesn't need an AI shot.");
  if (!m.sheet?.url || !m.sheet.approved) throw err("Approve the character first, so every shot starts from it.");
  const prompt = `${String(f.props?.prompt ?? f.says ?? "").replace(/[.\s]+$/, "")}. ${castLine(m.board)}. The same flat illustrated style as the character sheet. ${lookLine(savedLook(uid))} Vertical 9:16, no text, no words.`.slice(0, 1500);
  const shots = { ...(m.shots ?? {}) };
  shots[i] = { ...(shots[i] ?? {}), still: { ...(await image(uid, prompt)), approved: false }, clip: null };
  return saveMake(uid, id, { shots });
}
export function approve(uid, id, what, i, ok = true) {
  const m = savedMake(uid, id) ?? {};
  if (what === "sheet") { if (!m.sheet?.url) throw err("No character yet."); return saveMake(uid, id, { sheet: { ...m.sheet, approved: ok } }); }
  if (what === "still") {
    const s = m.shots?.[i];
    if (!s?.still?.url) throw err("No still for that frame yet.");
    return saveMake(uid, id, { shots: { ...m.shots, [i]: { ...s, still: { ...s.still, approved: ok } } } });
  }
  if (what === "presenter") { if (!m.presenter?.url) throw err("No presenter yet."); return saveMake(uid, id, { presenter: { ...m.presenter, approved: ok } }); }
  throw err("Approve what?");
}
export async function animateShot(uid, id, i, endpoint) {
  await needFal(uid);
  const m = savedMake(uid, id);
  const f = m?.board?.frames?.[i];
  const s = m?.shots?.[i];
  if (!f || !s?.still?.url || !s.still.approved) throw err("Approve this shot's still first.");
  const e = ANIMATE.includes(endpoint) ? endpoint : ANIMATE[0];
  const spec = FAL.video[e];
  const act = (await resolver.resolveAll(uid, spec.need)).find((a) => a.path.replace(/^\//, "") === e);
  if (!act) throw err(`${spec.name} isn't in what your fal connection allows Petri to use.`);
  const n = spec.secs(f.end - f.start);
  const price = await falPrice(uid, e, n);
  if (price.usd === null) throw err(`fal prices ${spec.name} by ${price.unit || "a unit Petri can't read"}, so Petri can't show the price first.`);
  const lead = spec.refs === "@" ? "@Image1 @Image2 " : spec.refs === "Image " ? "Image 1 and Image 2: " : "";
  const prompt = `${lead}${String(f.props?.prompt ?? "").replace(/[.\s]+$/, "")}. Keep the character exactly as in the pictures, start from the second picture, gentle natural motion, no text.`.slice(0, 1500);
  const r = await call(uid, spec.need, { pick: act.actionId, body: spec.body(prompt, n, [m.sheet.url, s.still.url]), timeoutMs: 90_000 });
  if (!r.ok) throw explain(r);
  return saveMake(uid, id, { shots: { ...m.shots, [i]: { ...s, clip: { ...falJob(e, r), model: spec.name, prompt, secs: n, usd: price.usd } } } });
}

/** A finished clip, brought back to this Mac so Remotion can play it. */
async function keep(uid, id, url, tag) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("Couldn't fetch the finished clip back from fal.");
  const name = `${safe(id)}-${tag}-${Date.now()}.mp4`;
  writeFileSync(abs(uid, name), Buffer.from(await r.arrayBuffer()));
  return name;
}
async function settle(uid, id, j, tag) {
  if (!j) return j;
  let x = pending(j) ? await falCheck(uid, j) : j;
  if (x.url && !x.file && /\.(mp4|mov|webm)(\?|$)/i.test(x.url)) x = { ...x, file: await keep(uid, id, x.url, tag).catch(() => null) };
  return x;
}
export async function shotsState(uid, id) {
  const m = savedMake(uid, id);
  if (!m) return {};
  const sheet = await settle(uid, id, m.sheet, "sheet");
  const shots = { ...(m.shots ?? {}) };
  for (const [k, s] of Object.entries(shots)) shots[k] = { ...s, still: await settle(uid, id, s.still, `still-${k}`), clip: await settle(uid, id, s.clip, `ai-${k}`) };
  const saved = saveMake(uid, id, { sheet, shots });
  return { sheet: saved.sheet ?? null, shots: saved.shots ?? {} };
}

// ---- avatar: a presenter from the picture library, lip-synced per beat -----------------------
const cutAudio = (src, from, to, out) => new Promise((resolve, reject) => {
  const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-ss", String(from), "-to", String(to), "-i", src, "-ac", "1", "-ar", "44100", "-b:a", "128k", out], { stdio: "ignore" });
  ff.on("close", (c) => (c === 0 && existsSync(out) ? resolve(out) : reject(new Error("Couldn't cut the voice for this beat."))));
  ff.on("error", reject);
});
const beatWindow = (board, beat) => {
  const ls = (board?.lines ?? []).filter((l) => l.beat === beat);
  if (!ls.length) return null;
  const next = (board.lines ?? []).find((l) => l.beat > beat);
  return { start: beat === 0 ? 0 : ls[0].start, end: next ? next.start : board.secs };
};
export async function avatarClip(uid, id, beat) {
  await needFal(uid);
  const m = savedMake(uid, id);
  if (!m?.board) throw err("Make the storyboard first.");
  if (!m.presenter?.url || !m.presenter.approved) throw err("Pick and approve the presenter first.");
  if (!m.voice?.file) throw err("Make the voice first: the presenter says your ElevenLabs voice.");
  const w = beatWindow(m.board, beat);
  if (!w) throw err("No such beat.");
  const secs = Math.max(1, Math.round(w.end - w.start));
  const price = await falPrice(uid, FAL.talk, secs);
  if (price.usd === null) throw err("fal doesn't price talking clips per second, so Petri can't show the price first.");
  const tmp = abs(uid, `${safe(id)}-beat${beat}-cut.mp3`);
  await cutAudio(abs(uid, m.voice.file), w.start, w.end, tmp);
  const audio = readFileSync(tmp);
  rmSync(tmp, { force: true });
  const r = await call(uid, "fal.talk", { body: { image_url: m.presenter.url, audio_url: `data:audio/mpeg;base64,${audio.toString("base64")}`, prompt: "The presenter talks to camera with natural expressions" }, timeoutMs: 90_000 });
  if (!r.ok) throw explain(r);
  const clips = { ...(m.avatar?.clips ?? {}), [beat]: { ...falJob(FAL.talk, r), start: w.start, end: w.end, secs, usd: price.usd } };
  return saveMake(uid, id, { avatar: { ...(m.avatar ?? {}), clips } });
}
export async function avatarState(uid, id) {
  const m = savedMake(uid, id);
  if (!m) return {};
  let presenter = m.presenter ?? null;
  if (pending(presenter)) presenter = { ...(await falCheck(uid, presenter)), approved: presenter.approved ?? false };
  const clips = { ...(m.avatar?.clips ?? {}) };
  for (const [k, c] of Object.entries(clips)) clips[k] = await settle(uid, id, c, `talk-${k}`);
  const saved = saveMake(uid, id, { presenter, avatar: { ...(m.avatar ?? {}), clips } });
  const talk = await falPrice(uid, FAL.talk, 1).catch(() => null);
  return { presenter: saved.presenter ?? null, clips: saved.avatar?.clips ?? {}, rate: talk?.rate ?? null };
}

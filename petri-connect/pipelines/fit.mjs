// Can you make one like it? Petri states only what it can see or what the app itself says:
//   label   the app's own "made with AI" label (YouTube's public page, TikTok's isAiGenerated)
//   frames  3 frames of the video (YouTube's own frame images; Instagram's file through ffmpeg;
//           TikTok only its cover), looked at by the person's own Claude Code, every tool off
// A person on camera is never called "real": Petri can only say there is no AI label. Signs of AI
// that Claude sees are shown as a guess.
//   split   the same call also asks: is the screen split in two, what is in each half, and which
//           half looks AI-made. One half AI-made and the other a person talking is route "half":
//           you film the talking half, Petri makes the other one.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { askVision, aiReady } from "../lib/ai.mjs";
import { DATA } from "../lib/env.mjs";
import { readJson, safe, writeJson } from "../lib/files.mjs";

const get = async (url) => { try { const r = await fetch(url, { signal: AbortSignal.timeout(10_000) }); if (!r.ok) return null; const b = Buffer.from(await r.arrayBuffer()); return b.length > 2000 ? b.toString("base64") : null; } catch { return null; } };
const grab = (url, at) => new Promise((resolve) => {
  const ff = spawn("ffmpeg", ["-loglevel", "error", "-ss", String(at), "-i", url, "-frames:v", "1", "-vf", "scale=360:-2", "-f", "image2pipe", "-vcodec", "mjpeg", "-"], { stdio: ["ignore", "pipe", "ignore"] });
  const parts = [];
  const t = setTimeout(() => ff.kill("SIGKILL"), 20_000);
  ff.stdout.on("data", (d) => parts.push(d));
  ff.on("close", () => { clearTimeout(t); const b = Buffer.concat(parts); resolve(b.length > 2000 ? b.toString("base64") : null); });
  ff.on("error", () => { clearTimeout(t); resolve(null); });
});

/** Up to 3 frames from the video itself, else its cover. */
async function frames(v) {
  if (v.platform === "youtube") {
    const tall = await Promise.all(["oar1", "oar2", "oar3"].map((f) => get(`https://i.ytimg.com/vi/${v.code}/${f}.jpg`)));
    const got = tall.filter(Boolean).length ? tall.filter(Boolean) : (await Promise.all(["hq1", "hq2", "hq3"].map((f) => get(`https://i.ytimg.com/vi/${v.code}/${f}.jpg`)))).filter(Boolean);
    return { images: got, from: got.length ? `${got.length} frames` : "nothing" };
  }
  if (v.video && v.secs) {
    const got = (await Promise.all([0.2, 0.5, 0.8].map((x) => grab(v.video, Math.max(0.5, Math.round(v.secs * x * 10) / 10))))).filter(Boolean);
    if (got.length) return { images: got, from: `${got.length} frames` };
  }
  const cover = v.poster ? await get(v.poster) : null;
  return { images: cover ? [cover] : [], from: cover ? "the cover only" : "nothing" };
}

/** The route Petri suggests, from what it saw. Only an app's own label makes "AI" certain. */
export function routeOf(fit, ai) {
  if (ai && fit?.person === "face") return { route: "ai", sure: true, why: `${ai}, so the person on camera is AI-made too. An AI presenter like this one can say your lines, with lips synced to the voice.` };
  if (ai) return { route: "ai", sure: true, why: `${ai}. An AI version can copy what worked without pretending a real person made it.` };
  if (!fit) return { route: "film", sure: false, why: "Petri couldn't look at this one. Watch it before you choose." };
  const signs = fit.aiSigns?.length ? ` Petri sees possible signs of AI (${fit.aiSigns.slice(0, 2).join(", ")}). That's a guess; the app has no label.` : "";
  const sp = fit.split;
  if (sp?.on && sp.aiHalf && sp.personHalf && sp.personHalf !== sp.aiHalf) return { route: "half", sure: false, why: `The screen is split: a person talks in the ${sp.personHalf} half and the ${sp.aiHalf} half looks AI-made. Film yourself for the ${sp.personHalf} half; Petri makes the ${sp.aiHalf} half from your lines. That's Petri's read of the frames; the app has no AI label.` };
  if (fit.person === "face") return { route: "film", sure: false, why: `A person talks to camera and the app has no AI label, so a real person is likely part of why it worked. Your own face or a creator's is the safer bet; an AI presenter can still say your lines.${signs}` };
  if (fit.person === "hands") return { route: fit.screen ? "film" : "ai", sure: false, why: fit.screen ? "Hands and an app on screen: film your own phone with your own app." : "Hands and text, no face: AI footage plus your text and voice can make this." };
  return { route: "ai", sure: false, why: `No person on camera${fit.stock ? ", stock-style footage" : ""}${fit.text ? " with text on screen" : ""}. AI footage plus your own screens can make this.` };
}

export async function fitCheck(v) {
  const f = aiReady() ? await frames(v) : { images: [], from: "nothing" };
  let seen = null;
  if (f.images.length) {
    const a = await askVision(
      "You describe only what is visible in frames of a short video. Never guess beyond what is visible. Answer with JSON only.",
      f.images,
      `${f.images.length} image(s) from one short video. Return {"person": "face" if a person's face is on camera, "hands" if only hands, "none" if no person, "screen": true if a phone or app screen is shown, "text": true if words are written on screen, "stock": true if it looks like stock or b-roll footage, "money": true if cash, cards or amounts are shown, "aiSigns": [visible signs of AI generation, 2 to 6 words each, empty if none], "what": "what happens, one plain sentence, at most 16 words", "split": {"on": true only if the frame is divided into two stacked parts, top and bottom, each showing different footage, "top": {"what": "what is in the top half, one plain sentence of at most 24 words", "ai": true if any sign of AI generation shows in the top half (too-smooth faces or skin, warped hands or objects, garbled or melting text, morphing backgrounds), including any of your aiSigns that are in it, "signs": [the visible signs, 2 to 6 words each]}, "bottom": {the same three fields for the bottom half}, "personHalf": "top" or "bottom" if a person talks to camera in that half, else null}}`,
    );
    const sp = a.split && typeof a.split === "object" ? a.split : {};
    const on = sp.on === true;
    const part = (x) => (x && typeof x === "object" ? x : { what: x });
    const top = part(sp.top), bottom = part(sp.bottom);
    // the AI-made half: exactly one half looks AI-made
    const personHalf = on && ["top", "bottom"].includes(sp.personHalf) ? sp.personHalf : null;
    let aiHalf = on && top.ai === true && bottom.ai !== true ? "top" : on && bottom.ai === true && top.ai !== true ? "bottom" : null;
    // signs of AI it saw, a person talking in one half that it didn't call AI-made: the signs are in the other half
    if (!aiHalf && personHalf && (a.aiSigns ?? []).length && (personHalf === "top" ? top : bottom).ai !== true) aiHalf = personHalf === "top" ? "bottom" : "top";
    const halfSigns = aiHalf ? (aiHalf === "top" ? top.signs : bottom.signs) ?? [] : [];
    const signs = [...(a.aiSigns ?? []), ...halfSigns].map(String).filter((x, i, all) => x && all.indexOf(x) === i).slice(0, 4);
    seen = { person: ["face", "hands", "none"].includes(a.person) ? a.person : "none", screen: !!a.screen, text: !!a.text, stock: !!a.stock, money: !!a.money, aiSigns: signs, what: String(a.what ?? "").slice(0, 140), from: f.from,
      split: { on, top: on ? String(top.what ?? "").slice(0, 200) : "", bottom: on ? String(bottom.what ?? "").slice(0, 200) : "", aiHalf, personHalf } };
  }
  return { ...(seen ?? { person: null, from: f.from }), ...routeOf(seen, v.ai) };
}

// ---- a fresh look, only when a page asks ------------------------------------------------------
// Fits saved before the split question have no `split`. The video page asks for one video at a
// time; Petri looks again then (one Claude call on the person's own plan) and keeps the answer in
// data/fits/<uid>/<id>.json, beside the space, so the saved search itself is never rewritten.
// ids are case-sensitive (Instagram short codes) and safe() lower-cases, so the name carries a hash too
const fitFile = (uid, id) => `${DATA}fits/${safe(uid)}/${safe(id)}-${createHash("sha1").update(String(id)).digest("hex").slice(0, 8)}.json`;
const pending = new Map();

export async function fitFor(uid, host, id) {
  const space = readJson(`${DATA}spaces/${safe(uid)}/${safe(host)}.json`, null);
  const v = space?.videos?.find((x) => x.id === id);
  if (!v) throw Object.assign(new Error("This video is not in your space."), { status: 404 });
  if (v.fit?.split) return { fit: v.fit, fresh: false };
  const kept = readJson(fitFile(uid, id), null);
  if (kept?.split) return { fit: kept, fresh: false };
  if (!aiReady()) return { fit: v.fit ?? null, fresh: false };
  const key = `${uid}:${id}`;
  if (!pending.has(key)) pending.set(key, fitCheck(v).then((fit) => { if (fit?.split) writeJson(fitFile(uid, id), { ...fit, at: new Date().toISOString() }); return fit; }).finally(() => pending.delete(key)));
  return { fit: await pending.get(key), fresh: true };
}

// Make yours, as a small video editor. The steps, each run only on the person's click:
//   1 read the video    the full caption always; every word with its second from their ElevenLabs
//                       speech to text when they start it (watch.mjs)
//   2 the idea          their Claude Code drafts it from the whole video and the brief; they edit
//                       it, and the exact prompt Petri will send, before any script
//   3 script            beats with the lines said, each line shown with a real screen or an AI clip
//   4 voice             free samples, then the hook alone, then the whole script, each priced in characters
//   5 clips             one per AI line so the whole length is covered, in the app's look, guided by
//                       the videos they liked; every price is fal's (or Higgsfield's) own
//   6 put together      voice, clips, real screens and captions cut on this Mac with ffmpeg (free)
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { DATA } from "../lib/env.mjs";
import { ensureDir, readJson, safe, writeJson } from "../lib/files.mjs";
import { askJson, aiReady } from "../lib/ai.mjs";
import { call, callBinary, connections, resolver } from "../lib/one.mjs";
import { jobFor, startJob, view } from "../lib/jobs.mjs";
import { cachedScan } from "./scan.mjs";
import { reelOf, savedWatch } from "./watch.mjs";
import { getBrief } from "./brief.mjs";
import { savedSpace } from "./space.mjs";
import { fitCheck } from "./fit.mjs";
import { lookLine, savedLook, screenByName, screenFile } from "./look.mjs";
import { cut, duration, lineTimes, macVoice, MEDIA as MEDIA_DIR, peaks } from "./assemble.mjs";

const fileFor = (uid, id) => `${DATA}make/${safe(uid)}/${safe(id)}.json`;
export const MEDIA = MEDIA_DIR;
export const savedMake = (uid, id) => readJson(fileFor(uid, id), null);
export const saveMake = (uid, id, patch) => { const m = { ...(savedMake(uid, id) ?? {}), ...patch, updatedAt: new Date().toISOString() }; writeJson(fileFor(uid, id), m); return m; };
const mediaDir = (uid) => { const d = `${MEDIA}${safe(uid)}`; ensureDir(d); return d; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const err = (message, status = 400, code = null) => Object.assign(new Error(message), { status, code });

/** A newer look at a video (with the split-screen read) is kept beside the space by fit.mjs. */
const keptFit = (uid, id) => readJson(`${DATA}fits/${safe(uid)}/${safe(id)}-${createHash("sha1").update(String(id)).digest("hex").slice(0, 8)}.json`, null);
/** Every video's route for the list: the newer look when there is one, else the one in the space. */
export function fitsOf(uid, host) {
  const space = savedSpace(uid, host);
  return Object.fromEntries((space?.videos ?? []).map((v) => [v.id, keptFit(uid, v.id) ?? v.fit ?? null]).filter(([, f]) => f));
}
/** What Petri sees in the video and the route it suggests; looked at once, then kept with the space. */
export async function fitOf(uid, host, id) {
  const space = savedSpace(uid, host);
  const v = space?.videos?.find((x) => x.id === id);
  if (!v) throw new Error("This video is not in your space.");
  const kept = keptFit(uid, id);
  if (kept) return kept;
  if (v.fit) return v.fit;
  v.fit = await fitCheck(v);
  writeJson(`${DATA}spaces/${safe(uid)}/${safe(host)}.json`, space);
  return v.fit;
}

// ---- the lines: what is said, one at a time, each with what is on screen -------------------------
/** Characters a second for a spoken line, from ElevenLabs reading this person's scripts (about 14.7). */
const CPS = 14.7;
/** A sentence split that keeps "$1,500" and "3.5%" whole. */
const sentences = (t) => String(t ?? "").replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+(?=[A-Z"“'$0-9])/).filter(Boolean);
/** Every line of a script, in order. Older scripts had one block of words a beat: split into sentences. */
export function linesOf(script) {
  const out = [];
  (script?.beats ?? []).forEach((b, bi) => {
    const ls = b.lines?.length ? b.lines : sentences(b.ours).map((says, k) => ({ says, show: b.screen && k > 0 ? "screen" : "ai", screen: b.screen ?? null, ai: b.ai ?? b.shot ?? "" }));
    ls.forEach((l, li) => out.push({ i: out.length, beat: bi, label: b.label, first: li === 0, says: String(l.says ?? "").trim(), show: l.show === "screen" ? "screen" : "ai", screen: l.screen ?? null, ai: String(l.ai ?? "") }));
  });
  return out.filter((l) => l.says);
}
export const sigOf = (lines) => createHash("sha1").update(lines.map((l) => l.says).join("\n")).digest("hex").slice(0, 12);
const spoken = (lines) => lines.map((l) => l.says).join(" ");
/** Does the voice on file read this script? Older voices carry no signature: their length tells. */
export const voiceFits = (voice, lines) => !!voice?.file && (voice.sig ? voice.sig === sigOf(lines) : voice.chars === (spoken(lines)).length);

// ---- step 1: read the video ------------------------------------------------------------------------
export function readOf(uid, host, id) {
  const v = reelOf(uid, host, id);
  if (!v) throw err("This video is not in your space.", 404);
  const w = savedWatch(uid, id);
  const brief = getBrief(uid, host, cachedScan(uid, host)) ?? {};
  return { app: appName(brief, host), caption: v.caption ?? "", secs: v.secs ?? null, hasFile: !!v.video, transcript: w?.lines?.length ? { lines: w.lines, source: w.source, chapters: w.chapters ?? [], at: w.builtAt } : null };
}

// ---- step 2: the idea --------------------------------------------------------------------------------
const IDEA_SYSTEM = "You read a short video that worked and plan a new one like it for another product. Keep what made the original work: its idea, its teaching, its structure. Plain words, no emojis. Never invent claims about the product. Answer with JSON only.";
const featureList = (brief) => (brief.features ?? []).filter((f) => f.on);
const nameIn = (list, n) => list.find((f) => f.name.toLowerCase() === String(n ?? "").toLowerCase().trim())?.name ?? null;
const theirWords = (w, caption) => (w?.lines?.length ? `What it says, second by second (from a transcript):\n${w.lines.map((l) => `${l.t}: ${l.text}`).join("\n")}` : `No transcript yet: work from the full caption. It lists what the video says.`) + `\n\nIts full caption:\n${caption}`;

export async function draftIdea(uid, host, id) {
  const v = reelOf(uid, host, id);
  if (!v) throw err("This video is not in your space.", 404);
  if (!aiReady()) throw new Error("Claude Code is not installed on this computer, so Petri cannot draft the idea.");
  const scan = cachedScan(uid, host);
  const brief = getBrief(uid, host, scan) ?? {};
  const feats = featureList(brief);
  const w = savedWatch(uid, id);
  const fit = v.fit ?? null;
  const app = appName(brief, host);
  const user = `The product: ${host}. ${brief.offer ?? ""}\nIts features, from its own pages (use these exact names):\n${feats.map((f) => `- ${f.name}: ${f.what}`).join("\n")}\nWho it is for: ${(brief.audience ?? []).join("; ")}\n\nThe video that worked: by ${v.name} on ${v.platform}, ${v.secs ?? "?"} seconds, ${v.views} views, ${v.over}× the creator's usual.${fit?.what ? ` On screen: ${fit.what}` : ""}\n${theirWords(w, v.caption ?? "")}\n\nReturn {"theirs": {"hook": "their first line, word for word", "setup": "the setup in one line", "proof": "what the middle proves, one line", "items": ["each rule or point they give, with its number, 2 to 7 words each"], "payoff": "how it pays off, one line, quoting their key sentence if there is one", "ask": "their comment ask, word for word, or null", "why": "why it worked, one line under 28 words"}, "idea": "2 or 3 sentences: what the new video teaches (the same thing theirs teaches), what it keeps, and where ${app} comes in naturally, late and short", "keep": [5 to 7 things from theirs, each 2 to 5 words, like "The rules and their numbers", each {"label": "...", "on": true to keep or false to drop}], "lead": [2 or 3 feature names that most directly help a viewer act on the video's own lesson; choose by the lesson, not by how prominent a feature is on the product's site, and the order of the list means nothing], "mention": [up to 3 more feature names that can come up], "dont": "1 or 2 short sentences: what the new video must not do", "tone": "Calm and clear" or "Upbeat" or "Blunt", "length": 30 or 60 or "theirs"}`;
  const a = await askJson(IDEA_SYSTEM, user, "sonnet");
  const lead = (a.lead ?? []).map((n) => nameIn(feats, n)).filter(Boolean).slice(0, 4);
  const mention = (a.mention ?? []).map((n) => nameIn(feats, n)).filter((n) => n && !lead.includes(n)).slice(0, 4);
  const idea = {
    text: String(a.idea ?? "").slice(0, 1200),
    theirs: { hook: str(a.theirs?.hook), setup: str(a.theirs?.setup), proof: str(a.theirs?.proof), items: (a.theirs?.items ?? []).map((x) => String(x).slice(0, 80)).slice(0, 8), payoff: str(a.theirs?.payoff), ask: a.theirs?.ask ? str(a.theirs.ask) : null, why: str(a.theirs?.why) },
    keep: (a.keep ?? []).map((k) => ({ label: String(k.label ?? k).slice(0, 50), on: k.on !== false })).filter((k) => k.label).slice(0, 8),
    lead, mention, out: feats.map((f) => f.name).filter((n) => !lead.includes(n) && !mention.includes(n)),
    dont: str(a.dont, 400), tone: ["Calm and clear", "Upbeat", "Blunt"].includes(a.tone) ? a.tone : "Calm and clear",
    length: a.length === "theirs" || a.length === 30 || a.length === 60 ? a.length : 60,
    from: w?.lines?.length ? "transcript" : "caption", by: "claude", at: new Date().toISOString(), edited: false,
  };
  const m = savedMake(uid, id) ?? {};
  return saveMake(uid, id, { idea, from: id, ideaSent: { model: "sonnet", system: IDEA_SYSTEM, user }, ...(m.idea ? { ideaBefore: m.idea } : {}) });
}
const str = (x, n = 300) => String(x ?? "").slice(0, n);
const appName = (brief, host) => (String(brief.offer ?? "").match(/^([A-Z][\w.]*)\s+is\b/)?.[1]) ?? host.split(".")[0].replace(/^./, (c) => c.toUpperCase());

/** The person's edits to the idea: any of its fields. */
export function saveIdea(uid, id, patch = {}) {
  const m = savedMake(uid, id);
  if (!m?.idea) throw err("Let Petri draft the idea first.");
  const i = { ...m.idea };
  if (typeof patch.text === "string") i.text = patch.text.slice(0, 1500);
  if (Array.isArray(patch.keep)) i.keep = patch.keep.map((k) => ({ label: String(k.label ?? "").slice(0, 60), on: !!k.on })).filter((k) => k.label).slice(0, 12);
  for (const k of ["lead", "mention", "out"]) if (Array.isArray(patch[k])) i[k] = patch[k].map(String).slice(0, 20);
  if (typeof patch.dont === "string") i.dont = patch.dont.slice(0, 600);
  if (["Calm and clear", "Upbeat", "Blunt"].includes(patch.tone)) i.tone = patch.tone;
  if ([30, 60, "theirs"].includes(patch.length)) i.length = patch.length;
  i.edited = true;
  i.editedAt = new Date().toISOString();
  return saveMake(uid, id, { idea: i });
}

// ---- the prompt Petri sends their Claude Code for the script -------------------------------------
const SCRIPT_SYSTEM = "You write a short vertical video for a product, from an idea the person approved, keeping the structure and teaching of a video that worked. Spoken English, short sentences, plain words, no hashtags, no emojis. Never invent numbers, customers or claims about the product that its brief does not make; numbers that are part of the original video's teaching may stay. Answer with JSON only.";
const WPS = 2.5;
export function petriPrompt(uid, host, id) {
  const v = reelOf(uid, host, id);
  if (!v) throw err("This video is not in your space.", 404);
  const m = savedMake(uid, id) ?? {};
  const i = m.idea;
  if (!i) throw err("Let Petri draft the idea first.");
  const scan = cachedScan(uid, host);
  const brief = getBrief(uid, host, scan) ?? {};
  const feats = featureList(brief);
  const app = appName(brief, host);
  const w = savedWatch(uid, id);
  const secs = i.length === "theirs" ? v.secs ?? 60 : i.length;
  const screens = savedLook(uid)?.screens?.map((s) => s.name) ?? [];
  const what = (n) => feats.find((f) => f.name === n)?.what ?? "";
  const t = i.theirs ?? {};
  const kept = i.keep.filter((k) => k.on).map((k) => k.label);
  const dropped = i.keep.filter((k) => !k.on).map((k) => k.label);
  const user = [
    `You write a short video for ${app} (${host}) that keeps the idea of a video that worked.`,
    `The idea: ${i.text}`,
    `Keep from theirs: ${kept.join(", ") || "its structure"}.${dropped.length ? ` Leave out: ${dropped.join(", ")}.` : ""}`,
    `How theirs works: Hook: ${t.hook} | Setup: ${t.setup} | Proof: ${t.proof}${t.items?.length ? ` (${t.items.join("; ")})` : ""} | Payoff: ${t.payoff}${t.ask ? ` | Ask: ${t.ask}` : ""}`,
    `Why it worked: ${t.why}`,
    `${app}: ${brief.offer ?? ""}`,
    `Lead with: ${i.lead.map((n) => `${n} (${what(n)})`).join("; ") || "nothing in particular"}.`,
    i.mention.length ? `Can mention: ${i.mention.map((n) => `${n} (${what(n)})`).join("; ")}.` : "",
    i.out.length ? `Leave out: ${i.out.join(", ")}.` : "",
    i.dont ? `Don't: ${i.dont}` : "",
    `Tone: ${i.tone}. Length: about ${secs} seconds spoken, about ${Math.round(secs * WPS)} words in all.`,
    `Use the same beats as theirs, in order: Hook, Setup, Proof, Payoff${t.ask ? ", Ask" : ""}. ${app} comes in where it helps the teaching, briefly, never as the whole video.`,
    screens.length ? `The app's real screens you can show (use these exact names): ${screens.join(", ")}.` : "No screenshots of the app are on file; name the app screen a line would show in 1 to 3 words.",
    "",
    theirWords(w, v.caption ?? ""),
    "",
    `Return {"title": "3 to 6 words", "beats": [{"label": "Hook, Setup, Proof, Payoff or Ask", "theirs": "what theirs does here, shortened", "shot": "what to film yourself for this beat, one plain line", "lines": [{"says": "one spoken sentence, at most 20 words", "show": "screen when the line is about ${app} and one of its screens fits, else ai", "screen": "the screen name when show is screen, else null", "ai": "when show is ai: a visual prompt for a vertical AI clip of this line, under 30 words, no words on screen, no real person's face; else null"}]}], "caption": "the post caption, 1 to 2 lines", "ask": "the comment word or question if theirs asks for one, else null"}`,
  ].filter((x) => x !== null && x !== undefined).join("\n").replace(/\n{3,}/g, "\n\n");
  return { system: SCRIPT_SYSTEM, user, secs };
}
/** What the page shows and edits: Petri's prompt, and the person's own version if they changed it. */
export function promptOf(uid, host, id) {
  const p = petriPrompt(uid, host, id);
  const e = savedMake(uid, id)?.prompt?.edited ?? null;
  return { petri: `${p.system}\n\n${p.user}`, edited: e, text: e ?? `${p.system}\n\n${p.user}` };
}
export function savePrompt(uid, id, text) {
  const m = savedMake(uid, id);
  if (!m?.idea) throw err("Let Petri draft the idea first.");
  return saveMake(uid, id, { prompt: { edited: typeof text === "string" && text.trim() ? text.slice(0, 40_000) : null, at: new Date().toISOString() } });
}

// ---- step 3: the script ------------------------------------------------------------------------------
export async function writeScript(uid, host, id) {
  const v = reelOf(uid, host, id);
  if (!v) throw err("This video is not in your space.", 404);
  if (!aiReady()) throw new Error("Claude Code is not installed on this computer, so Petri cannot write the script.");
  const m = savedMake(uid, id) ?? {};
  if (!m.idea) throw err("Let Petri draft the idea first, then write the script from it.");
  const p = petriPrompt(uid, host, id);
  const text = m.prompt?.edited ?? `${p.system}\n\n${p.user}`;
  const cut = text.indexOf("\n\n");
  const system = cut > 0 ? text.slice(0, cut).trim() : p.system;
  const user = cut > 0 ? text.slice(cut + 2) : text;
  const a = await askJson(system, user, "sonnet");
  const look = savedLook(uid);
  const beats = (a.beats ?? []).map((b) => {
    const lines = (b.lines ?? []).map((l) => {
      const scr = l.show === "screen" ? (screenByName(uid, l.screen)?.name ?? (look?.screens?.length ? null : str(l.screen, 60))) : null;
      return { says: str(l.says, 400), show: scr ? "screen" : "ai", screen: scr, ai: str(l.ai ?? "", 400) || `${str(l.says, 200)}` };
    }).filter((l) => l.says);
    return { label: str(b.label, 30), theirs: str(b.theirs, 400), shot: str(b.shot, 300), ours: lines.map((l) => l.says).join(" "), lines };
  }).filter((b) => b.lines.length);
  if (!beats.length) throw new Error("Claude Code sent back no lines. Write it again.");
  const script = { title: str(a.title ?? "Your version", 80), beats, caption: str(a.caption, 400), ask: a.ask ?? null, presenter: null, length: p.secs, at: new Date().toISOString() };
  // keep what came before: the older script, and the voice's own words so it still plays true
  const voice = m.voice && !m.voice.text && m.script ? { ...m.voice, text: spoken(linesOf(m.script)), sig: sigOf(linesOf(m.script)) } : m.voice;
  const scripts = m.script ? [...(m.scripts ?? []), { ...m.script, replacedAt: new Date().toISOString() }].slice(-6) : m.scripts;
  const clips = m.script ? labelClips(m.clips, m.script) : m.clips;
  return saveMake(uid, id, { script, scripts, voice, clips, from: id, sent: { claude: { model: "sonnet", system, user, edited: !!m.prompt?.edited } } });
}

/** Clips from before lines existed were one a beat: note the words and prompt each was made for. */
function labelClips(clips, script) {
  const out = { ...(clips ?? {}) };
  for (const [k, c] of Object.entries(out)) if (!c.line) { const b = script.beats?.[Number(k)]; if (b) out[k] = { ...c, line: b.ours ?? "", prompt: c.prompt ?? b.ai ?? "", label: c.label ?? b.label, older: true }; }
  return out;
}
/** Keep a clip on its line though the words changed, or set it aside (kept in the file, never deleted). */
export function useClip(uid, id, slot, use) {
  const m = savedMake(uid, id) ?? {};
  const k = String(slot);
  const c = m.clips?.[k];
  if (!c) throw err("No clip on that line.");
  if (use) return saveMake(uid, id, { clips: { ...m.clips, [k]: { ...c, line: slotOf(uid, m, k)?.says ?? c.line, keptAt: new Date().toISOString() } } });
  const { [k]: _, ...rest } = m.clips;
  return saveMake(uid, id, { clips: rest, spare: [...(m.spare ?? []), { ...c, from: k, setAsideAt: new Date().toISOString() }] });
}

/** The person's edits: the words of any line, or whether it shows a screen or an AI clip. */
export function updateScript(uid, id, beats) {
  const m = savedMake(uid, id);
  if (!m?.script) throw err("Write the script first.");
  m.script.beats = m.script.beats.map((b, bi) => {
    const nb = beats?.[bi];
    if (!nb) return b;
    if (Array.isArray(nb.lines)) {
      const base = b.lines?.length ? b.lines : linesOf({ beats: [b] }).map(({ says, show, screen, ai }) => ({ says, show, screen, ai }));
      const lines = base.map((l, li) => {
        const e = nb.lines[li] ?? {};
        return { ...l, says: typeof e.says === "string" ? e.says.slice(0, 400) : l.says, show: e.show === "screen" || e.show === "ai" ? e.show : l.show, screen: e.screen !== undefined ? (e.screen ? String(e.screen).slice(0, 60) : null) : l.screen, ai: typeof e.ai === "string" ? e.ai.slice(0, 400) : l.ai };
      }).filter((l) => l.says.trim());
      return { ...b, lines, ours: lines.map((l) => l.says).join(" ") };
    }
    return { ...b, ours: typeof nb.ours === "string" ? nb.ours.slice(0, 600) : b.ours };
  });
  return saveMake(uid, id, { script: m.script });
}

// ---- step 4: the voice -------------------------------------------------------------------------------
export async function voices(uid) {
  const r = await call(uid, "voice.list", { query: { page_size: "40" } });
  if (!r.ok) throw Object.assign(new Error(r.error), { code: r.code });
  return (r.data?.voices ?? []).map((v) => ({ id: v.voice_id, name: v.name, labels: v.labels ?? {}, description: v.description ?? null, preview: v.preview_url ?? null, category: v.category ?? null }));
}
/** One passes the voice back as a plain file, so the bytes say whether it is audio, not the type. */
const isMp3 = (buf, type) => !!buf?.length && (/audio/.test(type ?? "") || buf.subarray(0, 3).toString("latin1") === "ID3" || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0));
async function say(uid, voiceId, text) {
  const r = await callBinary(uid, "voice.speak", { params: [voiceId], body: { text, model_id: "eleven_multilingual_v2" } });
  if (!r.ok || !isMp3(r.buf, r.type)) throw Object.assign(new Error(r.error || "ElevenLabs sent no audio"), { code: r.code });
  return r.buf;
}
const shortName = (n) => String(n ?? "").split(/\s+-\s+/)[0];

/** The hook: every line of the first beat. */
export const hookOf = (lines) => lines.filter((l) => l.beat === lines[0].beat).map((l) => l.says).join(" ");
/** Step 4b: only the hook, in one voice. Costs the hook's characters. */
export async function speakHook(uid, id, voiceId, name) {
  const m = savedMake(uid, id);
  const lines = linesOf(m?.script);
  if (!lines.length) throw err("Write the script first.");
  const text = hookOf(lines);
  const buf = await say(uid, voiceId, text);
  const file = `${safe(id)}-hook-${safe(voiceId)}-${Date.now()}.mp3`;
  writeFileSync(`${mediaDir(uid)}/${file}`, buf);
  return saveMake(uid, id, { tries: { ...(m.tries ?? {}), [voiceId]: { file, name: name ?? null, chars: text.length, text, at: new Date().toISOString() } } });
}
/** The page tells Petri when a sample or a hook was played to the end, so the next step opens. */
export function markHeard(uid, id, voiceId, kind) {
  const m = savedMake(uid, id) ?? {};
  if (kind === "sample") return saveMake(uid, id, { samples: true });
  if (!m.tries?.[voiceId]) throw err("Try this voice on the hook first.");
  return saveMake(uid, id, { heard: { ...(m.heard ?? {}), [voiceId]: true } });
}
/** Step 4c: the whole script, once the hook was heard in that voice. */
export async function speak(uid, id, voiceId, voiceName) {
  const m = savedMake(uid, id);
  const lines = linesOf(m?.script);
  if (!lines.length) throw err("Write the script first.");
  if (!m.heard?.[voiceId]) throw err("Hear this voice on your hook first. Then read the whole script.");
  const text = spoken(lines);
  const buf = await say(uid, voiceId, text);
  const file = `${safe(id)}-${Date.now()}.mp3`;
  writeFileSync(`${mediaDir(uid)}/${file}`, buf);
  const t = await lineTimes(`${mediaDir(uid)}/${file}`, lines.map((l) => l.says)).catch(() => null);
  const older = m.voice ? [...(m.voices ?? []), m.voice].slice(-6) : m.voices;
  return saveMake(uid, id, { voices: older, voice: { id: voiceId, name: voiceName ?? null, file, chars: text.length, text, sig: sigOf(lines), secs: t?.secs ?? null, times: t?.times ?? null, at: new Date().toISOString() } });
}
/** The voice's loudness for the timeline (free, on this Mac). */
export async function waveOf(uid, id) {
  const m = savedMake(uid, id);
  if (!m?.voice?.file) return null;
  const f = `${mediaDir(uid)}/${m.voice.file}`;
  return existsSync(f) ? peaks(f) : null;
}

// ---- where the pictures and clips are made: the person's fal or their Higgsfield -------------
// Only one connected: that one. Both: Petri asks once and remembers. fal bills the person's fal
// balance; Higgsfield through One bills its API balance, which is separate from a higgsfield.ai plan.
const STUDIO_APP = { fal: "fal-ai", higgs: "higgsfield-ai" };
const prefsFile = (uid) => `${DATA}prefs/${safe(uid)}.json`;
export async function studios(uid) {
  const conns = await connections(uid);
  const connected = Object.keys(STUDIO_APP).filter((k) => conns.some((c) => c.platform === STUDIO_APP[k]));
  const saved = readJson(prefsFile(uid), {}).studio;
  return { connected, chosen: connected.length === 1 ? connected[0] : connected.includes(saved) ? saved : null };
}
export async function chooseStudio(uid, studio) {
  if (!(await studios(uid)).connected.includes(studio)) throw new Error("That app isn't connected to Petri.");
  ensureDir(`${DATA}prefs`);
  writeJson(prefsFile(uid), { ...readJson(prefsFile(uid), {}), studio });
  return studios(uid);
}
export async function studioOf(uid) {
  const s = await studios(uid);
  if (!s.connected.length) throw Object.assign(new Error("Connect fal or Higgsfield to Petri first."), { code: "not_connected" });
  if (!s.chosen) throw Object.assign(new Error("Pick fal or Higgsfield first."), { code: "pick_studio" });
  return s.chosen;
}

/** fal's models: the clip length each can make, the body it wants, and whether it takes reference pictures. */
export const FAL = {
  image: "fal-ai/z-image/turbo",
  talk: "fal-ai/kling-video/ai-avatar/v2/standard",
  video: {
    "fal-ai/kling-video/v2.5-turbo/pro/text-to-video": { name: "Kling 2.5 Turbo Pro", need: "fal.video", secs: (s) => (s > 5.5 ? 10 : 5), body: (p, n) => ({ prompt: p, duration: String(n), aspect_ratio: "9:16" }) },
    "fal-ai/wan/v2.7/text-to-video": { name: "Wan 2.7", need: "fal.video", secs: (s) => clamp(Math.ceil(s), 2, 15), body: (p, n) => ({ prompt: p, duration: n, aspect_ratio: "9:16", resolution: "720p", enable_prompt_expansion: false }) },
    "fal-ai/veo3.1/fast": { name: "Veo 3.1 Fast", need: "fal.video", secs: (s) => (s <= 4 ? 4 : s <= 6 ? 6 : 8), body: (p, n) => ({ prompt: p, duration: `${n}s`, aspect_ratio: "9:16", resolution: "720p", generate_audio: false }) },
    // reference models in One's fal list: they take pictures (frames of the videos the person liked, their app's screens)
    "fal-ai/kling-video/o3/standard/reference-to-video": { name: "Kling O3 Reference to Video", need: "fal.ref.kling", refs: "@", maxImages: 4, secs: (s) => clamp(Math.ceil(s), 3, 15), body: (p, n, imgs) => ({ prompt: p, ...(imgs.length ? { image_urls: imgs } : {}), duration: String(n), aspect_ratio: "9:16", generate_audio: false }) },
    "fal-ai/wan/v2.7/reference-to-video": { name: "Wan 2.7 Reference to Video", need: "fal.ref.wan", refs: "Image ", maxImages: 4, secs: (s) => clamp(Math.ceil(s), 2, 10), body: (p, n, imgs) => ({ prompt: p, ...(imgs.length ? { reference_image_urls: imgs } : {}), duration: n, aspect_ratio: "9:16", resolution: "720p" }) },
    "bytedance/seedance-2.0/reference-to-video": { name: "Seedance 2.0 Reference to Video", need: "fal.ref.seedance", refs: "@", maxImages: 9, secs: (s) => clamp(Math.ceil(s), 4, 15), body: (p, n, imgs) => ({ prompt: p, ...(imgs.length ? { image_urls: imgs } : {}), duration: String(n), aspect_ratio: "9:16", resolution: "720p", generate_audio: false }) },
    "fal-ai/veo3.1/fast/reference-to-video": { name: "Veo 3.1 Fast Reference to Video", need: "fal.ref.veo", refs: "plain", maxImages: 3, needsImages: true, secs: () => 8, body: (p, n, imgs) => ({ prompt: p, image_urls: imgs, duration: "8s", aspect_ratio: "9:16", resolution: "720p", generate_audio: false }) },
  },
};
/** Newer reference models fal has that One's fal list doesn't carry yet: shown with fal's price, not offered. */
const NEWER = { "kling/v4/reference-to-video": "Kling 4.0 Reference to Video", "alibaba/wan-3.0/reference-to-video": "Wan 3.0 Reference to Video", "bytedance/seedance-2.6/reference-to-video": "Seedance 2.6 Reference to Video" };
export const DEFAULT_MODEL = "fal-ai/kling-video/v2.5-turbo/pro/text-to-video";

/** fal's own price list, read for free and kept for an hour. */
const priceCache = new Map();
async function falRate(uid, endpoint) {
  const hit = priceCache.get(endpoint);
  if (hit && Date.now() - hit.at < 3_600_000) return hit.p;
  if (hit?.failed && Date.now() - hit.at < 60_000) throw err("fal's price list is busy. Try again in a minute.", 429);
  const r = await call(uid, "fal.price", { query: { endpoint_id: endpoint } });
  if (!r.ok) { priceCache.set(endpoint, { at: Date.now(), failed: true }); throw explain(r); }
  const x = r.data?.prices?.[0];
  const p = x ? { rate: +x.unit_price, unit: String(x.unit ?? ""), currency: x.currency ?? "USD" } : null;
  priceCache.set(endpoint, { at: Date.now(), p });
  return p;
}
const perSecond = (unit) => /^s(ec(ond)?s?)?$|second/i.test(unit ?? "");
const perClip = (unit) => /^(videos?|requests?|units?|generations?|images?)$/i.test(unit ?? "");
/** A price only when fal's unit lets Petri say it before the run: per second or per clip. Tokens: no price, not offered. */
export async function falPrice(uid, endpoint, qty) {
  const p = await falRate(uid, endpoint);
  if (!p) return { usd: null, credits: null };
  const usd = perSecond(p.unit) ? p.rate * qty : perClip(p.unit) ? p.rate : null;
  return { usd: usd === null ? null : Math.round(usd * 1000) / 1000, credits: null, rate: p.rate, unit: p.unit, priceable: usd !== null };
}
/** One fal job: done (with its picture or clip), failed (with fal's reason), or still being made. */
export async function falCheck(uid, job) {
  const r = await call(uid, "fal.done", { query: { endpoint_id: job.endpoint, request_id: job.request, expand: "payloads", limit: "1" } });
  const it = r.ok ? r.data?.items?.[0] : null;
  if (!it || it.status_code == null) return { ...job, status: "in_progress", checkedAt: new Date().toISOString() };
  if (it.status_code === 200) return { ...job, status: "completed", url: findImage(it.json_output) ?? findUrl(it.json_output), doneAt: job.doneAt ?? new Date().toISOString() };
  const d = it.json_output?.detail;
  return { ...job, status: "failed", error: String(Array.isArray(d) ? d[0]?.msg ?? "fal couldn't make it" : d ?? "fal couldn't make it").slice(0, 160) };
}
export const falJob = (endpoint, r) => ({ studio: "fal", endpoint, request: r.data?.request_id ?? null, status: "queued", url: null, at: new Date().toISOString() });

/** The models the person's grant allows, with fal's price per second, read for free. */
export async function models(uid) {
  if ((await studioOf(uid)) === "fal") {
    const out = [];
    for (const need of ["fal.video", "fal.ref.kling", "fal.ref.wan", "fal.ref.seedance", "fal.ref.veo"]) {
      const acts = await resolver.resolveAll(uid, need).catch(() => []);
      for (const a of acts) {
        const e = a.path.replace(/^\//, "");
        const spec = FAL.video[e];
        if (!spec) continue;
        const p = await falRate(uid, e).catch(() => null);
        out.push({ actionId: a.actionId, title: spec.name, endpoint: e, refs: !!spec.refs, rate: p?.rate ?? null, unit: p?.unit ?? null, priceable: !!p && (perSecond(p.unit) || perClip(p.unit)), secs: [spec.secs(0.1), spec.secs(99)], maxImages: spec.maxImages ?? 0 });
      }
    }
    const missing = [];
    for (const [e, title] of [...Object.entries(FAL.video).filter(([e, s]) => s.refs && !out.some((x) => x.endpoint === e)).map(([e, s]) => [e, s.name]), ...Object.entries(NEWER)]) {
      const p = await falRate(uid, e).catch(() => null);
      missing.push({ endpoint: e, title, rate: p?.rate ?? null, unit: p?.unit ?? null, newer: !!NEWER[e] });
    }
    return { studio: "fal", models: out, missing };
  }
  const fits = await resolver.resolveAll(uid, "video.make");
  return { studio: "higgs", models: fits.map((a) => ({ actionId: a.actionId, title: a.title.replace(/^Text to Video Using /, ""), endpoint: a.path.replace(/^\//, ""), refs: false })), missing: [] };
}

// ---- step 5: the clip plan, one slot a line ----------------------------------------------------------
/** Each line's place on the timeline: the real voice's times when it reads this script, else by length. */
export function planOf(uid, m) {
  const lines = linesOf(m?.script);
  const look = savedLook(uid);
  const fits = voiceFits(m?.voice, lines);
  const times = fits && m.voice.times?.length === lines.length ? m.voice.times : null;
  const cps = fits && m.voice.secs ? m.voice.chars / m.voice.secs : CPS;
  let at = 0;
  const timed = lines.map((l, k) => {
    const start = times ? times[k].start : at;
    const end = times ? times[k].end : at + Math.max(1.2, l.says.length / cps + 0.25);
    at = end;
    return { ...l, start: Math.round(start * 100) / 100, end: Math.round(end * 100) / 100 };
  });
  // shots: a real screen holds while the next lines show the same screen; AI lines of one beat share a
  // clip until it reaches the model's longest clip, so no clip is paid for seconds nobody sees
  const shots = [];
  for (const l of timed) {
    const last = shots.at(-1);
    const kind = l.show === "screen" ? "screen" : "ai";
    const model = m?.models?.[String(l.i)] ?? m?.model ?? DEFAULT_MODEL;
    const spec = FAL.video[last?.model ?? model];
    const max = spec ? spec.secs(999) : 10;
    const joins = last && last.kind === kind && last.beat === l.beat && !m?.models?.[String(l.i)] && !m?.clips?.[String(l.i)] &&
      (kind === "screen" ? last.screenName === l.screen : l.end - last.start <= max + 0.3);
    if (joins) { last.lines.push(l.i); last.end = l.end; last.says += ` ${l.says}`; if (l.ai) last.ais.push(l.ai); continue; }
    shots.push({ i: l.i, lines: [l.i], beat: l.beat, label: l.label, kind, start: l.start, end: l.end, says: l.says, ais: l.ai ? [l.ai] : [], screenName: l.screen, model });
  }
  const slots = shots.map((s) => {
    const screen = s.kind === "screen" ? screenByName(uid, s.screenName) : null;
    const raw = m?.clips?.[String(s.i)] ?? null;
    const spec = FAL.video[s.model];
    const { ais, screenName, ...rest } = s;
    return { ...rest, ai: ais.length > 1 ? ais.map((a, k) => `${k ? "Then: " : ""}${a.replace(/\.?\s*$/, ".")}`).join(" ") : ais[0] ?? "", screen: screen ? { i: screen.i, name: screen.name } : screenName ? { i: null, name: screenName } : null, clip: raw ? { ...raw, older: raw.line !== s.says, takes: !!FAL.video[raw.endpoint]?.refs } : null, modelName: spec?.name ?? null, takes: !!spec?.refs, maxImages: spec?.maxImages ?? 0, clipSecs: spec ? spec.secs(s.end - s.start) : Math.ceil(s.end - s.start) };
  });
  return { sig: sigOf(lines), timed: !!times, voiceFits: fits, secs: Math.round(at * 10) / 10, look: !!look?.palette?.length, lines: timed.map(({ i, beat, label, says, show, screen, start, end }) => ({ i, beat, label, says, show, screen, start, end })), slots };
}
const slotOf = (uid, m, slot) => planOf(uid, m).slots.find((s) => s.i === Number(slot));
/** The plan with fal's price on every planned AI clip, so nothing is a surprise. */
export async function planWithPrices(uid, id) {
  const m = savedMake(uid, id) ?? {};
  const plan = planOf(uid, m);
  const studio = await studios(uid).catch(() => ({ chosen: null }));
  if (studio.chosen === "fal") {
    for (const s of plan.slots) {
      if (s.kind !== "ai") continue;
      const p = await falPrice(uid, s.model, s.clipSecs).catch(() => null);
      s.usd = p?.usd ?? null;
      s.rate = p?.rate ?? null;
      // the exact words fal will get, and how many pictures go with them
      const spec = FAL.video[s.model];
      const pics = spec?.refs ? refPictures(uid, m, spec.maxImages) : [];
      s.prompt = spec ? clipPrompt(uid, s, spec, pics) : s.ai;
      s.pics = pics.map((x) => ({ from: x.from, thumb: x.thumb ?? null, screen: x.screen ?? null }));
    }
  }
  return { ...plan, studio: studio.chosen, refs: refsOf(m), lookLine: lookLine(savedLook(uid)) };
}
export function setModel(uid, id, slot, endpoint) {
  if (!FAL.video[endpoint]) throw err("Pick one of fal's models.");
  const m = savedMake(uid, id) ?? {};
  if (slot === "all" || slot === null || slot === undefined) return saveMake(uid, id, { model: endpoint, models: {} });
  return saveMake(uid, id, { models: { ...(m.models ?? {}), [String(slot)]: endpoint } });
}

// ---- reference videos: this video, finds from the search, links, files ---------------------------------
const refDir = (uid) => { const d = `${mediaDir(uid)}/refs`; ensureDir(d); return d; };
const grab = (src, at, out) => new Promise((resolve) => {
  const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-ss", String(at), "-i", src, "-frames:v", "1", "-vf", "scale=540:-2", "-q:v", "5", out], { stdio: "ignore" });
  const t = setTimeout(() => ff.kill("SIGKILL"), 25_000);
  ff.on("close", (c) => { clearTimeout(t); resolve(c === 0 && existsSync(out)); });
  ff.on("error", () => { clearTimeout(t); resolve(false); });
});
const ytFrames = (code) => ["oar1", "oar2"].map((f) => `https://i.ytimg.com/vi/${code}/${f}.jpg`);
/** Two frames from a reference, kept on this Mac, sent to models that take reference pictures. */
async function framesFor(uid, ref, secs) {
  const out = [];
  const base = `${refDir(uid)}/${safe(ref.id)}`;
  const srcs = ref.video ? [[ref.video, Math.max(0.5, (secs ?? 20) * 0.25)], [ref.video, Math.max(1, (secs ?? 20) * 0.6)]] : ref.images?.map((u) => [u, 0]) ?? [];
  for (const [k, [src, at]] of srcs.slice(0, 2).entries()) { const f = `${base}-${k}.jpg`; if (existsSync(f) || (await grab(src, at, f))) out.push(`${safe(ref.id)}-${k}.jpg`); }
  if (!out.length && ref.poster) { const f = `${base}-0.jpg`; if (await grab(ref.poster, 0, f)) out.push(`${safe(ref.id)}-0.jpg`); }
  return out;
}
function refsOf(m) { return m?.refs ?? []; }
export async function addRef(uid, host, id, { kind, vid, url, file, name }) {
  const m = savedMake(uid, id) ?? {};
  const refs = [...refsOf(m)];
  let ref;
  if (kind === "this" || kind === "find") {
    const v = reelOf(uid, host, kind === "this" ? id : vid);
    if (!v) throw err("That video is not in your space.");
    if (refs.some((r) => r.vid === v.id)) return m;
    ref = { id: `v-${v.id}`, kind, vid: v.id, name: kind === "this" ? "This video" : v.name, poster: v.poster ?? null, platform: v.platform, video: v.video ?? null, images: v.platform === "youtube" ? ytFrames(v.code) : null, secs: v.secs ?? null };
  } else if (kind === "link") {
    const u = String(url ?? "").trim();
    if (!/^https:\/\/\S+$/.test(u)) throw err("Paste a full https link.");
    const media = /\.(mp4|mov|webm)(\?|$)/i.test(u) ? { video: u } : /\.(png|jpe?g|webp)(\?|$)/i.test(u) ? { images: [u] } : {};
    ref = { id: `l-${Date.now()}`, kind, name: name || new URL(u).hostname.replace(/^www\./, ""), url: u, ...media };
  } else if (kind === "file") {
    file = String(file ?? "");
    if (!/^[\w.-]+$/.test(file) || file.startsWith(".")) throw err("Upload the file first.");
    if (!existsSync(`${refDir(uid)}/${file}`)) throw err("Upload the file first.");
    const p = `${refDir(uid)}/${file}`;
    ref = { id: `f-${Date.now()}`, kind, name: name || "Your file", file, ...(/\.(png|jpe?g|webp)$/i.test(file) ? { images: [p] } : { video: p }) };
  } else throw err("Pick a find, a link or a file.");
  ref.on = true;
  ref.frames = await framesFor(uid, ref, ref.secs).catch(() => []);
  if (!ref.frames.length && kind === "link") ref.note = "Petri couldn't read pictures from this link, so only its address is kept.";
  refs.push(ref);
  return saveMake(uid, id, { refs });
}
export function editRef(uid, id, refId, patch) {
  const m = savedMake(uid, id) ?? {};
  const refs = refsOf(m).map((r) => (r.id === refId ? { ...r, on: patch.on !== undefined ? !!patch.on : r.on } : r)).filter((r) => !(patch.remove && r.id === refId));
  return saveMake(uid, id, { refs });
}
export const refFrame = (uid, name) => { const f = `${refDir(uid)}/${safe(name)}`; return /\.jpg$/.test(name) && existsSync(f) ? f : null; };
/** Uploads land here: a talking clip for the half route, or a reference file. */
export function uploadPath(uid, id, kind, ext) {
  const e = String(ext ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!["mp4", "mov", "webm", "m4v", "png", "jpg", "jpeg", "webp"].includes(e)) throw err("Petri takes mp4, mov, webm, png, jpg or webp.");
  const name = `${safe(id)}-${kind}-${Date.now()}.${e}`;
  return { name, path: kind === "ref" ? `${refDir(uid)}/${name}` : `${mediaDir(uid)}/${name}` };
}
export async function saveHalf(uid, id, name) {
  const f = `${mediaDir(uid)}/${name}`;
  const secs = await duration(f).catch(() => null);
  return saveMake(uid, id, { half: { file: name, secs, at: new Date().toISOString() } });
}

/** The data a model gets as pictures: frames from the references, then a few of the app's screens. */
function refPictures(uid, m, max) {
  const pics = [];
  for (const r of refsOf(m).filter((x) => x.on)) for (const f of r.frames ?? []) if (pics.length < Math.max(0, max - 2)) pics.push({ from: r.name, file: `${refDir(uid)}/${f}`, thumb: f });
  const look = savedLook(uid);
  const shots = (look?.screens ?? []).slice(0, 2);
  for (const s of shots) { const f = screenFile(uid, s.i); if (f && pics.length < max) pics.push({ from: `Your screen: ${s.name}`, file: f, screen: s.i }); }
  return pics;
}
const dataUri = (f) => `data:image/jpeg;base64,${readFileSync(f).toString("base64")}`;

/** The exact prompt for one line's clip: the line's picture, the app's look, and how to use the references. */
function clipPrompt(uid, slot, spec, pics) {
  const look = lookLine(savedLook(uid));
  const tag = (k) => (spec.refs === "@" ? `@Image${k + 1}` : spec.refs === "plain" ? `reference picture ${k + 1}` : `Image ${k + 1}`);
  const refIdx = pics.map((p, k) => (p.screen === undefined ? k : -1)).filter((k) => k >= 0);
  const scrIdx = pics.map((p, k) => (p.screen !== undefined ? k : -1)).filter((k) => k >= 0);
  const guide = spec.refs && pics.length ? ` ${refIdx.length ? `Match the style, color and pace of ${refIdx.map(tag).join(", ")}.` : ""}${scrIdx.length ? ` Any phone screen looks like the app in ${scrIdx.map(tag).join(" and ")}.` : ""}` : "";
  return `${slot.ai.replace(/\.?\s*$/, ".")}${guide} ${look} Vertical 9:16, no words on screen.`.replace(/\s+/g, " ").trim().slice(0, 2400);
}

export async function estimate(uid, id, slot, endpoint) {
  const m = savedMake(uid, id) ?? {};
  const s = slotOf(uid, m, slot);
  if (!s) throw err("No such shot.");
  if ((await studioOf(uid)) === "fal") { const spec = FAL.video[endpoint ?? s.model]; if (!spec) throw err("Pick a fal model."); return falPrice(uid, endpoint ?? s.model, spec.secs(s.end - s.start)); }
  const r = await call(uid, "video.estimate", { params: [endpoint], body: clipBody(s.ai, s.end - s.start) });
  if (!r.ok) throw Object.assign(new Error(r.error), { code: r.code });
  return priceOf(r.data, "720p", clipBody("", s.end - s.start).duration);
}
const clipBody = (prompt, secs) => ({ prompt, duration: Math.max(2, Math.min(10, Math.round(secs))), aspect_ratio: "9:16", resolution: "720" });
/** Higgsfield gives either a total, or a per-second rate for each resolution; either way, one price. */
function priceOf(d, res, secs) {
  if (d?.usd != null || d?.credits != null) return { credits: d.credits != null ? +d.credits : null, usd: d.usd != null ? +d.usd : null };
  const rates = Object.fromEntries([...String(d?.pricing_description ?? "").matchAll(/(\d+p|4K):\s*\$(\d+(?:\.\d+)?)/g)].map((x) => [x[1], +x[2]]));
  const rate = rates[res] ?? Object.values(rates)[0] ?? null;
  return { credits: null, usd: rate ? Math.round(rate * secs * 100) / 100 : null, rate };
}
/** Hides the pictures' bytes, so the page can show the full request. */
const shown = (body, pics) => JSON.parse(JSON.stringify(body, (k, v) => (typeof v === "string" && v.startsWith("data:") ? `<picture: ${pics.find((p) => v.length && p.uri === v)?.from ?? "reference"}>` : v)));

/** One line's clip, on the person's click, at the price shown. */
export async function makeClip(uid, id, slot, endpoint) {
  const m = savedMake(uid, id) ?? {};
  const s = slotOf(uid, m, slot);
  if (!s) throw err("No such shot.");
  if (s.kind !== "ai") throw err("This line shows your own screen, so it needs no clip.");
  const key = String(s.i);
  if ((await studioOf(uid)) === "fal") {
    const e = endpoint ?? s.model;
    const spec = FAL.video[e];
    if (!spec) throw err("Pick a fal model.");
    const act = (await resolver.resolveAll(uid, spec.need)).find((a) => a.path.replace(/^\//, "") === e);
    if (!act) throw err(`${spec.name} isn't in what your fal connection allows Petri to use.`);
    const pics = spec.refs ? refPictures(uid, m, spec.maxImages).map((p) => ({ ...p, uri: dataUri(p.file) })) : [];
    if (spec.needsImages && !pics.length) throw err(`${spec.name} needs at least one reference picture. Add a video you like, or your app's screens, first.`);
    const prompt = clipPrompt(uid, s, spec, pics);
    const n = spec.secs(s.end - s.start);
    const body = spec.body(prompt, n, pics.map((p) => p.uri));
    const price = await falPrice(uid, e, n);
    if (price.usd === null) throw err(`fal prices ${spec.name} by ${price.unit || "a unit Petri can't read"}, so Petri can't show the price first. Pick another model.`);
    const r = await call(uid, spec.need, { pick: act.actionId, body, timeoutMs: 90_000 });
    if (!r.ok) throw explain(r);
    const job = { ...falJob(e, r), model: spec.name, prompt, line: s.says, label: s.label, secs: n, usd: price.usd, refs: pics.map((p) => ({ from: p.from, thumb: p.thumb ?? null, screen: p.screen ?? null })), request_body: shown(body, pics) };
    return saveMake(uid, id, { clips: { ...(m.clips ?? {}), [key]: job } });
  }
  const r = await call(uid, "video.make", { pick: endpoint, body: clipBody(s.ai, s.end - s.start) });
  if (!r.ok) throw explain(r);
  const fit = (await resolver.resolveAll(uid, "video.make")).find((a) => a.actionId === endpoint);
  const job = { studio: "higgs", request: r.data?.request_id ?? r.data?.id, status: r.data?.status ?? "queued", model: fit?.title?.replace(/^Text to Video Using /, "") ?? "Higgsfield", prompt: s.ai, line: s.says, label: s.label, url: null, at: new Date().toISOString(), request_body: clipBody(s.ai, s.end - s.start) };
  return saveMake(uid, id, { clips: { ...(m.clips ?? {}), [key]: job } });
}
/** fal through One can't be asked to cancel a request yet, so stopping means Petri stops waiting; fal may still bill it. */
export function stopClip(uid, id, slot) {
  const m = savedMake(uid, id) ?? {};
  const c = m.clips?.[String(slot)];
  if (!c) throw err("No clip on that line.");
  return saveMake(uid, id, { clips: { ...m.clips, [String(slot)]: { ...c, status: "canceled", stoppedAt: new Date().toISOString() } } });
}
const findUrl = (o) => { if (!o) return null; if (typeof o === "string") return /^https:\/\/\S+\.(mp4|mov|webm)(\?|$)/i.test(o) ? o : null; for (const v of Object.values(o)) { const u = findUrl(v); if (u) return u; } return null; };
const isDone = (st) => ["completed", "failed", "nsfw", "canceled"].includes(st);
export async function clipStatus(uid, id) {
  const m = savedMake(uid, id);
  const clips = { ...(m?.clips ?? {}) };
  await Promise.all(Object.entries(clips).map(async ([k, c]) => {
    if (!c.request || c.url || isDone(c.status)) return;
    if (c.studio === "fal") { clips[k] = await falCheck(uid, c); return; }
    const r = await call(uid, "video.status", { params: [c.request] });
    if (r.ok) clips[k] = { ...c, status: r.data?.status ?? c.status, url: findUrl(r.data) ?? c.url };
  }));
  return saveMake(uid, id, { clips });
}

// ---- step 6: put together (free, on this Mac) -------------------------------------------------------
export function startCut(uid, id, { voice: which = "eleven" } = {}) {
  const m = savedMake(uid, id);
  const lines = linesOf(m?.script);
  if (!lines.length) throw err("Write the script first.");
  const half = m.route === "half" || m.half ? m.half : null;
  if (!half && which === "eleven" && !voiceFits(m.voice, lines)) throw err("Your ElevenLabs voice reads an older script. Read this one first, or make a rough cut with this Mac's voice.");
  return startJob(`cut:${uid}:${id}`, [["voice", "The voice track"], ["parts", "Clips and your screens"], ["captions", "Captions"], ["mix", "Put together, 1080×1920"]], async ({ step }) => {
    step("voice", "running");
    let voiceFile = null, times;
    if (half) {
      const f = `${mediaDir(uid)}/${half.file}`;
      const d = await duration(f);
      const total = lines.reduce((a, l) => a + l.says.length, 0);
      let at = 0;
      times = lines.map((l) => { const s = at; at += (l.says.length / total) * d; return { start: s, end: at }; });
      step("voice", { status: "done", detail: "Your own clip's sound" });
    } else {
      voiceFile = which === "mac" ? await macVoice(uid, id, lines.map((l) => l.says).join("\n")) : `${mediaDir(uid)}/${m.voice.file}`;
      times = (await lineTimes(voiceFile, lines.map((l) => l.says))).times;
      step("voice", { status: "done", detail: which === "mac" ? "This Mac's voice, a rough cut" : `${shortName(m.voice.name)}, ElevenLabs` });
    }
    const plan = planOf(uid, m);
    const lineEnd = (k) => (k === lines.length - 1 ? times[k].end + 0.4 : times[k + 1].start);
    const captions = lines.map((l, k) => ({ start: k === 0 ? 0 : times[k].start, end: lineEnd(k), text: l.says }));
    const slots = plan.slots.map((s, k) => {
      const first = s.lines[0], last = s.lines.at(-1);
      const c = s.clip?.url ? s.clip.url : null;
      const img = s.kind === "screen" && s.screen?.i !== null && s.screen?.i !== undefined ? screenFile(uid, s.screen.i, true) : null;
      return { start: k === 0 ? 0 : times[first].start, end: lineEnd(last), text: s.says, video: s.kind === "ai" ? c : null, image: img, card: s.kind === "ai" ? { label: "AI clip, not made yet", prompt: s.ai } : { label: `Your screen: ${s.screen?.name ?? "not picked"}`, prompt: "Add your screenshots in Your app's look." } };
    });
    const out = await cut({ uid, id, voice: voiceFile, slots, captions, half: half ? { file: `${mediaDir(uid)}/${half.file}`, aiHalf: m.split?.aiHalf === "bottom" ? "bottom" : "top" } : null, step });
    const made = { ...out, voice: half ? "yours" : which, sig: plan.sig, clips: slots.filter((s) => s.video).length, screens: slots.filter((s) => s.image).length, planned: slots.filter((s) => !s.video && !s.image).length, at: new Date().toISOString() };
    const now = savedMake(uid, id);
    saveMake(uid, id, { cuts: [...(now.cuts ?? []), made].slice(-8) });
    return made;
  });
}
export function cutState(uid, id) {
  const job = jobFor(`cut:${uid}:${id}`);
  return { job: job ? view(job) : null, cuts: savedMake(uid, id)?.cuts ?? [] };
}
export function setRoute(uid, id, route, split) {
  if (!["film", "ai", "half", "ask"].includes(route)) throw err("Pick how to make it.");
  return saveMake(uid, id, { route, ...(split ? { split: { aiHalf: split.aiHalf === "bottom" ? "bottom" : "top" } } : {}) });
}

// ---- an AI presenter who says the lines -----------------------------------------------------
// Each on the person's own account and only on their click:
//   fal     fal's Kling AI Avatar lip-syncs the presenter's picture to their ElevenLabs voice.
//   higgs   Higgsfield's Seedance 2.5 makes the presenter say the line in the model's own voice.
//   eleven  ElevenLabs lip-syncs the picture to their voice (creatify-aurora; Pro plan and above).
//   over    no talking clip: AI footage with the voice track over it.
const ENGINE = { eleven: "creatify-aurora", higgs: "bytedance/seedance-2.5/image-to-video" };
const PLAN_ERR = {
  paid_plan_required: "ElevenLabs makes talking video only on its Pro plan or above. Your account is on a lower plan.",
  not_enough_credits: "Your Higgsfield API balance is empty. It is separate from a higgsfield.ai plan: add funds in Higgsfield's API console, then try again.",
  "Exhausted balance": "Your fal balance is empty. Add credits at fal.ai, then try again.",
  "User is locked": "fal has paused your account, usually for an empty balance. Check your billing at fal.ai.",
};
export const explain = (r) => { const raw = JSON.stringify(r.data ?? "") + (r.error ?? ""); const k = Object.keys(PLAN_ERR).find((x) => raw.includes(x)); return k ? Object.assign(new Error(PLAN_ERR[k]), { code: k }) : Object.assign(new Error(r.error || "The app said no."), { code: r.code }); };

/** Which plan and credits the person's own accounts have, so the screen can say what will work. Free reads. */
export async function plans(uid) {
  const out = { elevenlabs: null, higgsfield: null };
  const e = await call(uid, "voice.plan", {});
  if (e.ok) out.elevenlabs = { tier: e.data?.tier ?? null, used: e.data?.character_count ?? null, limit: e.data?.character_limit ?? null, resetAt: e.data?.next_character_count_reset_unix ? new Date(e.data.next_character_count_reset_unix * 1000).toISOString() : null, video: !/^(free|starter|creator)$/i.test(e.data?.tier ?? "") };
  return out;
}

const presenterPrompt = (m) => `${String(m.script?.presenter ?? "A friendly presenter in their late twenties").replace(/[.\s]+$/, "")}, looking straight at the camera, holding an iPhone, natural light, realistic photo, vertical 9:16 frame, upper body, no text`;
export async function makePresenter(uid, id) {
  const m = savedMake(uid, id);
  if (!m?.script) throw new Error("Write the script first.");
  const prompt = presenterPrompt(m);
  if ((await studioOf(uid)) === "fal") {
    const r = await call(uid, "fal.image", { body: { prompt, image_size: "portrait_16_9", output_format: "jpeg", num_inference_steps: 8 } });
    if (!r.ok) throw explain(r);
    return saveMake(uid, id, { presenter: { ...falJob(FAL.image, r), prompt } });
  }
  const r = await call(uid, "image.make", { body: { prompt, resolution: "1k", aspect_ratio: "9:16", prompt_extend: false } });
  if (!r.ok) throw explain(r);
  return saveMake(uid, id, { presenter: { studio: "higgs", request: r.data?.request_id ?? null, status: r.data?.status ?? "queued", url: findImage(r.data), prompt, at: new Date().toISOString() } });
}
const findImage = (o) => { if (!o) return null; if (typeof o === "string") return /^https:\/\/\S+\.(png|jpe?g|webp)(\?|$)/i.test(o) ? o : null; for (const v of Object.values(o)) { const u = findImage(v); if (u) return u; } return null; };

/** About how long a line takes to say, for a price before the voice exists. */
const saySecs = (text) => Math.max(2, Math.round(String(text).length / 15));
export async function talkEstimate(uid, id, beat) {
  const m = savedMake(uid, id);
  const b = m?.script?.beats?.[beat];
  if (!b) throw new Error("No such beat.");
  if ((await studioOf(uid)) === "fal") return { ...(await falPrice(uid, FAL.talk, saySecs(b.ours))), about: true };
  const r = await call(uid, "video.estimate", { params: [ENGINE.higgs], body: { image_url: "https://example.com/p.png", prompt: b.ours, duration: Math.max(4, Math.min(15, Math.round(b.end - b.start))), resolution: "720p", generate_audio: true } });
  if (!r.ok) throw explain(r);
  return priceOf(r.data, "720p", Math.max(4, Math.min(15, Math.round(b.end - b.start))));
}

/** The beat's line in the person's chosen voice, kept beside the make. */
async function beatVoice(uid, id, m, beat) {
  if (!m.voice?.id) throw new Error("Make the voice track first, so the presenter speaks in that voice.");
  const said = await callBinary(uid, "voice.speak", { params: [m.voice.id], body: { text: m.script.beats[beat].ours, model_id: "eleven_multilingual_v2" } });
  if (!said.ok || !isMp3(said.buf, said.type)) throw Object.assign(new Error(said.error || "ElevenLabs sent no audio"), { code: said.code });
  writeFileSync(`${mediaDir(uid)}/${safe(id)}-beat${beat}.mp3`, said.buf);
  return said.buf;
}

/** One beat said by the presenter, by the engine the person picked. */
export async function makeTalk(uid, id, beat, engine) {
  const m = savedMake(uid, id);
  const b = m?.script?.beats?.[beat];
  if (!b) throw new Error("No such beat.");
  const pic = m.presenter?.url;
  if (!pic) throw new Error("Make the presenter's look first.");
  const studio = engine === "fal" || engine === "higgs" ? await studioOf(uid) : null;
  if (studio && studio !== engine) throw new Error(`You picked ${studio === "fal" ? "fal" : "Higgsfield"} to make the clips. Switch it at the top of this panel.`);
  let r;
  let talk;
  if (engine === "fal") {
    const voice = await beatVoice(uid, id, m, beat);
    r = await call(uid, "fal.talk", { body: { image_url: pic, audio_url: `data:audio/mpeg;base64,${voice.toString("base64")}`, prompt: `${m.script.presenter ?? "The presenter"}, talking to camera with natural expressions` }, timeoutMs: 90_000 });
    if (!r.ok) throw explain(r);
    talk = { ...falJob(FAL.talk, r), engine, secs: Math.round(voice.length / 16000) };
  } else if (engine === "eleven") {
    const voice = await beatVoice(uid, id, m, beat);
    const img = await fetch(pic);
    if (!img.ok) throw new Error("Couldn't fetch the presenter's picture back.");
    const ibuf = Buffer.from(await img.arrayBuffer());
    r = await call(uid, "talk.eleven", { body: { model_id: ENGINE.eleven, image: { type: "inline_base64", content_base64: ibuf.toString("base64"), mime_type: /png/.test(img.headers.get("content-type") ?? pic) ? "image/png" : "image/jpeg" }, audio: { type: "inline_base64", content_base64: voice.toString("base64"), mime_type: "audio/mpeg" }, resolution: "720p" }, timeoutMs: 60_000 });
  } else if (engine === "higgs") {
    r = await call(uid, "talk.higgs", { body: { image_url: pic, prompt: `${m.script.presenter ?? "The presenter"} talks straight to camera and says: "${b.ours}" Natural lip movement, ${b.ai}`.slice(0, 1500), duration: Math.max(4, Math.min(15, Math.round(b.end - b.start))), resolution: "720p", generate_audio: true } });
  } else throw new Error("Pick how the presenter speaks.");
  if (!r.ok) throw explain(r);
  talk ??= { engine, studio: engine === "higgs" ? "higgs" : null, request: r.data?.request_id ?? r.data?.id ?? null, status: r.data?.status ?? "queued", url: null, at: new Date().toISOString() };
  return saveMake(uid, id, { talks: { ...(m.talks ?? {}), [beat]: talk } });
}

/** Where every presenter picture and talking clip is, asked again only while one is still being made. */
export async function talkStatus(uid, id) {
  const m = savedMake(uid, id);
  if (!m) return {};
  let presenter = m.presenter;
  if (presenter?.request && !presenter.url && !isDone(presenter.status)) {
    if (presenter.studio === "fal") presenter = await falCheck(uid, presenter);
    else { const r = await call(uid, "video.status", { params: [presenter.request] }); if (r.ok) presenter = { ...presenter, status: r.data?.status ?? presenter.status, url: findImage(r.data) }; }
  }
  const talks = { ...(m.talks ?? {}) };
  await Promise.all(Object.entries(talks).map(async ([beat, t]) => {
    if (!t.request || t.url || isDone(t.status)) return;
    if (t.studio === "fal") { talks[beat] = await falCheck(uid, t); return; }
    const r = t.engine === "eleven" ? await call(uid, "talk.eleven.status", { params: [t.request] }) : await call(uid, "video.status", { params: [t.request] });
    if (r.ok) talks[beat] = { ...t, status: r.data?.status === "generating" ? "in_progress" : r.data?.status ?? t.status, url: r.data?.content_url ?? findUrl(r.data) ?? null, error: r.data?.error_message ?? null };
  }));
  return saveMake(uid, id, { presenter, talks });
}

// Second by second: what a viral video says and when. The words come from ElevenLabs speech to
// text on the person's own account (the video's file URL, never downloaded here), or from the
// transcript the scraper already returned. Their Claude Code then names the beats.
import { DATA } from "../lib/env.mjs";
import { readJson, safe, writeJson } from "../lib/files.mjs";
import { askJson, aiReady } from "../lib/ai.mjs";
import { call } from "../lib/one.mjs";
import { jobFor, startJob, view } from "../lib/jobs.mjs";
import { savedSpace } from "./space.mjs";

const fileFor = (uid, id) => `${DATA}reels/${safe(uid)}/${safe(id)}.json`;
export const savedWatch = (uid, id) => readJson(fileFor(uid, id), null);
export const reelOf = (uid, host, id) => savedSpace(uid, host)?.videos.find((v) => v.id === id) ?? null;

/** Words with times → lines a person reads: a new line at a sentence end, a pause, or 12 words. */
export function toLines(words) {
  const lines = [];
  let cur = null;
  for (const w of words) {
    if (w.type && w.type !== "word") continue;
    const text = String(w.text).trim();
    if (!text) continue;
    if (!cur || (cur.words >= 12) || (w.start - cur.end > 0.7)) { cur = { t: w.start, end: w.end, text: "", words: 0 }; lines.push(cur); }
    cur.text += (cur.text ? " " : "") + text;
    cur.end = w.end;
    cur.words++;
    if (/[.!?]$/.test(text) && cur.words >= 3) cur = null;
  }
  return lines.map((l) => ({ t: Math.round(l.t * 10) / 10, end: Math.round(l.end * 10) / 10, text: l.text }));
}
/** A transcript with no times: spread the sentences over the video's length by their words. */
function spread(text, secs) {
  const parts = String(text).split(/(?<=[.!?])\s+/).filter(Boolean);
  const total = parts.reduce((t, p) => t + p.split(/\s+/).length, 0) || 1;
  let at = 0;
  return parts.map((p) => { const d = (p.split(/\s+/).length / total) * (secs || 30); const l = { t: Math.round(at * 10) / 10, end: Math.round((at + d) * 10) / 10, text: p }; at += d; return l; });
}
function chaptersByRules(lines, secs, caption) {
  const end = secs || lines.at(-1)?.end || 30;
  const ask = lines.findLast((l) => /comment|follow|link in bio|save this|subscribe/i.test(l.text));
  const cut = [0, Math.min(3, end), end * 0.45, ask ? ask.t : end * 0.85, end];
  const names = ["Hook", "Setup", "Proof", ask ? "Ask" : "Payoff"];
  return names.map((name, i) => ({ start: Math.round(cut[i] * 10) / 10, end: Math.round(cut[i + 1] * 10) / 10, name, what: lines.find((l) => l.t >= cut[i])?.text ?? caption.slice(0, 80) })).filter((c) => c.end > c.start);
}

async function build(uid, host, id, step) {
  const v = reelOf(uid, host, id);
  if (!v) throw new Error("This video is not in your space.");
  step("words", "running");
  let lines = [];
  let source = null;
  if (v.video) {
    const r = await call(uid, "voice.transcribe", { body: { model_id: "scribe_v1", cloud_storage_url: v.video, timestamps_granularity: "word", tag_audio_events: false }, encoding: "multipart", timeoutMs: 180_000 });
    if (r.ok && Array.isArray(r.data?.words)) { lines = toLines(r.data.words); source = "ElevenLabs"; }
    else step("words", { detail: r.error });
  }
  if (!lines.length && v.transcript) { lines = spread(v.transcript, v.secs); source = "the scraper's transcript"; }
  step("words", lines.length ? { status: "done", n: lines.length, detail: `${lines.length} lines, from ${source}` } : { status: "failed", detail: v.video ? "No words came back" : "This app does not share the video file, so there is nothing to listen to" });

  step("beats", "running");
  let chapters = chaptersByRules(lines, v.secs, v.caption ?? "");
  let by = "rules";
  if (lines.length && aiReady()) {
    try {
      const a = await askJson(
        "You break a short video into its beats for a marketer who will remake the format. Use only the transcript. Answer with JSON only.",
        `Caption, in full: ${String(v.caption ?? "")}\nLength: ${v.secs ?? "?"} seconds\nTranscript (seconds: line):\n${lines.map((l) => `${l.t}: ${l.text}`).join("\n")}\n\nReturn {"chapters": [3 to 6 beats in order, each {"start": seconds, "end": seconds, "name": "1 to 3 plain words, like Hook, The list, The proof, The ask", "what": "one plain sentence: what the creator does here and why it keeps people watching"}]}`,
      );
      const cs = (a.chapters ?? []).filter((c) => Number.isFinite(+c.start) && c.name).map((c) => ({ start: +c.start, end: +c.end, name: String(c.name), what: String(c.what ?? "") }));
      if (cs.length >= 3) { chapters = cs; by = "claude"; }
    } catch { /* rules stand */ }
  }
  step("beats", { status: "done", n: chapters.length, detail: by === "claude" ? "Named by your Claude Code" : "Split by rules" });
  const out = { id, source, lines, chapters, by, builtAt: new Date().toISOString() };
  writeJson(fileFor(uid, id), out);
  return out;
}

export function startWatch(uid, host, id) { return startJob(`watch:${uid}:${id}`, [["words", "Write down every word, with its second"], ["beats", "Name the beats"]], ({ step }) => build(uid, host, id, step)); }
export function watchState(uid, host, id) {
  const job = jobFor(`watch:${uid}:${id}`);
  const data = savedWatch(uid, id);
  if (job?.status === "running") return { status: "running", job: view(job), data };
  if (data) return { status: "ready", job: job ? view(job) : null, data };
  if (job?.status === "failed") return { status: "failed", job: view(job), data: null };
  return { status: "none", job: null, data: null };
}

// The brief: what Petri understood from the site, in a shape the person can check and fix before
// anything is searched. Claude (their own Claude Code) drafts it from the pages that were read and
// must name, for every line, the page it came from. The person's edits are saved over the draft.
//
//   features   what the site says the product does (facts, each with its pages)
//   topics     what Petri searches for: a name, its phrases (YouTube, TikTok) and hashtags
//              (Instagram). A topic comes from a feature, or the person makes one ("yours").
//   markets    countries the person sells in, any of the 195, each with its price when the site lists one
//
// Briefs saved before topics existed (one list of phrase groups, one list of hashtags) are read
// into topics on the way out, so they keep working; the next save writes the new shape.
import { readFileSync } from "node:fs";
import { APP, DATA } from "../lib/env.mjs";
import { readJson, safe, writeJson } from "../lib/files.mjs";
import { askJson, aiReady } from "../lib/ai.mjs";

const fileFor = (uid, host) => `${DATA}briefs/${safe(uid)}/${safe(host)}.json`;
const scanFile = (uid, host) => `${DATA}scans/${safe(uid)}/${safe(host)}.json`;
const clean = (a) => (Array.isArray(a) ? a.map((x) => String(x ?? "").trim()).filter(Boolean) : []);
const uniq = (xs) => { const seen = new Set(); return xs.filter((x) => { const k = x.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }); };
const tagsOf = (a) => uniq(clean(a).map((h) => h.replace(/^#+/, "").replace(/\s+/g, "").toLowerCase()).filter(Boolean));
const slug = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

/** Every country, from the app's own list (one list for the page and the server). */
const WORLD = JSON.parse(readFileSync(APP + "src/lib/countries.json", "utf8"));
const NAMES = Object.fromEntries(WORLD.countries.map((c) => [c.code, c.name]));
export const COUNTRY_CODES = new Set(Object.keys(NAMES));
export const marketName = (code) => NAMES[code] ?? code;

// ---- the shape ----------------------------------------------------------------------------------
function cleanTopic(t, i) {
  const name = String(t?.name ?? "").trim().slice(0, 48);
  if (!name) return null;
  const sug = t.suggest && typeof t.suggest === "object" ? { phrases: uniq(clean(t.suggest.phrases)).slice(0, 6), hashtags: tagsOf(t.suggest.hashtags).slice(0, 6) } : null;
  return {
    id: String(t.id || slug(name) || `t${i}`).slice(0, 48), name, from: clean(t.from).slice(0, 6), feature: t.feature ? String(t.feature).slice(0, 48) : null,
    star: !!t.star, yours: !!t.yours, on: t.on !== false, phrases: uniq(clean(t.phrases).map((p) => p.replace(/[“”"]/g, "").slice(0, 80))).slice(0, 10), hashtags: tagsOf(t.hashtags).slice(0, 10),
    ...(sug && (sug.phrases.length || sug.hashtags.length) ? { suggest: sug } : {}),
  };
}

/** Hashtags from a brief saved before topics: each goes to the topic whose words it shares most, the rest evenly. */
function spreadTags(topics, tags) {
  if (!topics.length) return;
  const per = Math.ceil(tags.length / topics.length);
  const words = topics.map((t) => new Set([t.name, ...t.phrases].join(" ").toLowerCase().match(/[a-z]{3,}/g) ?? []));
  const score = (tag, i) => [...words[i]].reduce((s, w) => s + (tag.includes(w) ? w.length : 0), 0);
  const left = [];
  for (const tag of tags) {
    const best = topics.map((t, i) => ({ i, s: score(tag, i) })).filter((x) => x.s > 0 && topics[x.i].hashtags.length < per).sort((a, b) => b.s - a.s)[0];
    if (best) topics[best.i].hashtags.push(tag); else left.push(tag);
  }
  for (const tag of left) topics.reduce((m, t) => (t.hashtags.length < m.hashtags.length ? t : m), topics[0]).hashtags.push(tag);
}

/** Topics from an old brief: one per phrase group whose feature is still on, the hashtags spread over them. */
function topicsFromOld(b) {
  const features = Array.isArray(b.features) ? b.features : [];
  const byName = new Map(features.map((f) => [String(f.name ?? "").toLowerCase(), f]));
  const topics = [];
  for (const [i, g] of (Array.isArray(b.phrases) ? b.phrases : []).entries()) {
    const f = byName.get(String(g.feature ?? "").toLowerCase());
    if (f && f.on === false) continue;
    const t = cleanTopic({ name: g.feature || "Your product", from: f?.from ?? [], feature: f?.name ?? null, star: !!f?.star, yours: !f || !clean(f.from).length, phrases: g.items, hashtags: [] }, i);
    if (t && !topics.some((x) => x.id === t.id)) topics.push(t);
  }
  const tags = tagsOf(b.hashtags);
  if (!topics.length && tags.length) topics.push({ id: "your-product", name: "Your product", from: [], feature: null, star: true, yours: true, phrases: [], hashtags: [] });
  spreadTags(topics, tags);
  return topics;
}

/** Any brief (a draft, a saved one, an old one, a page's edit) in today's shape. */
export function shape(b = {}) {
  const topics = Array.isArray(b.topics) ? b.topics.map(cleanTopic).filter(Boolean) : topicsFromOld(b);
  const ids = new Set();
  for (const t of topics) { while (ids.has(t.id)) t.id = `${t.id}-2`; ids.add(t.id); }
  return {
    kind: b.kind ? String(b.kind).trim().slice(0, 40) : null,
    offer: String(b.offer ?? "").slice(0, 600), offerFrom: clean(b.offerFrom).slice(0, 6),
    features: (b.features ?? []).map((f) => ({ name: String(f.name ?? "").slice(0, 48), what: String(f.what ?? "").slice(0, 240), from: clean(f.from).slice(0, 4), on: f.on !== false, star: !!f.star })).filter((f) => f.name).slice(0, 30),
    topics: topics.slice(0, 24),
    audience: uniq(clean(b.audience)).slice(0, 16),
    markets: (b.markets ?? []).map((m) => ({ code: String(m.code ?? "").toUpperCase(), price: String(m.price ?? "").slice(0, 80), from: m.from ?? null, on: m.on !== false }))
      .filter((m, i, all) => COUNTRY_CODES.has(m.code) && all.findIndex((x) => x.code === m.code) === i).map((m) => ({ ...m, name: marketName(m.code) })).slice(0, 195),
    rivals: (b.rivals ?? []).map((r) => ({ name: String(r?.name ?? r ?? "").trim().slice(0, 40), from: r?.from ?? null })).filter((r) => r.name).slice(0, 24),
    leaveOut: uniq(clean(b.leaveOut)).slice(0, 12),
    language: /^[a-z]{2}$/.test(b.language) ? b.language : "en",
    rivalVideos: b.rivalVideos !== false,
    by: b.by ?? "claude",
    // the same words in the shape older readers know: one group per topic, every hashtag once
    phrases: topics.filter((t) => t.phrases.length).map((t) => ({ feature: t.name, items: t.phrases })),
    hashtags: uniq(topics.flatMap((t) => t.hashtags)),
  };
}

// ---- the draft ----------------------------------------------------------------------------------
/** Claude's first draft, from the pages read. Every line names the page it came from. */
export async function draftBrief(scan) {
  const pages = (scan.pages ?? []).filter((p) => p.status === "read");
  const paths = new Set(pages.map((p) => p.path));
  const home = pages.find((p) => p.path === "/") ?? pages[0] ?? {};
  const keywords = clean(scan.learned?.keywords);
  const fallback = shape({
    by: "rules",
    offer: home.probe?.h1?.text ? `${home.probe.h1.text} ${home.probe.sub?.text ?? ""}`.trim() : scan.learned?.offer ?? "",
    offerFrom: ["/"], features: [], audience: clean(scan.learned?.audience), markets: [], rivals: [], leaveOut: [],
    topics: keywords.length ? [{ name: "Your product", from: ["/"], star: true, phrases: keywords.slice(0, 4), hashtags: keywords.slice(0, 6).map((k) => k.toLowerCase().replace(/[^a-z0-9]/g, "")) }] : [],
    rivalVideos: false,
  });
  if (!aiReady() || !pages.length) return fallback;
  const body = pages.map((p) => `=== PAGE ${p.path}\nTitle: ${p.title ?? ""}\nHeadings: ${(p.headings ?? []).join(" | ")}\n${String(p.text ?? p.description ?? "").slice(0, 2600)}`).join("\n\n");
  const a = await askJson(
    "You read a company's own web pages and write a brief a marketer will check. Use only what the pages say. Every item names the page path it came from, exactly as given after PAGE. Plain English, no marketing words. Answer with JSON only.",
    `Site: ${scan.host}\n\n${body}\n\nReturn {
"kind": "what the product is in 2 or 3 plain words, sentence case, no brand name, e.g. Budgeting app",
"offer": "what they sell and to whom, one or two plain sentences, only facts from the pages",
"offerFrom": ["page paths"],
"features": [every distinct product feature the pages describe, 6 to 14 of them: {"name": "2 to 4 words", "what": "one plain sentence with the page's own facts (numbers, limits, plan)", "from": ["page paths"], "core": true if it is one of the 3 things the home page leads with}],
"topics": [the 4 to 6 features a viewer is most likely to search videos for, the 3 the home page leads with first: {"name": "the feature's name, exactly as in features", "from": ["page paths"], "lead": true for the 3 the home page leads with, "phrases": ["2 to 3 phrases a viewer types on YouTube or TikTok to find videos about this, 2 to 5 words"], "hashtags": ["2 hashtags creators in this space really use for it, lowercase, no #"]}],
"audience": ["3 to 6 kinds of buyer the pages name, 1 to 5 words each"],
"markets": [countries with their own price on the pages: {"code": "ISO 2-letter", "price": "the price as written, e.g. $39.99 a year · $4.99 a month", "from": "page path"}],
"rivals": [products the pages compare themselves with or name: {"name": "...", "from": "page path"}],
"leaveOut": ["2 to 4 nearby topics a video search would pull in that are NOT this product, 1 to 4 words each"],
"language": "the site's language, ISO code"
}`,
    "sonnet",
  );
  const okPath = (xs) => clean(xs).filter((x) => paths.has(x));
  const features = (a.features ?? []).map((f) => ({ name: String(f.name ?? "").slice(0, 40), what: String(f.what ?? "").slice(0, 220), from: okPath(f.from).slice(0, 3), on: true, star: !!f.core })).filter((f) => f.name);
  const fname = new Map(features.map((f) => [f.name.toLowerCase(), f.name]));
  return shape({
    by: "claude",
    kind: a.kind,
    offer: String(a.offer ?? fallback.offer).slice(0, 400),
    offerFrom: okPath(a.offerFrom).length ? okPath(a.offerFrom) : ["/"],
    features,
    topics: (a.topics ?? []).map((t) => ({ name: t.name, from: okPath(t.from), feature: fname.get(String(t.name ?? "").toLowerCase()) ?? null, star: !!t.lead, yours: false, phrases: clean(t.phrases).slice(0, 4), hashtags: t.hashtags })).filter((t) => t.name && t.phrases.length).slice(0, 8),
    audience: clean(a.audience).slice(0, 8),
    markets: (a.markets ?? []).filter((m) => m?.code && COUNTRY_CODES.has(String(m.code).toUpperCase())).map((m) => ({ code: String(m.code).toUpperCase(), price: String(m.price ?? ""), from: paths.has(m.from) ? m.from : null, on: true })).slice(0, 12),
    rivals: (a.rivals ?? []).filter((r) => r?.name).map((r) => ({ name: String(r.name).slice(0, 40), from: paths.has(r.from) ? r.from : null })).slice(0, 14),
    leaveOut: clean(a.leaveOut).slice(0, 6),
    language: String(a.language ?? "en").slice(0, 2).toLowerCase(),
    rivalVideos: true,
  });
}

// ---- reading and saving -------------------------------------------------------------------------
/** The brief as the person last left it, else the draft from the read. A brief without its kind gets one, once. */
export function getBrief(uid, host, scan) {
  const saved = readJson(fileFor(uid, host), null);
  const base = saved ?? scan?.brief;
  if (!base) return null;
  const out = { ...shape(base), edited: !!saved, savedAt: saved?.savedAt ?? null };
  if (!out.kind) fillKind(uid, host, out);
  return out;
}

/** Save the person's edits. Only the known fields, each cleaned; a kind the page didn't send is kept. */
export function saveBrief(uid, host, b) {
  const prev = readJson(fileFor(uid, host), null);
  const out = { ...shape({ ...b, kind: b?.kind || prev?.kind || null }), savedAt: new Date().toISOString() };
  writeJson(fileFor(uid, host), out);
  return { ...out, edited: true };
}

// ---- the kind: "Budgeting app", for the rail; drafted once for briefs that came before it ----------
const filling = new Map();
function fillKind(uid, host, brief) {
  const key = `${uid}:${host}`;
  if (!aiReady() || !brief.offer || (filling.has(key) && Date.now() - filling.get(key) < 10 * 60_000)) return;
  filling.set(key, Date.now());
  askJson(
    "You name what kind of product a company sells, for a label under its name. Answer with JSON only.",
    `What they sell: ${brief.offer}\nIts features: ${brief.features.map((f) => f.name).join("; ")}\n\nReturn {"kind": "2 or 3 plain words, sentence case, no brand name, e.g. Budgeting app or CRM for agencies"}`,
  ).then((a) => {
    const kind = String(a?.kind ?? "").trim().replace(/[.!]+$/, "").slice(0, 40);
    if (!kind || kind.split(/\s+/).length > 5) return;
    const file = fileFor(uid, host);
    const saved = readJson(file, null);
    if (saved) { if (!saved.kind) writeJson(file, { ...saved, kind }); return; }
    const scan = readJson(scanFile(uid, host), null);
    if (scan?.brief && !scan.brief.kind) { scan.brief.kind = kind; writeJson(scanFile(uid, host), scan, { secret: true }); }
  }).catch((e) => console.log("[petri] kind:", e?.message ?? e));
}

/** More phrases and the hashtags people use, for a topic the person made. Claude, on demand. */
export async function suggestFor(uid, host, scan, t = {}) {
  const name = String(t.name ?? "").trim().slice(0, 48);
  if (!name) throw Object.assign(new Error("Name the topic first."), { status: 400 });
  if (!aiReady()) throw Object.assign(new Error("Claude Code isn't on this computer, so Petri can't suggest phrases."), { status: 409 });
  const brief = getBrief(uid, host, scan);
  const have = new Set([...clean(t.phrases), ...tagsOf(t.hashtags)].map((x) => x.toLowerCase()));
  const a = await askJson(
    "You suggest what people type to find short videos about one topic, and the hashtags creators use for it. Plain words people really search. Answer with JSON only.",
    `The company: ${brief?.offer ?? host}\nThe topic: ${name}${t.what ? `\nWhat it is: ${String(t.what).slice(0, 240)}` : ""}${clean(t.phrases).length ? `\nPhrases it has: ${clean(t.phrases).join("; ")}` : ""}\nDoes not count: ${(brief?.leaveOut ?? []).join("; ") || "nothing named"}\n\nReturn {"phrases": ["3 or 4 more phrases a viewer types on YouTube or TikTok to find videos about this topic, 2 to 5 words, lowercase"], "hashtags": ["2 or 3 hashtags creators use for it, lowercase, no #"]}`,
  );
  return {
    phrases: uniq(clean(a.phrases).map((p) => p.replace(/[“”"]/g, "").slice(0, 80))).filter((p) => !have.has(p.toLowerCase())).slice(0, 4),
    hashtags: tagsOf(a.hashtags).filter((h) => !have.has(h)).slice(0, 3),
  };
}

/**
 * What the search looks for, from the brief: each topic's phrases and hashtags, taken in turns so a
 * small search still covers every topic (topics that lead go first), and the rivals' names when the
 * person wants videos that name them.
 */
export function termsOf(brief) {
  const b = shape(brief);
  // topics the person turned off are kept in the brief but not searched
  const topics = b.topics.filter((t) => t.on !== false).sort((x, y) => (y.star ? 1 : 0) - (x.star ? 1 : 0));
  const turns = (key) => { const out = []; for (let i = 0; i < 10; i++) for (const t of topics) { const w = t[key][i]; if (w && !out.some((o) => o.toLowerCase() === w.toLowerCase())) out.push(w); } return out; };
  return {
    phrases: turns("phrases"), hashtags: turns("hashtags"), rivals: b.rivalVideos ? b.rivals.map((r) => r.name) : [],
    markets: b.markets.filter((m) => m.on).map((m) => m.code),
    topic: b.offer, off: b.leaveOut.join("; "),
    features: topics.map((t) => t.name),
    language: b.language,
  };
}

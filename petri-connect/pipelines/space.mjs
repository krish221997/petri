// A person's space: the short videos that broke out for people who make videos about what they
// sell, and everyone Petri measured to find them. Built live on their own grant, one lane per app:
//
//   find      search the app with the brief's phrases and hashtags, sized by the person's plan
//   topic     their Claude Code drops what is off topic or in another language, BEFORE paying to measure
//   measure   each creator's last 30 posts; their usual = the middle (median) of the others
//   rule      a breakout is RULE.over × usual, usual ≥ RULE.usual, ≥ RULE.liked liked, ≥ 1 comment
//   label     the app's own "made with AI" label; their Claude Code looks at 3 frames of each breakout
//   formats   their Claude Code names the formats and reads each hook
//
// Spend is the person's own (Apify bills their account). Every Apify run carries Apify's own cap:
// never under $0.50 (Apify refuses a run with a smaller limit), never more than what is left of the
// person's limit or of their Apify month, whichever is less. A limit is only a ceiling; Apify
// charges for what a run returns. When less than $0.50 is left, the run is skipped and says why.
//
// "Search for more" (startMore) adds to a saved space: TikTok, more videos on the same topics, new
// phrases, or six months back. It skips videos it has seen and creators it has measured.
import { existsSync, readFileSync, rmSync } from "node:fs";
import { DATA } from "../lib/env.mjs";
import { readJson, safe, writeJson } from "../lib/files.mjs";
import { askJson, aiReady } from "../lib/ai.mjs";
import { call, connections, titleOf } from "../lib/one.mjs";
import { jobFor, startJob, view } from "../lib/jobs.mjs";
import { cachedScan } from "./scan.mjs";
import { getBrief, termsOf } from "./brief.mjs";
import { PLATFORMS, daysAgo, igTagPlan, median, ytAiLabel } from "./reels.mjs";
import { fitCheck } from "./fit.mjs";

export const RULE = { over: 5, usual: 300, liked: 0.005, comments: 1, history: 5 };
/** Apify's own prices on its Free plan, per 1,000 results; X per read. */
export const PRICES = { instagram: 2.6, tiktok: 3.7, xPost: 0.005, xUser: 0.01 };
export const LIMITS = { minVideos: 50, minCreators: 5, maxVideos: 3000, maxCreators: 400 };
/** Apify won't start a run whose limit is under this. */
export const APIFY_MIN_RUN = 0.5;
const WEIGHT = { videos: { youtube: 4, instagram: 3, tiktok: 3, x: 2 }, creators: { youtube: 6, instagram: 4, tiktok: 4, x: 1 } };
const POSTS = 30;
/** What Petri finds and shows: breakouts only (finds.mjs). */
export const FINDS = ["breakout"];
/** Creator sizes by followers: at least, and under (null: no top). */
export const SIZES = { small: [0, 10_000], growing: [10_000, 100_000], established: [100_000, 1_000_000], big: [1_000_000, null] };
export const DEPTHS = { quick: { videos: 300, creators: 40 }, standard: { videos: 1000, creators: 140 }, deep: { videos: 2000, creators: 280 } };
/** The ways to search for more after a search. */
export const MORE = ["tiktok", "deeper", "phrases", "further"];

const fileFor = (uid, host) => `${DATA}spaces/${safe(uid)}/${safe(host)}.json`;
export const savedSpace = (uid, host) => readJson(fileFor(uid, host), null);
/** Every video id a space's searches have returned, so a search for more skips them. Kept beside the space, not in it. */
const seenFile = (uid, host) => `${DATA}spaces/${safe(uid)}/seen/${safe(host)}.json`;
const uniq = (xs) => [...new Set(xs)];
const cents = (x) => Math.round(x * 100) / 100;
const money = (x) => `$${(Math.max(0, x)).toFixed(2)}`;

// ---- the plan and what it costs -------------------------------------------------------------
const sizesIn = (range) => {
  const lo = Math.max(0, +range?.[0] || 0), hi = +range?.[1] || null;
  return Object.entries(SIZES).filter(([, [a, b]]) => (b === null || b > lo) && (hi === null || a < hi)).map(([s]) => s);
};
/** The follower range the sizes cover, for screens that still read one range. */
const rangeOf = (sizes) => {
  const r = sizes.map((s) => SIZES[s]);
  return [Math.min(...r.map((x) => x[0])), r.some((x) => x[1] === null) ? null : Math.max(...r.map((x) => x[1]))];
};

/**
 * A plan from the page, cleaned. Plans saved before v10 had one `language` and one follower range;
 * they come out with `languages` and `sizes`, and every plan still carries `language` (the first)
 * and `followers` (the range the sizes cover) for the screens that read those.
 */
export function cleanPlan(p = {}) {
  const apps = uniq((Array.isArray(p.apps) ? p.apps : ["youtube", "instagram", "tiktok"]).filter((a) => PLATFORMS[a]));
  const n = (x, lo, hi, d) => Math.max(lo, Math.min(hi, Math.round(Number.isFinite(+x) ? +x : d)));
  const languages = uniq((Array.isArray(p.languages) && p.languages.length ? p.languages : [p.language]).map((l) => String(l ?? "").toLowerCase()).filter((l) => /^[a-z]{2}$/.test(l))).slice(0, 10);
  if (!languages.length) languages.push("en");
  let sizes = Array.isArray(p.sizes) ? Object.keys(SIZES).filter((s) => p.sizes.includes(s)) : Array.isArray(p.followers) ? sizesIn(p.followers) : ["small", "growing"];
  if (!sizes.length) sizes = Object.keys(SIZES);
  return {
    apps, markets: uniq((Array.isArray(p.markets) ? p.markets : []).map((m) => String(m).toUpperCase()).filter((m) => /^[A-Z]{2}$/.test(m))).slice(0, 60),
    languages, language: languages[0],
    windowDays: [30, 90, 180].includes(+p.windowDays) ? +p.windowDays : 90,
    videos: n(p.videos, LIMITS.minVideos, LIMITS.maxVideos, 1000), creators: n(p.creators, LIMITS.minCreators, LIMITS.maxCreators, 140),
    sizes, followers: rangeOf(sizes),
    capUsd: Math.max(1, Math.min(500, +p.capUsd || 15)),
  };
}
export function allocate(plan) {
  const share = (kind, total) => {
    const w = plan.apps.reduce((t, a) => t + WEIGHT[kind][a], 0) || 1;
    const out = Object.fromEntries(plan.apps.map((a) => [a, Math.floor((total * WEIGHT[kind][a]) / w)]));
    out[plan.apps[0]] += total - Object.values(out).reduce((t, x) => t + x, 0);
    return out;
  };
  const v = share("videos", plan.videos), c = share("creators", plan.creators);
  return Object.fromEntries(plan.apps.map((a) => [a, { videos: v[a], creators: c[a] }]));
}
/**
 * What finding `videos` and measuring `creators` (their last 30 posts each) costs on one app.
 * Instagram searches every hashtag kept (`tags`), at least 5 reels each, so it is priced on the reels
 * Apify returns for them; with `tags` unknown it is priced on `videos`.
 */
export const priceOf = (a, videos, creators, tags = null) => cents(
  a === "instagram" && tags === 0 ? 0 // no hashtags on: Instagram has nothing to search
    : a === "instagram" ? (((tags == null ? videos : igTagPlan(videos, tags).results) + creators * POSTS + creators) * PRICES.instagram) / 1000
    : a === "tiktok" ? ((videos + creators * POSTS) * PRICES.tiktok) / 1000
      : a === "x" ? videos * PRICES.xPost + creators * (PRICES.xUser + POSTS * PRICES.xPost) : 0,
);
const minutesFor = (videos, creators) => Math.max(2, Math.round(2 + videos / 250 + creators / 40));
/** A plan priced per app. `tags`: how many hashtags Instagram will search (the brief's, on topics only). */
export function quote(plan, { tags = null } = {}) {
  const al = allocate(plan);
  const per = {};
  for (const [a, { videos, creators }] of Object.entries(al)) per[a] = { videos, creators, usd: priceOf(a, videos, creators, a === "instagram" ? tags : null), searches: a === "youtube" ? Math.ceil(videos / 40) : null, ...(a === "instagram" && tags != null ? { hashtags: tags } : {}) };
  const usd = cents(Object.values(per).reduce((t, x) => t + x.usd, 0));
  return { per, usd, minutes: minutesFor(plan.videos, plan.creators) };
}
/** Quick, Standard, Deep and the smallest search, priced for the same apps. */
export const depthQuotes = (plan, opts = {}) => Object.fromEntries([...Object.entries(DEPTHS), ["min", { videos: LIMITS.minVideos, creators: LIMITS.minCreators }]].map(([id, d]) => [id, quote({ ...plan, ...d }, opts).usd]));

/**
 * What stopped an app, in plain words, and the one fix (connect, reconnect, retry, wait, credits,
 * apify, limit). The provider's raw answer (HTML pages, OAuth jargon) never reaches the screen.
 */
export function plainError(app, raw, code = null) {
  if (!raw) return null;
  const s = String(raw);
  const name = PLATFORMS[app]?.label ?? app;
  const owner = app === "youtube" ? "Google" : app === "x" ? "X" : "Apify";
  if (code === "not_connected" || /not connected|connect \w+ on one/i.test(s)) return { cause: `${app === "youtube" ? "YouTube" : owner} isn't connected on One`, fix: "connect" };
  if (code === "not_allowed" || /outside what you allowed|not in what you allowed/i.test(s)) return { cause: `Your One grant doesn't cover ${owner} for this`, fix: "connect" };
  if (/invalid authentication|invalid_grant|unauthori[sz]ed|\b401\b|invalid credentials|access token|login cookie/i.test(s)) return { cause: `${owner} turned down the sign-in`, fix: "reconnect" };
  if (/quota/i.test(s)) return { cause: "YouTube's searches for today ran out", fix: "wait" };
  if (/credits? (are )?(depleted|exhausted|used up)|no credits|\b402\b/i.test(s)) return { cause: `${name} has no credits left`, fix: "credits" };
  if (/minimum of \$?0\.5|less than the allowed minimum/i.test(s)) return { cause: "Apify needs at least $0.50 a run", fix: "retry" };
  if (/left (on Apify this month|of your \$)/i.test(s)) return { cause: s.replace(/^Skipped:\s*/i, "").split(",")[0], fix: /Apify this month/i.test(s) ? "apify" : "limit" };
  if (/monthly usage|usage limit|hard limit|exceeded .*limit|not enough .*(credit|balance)/i.test(s)) return { cause: "Your Apify month is used up", fix: "apify" };
  if (/rate limit|\b429\b|too many requests/i.test(s)) return { cause: `${owner} asked Petri to slow down`, fix: "retry" };
  if (/still running after/i.test(s)) return { cause: `${name} took too long`, fix: "retry" };
  if (/scraper stopped|aborted|timed[-_ ]?out/i.test(s)) return { cause: `${name}'s scraper stopped early`, fix: "retry" };
  if (/<!doctype|<html/i.test(s)) return { cause: `${owner} sent back an error page`, fix: "retry" };
  const words = s.replace(/^[^:]{0,40}:\s*/, "").replace(/<[^>]+>/g, " ").replace(/https?:\S+/g, "").replace(/\s+/g, " ").trim();
  const first = (words.split(/(?<=[.!?])\s/)[0] ?? "").replace(/[.!?]+$/, "").slice(0, 90);
  return { cause: first ? `${name} answered: ${first}` : `${name} stopped`, fix: "retry" };
}

// ---- what the person's apps say: Apify's month, X's credits -------------------------------------------
const balances = new Map();
/** What is left of the person's Apify plan this month, read on their grant (a free read). Kept a minute. */
export async function apifyBalance(uid, { fresh = false } = {}) {
  const c = balances.get(uid);
  if (!fresh && c && Date.now() - c.at < 60_000) return c.value;
  const r = await call(uid, "apify.limits", { params: ["me"], timeoutMs: 20_000 });
  if (!r.ok) throw Object.assign(new Error(r.error || "Apify didn't answer"), { code: r.code ?? null, status: r.code === "not_connected" ? 409 : r.code === "not_allowed" ? 403 : 502 });
  const d = r.data?.data ?? r.data ?? {};
  const limitUsd = Number(d.limits?.maxMonthlyUsageUsd), usedUsd = Number(d.current?.monthlyUsageUsd);
  if (!Number.isFinite(limitUsd) || !Number.isFinite(usedUsd)) throw Object.assign(new Error("Apify didn't say what is left this month"), { status: 502 });
  const value = { usedUsd: cents(usedUsd), limitUsd: cents(limitUsd), leftUsd: cents(Math.max(0, limitUsd - usedUsd)), resetsAt: d.monthlyUsageCycle?.endAt ?? null };
  balances.set(uid, { at: Date.now(), value });
  return value;
}

/** X has no credits when its last answer to this person was 402, or the space's X lane said so. */
export function appStates(uid, host) {
  let last = null;
  const file = DATA + "calls.jsonl";
  if (existsSync(file)) {
    for (const line of readFileSync(file, "utf8").split("\n")) {
      if (!line.includes('"platform":"x"') || !line.includes(`"uid":"${uid}"`)) continue;
      try { last = JSON.parse(line); } catch { /* a torn line */ }
    }
  }
  const lane = savedSpace(uid, host)?.apps?.x;
  const fromLane = /\b402\b|credits? (are )?(depleted|exhausted|used up)|no credits/i.test(lane?.error ?? "");
  const noCredits = last ? last.status === 402 : fromLane;
  return { x: { noCredits, at: noCredits ? last?.at ?? null : null, lastStatus: last?.status ?? null } };
}

// ---- topic: drop what is off topic or in another language, before measuring ---------------------
async function topicCheck(videos, terms, languages) {
  if (!videos.length || !aiReady()) return new Map(videos.map((v) => [v.id, { keep: true }]));
  const out = new Map();
  for (let i = 0; i < videos.length; i += 120) {
    const chunk = videos.slice(i, i + 120);
    const list = chunk.map((v) => `${v.id} | ${String(v.caption).replace(/\s+/g, " ").slice(0, 220)}`).join("\n");
    try {
      const a = await askJson(
        "You check if short videos are about a company's space, from their captions only. Answer with JSON only.",
        `The company: ${terms.topic}\nIts topics: ${terms.features.join("; ")}\nDoes not count: ${terms.off || "nothing named"}\nWanted languages: ${languages.join(", ")}\n\nVideos (id | caption):\n${list}\n\nReturn {"v": [one per video: {"id": "...", "on": true if it is about the problem this company solves or this kind of product, "lang": "ISO code of the caption's language", "why": "if on is false, 3 to 7 plain words"}]}`,
      );
      for (const r of a.v ?? []) out.set(r.id, { keep: !!r.on && (!r.lang || languages.includes(r.lang)), why: r.on ? (r.lang && !languages.includes(r.lang) ? "Not in your languages" : null) : String(r.why ?? "Not about your space").slice(0, 60), lang: r.lang ?? null });
    } catch { for (const v of chunk) out.set(v.id, { keep: true }); }
  }
  for (const v of videos) if (!out.has(v.id)) out.set(v.id, { keep: true });
  return out;
}

// ---- formats and hooks -------------------------------------------------------------------------
async function formatsOf(videos, terms) {
  if (!videos.length || !aiReady()) return { kinds: [], by: new Map() };
  const list = videos.map((v) => `${v.id} | ${v.platform} | ${v.views} views | ${v.over}× usual | ${v.fit ? `person: ${v.fit.person}; screen: ${v.fit.screen}; text on screen: ${v.fit.text}` : ""} | ${String(v.caption).replace(/\s+/g, " ").slice(0, 240)}`).join("\n");
  try {
    const a = await askJson(
      "You group short videos by FORMAT (how they are made and told), for a marketer. Use only the text given. Answer with JSON only.",
      `The company: ${terms.topic}\n\nVideos (id | app | views | times usual | what is on screen | caption):\n${list}\n\nReturn {"kinds": [2 to 5 formats, each {"id": "kebab-id", "name": "3 to 6 plain words, e.g. Budget my paycheck with me", "what": "one plain sentence"}], "v": [one per video: {"id": "...", "kind": "a kind id", "hook": "the opening line, at most 12 words, in the creator's own words", "sells": true if it is about an app or a product like this company's}]}`,
      "sonnet",
    );
    const kinds = (a.kinds ?? []).filter((k) => k?.id && k?.name).slice(0, 5);
    return { kinds, by: new Map((a.v ?? []).map((r) => [r.id, r])) };
  } catch { return { kinds: [], by: new Map() }; }
}

/** Why a video that looked viral was not counted. */
function flagOf(v) {
  if (v.others < RULE.history) return "Too little history";
  if (v.usual < RULE.usual) return "Too little history";
  if (v.likes === null) return "Likes hidden";
  if ((v.comments ?? 0) <= 2 && v.lr < RULE.liked) return "Views, no reactions";
  if (v.lr < RULE.liked) return "Few likes for the views";
  if ((v.comments ?? 0) < RULE.comments) return "No comments";
  return null;
}

// ---- who gets measured -------------------------------------------------------------------------
/**
 * Which creators to measure (their last 30 posts each, which is what a search pays for), from the
 * on-topic videos found. One candidate per creator: { key, views: their best on-topic video,
 * followers: known before measuring, or null }.
 *
 * When the follower count is known (TikTok's search answer carries it, YouTube's is one free read on
 * the person's grant, X's search answer carries it), creators are ranked by views ÷ followers, highest
 * first, and a creator whose best video has fewer views than they have followers is skipped. When it
 * is not known (Instagram's hashtag results), they keep the raw-views order, after the known ones.
 * On the 50 creators measured so far, all 11 breakouts had views at least 2.5× their followers; of the
 * other 38 with a follower count, 10 had fewer views than followers.
 *
 * Ranking by views ÷ followers lifts tiny accounts (729 views on 55 followers is 13×), so a known
 * creator whose best video is under `least` views is skipped too: RULE.over × RULE.usual (5 × 300 =
 * 1,500) is the fewest views a breakout can have, since it needs an average of 300 and 5× that.
 *
 * Returns { measure: up to `cap` candidates in order, skipped: the known ones left out }.
 */
export function pickToMeasure(candidates, cap, { least = RULE.over * RULE.usual } = {}) {
  const known = [], unknown = [], skipped = [];
  const views = (c) => (Number.isFinite(+c.views) && c.views !== null ? +c.views : 0);
  for (const c of candidates) {
    const f = c.followers == null || !Number.isFinite(+c.followers) ? null : +c.followers;
    // under 1,500 views nothing can be a breakout (5× an average of at least 300): skipped on every app
    // whose search says the views; an unknown count is never skipped
    const said = c.views != null && Number.isFinite(+c.views);
    if (f === null) (said && +c.views < least ? skipped : unknown).push(c);
    else if (views(c) < f || views(c) < least) skipped.push(c);
    else known.push(c);
  }
  const ratio = (c) => views(c) / Math.max(1, +c.followers);
  known.sort((a, b) => ratio(b) - ratio(a) || views(b) - views(a));
  unknown.sort((a, b) => views(b) - views(a));
  return { measure: [...known, ...unknown].slice(0, Math.max(0, cap | 0)), skipped };
}

// ---- search for more: what each way adds, as passes per app --------------------------------------------
/**
 * The passes one or more ways to search for more would run on a saved space. A pass is one app,
 * the words it searches, how many videos to find and creators to measure, and how far back.
 * `why` says why a way adds nothing.
 */
function morePasses(base, terms, add, typed = []) {
  const plan = cleanPlan(base.plan);
  const al = allocate(plan);
  const passes = [];
  const why = {};
  const was = base.terms ?? { phrases: [], hashtags: [] };
  // the hashtags Instagram already searched: every one kept (igTags), or the first few for searches before that
  const usedTags = new Set((base.igTags ?? (was.hashtags ?? []).slice(0, Math.ceil((base.quote?.per?.instagram?.videos ?? 90) / 25))).map((h) => h.toLowerCase()));
  const lane = (a) => base.apps?.[a]?.status;
  const withTikTok = plan.apps.includes("tiktok") || add.includes("tiktok");
  if (add.includes("tiktok")) {
    if (plan.apps.includes("tiktok") && lane("tiktok") === "done") why.tiktok = "TikTok is already in this search";
    else { const t = allocate({ ...plan, apps: uniq([...plan.apps, "tiktok"]) }).tiktok; passes.push({ option: "tiktok", app: "tiktok", videos: t.videos, creators: t.creators, windowDays: plan.windowDays, terms }); }
  }
  if (add.includes("deeper")) {
    const before = passes.length;
    if (al.youtube) passes.push({ option: "deeper", app: "youtube", videos: Math.min(LIMITS.maxVideos, al.youtube.videos * 2), creators: al.youtube.creators, windowDays: plan.windowDays, terms, maxSearches: 40 });
    if (al.instagram) { const fresh = terms.hashtags.filter((h) => !usedTags.has(h.toLowerCase())); passes.push({ option: "deeper", app: "instagram", videos: al.instagram.videos, creators: al.instagram.creators, windowDays: plan.windowDays, terms: { ...terms, hashtags: fresh.length ? fresh : terms.hashtags } }); }
    if (passes.length === before) why.deeper = "This search had neither YouTube nor Instagram";
  }
  if (add.includes("phrases")) {
    const asked = (Array.isArray(typed) ? typed : []).map((s) => String(s ?? "").trim()).filter(Boolean).slice(0, 12);
    const old = new Set([...(was.phrases ?? []), ...(was.hashtags ?? [])].map((s) => s.toLowerCase().replace(/^#/, "")));
    const words = asked.length ? uniq(asked.filter((s) => !s.startsWith("#"))) : terms.phrases.filter((p) => !old.has(p.toLowerCase()));
    const tags = asked.length ? uniq(asked.filter((s) => s.startsWith("#")).map((s) => s.replace(/^#+/, "").replace(/\s+/g, "").toLowerCase())) : terms.hashtags.filter((h) => !old.has(h.toLowerCase()));
    const t = { ...terms, phrases: words, hashtags: tags, rivals: [] };
    const sized = allocate({ ...plan, apps: uniq([...plan.apps, ...(withTikTok ? ["tiktok"] : [])]) });
    if (words.length && sized.youtube) passes.push({ option: "phrases", app: "youtube", videos: Math.min(sized.youtube.videos, 50 * words.length), creators: sized.youtube.creators, windowDays: plan.windowDays, terms: t });
    if (words.length && sized.tiktok) passes.push({ option: "phrases", app: "tiktok", videos: Math.min(sized.tiktok.videos, 25 * words.length), creators: sized.tiktok.creators, windowDays: plan.windowDays, terms: t });
    if (tags.length && sized.instagram) passes.push({ option: "phrases", app: "instagram", videos: Math.min(sized.instagram.videos, 25 * tags.length), creators: sized.instagram.creators, windowDays: plan.windowDays, terms: t });
    if (!passes.some((p) => p.option === "phrases")) why.phrases = asked.length ? "None of these apps searches those words" : "No new phrases in your brief since this search. Type some, or add them on Your brief";
  }
  if (add.includes("further")) {
    if (plan.windowDays >= 180) why.further = "This search already looked back 6 months";
    else {
      const sized = allocate({ ...plan, apps: uniq([...plan.apps, ...(add.includes("tiktok") ? ["tiktok"] : [])]) });
      for (const [a, s] of Object.entries(sized)) if (lane(a) !== "not connected") passes.push({ option: "further", app: a, videos: s.videos, creators: s.creators, windowDays: 180, terms });
    }
  }
  return { passes, why };
}

/** What a set of passes costs, in quote()'s shape. */
function passQuote(passes) {
  const per = {};
  for (const p of passes) {
    const x = (per[p.app] ??= { videos: 0, creators: 0, usd: 0, searches: null });
    x.videos += p.videos; x.creators += p.creators;
    x.usd = cents(x.usd + priceOf(p.app, p.videos, p.creators, p.app === "instagram" ? p.terms.hashtags.length : null));
    if (p.app === "youtube") x.searches = (x.searches ?? 0) + Math.ceil(p.videos / 40);
  }
  const videos = passes.reduce((t, p) => t + p.videos, 0), creators = passes.reduce((t, p) => t + p.creators, 0);
  return { per, usd: cents(Object.values(per).reduce((t, x) => t + x.usd, 0)), minutes: minutesFor(videos, creators) };
}

/** Each way to search for more, priced the way quote() prices a search, and the total for the ways picked. */
export function quoteMore(uid, host, body = {}) {
  const base = savedSpace(uid, host);
  if (!base) throw Object.assign(new Error("Run a search first."), { status: 400 });
  const brief = getBrief(uid, host, cachedScan(uid, host));
  if (!brief) throw Object.assign(new Error("Read your site first."), { status: 400 });
  const terms = termsOf(brief);
  const add = MORE.filter((o) => (Array.isArray(body.add) ? body.add : []).includes(o));
  const options = Object.fromEntries(MORE.map((o) => {
    const { passes, why } = morePasses(base, terms, o === "further" && add.includes("tiktok") ? ["tiktok", "further"] : [o], body.phrases);
    const mine = passes.filter((p) => p.option === o);
    const q = passQuote(mine);
    return [o, { available: mine.length > 0, why: why[o] ?? null, usd: q.usd, per: q.per, windowDays: mine[0]?.windowDays ?? null, phrases: o === "phrases" ? uniq(mine.flatMap((p) => [...p.terms.phrases, ...p.terms.hashtags.map((h) => `#${h}`)])) : undefined }];
  }));
  const { passes } = morePasses(base, terms, add, body.phrases);
  const q = passQuote(passes);
  return { add, options, ...q };
}

// ---- build ----------------------------------------------------------------------------------------
class Skip extends Error { constructor(m) { super(m); this.skip = true; } }

async function build(uid, host, planIn, job, more = null) {
  const base = more ? savedSpace(uid, host) : null;
  if (more && !base) throw new Error("Run a search first.");
  const scan = cachedScan(uid, host);
  const brief = getBrief(uid, host, scan);
  if (!brief) throw new Error("Read your site first.");
  const terms = termsOf(brief);
  let plan, passes;
  if (more) {
    const b = cleanPlan(base.plan);
    ({ passes } = morePasses(base, terms, more.add, more.phrases));
    if (!passes.length) throw new Error("Nothing to add: each way you picked has nothing new to search.");
    plan = { ...b, apps: uniq([...b.apps, ...passes.map((p) => p.app)]), windowDays: Math.max(b.windowDays, ...passes.map((p) => p.windowDays)), capUsd: more.capUsd };
  } else {
    plan = cleanPlan(planIn);
    if (!terms.phrases.length && !terms.hashtags.length) throw new Error("Your brief has no search words. Add a topic or a phrase.");
    // a plan that names no countries at all takes the brief's; an empty list means anywhere
    if (!Array.isArray(planIn?.markets)) plan.markets = terms.markets;
    const al = allocate(plan);
    passes = plan.apps.map((app) => ({ option: "search", app, ...al[app], windowDays: plan.windowDays, terms }));
  }
  const have = new Set((await connections(uid, { fresh: true })).map((c) => c.platform));
  const q = more ? passQuote(passes) : quote(plan, { tags: terms.hashtags.length });
  const onApify = passes.some((p) => PLATFORMS[p.app].app === "apify") && have.has("apify");
  // what is left of their Apify month: Petri stops there too (a free read; unknown if Apify won't say)
  let apifyLeft = null;
  if (onApify) { try { apifyLeft = (await apifyBalance(uid, { fresh: true })).leftUsd; } catch { apifyLeft = null; } }

  const P = job.progress = {
    plan, quote: q, phase: "finding", spent: 0, startedAt: Date.now(), more: more ? { add: more.add } : null, apifyLeft,
    counts: { found: 0, onTopic: 0, dropped: 0, measured: 0, toMeasure: 0, breakouts: 0 },
    lanes: Object.fromEntries(Object.keys(PLATFORMS).map((a) => {
      const mine = passes.filter((p) => p.app === a);
      const connected = have.has(PLATFORMS[a].app);
      return [a, { status: !mine.length ? "off" : connected ? "waiting" : "not connected", detail: null, found: 0, onTopic: 0, measured: 0, toMeasure: mine.reduce((t, p) => t + p.creators, 0), breakouts: 0, usd: 0, runs: 0, error: !mine.length || connected ? null : plainError(a, "not connected", "not_connected").cause, fix: !mine.length || connected ? null : "connect", recent: [] }];
    })),
    log: [], first: [],
  };
  const log = (text) => { P.log.unshift({ at: Date.now(), text }); P.log.length = Math.min(P.log.length, 60); };
  const stopped = () => job.stop || P.spent >= plan.capUsd;
  let reserved = 0;
  const limit = () => Math.min(plan.capUsd, apifyLeft === null ? Infinity : apifyLeft);
  /** One Apify run: asked for at least $0.50, at most what is left after the runs already going. */
  async function paid(lane, budget, fn) {
    const left = limit() - P.spent - reserved;
    if (left < APIFY_MIN_RUN) {
      const apifyShort = apifyLeft !== null && apifyLeft < plan.capUsd;
      throw new Skip(`Skipped: ${money(left)} left ${apifyShort ? "on Apify this month" : `of your $${plan.capUsd} limit`}, and Apify needs $0.50 a run`);
    }
    const maxUsd = Math.max(APIFY_MIN_RUN, Math.floor(Math.min(Math.max(APIFY_MIN_RUN, budget * 1.25 + 0.05), left) * 100) / 100);
    reserved += maxUsd;
    try {
      return await fn({ maxUsd, onDone: (run) => { const usd = +run?.usageTotalUsd || 0; lane.usd = Math.round((lane.usd + usd) * 1000) / 1000; P.spent = Math.round((P.spent + usd) * 1000) / 1000; lane.runs++; } });
    } finally { reserved -= maxUsd; }
  }
  if (apifyLeft !== null && apifyLeft < plan.capUsd) log(`Apify has ${money(apifyLeft)} left this month, so Petri stops there`);
  const words = (t) => `${t.phrases.length} phrase${t.phrases.length === 1 ? "" : "s"} and ${t.hashtags.length} hashtag${t.hashtags.length === 1 ? "" : "s"}`;
  log(more ? `Searching for more: ${more.add.map((o) => ({ tiktok: "TikTok", deeper: "more on the same topics", phrases: "new phrases", further: "six months back" })[o]).join(", ")}` : `Searching ${plan.apps.map((a) => PLATFORMS[a].label).join(", ")} for ${words(terms)}`);

  const all = [];             // every on-topic video found this time, with its creator
  const people = {};          // creator details, by platform:handle
  const recentBy = new Map(); // platform:handle → their recent posts
  const dropped = [];
  const seen = new Set(more ? readJson(seenFile(uid, host), null) ?? [...base.videos.map((v) => v.id), ...Object.values(base.creators).map((c) => c.best)] : []);
  const measured = new Set(more ? Object.keys(base.creators) : []);

  async function runPass(lane, id, pass) {
    const A = PLATFORMS[id];
    const apify = A.app === "apify";
    const tags = id === "instagram" ? pass.terms.hashtags.length : null;
    const findN = id === "instagram" ? igTagPlan(pass.videos, tags).results : pass.videos;
    const price = priceOf(id, pass.videos, pass.creators, tags);
    const share = (n) => (price * n) / Math.max(1, findN + pass.creators * POSTS);
    // 1. find
    lane.status = "finding";
    lane.detail = `Finding videos, 0 of ${pass.videos}`;
    const size = { videos: pass.videos, windowDays: pass.windowDays, markets: plan.markets, language: plan.language, maxSearches: pass.maxSearches, onProgress: (p) => (lane.detail = `Finding videos, ${p.found} of ${pass.videos}`) };
    const s = apify ? await paid(lane, share(findN), (opts) => A.search(uid, pass.terms, { ...size, opts })) : await A.search(uid, pass.terms, size);
    const inWindow = s.found.filter((v) => v.handle && v.views !== null && !seen.has(v.id) && daysAgo(v.posted) !== null && daysAgo(v.posted) <= pass.windowDays);
    for (const v of s.found) seen.add(v.id);
    lane.found += inWindow.length;
    P.counts.found += inWindow.length;
    Object.assign(people, Object.fromEntries(Object.entries(s.people ?? {}).map(([h, p]) => [`${id}:${h}`, p])));
    log(`${A.label}: ${inWindow.length} ${more ? "new " : ""}videos from the last ${pass.windowDays} days`);

    // 2. topic and language, before anything is paid to measure
    lane.status = "checking";
    lane.detail = `Checking ${inWindow.length} videos are about your space`;
    const verdict = await topicCheck(inWindow, terms, plan.languages);
    const kept = inWindow.filter((v) => verdict.get(v.id)?.keep && (!v.lang || plan.languages.includes(v.lang)));
    const out = inWindow.filter((v) => !kept.includes(v));
    for (const v of out) dropped.push({ platform: id, name: v.name, views: v.views, why: verdict.get(v.id)?.why ?? (v.lang && !plan.languages.includes(v.lang) ? "Not in your languages" : "Not about your space") });
    lane.onTopic += kept.length;
    P.counts.onTopic += kept.length;
    P.counts.dropped += out.length;
    if (out.length) log(`${A.label}: dropped ${out.length} videos (${[...new Set(out.map((v) => verdict.get(v.id)?.why ?? "off topic"))].slice(0, 2).join("; ").toLowerCase()})`);
    for (const v of kept) all.push(v);
    // what the Searching page streams into this app's lane: real covers kept, real ones left out and why
    const tile = (v, keep) => ({ id: v.id, platform: id, poster: v.poster ?? null, views: v.views ?? null, name: v.name ?? v.handle ?? "", key: `${id}:${v.handle}`, kept: keep, why: keep ? null : verdict.get(v.id)?.why ?? "Not about your space" });
    const byViews = (a, b) => (b.views ?? 0) - (a.views ?? 0);
    lane.recent = [...(lane.recent ?? []), ...[...kept].sort(byViews).slice(0, 12).map((v) => tile(v, true)), ...[...out].sort(byViews).slice(0, 6).map((v) => tile(v, false))].slice(-24);

    // 3. measure: the creators not measured before most likely to have broken out (pickToMeasure), their last 30 posts each
    const best = new Map();
    for (const v of kept) {
      if (measured.has(`${id}:${v.handle}`)) continue;
      const key = id === "youtube" ? v.channelId : id === "x" ? v.userId : v.handle;
      const c = best.get(key) ?? { key, views: null, followers: v.followers ?? people[`${id}:${v.handle}`]?.followers ?? null };
      if (v.views != null) c.views = Math.max(c.views ?? 0, v.views); // an unknown count stays unknown, never 0
      best.set(key, c);
    }
    // YouTube's search answer has no subscriber count: read it for these channels (free on their grant).
    // If YouTube won't say, they keep the raw-views order; this never stops the search.
    if (id === "youtube" && best.size && A.followers) {
      try { const subs = await A.followers(uid, [...best.keys()]); for (const c of best.values()) c.followers = subs.get(c.key) ?? null; } catch { /* raw views */ }
    }
    const pick = pickToMeasure([...best.values()], pass.creators);
    const owners = pick.measure.map((c) => c.key);
    if (pick.skipped.length) log(`${A.label}: skipped ${pick.skipped.length} creator${pick.skipped.length === 1 ? "" : "s"} whose video is unlikely to be a breakout`);
    lane.toMeasure = lane.measured + owners.length;
    P.counts.toMeasure += owners.length;
    if (!owners.length || stopped()) { lane.detail = `${lane.onTopic} on topic, nobody new to measure`; return; }
    lane.status = "measuring";
    lane.detail = `Measuring creators, ${lane.measured} of ${lane.toMeasure}`;
    const from = lane.measured;
    const args = { posts: POSTS, onCreator: () => { lane.measured++; P.counts.measured++; lane.detail = `Measuring creators, ${lane.measured} of ${lane.toMeasure}`; } };
    const got = apify ? await paid(lane, share(pass.creators * POSTS), (opts) => A.recent(uid, owners, { ...args, opts })) : await A.recent(uid, owners, args);
    Object.assign(people, Object.fromEntries(Object.entries(got.people ?? {}).map(([h, p]) => [`${id}:${h}`, p])));
    for (const r of got.reels) { const k = `${id}:${r.handle}`; measured.add(k); recentBy.set(k, [...(recentBy.get(k) ?? []).filter((o) => o.id !== r.id), r]); }
    if (id !== "youtube") { const n = new Set(got.reels.map((r) => r.handle)).size; lane.measured = from + n; P.counts.measured += n; }
    // YouTube stopped partway: the creators measured so far stay (they are scored below), the lane says why
    if (got.error) throw Object.assign(new Error(got.error), { code: got.code ?? null, partial: true });
    // Instagram answers posts without the person; their profile is its own read
    if (id === "instagram" && !stopped()) {
      const handles = [...new Set(got.reels.map((r) => r.handle))];
      try { Object.assign(people, Object.fromEntries(Object.entries(await paid(lane, (handles.length * PRICES.instagram) / 1000, (opts) => A.profiles(uid, handles, opts))).map(([h, p]) => [`instagram:${h}`, p]))); } catch (e) { log(`Instagram profiles: ${e.message}`); }
    }
  }

  const byApp = new Map();
  for (const p of passes) byApp.set(p.app, [...(byApp.get(p.app) ?? []), p]);
  await Promise.all([...byApp].map(async ([id, list]) => {
    const lane = P.lanes[id];
    const A = PLATFORMS[id];
    if (!have.has(A.app)) { log(`${A.label} skipped: connect ${titleOf(A.app)} on One`); return; }
    for (const pass of list) {
      if (stopped()) { lane.status = "stopped"; break; }
      try { await runPass(lane, id, pass); } catch (e) {
        const said = plainError(id, e.message || e, e.code);
        lane.fix = said?.fix ?? null;
        lane.raw = String(e.message || e).slice(0, 200);
        if (e.skip) { lane.status = lane.found ? "stopped" : "skipped"; lane.detail = said?.cause ?? e.message; log(`${A.label}: ${lane.detail}`); }
        else { lane.status = "failed"; lane.error = said?.cause ?? lane.raw; lane.detail = lane.error; log(`${A.label} stopped: ${lane.error}`); }
        return;
      }
    }
    if (lane.status !== "stopped") { lane.status = "done"; lane.detail = `${lane.found} videos · ${lane.measured} creators measured`; }
  }));

  // 4. the rule, per creator. Creators measured by an earlier search keep their saved usual.
  P.phase = "measuring";
  const byKey = new Map();
  for (const v of all) { const k = `${v.platform}:${v.handle}`; byKey.set(k, [...(byKey.get(k) ?? []), v]); }
  const creators = more ? { ...base.creators } : {};
  const replaced = new Set();
  const scored = [];
  const better = (a, b) => (a.status === "breakout") > (b.status === "breakout") || ((a.status === "breakout") === (b.status === "breakout") && a.over > b.over);
  for (const [k, found] of byKey) {
    const recent = (recentBy.get(k) ?? []).filter((r) => !r.pinned);
    const prev = more && !recent.length ? base.creators[k] : null;
    if (!recent.length && !prev) continue;
    const p = people[k] ?? {};
    const pool = new Map(recent.map((r) => [r.id, r]));
    for (const v of found) if (!pool.has(v.id)) pool.set(v.id, v);
    const posts = [...pool.values()].sort((a, b) => new Date(a.posted) - new Date(b.posted)).slice(-POSTS);
    let top = null;
    for (const f of found) {
      const v = { ...pool.get(f.id), ...f };
      const others = prev ? Math.max(0, (prev.hist?.length ?? prev.n ?? 0) - 1) : posts.filter((o) => o.id !== v.id && o.views !== null).length;
      const usual = prev ? prev.usual : Math.round(median(posts.filter((o) => o.id !== v.id && o.views !== null).map((o) => o.views)) ?? 0);
      const over = usual ? Math.round((v.views / usual) * 10) / 10 : 0;
      const lr = v.likes === null || !v.views ? null : v.likes / v.views;
      const s = { ...v, usual, over, lr, others };
      s.flag = over >= RULE.over ? flagOf({ ...s, lr: lr ?? 0, likes: v.likes }) : null;
      s.status = over < RULE.over ? "normal" : s.flag ? "check" : "breakout";
      if (!top || better(s, top)) top = s;
    }
    if (!top) continue;
    if (prev) {
      // one video per creator: a new one shows only when it beats the one the space already has
      if (!better(top, prev)) continue;
      replaced.add(prev.best);
      creators[k] = { ...prev, best: top.id, over: top.over, status: top.status, flag: top.flag, lr: top.lr, views: top.views };
      scored.push(top);
      continue;
    }
    scored.push(top);
    creators[k] = {
      key: k, platform: top.platform, handle: top.handle, name: p.name ?? top.name, pic: p.pic ?? top.avatar ?? null, followers: p.followers ?? null,
      country: p.country ?? null, profile: p.profile ?? null, url: p.url ?? null, bio: (p.bio ?? "").slice(0, 400), email: (p.bio ?? "").match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? null,
      usual: top.usual, n: posts.length, p30: posts.filter((o) => daysAgo(o.posted) <= 30).length, hist: posts.map((o) => o.views ?? 0),
      best: top.id, over: top.over, status: top.status, flag: top.flag, lr: top.lr, views: top.views,
    };
    creators[k].emailFrom = creators[k].email ? "bio" : null;
  }
  const breakouts = scored.filter((v) => v.status === "breakout").sort((a, b) => b.over - a.over);
  const checks = scored.filter((v) => v.status === "check").sort((a, b) => b.over - a.over);
  P.counts.breakouts = breakouts.length;
  P.first = breakouts.slice(0, 5).map((v) => ({ id: v.id, code: v.code, platform: v.platform, name: v.name, views: v.views, over: v.over, usual: v.usual, poster: v.poster }));
  // checks stay inside the rule: the log, like every screen, names breakouts only
  const from = more ? scored.length : Object.keys(creators).length;
  log(breakouts.length ? `${breakouts.length} ${more ? "new " : ""}breakout${breakouts.length === 1 ? "" : "s"} from ${from} creator${from === 1 ? "" : "s"}` : `Nothing ${more ? "new " : ""}broke out among ${from} creator${from === 1 ? "" : "s"}`);

  // 5. labels: the app's own "made with AI" label, then 3 frames of each breakout through their Claude Code
  P.phase = "looking";
  const shown = [...breakouts, ...checks].slice(0, 80);
  for (let i = 0; i < shown.length; i += 4) await Promise.all(shown.slice(i, i + 4).map(async (v) => { if (v.platform === "youtube" && !v.ai) v.ai = (await ytAiLabel(v.code)) ?? null; }));
  const labelled = shown.filter((v) => v.ai).length;
  if (labelled) log(`${labelled} of them ${labelled === 1 ? "carries" : "carry"} the app's own made-with-AI label`);
  for (let i = 0; i < Math.min(breakouts.length, 30); i += 2) {
    if (job.stop) break;
    await Promise.all(breakouts.slice(i, i + 2).map(async (v) => { try { v.fit = await fitCheck(v); } catch { v.fit = null; } }));
    P.phaseDetail = `Looked at ${Math.min(i + 2, breakouts.length, 30)} of ${Math.min(breakouts.length, 30)} breakouts`;
  }

  // 6. formats and hooks (for a search for more: over every breakout, old and new, when there are new ones)
  P.phase = "formats";
  const keptBefore = more ? base.videos.filter((v) => !replaced.has(v.id)) : [];
  const f = await formatsOf([...keptBefore.filter((v) => v.status === "breakout"), ...breakouts].slice(0, 40), terms);
  const regroup = f.kinds.length > 0 && (!more || breakouts.length > 0);
  const ids = new Set(f.kinds.map((k) => k.id));
  const lrs = scored.filter((v) => v.lr !== null).map((v) => v.lr);
  const toVideo = (v) => {
    const r = f.by.get(v.id) ?? {};
    return {
      id: v.id, code: v.code, platform: v.platform, key: `${v.platform}:${v.handle}`, handle: v.handle, name: creators[`${v.platform}:${v.handle}`]?.name ?? v.name,
      title: String(v.caption ?? "").split("\n").map((x) => x.trim()).find(Boolean)?.slice(0, 140) ?? "", caption: String(v.caption ?? "").slice(0, 2000),
      views: v.views, likes: v.likes, comments: v.comments, shares: v.shares ?? null, lr: v.lr, posted: v.posted?.slice(0, 10) ?? null, secs: v.secs, poster: v.poster, url: v.url, video: v.video ?? null,
      usual: v.usual, over: v.over, others: v.others, status: v.status, flag: v.flag, ai: v.ai ?? null, paid: !!v.paid, lang: v.lang ?? null, place: v.place ?? null,
      format: ids.has(r.kind) ? r.kind : null, hook: r.hook ? String(r.hook).slice(0, 100) : null, sells: !!r.sells, fit: v.fit ?? null,
    };
  };
  const fresh = [...breakouts.map(toVideo), ...checks.map(toVideo)];
  const before = !more ? [] : !regroup ? keptBefore : keptBefore.map((v) => { const r = f.by.get(v.id); return r ? { ...v, format: ids.has(r.kind) ? r.kind : null, hook: v.hook ?? (r.hook ? String(r.hook).slice(0, 100) : null), sells: r.sells ?? v.sells } : { ...v, format: null }; });
  const videos = [...before, ...fresh].sort((a, b) => (a.status === b.status ? b.over - a.over : a.status === "breakout" ? -1 : 1));
  const formats = !regroup && more ? base.formats ?? [] : f.kinds.map((k) => { const vs = videos.filter((v) => v.format === k.id && v.status === "breakout"); const routes = vs.map((v) => v.fit?.route).filter(Boolean); const route = ["film", "ai", "ask"].sort((a, b) => routes.filter((x) => x === b).length - routes.filter((x) => x === a).length)[0]; return { id: k.id, name: k.name, what: k.what, ids: vs.map((v) => v.id), route: routes.length ? route : null }; }).filter((k) => k.ids.length);

  const spent = Math.round(((more ? base.spent ?? 0 : 0) + P.spent) * 1000) / 1000;
  const apps = Object.fromEntries(Object.entries(P.lanes).map(([a, l]) => {
    const was = more ? base.apps?.[a] : null;
    if (more && l.status === "off") return [a, was ?? { status: "off", found: 0, onTopic: 0, measured: 0, usd: 0, error: null }];
    return [a, { status: l.status, found: (was?.found ?? 0) + l.found, onTopic: (was?.onTopic ?? 0) + l.onTopic, measured: (was?.measured ?? 0) + l.measured, usd: Math.round(((was?.usd ?? 0) + l.usd) * 1000) / 1000, error: l.error, fix: l.fix ?? null, ...(l.raw ? { raw: l.raw } : {}), ...(l.status === "skipped" || l.status === "stopped" ? { note: l.detail } : {}) }];
  }));
  const add = (k) => (more ? base.counts?.[k] ?? 0 : 0) + P.counts[k];
  const builtAt = new Date().toISOString();
  const out = {
    host, site: scan?.url ?? base?.site, builtAt,
    plan: more ? { ...base.plan, apps: plan.apps, windowDays: plan.windowDays } : plan,
    quote: more ? base.quote : q,
    terms: more ? { ...base.terms, phrases: uniq([...(base.terms?.phrases ?? []), ...passes.flatMap((p) => p.terms.phrases)]), hashtags: uniq([...(base.terms?.hashtags ?? []), ...passes.flatMap((p) => p.app === "instagram" ? p.terms.hashtags : [])]) } : terms,
    // the hashtags Instagram searched (every one kept), so a search for more knows which are new
    igTags: uniq([...(more ? base.igTags ?? [] : []), ...passes.flatMap((p) => (p.app === "instagram" ? p.terms.hashtags : []))]),
    spent, rule: RULE, stopped: !!job.stop || P.spent >= plan.capUsd,
    apps,
    counts: { found: add("found"), onTopic: add("onTopic"), dropped: add("dropped"), measured: add("measured"), toMeasure: add("toMeasure"), breakouts: videos.filter((v) => v.status === "breakout").length, creators: Object.keys(creators).length },
    medians: more ? base.medians : { views: Math.round(median(all.map((v) => v.views)) ?? 0), lr: median(lrs) },
    videos, creators, formats,
    dropped: [...dropped, ...(more ? base.dropped ?? [] : [])].slice(0, 40),
    ...(more || base?.more ? { more: [...(base?.more ?? []), { at: builtAt, add: more.add, spent: P.spent, found: P.counts.found, breakouts: breakouts.length, apps: Object.fromEntries(Object.entries(P.lanes).filter(([, l]) => l.status !== "off").map(([a, l]) => [a, { status: l.status, found: l.found, usd: l.usd, note: l.status === "done" ? null : l.detail }])) }] } : {}),
  };
  // keep every search: the one this replaces goes to history/ first, and so does this one
  const hist = `${DATA}spaces/${safe(uid)}/history/${safe(host)}/`;
  const prev = savedSpace(uid, host);
  if (prev?.builtAt && !more) writeJson(hist + safe(prev.builtAt) + ".json", prev);
  if (more && base?.builtAt) rmSync(hist + safe(base.builtAt) + ".json", { force: true });
  writeJson(fileFor(uid, host), out);
  writeJson(hist + safe(builtAt) + ".json", out);
  writeJson(seenFile(uid, host), [...seen].slice(-20000));
  P.phase = "done";
  return { host, breakouts: breakouts.length };
}

export function startSpace(uid, host, plan) {
  return startJob(`space:${uid}:${host}`, [["search", "Search"]], ({ job }) => build(uid, host, plan, job));
}
/** Search for more on the saved space: { add: ["tiktok" | "deeper" | "phrases" | "further"], phrases?, capUsd? }. */
export function startMore(uid, host, body = {}) {
  const q = quoteMore(uid, host, body);
  if (!q.add.length) throw Object.assign(new Error("Pick at least one way to search for more."), { status: 400 });
  if (!q.add.some((o) => q.options[o].available)) throw Object.assign(new Error(q.add.map((o) => q.options[o].why).filter(Boolean)[0] ?? "Nothing new to search."), { status: 400 });
  const capUsd = Math.max(1, Math.min(500, +body.capUsd || Math.ceil(q.usd * 1.5 + 0.5)));
  const phrases = (Array.isArray(body.phrases) ? body.phrases : []).map((s) => String(s ?? "").trim().slice(0, 80)).filter(Boolean).slice(0, 12);
  return startJob(`space:${uid}:${host}`, [["search", "Search for more"]], ({ job }) => build(uid, host, null, job, { add: q.add.filter((o) => q.options[o].available), phrases, capUsd }));
}
export function stopSpace(uid, host) {
  const job = jobFor(`space:${uid}:${host}`);
  if (job?.status === "running") job.stop = true;
  return !!job;
}
import { findsOf } from "./finds.mjs"; // breakouts, from the saved numbers
/** A saved space as screens get it: breakouts are its only finds. Searches saved before 24 Dec also
 *  carried plan.finds and a count of checks; neither is sent. */
export function shownSpace(saved) {
  if (!saved) return saved;
  const { finds: _kinds, ...plan } = saved.plan ?? {};
  const { checks: _checks, ...counts } = saved.counts ?? {};
  return { ...saved, plan, counts, finds: findsOf(saved) };
}
export function spaceState(uid, host) {
  const job = jobFor(`space:${uid}:${host}`);
  const saved = savedSpace(uid, host);
  const data = saved && shownSpace(saved);
  if (job?.status === "running") return { status: "running", job: view(job), data };
  if (data) return { status: "ready", job: job ? view(job) : null, data };
  if (job?.status === "failed") return { status: "failed", job: view(job), data: null };
  return { status: "none", job: null, data: null };
}

// What the v12 screens read: one object in the same shape as the design prototype's data.json, built
// live from this person's saved files and running jobs. No secrets, no tokens, no emails (only whether
// one was found). Two calls: viewOf (the site: read, brief, search, finds, creators, makes) and
// makeViewOf (one make: their video broken down, idea, script, voice, storyboard, videos).
import { existsSync, readdirSync, statSync } from "node:fs";
import { DATA } from "./env.mjs";
import { readJson, safe } from "./files.mjs";
import { jobFor, view as jobView } from "./jobs.mjs";
import { cachedScan, runningScan } from "../pipelines/scan.mjs";
import { getBrief } from "../pipelines/brief.mjs";
import { plainError, savedSpace, shownSpace, spaceState } from "../pipelines/space.mjs";
import { findsOf } from "../pipelines/finds.mjs";
import { hookOf, linesOf, sigOf, voiceFits } from "../pipelines/make.mjs";
import { noSpeech, routeOf } from "../pipelines/board.mjs";

const vid = (v) => ({ id: v.id, platform: v.platform, handle: v.handle, name: v.name, title: v.title, caption: (v.caption || "").slice(0, 400), views: v.views, likes: v.likes, comments: v.comments, shares: v.shares, saves: v.saves ?? v.collects ?? null, plays: v.plays ?? null, lr: v.lr, posted: v.posted, secs: v.secs, poster: v.poster, url: v.url, usual: v.usual, over: v.over, others: v.others, status: v.status, flag: v.flag, ai: v.ai, format: v.format, hook: v.hook, sells: v.sells, fit: v.fit, key: v.key, video: v.video ?? null });
const cre = (c) => ({ key: c.key, platform: c.platform, handle: c.handle, name: c.name, pic: c.pic, followers: c.followers, country: c.country, profile: c.profile, url: c.url ?? null, bio: (c.bio || "").replace(/([A-Z0-9])[A-Z0-9._%+-]*@([A-Z0-9.-]+\.[A-Z]{2,})/gi, "$1•••@$2").slice(0, 200), hasEmail: !!c.email, emailFrom: c.emailFrom || null, usual: c.usual, n: c.n, hist: c.hist, best: c.best, over: c.over, status: c.status, flag: c.flag, lr: c.lr, views: c.views });
// what stopped a lane, in plain words with its one fix; searches saved before plainError carry the raw answer
const said = (k, v) => (v.fix !== undefined ? { cause: v.error ?? null, fix: v.fix } : plainError(k, v.error) ?? { cause: null, fix: null });
const appsOf = (s) => Object.fromEntries(Object.entries(s?.apps || {}).map(([k, v]) => [k, { found: v.found ?? 0, onTopic: v.onTopic ?? 0, measured: v.measured ?? 0, usd: v.usd ?? 0, status: v.status, error: v.error ? said(k, v).cause : null, fix: v.error ? said(k, v).fix : null, note: v.note ? plainError(k, v.note)?.cause ?? v.note : null }]));
const files = (dir, ext = ".json") => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(ext)) : []);
const histDir = (uid, host) => `${DATA}spaces/${safe(uid)}/history/${safe(host)}/`;

/** Every search kept for a site, newest first: the current one plus each earlier one (history/). */
export function searchesOf(uid, host) {
  const cur = savedSpace(uid, host);
  const old = files(histDir(uid, host)).map((f) => readJson(histDir(uid, host) + f, null)).filter(Boolean);
  const all = [cur, ...old].filter(Boolean);
  const seen = new Set();
  return all
    .filter((s) => (seen.has(s.builtAt) ? false : (seen.add(s.builtAt), true)))
    .sort((a, b) => String(b.builtAt).localeCompare(String(a.builtAt)))
    .map((s) => ({ at: s.builtAt, apps: Object.entries(s.apps ?? {}).filter(([, a]) => a?.status && a.status !== "off").map(([k]) => k), found: s.counts?.found ?? 0, onTopic: s.counts?.onTopic ?? 0, creators: Object.keys(s.creators ?? {}).length, spent: s.spent ?? 0, finds: findsOf(s)?.counts ?? null, current: s.builtAt === cur?.builtAt }));
}

/** One saved search by its time (the current one when `at` is missing). */
export function searchAt(uid, host, at) {
  const cur = savedSpace(uid, host);
  if (!at || cur?.builtAt === at) return cur;
  const f = files(histDir(uid, host)).find((x) => readJson(histDir(uid, host) + x, null)?.builtAt === at);
  return f ? readJson(histDir(uid, host) + f, null) : cur;
}

/** Every site this person read or searched, newest first. */
export function sitesOf(uid, current) {
  const hosts = new Set([...files(`${DATA}scans/${safe(uid)}/`), ...files(`${DATA}spaces/${safe(uid)}/`)].map((f) => f.replace(/\.json$/, "")));
  if (current) hosts.add(current);
  const out = [...hosts].map((host) => {
    const scan = cachedScan(uid, host);
    const brief = scan ? getBrief(uid, host, scan) : null;
    const sp = savedSpace(uid, host);
    const searches = searchesOf(uid, host);
    return {
      host, kind: brief?.kind ?? null, pages: scan?.pages?.filter((p) => p.status === "read").length ?? 0, mapped: scan?.map?.total ?? scan?.pages?.length ?? 0,
      readAt: scan?.finishedAt ?? null, searchedAt: sp?.builtAt ?? null, finds: sp ? findsOf(sp)?.counts ?? null : null, found: sp?.counts?.found ?? 0, spent: searches.reduce((a, s) => a + (s.spent || 0), 0), searches,
    };
  });
  const time = (s) => Math.max(Date.parse(s.searchedAt ?? 0) || 0, Number(s.readAt) || Date.parse(s.readAt ?? 0) || 0);
  return out.sort((a, b) => (a.host === current ? -1 : b.host === current ? 1 : time(b) - time(a)));
}

/** The makes this person started, newest first, each with how far it got. With `host`, only the makes of
 *  videos found for that site (each site shows its own; a make whose video is in no saved search shows nowhere). */
export function makesOf(uid, host) {
  const dir = `${DATA}make/${safe(uid)}/`;
  const vids = videoIndex(uid);
  return files(dir).map((f) => {
    const m = readJson(dir + f, {});
    const id = f.replace(/\.json$/, "");
    const route = routeOf(m, readJson(`${DATA}breakdowns/${safe(uid)}/${safe(id)}.json`, null));
    // a storyboard drawn for another route (drawn frames for a video you film) isn't this make's storyboard
    const fits = !m.board?.route || m.board.route === route;
    const step = m.videos?.length ? "video" : fits && m.board?.frames?.length ? "storyboard" : (route === "film" ? m.you : m.voice) ? "voice" : m.script?.beats?.length ? "script" : m.idea ? "idea" : "theirs";
    const t = theirsIn(vids, m.from ?? id);
    const b = m.board ?? {};
    return {
      id, from: m.from ?? null, host: t?.host ?? null, title: m.script?.title ?? null, step, film: route === "film", videos: m.videos?.length ?? 0, updatedAt: m.updatedAt ?? (existsSync(dir + f) ? statSync(dir + f).mtime.toISOString() : null),
      // for the Make yours list: their cover and creator, your first still, your latest video's length
      name: t?.name ?? null, poster: t?.poster ?? null, over: t?.over ?? null, platform: t?.platform ?? null, theirSecs: b.theirs?.secs ?? t?.secs ?? null,
      still: fits && b.sig && b.stills?.length ? `/api/make/board/${encodeURIComponent(id)}/${b.sig}/${b.stills[0]}` : null, secs: m.videos?.at(-1)?.secs ?? null, frames: fits ? b.frames?.length ?? 0 : 0,
    };
  }).filter((m) => host === undefined || m.host === host).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

/** Every video in every one of the person's sites, by id, with its creator: a make can come from any site. */
function videoIndex(uid) {
  const dir = `${DATA}spaces/${safe(uid)}/`;
  const out = new Map();
  for (const f of files(dir)) {
    const sp = readJson(dir + f, null);
    const host = f.replace(/\.json$/, "");
    for (const v of sp?.videos ?? []) if (!out.has(v.id)) out.set(v.id, { v, c: sp.creators?.[v.key] ?? null, host });
  }
  return out;
}
/** Their video (the one a make copies): its numbers, its creator and the site it was found for. */
function theirsIn(vids, id) {
  if (!id) return null;
  const hit = vids.get(id) ?? [...vids.values()].find((x) => safe(x.v.id) === safe(id));
  if (!hit) return null;
  const { v, c, host } = hit;
  return { ...vid(v), host, pic: c?.pic ?? null, followers: c?.followers ?? null, handle: v.handle ?? c?.handle ?? null, usual: v.usual ?? c?.usual ?? null };
}
const bdView = (bd) => bd && { stats: bd.stats, grammar: bd.grammar, moments: (bd.moments || []).map((m) => ({ i: m.i, t: m.t, end: m.end, cut: m.cut, kind: m.kind, what: m.what, says: m.says, text: m.text, motion: m.motion, people: m.people, thumb: m.thumb })), secs: bd.stats?.secs ?? bd.source?.secs ?? null, beats: bd.grammar?.beats, thumbBase: "/api/make/bd/" };
/** The script as editable lines: each knows its beat and its place in that beat (what PUT script maps back to), timed by the voice when the voice reads this script. */
function scriptLines(m) {
  const out = [];
  (m.script?.beats ?? []).forEach((b, bi) => {
    const base = b.lines?.length ? b.lines : linesOf({ beats: [b] });
    base.forEach((l, li) => { const says = String(l.says ?? "").trim(); if (says) out.push({ beat: bi, li, label: b.label, says, show: l.show === "screen" ? "screen" : "ai", screen: l.screen ?? null, ai: String(l.ai ?? "") }); });
  });
  const lines = linesOf(m.script);
  const fits = voiceFits(m.voice, lines);
  const bl = m.board?.lines;
  const timed = fits && bl?.length === out.length && m.board?.audio?.voice?.file === m.voice?.file ? bl : fits && m.voice?.times?.length === out.length ? m.voice.times : null;
  return { fits, lines, out: out.map((l, k) => ({ ...l, start: timed?.[k]?.start ?? null, end: timed?.[k]?.end ?? null })) };
}
const fal = (x) => x && { url: x.url ?? null, approved: !!x.approved, file: x.file ?? null, waiting: !x.url && !x.file };

/** The site, everything the finds pages read, plus what is running now. */
export function viewOf(uid, host, { at } = {}) {
  const scan = host ? cachedScan(uid, host) : null;
  const brief = scan ? getBrief(uid, host, scan) : null;
  const state = host ? spaceState(uid, host) : { status: "none", job: null, data: null };
  // breakouts are the only finds; a search saved before 24 Dec loses its plan.finds and its check count here
  const space = host ? shownSpace(searchAt(uid, host, at)) : null;
  const finds = space?.finds ?? null;
  const reading = host ? runningScan(uid, host) : null;
  return {
    live: true, host: host ?? null, at: space?.builtAt ?? null,
    status: { read: reading ? "running" : scan ? "done" : "none", reading, search: state.status, searchJob: state.status === "running" || state.status === "failed" || state.job?.status === "failed" ? state.job : null },
    sites: sitesOf(uid, host),
    scan: scan && { host: scan.host, url: scan.url, status: scan.status, mapped: scan.map?.total ?? 0, groups: scan.map?.groups ?? [], learned: scan.learned ?? null, finishedAt: scan.finishedAt ?? null, pages: (scan.pages ?? []).map((p) => ({ path: p.path, title: p.title, description: p.description, screenshot: p.screenshot, probe: p.probe, status: p.status, headings: (p.headings || []).slice(0, 8) })) },
    brief: brief && { offer: brief.offer, offerFrom: brief.offerFrom, rivalVideos: brief.rivalVideos, by: brief.by, kind: brief.kind ?? null, features: brief.features, audience: brief.audience, markets: brief.markets, rivals: brief.rivals, leaveOut: brief.leaveOut, phrases: brief.phrases, hashtags: brief.hashtags, topics: brief.topics ?? [], language: brief.language, savedAt: brief.savedAt ?? null },
    search: space && { plan: space.plan, quote: space.quote, rule: space.rule, apps: appsOf(space), counts: space.counts, spent: space.spent, builtAt: space.builtAt, stopped: !!space.stopped, terms: space.terms, dropped: (space.dropped || []).slice(0, 40) },
    videos: (space?.videos ?? []).map(vid),
    creators: Object.values(space?.creators ?? {}).map(cre),
    finds: finds ?? { breakout: [], counts: { breakout: 0 } },
    makes: makesOf(uid, host ?? null),
    make: null, breakdown: null, bdThumbs: [],
  };
}

/** One make, in the prototype's shape, with image paths served by this server. */
export function makeViewOf(uid, id) {
  const m = readJson(`${DATA}make/${safe(uid)}/${safe(id)}.json`, null);
  const bd = readJson(`${DATA}breakdowns/${safe(uid)}/${safe(id)}.json`, null);
  const job = (k) => { const j = jobFor(k); return j ? jobView(j) : null; };
  const theirs = theirsIn(videoIndex(uid), m?.from ?? id);
  // No make yet (a video just opened from What's working): its breakdown and the job reading it, under `start`.
  if (!m) { const vid0 = theirs?.id ?? id; return { make: null, breakdown: bdView(bd), bdThumbs: (bd?.moments ?? []).map((x) => x.thumb).filter(Boolean), start: { id: vid0, theirs, breakdown: bdView(bd), jobs: { breakdown: job(`bd:${uid}:${vid0}`) ?? job(`bd:${uid}:${id}`) } } }; }
  const board = m.board || {};
  const sl = scriptLines(m);
  const ideaAt = m.idea?.editedAt ?? m.idea?.at ?? null;
  const last = m.videos?.at(-1);
  const media = (f) => (f ? `/api/media/${f}` : null);
  const route = routeOf(m, bd);
  // the voice every frame is timed to: the person's own recording when they film themselves, else the made voice
  const spine = route === "film" ? m.you?.file : m.voice?.file;
  return {
    make: {
      id, from: m.from, idea: m.idea ?? null, script: m.script ?? null, voice: m.voice ? { id: m.voice.id, name: m.voice.name, chars: m.voice.chars, file: m.voice.file, text: m.voice.text, src: media(m.voice.file), secs: m.voice.secs ?? null, at: m.voice.at ?? null, fits: sl.fits } : null, voices: (m.voices || []).map((v) => ({ id: v.id, name: v.name, chars: v.chars ?? null, at: v.at ?? null, src: media(v.file) })),
      music: m.music ? { name: m.music.name, secs: m.music.secs } : null, noVoice: noSpeech(bd), route, routeChosen: !!m.make?.at, you: m.you ? { src: media(m.you.file), secs: m.you.secs ?? null, words: m.you.words ?? null, at: m.you.at ?? null } : null, boardRoute: board.route ?? null,
      board: { secs: board.secs, theirs: board.theirs, look: board.look, cast: board.cast, captions: board.captions, direction: board.direction, sig: board.sig ?? null, at: board.at ?? null, w: board.w ?? null, h: board.h ?? null, frames: (board.frames || []).map((f) => ({ i: f.i, start: f.start, end: f.end, beat: f.beat, scene: f.scene, what: f.what ?? null, onScreen: f.onScreen ?? null, says: f.says, needs: f.needs, theirs: f.theirs, warn: f.warn, prompt: f.needs === "ai" ? String(f.props?.prompt ?? "") || null : null })), engine: board.engine ?? null, model: board.model ?? null },
      stills: board.stills ?? [], stillBase: board.sig ? `/api/make/board/${encodeURIComponent(id)}/${board.sig}/` : null,
      videos: (m.videos ?? []).map((v) => ({ ...v, src: `/api/media/${v.file}` })), changes: (m.changes || []).map((c) => ({ ask: c.ask, reply: c.reply, at: c.at, sig: c.sig ?? null, changed: c.changed ?? null })), updatedAt: m.updatedAt ?? null,
      jobs: { breakdown: job(`bd:${uid}:${id}`), board: job(`board:${uid}:${id}`), render: job(`render:${uid}:${id}`), change: job(`change:${uid}:${id}`) },
      // for the live studio: their video, the script as editable lines, what each paid step costs, and what is out of date
      theirs, lines: sl.out, scriptChars: sl.lines.map((l) => l.says).join(" ").length, scriptSig: sl.lines.length ? sigOf(sl.lines) : null,
      hook: sl.lines.length ? { text: hookOf(sl.lines), chars: hookOf(sl.lines).length } : null,
      tries: Object.fromEntries(Object.entries(m.tries ?? {}).map(([k, t]) => [k, { name: t.name ?? null, chars: t.chars ?? null, at: t.at ?? null, src: media(t.file), heard: !!m.heard?.[k] }])), samples: !!m.samples,
      sheet: fal(m.sheet) ?? null, shots: Object.fromEntries(Object.entries(m.shots ?? {}).map(([k, s]) => [k, { still: fal(s.still), clip: fal(s.clip) }])), pendingAsk: m.pendingAsk ?? null,
      stale: {
        script: !!(m.script && ideaAt && m.script.at && ideaAt > m.script.at),
        voice: !!(m.voice && sl.lines.length && !sl.fits),
        // drawn for another route, or timed to another voice or recording than the one this route uses now
        // or drawn the old way (fixed scenes), before Claude Code wrote the video itself
        board: !!(board.frames?.length && (board.engine !== "code" || (board.route && board.route !== route) || (spine && board.audio?.voice?.file && board.audio.voice.file !== spine))),
        video: !!(last && board.sig && last.sig !== board.sig),
      },
    },
    breakdown: bdView(bd),
    bdThumbs: (bd?.moments ?? []).map((x) => x.thumb).filter(Boolean),
    start: null,
  };
}

// Petri, on one origin: localhost:3000 (the origin of ONE_REDIRECT_URI). It serves the app's pages
// (through Vite, from ../app) and its /api, so the session cookie is first-party. Secrets stay in
// ./.env and never reach the browser.
//
//   sign-in    One Connect in token mode, Scout's method: sealed pair per person, 30 s refresh tick
//   apps       every call is a need resolved at run time on the person's grant (lib/resolve.mjs)
//   pipelines  site read, space search, second by second, make, creators, results
import http from "node:http";
import { createRequire } from "node:module";
import { createReadStream, createWriteStream, existsSync, readFileSync, statSync } from "node:fs";
import { APP, DATA, PORT, ROOT } from "./lib/env.mjs";
import { readJson, safe, writeJson } from "./lib/files.mjs";
import { ensureUser, userOf } from "./lib/session.mjs";
import { aiReady } from "./lib/ai.mjs";
import { endedNote, pairInfo } from "./lib/tokens.mjs";
import { connections, coverage, forgetConnections, handlers, one, resolver } from "./lib/one.mjs";
import { NEEDS } from "./lib/resolve.mjs";
import { cachedScan, ensureBrief, getScan, hostOf, startScan } from "./pipelines/scan.mjs";
import { LIMITS, PRICES, RULE, apifyBalance, appStates, cleanPlan, depthQuotes, quote, quoteMore, savedSpace, spaceState, startMore, startSpace, stopSpace } from "./pipelines/space.mjs";
import { getBrief, saveBrief, suggestFor, termsOf } from "./pipelines/brief.mjs";
import { startWatch, watchState } from "./pipelines/watch.mjs";
import { MEDIA, addRef, chooseStudio, clipStatus, cutState, draftIdea, editRef, estimate, fitOf, fitsOf, makeClip, makePresenter, makeTalk, markHeard, models, planWithPrices, plans, promptOf, readOf, refFrame, saveHalf, saveIdea, savePrompt, savedMake, setModel, setRoute, speak, speakHook, startCut, stopClip, studios, talkEstimate, talkStatus, updateScript, uploadPath, useClip, voices, waveOf, writeScript } from "./pipelines/make.mjs";
import { tools } from "./lib/tools.mjs";
import { publicLook, readLook, readScreensOnly, savedLook, screenFile } from "./pipelines/look.mjs";
import { findEmail, outreach, saveDraft, writeNote } from "./pipelines/creators.mjs";
import { fitFor } from "./pipelines/fit.mjs";
import { boardState, changeState, musicFromPath, noMusic, openFolder, ownUploadPath, renderState, saveOwn, setMakeRoute, startBoard, startChange, startRender, stillFile } from "./pipelines/board.mjs";
import { bdFile, breakdownState, startBreakdown } from "./pipelines/breakdown.mjs";
import { animateShot, approve, avatarClip, avatarState, makeSheet, makeStill, shotsState, storyPrices } from "./pipelines/story.mjs";
import { makeLink, results, trackPost } from "./pipelines/results.mjs";
import { makeViewOf, viewOf } from "./lib/view.mjs";

const USERS = DATA + "users.json";
const siteOf = (uid) => readJson(USERS, {})[uid]?.site ?? null;
const setSite = (uid, host) => { const all = readJson(USERS, {}); all[uid] = { ...all[uid], site: host, at: new Date().toISOString() }; writeJson(USERS, all); };
const { authorize, callback } = handlers((req) => userOf(req));

const send = (res, code, body) => { res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(body)); };
const fail = (res, e) => {
  const code = e?.code === "not_connected" ? 409 : e?.code === "not_allowed" ? 403 : e?.code === "reconnect_required" ? 401 : e?.status ?? 500;
  if (code >= 500) console.log("[petri]", e?.message ?? e);
  send(res, code, { error: e?.message ?? String(e), code: e?.code ?? null, platform: e?.platform ?? null });
};
const TYPES = { mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", aac: "audio/aac", mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", webm: "video/webm", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
/** A local file, with byte ranges so a video can seek. */
function sendFile(req, res, file) {
  const size = statSync(file).size;
  const type = TYPES[file.split(".").pop().toLowerCase()] ?? "application/octet-stream";
  const r = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? "");
  if (r && (r[1] || r[2])) {
    const start = r[1] ? +r[1] : Math.max(0, size - +r[2]);
    const end = r[1] && r[2] ? Math.min(+r[2], size - 1) : size - 1;
    if (start >= size) { res.writeHead(416, { "content-range": `bytes */${size}` }); return res.end(); }
    res.writeHead(206, { "content-type": type, "content-length": end - start + 1, "content-range": `bytes ${start}-${end}/${size}`, "accept-ranges": "bytes", "cache-control": "private, max-age=3600" });
    return createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { "content-type": type, "content-length": size, "accept-ranges": "bytes", "cache-control": "private, max-age=3600" });
  createReadStream(file).pipe(res);
}
// JSON bodies only, at most 1 MB (uploads stream through their own routes)
const MAX_BODY = 1 << 20;
const readBody = (req) => new Promise((resolve, reject) => {
  let b = "", n = 0;
  req.on("data", (d) => { n += d.length; if (n > MAX_BODY) { reject(Object.assign(new Error("That request is too large."), { status: 413 })); req.destroy(); return; } b += d; });
  req.on("end", () => { try { resolve(b ? JSON.parse(b) : {}); } catch { resolve({}); } });
});
const need = (uid) => { if (!uid || !pairInfo(uid)) throw Object.assign(new Error("Connect with One first."), { code: "signed_out", status: 401 }); return uid; };
/** How many hashtags the person's brief searches (on topics only), or null when there is no brief to read. */
const briefTags = (req, url) => { const uid = userOf(req); const h = url.searchParams.get("host") || (uid ? siteOf(uid) : null); if (!uid || !h) return null; const b = getBrief(uid, hostOf(h), cachedScan(uid, hostOf(h))); return b ? termsOf(b).hashtags.length : null; };
const hostParam = (url, uid) => { const h = url.searchParams.get("host") || siteOf(uid); if (!h) throw Object.assign(new Error("Read your site first."), { status: 400 }); return hostOf(h); };

function summary(access) {
  if (!access || access.policy === "full") return "Full access";
  if (access.policy === "methods") return (access.methods ?? []).every((m) => m === "GET") ? "Read only" : "Read and write";
  return `${access.actions?.length ?? 0} chosen actions`;
}

/** How this person's site gets read: their own Firecrawl connection through One, never a key on this server. */
async function readVia(uid, conns) {
  conns ??= await connections(uid);
  return conns.some((c) => c.platform === "firecrawl") ? "grant" : null;
}

async function me(req, res) {
  const uid = ensureUser(req, res);
  const pair = pairInfo(uid);
  let conns = [];
  let error = null;
  if (pair) { try { conns = await connections(uid); } catch (e) { error = e?.message ?? String(e); } }
  const site = siteOf(uid);
  // what the workspace rail shows: pages read, the brief's one-line kind, what the searches spent
  const scan = site ? cachedScan(uid, site) : null;
  const brief = site ? getBrief(uid, site, scan) : null;
  const sp = site ? savedSpace(uid, site) : null;
  return send(res, 200, {
    pagesRead: scan?.pages?.filter((p) => p.status === "read").length ?? null, kind: brief?.kind ?? null, hasBrief: !!brief,
    spent: sp ? sp.spent ?? 0 : null, cap: sp?.plan?.capUsd ?? null,
    signedIn: !!pair, ended: endedNote(uid), error, ai: aiReady(), site, read: pair && !error ? await readVia(uid, conns) : null,
    connections: conns.map((c) => ({ platform: c.platform, title: c.title, account: c.account, access: summary(c.access) })),
    needs: pair && !error ? await coverage(uid) : Object.fromEntries(Object.keys(NEEDS).map((n) => [n, false])),
    space: site ? spaceState(uid, site).status : "none",
  });
}

const routes = [
  // v12: everything a page reads in one call; ?at= opens an earlier search of the same site
  ["GET", /^\/api\/view$/, async (req, res, url) => { const uid = ensureUser(req, res); const h = url.searchParams.get("host") ? hostOf(url.searchParams.get("host")) : siteOf(uid); send(res, 200, { ...viewOf(uid, h, { at: url.searchParams.get("at") }), signedIn: !!pairInfo(uid) }); }],
  ["GET", /^\/api\/view\/make\/([\w.-]+)$/, async (req, res, url, m) => { const uid = ensureUser(req, res); send(res, 200, makeViewOf(uid, m[1])); }],
  ["GET", /^\/api\/me$/, me],
  ["POST", /^\/api\/me\/site$/, async (req, res) => { const uid = ensureUser(req, res); const b = await readBody(req); setSite(uid, hostOf(b.host)); send(res, 200, { site: siteOf(uid) }); }],
  ["GET", /^\/api\/one\/authorize$/, async (req, res, url) => {
    if (!userOf(req)) { ensureUser(req, res); res.writeHead(302, { location: url.pathname + url.search }); return res.end(); }
    return authorize(req, res);
  }],
  ["GET", /^\/api\/one\/callback$/, async (req, res) => { const uid = userOf(req); if (uid) { forgetConnections(uid); resolver.forget(uid); } return callback(req, res); }],
  ["POST", /^\/api\/one\/disconnect$/, async (req, res) => { const uid = need(userOf(req)); await one.disconnect(uid); forgetConnections(uid); resolver.forget(uid); send(res, 200, { ok: true }); }],

  // the site read: signed in only, on their own Firecrawl
  ["GET", /^\/api\/scan\/start$/, async (req, res, url) => {
    const uid = need(userOf(req));
    const raw = url.searchParams.get("url") || siteOf(uid);
    if (!raw) return send(res, 400, { error: "Type your site first." });
    const via = await readVia(uid);
    if (!via) return send(res, 409, { error: "Connect Firecrawl so Petri can read your site.", code: "not_connected", platform: "firecrawl" });
    setSite(uid, hostOf(raw));
    send(res, 200, startScan(uid, raw, { fresh: url.searchParams.has("fresh"), via }));
  }],
  ["GET", /^\/api\/scan\/([\w-]+)$/, async (req, res, url, m) => { const j = getScan(userOf(req), m[1]); return j ? send(res, 200, j) : send(res, 404, { error: "No such read" }); }],
  ["GET", /^\/api\/site$/, async (req, res, url) => { const uid = ensureUser(req, res); const h = hostParam(url, uid); const s = cachedScan(uid, h); return s ? send(res, 200, s) : send(res, 404, { error: "Not read yet" }); }],

  // the brief: what Petri understood, as the person fixed it
  ["GET", /^\/api\/brief$/, async (req, res, url) => { const uid = ensureUser(req, res); const h = hostParam(url, uid); let scan = cachedScan(uid, h); if (scan && !scan.brief && !existsSync(DATA + "briefs/" + safe(uid) + "/" + safe(h) + ".json")) scan = await ensureBrief(uid, h).catch(() => scan); const b = getBrief(uid, h, scan); return b ? send(res, 200, { ...b, read: scan ? { pages: (scan.pages ?? []).filter((p) => p.status === "read").length, at: scan.finishedAt ?? null } : null }) : send(res, 404, { error: "Read your site first." }); }],
  ["PUT", /^\/api\/brief$/, async (req, res, url) => { const uid = need(userOf(req)); send(res, 200, saveBrief(uid, hostParam(url, uid), await readBody(req))); }],
  // more phrases and hashtags for a topic the person made (their Claude Code, on demand)
  ["POST", /^\/api\/brief\/suggest$/, async (req, res, url) => { const uid = need(userOf(req)); const h = hostParam(url, uid); send(res, 200, await suggestFor(uid, h, cachedScan(uid, h), await readBody(req))); }],

  // the space
  ["GET", /^\/api\/space$/, async (req, res, url) => { const uid = ensureUser(req, res); send(res, 200, spaceState(uid, hostParam(url, uid))); }],
  ["GET", /^\/api\/space\/rules$/, async (req, res) => send(res, 200, { limits: LIMITS, prices: PRICES, rule: RULE })],
  // Instagram is priced on every hashtag it will search: the page sends how many (tags), else the saved brief says
  ["POST", /^\/api\/space\/quote$/, async (req, res, url) => { const body = await readBody(req); const plan = cleanPlan(body); const tags = body?.tags != null && Number.isFinite(+body.tags) ? Math.max(0, Math.round(+body.tags)) : briefTags(req, url); send(res, 200, { plan, ...quote(plan, { tags }), depths: depthQuotes(plan, { tags }) }); }],
  // what the person's own apps say before a search: X's credits from Petri's last call to it
  ["GET", /^\/api\/space\/apps$/, async (req, res, url) => { const uid = ensureUser(req, res); send(res, 200, appStates(uid, hostParam(url, uid))); }],
  // search for more on the saved space: TikTok, deeper, new phrases, six months back
  ["POST", /^\/api\/space\/more\/quote$/, async (req, res, url) => { const uid = need(userOf(req)); send(res, 200, quoteMore(uid, hostParam(url, uid), await readBody(req))); }],
  ["POST", /^\/api\/space\/more$/, async (req, res, url) => { const uid = need(userOf(req)); const h = hostParam(url, uid); startMore(uid, h, await readBody(req)); send(res, 200, spaceState(uid, h)); }],
  // what is left of their Apify plan this month (a free read on their grant)
  ["GET", /^\/api\/apify\/balance$/, async (req, res, url) => send(res, 200, await apifyBalance(need(userOf(req)), { fresh: url.searchParams.has("fresh") }))],
  ["POST", /^\/api\/space\/start$/, async (req, res, url) => { const uid = need(userOf(req)); const h = hostParam(url, uid); startSpace(uid, h, await readBody(req)); send(res, 200, spaceState(uid, h)); }],
  ["POST", /^\/api\/space\/stop$/, async (req, res, url) => { const uid = need(userOf(req)); const h = hostParam(url, uid); stopSpace(uid, h); send(res, 200, spaceState(uid, h)); }],
  ["GET", /^\/api\/showcase$/, async (req, res) => {
    const uid = ensureUser(req, res);
    const own = siteOf(uid) && savedSpace(uid, siteOf(uid));
    if (own?.videos?.length) return send(res, 200, { from: "yours", data: own });
    send(res, 200, { from: null, data: null });
  }],

  // second by second
  ["GET", /^\/api\/watch\/([\w.-]+)$/, async (req, res, url, m) => { const uid = ensureUser(req, res); send(res, 200, watchState(uid, hostParam(url, uid), m[1])); }],
  ["POST", /^\/api\/watch\/([\w.-]+)\/start$/, async (req, res, url, m) => { const uid = need(userOf(req)); const h = hostParam(url, uid); startWatch(uid, h, m[1]); send(res, 200, watchState(uid, h, m[1])); }],

  // make yours
  ["GET", /^\/api\/make\/fits$/, async (req, res, url) => { const uid = ensureUser(req, res); send(res, 200, fitsOf(uid, hostParam(url, uid))); }],
  ["GET", /^\/api\/make\/([\w.-]+)\/read$/, async (req, res, url, m) => { const uid = ensureUser(req, res); send(res, 200, readOf(uid, hostParam(url, uid), m[1])); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/idea$/, async (req, res, url, m) => { const uid = need(userOf(req)); send(res, 200, await draftIdea(uid, hostParam(url, uid), m[1])); }],
  ["PUT", /^\/api\/make\/([\w.-]+)\/idea$/, async (req, res, url, m) => { const uid = need(userOf(req)); send(res, 200, saveIdea(uid, m[1], await readBody(req))); }],
  ["GET", /^\/api\/make\/([\w.-]+)\/prompt$/, async (req, res, url, m) => { const uid = need(userOf(req)); send(res, 200, promptOf(uid, hostParam(url, uid), m[1])); }],
  ["PUT", /^\/api\/make\/([\w.-]+)\/prompt$/, async (req, res, url, m) => { const uid = need(userOf(req)); savePrompt(uid, m[1], (await readBody(req)).text ?? null); send(res, 200, promptOf(uid, hostParam(url, uid), m[1])); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/voice\/hook$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, await speakHook(uid, m[1], b.voiceId, b.name)); }],
  ["PUT", /^\/api\/make\/([\w.-]+)\/heard$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, markHeard(uid, m[1], b.voiceId, b.kind)); }],
  ["GET", /^\/api\/make\/([\w.-]+)\/wave$/, async (req, res, url, m) => send(res, 200, (await waveOf(need(userOf(req)), m[1])) ?? {})],
  ["GET", /^\/api\/make\/([\w.-]+)\/plan$/, async (req, res, url, m) => send(res, 200, await planWithPrices(need(userOf(req)), m[1]))],
  ["PUT", /^\/api\/make\/([\w.-]+)\/model$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, setModel(uid, m[1], b.slot, b.endpoint)); }],
  ["PUT", /^\/api\/make\/([\w.-]+)\/route$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, setRoute(uid, m[1], b.route, b.split)); }],
  ["PUT", /^\/api\/make\/([\w.-]+)\/clip$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, useClip(uid, m[1], b.slot, !!b.use)); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/stop$/, async (req, res, url, m) => { const uid = need(userOf(req)); send(res, 200, stopClip(uid, m[1], (await readBody(req)).slot)); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/refs$/, async (req, res, url, m) => { const uid = need(userOf(req)); send(res, 200, await addRef(uid, hostParam(url, uid), m[1], await readBody(req))); }],
  ["PUT", /^\/api\/make\/([\w.-]+)\/refs$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, editRef(uid, m[1], b.id, b)); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/upload$/, async (req, res, url, m) => {
    const uid = need(userOf(req));
    const kind = url.searchParams.get("kind") === "ref" ? "ref" : "half";
    const { name, path } = uploadPath(uid, m[1], kind, url.searchParams.get("ext"));
    await new Promise((resolve, reject) => { let n = 0; const out = createWriteStream(path); req.on("data", (d) => { n += d.length; if (n > 600e6) { req.destroy(); reject(Object.assign(new Error("That file is over 600 MB."), { status: 413 })); } }); req.pipe(out); out.on("finish", resolve); out.on("error", reject); });
    send(res, 200, kind === "half" ? await saveHalf(uid, m[1], name) : { file: name });
  }],
  ["POST", /^\/api\/make\/([\w.-]+)\/cut$/, async (req, res, url, m) => { const uid = need(userOf(req)); startCut(uid, m[1], await readBody(req)); send(res, 200, cutState(uid, m[1])); }],
  ["GET", /^\/api\/make\/([\w.-]+)\/cut$/, async (req, res, url, m) => send(res, 200, cutState(need(userOf(req)), m[1]))],
  ["GET", /^\/api\/make\/voices$/, async (req, res) => send(res, 200, { voices: await voices(need(userOf(req))) })],
  ["GET", /^\/api\/make\/studios$/, async (req, res) => send(res, 200, await studios(need(userOf(req))))],
  ["PUT", /^\/api\/make\/studio$/, async (req, res) => { const uid = need(userOf(req)); send(res, 200, await chooseStudio(uid, (await readBody(req)).studio)); }],
  ["GET", /^\/api\/make\/plans$/, async (req, res) => send(res, 200, await plans(need(userOf(req))))],
  ["POST", /^\/api\/make\/([\w.-]+)\/presenter$/, async (req, res, url, m) => send(res, 200, await makePresenter(need(userOf(req)), m[1]))],
  ["POST", /^\/api\/make\/([\w.-]+)\/talk$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, await makeTalk(uid, m[1], b.beat, b.engine)); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/talk-estimate$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, await talkEstimate(uid, m[1], b.beat)); }],
  ["GET", /^\/api\/make\/([\w.-]+)\/talks$/, async (req, res, url, m) => send(res, 200, await talkStatus(need(userOf(req)), m[1]))],
  ["GET", /^\/api\/make\/models$/, async (req, res) => send(res, 200, await models(need(userOf(req))))],
  ["GET", /^\/api\/make\/([\w.-]+)\/fit$/, async (req, res, url, m) => { const uid = need(userOf(req)); send(res, 200, await fitOf(uid, hostParam(url, uid), m[1])); }],
  // the video page: how it's made, with the split-screen read; old fits are looked at again once
  ["GET", /^\/api\/fit\/([\w.-]+)$/, async (req, res, url, m) => { const uid = need(userOf(req)); send(res, 200, await fitFor(uid, hostParam(url, uid), m[1])); }],
  // make yours v11: their video frame by frame, the storyboard, one Remotion video, ask for a change
  ["GET", /^\/api\/make\/([\w.-]+)\/breakdown$/, async (req, res, url, m) => { const uid = need(userOf(req)); send(res, 200, breakdownState(uid, hostParam(url, uid), m[1])); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/breakdown$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); startBreakdown(uid, hostParam(url, uid), m[1], { fresh: !!b.fresh }); send(res, 200, breakdownState(uid, hostParam(url, uid), m[1])); }],
  ["GET", /^\/api\/make\/bd\/([\w.-]+\/[\w.-]+\.jpg)$/, async (req, res, url, m) => { const uid = userOf(req); const f = uid && bdFile(uid, m[1]); return f ? sendFile(req, res, f) : send(res, 404, { error: "No such picture" }); }],
  ["PUT", /^\/api\/make\/([\w.-]+)\/how$/, async (req, res, url, m) => { const uid = need(userOf(req)); send(res, 200, setMakeRoute(uid, m[1], (await readBody(req)).route)); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/board$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); startBoard(uid, hostParam(url, uid), m[1], { route: b.route }); send(res, 200, boardState(uid, m[1])); }],
  ["GET", /^\/api\/make\/([\w.-]+)\/board$/, async (req, res, url, m) => send(res, 200, boardState(need(userOf(req)), m[1]))],
  ["GET", /^\/api\/make\/board\/([\w.-]+)\/([a-f0-9]{10})\/([\w.-]+\.(?:png|jpe?g))$/, async (req, res, url, m) => { const uid = userOf(req); const f = uid && stillFile(uid, m[1], m[2], m[3]); return f ? sendFile(req, res, f) : send(res, 404, { error: "No such still" }); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/render$/, async (req, res, url, m) => { const uid = need(userOf(req)); startRender(uid, m[1]); send(res, 200, renderState(uid, m[1])); }],
  ["GET", /^\/api\/make\/([\w.-]+)\/render$/, async (req, res, url, m) => send(res, 200, renderState(need(userOf(req)), m[1]))],
  ["POST", /^\/api\/make\/([\w.-]+)\/change$/, async (req, res, url, m) => { const uid = need(userOf(req)); startChange(uid, m[1], (await readBody(req)).text); send(res, 200, changeState(uid, m[1])); }],
  ["GET", /^\/api\/make\/([\w.-]+)\/change$/, async (req, res, url, m) => send(res, 200, changeState(need(userOf(req)), m[1]))],
  ["POST", /^\/api\/make\/([\w.-]+)\/own$/, async (req, res, url, m) => {
    const uid = need(userOf(req));
    const kind = url.searchParams.get("kind") === "music" ? "music" : "you";
    const { name, path } = ownUploadPath(uid, m[1], kind, url.searchParams.get("ext"));
    await new Promise((resolve, reject) => { let n = 0; const out = createWriteStream(path); req.on("data", (d) => { n += d.length; if (n > 900e6) { req.destroy(); reject(Object.assign(new Error("That file is over 900 MB."), { status: 413 })); } }); req.pipe(out); out.on("finish", resolve); out.on("error", reject); });
    send(res, 200, await saveOwn(uid, m[1], kind, name));
  }],
  ["PUT", /^\/api\/make\/([\w.-]+)\/music$/, async (req, res, url, m) => { const uid = need(userOf(req)); send(res, 200, await musicFromPath(uid, m[1], (await readBody(req)).path)); }],
  ["DELETE", /^\/api\/make\/([\w.-]+)\/music$/, async (req, res, url, m) => send(res, 200, noMusic(need(userOf(req)), m[1]))],
  ["POST", /^\/api\/make\/([\w.-]+)\/open$/, async (req, res, url, m) => send(res, 200, openFolder(need(userOf(req)), m[1]))],
  // the AI ways, each only on the person's click and priced first: a story's character + shots, an AI presenter
  ["GET", /^\/api\/make\/([\w.-]+)\/shots$/, async (req, res, url, m) => send(res, 200, await shotsState(need(userOf(req)), m[1]))],
  ["GET", /^\/api\/make\/([\w.-]+)\/shots\/prices$/, async (req, res, url, m) => send(res, 200, await storyPrices(need(userOf(req)), m[1]))],
  ["POST", /^\/api\/make\/([\w.-]+)\/sheet$/, async (req, res, url, m) => send(res, 200, await makeSheet(need(userOf(req)), m[1]))],
  ["POST", /^\/api\/make\/([\w.-]+)\/shots\/(\d+)\/still$/, async (req, res, url, m) => send(res, 200, await makeStill(need(userOf(req)), m[1], Number(m[2])))],
  ["PUT", /^\/api\/make\/([\w.-]+)\/approve$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, approve(uid, m[1], b.what, b.i, b.ok !== false)); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/shots\/(\d+)\/animate$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, await animateShot(uid, m[1], Number(m[2]), b.endpoint)); }],
  ["GET", /^\/api\/make\/([\w.-]+)\/avatar$/, async (req, res, url, m) => send(res, 200, await avatarState(need(userOf(req)), m[1]))],
  ["POST", /^\/api\/make\/([\w.-]+)\/avatar\/(\d+)$/, async (req, res, url, m) => send(res, 200, await avatarClip(need(userOf(req)), m[1], Number(m[2])))],
  ["GET", /^\/api\/make\/([\w.-]+)$/, async (req, res, url, m) => { const uid = ensureUser(req, res); send(res, 200, savedMake(uid, m[1]) ?? {}); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/script$/, async (req, res, url, m) => { const uid = need(userOf(req)); send(res, 200, await writeScript(uid, hostParam(url, uid), m[1])); }],
  ["PUT", /^\/api\/make\/([\w.-]+)\/script$/, async (req, res, url, m) => { const uid = need(userOf(req)); send(res, 200, updateScript(uid, m[1], (await readBody(req)).beats ?? [])); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/voice$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, await speak(uid, m[1], b.voiceId, b.name)); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/estimate$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, await estimate(uid, m[1], b.slot ?? b.beat, b.endpoint)); }],
  ["POST", /^\/api\/make\/([\w.-]+)\/clip$/, async (req, res, url, m) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, await makeClip(uid, m[1], b.slot ?? b.beat, b.endpoint ?? b.actionId)); }],
  ["GET", /^\/api\/make\/([\w.-]+)\/clips$/, async (req, res, url, m) => send(res, 200, await clipStatus(need(userOf(req)), m[1]))],
  ["GET", /^\/api\/media\/([\w.-]+\.(mp3|mp4|mov|webm|m4v|wav|m4a|aac))$/, async (req, res, url, m) => {
    const uid = userOf(req);
    const file = `${MEDIA}${safe(uid ?? "")}/${m[1]}`;
    if (!uid || !existsSync(file)) return send(res, 404, { error: "No such file" });
    if (url.searchParams.has("download")) res.setHeader("content-disposition", `attachment; filename="${m[1]}"`); // Make yours: Download saves the file
    return sendFile(req, res, file);
  }],
  ["GET", /^\/api\/make\/ref\/([\w.-]+\.jpg)$/, async (req, res, url, m) => { const uid = userOf(req); const f = uid && refFrame(uid, m[1]); return f ? sendFile(req, res, f) : send(res, 404, { error: "No such picture" }); }],

  // what this Mac needs (Claude Code, Remotion, ffmpeg, whisper) and how to install what is missing
  ["GET", /^\/api\/tools$/, async (req, res) => send(res, 200, { tools: tools() })],
  // your app's look: read on this Mac from the folder the person names
  ["GET", /^\/api\/look$/, async (req, res) => send(res, 200, publicLook(savedLook(ensureUser(req, res))) ?? {})],
  ["POST", /^\/api\/look$/, async (req, res) => { const uid = need(userOf(req)); const b = await readBody(req); send(res, 200, await readLook(uid, { folder: b.folder, screens: b.screens })); }],
  ["POST", /^\/api\/look\/screens$/, async (req, res) => { const uid = need(userOf(req)); send(res, 200, await readScreensOnly(uid, (await readBody(req)).screens)); }],
  ["GET", /^\/api\/look\/screen\/(\d+)$/, async (req, res, url, m) => { const uid = userOf(req); const f = uid && screenFile(uid, m[1], url.searchParams.has("full")); return f ? sendFile(req, res, f) : send(res, 404, { error: "No such screen" }); }],

  // creators
  ["POST", /^\/api\/creators\/([^/]+)\/email$/, async (req, res, url, m) => { m[1] = decodeURIComponent(m[1]); const uid = need(userOf(req)); send(res, 200, await findEmail(uid, hostParam(url, uid), m[1])); }],
  ["POST", /^\/api\/creators\/([^/]+)\/note$/, async (req, res, url, m) => { m[1] = decodeURIComponent(m[1]); const uid = need(userOf(req)); send(res, 200, await writeNote(uid, hostParam(url, uid), m[1])); }],
  ["POST", /^\/api\/creators\/([^/]+)\/draft$/, async (req, res, url, m) => { m[1] = decodeURIComponent(m[1]); const uid = need(userOf(req)); send(res, 200, await saveDraft(uid, hostParam(url, uid), m[1], await readBody(req))); }],
  ["GET", /^\/api\/outreach$/, async (req, res) => send(res, 200, { outreach: outreach(ensureUser(req, res)) })],

  // results
  ["GET", /^\/api\/results$/, async (req, res, url) => { const uid = need(userOf(req)); send(res, 200, await results(uid, hostParam(url, uid))); }],
  ["POST", /^\/api\/results\/link$/, async (req, res, url) => { const uid = need(userOf(req)); send(res, 200, await makeLink(uid, hostParam(url, uid), await readBody(req))); }],
  ["POST", /^\/api\/results\/post$/, async (req, res, url) => { const uid = need(userOf(req)); send(res, 200, await trackPost(uid, hostParam(url, uid), (await readBody(req)).url)); }],

  // what Petri did: the actions it chose on the grant, and every call
  ["GET", /^\/api\/activity$/, async (req, res) => {
    const uid = ensureUser(req, res);
    const calls = existsSync(DATA + "calls.jsonl") ? readFileSync(DATA + "calls.jsonl", "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((c) => c.uid === uid).slice(-150).reverse().map(({ uid: _u, ...c }) => c) : [];
    send(res, 200, { chosen: resolver.chosen(uid), calls, needs: Object.entries(NEEDS).map(([id, n]) => ({ id, platform: n.platform, why: n.why, say: n.say })) });
  }],
];

// The app's pages, served by Vite from ../app on this same port. Vite may read only that folder.
const { createServer: createVite } = await import(ROOT + "node_modules/vite/dist/node/index.js");
const { default: react } = await import(ROOT + "node_modules/@vitejs/plugin-react/dist/index.js");
const fromApp = createRequire(APP + "index.html");
const vite = await createVite({
  root: APP, configFile: false, appType: "custom", logLevel: "warn", plugins: [react()],
  css: { postcss: { plugins: [fromApp("tailwindcss")({ config: APP + "tailwind.config.ts" }), fromApp("autoprefixer")] } },
  server: { middlewareMode: true, hmr: false, fs: { strict: true, allow: [APP] } },
});
const page = async (req, res, url) => {
  if (req.method !== "GET") { res.statusCode = 404; return res.end(); }
  const html = await vite.transformIndexHtml(url.pathname + url.search, readFileSync(APP + "index.html", "utf8"));
  res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  res.end(html);
};

// Only this app's own pages may change things. Browsers say where a request comes from
// (Sec-Fetch-Site, else Origin): a page on another site, or on another localhost port, is refused.
// The sign-in callback arrives from One as a normal page visit, so plain GETs stay open.
const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`, `[::1]:${PORT}`]);
const CHANGES_ON_GET = /^\/api\/scan\/start$/;
function refused(req, url) {
  if (!url.pathname.startsWith("/api/")) return null;
  if (!HOSTS.has(String(req.headers.host ?? ""))) return "Petri only answers on localhost.";
  if (req.method === "GET" && !CHANGES_ON_GET.test(url.pathname)) return null;
  const site = req.headers["sec-fetch-site"];
  if (site) return site === "same-origin" || site === "none" ? null : "Only Petri's own pages can do that.";
  const origin = req.headers.origin;
  if (origin && !HOSTS.has(origin.replace(/^https?:\/\//, ""))) return "Only Petri's own pages can do that.";
  return null;
}

const handler = async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const no = refused(req, url);
  if (no) return send(res, 403, { error: no });
  try {
    for (const [method, re, fn] of routes) {
      const m = url.pathname.match(re);
      if (m && req.method === method) return await fn(req, res, url, m);
    }
    if (url.pathname.startsWith("/api/")) return send(res, 404, { error: "No such route" });
    vite.middlewares(req, res, () => page(req, res, url).catch((e) => { console.log("[petri] page", e?.message); if (!res.headersSent) { res.statusCode = 500; res.end(); } }));
  } catch (e) {
    if (!res.headersSent) fail(res, e);
    else res.end();
  }
};
// localhost only: both loopback addresses, nothing on the network
http.createServer(handler).listen(PORT, "127.0.0.1", () => console.log(`[petri] on http://localhost:${PORT}`));
http.createServer(handler).listen(PORT, "::1").on("error", () => {});

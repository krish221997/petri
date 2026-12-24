// Finding short videos, one adapter per app. Each turns that app's own answer into one shape:
//   { id, code, platform, handle, name, views, likes, comments, shares, posted, poster, avatar,
//     url, video, caption, secs, verified, pinned, transcript }
// and reads each creator's recent posts, so Petri can say what is usual for them.
// Instagram and TikTok run as Apify scrapers on the person's Apify account (store names below,
// swappable in .env); YouTube and X are their own APIs. Every call is a need, resolved on the grant.
import { call } from "../lib/one.mjs";

export const DAY = 86_400_000;
export const ACTORS = {
  igTags: process.env.PETRI_ACTOR_IG_TAGS || "apify~instagram-hashtag-scraper",
  igReels: process.env.PETRI_ACTOR_IG_REELS || "apify~instagram-reel-scraper",
  igProfiles: process.env.PETRI_ACTOR_IG_PROFILES || "apify~instagram-profile-scraper",
  igPosts: process.env.PETRI_ACTOR_IG_POSTS || "apify~instagram-scraper",
  tiktok: process.env.PETRI_ACTOR_TIKTOK || "clockworks~tiktok-scraper",
};
export const daysAgo = (iso) => (iso ? (Date.now() - new Date(iso).getTime()) / DAY : null);
export const median = (xs) => { const a = xs.filter((x) => Number.isFinite(x)).sort((p, q) => p - q); if (!a.length) return null; const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const num = (x) => (x === null || x === undefined || x === "" || Number(x) < 0 ? null : Number(x));
const isoSecs = (d) => { const m = String(d ?? "").match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/); return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : null; };
const fail = (r, what) => { const e = new Error(`${what}: ${r.error}`); e.code = r.code; throw e; };

/**
 * An Apify scraper, run to the end, its dataset items back. Started, then checked on, then read:
 * One closes any single call after about 30 seconds, and a scraper often runs for minutes.
 */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DONE = new Set(["SUCCEEDED", "FAILED", "ABORTED", "TIMED-OUT", "TIMED_OUT"]);
export async function apify(uid, actor, input, what, { maxSecs = 600, onProgress, onDone, maxUsd } = {}) {
  const query = { timeout: String(maxSecs), ...(maxUsd ? { maxTotalChargeUsd: String(Math.max(0.05, Math.round(maxUsd * 100) / 100)) } : {}) };
  const started = await call(uid, "apify.start", { params: [actor], body: input, query });
  if (!started.ok) fail(started, what);
  const runId = started.data?.data?.id ?? started.data?.id;
  if (!runId) fail({ error: "Apify did not say which run it started" }, what);
  const t0 = Date.now();
  let run = started.data?.data ?? started.data;
  while (!DONE.has(run?.status)) {
    if (Date.now() - t0 > (maxSecs + 60) * 1000) fail({ error: `still running after ${Math.round(maxSecs / 60)} minutes` }, what);
    await sleep(2000);
    const s = await call(uid, "apify.status", { params: [runId], query: { waitForFinish: "20" }, timeoutMs: 28_000 });
    if (s.ok) { run = s.data?.data ?? s.data; onProgress?.(run); }
  }
  onDone?.(run);
  if (run.status !== "SUCCEEDED") fail({ error: `the scraper stopped (${run.status.toLowerCase()})${run.statusMessage ? `: ${run.statusMessage}` : ""}` }, what);
  const items = [];
  for (let offset = 0; ; offset += 1000) {
    const r = await call(uid, "apify.items", { params: [runId], query: { clean: "true", offset: String(offset), limit: "1000" }, timeoutMs: 28_000 });
    if (!r.ok) fail(r, what);
    const page = Array.isArray(r.data) ? r.data : r.data?.items ?? [];
    items.push(...page);
    if (page.length < 1000) break;
  }
  return items.filter((i) => !i.error);
}

// ---- Instagram -----------------------------------------------------------------
const igReel = (i) => ({
  id: `ig-${i.shortCode}`, code: i.shortCode, platform: "instagram", handle: i.ownerUsername, name: i.ownerFullName || i.ownerUsername,
  views: num(i.videoPlayCount ?? i.igPlayCount ?? i.videoViewCount), likes: num(i.likesCount), comments: num(i.commentsCount), shares: num(i.sharesCount ?? i.reshareCount),
  posted: i.timestamp ?? null, poster: i.displayUrl ?? null, avatar: i.ownerProfilePicUrl ?? null, url: i.url || `https://www.instagram.com/reel/${i.shortCode}/`,
  video: i.videoUrl ?? null, caption: i.caption ?? "", secs: i.videoDuration ? Math.round(i.videoDuration) : null, verified: null, pinned: !!i.isPinned, transcript: i.transcript ?? null,
  lang: null, place: i.locationName ?? null, ai: null, paid: !!i.paidPartnership,
});
/** Instagram searches every hashtag the person kept: `per` reels from each, at least 5, so the results
 *  can pass `videos` when there are many hashtags. The quote prices `results`, the count Apify bills. */
export const igTagPlan = (videos, nTags) => {
  const tags = Math.max(0, nTags | 0);
  const per = tags ? Math.max(5, Math.ceil((videos ?? 90) / tags)) : 0;
  return { tags, per, results: tags * per };
};
export const instagram = {
  app: "apify", label: "Instagram",
  async search(uid, terms, size = {}) {
    const tags = terms.hashtags;
    if (!tags.length) return { found: [], owners: [] };
    const { per } = igTagPlan(size.videos ?? 90, tags.length);
    const items = await apify(uid, ACTORS.igTags, { hashtags: tags, resultsType: "reels", resultsLimit: per }, "Instagram hashtags", size.opts);
    const found = items.filter((i) => i.shortCode && (i.type === "Video" || i.productType === "clips" || i.videoUrl)).map(igReel);
    const best = new Map();
    for (const r of found) best.set(r.handle, Math.max(best.get(r.handle) ?? 0, r.views ?? (r.likes ?? 0) * 30));
    return { found, owners: [...best].sort((a, b) => b[1] - a[1]).map(([h]) => h) };
  },
  async recent(uid, handles, size = {}) {
    const items = await apify(uid, ACTORS.igReels, { username: handles, resultsLimit: size.posts ?? 30, skipPinnedPosts: true }, "Instagram reels", size.opts);
    return { reels: items.filter((i) => i.shortCode).map(igReel), people: {} };
  },
  async profiles(uid, handles, opts) {
    const items = await apify(uid, ACTORS.igProfiles, { usernames: handles }, "Instagram profiles", opts);
    return Object.fromEntries(items.filter((p) => p.username).map((p) => [p.username, {
      name: p.fullName || p.username, followers: num(p.followersCount), posts: num(p.postsCount), verified: !!p.verified, bio: p.biography ?? "",
      url: p.externalUrl ?? p.externalUrls?.[0]?.url ?? null, pic: p.profilePicUrlHD ?? p.profilePicUrl ?? null, category: p.businessCategoryName ?? null,
      profile: `https://www.instagram.com/${p.username}/`, country: null,
    }]));
  },
  /** One post's numbers now, for the person's own video on Results. */
  async post(uid, url) {
    const items = await apify(uid, ACTORS.igPosts, { directUrls: [url], resultsType: "posts", resultsLimit: 1 }, "Instagram post");
    return items[0] ? igReel(items[0]) : null;
  },
};

// ---- TikTok --------------------------------------------------------------------
const TT_OFF = { shouldDownloadVideos: false, shouldDownloadCovers: false, shouldDownloadSlideshowImages: false, shouldDownloadAvatars: false, shouldDownloadMusicCovers: false, downloadSubtitlesOptions: "NEVER_DOWNLOAD_SUBTITLES" };
const ttReel = (i) => ({
  id: `tt-${i.id}`, code: String(i.id), platform: "tiktok", handle: i.authorMeta?.name, name: i.authorMeta?.nickName || i.authorMeta?.name,
  followers: num(i.authorMeta?.fans), // on every search result, so Petri can pick who to measure before paying to (space.mjs pickToMeasure)
  views: num(i.playCount), likes: num(i.diggCount), comments: num(i.commentCount), shares: num(i.shareCount),
  posted: i.createTimeISO ?? null, poster: i.videoMeta?.coverUrl ?? null, avatar: i.authorMeta?.avatar ?? null, url: i.webVideoUrl ?? null,
  video: i.mediaUrls?.[0] ?? null, caption: i.text ?? "", secs: num(i.videoMeta?.duration), verified: i.authorMeta?.verified ?? null, pinned: !!i.isPinned, transcript: null,
  lang: i.textLanguage && i.textLanguage !== "un" ? i.textLanguage : null, place: i.locationCreated ?? null,
  ai: i.isAiGenerated === true ? "TikTok marks it AI-generated" : null, paid: !!(i.isAd || i.isSponsored),
});
const ttPerson = (a) => a && { name: a.nickName || a.name, followers: num(a.fans), posts: num(a.video), verified: !!a.verified, bio: a.signature ?? "", url: a.bioLink ?? null, pic: a.avatar ?? null, profile: `https://www.tiktok.com/@${a.name}`, country: a.region ?? null };
export const tiktok = {
  app: "apify", label: "TikTok",
  async search(uid, terms, size = {}) {
    const qs = terms.phrases.slice(0, Math.max(1, Math.min(terms.phrases.length, Math.ceil((size.videos ?? 50) / 25))));
    const per = Math.max(5, Math.ceil((size.videos ?? 50) / qs.length));
    const items = await apify(uid, ACTORS.tiktok, { ...TT_OFF, searchQueries: qs, searchSection: "/video", resultsPerPage: per, ...((size.windowDays ?? 90) <= 90 ? { videoSearchDateFilter: "LAST_3_MONTHS" } : {}) }, "TikTok search", size.opts);
    const found = items.filter((i) => i.id && i.authorMeta?.name).map(ttReel);
    const best = new Map();
    for (const r of found) best.set(r.handle, Math.max(best.get(r.handle) ?? 0, r.views ?? 0));
    return { found, owners: [...best].sort((a, b) => b[1] - a[1]).map(([h]) => h) };
  },
  async recent(uid, handles, size = {}) {
    const items = await apify(uid, ACTORS.tiktok, { ...TT_OFF, profiles: handles, profileScrapeSections: ["videos"], profileSorting: "latest", excludePinnedPosts: true, resultsPerPage: size.posts ?? 30 }, "TikTok profiles", size.opts);
    const people = {};
    for (const i of items) if (i.authorMeta?.name && !people[i.authorMeta.name]) people[i.authorMeta.name] = ttPerson(i.authorMeta);
    return { reels: items.filter((i) => i.id && i.authorMeta?.name).map(ttReel), people };
  },
};

// ---- YouTube Shorts ------------------------------------------------------------
async function ytVideos(uid, ids) {
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    const r = await call(uid, "yt.videos", { query: { part: "snippet,statistics,contentDetails", id: ids.slice(i, i + 50).join(","), maxResults: "50" } });
    if (r.ok) quota.used += 1;
    if (!r.ok) fail(r, "YouTube videos");
    out.push(...(r.data?.items ?? []));
  }
  return out.map((v) => ({
    id: `yt-${v.id}`, code: v.id, platform: "youtube", handle: v.snippet?.channelTitle, channelId: v.snippet?.channelId, name: v.snippet?.channelTitle,
    views: num(v.statistics?.viewCount), likes: num(v.statistics?.likeCount), comments: num(v.statistics?.commentCount), shares: null,
    posted: v.snippet?.publishedAt ?? null, poster: v.snippet?.thumbnails?.maxres?.url ?? v.snippet?.thumbnails?.high?.url ?? null, avatar: null,
    url: `https://www.youtube.com/shorts/${v.id}`, video: null, caption: [v.snippet?.title, v.snippet?.description].filter(Boolean).join("\n"),
    secs: isoSecs(v.contentDetails?.duration), verified: null, pinned: false, transcript: null,
    lang: (v.snippet?.defaultAudioLanguage ?? v.snippet?.defaultLanguage ?? "").slice(0, 2) || null, place: null, ai: null, paid: false,
  }));
}
/** YouTube's own "Made with AI" label. The API doesn't show it to anyone but the owner; the public page does. */
export async function ytAiLabel(code) {
  try {
    const r = await fetch(`https://www.youtube.com/shorts/${code}`, { headers: { "user-agent": "Mozilla/5.0", "accept-language": "en-US" }, signal: AbortSignal.timeout(12_000) });
    const html = await r.text();
    return /"accessibilityText":"AI: Content was made with AI"|"bodyHeader":\{"content":"Made with AI"\}/.test(html) ? "YouTube labels it made with AI" : null;
  } catch { return undefined; }
}
export const quota = { used: 0, searches: 0 };
export const youtube = {
  app: "youtube-data", label: "YouTube",
  /**
   * Subscribers per channel id, before anyone is measured (space.mjs pickToMeasure): 50 channels a call,
   * part statistics only, free on the person's YouTube grant. A hidden count is left out. Never throws:
   * when YouTube stops answering, the channels read so far come back and the rest stay unknown.
   */
  async followers(uid, channelIds) {
    const out = new Map();
    const ids = [...new Set(channelIds.filter(Boolean))];
    for (let i = 0; i < ids.length; i += 50) {
      try {
        const r = await call(uid, "yt.channels", { query: { part: "statistics", id: ids.slice(i, i + 50).join(","), maxResults: "50" } });
        if (!r.ok) break;
        quota.used += 1;
        for (const c of r.data?.items ?? []) if (c?.id && !c.statistics?.hiddenSubscriberCount) { const n = num(c.statistics?.subscriberCount); if (n !== null) out.set(c.id, n); }
      } catch { break; }
    }
    return out;
  },
  async search(uid, terms, size = {}) {
    const after = new Date(Date.now() - (size.windowDays ?? 90) * DAY).toISOString().replace(/\.\d+Z$/, "Z");
    const want = size.videos ?? 50;
    const markets = size.markets?.length ? size.markets : [null];
    const ids = new Set();
    const qs = [...terms.phrases, ...terms.rivals.map((r) => `${r} app`)];
    // each search returns up to 50 Shorts and costs 1 of the 100 a day; stop once there are enough
    for (let i = 0; i < qs.length * markets.length && ids.size < want && i < (size.maxSearches ?? 20); i++) {
      const q = qs[i % qs.length];
      const region = markets[Math.floor(i / qs.length) % markets.length];
      const r = await call(uid, "yt.search", { query: { part: "snippet", q, type: "video", videoDuration: "short", order: "viewCount", publishedAfter: after, maxResults: "50", relevanceLanguage: size.language ?? "en", ...(region ? { regionCode: region } : {}) } });
      if (!r.ok) { if (ids.size) break; fail(r, "YouTube search"); }
      quota.searches += 1;
      size.onProgress?.({ searches: i + 1, found: ids.size });
      for (const it of r.data?.items ?? []) if (it.id?.videoId) ids.add(it.id.videoId);
    }
    const found = (await ytVideos(uid, [...ids].slice(0, want))).filter((v) => (v.secs ?? 0) <= 180);
    const best = new Map();
    for (const v of found) best.set(v.channelId, Math.max(best.get(v.channelId) ?? 0, v.views ?? 0));
    return { found, owners: [...best].sort((a, b) => b[1] - a[1]).map(([id]) => id) };
  },
  /**
   * Each channel's last posts. When YouTube stops answering partway (a dead sign-in, the day's quota),
   * the creators measured so far are kept: they come back with `error` saying what stopped it, and no
   * new channel is started after it.
   */
  async recent(uid, channelIds, size = {}) {
    const people = {};
    const reels = [];
    let stop = null;
    for (let i = 0; i < channelIds.length && !stop; i += 50) {
      const r = await call(uid, "yt.channels", { query: { part: "snippet,statistics,contentDetails", id: channelIds.slice(i, i + 50).join(","), maxResults: "50" } });
      if (!r.ok) { if (!reels.length) fail(r, "YouTube channels"); stop = Object.assign(new Error(`YouTube channels: ${r.error}`), { code: r.code }); break; }
      const list = r.data?.items ?? [];
      for (let j = 0; j < list.length && !stop; j += 6) {
        await Promise.all(list.slice(j, j + 6).map(async (c) => {
          const title = c.snippet?.title;
          people[title] = { name: title, followers: num(c.statistics?.subscriberCount), posts: num(c.statistics?.videoCount), verified: null, bio: c.snippet?.description ?? "", url: null, profile: c.snippet?.customUrl ? `https://www.youtube.com/${c.snippet.customUrl}` : `https://www.youtube.com/channel/${c.id}`, pic: c.snippet?.thumbnails?.high?.url ?? c.snippet?.thumbnails?.default?.url ?? null, country: c.snippet?.country ?? null, channelId: c.id };
          const uploads = c.contentDetails?.relatedPlaylists?.uploads;
          if (!uploads) return;
          try {
            const p = await call(uid, "yt.playlist", { query: { part: "contentDetails", playlistId: uploads, maxResults: String(size.posts ?? 30) } });
            if (!p.ok) return;
            const ids = (p.data?.items ?? []).map((it) => it.contentDetails.videoId);
            const got = (await ytVideos(uid, ids)).filter((v) => (v.secs ?? 0) <= 180).map((v) => ({ ...v, avatar: people[title].pic }));
            reels.push(...got);
            size.onCreator?.(title);
          } catch (e) { stop ??= e; }
        }));
      }
    }
    return { reels, people, error: stop ? String(stop.message || stop) : null, code: stop?.code ?? null };
  },
};

// ---- X -------------------------------------------------------------------------
const X_FIELDS = { "tweet.fields": "public_metrics,created_at,author_id,attachments,lang", expansions: "author_id,attachments.media_keys", "media.fields": "duration_ms,preview_image_url,public_metrics,variants,type", "user.fields": "public_metrics,profile_image_url,description,url,verified,username,name,entities" };
function xReels(data) {
  const users = new Map((data?.includes?.users ?? []).map((u) => [u.id, u]));
  const media = new Map((data?.includes?.media ?? []).map((m) => [m.media_key, m]));
  const out = [];
  for (const t of data?.data ?? []) {
    const m = (t.attachments?.media_keys ?? []).map((k) => media.get(k)).find((x) => x?.type === "video");
    if (!m) continue;
    const u = users.get(t.author_id) ?? {};
    const mp4 = (m.variants ?? []).filter((v) => v.content_type === "video/mp4").sort((a, b) => (b.bit_rate ?? 0) - (a.bit_rate ?? 0))[0];
    out.push({
      id: `x-${t.id}`, code: t.id, platform: "x", handle: u.username, userId: t.author_id, name: u.name || u.username,
      views: num(m.public_metrics?.view_count ?? t.public_metrics?.impression_count), likes: num(t.public_metrics?.like_count), comments: num(t.public_metrics?.reply_count),
      shares: num((t.public_metrics?.retweet_count ?? 0) + (t.public_metrics?.quote_count ?? 0)), posted: t.created_at ?? null, poster: m.preview_image_url ?? null,
      avatar: u.profile_image_url ?? null, url: `https://x.com/${u.username}/status/${t.id}`, video: mp4?.url ?? null, caption: t.text ?? "",
      secs: m.duration_ms ? Math.round(m.duration_ms / 1000) : null, verified: u.verified ?? null, pinned: false, transcript: null,
      lang: t.lang ?? null, place: null, ai: null, paid: false,
    });
  }
  const people = {};
  for (const u of users.values()) people[u.username] = { name: u.name, followers: num(u.public_metrics?.followers_count), posts: num(u.public_metrics?.tweet_count), verified: !!u.verified, bio: u.description ?? "", url: u.entities?.url?.urls?.[0]?.expanded_url ?? u.url ?? null, pic: u.profile_image_url ?? null, id: u.id, profile: `https://x.com/${u.username}`, country: null };
  return { reels: out, people };
}
export const x = {
  app: "x", label: "X",
  async search(uid, terms, size = {}) {
    const q = `(${terms.phrases.slice(0, 3).map((p) => `"${p}"`).join(" OR ")}) has:videos -is:retweet -is:reply lang:${size.language ?? "en"}`;
    const r = await call(uid, "x.search", { query: { query: q, max_results: String(Math.max(10, Math.min(100, size.videos ?? 50))), sort_order: "relevancy", ...X_FIELDS } });
    if (!r.ok) fail(r, "X search");
    const { reels, people } = xReels(r.data);
    const best = new Map();
    for (const v of reels) best.set(v.userId, Math.max(best.get(v.userId) ?? 0, v.views ?? 0));
    return { found: reels, owners: [...best].sort((a, b) => b[1] - a[1]).map(([id]) => id), people };
  },
  async recent(uid, userIds, size = {}) {
    const reels = [];
    const people = {};
    await Promise.all(userIds.map(async (id) => {
      const r = await call(uid, "x.posts", { params: [id], query: { max_results: String(Math.max(5, Math.min(100, size.posts ?? 30))), exclude: "retweets,replies", ...X_FIELDS } });
      if (!r.ok) return;
      const got = xReels(r.data);
      reels.push(...got.reels);
      Object.assign(people, got.people);
    }));
    return { reels, people };
  },
};

export const PLATFORMS = { instagram, tiktok, youtube, x };

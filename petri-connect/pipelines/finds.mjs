// What counts as a find. The search already pulls each creator's last 30 posts to learn their
// usual (the middle of their other posts), so these rules read numbers Petri already has: none of
// them costs anything extra.
//
//   breakout     one video at RULE.over × its creator's usual, with likes and comments (space.mjs)
//   steady       usual ≥ 1K views, and at least 8 of every 10 recent posts reach half that usual
//   rising       the middle of their newest 10 posts is ≥ 1.5× the middle of the 10 before
//   mostViewed   the biggest on-topic videos by views, whatever the creator's size or usual
//   check        far above their usual, but something looks off (the space's own flags)
//
// What is saved per creator: `hist`, the views of their last posts oldest first (the found video
// included), plus their usual and their one best on-topic video. Per-post titles and dates aren't
// saved, so steady and rising are about creators, not single videos. The search keeps only each
// creator's best on-topic video, so mostViewed ranks those (one per creator).

export const FIND_RULES = { steadyUsual: 1000, steadyShare: 0.8, steadyMinPosts: 10, risingBy: 1.5, window: 10 };

const median = (a) => {
  const s = a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y);
  if (!s.length) return null;
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** What the plain-words chip says for a space flag. */
function reasonOf(v, rule) {
  if (v.flag === "Too little history") return (v.others ?? 0) < (rule?.history ?? 5) ? "Too few past posts" : `Usual under ${rule?.usual ?? 300} views`;
  return v.flag ?? "Check it first";
}

const person = (c) => ({ key: c.key, platform: c.platform, handle: c.handle, name: c.name, pic: c.pic ?? null, followers: c.followers ?? null, country: c.country ?? null, profile: c.profile ?? null, usual: c.usual, n: c.hist?.length ?? 0, best: c.best ?? null });
const clip = (v, c) => ({
  id: v.id, key: v.key, platform: v.platform, code: v.code, name: v.name, pic: c?.pic ?? null, followers: c?.followers ?? null,
  title: v.title ?? "", poster: v.poster ?? null, url: v.url ?? null, views: v.views, over: v.over, usual: v.usual, others: v.others ?? null, posted: v.posted ?? null, status: v.status,
});

/** The space's finds: what each card on Searching and What's working needs, from the saved space. */
export function findsOf(space) {
  if (!space?.creators || !space?.videos) return null;
  const R = FIND_RULES;
  const creators = Object.values(space.creators);
  const byId = new Map(space.videos.map((v) => [v.id, v]));

  const breakout = space.videos.filter((v) => v.status === "breakout").sort((a, b) => b.over - a.over).map((v) => clip(v, space.creators[v.key]));

  const steady = [];
  const rising = [];
  for (const c of creators) {
    const h = (c.hist ?? []).filter((x) => Number.isFinite(x));
    // steady: a usual of 1K or more, and 8 of every 10 of their recent posts at half that or more
    if (c.usual >= R.steadyUsual && h.length >= R.steadyMinPosts) {
      const kept = h.filter((x) => x >= c.usual / 2).length;
      if (kept / h.length >= R.steadyShare) steady.push({ ...person(c), kept, share: Math.round((kept / h.length) * 100) / 100, last: h.slice(-14) });
    }
    // rising: the newest 10 against the 10 before, both full
    if (h.length >= R.window * 2) {
      const newest = median(h.slice(-R.window));
      const before = median(h.slice(-R.window * 2, -R.window));
      if (before > 0 && newest >= before * R.risingBy) rising.push({ ...person(c), before: Math.round(before), newest: Math.round(newest), by: Math.round((newest / before) * 10) / 10, last: h.slice(-20) });
    }
  }
  steady.sort((a, b) => b.share - a.share || b.usual - a.usual);
  rising.sort((a, b) => b.newest - a.newest);

  // the biggest on-topic video each measured creator has, by views; only those the space kept in
  // full carry a title and a cover
  const mostViewed = creators.filter((c) => c.best && c.views).map((c) => {
    const v = byId.get(c.best);
    if (v) return clip(v, c);
    const code = String(c.best).replace(/^[a-z]{2}-/, "");
    return { id: c.best, key: c.key, platform: c.platform, code, name: c.name, pic: c.pic ?? null, followers: c.followers ?? null, title: null, poster: null, url: c.platform === "youtube" ? `https://www.youtube.com/shorts/${code}` : c.platform === "instagram" ? `https://www.instagram.com/reel/${code}/` : null, views: c.views, over: c.over, usual: c.usual, others: null, posted: null, status: c.status };
  }).sort((a, b) => b.views - a.views).slice(0, 20);

  const check = space.videos.filter((v) => v.status === "check").sort((a, b) => b.over - a.over).map((v) => ({ ...clip(v, space.creators[v.key]), flag: v.flag, reason: reasonOf(v, space.rule), likes: v.likes ?? null, comments: v.comments ?? null }));

  return {
    rules: R, breakout, steady, rising, mostViewed, check,
    counts: { breakout: breakout.length, steady: steady.length, rising: rising.length, mostViewed: mostViewed.length, check: check.length },
  };
}

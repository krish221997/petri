// What Petri shows: breakouts, and only breakouts. A breakout is one video at RULE.over × (5×) its
// creator's own average (the median of their last 30 posts), that also passes the space's checks:
// an average of RULE.usual (300) views or more, at least RULE.liked (0.5%) liked, at least one
// comment, at least RULE.history (5) past posts (space.mjs RULE).
//
// The space still marks a video "check" when it is far above the average but fails one of those
// checks. That is part of the breakout rule (its quality gate), so it stays in the saved space; it is
// never returned from here and never shown.
//
// Why only breakouts (24 Dec, the saved searches: 50 creators measured, 11 breakouts): every top
// most-viewed video that mattered was already a breakout; steady creators without a breakout had their
// best on-topic video at 1.2× to 4.2× their average (nothing stood out); none of the rising creators
// made a breakout, and most climbed from tiny numbers (14 → 64 views). Steady, rising, most viewed and
// "check first" are no longer found or shown.

const clip = (v, c) => ({
  id: v.id, key: v.key, platform: v.platform, code: v.code, name: v.name, pic: c?.pic ?? null, followers: c?.followers ?? null,
  title: v.title ?? "", poster: v.poster ?? null, url: v.url ?? null, views: v.views, over: v.over, usual: v.usual, others: v.others ?? null, posted: v.posted ?? null, status: v.status,
});

/** The space's breakouts, biggest first: what each card on Searching and What's working needs, from the saved space. */
export function findsOf(space) {
  if (!space?.creators || !space?.videos) return null;
  const breakout = space.videos.filter((v) => v.status === "breakout").sort((a, b) => b.over - a.over).map((v) => clip(v, space.creators[v.key]));
  return { breakout, counts: { breakout: breakout.length } };
}

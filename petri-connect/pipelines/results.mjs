// Results, only from what the person's own apps say: clicks on their Dub link, visits and sign-ups
// in their PostHog, and their posted video's numbers read again from Instagram. Nothing is
// estimated; a part with no data says so.
import { DATA } from "../lib/env.mjs";
import { readJson, safe, writeJson } from "../lib/files.mjs";
import { call, connections } from "../lib/one.mjs";
import { instagram } from "./reels.mjs";
import { outreach } from "./creators.mjs";

const fileFor = (uid, host) => `${DATA}results/${safe(uid)}/${safe(host)}.json`;
const load = (uid, host) => readJson(fileFor(uid, host), { links: [], posts: [] });
const save = (uid, host, r) => writeJson(fileFor(uid, host), r);

export async function makeLink(uid, host, { url, from }) {
  const target = new URL(/^https?:/.test(url ?? "") ? url : `https://${host}`);
  target.searchParams.set("utm_source", "petri");
  target.searchParams.set("utm_medium", "video");
  if (from) target.searchParams.set("utm_content", String(from).slice(0, 60));
  const r = await call(uid, "link.create", { body: { url: target.toString() } });
  if (!r.ok) throw Object.assign(new Error(r.error), { code: r.code });
  const res = load(uid, host);
  const link = { id: r.data?.id, short: r.data?.shortLink, url: target.toString(), from: from ?? null, at: new Date().toISOString() };
  res.links.unshift(link);
  save(uid, host, res);
  return link;
}

export async function trackPost(uid, host, url) {
  if (!/instagram\.com\/(reel|p)\//.test(url)) throw new Error("Paste the link to your reel on Instagram.");
  const p = await instagram.post(uid, url);
  if (!p) throw new Error("Instagram did not return that reel.");
  const res = load(uid, host);
  const old = res.posts.find((x) => x.url === url);
  const snap = { at: new Date().toISOString(), views: p.views, likes: p.likes, comments: p.comments };
  if (old) Object.assign(old, { ...p, url, snaps: [...(old.snaps ?? []), snap] });
  else res.posts.unshift({ ...p, url, snaps: [snap] });
  save(uid, host, res);
  return res.posts[0];
}

async function clicks(uid, links) {
  const out = [];
  for (const l of links) {
    const r = await call(uid, "link.analytics", { query: { linkId: l.id, interval: "30d", groupBy: "timeseries", event: "clicks" } });
    out.push({ ...l, ok: r.ok, error: r.ok ? null : r.error, series: r.ok && Array.isArray(r.data) ? r.data.map((d) => ({ day: String(d.start).slice(0, 10), clicks: d.clicks ?? 0 })) : [] });
  }
  return out;
}

async function product(uid, host) {
  const me = await call(uid, "product.me", { params: ["@me"] });
  if (!me.ok) return { ok: false, error: me.error };
  const team = me.data?.team?.id ?? me.data?.organization?.teams?.[0]?.id;
  if (!team) return { ok: false, error: "PostHog did not say which project to read." };
  const q = `select toDate(timestamp) as day, countIf(event = '$pageview') as visits, count(distinct if(event = '$identify', person_id, null)) as signups from events where timestamp > now() - interval 30 day and properties.utm_source = 'petri' group by day order by day`;
  const r = await call(uid, "product.query", { params: [team], body: { query: { kind: "HogQLQuery", query: q } } });
  if (!r.ok) return { ok: false, error: r.error };
  return { ok: true, project: me.data?.team?.name ?? null, rows: (r.data?.results ?? []).map(([day, visits, signups]) => ({ day: String(day).slice(0, 10), visits, signups })) };
}

export async function results(uid, host) {
  const have = new Set((await connections(uid)).map((c) => c.platform));
  const res = load(uid, host);
  return {
    links: have.has("dub") ? await clicks(uid, res.links) : res.links.map((l) => ({ ...l, ok: false, series: [], error: "Connect Dub to count clicks." })),
    product: have.has("posthog") ? await product(uid, host) : { ok: false, error: "Connect PostHog to count visits and sign-ups." },
    posts: res.posts,
    outreach: outreach(uid).filter((o) => o.host === host),
    can: { dub: have.has("dub"), posthog: have.has("posthog"), apify: have.has("apify") },
  };
}

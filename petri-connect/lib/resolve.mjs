// What Petri needs from each app, in words, and the shape of the call that answers it. Never an
// action id: the id is found at run time, from the person's own grant, the way the One CLI's
// `actions find` does it, then its knowledge is read before the first call.
//
//   1. the connection the grant gives for that app (listConnections)
//   2. candidates: the grant's own action list when it is an allow list, else One's action search
//      for the words, else the app's whole catalog
//   3. keep the ones whose method and path fit the shape Petri parses (a search is ranked, so the
//      first fit wins; a list is scored by the words)
//   4. read the action's knowledge (method, path, placeholders, guide), remember the choice
import { DATA } from "./env.mjs";
import { readJson, writeJson } from "./files.mjs";

export const NEEDS = {
  "site.map": { platform: "firecrawl", say: "map all the links on a website", method: "POST", path: /\/map$/, why: "List the pages of your site" },
  "site.scrape": { platform: "firecrawl", say: "scrape a web page and extract structured data", method: "POST", path: /\/scrape$/, why: "Read a page of your site" },
  "apify.start": { platform: "apify", say: "run an actor", method: "POST", path: /\/acts?(ors)?\/\{\{\w+\}\}\/runs$/, why: "Start an Apify scraper" },
  "apify.status": { platform: "apify", say: "get an actor run", method: "GET", path: /\/actor-runs\/\{\{\w+\}\}$/, why: "Check on an Apify scraper" },
  "apify.items": { platform: "apify", say: "get an actor run's default dataset items", method: "GET", path: /\/actor-runs\/\{\{\w+\}\}\/dataset\/items$/, why: "Read what an Apify scraper found" },
  "apify.limits": { platform: "apify", say: "get user limits", method: "GET", path: /\/users\/(me|\{\{\w+\}\})\/limits$/, why: "See how much of your Apify plan is left this month" },
  "apify.run": { platform: "apify", say: "run an actor synchronously and get its dataset items", method: "POST", path: /\/acts?(ors)?\/\{\{\w+\}\}\/run-sync-get-dataset-items$/, why: "Run an Apify scraper and read what it found" },
  "yt.search": { platform: "youtube-data", say: "search for videos", method: "GET", path: /\/search$/, why: "Search YouTube Shorts" },
  "yt.videos": { platform: "youtube-data", say: "list videos with their statistics", method: "GET", path: /\/videos$/, why: "Read views and length of YouTube videos" },
  "yt.channels": { platform: "youtube-data", say: "list channels", method: "GET", path: /\/channels$/, why: "Read a YouTube channel" },
  "yt.playlist": { platform: "youtube-data", say: "list playlist items", method: "GET", path: /\/playlistItems$/, why: "Read a channel's recent uploads" },
  "x.search": { platform: "x", say: "search recent posts", method: "GET", path: /\/tweets\/search\/recent$/, why: "Search recent posts on X" },
  "x.posts": { platform: "x", say: "list a user's posts", method: "GET", path: /\/users\/\{\{\w+\}\}\/tweets$/, why: "Read a creator's recent posts on X" },
  "email.domain": { platform: "hunter", say: "find email addresses on a domain", method: "GET", path: /\/domain-search$/, why: "Find a creator's work email" },
  "email.find": { platform: "hunter", say: "find a person's email address", method: "GET", path: /\/email-finder$/, why: "Find a creator's email by name" },
  "mail.draft": { platform: "gmail", say: "create a draft email", method: "POST", path: /\/drafts$|create-draft$/, why: "Save a draft in your Gmail" },
  "voice.list": { platform: "elevenlabs", say: "list voices", method: "GET", path: /\/voices$/, why: "List your ElevenLabs voices" },
  "voice.speak": { platform: "elevenlabs", say: "convert text to speech with a voice", method: "POST", path: /\/text-to-speech\/\{\{\w+\}\}$/, why: "Read your script aloud" },
  "voice.transcribe": { platform: "elevenlabs", say: "transcribe speech to text", method: "POST", path: /\/speech-to-text$/, why: "Write down what a reel says, second by second" },
  "video.models": { platform: "higgsfield-ai", say: "list models", method: "GET", path: /^\/?models$/, why: "List Higgsfield video models" },
  "video.make": { platform: "higgsfield-ai", say: "text to video", method: "POST", path: /text-to-video$/, why: "Make a video clip", many: true },
  "video.estimate": { platform: "higgsfield-ai", say: "estimate a generation request's cost", method: "POST", path: /\/estimate\/\{\{\w+\}\}$/, why: "Price a clip before making it" },
  "video.status": { platform: "higgsfield-ai", say: "get generation status", method: "GET", path: /\/requests\/\{\{\w+\}\}\/status$/, why: "Check on a clip being made" },
  "link.create": { platform: "dub", say: "create a short link", method: "POST", path: /^\/?links$/, why: "Make a link you can track" },
  "link.analytics": { platform: "dub", say: "retrieve analytics for a link", method: "GET", path: /^\/?analytics$/, why: "Count clicks on your link" },
  "voice.plan": { platform: "elevenlabs", say: "get the user's subscription", method: "GET", path: /\/user\/subscription$/, why: "See which ElevenLabs plan you have" },
  "talk.eleven": { platform: "elevenlabs", say: "create a video generation", method: "POST", path: /\/flows\/video$/, why: "Make a presenter say your lines, lips synced (ElevenLabs)" },
  "talk.eleven.status": { platform: "elevenlabs", say: "get a video generation", method: "GET", path: /\/flows\/video\/\{\{\w+\}\}$/, why: "Check on a talking clip being made" },
  "image.make": { platform: "higgsfield-ai", say: "generate images using z-image turbo", method: "POST", path: /^\/?z-image\/turbo$/, why: "Make the AI presenter's look" },
  "talk.higgs": { platform: "higgsfield-ai", say: "image to video using seedance 2.5", method: "POST", path: /seedance-2\.5\/image-to-video$/, why: "Make a presenter say a line in the model's own voice" },
  "fal.price": { platform: "fal-ai", say: "get model pricing", method: "GET", path: /^\/?models\/pricing$/, why: "Price a picture or clip on fal before making it" },
  "fal.image": { platform: "fal-ai", say: "generate images using z-image turbo", method: "POST", path: /^\/?fal-ai\/z-image\/turbo$/, why: "Make the AI presenter's look (fal)" },
  "fal.talk": { platform: "fal-ai", say: "kling video ai avatar v2 standard", method: "POST", path: /^\/?fal-ai\/kling-video\/ai-avatar\/v2\/standard$/, why: "Make a presenter say your lines in your voice, lips synced (fal)" },
  "fal.video": { platform: "fal-ai", say: "text to video", method: "POST", path: /^\/?(fal-ai\/kling-video\/v2\.5-turbo\/pro\/text-to-video|fal-ai\/wan\/v2\.7\/text-to-video|fal-ai\/veo3\.1\/fast)$/, why: "Make the footage for each beat (fal)", many: true },
  "fal.ref.kling": { platform: "fal-ai", say: "kling o3 standard reference to video", method: "POST", path: /^\/?fal-ai\/kling-video\/o3\/standard\/reference-to-video$/, why: "Make a clip that follows the videos you liked and your app's look (fal, Kling O3)" },
  "fal.ref.wan": { platform: "fal-ai", say: "wan 2.7 reference to video", method: "POST", path: /^\/?fal-ai\/wan\/v2\.7\/reference-to-video$/, why: "Make a clip that follows the videos you liked and your app's look (fal, Wan 2.7)" },
  "fal.ref.seedance": { platform: "fal-ai", say: "seedance 2.0 reference to video", method: "POST", path: /^\/?bytedance\/seedance-2\.0\/reference-to-video$/, why: "Make a clip that follows the videos you liked and your app's look (fal, Seedance 2.0)" },
  "fal.ref.veo": { platform: "fal-ai", say: "veo 3.1 fast reference to video", method: "POST", path: /^\/?fal-ai\/veo3\.1\/fast\/reference-to-video$/, why: "Make a clip that follows the videos you liked and your app's look (fal, Veo 3.1 Fast)" },
  "fal.done": { platform: "fal-ai", say: "list requests by endpoint", method: "GET", path: /^\/?models\/requests\/by-endpoint$/, why: "Check whether a picture or clip on fal is finished, and fetch it" },
  "product.me": { platform: "posthog", say: "retrieve the current user", method: "GET", path: /\/users\/\{\{\w+\}\}\/?$/, why: "Find your PostHog project" },
  "product.query": { platform: "posthog", say: "run a HogQL query on a project", method: "POST", path: /\/projects\/\{\{\w+\}\}\/query\/?$/, why: "Count sign-ups from your video" },
};

export class NotConnected extends Error { constructor(p) { super(`Connect ${p} with One first.`); this.code = "not_connected"; this.platform = p; } }
export class NotAllowed extends Error { constructor(p, why) { super(`What you allowed Petri to do in ${p} does not include this: ${why}.`); this.code = "not_allowed"; this.platform = p; } }

const FILE = DATA + "actions.json";
const DAY = 86_400_000;
const words = (s) => new Set(String(s).toLowerCase().match(/[a-z]+/g) ?? []);
const overlap = (a, b) => { const B = words(b); return [...words(a)].filter((w) => B.has(w)).length; };
const placeholders = (path) => [...String(path).matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);

export function makeResolver({ one, connections }) {
  const cache = readJson(FILE, {});
  const save = () => writeJson(FILE, cache);
  const inflight = new Map();

  async function candidates(uid, need, conn) {
    const acc = conn.access ?? { policy: "full" };
    if (acc.policy === "actions") return { how: "your grant's action list", list: acc.actions.map((a) => ({ _id: a.actionId, title: a.title, method: a.method })) };
    let list = [];
    try { list = await one.searchActions(uid, need.platform, need.say, { limit: 12 }); } catch { /* search refused: the catalog below */ }
    if (list.some((a) => fitsShape(need, a))) return { how: "One's action search", list };
    return { how: "the app's catalog", list: await one.listActions(uid, need.platform) };
  }
  const fitsShape = (need, a) => (!a.method || a.method.toUpperCase() === need.method) && (!a.path || need.path.test(a.path));
  const allowedByMethods = (conn, method) => {
    const acc = conn.access ?? {};
    return acc.policy !== "methods" || (acc.methods ?? []).map((m) => m.toUpperCase()).includes(method);
  };

  async function find(uid, needId, all) {
    const need = NEEDS[needId];
    if (!need) throw new Error(`Petri has no need called ${needId}`);
    const conn = (await connections(uid)).find((c) => c.platform === need.platform);
    if (!conn) throw new NotConnected(need.platform);
    const key = `${uid}|${needId}`;
    const hit = cache[key];
    if (!all && hit && hit.conn === conn.key && Date.now() - hit.at < 7 * DAY) return { ...hit, conn };
    const { how, list } = await candidates(uid, need, conn);
    // an allow list carries no paths: the knowledge says each one's path
    const withPaths = await Promise.all(list.filter((a) => fitsShape(need, a)).map(async (a) => {
      if (a.path) return a;
      try { const k = await one.getActionKnowledge(uid, a._id); return { ...a, path: k.path, method: k.method }; } catch { return null; }
    }));
    let fit = withPaths.filter((a) => a && a.path && need.path.test(a.path) && a.method.toUpperCase() === need.method && allowedByMethods(conn, need.method));
    if (!fit.length) throw new NotAllowed(need.platform, need.why.toLowerCase());
    if (how !== "One's action search") fit = fit.map((a, i) => ({ a, s: overlap(need.say, a.title) * 10 - i * 0.01 })).sort((x, y) => y.s - x.s).map((x) => x.a);
    if (all) return fit.map((a) => ({ need: needId, platform: need.platform, actionId: a._id, title: a.title, method: a.method, path: a.path, params: placeholders(a.path), conn }));
    const pick = fit[0];
    // read the action's knowledge before its first run
    const k = await one.getActionKnowledge(uid, pick._id);
    const row = { need: needId, platform: need.platform, actionId: pick._id, title: k.title || pick.title, method: k.method, path: k.path, params: placeholders(k.path), tags: k.tags ?? [], how, knowledge: (k.knowledge ?? "").slice(0, 6000), candidates: fit.length, conn: conn.key, at: Date.now() };
    cache[key] = row;
    save();
    return { ...row, conn };
  }

  return {
    resolve(uid, needId) {
      const key = `${uid}|${needId}`;
      if (!inflight.has(key)) inflight.set(key, find(uid, needId, false).finally(() => inflight.delete(key)));
      return inflight.get(key);
    },
    resolveAll: (uid, needId) => find(uid, needId, true),
    forget(uid) { for (const k of Object.keys(cache)) if (k.startsWith(uid + "|")) delete cache[k]; save(); },
    chosen: (uid) => Object.entries(cache).filter(([k]) => k.startsWith(uid + "|")).map(([, v]) => ({ need: v.need, platform: v.platform, why: NEEDS[v.need]?.why, title: v.title, method: v.method, path: v.path, how: v.how, candidates: v.candidates, read: v.knowledge.length, at: v.at })),
    placeholders,
  };
}

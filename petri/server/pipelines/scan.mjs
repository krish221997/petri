// Reads a whole site for Petri: Firecrawl map (every page), then Firecrawl scrape on the pages that
// say what the company sells (screenshot, headings, where the headline, subhead and main button sit,
// and a short read of the business on the home page).
//
// It runs for a signed-in person on their own Firecrawl, through their One grant (no action id is
// named: the resolver finds map and scrape on what they allowed). While their One connection to
// Firecrawl can't be made, it can run on the server's key instead (lib/firecrawl.mjs). Each
// person's reads are their own.
import { existsSync, readFileSync } from "node:fs";
import { DATA } from "../lib/env.mjs";
import { ensureDir, safe, writeJson } from "../lib/files.mjs";
import { call } from "../lib/one.mjs";
import { onKey } from "../lib/firecrawl.mjs";
import { draftBrief } from "./brief.mjs";

const dirFor = (uid) => `${DATA}scans/${safe(uid)}/`;
const jobs = new Map();

/** One Firecrawl action on the person's grant, by need. */
const grant = (uid) => async (needId, body) => {
  const r = await call(uid, needId, { body });
  if (!r.ok) throw Object.assign(new Error(r.error), { code: r.code });
  if (r.data?.success === false) throw new Error(r.data.error || "Firecrawl failed");
  return r.data?.data ?? r.data;
};

// Where the headline, the line under it and the main button sit, in page pixels.
const PROBE = `(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 8 && r.top < 1000 && r.bottom > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), text: (e.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 180) }; };
  const fs = (e) => parseFloat(getComputedStyle(e).fontSize) || 0;
  const texty = (e) => (e.innerText || '').trim().length > 8 && !e.closest('nav, header nav, footer, button, a');
  const biggest = () => [...document.querySelectorAll('h1, h2, p, span, div')].filter(vis).filter(texty).filter((e) => !e.querySelector('h1, h2, p, div')).filter((e) => e.getBoundingClientRect().top < 900).sort((a, b) => fs(b) - fs(a))[0];
  const h1 = [...document.querySelectorAll('h1')].find(vis) || [...document.querySelectorAll('h2')].find(vis) || biggest();
  let sub = null;
  if (h1) {
    const hr = h1.getBoundingClientRect();
    const near = (e) => { const r = e.getBoundingClientRect(); return r.top > hr.bottom - 4 && r.top < hr.bottom + 240 && r.left < hr.right && r.right > hr.left && parseFloat(getComputedStyle(e).fontSize) >= 14; };
    sub = [...document.querySelectorAll('p, h2, h3, div')].filter(vis).filter((e) => e !== h1 && !e.querySelector('p, h2, h3, div, img, svg') && (e.innerText || '').trim().length > 30 && near(e)).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0] || null;
  }
  const said = (a) => [a.innerText, a.getAttribute('aria-label'), a.title, ...[...a.querySelectorAll('img, svg title')].map((i) => i.alt || i.textContent)].filter(Boolean).join(' ');
  const cta = [...document.querySelectorAll('a, button')].filter(vis).find((a) => /free|start|get|try|connect|sign up|book|demo|download|install|app store|google play/i.test(said(a)) && a.getBoundingClientRect().top > 90 && a.getBoundingClientRect().height > 28 && a.getBoundingClientRect().height < 80 && a.getBoundingClientRect().width < 420);
  return JSON.stringify({ h1: box(h1), sub: box(sub), cta: box(cta), vw: innerWidth });
})()`;

const READ = {
  type: "json",
  prompt:
    "You read a company's website so a marketer can plan short videos. audience: 2-3 specific buyer types named on the site. voice: how they write, 3-5 words. keywords: 5 phrases a person would search on TikTok or YouTube to find videos about this kind of product. rivals: up to 4 well-known current products a buyer would compare it with. offer: what the company sells and to whom, one plain sentence of at most 20 words.",
  schema: {
    type: "object",
    properties: { audience: { type: "array", items: { type: "string" } }, voice: { type: "string" }, keywords: { type: "array", items: { type: "string" } }, rivals: { type: "array", items: { type: "string" } }, offer: { type: "string" } },
    required: ["audience", "voice", "keywords", "rivals"],
  },
};

const NAMES = { "": "Home page", products: "Products", pricing: "Pricing", "use-cases": "Use cases", connect: "Connect guides", blog: "Blog", docs: "Docs", mcp: "MCP pages", about: "About", knowledge: "Action docs", enterprise: "Enterprise", customers: "Customers", features: "Features", changelog: "Changelog", careers: "Careers", legal: "Legal", templates: "Templates", integrations: "Integrations", solutions: "Solutions" };
const SKIP = /^(knowledge|legal|terms|privacy|cookies?|careers|jobs|tag|tags|author|authors|category|sitemap|settings|cdn-cgi|api|static|assets|login|signin|sign-in|signup|sign-up|account|delete-account|blog|news|press|posts?|changelog|docs)$/;
/** The most pages one read takes, and the size above which a section gets one sample instead of all. */
export const MAX_PAGES = 24;
const BIG = 15;
const SMALL_TAKE = 6;
const WANT = [/^$/, /^products?$/, /^pricing$/, /^use-cases$/, /^products?\/[^/]+$/, /^features?$/, /^about$/, /^customers$/, /^enterprise$/, /^solutions$/];


function group(links, host) {
  const seen = new Set();
  const pages = [];
  for (const l of links) {
    let u;
    try { u = new URL(l.url); } catch { continue; }
    const h = u.hostname.replace(/^www\./, "");
    if (h !== host && !h.endsWith("." + host)) continue;
    if (/\.(xml|pdf|png|jpe?g|svg|gif|webp|txt|json)$/i.test(u.pathname)) continue;
    const path = (h === host ? "" : `[${h.split(".")[0]}]`) + u.pathname.replace(/\/$/, "");
    if (seen.has(path)) continue;
    seen.add(path);
    pages.push({ url: u.origin + u.pathname, path: path || "/", title: l.title || "" });
  }
  const groups = new Map();
  for (const p of pages) {
    const seg = p.path.startsWith("[") ? p.path.split("/")[0] : p.path.split("/")[1] ?? "";
    const g = groups.get(seg) ?? { seg, name: seg.startsWith("[") ? `${seg.slice(1, -1)}.${host}` : NAMES[seg] ?? seg.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase()), n: 0, skip: SKIP.test(seg) || seg.startsWith("[") };
    g.n++;
    groups.set(seg, g);
  }
  return { pages, groups: [...groups.values()].sort((a, b) => (a.seg === "" ? -1 : b.seg === "" ? 1 : b.n - a.n)) };
}

const segOf = (p) => (p.path.startsWith("[") ? p.path.split("/")[0] : p.path.split("/")[1] ?? "");

/**
 * The pages that describe the product: the home page, then pricing and the like, then every
 * single-page section, up to SMALL_TAKE pages of each small section (comparisons, prices), and one
 * sample of each big one (1,369 card pages are one template). Blog, legal and account pages are left.
 */
function pick(pages, groups) {
  const out = [];
  const add = (p) => { if (p && !out.includes(p) && out.length < MAX_PAGES) out.push(p); };
  add(pages.find((p) => p.path === "/"));
  for (const re of WANT) add(pages.find((p) => re.test(p.path.replace(/^\//, ""))));
  const bySeg = new Map();
  for (const p of pages) bySeg.set(segOf(p), [...(bySeg.get(segOf(p)) ?? []), p]);
  const live = groups.filter((g) => !g.skip && g.seg !== "");
  for (const g of live.filter((g) => g.n === 1)) add(bySeg.get(g.seg)?.[0]);
  for (const g of live.filter((g) => g.n > 1 && g.n <= BIG).sort((a, b) => a.n - b.n)) for (const p of (bySeg.get(g.seg) ?? []).slice(0, SMALL_TAKE)) add(p);
  for (const g of live.filter((g) => g.n > BIG)) { const ps = bySeg.get(g.seg) ?? []; add(ps.find((p) => p.path === `/${g.seg}`) ?? ps[0]); }
  const taken = new Set(out.map((p) => p.path));
  const left = groups.map((g) => ({ name: g.name, seg: g.seg, n: g.n, skip: g.skip, read: (bySeg.get(g.seg) ?? []).filter((p) => taken.has(p.path)).length }));
  return { chosen: out, left };
}

async function scrapePage(fc, job, p, i) {
  const slot = job.pages[i];
  slot.status = "reading";
  try {
    const formats = [{ type: "screenshot", fullPage: false, quality: 80 }, "markdown"];
    if (i === 0) formats.push(READ);
    const once = () => fc("site.scrape", { url: p.url, onlyMainContent: false, actions: [{ type: "wait", milliseconds: i === 0 ? 2500 : 1500 }, { type: "executeJavascript", script: PROBE }], formats });
    let d;
    try {
      d = await once();
    } catch (e) {
      // Firecrawl allows a set number of calls a minute; wait for the window to reset and try once more.
      if (!/rate limit|429/i.test(String(e.message || e))) throw e;
      slot.status = "waiting";
      await new Promise((r) => setTimeout(r, 35000));
      slot.status = "reading";
      d = await once();
    }
    const probe = JSON.parse(d.actions?.javascriptReturns?.[0]?.value ?? "{}");
    const m = d.metadata ?? {};
    Object.assign(slot, {
      status: "read",
      title: m.title || slot.title,
      description: m.description || m.ogDescription || "",
      keywords: typeof m.keywords === "string" ? m.keywords.split(",").map((s) => s.trim()).filter(Boolean) : [],
      screenshot: d.screenshot,
      probe,
      headings: (m.headings ?? []).filter((h) => h.level <= 2 && !/cookie/i.test(h.text)).slice(0, 8).map((h) => h.text),
      text: String(d.markdown ?? "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\(https?:[^)]*\)/g, "").replace(/\n{3,}/g, "\n\n").slice(0, 6000),
    });
    if (i === 0 && d.json) job.learned = d.json;
  } catch (e) {
    slot.status = "failed";
    slot.error = String(e.message || e).slice(0, 200);
  }
}

async function run(fc, job) {
  try {
    const m = await fc("site.map", { url: job.url, sitemap: "include", limit: 5000 });
    const { pages, groups } = group(m.links ?? [], job.host);
    const { chosen, left } = pick(pages, groups);
    if (!chosen.length) chosen.push({ url: job.url, path: "/", title: "" });
    job.map = { total: pages.length, links: (m.links ?? []).length, groups: left };
    job.pages = chosen.map((p) => ({ url: p.url, path: p.path, title: p.title, status: "queued" }));
    job.status = "reading";
    await scrapePage(fc, job, chosen[0], 0);
    for (let i = 1; i < chosen.length; i += 2) await Promise.all([scrapePage(fc, job, chosen[i], i), chosen[i + 1] && scrapePage(fc, job, chosen[i + 1], i + 1)]);
    if (!job.pages.some((p) => p.status === "read")) throw new Error(job.pages[0]?.error || "No page could be read");
    job.status = "understanding";
    try { job.brief = await draftBrief(job); } catch (e) { job.briefError = String(e.message || e).slice(0, 200); }
    job.status = "done";
    job.finishedAt = Date.now();
    ensureDir(dirFor(job.uid));
    writeJson(dirFor(job.uid) + safe(job.host) + ".json", job, { secret: true });
  } catch (e) {
    job.status = "failed";
    job.error = String(e.message || e).slice(0, 300);
  }
}

export const hostOf = (u) => new URL(/^https?:\/\//.test(u) ? u : `https://${u}`).hostname.replace(/^www\./, "");

/** This person's last read of a site, when there is one. */
export function cachedScan(uid, host) {
  const file = dirFor(uid) + safe(host) + ".json";
  return uid && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
}

/** A read from before briefs existed gets one from the pages it already read (Claude Code, no new reads). */
const drafting = new Map();
export async function ensureBrief(uid, host) {
  const scan = cachedScan(uid, host);
  if (!scan || scan.brief || !scan.pages?.some((p) => p.status === "read")) return scan;
  const key = `${uid}:${host}`;
  if (!drafting.has(key)) drafting.set(key, draftBrief(scan).then((b) => { scan.brief = b; writeJson(dirFor(uid) + safe(host) + ".json", scan, { secret: true }); return scan; }).finally(() => drafting.delete(key)));
  return drafting.get(key);
}

/** The server's Firecrawl key, same shape as the grant path. */
const keyed = (uid) => (needId, body) => onKey(uid, needId, body);

/** Read a site. via: "grant" (their One connection) or "key" (the server's). A finished read is reused unless fresh is asked. */
export function startScan(uid, raw, { fresh = false, via = "grant" } = {}) {
  const url = /^https?:\/\//.test(raw) ? raw : `https://${raw}`;
  const host = hostOf(url);
  const running = [...jobs.values()].find((j) => j.uid === uid && j.host === host && ["mapping", "reading", "understanding"].includes(j.status));
  if (running) return strip(running);
  const cached = !fresh && cachedScan(uid, host);
  if (cached) {
    const job = { ...cached, uid, cached: true };
    jobs.set(job.id, job);
    return strip(job);
  }
  const job = { id: Math.random().toString(36).slice(2, 10), uid, url, host, status: "mapping", startedAt: Date.now(), pages: [], map: null, learned: null };
  jobs.set(job.id, job);
  run(via === "key" ? keyed(uid) : grant(uid), job);
  return strip(job);
}
const strip = ({ uid: _u, ...rest }) => rest;

/** A read, only for the person who started it. */
/** The read running now for this site, if any (the Reading page polls it through /api/view). */
export function runningScan(uid, host) {
  const j = [...jobs.values()].find((x) => x.uid === uid && x.host === host && ["mapping", "reading", "understanding"].includes(x.status));
  return j ? strip(j) : null;
}
export function getScan(uid, id) {
  const j = jobs.get(id);
  return j && j.uid === uid ? strip(j) : null;
}

// Reaching the creators: a work email from Hunter on the person's own account, when the bio has
// none; a note written by their Claude Code; a draft saved in their own Gmail. Never sent.
import { DATA } from "../lib/env.mjs";
import { readJson, safe, writeJson } from "../lib/files.mjs";
import { askJson, aiReady } from "../lib/ai.mjs";
import { call, resolver } from "../lib/one.mjs";
import { cachedScan } from "./scan.mjs";
import { getBrief } from "./brief.mjs";
import { savedSpace } from "./space.mjs";

const spaceFile = (uid, host) => `${DATA}spaces/${safe(uid)}/${safe(host)}.json`;
const outreachFile = (uid) => `${DATA}outreach/${safe(uid)}.json`;
export const outreach = (uid) => readJson(outreachFile(uid), []);
const LINK_PAGES = /(^|\.)(linktr\.ee|beacons\.ai|stan\.store|bio\.link|lnk\.bio|linkin\.bio|campsite\.bio|taplink\.cc|hoo\.be|msha\.ke|solo\.to|komi\.io|snipfeed\.co|instagram\.com|tiktok\.com|youtube\.com|youtu\.be|x\.com|twitter\.com|linkedin\.com|skool\.com|whop\.com|gumroad\.com|t\.me|wa\.me|discord\.gg|patreon\.com|substack\.com|bit\.ly|geni\.us)$/i;

export async function findEmail(uid, host, key) {
  const space = savedSpace(uid, host);
  const c = space?.creators?.[key];
  if (!c) throw new Error("This creator is not in your space.");
  if (!c.url) return { email: null, note: "They have no website in their profile, so there is no domain to look up." };
  let domain;
  try { domain = new URL(/^https?:/.test(c.url) ? c.url : `https://${c.url}`).hostname.replace(/^www\./, ""); } catch { return { email: null, note: "Their profile link is not a website." }; }
  if (LINK_PAGES.test(domain)) return { email: null, note: `Their link goes to ${domain}, a page of links, not their own site.` };
  const r = await call(uid, "email.domain", { query: { domain, limit: "10" } });
  if (!r.ok) throw Object.assign(new Error(r.error), { code: r.code });
  const emails = r.data?.data?.emails ?? [];
  const first = (c.name ?? "").toLowerCase().split(/\s+/)[0];
  const best = emails.filter((e) => e.value).sort((a, b) => (Number(b.first_name?.toLowerCase() === first) - Number(a.first_name?.toLowerCase() === first)) || (Number(b.type === "personal") - Number(a.type === "personal")) || ((b.confidence ?? 0) - (a.confidence ?? 0)))[0];
  if (!best) return { email: null, note: `Hunter found no email on ${domain}.` };
  space.creators[key] = { ...c, email: best.value, emailFrom: "hunter", emailScore: best.confidence ?? null };
  writeJson(spaceFile(uid, host), space);
  return { email: best.value, from: "hunter", score: best.confidence ?? null, domain };
}

export async function writeNote(uid, host, key) {
  const space = savedSpace(uid, host);
  const c = space?.creators?.[key];
  const v = space?.videos?.find((x) => x.id === c?.best) ?? space?.videos?.filter((x) => x.key === key).sort((a, b) => b.over - a.over)[0];
  if (!c || !v) throw new Error("This creator is not in your space.");
  const handle = c.handle;
  const L = { offer: getBrief(uid, host, cachedScan(uid, host))?.offer ?? cachedScan(uid, host)?.learned?.offer ?? "" };
  v.hook = v.hook ?? v.title;
  const fallback = { subject: `A paid video about ${host}?`, body: `Hi ${c.name?.split(" ")[0] ?? handle},\n\nYour video "${v.hook}" got ${v.views.toLocaleString("en-US")} views, about ${v.over} times your usual. We make ${host}: ${L.offer ?? ""}\n\nWould you make one in the same style about us? Happy to pay your rate.\n\nThanks` };
  if (!aiReady()) return fallback;
  try {
    const a = await askJson(
      "You write a short, warm first email from a founder to a creator, asking for a paid short video. Plain words, under 110 words, no hype, no emojis, no invented facts. Answer with JSON only.",
      `The founder's company: ${host}. ${L.offer ?? ""}\nThe creator: ${c.name} (@${handle} on ${c.platform}), ${c.followers ?? "?"} followers. Bio: ${String(c.bio ?? "").slice(0, 200)}\nTheir video: "${v.hook}", ${v.views} views, about ${v.over} times their usual.\n\nReturn {"subject": "at most 8 words", "body": "the email, signed off without a name"}`,
      "sonnet",
    );
    return a.subject && a.body ? { subject: String(a.subject), body: String(a.body) } : fallback;
  } catch { return fallback; }
}

const b64url = (s) => Buffer.from(s).toString("base64url");
const header = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s).toString("base64")}?=`);
export async function saveDraft(uid, host, key, { to, subject, body } = {}) {
  const handle = key;
  // The page shows the address masked and never holds it: use the one Petri found (bio or Hunter).
  to = to || savedSpace(uid, host)?.creators?.[key]?.email;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(to ?? ""))) throw new Error("Add their email first.");
  if (!String(subject ?? "").trim() || !String(body ?? "").trim()) throw new Error("Write a subject and a message first.");
  const act = await resolver.resolve(uid, "mail.draft");
  const input = /create-draft$/.test(act.path)
    ? { body: { to, subject, body } }
    : { params: ["me"], body: { message: { raw: b64url(`To: ${to}\r\nSubject: ${header(subject)}\r\nContent-Type: text/plain; charset="UTF-8"\r\nMIME-Version: 1.0\r\n\r\n${body}`) } } };
  const r = await call(uid, "mail.draft", input);
  if (!r.ok) throw Object.assign(new Error(r.error), { code: r.code });
  const id = r.data?.draftId ?? r.data?.id ?? null;
  const list = outreach(uid).filter((o) => o.handle !== handle);
  list.unshift({ handle, host, to, subject, draftId: id, at: new Date().toISOString(), status: "draft" });
  writeJson(outreachFile(uid), list);
  return { draftId: id };
}

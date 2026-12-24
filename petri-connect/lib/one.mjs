// Every call Petri makes to an app goes through here: on the person's own One Connect grant, in
// token mode (Scout's method). Each person has an access token and a rotating refresh token,
// sealed on this computer (lib/tokens.mjs). A timer refreshes ten minutes ahead of expiry; the SDK
// refreshes once more on a 401 and clears the pair only when One says the grant is dead.
// Calls go from this computer straight to One's passthrough API. No ONE_SECRET, no CLI.
import { DATA } from "./env.mjs";
import { appendLine } from "./files.mjs";
import { signedIn, tokenStore } from "./tokens.mjs";
import { makeResolver, NEEDS } from "./resolve.mjs";

// the public One Connect SDK from npm (withoneai/connect), installed in petri-connect/node_modules
import { createOneConnect, fillPath } from "@withone/connect/server";
import { createOneConnectHandlers } from "@withone/connect/node";

for (const k of ["ONE_CLIENT_ID", "ONE_CLIENT_SECRET", "ONE_REDIRECT_URI"]) if (!process.env[k]) throw new Error(`${k} is missing from petri-connect/.env`);

export const one = createOneConnect({
  clientId: process.env.ONE_CLIENT_ID,
  clientSecret: process.env.ONE_CLIENT_SECRET,
  redirectUri: process.env.ONE_REDIRECT_URI,
  permissionSet: process.env.ONE_PERMISSION_SET,
  returnTo: "/reading",
  tokenStore,
});
export const handlers = (identifyUser) => createOneConnectHandlers(one, {
  identifyUser,
  onComplete: ({ result }) => console.log("[petri] connect:", result.outcome, result.code ?? ""),
});

// ---- refresh ---------------------------------------------------------------
export const REFRESH_AHEAD_MS = 10 * 60_000;
async function tick() {
  for (const uid of signedIn()) {
    try { await one.refreshIfExpiring(uid, { withinMs: REFRESH_AHEAD_MS }); }
    catch (e) { console.log("[petri] refresh:", e?.code ?? e?.message ?? e); }
  }
}
// one process refreshes the rotating pairs; a second copy started for testing sets PETRI_NO_REFRESH=1 and reads what it saves
if (!process.env.PETRI_NO_REFRESH) setInterval(tick, 30_000).unref();

// ---- connections -------------------------------------------------------------
const TITLES = { "youtube-data": "YouTube", "higgsfield-ai": "Higgsfield", elevenlabs: "ElevenLabs", x: "X", posthog: "PostHog", "hey-gen": "HeyGen", "fal-ai": "fal", dub: "Dub", gmail: "Gmail" };
export const titleOf = (p) => TITLES[p] ?? p.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
const seen = new Map();
export async function connections(uid, { fresh = false } = {}) {
  const c = seen.get(uid);
  if (!fresh && c && Date.now() - c.at < 20_000) return c.list;
  const list = (await one.listConnections(uid)).map((x) => ({ platform: x.platform, key: x.key, title: titleOf(x.platform), account: x.name ?? null, access: x.access }));
  seen.set(uid, { at: Date.now(), list });
  return list;
}
export const forgetConnections = (uid) => seen.delete(uid);
export const resolver = makeResolver({ one, connections });

// ---- calls -------------------------------------------------------------------
const CALLS = DATA + "calls.jsonl";
const running = new Map();
async function slot(platform, fn, max = 3) {
  const s = running.get(platform) ?? { n: 0, q: [] };
  running.set(platform, s);
  if (s.n >= max) await new Promise((r) => s.q.push(r));
  s.n++;
  try { return await fn(); } finally { s.n--; s.q.shift()?.(); }
}
const withTimeout = (p, ms, what) => {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`${what} did not answer in ${Math.round(ms / 1000)} seconds`)), ms); })]).finally(() => clearTimeout(t));
};
function providerError(data, status) {
  if (!data) return null;
  // A gateway's HTML error page, not the app's answer: One closes a passthrough call after about 30 seconds.
  if (typeof data === "string" && /<!doctype html|<html/i.test(data)) return status === 502 || status === 504 ? "The call took longer than One waits (about 30 seconds)" : `The app answered ${status} with a web page instead of data`;
  if (typeof data === "string") return data.slice(0, 300);
  const e = data.error?.message ?? data.error ?? data.message ?? data.detail ?? data.errors?.[0]?.message ?? data.errors?.[0]?.detail;
  return typeof e === "string" ? e.slice(0, 300) : null;
}
function paramsFor(act, params) {
  if (!params) return undefined;
  if (!Array.isArray(params)) return params;
  return Object.fromEntries(act.params.map((name, i) => [name, params[i]]));
}
export function log(uid, needId, act, r, ms) {
  appendLine(CALLS, { at: new Date().toISOString(), uid, need: needId, platform: NEEDS[needId]?.platform, action: act?.title ?? null, method: act?.method ?? null, path: act?.path ?? null, status: r.status, ok: r.ok, ms, error: r.error ?? null });
}

/**
 * One action, by need: resolved on the person's grant, run through One, logged.
 * input: { params: [..] | {..} for {{placeholders}}, query, body, encoding, timeoutMs, pick }
 * pick: an action the person chose among the fits for this need (e.g. one video model); it must
 * be one of resolveAll's answers, so it is still on their grant.
 * Returns { ok, status, data, error, code } and never throws for a provider's answer.
 */
export async function call(uid, needId, input = {}) {
  const t0 = Date.now();
  let act = null;
  let r;
  try {
    if (input.pick) {
      act = (await resolver.resolveAll(uid, needId)).find((a) => a.actionId === input.pick);
      if (!act) throw Object.assign(new Error("That choice is not in what you allowed Petri to use."), { code: "not_allowed" });
    } else act = await resolver.resolve(uid, needId);
    r = await slot(act.platform, () => withTimeout(one.runAction(uid, {
      connectionKey: act.conn.key, actionId: act.actionId, pathParams: paramsFor(act, input.params), query: input.query, body: input.body, encoding: input.encoding,
    }), input.timeoutMs ?? 150_000, NEEDS[needId].platform));
    r = { ok: r.ok, status: r.status, data: r.data, error: r.ok ? null : r.blockedByGrant ? "Outside what you allowed Petri to do." : providerError(r.data, r.status) ?? `${act.platform} answered ${r.status}`, rateLimit: r.rateLimit };
  } catch (e) {
    r = { ok: false, status: 0, data: null, error: e?.message ?? String(e), code: e?.code ?? null };
  }
  log(uid, needId, act, r, Date.now() - t0);
  return r;
}

/** The same, for an answer that is not text (audio). */
export async function callBinary(uid, needId, input = {}) {
  const t0 = Date.now();
  let act = null;
  let r;
  try {
    act = await resolver.resolve(uid, needId);
    const path = fillPath(act.path, paramsFor(act, input.params));
    const qs = input.query ? `?${new URLSearchParams(input.query)}` : "";
    const res = await one.fetch(uid, `/passthrough${path}${qs}`, {
      method: act.method,
      headers: { "x-one-connection-key": act.conn.key, "x-one-action-id": act.actionId, "Content-Type": "application/json" },
      body: input.body === undefined ? undefined : JSON.stringify(input.body),
    });
    const buf = Buffer.from(await res.arrayBuffer());
    r = { ok: res.ok, status: res.status, type: res.headers.get("content-type"), buf, error: res.ok ? null : buf.toString("utf8").slice(0, 300) };
  } catch (e) {
    r = { ok: false, status: 0, buf: null, error: e?.message ?? String(e), code: e?.code ?? null };
  }
  log(uid, needId, act, r, Date.now() - t0);
  return r;
}

/** Which needs this person's grant covers, for the screens. */
export async function coverage(uid) {
  const conns = await connections(uid);
  const have = new Set(conns.map((c) => c.platform));
  return Object.fromEntries(Object.entries(NEEDS).map(([id, n]) => [id, have.has(n.platform)]));
}

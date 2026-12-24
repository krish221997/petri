// Every need Petri has, resolved against One's live catalog, for three grant shapes.
// A stand-in client answers the SDK's catalog calls from One's real /v1 API with this computer's
// One key (catalog metadata only; nothing runs). Run: node tests/resolver.test.mjs
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { makeResolver, NEEDS } from "../lib/resolve.mjs";

const KEY = JSON.parse(readFileSync(homedir() + "/.one/config.json", "utf8")).apiKey;
const api = async (p) => (await fetch(`https://api.withone.ai/v1${p}`, { headers: { "x-one-secret": KEY } })).json();
const slim = (rows) => rows.map((r) => ({ _id: r._id ?? r.systemId, title: r.title, method: String(r.method).toUpperCase(), path: r.path, tags: r.tags ?? [] }));
const catalogs = new Map();
const one = {
  async searchActions(uid, platform, query) { const b = await api(`/available-actions/search/${platform}?query=${encodeURIComponent(query)}&limit=12&executeAgent=true`); return slim(Array.isArray(b) ? b : b.rows ?? []); },
  async listActions(uid, platform) {
    if (!catalogs.has(platform)) { const rows = []; for (let p = 1; p <= 40; p++) { const j = await api(`/knowledge?connectionPlatform=${platform}&limit=100&page=${p}`); rows.push(...(j.rows ?? [])); if (p >= (j.pages ?? 1)) break; } catalogs.set(platform, slim(rows)); }
    return catalogs.get(platform);
  },
  async getActionKnowledge(uid, id) { const r = (await api(`/knowledge?_id=${encodeURIComponent(id)}`)).rows[0]; return { ...slim([r])[0], knowledge: r.knowledge ?? "" }; },
};
// Petri's draft app (connect/one.connect.ts): an exact list of actions per app
const DRAFT = readFileSync(new URL("../../petri/connect/one.connect.ts", import.meta.url), "utf8");
const draftList = (platform) => {
  const block = DRAFT.split(/\n\s{4}(?=["\w-]+: \{)/).find((b) => b.trimStart().startsWith(platform.includes("-") ? `"${platform}"` : `${platform}:`));
  if (!block || !/custom/.test(block)) return null;
  return [...block.matchAll(/"(conn_mod_def::[^"]+)",\s*\/\/\s*([^\n]+)/g)].map((m) => ({ actionId: m[1], title: m[2].split(/\s{2,}/)[0].trim(), method: (m[2].match(/\b(GET|POST|PUT|PATCH|DELETE)\b/) ?? [])[1] ?? "" }));
};
const platforms = [...new Set(Object.values(NEEDS).map((n) => n.platform))];
const shapes = {
  full: () => ({ policy: "full" }),
  "read+write": () => ({ policy: "methods", methods: ["GET", "POST", "PUT", "PATCH"] }),
  "draft app": (p) => { const l = draftList(p); return l ? { policy: "actions", actions: l } : { policy: "methods", methods: ["GET", "POST", "PUT", "PATCH"] }; },
};
let bad = 0;
for (const [shape, access] of Object.entries(shapes)) {
  const conns = platforms.map((p) => ({ platform: p, key: `live::${p}::test`, access: access(p) }));
  const r = makeResolver({ one, connections: async () => conns });
  r.forget(`test-${shape}`);
  console.log(`\n## grant: ${shape}`);
  for (const id of Object.keys(NEEDS)) {
    try {
      const a = await r.resolve(`test-${shape}`, id);
      console.log(`  ok   ${id.padEnd(17)} ${a.title} | ${a.method} ${a.path} | via ${a.how}${a.params.length ? ` | {{${a.params.join("}}, {{")}}}` : ""}`);
    } catch (e) { console.log(`  --   ${id.padEnd(17)} ${e.message}`); if (shape !== "draft app") bad++; }
  }
  r.forget(`test-${shape}`);
}
console.log(bad ? `\n${bad} needs did not resolve on a full or read+write grant` : "\nevery need resolves on a full or read+write grant");
process.exit(bad ? 1 : 0);

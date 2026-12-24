// Your app's look: Petri reads the design files in the app's own folder on this Mac (only known
// design file names, size-capped, inside the home folder; nothing is uploaded), and the person's
// Claude Code says which color does which job, the type and the rules. Real screenshots come from a
// screens folder and go into videos as they are. Every AI clip prompt carries the colors and rules;
// models that take references also get a few of the screenshots.
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { spawn } from "node:child_process";
import { homedir } from "node:os";
import { basename, dirname, extname, join, relative } from "node:path";
import { DATA } from "../lib/env.mjs";
import { ensureDir, readJson, safe, writeJson } from "../lib/files.mjs";
import { askJson, aiReady } from "../lib/ai.mjs";

const HOME = homedir();
// One look per site: the site the person has open, unless a caller names one. Kept in
// looks/<uid>/<host>.json; the old single file (looks/<uid>.json) is no longer read for any site.
const siteNow = (uid) => readJson(`${DATA}users.json`, {})[uid]?.site ?? null;
const hostFor = (uid, host) => safe(host || siteNow(uid) || "no-site");
const fileFor = (uid, host) => `${DATA}looks/${safe(uid)}/${hostFor(uid, host)}.json`;
const thumbDir = (uid, host) => `${DATA}media/${safe(uid)}/look/${hostFor(uid, host)}`;
/** Cut at a word, never mid-word. */
const words = (x, n) => { const t = String(x ?? "").trim(); return t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, ""); };

export const savedLook = (uid, host) => readJson(fileFor(uid, host), null);

/** The design files Petri knows by name, per kind of app. Anything else in the folder is never opened. */
const KNOWN = [
  [/^(DESIGN|BRAND|STYLE|STYLEGUIDE)\.md$/i, "design rules"],
  [/^(AGENTS|CLAUDE)\.md$/i, "rules for agents"],
  [/^tailwind\.config\.(ts|js|cjs|mjs)$/, "Tailwind theme"],
  [/^globals?\.css$/, "shared styles"],
  [/^(tokens|theme|colors|colours|palette)\.(ts|js|json)$/i, "design tokens"],
  [/^(Theme|Colors|Colours|DesignSystem)\.swift$/, "iOS theme"],
  [/^(colors|themes)\.xml$/, "Android theme"],
  [/^(app_)?theme\.dart$/, "Flutter theme"],
];
const SKIP = new Set(["node_modules", ".git", "dist", "build", ".next", "Pods", ".expo", "DerivedData", ".turbo", "coverage", ".gradle", "vendor", ".cache", "out", "xcassets"]);
const MAX_FILE = 40_000;
const MAX_TOTAL = 110_000;
const MAX_FILES = 12;
const IMG = /\.(png|jpe?g|webp)$/i;

/** "~/Desktop/x" or an absolute path, only inside the home folder and never in hidden or system folders. */
export function homePath(raw, { allowFile = false } = {}) {
  const s = String(raw ?? "").trim().replace(/^~(?=\/|$)/, HOME);
  if (!s.startsWith("/")) throw Object.assign(new Error("Type the folder's full path, like ~/Desktop/my-app."), { status: 400 });
  if (!existsSync(s)) throw Object.assign(new Error("There's no folder at that path on this Mac."), { status: 400 });
  const real = realpathSync(s);
  const rel = relative(HOME, real);
  if (!rel || rel.startsWith("..") || rel.startsWith("/") || /^(\.|Library\b)/.test(rel)) throw Object.assign(new Error("Petri only reads folders inside your home folder, not hidden or system ones."), { status: 400 });
  if (!allowFile && !statSync(real).isDirectory()) throw Object.assign(new Error("That's a file. Pick the folder it's in."), { status: 400 });
  return real;
}
const tilde = (p) => (p.startsWith(HOME) ? "~" + p.slice(HOME.length) : p);

/** Walks the folder a few levels deep for the known design files; never follows links out of the folder. */
function findDesignFiles(root) {
  const found = [];
  const walk = (dir, depth) => {
    if (depth > 5 || found.length >= MAX_FILES) return;
    let ents = [];
    try { ents = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (e.isSymbolicLink()) continue;
      const p = join(dir, e.name);
      if (e.isDirectory()) { if (!SKIP.has(e.name) && !e.name.startsWith(".")) walk(p, depth + 1); continue; }
      const k = KNOWN.find(([re]) => re.test(e.name));
      if (k && found.length < MAX_FILES) found.push({ abs: p, path: relative(root, p), kind: k[1] });
    }
  };
  walk(root, 0);
  // the folder's own rules first, then the deepest app's
  return found.sort((a, b) => a.path.split("/").length - b.path.split("/").length);
}

/** A file's job by its kind, when the person names single files (a DESIGN.md, a globals.css) instead of a folder. */
const FILE_KIND = (n) => (/\.mdx?$/i.test(n) ? "design rules" : /\.s?css$/i.test(n) ? "shared styles" : /\.(ts|js|json)$/i.test(n) ? "design tokens" : "design file");
/** One folder, or several folders and files (one per line or comma): the design files Petri reads from them. */
function designSources(raw) {
  const parts = String(raw ?? "").split(/[\n,]+/).map((x) => x.trim()).filter(Boolean);
  if (!parts.length) throw Object.assign(new Error("Type a folder, or the design files, like ~/Desktop/my-app/DESIGN.md."), { status: 400 });
  const files = [];
  let root = null;
  for (const raw1 of parts) {
    const real = homePath(raw1, { allowFile: true });
    if (statSync(real).isDirectory()) { root ??= real; for (const f of findDesignFiles(real)) files.push(parts.length > 1 ? { ...f, path: tilde(f.abs) } : f); continue; }
    if (!/\.(mdx?|s?css|ts|js|json|swift|xml|dart)$/i.test(real)) throw Object.assign(new Error("Petri reads .md, .css, .ts, .js, .json, .swift, .xml or .dart design files."), { status: 400 });
    root ??= dirname(real);
    files.push({ abs: real, path: parts.length > 1 ? tilde(real) : basename(real), kind: FILE_KIND(real) });
  }
  return { root, files: files.slice(0, MAX_FILES), shown: parts.map((x) => tilde(homePath(x, { allowFile: true }))).join(", ") };
}

const nameOf = (file) => {
  const s = basename(file, extname(file)).replace(/^\d+[\s._-]*/, "").replace(/[-_]+/g, " ").replace(/\b(you|they|we) re\b/gi, "$1're").replace(/\b(it|that|what) s\b/gi, "$1's").replace(/\b(don|can|won) t\b/gi, "$1't").trim();
  return s ? s[0].toUpperCase() + s.slice(1) : basename(file);
};
const thumb = (src, out) => new Promise((resolve) => {
  const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-i", src, "-vf", "scale=360:-2", "-q:v", "4", out], { stdio: "ignore" });
  ff.on("close", (c) => resolve(c === 0));
  ff.on("error", () => resolve(false));
});

/** The screens folder: up to 30 pictures, each with a name from its file name and a small copy to show. */
async function readScreens(uid, raw) {
  if (!raw) return [];
  const dir = homePath(raw);
  const files = readdirSync(dir).filter((f) => IMG.test(f) && !f.startsWith(".")).sort().slice(0, 30);
  ensureDir(thumbDir(uid));
  const out = [];
  for (const [i, f] of files.entries()) {
    const abs = join(dir, f);
    const t = `${thumbDir(uid)}/screen-${i}.jpg`;
    await thumb(abs, t);
    out.push({ i, file: abs, name: nameOf(f), bytes: statSync(abs).size, thumb: existsSync(t) });
  }
  return out;
}

const SYSTEM = "You read an app's own design files and say how it looks, for someone who will make short videos in that look. Only what the files say; never invent a color or a rule. Plain words. Answer with JSON only.";

/** Reads the folder (and the screens folder), asks Claude Code what it says, saves it. */
export async function readLook(uid, { folder, screens } = {}) {
  const prev = savedLook(uid) ?? {};
  const src = designSources(folder ?? prev.sources ?? prev.folder);
  const root = src.root;
  const files = src.files;
  if (!files.length) throw Object.assign(new Error("No design files there. Petri looks for DESIGN.md, AGENTS.md, CLAUDE.md, tailwind.config, globals.css, tokens or theme files, or the .md and .css files you name."), { status: 400 });
  let total = 0;
  const read = files.map((f) => {
    const text = readFileSync(f.abs, "utf8").slice(0, MAX_FILE);
    const take = text.slice(0, Math.max(0, MAX_TOTAL - total));
    total += take.length;
    return { ...f, bytes: statSync(f.abs).size, text: take, cut: take.length < text.length || text.length >= MAX_FILE };
  });
  const screenList = await readScreens(uid, screens ?? prev.screensFolder ?? null).catch((e) => { if (screens) throw e; return prev.screens ?? []; });
  if (!aiReady()) throw new Error("Claude Code is not installed on this computer, so Petri cannot read the design files.");
  const user = `The app's design files, from its own folder:\n\n${read.filter((f) => f.text).map((f) => `=== ${f.path}${f.cut ? " (first part only)" : ""}\n${f.text}`).join("\n\n")}\n\nReturn {"app": "the app's name if the files say it, else null", "palette": [4 to 10 colors that matter on screen, most important first: {"name": "1 or 2 words, like Indigo", "hex": "#RRGGBB from the files", "job": "its job in 2 to 4 words, like action or money kept", "note": "where it is used, 2 to 5 words"}], "type": {"family": "the main font family", "detail": "weights or a mono font, one short line"}, "rules": [3 to 5 short rules a video must keep, each under 14 words], "files": [{"path": "as given", "job": "what this file holds, 2 to 5 words"}], "line": "one sentence under 45 words an AI video model can follow: the ground, the surfaces, which colors mean what, the feel"}`;
  const a = await askJson(SYSTEM, user, "sonnet");
  const hex = (h) => (/^#[0-9a-f]{6}$/i.test(String(h ?? "").trim()) ? String(h).trim().toUpperCase() : null);
  const look = {
    folder: root, sources: folder ?? prev.sources ?? prev.folder, folderShown: src.shown, app: a.app ? String(a.app).slice(0, 40) : null,
    files: read.map((f) => ({ path: f.path, kind: f.kind, bytes: f.bytes, job: String((a.files ?? []).find((x) => x?.path === f.path)?.job ?? f.kind).slice(0, 50) })),
    palette: (a.palette ?? []).map((c) => ({ name: String(c.name ?? "").slice(0, 24), hex: hex(c.hex), job: String(c.job ?? "").slice(0, 40), note: String(c.note ?? "").slice(0, 50) })).filter((c) => c.hex).slice(0, 10),
    type: { family: String(a.type?.family ?? "").slice(0, 40), detail: words(a.type?.detail, 140) },
    rules: (a.rules ?? []).map((r) => String(r).slice(0, 120)).slice(0, 5),
    line: String(a.line ?? "").slice(0, 400),
    screensFolder: screens ?? prev.screensFolder ?? null, screensShown: (screens ?? prev.screensFolder) ? tilde(homePath(screens ?? prev.screensFolder)) : null,
    screens: screenList.map(({ i, name, bytes, thumb: t }) => ({ i, name, bytes, thumb: t })),
    screenFiles: screenList.map((s) => s.file),
    readAt: new Date().toISOString(), sent: { claude: { model: "sonnet", system: SYSTEM, chars: user.length } },
  };
  writeJson(fileFor(uid), look);
  return publicLook(look);
}

/** Only the screens folder again, without asking Claude. */
export async function readScreensOnly(uid, raw) {
  const prev = savedLook(uid) ?? {};
  const list = await readScreens(uid, raw);
  const look = { ...prev, screensFolder: raw, screensShown: tilde(homePath(raw)), screens: list.map(({ i, name, bytes, thumb: t }) => ({ i, name, bytes, thumb: t })), screenFiles: list.map((s) => s.file) };
  writeJson(fileFor(uid), look);
  return publicLook(look);
}

/** What the page sees: never a file's full path on disk beyond the folder the person typed. */
export const publicLook = (l) => (l ? { ...l, folder: undefined, sources: undefined, screensFolder: undefined, screenFiles: undefined } : null);

/** A screen's picture (the small copy, or the file itself for clips), by its place in the saved list only. */
export function screenFile(uid, i, full = false) {
  const l = savedLook(uid);
  const n = Number(i);
  if (!l?.screenFiles || !Number.isInteger(n) || n < 0 || n >= l.screenFiles.length) return null;
  const t = `${thumbDir(uid)}/screen-${n}.jpg`;
  if (!full && existsSync(t)) return t;
  return existsSync(l.screenFiles[n]) ? l.screenFiles[n] : null;
}
export const screenByName = (uid, name) => {
  const l = savedLook(uid);
  const k = String(name ?? "").toLowerCase().trim();
  return l?.screens?.find((s) => s.name.toLowerCase() === k) ?? l?.screens?.find((s) => k && (s.name.toLowerCase().includes(k) || k.includes(s.name.toLowerCase()))) ?? null;
};

/** The look in one line for an AI clip prompt: the colors with their jobs, and the rules. */
export function lookLine(look) {
  if (!look?.palette?.length) return "";
  const colors = look.palette.slice(0, 6).map((c) => `${c.name.toLowerCase()} ${c.hex} for ${c.job}`).join(", ");
  return `In the app's own look: ${look.line ? look.line.replace(/\.$/, "") + ". " : ""}Colors: ${colors}.${look.rules?.length ? ` Keep: ${look.rules.slice(0, 2).map((r) => r.replace(/[.\s]+$/, "")).join("; ")}.` : ""}`.slice(0, 700);
}

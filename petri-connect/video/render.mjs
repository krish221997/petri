// The video engine (CONTRACT.md §5).
//   renderVideo({ board, assets, out, onProgress })            -> { file, secs, bytes }
//   renderStills({ board, assets, frames:[{i, at}], outDir, scale }) -> string[]
// assets: { voice?, music?, screens: absPath[], fonts: [{family, weight, style, file}], clips: {key: absPath} }
// Each call serves the assets on 127.0.0.1 (free port) for its own duration, reuses a cached bundle of
// src/ (video/.bundle/<hash>), and renders with the system Chrome.
import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { cpus } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(HERE, "src");
const BUNDLES = path.join(HERE, ".bundle");
const SFX_DIR = path.join(HERE, "sfx");
export const CHROME = process.env.PETRI_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const ID = "Board";

// ---------- small sounds, made once with ffmpeg (sine + noise synthesis, nobody's recording) ----------
const SFX = {
  // a soft round pop: a sine whose pitch falls fast (900 Hz to about 250 Hz) with a quick decay
  pop: ["-f", "lavfi", "-i", "aevalsrc='0.9*sin(2*PI*(900*t-2200*t*t))*exp(-t*26)':d=0.16:s=48000", "-af", "afade=t=in:d=0.003,highpass=f=120", "-ac", "2"],
  // a small dry tick: a high blip that dies in a few milliseconds
  tick: ["-f", "lavfi", "-i", "aevalsrc='0.7*sin(2*PI*2400*t)*exp(-t*110)':d=0.06:s=48000", "-af", "afade=t=in:d=0.002", "-ac", "2"],
  // a swoosh: pink noise through a band that swells and fades
  swoosh: ["-f", "lavfi", "-i", "anoisesrc=d=0.36:c=pink:r=48000:a=0.8", "-af", "bandpass=f=1600:width_type=o:w=1.4,volume='sin(PI*t/0.36)*sin(PI*t/0.36)*2.2':eval=frame,afade=t=out:st=0.3:d=0.06", "-ac", "2"],
};
export function ensureSfx() {
  mkdirSync(SFX_DIR, { recursive: true });
  for (const [name, args] of Object.entries(SFX)) {
    const file = path.join(SFX_DIR, `${name}.wav`);
    if (existsSync(file) && statSync(file).size > 1000) continue;
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args, file]);
  }
  return Object.fromEntries(Object.keys(SFX).map((n) => [n, path.join(SFX_DIR, `${n}.wav`)]));
}

// ---------- bundle, cached by the content of src/ and the Remotion version ----------
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])).sort();
function srcHash() {
  const h = createHash("sha1");
  for (const f of walk(SRC)) { h.update(path.relative(SRC, f)); h.update(readFileSync(f)); }
  try { h.update(JSON.parse(readFileSync(path.join(HERE, "node_modules/remotion/package.json"), "utf8")).version); } catch {}
  return h.digest("hex").slice(0, 16);
}
let bundling = null;
export async function getBundle() {
  const key = srcHash();
  const dir = path.join(BUNDLES, key);
  if (existsSync(path.join(dir, "index.html"))) return { serveUrl: dir, cached: true, ms: 0 };
  if (bundling?.key === key) return bundling.p;
  const p = (async () => {
    const t0 = Date.now();
    const { bundle } = await import("@remotion/bundler");
    const tmp = `${dir}.tmp-${process.pid}`;
    rmSync(tmp, { recursive: true, force: true });
    await bundle({ entryPoint: path.join(SRC, "index.ts"), outDir: tmp, enableCaching: true });
    rmSync(dir, { recursive: true, force: true });
    renameSync(tmp, dir);
    // keep only the three newest bundles
    try {
      const old = readdirSync(BUNDLES).filter((d) => !d.includes(".tmp-")).map((d) => ({ d, t: statSync(path.join(BUNDLES, d)).mtimeMs })).sort((a, b) => b.t - a.t).slice(3);
      for (const o of old) rmSync(path.join(BUNDLES, o.d), { recursive: true, force: true });
    } catch {}
    return { serveUrl: dir, cached: false, ms: Date.now() - t0 };
  })();
  bundling = { key, p };
  try { return await p; } finally { if (bundling?.p === p) bundling = null; }
}

// ---------- the asset server ----------
const TYPES = { ".mp3": "audio/mpeg", ".wav": "audio/wav", ".m4a": "audio/mp4", ".aac": "audio/aac", ".ogg": "audio/ogg", ".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif", ".ttf": "font/ttf", ".otf": "font/otf", ".woff": "font/woff", ".woff2": "font/woff2" };

function routes(assets, sfx) {
  const map = new Map();
  if (assets.voice) map.set("/voice", assets.voice);
  if (assets.music) map.set("/music", assets.music);
  (assets.screens ?? []).forEach((f, i) => map.set(`/screens/${i}`, f));
  (assets.fonts ?? []).forEach((f, i) => map.set(`/fonts/${i}`, f.file));
  for (const [k, f] of Object.entries(assets.clips ?? {})) map.set(`/clips/${encodeURIComponent(k)}`, f);
  for (const [k, f] of Object.entries(sfx)) map.set(`/sfx/${k}.wav`, f);
  for (const [r, f] of map) if (!f || !existsSync(f)) map.delete(r);
  return map;
}

function serve(map) {
  const server = createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Range");
    res.setHeader("Access-Control-Expose-Headers", "Content-Length, Content-Range, Accept-Ranges");
    if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
    const url = (req.url ?? "/").split("?")[0];
    const file = map.get(url);
    if (!file) { res.writeHead(404); return res.end("not found"); }
    const size = statSync(file).size;
    const type = TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream";
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (range) {
      let start = range[1] === "" ? size - Number(range[2]) : Number(range[1]);
      let end = range[1] !== "" && range[2] !== "" ? Number(range[2]) : size - 1;
      start = Math.max(0, start); end = Math.min(size - 1, end);
      if (start > end) { res.writeHead(416, { "Content-Range": `bytes */${size}` }); return res.end(); }
      res.writeHead(206, { "Content-Type": type, "Content-Length": end - start + 1, "Content-Range": `bytes ${start}-${end}/${size}`, "Accept-Ranges": "bytes", "Cache-Control": "no-store" });
      if (req.method === "HEAD") return res.end();
      return createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { "Content-Type": type, "Content-Length": size, "Accept-Ranges": "bytes", "Cache-Control": "no-store" });
    if (req.method === "HEAD") return res.end();
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

function manifestOf(assets, map) {
  return {
    voice: map.has("/voice"),
    music: map.has("/music"),
    // screens are addressed by index, so count only up to the first missing file
    screens: (() => { const s = assets.screens ?? []; const k = s.findIndex((f) => !f || !existsSync(f)); return k < 0 ? s.length : k; })(),
    clips: Object.keys(assets.clips ?? {}).filter((k) => map.has(`/clips/${encodeURIComponent(k)}`)),
    fonts: (assets.fonts ?? []).map((f) => ({ family: f.family, weight: String(f.weight ?? "400"), style: f.style ?? "normal" })),
  };
}

/** Fill the board's gaps so a hand-written or partly made board still renders. */
function normalise(board) {
  const b = { fps: 30, w: 1080, h: 1920, cast: [], words: [], frames: [], ...board };
  b.frames = [...(b.frames ?? [])].sort((x, y) => x.start - y.start).map((f, i) => ({ i, props: {}, ...f }));
  if (!b.secs) b.secs = Math.max(1, ...b.frames.map((f) => f.end ?? 0));
  return b;
}

async function session(board, assets, fn) {
  const sfx = ensureSfx();
  const map = routes(assets ?? {}, sfx);
  const { server, base } = await serve(map);
  try {
    const b = await getBundle();
    const inputProps = { board: normalise(board), assetBase: base, manifest: manifestOf(assets ?? {}, map) };
    const { selectComposition } = await import("@remotion/renderer");
    const composition = await selectComposition({ serveUrl: b.serveUrl, id: ID, inputProps, browserExecutable: CHROME, logLevel: "error" });
    return await fn({ serveUrl: b.serveUrl, composition, inputProps, bundle: b });
  } finally {
    server.close();
    server.closeAllConnections?.();
  }
}

export async function renderVideo({ board, assets, out, onProgress, concurrency }) {
  mkdirSync(path.dirname(out), { recursive: true });
  return session(board, assets, async ({ serveUrl, composition, inputProps }) => {
    const { renderMedia } = await import("@remotion/renderer");
    let last = -1;
    const tmp = out.replace(/(\.\w+)?$/, ".part.mp4");
    await renderMedia({
      serveUrl, composition, inputProps, codec: "h264", crf: 18, pixelFormat: "yuv420p", audioCodec: "aac", audioBitrate: "256k",
      outputLocation: tmp, browserExecutable: CHROME, concurrency: concurrency ?? Math.max(2, Math.min(8, Math.floor(cpus().length * 0.75))),
      logLevel: "error", overwrite: true,
      onProgress: ({ progress }) => { const p = Math.round(progress * 1000) / 1000; if (p !== last) { last = p; onProgress?.(p); } },
    });
    renameSync(tmp, out);
    return { file: out, secs: composition.durationInFrames / composition.fps, bytes: statSync(out).size };
  });
}

export async function renderStills({ board, assets, frames, outDir, scale = 0.5 }) {
  mkdirSync(outDir, { recursive: true });
  return session(board, assets, async ({ serveUrl, composition, inputProps }) => {
    const { renderStill, openBrowser } = await import("@remotion/renderer");
    const browser = await openBrowser("chrome", { browserExecutable: CHROME, logLevel: "error" });
    const files = [];
    try {
      for (const { i, at } of frames) {
        const frame = Math.max(0, Math.min(composition.durationInFrames - 1, Math.round(Number(at) * composition.fps)));
        const output = path.join(outDir, `f${String(i).padStart(2, "0")}_${Number(at).toFixed(2)}s.png`);
        await renderStill({ serveUrl, composition, inputProps, frame, output, scale, browserExecutable: CHROME, puppeteerInstance: browser, logLevel: "error", overwrite: true });
        files.push(output);
      }
    } finally {
      await browser.close({ silent: true }).catch(() => {});
    }
    return files;
  });
}

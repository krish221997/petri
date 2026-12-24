// Shared by the made engine (made.mjs): the Chrome Remotion renders with, a few small sounds made with
// ffmpeg, and a local asset server (127.0.0.1, a free port, only for one render) for the voice, music,
// screens, fonts and clips.
import { createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SFX_DIR = path.join(HERE, "sfx");
export const CHROME = process.env.PETRI_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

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

// ---------- the asset server ----------
const TYPES = { ".mp3": "audio/mpeg", ".wav": "audio/wav", ".m4a": "audio/mp4", ".aac": "audio/aac", ".ogg": "audio/ogg", ".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif", ".ttf": "font/ttf", ".otf": "font/otf", ".woff": "font/woff", ".woff2": "font/woff2" };

export function routes(assets, sfx) {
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

export function serve(map) {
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

#!/usr/bin/env node
// node cli.mjs video  <board.json> <out.mp4>          [--assets assets.json]
// node cli.mjs stills <board.json> <outDir> <sec...>  [--assets assets.json] [--scale 0.5]
// node cli.mjs bundle                                  (build or reuse the cached bundle)
// Assets default to <board>.assets.json next to the board (e.g. fixtures/nummo.json -> fixtures/nummo.assets.json).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { getBundle, renderStills, renderVideo } from "./render.mjs";

const argv = process.argv.slice(2);
const flag = (name, def) => { const i = argv.indexOf(`--${name}`); if (i < 0) return def; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const assetsPath = flag("assets");
const scale = Number(flag("scale", "0.5"));
const [cmd, boardPath, out, ...rest] = argv;
const load = () => {
  const board = JSON.parse(readFileSync(boardPath, "utf8"));
  const ap = assetsPath ?? boardPath.replace(/\.json$/, ".assets.json");
  const assets = existsSync(ap) ? JSON.parse(readFileSync(ap, "utf8")) : { screens: [], fonts: [], clips: {} };
  return { board, assets };
};
const t0 = Date.now();
if (cmd === "bundle") {
  const b = await getBundle();
  console.log(`${b.cached ? "cached" : `built in ${(b.ms / 1000).toFixed(1)} s`}: ${b.serveUrl}`);
} else if (cmd === "video") {
  const { board, assets } = load();
  let shown = -1;
  const r = await renderVideo({ board, assets, out: path.resolve(out), onProgress: (p) => { const pc = Math.floor(p * 20) * 5; if (pc !== shown) { shown = pc; process.stdout.write(`${pc}% `); } } });
  console.log(`\n${r.file} ${r.secs.toFixed(2)} s ${(r.bytes / 1e6).toFixed(1)} MB in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
} else if (cmd === "stills") {
  const { board, assets } = load();
  const secs = rest.map(Number);
  const frames = secs.map((at) => ({ i: Math.max(0, board.frames.findIndex((f) => at >= f.start && at < f.end)), at }));
  const files = await renderStills({ board, assets, frames, outDir: path.resolve(out), scale });
  console.log(files.join("\n"));
  console.log(`${files.length} stills in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
} else {
  console.log("usage: node cli.mjs video <board.json> <out.mp4> | stills <board.json> <dir> <sec...> | bundle");
  process.exit(1);
}

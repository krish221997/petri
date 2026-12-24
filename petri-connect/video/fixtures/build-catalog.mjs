// Builds fixtures/catalog.json and fixtures/catalog-light.json: every scene's scenes.json example,
// 3 s each, no voice (so landing falls back to timing), dark and light looks. For stills checks.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const cat = JSON.parse(readFileSync(path.join(HERE, "../scenes.json"), "utf8"));
const nummo = JSON.parse(readFileSync(path.join(HERE, "nummo.json"), "utf8"));
const names = Object.keys(cat.scenes);
const frames = names.map((scene, i) => ({ i, start: i * 3, end: (i + 1) * 3, scene, props: cat.scenes[scene].example, captions: true, enter: i % 3 === 1 ? "pop" : "cut", needs: scene === "clip" ? "ai" : null }));
const cast = [nummo.cast[0], { id: "sam", name: "Sam", skin: "#8D5A3B", hair: "#1E1A17", hairStyle: "bun", top: "#13865A", bottom: "#FDFBF1", extra: "glasses" }];
const base = { v: 1, fps: 30, w: 1080, h: 1920, secs: frames.length * 3, cast, audio: { voice: null, music: null, sfx: false }, words: [], captions: { style: "pill", place: "low" }, frames };
writeFileSync(path.join(HERE, "catalog.json"), JSON.stringify({ ...base, look: nummo.look }, null, 1));
writeFileSync(path.join(HERE, "catalog-light.json"), JSON.stringify({ ...base, look: { ...nummo.look, bg: "#FDFBF1", surface: "#FFFFFF", inkOnBg: "#14152B", muted: "#6E6C78", mode: "light" } }, null, 1));
const assets = JSON.parse(readFileSync(path.join(HERE, "nummo.assets.json"), "utf8"));
for (const n of ["catalog", "catalog-light"]) writeFileSync(path.join(HERE, `${n}.assets.json`), JSON.stringify({ ...assets, voice: undefined, music: undefined }, null, 1));
console.log(frames.length, "frames:", names.join(" "));

// A video Claude Code wrote: one Remotion file per make (made/<uid>/<id>/Video.tsx), written by the
// person's own Claude Code from a plain prompt, with no fixed scene list. Petri wraps it (fonts loaded
// before the first frame, the length from the props), bundles it, draws stills and renders it, all on
// this Mac. The code runs only inside the render's Chrome page; it may import react, remotion and the
// @remotion packages installed here, nothing else.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CHROME, ensureSfx, routes, serve } from "./render.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MADE = path.join(HERE, "made");
const ID = "Made";
const safe = (x) => String(x).replace(/[^\w.-]/g, "_");
export const madeDir = (uid, id) => path.join(MADE, safe(uid), safe(id));

/** What the generated file may import. */
export const ALLOWED = ["react", "remotion", "@remotion/paths", "@remotion/media-utils"];

const WRAPPER = `// Written by Petri around the Video.tsx Claude Code wrote. Do not edit.
import React, { useEffect, useState } from "react";
import { Composition, continueRender, delayRender, registerRoot } from "remotion";
import * as Made from "./Video";

const Video: React.FC<any> = (Made as any).Video ?? (Made as any).default;

const Fonts: React.FC<any> = (props) => {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    Promise.all((props.fonts ?? []).map((f: any) => new FontFace(f.family, \`url(\${f.url})\`, { weight: String(f.weight ?? "400"), style: f.style ?? "normal" }).load().then((ff) => (document.fonts as any).add(ff)).catch(() => null)))
      .finally(() => continueRender(handle));
  }, []);
  return <Video {...props} />;
};

const Root: React.FC = () => (
  <Composition id="${ID}" component={Fonts} fps={30} width={1080} height={1920} durationInFrames={300} defaultProps={{}}
    calculateMetadata={({ props }: any) => ({ durationInFrames: Math.max(30, Math.ceil((props.secs ?? 10) * 30)) })} />
);
registerRoot(Root);
`;

/** Imports the file may not use, so they go back to Claude Code before anything is bundled. */
export function badImports(code) {
  const froms = [...String(code).matchAll(/(?:import[\s\S]*?from\s*|import\s*\(\s*|require\s*\(\s*|^import\s+)["']([^"']+)["']/gm)].map((m) => m[1]);
  return [...new Set(froms.filter((f) => !ALLOWED.some((a) => f === a || f.startsWith(`${a}/`))))];
}

export function writeMade(uid, id, code) {
  const dir = madeDir(uid, id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "Video.tsx"), code);
  writeFileSync(path.join(dir, "index.tsx"), WRAPPER);
  return dir;
}
export const readMade = (uid, id) => { const f = path.join(madeDir(uid, id), "Video.tsx"); return existsSync(f) ? readFileSync(f, "utf8") : null; };

const hashOf = (dir) => {
  const h = createHash("sha1");
  for (const f of ["index.tsx", "Video.tsx"]) h.update(readFileSync(path.join(dir, f)));
  try { h.update(JSON.parse(readFileSync(path.join(HERE, "../node_modules/remotion/package.json"), "utf8")).version); } catch {}
  return h.digest("hex").slice(0, 12);
};

/** Bundle the make's file. A compile error comes back as plain text for Claude Code to fix. */
export async function bundleMade(uid, id) {
  const dir = madeDir(uid, id);
  const key = hashOf(dir);
  const out = path.join(dir, `.bundle-${key}`);
  if (existsSync(path.join(out, "index.html"))) return out;
  const { bundle } = await import("@remotion/bundler");
  const tmp = `${out}.tmp-${process.pid}`;
  rmSync(tmp, { recursive: true, force: true });
  try {
    await bundle({ entryPoint: path.join(dir, "index.tsx"), outDir: tmp, enableCaching: true, onProgress: () => {} });
  } catch (e) {
    rmSync(tmp, { recursive: true, force: true });
    throw Object.assign(new Error(String(e?.message ?? e).replace(new RegExp(dir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"), ".").slice(0, 3000)), { compile: true });
  }
  rmSync(out, { recursive: true, force: true });
  renameSync(tmp, out);
  for (const d of readdirSync(dir)) if (d.startsWith(".bundle-") && d !== path.basename(out)) rmSync(path.join(dir, d), { recursive: true, force: true });
  return out;
}

/** The props the file is written against: every asset as a URL on a local server for this render. */
function propsOf(input, base, map) {
  const url = (r) => (map.has(r) ? `${base}${r}` : null);
  const clips = {};
  for (const k of Object.keys(input.assets.clips ?? {})) { const u = url(`/clips/${encodeURIComponent(k)}`); if (u) clips[k] = u; }
  return {
    ...input.props,
    voice: input.props.voice ? url("/voice") : null,
    music: url("/music"),
    take: clips.you ?? null,
    screens: (input.props.screens ?? []).map((s, i) => ({ ...s, url: url(`/screens/${i}`) })).filter((s) => s.url),
    frames: (input.props.frames ?? []).map((f) => ({ ...f, clip: f.clip ? clips[f.clip] ?? null : null })),
    fonts: (input.assets.fonts ?? []).map((f, i) => ({ family: f.family, weight: String(f.weight ?? "400"), style: f.style ?? "normal", url: url(`/fonts/${i}`) })).filter((f) => f.url),
    sfx: { pop: url("/sfx/pop.wav"), tick: url("/sfx/tick.wav"), swoosh: url("/sfx/swoosh.wav") },
  };
}

async function session(uid, id, input, fn) {
  const serveUrl = await bundleMade(uid, id);
  const map = routes(input.assets ?? {}, ensureSfx());
  const { server, base } = await serve(map);
  try {
    const inputProps = propsOf(input, base, map);
    const { selectComposition } = await import("@remotion/renderer");
    const composition = await selectComposition({ serveUrl, id: ID, inputProps, browserExecutable: CHROME, logLevel: "error" });
    return await fn({ serveUrl, composition, inputProps });
  } finally {
    server.close();
    server.closeAllConnections?.();
  }
}

/** One still per wanted second. A runtime error comes back as plain text for Claude Code to fix. */
export async function madeStills(uid, id, input, { at, outDir, scale = 0.3 }) {
  mkdirSync(outDir, { recursive: true });
  return session(uid, id, input, async ({ serveUrl, composition, inputProps }) => {
    const { renderStill, openBrowser } = await import("@remotion/renderer");
    const browser = await openBrowser("chrome", { browserExecutable: CHROME, logLevel: "error" });
    const files = [];
    try {
      for (const { i, s } of at) {
        const frame = Math.max(0, Math.min(composition.durationInFrames - 1, Math.round(Number(s) * composition.fps)));
        const output = path.join(outDir, `f${String(i).padStart(2, "0")}_${Number(s).toFixed(2)}s.png`);
        try {
          await renderStill({ serveUrl, composition, inputProps, frame, output, scale, browserExecutable: CHROME, puppeteerInstance: browser, logLevel: "error", overwrite: true, timeoutInMilliseconds: 60_000 });
        } catch (e) {
          throw Object.assign(new Error(`At ${Number(s).toFixed(2)} s (frame ${frame}): ${String(e?.message ?? e).split("\n").slice(0, 12).join("\n").slice(0, 2000)}`), { runtime: true });
        }
        files.push(output);
      }
    } finally {
      await browser.close({ silent: true }).catch(() => {});
    }
    return files;
  });
}

export async function madeVideo(uid, id, input, { out, onProgress, concurrency }) {
  mkdirSync(path.dirname(out), { recursive: true });
  return session(uid, id, input, async ({ serveUrl, composition, inputProps }) => {
    const { renderMedia } = await import("@remotion/renderer");
    let last = -1;
    const tmp = out.replace(/(\.\w+)?$/, ".part.mp4");
    await renderMedia({
      serveUrl, composition, inputProps, codec: "h264", crf: 18, pixelFormat: "yuv420p", audioCodec: "aac", audioBitrate: "256k",
      outputLocation: tmp, browserExecutable: CHROME, concurrency: concurrency ?? Math.max(2, Math.min(8, Math.floor(cpus().length * 0.75))),
      logLevel: "error", overwrite: true, timeoutInMilliseconds: 120_000,
      onProgress: ({ progress }) => { const p = Math.round(progress * 1000) / 1000; if (p !== last) { last = p; onProgress?.(p); } },
    });
    renameSync(tmp, out);
    return { file: out, secs: composition.durationInFrames / composition.fps, bytes: statSync(out).size };
  });
}

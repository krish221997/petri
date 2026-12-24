// Render a screen in Chrome, flatten it to absolutely positioned inline-styled HTML, and
// write it into Paper as one artboard through the local Paper MCP server.
// Usage: node topaper.mjs <jobs.json>
//   jobs: [{ name, url, w, h, theme, js, full, fileId, pageId, left, top }]
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { resolve } from "node:path";

const PUBLIC = resolve("public");
const BASE = process.env.PETRI_BASE || "http://localhost:5830";
const jobs = JSON.parse(readFileSync(process.argv[2], "utf8"));

function flatten(pub) {
  const out = [];
  const px = (n) => `${Math.round(n * 100) / 100}px`;
  const skipTags = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "LINK", "META"]);
  const inlineTags = new Set(["SPAN", "B", "STRONG", "I", "EM", "A", "CODE", "KBD", "SMALL", "U", "S", "MARK", "SUB", "SUP", "LABEL", "BR"]);
  document.querySelectorAll('[data-rot]').forEach((n) => { n.style.transform = 'none'; });
  const vw = document.documentElement.clientWidth;
  const H = Math.max(document.documentElement.scrollHeight, window.innerHeight);
  const isTransparent = (c) => !c || c === "transparent" || /rgba\([^)]*,\s*0\)$/.test(c);
  const norm = (str) => str.replace(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.e-]+))?\)/g, (m, r, g, b, a) => `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a === undefined ? 1 : +(+a).toFixed(3)})`);
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const textStyle = (cs) => {
    let ff = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim();
    if (ff.startsWith("__")) ff = ff.replace(/^__/, "").replace(/_[0-9a-f]{4,}$/i, "").replace(/_Fallback/, "").replace(/_/g, " ");
    if (/^(ui-sans-serif|system-ui|-apple-system)$/.test(ff)) ff = "Inter";
    let s = `font-family:'${ff}';font-size:${cs.fontSize};font-weight:${cs.fontWeight};color:${cs.color};line-height:${cs.lineHeight === "normal" ? "normal" : cs.lineHeight};`;
    if (cs.letterSpacing !== "normal" && cs.letterSpacing !== "0px") s += `letter-spacing:${cs.letterSpacing};`;
    if (cs.fontStyle === "italic") s += "font-style:italic;";
    if (cs.textTransform !== "none") s += `text-transform:${cs.textTransform};`;
    if (cs.textDecorationLine && cs.textDecorationLine !== "none") s += `text-decoration:${cs.textDecorationLine};`;
    if (cs.fontVariantNumeric && cs.fontVariantNumeric !== "normal") s += `font-variant-numeric:${cs.fontVariantNumeric};`;
    return s;
  };
  const boxStyle = (cs, el) => {
    let s = "";
    if (!isTransparent(cs.backgroundColor)) s += `background-color:${cs.backgroundColor};`;
    if (cs.backgroundImage && cs.backgroundImage !== "none" && cs.backgroundImage.includes("gradient")) s += `background-image:${cs.backgroundImage};`;
    for (const side of ["Top", "Right", "Bottom", "Left"]) {
      const w = parseFloat(cs[`border${side}Width`]);
      if (w > 0 && cs[`border${side}Style`] !== "none" && !isTransparent(cs[`border${side}Color`])) s += `border-${side.toLowerCase()}:${w}px ${cs[`border${side}Style`]} ${cs[`border${side}Color`]};`;
    }
    const bb = el.getBoundingClientRect();
    const rad = (v) => { const p0 = String(v).split(" ")[0]; return p0.endsWith("%") ? px((parseFloat(p0) / 100) * Math.min(bb.width, bb.height)) : p0; };
    const r = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map(rad);
    if (r.some((x) => parseFloat(x) > 0)) s += `border-radius:${r.join(" ")};`;
    if (cs.boxShadow && cs.boxShadow !== "none") s += `box-shadow:${cs.boxShadow};`;
    if (parseFloat(cs.opacity) < 1) s += `opacity:${cs.opacity};`;
    if (cs.overflow !== "visible" && el.children.length) s += "overflow:hidden;";
    return s;
  };
  const visible = (el, cs, r) => cs.display !== "none" && cs.visibility !== "hidden" && parseFloat(cs.opacity) > 0.01 && r.width > 0.5 && r.height > 0.5 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < vw;
  const isTextBlock = (el) => {
    for (const n of el.childNodes) {
      if (n.nodeType === 3) continue;
      if (n.nodeType !== 1) continue;
      if (!inlineTags.has(n.tagName)) return false;
      const cs = getComputedStyle(n);
      if (cs.display !== "inline" || !isTransparent(cs.backgroundColor) || parseFloat(cs.borderTopWidth) > 0) return false;
      if (!isTextBlock(n)) return false;
    }
    return el.textContent.trim().length > 0;
  };
  const richText = (el) => {
    let h = "";
    for (const n of el.childNodes) {
      if (n.nodeType === 3) h += esc(n.textContent);
      else if (n.nodeType === 1) {
        if (n.tagName === "BR") { h += "<br>"; continue; }
        h += `<span style="${textStyle(getComputedStyle(n))}">${richText(n)}</span>`;
      }
    }
    return h;
  };
  const clampCut = (el) => {
    // returns visible text of a line-clamped element, with an ellipsis
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    const bottom = r.bottom - parseFloat(cs.paddingBottom) + 1;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let out = "", done = false, n;
    while (!done && (n = walker.nextNode())) {
      const txt = n.textContent; const range = document.createRange();
      for (let i = 0; i < txt.length; i++) { range.setStart(n, i); range.setEnd(n, i + 1); const rr = range.getBoundingClientRect(); if (rr.height && rr.bottom > bottom) { done = true; break; } out += txt[i]; }
    }
    return done ? out.replace(/\s+\S*\s+\S*$/, "") + "…" : null;
  };
  const collapse = (t, ws) => (ws.startsWith("pre") ? t : t.replace(/\s+/g, " "));
  function emit(el, base) {
    if (skipTags.has(el.tagName)) return "";
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const hidden = cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) <= 0.01;
    if (hidden) return "";
    if (!visible(el, cs, r) && el !== document.body) {
      // zero-size wrappers can still hold fixed children (overlay layers)
      if (r.width > 0.5 && r.height > 0.5) return "";
      let k = ""; for (const n of el.children) k += emit(n, base); return k;
    }
    const L = r.left - base.left, T = r.top - base.top;
    const name = (el.getAttribute("aria-label") || el.className?.baseVal || el.className || el.tagName).toString().split(" ")[0].slice(0, 40).replace(/"/g, "");
    let pos = `position:absolute;left:${px(L)};top:${px(T)};width:${px(r.width)};height:${px(r.height)};`;
    if (el.tagName === "IMG") {
      const src = el.getAttribute("src") || "";
      const path = src.startsWith("/") ? `paper-asset://${pub}${src}` : src;
      return `<img layer-name="${name}" src="${path}" style="${pos}object-fit:${cs.objectFit};object-position:${cs.objectPosition};${cs.filter && cs.filter !== "none" ? `filter:${cs.filter};` : ""}${boxStyle(cs, el)}">`;
    }
    if (el.tagName === "VIDEO") {
      const src = el.getAttribute("poster") || "";
      if (!src) return "";
      const path = src.startsWith("/") ? `paper-asset://${pub}${src}` : src;
      return `<img layer-name="video" src="${path}" style="${pos}object-fit:${cs.objectFit};object-position:${cs.objectPosition};${boxStyle(cs, el)}">`;
    }
    if (el.tagName === "svg" || el.tagName === "SVG") {
      const clone = el.cloneNode(true);
      const src = [el, ...el.querySelectorAll("*")], dst = [clone, ...clone.querySelectorAll("*")];
      src.forEach((n, i) => { const c = getComputedStyle(n); const d = dst[i]; if (!d.setAttribute) return;
        for (const k of ["stroke", "fill"]) { const v = c[k]; if (v && v !== "none" && !v.startsWith("url")) d.setAttribute(k, v); else if (v === "none") d.setAttribute(k, "none"); }
        if (c.strokeWidth) d.setAttribute("stroke-width", c.strokeWidth); if (parseFloat(c.opacity) < 1) d.setAttribute("opacity", c.opacity); d.removeAttribute("style"); d.removeAttribute("class"); });
      clone.setAttribute("width", r.width); clone.setAttribute("height", r.height);
      clone.removeAttribute("class");
      let s = clone.outerHTML.replace(/currentColor/g, cs.color);
      if (!clone.getAttribute("xmlns")) s = s.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
      if (globalThis.__svgAsImg !== false && r.width <= 24) return `<img layer-name="icon" src="data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(s)))}" style="${pos}">`;
      return `<div layer-name="icon" style="${pos}">${s}</div>`;
    }
    let box = boxStyle(cs, el);
    const rot = el.getAttribute && el.getAttribute('data-rot');
    if (rot) box += `transform:rotate(${rot}deg);`;
    let marker = "";
    if (el.tagName === "LI" && cs.display === "list-item" && cs.listStyleType !== "none") {
      const idx = [...el.parentElement.children].indexOf(el) + 1;
      const m = el.parentElement.tagName === "OL" ? idx + "." : "•";
      marker = `<div layer-name="marker" style="position:absolute;left:${px(L - 16)};top:${px(T + parseFloat(cs.paddingTop))};width:14px;${textStyle(cs)}text-align:right;white-space:nowrap;">${m}</div>`;
    }
    if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
      const v = el.type === "checkbox" ? "" : el.value || el.placeholder || "";
      const pad = `padding:${cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft};`;
      return `<div layer-name="${name}" style="${pos}${box}${pad}${textStyle(cs)}white-space:nowrap;overflow:hidden;">${esc(v)}</div>`;
    }
    if ((((r.width < 2 || r.height < 2) && !box) || (cs.clip && cs.clip !== "auto") || (cs.clipPath && cs.clipPath.startsWith("inset(50%"))) && el.textContent.trim()) return "";
    if (isTextBlock(el)) {
      const pad = `padding:${cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft};`;
      const range = document.createRange(); range.selectNodeContents(el);
      const lines = new Set([...range.getClientRects()].map((x) => Math.round(x.top))).size;
      const ws = lines <= 1 ? "white-space:nowrap;" : `white-space:${cs.whiteSpace.startsWith("pre") ? "pre-wrap" : "normal"};`;
      const align = cs.textAlign === "center" || cs.textAlign === "right" || cs.textAlign === "end" ? `text-align:${cs.textAlign === "end" ? "right" : cs.textAlign};` : "";
      const gridC = cs.display.includes("grid") && (cs.alignItems === "center" || cs.placeItems?.startsWith("center"));
      const valign = gridC ? "display:flex;align-items:center;" + (cs.justifyItems === "center" || cs.placeItems === "center" || cs.textAlign === "center" ? "justify-content:center;" : "") : cs.display.includes("flex") && cs.alignItems === "center" ? "display:flex;align-items:center;" + (cs.justifyContent === "center" ? "justify-content:center;" : cs.justifyContent === "flex-end" ? "justify-content:flex-end;" : "") : "";
      const clip = cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1 ? "overflow:hidden;text-overflow:ellipsis;" : cs.webkitLineClamp && cs.webkitLineClamp !== "none" ? "overflow:hidden;" : "";
      if (lines <= 1 && !clip && !box) pos = pos.replace(/width:[\d.]+px;/, `width:${px(r.width + 3)};`);
      const cut = cs.webkitLineClamp && cs.webkitLineClamp !== "none" ? clampCut(el) : null;
      return marker + `<div layer-name="${name}" style="${pos}${box}${pad}${textStyle(cs)}${ws}${align}${valign}${clip}">${cut ? esc(cut.replace(/\s+/g, " ")) : richText(el)}</div>`;
    }
    const frame = !!box || !!rot || (cs.overflow !== "visible" && el.children.length > 0) || el === document.body;
    const inner = frame ? { left: r.left + parseFloat(cs.borderLeftWidth), top: r.top + parseFloat(cs.borderTopWidth) } : base;
    let kids = "";
    for (const n of el.childNodes) {
      if (n.nodeType === 1) kids += emit(n, inner);
      else if (n.nodeType === 3 && n.textContent.trim()) {
        const range = document.createRange(); range.selectNodeContents(n);
        const rr = range.getBoundingClientRect();
        if (rr.width < 0.5) continue;
        const lines = new Set([...range.getClientRects()].map((x) => Math.round(x.top))).size;
        if (lines > 1) {
          const txt = n.textContent, groups = [], rg = document.createRange(), re = /\S+/g; let m;
          while ((m = re.exec(txt))) {
            rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
            const b = rg.getBoundingClientRect(); if (b.width < 0.5) continue;
            let g = groups.find((x) => Math.abs(x.top - b.top) < 4);
            if (!g) { g = { top: b.top, h: b.height, left: b.left, right: b.right, words: [] }; groups.push(g); }
            g.words.push(m[0]); g.left = Math.min(g.left, b.left); g.right = Math.max(g.right, b.right);
          }
          const lh = parseFloat(cs.lineHeight);
          for (const g of groups) {
            const h = lh || g.h, top = g.top + (g.h - h) / 2;
            kids += `<div layer-name="text" style="position:absolute;left:${px(g.left - inner.left)};top:${px(top - inner.top)};width:${px(g.right - g.left + 3)};height:${px(h)};${textStyle(cs)}white-space:nowrap;">${esc(g.words.join(" "))}</div>`;
          }
          continue;
        }
        const t = collapse(n.textContent, cs.whiteSpace).trim();
        kids += `<div layer-name="text" style="position:absolute;left:${px(rr.left - inner.left)};top:${px(rr.top - inner.top)};width:${px(rr.width + (lines <= 1 ? 3 : 0))};height:${px(rr.height)};${textStyle(cs)}white-space:${lines <= 1 ? "nowrap" : "normal"};">${esc(t)}</div>`;
      }
    }
    if (!frame) return marker + kids;
    if (!box && !kids) return "";
    return marker + `<div layer-name="${name}" style="${pos}${box}">${kids}</div>`;
  }
  // Emit each top-level region separately so Paper gets small writes.
  const bodyCs = getComputedStyle(document.body);
  const rootBg = !isTransparent(bodyCs.backgroundColor) ? bodyCs.backgroundColor : getComputedStyle(document.documentElement).backgroundColor;
  const origin = { left: 0, top: 0 };
  const app = document.body;
  const regions = [];
  const walk = (el, depth) => {
    // split big containers one level down so each chunk stays small
    const html = emit(el, origin);
    if (html.length < 60000 || depth > 3 || !el.children.length) { if (html) regions.push(html); return; }
    const cs = getComputedStyle(el);
    const box = boxStyle(cs, el);
    const r = el.getBoundingClientRect();
    if (box) regions.push(`<div layer-name="${(el.className || el.tagName).toString().split(" ")[0]}" style="position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;${box.replace("overflow:hidden;", "")}"></div>`);
    for (const c of el.children) walk(c, depth + 1);
  };
  for (const c of app.children) walk(c, 0);
  return { regions: regions.map(norm), bg: norm(rootBg), height: H };
}

// Hoisting wrappers above rewrites child offsets with a regex; children of children keep
// their own offsets because they are relative to their own frames.

const paper = spawn(process.env.HOME + "/.paper/bin/paper", ["mcp"], { stdio: ["pipe", "pipe", "inherit"] });
let buf = "", id = 0; const waiters = new Map();
paper.stdout.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); if (!line.trim()) continue; const m = JSON.parse(line); if (m.id && waiters.has(m.id)) { waiters.get(m.id)(m); waiters.delete(m.id); } } });
const rpc = (method, params) => new Promise((res) => { const myId = ++id; waiters.set(myId, res); paper.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: myId, method, params }) + "\n"); });
const call = async (name, args) => { const r = await rpc("tools/call", { name, arguments: args }); const text = (r.result?.content ?? []).filter((x) => x.type === "text").map((x) => x.text).join("\n"); if (r.error || r.result?.isError) throw new Error(name + ": " + (r.error?.message || text).slice(0, 400)); return text; };
await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "caravan-writer", version: "1" } });
paper.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

const browser = await chromium.launch({ channel: "chrome" });
const results = [];
for (const j of jobs) {
  const page = await browser.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1, colorScheme: j.theme || "light" });
  await page.goto(j.url, { waitUntil: "networkidle" });
  await page.evaluate(() => { try { localStorage.clear(); } catch {} });
  await page.reload({ waitUntil: "networkidle" });
  if (j.js) await page.evaluate(j.js);
  await page.waitForTimeout(j.wait || 700);
  if (j.full) { const hh = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)); await page.setViewportSize({ width: j.w, height: hh }); await page.waitForTimeout(300); }
  await page.screenshot({ path: `public/shots/${j.shot || j.name.replace(/[^\w-]+/g, "_")}.png` });
  const { regions, bg, height } = await page.evaluate(flatten, PUBLIC);
  await page.close();
  if (j.replace) { try { await call("delete_nodes", { fileId: j.fileId, nodeIds: [j.replace] }); } catch (e) { console.log("delete failed", j.replace); } }
  const created = await call("create_artboard", { fileId: j.fileId, pageId: j.pageId, name: j.name, styles: { width: `${j.w}px`, height: `${Math.round(j.full ? height : j.h)}px`, backgroundColor: bg, display: "block", position: "relative", overflow: "hidden" } });
  const nodeId = [...created.matchAll(/"id":"([^"]+)","name"/g)].at(-1)?.[1]; if (!nodeId) throw new Error("no artboard id: " + created.slice(0, 300));
  let bytes = 0;
  for (const html of regions) { bytes += html.length; await call("write_html", { fileId: j.fileId, targetNodeId: nodeId, mode: "insert-children", html }); }
  if (j.left != null) await call("update_styles", { fileId: j.fileId, updates: [{ nodeIds: [nodeId], styles: { left: `${j.left}px`, top: `${j.top}px` } }] });
  await call("finish_working_on_nodes", { fileId: j.fileId, nodeIds: [nodeId] });
  results.push({ name: j.name, nodeId, w: j.w, h: Math.round(j.full ? height : j.h), left: j.left, top: j.top, row: j.row, regions: regions.length, kb: Math.round(bytes / 1024) });
  console.log(JSON.stringify(results.at(-1)));
}
await browser.close();
paper.kill();
writeFileSync("../last-run.json", JSON.stringify(results, null, 1));

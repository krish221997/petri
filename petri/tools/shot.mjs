// Quick review screenshots. Usage: node tools/shot.mjs <route> <w> <h> <theme> <out> [full]
import { chromium } from "playwright";
const [route, w, h, theme, out, full] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, colorScheme: theme });
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));
p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
await p.goto(route.startsWith("http") ? route : `http://localhost:5830${route}${route.includes("?") ? "&" : "?"}theme=${theme}`, { waitUntil: "networkidle" });
await p.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 30000 }).catch(() => {});
await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
await p.waitForTimeout(route.startsWith("http") ? 3500 : 400);
if (full === "full") { const hh = await p.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)); await p.setViewportSize({ width: +w, height: hh }); await p.waitForTimeout(300); }
await p.screenshot({ path: out });
if (errs.length) console.log("ERRORS:\n" + errs.slice(0, 5).join("\n"));
await b.close();

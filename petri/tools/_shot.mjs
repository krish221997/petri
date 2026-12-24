// Local QA helper: screenshots Petri pages as a signed-in browser and prints console errors.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const [, , out, w = "1440", ...paths] = process.argv;
const cookie = process.env.SIGNED === "0" ? "" : readFileSync(process.env.PETRI_COOKIE, "utf8").trim();
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: +w, height: 900 }, deviceScaleFactor: 1 });
if (process.env.SIGNED !== "0") await ctx.addCookies([{ name: "petri_uid", value: cookie, domain: "localhost", path: "/" }]);
for (const p of paths) {
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(m.type() + ": " + m.text().slice(0, 300)); });
  page.on("pageerror", (e) => errs.push("pageerror: " + String(e).slice(0, 400)));
  await page.goto((process.env.PETRI_BASE ?? "http://localhost:3000") + p, { waitUntil: "networkidle" }).catch((e) => errs.push("goto: " + e));
  await page.waitForTimeout(+(process.env.WAIT ?? 2500));
  const name = (p.replace(/[^a-z0-9]+/gi, "_") || "_root").replace(/^_+|_+$/g, "") || "root";
  await page.screenshot({ path: `${out}/${name}_${w}.png`, fullPage: process.env.FULL !== "0" });
  console.log(p, "→", `${name}_${w}.png`, errs.length ? "\n  " + errs.join("\n  ") : "(clean)");
  await page.close();
}
await b.close();

import { chromium } from "playwright";
const S = process.argv[2];
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));
p.on("response", (r) => { if (r.status() >= 400) errs.push(r.status() + " " + r.url()); });
const t0 = Date.now();
await p.goto("http://localhost:5830/v8/reading?url=linear.app&fresh");
for (const t of [6, 16, 30]) { await p.waitForTimeout(t * 1000 - (Date.now() - t0)); await p.screenshot({ path: `${S}/live-${t}.png` }); }
await p.waitForFunction(() => document.body.innerText.includes("Looks right"), null, { timeout: 120000 }).catch(() => errs.push("never finished"));
await p.waitForTimeout(1500);
await p.screenshot({ path: `${S}/live-done.png` });
console.log("secs", Math.round((Date.now() - t0) / 1000), errs.join("\n"));
await b.close();

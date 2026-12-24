import { chromium } from "playwright";
const routes = JSON.parse(process.argv[2]);
const b = await chromium.launch({ channel: "chrome" });
for (const [r, w, h] of routes) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto("http://localhost:5830" + r, { waitUntil: "networkidle" });
  await p.waitForTimeout(500);
  console.log(r, await p.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)));
  await p.close();
}
await b.close();

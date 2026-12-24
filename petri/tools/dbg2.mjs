import { chromium } from "playwright";
const [url] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(url, { waitUntil: "networkidle" });
await p.waitForTimeout(3000);
const r = await p.evaluate(() => {
  const el = [...document.querySelectorAll("h1,h2,p")].find((e) => /Sign in to continue|Connect your tools/.test(e.textContent));
  const out = [];
  let n = el;
  while (n && n !== document.documentElement) { const cs = getComputedStyle(n); const rc = n.getBoundingClientRect(); out.push(`${n.tagName}.${(n.className||"").toString().slice(0,60)} op=${cs.opacity} vis=${cs.visibility} disp=${cs.display} rect=${Math.round(rc.x)},${Math.round(rc.y)},${Math.round(rc.width)}x${Math.round(rc.height)}`); n = n.parentElement; }
  const top = document.elementFromPoint(720, 450);
  return out.join("\n") + "\nTOP: " + (top ? top.tagName + "." + top.className : "none");
});
console.log(r);
await b.close();

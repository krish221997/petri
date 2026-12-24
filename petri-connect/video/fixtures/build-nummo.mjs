// Builds fixtures/nummo.json (the board) and fixtures/nummo.assets.json (where its files are on this Mac)
// for Krish's real Nummo voice (Lyan, 1:47). Word times come from a local whisper run (work/words.json),
// re-spelled to match the script; every figure on screen is one the script says.
//   node fixtures/build-nummo.mjs
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");            // petri-connect
const UCE = path.resolve(ROOT, "..");                 // use-case-engine
const USER = process.env.PETRI_USER || process.argv[2]; // your Petri user id (data/make/<id>/)
if (!USER) throw new Error("Pass your Petri user id: node fixtures/build-nummo.mjs usr_…");
const make = JSON.parse(readFileSync(path.join(ROOT, `data/make/${USER}/ig-dd6nic8cr1t.json`), "utf8"));
const raw = JSON.parse(readFileSync(path.join(HERE, "../work/words.json"), "utf8"));
const SECS = 107.23;

// ---- words: whisper times, script spelling ----
const lines = make.script.beats.flatMap((b) => b.lines.map((l) => l.says));
const lineTimes = make.voice.times;
let words = [];
for (const w of raw) {
  if (/^numo/i.test(w.w)) words.push({ ...w, w: w.w.replace(/^numo/i, "Nummo") });
  else if (/^keyword$/i.test(w.w)) { const m = (w.s + w.e) / 2; words.push({ w: "key", s: w.s, e: m }, { w: "word", s: m, e: w.e }); }
  else words.push({ ...w });
}
// each script line ends where the script ends it ("is." not "is?", "a month." not "a month,")
lineTimes.forEach((t, i) => {
  const inLine = words.filter((w) => w.s >= t.start - 0.05 && w.s < t.end - 0.02);
  const last = inLine[inLine.length - 1];
  const end = lines[i].trim().slice(-1);
  if (last && /[.?!]/.test(end)) last.w = last.w.replace(/[.,?!;:]*$/, end);
  const first = inLine[0];
  if (first && /^[A-Z]/.test(lines[i].trim())) first.w = first.w[0].toUpperCase() + first.w.slice(1);
});
words = words.map((w) => ({ w: w.w, s: Math.round(w.s * 100) / 100, e: Math.round(w.e * 100) / 100 }));

// ---- frames: [start, scene, props, extra] (end = next start) ----
const NO_CAP = { captions: false };
const F = [
  // Hook
  [0.0, "clip", { src: "hook", from: 0, fit: "cover", audio: false, overlay: { kind: "headline", text: "Your paycheck isn't the problem." }, accent: "problem." }, { ...NO_CAP, beat: "hook", needs: "ai" }],
  [2.0, "headline", { lines: ["The lack of", "a plan is."], accent: "plan", tone: "stage" }, { ...NO_CAP, beat: "hook", enter: "zoom" }],
  // Setup: one set that builds (Alex, the payslip, the figure)
  [3.5, "stage", { who: "alex", strip: "Meet Alex", place: "home", pops: [
    { at: 0.12, kind: "text", text: "Meet Alex.", mood: "happy", action: "wave" },
    { say: "takes", kind: "prop", prop: "payslip", label: "Take-home pay", action: "stand" },
    { say: "$5,000", kind: "number", text: "$5,000", label: "Every month", mood: "proud" },
  ] }, { beat: "setup", enter: "slide" }],
  [7.15, "calendar", { from: 1, to: 30, label: "Every single month", who: "alex" }, { beat: "setup" }],
  [8.35, "counter", { label: "Left of Alex's pay", from: 5000, to: 0, endText: "Almost zero", say: "almost", tone: "bad", bar: true, barFrom: 1, barTo: 0.03, who: "alex" }, { beat: "setup" }],
  [10.8, "character", { who: "alex", mood: "shrug", label: "Sound familiar?", place: "plain" }, { beat: "setup", enter: "pop" }],
  [12.15, "headline", { lines: ["Six rules"], accent: "Six", kicker: "Here are" }, { ...NO_CAP, beat: "setup", enter: "zoom" }],
  [13.0, "list", { title: "To give that money a plan", items: ["Housing", "Essentials", "Fun money", "Emergency fund", "Saving", "Spending"], upTo: 0, tick: false }, { beat: "setup" }],
  // Rule 1
  [15.1, "rule", { n: 1, of: 6, title: "Watch your housing." }, { ...NO_CAP, beat: "proof", enter: "slide" }],
  [17.35, "ring", { title: "Rent, of take-home pay", center: "30–35%", items: [{ label: "Rent", value: 32.5, display: "30–35%", say: "rent" }, { label: "Everything else", value: 67.5, display: "The rest" }], highlight: 0 }, { beat: "proof" }],
  [20.4, "number", { value: "$1,500–$1,750", label: "For Alex", sub: "on rent, each month", tone: "stage", say: "$1,500" }, { beat: "proof", enter: "pop" }],
  [22.9, "character", { who: "alex", mood: "happy", action: "hold", holds: "key", place: "home" }, { beat: "proof" }],
  // Rule 2
  [24.2, "rule", { n: 2, of: 6, title: "Keep essentials around half." }, { ...NO_CAP, beat: "proof", enter: "slide" }],
  [26.95, "list", { title: "Essentials", items: ["Rent", "Food", "Transport", "Bills", "Insurance"] }, { beat: "proof" }],
  [29.9, "number", { value: "$2,500", label: "Essentials, together", sub: "About half of $5,000", say: "$2,500" }, { beat: "proof", enter: "pop" }],
  // Rule 3: one set that builds
  [32.2, "rule", { n: 3, of: 6, title: "Give yourself fun money." }, { ...NO_CAP, beat: "proof", enter: "slide" }],
  [34.2, "stage", { who: "alex", strip: "Fun money", step: [3, 6], place: "shop", pops: [
    { say: "completely", kind: "text", text: "Guilt-free.", tone: "stage", mood: "happy", holds: "coffee", action: "hold" },
    { say: "5%", kind: "number", text: "5–10%", label: "Of take-home pay" },
    { say: "$250", kind: "number", text: "$250–$500", label: "For Alex" },
    { at: 4.9, kind: "check", mood: "proud", holds: "wallet" },
  ] }, { beat: "proof" }],
  [40.35, "quote", { text: "The trick is deciding the amount before you spend it.", accent: "before" }, { ...NO_CAP, beat: "proof", enter: "zoom" }],
  // Rule 4
  [43.4, "rule", { n: 4, of: 6, title: "Build an emergency fund." }, { ...NO_CAP, beat: "proof", enter: "slide" }],
  [46.3, "headline", { lines: ["Three to six months", "of essential costs."], accent: "Three six" }, { ...NO_CAP, beat: "proof" }],
  [49.1, "bars", { title: "Alex's emergency fund", items: [{ label: "3 months", value: 7500, display: "$7,500", say: "$7,500" }, { label: "6 months", value: 15000, display: "$15,000", say: "$15,000" }], highlight: 1 }, { beat: "proof" }],
  [52.7, "character", { who: "alex", mood: "proud", action: "hold", holds: "jar", label: "Safe and easy to reach.", accent: "Safe", place: "home" }, { beat: "proof" }],
  [55.2, "character", { who: "alex", mood: "shocked", label: "Lost job. Surprise bill.", accent: "Surprise", place: "street" }, { beat: "proof", enter: "pop" }],
  [56.75, "notification", { app: "Bank", title: "Surprise bill", body: "Paid from your emergency fund", say: "crisis", tone: "good" }, { beat: "proof" }],
  // Rule 5
  [58.7, "rule", { n: 5, of: 6, title: "Save every month." }, { ...NO_CAP, beat: "proof", enter: "slide" }],
  [61.05, "ring", { title: "A strong goal", center: "20%", items: [{ label: "Saved", value: 20, display: "20%", say: "20%" }, { label: "The rest", value: 80, display: "80%" }], highlight: 0 }, { beat: "proof" }],
  [62.95, "number", { value: "$1,000", label: "Alex saves", sub: "every month", tone: "stage", say: "$1,000" }, { beat: "proof", enter: "pop" }],
  [65.35, "character", { who: "alex", mood: "thinking", label: "Can't do that yet?", place: "desk" }, { beat: "proof" }],
  [66.55, "bars", { title: "Start small", items: [{ label: "Start at", value: 5, display: "5%", say: "5%" }, { label: "Then", value: 10, display: "10%", say: "10%" }, { label: "Then more", value: 20, display: "More", say: "more" }], highlight: 2 }, { beat: "proof" }],
  [69.95, "headline", { lines: ["The habit matters", "more than the number."], accent: "habit" }, { ...NO_CAP, beat: "proof", enter: "zoom" }],
  // Rule 6: a set that carries across the cut
  [72.95, "rule", { n: 6, of: 6, title: "Know your monthly spending." }, { ...NO_CAP, beat: "proof", enter: "slide" }],
  [76.1, "stage", { who: "alex", strip: "Know your spending", step: [6, 6], place: "desk", pops: [
    { say: "$4,000", kind: "number", text: "$4,000", label: "Say Alex spends", mood: "worried" },
    { say: "$3,000", kind: "number", text: "$3,000", label: "Getting that to", mood: "happy" },
  ] }, { beat: "proof" }],
  [80.55, "stage", { who: "alex", strip: "Know your spending", step: [6, 6], place: "desk", pops: [
    { say: "$1,000", kind: "number", text: "$1,000", label: "Freed up, every month", mood: "proud" },
    { say: "month", kind: "check" },
  ] }, { beat: "proof" }],
  // Payoff
  [82.75, "split", { left: { label: "The key word", value: "Spending", tone: "stage", say: "spending" }, right: { label: "Not", value: "Income", say: "income" }, strike: 1 }, { beat: "payoff" }],
  [85.2, "headline", { lines: ["Every dollar you", "don't need to spend"], accent: "don't" }, { ...NO_CAP, beat: "payoff" }],
  [86.45, "character", { who: "alex", mood: "happy", action: "walk-in", label: "Freedom, closer.", accent: "Freedom,", place: "street" }, { beat: "payoff" }],
  [88.25, "headline", { lines: ["Starting points,", "not laws."], accent: "not laws." }, { ...NO_CAP, beat: "payoff", enter: "zoom" }],
  [90.55, "character", { who: "alex", mood: "happy", action: "point", label: "Adjust them to your life.", accent: "your", place: "home" }, { beat: "payoff" }],
  [92.2, "screen", { screen: 1, frame: "card", focus: "whole" }, { beat: "payoff", enter: "slide" }],
  [93.75, "headline", { lines: ["Nummo"], kicker: "An iPhone budgeting app", tone: "stage" }, { ...NO_CAP, beat: "payoff", enter: "zoom" }],
  [96.45, "screen", { screen: 0, focus: "bottom", callout: "Bills, set aside", say: "bills" }, { beat: "payoff" }],
  [99.0, "screen", { screen: 0, focus: "top", callout: "Today's number", say: "today's" }, { beat: "payoff" }],
  // Ask
  [101.7, "list", { title: "Which rule are you following?", items: ["Watch your housing", "Essentials around half", "Fun money, guilt-free", "Emergency fund", "Save every month", "Know your spending"] }, { beat: "ask" }],
  [103.85, "end", { line: "Which one is hardest for you?", accent: "hardest", screen: 0, app: "Nummo", cta: "Tell me in the comments" }, { ...NO_CAP, beat: "ask" }],
];
const frames = F.map(([start, scene, props, extra], i) => ({
  i, start, end: i + 1 < F.length ? F[i + 1][0] : SECS, beat: extra.beat, scene, props,
  captions: extra.captions ?? true, enter: extra.enter ?? "cut", theirs: null, needs: extra.needs ?? null,
}));

const board = {
  v: 1, at: new Date().toISOString(), route: "remotion", fps: 30, w: 1080, h: 1920, secs: SECS,
  theirs: { moments: null, avgShot: null },
  look: {
    bg: "#0B0B0D", surface: "#FDFBF1", ink: "#14152B", inkOnBg: "#FFFFFF", muted: "#8E8C99",
    accent: "#BAB2FF", accentInk: "#14152B", action: "#4B55E6", good: "#13865A", bad: "#C93C33", warn: "#B4561C",
    fonts: { display: "Geist", body: "Geist", numbers: "Geist", mono: "Geist Mono" }, radius: 30, mode: "dark",
  },
  cast: [{ id: "alex", name: "Alex", skin: "#C98E68", hair: "#6B4A33", hairStyle: "curly", top: "#BAB2FF", bottom: "#6F78C9", extra: "none" }],
  audio: { voice: { key: "voice", source: "elevenlabs" }, music: { key: "music", gain: 0.16 }, sfx: true },
  words,
  captions: { style: "pill", place: "low" },
  frames,
};

const F_DIR = path.join(UCE, "make-test/public/fonts");
const assets = {
  voice: path.join(ROOT, `data/media/${USER}/ig-dd6nic8cr1t-1798042485085.mp3`),
  music: path.join(UCE, "make-test/public/audio/bed_C_ext.wav"),
  // two app screens of your own: NUMMO_SCREENS="a.png,b.jpg"
  screens: (process.env.NUMMO_SCREENS ?? "").split(",").filter(Boolean),
  fonts: [
    { family: "Geist", weight: "300", style: "normal", file: path.join(F_DIR, "Geist_300Light.ttf") },
    { family: "Geist", weight: "400", style: "normal", file: path.join(F_DIR, "Geist_400Regular.ttf") },
    { family: "Geist", weight: "500", style: "normal", file: path.join(F_DIR, "Geist_500Medium.ttf") },
    { family: "Geist", weight: "600", style: "normal", file: path.join(F_DIR, "Geist_600SemiBold.ttf") },
    { family: "Geist Mono", weight: "400", style: "normal", file: path.join(F_DIR, "GeistMono_400Regular.ttf") },
    { family: "Geist Mono", weight: "500", style: "normal", file: path.join(F_DIR, "GeistMono_500Medium.ttf") },
  ],
  clips: { hook: path.join(ROOT, `data/media/${USER}/cache/625f4d372be1ef3c.mp4`) },
};

writeFileSync(path.join(HERE, "nummo.json"), JSON.stringify(board, null, 1));
writeFileSync(path.join(HERE, "nummo.assets.json"), JSON.stringify(assets, null, 1));
const used = new Set(frames.map((f) => f.scene));
console.log(`${frames.length} frames, ${words.length} words, avg ${(SECS / frames.length).toFixed(2)} s; scenes used ${used.size}: ${[...used].join(", ")}`);
const long = frames.filter((f) => f.end - f.start > 3.2).map((f) => `${f.i}:${(f.end - f.start).toFixed(2)}`);
if (long.length) console.log("long frames:", long.join(" "));

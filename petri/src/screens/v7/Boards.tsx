import type { ReactNode } from "react";
import { F, FORMAT_NAME, k } from "../../components/shell";
import { LOGO } from "../../components/kit";

const INK = "#0B0C0A";
const MUTE = "#57564F";
const LINE = "#E6E4DE";
const FOREST = "#447D5D";

function Board({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white px-16 py-14" style={{ color: INK, width: 1440 }}>
      <div className="label text-[12px] text-[#8F8B80]">Whiteboard · Petri final cut · 22 Dec</div>
      <h1 className="mt-3 text-[44px] font-semibold leading-[50px] tracking-[-0.035em]">{title}</h1>
      <p className="mt-3 max-w-[900px] text-[18px] leading-[28px]" style={{ color: MUTE }}>{sub}</p>
      <div className="mt-10">{children}</div>
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <div className="label text-[12px] text-[#8F8B80]">{children}</div>;
}

/** The three rules of the plate, drawn. */
function RulesPicture() {
  const R = 170, c = 190;
  const polar = (deg: number, r: number) => [c + r * Math.cos((deg * Math.PI) / 180), c + r * Math.sin((deg * Math.PI) / 180)];
  const dots: [number, number, number][] = [[200, 40, 26], [225, 120, 12], [250, 90, 16], [290, 60, 34], [315, 130, 18], [340, 95, 22], [20, 70, 16], [60, 140, 10], [120, 110, 14], [160, 60, 12]];
  return (
    <svg width={380} height={380} className="shrink-0">
      <circle cx={c} cy={c} r={R + 8} fill="#EEECE5" />
      <circle cx={c} cy={c} r={R} fill="#FAFAF7" stroke="#D6D3CA" />
      {[45, 90, 135].map((r) => <circle key={r} cx={c} cy={c} r={r} fill="none" stroke="#D6D3CA" strokeDasharray="3 5" />)}
      <line x1={c - R} y1={c} x2={c + R} y2={c} stroke="#D6D3CA" />
      <line x1={c} y1={c - R} x2={c} y2={c + R} stroke="#D6D3CA" />
      {dots.map(([a, r, s], i) => { const [x, y] = polar(a, r); return <circle key={i} cx={x} cy={y} r={s / 2} fill={i === 0 ? FOREST : "#BDB6A5"} />; })}
      <text x={c + 6} y={c - 6} fontFamily="DM Mono" fontSize="11" fill={MUTE}>THIS WEEK</text>
      <text x={c + R - 76} y={c - 6} fontFamily="DM Mono" fontSize="11" fill={MUTE}>90 DAYS</text>
    </svg>
  );
}

const FLOW: [string, string][] = [
  ["Land", "The plate grows over 90 days in 6 seconds. Every photo is a real reel."],
  ["Poke one", "It plays right there, with views and how far past usual it went."],
  ["Paste your site", "Petri reads your pages and learns what you sell."],
  ["First look", "Your kind of video is almost empty. That is the opening."],
  ["Connect with One", "One screen, every tool Petri needs, your access levels."],
  ["Microscope", "One reel, beat by beat: why it worked, with timestamps."],
  ["Make yours", "Their beats, your words, the exact prompt for every shot."],
  ["Creators", "The people who made them, with public contacts. Ask for a video."],
  ["Results", "Your reel lands on the plate next to theirs."],
];

export function WhatChanged() {
  return (
    <Board title="The plate: one picture of what’s going viral in your space" sub="Round 6 was a set of cards, dots and lines with no single idea. This cut has one world, a lab bench, and one object you can read at a glance: a petri dish where every colony is a real reel.">
      <div className="flex gap-16">
        <RulesPicture />
        <div className="flex flex-1 flex-col gap-7 pt-4">
          <Label>How to read it: three rules</Label>
          {[["The quarter", "is the kind of video. Four kinds, named on tape outside the rim."], ["The distance from the middle", "is age. The middle is this week, the rim is 90 days ago."], ["The size", "is views. Small specks are ordinary reels; the photos are the breakouts."]].map(([a, b], i) => (
            <div key={a} className="flex items-baseline gap-5">
              <span className="tnum font-mono text-[14px]" style={{ color: FOREST }}>0{i + 1}</span>
              <div className="text-[26px] leading-[34px] tracking-[-0.02em]"><span className="font-semibold">{a}</span> <span style={{ color: MUTE }}>{b}</span></div>
            </div>
          ))}
          <div className="mt-2 rounded-[14px] px-5 py-4 text-[16px] leading-[25px]" style={{ background: "#F4F3EF" }}>
            Taken from Composio’s UGC hooks page: one strong world, real videos that play in place, one thing to do. Not copied: their sea and hooks become our bench and dish, their “catch” becomes our microscope.
          </div>
        </div>
      </div>

      <div className="mt-14"><Label>The flow, start to finish</Label></div>
      <div className="mt-5 grid grid-cols-9 gap-3">
        {FLOW.map(([a, b], i) => (
          <div key={a} className="relative flex flex-col rounded-[14px] p-4" style={{ background: i === 0 ? INK : "#F4F3EF", color: i === 0 ? "#F7F7F2" : INK }}>
            <span className="tnum font-mono text-[12px] opacity-60">{i + 1}</span>
            <div className="mt-2 text-[16px] font-semibold leading-[21px]">{a}</div>
            <div className="mt-2 text-[13px] leading-[19px] opacity-75">{b}</div>
            {i < FLOW.length - 1 && <span className="absolute -right-[11px] top-1/2 z-10 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[12px]" style={{ color: MUTE, boxShadow: `0 0 0 1px ${LINE}` }}>→</span>}
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-3 gap-6 text-[15px] leading-[23px]">
        {[["Sections", "What’s viral, Creators, Make yours, Results. Every page has breadcrumbs."], ["Logo", "Only the black and white One ring. Green is for the main button only."], ["Copy", "Plain words, sentence case, no made-up emails, no number caps."]].map(([a, b]) => (
          <div key={a} className="border-t pt-3" style={{ borderColor: LINE }}><span className="font-semibold">{a}.</span> <span style={{ color: MUTE }}>{b}</span></div>
        ))}
      </div>
    </Board>
  );
}

export const APPS: { key: string; name: string; does: string; where: string; need: boolean }[] = [
  { key: "firecrawl", name: "Firecrawl", does: "Reads your whole site from its sitemap", where: "Reading your site", need: true },
  { key: "apify", name: "Apify", does: "Instagram, TikTok and LinkedIn reels, profiles and public bio emails", where: "The plate, Creators", need: true },
  { key: "x", name: "X", does: "Posts that went viral on X", where: "The plate", need: true },
  { key: "youtube", name: "YouTube Data", does: "Shorts, views, channel stats", where: "The plate, Creators", need: true },
  { key: "hunter", name: "Hunter", does: "A creator’s work email from their site", where: "Creators", need: true },
  { key: "gmail", name: "Gmail", does: "Saves outreach as drafts, sees replies. Never sends.", where: "Creators, Results", need: true },
  { key: "higgsfield", name: "Higgsfield", does: "Makes the AI shots from the prompts", where: "Make yours", need: true },
  { key: "elevenlabs", name: "ElevenLabs", does: "The voice, in your cloned voice", where: "Make yours", need: true },
  { key: "dub", name: "Dub", does: "The setup link: clicks and sign-ups per reel", where: "Results", need: true },
  { key: "posthog", name: "PostHog", does: "Who signed up and connected an app", where: "Results", need: false },
  { key: "apollo", name: "Apollo", does: "More ways to reach a creator", where: "Creators", need: false },
  { key: "heygen", name: "HeyGen", does: "An avatar version of the talking head", where: "Make yours", need: false },
  { key: "fal", name: "fal", does: "Other video models", where: "Make yours", need: false },
];

export function Integrations() {
  return (
    <Board title="Every tool Petri asks for, on one Connect screen" sub="13 apps. Nine are needed, four can be skipped. They are all asked at once on the real One Connect page for the Petri app, and each gets its own access level.">
      <div className="grid grid-cols-[1fr_1fr] gap-x-12">
        {[true, false].map((need) => (
          <div key={String(need)} className={need ? "" : "flex flex-col"}>
            <Label>{need ? "Needed · 9" : "Optional · 4"}</Label>
            <div className="mt-3">
              {APPS.filter((a) => a.need === need).map((a) => (
                <div key={a.key} className="grid grid-cols-[36px_150px_minmax(0,1fr)_150px] items-center gap-4 border-b py-3.5" style={{ borderColor: LINE }}>
                  <span className="flex h-9 w-9 items-center justify-center rounded-[10px]" style={{ boxShadow: `0 0 0 1px ${LINE}` }}><img src={LOGO[a.key]} alt="" className="h-5 w-5 object-contain" /></span>
                  <span className="text-[16px] font-semibold">{a.name}</span>
                  <span className="text-[15px] leading-[21px]" style={{ color: MUTE }}>{a.does}</span>
                  <span className="text-right text-[13px]" style={{ color: MUTE }}>{a.where}</span>
                </div>
              ))}
            </div>
            {!need && (
              <div className="mt-8 rounded-[14px] p-5 text-[15px] leading-[24px]" style={{ background: "#F4F3EF" }}>
                <div className="font-semibold">Wired for real on this Mac</div>
                <div className="mt-1" style={{ color: MUTE }}>“Connect with One” goes to a small Petri server on localhost:3000, which sends you to One’s own Connect page for Petri, then back to What’s viral. The app’s keys live in a file on that server only, never in the page.</div>
                <div className="mt-3 font-mono text-[13px]">Petri  →  /api/one/authorize  →  One Connect  →  /api/one/callback  →  What’s viral</div>
              </div>
            )}
          </div>
        ))}
      </div>
    </Board>
  );
}

export function Numbers() {
  const s = F.space;
  const fm = [...F.formats].sort((a, b) => b.views - a.views);
  const creators = Object.keys(F.creators).length;
  return (
    <Board title="Where every number comes from" sub="Petri only shows a reel if it beat its own creator. Everything on the plate is real and dated; anything that depends on you posting is example data until you do.">
      <div className="grid grid-cols-3 gap-10">
        <div>
          <Label>The window</Label>
          <div className="mt-3 text-[30px] font-semibold leading-[36px] tracking-[-0.02em]">Last {s.window} days</div>
          <div className="mt-1 text-[16px]" style={{ color: MUTE }}>23 Sep to 22 Dec 2026. 90 by default, 180 at most.</div>
          <div className="mt-6"><Label>The rule</Label></div>
          <div className="mt-3 text-[30px] font-semibold leading-[36px] tracking-[-0.02em]">5× its usual</div>
          <div className="mt-1 text-[16px] leading-[24px]" style={{ color: MUTE }}>Usual is the middle view count of the creator’s recent reels. {s.checked} reels checked, {F.videos.length} passed.</div>
        </div>
        <div>
          <Label>The four kinds</Label>
          <div className="mt-3">
            {fm.map((f) => (
              <div key={f.id} className="flex items-baseline gap-3 border-b py-3" style={{ borderColor: LINE }}>
                <span className="flex-1 text-[16px]">{FORMAT_NAME[f.id]}</span>
                <span className="tnum text-[14px]" style={{ color: MUTE }}>{f.n} reels</span>
                <span className="tnum w-16 text-right text-[16px] font-semibold">{k(f.views)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 text-[14px] leading-[21px]" style={{ color: MUTE }}>{creators} creators profiled for free through public data. Emails only from public bios, never guessed.</div>
        </div>
        <div>
          <Label>Real vs example</Label>
          <div className="mt-3 flex flex-col gap-2 text-[15px] leading-[22px]">
            {[["Real", "Reels, views, post dates, creators, followers, public emails, the 1,706 pages on withone.ai, Higgsfield prices (91 credits)"], ["Example", "Results: 412K views, 214 sign-ups, 131 connected an app; creator replies; your reel; the brand kit files"], ["Watch", "Pedram posts several reels a day, so some of his recent reels are under a day old. His usual looks low and 114× is too high. Three YouTube creators have no recent-reel data yet."]].map(([a, b]) => (
              <div key={a} className="rounded-[12px] p-4" style={{ background: a === "Real" ? "#EEF4F0" : "#F4F3EF" }}>
                <div className="font-semibold" style={{ color: a === "Real" ? FOREST : INK }}>{a}</div>
                <div className="mt-1" style={{ color: MUTE }}>{b}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Board>
  );
}

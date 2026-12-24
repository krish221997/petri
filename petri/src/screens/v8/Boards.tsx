import type { ReactNode } from "react";
import { F, k } from "../../components/shell";
import { LOGO } from "../../components/kit";
import { APPS } from "../v7/Boards";

const INK = "#0B0C0A";
const MUTE = "#57564F";
const LINE = "#E6E4DE";
const FOREST = "#447D5D";

function Board({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white px-16 py-14" style={{ color: INK, width: 1440 }}>
      <div className="label text-[12px] text-[#8F8B80]">Whiteboard · Petri, the feed · 22 Dec</div>
      <h1 className="mt-3 text-[44px] font-semibold leading-[50px] tracking-[-0.035em]">{title}</h1>
      <p className="mt-3 max-w-[960px] text-[18px] leading-[28px]" style={{ color: MUTE }}>{sub}</p>
      <div className="mt-10">{children}</div>
    </div>
  );
}

const Label = ({ children }: { children: ReactNode }) => <div className="label text-[12px] text-[#8F8B80]">{children}</div>;

const FLOW: [string, string, string][] = [
  ["Land", "A phone plays the reels that blew up in AI agents. A card beside it says why each one worked, from its own numbers.", "Instagram Reels"],
  ["Paste your site", "Petri maps every page and reads the six that matter, live, with boxes on what each page says.", "a browser"],
  ["First look", "21 reels went viral. Only 3 are about what you sell. That gap is the opening.", "Reels"],
  ["Connect with One", "One screen asks for every tool Petri needs, each with its own access level.", "One Connect"],
  ["The feed", "One reel at a time. Up and down to move. Why it worked sits on the right.", "TikTok on desktop"],
  ["Second by second", "Chapters on the progress bar: claim, promise, steps, the trick, the ask. Press one to jump.", "YouTube chapters"],
  ["Make yours", "Their five beats, your words. A timeline with their timing, your shots, your voice.", "CapCut"],
  ["Creators", "The people behind the breakouts. Their usual reels next to the one that took off. Ask for a video.", "Instagram profiles"],
  ["Results", "Your reel, its plays each day, and how many people went from a play to a connected app.", "Instagram Insights"],
];

export function TheFeed() {
  return (
    <Board title="The feed: Petri looks like the apps people already scroll" sub="The plate asked people to learn a new picture. This version uses screens everyone already knows, so the value lands in the first second: a reel plays, and next to it, the reason it went viral.">
      <div className="grid grid-cols-[1fr_380px] gap-14">
        <div>
          <Label>The flow</Label>
          <div className="mt-3">
            {FLOW.map(([step, what, like], i) => (
              <div key={step} className="grid grid-cols-[36px_190px_minmax(0,1fr)_170px] items-baseline gap-4 border-b py-3.5" style={{ borderColor: LINE }}>
                <span className="tnum font-mono text-[13px]" style={{ color: MUTE }}>{String(i + 1).padStart(2, "0")}</span>
                <span className="text-[17px] font-semibold">{step}</span>
                <span className="text-[15px] leading-[22px]" style={{ color: MUTE }}>{what}</span>
                <span className="text-right text-[13px]" style={{ color: i === 3 ? FOREST : MUTE }}>Looks like {like}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <Label>Rules this round keeps</Label>
          {[
            ["Value before sign-in", "The landing and the site scan work with no account. Sign-in comes after people have seen their own space."],
            ["Every reason comes from a number", "“It asks for one word” only shows when the caption asks for one. Shares and comments are compared with the middle reel in the space."],
            ["The scan is real", "Every page you see read is a real Firecrawl call through One, with a real screenshot and boxes where the words sit on the page."],
            ["Nothing is sent for you", "Outreach is saved to your Gmail drafts. You press send."],
          ].map(([a, b]) => (
            <div key={a} className="rounded-[14px] p-5" style={{ background: "#F4F3EF" }}>
              <div className="text-[16px] font-semibold">{a}</div>
              <div className="mt-1 text-[14px] leading-[21px]" style={{ color: MUTE }}>{b}</div>
            </div>
          ))}
        </div>
      </div>
    </Board>
  );
}

const PIPE: [string, string, string][] = [
  ["Map", "Firecrawl map with the sitemap", "1 credit"],
  ["Group", "Pages by their first folder. Docs, legal and app pages are skipped.", "free"],
  ["Pick 6", "Home, product, pricing, use cases, features, about, customers", "free"],
  ["Read the home page", "Screenshot, boxes on the page, and what it sells, to whom, and the words to search", "5 credits"],
  ["Read 5 more", "Screenshot and boxes, two at a time", "1 credit each"],
];

export function TheScan() {
  return (
    <Board title="Reading a site, for real" sub="Paste a site and Petri’s small server calls Firecrawl through your One connection. Nothing on the reading screen is drawn by hand: the screenshot, the boxes and the page counts all come back from these calls.">
      <div className="flex items-stretch gap-3">
        {PIPE.map(([a, b, c], i) => (
          <div key={a} className="flex flex-1 items-center gap-3">
            <div className="flex h-full flex-1 flex-col rounded-[14px] p-4" style={{ boxShadow: `0 0 0 1px ${LINE}` }}>
              <div className="flex items-center gap-2">
                {i !== 1 && i !== 2 ? <img src={LOGO.firecrawl} alt="" className="h-4 w-4" /> : <span className="h-4 w-4 rounded-full" style={{ background: "#EEECE5" }} />}
                <span className="text-[16px] font-semibold">{a}</span>
              </div>
              <div className="mt-2 flex-1 text-[14px] leading-[20px]" style={{ color: MUTE }}>{b}</div>
              <div className="tnum mt-3 font-mono text-[12px]" style={{ color: i === 3 ? FOREST : MUTE }}>{c}</div>
            </div>
            {i < PIPE.length - 1 && <span className="text-[20px]" style={{ color: "#BDB6A5" }}>→</span>}
          </div>
        ))}
      </div>
      <div className="mt-10 grid grid-cols-2 gap-10">
        <div>
          <Label>Two real runs today</Label>
          <div className="mt-3">
            {[["withone.ai", "3,666", "6 of 6", "about 25s", "Your agents. Your apps. Your connection."], ["linear.app", "2,922", "5 of 6", "46s", "Where your teams plan, build, and review software"]].map(([site, found, read, secs, h1]) => (
              <div key={site} className="border-b py-4" style={{ borderColor: LINE }}>
                <div className="flex items-baseline gap-4">
                  <span className="font-mono text-[15px] font-medium">{site}</span>
                  <span className="tnum text-[14px]" style={{ color: MUTE }}>{found} pages found · read {read} · {secs}</span>
                </div>
                <div className="mt-1.5 text-[15px]">What it sells, in its own words: <span className="font-semibold">“{h1}”</span></div>
              </div>
            ))}
          </div>
          <div className="mt-4 text-[14px] leading-[21px]" style={{ color: MUTE }}>About 11 Firecrawl credits a site. Saved on the server after the first run, so opening it again is free and instant.</div>
        </div>
        <div className="flex flex-col gap-4">
          <Label>What we learned building it</Label>
          {[
            ["Firecrawl allows 12 calls a minute on this plan", "linear.app’s sixth page hit the limit. Petri now waits and tries once more; if it still fails, the page shows as skipped, not read."],
            ["The site’s own headline beats an AI summary", "“What you sell” is the page’s real headline, read from where it sits on screen. The AI read is used for who it’s for, rivals and search words."],
            ["Some pages draw late", "Pages that animate in can come back blank. Petri waits 2.5s before the screenshot."],
            ["Only on the global One key", "The Firecrawl connection lives on the global key, so the server runs the CLI from the home folder."],
          ].map(([a, b]) => (
            <div key={a} className="rounded-[14px] p-4" style={{ background: "#F4F3EF" }}>
              <div className="text-[15px] font-semibold">{a}</div>
              <div className="mt-1 text-[14px] leading-[21px]" style={{ color: MUTE }}>{b}</div>
            </div>
          ))}
        </div>
      </div>
    </Board>
  );
}

export function RealAndNext() {
  const s = F.space;
  return (
    <Board title="What is real today, and what we build next" sub="This round is the clickable product with the site scan running for real. Next round wires every other screen to its app, one Connect screen for all of them.">
      <div className="grid grid-cols-[1fr_1fr] gap-12">
        <div>
          <Label>Real now</Label>
          <div className="mt-3 flex flex-col gap-2 text-[15px] leading-[22px]">
            {[
              ["The site scan", "Live Firecrawl calls through One: map, screenshots, boxes, what you sell, who it’s for, search words"],
              ["The reels", `${F.videos.length} breakouts from ${s.checked} checked, ${k(F.videos.reduce((a, v) => a + v.views, 0))} views, dated 23 Sep to 22 Dec`],
              ["Why each went viral", "Built only from each reel’s own caption, length, shares, comments and views a day"],
              ["Creators", `${Object.keys(F.creators).length} profiles, last reels, public bio emails only`],
              ["Connect with One", "The button goes to One’s real Connect page for the Petri app"],
            ].map(([a, b]) => (
              <div key={a} className="rounded-[12px] p-4" style={{ background: "#EEF4F0" }}>
                <div className="font-semibold" style={{ color: FOREST }}>{a}</div>
                <div className="mt-0.5" style={{ color: MUTE }}>{b}</div>
              </div>
            ))}
          </div>
          <div className="mt-6"><Label>Example until you post</Label></div>
          <div className="mt-3 rounded-[12px] p-4 text-[15px] leading-[22px]" style={{ background: "#F4F3EF", color: MUTE }}>Results (412K plays, 131 connected an app), the creator replies, the storyboard frames and the brand kit files.</div>
        </div>
        <div>
          <Label>Next round, screen by screen</Label>
          <div className="mt-3">
            {APPS.filter((a) => a.key !== "firecrawl").map((a) => (
              <div key={a.key} className="grid grid-cols-[34px_130px_minmax(0,1fr)_140px] items-center gap-3 border-b py-3" style={{ borderColor: LINE }}>
                <span className="flex h-8 w-8 items-center justify-center rounded-[9px]" style={{ boxShadow: `0 0 0 1px ${LINE}` }}><img src={LOGO[a.key]} alt="" className="h-[18px] w-[18px] object-contain" /></span>
                <span className="text-[15px] font-semibold">{a.name}{!a.need && <span className="block text-[12px] font-normal" style={{ color: MUTE }}>Optional</span>}</span>
                <span className="text-[14px] leading-[20px]" style={{ color: MUTE }}>{a.does}</span>
                <span className="text-right text-[13px]" style={{ color: MUTE }}>{a.where.replace("The plate", "The feed")}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Board>
  );
}

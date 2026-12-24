import type { ReactNode } from "react";
import { AppLogo, F, HERO, Ring, V, k } from "../../components/shell";

/* Whiteboards for round 6: explanation only. Always light, 1600 wide. */
function Board({ n, title, sub, children }: { n: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <div className="bg-white px-16 py-14 text-[#0B0C0A]" style={{ width: 1600 }}>
      <div className="flex items-center gap-3">
        <Ring size={24} white={false} />
        <span className="font-mono text-12 uppercase tracking-[0.05em] text-[#8F8B80]">Petri · round 6 · whiteboard {n}</span>
      </div>
      <h1 className="mt-5 max-w-[1300px] text-[52px] font-bold leading-[1.04] tracking-[-0.04em]">{title}</h1>
      {sub && <p className="mt-4 max-w-[1150px] text-[20px] leading-[30px] text-[#57564F]">{sub}</p>}
      <div className="mt-10">{children}</div>
    </div>
  );
}
const Lab = ({ children }: { children: ReactNode }) => <div className="font-mono text-12 uppercase tracking-[0.05em] text-[#8F8B80]">{children}</div>;

function Table({ cols, rows, widths }: { cols: string[]; rows: ReactNode[][]; widths: string }) {
  return (
    <div className="overflow-hidden rounded-[14px] border border-[#E6E4DE]">
      <div className="grid gap-5 bg-[#F7F7F2] px-5 py-3 text-[14px] font-semibold text-[#57564F]" style={{ gridTemplateColumns: widths }}>{cols.map((c) => <span key={c}>{c}</span>)}</div>
      {rows.map((r, i) => (
        <div key={i} className="grid gap-5 border-t border-[#E6E4DE] px-5 py-3.5 text-[16px] leading-[24px]" style={{ gridTemplateColumns: widths }}>{r.map((c, j) => <div key={j}>{c}</div>)}</div>
      ))}
    </div>
  );
}

export function B1() {
  const rows: [string, string, string][] = [
    ["Board 1: the dots meant nothing", "A real chart. Across: the day it was posted, last 90 days. Up: views ÷ the creator's usual. Every dot is a real reel; the dashed line is 5×.", "Landing"],
    ["Board 2: read the whole site", "Firecrawl Map finds all 1,706 pages on withone.ai, then Scrape reads the 87 that say what you sell. The 1,185 action docs are skipped.", "Reading your site"],
    ["Board 3: first look felt flat", "A dark reveal: every reel on the chart, the three that used One's idea lit up, one pick to copy first, one Continue with One.", "First look"],
    ["The green logo", "The Ink ring everywhere, from core-ui's own logo-light.svg and logo-dark.svg. Petri's app icon is the white ring on a black tile.", "All"],
    ["Connect must be exact", "Not redrawn. These boards are screenshots of core-ui's real Connect components (one-development, cb0ebc03) running with Petri's config.", "Connect 1 to 5"],
    ["Ask for every app up front", "One consent screen lists all 13 apps on the first visit, the way Connect does. 9 are needed, 4 are optional.", "Connect 4"],
    ["Board 11: “how it spread” was wrong", "Gone. Now “Same idea, three separate reels”, each with its own date and its views to date. Plus 5 reasons, each tied to a second of the transcript.", "Breakdown"],
    ["“Book Luke for one”", "The button is now “Ask Pedram for a video”, so “one” no longer reads like the product.", "Breakdown"],
    ["Board 17: creators", "Views brought, × usual, usually gets, a bar strip of their recent reels. Public emails from their bio, or Find email with Hunter. A reel opens and plays in place.", "Creators"],
    ["Boards 10 to 23 were loose", "4 sections, each with breadcrumbs and sub-tabs. The caret goes back to the section's first page.", "All"],
    ["Old reels", "Last 90 days by default, 180 at most. The oldest reel shown is from 30 Sep.", "How Petri picks"],
    ["Prompting Higgsfield and ElevenLabs", "Exact prompts per shot, each tagged with where it came from. Real credit quotes from Higgsfield: 91 credits for 3 shots.", "Shots and voice"],
    ["Brand upload", "Optional brand kit: a design .md, a skill, CSS or Tailwind, logos and fonts. Shows where each one is used.", "Brand kit"],
  ];
  return (
    <Board n="1" title="What changed in round 6" sub="Every note from your last message, what I did about it, and where to look.">
      <Table cols={["Your note", "What I did", "Board"]} widths="300px minmax(0,1fr) 170px" rows={rows.map(([a, b, c]) => [<span className="font-semibold">{a}</span>, b, <span className="text-[#57564F]">{c}</span>])} />
    </Board>
  );
}

const CON: [string, string, string, string, string][] = [
  ["firecrawl", "Firecrawl", "Needed", "Map, Scrape, Crawl, crawl status", "Read the whole site"],
  ["apify", "Apify", "Needed", "Run actor, run status, dataset items", "Instagram, TikTok and LinkedIn search"],
  ["x", "X", "Needed", "Recent search, users, a user's posts", "Videos on X (recent search covers 7 days)"],
  ["youtube", "YouTube", "Needed", "Search, videos, channels, playlist items", "Shorts and the creator's usual"],
  ["hunter", "Hunter", "Needed", "Domain search, email finder, verifier", "Find emails a creator didn't publish"],
  ["gmail", "Gmail", "Needed", "Create a draft, nothing else", "Outreach saved as drafts"],
  ["higgsfield", "Higgsfield", "Needed", "Read & write", "Shots with Seedance 2.5, cost quotes"],
  ["elevenlabs", "ElevenLabs", "Needed", "Text to speech, list voices", "The voice"],
  ["dub", "Dub", "Needed", "Create link, analytics, retrieve link", "One link per video, clicks"],
  ["posthog", "PostHog", "Optional", "HogQL query, user, projects", "Signups from each link"],
  ["apollo", "Apollo", "Optional", "Enrich a person", "A second way to find emails"],
  ["heygen", "HeyGen", "Optional", "4 actions", "A presenter if you don't film yourself"],
  ["fal", "fal", "Optional", "Read & write", "Other video models"],
];

export function B2() {
  return (
    <Board n="2" title="The 13 apps to put in Petri's Connect app" sub="Checked with the One CLI 2.20.0 on 22 Dec. All 13 are asked for on one screen at the start. Instagram, TikTok and LinkedIn have no app of their own in One, so Apify runs them.">
      <Table
        cols={["App", "Needed", "Actions", "What for"]}
        widths="220px 110px minmax(0,1fr) minmax(0,1fr)"
        rows={CON.map(([key, name, need, acts, why]) => [
          <span className="flex items-center gap-2.5 font-semibold"><AppLogo k={key} size={22} />{name}</span>,
          <span className={need === "Needed" ? "" : "text-[#8F8B80]"}>{need}</span>,
          acts,
          <span className="text-[#57564F]">{why}</span>,
        ])}
      />
      <div className="mt-8 grid grid-cols-3 gap-5">
        <div className="rounded-[14px] bg-[#F7F7F2] p-5">
          <Lab>Apify actors</Lab>
          <div className="mt-3 font-mono text-[14px] leading-[24px]">apify~instagram-hashtag-scraper<br />apify~instagram-reel-scraper<br />clockworks~tiktok-scraper<br />harvestapi~linkedin-post-search</div>
        </div>
        <div className="rounded-[14px] bg-[#F7F7F2] p-5">
          <Lab>Watch out</Lab>
          <div className="mt-3 text-[16px] leading-[24px]">Firecrawl Crawl counts as a write. Map and Scrape are reads. Apify has a second “Run actor sync” listed as a read that still runs paid actors, so pick actions by id.</div>
        </div>
        <div className="rounded-[14px] bg-[#F7F7F2] p-5">
          <Lab>The config can't say</Lab>
          <div className="mt-3 text-[16px] leading-[24px]">Which apps are optional, which Apify actors are allowed, or a spend cap. Today all 13 go in as asks; Petri treats 4 as optional.</div>
        </div>
      </div>
      <div className="mt-5 flex flex-col rounded-[14px] bg-[#0B0C0A] p-5 font-mono text-[14px] leading-[22px] text-[#E6E4DE]">
        {[
          "// connect/one.connect.ts, shortened: the file lists every action by id",
          "defineConnectApp({",
          "  name: \"Petri\",",
          "  ask: {",
          "    firecrawl: { access: \"custom\", actions: [crawl, crawlStatus, map, scrape] },",
          "    gmail: { access: \"custom\", actions: [createDraft] },",
          "    \"higgsfield-ai\": { access: \"read-write\" },",
          "    … 10 more",
          "  },",
          "});",
        ].map((l, i) => <div key={i} className={`whitespace-nowrap ${i === 0 ? "text-[#8F8B80]" : ""}`} style={{ paddingLeft: (l.length - l.trimStart().length) * 8.4 }}>{l.trimStart()}</div>)}
      </div>
    </Board>
  );
}

export function B3() {
  const hero = V(HERO);
  const steps: [string, string][] = [
    ["1 · Learn the space", "Map every page on the site, read the ones about the product, pull keywords: AI agents, Claude Code, MCP, connectors."],
    ["2 · Search", "Instagram, TikTok, YouTube, X, LinkedIn. Only videos posted in the window: 23 Sep to 22 Dec 2026 (90 days)."],
    ["3 · Usual", "For each creator, the middle of their recent reels' views. Pinned reels and ones under a day old don't count."],
    ["4 · Broke out", "Views ÷ usual is 5× or more, and 100K+ views. Rising: under 14 days old and 50K+ views a day."],
    ["5 · Noise out", "Off-topic, other languages, paid partnerships, reposts. 8 left out this time, each with a reason."],
    ["6 · Formats", "Group by what is said and how it is built, from transcripts. 4 formats."],
  ];
  return (
    <Board n="3" title="How Petri finds what's viral, and the dates used" sub="Not the most viewed videos. The ones that did far better than their own creator usually does, posted in the last 90 days.">
      <div className="grid grid-cols-3 gap-4">
        {steps.map(([t, d]) => (
          <div key={t} className="rounded-[14px] border border-[#E6E4DE] p-5">
            <div className="text-[20px] font-bold tracking-[-0.02em]">{t}</div>
            <div className="mt-2 text-[16px] leading-[24px] text-[#57564F]">{d}</div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-[1fr_1fr] gap-5">
        <div className="rounded-[14px] bg-[#F7F7F2] p-6">
          <Lab>The formula, on the top pick</Lab>
          <div className="mt-3 text-[26px] font-bold tracking-[-0.02em]">{k(hero.views)} views ÷ {k(hero.usual!)} usual = {hero.over}×</div>
          <div className="mt-2 text-[16px] leading-[24px] text-[#57564F]">@pedrambuilds, posted 15 Dec. His usual is the middle of his 12 latest reels.</div>
        </div>
        <div className="rounded-[14px] bg-[#FBF1E6] p-6">
          <Lab>Caveat to fix in the real build</Lab>
          <div className="mt-3 text-[16px] leading-[24px]">Pedram posts several reels a day, so his 12 latest are all under a day old and have not finished collecting views. His real usual is higher and his 114× is likely lower, though still far above 5×. The real build should read further back than 12 reels for creators who post this often.</div>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-4 gap-4">
        {[["Checked", String(F.space.checked)], ["Broke out", String(F.space.viral)], ["Left out", String(F.space.filtered.length)], ["Oldest shown", "30 Sep"]].map(([a, b]) => (
          <div key={a} className="rounded-[14px] border border-[#E6E4DE] p-5"><Lab>{a}</Lab><div className="mt-2 text-[40px] font-bold tracking-[-0.03em]">{b}</div></div>
        ))}
      </div>
    </Board>
  );
}

export function B4() {
  const secs: [string, string[]][] = [
    ["What's viral", ["Feed", "Breakdown of one video", "Formats", "Saved", "How Petri picks"]],
    ["Creators", ["All", "A reel, playing", "Shortlist", "Outreach", "Write to one creator"]],
    ["Make yours", ["Script", "Shots and voice", "Brand kit"]],
    ["Results", ["Overview", "By video", "By creator"]],
  ];
  return (
    <Board n="4" title="How it's organised" sub="First visit runs left to right once. After that, everything lives in 4 sections. Each page shows where you are, and the caret takes you to the section's first page.">
      <div className="flex items-center gap-3 text-[17px]">
        {["Landing", "Reading your site", "First look", "Connect: sign in, code, space, all 13 apps, done"].map((s, i, a) => (
          <span key={s} className="flex items-center gap-3"><span className="rounded-full bg-[#F7F7F2] px-4 py-2 font-medium">{s}</span>{i < a.length - 1 && <span className="text-[#8F8B80]">→</span>}</span>
        ))}
      </div>
      <div className="mt-8 grid grid-cols-4 gap-4">
        {secs.map(([s, pages]) => (
          <div key={s} className="rounded-[14px] border border-[#E6E4DE] p-5">
            <div className="text-[22px] font-bold tracking-[-0.02em]">{s}</div>
            <div className="mt-3 flex flex-col gap-2">
              {pages.map((p, i) => <div key={p} className="text-[16px]"><span className="text-[#8F8B80]">{i === 0 ? "" : "└ "}</span>{p}</div>)}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-8 rounded-[14px] bg-[#F7F7F2] p-6">
        <Lab>Breadcrumb on every page</Lab>
        <div className="mt-3 text-[22px]"><span className="text-[#8F8B80]">‹ </span><span className="underline decoration-[#D6D3CA] underline-offset-4">What's viral</span><span className="text-[#8F8B80]"> / </span><span className="underline decoration-[#D6D3CA] underline-offset-4">Feed</span><span className="text-[#8F8B80]"> / </span>Claude just killed YouTube</div>
      </div>
    </Board>
  );
}

export function B5() {
  const real = [
    "Every video: views, likes, comments, shares, dates, length, captions",
    "Each creator's usual, from their latest reels (free calls)",
    "3 transcripts, from a paid call at $0.0019 each",
    "Creator names, followers, websites and emails, from their bios",
    "withone.ai: 1,706 pages, from its sitemap",
    "Higgsfield credit quotes: 28 for 4s, 35 for 5s",
    "The Connect screens: core-ui's own components",
    "Colours and type: core-ui globals.css",
  ];
  const ex = [
    "Maya and her voice clone",
    "Account names and keys on the Connect screens",
    "The Gmail draft text and the $1,500 budget",
    "All Results numbers, and Zygis replying",
    "The script and prompts: written by me from the real breakdown",
  ];
  return (
    <Board n="5" title="What's real and what's an example" sub="So nothing on the boards gets mistaken for a fact.">
      <div className="grid grid-cols-2 gap-5">
        <div className="rounded-[14px] bg-[#E9F2EC] p-6">
          <Lab>Real, pulled on 22 Dec</Lab>
          <div className="mt-3 flex flex-col gap-2.5 text-[17px] leading-[25px]">{real.map((r) => <div key={r}>✓ {r}</div>)}</div>
        </div>
        <div className="rounded-[14px] bg-[#F7F7F2] p-6">
          <Lab>Example</Lab>
          <div className="mt-3 flex flex-col gap-2.5 text-[17px] leading-[25px]">{ex.map((r) => <div key={r}>· {r}</div>)}</div>
        </div>
      </div>
    </Board>
  );
}

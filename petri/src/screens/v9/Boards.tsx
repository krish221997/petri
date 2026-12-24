import type { ReactNode } from "react";
import { Avatar, C, CREATORS, History, Label, Logo, cover, k, mult, n } from "./kit";

/* Whiteboards for round 13. Every number here was checked on 23 Dec 2026 against code,
   Petri's call log, One, the vendors' own pricing pages, or a live YouTube pull. */

function Board({ eyebrow, title, sub, children }: { eyebrow: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white px-16 pb-16 pt-14 text-ink" style={{ width: 1440 }}>
      <Label>{eyebrow}</Label>
      <h1 className="mt-3 max-w-[1310px] text-[46px] font-semibold leading-[52px] tracking-[-0.035em]">{title}</h1>
      {sub && <p className="mt-3 max-w-[980px] text-[18px] leading-[28px] text-muted">{sub}</p>}
      <div className="mt-10">{children}</div>
    </div>
  );
}

const Tag = ({ tone, children }: { tone: "fixed" | "next" | "one" | "you"; children: ReactNode }) => {
  const s = tone === "fixed" ? "bg-agar text-greenink" : tone === "next" ? "bg-indigobg text-indigo" : tone === "one" ? "bg-amberbg text-amber" : "bg-ground2 text-ink";
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ${s}`}>{children}</span>;
};

/* ───────────── W1 · what broke ───────────── */
const RUN: [string, string, ReactNode][] = [
  ["Firecrawl still said “Not connected”", "One sent you back with “access denied” twice, so Firecrawl never joined your grant. One’s own Firecrawl form also rejects a key that works (“Invalid connection credentials”). That part is One’s bug.", <><Tag tone="fixed">Page fixed</Tag> <Tag tone="one">One bug to file</Tag></>],
  ["TikTok failed, Instagram creators failed", "One stops any call after about 30 seconds. Apify’s TikTok search took 31.0s and Instagram’s recent reels took 30.7s, so both were cut off.", <><Tag tone="fixed">Fixed</Tag> <span className="text-[13px] text-muted">Apify runs now start, then Petri checks back. Not test-run yet.</span></>],
  ["X failed", "X answered 402 “credits depleted”. X charges per read: $0.005 a post, $0.01 a profile.", <Tag tone="you">Top up on X</Tag>],
  ["Only 24 Instagram videos from 19 creators", "Petri asked for 90 posts (3 hashtags × 30). 24 were videos. The first version was kept small to finish in about a minute for cents.", <Tag tone="next">New: about 1,000 videos</Tag>],
  ["Only 3 creators, with 2.8K, 15 and 165 followers", "Creators showed only the people behind breakouts. Only YouTube measured anyone (7 creators, 217 videos). 5 videos passed “5× their usual and 20K views”, from 3 channels.", <Tag tone="next">New: 140 creators, 2 lists</Tag>],
  ["“10 likes” looked wrong", "It is true. YouTube says 25,524 views, 10 likes, 0 comments. YouTube labels the video AI-made. Views with nobody reacting usually mean paid promotion.", <Tag tone="next">New: people check</Tag>],
  ["Videos didn’t play, avatars were blank", "YouTube gives no video file, only its player. Google refuses avatars (429) when a localhost page asks.", <Tag tone="fixed">Fixed</Tag>],
  ["No link to open the video or the creator", "Not built.", <Tag tone="fixed">Fixed</Tag>],
  ["“What’s viral” in the breadcrumb did nothing", "It linked to the page you were on.", <Tag tone="fixed">Fixed</Tag>],
  ["The read missed the card wallet and bank-text scanning", "Petri mapped 1,585 pages but read 3 (/, /pricing, /about), and never asked for a feature list. The card wallet lives on /cards; bank texts on /budget-app-no-bank-login.", <Tag tone="next">New: read up to 30 pages</Tag>],
];

export function W1() {
  return (
    <Board eyebrow="Whiteboard 1 · your run on 23 Dec" title="What broke in your run, and why" sub="Each cause below is checked in Petri’s call log, the code, or the app’s own answer. Green is fixed today. Blue is in the redesign that follows.">
      <div className="grid grid-cols-[300px_minmax(0,1fr)_330px] gap-x-10 border-b border-ink pb-3"><Label>What you saw</Label><Label>Why, checked</Label><Label>Now</Label></div>
      {RUN.map(([a, b, c]) => (
        <div key={a} className="grid grid-cols-[300px_minmax(0,1fr)_330px] items-start gap-x-10 border-b border-line py-4">
          <div className="text-[16px] font-semibold leading-[23px]">{a}</div>
          <div className="text-[15px] leading-[23px] text-muted">{b}</div>
          <div className="flex flex-wrap items-center gap-2">{c}</div>
        </div>
      ))}
    </Board>
  );
}

/* ───────────── W2 · the algorithm ───────────── */
const STEPS: [string, string, string][] = [
  ["Understand what you sell", "3 pages read. 4 hashtags and 3 phrases, written by Claude. You can’t see or change them.", "Up to 30 pages read. Features, audiences, markets and rivals, each with the page it came from. You edit all of it."],
  ["Search", "Instagram 3 hashtags × 30 posts. TikTok 2 phrases × 25. YouTube 2 phrases × 25. X one search, 50 posts.", "16 phrases, 10 hashtags and your rivals’ names, run on every app you turn on. About 1,000 videos."],
  ["Drop what’s off topic", "After measuring, so money went on off-topic creators.", "Before measuring. Claude drops wrong topic and wrong language first."],
  ["Measure each creator", "Up to 34 creators (Instagram 12, TikTok 8, YouTube 8, X 6). 7 worked, all on YouTube.", "About 140 creators × their last 30 posts."],
  ["Call it a breakout", "5× their usual views and at least 20,000 views.", "5× their usual, their usual is at least 300 views, at least 0.5% liked it, at least 1 comment."],
  ["Show it", "Creators = only the people behind breakouts.", "Two lists from one search: videos to learn from (any size) and creators to hire (your follower range and region)."],
];

const PROOF = ["alice abella", "Crystal", "Caleb Hammer", "Ambition Arena Media", "PennyValley"];

const COST: [string, string, string, string][] = [
  ["youtube", "YouTube", "400 videos, 60 creators", "$0 · 20 of 100 free searches a day"],
  ["instagram", "Instagram, through Apify", "300 videos, 40 creators", "about $4.00"],
  ["tiktok", "TikTok, through Apify", "300 videos, 40 creators", "about $5.55"],
  ["x", "X", "200 posts", "about $1.00 · needs credits"],
  ["firecrawl", "Firecrawl", "map + 30 pages", "31 credits · free plan has 1,000"],
];

export function W2() {
  return (
    <Board eyebrow="Whiteboard 2 · the algorithm" title="How Petri finds viral videos and the people behind them" sub="One rule, used by every serious tool: a breakout is a video that got far more views than the same creator usually gets. Their usual is the middle of their last 30 videos. Raw views alone mean nothing; a 4M-follower channel gets 400K on a quiet day.">
      <div className="grid grid-cols-[minmax(0,1fr)_440px] gap-14">
        <div>
          <div className="grid grid-cols-[210px_minmax(0,1fr)_minmax(0,1fr)] gap-x-8 border-b border-ink pb-3"><Label>Step</Label><Label>Your run, 23 Dec</Label><Label className="!text-greenink">Redesign</Label></div>
          {STEPS.map(([a, b, c], i) => (
            <div key={a} className="grid grid-cols-[210px_minmax(0,1fr)_minmax(0,1fr)] gap-x-8 border-b border-line py-4">
              <div className="flex gap-3"><span className="font-mono text-[13px] text-faint">{i + 1}</span><span className="text-[16px] font-semibold leading-[22px]">{a}</span></div>
              <div className="text-[14px] leading-[22px] text-muted">{b}</div>
              <div className="text-[14px] font-medium leading-[22px] text-ink">{c}</div>
            </div>
          ))}
          <div className="mt-10"><Label>What a standard search costs on your own accounts</Label></div>
          <div className="mt-3">
            {COST.map(([id, name, what, cost]) => (
              <div key={name} className="grid grid-cols-[40px_240px_220px_minmax(0,1fr)] items-center border-b border-line py-2.5 text-[14px]">
                <Logo id={id} size={16} /><span className="font-medium">{name}</span><span className="text-muted">{what}</span><span className="tnum text-right font-mono text-[13px]">{cost}</span>
              </div>
            ))}
            <div className="grid grid-cols-[40px_240px_220px_minmax(0,1fr)] items-center py-3 text-[15px] font-semibold"><span /><span>About 1,000 videos, 140 creators</span><span /><span className="tnum text-right font-mono">about $10.55</span></div>
            <p className="text-[13px] leading-[20px] text-muted">Apify prices are its Free plan ($2.60 per 1,000 Instagram results, $3.70 per 1,000 TikTok results). On Apify Starter the same search is about $9. YouTube searches cost 1 unit each from a separate 100-a-day allowance (Google changed this on 3 Dec).</p>
          </div>
        </div>
        <div>
          <div className="rounded-surface bg-ground p-7">
            <Label>Proof, run today on YouTube for free</Label>
            <div className="mt-3 text-[30px] font-semibold leading-[36px] tracking-[-0.03em]">6 searches found 286 videos from 256 channels in 8 seconds.</div>
            <p className="mt-3 text-[15px] leading-[23px] text-muted">Then 23 on-topic creators were measured against their last 30 uploads with the new rule.</p>
            <div className="mt-5 grid grid-cols-3 gap-3">
              {[["9", "breakouts"], ["6", "need a second look"], ["8", "normal for them"]].map(([a, b]) => (
                <div key={b}><div className="tnum text-[34px] font-semibold tracking-[-0.03em]">{a}</div><div className="text-[13px] leading-[18px] text-muted">{b}</div></div>
              ))}
            </div>
            <div className="mt-6 flex flex-col gap-4">
              {PROOF.map((key) => {
                const c = C(key);
                const ok = c.status === "breakout";
                return (
                  <div key={key} className="grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3">
                    <Avatar src={c.pic} size={36} />
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold">{c.name} <span className="font-normal text-muted">· {mult(c.mult)} usual</span></div>
                      <div className="text-[13px] leading-[19px] text-muted">{ok ? `${n(c.views)} views. Their usual: ${n(c.usual)}. ${c.lr}% liked it.` : c.why}</div>
                    </div>
                    <span className={`text-[13px] font-semibold ${ok ? "text-greenink" : "text-amber"}`}>{ok ? "Kept" : "Dropped"}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-5 border-t border-line pt-4 text-[13px] leading-[20px] text-muted">2 of the 3 creators from your run (Ambition Arena Media, PennyValley) fail the new people check.</p>
          </div>
        </div>
      </div>
    </Board>
  );
}

/* ───────────── W3 · competitors and filters ───────────── */
const FIND: [string, string, string, string][] = [
  ["Modash", "380M+ accounts", "AI search, lookalikes, then filter chips", "$199/mo"],
  ["HypeAuditor", "228M+ accounts", "Keyword or a brief, 35+ filters", "Trial, then quote"],
  ["Upfluence", "15M+ accounts", "Your brief or your site’s URL", "Quote"],
  ["Heepsy", "20M+ accounts", "Filters first", "$69/mo"],
];
const VIRAL: [string, string, string, string][] = [
  ["1of10", "Views ÷ channel average. YouTube only.", "“212K views vs 33K avg”", "Free, $15/mo"],
  ["Virlo", "Views ÷ creator’s median of up to 100 videos. 1.5× / 3× / 10× bands.", "TikTok, Reels", "$49/mo"],
  ["Sandcastles", "“Top 1% outliers”, method not published", "Scripts and hooks", "$39/mo"],
  ["viral.app", "10× views vs followers, app videos only", "Library + creator hiring", "$199/mo"],
];
const DATA: [string, string, string][] = [
  ["youtube", "YouTube", "Search by region and language. Channel country is set on 65% of channels (167 of 256 in today’s pull)."],
  ["tiktok", "TikTok", "Creator region and caption language come back with each video. Searching as one country is a paid Apify add-on."],
  ["instagram", "Instagram", "No country or language field. Profile country only on paid Apify plans ($4–7 per 1,000) and only if the creator filled it in. Petri reads language from captions."],
];

export function W3() {
  return (
    <Board eyebrow="Whiteboard 3 · competitors and filters" title="What others do, and the three things none of them do" sub="Researched on the vendors’ own pages, 23 Dec. Creator finders sell a database of accounts. Viral-video finders sell a database of videos. Petri searches live, on your own accounts.">
      <div className="grid grid-cols-2 gap-14">
        <div>
          <Label>Creator finders</Label>
          <div className="mt-3">{FIND.map(([a, b, c, d]) => (
            <div key={a} className="grid grid-cols-[120px_130px_minmax(0,1fr)_140px] items-baseline gap-3 border-b border-line py-3 text-[14px]">
              <span className="font-semibold">{a}</span><span className="tnum text-muted">{b}</span><span className="text-muted">{c}</span><span className="text-right font-mono text-[13px]">{d}</span>
            </div>
          ))}</div>
        </div>
        <div>
          <Label>Viral-video finders</Label>
          <div className="mt-3">{VIRAL.map(([a, b, c, d]) => (
            <div key={a} className="grid grid-cols-[110px_minmax(0,1fr)_150px_100px] items-baseline gap-3 border-b border-line py-3 text-[14px]">
              <span className="font-semibold">{a}</span><span className="text-muted">{b}</span><span className="text-muted">{c}</span><span className="text-right font-mono text-[13px]">{d}</span>
            </div>
          ))}</div>
        </div>
      </div>
      <div className="mt-12 grid grid-cols-3 gap-10">
        {[
          ["What they all do", ["A breakout is views ÷ the creator’s own usual, shown as “6.4×”.", "You start with words. Filters come after, as chips.", "Same filters everywhere: location, follower range, engagement, language, contact found, fake followers."]],
          ["What none of them do", ["Find viral videos from your website. Only Upfluence takes a URL, and only to find creators.", "Run on your own accounts. All of them sell their own database.", "Say per video whether to film it yourself, hire, or use AI."]],
        ].map(([h, items]) => (
          <div key={h as string}>
            <div className="text-[18px] font-semibold">{h as string}</div>
            <ol className="mt-3 flex flex-col gap-2.5">{(items as string[]).map((t, i) => <li key={t} className="grid grid-cols-[22px_minmax(0,1fr)] text-[15px] leading-[23px] text-muted"><span className="font-mono text-[13px] text-faint">{i + 1}</span>{t}</li>)}</ol>
          </div>
        ))}
        <div className="rounded-surface bg-ink p-7 text-white">
          <Label className="!text-[#A8A69E]">Should Petri ask region and followers first?</Label>
          <div className="mt-3 text-[20px] font-semibold leading-[28px] tracking-[-0.02em]">Ask first only what changes what Petri pays to fetch.</div>
          <div className="mt-4 flex flex-col gap-2 text-[14px] leading-[21px] text-[#D6D3CA]">
            <div><span className="font-semibold text-white">Before:</span> apps, market, language, time window, depth.</div>
            <div><span className="font-semibold text-white">After, as chips:</span> follower range, engagement, contact found. They only filter what’s already fetched, so changing them is free.</div>
            <div>Follower range only shapes creators to hire. A breakout is worth learning from at any size.</div>
          </div>
        </div>
      </div>
      <div className="mt-12"><Label>How well each app knows where a creator is</Label></div>
      <div className="mt-3 grid grid-cols-3 gap-10">{DATA.map(([id, name, t]) => (
        <div key={id} className="flex gap-3"><Logo id={id} size={18} /><div><div className="text-[15px] font-semibold">{name}</div><div className="mt-1 text-[14px] leading-[21px] text-muted">{t}</div></div></div>
      ))}</div>
    </Board>
  );
}

/* ───────────── W4 · make yours ───────────── */
export function W4() {
  const alice = C("alice abella");
  return (
    <Board eyebrow="Whiteboard 4 · make yours" title="What Make yours sends today, and what it should do instead" sub="Today it turns any viral video into an AI video. That is wrong for most of them: a video often worked because a real person showed real numbers.">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-14">
        <div>
          <Label>Today, exactly</Label>
          {[
            ["claude", "1 · Claude writes the script", "Gets your site’s offer, headline, audience and voice, plus the video’s caption and beats. Told: “Never invent numbers, customers or claims the site does not make.” Returns, per beat: their line, your line, one line saying what to film."],
            ["elevenlabs", "2 · ElevenLabs reads it", "All your lines joined into one voice track, model Multilingual v2. $0.08 per 1,000 characters, so about $0.07 for a 60-second script."],
            ["higgsfield", "3 · Higgsfield makes clips", "One clip per beat. The prompt is only that one line. 2 to 10 seconds, 9:16, 720p."],
          ].map(([id, h, t]) => (
            <div key={h} className="flex gap-4 border-b border-line py-4"><Logo id={id} size={18} /><div><div className="text-[16px] font-semibold">{h}</div><div className="mt-1 text-[14px] leading-[22px] text-muted">{t}</div></div></div>
          ))}
          <div className="mt-6 rounded-surface bg-ground p-6">
            <Label>A real prompt from your One test</Label>
            <p className="mt-2 font-mono text-[13px] leading-[21px] text-ink">“Founder talking to camera at a desk, cutting to a screen recording of connecting an app once, assigning each agent its own permissions, then clicking to revoke access.”</p>
            <p className="mt-3 text-[14px] leading-[21px] text-muted">That 71-second video became one 10-second clip. Text-to-video would invent the founder and invent the screens.</p>
          </div>
          <div className="mt-6 text-[16px] font-semibold">Also missing</div>
          <ul className="mt-2 flex flex-col gap-1.5 text-[14px] leading-[21px] text-muted">
            <li>Nothing joins voice and clips into one video. No captions.</li>
            <li>The price check failed: Higgsfield answered “model_not_found”.</li>
            <li>Second by second can’t hear YouTube videos: there is no file to send.</li>
            <li>Higgsfield’s API has 26 video model families, Veo isn’t one, and there is no lip-sync. A 5-second clip costs $0.14 to $0.93.</li>
          </ul>
        </div>
        <div>
          <Label>Redesign: a fit check first, then one of three routes</Label>
          <p className="mt-3 text-[15px] leading-[23px] text-muted">Petri looks for things it can see and count in the video: a face on camera, the creator’s own voice, a screen recording, text on screen, stock footage. It states only those. Anything else is labelled a guess.</p>
          <div className="mt-5 flex flex-col gap-3">
            {[
              [alice, "Film it yourself", "A real person and real numbers carry it. Petri gives the script, the shot list and your own app screens. $0.", "Example: alice abella budgets her own paycheck on camera. 736K views, 148× her usual."],
              [C("Crystal"), "Ask a creator", "You can’t be on camera. Petri finds people who already make this format and drafts the email in your Gmail. You send it.", "Example: Crystal posts a paycheck budget every two weeks. Her usual: 511 views."],
              [C("Well & Wise"), "Make it with AI", "Only when no face is needed: footage with text on screen, app screen recordings, a voice over footage. Your real screens + AI footage + ElevenLabs + captions, joined into one file. Price shown before anything runs.", "Example: Well & Wise, chairs on Marketplace with text on screen, no face. 49,885 views, 28× usual."],
            ].map(([c, h, t, ex]) => (
              <div key={h as string} className="grid grid-cols-[64px_minmax(0,1fr)] gap-4 rounded-card border border-line p-4">
                <img src={cover((c as { vid: string }).vid)} alt="" className="h-[86px] w-[64px] rounded-[8px] object-cover" />
                <div><div className="text-[16px] font-semibold">{h as string}</div><div className="mt-1 text-[14px] leading-[21px] text-muted">{t as string}</div><div className="mt-1.5 text-[13px] leading-[19px] text-ink">{ex as string}</div></div>
              </div>
            ))}
          </div>
          <div className="mt-6 rounded-surface bg-ink p-6 text-white">
            <Label className="!text-[#A8A69E]">The sentence Petri shows, only when it’s certain</Label>
            <p className="mt-2 text-[19px] font-semibold leading-[27px] tracking-[-0.015em]">“This worked because a real person showed her real paycheck. An AI face would lose that. Film it yourself or ask a creator.”</p>
          </div>
        </div>
      </div>
    </Board>
  );
}

export const _unused = { CREATORS, History, k };

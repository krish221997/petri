import { ArrowRight, ArrowDown, Check, X as XIcon, ArrowBendDownLeft } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { AppTile, PetriMark, byHandle } from "../components/kit";

/* Whiteboards: explanation only. Always light, 1600 wide. */
function Board({ n, title, sub, children }: { n: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white px-16 py-14 text-[#0B0C0A]" style={{ width: 1600 }}>
      <div className="flex items-center gap-3">
        <PetriMark size={26} />
        <span className="font-mono text-12 uppercase tracking-[0.05em] text-[#8F8B80]">Petri · round 5 · whiteboard {n}</span>
      </div>
      <h1 className="mt-5 max-w-[1300px] text-[56px] font-bold leading-[1.02] tracking-[-0.04em]">{title}</h1>
      {sub && <p className="mt-4 max-w-[1100px] text-[20px] leading-[30px] text-[#57564F]">{sub}</p>}
      <div className="mt-12">{children}</div>
    </div>
  );
}
const Label = ({ children, c = "#8F8B80" }: { children: ReactNode; c?: string }) => <div className="font-mono text-12 uppercase tracking-[0.05em]" style={{ color: c }}>{children}</div>;

function Node({ k, t, d, apps, tone = "#F7F7F2", ink = "#0B0C0A", w }: { k: string; t: string; d: string; apps: string[]; tone?: string; ink?: string; w: number }) {
  return (
    <div className="rounded-[20px] p-6" style={{ background: tone, color: ink, width: w }}>
      <Label c={ink === "#0B0C0A" ? "#8F8B80" : "rgba(247,247,242,.6)"}>{k}</Label>
      <div className="mt-2 text-[26px] font-bold leading-[1.1] tracking-[-0.025em]">{t}</div>
      <div className="mt-2 text-[16px] leading-[24px]" style={{ opacity: 0.8 }}>{d}</div>
      <div className="mt-4 flex gap-1.5">{apps.map((a) => <AppTile key={a} k={a} size={30} radius={8} />)}</div>
    </div>
  );
}

export function W1() {
  return (
    <Board n="1" title="Petri does two jobs with one finding." sub="It finds the short videos that went viral in your space and works out why. Then you choose: pay the person who made it to make one for you, make your own version with your own AI tools, or both.">
      <div className="flex items-start gap-6">
        <Node w={330} k="1 · Learn" t="What went viral, and why" d="Firecrawl reads your site to learn your space. Apify, X and YouTube find the videos that beat their creator's usual. Petri breaks each one into hook, proof, how and ask." apps={["firecrawl", "apify", "x", "youtube"]} />
        <div className="flex flex-col items-center gap-2 pt-24"><ArrowRight size={28} weight="bold" className="text-[#447D5D]" /></div>
        <div className="flex flex-col gap-5">
          <Node w={430} tone="#E9F2EC" k="2a · Reach" t="Book the person who made it" d="Hunter finds their business email. Your Claude writes a note about their own video, with a budget. It lands in your Gmail as a draft. You press send." apps={["hunter", "gmail"]} />
          <Node w={430} tone="#EFEDFC" k="2b · Make" t="Make your own version" d="Your Claude rewrites the same structure about your product. Higgsfield makes the video and ElevenLabs the voice, on your accounts, after you OK the cost. Labelled as made with AI." apps={["higgsfield", "elevenlabs"]} />
        </div>
        <div className="flex flex-col items-center gap-2 pt-24"><ArrowRight size={28} weight="bold" className="text-[#447D5D]" /></div>
        <Node w={330} tone="#0B0C0A" ink="#F7F7F2" k="3 · Results" t="What it brought you" d="Each video gets its own Dub link. PostHog counts the sign-ups. You see cost per sign-up for creators you booked and videos you made." apps={["dub", "posthog"]} />
      </div>
      <div className="mt-5 flex items-center gap-3 pl-[360px] text-[17px] text-[#57564F]"><ArrowBendDownLeft size={22} className="text-[#447D5D]" />What worked tells Petri what to look for next week.</div>

      <div className="mt-14 grid grid-cols-[1fr_1fr_420px] gap-6">
        <div className="rounded-[20px] border border-[#E6E4DE] p-7">
          <Label>Last round, board 9</Label>
          <div className="mt-2 text-[24px] font-bold tracking-[-0.02em]">"What is a brief per creator?"</div>
          <p className="mt-3 text-[17px] leading-[27px] text-[#34332E]">It meant the paid ask we send a creator. It sat next to the AI video work, so it read like one muddled job. Now a brief is just the email on the Drafts screen, and only for creators you pick.</p>
        </div>
        <div className="rounded-[20px] border border-[#E6E4DE] p-7">
          <Label>Your question</Label>
          <div className="mt-2 text-[24px] font-bold tracking-[-0.02em]">"Do we learn what went viral and give it to Higgsfield or ElevenLabs?"</div>
          <p className="mt-3 text-[17px] leading-[27px] text-[#34332E]">Yes. Petri splits a viral video into parts with timings. Your Claude writes the same parts about your product. Higgsfield and ElevenLabs make it. We copy the shape, never the creator's face, voice or words.</p>
        </div>
        <div className="rounded-[20px] bg-[#F7F7F2] p-7">
          <Label>Petri never</Label>
          {["Posts for you", "Sends an email", "Spends without asking", "Copies a creator's face, voice or words", "Shows an AI person as a real customer"].map((t) => (
            <div key={t} className="mt-3 flex items-center gap-3 text-[17px]"><span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F6EEE6] text-[#8A5A3B]"><XIcon size={12} weight="bold" /></span>{t}</div>
          ))}
        </div>
      </div>
    </Board>
  );
}

const repos = [
  { r: "hypit-ai/hypit", s: "33.4K", c: "Jul 2026", img: "https://github.com/user-attachments/assets/981c28e8-ddab-4164-85bc-03b5d71275dc", what: "Clone any viral video as an editable workflow", took: "Script lines as @token chips. One reference, many clones.", where: "Make yours" },
  { r: "PopostAI/popost", s: "8.5K", c: "Nov 2026", img: "https://static.popost.ai/readme/readme-platforms-20261202/video-en-31dd18f4c3a4.webp", what: "Paste a link, remake a viral video", took: "Reference stacked over the remake, with the source's views.", where: "Your version is ready" },
  { r: "machina-exm/machinas-ugc-studio", s: "299", c: "Dec 2026", img: "https://raw.githubusercontent.com/machina-exm/machinas-ugc-studio/main/docs/screenshots/research.jpg", what: "Outlier research to AI UGC ads", took: "An outlier badge on every 9:16 card. Spend shown all the time.", where: "What's viral" },
  { r: "fendouai/ViralForge", s: "609", c: "Nov 2026", img: "https://raw.githubusercontent.com/fendouai/ViralForge/main/docs/en/case-glow.jpg", what: "Viral DNA breakdown, replica script, variants", took: "Hook with why it holds, timed bars, a formula, named variants with cost.", where: "Under the microscope" },
  { r: "konlu/VideoHot", s: "311", c: "Dec 2026", img: "https://raw.githubusercontent.com/konlu/VideoHot/main/docs/images/02-radar-dark.png", what: "Velocity radar of posts gaining fast", took: "\"1.9x usual\" against the creator's own baseline. Rising now.", where: "×usual, Rising" },
  { r: "lonely-dance-lab/viral-topic-distill", s: "643", c: "Dec 2026", img: "https://raw.githubusercontent.com/lonely-dance-lab/viral-topic-distill/main/docs/screenshot.png", what: "Niche outliers to topic ideas with evidence", took: "Cost before you run. One line of evidence per idea.", where: "Spend check, insights" },
  { r: "mutonby/openshorts", s: "10.8K", c: "Dec 2025", img: "https://raw.githubusercontent.com/mutonby/openshorts/main/dashboard/public/screens/app-clipcard.webp", what: "Clipper with AI-actor UGC and posting", took: "A ready-to-post card: captions per platform with copy.", where: "Your version is ready" },
  { r: "heygen-com/hyperframes", s: "111.8K", c: "Mar 2026", img: "https://static.heygen.ai/hyperframes-oss/readme/2026-11/remake-any-video-v1.webp", what: "HeyGen's open AI video editor", took: "Original next to remix, always side by side.", where: "Your version is ready" },
  { r: "ZJU-REAL/Easel", s: "5.5K", c: "Aug 2026", img: "https://raw.githubusercontent.com/ZJU-REAL/Easel/main/assets/readme/features/discover.png", what: "Social agent with trend radar and profile", took: "A short profile of your product feeds everything after it.", where: "Reading your site" },
  { r: "3441293738/creatorhub", s: "5.5K", c: "Jul 2026", img: "https://raw.githubusercontent.com/3441293738/creatorhub/main/assets/screenshots/monitor-posts.png", what: "11-platform monitoring and a DM inbox", took: "The closest outreach UI out there. A list beside one message.", where: "Drafts" },
  { r: "iamajmeena/neonclipping", s: "3.7K", c: "Nov 2026", img: "https://raw.githubusercontent.com/iamajmeena/neonclipping/main/docs/neonclipping-ui.jpg", what: "Local Opus Clip-style clipper", took: "A done line with time taken: \"3 clips in 20.9s\".", where: "Your version is ready" },
  { r: "nexu-io/opentv", s: "2.1K", c: "Dec 2026", img: "https://raw.githubusercontent.com/nexu-io/opentv/main/docs/assets/readme/studio/adapt.webp", what: "Remixable short-drama and ad templates", took: "One paste box and one button to start.", where: "Landing" },
];

export function W2() {
  return (
    <Board n="2" title="12 viral open-source repos, and what we took." sub="Stars from GitHub on 22 Dec. Research and remaking are crowded. Reaching creators is not: every outreach repo since June has under 30 stars. That is where Petri can lead.">
      <div className="grid grid-cols-4 gap-x-6 gap-y-9">
        {repos.map((x) => (
          <div key={x.r}>
            <div className="relative h-[200px] overflow-hidden rounded-[14px] border border-[#E6E4DE] bg-[#F0EFEA]">
              <img src={x.img} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
            </div>
            <div className="mt-3 flex items-baseline gap-2"><span className="truncate font-mono text-[14px] font-medium">{x.r}</span></div>
            <div className="mt-0.5 flex gap-2 text-[13px] text-[#57564F]"><span className="font-semibold text-[#0B0C0A]">★ {x.s}</span><span>since {x.c}</span></div>
            <div className="mt-2 text-[15px] leading-[21px] text-[#57564F]">{x.what}</div>
            <div className="mt-2 rounded-[10px] bg-[#E9F2EC] px-3 py-2 text-[14px] leading-[20px] text-[#2F6A4C]"><span className="font-semibold">We took:</span> {x.took}</div>
            <div className="mt-1.5 flex items-center gap-1 text-[13px] text-[#8F8B80]"><ArrowRight size={11} />{x.where}</div>
          </div>
        ))}
      </div>
    </Board>
  );
}

export function W3() {
  return (
    <Board n="3" title="North star: Composio's UGC hooks page." sub="We studied why it works, then built our own idea instead of copying its look.">
      <div className="grid grid-cols-[760px_1fr] gap-10">
        <div>
          <div className="overflow-hidden rounded-[20px] border border-[#E6E4DE]"><img src="/ref/c-ugc.jpg" alt="" className="block w-full" /></div>
          <div className="mt-3 text-[14px] text-[#57564F]">composio.dev/ugc-hooks · 1,184 hooks from 50 brands (970 TikTok, 152 Instagram, 62 YouTube)</div>
        </div>
        <div className="flex flex-col gap-8">
          <div>
            <Label>Why it works</Label>
            {[
              ["One scene is the idea.", "Fishing hooks pulling up TikToks says 'steal hooks' before you read a word."],
              ["Real videos are the art.", "Every image is a real post with its view count. Nothing is a stock picture."],
              ["One button.", "\"Find hooks for my brand\" copies an agent prompt. No sign-up wall first."],
              ["The catalog proves it.", "Brands, counts and 'copy their approach' sit right under the fold."],
            ].map(([a, b]) => <div key={a} className="mt-4"><div className="text-[20px] font-bold tracking-[-0.015em]">{a}</div><div className="mt-1 text-[16px] leading-[24px] text-[#57564F]">{b}</div></div>)}
          </div>
          <div className="rounded-[20px] bg-[#0B0C0A] p-7 text-[#F7F7F2]">
            <Label c="rgba(247,247,242,.6)">Where Petri goes further</Label>
            {[
              "Our scene is a petri dish: the One ring becomes the dish, videos grow on it like colonies.",
              "Your space, not famous brands. It starts from your own site.",
              "It doesn't stop at copying. Book the creator, or make yours with your own apps.",
              "It closes the loop with sign-ups, so you know which video paid off.",
            ].map((t) => <div key={t} className="mt-3 flex gap-3 text-[16px] leading-[24px]"><Check size={16} weight="bold" className="mt-1 shrink-0 text-[#9BE3BF]" />{t}</div>)}
          </div>
        </div>
      </div>
    </Board>
  );
}

export function W4() {
  const shots = [["c1", "Sign in", "\"Sign in to continue\". A code by email, no password."], ["c2", "Code", "\"Check your email\". Six characters, 15 minutes."], ["c3", "Space", "\"Where should these connections live?\" Personal or a team."], ["c4", "Connect and set access", "One row per app with a Connect button and the level it asks for."], ["c5", "Custom actions", "\"Pick the exact actions\". Gmail is set to Create a draft only."], ["c6", "Finishing", "\"Petri is connected\". Back to Petri in 3 seconds."]];
  return (
    <Board n="4" title="The real One Connect flow, now drawn right." sub="Last round showed Connect as a small pop-up inside the app. The real one is a full page with a dark left rail. These screens copy core-ui's own words and layout (one-development, 19 Dec: lib/oauth-connect/copy.ts and consent-row.ts) and match Caravan's built version.">
      <div className="grid grid-cols-3 gap-x-6 gap-y-8">
        {shots.map(([f, t, d], i) => (
          <div key={f}>
            <div className="overflow-hidden rounded-[14px] border border-[#E6E4DE]"><img src={`/ref/${f}.png`} alt="" className="block w-full" /></div>
            <div className="mt-3 flex items-center gap-2"><span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0B0C0A] font-mono text-[11px] text-white">{i + 1}</span><span className="text-[18px] font-bold">{t}</span></div>
            <div className="mt-1 text-[15px] text-[#57564F]">{d}</div>
          </div>
        ))}
      </div>
      <div className="mt-12"><Label>Petri asks only when a step needs it</Label></div>
      <div className="mt-4 grid grid-cols-3 gap-6">
        {[
          ["When you press \"Continue with One\"", "Learn", [["apify", "Apify", "2 actions"], ["x", "X", "Read only"], ["youtube", "YouTube", "Read only"]]],
          ["The first time you write to a creator", "Reach", [["gmail", "Gmail", "1 action: Create a draft"], ["hunter", "Hunter", "Read only"]]],
          ["The first time you press \"Make it\"", "Make", [["higgsfield", "Higgsfield", "Read & write"], ["elevenlabs", "ElevenLabs", "Read & write"]]],
        ].map(([when, k, rows]) => (
          <div key={k as string} className="rounded-[20px] border border-[#E6E4DE] p-6">
            <div className="text-[18px] font-bold">{k as string}</div>
            <div className="text-[15px] text-[#57564F]">{when as string}</div>
            <div className="mt-4 flex flex-col divide-y divide-[#E6E4DE] rounded-[12px] border border-[#E6E4DE]">
              {(rows as string[][]).map(([a, n, l]) => <div key={a} className="flex items-center gap-3 px-4 py-3"><AppTile k={a} size={28} radius={7} /><span className="text-[15px] font-semibold">{n}</span><span className="ml-auto rounded-[8px] border border-[#D6D3CA] px-2.5 py-1 text-[13px]">{l}</span></div>)}
            </div>
          </div>
        ))}
      </div>
    </Board>
  );
}

const ctas: [string, string, string][] = [
  ["Landing", "Find what's viral", "Firecrawl reads the site. Opens Reading your site."],
  ["Reading your site", "Looks right, find what's viral", "YouTube search runs, no sign-in. Opens First look."],
  ["First look", "Continue with One", "Opens One Connect: sign in, pick a space, connect Apify, X and YouTube."],
  ["One Connect", "Allow access to 3 apps", "Finishing screen, then back to Petri on What's viral."],
  ["What's viral", "A video card", "Opens Under the microscope for that video."],
  ["What's viral", "Make ours first", "Opens Make yours with the rising format."],
  ["What's viral", "Patterns", "Opens the 4 formats and the open one."],
  ["Under the microscope", "Make our version", "Opens Make yours based on this video."],
  ["Under the microscope", "Book Luke for one", "Opens Creators with Luke picked."],
  ["Make yours", "Make it", "Spend check pop-up first. Asks Connect for Higgsfield the first time."],
  ["Spend check", "Make it · ~$3.40", "Runs on your accounts. Opens Your version is ready."],
  ["Your version is ready", "Download video / Copy", "Saves the file / copies a caption. Nothing is posted."],
  ["Your version is ready", "Track it", "Makes a Dub link and adds the video to Results."],
  ["Creators", "Find email", "Hunter pop-up: uses 1 credit, shows what's left."],
  ["Creators", "Write to 3", "Asks Connect for Gmail (draft only) the first time. Opens Drafts."],
  ["Drafts", "Save 2 drafts to Gmail", "Drafts appear in Gmail. Toast: nothing was sent."],
  ["Results", "Make 3 more / Book again", "Opens Make yours with new first lines / Drafts for Luke."],
];

export function W5() {
  return (
    <Board n="5" title="Every button, and what happens next." sub="No button posts, sends or spends on its own. Anything that costs money shows the cost first.">
      <div className="overflow-hidden rounded-[20px] border border-[#E6E4DE]">
        <div className="grid grid-cols-[300px_380px_1fr] gap-6 border-b border-[#E6E4DE] bg-[#F7F7F2] px-7 py-3"><Label>Screen</Label><Label>Button</Label><Label>What happens</Label></div>
        {ctas.map(([s, b, w], i) => (
          <div key={i} className="grid grid-cols-[300px_380px_1fr] items-center gap-6 border-b border-[#E6E4DE] px-7 py-3.5 text-[16px] last:border-0">
            <span className="text-[#57564F]">{s}</span>
            <span><span className="inline-flex rounded-[10px] bg-[#0B0C0A] px-3 py-1.5 text-[14px] font-medium text-white">{b}</span></span>
            <span>{w}</span>
          </div>
        ))}
      </div>
    </Board>
  );
}

export function W6() {
  const real: [string, string][] = [
    ["26 real videos", "Views, comments, likes, dates, creators and first lines. All pulled through treg."],
    ["Luke → Chandler → Luke", "Chandler's caption says \"Original: @lukebuildsai\". 8.8M, 7.7M, then Luke's 2.4M follow-up."],
    ["Sheila's 24×", "125.3K plays on a 5,244-follower TikTok account."],
    ["Pattern counts", "Counted from the 26 videos: 5 of the top 10 ask for a comment, about 1 comment per 110 views."],
    ["Your site and Connect copy", "withone.ai's real words. Connect copy from core-ui."],
  ];
  const fake: [string, string][] = [
    ["×usual on Instagram and YouTube", "We didn't pull each creator's average yet. Shown to explain the idea."],
    ["412 videos, 31 viral, platform counts", "A full Apify run would give the real totals."],
    ["Emails, Hunter credits, budgets", "Masked and made up. No lookups were run."],
    ["Results screen", "Sign-ups, clicks and costs are examples of what Dub and PostHog would show."],
    ["The made video", "Frames drawn from One's real screens, not generated yet."],
  ];
  return (
    <Board n="6" title="What's real, what's an example." sub="Real data cost $0.001 in total (one YouTube search). Instagram and TikTok searches were free. Instagram and TikTok cover images are signed links that stop working around 23 to 26 Dec.">
      <div className="grid grid-cols-2 gap-8">
        {[["Real", real, "#E9F2EC", "#2F6A4C"], ["Example", fake, "#F6EEE6", "#8A5A3B"]].map(([k, rows, bg, ink]) => (
          <div key={k as string} className="rounded-[20px] border border-[#E6E4DE] p-7">
            <span className="inline-flex rounded-[8px] px-2.5 py-1 font-mono text-[13px] uppercase tracking-[0.05em]" style={{ background: bg as string, color: ink as string }}>{k as string}</span>
            {(rows as [string, string][]).map(([a, b]) => <div key={a} className="mt-5"><div className="text-[19px] font-bold tracking-[-0.01em]">{a}</div><div className="mt-1 text-[16px] leading-[24px] text-[#57564F]">{b}</div></div>)}
          </div>
        ))}
      </div>
      <div className="mt-10 flex items-center gap-5 rounded-[20px] bg-[#F7F7F2] p-6">
        {["lukebuildsai", "chandlerintelligence", "sheilamaharani14", "anmoltalksgrowthh"].map((h) => <img key={h} src={byHandle(h).poster} className="h-[96px] w-[54px] rounded-[8px] object-cover" alt="" />)}
        <div className="text-[16px] leading-[24px] text-[#57564F]">Every video on the design boards is a real post with its real numbers. Only the ×usual badges on Instagram and YouTube are examples.</div>
      </div>
    </Board>
  );
}
export { ArrowDown };

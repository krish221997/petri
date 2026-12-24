import { ArrowRight, BookmarkSimple, CaretDown, ChatCircle, Eye, InstagramLogo, Lightning, Play, ShareFat, Timer, TrendUp } from "@phosphor-icons/react";
import { Avatar, Button, Card, Chip, F, FORMAT_NAME, HERO, Label, Page, SectionHead, Thumb, V, VIRAL_TABS, ago, date, k, n, type FVideo } from "../../components/shell";
import { RiseChart } from "../../components/rise";

const clip = (s: string, m: number) => (s.length > m ? s.slice(0, m - 1).replace(/[\s,.]+\S*$/, "") + "…" : s);
const P_NAME: Record<string, string> = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube" };

function Tile({ v }: { v: FVideo }) {
  return (
    <div className="flex flex-col">
      <Thumb v={v} w={188} />
      <div className="mt-2.5 flex items-center gap-1.5">
        <Avatar v={v} size={18} />
        <span className="truncate text-13 font-medium">@{v.handle}</span>
      </div>
      <div className="mt-1 h-[38px] overflow-hidden text-13 leading-[19px] text-muted">{clip(v.hook, 50)}</div>
      <div className="mt-1.5 whitespace-nowrap text-12 text-faint">
        <span className="tnum">{ago(v.days)}</span>
      </div>
    </div>
  );
}

export function Feed() {
  const vids = F.videos.slice().sort((a, b) => (b.over ?? 0) - (a.over ?? 0));
  const rising = F.videos.filter((v) => v.rising).sort((a, b) => b.perDay - a.perDay);
  const count = (p: string) => F.videos.filter((v) => v.platform === p).length;
  return (
    <Page active="viral">
      <SectionHead
        crumbs={["What's viral", "Feed"]}
        title="What's viral in AI agents"
        sub={`${F.videos.length} videos rose far above their creator's usual since 23 Sep. Checked today at 06:00.`}
        tabs={VIRAL_TABS}
        tab="Feed"
        right={<><Button kind="line" size="sm">Last 90 days <CaretDown size={12} /></Button><Button kind="line" size="sm">AI agents <CaretDown size={12} /></Button></>}
      />
      <div className="mx-auto max-w-[1280px] px-8 py-6">
        <Card className="flex items-center gap-5 p-4">
          <div className="flex w-[180px] shrink-0 flex-col">
            <span className="flex items-center gap-1.5 text-13 font-semibold"><TrendUp size={14} weight="bold" /> Rising now</span>
            <span className="mt-1 text-12 text-muted">Under 14 days old and still climbing fast.</span>
          </div>
          {rising.map((v) => (
            <div key={v.id} className="flex min-w-0 flex-1 items-center gap-3 border-l border-line pl-5">
              <Thumb v={v} w={58} over={false} meta={false} />
              <div className="min-w-0">
                <div className="truncate text-13 font-medium">@{v.handle}</div>
                <div className="tnum text-[20px] font-semibold leading-[26px] tracking-[-0.02em]">{k(v.perDay)}<span className="text-13 font-normal text-muted"> a day</span></div>
                <div className="tnum text-12 text-faint">{k(v.views)} in {Math.max(1, Math.round(v.days))} {Math.round(v.days) <= 1 ? "day" : "days"}</div>
              </div>
            </div>
          ))}
        </Card>
        <div className="mt-6 flex items-center gap-2">
          <Chip tone="ink">All {F.videos.length}</Chip>
          {["instagram", "youtube", "tiktok"].map((p) => <Chip key={p}>{P_NAME[p]} {count(p)}</Chip>)}
          <span className="mx-2 h-4 w-px bg-line" />
          {F.formats.map((f) => <Chip key={f.id} tone="soft">{FORMAT_NAME[f.id]} {f.n}</Chip>)}
          <span className="ml-auto flex items-center gap-1 text-13 text-muted">Sorted by × usual <CaretDown size={12} /></span>
        </div>
        <div className="mt-5 grid grid-cols-6 gap-x-[19px] gap-y-7">
          {vids.map((v) => <Tile key={v.id} v={v} />)}
        </div>
      </div>
    </Page>
  );
}

const BEATS = [
  { t: [0, 1.8], name: "Claim", tone: "#0B0C0A" },
  { t: [1.8, 8], name: "Promise", tone: "#57564F" },
  { t: [8.3, 33], name: "Steps", tone: "#8F8B80" },
  { t: [33.1, 53.6], name: "The trick", tone: "#447D5D" },
  { t: [54.1, 62], name: "Ask", tone: "#8A5A3B" },
];
const LINES: [number, string, number][] = [
  [0, "Claude just killed YouTube.", 0],
  [1.8, "So you can now connect Claude to YouTube and it runs your entire channel for you.", 1],
  [5.5, "So here's exactly how to set it up in the next 30 seconds.", 1],
  [8.4, "First, you want to go over to Claude, choose code, then paste in this link and say install this skill.", 2],
  [13.6, "This is going to give Claude 12 YouTube skills and every single one does a different job.", 2],
  [18.1, "So now just ask it for a video and it writes the entire script, gives you 10 titles using 30 proven formulas, and even makes three thumbnails to test.", 2],
  [33.2, "And now, here's the trick.", 3],
  [34.4, "You want to go to customize, then connectors and connect to Google Chrome.", 3],
  [45.3, "Claude then goes through every video on your channel, finds the exact moment viewers click away and fixes it in your next script…", 3],
  [54.1, "So if you want the full guide on exactly how to set this up, just follow me and drop tube in the comments.", 4],
];
const ts = (s: number) => `0:${String(Math.floor(s)).padStart(2, "0")}`;

export function Breakdown() {
  const v = V(HERO);
  const fam = ["DerFZ3CuwUH", "De7V3pbTWX6", HERO].map(V);
  const sp = F.space;
  const reasons: [string, string, string][] = [
    ["A big claim in 1.8 seconds", "“Claude just killed YouTube.” Two famous names, one bold verb, before anyone can scroll.", `The same opener got @ai.zygis ${k(fam[0].views)} on 19 Oct.`],
    ["A promise with a clock", "“Set it up in the next 30 seconds.” The viewer knows the payoff and how long it takes.", "Said at 0:05, before the first step."],
    ["A number every 5 seconds", "12 skills, 10 titles, 30 formulas, 3 thumbnails, 5 Shorts. Specific numbers read as proof.", "5 numbers between 0:08 and 0:33."],
    ["The best part held back", "At 0:33: connect Chrome and Claude finds the exact second viewers leave. It saves the most useful part for the end.", `${Math.round(v.secs!)} seconds long: ${Math.round(v.secs!) - sp.medianSecs} more than the middle reel in your space.`],
    ["A one-word ask", "“Drop TUBE in the comments.” A one-word reply is the easiest thing a viewer can do, and he sends the guide back.", `${n(v.comments!)} comments, ${v.cpk} per 1,000 views.`],
  ];
  const facts: [React.ReactNode, string, string, string?][] = [
    [<Eye size={14} />, "Views to date", n(v.views)],
    [<Timer size={14} />, "Posted", "15 Dec, 7 days ago"],
    [<Lightning size={14} />, "Views a day", n(v.perDay), "On average since it went up"],
    [<TrendUp size={14} />, "× his usual", `${v.over}×`, `He usually gets ${k(v.usual!)} (median of his recent reels)`],
    [<ChatCircle size={14} />, "Comments", n(v.comments!), `${v.cpk} per 1,000 views · space ${sp.medianCpk}`],
    [<ShareFat size={14} />, "Shares", n(v.shares!), `${v.spk} per 1,000 views · space ${sp.medianSpk}`],
  ];
  return (
    <Page active="viral">
      <SectionHead
        crumbs={["What's viral", "Feed", "Claude just killed YouTube"]}
        title="Why “Claude just killed YouTube” went viral"
        sub={<span className="flex items-center gap-2"><Avatar v={v} size={18} /> {`@pedrambuilds on Instagram · ${Math.round(v.secs!)} seconds · ${FORMAT_NAME[v.format]}`}</span>}
        tabs={VIRAL_TABS}
        tab="Feed"
        right={<><Button kind="line" size="sm"><BookmarkSimple size={14} /> Save</Button><Button kind="line" size="sm">Ask Pedram for a video</Button><Button size="sm">Make our version <ArrowRight size={13} weight="bold" /></Button></>}
      />
      <div className="mx-auto grid max-w-[1280px] grid-cols-[300px_minmax(0,1fr)_320px] gap-6 px-8 py-6">
        <div>
          <div className="relative">
            <Thumb v={v} w={300} over={false} meta={false} />
            <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90"><Play size={22} weight="fill" className="text-[#0B0C0A]" /></span>
          </div>
          <div className="mt-3 flex h-2 gap-[2px] overflow-hidden rounded-full">
            {BEATS.map((b) => <span key={b.name} style={{ flex: b.t[1] - b.t[0], background: b.tone }} />)}
          </div>
          <div className="mt-2 grid grid-cols-5 text-[11px] text-muted">
            {BEATS.map((b) => <span key={b.name}>{b.name}</span>)}
          </div>
          <div className="mt-4 flex items-center gap-2 text-13 text-muted"><InstagramLogo size={14} /> Open on Instagram</div>
          <Card className="mt-5 p-4">
            <div className="flex items-center gap-2.5">
              <Avatar v={v} size={36} />
              <div className="min-w-0">
                <div className="text-[14px] font-semibold">Pedram</div>
                <div className="text-12 text-muted">@pedrambuilds · {n(F.creators.pedrambuilds.followers!)} followers</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-12">
              <div className="rounded-panel bg-ground px-2.5 py-2"><div className="text-faint">Usually gets</div><div className="tnum text-[14px] font-semibold">{k(v.usual!)}</div></div>
              <div className="rounded-panel bg-ground px-2.5 py-2"><div className="text-faint">Best this quarter</div><div className="tnum text-[14px] font-semibold">{k(v.views)}</div></div>
            </div>
            <div className="mt-3 text-12 text-muted">No email on his profile. Website: pedramai.com</div>
            <Button kind="line" size="sm" className="mt-2 w-full">Find his email with Hunter</Button>
          </Card>
        </div>

        <div className="min-w-0">
          <Label>Why it worked</Label>
          <div className="mt-3 flex flex-col gap-2.5">
            {reasons.map(([t, d, e], i) => (
              <Card key={t} className="flex gap-4 p-4">
                <span className="tnum mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-12 font-semibold text-white" style={{ background: BEATS[i].tone }}>{i + 1}</span>
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold">{t}</div>
                  <div className="mt-1 text-[14px] leading-[21px] text-muted">{d}</div>
                  <div className="mt-2 text-13 text-ink">{e}</div>
                </div>
              </Card>
            ))}
          </div>
          <Label className="mt-6">What he says</Label>
          <Card className="mt-3 divide-y divide-line">
            {LINES.map(([t, line, b]) => (
              <div key={t} className="flex gap-3 px-4 py-2.5 text-[14px] leading-[21px]">
                <span className="tnum w-9 shrink-0 font-mono text-12 leading-[21px] text-faint">{ts(t)}</span>
                <span className="mt-[7px] h-2 w-2 shrink-0 rounded-full" style={{ background: BEATS[b].tone }} />
                <span className={b === 0 ? "font-semibold" : ""}>{line}</span>
              </div>
            ))}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            {facts.map(([ic, l, val, note]) => (
              <div key={l} className="border-b border-line px-4 py-3 last:border-0">
                <div className="flex items-center gap-2 text-13 text-muted">{ic}{l}<span className="tnum ml-auto text-[15px] font-semibold text-ink">{val}</span></div>
                {note && <div className="mt-0.5 text-12 text-faint">{note}</div>}
              </div>
            ))}
          </Card>
          <Card className="p-4">
            <div className="text-[14px] font-semibold">Same idea, three separate reels</div>
            <div className="mt-1 text-12 text-muted">Each one was posted on its own. Views are each reel's total so far.</div>
            <div className="mt-3 flex flex-col gap-3">
              {fam.map((f) => (
                <div key={f.id} className="flex items-center gap-3">
                  <Thumb v={f} w={40} over={false} meta={false} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-13 font-medium">{clip(f.hook, 34)}</div>
                    <div className="tnum text-12 text-muted">@{f.handle} · {date(f.posted)}</div>
                  </div>
                  <div className="text-right">
                    <div className="tnum text-13 font-semibold">{k(f.views)}</div>
                    <div className="tnum text-12 text-faint">{f.over}×</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 border-t border-line pt-3 text-13">5.64M views between them. None of the 55 reels we checked used it to sell a product like yours.</div>
          </Card>
        </div>
      </div>
    </Page>
  );
}

const RECIPE: Record<string, string[]> = {
  connect: ["Claim: “Claude just killed [app]”", "Promise: set it up in 30 seconds", "Steps with numbers", "One trick saved for the end", "Comment a word"],
  agents: ["Show the agents working, no talking", "A real job: ads, sales, email", "On-screen text carries the story", "Ask: would you trust this?"],
  list: ["“Comment X and I'll send you…”", "N free tools, one per beat", "Screen recording with captions", "Link in DMs, not in bio"],
  versus: ["Name the rivals in the first line", "One clear winner", "Quick cuts between the two", "Ask which one they use"],
};

export function Formats() {
  return (
    <Page active="viral">
      <SectionHead crumbs={["What's viral", "Formats"]} title="The 4 formats behind what's viral" sub="Grouped by what the creator says and how the video is built, from transcripts and captions." tabs={VIRAL_TABS} tab="Formats" />
      <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-8 py-6">
        {F.formats
          .slice()
          .sort((a, b) => (a.id === "connect" ? -1 : b.id === "connect" ? 1 : b.views - a.views))
          .map((f) => {
            const vs = f.ids.map(V).sort((a, b) => b.views - a.views);
            const ovs = vs.map((x) => x.over).filter(Boolean) as number[];
            const med = ovs.sort((a, b) => a - b)[Math.floor(ovs.length / 2)];
            return (
              <Card key={f.id} className="grid grid-cols-[300px_minmax(0,1fr)_auto] items-center gap-8 p-5">
                <div>
                  {f.id === "connect" && <Chip tone="rise" className="mb-2">Best fit for One</Chip>}
                  <div className="text-[20px] font-semibold tracking-[-0.01em]">{FORMAT_NAME[f.id]}</div>
                  <div className="tnum mt-1 text-13 text-muted">{f.n} videos · {k(f.views)} views · usually {med}× the creator's usual</div>
                  <ol className="mt-3 flex flex-col gap-1 text-13">
                    {RECIPE[f.id].map((r, i) => <li key={r} className="flex gap-2"><span className="tnum w-3 text-faint">{i + 1}</span>{r}</li>)}
                  </ol>
                </div>
                <div className="flex gap-3 overflow-hidden">
                  {vs.slice(0, 6).map((x) => <Thumb key={x.id} v={x} w={104} />)}
                </div>
                <div className="flex flex-col gap-2">
                  <Button size="sm">Make this format</Button>
                  <Button kind="line" size="sm">See all {f.n}</Button>
                </div>
              </Card>
            );
          })}
      </div>
    </Page>
  );
}

export function Method() {
  const sp = F.space;
  const steps: [string, string, string, string][] = [
    ["Learn your space", "Reads your whole site with Firecrawl: product pages, use cases, docs, blog.", "1,706 pages mapped, 87 read", "AI agents, Claude Code, MCP, connectors"],
    ["Search 5 platforms", "Instagram and TikTok through Apify, YouTube, X and LinkedIn. Only videos posted in the window.", `${sp.checked} reels since ${date(sp.since)}`, "Window: last 90 days. Never older than 180."],
    ["Compare with the creator", "For each video, Petri reads the creator's recent reels and takes the middle value. That is their usual.", `Pedram usually gets ${k(V(HERO).usual!)}`, "Pinned reels and ones under a day old don't count."],
    ["Keep what broke out", "5× or more above their usual, and at least 100K views. Rising: under 14 days old and 50K+ views a day.", `${F.videos.length} kept · ${F.videos.filter((v) => v.rising).length} rising`, "A big account with a normal video is not viral."],
    ["Leave out the noise", "Off-topic, other languages, paid partnerships and reposts of the same audio.", `${sp.filtered.length} left out`, sp.filtered.slice(0, 3).map((f) => `@${f.handle}: ${f.why.toLowerCase()}`).join(" · ")],
    ["Group into formats", "Transcripts and captions are grouped by what is said and how the video is built.", `${F.formats.length} formats`, "Each format comes with a recipe you can copy."],
  ];
  return (
    <Page active="viral">
      <SectionHead crumbs={["What's viral", "How Petri picks"]} title="How Petri picks what's viral" sub="The same steps run every morning at 06:00. Nothing here is a guess: every number links back to the video it came from." tabs={VIRAL_TABS} tab="How Petri picks" />
      <div className="mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)_380px] gap-6 px-8 py-6">
        <div className="flex flex-col gap-2.5">
          {steps.map(([t, d, num, note], i) => (
            <Card key={t} className="grid grid-cols-[32px_minmax(0,1fr)_220px] gap-4 p-4">
              <span className="tnum flex h-7 w-7 items-center justify-center rounded-full bg-ink text-12 font-semibold text-ground">{i + 1}</span>
              <div>
                <div className="text-[15px] font-semibold">{t}</div>
                <div className="mt-1 text-[14px] leading-[21px] text-muted">{d}</div>
                <div className="mt-1.5 text-12 text-faint">{note}</div>
              </div>
              <div className="tnum self-center text-right text-[15px] font-semibold">{num}</div>
            </Card>
          ))}
        </div>
        <div className="flex flex-col gap-4">
          <Card className="overflow-hidden">
            <div className="border-b border-line px-4 py-3 text-[14px] font-semibold">What “5× usual” looks like</div>
            <RiseChart w={378} h={260} thumb={[18, 34]} pad={{ l: 44, r: 16, t: 20, b: 34 }} />
          </Card>
          <Card className="p-4">
            <div className="text-[14px] font-semibold">Your settings</div>
            {[["Window", "Last 90 days"], ["Viral when", "5× usual and 100K+ views"], ["Platforms", "Instagram, TikTok, YouTube, X, LinkedIn"], ["Languages", "English"], ["Check every", "Day at 06:00"]].map(([a, b]) => (
              <div key={a} className="flex items-center justify-between border-b border-line py-2.5 text-13 last:border-0">
                <span className="text-muted">{a}</span><span className="flex items-center gap-1">{b} <CaretDown size={11} className="text-faint" /></span>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </Page>
  );
}

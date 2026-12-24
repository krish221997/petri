import { ArrowRight, ArrowSquareOut, BookmarkSimple, CaretDown, Check as CheckIcon, Play, SlidersHorizontal, Warning } from "@phosphor-icons/react";
import { Avatar, BREAKOUTS, Btn, C, COUNTRY, CREATORS, Dot, Flag, Header, History, Label, Logo, Page, ago, cover, k, mmss, mult, n, type Creator } from "./kit";

/* ───────────── Your apps ───────────── */
type AppRow = { id: string; name: string; tone: "ok" | "warn" | "bad" | "off"; status: string; use: string; today: string; act?: string };
const JOBS: [string, AppRow[]][] = [
  ["Read your site", [
    { id: "firecrawl", name: "Firecrawl", tone: "warn", status: "Not in your grant", use: "Maps your site and reads its pages", today: "3 pages read today, on Petri’s key", act: "Add on One" },
  ]],
  ["Find videos and creators", [
    { id: "youtube", name: "YouTube", tone: "ok", status: "Connected", use: "Searches Shorts and measures channels", today: "Every call worked today" },
    { id: "apify", name: "Apify", tone: "ok", status: "Connected", use: "Runs the Instagram and TikTok readers", today: "3 runs today. 2 were cut off at 30 seconds. Fixed." },
    { id: "x", name: "X", tone: "bad", status: "Out of credits", use: "Searches posts with video", today: "X answered “credits depleted”", act: "Top up on X" },
  ]],
  ["Make your version", [
    { id: "claude", name: "Claude Code", tone: "ok", status: "On this computer", use: "Writes scripts and checks topics", today: "Runs on your own plan" },
    { id: "elevenlabs", name: "ElevenLabs", tone: "ok", status: "Connected", use: "Reads your script aloud", today: "Nothing read yet" },
    { id: "higgsfield", name: "Higgsfield", tone: "warn", status: "Connected", use: "Makes video clips", today: "Price check failed: model not found", act: "Retry" },
  ]],
  ["Reach creators", [
    { id: "gmail", name: "Gmail", tone: "ok", status: "Connected", use: "Saves drafts to creators. Never sends.", today: "No drafts yet" },
    { id: "hunter", name: "Hunter", tone: "ok", status: "Connected", use: "Finds work emails from a creator’s site", today: "1 search, yesterday" },
  ]],
  ["Measure what you post", [
    { id: "dub", name: "Dub", tone: "ok", status: "Connected", use: "Short links that count clicks", today: "Not used yet" },
    { id: "posthog", name: "PostHog", tone: "ok", status: "Connected", use: "Counts signups from those links", today: "16 reads, all worked" },
  ]],
];
const LOG: [string, string, string, string, boolean][] = [
  ["2:03 pm", "apify", "Read creators’ recent Instagram reels", "Cut off by One at 30.7 s", false],
  ["2:02 pm", "apify", "Searched TikTok", "Cut off by One at 31.0 s", false],
  ["2:02 pm", "apify", "Searched Instagram hashtags", "90 posts, 24 videos, 8.0 s", true],
  ["2:02 pm", "x", "Searched X", "Out of credits", false],
  ["1:57 pm", "firecrawl", "Read /, /pricing, /about", "3 pages", true],
  ["1:56 pm", "firecrawl", "Mapped getnummo.com", "1,585 pages", true],
];

export function Apps() {
  return (
    <Page>
      <Header sec="apps" />
      <div className="px-14 pb-16 pt-11">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-[40px] font-semibold leading-[46px] tracking-[-0.035em]">Your apps</h1>
            <p className="mt-2 text-[16px] text-muted">Petri works only through the apps you allowed on One. Each one is used for the job beside it, nothing else.</p>
          </div>
          <Btn kind="secondary"><img src="/logos/logo-light.svg" alt="" className="h-4 w-4" /> Change apps on One <ArrowSquareOut size={13} /></Btn>
        </div>

        <div className="mt-8 flex items-center gap-4 rounded-card bg-amberbg px-5 py-4">
          <Warning size={18} weight="fill" className="shrink-0 text-amber" />
          <div className="text-[14px] leading-[21px]"><span className="font-semibold text-ink">Firecrawl didn’t join your grant.</span> <span className="text-muted">One returned you without it, twice. Petri reads your site on its own key until you add it.</span></div>
          <Btn size="sm" kind="ink" className="ml-auto">Add Firecrawl on One</Btn>
        </div>

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)_400px] gap-12">
          <div className="flex flex-col gap-8">
            {JOBS.map(([job, rows]) => (
              <section key={job}>
                <Label>{job}</Label>
                <div className="mt-2 overflow-hidden rounded-card border border-line bg-white">
                  {rows.map((a, i) => (
                    <div key={a.id} className={`grid grid-cols-[36px_150px_minmax(0,1fr)_minmax(0,1fr)_130px] items-center gap-4 px-5 py-4 ${i ? "border-t border-line" : ""}`}>
                      <Logo id={a.id} size={18} />
                      <div>
                        <div className="text-[15px] font-semibold">{a.name}</div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted"><Dot tone={a.tone} />{a.status}</div>
                      </div>
                      <div className="text-[14px] text-ink">{a.use}</div>
                      <div className={`text-[13px] ${a.tone === "bad" || a.tone === "warn" ? "text-amber" : "text-muted"}`}>{a.today}</div>
                      <div className="flex justify-end">{a.act ? <Btn size="sm" kind="secondary">{a.act}</Btn> : null}</div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
            <div className="text-[14px] text-muted">Also in your grant, unused by Petri: Apollo, Exa, LinkedIn, ZeroBounce.</div>
          </div>
          <div>
            <div className="flex items-baseline justify-between"><Label>Today’s calls</Label><span className="text-[13px] text-muted">from Petri’s log</span></div>
            <div className="mt-2 rounded-card border border-line bg-white">
              {LOG.map(([t, id, what, res, ok], i) => (
                <div key={i} className={`grid grid-cols-[28px_minmax(0,1fr)] gap-3 px-4 py-3.5 ${i ? "border-t border-line" : ""}`}>
                  <Logo id={id} size={14} />
                  <div className="min-w-0">
                    <div className="flex items-baseline justify-between gap-3"><span className="truncate text-[14px] font-medium">{what}</span><span className="shrink-0 font-mono text-[11px] text-faint">{t}</span></div>
                    <div className={`mt-0.5 text-[13px] ${ok ? "text-muted" : "text-amber"}`}>{res}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 text-[13px] text-muted">Petri never sees your passwords. One holds the keys.</div>
          </div>
        </div>
      </div>
    </Page>
  );
}

/* ───────────── shared bits ───────────── */
const PLAT = ({ on = "youtube" }: { on?: string }) => (
  <div className="flex items-center gap-1 rounded-control border border-line bg-white p-1">
    {[["all", "All apps"], ["youtube", "YouTube"], ["instagram", "Instagram"], ["tiktok", "TikTok"]].map(([id, label]) => (
      <span key={id} className={`flex items-center gap-1.5 rounded-[7px] px-3 py-1 text-[13px] ${id === on ? "bg-ink text-white" : "text-muted"}`}>
        {id !== "all" && <img src={`https://cdn.simpleicons.org/${id}/${id === on ? "FFFFFF" : "8F8B80"}`} alt="" className="h-3 w-3" />}{label}
      </span>
    ))}
  </div>
);
const FilterChip = ({ children }: { children: React.ReactNode }) => <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-strong bg-white px-3 text-[13px]">{children}<CaretDown size={10} className="text-faint" /></span>;

/* ───────────── First look ───────────── */
const FORMATS: { name: string; who: string[]; route: string }[] = [
  { name: "Budget my paycheck with me", who: ["alice abella", "Crystal"], route: "Film it yourself" },
  { name: "A money hack, hands and text only", who: ["Teo Fatherhood", "Well & Wise"], route: "Make it with AI" },
  { name: "A money rule, said to camera", who: ["Ray Fong", "Finance with ClearTax", "LifeWithCi"], route: "Ask a creator" },
  { name: "Apps to get, or an app roasted", who: ["Money with Meghna", "Caleb Hammer"], route: "Ask a creator" },
];

export function FirstLook() {
  const top = ["Teo Fatherhood", "alice abella", "Money with Meghna", "Well & Wise", "Crystal"].map(C);
  const hire = ["alice abella", "Ray Fong", "Teo Fatherhood", "Well & Wise"].map(C);
  return (
    <Page>
      <Header sec="viral" />
      <div className="px-14 pb-16 pt-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[13px] text-muted"><span>First look</span><span className="text-strong">/</span><span className="text-ink">Budgeting, last 90 days, US and India, English</span></div>
          <PLAT />
        </div>
        <h1 className="mt-6 max-w-[1050px] text-[52px] font-semibold leading-[58px] tracking-[-0.04em]">9 videos broke out in budgeting.<br /><span className="text-muted">Only 2 are about an app.</span></h1>
        <p className="mt-4 max-w-[760px] text-[18px] leading-[28px] text-muted">The other 7 are paycheck budgets, salary splits and quick money hacks, by creators with 440 to 86,500 followers.</p>
        <div className="mt-7 flex flex-wrap items-baseline gap-x-10 gap-y-2 border-y border-line py-4 text-[15px]">
          {[["286", "videos checked"], ["23", "creators measured"], ["9", "breakouts"], ["6", "dropped after a check"], ["4,481", "views, the middle video"], ["1.1%", "liked, the middle video"]].map(([a, b]) => (
            <span key={b}><span className="tnum font-semibold">{a}</span> <span className="text-muted">{b}</span></span>
          ))}
        </div>

        <div className="mt-10 flex items-baseline justify-between"><h2 className="text-[22px] font-semibold tracking-[-0.02em]">Biggest breakouts</h2><span className="text-[14px] text-muted">× = views ÷ that creator’s usual</span></div>
        <div className="mt-4 grid grid-cols-5 gap-5">
          {top.map((c) => (
            <div key={c.k}>
              <div className="relative overflow-hidden rounded-card bg-ink" style={{ aspectRatio: "9 / 16" }}>
                <img src={cover(c.vid)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-[14px] font-semibold">{mult(c.mult)}</span>
              </div>
              <div className="mt-3 line-clamp-2 text-[15px] font-semibold leading-[21px]">{c.title.replace(/#\S+/g, "").trim()}</div>
              <div className="mt-1 flex items-center gap-2 text-[13px] text-muted"><Avatar src={c.pic} size={18} /><span className="truncate">{c.name}</span><span className="ml-auto shrink-0">{k(c.views)}</span></div>
            </div>
          ))}
        </div>

        <div className="mt-12 grid grid-cols-[minmax(0,1fr)_420px] gap-14">
          <div>
            <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Formats that worked</h2>
            <div className="mt-3">
              {FORMATS.map((f) => {
                const cs = f.who.map(C);
                return (
                  <div key={f.name} className="grid grid-cols-[minmax(0,1fr)_200px_150px] items-center gap-6 border-b border-line py-4">
                    <div>
                      <div className="text-[16px] font-semibold">{f.name}</div>
                      <div className="mt-1 text-[13px] text-muted">{cs.map((c) => `${c.name} ${mult(c.mult)}`).join(" · ")}</div>
                    </div>
                    <div className="flex -space-x-2">{cs.map((c) => <img key={c.k} src={cover(c.vid)} alt="" className="h-[54px] w-[36px] rounded-[6px] border-2 border-ground object-cover" />)}</div>
                    <div className="text-right text-[13px] font-medium">{f.route}</div>
                  </div>
                );
              })}
            </div>
            <div className="mt-6 flex items-center gap-3 text-[14px] text-muted"><Warning size={16} className="text-amber" /> 6 more looked viral but failed a check, like 25,266 views with 0 likes. <span className="text-ink underline decoration-line underline-offset-4">See them</span></div>
          </div>
          <div className="flex flex-col gap-6">
            <div className="rounded-surface bg-ink p-7 text-white">
              <Label className="!text-[#A8A69E]">Petri suggests</Label>
              <div className="mt-3 text-[24px] font-semibold leading-[31px] tracking-[-0.02em]">A paycheck budget that ends on Nummo’s daily number.</div>
              <p className="mt-3 text-[14px] leading-[22px] text-[#D6D3CA]">It’s the format people react to most here: 4.2% and 5.6% liked the two paycheck videos, against 1.1% for the middle video.</p>
              <div className="mt-5 flex gap-2"><Btn>Make this <ArrowRight size={15} /></Btn><Btn kind="ghost" className="!text-white">Open the feed</Btn></div>
            </div>
            <div>
              <div className="flex items-baseline justify-between"><Label>Creators worth asking</Label><span className="text-[13px] text-muted">1K to 100K followers</span></div>
              <div className="mt-2">
                {hire.map((c) => (
                  <div key={c.k} className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 border-b border-line py-2.5">
                    <Avatar src={c.pic} size={32} />
                    <div className="min-w-0"><div className="truncate text-[14px] font-semibold">{c.name}</div><div className="truncate text-[12px] text-muted">{k(c.subs)} followers · {c.country ? COUNTRY[c.country] : "Region not listed"} · {c.p30} posts in 30 days</div></div>
                    <span className="tnum text-[14px] font-semibold">{mult(c.mult)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}

/* ───────────── The feed ───────────── */
export function Feed() {
  const c = C("alice abella");
  const queue = ["Teo Fatherhood", "alice abella", "Money with Meghna", "Well & Wise", "Crystal", "LifeWithCi", "Caleb Hammer", "Ray Fong", "Finance with ClearTax"].map(C);
  return (
    <Page>
      <Header sec="viral" />
      <div className="flex items-center justify-between border-b border-line bg-white px-8 py-3">
        <div className="flex items-center gap-1.5 text-[13px]">
          <span className="text-muted underline decoration-line underline-offset-4">What’s viral</span><span className="text-strong">/</span>
          <span className="text-muted underline decoration-line underline-offset-4">Breakouts</span><span className="text-strong">/</span><span>alice abella</span>
        </div>
        <div className="flex items-center gap-2"><PLAT /><FilterChip>Last 90 days</FilterChip><FilterChip>US, India</FilterChip><span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-strong bg-white px-3 text-[13px]"><SlidersHorizontal size={13} /> Filters</span></div>
      </div>
      <div className="grid flex-1 grid-cols-[230px_430px_minmax(0,1fr)] gap-0">
        <div className="border-r border-line bg-white px-4 py-5">
          <Label className="px-1">9 breakouts</Label>
          <div className="mt-3 flex flex-col gap-1">
            {queue.map((q) => (
              <div key={q.k} className={`flex items-center gap-3 rounded-[10px] p-1.5 ${q.k === c.k ? "bg-ground2" : ""}`}>
                <img src={cover(q.vid)} alt="" className="h-[52px] w-[30px] shrink-0 rounded-[5px] object-cover" />
                <div className="min-w-0"><div className="truncate text-[13px] font-medium">{q.name}</div><div className="tnum text-[12px] text-muted">{mult(q.mult)} · {k(q.views)}</div></div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col items-center justify-center bg-ground px-6 py-6">
          <div className="relative overflow-hidden rounded-[18px] bg-black" style={{ width: 382, height: 680 }}>
            <img src={cover(c.vid)} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 flex items-center justify-center"><span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-black/55"><Play size={26} weight="fill" className="ml-1 text-white" /></span></div>
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/70 to-transparent px-4 pb-3 pt-10 text-[12px] text-white">
              <img src="https://cdn.simpleicons.org/youtube/FFFFFF" alt="" className="h-3.5 w-3.5" /> Plays from YouTube<span className="ml-auto font-mono">{mmss(c.secs)}</span>
            </div>
          </div>
          <div className="mt-3 text-[12px] text-faint">↑ ↓ to move between breakouts</div>
        </div>
        <div className="bg-white px-10 py-7">
          <div className="flex items-center gap-3">
            <Avatar src={c.pic} size={44} />
            <div className="min-w-0">
              <div className="whitespace-nowrap text-[17px] font-semibold">{c.name} <span className="text-[14px] font-normal text-muted">{c.handle}</span></div>
              <div className="whitespace-nowrap text-[13px] text-muted">{k(c.subs)} subscribers · {COUNTRY[c.country!]} · posts daily</div>
            </div>
            <div className="ml-auto flex gap-2"><Btn size="sm" kind="secondary">Open on YouTube <ArrowSquareOut size={12} /></Btn><Btn size="sm" kind="secondary">Profile <ArrowSquareOut size={12} /></Btn></div>
          </div>
          <div className="mt-5 text-[22px] font-semibold leading-[29px] tracking-[-0.02em]">budget my paycheck with me!!</div>
          <div className="mt-2 flex flex-wrap gap-x-5 text-[14px] text-muted">
            <span><span className="tnum font-semibold text-ink">{n(c.views)}</span> views</span>
            <span><span className="tnum font-semibold text-ink">{k(c.likes!)}</span> likes</span>
            <span><span className="tnum font-semibold text-ink">{c.comments}</span> comments</span>
            <span>{mmss(c.secs)} long</span><span>posted {ago(c.at)}</span>
          </div>

          <div className="mt-6 grid grid-cols-[170px_minmax(0,1fr)] items-end gap-6 rounded-surface bg-ground px-6 py-5">
            <div>
              <div className="tnum text-[56px] font-semibold leading-[56px] tracking-[-0.05em]">148×</div>
              <div className="mt-2 text-[13px] leading-[19px] text-muted">her usual. Her other 29 videos have a middle of {n(c.usual)} views.</div>
            </div>
            <div><History c={c} w={430} h={84} /><div className="mt-1.5 flex justify-between font-mono text-[11px] text-faint"><span>30 videos ago</span><span>- - usual {k(c.usual)}</span><span>today</span></div></div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-x-10 gap-y-4">
            <div>
              <Label>Checks</Label>
              <div className="mt-2 flex flex-col gap-2.5 text-[14px] leading-[20px]">
                {[["People reacted", `${c.lr}% liked it. The middle video here: 1.1%.`], ["Enough history", "29 other videos in the last 30 days."], ["On topic, in English", "Tagged #budget and #paycheckbudget."]].map(([a, b]) => (
                  <div key={a} className="grid grid-cols-[20px_minmax(0,1fr)]"><CheckIcon size={15} weight="bold" className="mt-0.5 text-green" /><div><span className="font-semibold">{a}.</span> <span className="text-muted">{b}</span></div></div>
                ))}
              </div>
            </div>
            <div>
              <Label>It worked twice</Label>
              <div className="mt-2 text-[14px] leading-[21px] text-muted">Three days later she posted <span className="text-ink">“how much money i have saved!!”</span>: 69,593 views, 14× her usual. The format repeats.</div>
            </div>
          </div>

          <div className="mt-6 rounded-card border border-line p-5">
            <div className="flex items-baseline justify-between"><Label>Can you make one like it?</Label><span className="text-[12px] text-muted">from what Petri can see in the video</span></div>
            <div className="mt-2 text-[16px] font-semibold leading-[23px]">Film it yourself. A real person showing a real paycheck is the point. An AI face would lose that.</div>
            <div className="mt-4 flex gap-2"><Btn>Make yours <ArrowRight size={15} /></Btn><Btn kind="secondary">Ask alice for one</Btn><Btn kind="ghost"><BookmarkSimple size={15} /> Save</Btn></div>
          </div>
        </div>
      </div>
    </Page>
  );
}

/* ───────────── Creators ───────────── */
const ORDER: Record<Creator["status"], number> = { breakout: 0, check: 1, normal: 2 };
export function Creators() {
  const rows = [...CREATORS].sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.mult - a.mult);
  return (
    <Page>
      <Header sec="creators" />
      <div className="px-14 pb-16 pt-10">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-[40px] font-semibold leading-[46px] tracking-[-0.035em]">Creators</h1>
            <p className="mt-2 text-[16px] text-muted">Everyone Petri measured in budgeting, against their own last 30 videos.</p>
          </div>
          <PLAT />
        </div>
        <div className="mt-7 flex items-center gap-2">
          {[["All", 23], ["Breakouts", 9], ["Second look", 6], ["Normal for them", 8]].map(([a, b], i) => (
            <span key={a as string} className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-[14px] ${i === 0 ? "bg-ink text-white" : "border border-strong bg-white"}`}>{a as string} <span className={i === 0 ? "text-[#A8A69E]" : "text-faint"}>{b as number}</span></span>
          ))}
          <span className="mx-2 h-5 w-px bg-line" />
          <FilterChip>Any size</FilterChip><FilterChip>Any region</FilterChip><FilterChip>English</FilterChip><span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-dashed border-strong px-3 text-[13px] text-muted">+ Engagement</span><span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-dashed border-strong px-3 text-[13px] text-muted">+ Contact found</span>
          <span className="ml-auto text-[13px] text-muted">Sort: <span className="font-medium text-ink">× usual</span></span>
        </div>
        <div className="mt-5 overflow-hidden rounded-card border border-line bg-white">
          <div className="grid grid-cols-[230px_116px_86px_90px_minmax(0,1fr)_72px_68px_84px_172px] items-center gap-4 border-b border-line bg-ground px-5 py-3">
            {["Creator", "Region", "Followers", "Their usual", "Their on-topic video", "× usual", "Liked", "Posts 30d", ""].map((h, i) => <Label key={i} className={`whitespace-nowrap ${i >= 2 && i <= 7 && i !== 4 ? "text-right" : ""}`}>{h}</Label>)}
          </div>
          {rows.map((c) => (
            <div key={c.k} className="grid grid-cols-[230px_116px_86px_90px_minmax(0,1fr)_72px_68px_84px_172px] items-center gap-4 border-b border-line px-5 py-3 last:border-0">
              <div className="flex min-w-0 items-center gap-3"><Avatar src={c.pic} size={32} /><div className="min-w-0"><div className="truncate text-[14px] font-semibold">{c.name}</div><div className="flex items-center gap-1 truncate text-[12px] text-muted">{c.handle} <ArrowSquareOut size={10} /></div></div></div>
              <span className={`text-[13px] ${c.country ? "" : "text-faint"}`}>{c.country ? COUNTRY[c.country] : "Not listed"}</span>
              <span className="tnum text-right text-[14px]">{k(c.subs)}</span>
              <span className="tnum text-right text-[14px] text-muted">{k(c.usual)}</span>
              <div className="flex min-w-0 items-center gap-3"><img src={cover(c.vid)} alt="" className="h-[40px] w-[24px] shrink-0 rounded-[4px] object-cover" /><div className="min-w-0"><div className="truncate text-[13px]">{c.title.replace(/#\S+/g, "").trim()}</div><div className="tnum text-[12px] text-muted">{n(c.views)} views</div></div></div>
              <span className={`tnum text-right text-[15px] font-semibold ${c.status === "normal" ? "text-muted" : ""}`}>{mult(c.mult)}</span>
              <span className={`tnum text-right text-[13px] ${c.lr !== null && c.lr < 0.5 ? "text-amber" : ""}`}>{c.lr === null ? "hidden" : `${c.lr}%`}</span>
              <span className="tnum text-right text-[13px]">{c.p30}</span>
              <div className="flex justify-end">
                {c.status === "breakout" ? <Btn size="sm" kind="secondary">Ask for a video</Btn> : c.status === "check" ? <Flag>{c.comments !== null && c.comments <= 2 && (c.lr ?? 0) < 0.5 ? "Views, no reactions" : c.usual < 300 ? "Too little history" : "Few likes for the views"}</Flag> : <span className="text-[13px] text-faint">Normal for them</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Page>
  );
}

export const _a = { BREAKOUTS };

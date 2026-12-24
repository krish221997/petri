import { ArrowRight, Check, CircleNotch, LockSimple, MinusCircle } from "@phosphor-icons/react";
import { AppLogo, Button, F, HERO, Label, Logo, Ring, Thumb, V, k } from "../../components/shell";
import { RiseChart } from "../../components/rise";

function Steps({ at, night = false }: { at: number; night?: boolean }) {
  const s = ["Read your site", "First look", "Connect your tools"];
  return (
    <div className="flex items-center gap-5 text-13">
      {s.map((t, i) => (
        <span key={t} className={`flex items-center gap-2 ${i === at ? (night ? "text-[#F7F7F2]" : "text-ink") : night ? "text-[#77756D]" : "text-faint"}`}>
          <span className={`flex h-5 w-5 items-center justify-center rounded-full border text-[11px] ${i < at ? (night ? "border-[#F7F7F2] bg-[#F7F7F2] text-[#0B0C0A]" : "border-ink bg-ink text-ground") : i === at ? (night ? "border-[#F7F7F2]" : "border-ink") : night ? "border-[#3A3A36]" : "border-strong"}`}>
            {i < at ? <Check size={10} weight="bold" /> : i + 1}
          </span>
          {t}
        </span>
      ))}
    </div>
  );
}

const TREE: [string, string, number, number, string][] = [
  ["/", "Home", 1, 1, "read"],
  ["/products", "Products", 7, 7, "read"],
  ["/pricing", "Pricing", 1, 1, "read"],
  ["/use-cases", "Use cases", 33, 33, "read"],
  ["/connect", "Connect guides", 40, 12, "read"],
  ["/blog", "Blog", 148, 20, "latest"],
  ["/docs", "Docs", 224, 8, "sample"],
  ["/mcp", "MCP pages", 23, 3, "sample"],
  ["/about", "About, manifesto", 2, 2, "read"],
  ["/knowledge", "Action docs", 1185, 0, "skip"],
];

export function Reading() {
  const read = TREE.reduce((a, r) => a + r[3], 0);
  return (
    <div className="min-h-screen bg-ground">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-6 px-8">
        <Logo />
        <div className="ml-auto"><Steps at={0} /></div>
      </div>
      <div className="mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)_440px] gap-8 px-8 pb-12 pt-4">
        <div>
          <div className="overflow-hidden rounded-surface border border-line bg-card" style={{ boxShadow: "0 24px 60px -30px rgba(11,12,10,.3)" }}>
            <div className="flex h-10 items-center gap-2 border-b border-line bg-ground px-4">
              <span className="h-2.5 w-2.5 rounded-full bg-strong" /><span className="h-2.5 w-2.5 rounded-full bg-strong" /><span className="h-2.5 w-2.5 rounded-full bg-strong" />
              <span className="mx-auto flex h-6 w-[360px] items-center justify-center rounded-[6px] bg-card text-12 text-muted">withone.ai</span>
            </div>
            <div className="relative h-[560px] overflow-hidden">
              <img src="/shots/withone.png" alt="" className="absolute inset-x-0 top-0 w-full" />
              <div className="absolute inset-x-0 top-[58%] h-[2px] bg-green" style={{ boxShadow: "0 0 24px 6px rgba(68,125,93,.45)" }} />
              <div className="absolute inset-x-0 top-0 h-[58%]" style={{ background: "linear-gradient(to bottom, rgba(68,125,93,0), rgba(68,125,93,.10))" }} />
              <div className="absolute left-[7%] top-[22%] h-[17%] w-[52%] rounded-[8px] border-2 border-green" />
              <span className="absolute left-[7%] top-[18.6%] rounded-[4px] bg-green px-1.5 py-[1px] text-[11px] font-medium text-white">What it does</span>
              <div className="absolute left-[7%] top-[41%] h-[8%] w-[40%] rounded-[8px] border-2 border-green" />
              <span className="absolute left-[7%] top-[49.5%] rounded-[4px] bg-green px-1.5 py-[1px] text-[11px] font-medium text-white">Who it's for</span>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-3">
            {[
              ["/ home page", "reading"],
              ["/use-cases/usage-to-outreach", "read"],
              ["/products/connect", "read"],
              ["/connect/claude-code", "read"],
            ].map(([p, st]) => (
              <div key={p} className="flex items-center gap-2 rounded-panel border border-line bg-card px-3 py-2.5 text-12">
                {st === "reading" ? <CircleNotch size={13} className="text-green" /> : <Check size={13} weight="bold" className="text-green" />}
                <span className="truncate text-muted">{p}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <Label>Step 1 of 3</Label>
            <h1 className="mt-2 text-[28px] font-semibold leading-[34px] tracking-[-0.02em]">Reading all of withone.ai</h1>
            <p className="mt-1.5 text-[14px] leading-[21px] text-muted">Not just the home page. Petri maps every page, then reads the ones that say what you sell, who buys it and how you talk about it.</p>
          </div>
          <div className="rounded-card border border-line bg-card">
            <div className="flex items-center gap-2 border-b border-line px-4 py-3">
              <AppLogo k="firecrawl" size={16} />
              <span className="text-13 font-medium">Mapped 1,706 pages</span>
              <span className="text-13 text-muted">· reading {read}</span>
              <span className="ml-auto text-12 text-faint">38 seconds</span>
            </div>
            <div className="px-4 py-1.5">
              {TREE.map(([path, name, total, cnt, st]) => (
                <div key={path} className="flex items-center gap-3 border-b border-line py-2 text-13 last:border-0">
                  {st === "skip" ? <MinusCircle size={14} className="text-faint" /> : <Check size={14} weight="bold" className="text-green" />}
                  <span className="w-[92px] shrink-0 font-mono text-12 text-muted">{path}</span>
                  <span className="flex-1 text-ink">{name}</span>
                  <span className="tnum text-12 text-muted">
                    {st === "skip" ? `${n(total)} skipped` : st === "read" && cnt === total ? `${total === 1 ? "read" : `all ${total}`}` : `${cnt} of ${n(total)}`}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-line px-4 py-2.5 text-12 text-faint">Action docs are skipped: they describe other apps, not you.</div>
          </div>
          <div className="rounded-card border border-line bg-card p-4">
            <Label>What Petri learned</Label>
            <div className="mt-2 text-[14px] leading-[21px]"><span className="text-muted">You sell </span>one place for AI agents to use 600+ apps: one CLI, MCP and SDK, with sign-in, access and logs handled.</div>
            <div className="mt-2 text-[14px] leading-[21px]"><span className="text-muted">For </span>developers building agents in Claude Code, Cursor and Codex.</div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {["AI agents", "Claude Code", "MCP", "connectors", "automations", "n8n"].map((t) => <span key={t} className="rounded-full bg-ground2 px-2 py-0.5 text-12">{t}</span>)}
            </div>
            <div className="mt-3 text-13 text-muted">Others in your space: Composio, Pipedream, Arcade, Zapier</div>
          </div>
          <div className="flex gap-2">
            <Button className="flex-1">Looks right, find what's viral <ArrowRight size={14} weight="bold" /></Button>
            <Button kind="line">Edit</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
const n = (x: number) => x.toLocaleString("en-US");

export function FirstLook() {
  const hero = V(HERO);
  const fam = ["DerFZ3CuwUH", "De7V3pbTWX6", HERO];
  return (
    <div className="night min-h-screen">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center gap-6 px-8">
        <Logo white />
        <div className="ml-auto"><Steps at={1} night /></div>
      </div>
      <div className="mx-auto max-w-[1360px] px-8 pt-6">
        <div className="font-mono text-[11px] uppercase tracking-[.05em] text-[#77756D]">Your first look · AI agents · 23 Sep to today</div>
        <div className="mt-3 flex items-end gap-10">
          <h1 className="max-w-[760px] text-[52px] font-semibold leading-[56px] tracking-[-0.035em]">
            <span className="block">{F.space.viral} videos broke out</span>
            <span className="block text-[#77756D]">in your space this quarter.</span>
          </h1>
          <p className="mb-2 max-w-[420px] text-[16px] leading-[25px] text-[#A8A69E]">
            Out of {F.space.checked} we checked. Three of them used the same idea, at three different times, and it is the idea One sells.
          </p>
        </div>
      </div>
      <div className="mx-auto mt-6 max-w-[1360px] px-8">
        <div className="relative rounded-surface" style={{ background: "#121311", boxShadow: "inset 0 0 0 1px #262622" }}>
          <RiseChart w={1296} h={420} night label={fam} focus={fam} thumb={[32, 70]} />
        </div>
      </div>
      <div className="mx-auto grid max-w-[1360px] grid-cols-[1.25fr_1fr_1fr] gap-4 px-8 pb-12 pt-4">
        <div className="flex gap-5 rounded-surface p-5" style={{ background: "#F7F7F2", color: "#0B0C0A" }}>
          <Thumb v={hero} w={132} />
          <div className="flex min-w-0 flex-col">
            <div className="font-mono text-[11px] uppercase tracking-[.05em] text-[#8F8B80]">Copy this one first</div>
            <div className="mt-2 text-[22px] font-semibold leading-[27px] tracking-[-0.02em]">“Claude just killed YouTube.”</div>
            <div className="mt-2 text-13 text-[#57564F]">@pedrambuilds · {k(hero.views)} views in 7 days, {hero.over}× his usual</div>
            <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
              {["A big claim in 2 seconds", "Set up in 30 seconds", "Comment TUBE"].map((t) => <span key={t} className="rounded-full bg-[#ECEAE3] px-2 py-0.5 text-12">{t}</span>)}
            </div>
          </div>
        </div>
        <div className="rounded-surface p-5" style={{ background: "#171815", boxShadow: "inset 0 0 0 1px #2A2A27" }}>
          <div className="font-mono text-[11px] uppercase tracking-[.05em] text-[#77756D]">Why it fits One</div>
          <div className="mt-2 text-[16px] leading-[24px]">All three say “connect Claude to an app and it does the work”. 5.6M views between them. That is your product, told in their words.</div>
          <div className="mt-4 rounded-panel px-3 py-2.5 text-[15px] font-medium" style={{ background: "#232421" }}>Your first line: “Claude just got all your apps.”</div>
        </div>
        <div className="flex flex-col rounded-surface p-5" style={{ background: "#171815", boxShadow: "inset 0 0 0 1px #2A2A27" }}>
          <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[.05em] text-[#77756D]"><LockSimple size={11} /> The other 18, and who made them</div>
          <div className="mt-2 text-[15px] leading-[22px] text-[#A8A69E]">Connect your tools once to see every breakdown, reach the people who made them and make your version.</div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["firecrawl", "apify", "x", "youtube", "hunter", "gmail", "higgsfield", "elevenlabs", "dub", "posthog"].map((a) => (
              <span key={a} className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-white"><AppLogo k={a} size={14} /></span>
            ))}
          </div>
          <span className="mt-auto flex h-11 items-center justify-center gap-2 rounded-control bg-[#F7F7F2] pt-0 text-[14px] font-medium text-[#0B0C0A]" style={{ marginTop: 16 }}>
            <Ring size={16} white={false} /> Continue with One
          </span>
        </div>
      </div>
    </div>
  );
}

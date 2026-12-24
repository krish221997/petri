import { ArrowRight, Check, LockSimple, PencilSimple, Plus, X as XIcon, Sparkle } from "@phosphor-icons/react";
import { AppTile, Btn, Dish, OneRing, PlatformDot, Slide, Tag, VIDEOS, Wordmark, byHandle, fmt, isPhone } from "../components/kit";

function OnboardBar({ step }: { step: 1 | 2 }) {
  const steps = ["Your product", "What's viral", "Connect"];
  return (
    <header className="flex h-16 items-center gap-6 border-b border-line px-5 md:px-10">
      <Wordmark />
      <div className="mx-auto hidden items-center gap-2 md:flex">
        {steps.map((s, i) => (
          <span key={s} className="flex items-center gap-2 text-13">
            <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] ${i + 1 < step ? "bg-green text-white" : i + 1 === step ? "bg-ink text-ground" : "border border-strong text-faint"}`}>{i + 1 < step ? <Check size={10} weight="bold" /> : i + 1}</span>
            <span className={i + 1 === step ? "font-medium text-ink" : "text-muted"}>{s}</span>
            {i < 2 && <span className="mx-1 h-px w-8 bg-strong" />}
          </span>
        ))}
      </div>
      <span className="ml-auto text-13 font-medium text-ink md:ml-0">Sign in</span>
    </header>
  );
}

const keywords = ["ai agents", "mcp", "claude code", "ai automation", "agent permissions", "n8n"];

export function Reading() {
  const phone = isPhone();
  return (
    <div className="min-h-screen bg-ground">
      <OnboardBar step={1} />
      <div className="mx-auto grid max-w-[1320px] gap-6 px-4 py-6 md:grid-cols-[1.25fr_1fr] md:gap-10 md:px-10 md:py-10">
        <div>
          <div className="label text-faint">Reading your site</div>
          <h1 className="mt-2 text-[30px] font-bold leading-[1.05] tracking-[-0.035em] text-ink md:text-[40px]">Here's what we think you sell.</h1>
          <p className="mt-2 text-[15px] text-muted">Fix anything that's off. We use it to find your space.</p>
          <div className="relative mt-6 overflow-hidden rounded-surface border border-line bg-card" style={{ boxShadow: "var(--shadow)" }}>
            <div className="flex h-9 items-center gap-1.5 border-b border-line px-3">
              {[0, 1, 2].map((i) => <span key={i} className="h-2.5 w-2.5 rounded-full bg-strong" />)}
              <span className="mx-auto rounded-[6px] bg-ground2 px-3 py-0.5 font-mono text-11 text-muted">withone.ai</span>
            </div>
            <div className="relative">
              <img src="/shots/withone.png" alt="" className="block w-full" />
              <div className="absolute inset-x-0" style={{ top: "62%", height: 2, background: "var(--green)", boxShadow: "0 0 18px 4px rgba(68,125,93,.55)" }} />
              <div className="absolute inset-x-0 bottom-0" style={{ top: "62%", background: "rgba(247,247,242,.55)" }} />
              <div className="absolute rounded-[10px]" style={{ left: "7%", top: "17%", width: "48%", height: "28%", boxShadow: "0 0 0 2px var(--green)" }} />
              <div className="absolute" style={{ left: "7%", top: "11.5%" }}><Tag tone="green">What it does</Tag></div>
              <div className="absolute rounded-[10px]" style={{ left: "7%", top: "50%", width: "35%", height: "10%", boxShadow: "0 0 0 2px var(--indigo)" }} />
              <div className="absolute" style={{ left: "43.5%", top: "52%" }}><Tag tone="indigo">Who it's for</Tag></div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-13 text-muted">
            <AppTile k="firecrawl" size={24} radius={6} />
            <span>Firecrawl read 4 pages in 6 seconds</span>
            {["Home", "Pricing", "Docs", "Changelog"].map((p) => <span key={p} className="flex items-center gap-1 rounded-full border border-line bg-card px-2.5 py-0.5 text-12 text-ink"><Check size={10} weight="bold" className="text-green" />{p}</span>)}
          </div>
        </div>

        <div className="flex flex-col gap-3 md:pt-[86px]">
          <div className="rounded-surface border border-line bg-card p-5">
            <div className="flex items-center justify-between"><span className="label text-faint">What you sell</span><PencilSimple size={14} className="text-muted" /></div>
            <p className="mt-2 text-[22px] font-semibold leading-[29px] tracking-[-0.02em] text-ink">One is the connection you own between your AI agents and the apps they act on. Connect once, scope every action, keep the record.</p>
          </div>
          <div className="rounded-surface border border-line bg-card p-5">
            <div className="label text-faint">Who it's for</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {["Developers building agents", "Teams on Claude or ChatGPT", "Founders automating ops"].map((t) => <span key={t} className="rounded-full bg-indigobg px-3 py-1 text-13 font-medium text-indigo">{t}</span>)}
            </div>
          </div>
          <div className="rounded-surface border border-line bg-card p-5">
            <div className="flex items-center justify-between"><span className="label text-faint">Your space</span><span className="text-12 text-muted">We search these words</span></div>
            <div className="mt-3 flex flex-wrap gap-2">
              {keywords.map((k) => <span key={k} className="flex items-center gap-1.5 rounded-[8px] border border-strong bg-ground px-2.5 py-1 font-mono text-12 text-ink">{k}<XIcon size={10} className="text-faint" /></span>)}
              <span className="flex items-center gap-1 rounded-[8px] border border-dashed border-strong px-2.5 py-1 text-12 text-muted"><Plus size={10} />Add</span>
            </div>
            <div className="mt-4 flex items-center gap-2 text-13 text-muted">Also watch rivals: {["Composio", "Zapier", "n8n", "Pipedream"].map((r) => <span key={r} className="font-medium text-ink">{r}</span>)}</div>
          </div>
          <div className="mt-2 flex flex-col gap-2 md:flex-row md:items-center">
            <Btn size="lg" className={phone ? "w-full" : ""}>Looks right, find what's viral <ArrowRight size={16} weight="bold" /></Btn>
            <span className="text-13 text-muted md:ml-3">Free. Takes about 15 seconds.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const yt = VIDEOS.filter((v) => v.platform === "youtube").sort((a, b) => b.views - a.views).slice(0, 6);
const locked = [byHandle("lukebuildsai"), byHandle("androo.agi"), byHandle("chandlerintelligence"), byHandle("sheilamaharani14"), byHandle("opusjake")];

export function FirstLook() {
  const phone = isPhone();
  return (
    <div className="min-h-screen bg-ground">
      <OnboardBar step={2} />
      <div className="mx-auto max-w-[1320px] px-4 py-6 md:px-10 md:py-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end">
          <div>
            <div className="label text-faint">Your space · AI agents · last 90 days</div>
            <h1 className="mt-2 max-w-[760px] text-[32px] font-bold leading-[1.04] tracking-[-0.04em] text-ink md:text-[52px]">412 short videos about AI agents. <span className="text-green">31 went viral.</span></h1>
          </div>
          <div className="flex flex-wrap gap-2 md:ml-auto md:justify-end">
            {[["youtube", "79", true], ["tiktok", "143", false], ["instagram", "168", false], ["x", "14", false], ["linkedin", "8", false]].map(([p, n, open]) => (
              <span key={p as string} className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-13 ${open ? "border-strong bg-card text-ink" : "border-line text-muted"}`}>
                <PlatformDot p={p as string} size={18} />{n}{!open && <LockSimple size={11} />}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_380px]">
          <div className="relative overflow-hidden rounded-surface border border-line bg-card" style={{ height: phone ? 720 : 640 }}>
            <Dish size={phone ? 640 : 900} style={{ left: phone ? -130 : 30, top: phone ? 40 : -140 }} />
            <div className="absolute left-5 top-5 flex items-center gap-2"><Tag tone="green">Free look</Tag><span className="text-13 text-muted">YouTube, sorted by views</span></div>
            <div className={`absolute ${phone ? "left-4 right-4 top-14 grid grid-cols-3 gap-3" : "left-6 right-6 top-16 grid grid-cols-6 gap-4"}`}>
              {yt.map((v) => (
                <div key={v.id} className="relative">
                  <Slide v={v} w={phone ? 104 : 120} className="!relative" />
                  <div className="mt-3 text-12 font-medium leading-[16px] text-ink">{v.hook.length > 52 ? v.hook.slice(0, 50) + "…" : v.hook}</div>
                  <div className="mt-1 text-11 text-muted">{v.name}</div>
                </div>
              ))}
            </div>
            <div className={`absolute ${phone ? "left-4 right-4 top-[470px]" : "left-6 right-6 top-[380px]"}`}>
              <div className="flex items-center gap-2"><LockSimple size={14} className="text-muted" /><span className="text-13 font-medium text-ink">Your biggest ones are on Instagram and TikTok</span></div>
              <div className="relative mt-3 flex gap-4 overflow-hidden">
                {locked.slice(0, phone ? 3 : 5).map((v) => (
                  <div key={v.id} className="relative overflow-hidden rounded-[14px]" style={{ width: phone ? 104 : 140, height: phone ? 140 : 190 }}>
                    <img src={v.poster} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ filter: "blur(10px)", transform: "scale(1.15)" }} />
                    <div className="absolute inset-0" style={{ background: "rgba(11,12,10,.35)" }} />
                    <div className="absolute bottom-2 left-2 flex items-center gap-1.5"><PlatformDot p={v.platform} size={18} ring={false} /><span className="tnum text-12 font-semibold text-white">{fmt(v.views)}</span></div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="rounded-surface night p-6">
              <div className="label" style={{ color: "rgba(247,247,242,.55)" }}>See all 412</div>
              <p className="mt-3 text-[22px] font-semibold leading-[28px] tracking-[-0.02em]">The top 3 have 25M views between them. All three are on Instagram.</p>
              <p className="mt-3 text-[14px] leading-[21px]" style={{ color: "rgba(247,247,242,.7)" }}>Connect your Apify and X accounts to search TikTok, Instagram, X and LinkedIn. Petri only reads public posts.</p>
              <div className="mt-5 flex h-12 items-center justify-center gap-2 rounded-control bg-white text-[15px] font-semibold text-[#0B0C0A]"><OneRing size={18} />Continue with One</div>
              <div className="mt-3 flex items-center justify-center gap-1.5 text-12" style={{ color: "rgba(247,247,242,.6)" }}><LockSimple size={11} weight="bold" />Your keys stay in your One account</div>
            </div>
            <div className="rounded-surface border border-line bg-card p-5">
              <div className="flex items-center gap-2"><Sparkle size={14} weight="fill" className="text-green" /><span className="label text-faint">Rising this week</span></div>
              <p className="mt-2 text-[16px] font-semibold leading-[22px] text-ink">"What happens when AI agents access your inbox, calendar and files"</p>
              <p className="mt-1 text-13 text-muted">Anmol Madan · 388K views in 4 days. Nobody in your space has answered it yet.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

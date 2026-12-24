import { ArrowRight, Globe } from "@phosphor-icons/react";
import { AppLogo, Button, F, HERO, Label, Logo, Ring, Thumb, V } from "../../components/shell";
import { RiseChart } from "../../components/rise";
import { isPhone } from "../../components/kit";

export const TOOLS = ["firecrawl", "apify", "x", "youtube", "hunter", "gmail", "higgsfield", "elevenlabs", "dub", "posthog"];

export default function Landing() {
  const phone = isPhone();
  const creators = new Set(F.dots.map((d) => d.h)).size;
  return (
    <div className="min-h-screen bg-ground">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-6 px-5 md:px-8">
        <Logo />
        <span className="hidden text-[14px] text-muted md:inline">How it works</span>
        <span className="hidden text-[14px] text-muted md:inline">Pricing</span>
        <span className="ml-auto hidden md:inline"><Button kind="line" size="sm">Sign in</Button></span>
        <Button size="sm" className="ml-auto md:ml-0">Try it free</Button>
      </div>

      <div className="mx-auto grid max-w-[1280px] gap-10 px-5 pb-16 pt-8 md:grid-cols-[480px_minmax(0,1fr)] md:gap-12 md:px-8 md:pt-14">
        <div className="md:pt-8">
          <Label>Petri · by One</Label>
          <h1 className="mt-4 text-[40px] font-semibold leading-[44px] tracking-[-0.035em] md:text-[54px] md:leading-[58px]">
            <span className="block">Catch what's going</span>
            <span className="block">viral in your space.</span>
          </h1>
          <p className="mt-5 text-[17px] leading-[27px] text-muted">
            Petri reads your whole site, checks every short video in your space from the last 90 days, and shows you the few that rose far above their creator's usual. Then it helps you reach the people behind them and make your own version.
          </p>
          <div className="mt-7 flex h-14 items-center gap-2 rounded-[14px] border border-strong bg-card p-1.5 pl-4" style={{ boxShadow: "0 1px 2px rgba(11,12,10,.05), 0 12px 32px -16px rgba(11,12,10,.25)" }}>
            <Globe size={18} className="text-faint" />
            <span className="text-[16px] text-ink">withone.ai</span>
            <Button className="ml-auto h-11">Find what's viral <ArrowRight size={14} weight="bold" /></Button>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-13 text-muted">
            <span>Last 90 days only</span>
            <span>Instagram, TikTok, YouTube, X and LinkedIn</span>
            <span>Free to look</span>
          </div>
        </div>

        <div className="overflow-hidden rounded-surface border border-line bg-card" style={{ boxShadow: "0 1px 2px rgba(11,12,10,.04), 0 24px 60px -28px rgba(11,12,10,.28)" }}>
          <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
            <span className="text-[14px] font-semibold">AI agents</span>
            {!phone && <span className="text-13 text-faint">23 Sep to today · views as × the creator's usual</span>}
            {phone && <span className="text-13 text-faint">Last 90 days</span>}
            <span className="ml-auto flex items-center gap-4 whitespace-nowrap text-12 text-muted">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-ink opacity-30" />a reel</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-2 rounded-[2px] bg-ink" />broke out</span>
            </span>
          </div>
          <div className="relative">
            <RiseChart w={phone ? 350 : 732} h={phone ? 360 : 500} label={phone ? [HERO] : [HERO, "DerFZ3CuwUH", "DfqIsaWh_lx"]} thumb={phone ? [26, 44] : [36, 66]} pad={phone ? { l: 44, r: 14, t: 24, b: 40 } : undefined} />
          </div>
          <div className={`flex gap-2 border-t border-line px-5 py-3 text-13 text-muted ${phone ? "flex-col" : "items-center"}`}>
            <span>Each dot is one real reel. The line at 1× is what its creator usually gets.</span>
            <span className={`text-faint ${phone ? "" : "ml-auto whitespace-nowrap"}`}>{F.dots.length} reels from {creators} creators</span>
          </div>
        </div>
      </div>

      <div className="border-y border-line bg-card">
        <div className="mx-auto max-w-[1280px] px-5 py-14 md:px-8">
          <Label>How Petri picks</Label>
          <h2 className="mt-3 max-w-[720px] text-[30px] font-semibold leading-[36px] tracking-[-0.02em]">Not the biggest videos. The ones that beat their own creator by 5× or more, this quarter.</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {[
              ["1,706", "pages on withone.ai mapped", "Petri reads your whole site, not just the home page, to learn what you sell and who it's for."],
              [String(F.space.checked), "reels about AI agents", "Searched on 5 platforms. Posted in the last 90 days. Nothing older."],
              [String(F.space.viral), "broke out", "5× or more above the creator's usual, with 100K+ views. Off-topic ones left out."],
              [String(F.formats.length), "formats behind them", "Grouped by what's said and how. Each one comes with a breakdown you can copy."],
            ].map(([num, what, why], i) => (
              <div key={i} className="rounded-card border border-line bg-ground p-5">
                <div className="flex items-baseline gap-2">
                  <span className="tnum text-[36px] font-semibold leading-[40px] tracking-[-0.03em]">{num}</span>
                </div>
                <div className="mt-1 text-[15px] font-medium">{what}</div>
                <p className="mt-2 text-13 text-muted">{why}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1280px] gap-4 px-5 py-14 md:grid-cols-3 md:px-8">
        {[
          ["Reach the people behind it", "Their numbers, their public contact, and a first email saved to your Gmail drafts. Petri never sends it.", ["hunter", "gmail"]],
          ["Make your version", "A script on the same beats, briefed to your own Higgsfield and ElevenLabs, in your brand.", ["higgsfield", "elevenlabs"]],
          ["See what it brought", "A Dub link per video and sign-ups from PostHog, so you know which one paid off.", ["dub", "posthog"]],
        ].map(([t, d, apps]) => (
          <div key={t as string} className="rounded-card border border-line bg-card p-6">
            <div className="flex gap-1.5">{(apps as string[]).map((a) => <span key={a} className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-line bg-card"><AppLogo k={a} size={18} /></span>)}</div>
            <div className="mt-5 text-[17px] font-semibold">{t as string}</div>
            <p className="mt-1.5 text-[14px] leading-[21px] text-muted">{d as string}</p>
          </div>
        ))}
      </div>

      <div className="night">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-5 py-12 md:flex-row md:items-center md:px-8">
          <div className="flex -space-x-2">
            <Thumb v={V(HERO)} w={72} over={false} meta={false} className="ring-2 ring-[#0B0C0A]" />
            <Thumb v={V("DerFZ3CuwUH")} w={72} over={false} meta={false} className="ring-2 ring-[#0B0C0A]" />
            <Thumb v={V("DfqIsaWh_lx")} w={72} over={false} meta={false} className="ring-2 ring-[#0B0C0A]" />
          </div>
          <div className="flex-1">
            <div className="text-[22px] font-semibold tracking-[-0.02em]">Runs on your own tools, connected once through One.</div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {TOOLS.map((t) => (
                <span key={t} className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-white"><AppLogo k={t} size={16} /></span>
              ))}
              <span className="ml-2 flex items-center gap-1.5 text-13 text-[#A8A69E]">Secured by <Ring size={14} white /> One</span>
            </div>
          </div>
          <Button size="lg">Find what's viral in yours <ArrowRight size={14} weight="bold" /></Button>
        </div>
      </div>
      <div className="h-px" />
    </div>
  );
}

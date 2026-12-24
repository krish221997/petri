import { ArrowRight, Check, LockSimple } from "@phosphor-icons/react";
import { AppTile, Btn, Dish, OneRing, PlatformDot, Slide, Tag, VIDEOS, Wordmark, byHandle, fmt, isPhone } from "../components/kit";

const luke = byHandle("lukebuildsai");
const chandler = byHandle("chandlerintelligence");
const anmol = byHandle("anmoltalksgrowthh");
const sheila = byHandle("sheilamaharani14");

function ViralWord({ pre = false }: { pre?: boolean }) {
  return (
    <span className={`relative mr-[0.24em] inline-block ${pre ? "ml-[0.24em]" : ""}`}>
      <span className="relative z-10">viral</span>
      <svg className="absolute -left-[6%] -top-[14%] z-0 h-[128%] w-[112%]" viewBox="0 0 220 100" preserveAspectRatio="none" aria-hidden>
        <ellipse cx="110" cy="52" rx="104" ry="43" fill="none" stroke="var(--green)" strokeWidth="3" transform="rotate(-3 110 52)" />
      </svg>
    </span>
  );
}

function UrlBox({ phone }: { phone: boolean }) {
  if (phone)
    return (
      <div className="flex w-full flex-col gap-2">
        <div className="flex h-14 items-center gap-1 rounded-[16px] border border-strong bg-card px-4 text-[16px]" style={{ boxShadow: "var(--shadow)" }}>
          <span className="font-mono text-[14px] text-faint">https://</span>
          <span className="text-ink">withone.ai</span>
        </div>
        <Btn size="lg" className="w-full rounded-[16px]">Find what's viral <ArrowRight size={16} weight="bold" /></Btn>
      </div>
    );
  return (
    <div className="flex h-[60px] w-[600px] items-center gap-1 rounded-full border border-strong bg-card pl-6 pr-2 text-[17px]" style={{ boxShadow: "var(--shadow)" }}>
      <span className="font-mono text-[15px] text-faint">https://</span>
      <span className="text-faint">yourproduct.com</span>
      <Btn size="lg" className="ml-auto rounded-full">Find what's viral <ArrowRight size={16} weight="bold" /></Btn>
    </div>
  );
}

function HeroDesktop() {
  const s = (h: string, i = 0) => byHandle(h, i);
  return (
    <section className="relative h-[1060px] overflow-hidden">
      <Dish size={1120} style={{ left: 160, top: 70 }} />
      <Dish size={300} style={{ left: -150, top: 760, opacity: 0.7 }} />
      <Dish size={220} style={{ left: 1330, top: 40, opacity: 0.7 }} />

      {/* left colony */}
      <Slide v={luke} w={196} tilt={-6} style={{ left: 96, top: 150 }} label={<div className="mt-3 flex gap-1.5 pl-2"><Tag tone="amber">Started it</Tag><Tag tone="green">14× usual</Tag></div>} />
      <svg className="absolute" style={{ left: 120, top: 500, width: 160, height: 120 }} aria-hidden>
        <path d="M 90 4 C 70 40, 40 60, 30 112" fill="none" stroke="var(--faint)" strokeWidth="1.5" strokeDasharray="4 5" />
      </svg>
      <Slide v={chandler} w={136} tilt={5} style={{ left: 36, top: 618 }} label={<div className="mt-3 pl-1"><Tag>Copy · {fmt(chandler.views)}</Tag></div>} />
      <Slide v={s("opusjake")} w={128} tilt={-3} style={{ left: 232, top: 690 }} />
      <Slide v={anmol} w={150} tilt={4} style={{ left: 410, top: 800 }} label={<div className="mt-3 pl-2"><Tag tone="indigo">Rising · 4 days</Tag></div>} />

      {/* right colony */}
      <Slide v={s("androo.agi")} w={176} tilt={6} style={{ left: 1150, top: 130 }} />
      <Slide v={s("marcoslevic")} w={128} tilt={-5} style={{ left: 1296, top: 480 }} />
      <Slide v={s("restructureai")} w={150} tilt={3} style={{ left: 1096, top: 560 }} label={<div className="mt-3 pl-2"><Tag tone="green">12× usual</Tag></div>} />
      <Slide v={sheila} w={132} tilt={-5} style={{ left: 900, top: 790 }} label={<div className="mt-3 pl-1"><Tag tone="green">24× her followers</Tag></div>} />
      <Slide v={s("agentmorphy")} w={120} tilt={4} style={{ left: 1250, top: 820 }} />
      <Slide v={s("danmartell")} w={112} tilt={-2} style={{ left: 640, top: 860 }} />

      <div className="absolute left-1/2 top-[200px] flex w-[820px] -translate-x-1/2 flex-col items-center text-center">
        <span className="flex items-center gap-2 rounded-full border border-line bg-card py-1 pl-1.5 pr-3 text-13 text-muted">
          <span className="flex -space-x-1">{["tiktok", "instagram", "youtube", "x", "linkedin"].map((p) => <PlatformDot key={p} p={p} size={20} />)}</span>
          Watching 5 platforms for your space
        </span>
        <h1 className="mt-7 text-[78px] font-bold leading-[0.98] tracking-[-0.045em] text-ink" style={{ textWrap: "balance" }}>
          <span className="block">Catch what's going</span><span className="block"><ViralWord />in your space.</span>
        </h1>
        <p className="mt-6 max-w-[620px] text-[19px] leading-[29px] text-muted">
          Petri finds the short videos that blew up in your niche, shows you why each one worked, then helps you book the creator or make your own.
        </p>
        <div className="mt-9"><UrlBox phone={false} /></div>
        <p className="mt-4 flex items-center gap-2 text-13 text-muted"><Check size={14} weight="bold" className="text-green" />Free first look, no sign-in. Takes about 20 seconds.</p>
      </div>
    </section>
  );
}

function HeroPhone() {
  const fan = [byHandle("androo.agi"), luke, anmol, sheila, byHandle("opusjake")];
  return (
    <section className="relative overflow-hidden px-5 pb-10 pt-6">
      <Dish size={720} style={{ left: -165, top: 300 }} />
      <span className="relative flex w-fit items-center gap-2 rounded-full border border-line bg-card py-1 pl-1.5 pr-3 text-12 text-muted">
        <span className="flex -space-x-1">{["tiktok", "instagram", "youtube", "x", "linkedin"].map((p) => <PlatformDot key={p} p={p} size={18} />)}</span>
        Watching 5 platforms
      </span>
      <h1 className="relative mt-5 text-[44px] font-bold leading-[1] tracking-[-0.045em] text-ink"><span className="block">Catch what's</span><span className="block">going<ViralWord pre /></span><span className="block">in your space.</span></h1>
      <p className="relative mt-4 text-[16px] leading-[24px] text-muted">Find the short videos that blew up in your niche, see why they worked, then book the creator or make your own.</p>
      <div className="relative mt-6"><UrlBox phone /></div>
      <p className="relative mt-3 text-12 text-muted">Free first look, no sign-in.</p>
      <div className="relative mt-8 h-[300px]">
        {[0, 2, 3, 4, 1].map((i) => fan[i]).map((v, k) => { const i = [0, 2, 3, 4, 1][k]; return (
          <Slide key={v.id} v={v} w={i === 1 ? 150 : 116} tilt={[-10, -3, 6, -6, 10][i]} caption={i === 1} style={{ left: [0, 92, 214, 40, 250][i] - 6, top: [40, 0, 50, 150, 160][i], zIndex: i === 1 ? 5 : i }} />
        ); })}
        <div className="absolute left-[96px] top-[270px] z-10 flex gap-1.5"><Tag tone="amber">Started it</Tag><Tag tone="green">14× usual</Tag></div>
      </div>
    </section>
  );
}

const steps = [
  { n: "01", t: "See what's viral", d: "Every short video in your space from the last 90 days, ranked by how far it beat the creator's usual." },
  { n: "02", t: "Know why it worked", d: "Each one taken apart: the first three seconds, the format, and the ask that made people comment." },
  { n: "03", t: "Book the creator", d: "Find who started it, get their business email, and get a draft in your Gmail. You press send." },
  { n: "04", t: "Make your own", d: "Turn a winning format into your own video with your Higgsfield, HeyGen or ElevenLabs. Labelled as made with AI." },
];

function StepArt({ i }: { i: number }) {
  if (i === 0)
    return (
      <div className="relative h-[150px]">
        <Slide v={byHandle("opusjake")} w={70} tilt={-8} caption={false} style={{ left: 30, top: 20 }} />
        <Slide v={luke} w={84} tilt={2} caption={false} style={{ left: 92, top: 6, zIndex: 2 }} />
        <Slide v={anmol} w={70} tilt={9} caption={false} style={{ left: 166, top: 22 }} />
      </div>
    );
  if (i === 1)
    return (
      <div className="flex h-[150px] flex-col justify-center gap-3 px-2">
        <div className="flex h-9 overflow-hidden rounded-[8px] text-[11px] font-medium">
          <span className="flex w-[18%] items-center justify-center bg-green text-white">Hook</span>
          <span className="flex w-[22%] items-center justify-center bg-agar text-agarink">Proof</span>
          <span className="flex w-[42%] items-center justify-center bg-ground2 text-muted">How</span>
          <span className="flex w-[18%] items-center justify-center bg-amberbg text-amber">Ask</span>
        </div>
        <div className="rounded-[10px] border border-line bg-card px-3 py-2 text-13 font-semibold leading-[18px] text-ink">"Hey, Jarvis. Wake up. Daddy's home."</div>
        <div className="label text-faint">0:00 – 0:03 · the hook</div>
      </div>
    );
  if (i === 2)
    return (
      <div className="flex h-[150px] flex-col justify-center gap-2.5 px-2">
        <div className="flex items-center gap-2.5 rounded-[10px] border border-line bg-card p-2.5">
          <img src={luke.poster} className="h-9 w-9 rounded-full object-cover" alt="" />
          <div className="min-w-0"><div className="text-13 font-semibold text-ink">Luke Cutting</div><div className="font-mono text-11 text-muted">l•••@l•••.ai · checked</div></div>
        </div>
        <div className="flex items-center gap-2 rounded-[10px] border border-line bg-card p-2.5 text-13 text-ink"><AppTile k="gmail" size={24} radius={6} />Draft saved in Gmail</div>
      </div>
    );
  return (
    <div className="relative flex h-[150px] items-center justify-center gap-3">
      <Slide v={luke} w={68} caption={false} className="!relative" />
      <ArrowRight size={18} className="text-faint" />
      <div className="relative flex h-[121px] w-[68px] flex-col items-center justify-center gap-1.5 rounded-[14px] bg-ink" style={{ boxShadow: "var(--shadow), 0 0 0 3px var(--card)" }}>
        <OneRing size={22} white />
        <span className="px-1 text-center text-[9px] font-bold leading-[11px] text-white">Hey Claude, clear my inbox.</span>
      </div>
      <div className="flex flex-col gap-1.5"><AppTile k="higgsfield" size={26} radius={7} /><AppTile k="elevenlabs" size={26} radius={7} /><AppTile k="heygen" size={26} radius={7} /></div>
    </div>
  );
}

const apps: [string, string, string][] = [
  ["apify", "Apify", "Searches TikTok, Instagram and LinkedIn"],
  ["x", "X", "Searches posts with video"],
  ["youtube", "YouTube", "Searches Shorts"],
  ["firecrawl", "Firecrawl", "Reads your website"],
  ["hunter", "Hunter", "Finds and checks business emails"],
  ["gmail", "Gmail", "Saves drafts. Never sends."],
  ["higgsfield", "Higgsfield", "Makes the video"],
  ["elevenlabs", "ElevenLabs", "Makes the voice"],
  ["dub", "Dub", "Tracks each link"],
  ["posthog", "PostHog", "Counts the sign-ups"],
];

export function Landing() {
  const phone = isPhone();
  return (
    <div className="min-h-screen bg-ground">
      <header className="relative z-20 flex h-16 items-center px-5 md:px-10">
        <Wordmark />
        <nav className="mx-auto hidden gap-8 text-[14px] text-muted md:flex"><span>How it works</span><span>Examples</span><span>Pricing</span></nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <span className="hidden text-[14px] font-medium text-ink sm:inline">Sign in</span>
          <Btn kind="ink" size="sm" className="ml-3 rounded-full px-4">Try it free</Btn>
        </div>
      </header>
      {phone ? <HeroPhone /> : <HeroDesktop />}

      <section className="relative mx-auto max-w-[1240px] px-5 pb-16 pt-6 md:px-10 md:pt-10">
        <div className="label text-faint">How it works</div>
        <h2 className="mt-3 max-w-[640px] text-[32px] font-bold leading-[1.05] tracking-[-0.035em] text-ink md:text-[44px]">One link in. Your next video out.</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-4">
          {steps.map((s, i) => (
            <div key={s.n} className="rounded-surface border border-line bg-card p-5">
              <StepArt i={i} />
              <div className="mt-4 font-mono text-12 text-green">{s.n}</div>
              <div className="mt-1 text-[18px] font-semibold tracking-[-0.02em] text-ink">{s.t}</div>
              <p className="mt-2 text-[14px] leading-[21px] text-muted">{s.d}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-col items-start gap-3 rounded-surface border border-line bg-card px-5 py-4 md:flex-row md:items-center">
          <span className="flex -space-x-1"><AppTile k="dub" size={28} radius={8} /><AppTile k="posthog" size={28} radius={8} /></span>
          <span className="text-[15px] text-ink">Then Petri counts what each video brought you: <b className="font-semibold">views, clicks and sign-ups</b>, for creators' posts and your own.</span>
        </div>
      </section>

      <section className="relative mx-auto max-w-[1240px] px-5 pb-20 md:px-10">
        <div className="grid gap-10 rounded-surface night p-6 md:grid-cols-[1fr_1.4fr] md:p-12">
          <div>
            <div className="label" style={{ color: "rgba(247,247,242,.55)" }}>Runs on your apps</div>
            <h3 className="mt-3 text-[30px] font-bold leading-[1.08] tracking-[-0.03em] md:text-[38px]">Your accounts do the work. You stay in charge.</h3>
            <p className="mt-4 text-[15px] leading-[23px]" style={{ color: "rgba(247,247,242,.7)" }}>Petri connects to your own apps through One. Your keys stay in your One account, and you can cut any of them off at any time.</p>
            <div className="mt-6 flex flex-col gap-2.5 text-[14px]">
              {["Never posts for you", "Never sends an email for you", "Asks before it spends anything"].map((t) => (
                <span key={t} className="flex items-center gap-2.5"><span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-green"><Check size={11} weight="bold" /></span>{t}</span>
              ))}
            </div>
            <div className="mt-8 flex items-center gap-1.5 text-12" style={{ color: "rgba(247,247,242,.6)" }}><LockSimple size={12} weight="bold" />Secured by <OneRing size={12} white /><span className="font-semibold text-white">One</span></div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {apps.map(([k, n, d]) => (
              <div key={k} className="flex items-center gap-3 rounded-[12px] px-3 py-2.5" style={{ background: "rgba(247,247,242,.06)", boxShadow: "inset 0 0 0 1px rgba(247,247,242,.08)" }}>
                <AppTile k={k} size={34} radius={9} />
                <div className="min-w-0"><div className="text-[14px] font-semibold">{n}</div><div className="truncate text-12" style={{ color: "rgba(247,247,242,.62)" }}>{d}</div></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1240px] items-center gap-4 border-t border-line px-5 py-8 text-13 text-muted md:px-10">
        <Wordmark size={14} />
        <span className="ml-auto">Terms</span><span>Privacy</span>
      </footer>
    </div>
  );
}

export const _unused = VIDEOS;

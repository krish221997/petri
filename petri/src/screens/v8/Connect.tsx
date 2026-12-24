// The connect step: what Petri uses, in the order you'll use it, and one way through (One's own screen).
import { Link } from "react-router-dom";
import { ArrowCounterClockwise, ArrowRight, Check, Globe, SlidersHorizontal, UserCircle, Warning } from "@phosphor-icons/react";
import { PlatformIcon, q } from "./ui";
import { APPS, appLogo, authorizeUrl, u, useLive } from "./live";

type Stage = { step: string; title: string; gives: string; when: "now" | "feed" | "later"; short?: string };
const STAGES: Stage[] = [
  { step: "Learn", title: "Read your site", gives: "What you sell, who it’s for and the words you use.", when: "now" },
  { step: "Find", title: "Find what’s viral", gives: "Videos in your space that got 5× their creator’s usual views.", when: "feed" },
  { step: "Make", title: "Make your version", gives: "A script from the video that worked, read out and turned into clips.", short: "Script, voice and clips", when: "later" },
  { step: "Reach", title: "Reach the creators", gives: "Their work emails, and a note waiting in your Gmail drafts.", short: "Work emails and Gmail drafts", when: "later" },
  { step: "Results", title: "See what it brings", gives: "Clicks on your link, visits and sign-ups.", short: "Clicks, visits and sign-ups", when: "later" },
];

const BACK_FROM_ONE: Record<string, string> = {
  declined: "One sent you back without adding any apps.",
  expired: "That visit to One took too long and expired.",
  failed: "One couldn’t finish connecting your apps.",
};

/** What One said when it sent the person back, if it wasn't a success. */
export function backFromOne(): string | null {
  const e = q().get("one_connect_error");
  return q().get("one_connect") === "error" ? BACK_FROM_ONE[e ?? ""] ?? BACK_FROM_ONE.failed : null;
}

const COVERS: Record<string, string[]> = { apify: ["instagram", "tiktok"] };

export function AppChip({ platform, have, quiet, small }: { platform: string; have: boolean; quiet: boolean; small?: boolean }) {
  const a = APPS.find((x) => x.platform === platform)!;
  return (
    <span className={`inline-flex shrink-0 items-center rounded-[10px] border bg-white ${small ? "h-8 gap-2 pl-1 pr-2.5 text-13" : "h-10 gap-2.5 pl-1.5 pr-3 text-[14px]"} ${have ? "border-[#BFD9C9]" : "border-line"}`} style={{ boxShadow: "0 1px 2px rgba(11,12,10,.05)" }}>
      <span className={`relative flex items-center justify-center bg-white ring-1 ring-line ${small ? "h-6 w-6 rounded-[7px]" : "h-7 w-7 rounded-[8px]"}`}>
        <img src={appLogo(platform)} alt="" className={`object-contain ${small ? "h-[14px] w-[14px]" : "h-[17px] w-[17px]"}`} />
        {have && <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-green ring-2 ring-white"><Check size={8} weight="bold" className="text-white" /></span>}
      </span>
      <span className="font-medium text-ink">{a.title}</span>
      {COVERS[platform] && <span className="flex items-center gap-1 border-l border-line pl-2">{COVERS[platform].map((p) => <PlatformIcon key={p} p={p} size={12} />)}</span>}
      {a.optional && !have && <span className={small ? "text-12 text-faint" : "text-13 text-faint"}>optional</span>}
    </span>
  );
}

/** Every app Petri uses, grouped by the step it unlocks. */
export function Setup({ focus }: { focus?: string }) {
  const L = useLive();
  const have = new Set(L.me?.connections.map((c) => c.platform));
  return (
    <div className="relative overflow-hidden rounded-[20px] border border-line bg-white" style={{ boxShadow: "0 1px 2px rgba(11,12,10,.04), 0 32px 64px -40px rgba(11,12,10,.35)" }}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-6 py-4">
        <div>
          <div className="text-[16px] font-semibold tracking-[-0.01em]">What Petri uses</div>
          <div className="mt-0.5 text-13 text-muted">Start with the first two. Add the rest as you go.</div>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-ground2 py-1 pl-1.5 pr-2.5 text-12 text-muted"><img src="/logos/logo-light.svg" alt="" className="h-3.5 w-3.5" />Through One</span>
      </div>
      <ol className="py-1.5">
        {STAGES.map((s, i) => {
          const apps = APPS.filter((a) => a.step === s.step);
          const done = apps.filter((a) => !a.optional).every((a) => have.has(a.platform));
          const hot = !done && (focus ? apps.some((a) => a.platform === focus) : s.when === "now");
          const quiet = s.when === "later" && !hot && !done;
          const last = i === STAGES.length - 1;
          const firstLater = STAGES.findIndex((x) => x.when === "later") === i;
          if (quiet) return (
            <li key={s.step} className={`petri-rise relative flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3 sm:flex-nowrap ${firstLater ? "mt-1 border-t border-dashed border-line pt-4" : ""}`} style={{ animationDelay: `${80 + i * 60}ms` }}>
              {firstLater && <span className="absolute -top-[9px] left-[70px] bg-white px-2 text-[11px] font-medium text-faint">Later, as you go</span>}
              {!last && <span className="absolute bottom-[-12px] left-[37px] top-[42px] w-px bg-line" />}
              <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-strong bg-white text-12 font-semibold text-muted tnum">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold tracking-[-0.015em] text-ink/80">{s.title}</div>
                <div className="truncate text-13 text-faint">{s.short}</div>
              </div>
              <div className="flex basis-full flex-wrap gap-1.5 pl-11 sm:basis-auto sm:flex-nowrap sm:pl-0">{apps.map((a) => <AppChip key={a.platform} platform={a.platform} have={have.has(a.platform)} quiet small />)}</div>
            </li>
          );
          return (
            <li key={s.step} className={`petri-rise relative flex gap-4 px-6 py-4 ${hot ? "bg-[linear-gradient(90deg,rgba(68,125,93,.07),rgba(68,125,93,0)_85%)]" : ""}`} style={{ animationDelay: `${80 + i * 60}ms` }}>
              {hot && <span className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-green" />}
              {!last && <span className="absolute bottom-[-16px] left-[37px] top-[46px] w-px bg-line" />}
              <span className="relative mt-px flex h-7 w-7 shrink-0 items-center justify-center">
                {hot && <span className="petri-pulse absolute inset-0 rounded-full bg-[#447D5D]/30" />}
                <span className={`relative flex h-7 w-7 items-center justify-center rounded-full text-12 font-semibold tnum ${done || hot ? "bg-green text-white" : "border border-strong bg-white text-muted"}`}>
                  {done ? <Check size={13} weight="bold" /> : i + 1}
                </span>
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5">
                  <span className="text-[16px] font-semibold tracking-[-0.015em] text-ink">{s.title}</span>
                  {done ? <span className="rounded-full bg-agar px-2 py-0.5 text-[11px] font-medium text-agarink">Connected</span>
                    : hot ? <span className="rounded-full bg-green px-2 py-0.5 text-[11px] font-medium text-white">Start here</span>
                    : <span className="rounded-full bg-ground2 px-2 py-0.5 text-[11px] font-medium text-muted">For your feed</span>}
                </div>
                <div className="mt-0.5 text-[14px] leading-[20px] text-muted">{s.gives}</div>
                <div className="mt-2.5 flex flex-wrap gap-2">{apps.map((a) => <AppChip key={a.platform} platform={a.platform} have={have.has(a.platform)} quiet={false} />)}</div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The one way through: One's own sign-in and consent screen, coming back to `back`. */
export function ContinueWithOne({ label, back, size = "lg" }: { label: string; back?: string; size?: "lg" | "md" }) {
  return (
    <a href={authorizeUrl(back)} className={`group inline-flex items-center justify-center gap-3 rounded-full bg-green font-medium text-white transition-colors hover:bg-greenink ${size === "lg" ? "h-14 pl-5 pr-6 text-[16px]" : "h-11 pl-4 pr-5 text-[14px]"}`} style={{ boxShadow: "0 1px 0 rgba(255,255,255,.18) inset, 0 14px 30px -16px rgba(47,106,76,.8)" }}>
      <img src="/logos/logo-dark.svg" alt="" className={size === "lg" ? "h-5 w-5" : "h-4 w-4"} />
      {label}
      <ArrowRight size={size === "lg" ? 16 : 14} weight="bold" className="transition-transform group-hover:translate-x-0.5" />
    </a>
  );
}

const PROMISES = [
  { icon: UserCircle, title: "Your accounts", line: "Each app runs on your own account and plan." },
  { icon: SlidersHorizontal, title: "You choose", line: "Pick what each app may do on One’s screen." },
  { icon: ArrowCounterClockwise, title: "Take it back", line: "Remove an app in One and Petri stops using it." },
];

/** Step 1: sign in with One (or add Firecrawl) before Petri reads anything. */
export function ConnectGate({ site, firecrawlOnly }: { site: string; firecrawlOnly: boolean }) {
  const oops = backFromOne();
  const back = location.pathname + `?url=${encodeURIComponent(site)}`;
  return (
    <main className="relative mx-auto grid min-h-[calc(100vh-64px)] max-w-[1240px] grid-cols-[minmax(0,1fr)] items-center gap-x-16 gap-y-12 px-5 py-8 sm:px-10 sm:py-10 lg:grid-cols-[minmax(0,1fr)_560px]">
      <div aria-hidden className="pointer-events-none absolute right-[-120px] hidden lg:block top-1/2 h-[720px] w-[720px] -translate-y-1/2 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(68,125,93,.10), rgba(68,125,93,0))" }} />
      <div className="relative max-w-[560px]">
        <Link to={u("/")} className="group inline-flex h-9 items-center gap-2 rounded-full border border-line bg-white pl-2 pr-3 text-13" title="Change site">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ground2"><Globe size={13} className="text-muted" /></span>
          <span className="font-mono text-[13px] text-ink">{site}</span>
          <span className="text-faint transition-colors group-hover:text-ink">Change</span>
        </Link>
        <h1 className="mt-6 text-[34px] font-semibold leading-[38px] tracking-[-0.04em] text-ink sm:text-[48px] sm:leading-[52px] sm:tracking-[-0.045em]">
          {firecrawlOnly ? "Add Firecrawl" : "Connect your apps"}
          <span className="block break-words text-faint">to read <span className="text-green">{site}</span></span>
        </h1>
        <p className="mt-4 text-[16px] leading-[25px] text-muted">
          {firecrawlOnly
            ? "You’re signed in. Petri reads your pages with Firecrawl, on your own account. Add it on One and you’ll come straight back here."
            : "Petri runs on your own accounts, through One. Sign in, choose your apps on One’s screen, and you’ll come straight back here to watch Petri read your site."}
        </p>
        {oops && (
          <div className="mt-6 flex items-start gap-3 rounded-[14px] border border-[#EAD9CB] bg-amberbg px-4 py-3">
            <Warning size={16} weight="fill" className="mt-0.5 shrink-0 text-[#B07A52]" />
            <div className="text-[14px] leading-[21px]"><span className="font-medium text-ink">{oops}</span> <span className="text-muted">Petri hasn’t read anything. Try again when you’re ready.</span></div>
          </div>
        )}
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
          <ContinueWithOne label={oops ? "Try again with One" : firecrawlOnly ? "Add Firecrawl on One" : "Continue with One"} back={back} />
          <span className="text-13 leading-[18px] text-muted">Opens One’s sign-in,<br />then brings you back here.</span>
        </div>
        <ul className="mt-8 flex flex-col gap-3 border-t border-line pt-6">
          {PROMISES.map(({ icon: I, title, line }) => (
            <li key={title} className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-white"><I size={15} className="text-ink" /></span>
              <span className="text-[14px] leading-[20px]"><span className="font-medium text-ink">{title}.</span> <span className="text-muted">{line}</span></span>
            </li>
          ))}
        </ul>
      </div>
      <div className="relative">
        <Setup focus={firecrawlOnly ? "firecrawl" : undefined} />
      </div>
    </main>
  );
}

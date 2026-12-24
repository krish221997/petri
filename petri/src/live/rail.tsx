// The workspace rail every page sits in: your site, the four set-up steps, the pages after the
// search, and your apps with what the searches have spent. Fixed on the left from 1024 px up; a
// short bar on top below that.
import { useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { CaretDown, ChartBar, Check, FilmSlate, SquaresFour, Users } from "@phosphor-icons/react";
import { LOGO } from "../components/kit";
import { useLive } from "./store";
import { usd } from "./store";

export const RAIL_W = 256;

const SETUP: [string, string, string][] = [["reading", "Read your site", "/reading"], ["brief", "Your brief", "/brief"], ["setup", "Search setup", "/setup"], ["searching", "Searching", "/searching"]];
const AFTER: [string, string, string, ReactNode][] = [
  ["viral", "What's working", "/first-look", <SquaresFour size={16} />],
  ["creators", "Creators", "/creators", <Users size={16} />],
  ["make", "Make yours", "/make", <FilmSlate size={16} />],
  ["results", "Results", "/results", <ChartBar size={16} />],
];
const APP_LOGO: Record<string, string> = { "youtube-data": "youtube", "higgsfield-ai": "higgsfield", "fal-ai": "fal", "hey-gen": "heygen", "linked-in": "linkedin" };
const logoOf = (platform: string) => LOGO[APP_LOGO[platform] ?? platform] ?? null;
// the apps Petri leans on most come first
const FIRST = ["youtube-data", "apify", "firecrawl", "fal-ai", "elevenlabs", "higgsfield-ai", "gmail", "hunter", "dub", "posthog"];
const rank = (p: string) => (FIRST.includes(p) ? FIRST.indexOf(p) : FIRST.length);

type MeExtra = { pagesRead?: number | null; kind?: string | null; spent?: number | null; cap?: number | null; hasBrief?: boolean };

function SiteCard({ host, kind }: { host: string | null; kind: string | null | undefined }) {
  const [open, setOpen] = useState(false);
  if (!host) return <Link to="/" className="mx-3 flex h-14 items-center rounded-[12px] border border-dashed border-strong px-3 text-13 text-muted hover:border-ink hover:text-ink">Type your site to start</Link>;
  return (
    <div className="relative mx-3">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-2.5 rounded-[12px] border border-line bg-ground px-2.5 py-2 text-left hover:border-strong">
        <img src={`https://www.google.com/s2/favicons?domain=${host}&sz=64`} alt="" className="h-8 w-8 shrink-0 rounded-[8px] bg-white" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold">{host}</span>
          {kind && <span className="block truncate text-[12px] text-muted">{kind}</span>}
        </span>
        <CaretDown size={12} className="shrink-0 text-muted" />
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 overflow-hidden rounded-[12px] border border-line bg-card py-1 text-13 shadow-[var(--shadow)]">
          <Link to="/brief" onClick={() => setOpen(false)} className="block px-3 py-2 hover:bg-ground">Your brief</Link>
          <Link to="/reading?fresh=1" onClick={() => setOpen(false)} className="block px-3 py-2 hover:bg-ground">Read the site again</Link>
          <Link to="/" onClick={() => setOpen(false)} className="block px-3 py-2 hover:bg-ground">Use another site</Link>
        </div>
      )}
    </div>
  );
}

function StepRow({ i, label, to, state, right }: { i: number; label: string; to: string; state: "done" | "now" | "next"; right?: ReactNode }) {
  return (
    <Link to={to} className={`flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-[13px] ${state === "now" ? "bg-agar font-semibold text-ink" : "text-ink hover:bg-ground"}`}>
      {state === "done"
        ? <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-green text-white"><Check size={10} weight="bold" /></span>
        : <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full font-mono text-[10px] ${state === "now" ? "border-[1.5px] border-ink" : "border border-strong text-faint"}`}>{i + 1}</span>}
      <span className={`min-w-0 flex-1 truncate ${state === "next" ? "text-muted" : ""}`}>{label}</span>
      {right && <span className="shrink-0 text-[12px] font-normal text-faint">{right}</span>}
    </Link>
  );
}

function AppsCard({ me, spent, cap }: { me: NonNullable<ReturnType<typeof useLive>["me"]>; spent: number | null | undefined; cap: number | null | undefined }) {
  const conns = me.connections ?? [];
  const logos = [...conns].sort((a, b) => rank(a.platform) - rank(b.platform)).map((c) => logoOf(c.platform)).filter((x): x is string => !!x);
  const shown = logos.slice(0, 5);
  return (
    <Link to="/activity" className="mx-3 mb-3 block rounded-[14px] border border-line bg-card p-3 hover:border-strong">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold">Your apps</span>
        <span className="flex items-center gap-1.5 text-[12px] text-muted">
          <span className={`h-1.5 w-1.5 rounded-full ${me.signedIn ? "bg-green" : "bg-strong"}`} />
          {me.signedIn ? `${conns.length} on One` : "Not connected"}
        </span>
      </div>
      {shown.length > 0 && (
        <div className="mt-2.5 flex items-center gap-1.5">
          {shown.map((src) => <span key={src} className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-white shadow-[0_0_0_1px_#E6E4DE]"><img src={src} alt="" className="h-4 w-4" /></span>)}
          {logos.length > shown.length && <span className="flex h-7 min-w-7 items-center justify-center rounded-[8px] bg-ground2 px-1 text-[11px] font-medium text-muted">+{logos.length - shown.length}</span>}
        </div>
      )}
      {spent !== null && spent !== undefined && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[12px]"><span className="text-muted">Spent on searches</span><span className="font-mono text-ink">{usd(spent)}</span></div>
          {!!cap && <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-ground2"><div className="h-full rounded-full bg-green" style={{ width: `${Math.min(100, (spent / cap) * 100)}%` }} /></div>}
        </div>
      )}
    </Link>
  );
}

/** Which set-up step a page is, and which page of the app after the search. */
const STEP_OF: Record<string, number> = { reading: 0, brief: 1, setup: 2, searching: 3 };

export function Rail({ sec, at }: { sec?: string; at?: number }) {
  const L = useLive();
  const loc = useLocation();
  const me = L.me as (NonNullable<typeof L.me> & MeExtra) | null;
  const status = me?.space ?? "none";
  const searched = status !== "none" && status !== "loading";
  const done = [!!me?.pagesRead || !!me?.hasBrief, !!me?.hasBrief && searched, searched, status === "ready"];
  const now = at ?? (sec ? STEP_OF[sec] : undefined);
  return (
    <>
      <aside className="petri-rail fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-line bg-card lg:flex" style={{ width: RAIL_W }}>
        <Link to="/" className="flex h-16 shrink-0 items-center gap-2 px-5"><img src="/logos/logo-light.svg" alt="" className="h-[22px] w-[22px]" /><span className="text-[17px] font-semibold tracking-[-0.02em]">Petri</span></Link>
        <SiteCard host={me?.site ?? null} kind={me?.kind} />
        <div className="mt-5 flex min-h-0 flex-1 flex-col overflow-y-auto px-3">
          <div className="px-2.5 pb-1.5 text-[12px] text-faint">Set up</div>
          {SETUP.map(([id, label, to], i) => (
            <StepRow key={id} i={i} label={label} to={to} state={now === i ? "now" : done[i] ? "done" : "next"} right={id === "reading" && me?.pagesRead ? `${me.pagesRead} pages` : undefined} />
          ))}
          <div className="mt-5 px-2.5 pb-1.5 text-[12px] text-faint">After the search</div>
          {AFTER.map(([id, label, to, icon]) => {
            const on = sec === id || (id === "viral" && loc.pathname.startsWith("/viral"));
            return (
              <Link key={id} to={to} className={`flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-[13px] ${on ? "bg-agar font-semibold text-ink" : searched ? "text-ink hover:bg-ground" : "text-muted hover:bg-ground hover:text-ink"}`}>
                <span className={on ? "text-ink" : "text-muted"}>{icon}</span>{label}
              </Link>
            );
          })}
        </div>
        {me && <AppsCard me={me} spent={me.spent} cap={me.cap} />}
      </aside>
      <div className="sticky top-0 z-20 flex h-14 items-center gap-3 overflow-x-auto border-b border-line bg-white/95 px-4 backdrop-blur lg:hidden">
        <Link to="/" className="flex shrink-0 items-center gap-2"><img src="/logos/logo-light.svg" alt="" className="h-5 w-5" /><span className="text-[15px] font-semibold">Petri</span></Link>
        {[...SETUP.map(([id, l, to]) => [id, l, to] as const), ...AFTER.map(([id, l, to]) => [id, l, to] as const)].map(([id, l, to]) => (
          <Link key={id} to={to} className={`shrink-0 whitespace-nowrap rounded-control px-2.5 py-1 text-[13px] ${(sec === id || STEP_OF[id] === now) ? "bg-agar font-semibold" : "text-muted"}`}>{l}</Link>
        ))}
      </div>
    </>
  );
}

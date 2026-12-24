// Step 3: where Petri looks, what counts as a find, and what it may spend. Only the choices that
// change what Petri fetches and pays for live here; nothing runs until Start.
//
//   Apps               YouTube (free), Instagram and TikTok (Apify, priced from the quote), X
//   Finds              breakouts, steady performers, rising, most viewed: each read from numbers the
//                      search already has, with one real example from the last search
//   Countries, langs   countries from the brief; languages suggested from where they sell
//   Creator sizes      shape the Creators list, with counts from the last search
//   Window and depth   30 days to 6 months; quick, standard, deep or their own numbers
//   This search        totals, the cap, and what is left on their Apify plan this month
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check as CheckIcon, Minus, Plus, X as XIcon } from "@phosphor-icons/react";
import { Btn, Empty, Steps } from "./shell";
import { LOGO } from "../components/kit";
import { api, editBrief, k, n, startSearch, useBrief, useLive, useSpace, type Find, type Plan, type Quote, type Size, type Space } from "./store";
import { CountrySearch, Flag, LANGUAGES, Tick, and, countryName, countryShort, langName, languagesFor } from "./setup/kit";

type Balance = { usedUsd: number; limitUsd: number; leftUsd: number; resetsAt: string | null };
type AppStates = { x?: { noCredits: boolean; at: string | null; lastStatus: number | null } };
type Q = Quote & { plan: Plan };

const APPS = [
  { id: "youtube", platform: "youtube-data", label: "YouTube", how: "Shorts on every phrase", size: 24 },
  { id: "instagram", platform: "apify", label: "Instagram", how: "Reels on every hashtag", size: 22 },
  { id: "tiktok", platform: "apify", label: "TikTok", how: "Videos on every phrase", size: 21 },
  { id: "x", platform: "x", label: "X", how: "Posts with video", size: 19 },
] as const;
const BAR: Record<string, string> = { youtube: "#FF0033", instagram: "#E1306C", tiktok: "#0B0C0A", x: "#57564F" };

const FINDS: { id: Find; label: string; what: string; bars: number[]; tone: "green" | "grey"; peak?: number }[] = [
  { id: "breakout", label: "Breakouts", what: "One video at 5× or more of its creator's usual.", bars: [7, 9, 6, 8, 40, 7, 8], tone: "green", peak: 4 },
  { id: "steady", label: "Steady performers", what: "Creators who land every time: most of their last 30 posts within half of their usual.", bars: [26, 30, 27, 31, 28, 30, 29], tone: "green" },
  { id: "rising", label: "Rising", what: "Creators whose newest 10 posts beat the 10 before by 1.5× or more.", bars: [8, 12, 15, 19, 24, 31, 39], tone: "green" },
  { id: "mostViewed", label: "Most viewed", what: "The biggest on-topic videos, whatever the creator's size.", bars: [40, 33, 27, 21, 16, 12, 9], tone: "grey" },
];
const SIZES: { id: Size; label: string; range: string; lo: number; hi: number | null }[] = [
  { id: "small", label: "Small", range: "Under 10K followers", lo: 0, hi: 10_000 },
  { id: "growing", label: "Growing", range: "10K to 100K", lo: 10_000, hi: 100_000 },
  { id: "established", label: "Established", range: "100K to 1M", lo: 100_000, hi: 1_000_000 },
  { id: "big", label: "Big", range: "Over 1M", lo: 1_000_000, hi: null },
];
const WINDOWS: [number, string][] = [[30, "30 days"], [90, "90 days"], [180, "6 months"]];
const DEPTHS = [
  { id: "quick", label: "Quick", videos: 300, creators: 40 },
  { id: "standard", label: "Standard", videos: 1000, creators: 140 },
  { id: "deep", label: "Deep", videos: 2000, creators: 280 },
] as const;
const LIMIT = { minVideos: 50, minCreators: 5, maxVideos: 3000, maxCreators: 400 };
/** Languages offered beside the ones their markets suggest. */
const COMMON = ["en", "es", "fr", "pt", "de"];

const money = (x: number) => (x === 0 ? "$0" : `$${x.toFixed(2)}`);
const toggle = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);
/** Sizes a saved follower range covers (plans from before sizes). */
const sizesIn = ([lo, hi]: [number, number | null]) => SIZES.filter((s) => (hi === null || s.lo < hi) && (s.hi === null || s.hi > lo)).map((s) => s.id);
const rangeOf = (sizes: Size[]): [number, number | null] => {
  const on = SIZES.filter((s) => sizes.includes(s.id));
  if (!on.length) return [0, null];
  return [on[0].lo, on.some((s) => s.hi === null) ? null : Math.max(...on.map((s) => s.hi as number))];
};
const day = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(Date.parse(iso) + 1); // Apify gives the cycle's last millisecond; it resets the next day
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};
const word = (platform: string) => (platform === "youtube" ? "Short" : platform === "instagram" ? "reel" : platform === "tiktok" ? "video" : "post");

function Face({ src, name }: { src: string | null; name: string }) {
  const [broken, setBroken] = useState(!src);
  if (broken) return <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-ground2 text-[10px] font-semibold text-muted">{name.slice(0, 1).toUpperCase()}</span>;
  return <img src={src ?? ""} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-[22px] w-[22px] shrink-0 rounded-full object-cover" />;
}

/** One real example of a kind of find, from the last search. */
function exampleOf(id: Find, s: Space | null): { name: string; pic: string | null; text: string } | null {
  const f = (s as (Space & { finds?: Record<string, any[]> }) | null)?.finds; // eslint-disable-line @typescript-eslint/no-explicit-any
  const x = f?.[id]?.[0];
  if (!x) return null;
  const pic = x.pic ?? s?.creators[x.key]?.pic ?? null;
  if (id === "breakout") return { name: x.name, pic, text: `${k(x.views)} views, ${Math.round(x.over).toLocaleString("en-US")}× usual` };
  if (id === "steady") return { name: x.name, pic, text: `${x.kept} of ${x.n} near their usual ${k(x.usual)}` };
  if (id === "rising") return { name: x.name, pic, text: `${k(x.before)} → ${k(x.newest)} a post` };
  return { name: x.name, pic, text: `${k(x.views)} views on one ${word(x.platform)}` };
}

function Section({ title, right, sub, children, gap = "gap-3.5" }: { title: string; right?: React.ReactNode; sub?: string; children: React.ReactNode; gap?: string }) {
  return (
    <section className={`flex flex-col rounded-[20px] border border-line bg-white p-[22px] ${gap}`}>
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[18px] font-bold leading-[22px] tracking-[-0.015em]">{title}</h2>
          {right}
        </div>
        {sub && <p className="text-[13px] leading-[19px] text-muted">{sub}</p>}
      </div>
      {children}
    </section>
  );
}

function Stepper({ value, set, min, max, step, unit }: { value: number; set: (n: number) => void; min: number; max: number; step: number; unit: string }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = (raw: string) => { const x = Math.round(Number(raw.replace(/[^\d]/g, ""))); set(Math.max(min, Math.min(max, Number.isFinite(x) && x > 0 ? x : min))); };
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="text-[12px] leading-4 text-muted">{unit}</span>
      <span className="flex h-10 items-center rounded-[10px] border border-strong bg-white">
        <button type="button" onClick={() => set(Math.max(min, value - step))} className="flex h-full w-9 items-center justify-center text-muted hover:text-ink" aria-label={`Fewer ${unit}`}><Minus size={12} /></button>
        <input value={text} onChange={(e) => setText(e.target.value)} onBlur={(e) => commit(e.target.value)} onKeyDown={(e) => e.key === "Enter" && commit((e.target as HTMLInputElement).value)} className="w-full min-w-0 bg-transparent text-center font-mono text-[14px] outline-none" />
        <button type="button" onClick={() => set(Math.min(max, value + step))} className="flex h-full w-9 items-center justify-center text-muted hover:text-ink" aria-label={`More ${unit}`}><Plus size={12} /></button>
      </span>
    </label>
  );
}

export default function Setup() {
  const L = useLive();
  const nav = useNavigate();
  const host = L.me?.site;
  const { data: b } = useBrief(host);
  const S = useSpace(host);
  const last = S.data;
  const saved = last?.plan as Plan | undefined;
  const have = new Set(L.me?.connections.map((c) => c.platform) ?? []);

  const [apps, setApps] = useState<string[] | null>(null);
  const [finds, setFinds] = useState<Find[] | null>(null);
  const [languages, setLanguages] = useState<string[] | null>(null);
  const [sizes, setSizes] = useState<Size[] | null>(null);
  const [windowDays, setWindow] = useState<number | null>(null);
  const [depth, setDepth] = useState<string | null>(null);
  const [own, setOwn] = useState<{ videos: number; creators: number } | null>(null);
  const [cap, setCap] = useState<number | null>(null);
  const [capText, setCapText] = useState<string | null>(null);
  const [addingCountry, setAddingCountry] = useState(false);
  const [moreLangs, setMoreLangs] = useState(false);
  const [q, setQ] = useState<Q | null>(null);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [appStates, setAppStates] = useState<AppStates>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // what they picked last time, else Petri's defaults
  const markets = b?.markets.filter((m) => m.on).map((m) => m.code) ?? [];
  const baseLang = b?.language ?? "en";
  const suggested = languagesFor(markets, [baseLang]);
  const A = apps ?? saved?.apps ?? ["youtube", "instagram", "tiktok"];
  const F = finds ?? saved?.finds ?? ["breakout", "steady", "rising"];
  const LG = languages ?? saved?.languages ?? [baseLang, ...suggested];
  const SZ = sizes ?? saved?.sizes ?? (saved?.followers ? sizesIn(saved.followers) : ["small", "growing"]);
  const W = windowDays ?? saved?.windowDays ?? 90;
  const savedDepth = saved ? DEPTHS.find((d) => d.videos === saved.videos && d.creators === saved.creators)?.id ?? "own" : "quick";
  const D = depth ?? savedDepth;
  const size = D === "own" ? own ?? { videos: saved?.videos ?? 300, creators: saved?.creators ?? 40 } : DEPTHS.find((d) => d.id === D)!;
  const xState = appStates.x;
  const usable = (id: string) => { const a = APPS.find((x) => x.id === id)!; return have.has(a.platform) && !(id === "x" && xState?.noCredits); };
  const live = A.filter(usable);
  const C = cap ?? saved?.capUsd ?? 5;

  const plan: Plan = useMemo(() => ({
    apps: live, markets, languages: LG, language: LG[0] ?? "en", windowDays: W, videos: size.videos, creators: size.creators,
    sizes: SZ, followers: rangeOf(SZ), finds: F, capUsd: C,
  }), [live.join(), markets.join(), LG.join(), W, size.videos, size.creators, SZ.join(), F.join(), C]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!live.length) { setQ(null); return; }
    const t = setTimeout(() => api<Q>("/api/space/quote", { body: plan }).then(setQ).catch(() => setQ(null)), 200);
    return () => clearTimeout(t);
  }, [plan]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!host) return;
    api<AppStates>(`/api/space/apps?host=${encodeURIComponent(host)}`).then(setAppStates).catch(() => {});
  }, [host]);
  const apifyOn = have.has("apify");
  useEffect(() => {
    if (!apifyOn) return;
    api<Balance>("/api/apify/balance").then(setBalance).catch(() => setBalance(null));
  }, [apifyOn]);

  if (!b) return <div className="min-h-screen bg-ground"><Steps at={2} /><Empty title="Check your brief first" action={<Btn to="/brief">Your brief</Btn>} /></div>;

  const per = q?.per ?? {};
  const usd = q?.usd ?? 0;
  const paid = live.filter((a) => (per[a]?.usd ?? 0) > 0);
  const videos = Object.values(per).reduce((t, p) => t + p.videos, 0);
  const creators = Object.values(per).reduce((t, p) => t + p.creators, 0);
  const left = balance && paid.some((a) => APPS.find((x) => x.id === a)?.platform === "apify") ? balance.leftUsd : null;
  const short = left !== null && usd > left;
  const overCap = usd > C;
  const running = S.status === "running";
  const counts = last ? SIZES.map((s) => Object.values(last.creators).filter((c) => c.followers !== null && c.followers >= s.lo && (s.hi === null || c.followers < s.hi)).length) : null;
  const langList = [...new Set([...LG, ...suggested, ...COMMON])];
  const moreList = Object.keys(LANGUAGES).filter((l) => !langList.includes(l)).sort((a, b) => langName(a).localeCompare(langName(b)));
  const why = suggested.filter((l) => LG.includes(l));
  const whyFrom = why.map((l) => markets.filter((c) => languagesFor([c]).includes(l))).flat();
  const startLabel = q ? `Start search · about ${money(usd)}` : "Start search";
  const ready = live.length > 0 && F.length > 0 && !!q;

  const start = async () => {
    if (!host || !ready) return;
    setBusy(true); setErr(null);
    try { await startSearch(host, plan); nav("/searching"); } catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  const setMarket = (code: string, on: boolean) => editBrief((x) => {
    const m = x.markets.find((y) => y.code === code);
    if (m) m.on = on; else if (on) x.markets.push({ code, name: countryName(code), price: "", from: null, on: true });
    return x;
  });
  const commitCap = (raw: string) => { const x = Math.round(Number(raw.replace(/[^\d.]/g, ""))); setCap(Math.max(1, Math.min(500, Number.isFinite(x) && x > 0 ? x : C))); setCapText(null); };
  const StartBtn = ({ big = false }: { big?: boolean }) => running
    ? <Link to="/searching" className={`flex items-center justify-center gap-2 rounded-xl bg-ink font-semibold text-white ${big ? "h-12 text-[15px]" : "h-[42px] px-[18px] text-[14px]"}`}>See the search running <ArrowRight size={15} weight="bold" /></Link>
    : <button type="button" onClick={start} disabled={!ready || busy} className={`flex items-center justify-center gap-2 rounded-xl bg-green font-semibold text-white enabled:hover:brightness-105 disabled:opacity-40 ${big ? "h-12 text-[15px]" : "h-[42px] px-[18px] text-[14px]"}`}>
        {busy ? "Starting…" : startLabel}{!big && !busy && <ArrowRight size={15} weight="bold" />}
      </button>;

  return (
    <div className="min-h-screen bg-ground text-ink">
      <Steps at={2} />
      <main className="mx-auto flex w-full max-w-[1184px] flex-col gap-7 px-6 pb-12 pt-9 lg:px-14">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-[13px] font-medium leading-4 text-greenink">Step 3 of 4</p>
            <h1 className="text-[34px] font-bold leading-10 tracking-[-0.03em]">Search setup</h1>
            <p className="text-[15px] leading-[22px] text-muted">Where Petri looks, what counts as a find, and what it may spend. Nothing runs until you press Start.</p>
          </div>
          <div className="flex shrink-0 gap-2.5"><StartBtn /></div>
        </div>

        <div className="flex flex-col items-start gap-6 min-[1340px]:flex-row">
          <div className="flex w-full min-w-0 flex-col gap-4 min-[1340px]:max-w-[708px] min-[1340px]:flex-1">
            {/* apps */}
            <Section title="Apps to search" right={<p className="text-[13px] leading-4 text-muted">Each runs on your own account</p>}>
              <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                {APPS.map((a) => {
                  const connected = have.has(a.platform);
                  const noCredits = a.id === "x" && !!xState?.noCredits;
                  const on = connected && !noCredits && A.includes(a.id);
                  const p = per[a.id];
                  return (
                    <div key={a.id} role={connected && !noCredits ? "button" : undefined} tabIndex={connected && !noCredits ? 0 : undefined}
                      onClick={() => connected && !noCredits && setApps(toggle(A, a.id))} onKeyDown={(e) => (e.key === " " || e.key === "Enter") && connected && !noCredits && (e.preventDefault(), setApps(toggle(A, a.id)))}
                      className={`flex min-w-0 flex-col gap-2.5 rounded-[14px] p-3.5 ${on ? "cursor-pointer border-[1.5px] border-ink bg-white" : connected && !noCredits ? "cursor-pointer border border-line bg-white hover:border-strong" : "border border-line bg-ground"}`}>
                      <div className="flex items-center justify-between">
                        <img src={LOGO[a.id]} alt="" style={{ width: a.size, height: a.size }} className={on || (connected && !noCredits) ? "" : "opacity-70"} />
                        <Tick on={on} />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <p className={`text-[15px] font-semibold leading-[18px] ${on ? "text-ink" : "text-muted"}`}>{a.label}</p>
                        <p className="text-[12px] leading-4 text-muted">{a.how}</p>
                      </div>
                      {!connected
                        ? <Link to="/activity" onClick={(e) => e.stopPropagation()} className="text-[13px] leading-4 text-amber underline-offset-2 hover:underline">Connect {a.platform === "apify" ? "Apify" : a.label} on One</Link>
                        : noCredits
                          ? <p className="text-[13px] leading-4 text-amber" title={xState?.at ? `X said so on ${new Date(xState.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : undefined}>No X credits left</p>
                          : a.id === "youtube"
                            ? <p className="font-mono text-[13px] leading-4 text-greenink">Free</p>
                            : on && p
                              ? <p className="font-mono text-[13px] leading-4">about {money(p.usd)}</p>
                              : <p className="text-[13px] leading-4 text-faint">{on ? "…" : "Off"}</p>}
                    </div>
                  );
                })}
              </div>
            </Section>

            {/* finds */}
            <Section title="What counts as a find" sub="Pick any. Petri already measures each creator's last 30 posts, so these cost nothing extra and you can change them after the search.">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {FINDS.map((f) => {
                  const on = F.includes(f.id);
                  const ex = exampleOf(f.id, last);
                  return (
                    <button key={f.id} type="button" onClick={() => setFinds(toggle(F, f.id))} aria-pressed={on}
                      className={`flex flex-col gap-3 rounded-[14px] bg-white p-4 text-left ${on ? "border-[1.5px] border-ink" : "border border-line hover:border-strong"}`}>
                      <span className="flex w-full items-start justify-between">
                        <span className="flex h-10 items-end gap-[3px]" aria-hidden>
                          {f.bars.map((h, i) => <span key={i} className="w-1.5 shrink-0 rounded-[2px]" style={{ height: h, background: f.tone === "grey" ? "#B9B5AB" : f.peak === undefined || f.peak === i ? "#447D5D" : "#D6D3CA" }} />)}
                        </span>
                        <Tick on={on} />
                      </span>
                      <span className="flex flex-col gap-[3px]">
                        <span className="text-[15px] font-semibold leading-[18px]">{f.label}</span>
                        <span className="text-[13px] leading-[18px] text-muted">{f.what}</span>
                      </span>
                      {ex && (
                        <span className="mt-auto flex w-full items-center gap-2 border-t border-ground2 pt-2.5">
                          <Face src={ex.pic} name={ex.name} />
                          <span className="min-w-0 text-[12px] leading-4 text-muted"><span className="font-semibold text-ink">{ex.name}</span> · {ex.text}</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </Section>

            {/* countries and languages */}
            <Section title="Countries and languages" gap="gap-[18px]" right={<p className="text-[13px] leading-4 text-muted">Countries come from your brief</p>}>
              <div className="flex flex-col gap-2.5">
                <p className="text-[13px] font-semibold leading-4 text-muted">{markets.length ? `Countries · ${markets.length}` : "Countries · anywhere"}</p>
                <div className="flex flex-wrap gap-2">
                  {markets.map((c) => (
                    <span key={c} className="group flex items-center gap-2 rounded-full bg-ink py-[7px] pl-2 pr-3">
                      <Flag code={c} />
                      <span className="text-[13px] leading-4 text-ground">{countryName(c)}</span>
                      <button type="button" onClick={() => setMarket(c, false)} aria-label={`Leave out ${countryName(c)}`} className="-mr-1 hidden text-[#A8A69E] hover:text-white group-hover:inline"><XIcon size={11} weight="bold" /></button>
                    </span>
                  ))}
                  <button type="button" onClick={() => setAddingCountry(!addingCountry)} className="flex items-center gap-1.5 rounded-full border border-dashed border-strong px-3 py-[7px] text-[13px] leading-4 text-muted hover:border-ink hover:text-ink">
                    {addingCountry ? <><XIcon size={11} /> Done</> : <><Plus size={11} /> Add from 195 countries</>}
                  </button>
                </div>
                {addingCountry && (
                  <div className="max-w-[420px]">
                    <CountrySearch picked={new Set(markets)} anywhere={!markets.length} autoFocus compact
                      onAdd={(c) => setMarket(c, true)}
                      onRegion={(codes) => editBrief((x) => { for (const c of codes) { const m = x.markets.find((y) => y.code === c); if (m) m.on = true; else x.markets.push({ code: c, name: countryName(c), price: "", from: null, on: true }); } return x; })}
                      onAnywhere={() => editBrief((x) => { x.markets = x.markets.filter((m) => m.price).map((m) => ({ ...m, on: false })); return x; })} />
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2.5">
                <p className="text-[13px] font-semibold leading-4 text-muted">Languages · pick any</p>
                <div className="flex flex-wrap gap-2">
                  {langList.map((l) => {
                    const on = LG.includes(l);
                    return (
                      <button key={l} type="button" aria-pressed={on} onClick={() => setLanguages(on && LG.length === 1 ? LG : toggle(LG, l))}
                        className={`flex items-center gap-1.5 rounded-full px-3 py-[7px] text-[13px] leading-4 ${on ? "bg-ink text-ground" : "border border-line text-ink hover:border-strong"}`}>
                        {on && <CheckIcon size={11} weight="bold" />}{langName(l)}
                      </button>
                    );
                  })}
                  {!moreLangs
                    ? <button type="button" onClick={() => setMoreLangs(true)} className="rounded-full border border-dashed border-strong px-3 py-[7px] text-[13px] leading-4 text-muted hover:border-ink hover:text-ink">+ More languages</button>
                    : <select autoFocus value="" onChange={(e) => { if (e.target.value) setLanguages([...LG, e.target.value]); setMoreLangs(false); }} onBlur={() => setMoreLangs(false)} className="h-[30px] rounded-full border border-ink bg-white px-3 text-[13px] outline-none">
                        <option value="">Pick a language</option>
                        {moreList.map((l) => <option key={l} value={l}>{langName(l)}</option>)}
                      </select>}
                </div>
                <p className="text-[12px] leading-[17px] text-muted">
                  {why.length > 0 && `${and(why.map(langName))} ${why.length === 1 ? "is" : "are"} suggested because you sell in ${and([...new Set(whyFrom)].map(countryShort))}. `}
                  Instagram doesn't say where a creator lives, so Petri goes by the caption's language there.
                </p>
              </div>
            </Section>

            {/* creator sizes */}
            <Section title="Creators to hire" right={<p className="text-[13px] leading-4 text-muted">{counts ? "Pick any sizes · in your last search" : "Pick any sizes"}</p>}>
              <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                {SIZES.map((s, i) => {
                  const on = SZ.includes(s.id);
                  return (
                    <button key={s.id} type="button" aria-pressed={on} onClick={() => setSizes(toggle(SZ, s.id))}
                      className={`flex flex-col gap-1.5 rounded-[14px] bg-white p-3.5 text-left ${on ? "border-[1.5px] border-ink" : "border border-line hover:border-strong"}`}>
                      <span className="flex w-full justify-between"><span className="text-[14px] font-semibold leading-[18px]">{s.label}</span><Tick on={on} size={18} /></span>
                      <span className="text-[12px] leading-4 text-muted">{s.range}</span>
                      {counts && <span className={`text-[22px] font-bold leading-7 tracking-[-0.02em] ${on ? "text-ink" : "text-faint"}`}>{counts[i]}</span>}
                    </button>
                  );
                })}
              </div>
              <p className="text-[12px] leading-4 text-muted">{SZ.length ? "Only shapes the Creators list. A video worth learning from shows up whatever its creator's size." : "No size picked, so Petri keeps creators of every size."}</p>
            </Section>

            {/* window and depth */}
            <Section title="How far back, how deep" gap="gap-4" right={
              <div className="flex rounded-[11px] bg-ground2 p-[3px]">
                {WINDOWS.map(([d, label]) => <button key={d} type="button" onClick={() => setWindow(d)} className={`rounded-lg px-3 py-1.5 text-[13px] leading-4 ${W === d ? "bg-white font-semibold text-ink" : "text-muted hover:text-ink"}`}>{label}</button>)}
              </div>
            }>
              <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                {DEPTHS.map((d) => {
                  const on = D === d.id;
                  const price = q?.depths?.[d.id];
                  return (
                    <button key={d.id} type="button" onClick={() => setDepth(d.id)} aria-pressed={on} className={`flex flex-col gap-1 rounded-[14px] bg-white p-3.5 text-left ${on ? "border-[1.5px] border-ink" : "border border-line hover:border-strong"}`}>
                      <span className="text-[14px] font-semibold leading-[18px]">{d.label}</span>
                      <span className="text-[12px] leading-4 text-muted">{n(d.videos)} videos · {d.creators} creators</span>
                      {price !== undefined && <span className={`pt-1.5 font-mono text-[13px] leading-4 ${on ? "text-ink" : "text-muted"}`}>about {money(price)}</span>}
                    </button>
                  );
                })}
                <button type="button" onClick={() => { setDepth("own"); if (!own) setOwn({ videos: size.videos, creators: size.creators }); }} aria-pressed={D === "own"} className={`flex flex-col gap-1 rounded-[14px] bg-white p-3.5 text-left ${D === "own" ? "border-[1.5px] border-ink" : "border border-dashed border-strong hover:border-ink"}`}>
                  <span className="text-[14px] font-semibold leading-[18px]">Your own</span>
                  <span className="text-[12px] leading-4 text-muted">{D === "own" ? `${n(size.videos)} videos · ${size.creators} creators` : "Pick the numbers"}</span>
                  {q?.depths && <span className={`pt-1.5 font-mono text-[13px] leading-4 ${D === "own" ? "text-ink" : "text-muted"}`}>{D === "own" ? `about ${money(usd)}` : `from ${money(q.depths.min)}`}</span>}
                </button>
              </div>
              {D === "own" && (
                <div className="flex gap-3 rounded-[14px] bg-ground p-3.5">
                  <Stepper value={size.videos} set={(v) => setOwn({ ...size, videos: v })} min={LIMIT.minVideos} max={LIMIT.maxVideos} step={50} unit="videos" />
                  <Stepper value={size.creators} set={(v) => setOwn({ ...size, creators: v })} min={LIMIT.minCreators} max={LIMIT.maxCreators} step={5} unit="creators to measure" />
                </div>
              )}
            </Section>
          </div>

          {/* this search */}
          <aside className="flex w-full flex-col gap-[18px] rounded-[20px] border border-line bg-white p-[22px] min-[1340px]:sticky min-[1340px]:top-6 min-[1340px]:w-[340px] min-[1340px]:shrink-0" style={{ boxShadow: "0 12px 32px rgba(11,12,10,.06)" }}>
            <div className="flex flex-col gap-1.5">
              <p className="text-[13px] font-medium leading-4 text-muted">This search</p>
              <p className="text-[24px] font-bold leading-[29px] tracking-[-0.025em]">{live.length ? (q ? `About ${n(videos)} videos and ${n(creators)} creators` : "Pricing it…") : "Pick an app to search"}</p>
              <p className="text-[13px] leading-4 text-muted">{[markets.length ? `${markets.length} ${markets.length === 1 ? "country" : "countries"}` : "Anywhere", LG.map(langName).join(", "), `last ${WINDOWS.find(([d]) => d === W)?.[1] ?? `${W} days`}`].join(" · ")}</p>
            </div>
            {q && (
              <div className="flex flex-col gap-2.5">
                {usd > 0 && (
                  <div className="flex h-2.5 shrink-0 gap-0.5 overflow-hidden rounded-[5px]">
                    {paid.map((a) => <div key={a} style={{ width: `${(per[a].usd / usd) * 100}%`, background: BAR[a] }} title={`${APPS.find((x) => x.id === a)?.label} ${money(per[a].usd)}`} />)}
                  </div>
                )}
                {live.map((a) => (
                  <div key={a} className="flex items-center gap-2.5">
                    <img src={LOGO[a]} alt="" className="h-[15px] w-[15px] shrink-0" />
                    <p className="flex-1 text-[13px] leading-4">{APPS.find((x) => x.id === a)?.label}</p>
                    <p className="text-[12px] leading-4 text-muted">{n(per[a]?.videos ?? 0)} videos</p>
                    <p className="w-[52px] shrink-0 text-right font-mono text-[13px] leading-4">{money(per[a]?.usd ?? 0)}</p>
                  </div>
                ))}
                <div className="flex items-baseline justify-between border-t border-line pt-2.5">
                  <p className="text-[15px] font-semibold leading-[18px]">Total, about</p>
                  <p className="font-mono text-[22px] font-medium leading-7 tracking-[-0.02em]">{money(usd)}</p>
                </div>
              </div>
            )}
            <div className="flex flex-col gap-2">
              <p className="text-[13px] font-semibold leading-4">Finds</p>
              <div className="flex flex-wrap gap-1.5">
                {F.length ? FINDS.filter((f) => F.includes(f.id)).map((f) => <span key={f.id} className="rounded-full bg-agar px-[9px] py-1 text-[12px] leading-4 text-greenink">{f.label}</span>) : <span className="text-[12px] leading-4 text-amber">Pick at least one kind of find.</span>}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className={`flex items-center justify-between rounded-xl border px-3 py-2.5 ${overCap ? "border-amber" : "border-strong"}`}>
                <span className="text-[13px] leading-4">Stop if it passes</span>
                <span className="flex items-center font-mono text-[14px] leading-[18px]"><span>$</span><input value={capText ?? String(C)} onChange={(e) => setCapText(e.target.value)} onBlur={(e) => commitCap(e.target.value)} onKeyDown={(e) => e.key === "Enter" && commitCap((e.target as HTMLInputElement).value)}
                    inputMode="decimal" aria-label="Stop if it passes, in dollars" className="bg-transparent text-left outline-none" style={{ width: `${Math.max(1, (capText ?? String(C)).length) + 0.2}ch` }} />
                </span>
              </label>
              {overCap && q && !short && <p className="px-1 text-[12px] leading-[17px] text-amber">More than your limit. Petri stops at {money(C)} and keeps what it found by then.</p>}
              {left !== null && (
                <div className={`flex flex-col gap-1.5 rounded-xl px-3 py-2.5 ${short ? "bg-amberbg" : "bg-ground"}`}>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-[7px]"><img src={LOGO.apify} alt="" className="h-[15px] w-[15px]" /><span className="text-[13px] leading-4">Left on Apify this month</span></span>
                    <span className="font-mono text-[14px] leading-[18px]">{money(left)}</span>
                  </div>
                  {short && <p className="text-[12px] leading-[17px] text-[#6B4A33]">Less than this search. Petri stops at {money(Math.min(left, C))}, or add funds in Apify.{balance?.resetsAt ? ` Resets ${day(balance.resetsAt)}.` : ""}</p>}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2.5">
              <StartBtn big />
              {err && <p className="text-center text-[12px] leading-[17px] text-danger">{err}</p>}
              <p className="text-center text-[12px] leading-[17px] text-muted">
                {paid.some((a) => a !== "x") ? "Apify charges your own account. " : ""}{paid.includes("x") ? "X charges your own account per read. " : ""}{q ? `Takes about ${q.minutes} minutes. ` : ""}You can stop any time and keep what it found.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

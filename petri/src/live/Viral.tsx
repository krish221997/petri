// What's working: the page after the search (breakouts, steady and rising creators, the ones to
// check first, and searching for more), and one video at a time (how it's made, make one like it).
// Every number is the saved search's own; nothing here is sample data.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowDown, ArrowRight, ArrowUp, CircleNotch } from "@phosphor-icons/react";
import { LOGO } from "../components/kit";
import { Btn, Cover, Empty, Header, Logo } from "./shell";
import { COUNTRY, PLATFORM, ago, api, k, loadSpace, mmss, n, usd, useBrief, useLive, useSpace, type Fit, type Space, type Video } from "./store";

const LOGO_OF: Record<string, string> = { youtube: "youtube", instagram: "instagram", tiktok: "tiktok", x: "x" };

// ---- finds: what the server worked out from each creator's last posts (pipelines/finds.mjs) ----------
export type FindClip = { id: string; key: string; platform: string; code: string; name: string; pic: string | null; followers: number | null; title: string | null; poster: string | null; url: string | null; views: number; over: number; usual: number; others: number | null; posted: string | null; status: string };
type FindPerson = { key: string; platform: string; handle: string; name: string; pic: string | null; followers: number | null; country: string | null; profile: string | null; usual: number; n: number; best: string | null };
export type SteadyFind = FindPerson & { kept: number; share: number; last: number[] };
export type RisingFind = FindPerson & { before: number; newest: number; by: number; last: number[] };
export type CheckFind = FindClip & { flag: string | null; reason: string; likes: number | null; comments: number | null };
export type Finds = { breakout: FindClip[]; steady: SteadyFind[]; rising: RisingFind[]; mostViewed: FindClip[]; check: CheckFind[]; counts: Record<"breakout" | "steady" | "rising" | "mostViewed" | "check", number> };

const clipOf = (v: Video, D: Space): FindClip => ({ id: v.id, key: v.key, platform: v.platform, code: v.code, name: v.name, pic: D.creators[v.key]?.pic ?? null, followers: D.creators[v.key]?.followers ?? null, title: v.title, poster: v.poster, url: v.url, views: v.views, over: v.over, usual: v.usual, others: v.others, posted: v.posted, status: v.status });
/** The space's finds; a server that predates them still gives breakouts and checks from its videos. */
export function findsIn(D: Space | null | undefined): Finds | null {
  if (!D) return null;
  const f = (D as Space & { finds?: Finds | null }).finds;
  if (f) return f;
  const byOver = (a: Video, b: Video) => b.over - a.over;
  const breakout = D.videos.filter((v) => v.status === "breakout").sort(byOver).map((v) => clipOf(v, D));
  const check = D.videos.filter((v) => v.status === "check").sort(byOver).map((v) => ({ ...clipOf(v, D), flag: v.flag, reason: v.flag ?? "Check it first", likes: v.likes, comments: v.comments }));
  return { breakout, steady: [], rising: [], mostViewed: [], check, counts: { breakout: breakout.length, steady: 0, rising: 0, mostViewed: 0, check: check.length } };
}
export const hasPeopleFinds = (D: Space | null | undefined) => !!(D as (Space & { finds?: Finds | null }) | null)?.finds;

/** 24.4M, not 24M: one decimal for millions where a single number stands alone. */
export const big = (x: number) => (x >= 1e6 ? `${(x / 1e6).toFixed(1).replace(/\.0$/, "")}M` : k(x));
/** 2,922× / 64× / 1.9× */
export const times = (x: number) => `${x >= 10 ? n(Math.round(x)) : x.toFixed(1).replace(/\.0$/, "")}×`;
export const steadyLine = (s: SteadyFind) => `${s.kept} of ${s.n} posts near ${k(s.usual)} views`;
export function risingLine(r: RisingFind) {
  const b = r.newest / r.before;
  return b >= 1.85 && b < 2 ? "Newest posts get almost twice the views" : b >= 2 && b < 2.15 ? "Newest posts get twice the views" : `Newest posts get ${times(b)} the views`;
}

/** An app's own mark, small; the white one on dark surfaces where the colour one would vanish. */
const MARK: Record<string, [string, string]> = { youtube: [LOGO.youtube, LOGO.youtube], instagram: [LOGO.instagram, LOGO.instagram], tiktok: [LOGO.tiktok, LOGO.tiktokW], x: [LOGO.x, LOGO.xW] };
export function AppMark({ p, size = 14, dark = false }: { p: string; size?: number; dark?: boolean }) {
  const m = MARK[p];
  return m ? <img src={dark ? m[1] : m[0]} alt="" className="shrink-0" style={{ width: size, height: size }} /> : null;
}

/** A creator's face; their initial when the app's picture has expired. */
export function Face({ src, name, size = 32, className = "" }: { src: string | null | undefined; name: string; size?: number; className?: string }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  if (!src || bad) return <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-ground2 font-semibold text-muted ${className}`} style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}>{(name.trim()[0] ?? "?").toUpperCase()}</span>;
  return <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setBad(true)} className={`shrink-0 rounded-full object-cover ${className}`} style={{ width: size, height: size, boxShadow: "0 0 0 1px rgba(11,12,10,.08)" }} />;
}

/** How a person is asked for: "Mandeep" for "Mandeep Joon", the channel's own name otherwise. */
export function callName(name: string) {
  const clean = name.split(/\s*[|–—]\s*|\s+-\s+/)[0].replace(/[^\p{L}\p{N}\s.'&]/gu, "").trim() || name;
  const w = clean.split(/\s+/);
  return w.length === 2 && /^\p{Lu}\p{Ll}+$/u.test(w[0]) && /^\p{Lu}\p{Ll}+$/u.test(w[1]) ? w[0] : clean;
}

const SHORT_COUNTRY: Record<string, string> = { AE: "UAE", GB: "UK", US: "United States" };
const langName = (code: string) => { try { return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code; } catch { return code; } };

function usePlatform() {
  const p = new URLSearchParams(location.search).get("app");
  return p && PLATFORM[p] ? p : null;
}
/** All apps, or one; the count beside each is its breakouts (Creators uses it). */
export function PlatformTabs({ d, base }: { d: Space; base: string }) {
  const at = usePlatform();
  const counts = Object.fromEntries(Object.keys(PLATFORM).map((p) => [p, d.videos.filter((v) => v.platform === p && v.status === "breakout").length]));
  const tabs = [null, ...Object.keys(PLATFORM).filter((p) => d.plan.apps.includes(p))];
  return (
    <div className="inline-flex rounded-control border border-line bg-white p-1">
      {tabs.map((p) => (
        <Link key={p ?? "all"} to={p ? `${base}${base.includes("?") ? "&" : "?"}app=${p}` : base} className={`flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] ${at === p ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>
          {p ? PLATFORM[p] : "All apps"}{p && <span className={`tnum text-[11px] ${at === p ? "text-white/70" : "text-faint"}`}>{counts[p]}</span>}
        </Link>
      ))}
    </div>
  );
}

function useData() {
  const L = useLive();
  const s = useSpace(L.me?.site);
  return { L, s, d: s.data };
}
function Gate({ sec, s, children }: { sec: string; s: ReturnType<typeof useSpace>; children: () => React.ReactNode }) {
  if (s.status === "loading") return <div className="min-h-screen bg-ground"><Header sec={sec} /><Empty title="Loading" /></div>;
  if (!s.data) return <div className="min-h-screen bg-ground"><Header sec={sec} /><Empty title={s.status === "running" ? "Your search is still running" : "No search yet"} sub={s.status === "running" ? "This page fills in when it's done." : "Read your site, check the brief, then search."} action={s.status === "running" ? <Btn to="/searching">Watch it</Btn> : <Btn to="/setup">Set up the search</Btn>} /></div>;
  return <>{children()}</>;
}

/** The page width the v10 boards use: 1072 px of content beside the rail. */
export function Page({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-[1184px] px-6 pb-20 pt-9 lg:px-14">{children}</main>;
}

// ---- What's working --------------------------------------------------------------------------------
function MiniBars({ hs, colors }: { hs: number[]; colors: string[] }) {
  return <span className="flex h-[30px] shrink-0 items-end gap-[3px]">{hs.map((h, i) => <span key={i} className="w-[5px] rounded-[2px]" style={{ height: h, background: colors[i] ?? colors[0] }} />)}</span>;
}
function Tile({ to, n: count, label, icon, tone }: { to: string; n: number; label: string; icon: ReactNode; tone: "dark" | "light" | "amber" }) {
  const box = tone === "dark" ? "bg-ink hover:brightness-110" : tone === "amber" ? "border border-[#E8D5C4] bg-amberbg hover:border-amber/40" : "border border-line bg-white hover:border-strong";
  return (
    <Link to={to} className={`flex items-center gap-3.5 rounded-2xl px-[18px] py-4 transition ${box}`}>
      {icon}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={`tnum text-[26px] font-bold leading-7 tracking-[-0.03em] ${tone === "dark" ? "text-white" : "text-ink"}`}>{n(count)}</span>
        <span className={`truncate text-[13px] leading-4 ${tone === "dark" ? "text-[#D6D3CA]" : tone === "amber" ? "text-amber" : "text-muted"}`}>{label}</span>
      </span>
    </Link>
  );
}

function AppPills({ d, base, counts }: { d: Space; base: string; counts: Record<string, number> }) {
  const at = usePlatform();
  return (
    <div className="flex rounded-[11px] border border-line bg-white p-[3px]">
      <Link to={base} className={`rounded-lg px-3 py-1.5 text-[13px] leading-4 ${!at ? "bg-ink font-semibold text-white" : "text-muted hover:text-ink"}`}>All apps</Link>
      {d.plan.apps.filter((p) => PLATFORM[p]).map((p) => (
        <Link key={p} to={`${base}?app=${p}`} title={PLATFORM[p]} className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] leading-4 ${at === p ? "bg-ink font-semibold text-white" : counts[p] ? "text-muted hover:text-ink" : "text-faint hover:text-ink"}`}>
          <AppMark p={p} size={14} dark={at === p} /><span className="tnum">{counts[p] ?? 0}</span>
        </Link>
      ))}
    </div>
  );
}

/** The other side's answer to POST /api/space/more/quote (pipelines/space.mjs quoteMore). */
export type MoreWay = "tiktok" | "deeper" | "phrases" | "further";
type MoreOption = { available: boolean; why: string | null; usd: number; per: Record<string, { videos: number; creators: number; usd: number }>; windowDays: number | null; phrases?: string[] };
export type MoreQuote = { add: MoreWay[]; options: Record<MoreWay, MoreOption>; usd: number; minutes: number };
type Balance = { usedUsd: number; limitUsd: number; leftUsd: number; resetsAt: string | null };
const money = (x: number) => (x === 0 ? "Free" : usd(x));
/** A quote for some ways; null when this server has no such route yet (404) or can't price it. */
export async function quoteMore(host: string, add: MoreWay[]): Promise<MoreQuote | null> {
  try { const r = await api<MoreQuote>(`/api/space/more/quote?host=${encodeURIComponent(host)}`, { body: { add } }); return r?.options ? r : null; }
  catch { return null; }
}
export const startMore = (host: string, add: MoreWay[]) => api(`/api/space/more?host=${encodeURIComponent(host)}`, { body: { add } });

/** Not what you wanted? Pick any; each shows its price and the button the total. Nothing runs until the click. */
function SearchMore({ D, boxRef, flash }: { D: Space; boxRef: React.RefObject<HTMLDivElement | null>; flash: boolean }) {
  const host = D.host;
  const b = useBrief(host);
  const nav = useNavigate();
  const tiktokRan = D.plan.apps.includes("tiktok") && D.apps.tiktok?.status === "done";
  const ran = D.plan.apps.filter((a) => D.apps[a]?.status === "done" && (a === "youtube" || a === "instagram")).map((a) => PLATFORM[a]);
  // what the brief has that the last search didn't use, for when the server can't say
  const used = new Set([...D.terms.phrases, ...D.terms.hashtags].map((x) => x.replace(/^#/, "").toLowerCase()));
  const briefNew = [...(b.data?.phrases ?? []).flatMap((g) => g?.items ?? []), ...(b.data?.hashtags ?? []).map((h) => `#${h.replace(/^#/, "")}`)].filter((x) => x && !used.has(x.replace(/^#/, "").toLowerCase()));
  const [sel, setSel] = useState<Set<MoreWay>>(() => new Set(tiktokRan ? [] : ["tiktok"]));
  const [q, setQ] = useState<MoreQuote | null>(null);
  const [asked, setAsked] = useState(false);
  const [bal, setBal] = useState<Balance | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const picked = [...sel].sort() as MoreWay[];

  useEffect(() => {
    let stop = false;
    api<Balance>(`/api/apify/balance?host=${encodeURIComponent(host)}`).then((r) => { if (!stop && typeof r?.leftUsd === "number" && typeof r?.limitUsd === "number") setBal(r); }).catch(() => {});
    return () => { stop = true; };
  }, [host]);
  useEffect(() => {
    let stop = false;
    quoteMore(host, picked).then((r) => { if (!stop) { setQ(r); setAsked(true); } });
    return () => { stop = true; };
  }, [host, picked.join(","), briefNew.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  const O = q?.options;
  const fresh = O?.phrases?.phrases?.length ? O.phrases.phrases : briefNew;
  const deeperVideos = O?.deeper ? Object.values(O.deeper.per ?? {}).reduce((t, x) => t + (x.videos ?? 0), 0) : 0;
  const ways: { id: MoreWay; title: string; sub: string; edit?: boolean; off?: boolean }[] = [];
  if (O ? O.tiktok.available : !tiktokRan) ways.push({ id: "tiktok", title: "Add TikTok", sub: D.plan.apps.includes("tiktok") ? "It didn't run last time" : "Not in your last search" });
  if (O ? O.deeper.available : ran.length > 0) ways.push({ id: "deeper", title: "Go deeper on the same topics", sub: deeperVideos ? `${n(deeperVideos)} more videos on ${ran.join(" and ") || "the same apps"}` : `More videos on ${ran.join(" and ") || "the same apps"}` });
  ways.push({ id: "phrases", title: "Try new phrases", sub: fresh.length ? fresh.slice(0, 3).join(", ") : "No new phrases in your brief since this search", edit: true, off: O ? !O.phrases.available : !fresh.length });
  if (O ? O.further.available : D.plan.windowDays < 180) ways.push({ id: "further", title: "Look further back", sub: `6 months instead of ${D.plan.windowDays} days` });
  const live = picked.filter((w) => ways.some((x) => x.id === w && !x.off));
  const total = q && live.length ? q.usd : null;
  const over = total !== null && bal !== null && total > bal.leftUsd;
  const flip = (id: MoreWay) => setSel((s) => { const x = new Set(s); if (x.has(id)) x.delete(id); else x.add(id); return x; });
  const go = async () => {
    setBusy(true); setMsg(null);
    try { await startMore(host, live); await loadSpace(host); nav("/searching"); }
    catch (e) { setMsg((e as { status?: number }).status === 404 ? "Search for more isn't on this server yet. Nothing was started." : (e as Error).message); setBusy(false); }
  };
  const resets = bal?.resetsAt ? new Date(bal.resetsAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : null;

  return (
    <div ref={boxRef} id="search-more" className={`flex scroll-mt-6 flex-col gap-3.5 rounded-[20px] border-[1.5px] border-ink bg-white p-[22px] shadow-[0_12px_32px_rgba(11,12,10,0.07)] transition-shadow ${flash ? "ring-4 ring-green/25" : ""}`}>
      <div className="flex flex-col gap-1">
        <h2 className="text-[18px] font-bold leading-[22px] tracking-[-0.015em]">Not what you wanted? Search for more</h2>
        <p className="text-[13px] leading-[19px] text-muted">Petri skips the {n(D.counts.found)} videos you've already seen and adds what it finds to this page.</p>
      </div>
      <div className="flex flex-col gap-2">
        {ways.map((o) => {
          const on = sel.has(o.id) && !o.off;
          const price = O?.[o.id]?.available ? O[o.id].usd : null;
          return (
            <div key={o.id} role="checkbox" aria-checked={on} aria-disabled={o.off} tabIndex={o.off ? -1 : 0} onClick={() => !o.off && flip(o.id)} onKeyDown={(ev) => { if (!o.off && (ev.key === " " || ev.key === "Enter")) { ev.preventDefault(); flip(o.id); } }}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-green/30 ${o.off ? "cursor-default border border-line" : on ? "cursor-pointer border-[1.5px] border-ink" : "cursor-pointer border border-line hover:border-strong"}`}>
              {on
                ? <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] bg-ink"><svg width="9" height="9" viewBox="0 0 10 10"><path d="M2 5.2L4.1 7.2L8 3" fill="none" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
                : <span className={`h-[18px] w-[18px] shrink-0 rounded-[5px] border-[1.5px] ${o.off ? "border-line bg-ground" : "border-strong"}`} />}
              <span className="flex min-w-0 grow flex-col gap-px">
                <span className={`text-[14px] font-semibold leading-[18px] ${o.off ? "text-muted" : ""}`}>{o.title}</span>
                <span className="truncate text-[12px] leading-4 text-muted">{o.sub}</span>
              </span>
              {o.edit && (o.off || price === null)
                ? <Link to="/brief" onClick={(ev) => ev.stopPropagation()} className="shrink-0 text-[13px] font-medium leading-4 text-greenink hover:underline">Edit</Link>
                : price !== null ? <span className={`shrink-0 text-[13px] leading-4 ${price === 0 ? "font-medium text-greenink" : `font-mono ${on ? "text-ink" : "text-muted"}`}`}>{money(price)}</span> : null}
            </div>
          );
        })}
      </div>
      {bal && (
        <div className="flex flex-col gap-2 rounded-xl bg-ground px-3.5 py-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-[13px] leading-4"><img src={LOGO.apify} alt="" className="h-4 w-4" />Left on your Apify plan</span>
            <span className="font-mono text-[13px] leading-4">{usd(bal.leftUsd)} of {usd(bal.limitUsd).replace(/\.00$/, "")}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-[3px] bg-line"><div className="h-full rounded-[3px] bg-green" style={{ width: `${Math.max(0, Math.min(100, (bal.leftUsd / Math.max(0.01, bal.limitUsd)) * 100))}%` }} /></div>
          <span className="text-[12px] leading-4 text-muted">{resets ? `Resets ${resets}. ` : ""}Petri stops before it runs out.</span>
        </div>
      )}
      {over && <p className="text-[13px] leading-[19px] text-amber">That's more than what's left on your Apify plan. Pick fewer, or wait until it resets.</p>}
      {msg && <p className="rounded-panel bg-amberbg px-3 py-2.5 text-[13px] text-amber">{msg}</p>}
      <button type="button" onClick={go} disabled={!live.length || busy || over || (asked && !q)} title={asked && !q ? "Search for more isn't on this server yet" : undefined} className="flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-green text-[15px] font-semibold text-white transition hover:brightness-[1.05] disabled:pointer-events-none disabled:opacity-40">
        {busy && <CircleNotch size={15} className="animate-spin" />}
        Search for more{total !== null && total > 0 ? <> · about <span className="font-mono">{usd(total)}</span></> : ""}
      </button>
      {asked && !q && live.length > 0 && <p className="-mt-1.5 text-center text-[12px] leading-4 text-muted">Petri can't price this yet, so it won't start a search.</p>}
    </div>
  );
}

export function FirstLook() {
  const { s, d } = useData();
  const app = usePlatform();
  const moreRef = useRef<HTMLDivElement>(null);
  const [flash, setFlash] = useState(false);
  const toMore = () => { moreRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); setFlash(true); setTimeout(() => setFlash(false), 1400); };
  return <Gate sec="viral" s={s}>{() => {
    const D = d!;
    const F = findsIn(D)!;
    const on = (p: string) => !app || p === app;
    const B = F.breakout.filter((v) => on(v.platform));
    const C = F.check.filter((v) => on(v.platform));
    const S = F.steady.filter((v) => on(v.platform));
    const R = F.rising.filter((v) => on(v.platform));
    const people = hasPeopleFinds(D);
    const counts = Object.fromEntries(D.plan.apps.map((p) => [p, F.breakout.filter((v) => v.platform === p).length]));
    const A = app ? D.apps[app] : null;
    const found = A ? A.found : D.counts.found, topic = A ? A.onTopic : D.counts.onTopic, measured = A ? A.measured : D.counts.creators;
    const markets = D.plan.markets.map((c) => SHORT_COUNTRY[c] ?? COUNTRY[c] ?? c).join(", ");
    const qa = app ? `app=${app}` : "";
    return (
      <div className="min-h-screen bg-ground text-ink">
        <Header sec="viral" />
        <Page>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex min-w-0 max-w-[660px] flex-col gap-2">
              <p className="text-[13px] font-medium leading-4 text-greenink">Last {D.plan.windowDays} days{markets ? ` · ${markets}` : ""} · {langName(D.plan.language)}</p>
              <h1 className="text-[34px] font-bold leading-10 tracking-[-0.03em]">What's working</h1>
              <p className="text-[15px] leading-[22px] text-muted">{n(found)} videos found, {n(topic)} on your topics, {n(measured)} creators measured{A ? ` on ${PLATFORM[app!]}` : ""}. {B.length + S.length + R.length ? "Here's what's worth your time." : "Nothing stood out yet. Search for more below."}</p>
            </div>
            <div className="flex items-center gap-2.5">
              <AppPills d={D} base="/first-look" counts={counts} />
              <button type="button" onClick={toMore} className="flex h-10 items-center gap-2 rounded-[10px] bg-green px-4 text-[14px] font-semibold text-white transition hover:brightness-[1.05]">
                <svg width="15" height="15" viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.5" fill="none" stroke="#FFF" strokeWidth="1.6" /><path d="M10.5 10.5L14 14" fill="none" stroke="#FFF" strokeWidth="1.6" strokeLinecap="round" /></svg>
                Search for more
              </button>
            </div>
          </div>

          <div className={`mt-7 grid grid-cols-2 gap-3 ${people ? "lg:grid-cols-4" : ""}`}>
            <Tile to={`/viral${qa ? `?${qa}` : ""}`} tone="dark" n={B.length} label={B.length === 1 ? "Breakout video" : "Breakout videos"} icon={<MiniBars hs={[6, 8, 30, 7]} colors={["#4A4B45", "#4A4B45", "#7FB896", "#4A4B45"]} />} />
            {people && <Tile to={`/creators?status=steady${qa ? `&${qa}` : ""}`} tone="light" n={S.length} label={S.length === 1 ? "Steady creator" : "Steady creators"} icon={<MiniBars hs={[22, 25, 21, 24]} colors={["#8E87E6"]} />} />}
            {people && <Tile to={`/creators?status=rising${qa ? `&${qa}` : ""}`} tone="light" n={R.length} label={R.length === 1 ? "Rising creator" : "Rising creators"} icon={<MiniBars hs={[8, 13, 20, 29]} colors={["#E3A97E"]} />} />}
            <Tile to={`/creators?status=check${qa ? `&${qa}` : ""}`} tone="amber" n={C.length} label="Big, but check first" icon={<span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-white text-[15px] font-bold text-amber">!</span>} />
          </div>

          <section className="mt-7 flex flex-col gap-4 rounded-[22px] bg-ink p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[20px] font-bold leading-6 tracking-[-0.02em] text-[#F7F7F2]">{B.length === 1 ? "The breakout" : "Biggest breakouts"}</h2>
              <span className="text-[13px] leading-4 text-[#A9A59B]">× is views compared with that creator's usual</span>
            </div>
            {B.length ? (
              <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
                {B.map((v) => (
                  <Link key={v.id} to={`/viral?id=${v.id}${qa ? `&${qa}` : ""}`} className="group flex w-40 shrink-0 flex-col gap-2">
                    <span className="relative block h-[250px] w-40 overflow-hidden rounded-xl bg-[#1D1E1A]">
                      <Cover v={v} className="absolute inset-0 h-full w-full transition duration-300 group-hover:scale-[1.03]" />
                      <span className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-[#0B0C0A]/70" />
                      <span className="tnum absolute left-2 top-2 rounded-full bg-[#B8E0C6] px-2 py-[3px] text-[12px] font-bold leading-4 text-ink">{times(v.over)}</span>
                      <span className="tnum absolute bottom-2.5 left-2.5 text-[18px] font-bold leading-[22px] text-white">{k(v.views)}</span>
                    </span>
                    <span className="line-clamp-2 text-[13px] leading-[18px] text-[#F7F7F2] group-hover:underline group-hover:underline-offset-2">{v.title}</span>
                  </Link>
                ))}
              </div>
            ) : <p className="py-6 text-[15px] leading-relaxed text-[#A9A59B]">Nothing broke out {app ? `on ${PLATFORM[app]} ` : ""}this time: no video reached {D.rule.over}× its creator's usual with people liking and commenting. {S.length ? "Steady creators above still land every time." : "Search for more below, or change your brief."}</p>}
          </section>

          <div className="mt-7 grid items-start gap-6 lg:grid-cols-2">
            <section className="flex flex-col gap-1 rounded-[20px] border border-line bg-white p-[22px]">
              <div className="flex flex-col gap-1 pb-2.5">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-[18px] font-bold leading-[22px] tracking-[-0.015em]">Big, but check first · {C.length}</h2>
                  {C.length > 0 && <Link to={`/creators?status=check${qa ? `&${qa}` : ""}`} className="shrink-0 text-[13px] font-semibold leading-4 text-greenink hover:underline">See all {C.length}</Link>}
                </div>
                <p className="text-[13px] leading-[19px] text-muted">{C.length ? "Far above their usual, but something looks off. You can still make one like them." : "Nothing far above its usual failed a check."}</p>
              </div>
              {C.slice(0, 5).map((c) => (
                <Link key={c.id} to={`/viral?id=${c.id}`} className="group flex items-center gap-3 border-t border-ground2 py-[9px]">
                  <Cover v={c} className="h-[52px] w-[34px] shrink-0 rounded-md bg-ground2" />
                  <span className="flex min-w-0 grow flex-col gap-0.5">
                    <span className="truncate text-[14px] font-semibold leading-[18px] group-hover:underline group-hover:underline-offset-2">{c.name}</span>
                    <span className="tnum truncate text-[12px] leading-4 text-muted">{k(c.views)} views · {times(c.over)} {c.reason.startsWith("Usual") || c.reason.startsWith("Too few") ? `a usual of ${n(c.usual)}` : "their usual"}</span>
                  </span>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-amberbg px-[9px] py-[3px] text-[12px] leading-4 text-amber">{c.reason}</span>
                </Link>
              ))}
            </section>
            <SearchMore D={D} boxRef={moreRef} flash={flash} />
          </div>
        </Page>
      </div>
    );
  }}</Gate>;
}

export const followerRange = (r: [number, number | null]) => (!r[0] && !r[1] ? "Any size" : !r[1] ? `${k(r[0])} followers and up` : !r[0] ? `Under ${k(r[1])} followers` : `${k(r[0])} to ${k(r[1])} followers`);
export const inRange = (f: number | null, r: [number, number | null]) => f === null || ((!r[0] || f >= r[0]) && (!r[1] || f <= r[1]));

// ---- one video ------------------------------------------------------------------------------------
/** The cover, a play button and its length, until it's played; then the app's own player. */
function Player({ v }: { v: Video }) {
  const [play, setPlay] = useState(false);
  const [bad, setBad] = useState(false);
  useEffect(() => { setPlay(false); setBad(false); }, [v.id]);
  if (play && v.platform === "youtube") return <iframe key={v.id} src={`https://www.youtube.com/embed/${v.code}?autoplay=1&rel=0&modestbranding=1&playsinline=1`} title={v.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full" />;
  if (play && v.video && !bad) return <video key={v.id} src={v.video} poster={v.poster ?? undefined} autoPlay controls playsInline onError={() => { setBad(true); setPlay(false); }} className="absolute inset-0 h-full w-full bg-black object-cover" />;
  const here = v.platform === "youtube" || (!!v.video && !bad);
  const face = (
    <>
      <Cover v={v} className="absolute inset-0 h-full w-full" />
      <span className="absolute inset-x-0 bottom-0 h-[140px] bg-gradient-to-b from-transparent to-[#0B0C0A]/80" />
      <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 transition group-hover:scale-105"><svg width="16" height="18" viewBox="0 0 16 18"><path d="M2 1.5L14.5 9L2 16.5V1.5Z" fill="#0B0C0A" /></svg></span>
      <span className="absolute inset-x-4 bottom-4 flex flex-col gap-2">
        <span className="h-1 rounded-[2px] bg-white/30" />
        <span className="flex justify-between font-mono text-[12px] leading-4 text-white"><span>0:00</span><span>{v.secs ? mmss(v.secs) : ""}</span></span>
      </span>
      {!here && <span className="absolute inset-x-0 top-4 text-center text-[12px] text-white/80">Plays on {PLATFORM[v.platform]}</span>}
    </>
  );
  return here
    ? <button type="button" onClick={() => setPlay(true)} className="group absolute inset-0" aria-label="Play">{face}</button>
    : <a href={v.url} target="_blank" rel="noreferrer" className="group absolute inset-0" aria-label={`Play on ${PLATFORM[v.platform]}`}>{face}</a>;
}

/** The fit, with the split-screen read: asked for once when an older fit lacks it. */
function useFit(v: Video | undefined, host: string | undefined) {
  const [got, setGot] = useState<{ id: string; fit: Fit | null; busy: boolean } | null>(null);
  useEffect(() => {
    if (!v || !host) return;
    if (v.fit?.split) { setGot({ id: v.id, fit: v.fit, busy: false }); return; }
    let stop = false;
    setGot({ id: v.id, fit: v.fit, busy: true });
    api<{ fit: Fit | null }>(`/api/fit/${encodeURIComponent(v.id)}?host=${encodeURIComponent(host)}`)
      .then((r) => { if (!stop) setGot({ id: v.id, fit: r?.fit ?? v.fit, busy: false }); })
      .catch(() => { if (!stop) setGot({ id: v.id, fit: v.fit, busy: false }); });
    return () => { stop = true; };
  }, [v?.id, host]); // eslint-disable-line react-hooks/exhaustive-deps
  return got && v && got.id === v.id ? got : { id: v?.id ?? "", fit: v?.fit ?? null, busy: !!v && !v.fit?.split };
}

type Block = "ai" | "person" | "hands" | "other";
const BLOCK: Record<Block, { bg: string; ink: string; label: string; icon: ReactNode }> = {
  ai: { bg: "#CFCBF7", ink: "#2E2880", label: "AI-made", icon: <svg width="22" height="22" viewBox="0 0 24 24"><path d="M12 3L13.8 9.2L20 11L13.8 12.8L12 19L10.2 12.8L4 11L10.2 9.2L12 3Z" fill="#4F48B8" /></svg> },
  person: { bg: "#B8E0C6", ink: "#1F4F37", label: "Person talking", icon: <svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.5" fill="#2F6A4C" /><path d="M5 19.5C5.8 15.8 8.6 14 12 14C15.4 14 18.2 15.8 19 19.5" fill="none" stroke="#2F6A4C" strokeWidth="2" strokeLinecap="round" /></svg> },
  hands: { bg: "#B8E0C6", ink: "#1F4F37", label: "Hands only", icon: <svg width="22" height="22" viewBox="0 0 24 24"><path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12m0-6.5v-1a1.5 1.5 0 0 1 3 0V12m0-5.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-.6a6 6 0 0 1-4.7-2.3L4 15.5a1.5 1.5 0 0 1 2.3-1.9L8 15" fill="none" stroke="#2F6A4C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg> },
  other: { bg: "#E6E4DE", ink: "#57564F", label: "No one on camera", icon: <svg width="22" height="22" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2.5" fill="none" stroke="#57564F" strokeWidth="1.8" /><path d="M8 10h8M8 14h5" stroke="#57564F" strokeWidth="1.8" strokeLinecap="round" /></svg> },
};
function MapBlock({ b }: { b: Block }) {
  const x = BLOCK[b];
  return <div className="flex grow flex-col items-center justify-center gap-1.5 rounded-[13px] px-1 text-center" style={{ background: x.bg }}>{x.icon}<span className="text-[11px] font-semibold leading-[14px]" style={{ color: x.ink }}>{x.label}</span></div>;
}

function HowMade({ v, fit, busy }: { v: Video; fit: Fit | null; busy: boolean }) {
  const sp = fit?.split?.on ? fit.split : null;
  const blockOf = (half: "top" | "bottom"): Block => (sp?.aiHalf === half ? "ai" : sp?.personHalf === half ? "person" : "other");
  const whole: Block = v.ai ? "ai" : fit?.person === "face" ? "person" : fit?.person === "hands" ? "hands" : "other";
  const half = !!sp && !!sp.aiHalf && !!sp.personHalf && sp.aiHalf !== sp.personHalf;
  const head = sp ? (half ? "Split screen: half person, half AI" : "Split screen: two halves") : v.ai ? "Made with AI" : fit?.person === "face" ? "A person talks to camera" : fit?.person === "hands" ? "Hands on camera, no face" : fit?.person === "none" ? "No one on camera" : null;
  const signs = fit?.aiSigns?.length ? `Signs of AI Petri sees: ${fit.aiSigns.slice(0, 3).join(", ").toLowerCase()}.` : "";
  const label = v.ai ? `${v.ai}.` : `${PLATFORM[v.platform]} puts no AI label on it.`;
  const row = (title: string, tone: string, text: string) => (
    <div className="flex items-start gap-2.5">
      <span className="w-[92px] shrink-0 py-[3px] text-[12px] font-semibold leading-4" style={{ color: tone }}>{title}</span>
      <p className="text-[14px] leading-[21px]">{text}</p>
    </div>
  );
  const tone = (b: Block) => (b === "ai" ? "#4F48B8" : b === "person" || b === "hands" ? "#2F6A4C" : "#57564F");
  return (
    <section className="flex gap-[22px] rounded-[20px] border border-line bg-white p-[22px]">
      <div className="flex h-[220px] w-[124px] shrink-0 flex-col gap-[3px] rounded-[18px] bg-ink p-[5px]">
        {fit ? (sp ? <><MapBlock b={blockOf("top")} /><MapBlock b={blockOf("bottom")} /></> : <MapBlock b={whole} />) : <div className="grow animate-pulse rounded-[13px] bg-[#2C2D28]" />}
      </div>
      <div className="flex min-w-0 grow flex-col gap-3.5">
        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-medium leading-4 text-muted">How it's made</p>
          <p className="text-[22px] font-bold leading-7 tracking-[-0.02em]">{head ?? (busy ? "Petri is looking at 3 frames" : "Petri couldn't look at this one")}</p>
        </div>
        {sp ? (
          <>
            {row("Top half", tone(blockOf("top")), `${sp.top}${sp.aiHalf === "top" && signs ? ` ${signs}` : ""}`)}
            {row("Bottom half", tone(blockOf("bottom")), `${sp.bottom}${sp.aiHalf === "bottom" && signs ? ` ${signs}` : ""}`)}
          </>
        ) : fit?.what ? (
          <>
            {row("On screen", tone(whole), fit.what)}
            {signs && !v.ai && row("Signs of AI", "#4F48B8", `${fit.aiSigns!.slice(0, 3).join(", ")}. That's a guess.`)}
          </>
        ) : !busy ? <p className="text-[14px] leading-[21px] text-muted">Watch it before you choose how to make yours.</p> : null}
        <p className="flex items-center gap-2 text-[12px] leading-[17px] text-faint">
          {busy && <CircleNotch size={12} className="shrink-0 animate-spin" />}
          {busy ? (fit ? "Petri is looking at its frames again to check for a split screen." : "Petri is looking at its frames.") : `${label} This is Petri's read of ${fit?.from && fit.from !== "nothing" ? fit.from : "what it could see"}.`}
        </p>
      </div>
    </section>
  );
}

type Route = "half" | "film" | "ai";
function MakeIt({ v, fit, busy }: { v: Video; fit: Fit | null; busy: boolean }) {
  const sp = fit?.split?.on ? fit.split : null;
  const suggest: Route | null = !fit ? null : fit.route === "half" ? "half" : fit.route === "ai" ? "ai" : fit.route === "film" ? "film" : null;
  const [pick, setPick] = useState<Route | null>(null);
  useEffect(() => setPick(null), [v.id]);
  const at: Route = pick ?? suggest ?? "film";
  const aiTop = (sp?.aiHalf ?? "top") === "top";
  const other = sp?.aiHalf ?? "other";
  const opts: { id: Route; title: string; sub: string; icon: ReactNode }[] = [
    { id: "half", title: "Half you, half AI", sub: `Film yourself talking about your app. Petri makes the ${other} half from your lines.`, icon: <span className="flex h-10 w-7 shrink-0 flex-col gap-0.5 rounded-md bg-ink p-0.5"><span className="grow rounded-[3px]" style={{ background: aiTop ? "#CFCBF7" : "#B8E0C6" }} /><span className="grow rounded-[3px]" style={{ background: aiTop ? "#B8E0C6" : "#CFCBF7" }} /></span> },
    { id: "film", title: "Film all of it", sub: "You or a creator on camera from start to end.", icon: <span className="flex h-10 w-7 shrink-0 rounded-md bg-ink p-0.5"><span className="grow rounded-[3px] bg-[#B8E0C6]" /></span> },
    { id: "ai", title: "All AI", sub: fit?.person === "face" || v.ai ? "An AI presenter says your lines in your voice, lips synced." : "AI footage with your own text and voice, no one on camera.", icon: <span className="flex h-10 w-7 shrink-0 rounded-md bg-ink p-0.5"><span className="grow rounded-[3px] bg-[#CFCBF7]" /></span> },
  ];
  const cta: Record<Route, string> = { half: "Make yours, half and half", film: "Make yours, filmed", ai: "Make yours with AI" };
  return (
    <section className="flex flex-col gap-3.5 rounded-[20px] border-[1.5px] border-ink bg-white p-[22px]">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[18px] font-bold leading-[22px] tracking-[-0.015em]">Make one like it</h2>
        {busy && !fit && <span className="text-[12px] text-faint">Petri suggests one when it has looked</span>}
      </div>
      <div className="grid gap-2.5 sm:grid-cols-3">
        {opts.map((o) => {
          const on = at === o.id;
          return (
            <button key={o.id} type="button" onClick={() => setPick(o.id)} aria-pressed={on} className={`flex flex-col gap-2 rounded-[14px] p-3.5 text-left transition-colors ${on ? "border-[1.5px] border-ink bg-ground" : "border border-line hover:border-strong"}`}>
              <span className="flex items-center justify-between">{o.icon}{suggest === o.id && <span className="rounded-full bg-green px-2 py-[3px] text-[11px] font-semibold leading-[14px] text-white">Petri suggests</span>}</span>
              <span className="text-[15px] font-semibold leading-[18px]">{o.title}</span>
              <span className="text-[13px] leading-[18px] text-muted">{o.sub}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <Link to={`/make?id=${encodeURIComponent(v.id)}&route=${at}`} className="flex h-11 shrink-0 items-center gap-2 rounded-[11px] bg-green px-[18px] text-[14px] font-semibold text-white transition hover:brightness-[1.05]">{cta[at]} <ArrowRight size={15} /></Link>
        <Link to={`/creators?key=${encodeURIComponent(v.key)}`} className="flex h-11 shrink-0 items-center rounded-[11px] border border-strong px-4 text-[14px] font-semibold hover:bg-ground">Ask {callName(v.name)} for one</Link>
        <span className="text-[12px] leading-4 text-muted">You see the price first.</span>
      </div>
    </section>
  );
}

/** Their last posts, oldest first, this one in green. */
function UsualBars({ vals, hit }: { vals: number[]; hit: number }) {
  const max = Math.max(...vals, 1);
  const pos = hit >= 0 ? ((hit + 0.5) / vals.length) * 100 : -1;
  return (
    <div className="flex min-w-0 grow flex-col gap-1.5">
      <div className="flex h-16 items-end gap-[3px]">{vals.map((x, i) => <div key={i} className={`min-w-0 flex-1 rounded-[2px] ${i === hit ? "bg-green" : "bg-strong"}`} style={{ height: Math.max(3, (x / max) * 64) }} title={`${n(x)} views`} />)}</div>
      <div className="relative h-3.5 text-[11px] leading-[14px]">
        {(pos < 0 || pos > 14) && <span className="absolute left-0 text-faint">{vals.length} posts ago</span>}
        {pos >= 0 && <span className="absolute -translate-x-1/2 whitespace-nowrap font-semibold text-greenink" style={{ left: `${Math.min(94, Math.max(6, pos))}%` }}>This one</span>}
        {(pos < 0 || pos < 86) && <span className="absolute right-0 text-faint">Latest</span>}
      </div>
    </div>
  );
}

export function Feed() {
  const { s, d } = useData();
  const nav = useNavigate();
  const app = usePlatform();
  const id = new URLSearchParams(location.search).get("id");
  const isCheck = !!d?.videos.some((v) => v.id === id && v.status === "check");
  const list = useMemo(() => (d ? d.videos.filter((v) => v.status === (isCheck ? "check" : "breakout") && (!app || v.platform === app)).sort((a, b) => b.over - a.over) : []), [d, app, isCheck]);
  const at = Math.max(0, list.findIndex((v) => v.id === id));
  const v = list[at];
  const F = useFit(v, d?.host);
  const link = (x: Video) => `/viral?id=${x.id}${app ? `&app=${app}` : ""}`;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) return;
      const to = e.key === "ArrowDown" ? list[at + 1] : e.key === "ArrowUp" ? list[at - 1] : null;
      if (to) { e.preventDefault(); nav(link(to)); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [list, at, app, nav]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Gate sec="viral" s={s}>{() => {
    const D = d!;
    if (!v) return <div className="min-h-screen bg-ground"><Header sec="viral" /><Empty title={isCheck ? "Nothing to check here" : "No breakouts here"} action={<Btn to="/first-look">Back to what's working</Btn>} /></div>;
    const c = D.creators[v.key];
    const hist = c?.hist ?? [];
    let hit = hist.lastIndexOf(v.views);
    if (hit < 0 && hist.length) hit = hist.reduce((best, x, i) => (Math.abs(x - v.views) < Math.abs(hist[best] - v.views) ? i : best), 0);
    const prev = list[at - 1], next = list[at + 1];
    const meta = [`${v.name} on ${PLATFORM[v.platform]}`, c?.followers !== null && c?.followers !== undefined ? `${k(c.followers)} followers` : null, v.posted ? `posted ${ago(v.posted)}` : null, v.secs ? `${mmss(v.secs)} long` : null].filter(Boolean).join(" · ");
    const arrow = "flex h-10 items-center px-[13px] text-ink transition-colors hover:bg-ground";
    return (
      <div className="min-h-screen bg-ground text-ink">
        <Header sec="viral" />
        <Page>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
            <div className="flex min-w-0 max-w-[776px] flex-1 flex-col gap-2">
              <p className="text-[13px] font-medium leading-4 text-greenink"><Link to="/first-look" className="hover:underline">What's working</Link> · <Link to={isCheck ? "/creators?status=check" : `/first-look${app ? `?app=${app}` : ""}`} className="hover:underline">{isCheck ? "Big, but check first" : "Breakouts"}</Link> · {at + 1} of {list.length}</p>
              <h1 className="line-clamp-2 text-[34px] font-bold leading-10 tracking-[-0.03em]" style={{ wordBreak: "break-word" }}>{v.title || `${v.name}'s video`}</h1>
              <p className="text-[15px] leading-[22px] text-muted">{meta}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <a href={v.url} target="_blank" rel="noreferrer" className="flex h-10 shrink-0 items-center gap-2 rounded-[10px] border border-strong bg-white px-3.5 text-[14px] font-semibold hover:bg-ground"><AppMark p={v.platform} size={14} />Open on {PLATFORM[v.platform]}</a>
              <div className="flex overflow-hidden rounded-[10px] border border-strong bg-white">
                {prev ? <Link to={link(prev)} className={`${arrow} border-r border-line`} title="Previous (↑)"><ArrowUp size={15} /></Link> : <span className={`${arrow} border-r border-line opacity-30`}><ArrowUp size={15} /></span>}
                {next ? <Link to={link(next)} className={arrow} title="Next (↓)"><ArrowDown size={15} /></Link> : <span className={`${arrow} opacity-30`}><ArrowDown size={15} /></span>}
              </div>
            </div>
          </div>

          <div className="mt-7 grid items-start gap-7 xl:grid-cols-[340px_minmax(0,1fr)]">
            <div className="mx-auto flex w-[340px] flex-col gap-3 xl:mx-0">
              <div className="relative h-[604px] w-[340px] overflow-hidden rounded-[20px] bg-ink"><Player v={v} /></div>
              <div className="flex justify-between text-[13px] leading-4">
                <span><b className="tnum font-bold">{big(v.views)}</b> views</span>
                {v.likes !== null && <span><b className="tnum font-bold">{k(v.likes)}</b> likes</span>}
                {v.comments !== null && <span><b className="tnum font-bold">{n(v.comments)}</b> comments</span>}
              </div>
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              <section className="flex items-center gap-6 rounded-[20px] border border-line bg-white p-[22px]">
                <div className="flex w-[150px] shrink-0 flex-col gap-1">
                  <span className="tnum text-[44px] font-bold leading-[46px] tracking-[-0.04em]">{times(v.over)}</span>
                  <span className="text-[13px] leading-[18px] text-muted">their usual of {k(v.usual)} views a post</span>
                </div>
                {hist.length > 0 && <UsualBars vals={hist} hit={hit} />}
              </section>
              {isCheck && v.flag && (
                <p className="rounded-[14px] bg-amberbg px-4 py-3 text-[13px] leading-[19px] text-amber"><b className="font-semibold">Check first: {(findsIn(D)?.check.find((x) => x.id === v.id)?.reason ?? v.flag).toLowerCase()}.</b> It went far past their usual, but it didn't pass every check, so it isn't counted as a breakout. You can still make one like it.</p>
              )}
              <HowMade v={v} fit={F.fit} busy={F.busy} />
              <MakeIt v={v} fit={F.fit} busy={F.busy} />
            </div>
          </div>
        </Page>
      </div>
    );
  }}</Gate>;
}

export { LOGO_OF, Logo };

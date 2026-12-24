// Step 4: the search, live, and what it found once it's done. Every number is the server's own
// count; spend is what Apify reported. The raw log stays one click away.
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CircleNotch, Warning } from "@phosphor-icons/react";
import { Btn, Cover, Empty, Steps } from "./shell";
import { PLATFORM, k, n, stopSearch, usd, useBrief, useLive, useSpace, loadSpace, type Progress, type Space } from "./store";
import { AppMark, Face, Page, findsIn, hasPeopleFinds, quoteMore, risingLine, startMore, steadyLine, times, type RisingFind, type SteadyFind } from "./Viral";

const LANES = ["youtube", "instagram", "tiktok", "x"];
const STEPS = ["Search the apps", "Keep what's on topic", "Measure each creator", "Work out why each one worked"];
const PHASE: Record<string, string> = { finding: "Searching the apps", measuring: "Applying the rule to every creator", looking: "Working out why each one worked", formats: "Naming the video styles", done: "Done" };
const WAY: Record<string, string> = { tiktok: "TikTok", deeper: "more on the same topics", phrases: "new phrases", further: "six months back" };

type AppRow = { status: string; found: number; onTopic: number; measured: number; usd: number; error: string | null; detail: string | null };
type Clip = { id: string; code: string; platform: string; name: string; views: number; over: number; poster: string | null; pic?: string | null };
type Card = { kind: "breakout"; v: Clip } | { kind: "steady"; c: SteadyFind } | { kind: "rising"; c: RisingFind };

/** Which of the four steps a running search is on; 4 when it's done. */
function stepOf(p: Progress) {
  if (p.phase === "done") return 4;
  if (["measuring", "looking", "formats"].includes(p.phase)) return 3;
  const ls = Object.values(p.lanes).filter((l) => !["off", "not connected", "failed", "stopped"].includes(l.status));
  if (ls.some((l) => l.status === "finding" || l.status === "waiting")) return 0;
  if (ls.some((l) => l.status === "checking")) return 1;
  return 2;
}

/** Why an app didn't run, in plain words. Only says "nothing was charged" when Apify charged nothing. */
export function plainFail(platform: string, err: string | null, spent: number, short = false) {
  const e = (err ?? "").toLowerCase();
  const who = platform === "youtube" ? "YouTube" : platform === "x" ? "X" : "Apify";
  const free = spent ? "" : short ? " Nothing was charged." : ", so nothing was charged";
  if (/allowed minimum|maximum cost per run/.test(e)) return short ? `${who} turned it down before it started.${free}` : `${who} turned the search down before it started${free}.`;
  if (/insufficient|not enough|credit|exceeded|usage limit|monthly/.test(e)) return short ? `Your ${who} plan ran out of credit.${free}` : `Your ${who} plan ran out of credit${free}.`;
  if (/timed? ?out|timeout/.test(e)) return short ? `${who} took too long to answer.${free}` : `${who} took too long to answer${free}.`;
  if (/401|403|unauthori|forbidden|reconnect/.test(e)) return `${who} said no to the request. Reconnect it on One and try again.`;
  return short ? `${who} stopped it with an error.${free}` : `${who} stopped this search with an error${free}.`;
}

function Check({ size = 22 }: { size?: number }) {
  return <span className="flex shrink-0 items-center justify-center rounded-full bg-green" style={{ width: size, height: size }}><svg width="10" height="10" viewBox="0 0 10 10"><path d="M2 5.2L4.1 7.2L8 3" fill="none" stroke="#FFF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></span>;
}
function Ring({ size = 22 }: { size?: number }) {
  return <span className="shrink-0 animate-spin rounded-full border-2 border-[#7FB896] border-t-transparent" style={{ width: size, height: size }} />;
}

function StepsBar({ at }: { at: number }) {
  return (
    <div className="flex items-center gap-2.5 overflow-x-auto">
      {STEPS.map((t, i) => (
        <Fragment key={t}>
          {i > 0 && <span className="h-0.5 min-w-6 grow rounded-[1px]" style={{ background: i < at ? "#447D5D" : i === at ? "linear-gradient(90deg, #447D5D 0%, #447D5D 50%, #E6E4DE 50%)" : "#E6E4DE" }} />}
          {i < at ? <span className="flex shrink-0 items-center gap-2"><Check /><span className="whitespace-nowrap text-[14px] leading-[18px]">{t}</span></span>
            : i === at ? <span className="flex shrink-0 items-center gap-2 rounded-full bg-ink py-[5px] pl-[5px] pr-3"><Ring /><span className="whitespace-nowrap text-[14px] font-semibold leading-[18px] text-[#F7F7F2]">{t}</span></span>
            : <span className="flex shrink-0 items-center gap-2"><span className="flex h-[22px] w-[22px] items-center justify-center rounded-full border border-strong font-mono text-[11px] text-faint">{i + 1}</span><span className="whitespace-nowrap text-[14px] leading-[18px] text-muted">{t}</span></span>}
        </Fragment>
      ))}
    </div>
  );
}

function Stat({ label, value, of, frac, ink, first }: { label: string; value: string; of?: string; frac: number; ink?: boolean; first?: boolean }) {
  return (
    <div className={`flex basis-0 flex-col gap-1.5 lg:grow ${first ? "lg:pr-5" : "lg:border-l lg:border-ground2 lg:px-5"}`}>
      <span className="text-[13px] leading-4 text-muted">{label}</span>
      <span className="tnum text-[40px] font-bold leading-[44px] tracking-[-0.035em]">{value}{of && <span className="ml-1.5 text-[15px] font-medium tracking-normal text-muted">{of}</span>}</span>
      <span className="flex h-1.5 shrink-0 overflow-hidden rounded-[3px] bg-ground2"><span className="rounded-[3px] transition-all duration-700" style={{ width: `${Math.max(0, Math.min(1, frac)) * 100}%`, background: ink ? "#0B0C0A" : "#447D5D" }} /></span>
    </div>
  );
}

function Worth({ to, value, label, bg, ink }: { to: string | null; value: number | null; label: string; bg: string; ink: string }) {
  const body = (
    <>
      <span className="tnum text-[26px] font-bold leading-8 tracking-[-0.03em]" style={{ color: ink }}>{value === null ? <CircleNotch size={18} className="my-[7px] animate-spin opacity-60" /> : n(value)}</span>
      <span className="text-[12px] leading-4" style={{ color: ink }}>{label}</span>
    </>
  );
  const cls = "flex min-w-0 basis-0 grow flex-col gap-0.5 rounded-xl px-3 py-2.5";
  return to && value !== null ? <Link to={to} className={`${cls} transition hover:brightness-[0.97]`} style={{ background: bg }}>{body}</Link> : <div className={cls} style={{ background: bg }}>{body}</div>;
}

/** One find in the dark strip: a breakout's cover, or a steady or rising creator's numbers. */
function FindCard({ card }: { card: Card }) {
  const shell = "flex h-[296px] w-48 flex-col justify-between rounded-[14px] border border-[#2C2D28] bg-[#1D1E1A] p-3.5";
  const foot = (p: string, name: string) => <span className="flex min-w-0 items-center gap-1.5"><AppMark p={p} size={13} dark /><span className="truncate text-[13px] font-semibold leading-4 text-[#F7F7F2]">{name}</span></span>;
  if (card.kind === "breakout") {
    const v = card.v;
    return (
      <Link to={`/viral?id=${v.id}`} className="group flex w-48 shrink-0 flex-col gap-2.5">
        <span className="relative block h-[296px] w-48 overflow-hidden rounded-[14px] bg-[#1D1E1A]">
          <Cover v={v} className="absolute inset-0 h-full w-full transition duration-300 group-hover:scale-[1.03]" />
          <span className="absolute inset-x-0 bottom-0 h-[120px] bg-gradient-to-b from-transparent to-[#0B0C0A]/85" />
          <span className="tnum absolute left-2.5 top-2.5 rounded-full bg-[#B8E0C6] px-2 py-1 text-[12px] font-semibold leading-4 text-ink">Breakout · {times(v.over)}</span>
          <span className="tnum absolute bottom-3 left-3 text-[22px] font-bold leading-7 tracking-[-0.02em] text-white">{k(v.views)} views</span>
        </span>
        {foot(v.platform, v.name)}
      </Link>
    );
  }
  if (card.kind === "steady") {
    const c = card.c;
    const max = Math.max(...c.last, 1);
    return (
      <Link to={`/creators?status=steady&focus=${encodeURIComponent(c.key)}`} className="flex w-48 shrink-0 flex-col gap-2.5">
        <span className={shell}>
          <span className="self-start rounded-full bg-[#CFCBF7] px-2 py-1 text-[12px] font-semibold leading-4 text-ink">Steady</span>
          <span className="flex flex-col items-start gap-2.5"><Face src={c.pic} name={c.name} size={52} /><span className="text-[22px] font-bold leading-[26px] tracking-[-0.02em] text-white">{steadyLine(c)}</span></span>
          <span className="flex flex-col gap-1.5">
            <span className="flex h-9 items-end gap-[3px]">{c.last.map((x, i) => <span key={i} className="min-w-0 flex-1 rounded-[2px] bg-[#8E87E6]" style={{ height: Math.max(3, (x / max) * 36) }} />)}</span>
            <span className="text-[11px] leading-[14px] text-[#A9A59B]">Their last {c.last.length} posts</span>
          </span>
        </span>
        {foot(c.platform, c.name)}
      </Link>
    );
  }
  const c = card.c;
  return (
    <Link to={`/creators?status=rising&focus=${encodeURIComponent(c.key)}`} className="flex w-48 shrink-0 flex-col gap-2.5">
      <span className={shell}>
        <span className="self-start rounded-full bg-[#F1CDB2] px-2 py-1 text-[12px] font-semibold leading-4 text-ink">Rising · {times(c.by)}</span>
        <span className="flex flex-col items-start gap-2.5"><Face src={c.pic} name={c.name} size={52} /><span className="text-[22px] font-bold leading-[26px] tracking-[-0.02em] text-white">{risingLine(c)}</span></span>
        <span className="flex flex-col gap-1.5">
          {([["Before", c.before, "#5A4A3E", "#D6D3CA"], ["Newest", c.newest, "#E3A97E", "#F7F7F2"]] as const).map(([l, x, bg, tx]) => (
            <span key={l} className="flex items-center gap-2">
              <span className="w-11 shrink-0 text-[11px] leading-[14px] text-[#A9A59B]">{l}</span>
              <span className="h-2 shrink-0 rounded-[4px]" style={{ width: Math.max(4, (x / Math.max(c.newest, c.before, 1)) * 76), background: bg }} />
              <span className="shrink-0 font-mono text-[11px] leading-[14px]" style={{ color: tx }}>{k(x)}</span>
            </span>
          ))}
        </span>
      </span>
      {foot(c.platform, c.name)}
    </Link>
  );
}

/** b, b, steady, rising, again: so each kind shows in the first few cards. */
function mix(b: Card[], s: Card[], r: Card[]) {
  const out: Card[] = [];
  let i = 0, j = 0, l = 0;
  while (i < b.length || j < s.length || l < r.length) {
    for (let x = 0; x < 2 && i < b.length; x++) out.push(b[i++]);
    if (j < s.length) out.push(s[j++]);
    if (l < r.length) out.push(r[l++]);
  }
  return out;
}

type Moment = { key: string; icon: ReactNode; title: string; sub: string; chip?: [string, string, string]; amber?: boolean };
const iconBox = (child: ReactNode, bg = "#F7F7F2") => <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: bg }}>{child}</span>;
const cross = <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5" fill="none" stroke="#8F8B80" strokeWidth="1.6" strokeLinecap="round" /></svg>;

function appLine(a: string, r: AppRow) {
  return `${n(r.found)} videos, ${n(r.onTopic)} on your topics, ${n(r.measured)} creators measured · ${a === "youtube" ? "free" : usd(r.usd)}`;
}
/** The "left out" reasons the topic check gave, from the saved list or the live log. */
function leftOutWhy(d: Space | null, log: { text: string }[]) {
  const why = d?.dropped?.length ? d.dropped.map((x) => x.why) : log.flatMap((l) => l.text.match(/dropped \d+ videos \((.+)\)/)?.[1]?.split("; ") ?? []);
  const lang = why.some((w) => /language/i.test(w));
  // the two shortest plain reasons read best in one line
  const topics = [...new Set(why.filter((w) => !/language/i.test(w) && !/[,;]/.test(w)).map((w) => w.toLowerCase().replace(/[.]$/, "")))].sort((a, b) => a.length - b.length).slice(0, 2);
  if (!topics.length) return lang ? "Not in your language" : "Off your topics";
  return `Off your topics, like ${topics.join(" and ")}${lang ? ", or not in your language" : ""}`;
}

export default function Searching() {
  const L = useLive();
  const host = L.me?.site;
  const s = useSpace(host);
  const b = useBrief(host);
  const [now, setNow] = useState(Date.now());
  const [filter, setFilter] = useState<"all" | "breakout" | "steady" | "rising">("all");
  const [showLog, setShowLog] = useState(false);
  const [tt, setTt] = useState<{ usd: number | null; busy: boolean; msg: string | null }>({ usd: null, busy: false, msg: null });
  const carryKey = s.data ? `petri.carryOn.${s.data.host}.${s.data.builtAt}` : "";
  const [carried, setCarried] = useState(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { setCarried(!!carryKey && localStorage.getItem(carryKey) === "1"); }, [carryKey]);
  const running = s.status === "running";
  const p = s.job?.progress ?? null;
  const d = s.data;
  const tiktokFailed = !running && !!d && d.plan.apps.includes("tiktok") && ["failed", "stopped"].includes(d.apps.tiktok?.status ?? "");
  useEffect(() => {
    if (!tiktokFailed || !d) return;
    let stop = false;
    quoteMore(d.host, ["tiktok"]).then((q) => { if (!stop) setTt((x) => ({ ...x, usd: q?.options?.tiktok?.available ? q.options.tiktok.usd : d.quote?.per?.tiktok?.usd ?? null })); });
    return () => { stop = true; };
  }, [tiktokFailed, d?.builtAt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (s.status === "loading") return <div className="min-h-screen bg-ground"><Steps at={3} /><Empty title="Loading" /></div>;
  if (!running && !d) {
    if (s.status === "failed") return <div className="min-h-screen bg-ground"><Steps at={3} /><Empty title="The search stopped" sub={s.job?.error ?? "Something went wrong."} action={<Btn to="/setup">Back to setup</Btn>} /></div>;
    return <div className="min-h-screen bg-ground"><Steps at={3} /><Empty title="No search yet" action={<Btn to="/setup">Set up the search</Btn>} /></div>;
  }
  if (running && !p) return <div className="min-h-screen bg-ground"><Steps at={3} /><Empty title="Starting the search" /></div>;

  // one view of either the live search or the saved one
  const F = !running ? findsIn(d) : null;
  const people = !running && hasPeopleFinds(d);
  const at = running ? stepOf(p!) : 4;
  const plan = running ? p!.plan : d!.plan;
  const counts = running ? { found: p!.counts.found, onTopic: p!.counts.onTopic, measured: p!.counts.measured, toMeasure: p!.counts.toMeasure, dropped: p!.counts.dropped } : { found: d!.counts.found, onTopic: d!.counts.onTopic, measured: d!.counts.measured ?? d!.counts.creators, toMeasure: 0, dropped: d!.counts.dropped };
  const apps: Record<string, AppRow> = running
    ? Object.fromEntries(Object.entries(p!.lanes).map(([a, l]) => [a, { status: l.status, found: l.found, onTopic: l.onTopic, measured: l.measured, usd: l.usd, error: l.error, detail: l.detail }]))
    : Object.fromEntries(LANES.map((a) => [a, d!.apps[a] ? { ...d!.apps[a], detail: null } : { status: "off", found: 0, onTopic: 0, measured: 0, usd: 0, error: null, detail: null }]));
  const spent = running ? p!.spent : d!.spent;
  const cap = plan.capUsd;
  const log = p?.log ?? [];
  const topics = (b.data?.phrases ?? []).filter((g) => g?.items?.length).length;
  const more = (p as (Progress & { more?: { add: string[] } | null }) | null)?.more ?? null;
  const mins = p ? Math.max(0, Math.round((now - p.startedAt) / 60000)) : 0;
  const left = p ? Math.max(1, p.quote.minutes - mins) : 0;

  const B: Card[] = running ? p!.first.map((v) => ({ kind: "breakout" as const, v })) : (F?.breakout ?? []).map((v) => ({ kind: "breakout" as const, v }));
  const S: Card[] = (F?.steady ?? []).map((c) => ({ kind: "steady" as const, c }));
  const R: Card[] = (F?.rising ?? []).map((c) => ({ kind: "rising" as const, c }));
  const shown = filter === "breakout" ? B : filter === "steady" ? S : filter === "rising" ? R : mix(B, S, R);
  const breakouts = running ? (at >= 3 ? p!.counts.breakouts : null) : F?.counts.breakout ?? 0;

  // what happened: one line per moment that matters, newest first
  const M: Moment[] = [];
  if (running) M.push({ key: "phase", icon: iconBox(<Ring size={14} />, "#0B0C0A"), title: PHASE[p!.phase] ?? "Searching", sub: p!.phaseDetail ?? (at < 3 ? `${n(counts.found)} videos found so far` : `${n(counts.measured)} creators measured`) });
  else if (d!.formats.length) M.push({ key: "formats", icon: iconBox(<Check size={16} />, "#0B0C0A"), title: "Worked out why each one worked", sub: `${d!.formats.length} video style${d!.formats.length === 1 ? "" : "s"}, like ${d!.formats[0].name.toLowerCase()}` });
  (running ? p!.first.slice(0, 2).map((v) => ({ ...v, pic: null as string | null })) : (F?.breakout ?? []).slice(0, 1)).forEach((v) => M.push({ key: `b${v.id}`, icon: v.pic ? <Face src={v.pic} name={v.name} /> : <Cover v={v} className="h-8 w-8 shrink-0 rounded-full" />, title: `${v.name} broke out at ${times(v.over)} their usual`, sub: `${k(v.views)} views on ${PLATFORM[v.platform]}`, chip: ["Breakout", "#E9F2EC", "#2F6A4C"] }));
  F?.steady.slice(0, 1).forEach((c) => M.push({ key: `s${c.key}`, icon: <Face src={c.pic} name={c.name} />, title: `${c.name} lands ${c.kept === c.n ? "every time" : "almost every time"}`, sub: `${c.kept} of their last ${c.n} posts got near ${k(c.usual)} views`, chip: ["Steady", "#EFEDFC", "#4F48B8"] }));
  F?.rising.slice(0, 1).forEach((c) => M.push({ key: `r${c.key}`, icon: <Face src={c.pic} name={c.name} />, title: `${c.name} is rising`, sub: `The middle of their newest 10 posts is ${k(c.newest)} views, up from ${k(c.before)}`, chip: ["Rising", "#F6EEE6", "#8A5A3B"] }));
  [...plan.apps].reverse().filter((a) => apps[a]).forEach((a) => {
    const r = apps[a];
    if (r.status === "done") M.push({ key: `a${a}`, icon: iconBox(<AppMark p={a} size={16} />), title: `${PLATFORM[a]} is done`, sub: appLine(a, r) });
    else if (r.status === "failed" || (r.status === "stopped" && r.error)) M.push({ key: `a${a}`, icon: iconBox(<AppMark p={a} size={15} />, "#F6EEE6"), title: `${PLATFORM[a]} didn't run`, sub: plainFail(a, r.error, r.usd, true), amber: true });
    else if (r.status === "stopped") M.push({ key: `a${a}`, icon: iconBox(<AppMark p={a} size={15} />), title: `${PLATFORM[a]} stopped`, sub: `Stopped at your limit · ${a === "youtube" ? "free" : usd(r.usd)}` });
    else if (r.status === "not connected") M.push({ key: `a${a}`, icon: iconBox(<AppMark p={a} size={15} />), title: `${PLATFORM[a]} didn't run`, sub: "It isn't connected on One." });
  });
  if (counts.dropped) M.push({ key: "dropped", icon: iconBox(cross), title: `${n(counts.dropped)} videos left out`, sub: leftOutWhy(running ? null : d, log) });

  const tryTikTok = async () => {
    if (!d) return;
    setTt((x) => ({ ...x, busy: true, msg: null }));
    try { await startMore(d.host, ["tiktok"]); await loadSpace(d.host); }
    catch (e) { setTt((x) => ({ ...x, busy: false, msg: (e as { status?: number }).status === 404 ? "Trying again isn't on this server yet. Nothing was started." : (e as Error).message })); }
  };
  const carryOn = () => { localStorage.setItem(carryKey, "1"); setCarried(true); };

  return (
    <div className="min-h-screen bg-ground text-ink">
      <Steps at={3} />
      <Page>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-[13px] font-medium leading-4 text-greenink">Step 4 of 4</p>
            <h1 className="text-[34px] font-bold leading-10 tracking-[-0.03em]">{running ? "Searching" : "Search done"}</h1>
            <p className="text-[15px] leading-[22px] text-muted">
              {running
                ? more ? `Searching for more: ${more.add.map((w) => WAY[w] ?? w).join(", ")}, then measuring each new creator's last 30 posts. About ${left} minute${left === 1 ? "" : "s"} to go.`
                  : `Petri is looking for videos on your ${topics ? `${topics} topics` : "topics"}, then measuring each creator's last 30 posts. About ${left} minute${left === 1 ? "" : "s"} to go.`
                : `Petri looked for videos on your ${topics ? `${topics} topics` : "topics"} and measured each creator's last 30 posts.`}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <span className="flex items-center gap-2 rounded-full bg-agar px-3.5 py-2">
              <span className="h-2 w-2 shrink-0 rounded-full bg-green" style={{ boxShadow: running ? "0 0 0 4px rgba(68,125,93,.18)" : undefined }} />
              <span className="text-[13px] font-semibold leading-4 text-greenink">{running ? "Searching now" : "Done"}</span>
            </span>
            {running
              ? <button type="button" onClick={() => host && stopSearch(host)} disabled={s.job?.stopping} className="flex h-10 items-center gap-2 rounded-[10px] border border-strong bg-white px-4 text-[14px] font-semibold hover:bg-ground disabled:opacity-50"><span className="h-2.5 w-2.5 rounded-[2px] bg-ink" />{s.job?.stopping ? "Stopping, keeping what it found" : "Stop and keep what it found"}</button>
              : <Btn to="/first-look">See what's working <ArrowRight size={15} /></Btn>}
          </div>
        </div>

        <section className="mt-7 flex flex-col gap-[22px] rounded-[20px] border border-line bg-white p-6">
          <StepsBar at={at} />
          <div className="flex flex-col gap-6 lg:flex-row lg:gap-0">
            <Stat first ink label="Videos found" value={n(counts.found)} frac={counts.found ? 1 : 0} />
            <Stat label="On your topics" value={n(counts.onTopic)} frac={counts.found ? counts.onTopic / counts.found : 0} />
            <Stat label="Creators measured" value={n(counts.measured)} of={running && counts.toMeasure > counts.measured ? `of ${n(counts.toMeasure)}` : undefined} frac={counts.found ? counts.measured / counts.found : 0} />
            <div className="flex flex-col gap-2.5 lg:grow-[1.6] lg:basis-0 lg:border-l lg:border-ground2 lg:pl-5">
              <span className="text-[13px] leading-4 text-muted">Worth your time so far</span>
              <div className="flex gap-2">
                <Worth to="/viral" value={breakouts} label="Breakout videos" bg="#E9F2EC" ink="#2F6A4C" />
                <Worth to="/creators?status=steady" value={people ? F!.counts.steady : null} label="Steady creators" bg="#EFEDFC" ink="#4F48B8" />
                <Worth to="/creators?status=rising" value={people ? F!.counts.rising : null} label="Rising creators" bg="#F6EEE6" ink="#8A5A3B" />
              </div>
            </div>
          </div>
        </section>

        <section className="mt-7 flex flex-col gap-[18px] rounded-[22px] bg-ink p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-[3px]">
              <h2 className="text-[20px] font-bold leading-6 tracking-[-0.02em] text-[#F7F7F2]">Newest finds</h2>
              <p className="text-[13px] leading-4 text-[#A9A59B]">{running ? (B.length ? "Open any one now. The rest keep coming in." : "Breakouts show here as each creator is measured.") : B.length + S.length + R.length ? "Open any one now." : "Nothing stood out in this search."}</p>
            </div>
            <div className="flex gap-1.5">
              {([["all", "All", B.length + S.length + R.length], ["breakout", "Breakouts", B.length], ...(people ? [["steady", "Steady", S.length], ["rising", "Rising", R.length]] : [])] as [typeof filter, string, number][]).map(([id, l, c]) => (
                <button key={id} type="button" onClick={() => setFilter(id)} className={`rounded-full px-3 py-1.5 text-[13px] leading-4 transition-colors ${filter === id ? "bg-[#F7F7F2] font-semibold text-ink" : "border border-[#34352F] text-[#D6D3CA] hover:border-[#57564F]"}`}>{l} {c}</button>
              ))}
            </div>
          </div>
          {shown.length ? (
            <div className="-mx-1 flex gap-3.5 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
              {shown.map((c) => <FindCard key={c.kind === "breakout" ? `b${c.v.id}` : `${c.kind}${c.c.key}`} card={c} />)}
            </div>
          ) : running ? (
            <div className="flex gap-3.5">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-[296px] w-48 shrink-0 animate-pulse rounded-[14px] bg-[#1D1E1A]" style={{ animationDelay: `${i * 120}ms` }} />)}</div>
          ) : <p className="py-4 text-[14px] text-[#A9A59B]">Nothing in this group.</p>}
        </section>

        <div className="mt-7 grid items-start gap-6 lg:grid-cols-2">
          <section className="flex flex-col gap-3.5 rounded-[20px] border border-line bg-white p-[22px]">
            <h2 className="text-[18px] font-bold leading-[22px] tracking-[-0.015em]">Each app</h2>
            <div className="flex flex-col gap-2.5">
              {LANES.map((a) => {
                const r = apps[a];
                if (!r) return null;
                const label = PLATFORM[a];
                if (r.status === "off" || !plan.apps.includes(a)) return (
                  <div key={a} className="flex items-center gap-3 rounded-[14px] bg-ground px-3.5 py-2.5"><span className="flex w-[26px] justify-center"><AppMark p={a} size={18} /></span><span className="grow text-[13px] leading-4 text-muted">{label} is off for this search</span></div>
                );
                if (r.status === "not connected") return (
                  <div key={a} className="flex items-center gap-3 rounded-[14px] bg-ground px-3.5 py-2.5"><span className="flex w-[26px] justify-center"><AppMark p={a} size={18} /></span><span className="grow text-[13px] leading-4 text-muted">{label} isn't connected on One, so it didn't run</span></div>
                );
                if (r.status === "failed" || (r.status === "stopped" && r.error)) {
                  const quiet = a === "tiktok" && carried;
                  return (
                    <div key={a} className={`flex flex-col gap-3 rounded-[14px] p-3.5 ${quiet ? "border border-line" : "border border-[#E8D5C4] bg-amberbg"}`}>
                      <div className="flex items-center gap-3">
                        <span className="flex w-[26px] justify-center"><AppMark p={a} size={23} /></span>
                        <span className="flex min-w-0 grow flex-col gap-[3px]">
                          <span className="flex items-center gap-2"><span className="text-[15px] font-semibold leading-[18px]">{label}</span><span className="rounded-full bg-white px-2 py-0.5 text-[12px] font-semibold leading-4 text-amber">Didn't run</span></span>
                          <span className={`text-[13px] leading-[18px] ${quiet ? "text-muted" : "text-[#6B4A33]"}`} title={r.error ?? undefined}>{plainFail(a, r.error, r.usd)}{quiet ? " You carried on without it." : ""}</span>
                        </span>
                        <span className={`shrink-0 font-mono text-[13px] leading-4 ${quiet ? "text-muted" : "text-amber"}`}>{r.usd ? usd(r.usd) : "$0"}</span>
                      </div>
                      {a === "tiktok" && !running && !quiet && (
                        <div className="flex flex-wrap items-center gap-2.5 pl-[38px]">
                          <button type="button" onClick={tryTikTok} disabled={tt.busy} className="flex h-[34px] items-center gap-2 rounded-[9px] bg-ink px-3.5 text-[13px] font-semibold leading-4 text-white hover:brightness-125 disabled:opacity-50">
                            {tt.busy && <CircleNotch size={13} className="animate-spin" />}Try TikTok again{tt.usd ? <> · about <span className="font-mono">{usd(tt.usd)}</span></> : ""}
                          </button>
                          <button type="button" onClick={carryOn} className="text-[13px] leading-4 text-amber hover:underline">Or carry on without it</button>
                        </div>
                      )}
                      {a === "tiktok" && tt.msg && <p className="pl-[38px] text-[12px] leading-4 text-amber">{tt.msg}</p>}
                      {a !== "tiktok" && !running && <Link to="/setup" className="pl-[38px] text-[13px] leading-4 text-amber hover:underline">Search again from setup</Link>}
                    </div>
                  );
                }
                const live = ["finding", "checking", "measuring", "waiting"].includes(r.status);
                const chip = r.status === "done" ? "Done" : r.status === "stopped" ? "Stopped" : r.status === "finding" ? "Searching" : r.status === "checking" ? "Checking topics" : r.status === "measuring" ? "Measuring" : r.status === "waiting" ? "Waiting" : r.status;
                return (
                  <div key={a} className="flex items-center gap-3 rounded-[14px] border border-line p-3.5">
                    <span className="flex w-[26px] justify-center"><AppMark p={a} size={a === "youtube" ? 26 : 24} /></span>
                    <span className="flex min-w-0 grow flex-col gap-[3px]">
                      <span className="flex items-center gap-2">
                        <span className="text-[15px] font-semibold leading-[18px]">{label}</span>
                        <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold leading-4 ${r.status === "done" ? "bg-agar text-greenink" : "bg-ground2 text-muted"}`}>{live && r.status !== "waiting" && <CircleNotch size={10} className="animate-spin" />}{chip}</span>
                      </span>
                      <span className="truncate text-[13px] leading-4 text-muted">{live && r.detail ? r.detail : `${n(r.found)} found · ${n(r.onTopic)} on topic · ${n(r.measured)} creators measured`}</span>
                    </span>
                    <span className={`shrink-0 text-[13px] leading-4 ${a === "youtube" ? "font-mono text-greenink" : "font-mono"}`}>{a === "youtube" ? "Free" : usd(r.usd)}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-col gap-2 border-t border-ground2 pt-3">
              <div className="flex justify-between text-[13px] leading-4"><span>Spent so far</span><span className="font-mono">{usd(spent)} of {usd(cap).replace(/\.00$/, "")}</span></div>
              <div className="flex h-1.5 overflow-hidden rounded-[3px] bg-ground2"><div className="rounded-[3px] bg-green transition-all duration-700" style={{ width: `${Math.min(100, (spent / Math.max(0.01, cap)) * 100)}%` }} /></div>
            </div>
          </section>

          <section className="flex flex-col gap-1.5 rounded-[20px] border border-line bg-white p-[22px]">
            <div className="flex items-baseline justify-between pb-2">
              <h2 className="text-[18px] font-bold leading-[22px] tracking-[-0.015em]">What happened</h2>
              {log.length > 0 && <button type="button" onClick={() => setShowLog(!showLog)} className="text-[13px] font-medium leading-4 text-greenink hover:underline">{showLog ? "Hide the full log" : "Show the full log"}</button>}
            </div>
            {M.map((m, i) => (
              <div key={m.key} className={`flex gap-3 py-2.5 ${i ? "border-t border-ground2" : ""}`}>
                {m.icon}
                <span className="flex min-w-0 grow flex-col gap-0.5">
                  <span className={`text-[14px] font-semibold leading-[18px] ${m.amber ? "text-amber" : ""}`}>{m.title}</span>
                  <span className="text-[13px] leading-[18px] text-muted">{m.sub}</span>
                </span>
                {m.chip && <span className="shrink-0 self-start rounded-full px-2 py-0.5 text-[12px] font-semibold leading-4" style={{ background: m.chip[1], color: m.chip[2] }}>{m.chip[0]}</span>}
              </div>
            ))}
            {showLog && (
              <div className="mt-2 max-h-[320px] space-y-1.5 overflow-y-auto rounded-xl bg-ground p-3.5 font-mono text-[12px] leading-[17px]">
                {log.map((l, i) => (
                  <div key={`${l.at}${i}`} className="flex gap-3">
                    <span className="w-10 shrink-0 text-faint">{p ? `${Math.floor(Math.max(0, l.at - p.startedAt) / 60000)}:${String(Math.floor((Math.max(0, l.at - p.startedAt) % 60000) / 1000)).padStart(2, "0")}` : ""}</span>
                    <span className="text-muted">{l.text}</span>
                  </div>
                ))}
              </div>
            )}
            {s.job?.error && <div className="mt-2 flex items-start gap-2 rounded-panel bg-amberbg px-4 py-3 text-[13px] text-amber"><Warning size={15} weight="fill" className="mt-0.5 shrink-0" />{s.job.error}</div>}
          </section>
        </div>
      </Page>
    </div>
  );
}

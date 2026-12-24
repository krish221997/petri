// Step 1 · Their video, frame by frame: every cut and change, what is on screen, every word with its
// second. It is the North Star for yours: how it is built is kept, what it says is never copied.
// Under it, how Petri should make yours, with Petri's pick and why.
import { useMemo, useState } from "react";
import { ArrowRight, Check, FilmSlate, MagicWand, Person, Sparkle, UsersThree, Warning } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import type { Space, Video } from "../store";
import { bdThumb, mmss, type Breakdown, type Job, type MakeFile, type ReadOf, type Route } from "./data";
import { Barcode, JobSteps, KindLegend, kindColor, kindName, momentItems, shares, useJob } from "./kit";
import { VideoCard } from "./Idea";
import { Act, Note, Panel } from "./ui";

type BdState = { job: Job | null; breakdown: Breakdown | null };

export function TheirStep({ v, d, host, read, m, route, setRoute, next }: { v: Video; d: Space; host: string; read: ReadOf | null; m: MakeFile; route: Route; setRoute: (r: Route) => void; next: () => void }) {
  const q = `?host=${encodeURIComponent(host)}`;
  const J = useJob<BdState>(`/api/make/${encodeURIComponent(v.id)}/breakdown${q}`, 3000);
  const bd = J.s?.breakdown ?? null;
  const job = J.s?.job ?? null;
  const pick = (bd?.grammar?.route as Route | undefined) ?? null;
  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
      <div className="flex flex-col gap-4">
        <VideoCard v={v} d={d} read={read} />
        {bd?.grammar && <Learned bd={bd} />}
        {bd?.words?.length ? <Words bd={bd} /> : null}
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <BreakdownPanel bd={bd} job={J.running ? job : job?.status === "failed" ? job : null} error={J.error} start={() => J.start({ fresh: !!bd })} secs={v.secs ?? null} />
        <HowToMake route={route} pick={pick} why={bd?.grammar?.why ?? null} setRoute={setRoute} next={next} m={m} />
      </div>
    </div>
  );
}

function BreakdownPanel({ bd, job, error, start, secs }: { bd: Breakdown | null; job: Job | null; error: string | null; start: () => void; secs: number | null }) {
  const [sel, setSel] = useState(0);
  const ms = bd?.moments ?? [];
  const cur = ms[Math.min(sel, Math.max(0, ms.length - 1))];
  const sh = useMemo(() => shares(ms.map((x) => ({ kind: x.kind, secs: x.end - x.t }))), [ms]);
  const beats = bd?.grammar?.beats ?? [];
  const byBeat = useMemo(() => {
    if (!beats.length) return [{ label: "Every moment", start: 0, end: Infinity, list: ms }];
    return beats.map((b, k) => ({ ...b, list: ms.filter((x) => x.t >= b.start - 0.01 && (k === beats.length - 1 ? true : x.t < b.end - 0.01)) }));
  }, [beats, ms]);

  if (!bd) {
    return (
      <div className="overflow-hidden rounded-[20px] bg-[#0B0C0A]">
        <div className="flex flex-col gap-5 px-8 py-8">
          <div>
            <div className="text-[12px] font-semibold tracking-[0.06em] text-[#B8E0C6]">THE NORTH STAR</div>
            <div className="mt-2 text-[26px] font-bold leading-[1.15] tracking-[-0.02em] text-white">How theirs is built, frame by frame</div>
            <div className="mt-2 max-w-[620px] text-[14px] leading-relaxed text-[#C9C6BC]">Petri finds every cut and every change in their video, looks at each one, and writes down every word with its second. Yours is then built the same way, as often changing, the same kinds of pictures, never copying their words, characters or pictures.</div>
          </div>
          <div className="grid max-w-[720px] grid-cols-3 gap-px overflow-hidden rounded-[12px] bg-[#2A2A27]">
            {[["Every cut", "Where the picture changes, to the frame"], ["Every moment", "What's on screen, the words, the motion"], ["Every word", "Said when, so yours keeps the pace"]].map(([a, b]) => (
              <div key={a} className="bg-[#151514] px-4 py-3"><div className="text-[13px] font-semibold text-white">{a}</div><div className="mt-0.5 text-[12px] leading-snug text-[#8F8B80]">{b}</div></div>
            ))}
          </div>
          {job?.status === "running" ? (
            <div className="max-w-[520px] rounded-[12px] border border-[#2A2A27] bg-[#151514] px-4 py-3.5"><JobSteps job={job} dark /></div>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <Act kind="mint" onClick={start}>Break it down</Act>
              <span className="text-[13px] text-[#8F8B80]">Free · uses your Claude Code plan · {secs ? `about ${Math.max(2, Math.round(secs / 50))} min for ${mmss(secs)} of video` : "a few minutes"}</span>
            </div>
          )}
          {(error || job?.status === "failed") && <div className="max-w-[620px]"><Note tone="bad">{error ?? job?.error}</Note></div>}
        </div>
      </div>
    );
  }

  const st = bd.stats;
  return (
    <Panel pad={false} className="overflow-hidden">
      <div className="bg-[#0B0C0A] px-7 pb-6 pt-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-[12px] font-semibold tracking-[0.06em] text-[#B8E0C6]">THE NORTH STAR</div>
            <div className="mt-1.5 text-[24px] font-bold leading-tight tracking-[-0.02em] text-white">How theirs is built</div>
            <div className="mt-1.5 text-[14px] text-[#C9C6BC]">
              <b className="font-semibold text-white">{st.moments}</b> moments in <b className="font-semibold text-white">{mmss(bd.source.secs)}</b> · something new every <b className="font-semibold text-white">{st.avgShot.toFixed(1)} s</b> · <b className="font-semibold text-white">{st.hardCuts ?? 0}</b> hard cut{st.hardCuts === 1 ? "" : "s"} · nothing holds longer than <b className="font-semibold text-white">{st.longestHold.toFixed(1)} s</b>{st.captionEvery ? <> · new caption words every <b className="font-semibold text-white">{st.captionEvery.toFixed(1)} s</b></> : null}
            </div>
          </div>
          <button type="button" onClick={start} className="text-[12px] font-medium text-[#8F8B80] underline-offset-2 hover:text-white hover:underline">{job?.status === "running" ? "Breaking it down again…" : "Break it down again"}</button>
        </div>
        <div className="mt-5"><Barcode items={momentItems(ms)} secs={bd.source.secs} beats={beats} at={cur ? cur.t : null} onPick={setSel} h={52} /></div>
        <div className="mt-3"><KindLegend list={sh} dark /></div>
        {job?.status === "running" && <div className="mt-4 max-w-[520px] rounded-[12px] border border-[#2A2A27] bg-[#151514] px-4 py-3"><JobSteps job={job} dark /></div>}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px]">
        <div className="max-h-[640px] overflow-y-auto px-6 py-5">
          {byBeat.map((b, k) => b.list.length > 0 && (
            <div key={k} className="mb-5 last:mb-0">
              <div className="mb-2 flex min-w-0 items-baseline gap-2 whitespace-nowrap">
                <span className="shrink-0 text-[14px] font-bold">{b.label}</span>
                {Number.isFinite(b.end) && <span className="shrink-0 font-mono text-[11px] text-faint">{mmss(b.start)}–{mmss(b.end)}</span>}
                <span className="shrink-0 text-[12px] text-muted">· {b.list.length} moment{b.list.length === 1 ? "" : "s"}</span>
                {"note" in b && b.note ? <span className="min-w-0 truncate text-[12px] text-faint">· {String(b.note)}</span> : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {b.list.map((x) => (
                  <button key={x.i} type="button" onClick={() => setSel(x.i)} className={`group relative h-[96px] w-[54px] shrink-0 overflow-hidden rounded-[6px] bg-ground2 outline-offset-2 ${cur?.i === x.i ? "outline outline-2 outline-ink" : ""}`} title={`${mmss(x.t)} · ${x.what}`}>
                    <img src={bdThumb(x.thumb)} alt="" loading="lazy" className="h-full w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: kindColor(x.kind) }} />
                    {x.cut && <span className="absolute left-0 top-0 h-full w-[2px] bg-ink/70" />}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        {cur && (
          <div className="border-t border-line bg-ground px-5 py-5 xl:border-l xl:border-t-0">
            <div className="mx-auto w-[200px] overflow-hidden rounded-[14px] bg-ground2" style={{ aspectRatio: "9 / 16" }}><img src={bdThumb(cur.thumb)} alt="" className="h-full w-full object-cover" /></div>
            <div className="mt-3 flex items-center gap-2 text-[12px]">
              <span className="font-mono text-faint">{mmss(cur.t)}–{mmss(cur.end)}</span>
              <span className="inline-flex items-center gap-1 font-semibold" style={{ color: "#57564F" }}><span className="h-2 w-2 rounded-[2px]" style={{ background: kindColor(cur.kind) }} />{kindName(cur.kind)}</span>
              <span className="text-faint">· {cur.cut ? "cut" : "change"}{cur.motion && cur.motion !== "cut" ? `, ${cur.motion}` : ""}</span>
            </div>
            <div className="mt-2 text-[14px] font-medium leading-snug">{cur.what}</div>
            {cur.text && <div className="mt-2 text-[12px] leading-snug text-muted"><span className="font-semibold text-ink">On screen</span> · {cur.text}</div>}
            {cur.says && <div className="mt-1.5 text-[12px] leading-snug text-muted"><span className="font-semibold text-ink">Said</span> · {cur.says}</div>}
            <div className="mt-3 flex gap-1.5">
              <Act kind="line" h={30} className="!px-3 !text-[12px]" onClick={() => setSel(Math.max(0, cur.i - 1))} disabled={cur.i === 0}>Before</Act>
              <Act kind="line" h={30} className="!px-3 !text-[12px]" onClick={() => setSel(Math.min(ms.length - 1, cur.i + 1))} disabled={cur.i >= ms.length - 1}>Next</Act>
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}

function Learned({ bd }: { bd: Breakdown }) {
  const g = bd.grammar!;
  const [all, setAll] = useState(false);
  return (
    <Panel>
      <div className="text-[16px] font-bold">What yours keeps from it</div>
      <div className="mt-1 text-[12px] leading-snug text-muted">How it's built, never what it says. Every frame of yours is planned against these.</div>
      <ul className="mt-3 space-y-2">
        {g.rules.slice(0, all ? 99 : 4).map((r, k) => <li key={k} className="flex gap-2 text-[13px] leading-[19px]"><Check size={13} weight="bold" className="mt-[3px] shrink-0 text-green" /><span className={all ? "" : "line-clamp-3"}>{r}</span></li>)}
      </ul>
      {g.rules.length > 4 && <button type="button" onClick={() => setAll(!all)} className="mt-2 text-[12px] font-semibold text-muted hover:text-ink">{all ? "Show less" : `Show all ${g.rules.length}`}</button>}
      {g.recurring?.length > 0 && (
        <div className="mt-4 border-t border-ground2 pt-3">
          <div className="text-[12px] font-semibold text-faint">Comes back again and again</div>
          <div className="mt-2 space-y-1.5">{g.recurring.slice(0, 4).map((x) => <div key={x.name} className="flex items-center gap-2 text-[13px]"><span className="min-w-0 flex-1 truncate">{x.name}</span><span className="h-1.5 w-16 overflow-hidden rounded-full bg-ground2"><span className="block h-full rounded-full bg-ink" style={{ width: `${Math.round(Math.min(1, x.share) * 100)}%` }} /></span><span className="w-9 text-right font-mono text-[11px] text-muted">{Math.round(x.share * 100)}%</span></div>)}</div>
        </div>
      )}
      {(g.captions || g.music) && (
        <div className="mt-4 space-y-1 border-t border-ground2 pt-3 text-[12px] leading-snug text-muted">
          {g.captions && <div><span className="font-semibold text-ink">Captions</span> · {g.captions}</div>}
          {g.music && <div><span className="font-semibold text-ink">Sound</span> · {g.music}</div>}
        </div>
      )}
      {g.palette?.length > 0 && <div className="mt-3 flex items-center gap-1.5"><span className="mr-1 text-[12px] text-faint">Their colors</span>{g.palette.slice(0, 7).map((c) => <span key={c} title={c} className="h-4 w-4 rounded-[4px] border border-black/10" style={{ background: c }} />)}</div>}
    </Panel>
  );
}

function Words({ bd }: { bd: Breakdown }) {
  const lines = useMemo(() => {
    const out: { t: number; text: string }[] = [];
    let cur: { t: number; ws: string[] } | null = null;
    for (const w of bd.words ?? []) {
      if (!cur || cur.ws.length >= 9 || /[.!?]$/.test(cur.ws[cur.ws.length - 1] ?? "")) { if (cur) out.push({ t: cur.t, text: cur.ws.join(" ") }); cur = { t: w.s, ws: [] }; }
      cur.ws.push(w.w);
    }
    if (cur) out.push({ t: cur.t, text: cur.ws.join(" ") });
    return out;
  }, [bd.words]);
  return (
    <Panel>
      <div className="text-[16px] font-bold">Every word, with its second</div>
      <div className="mt-1 text-[12px] text-muted">Written down on this Mac, free.</div>
      <div className="mt-3 max-h-[260px] space-y-1 overflow-y-auto pr-1">{lines.map((l, k) => <div key={k} className="flex gap-3 text-[13px] leading-[19px]"><span className="w-9 shrink-0 font-mono text-[11px] text-faint">{mmss(l.t)}</span><span>{l.text}</span></div>)}</div>
    </Panel>
  );
}

const WAYS: { id: Route; title: string; body: string; cost: string; icon: typeof FilmSlate; warn?: string }[] = [
  { id: "graphics", title: "Drawn, no camera", body: "Your Claude Code builds one video: characters, big numbers, cards, your real screens, your colors, the voice and word-by-word captions.", cost: "Only the voice", icon: MagicWand },
  { id: "film", title: "You on camera", body: "Read the script from Petri's teleprompter and film it on your phone. Upload it: your own voice is used, and Petri adds the captions, numbers and screens around you.", cost: "Nothing", icon: Person },
  { id: "avatar", title: "An AI presenter", body: "A presenter from Petri's picture library says your script in your ElevenLabs voice, with cutaways drawn like the rest.", cost: "fal, priced per beat", icon: Sparkle, warn: "It won't look fully natural, and some viewers won't find it genuine. Petri marks it made with AI and never lets it pose as a real customer." },
  { id: "story", title: "A story with AI shots", body: "One character, made once. A still for each AI shot first; you approve it before anything moves. Only for shots Remotion can't draw.", cost: "fal, priced per shot", icon: FilmSlate },
  { id: "creator", title: "Ask a creator", body: "Someone from your Creators list who already makes videos like this one.", cost: "Their rate", icon: UsersThree },
];

function HowToMake({ route, pick, why, setRoute, next, m }: { route: Route; pick: Route | null; why: string | null; setRoute: (r: Route) => void; next: () => void; m: MakeFile }) {
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[20px] font-bold tracking-[-0.01em]">How should Petri make yours?</div>
          {pick && why ? <div className="mt-1 max-w-[720px] text-[13px] leading-snug text-muted"><span className="font-semibold text-greenink">Petri's pick: {WAYS.find((w) => w.id === pick)?.title}.</span> {why}</div> : <div className="mt-1 text-[13px] text-muted">Break their video down and Petri suggests one.</div>}
        </div>
        {route === "creator" ? <Act onClick={() => undefined}><Link to="/creators" className="inline-flex items-center gap-2">See creators <ArrowRight size={14} weight="bold" className="text-[#B8E0C6]" /></Link></Act> : <Act onClick={next}>Next: the idea <ArrowRight size={14} weight="bold" className="text-[#B8E0C6]" /></Act>}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-2.5">
        {WAYS.map((w) => {
          const on = route === w.id;
          const Icon = w.icon;
          return (
            <button key={w.id} type="button" onClick={() => setRoute(w.id)} className={`flex items-start gap-4 rounded-[16px] border bg-card px-5 py-4 text-left transition ${on ? "border-ink shadow-[0_0_0_1px_#0B0C0A]" : "border-line hover:border-strong"}`}>
              <span className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full ${on ? "border-[5px] border-ink" : "border-[1.5px] border-strong"}`} />
              <Icon size={20} className={`mt-[1px] shrink-0 ${on ? "text-ink" : "text-faint"}`} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="text-[15px] font-bold">{w.title}</span>{pick === w.id && <span className="rounded-full bg-agar px-2 py-0.5 text-[11px] font-semibold text-greenink">Petri's pick, like theirs</span>}</div>
                <div className="mt-1 text-[13px] leading-[19px] text-muted">{w.body}</div>
                {w.warn && on && <div className="mt-2 flex gap-2 rounded-[10px] bg-amberbg px-3 py-2 text-[12px] leading-snug text-[#6B4A33]"><Warning size={14} weight="bold" className="mt-[1px] shrink-0" />{w.warn}</div>}
              </div>
              <span className="w-[140px] shrink-0 text-right text-[13px] font-semibold">{w.cost}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

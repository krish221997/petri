import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CornersOut, Pause, Play, SpeakerHigh, SpeakerSimpleSlash } from "@phosphor-icons/react";
import { CircleNotch, Waveform } from "@phosphor-icons/react";
import { HERO, k, n } from "../../components/shell";
import { BEATS, LINES } from "../v7/Scope";
import { api, creatorOf as creator, DATA, FEED, type Job, u, useLive, V } from "./live";
import { SpaceGate, Steps } from "./Status";
import { Crumbs, Header, PlatformIcon, q, reasons, still } from "./ui";

const ts = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const TONE = ["#E9E6DC", "#C9C3B3", "#8F8B80", "#447D5D", "#B07A52", "#6B8F78"];
type Chapter = { start: number; end: number; name: string; what: string; proof?: string };
type Line = { t: number; end?: number; text: string };
type WatchState = { status: "none" | "running" | "ready" | "failed"; job: Job | null; data: { source: string | null; lines: Line[]; chapters: Chapter[]; by: string } | null };

/** The video's words and beats from Petri's server; the review boards keep the drawn sample. */
function useWatch(id: string) {
  const [w, setW] = useState<WatchState>({ status: "none", job: null, data: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (still()) return;
    let alive = true;
    let t: ReturnType<typeof setTimeout>;
    const get = () => api<WatchState>(`/api/watch/${encodeURIComponent(id)}`).then((x) => { if (!alive) return; setW(x); if (x.status === "running") t = setTimeout(get, 1500); }).catch(() => {});
    get();
    return () => { alive = false; clearTimeout(t); };
  }, [id, tick]);
  return [w, () => setTick((x) => x + 1)] as const;
}

export default function Watch() {
  return <SpaceGate sec="viral">{() => <WatchLive />}</SpaceGate>;
}

function WatchLive() {
  const L = useLive();
  const id = q().get("id") ?? (still() ? HERO : FEED[0]?.id);
  const v = V(id) ?? FEED[0];
  const sample = still() && v.id === HERO;
  const hero = v as unknown as { secs: number; comments: number; cpk: number };
  const sp = DATA.space;
  const fam = [V("DerFZ3CuwUH"), V("De7V3pbTWX6")];
  const [w, refresh] = useWatch(v.id);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const begin = () => { setBusy(true); setErr(null); api(`/api/watch/${encodeURIComponent(v.id)}/start`, { method: "POST" }).then(refresh).catch((e) => setErr(e.message)).finally(() => setBusy(false)); };
  const SAMPLE_CH = sample
    ? [
        ["A big claim in 1.8 seconds", "Two famous names and one bold verb, before anyone can scroll.", `The same opener got @ai.zygis ${k(fam[0]?.views ?? 0)} in October.`],
        ["A promise with a clock", "“Set it up in the next 30 seconds.” You know the payoff and how long it takes.", "Said at 0:05, before the first step."],
        ["A number every 5 seconds", "12 skills, 10 titles, 30 formulas, 3 thumbnails. Specific numbers read as proof.", "5 numbers between 0:08 and 0:33."],
        ["The best part held back", "At 0:33 Claude connects to Chrome and finds the second viewers leave.", `${hero.secs} seconds long, ${hero.secs - sp.medianSecs} more than the middle reel here. People stay for the trick.`],
        ["A one-word ask", "“Drop TUBE in the comments.” The easiest thing a viewer can do, and the guide comes back.", `${n(hero.comments)} comments, ${hero.cpk} per 1,000 views. The middle reel gets ${sp.medianCpk}.`],
      ]
    : [];
  const chapters: Chapter[] = sample ? BEATS.map((b, i) => ({ start: b.t[0], end: b.t[1], name: b.name, what: SAMPLE_CH[i][1], proof: SAMPLE_CH[i][2], title: SAMPLE_CH[i][0] } as Chapter & { title: string })) : w.data?.chapters ?? [];
  const lines: (Line & { b?: number })[] = sample ? LINES.map(([t, text, b]) => ({ t, text, b })) : (w.data?.lines ?? []).map((l) => ({ ...l, b: Math.max(0, chapters.findIndex((c) => l.t >= c.start && l.t < c.end)) }));
  const full = chapters.length > 0;
  const LEN = sample ? 62 : Math.max(Number(hero.secs) || 0, chapters.at(-1)?.end ?? 0, lines.at(-1)?.end ?? 0) || 60;
  const vid = useRef<HTMLVideoElement>(null);
  const [at, setAt] = useState(still() ? Number(q().get("t") ?? 21) : 0);
  const [playing, setPlaying] = useState(!still());
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    const el = vid.current;
    if (!el) return;
    if (still()) { el.currentTime = at; return; }
    const on = () => setAt(el.currentTime);
    el.addEventListener("timeupdate", on);
    return () => el.removeEventListener("timeupdate", on);
  }, []);
  useEffect(() => {
    const el = vid.current;
    if (!el || still()) return;
    el.muted = muted;
    if (playing) el.play().catch(() => {}); else el.pause();
  }, [playing, muted]);
  const seek = (t: number) => { setAt(t); if (vid.current) vid.current.currentTime = t; };
  const beat = full ? Math.max(0, chapters.findIndex((b) => at >= b.start && at < b.end + 0.2)) : -1;
  const line = lines.length ? lines.reduce((acc, l, i) => (at >= l.t ? i : acc), 0) : -1;
  const c = creator(v.handle);
  const same = DATA.videos.filter((x) => x.format === v.format && x.id !== v.id).slice(0, 4);
  const hasEleven = !!L.me?.connections.some((x) => x.platform === "elevenlabs");

  return (
    <div className="min-h-screen bg-ground pb-12">
      <Header sec="viral" />
      <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)_400px] gap-7 px-8 pt-5">
        <div className="min-w-0">
          <Crumbs items={[["What’s viral", u("/viral")], ["Feed", u(`/viral?id=${v.id}`)], [v.hook.slice(0, 48)]]} />
          <div className="relative mt-4 overflow-hidden rounded-[16px] bg-black" style={{ aspectRatio: "16 / 9" }}>
            <img src={v.poster} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-2xl" />
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2" style={{ aspectRatio: "9 / 16" }}>
              {v.video ? <video ref={vid} src={v.video} poster={v.poster} muted playsInline loop className="h-full w-full object-cover" /> : <img src={v.poster} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="absolute inset-x-0 bottom-0 h-28" style={{ background: "linear-gradient(to top, rgba(0,0,0,.75), rgba(0,0,0,0))" }} />
            <div className="absolute inset-x-5 bottom-3">
              <div className="flex h-2 items-center gap-[3px]">
                {(full ? chapters : [{ start: 0, end: LEN }]).map((b, i) => {
                  const wd = ((b.end - b.start) / LEN) * 100;
                  const fill = Math.max(0, Math.min(1, (at - b.start) / (b.end - b.start)));
                  return (
                    <button key={i} type="button" onClick={() => seek(b.start)} className="relative h-[5px] overflow-hidden rounded-full bg-white/25 hover:h-2" style={{ width: `${wd}%` }}>
                      <span className="absolute inset-y-0 left-0" style={{ width: `${fill * 100}%`, background: full ? TONE[i % TONE.length] : "#fff" }} />
                    </button>
                  );
                })}
              </div>
              <div className="mt-2.5 flex items-center gap-4 text-white">
                <button type="button" onClick={() => setPlaying((p) => !p)}>{playing ? <Pause size={20} weight="fill" /> : <Play size={20} weight="fill" />}</button>
                <button type="button" onClick={() => setMuted((m) => !m)}>{muted ? <SpeakerSimpleSlash size={19} /> : <SpeakerHigh size={19} />}</button>
                <span className="tnum font-mono text-13">{ts(at)} / {ts(LEN)}</span>
                {full && chapters[beat] && <span className="text-13 text-white/80">· {chapters[beat].name}</span>}
                <span className="ml-auto text-13 text-white/80">1×</span>
                <CornersOut size={18} />
              </div>
            </div>
          </div>

          <h1 className="mt-4 text-[22px] font-semibold leading-7 tracking-[-0.015em]">{v.hook}</h1>
          <div className="mt-3 flex items-center gap-3">
            <img src={c.pic || v.avatar || v.poster} alt="" className="h-10 w-10 rounded-full object-cover" />
            <div>
              <div className="text-[14px] font-semibold">{c.name || v.name}</div>
              <div className="tnum flex items-center gap-1.5 text-12 text-muted"><PlatformIcon p={v.platform} size={11} /> @{v.handle}{c.followers ? ` · ${k(c.followers)} followers` : ""}</div>
            </div>
            <Link to={u(`/creators?draft=${v.handle}`)} className="ml-2 rounded-full border border-line bg-white px-4 py-2 text-13 font-medium">Ask for one</Link>
            <span className="ml-auto flex items-center gap-2">
              <span className="tnum rounded-full bg-[#E8F0EA] px-3 py-2 text-13 font-semibold text-green">{v.over}× their usual</span>
              <Link to={u(`/make?id=${v.id}`)} className="flex items-center gap-1.5 rounded-full bg-green px-4 py-2 text-13 font-medium text-white">Make our version <ArrowRight size={13} weight="bold" /></Link>
            </span>
          </div>

          <div className="mt-4 rounded-[14px] bg-[#EEECE5] p-4">
            <div className="tnum text-[14px] font-semibold">{k(v.views)} views · {new Date(v.posted).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · usually {v.usual ? k(v.usual) : "new"}</div>
            {full ? (
              <>
                <div className="mt-1 text-[14px] leading-[21px] text-ink">Why it went viral, chapter by chapter. Press a chapter to jump to it.</div>
                <div className="mt-3 grid gap-2.5" style={{ gridTemplateColumns: `repeat(${chapters.length}, minmax(0, 1fr))` }}>
                  {chapters.map((ch, i) => (
                    <button key={i} type="button" onClick={() => seek(ch.start)} className={`flex flex-col rounded-[12px] bg-white p-3 text-left ${beat === i ? "shadow-[0_0_0_2px_#0B0C0A]" : ""}`}>
                      <span className="h-1.5 w-8 rounded-full" style={{ background: i === 0 ? "#D6D3CA" : TONE[i % TONE.length] }} />
                      <span className="tnum mt-2 font-mono text-[11.5px] text-muted">{ts(ch.start)} · {ch.name}</span>
                      {(ch as Chapter & { title?: string }).title && <span className="mt-1 text-[14px] font-semibold leading-[19px]">{(ch as Chapter & { title?: string }).title}</span>}
                      <span className={`mt-1 leading-[17px] ${(ch as Chapter & { title?: string }).title ? "text-12 text-muted" : "text-13 text-ink"}`}>{ch.what}</span>
                      {ch.proof && <span className="mt-auto pt-2 text-[11.5px] leading-4 text-ink">{ch.proof}</span>}
                    </button>
                  ))}
                </div>
                {!sample && w.data && <div className="mt-2.5 text-12 text-muted">{`Words from ${w.data.source}. ${w.data.by === "claude" ? "Beats named by your Claude Code." : "Beats split by simple rules."}`}</div>}
              </>
            ) : (
              <div className="mt-3 flex flex-col gap-2.5">
                {reasons(v).map((r, j) => (
                  <div key={j} className="text-[14px] leading-[21px]"><span className="font-semibold">{r.title}.</span> <span className="text-muted">{r.body}</span></div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="pt-9">
          <div className="flex gap-5 border-b border-line text-[14px]">
            <span className="border-b-2 border-ink pb-2.5 font-medium">Transcript</span>
            <span className="pb-2.5 text-muted">Comments · {k(Number((v as unknown as { comments: number }).comments) || 0)}</span>
          </div>
          {lines.length ? (
            <div className="mt-2 flex max-h-[468px] flex-col overflow-auto">
              {lines.map((l, i) => (
                <button key={i} type="button" onClick={() => seek(l.t)} className={`flex gap-3 rounded-[10px] px-2.5 py-2 text-left ${i === line ? "bg-white shadow-[0_0_0_1px_#E6E4DE]" : ""}`}>
                  <span className="tnum mt-[2px] w-9 shrink-0 font-mono text-12 text-muted">{ts(l.t)}</span>
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: !l.b ? "#BDB6A5" : TONE[l.b % TONE.length] }} />
                  <span className={`text-[14px] leading-5 ${i === line ? "font-medium text-ink" : "text-muted"}`}>{l.text}</span>
                </button>
              ))}
            </div>
          ) : w.status === "running" && w.job ? (
            <div className="mt-4 rounded-[14px] border border-line bg-white px-4 py-1.5"><Steps job={w.job} /></div>
          ) : (
            <div className="mt-4 rounded-[14px] border border-line bg-white p-4">
              <div className="flex items-center gap-2 text-[14px] font-medium"><Waveform size={16} /> Every word, with its second</div>
              <div className="mt-1 text-13 leading-[19px] text-muted">
                {w.status === "failed" && w.job?.error ? w.job.error : v.video ? (hasEleven ? "ElevenLabs listens to this video on your account, then your Claude Code names the beats. About a minute." : v.transcript ? "Petri uses the words the scraper returned. Connect ElevenLabs for exact seconds." : "Connect ElevenLabs so Petri can listen to this video.") : "This app doesn’t share the video file, so there is nothing to listen to."}
              </div>
              {(v.video && hasEleven) || v.transcript ? (
                <button type="button" onClick={begin} disabled={busy} className="mt-3 inline-flex h-10 items-center gap-2 rounded-[10px] bg-green px-4 text-13 font-medium text-white disabled:opacity-60">{busy && <CircleNotch size={14} className="animate-spin" />} Write it down</button>
              ) : null}
              {err && <div className="mt-2 text-12 text-[#B07A52]">{err}</div>}
            </div>
          )}
          <div className="label mt-6 text-faint">Same idea, other videos</div>
          <div className="mt-3 flex flex-col gap-2.5">
            {same.map((s) => (
              <Link key={s.id} to={u(`/watch?id=${s.id}`)} className="flex gap-3">
                <img src={s.poster} alt="" className="h-[96px] w-[54px] shrink-0 rounded-[8px] object-cover" />
                <div className="min-w-0 pt-0.5">
                  <div className="line-clamp-2 text-[14px] font-medium leading-5">{s.hook}</div>
                  <div className="mt-1 truncate text-12 text-muted">@{s.handle}</div>
                  <div className="tnum text-12 text-muted">{k(s.views)} views · {s.over}× usual</div>
                </div>
              </Link>
            ))}
          </div>
        </aside>
      </main>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BookmarkSimple, CaretDown, CaretUp, ChatCircle, Check, Heart, PaperPlaneTilt, Rows, SquaresFour, X as XIcon } from "@phosphor-icons/react";
import { k, type FVideo } from "../../components/shell";
import { Steps } from "./Reading";
import { authorizeUrl, creatorOf as creator, DATA, kindName, TOTAL, u, useLive } from "./live";
import { SpaceGate, SpaceStatus, useSite } from "./Status";
import { ALL, FEED, Brand, Crumbs, Header, KINDS, MutedPill, Phone, PlatformIcon, Reel, ReelsOverlay, isPlayer, q, reasons, still } from "./ui";

const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const word = (x: number) => WORDS[x] ?? String(x);
const APP_NAME: Record<string, string> = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", x: "X" };
/** Which apps this space was searched on, in words. */
const searchedOn = () => { const a = Object.entries(DATA.apps ?? {}).filter(([, x]) => x.status === "searched").map(([id]) => APP_NAME[id]); return a.length ? a.join(", ").replace(/, ([^,]*)$/, " and $1") : "Instagram, TikTok and YouTube"; };

/** After the read: where the person's space stands, or (when found) its numbers and the video to copy first. */
export function FirstLook() {
  const L = useLive();
  if (still() || (L.space.status === "ready" && DATA.videos.length > 0)) return <FirstLookReady />;
  return (
    <div className="min-h-screen bg-ground">
      <div className="flex h-16 items-center border-b border-line bg-white px-8">
        <Brand />
        <div className="absolute left-1/2 -translate-x-1/2"><Steps at={2} /></div>
      </div>
      <main className="mx-auto grid max-w-[1240px] grid-cols-[330px_minmax(0,1fr)] items-start gap-16 px-10 py-10">
        <Learned host={L.me?.site} />
        <div>
          <div className="label mb-3 text-faint">Step 3 of 3 · Your feed</div>
          {L.space.status === "ready" && DATA.videos.length === 0 ? <NoneYet /> : <SpaceStatus />}
        </div>
      </main>
      <Connected />
    </div>
  );
}

/** What Petri learned on the person's site, from its own read. */
function Learned({ host }: { host?: string | null }) {
  const site = useSite(host);
  if (!site) return <div className="h-[420px] rounded-[20px] border border-dashed border-line" />;
  const home = site.pages.find((p) => p.status === "read");
  const L = site.learned ?? {};
  return (
    <div className="overflow-hidden rounded-[20px] border border-line bg-white">
      {home?.screenshot && <img src={home.screenshot} alt="" className="aspect-[16/10] w-full border-b border-line object-cover object-top" />}
      <div className="flex flex-col gap-3 p-4 text-13 leading-[19px]">
        <div className="label text-faint">What Petri learned on {site.host}</div>
        {L.offer && <div className="text-[14px] font-medium leading-5 text-ink">{L.offer}</div>}
        {!!L.audience?.length && <div><span className="text-muted">For </span>{L.audience.join(", ")}</div>}
        {!!L.keywords?.length && <div className="flex flex-wrap gap-1.5">{L.keywords.map((w) => <span key={w} className="rounded-full bg-ground2 px-2 py-0.5 text-12">{w}</span>)}</div>}
        {!!L.rivals?.length && <div><span className="text-muted">Compared with </span>{L.rivals.join(", ")}</div>}
      </div>
    </div>
  );
}

/** The search ran and nothing passed the rule: say so, with what was set aside. */
function NoneYet() {
  const S = DATA.space;
  return (
    <div className="max-w-[640px]">
      <h2 className="text-[28px] font-semibold leading-[34px] tracking-[-0.02em]">No video passed {S.over ?? 5}× yet</h2>
      <p className="mt-2 text-[15px] leading-[23px] text-muted">Petri checked {S.checked} videos from {S.creators ?? 0} creators on {searchedOn()}. None of the ones about your space got {S.over ?? 5}× their creator's usual views in the last {S.window} days.</p>
      {!!S.filtered.length && (
        <div className="mt-4 rounded-[14px] border border-line bg-white p-4 text-13">
          <div className="font-medium">Set aside as not about your space</div>
          {S.filtered.slice(0, 6).map((f) => <div key={f.handle + f.views} className="mt-1.5 text-muted">@{f.handle} · {k(f.views)} · {f.why}</div>)}
        </div>
      )}
      <div className="mt-5"><SpaceStatus /></div>
    </div>
  );
}

function FirstLookReady() {
  const v = FEED[0];
  const kinds = KINDS;
  const sum = kinds.reduce((a, x) => a + x.views, 0);
  const n = DATA.videos.length;
  const sells = DATA.videos.filter((x) => x.sells);
  const closeKind = [...kinds].sort((a, b) => sells.filter((x) => x.format === b.id).length - sells.filter((x) => x.format === a.id).length)[0];
  const close = (sells.length ? FEED.filter((x) => x.sells) : FEED).slice(0, 3);
  const tones = ["#D6D3CA", "#BDB6A5", "#8F8B80", "#E4E0D6", "#A9A396"];
  const S = DATA.space;
  return (
    <div className="min-h-screen bg-ground">
      <div className="flex h-16 items-center border-b border-line bg-white px-8">
        <Brand />
        <div className="absolute left-1/2 -translate-x-1/2"><Steps at={2} /></div>
      </div>
      <main className="mx-auto grid max-w-[1240px] grid-cols-[330px_minmax(0,1fr)] items-center gap-16 px-10 py-8">
        <div className="flex flex-col items-center">
          <Phone w={316}>
            <Reel v={v} />
            <ReelsOverlay v={v} scale={316 / 360} />
            <MutedPill className="absolute right-[12px] top-[15.5%] z-10" />
          </Phone>
          <div className="mt-4 text-center text-13 text-muted">The one to copy first: <span className="font-medium text-ink">{v.over}× their usual</span></div>
        </div>
        <div>
          <div className="label text-faint">Step 3 of 3 · Your feed</div>
          <h1 className="mt-3 text-[40px] font-semibold leading-[46px] tracking-[-0.035em]" style={{ textWrap: "balance" as never }}>{`${n} ${n === 1 ? "video" : "videos"} went viral in your space.`}{sells.length ? ` ${word(sells.length)} ${sells.length === 1 ? "is" : "are"} about what you sell.` : ""}</h1>
          <p className="mt-3 max-w-[640px] text-[16px] leading-[25px] text-muted">
            {`In the last ${S.window} days, ${n} videos on ${searchedOn()} got at least ${S.over ?? 5}× their creator’s usual views, ${k(TOTAL())} between them. Petri checked ${S.checked} videos from ${S.creators ?? "their"} creators to find them.`}{kinds[0] ? ` Most are “${kinds[0].name}”.` : ""}
          </p>
          <div className="mt-6 max-w-[640px]">
            <div className="flex h-3 overflow-hidden rounded-full">
              {kinds.map((x, i) => <span key={x.id} style={{ width: `${(x.views / sum) * 100}%`, background: x.id === closeKind?.id && sells.length ? "#447D5D" : tones[i % tones.length], marginRight: 2 }} />)}
            </div>
            <div className="mt-2.5 grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.max(kinds.length, 1)}, minmax(0, 1fr))` }}>
              {kinds.map((x) => (
                <div key={x.id} className={`text-12 leading-[17px] ${x.id === closeKind?.id && sells.length ? "text-ink" : "text-muted"}`}>
                  <div className={x.id === closeKind?.id && sells.length ? "font-semibold" : ""}>{x.name}</div>
                  <div className="tnum">{x.n} videos · {k(x.views)}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-6 flex gap-3">
            {close.map((r) => (
              <Link key={r.id} to={u(`/viral?id=${r.id}`)} className="flex w-[200px] items-center gap-2.5 rounded-[12px] border border-line bg-white p-2">
                <img src={r.poster} alt="" className="h-[60px] w-[34px] rounded-[6px] object-cover" />
                <div className="min-w-0">
                  <div className="truncate text-13 font-medium">{r.hook}</div>
                  <div className="tnum text-12 text-muted">{k(r.views)} · {r.over}×</div>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-7 flex max-w-[640px] items-center gap-4 rounded-[20px] border border-line bg-white p-5" style={{ boxShadow: "0 24px 60px -36px rgba(11,12,10,.4)" }}>
            <div className="min-w-0 flex-1">
              <div className="text-[17px] font-semibold">{`See all ${n}, why each worked and who made them`}</div>
              <div className="mt-1 text-[14px] leading-[21px] text-muted">Then ask a creator for one, or make your own version with your apps.</div>
            </div>
            <Link to={u(`/viral?id=${v.id}`)} className="flex h-12 shrink-0 items-center gap-2 rounded-[12px] bg-green px-5 text-[15px] font-medium text-white">Open the feed <ArrowRight size={14} weight="bold" /></Link>
          </div>
        </div>
      </main>
      <Connected />
    </div>
  );
}

function Rail({ kind, setKind }: { kind: string | null; setKind: (k: string | null) => void }) {
  return (
    <aside className="flex w-[248px] shrink-0 flex-col gap-1">
      <div className="label mb-2 px-3 text-faint">Kinds of video</div>
      {[{ id: null, name: "Everything", n: DATA.videos.length, views: TOTAL() }, ...KINDS].map((x) => (
        <button key={String(x.id)} type="button" onClick={() => setKind(x.id)} className={`rounded-[10px] px-3 py-2 text-left ${kind === x.id ? "bg-white shadow-[0_0_0_1px_#E6E4DE]" : "hover:bg-white/60"}`}>
          <div className="text-[14px] font-medium leading-5">{x.name}</div>
          <div className="tnum text-12 text-muted">{x.n} videos · {k(x.views)} views</div>
        </button>
      ))}
      <div className="my-3 h-px bg-line" />
      <div className="flex items-center justify-between rounded-[10px] border border-line bg-white px-3 py-2 text-13">{`Last ${DATA.space.window} days`} <CaretDown size={12} className="text-muted" /></div>
      <div className="mt-2 flex gap-1.5 px-1">
        {["instagram", "tiktok", "youtube", "x"].map((p) => (
          <span key={p} title={DATA.apps?.[p]?.status === "searched" ? `Searched ${APP_NAME[p]}` : `${APP_NAME[p]} was not searched`} className={`flex h-8 w-8 items-center justify-center rounded-[8px] border border-line bg-white ${!DATA.apps || DATA.apps[p]?.status === "searched" ? "" : "opacity-35"}`}><PlatformIcon p={p} size={15} /></span>
        ))}
      </div>
      <p className="mt-3 px-1 text-12 leading-[18px] text-muted">{`A video is here when it got at least ${DATA.space.over ?? 5}× its creator’s usual views.`}{DATA.builtAt ? ` Checked ${new Date(DATA.builtAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.` : ""}</p>
    </aside>
  );
}

function ViewToggle({ grid }: { grid: boolean }) {
  return (
    <div className="flex rounded-[10px] border border-line bg-white p-0.5 text-13">
      <Link to={u("/viral")} className={`flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 ${!grid ? "bg-ground2 font-medium text-ink" : "text-muted"}`}><Rows size={14} /> Feed</Link>
      <Link to={u("/viral/grid")} className={`flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 ${grid ? "bg-ground2 font-medium text-ink" : "text-muted"}`}><SquaresFour size={14} /> Ranked</Link>
    </div>
  );
}

function WhyPanel({ v }: { v: FVideo }) {
  const c = creator(v.handle);
  const sameAll = DATA.videos.filter((x) => x.format === v.format && x.id !== v.id);
  const same = sameAll.slice(0, 4);
  return (
    <div key={v.id} className="petri-rise flex h-full flex-col overflow-hidden rounded-[20px] border border-line bg-white">
      <div className="flex items-center gap-3 border-b border-line p-4">
        <img src={c.pic || v.avatar || v.poster} alt="" className="h-11 w-11 rounded-full object-cover" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-semibold">{c.name || v.name || v.handle}</div>
          <div className="tnum flex items-center gap-1.5 truncate text-12 text-muted"><PlatformIcon p={v.platform} size={11} />@{v.handle}{c.followers ? ` · ${k(c.followers)} followers` : ""}</div>
        </div>
        <Link to={u(`/creators?draft=${v.handle}`)} className="shrink-0 rounded-[9px] border border-line px-2.5 py-1.5 text-12 font-medium">Ask for one</Link>
      </div>
      {(v.url || c.url) && (
        <div className="flex items-center gap-4 border-b border-line px-4 py-2.5 text-13">
          {v.url && <a href={v.url} target="_blank" rel="noreferrer" className="font-medium underline decoration-line underline-offset-4">Open on {PLATFORM_NAME[v.platform] ?? "the app"} ↗</a>}
          {c.url && <a href={c.url} target="_blank" rel="noreferrer" className="text-muted underline decoration-line underline-offset-4">Their profile ↗</a>}
        </div>
      )}
      <div className="flex-1 overflow-auto p-5">
        <div className="flex items-end gap-2.5">
          <span className="tnum text-[46px] font-semibold leading-[44px] tracking-[-0.04em] text-green">{v.over}×</span>
          <span className="pb-0.5 text-13 leading-[17px] text-muted">their usual<br />views</span>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 border-y border-line py-2.5">
          {[[k(v.views), "views"], [v.usual ? k(v.usual) : "New", "usual"], [k(Number((v as unknown as { perDay: number }).perDay) || 0), "a day now"], [date(v.posted), "posted"]].map(([a, b]) => (
            <div key={b}>
              <div className="tnum text-[15px] font-semibold">{a}</div>
              <div className="text-[11.5px] text-muted">{b}</div>
            </div>
          ))}
        </div>
        <div className="label mt-4 text-faint">Why it went viral</div>
        <div className="mt-3 flex flex-col gap-3">
          {reasons(v).map((r, j) => (
            <div key={j} className="flex gap-3">
              <span className="tnum mt-[1px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ground2 text-[11px] font-semibold">{j + 1}</span>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold leading-5">{r.title}</div>
                <div className="mt-0.5 text-13 leading-[19px] text-muted">{r.body}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-[12px] bg-ground p-3">
          <div className="text-12 text-muted">Kind of video</div>
          <div className="text-[14px] font-medium">{kindName(v.format)}</div>
          <div className="mt-2 flex gap-2">
            {same.map((s) => (
              <Link key={s.id} to={u(`/viral?id=${s.id}`)} className="relative h-[72px] w-[40px] overflow-hidden rounded-[7px] bg-ink">
                <img src={s.poster} alt="" className="h-full w-full object-cover" />
                <span className="tnum absolute inset-x-0 bottom-0 bg-black/55 text-center text-[10px] font-semibold text-white">{k(s.views)}</span>
              </Link>
            ))}
            <span className="self-center pl-1 text-12 leading-4 text-muted">{sameAll.length} more like this</span>
          </div>
        </div>
      </div>
      <div className="flex gap-2 border-t border-line p-4">
        <Link to={u(`/watch?id=${v.id}`)} className="flex h-11 flex-1 items-center justify-center rounded-[11px] border border-line text-[14px] font-medium">Second by second</Link>
        <Link to={u(`/make?id=${v.id}`)} className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[11px] bg-green text-[14px] font-medium text-white">Make our version <ArrowRight size={13} weight="bold" /></Link>
      </div>
    </div>
  );
}

function Connected() {
  const [on, setOn] = useState(!!(q().get("one_connect") || q().get("one_connect_error") || q().get("one_error")));
  if (!on) return null;
  const ok = !!q().get("one_connect");
  return (
    <div className="fixed bottom-6 left-1/2 z-[400] flex -translate-x-1/2 items-center gap-3 rounded-full bg-ink py-2.5 pl-3 pr-4 text-[14px] text-white" style={{ boxShadow: "0 20px 50px -12px rgba(0,0,0,.5)" }}>
      <span className={`flex h-6 w-6 items-center justify-center rounded-full ${ok ? "bg-green" : "bg-[#B07A52]"}`}>{ok ? <Check size={12} weight="bold" /> : "!"}</span>
      {ok ? "Your apps are connected." : "Connecting didn’t finish. Nothing was changed."}
      {!ok && <a href={authorizeUrl()} className="font-medium underline underline-offset-4">Try again</a>}
      <button type="button" onClick={() => setOn(false)} className="ml-1 text-white/60"><XIcon size={14} /></button>
    </div>
  );
}

/** One reel at a time, like the apps: the reel in the middle, why it worked on the right. */
export function Feed() {
  return <SpaceGate sec="viral">{() => <FeedLive />}</SpaceGate>;
}
function FeedLive() {
  const [kind, setKind] = useState<string | null>(q().get("kind"));
  const list = kind ? FEED.filter((v) => v.format === kind) : FEED;
  const start = Math.max(0, list.findIndex((v) => v.id === (q().get("id") ?? (still() ? "Dg8vemVyLvN" : list[0]?.id))));
  const [i, setI] = useState(start);
  const pickKind = (x: string | null) => { setKind(x); setI(0); };
  const v = list[Math.min(i, list.length - 1)];
  const x = v as unknown as { likes: number; comments: number; shares: number };
  const [muted, setMuted] = useState(true);
  const go = (d: number) => setI((j) => (j + d + list.length) % list.length);
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === "ArrowDown") go(1); if (e.key === "ArrowUp") go(-1); };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });
  const H = 742;
  const Wv = Math.round((H * 9) / 16);
  return (
    <div className="min-h-screen bg-ground">
      <Header sec="viral" />
      <div className="mx-auto flex max-w-[1400px] gap-8 px-8 pt-5">
        <div>
          <Crumbs items={[["What’s viral", u("/first-look")], ["Feed"]]} />
          <div className="mt-5"><Rail kind={kind} setKind={pickKind} /></div>
        </div>
        <div className="flex flex-1 justify-center gap-4">
          <div className="relative overflow-hidden rounded-[18px] bg-black" style={{ width: Wv, height: H }}>
            <Reel key={v.id} v={v} muted={muted} interactive={isPlayer(v)} />
            {!isPlayer(v) && (
              <>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[40%]" style={{ background: "linear-gradient(to top, rgba(0,0,0,.75), rgba(0,0,0,0))" }} />
                <div className="absolute bottom-5 left-5 right-5 text-white">
                  <div className="flex items-center gap-2 text-[14px] font-semibold"><PlatformIcon p={v.platform} size={14} white /> @{v.handle}</div>
                  <div className="mt-1.5 line-clamp-2 text-[14px] leading-5">{v.hook}</div>
                </div>
                <MutedPill className="absolute left-4 top-4" muted={muted} onClick={() => setMuted((m) => !m)} />
                <span className="tnum absolute right-4 top-4 rounded-full bg-white px-2.5 py-1 text-13 font-semibold text-ink">{v.over}× usual</span>
              </>
            )}
          </div>
          <div className="flex flex-col justify-end gap-4 pb-2">
            <img src={creator(v.handle).pic || v.avatar || v.poster} alt="" className="h-12 w-12 rounded-full object-cover ring-2 ring-white" />
            {[[Heart, x.likes], [ChatCircle, x.comments], [PaperPlaneTilt, x.shares], [BookmarkSimple, null]].map(([Ic, c], j) => {
              const I = Ic as typeof Heart;
              return (
                <span key={j} className="flex flex-col items-center gap-1">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-[0_0_0_1px_#E6E4DE]"><I size={21} /></span>
                  <span className="tnum text-12 font-medium text-ink">{c == null ? "Save" : k(Number(c) || 0)}</span>
                </span>
              );
            })}
          </div>
          <div className="flex flex-col justify-center gap-2 pl-2">
            <button type="button" onClick={() => go(-1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white"><CaretUp size={16} weight="bold" /></button>
            <span className="tnum text-center text-12 text-muted">{Math.min(i, list.length - 1) + 1}/{list.length}</span>
            <button type="button" onClick={() => go(1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white"><CaretDown size={16} weight="bold" /></button>
          </div>
        </div>
        <div className="flex w-[400px] shrink-0 flex-col gap-3">
          <div className="flex justify-end"><ViewToggle grid={false} /></div>
          <div style={{ height: H - 46 }}><WhyPanel v={v} /></div>
        </div>
      </div>
      <Connected />
    </div>
  );
}

const PLATFORM_NAME: Record<string, string> = { youtube: "YouTube", instagram: "Instagram", tiktok: "TikTok", x: "X" };

/** Every breakout, ranked by how far past its creator's usual it went. */
export function Grid() {
  return <SpaceGate sec="viral">{() => <GridLive />}</SpaceGate>;
}
function GridLive() {
  const nav = useNavigate();
  const [kind, setKind] = useState<string | null>(q().get("kind"));
  const [hover, setHover] = useState<string | null>(null);
  const list = kind ? ALL.filter((v) => v.format === kind) : ALL;
  return (
    <div className="min-h-screen bg-ground pb-12">
      <Header sec="viral" />
      <div className="mx-auto flex max-w-[1400px] gap-8 px-8 pt-5">
        <div>
          <Crumbs items={[["What’s viral", u("/first-look")], ["Ranked"]]} />
          <div className="mt-5"><Rail kind={kind} setKind={setKind} /></div>
        </div>
        <div className="flex-1">
          <div className="flex items-end justify-between">
            <div>
              <h1 className="text-[28px] font-semibold leading-[34px] tracking-[-0.02em]">{`${list.length} breakouts, ranked by how far past usual`}</h1>
              <div className="mt-1 text-[14px] text-muted">{`Last ${DATA.space.window} days · ${searchedOn()}`}</div>
            </div>
            <ViewToggle grid />
          </div>
          <div className="mt-5 grid grid-cols-5 gap-4">
            {list.map((v, j) => (
              <button key={v.id} type="button" onClick={() => nav(u(`/viral?id=${v.id}`))} onMouseEnter={() => setHover(v.id)} onMouseLeave={() => setHover(null)} className="text-left">
                <div className="relative overflow-hidden rounded-[14px] bg-ink" style={{ aspectRatio: "9 / 16" }}>
                  {hover === v.id && !still() ? <Reel v={v} /> : <img src={v.poster} alt="" className="h-full w-full object-cover" />}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2" style={{ background: "linear-gradient(to top, rgba(0,0,0,.7), rgba(0,0,0,0))" }} />
                  <span className="tnum absolute left-2.5 top-2 text-[30px] font-semibold leading-9 tracking-[-0.03em] text-white" style={{ textShadow: "0 2px 12px rgba(0,0,0,.5)" }}>{j + 1}</span>
                  <span className="tnum absolute right-2 top-2.5 rounded-full bg-white px-2 py-0.5 text-12 font-semibold text-ink">{v.over}×</span>
                  <span className="tnum absolute bottom-2.5 left-2.5 flex items-center gap-1.5 text-13 font-semibold text-white"><PlatformIcon p={v.platform} size={13} white /> {k(v.views)}</span>
                </div>
                <div className="mt-2 line-clamp-2 text-13 font-medium leading-[18px]">{v.hook}</div>
                <div className="mt-0.5 truncate text-12 text-muted">@{v.handle} · {Math.round(v.days)}d</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

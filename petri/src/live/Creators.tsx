// Creators: everyone Petri measured, against their own last 30 posts. Asking one for a video ends in
// a draft in the person's own Gmail; Petri never sends.
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowSquareOut, CircleNotch, EnvelopeSimple, X as XIcon } from "@phosphor-icons/react";
import { Avatar, Btn, Chip, Cover, Empty, Flag, Header, Label, Main, PageHead, Select } from "./shell";
import { PlatformTabs, followerRange, findsIn, hasPeopleFinds, inRange, steadyLine } from "./Viral";
import { COUNTRY, PLATFORM, api, k, mult, n, pct, useLive, useSpace, loadSpace, type Creator, type Space } from "./store";

const COLS = "grid-cols-[minmax(215px,1.15fr)_76px_80px_minmax(165px,1.5fr)_72px_60px_70px_172px]";
const SIZES: [string, [number, number | null]][] = [["Any size", [0, null]], ["Under 10K", [0, 10_000]], ["1K to 100K", [1_000, 100_000]], ["10K to 1M", [10_000, 1_000_000]], ["100K and up", [100_000, null]]];

function Ask({ c, d, close }: { c: Creator; d: Space; close: () => void }) {
  const host = d.host;
  const v = d.videos.find((x) => x.id === c.best);
  const [email, setEmail] = useState(c.email ?? "");
  const [note, setNote] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const enc = encodeURIComponent(c.key);
  const run = async (what: string, fn: () => Promise<void>) => { setBusy(what); setMsg(null); try { await fn(); } catch (e) { setMsg((e as Error).message); } setBusy(null); };
  return (
    <>
    <button type="button" aria-label="Close" onClick={close} className="fixed inset-0 z-30 bg-ink/20 backdrop-blur-[1px]" />
    <div className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[460px] flex-col border-l border-line bg-white shadow-[0_0_60px_-20px_rgba(0,0,0,.3)]">
      <div className="flex items-center justify-between border-b border-line px-6 py-4"><span className="text-[15px] font-semibold">Ask {c.name} for a video</span><button type="button" onClick={close} aria-label="Close"><XIcon size={16} /></button></div>
      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
        <div className="flex items-center gap-3">
          <Avatar src={c.pic ?? ""} size={44} />
          <div className="flex-1"><div className="text-[16px] font-semibold">{c.name}</div><div className="text-[13px] text-muted">{k(c.followers)} followers · usual {n(c.usual)} views · {PLATFORM[c.platform]}</div></div>
          {c.profile && <Btn kind="secondary" size="sm" href={c.profile}>Profile <ArrowSquareOut size={12} /></Btn>}
        </div>
        {v && <Link to={`/viral?id=${v.id}`} className="flex items-center gap-3 rounded-panel bg-ground p-3"><Cover v={v} className="h-[60px] w-[34px] rounded-[5px]" /><div className="min-w-0 text-[13px]"><div className="line-clamp-2 font-medium">{v.title}</div><div className="text-muted">{n(v.views)} views · {mult(v.over)} their usual</div></div></Link>}
        <div>
          <Label>Their email</Label>
          <div className="mt-2 flex gap-2">
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@their-site.com" className="h-10 flex-1 rounded-control border border-line px-3 text-[14px] outline-none focus:border-ink" />
            <Btn kind="secondary" disabled={!!busy} onClick={() => run("email", async () => { const r = await api<{ email: string | null; note?: string }>(`/api/creators/${enc}/email?host=${host}`, { method: "POST" }); if (r.email) setEmail(r.email); else setMsg(r.note ?? "No email found."); })}>{busy === "email" ? <CircleNotch size={13} className="animate-spin" /> : null}Find with Hunter</Btn>
          </div>
          <div className="mt-1.5 text-[12px] text-muted">{c.email ? "From their bio." : c.url ? `Hunter looks up the site in their bio. One search on your Hunter account.` : "Their bio has no website, so Hunter has nothing to look up. Their profile may list a business email."}</div>
        </div>
        <div>
          <div className="flex items-center justify-between"><Label>The email</Label>{note === null && <Btn size="sm" kind="ink" disabled={!!busy} onClick={() => run("note", async () => { const r = await api<{ subject: string; body: string }>(`/api/creators/${enc}/note?host=${host}`, { method: "POST" }); setSubject(r.subject); setBody(r.body); setNote("ok"); })}>{busy === "note" ? "Writing…" : "Write it with Claude"}</Btn>}</div>
          {note !== null && (
            <div className="mt-2 space-y-2">
              <input value={subject} onChange={(e) => setSubject(e.target.value)} className="h-10 w-full rounded-control border border-line px-3 text-[14px] font-medium outline-none focus:border-ink" />
              <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} className="w-full rounded-control border border-line p-3 text-[14px] leading-relaxed outline-none focus:border-ink" />
            </div>
          )}
        </div>
        {msg && <div className="rounded-panel bg-amberbg px-3 py-2.5 text-[13px] text-amber">{msg}</div>}
        {saved && <div className="rounded-panel bg-agar px-3 py-2.5 text-[13px] text-greenink">Saved to your Gmail drafts. Open Gmail to read it again and send it.</div>}
      </div>
      <div className="border-t border-line px-6 py-4">
        <Btn className="w-full" size="lg" disabled={!email || !subject || !body || !!busy || saved} onClick={() => run("draft", async () => { await api(`/api/creators/${enc}/draft?host=${host}`, { body: { to: email, subject, body } }); setSaved(true); loadSpace(host); })}><EnvelopeSimple size={16} /> {saved ? "Saved in Gmail" : "Save as a Gmail draft"}</Btn>
        <div className="mt-2 text-center text-[12px] text-muted">Petri never sends. You send it from Gmail.</div>
      </div>
    </div>
    </>
  );
}

// Finds lists (steady, rising, check first) show every creator in them, whatever their size: the plan's
// follower range is where to look for creators to hire, not a reason to hide what the search found.
const FIND_LISTS = new Set(["steady", "rising", "check"]);
const ANY: [number, number | null] = [0, null];

export default function Creators() {
  const L = useLive();
  const s = useSpace(L.me?.site);
  const nav = useNavigate();
  const qs = new URLSearchParams(location.search);
  const [status, setStatus] = useState(qs.get("status") ?? "all");
  const [size, setSize] = useState<[number, number | null] | null>(null);
  const [region, setRegion] = useState("any");
  const [withEmail, setWithEmail] = useState(false);
  const app = qs.get("app");
  const q = (qs.get("q") ?? "").toLowerCase();
  const open = qs.get("key");
  const focus = qs.get("focus");
  const d = s.data;
  const F = useMemo(() => findsIn(d), [d]);
  const sets = useMemo(() => ({ steady: new Set(F?.steady.map((x) => x.key) ?? []), rising: new Set(F?.rising.map((x) => x.key) ?? []) }), [F]);
  const inStatus = (c: Creator, st: string) => st === "all" || (st === "steady" ? sets.steady.has(c.key) : st === "rising" ? sets.rising.has(c.key) : c.status === st);
  const rangeFor = (st: string): [number, number | null] => size ?? (FIND_LISTS.has(st) ? ANY : d?.plan.followers ?? ANY);
  // every filter but the status and the size
  const pool = useMemo(() => {
    if (!d) return [];
    return Object.values(d.creators)
      .filter((c) => !app || c.platform === app)
      .filter((c) => region === "any" || (region === "none" ? !c.country : c.country === region))
      .filter((c) => !withEmail || c.email)
      .filter((c) => !q || `${c.name} ${c.handle} ${d.videos.find((v) => v.id === c.best)?.title ?? ""}`.toLowerCase().includes(q))
      .sort((a, b) => (["breakout", "check", "normal"].indexOf(a.status) - ["breakout", "check", "normal"].indexOf(b.status)) || b.over - a.over);
  }, [d, region, withEmail, app, q]);
  const base = pool.filter((c) => inRange(c.followers, rangeFor(status)));
  const steadyOf = (key: string) => F?.steady.find((x) => x.key === key);
  const risingOf = (key: string) => F?.rising.find((x) => x.key === key);
  const rows = base.filter((c) => inStatus(c, status)).sort((a, b) => status === "steady" ? (steadyOf(b.key)?.share ?? 0) - (steadyOf(a.key)?.share ?? 0) || b.usual - a.usual : status === "rising" ? (risingOf(b.key)?.newest ?? 0) - (risingOf(a.key)?.newest ?? 0) : 0);
  useEffect(() => { setStatus(qs.get("status") ?? "all"); }, [location.search]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (focus) setTimeout(() => document.getElementById(`c-${focus}`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 300); }, [focus, d]);

  if (!d) return <div className="min-h-screen bg-ground"><Header sec="creators" /><Empty title={s.status === "loading" ? "Loading" : "No creators yet"} sub={s.status === "loading" ? undefined : "Creators appear after your first search."} action={s.status !== "loading" && <Btn to="/setup">Set up the search</Btn>} /></div>;
  const all = Object.values(d.creators);
  const count = (st: string) => pool.filter((c) => inRange(c.followers, rangeFor(st)) && inStatus(c, st)).length;
  const hidden = all.filter((c) => c.status === "breakout" && (!app || c.platform === app) && !base.includes(c));
  const regions = [...new Set(all.map((c) => c.country).filter(Boolean))] as string[];
  const range = rangeFor(status);
  const reasonOf = (c: Creator) => F?.check.find((x) => x.id === c.best)?.reason ?? c.flag;
  const chips: [string, string][] = [["all", "All"], ["breakout", "Breakouts"], ...(hasPeopleFinds(d) ? [["steady", "Steady"], ["rising", "Rising"]] as [string, string][] : []), ["check", "Big, but check first"], ["normal", "Normal for them"]];
  const pick = (st: string) => { const p = new URLSearchParams(location.search); if (st === "all") p.delete("status"); else p.set("status", st); p.delete("focus"); nav(`/creators${p.toString() ? `?${p}` : ""}`, { replace: true }); setStatus(st); };
  const SUB: Record<string, string> = {
    steady: "Their usual is 1K views or more, and at least 8 of every 10 recent posts reach half of it. Every one is listed, whatever their size.",
    rising: "The middle of their newest 10 posts is 1.5× or more the middle of the 10 before. Every one is listed, whatever their size.",
    check: "Far above their usual, but something looks off. Every one is listed with the reason, whatever their size.",
  };
  const sizeAt = SIZES.findIndex(([, r]) => r[0] === range[0] && r[1] === range[1]);
  const openC = open ? d.creators[open] : null;
  const setOpen = (key: string | null) => { const p = new URLSearchParams(location.search); if (key) p.set("key", key); else p.delete("key"); nav(`/creators?${p.toString()}`, { replace: true }); };

  return (
    <div className="min-h-screen bg-ground text-ink">
      <Header sec="creators" />
      <Main>
        <PageHead title="Creators" sub={<>{SUB[status] ?? "Everyone Petri measured, each against their own last 30 posts."}{q && <> Matching “{q}”. <Link to="/creators" className="text-ink underline underline-offset-2">Clear</Link></>}</>} right={<PlatformTabs d={d} base={status === "all" ? "/creators" : `/creators?status=${status}`} />} />
        <div className="mt-7 flex flex-wrap items-center gap-x-2.5 gap-y-3">
          {chips.map(([id, l]) => <Chip key={id} on={status === id} count={count(id)} onClick={() => pick(id)}>{l}</Chip>)}
          <span className="mx-1.5 hidden h-6 w-px bg-strong sm:block" />
          <Select label="Followers" value={String(sizeAt)} onChange={(x) => setSize(SIZES[+x]?.[1] ?? null)} options={[...SIZES.map(([l], i) => [String(i), l] as [string, string]), ...(sizeAt < 0 ? [["-1", followerRange(range)] as [string, string]] : [])]} />
          <Select label="Region" value={region} onChange={setRegion} options={[["any", "Any region"], ...regions.map((r) => [r, COUNTRY[r] ?? r] as [string, string]), ["none", "Region not listed"]]} />
          <Chip on={withEmail} dashed={!withEmail} onClick={() => setWithEmail(!withEmail)}>Email in bio</Chip>
          <span className="ml-auto whitespace-nowrap text-13 text-muted">Sorted by <b className="font-medium text-ink">× their usual</b></span>
        </div>

        {hidden.length > 0 && !FIND_LISTS.has(status) && (
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-panel border border-line bg-white px-4 py-3 text-[14px]">
            <span className="h-2 w-2 shrink-0 rounded-full bg-green" />
            <span className="text-muted">{hidden.length === 1 ? `${hidden[0].name}'s breakout is` : `${hidden.length} breakouts are`} outside these filters{hidden.length === 1 && hidden[0].followers !== null ? `, at ${k(hidden[0].followers)} followers` : ""}.</span>
            <button type="button" onClick={() => { setSize([0, null]); setRegion("any"); setWithEmail(false); }} className="font-medium underline underline-offset-2">Show every size</button>
          </div>
        )}
        {rows.length ? (
          <div className="mt-5 overflow-x-auto rounded-surface border border-line bg-white">
            <div className="min-w-[940px]">
              <div className={`grid ${COLS} items-center gap-4 border-b border-line px-5 py-3`}>
                {["Creator", "Followers", "Their usual", "Their on-topic video", "× usual", "Liked", "Posts 30d", ""].map((h, i) => <Label key={i} className={`whitespace-nowrap ${[1, 2, 4, 5, 6].includes(i) ? "text-right" : ""}`}>{h}</Label>)}
              </div>
              {rows.map((c) => {
                const v = d.videos.find((x) => x.id === c.best);
                const low = c.lr !== null && c.lr < d.rule.liked;
                const st = steadyOf(c.key), ri = risingOf(c.key);
                return (
                  <div key={c.key} id={`c-${c.key}`} className={`grid ${COLS} items-center gap-4 border-b border-line px-5 py-3.5 transition-colors last:border-0 ${focus === c.key ? "bg-agar" : "hover:bg-ground/60"}`}>
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar src={c.pic ?? ""} size={34} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 truncate text-[14px] font-medium">{c.name}</div>
                        <div className="flex flex-wrap items-center gap-x-1 text-[12px] text-muted">
                          {c.profile ? <a href={c.profile} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-ink">{PLATFORM[c.platform]} <ArrowSquareOut size={10} /></a> : PLATFORM[c.platform]}
                          <span className="text-faint">·</span><span className={c.country ? "" : "text-faint"}>{c.country ? COUNTRY[c.country] ?? c.country : "Region not listed"}</span>
                        </div>
                        {(status === "steady" && st) || (status === "rising" && ri) ? <div className="mt-0.5 truncate whitespace-nowrap text-[12px] font-medium text-ink">{status === "steady" && st ? steadyLine(st).replace(" posts near ", " near ") : ri ? `${k(ri.before)} to ${k(ri.newest)} a post` : ""}</div> : null}
                      </div>
                    </div>
                    <div className="tnum text-right text-[14px]">{k(c.followers)}</div>
                    <div className="tnum text-right text-[14px] text-muted">{k(c.usual)}</div>
                    {v ? <Link to={`/viral?id=${v.id}`} className="group flex min-w-0 items-center gap-3"><Cover v={v} className="h-[44px] w-[25px] shrink-0 rounded-[4px]" /><div className="min-w-0"><div className="truncate text-[13px] group-hover:underline group-hover:underline-offset-2">{v.title}</div><div className="tnum text-[12px] text-muted">{n(v.views)} views</div></div></Link> : <div className="text-[13px] text-faint">Nothing on topic broke out</div>}
                    <div className={`tnum text-right text-[15px] ${c.status === "breakout" ? "font-semibold text-green" : c.status === "check" ? "font-semibold" : "text-muted"}`}>{mult(c.over)}</div>
                    <div className={`tnum text-right text-[13px] ${low ? "text-amber" : ""}`}>{pct(c.lr)}</div>
                    <div className="tnum text-right text-[13px]">{c.p30}</div>
                    <div className="flex justify-end">{c.status === "check" && status !== "steady" && status !== "rising" ? <Flag>{reasonOf(c)}</Flag> : <Btn size="sm" kind={c.status === "breakout" ? "primary" : "secondary"} onClick={() => setOpen(c.key)}>Ask for a video</Btn>}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : <Empty title={FIND_LISTS.has(status) && !count(status) ? "None in this search" : "Nobody matches these filters"} sub={FIND_LISTS.has(status) && !count(status) ? `${all.length} creators were measured; none of them fits this one.` : `${all.length} creators were measured. Try another follower range or region.`} />}
        <p className="mt-4 max-w-[820px] text-[13px] leading-relaxed text-muted">A breakout is {d.rule.over}× the creator's usual, with a usual of at least {d.rule.usual} views, at least {pct(d.rule.liked)} liked and at least one comment. "Big, but check first" got the views but failed one of those.</p>
      </Main>
      {openC && <Ask c={openC} d={d} close={() => setOpen(null)} />}
    </div>
  );
}

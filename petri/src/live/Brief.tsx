// Step 2: what Petri understood from the site, and what it will search for. Every line shows the
// page it came from, every line can be changed, and each change saves a moment later.
//
//   What you sell      the offer, its pages, and what the read found (features, prices per country)
//   Search topics      one card per topic: its phrases (YouTube, TikTok) and hashtags (Instagram);
//                      topics the person makes get phrases suggested by their Claude Code
//   Where you sell     any of the 195 countries, or a whole region; each shows the site's price
//   Who / leave out    who the videos are for, and what to drop before anything is paid for
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowClockwise, ArrowRight, PencilSimple, Plus, Sparkle, Star, X as XIcon } from "@phosphor-icons/react";
import { Empty, Steps, Toggle } from "./shell";
import { LOGO } from "../components/kit";
import { api, brief as briefCell, editBrief, loadMe, useBrief, useLive, type Brief as B, type Topic } from "./store";
import { AddChip, CountrySearch, Flag, WordChip, and, countryName, plural, shortPrice } from "./setup/kit";

type Read = { pages: number; at: number | null } | null;
type BriefIn = B & { read?: Read };

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "topic";
const tag = (s: string) => s.replace(/^#+/, "").replace(/\s+/g, "").toLowerCase();
const has = (xs: string[], x: string) => xs.some((y) => y.toLowerCase() === x.toLowerCase());

/** Topics from a brief an older server sent (phrase groups and one list of hashtags). */
function topicsOf(b: B): Topic[] {
  if (b.topics) return b.topics;
  const byName = new Map(b.features.map((f) => [f.name.toLowerCase(), f]));
  const out: Topic[] = b.phrases.filter((g) => g.items.length).map((g) => {
    const f = byName.get(g.feature.toLowerCase());
    return { id: slug(g.feature), name: g.feature || "Your product", from: f?.from ?? [], feature: f?.name ?? null, star: !!f?.star, yours: !f?.from.length, phrases: g.items, hashtags: [] };
  });
  b.hashtags.forEach((h, i) => out.length && out[i % out.length].hashtags.push(h));
  return out;
}

/** Change the brief now, save it a moment later. Older readers get the same words as phrase groups. */
function commit(fn: (x: B & { topics: Topic[] }) => void) {
  editBrief((x) => {
    const y = x as B & { topics: Topic[] };
    y.topics = topicsOf(x);
    fn(y);
    y.phrases = y.topics.filter((t) => t.phrases.length).map((t) => ({ feature: t.name, items: t.phrases }));
    y.hashtags = [...new Set(y.topics.flatMap((t) => t.hashtags))];
    return y;
  });
}
const onTopic = (id: string, fn: (t: Topic) => void) => commit((x) => { const t = x.topics.find((y) => y.id === id); if (t) fn(t); });

const ago = (ms: number | null) => {
  if (!ms) return null;
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
};

/** The pages a line came from, the most telling first. */
function pagesOf(paths: (string | null)[]) {
  const ps = [...new Set(paths.filter((p): p is string => !!p))];
  const count = new Map<string, number>();
  for (const p of paths) if (p) count.set(p, (count.get(p) ?? 0) + 1);
  return ps.sort((a, b) => (a === "/" ? 1 : 0) - (b === "/" ? 1 : 0) || count.get(b)! - count.get(a)!);
}
/** "From /compare and 5 more pages". */
function fromLine(paths: (string | null)[]) {
  const ps = pagesOf(paths);
  if (!ps.length) return null;
  return `From ${ps[0]}${ps.length > 1 ? ` and ${plural(ps.length - 1, "more page")}` : ""}`;
}
/** "From /about, /budget-app": a topic's pages, two when they fit on one line. */
function fromTwo(paths: string[]) {
  const ps = pagesOf(paths);
  if (!ps.length) return null;
  const shown = ps.length > 1 && ps[0].length + ps[1].length <= 22 ? 2 : 1;
  return `From ${ps.slice(0, shown).join(", ")}${ps.length > shown ? ` +${ps.length - shown}` : ""}`;
}
/** "$4.99 a month" out of "$39.99 a year · $4.99 a month". */
const monthly = (p: string) => p.split(/\s·\s|\s\|\s|;/).map((x) => x.trim()).find((x) => /month|\/mo\b/i.test(x)) ?? p;

function AppIcons({ phrases, hashtags }: { phrases: number; hashtags: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {phrases > 0 && <img src={LOGO.youtube} alt="YouTube" title="YouTube searches its phrases" className="h-3.5 w-3.5" />}
      {hashtags > 0 && <img src={LOGO.instagram} alt="Instagram" title="Instagram searches its hashtags" className="h-[13px] w-[13px]" />}
      {phrases > 0 && <img src={LOGO.tiktok} alt="TikTok" title="TikTok searches its phrases" className="h-[13px] w-[13px]" />}
    </div>
  );
}

function Suggestions({ t }: { t: Topic }) {
  const s = t.suggest;
  if (!s || (!s.phrases.length && !s.hashtags.length)) return null;
  const take = (fn: (x: Topic) => void) => onTopic(t.id, (x) => { fn(x); if (x.suggest && !x.suggest.phrases.length && !x.suggest.hashtags.length) delete x.suggest; });
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-indigobg p-3">
      <div className="flex items-center gap-1.5"><Sparkle size={12} weight="fill" className="text-indigo" /><span className="text-[12px] font-semibold leading-4 text-indigo">Petri suggests, tap to add</span></div>
      <div className="flex flex-wrap gap-1.5">
        {s.phrases.map((p) => <button key={p} type="button" onClick={() => take((x) => { if (!has(x.phrases, p)) x.phrases.push(p); x.suggest!.phrases = x.suggest!.phrases.filter((y) => y !== p); })} className="rounded-lg bg-white px-[9px] py-[5px] text-[13px] leading-4 text-indigo hover:shadow-[0_0_0_1px_#4F48B8]">+ {p}</button>)}
        {s.hashtags.map((h) => <button key={h} type="button" onClick={() => take((x) => { if (!has(x.hashtags, h)) x.hashtags.push(h); x.suggest!.hashtags = x.suggest!.hashtags.filter((y) => y !== h); })} className="rounded-lg bg-white px-[9px] py-[5px] text-[13px] leading-4 text-indigo hover:shadow-[0_0_0_1px_#4F48B8]">+ #{h}</button>)}
      </div>
    </div>
  );
}

function TopicCard({ t, thinking, failed }: { t: Topic; thinking: boolean; failed: string | null }) {
  const sub = t.yours ? (t.feature ? "A feature on your site, made a topic by you" : "Added by you") : fromTwo(t.from) ?? "From your site";
  return (
    <div className={`group flex flex-col gap-3.5 rounded-2xl bg-white p-[18px] ${t.yours ? "border-[1.5px] border-ink" : "border border-line"}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-[3px]">
          <p className="text-[16px] font-semibold leading-5">{t.name}</p>
          <p className="truncate text-[12px] leading-4 text-faint" title={t.from.join(", ") || undefined}>{sub}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => commit((x) => { x.topics = x.topics.filter((y) => y.id !== t.id); })} aria-label={`Remove ${t.name}`} title="Remove this topic" className="flex h-6 w-6 items-center justify-center rounded-full text-faint opacity-0 hover:bg-ground2 hover:text-ink group-hover:opacity-100"><XIcon size={12} /></button>
          {t.yours
            ? <span className="rounded-full bg-ink px-2 py-1 text-[12px] font-semibold leading-4 text-ground">Yours</span>
            : t.star
              ? <button type="button" onClick={() => onTopic(t.id, (x) => { x.star = false; })} title="Searched first. Tap to stop leading." className="flex items-center gap-1 rounded-full bg-agar px-2 py-1"><Star size={11} weight="fill" className="text-greenink" /><span className="text-[12px] font-semibold leading-4 text-greenink">Leads</span></button>
              : <button type="button" onClick={() => onTopic(t.id, (x) => { x.star = true; })} title="Search this topic first" className="flex items-center gap-1 rounded-full px-2 py-1 text-faint opacity-0 hover:bg-ground2 hover:text-ink group-hover:opacity-100"><Star size={11} /><span className="text-[12px] leading-4">Lead</span></button>}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {t.phrases.map((p) => <WordChip key={p} onRemove={() => onTopic(t.id, (x) => { x.phrases = x.phrases.filter((y) => y !== p); })}>{p}</WordChip>)}
        <AddChip label="Phrase" placeholder="what people type" onAdd={(s) => onTopic(t.id, (x) => { const w = s.replace(/[“”"]/g, ""); if (!has(x.phrases, w)) x.phrases.push(w); })} />
      </div>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        {t.hashtags.map((h) => (
          <span key={h} className="group/tag inline-flex items-center gap-0.5 text-[13px] font-medium leading-4 text-greenink">
            #{h}
            <button type="button" onClick={() => onTopic(t.id, (x) => { x.hashtags = x.hashtags.filter((y) => y !== h); })} aria-label={`Remove #${h}`} className="hidden text-faint hover:text-ink group-hover/tag:inline"><XIcon size={10} weight="bold" /></button>
          </span>
        ))}
        <HashtagAdd onAdd={(s) => onTopic(t.id, (x) => { const h = tag(s); if (h && !has(x.hashtags, h)) x.hashtags.push(h); })} />
      </div>
      {thinking && <div className="flex items-center gap-1.5 rounded-xl bg-indigobg p-3 text-[12px] font-semibold leading-4 text-indigo"><Sparkle size={12} weight="fill" className="animate-pulse" /> Petri is finding phrases and hashtags for it…</div>}
      {failed && !thinking && <p className="text-[12px] leading-[17px] text-amber">{failed}</p>}
      <Suggestions t={t} />
      <div className="mt-auto flex items-center justify-between border-t border-ground2 pt-3">
        <AppIcons phrases={t.phrases.length} hashtags={t.hashtags.length} />
        <p className="text-[12px] leading-4 text-muted">{t.phrases.length || t.hashtags.length ? [t.phrases.length && plural(t.phrases.length, "phrase"), t.hashtags.length && plural(t.hashtags.length, "hashtag")].filter(Boolean).join(" · ") : "Nothing to search yet"}</p>
      </div>
    </div>
  );
}

function HashtagAdd({ onAdd }: { onAdd: (s: string) => void }) {
  const [typing, setTyping] = useState(false);
  const [v, setV] = useState("");
  if (!typing) return <button type="button" onClick={() => setTyping(true)} className="text-[13px] leading-4 text-faint hover:text-ink">+ Hashtag</button>;
  const done = () => { if (v.trim()) onAdd(v); setV(""); setTyping(false); };
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) onAdd(v); setV(""); }}>
      <input autoFocus value={v} onChange={(e) => setV(e.target.value)} onBlur={done} placeholder="#hashtag" className="h-6 w-[130px] rounded-md border border-ink px-1.5 text-[13px] text-greenink outline-none" />
    </form>
  );
}

function RivalsCard({ b, kind }: { b: B; kind: string | null | undefined }) {
  const [all, setAll] = useState(false);
  const shown = all ? b.rivals : b.rivals.slice(0, 5);
  const from = fromLine(b.rivals.map((r) => r.from));
  return (
    <div className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-[18px]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-[3px]">
          <p className="text-[16px] font-semibold leading-5">Videos that name your rivals</p>
          <p className="text-[12px] leading-4 text-faint">{b.rivals.length ? from ?? "Added by you" : "Your site names none"}</p>
        </div>
        {b.rivals.length > 0 && <button type="button" onClick={() => commit((x) => { x.rivalVideos = !x.rivalVideos; })} aria-label={b.rivalVideos ? "Stop searching for videos that name them" : "Search for videos that name them"}><Toggle on={b.rivalVideos} /></button>}
      </div>
      <div className={`flex flex-wrap gap-1.5 ${b.rivalVideos ? "" : "opacity-60"}`}>
        {shown.map((r) => <WordChip key={r.name} onRemove={() => commit((x) => { x.rivals = x.rivals.filter((y) => y.name !== r.name); })}>{r.name}</WordChip>)}
        {!all && b.rivals.length > 5 && <button type="button" onClick={() => setAll(true)} className="h-[30px] rounded-lg bg-ground2 px-2.5 py-1.5 text-[13px] leading-4 text-muted hover:text-ink">+{b.rivals.length - 5} more</button>}
        {(all || b.rivals.length <= 5) && <AddChip label="Rival" placeholder="an app people compare" onAdd={(s) => commit((x) => { if (!x.rivals.some((r) => r.name.toLowerCase() === s.toLowerCase())) x.rivals.push({ name: s, from: null }); x.rivalVideos = true; })} />}
      </div>
      <p className="text-[13px] leading-[19px] text-muted">
        {b.rivals.length
          ? `Finds reviews and ${kind ? `“best ${kind.toLowerCase()}”` : "comparison"} lists that mention them, so you see where you could be in the next one.`
          : "Add the apps people compare you with, and Petri also finds the reviews and lists that name them."}
      </p>
    </div>
  );
}

function NewTopicCard({ onMake }: { onMake: (name: string, phrase: string) => void }) {
  const [name, setName] = useState("");
  const [phrase, setPhrase] = useState("");
  const phraseRef = useRef<HTMLInputElement>(null);
  const make = () => { if (!name.trim()) return; onMake(name.trim(), phrase.trim()); setName(""); setPhrase(""); };
  return (
    <div className="flex flex-col gap-3.5 rounded-2xl border-[1.5px] border-dashed border-strong p-[18px]">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-ink text-white"><Plus size={14} weight="bold" /></span>
        <p className="text-[16px] font-semibold leading-5">New topic</p>
      </div>
      <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && name.trim()) phraseRef.current?.focus(); }} placeholder="Name it, in a few words"
        className="h-[42px] shrink-0 rounded-[10px] border border-strong bg-white px-3 text-[14px] leading-[18px] outline-none placeholder:text-faint focus:border-ink" />
      {name.trim() && (
        <>
          <input ref={phraseRef} value={phrase} onChange={(e) => setPhrase(e.target.value)} onKeyDown={(e) => e.key === "Enter" && make()} placeholder="One phrase people would type to find it"
            className="h-[42px] shrink-0 rounded-[10px] border border-strong bg-white px-3 text-[14px] leading-[18px] outline-none placeholder:text-faint focus:border-ink" />
          <button type="button" onClick={make} className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-ink text-[14px] font-medium text-white">Add topic</button>
        </>
      )}
      <p className="text-[13px] leading-[19px] text-muted">Give it a name and one phrase. Petri suggests more phrases and the hashtags people use for it.</p>
    </div>
  );
}

function Chips({ title, sub, items, tone, onRemove, onAdd }: { title: string; sub: string; items: string[]; tone: "agar" | "amber"; onRemove: (i: number) => void; onAdd: (s: string) => void }) {
  return (
    <div className="flex flex-1 basis-0 flex-col gap-3.5 rounded-[20px] border border-line bg-white p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-[18px] font-bold leading-[22px] tracking-[-0.015em]">{title}</h2>
        <p className="text-[13px] leading-4 text-muted">{sub}</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((x, i) => <WordChip key={`${x}-${i}`} tone={tone} round onRemove={() => onRemove(i)}>{x}</WordChip>)}
        <AddChip label="Add" round onAdd={onAdd} />
      </div>
    </div>
  );
}

export default function Brief() {
  const L = useLive();
  const host = L.me?.site;
  const { data, error, saving } = useBrief(host);
  const b = data as BriefIn | null;
  const [editOffer, setEditOffer] = useState(false);
  const [thinking, setThinking] = useState<Set<string>>(new Set());
  const [failed, setFailed] = useState<Record<string, string>>({});

  // a brief from before the kind existed gets one drafted on the server; pick it up when it lands
  const wantKind = !!b && !b.kind;
  useEffect(() => {
    if (!wantKind || !host) return;
    const t = setTimeout(async () => {
      try {
        const fresh = await api<B>(`/api/brief?host=${encodeURIComponent(host)}`);
        const cur = briefCell.get();
        if (fresh.kind && cur.data) { briefCell.set({ ...cur, data: { ...cur.data, kind: fresh.kind } }); loadMe(); }
      } catch { /* the label waits for the next visit */ }
    }, 15000);
    return () => clearTimeout(t);
  }, [wantKind, host]);

  if (!b) return <div className="min-h-screen bg-ground"><Steps at={1} />{error ? <Empty title="Petri hasn't read your site yet" sub={error} action={<Link to="/reading" className="inline-flex h-10 items-center rounded-control bg-green px-4 text-[14px] font-medium text-white">Read your site</Link>} /> : <Empty title="Loading your brief" />}</div>;

  const topics = topicsOf(b);
  const nPhrases = new Set(topics.flatMap((t) => t.phrases.map((p) => p.toLowerCase()))).size;
  const nTags = new Set(topics.flatMap((t) => t.hashtags)).size;
  const rivalTopic = b.rivalVideos && b.rivals.length > 0;
  const nTopics = topics.length + (rivalTopic ? 1 : 0);
  const on = b.markets.filter((m) => m.on);
  const picked = new Set(on.map((m) => m.code));
  const priced = on.filter((m) => m.price);
  const used = new Set(topics.flatMap((t) => [t.name.toLowerCase(), (t.feature ?? "").toLowerCase()]));
  const more = b.features.filter((f) => !used.has(f.name.toLowerCase()));
  const read = b.read ?? null;
  const ready = nPhrases + nTags > 0;

  async function suggest(id: string, name: string, phrases: string[], what?: string) {
    if (!host) return;
    setThinking((s) => new Set(s).add(id));
    setFailed(({ [id]: _drop, ...rest }) => rest);
    try {
      const s = await api<{ phrases: string[]; hashtags: string[] }>(`/api/brief/suggest?host=${encodeURIComponent(host)}`, { body: { name, phrases, what } });
      if (s.phrases.length || s.hashtags.length) onTopic(id, (x) => { x.suggest = { phrases: s.phrases.filter((p) => !has(x.phrases, p)), hashtags: s.hashtags.filter((h) => !has(x.hashtags, h)) }; });
    } catch (e) {
      setFailed((f) => ({ ...f, [id]: `Petri couldn't suggest phrases: ${(e as Error).message}` }));
    } finally {
      setThinking((s) => { const n = new Set(s); n.delete(id); return n; });
    }
  }
  const makeTopic = (name: string, phrase: string, feature?: { name: string; from: string[]; what: string }) => {
    const id = `${slug(name)}-${Date.now().toString(36)}`;
    const phrases = phrase ? [phrase.replace(/[“”"]/g, "")] : [];
    commit((x) => { x.topics.push({ id, name, from: feature?.from ?? [], feature: feature?.name ?? null, star: false, yours: true, phrases, hashtags: [] }); });
    suggest(id, name, phrases, feature?.what);
  };
  const addCountry = (code: string) => commit((x) => { const m = x.markets.find((y) => y.code === code); if (m) m.on = true; else x.markets.push({ code, name: countryName(code), price: "", from: null, on: true }); });
  const removeCountry = (code: string) => commit((x) => { const m = x.markets.find((y) => y.code === code); if (!m) return; if (m.price) m.on = false; else x.markets = x.markets.filter((y) => y.code !== code); });
  const summary = `${plural(nTopics, "topic")}, ${plural(nPhrases, "phrase")} and ${plural(nTags, "hashtag")}, ${on.length ? `in ${plural(on.length, "country", "countries")}` : "anywhere"}`;

  return (
    <div className="min-h-screen bg-ground text-ink">
      <Steps at={1} />
      <main className="mx-auto flex w-full max-w-[1184px] flex-col gap-7 px-6 pb-12 pt-9 lg:px-14">
        {/* header */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex min-w-0 max-w-[640px] flex-col gap-2">
            <p className="text-[13px] font-medium leading-4 text-greenink">Step 2 of 4</p>
            <h1 className="text-[34px] font-bold leading-10 tracking-[-0.03em]">Your brief</h1>
            <p className="text-[15px] leading-[22px] text-muted">What Petri understood from {host}, and what it will search for. Change anything; it saves as you go.{b.by === "rules" && " Claude Code wasn't available, so this is a first guess from the home page."}</p>
          </div>
          <div className="relative flex shrink-0 items-center gap-2.5">
            <span className="absolute -top-6 right-0 text-[12px] text-faint" aria-live="polite">{saving ? "Saving…" : ""}</span>
            <Link to="/reading?fresh=1" className="flex h-[42px] items-center gap-2 rounded-xl border border-strong bg-white px-4 text-[14px] font-medium leading-[18px] hover:bg-ground"><ArrowClockwise size={15} weight="bold" /> Read the site again</Link>
            <Link to="/setup" className={`flex h-[42px] items-center gap-2 rounded-xl bg-green px-[18px] text-[14px] font-semibold leading-[18px] text-white hover:brightness-105 ${ready ? "" : "pointer-events-none opacity-40"}`}>Set up the search <ArrowRight size={15} weight="bold" /></Link>
          </div>
        </div>

        {/* what you sell */}
        <section className="flex flex-col overflow-hidden rounded-[20px] border border-line bg-white md:flex-row">
          <div className="flex min-w-0 flex-1 flex-col gap-3.5 px-7 py-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold leading-[18px]">What you sell</h2>
              <button type="button" onClick={() => setEditOffer(!editOffer)} className="flex items-center gap-1.5 text-[13px] leading-4 text-muted hover:text-ink"><PencilSimple size={13} /> {editOffer ? "Done" : "Edit"}</button>
            </div>
            {editOffer
              ? <textarea autoFocus value={b.offer} onChange={(e) => commit((x) => { x.offer = e.target.value; })} onBlur={() => setEditOffer(false)} rows={4} className="w-full resize-none rounded-xl border border-ink bg-white p-3 text-[17px] leading-[27px] tracking-[-0.005em] outline-none" />
              : <p className="text-[17px] leading-[27px] tracking-[-0.005em]">{b.offer || <span className="text-muted">Nothing yet. Say what you sell in a sentence.</span>}</p>}
            {b.offerFrom.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[12px] leading-4 text-faint">From</span>
                {b.offerFrom.map((p) => <span key={p} className="rounded-md bg-ground2 px-[7px] py-0.5 font-mono text-[12px] leading-4 text-muted">{p}</span>)}
              </div>
            )}
          </div>
          <div className="flex shrink-0 flex-col gap-4 bg-ink p-6 md:w-[300px]">
            {read?.pages ? <p className="text-[13px] leading-4 text-[#A8A69E]">Petri read {plural(read.pages, "page")}{read.at ? ` · ${ago(read.at)}` : ""}</p> : null}
            <div className="flex flex-col gap-0.5">
              <p className="text-[30px] font-bold leading-9 tracking-[-0.03em] text-ground">{plural(b.features.length, "feature")}</p>
              <p className="text-[14px] leading-[18px] text-[#A8A69E]">{[plural(b.audience.length, "audience"), plural(b.rivals.length, "rival"), plural(on.length, "country", "countries")].join(" · ")}</p>
            </div>
            {priced.length > 0 && (
              <div className="flex flex-col gap-2">
                {priced.map((m) => (
                  <div key={m.code} className="flex items-center gap-2.5" title={m.price}>
                    <Flag code={m.code} />
                    <span className="min-w-0 flex-1 truncate text-[14px] leading-[18px] text-ground">{m.name}</span>
                    <span className="font-mono text-[13px] leading-4 text-[#9BE3BF]">{shortPrice(m.price)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* what petri will search for */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="flex flex-col gap-1.5">
              <h2 className="text-[22px] font-bold leading-7 tracking-[-0.02em]">What Petri will search for</h2>
              <p className="text-[14px] leading-[18px] text-muted">Each topic becomes searches on every app you pick. Add a topic for anything your site doesn't say.</p>
            </div>
            <div className="flex shrink-0 gap-2">
              {[plural(nTopics, "topic"), plural(nPhrases, "phrase"), plural(nTags, "hashtag")].map((x) => <span key={x} className="rounded-full border border-line bg-white px-[11px] py-1.5 text-[13px] leading-4">{x}</span>)}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {topics.map((t) => <TopicCard key={t.id} t={t} thinking={thinking.has(t.id)} failed={failed[t.id] ?? null} />)}
            <RivalsCard b={b} kind={b.kind} />
            <NewTopicCard onMake={(name, phrase) => makeTopic(name, phrase)} />
          </div>
          {more.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-[14px] bg-ground2 px-4 py-3.5">
              <span className="shrink-0 text-[13px] font-semibold leading-4">More from your site</span>
              <span className="shrink-0 text-[13px] leading-4 text-muted">Tap one to make it a topic:</span>
              <div className="flex flex-wrap gap-1.5">
                {more.map((f) => <button key={f.name} type="button" title={f.what} onClick={() => makeTopic(f.name, f.name.toLowerCase(), f)} className="rounded-full border border-line bg-white px-2.5 py-[5px] text-[13px] leading-4 hover:border-ink">+ {f.name}</button>)}
              </div>
            </div>
          )}
        </section>

        {/* where you sell */}
        <section className="flex flex-col gap-4 rounded-[20px] border border-line bg-white p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <h2 className="text-[22px] font-bold leading-7 tracking-[-0.02em]">Where you sell</h2>
              <p className="text-[14px] leading-[18px] text-muted">Petri searches creators and videos from these countries. Add any country, or a whole region.</p>
            </div>
            <p className="text-[13px] leading-4 text-muted">{on.length} of 195 countries</p>
          </div>
          <div className="flex flex-col gap-5 xl:flex-row">
            <div className="grid shrink-0 grid-cols-1 content-start gap-2.5 sm:grid-cols-2 xl:w-[520px]">
              {on.map((m) => (
                <div key={m.code} className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-ground px-3.5 py-3">
                  <Flag code={m.code} w={28} h={20} />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[14px] font-semibold leading-[18px]">{m.name}</span>
                    <span className="truncate text-[12px] leading-4 text-muted" title={m.price || undefined}>{m.price ? monthly(m.price) : "No price on the site"}</span>
                  </div>
                  <button type="button" onClick={() => removeCountry(m.code)} aria-label={`Remove ${m.name}`} className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-faint hover:bg-white hover:text-ink"><XIcon size={13} /></button>
                </div>
              ))}
              {!on.length && <div className="col-span-full rounded-xl border border-dashed border-strong px-4 py-5 text-[14px] leading-5 text-muted">Anywhere. Petri won't limit the search to any country. Add a country or a region to narrow it.</div>}
              {on.length > 0 && on.length < 3 && b.markets.some((m) => !m.on && m.price) && (
                <p className="col-span-full text-[12px] leading-4 text-faint">Your site also lists a price for {and(b.markets.filter((m) => !m.on && m.price).map((m) => m.name))}.</p>
              )}
            </div>
            <CountrySearch picked={picked} anywhere={!on.length}
              onAdd={addCountry}
              onRegion={(codes) => commit((x) => { for (const c of codes) { const m = x.markets.find((y) => y.code === c); if (m) m.on = true; else x.markets.push({ code: c, name: countryName(c), price: "", from: null, on: true }); } })}
              onAnywhere={() => commit((x) => { x.markets = x.markets.filter((m) => m.price).map((m) => ({ ...m, on: false })); })} />
          </div>
        </section>

        {/* who it's for, leave out */}
        <div className="flex flex-col gap-4 md:flex-row">
          <Chips title="Who it's for" sub="Petri keeps videos made for these people." items={b.audience} tone="agar" onRemove={(i) => commit((x) => { x.audience.splice(i, 1); })} onAdd={(s) => commit((x) => { if (!has(x.audience, s)) x.audience.push(s); })} />
          <Chips title="Leave out" sub="Videos about these are dropped before anything is paid for." items={b.leaveOut} tone="amber" onRemove={(i) => commit((x) => { x.leaveOut.splice(i, 1); })} onAdd={(s) => commit((x) => { if (!has(x.leaveOut, s)) x.leaveOut.push(s); })} />
        </div>

        {/* the dock */}
        <div className="flex flex-wrap items-center gap-5 rounded-[18px] bg-ink py-4 pl-6 pr-4">
          <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
            <p className="text-[15px] font-semibold leading-[18px] text-ground">{summary}</p>
            <p className="text-[13px] leading-4 text-[#A8A69E]">{ready ? "Nothing runs yet. Next you pick the apps, what counts as a find, and a price cap." : "Add a phrase or a hashtag to a topic first."}</p>
          </div>
          <Link to="/setup" className={`flex h-[46px] shrink-0 items-center gap-2 rounded-xl bg-green px-5 text-[15px] font-semibold leading-[18px] text-white hover:brightness-105 ${ready ? "" : "pointer-events-none opacity-40"}`}>Set up the search <ArrowRight size={15} weight="bold" /></Link>
        </div>
      </main>
    </div>
  );
}

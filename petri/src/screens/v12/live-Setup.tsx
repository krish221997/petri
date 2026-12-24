// Set up, live (localhost:3000): Your sites (/sites), Read your site (/read), Your search (/search) and
// Searching (/searching), each reading the person's own data from /api/view (kit's D, read inside
// render). Every topic edit saves through saveBrief, every plan change re-quotes, the wall follows the
// running job. The Paper boards keep their own files (Setup*.tsx) and the snapshot.
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowSquareOut, CalendarBlank, CaretDown, Check, Globe, PencilSimple, Plus, Sparkle, Star, Translate, Trash, UsersThree, X } from "@phosphor-icons/react";
import { Ascii, Avatar, Browser, Btn, Chip, Cover, D, Find, Frame, Header, KindBars, KindChip, Kind, Label, MFrame, PLogo, Pick, PROTO, SiteBadge, Stage, feed, findsList, k, times, to, useD, useNarrow } from "./kit";
import { api, authorizeUrl, chooseSite, lastRead, quoteMore, quoteSearch, readSite, saveBrief, searchMore, startSearch, stopSearch, suggestTopic, useLive } from "./live";
import { findsLine } from "./SetupSearching";
import { APP_NAME, AddWord, BOX_N, BOX_NAME, BoxN, Box, KindCount, PageShot, PageTile, SetupCSS, Tick, Toggle, Word, creditsAt } from "./Setup";
import { EXAMPLE } from "./SetupSearch";
import type { LiveRoute } from "./app-routes";
import WORLD from "../../lib/countries.json";

// ---------------------------------------------------------------- small helpers
const money = (x?: number | null) => (x != null && x > 0 ? `$${x.toFixed(2)}` : "");
const num = (x?: number | null) => (x ?? 0).toLocaleString("en-US");
const plural = (x: number, one: string, many = one + "s") => `${num(x)} ${x === 1 ? one : many}`;
const day = (x: any) => { if (x == null || x === "") return ""; const d = new Date(typeof x === "number" ? x : String(x)); return Number.isNaN(+d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
const clock = (x: any) => { const d = new Date(x); return Number.isNaN(+d) ? "" : d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); };
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "topic";
const has = (xs: string[], w: string) => xs.some((x) => x.toLowerCase() === w.toLowerCase());
const cleanTag = (h: string) => h.replace(/^#+/, "").replace(/\s+/g, "").toLowerCase();
const FLOAT = "0 1px 2px rgba(11,12,10,.06), 0 24px 48px -16px rgba(11,12,10,.28)";
const APPS = ["youtube", "instagram", "tiktok", "x"] as const;
const SWATCH: Record<string, string> = { youtube: "#0B0C0A", instagram: "#8F8B80", tiktok: "#D6D3CA", x: "#57564F" };
const OWNER: Record<string, string> = { youtube: "YouTube", instagram: "Apify", tiktok: "Apify", x: "X" };
/** A read takes at most 24 pages (scan.mjs MAX_PAGES): map 1, home page 5, 1 for each other page. */
const MAX_READ_CREDITS = creditsAt(24);
/** Petri's own search sizes (space.mjs DEPTHS). */
const DEPTHS: [string, string, number, number][] = [["quick", "Quick", 300, 40], ["standard", "Standard", 1000, 140], ["deep", "Deep", 2000, 280]];
const LANGS: [string, string][] = [["en", "English"], ["es", "Spanish"], ["pt", "Portuguese"], ["fr", "French"], ["de", "German"], ["it", "Italian"], ["hi", "Hindi"], ["ar", "Arabic"], ["id", "Indonesian"], ["ja", "Japanese"]];
const SIZES: [string, string, number, number | null][] = [["small", "Under 10K", 0, 10_000], ["growing", "10K to 100K", 10_000, 100_000], ["established", "100K to 1M", 100_000, 1_000_000], ["big", "Over 1M", 1_000_000, null]];
const WINDOWS: [number, string][] = [[30, "Last 30 days"], [90, "Last 90 days"], [180, "Last 6 months"]];
const COUNTRIES = (WORLD as any).countries as { code: string; name: string }[];
const shortCountry = (code: string, name?: string) => (code === "US" ? "US" : code === "AE" ? "UAE" : code === "GB" ? "UK" : name ?? COUNTRIES.find((c) => c.code === code)?.name ?? code);
const CAPS = [5, 10, 25, 50];

function useWidth() {
  const [w, setW] = useState(() => (typeof window === "undefined" ? 1440 : window.innerWidth));
  useEffect(() => { const f = () => setW(window.innerWidth); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  return w;
}
/** The width of a box, for drawings that need pixels (the rule charts). */
function useBoxWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(80, Math.floor(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}
/** Which apps the person's One grant reaches (unknown until /api/me answers: then nothing is flagged). */
function useApps() {
  useD();
  const conns: string[] | null = D.me ? (D.me.connections ?? []).map((c: any) => c.platform) : null;
  const ok = (a: string) => !conns || (a === "youtube" ? conns.includes("youtube-data") || conns.includes("youtube") : a === "x" ? conns.includes("x") : conns.includes("apify"));
  return { ok, known: !!conns };
}

function LiveCSS() {
  return (
    <style>{`
.v12 .su-row .su-hover { opacity: 0; transition: opacity .12s; }
.v12 .su-row:hover .su-hover, .v12 .su-row:focus-within .su-hover { opacity: 1; }
.v12 .su-name:hover { background: #F0EFEA; }
.v12 .v12-x:hover { background: #E6E4DE !important; color: #0B0C0A !important; }
.v12 .su-add:hover { border-color: #447D5D !important; color: #2F5E45 !important; }
.v12 .su-item:hover { background: #F7F7F2; }
.v12 .su-ghost:hover { background: #F0EFEA; }
.v12 .su-scanline { position: absolute; left: 0; right: 0; height: 2px; background: #9BE3BF; box-shadow: 0 0 14px 4px rgba(155,227,191,.55); animation: v12-scan 2.6s ease-in-out infinite alternate; }
.v12 input.su-input { outline: none; }
`}</style>
  );
}

/** The page before /api/view answers: the frame, one quiet line, never the snapshot's numbers. */
function Loading({ nav, phone }: { nav: any; phone?: boolean }) {
  const body = <div className="t-small muted" style={{ padding: phone ? 16 : 0, marginTop: phone ? 0 : 24 }}>Loading your site</div>;
  return phone ? <MFrame>{body}</MFrame> : <Frame nav={nav}>{body}</Frame>;
}
const ready = () => PROTO || !!D.loaded;

function PhoneHead({ title, eyebrow = "Set up", right }: { title: ReactNode; eyebrow?: string; right?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3" style={{ padding: "20px 16px 16px" }}>
      <div><div className="t-label" style={{ color: "#447D5D", marginBottom: 8 }}>{eyebrow}</div><h1 className="t-title">{title}</h1></div>
      {right}
    </div>
  );
}

/** A menu under its trigger on desktop; a sheet from the bottom on a phone. */
function Menu({ trigger, children, width = 300, align = "left" }: { trigger: (open: boolean, toggle: () => void) => ReactNode; children: (close: () => void) => ReactNode; width?: number; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const narrow = useNarrow();
  const box = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: MouseEvent) => { const t = e.target as Node; if (!box.current?.contains(t) && !sheet.current?.contains(t)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", out);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div ref={box} style={{ position: "relative", display: "inline-flex", maxWidth: "100%" }}>
      {trigger(open, () => setOpen((o) => !o))}
      {open && !narrow && (
        <div className="su-pop" style={{ position: "absolute", top: "calc(100% + 6px)", [align]: 0, width, zIndex: 60, background: "#fff", border: "1px solid #E6E4DE", borderRadius: 16, padding: 8, boxShadow: FLOAT }}>{children(close)}</div>
      )}
      {open && narrow && (
        <div style={{ position: "fixed", inset: 0, zIndex: 80 }}>
          <div onClick={close} style={{ position: "absolute", inset: 0, background: "rgba(11,12,10,.42)" }} />
          <div ref={sheet} className="v12 su-pop" style={{ position: "absolute", left: 0, right: 0, bottom: 0, minHeight: 0, maxHeight: "80dvh", overflowY: "auto", background: "#fff", borderRadius: "20px 20px 0 0", padding: "10px 12px 20px", boxShadow: "0 -12px 40px -12px rgba(11,12,10,.35)" }}>
            <div style={{ width: 36, height: 4, borderRadius: 4, background: "#D6D3CA", margin: "0 auto 12px" }} />
            {children(close)}
          </div>
        </div>
      )}
    </div>
  );
}
function Item({ on, onClick, children, right }: { on?: boolean; onClick: () => void; children: ReactNode; right?: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="su-item flex w-full items-center gap-2.5 text-left" style={{ minHeight: 40, padding: "8px 10px", borderRadius: 10, border: 0, background: on ? "#F7F7F2" : "transparent", fontSize: 14 }}>
      <span style={{ width: 16, display: "inline-flex", color: "#447D5D" }}>{on && <Check size={15} weight="bold" />}</span>
      <span className="min-w-0 flex-1">{children}</span>
      {right}
    </button>
  );
}

/** A chip that becomes an input: "+ phrase" -> typing -> Enter adds and stays open for the next. */
function AddInput({ label, onAdd, tag, width = 150, placeholder, disabled }: { label: string; onAdd: (v: string) => void; tag?: boolean; width?: number; placeholder?: string; disabled?: string | null }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState("");
  if (!open) return (
    <button type="button" onClick={() => (disabled ? null : setOpen(true))} title={disabled ?? undefined} className="su-add" style={{ border: 0, background: "none", padding: 0, opacity: disabled ? 0.5 : 1 }}>
      <AddWord label={label} />
    </button>
  );
  const done = (keep: boolean) => { const w = v.trim(); if (w) onAdd(w); setV(""); if (!keep) setOpen(false); };
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full" style={{ height: 26, padding: "0 8px 0 10px", fontSize: 13, background: "#fff", border: "1.5px solid #447D5D", boxShadow: "0 0 0 3px rgba(68,125,93,.16)" }}>
      {tag && <span style={{ color: "#7C7A72" }}>#</span>}
      <input autoFocus className="su-input" value={v} placeholder={placeholder ?? label} onChange={(e) => setV(e.target.value)} maxLength={80}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); done(true); } if (e.key === "Escape") { setV(""); setOpen(false); } }}
        onBlur={() => done(false)} style={{ border: 0, background: "transparent", fontSize: 13, width, minWidth: 60, padding: 0, color: "#0B0C0A" }} />
      <span className="mono" style={{ fontSize: 10, color: "#7C7A72" }}>↵</span>
    </span>
  );
}

// ================================================================ the brief, edited live
type Topic = { id: string; name: string; from: string[]; feature: string | null; star: boolean; yours: boolean; on?: boolean; phrases: string[]; hashtags: string[]; suggest?: { phrases: string[]; hashtags: string[] } };
type WordKind = "phrases" | "hashtags";
const topicsOf = (b: any): Topic[] => (b?.topics ?? []) as Topic[];

/** The brief on screen now, saved 600ms after the last change (saveBrief: PUT /api/brief, then the view reloads). */
function useEditor() {
  useD();
  const host = D.host as string | null;
  const [brief, setBrief] = useState<any>(() => D.brief);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const latest = useRef<any>(D.brief);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hostRef = useRef(host);
  useEffect(() => {
    if (hostRef.current !== host) { hostRef.current = host; dirty.current = false; clearTimeout(timer.current); timer.current = undefined; }
    if (!dirty.current) { latest.current = D.brief; setBrief(D.brief); }
  }, [D.brief, host]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => {
    clearTimeout(timer.current); timer.current = undefined;
    const b = latest.current;
    if (!b) return;
    setState("saving");
    try { await saveBrief(b); if (latest.current === b) dirty.current = false; setState("saved"); setError(null); }
    catch (e) { setState("error"); setError((e as Error).message); }
  };
  const commit = (fn: (b: any) => void) => {
    if (!latest.current) return;
    const next = structuredClone(latest.current);
    fn(next);
    latest.current = next; setBrief(next); dirty.current = true; setState("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 600);
  };
  const flush = async () => { if (timer.current) await save(); };
  // leaving the page saves what is pending
  useEffect(() => () => { if (timer.current) { clearTimeout(timer.current); saveBrief(latest.current).catch(() => {}); } }, []);
  return { brief, commit, flush, state, error };
}

function useTopics(commit: (fn: (b: any) => void) => void) {
  const on = (id: string, fn: (t: Topic) => void) => commit((b) => { const t = topicsOf(b).find((x) => x.id === id); if (t) fn(t); });
  return {
    rename: (id: string, name: string) => on(id, (t) => { t.name = name.trim().slice(0, 48); }),
    toggle: (id: string) => on(id, (t) => { t.on = t.on === false; }),
    star: (id: string) => on(id, (t) => { t.star = !t.star; }),
    addWord: (id: string, kind: WordKind, raw: string) => on(id, (t) => {
      for (const part of raw.split(/,\s*/)) {
        const w = kind === "hashtags" ? cleanTag(part) : part.replace(/[“”"]/g, "").trim().slice(0, 80);
        if (!w || has(t[kind], w) || t[kind].length >= 10) continue;
        t[kind].push(w);
        if (t.suggest) t.suggest[kind] = t.suggest[kind].filter((x) => x.toLowerCase() !== w.toLowerCase());
      }
      if (t.suggest && !t.suggest.phrases.length && !t.suggest.hashtags.length) delete t.suggest;
    }),
    removeWord: (id: string, kind: WordKind, w: string) => on(id, (t) => { t[kind] = t[kind].filter((x) => x !== w); }),
    setSuggest: (id: string, s: { phrases: string[]; hashtags: string[] }) => on(id, (t) => { t.suggest = { phrases: s.phrases.filter((p) => !has(t.phrases, p)), hashtags: s.hashtags.filter((h) => !has(t.hashtags, h)) }; }),
    dropSuggest: (id: string) => on(id, (t) => { delete t.suggest; }),
    remove: (id: string) => commit((b) => { b.topics = topicsOf(b).filter((x) => x.id !== id); }),
    add: (name: string, feature?: { name: string; from: string[] }) => {
      const id = `${slug(name)}-${Date.now().toString(36)}`;
      commit((b) => { b.topics = [...topicsOf(b), { id, name: name.trim().slice(0, 48), from: feature?.from ?? [], feature: feature?.name ?? null, star: false, yours: !feature, on: true, phrases: [name.trim().toLowerCase().slice(0, 80)], hashtags: [] }]; });
      return id;
    },
  };
}
type Ops = ReturnType<typeof useTopics>;

// ================================================================ the plan and its live quote
type Plan = { apps: string[]; languages: string[]; windowDays: number; videos: number; creators: number; finds: string[]; sizes: string[]; capUsd: number };
function usePlan(brief: any) {
  useD();
  const fromSaved = (): Plan => {
    const p = D.search?.plan;
    return { apps: p?.apps ?? ["youtube", "instagram", "tiktok"], languages: p?.languages?.length ? p.languages : [brief?.language ?? "en"], windowDays: p?.windowDays ?? 90, videos: p?.videos ?? 300, creators: p?.creators ?? 40, finds: p?.finds ?? ["breakout", "steady", "rising", "mostViewed"], sizes: p?.sizes ?? ["small", "growing"], capUsd: p?.capUsd ?? 5 };
  };
  const [plan, setPlan] = useState<Plan>(fromSaved);
  useEffect(() => { setPlan(fromSaved()); }, [D.host, D.loaded]); // eslint-disable-line react-hooks/exhaustive-deps
  const on = topicsOf(brief).filter((t) => t.on !== false);
  const markets: string[] = (brief?.markets ?? []).filter((m: any) => m.on).map((m: any) => m.code);
  const tags = new Set(on.flatMap((t) => t.hashtags.map((h) => h.toLowerCase()))).size;
  const phrases = new Set(on.flatMap((t) => t.phrases.map((p) => p.toLowerCase()))).size;
  const [quote, setQuote] = useState<any>(null);
  const [qErr, setQErr] = useState<string | null>(null);
  const seq = useRef(0);
  const key = JSON.stringify({ plan, markets, tags, host: D.host });
  useEffect(() => {
    if (PROTO || !D.live) return;
    if (!plan.apps.length) { setQuote(null); return; }
    const mine = ++seq.current;
    const t = setTimeout(() => {
      quoteSearch({ ...plan, markets, tags }).then((q) => { if (mine === seq.current) { setQuote(q); setQErr(null); } }).catch((e) => { if (mine === seq.current) setQErr((e as Error).message); });
    }, 220);
    return () => clearTimeout(t);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (patch: Partial<Plan>) => setPlan((p) => ({ ...p, ...patch }));
  return { plan, set, markets, tags, phrases, quote: plan.apps.length ? quote : null, qErr };
}
type PlanState = ReturnType<typeof usePlan>;

// ================================================================ /search: Your search
function Section({ label, right, children, style }: { label: string; right?: ReactNode; children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="card" style={{ padding: 20, ...style }}>
      <div className="flex items-center justify-between gap-3" style={{ marginBottom: 14 }}><Label>{label}</Label>{right}</div>
      {children}
    </div>
  );
}

function Offer({ brief, commit, phone }: { brief: any; commit: (fn: (b: any) => void) => void; phone?: boolean }) {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState("");
  const box: CSSProperties = { minHeight: 44, borderRadius: 10, background: "#F0EFEA", padding: phone ? "10px 12px" : "10px 14px" };
  if (edit) return (
    <div style={{ ...box, background: "#fff", border: "1.5px solid #447D5D", boxShadow: "0 0 0 3px rgba(68,125,93,.16)" }}>
      <textarea autoFocus value={v} onChange={(e) => setV(e.target.value)} maxLength={600} rows={2} className="su-input"
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } if (e.key === "Escape") setEdit(false); }}
        onBlur={() => { const t = v.trim(); if (t && t !== brief?.offer) commit((b) => { b.offer = t; }); setEdit(false); }}
        style={{ width: "100%", border: 0, resize: "none", fontSize: 15, lineHeight: "22px", background: "transparent", fontFamily: "inherit" }} />
    </div>
  );
  return (
    <button type="button" onClick={() => { setV(brief?.offer ?? ""); setEdit(true); }} className="flex w-full items-center gap-3 text-left su-name" style={{ ...box, border: 0 }}>
      <span className="flex-1" style={{ fontSize: 15, lineHeight: "22px", color: brief?.offer ? "#0B0C0A" : "#7C7A72" }}>{brief?.offer || "Say what you sell in one line"}</span>
      <PencilSimple size={16} color="#7C7A72" />
    </button>
  );
}

function WhereChip({ icon, label, open, onClick }: { icon: ReactNode; label: string; open: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-2 whitespace-nowrap v12-hover" style={{ height: 36, padding: "0 10px", borderRadius: 10, border: `1px solid ${open ? "#0B0C0A" : "#E6E4DE"}`, background: "#fff", fontSize: 13, fontWeight: 500, maxWidth: "100%" }}>
      <span style={{ color: "#57564F", display: "inline-flex" }}>{icon}</span><span className="clamp1">{label}</span><CaretDown size={12} color="#7C7A72" />
    </button>
  );
}

function sizesLabel(sizes: string[]) {
  const picked = SIZES.filter(([id]) => sizes.includes(id));
  if (!picked.length || picked.length === SIZES.length) return "Any size";
  const lo = Math.min(...picked.map((s) => s[2])), hi = picked.some((s) => s[3] === null) ? null : Math.max(...picked.map((s) => s[3] as number));
  return lo === 0 ? `Under ${k(hi)} followers` : hi === null ? `Over ${k(lo)} followers` : `${k(lo)} to ${k(hi)} followers`;
}

function Where({ brief, commit, P }: { brief: any; commit: (fn: (b: any) => void) => void; P: PlanState }) {
  const [q, setQ] = useState("");
  const markets: any[] = brief?.markets ?? [];
  const on = markets.filter((m) => m.on);
  const mLabel = on.length ? on.map((m) => shortCountry(m.code, m.name)).join(", ") : "Anywhere";
  const found = q.trim().length >= 2 ? COUNTRIES.filter((c) => (c.name.toLowerCase().includes(q.toLowerCase()) || c.code.toLowerCase() === q.toLowerCase()) && !on.some((m) => m.code === c.code)).slice(0, 6) : [];
  const setMarket = (code: string, want: boolean) => commit((b) => {
    const m = (b.markets ?? []).find((x: any) => x.code === code);
    if (m) m.on = want;
    else if (want) b.markets = [...(b.markets ?? []), { code, name: COUNTRIES.find((c) => c.code === code)?.name ?? code, price: "", from: null, on: true }];
  });
  const langs = P.plan.languages;
  const lLabel = langs.map((l) => LANGS.find((x) => x[0] === l)?.[1] ?? l.toUpperCase()).join(", ");
  return (
    <div className="flex flex-wrap" style={{ gap: 8 }}>
      <Menu width={320} trigger={(open, t) => <WhereChip icon={<Globe size={15} />} label={mLabel} open={open} onClick={t} />}>
        {() => (
          <div>
            <Item on={!on.length} onClick={() => commit((b) => { for (const m of b.markets ?? []) m.on = false; })}>Anywhere</Item>
            {markets.map((m) => <Item key={m.code} on={m.on} onClick={() => setMarket(m.code, !m.on)} right={m.price ? <span className="mono clamp1" style={{ fontSize: 11, color: "#7C7A72", maxWidth: 110 }}>{m.price.split(" · ")[0]}</span> : null}>{COUNTRIES.find((c) => c.code === m.code)?.name ?? m.code}</Item>)}
            <div style={{ height: 1, background: "#E6E4DE", margin: "6px 4px 8px" }} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Add a country" className="su-input" style={{ width: "100%", height: 38, borderRadius: 10, border: "1px solid #D6D3CA", padding: "0 12px", fontSize: 14 }} />
            {found.map((c) => <Item key={c.code} onClick={() => { setMarket(c.code, true); setQ(""); }}>{c.name}</Item>)}
          </div>
        )}
      </Menu>
      <Menu width={240} trigger={(open, t) => <WhereChip icon={<Translate size={15} />} label={lLabel} open={open} onClick={t} />}>
        {() => <div>{LANGS.map(([id, name]) => <Item key={id} on={langs.includes(id)} onClick={() => { const next = langs.includes(id) ? langs.filter((l) => l !== id) : [...langs, id]; if (next.length) P.set({ languages: next }); }}>{name}</Item>)}</div>}
      </Menu>
      <Menu width={220} trigger={(open, t) => <WhereChip icon={<CalendarBlank size={15} />} label={WINDOWS.find((w) => w[0] === P.plan.windowDays)?.[1] ?? `Last ${P.plan.windowDays} days`} open={open} onClick={t} />}>
        {(close) => <div>{WINDOWS.map(([d, l]) => <Item key={d} on={P.plan.windowDays === d} onClick={() => { P.set({ windowDays: d }); close(); }}>{l}</Item>)}</div>}
      </Menu>
      <Menu width={260} trigger={(open, t) => <WhereChip icon={<UsersThree size={15} />} label={sizesLabel(P.plan.sizes)} open={open} onClick={t} />}>
        {() => <div>{SIZES.map(([id, l]) => <Item key={id} on={P.plan.sizes.includes(id)} onClick={() => { const s = P.plan.sizes; const next = s.includes(id) ? s.filter((x) => x !== id) : [...s, id]; if (next.length) P.set({ sizes: SIZES.map((x) => x[0]).filter((x) => next.includes(x)) }); }}>{l} followers</Item>)}</div>}
      </Menu>
    </div>
  );
}

// ---------------------------------------------------------------- topics
function TopicName({ t, edit, setEdit, ops }: { t: Topic; edit: boolean; setEdit: (b: boolean) => void; ops: Ops }) {
  const [v, setV] = useState(t.name);
  useEffect(() => { if (edit) setV(t.name); }, [edit]); // eslint-disable-line react-hooks/exhaustive-deps
  if (edit) return (
    <input autoFocus value={v} maxLength={48} className="su-input" onChange={(e) => setV(e.target.value)}
      onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") { setV(t.name); setEdit(false); } }}
      onBlur={() => { const n = v.trim(); if (n && n !== t.name) ops.rename(t.id, n); setEdit(false); }}
      style={{ width: "100%", height: 32, margin: "-6px 0 0 -9px", padding: "0 8px", borderRadius: 8, background: "#fff", border: "1.5px solid #447D5D", boxShadow: "0 0 0 3px rgba(68,125,93,.16)", fontSize: 14, fontWeight: 600, fontFamily: "inherit" }} />
  );
  return (
    <button type="button" onClick={() => setEdit(true)} className="su-name flex items-center gap-1.5 text-left" title="Rename" style={{ border: 0, background: "none", padding: "2px 6px", margin: "-2px -6px", borderRadius: 8, fontSize: 14, fontWeight: 600, lineHeight: "20px", color: t.on === false ? "#7C7A72" : "#0B0C0A", maxWidth: "100%" }}>
      <span style={{ overflowWrap: "anywhere" }}>{t.name}</span><span className="su-hover" style={{ display: "inline-flex" }}><PencilSimple size={13} color="#7C7A72" /></span>
    </button>
  );
}

function Suggestions({ t, ops }: { t: Topic; ops: Ops }) {
  const s = t.suggest;
  if (!s || (!s.phrases.length && !s.hashtags.length)) return null;
  return (
    <div className="flex flex-wrap items-center" style={{ gap: 6, marginTop: 2 }}>
      <span className="t-small" style={{ color: "#447D5D", fontWeight: 500, marginRight: 2 }}>Petri suggests</span>
      {s.phrases.map((p) => <button key={p} type="button" onClick={() => ops.addWord(t.id, "phrases", p)} className="su-add" style={{ border: 0, background: "none", padding: 0 }}><AddWord label={p} /></button>)}
      {s.hashtags.map((h) => <button key={h} type="button" onClick={() => ops.addWord(t.id, "hashtags", h)} className="su-add" style={{ border: 0, background: "none", padding: 0 }}><AddWord label={`#${h}`} /></button>)}
      <button type="button" onClick={() => ops.dropSuggest(t.id)} aria-label="Dismiss suggestions" className="su-ghost" style={{ border: 0, background: "none", width: 26, height: 26, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center", color: "#7C7A72" }}><X size={12} /></button>
    </div>
  );
}

function Words({ t, ops, kind, tail }: { t: Topic; ops: Ops; kind: WordKind; tail?: ReactNode }) {
  const full = t[kind].length >= 10 ? "Ten is the most for one topic" : null;
  return (
    <div className="flex flex-wrap items-center" style={{ gap: 6 }}>
      {kind === "phrases"
        ? <span className="inline-flex items-center gap-1" style={{ height: 26, padding: "0 2px" }} title="Searched on YouTube and TikTok"><PLogo p="youtube" s={14} /><PLogo p="tiktok" s={12} /></span>
        : <span className="inline-flex items-center" style={{ height: 26, padding: "0 3px" }} title="Searched on Instagram"><PLogo p="instagram" s={13} /></span>}
      {t[kind].map((w) => <Word key={w} tag={kind === "hashtags"} onRemove={() => ops.removeWord(t.id, kind, w)}>{w}</Word>)}
      <AddInput label={kind === "phrases" ? "phrase" : "hashtag"} tag={kind === "hashtags"} onAdd={(v) => ops.addWord(t.id, kind, v)} disabled={full} />
      {tail}
    </div>
  );
}

function SuggestBtn({ thinking, onSuggest }: { thinking: boolean; onSuggest: () => void }) {
  return (
    <button type="button" onClick={onSuggest} disabled={thinking} className="su-ghost inline-flex items-center gap-1.5 whitespace-nowrap" style={{ border: 0, background: "none", height: 28, padding: "0 8px", borderRadius: 8, fontSize: 13, fontWeight: 500, color: "#0B0C0A" }}>
      {thinking ? <><span className="live-dot" style={{ background: "#447D5D", width: 6, height: 6 }} />Suggesting</> : <><Sparkle size={14} color="#447D5D" weight="fill" />Suggest phrases</>}
    </button>
  );
}
function TrashBtn({ t, ops }: { t: Topic; ops: Ops }) {
  return <button type="button" onClick={() => ops.remove(t.id)} aria-label={`Remove topic ${t.name}`} title="Remove this topic" className="su-ghost inline-flex items-center" style={{ border: 0, background: "none", width: 28, height: 28, borderRadius: 8, justifyContent: "center", color: "#7C7A72" }}><Trash size={14} /></button>;
}
/** Phone: the open row's actions, always shown. */
function RowActions({ t, ops, thinking, onSuggest }: { t: Topic; ops: Ops; thinking: boolean; onSuggest: () => void; always?: boolean }) {
  return (
    <div className="flex flex-wrap items-center" style={{ gap: 4, marginTop: 8, marginLeft: -8 }}>
      <SuggestBtn thinking={thinking} onSuggest={onSuggest} />
      <button type="button" onClick={() => ops.star(t.id)} className="su-ghost inline-flex items-center gap-1" style={{ border: 0, background: "none", height: 36, padding: "0 8px", borderRadius: 8, fontSize: 13, color: t.star ? "#447D5D" : "#57564F" }}>
        <Star size={12} weight={t.star ? "fill" : "regular"} />{t.star ? "Leads" : "Lead"}
      </button>
      <TrashBtn t={t} ops={ops} />
    </div>
  );
}

function TopicRow({ t, first, ops, open, setOpen, thinking, failed, onSuggest }: { t: Topic; first?: boolean; ops: Ops; open: boolean; setOpen: (b: boolean) => void; thinking: boolean; failed?: string; onSuggest: () => void }) {
  const off = t.on === false;
  return (
    <div className="su-row flex items-start" style={{ gap: 14, padding: "12px 10px", margin: "0 -10px", borderTop: first ? "none" : "1px solid #E6E4DE", borderRadius: open ? 12 : 0, background: open ? "#F7F7F2" : undefined }}>
      <div style={{ paddingTop: 1 }}><Toggle on={!off} onClick={() => ops.toggle(t.id)} label={`Search ${t.name}`} /></div>
      <div style={{ width: 160, flexShrink: 0, paddingTop: 2 }}>
        <TopicName t={t} edit={open} setEdit={setOpen} ops={ops} />
        {!open && (
          <button type="button" onClick={() => ops.star(t.id)} title={t.star ? "Searched first. Click to stop" : "Search this topic first"} className={`su-ghost flex items-center gap-1 ${t.star ? "" : "su-hover"}`}
            style={{ border: 0, background: "none", height: 24, padding: "0 6px", margin: "2px 0 0 -6px", borderRadius: 6, fontSize: 12, lineHeight: "16px", color: t.star ? "#447D5D" : "#57564F", fontWeight: 500 }}>
            <Star size={11} weight={t.star ? "fill" : "regular"} />{t.star ? "Leads" : "Lead"}
          </button>
        )}
        <span className={`flex items-center ${thinking || open ? "" : "su-hover"}`} style={{ gap: 2, margin: "2px 0 0 -8px" }}>
          <SuggestBtn thinking={thinking} onSuggest={onSuggest} />
          <TrashBtn t={t} ops={ops} />
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col" style={{ gap: 6 }}>
        <div className="flex flex-col" style={{ gap: 6, opacity: off ? 0.45 : 1 }}>
          <Words t={t} ops={ops} kind="phrases" />
          <Words t={t} ops={ops} kind="hashtags" />
        </div>
        <Suggestions t={t} ops={ops} />
        {failed && <div className="t-small" style={{ color: "#8A5A3B" }}>{failed}</div>}
      </div>
    </div>
  );
}

/** Phone: a row folds to its first phrase; tap opens it with every word, the add chips and the actions. */
function MTopicRow({ t, first, ops, open, setOpen, thinking, failed, onSuggest }: { t: Topic; first?: boolean; ops: Ops; open: boolean; setOpen: (b: boolean) => void; thinking: boolean; failed?: string; onSuggest: () => void }) {
  const off = t.on === false;
  const [rename, setRename] = useState(false);
  const more = Math.max(0, t.phrases.length - 1) + t.hashtags.length;
  if (open) return (
    <div style={{ padding: 12, margin: "4px -12px", borderRadius: 12, background: "#F7F7F2" }}>
      <div className="flex items-center justify-between gap-3" style={{ marginBottom: 10 }}>
        <div className="min-w-0 flex-1" style={{ paddingLeft: rename ? 9 : 0, paddingTop: rename ? 6 : 0 }}><TopicName t={t} edit={rename} setEdit={setRename} ops={ops} /></div>
        <Toggle on={!off} onClick={() => ops.toggle(t.id)} label={`Search ${t.name}`} />
      </div>
      <div className="flex flex-col" style={{ gap: 6, opacity: off ? 0.45 : 1 }}>
        <Words t={t} ops={ops} kind="phrases" />
        <Words t={t} ops={ops} kind="hashtags" />
        <Suggestions t={t} ops={ops} />
        {failed && <div className="t-small" style={{ color: "#8A5A3B" }}>{failed}</div>}
      </div>
      <div className="flex items-center justify-between">
        <RowActions t={t} ops={ops} thinking={thinking} onSuggest={onSuggest} always />
        <button type="button" onClick={() => setOpen(false)} className="su-ghost" style={{ border: 0, background: "none", height: 36, padding: "0 10px", borderRadius: 8, fontSize: 13, fontWeight: 500, marginTop: 8 }}>Done</button>
      </div>
    </div>
  );
  return (
    <div style={{ padding: first ? "0 0 12px" : "12px 0", borderTop: first ? "none" : "1px solid #E6E4DE" }}>
      <div className="flex items-center justify-between gap-3" style={{ marginBottom: 8 }}>
        <button type="button" onClick={() => setOpen(true)} className="flex min-w-0 items-center gap-1.5 text-left" style={{ border: 0, background: "none", padding: 0, minHeight: 32, fontSize: 14, fontWeight: 600, lineHeight: "20px", color: off ? "#7C7A72" : "#0B0C0A" }}>
          <span className="clamp1">{t.name}</span>{t.star && <Star size={12} weight="fill" color="#447D5D" />}<PencilSimple size={13} color="#7C7A72" />
        </button>
        <Toggle on={!off} onClick={() => ops.toggle(t.id)} label={`Search ${t.name}`} />
      </div>
      <button type="button" onClick={() => setOpen(true)} className="flex flex-wrap text-left" style={{ gap: 6, border: 0, background: "none", padding: 0, opacity: off ? 0.45 : 1 }}>
        {t.phrases.slice(0, 1).map((p) => <Word key={p}>{p}</Word>)}
        {!t.phrases.length && <Word style={{ background: "transparent", border: "1px dashed #D6D3CA", color: "#57564F" }}>Add a phrase</Word>}
        {more > 0 && <Word style={{ background: "transparent", border: "1px solid #E6E4DE", color: "#57564F" }}>+{more}</Word>}
      </button>
    </div>
  );
}

function AddTopic({ brief, ops, onAdded, phone }: { brief: any; ops: Ops; onAdded: (id: string) => void; phone?: boolean }) {
  const [v, setV] = useState("");
  const topics = topicsOf(brief);
  const used = new Set(topics.flatMap((t) => [t.name.toLowerCase(), (t.feature ?? "").toLowerCase()]));
  const quick = ((brief?.features ?? []) as any[]).filter((f) => f.name && !used.has(f.name.toLowerCase())).sort((a, b) => Number(!!b.star) - Number(!!a.star)).slice(0, 3);
  const full = topics.length >= 24;
  const add = (name: string, feature?: any) => { if (!name.trim() || full) return; onAdded(ops.add(name, feature)); setV(""); };
  return (
    <div className="flex items-start" style={{ gap: phone ? 10 : 14, padding: phone ? "14px 0 0" : "14px 0 2px", borderTop: "1px solid #E6E4DE", marginTop: phone ? 4 : 0 }}>
      {!phone && <span style={{ width: 34, height: 36, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><span style={{ width: 22, height: 22, borderRadius: 99, border: "1px dashed #D6D3CA", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "#57564F" }}><Plus size={11} weight="bold" /></span></span>}
      <div className="min-w-0 flex-1">
        <form onSubmit={(e) => { e.preventDefault(); add(v); }} className="flex items-center gap-2" style={{ maxWidth: phone ? undefined : 420 }}>
          <input value={v} onChange={(e) => setV(e.target.value)} maxLength={48} disabled={full} placeholder={full ? "24 topics is the most" : "A topic, like ‘splitting rent’"} className="su-input"
            style={{ flex: 1, minWidth: 0, height: phone ? 44 : 36, padding: "0 12px", borderRadius: 10, border: "1px solid #D6D3CA", background: "#fff", fontSize: 14 }} />
          {v.trim() && <Btn kind="secondary" size="sm" style={{ height: phone ? 44 : 36 }}>Add</Btn>}
        </form>
        {quick.length > 0 && (
          <div className="flex flex-wrap items-center" style={{ gap: 6, marginTop: 10 }}>
            <span className="t-small faint" style={{ marginRight: 2 }}>From your site</span>
            {quick.map((f) => <button key={f.name} type="button" onClick={() => add(f.name, f)} className="su-add" style={{ border: 0, background: "none", padding: 0 }}><AddWord label={f.name} /></button>)}
          </div>
        )}
      </div>
    </div>
  );
}

function Topics({ brief, ops, phone }: { brief: any; ops: Ops; phone?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const [thinking, setThinking] = useState<string | null>(null);
  const [failed, setFailed] = useState<Record<string, string>>({});
  const topics = topicsOf(brief);
  async function suggest(t: Topic) {
    setThinking(t.id);
    setFailed(({ [t.id]: _drop, ...rest }) => rest);
    try {
      const what = ((brief?.features ?? []) as any[]).find((f) => f.name === t.feature)?.what;
      const s: any = await suggestTopic({ name: t.name, phrases: t.phrases, hashtags: t.hashtags, what } as any);
      if (s?.phrases?.length || s?.hashtags?.length) ops.setSuggest(t.id, s);
      else setFailed((f) => ({ ...f, [t.id]: "Nothing new to suggest for this topic" }));
    } catch (e) { setFailed((f) => ({ ...f, [t.id]: (e as Error).message })); }
    finally { setThinking(null); }
  }
  const Row = phone ? MTopicRow : TopicRow;
  return (
    <>
      {!topics.length && <div className="t-small muted" style={{ padding: "4px 0 14px" }}>No topics yet. Add one, or start from your site.</div>}
      {topics.map((t, i) => <Row key={t.id} t={t} first={i === 0} ops={ops} open={open === t.id} setOpen={(b) => setOpen(b ? t.id : null)} thinking={thinking === t.id} failed={failed[t.id]} onSuggest={() => suggest(t)} />)}
      <AddTopic brief={brief} ops={ops} onAdded={setOpen} phone={phone} />
    </>
  );
}

// ---------------------------------------------------------------- what counts
const COUNT_KINDS: { kind: Kind; key: string }[] = [{ kind: "breakout", key: "breakout" }, { kind: "steady", key: "steady" }, { kind: "rising", key: "rising" }, { kind: "most", key: "mostViewed" }];
function ruleOf(kind: Kind) {
  const r = D.finds?.rules ?? { steadyShare: 0.8, window: 10, risingBy: 1.5 };
  const over = D.search?.rule?.over ?? 5;
  return kind === "breakout" ? `${over}× their average or more` : kind === "steady" ? `${Math.round(r.steadyShare * r.window)} of ${r.window} above half their average` : kind === "rising" ? `Last ${r.window} at ${r.risingBy}× the ${r.window} before` : "Biggest on your topics";
}
/** A real creator whose posts show the rule: this site's own finds, else the ones Petri's showcase search found. */
function exampleOf(kind: Kind, all: Find[]): { f: Find; n: number } {
  const own = kind === "rising" ? all.find((f) => f.kind === "rising" && f.hist.length >= 20) : kind === "most" ? all.find((f) => f.kind === "most" && f.views != null && f.views === Math.max(...f.hist)) : all.find((f) => f.kind === kind && f.hist.length >= 10);
  return own ? { f: own, n: kind === "rising" ? 20 : 10 } : EXAMPLE[kind];
}
function CountTile({ kind, keyName, P, all }: { kind: Kind; keyName: string; P: PlanState; all: Find[] }) {
  const [ref, w] = useBoxWidth<HTMLDivElement>(200);
  const on = P.plan.finds.includes(keyName);
  const ex = exampleOf(kind, all);
  const flip = () => { const f = P.plan.finds; const next = on ? f.filter((x) => x !== keyName) : [...f, keyName]; if (next.length) P.set({ finds: COUNT_KINDS.map((c) => c.key).filter((x) => next.includes(x)) }); };
  return (
    <div style={{ border: "1px solid #E6E4DE", borderRadius: 12, padding: 14, opacity: on ? 1 : 0.55 }}>
      <div className="flex items-center justify-between"><KindChip kind={kind} size="sm" /><Toggle on={on} size="sm" onClick={flip} label={`Count ${kind}`} /></div>
      <div ref={ref} style={{ marginTop: 14 }}>{ex && <KindBars f={ex.f} n={ex.n} w={w} h={34} />}</div>
      <div className="mono" style={{ fontSize: 11, lineHeight: "15px", color: "#57564F", marginTop: 10 }}>{ruleOf(kind)}</div>
    </div>
  );
}
function Counts({ P, cols }: { P: PlanState; cols: number }) {
  const all = useMemo(() => (D.live ? findsList() : []), [D.finds]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: cols === 2 ? 8 : 12 }}>{COUNT_KINDS.map((c) => <CountTile key={c.kind} kind={c.kind} keyName={c.key} P={P} all={all} />)}</div>;
}

// ---------------------------------------------------------------- this search (the quote)
function Dots({ per, apps, cols = 30, s = 6.6, g = 4 }: { per: any; apps: string[]; cols?: number; s?: number; g?: number }) {
  const total = apps.reduce((t, a) => t + (per?.[a]?.videos ?? 0), 0);
  const scale = total > 300 ? 300 / total : 1;
  const dots: string[] = [];
  for (const a of apps) for (let i = 0; i < Math.round((per?.[a]?.videos ?? 0) * scale); i++) dots.push(SWATCH[a]);
  if (!dots.length) return null;
  const rows = Math.ceil(dots.length / cols);
  const W = cols * s + (cols - 1) * g, H = rows * s + (rows - 1) * g;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ display: "block", width: "100%", maxWidth: W, height: "auto" }}>
      {dots.map((c, i) => { const col = Math.floor(i / rows), row = i % rows; return <rect key={i} x={col * (s + g)} y={row * (s + g)} width={s} height={s} rx={s / 2} fill={c} />; })}
    </svg>
  );
}

function useApifyLeft(want: boolean) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!want || PROTO) return;
    let stop = false;
    api("/api/apify/balance").then((b: any) => { if (!stop && Number.isFinite(b?.leftUsd)) setLeft(b.leftUsd); }).catch(() => {});
    return () => { stop = true; };
  }, [want]);
  return left;
}

function Summary({ P, layout, onStart, starting, startErr, blocked }: { P: PlanState; layout: "side" | "row" | "phone"; onStart: () => void; starting: boolean; startErr: string | null; blocked: string | null }) {
  const nav = useNavigate();
  const A = useApps();
  const q = P.quote;
  const per = q?.per ?? {};
  const onApps = P.plan.apps;
  const paid = onApps.filter((a) => (per[a]?.usd ?? 0) > 0).map((a) => APP_NAME[a]);
  const apifyLeft = useApifyLeft(A.ok("instagram") && (onApps.includes("instagram") || onApps.includes("tiktok")));
  const running = D.status?.search === "running";
  const toggleApp = (a: string) => { const next = onApps.includes(a) ? onApps.filter((x) => x !== a) : [...onApps, a]; P.set({ apps: APPS.filter((x) => next.includes(x)) }); };
  const depth = DEPTHS.find((d) => d[2] === P.plan.videos && d[3] === P.plan.creators);
  const head = (
    <Menu width={300} trigger={(open, t) => (
      <button type="button" onClick={t} className="text-left" style={{ border: 0, background: "none", padding: 0, marginTop: 10 }}>
        <span className="t-big" style={{ textWrap: "balance" } as CSSProperties}>About {num(P.plan.videos)} videos and <span style={{ whiteSpace: "nowrap" }}>{num(P.plan.creators)} creators<CaretDown size={16} color="#7C7A72" style={{ display: "inline-block", marginLeft: 8, verticalAlign: "middle", transform: open ? "rotate(180deg)" : undefined }} /></span></span>
      </button>
    )}>
      {(close) => <div>{DEPTHS.map(([id, name, v, c]) => <Item key={id} on={depth?.[0] === id} onClick={() => { P.set({ videos: v, creators: c }); close(); }} right={<span className="mono" style={{ fontSize: 12, color: "#57564F" }}>{money(q?.depths?.[id])}</span>}><span style={{ fontWeight: 500 }}>{name}</span><span className="t-small muted"> · {num(v)} videos, {num(c)} creators</span></Item>)}</div>}
    </Menu>
  );
  const rows = (
    <div className="flex flex-col" style={{ gap: 4 }}>
      {APPS.map((a) => {
        const on = onApps.includes(a);
        const p = per[a];
        const noTags = a === "instagram" && on && p?.hashtags === 0;
        return (
          <div key={a} className="flex items-center gap-2" style={{ minHeight: 36, fontSize: 14, color: on ? "#0B0C0A" : "#7C7A72" }}>
            <span style={{ width: 8, height: 8, borderRadius: 99, background: on ? SWATCH[a] : "transparent", border: on ? "none" : "1px solid #D6D3CA", flexShrink: 0 }} />
            <span style={{ opacity: on ? 1 : 0.45, display: "inline-flex" }}><PLogo p={a} s={16} /></span>
            <span style={{ fontWeight: 500, width: 76, flexShrink: 0 }}>{APP_NAME[a]}</span>
            <span className="mono min-w-0 flex-1 clamp1" style={{ fontSize: 12, color: "#57564F" }}>
              {!on ? "Off" : A.known && !A.ok(a) ? <a href={authorizeUrl(location.pathname)} style={{ color: "#8A5A3B", fontFamily: "Instrument Sans", fontSize: 13 }}>Connect {OWNER[a]}</a> : noTags ? <span style={{ color: "#8A5A3B" }}>No hashtags on</span> : p ? (a === "instagram" && p.hashtags ? plural(p.hashtags, "hashtag") : `${num(p.videos)} videos`) : "…"}
            </span>
            <span className="mono" style={{ fontSize: 13, width: 48, textAlign: "right", color: "#0B0C0A" }}>{on && p ? money(p.usd) : ""}</span>
            <Toggle on={on} size="sm" onClick={() => toggleApp(a)} label={`Search ${APP_NAME[a]}`} />
          </div>
        );
      })}
    </div>
  );
  const total = q?.usd ?? 0;
  const foot = (
    <>
      <div style={{ height: 1, background: "#E6E4DE", margin: "16px 0 12px" }} />
      {total > 0 && <div className="flex items-baseline justify-between"><span style={{ fontSize: 15, fontWeight: 600 }}>Total</span><span className="mono" style={{ fontSize: 17, fontWeight: 500 }}>{money(total)}</span></div>}
      <div className="t-small muted" style={{ marginTop: 4 }}>
        {q ? <>About {q.minutes} min · </> : null}stops at{" "}
        <Menu width={180} trigger={(open, t) => <button type="button" onClick={t} className="mono" style={{ border: 0, background: open ? "#F0EFEA" : "none", padding: "0 3px", borderRadius: 6, fontSize: 12, color: "#0B0C0A", textDecoration: "underline dotted", textUnderlineOffset: 3 }}>${P.plan.capUsd}</button>}>
          {(close) => <div>{CAPS.map((c) => <Item key={c} on={P.plan.capUsd === c} onClick={() => { P.set({ capUsd: c }); close(); }}><span className="mono">${c}</span></Item>)}</div>}
        </Menu>
        {paid.length ? <> · {paid.join(" and ")} on your Apify</> : null}
      </div>
      {apifyLeft != null && paid.length > 0 && apifyLeft < 0.5 && <div className="t-small" style={{ color: "#8A5A3B", marginTop: 6 }}>Apify has <span className="mono">{money(apifyLeft) || "$0.00"}</span> left this month and needs <span className="mono">$0.50</span> a run, so {paid.join(" and ")} would be skipped. <a href="https://console.apify.com/billing" target="_blank" rel="noreferrer" style={{ color: "#447D5D", fontWeight: 500 }}>Top up Apify</a></div>}
      {apifyLeft != null && paid.length > 0 && apifyLeft >= 0.5 && apifyLeft < Math.min(total, P.plan.capUsd) && <div className="t-small" style={{ color: "#8A5A3B", marginTop: 6 }}>Apify has <span className="mono">{money(apifyLeft)}</span> left this month, so Petri stops there</div>}
      {P.qErr && <div className="t-small" style={{ color: "#B42318", marginTop: 6 }}>Couldn't price this search: {P.qErr}</div>}
      {layout !== "phone" && (
        <div style={{ marginTop: 18 }}>
          {running ? <Btn full size="lg" arrow onClick={() => nav(to("/searching"))}>Watch the search</Btn>
            : <Btn full size="lg" cost={starting ? undefined : money(total)} onClick={onStart} style={{ opacity: blocked || starting ? 0.55 : 1 }}>{starting ? "Starting" : "Start search"}</Btn>}
        </div>
      )}
      {(blocked || startErr) && <div className="t-small" style={{ color: startErr ? "#B42318" : "#57564F", marginTop: 8 }}>{startErr ?? blocked}</div>}
    </>
  );
  if (layout === "row") return (
    <div className="card" style={{ padding: 24 }}>
      <div className="flex flex-wrap" style={{ gap: 28 }}>
        <div style={{ flex: "1 1 260px", minWidth: 0 }}><Label>This search</Label>{head}<div style={{ marginTop: 18, maxWidth: 320 }}><Dots per={per} apps={onApps} /></div></div>
        <div style={{ flex: "1 1 300px", minWidth: 0 }}>{rows}{foot}</div>
      </div>
    </div>
  );
  return (
    <div className="card" style={{ width: layout === "side" ? 360 : "auto", flexShrink: 0, padding: layout === "phone" ? 16 : 24, position: layout === "side" ? "sticky" : "relative", top: layout === "side" ? 24 : undefined }}>
      <Label>This search</Label>
      {head}
      <div style={{ marginTop: 18 }}><Dots per={per} apps={onApps} /></div>
      <div style={{ marginTop: 18 }}>{rows}</div>
      {foot}
    </div>
  );
}

/** Everything /search needs, desktop and phone alike. */
function useSearchPage() {
  useD();
  const nav = useNavigate();
  const E = useEditor();
  const ops = useTopics(E.commit);
  const P = usePlan(E.brief);
  const [starting, setStarting] = useState(false);
  const [startErr, setStartErr] = useState<string | null>(null);
  const blocked = !E.brief ? "Read your site first" : !P.plan.apps.length ? "Turn on at least one app" : P.phrases + P.tags === 0 ? "Turn on a topic with a phrase or a hashtag first" : null;
  async function start() {
    if (blocked || starting) return;
    setStarting(true); setStartErr(null);
    try {
      await E.flush();
      await startSearch({ ...P.plan, markets: P.markets });
      nav(to("/searching"));
    } catch (e) { setStartErr((e as Error).message); }
    finally { setStarting(false); }
  }
  return { E, ops, P, start, starting, startErr, blocked };
}

function SavedNote({ state, error }: { state: string; error: string | null }) {
  if (state === "error") return <span className="t-tiny" style={{ color: "#B42318" }}>Not saved: {error}</span>;
  if (state === "saving") return <span className="t-tiny faint">Saving</span>;
  if (state === "saved") return <span className="t-tiny" style={{ color: "#447D5D" }}>Saved</span>;
  return null;
}

function NoBrief({ phone }: { phone?: boolean }) {
  const nav = useNavigate();
  const reading = D.status?.read === "running";
  return (
    <div style={{ position: "relative", overflow: "hidden", minHeight: phone ? 420 : 480, borderRadius: phone ? 0 : 24, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 24 }}>
      <Ascii name="magnifier" tone="ink" size={phone ? 300 : 420} opacity={0.1} style={{ left: "50%", top: "50%", transform: "translate(-50%,-50%)" }} />
      <div style={{ position: "relative" }}>
        <div className="serif" style={{ fontSize: phone ? 28 : 34, lineHeight: 1.15 }}>{reading ? "Reading your site" : "Read your site first"}</div>
        <div style={{ marginTop: 20, display: "inline-flex" }}><Btn arrow onClick={() => nav(to("/read"))}>{reading ? "Watch the read" : "Read your site"}</Btn></div>
      </div>
    </div>
  );
}

function SearchDesk() {
  useD();
  const vw = useWidth();
  const S = useSearchPage();
  if (!ready()) return <Loading nav="search" />;
  const side = vw >= 1360;
  const topicsOn = topicsOf(S.E.brief).filter((t) => t.on !== false).length;
  const head = <Header eyebrow="Set up" title="Your search" lead="What Petri looks for, where, and what it costs" actions={<SavedNote state={S.E.state} error={S.E.error} />} />;
  if (!S.E.brief) return <Frame nav="search"><SetupCSS /><LiveCSS />{head}<NoBrief /></Frame>;
  const summary = <Summary P={S.P} layout={side ? "side" : "row"} onStart={S.start} starting={S.starting} startErr={S.startErr} blocked={S.blocked} />;
  const pages = D.scan?.pages?.filter((p: any) => p.status === "read").length ?? 0;
  const left = (
    <div className="flex min-w-0 flex-1 flex-col" style={{ gap: 16 }}>
      {!side && summary}
      <Section label="What you sell" right={pages ? <span className="t-tiny faint">from {plural(pages, "page")}</span> : undefined}>
        <Offer brief={S.E.brief} commit={S.E.commit} />
        <div style={{ marginTop: 10 }}><Where brief={S.E.brief} commit={S.E.commit} P={S.P} /></div>
      </Section>
      <Section label="Topics" right={<span className="t-tiny faint flex items-center gap-1.5">{topicsOn} on · <PLogo p="youtube" s={11} /><PLogo p="tiktok" s={10} />{S.P.phrases} phrases · <PLogo p="instagram" s={11} />{S.P.tags} hashtags</span>}>
        <Topics brief={S.E.brief} ops={S.ops} />
      </Section>
    </div>
  );
  return (
    <Frame nav="search">
      <SetupCSS /><LiveCSS />
      {head}
      <div className="flex" style={{ gap: 24, marginTop: 20, alignItems: "flex-start" }}>{left}{side && summary}</div>
      <Section label="What counts" right={<span className="t-tiny faint">read from each creator's last 30 posts</span>} style={{ marginTop: 16 }}>
        <Counts P={S.P} cols={vw - 328 >= 900 ? 4 : 2} />
      </Section>
    </Frame>
  );
}

function SearchPhone() {
  useD();
  const nav = useNavigate();
  const S = useSearchPage();
  if (!ready()) return <Loading nav="search" phone />;
  const running = D.status?.search === "running";
  const total = S.P.quote?.usd ?? 0;
  const bottom = !S.E.brief ? undefined : running ? <Btn full size="lg" arrow onClick={() => nav(to("/searching"))}>Watch the search</Btn>
    : <Btn full size="lg" cost={S.starting ? undefined : money(total)} onClick={S.start} style={{ opacity: S.blocked || S.starting ? 0.55 : 1 }}>{S.starting ? "Starting" : "Start search"}</Btn>;
  const topicsOn = topicsOf(S.E.brief).filter((t) => t.on !== false).length;
  return (
    <MFrame bottom={bottom}>
      <SetupCSS /><LiveCSS />
      <PhoneHead title="Your search" right={<div style={{ paddingBottom: 8 }}><SavedNote state={S.E.state} error={S.E.error} /></div>} />
      {!S.E.brief ? <NoBrief phone /> : (
        <div className="flex flex-col" style={{ padding: "0 16px 24px", gap: 12 }}>
          <Summary P={S.P} layout="phone" onStart={S.start} starting={S.starting} startErr={S.startErr} blocked={S.blocked} />
          <Section label="What you sell" style={{ padding: 16 }}><Offer brief={S.E.brief} commit={S.E.commit} phone /><div style={{ marginTop: 10 }}><Where brief={S.E.brief} commit={S.E.commit} P={S.P} /></div></Section>
          <Section label="Topics" right={<span className="t-tiny faint flex items-center gap-1">{topicsOn} on · <Star size={10} weight="fill" color="#447D5D" />leads</span>} style={{ padding: 16 }}>
            <Topics brief={S.E.brief} ops={S.ops} phone />
          </Section>
          <Section label="What counts" style={{ padding: 16 }}><Counts P={S.P} cols={2} /></Section>
        </div>
      )}
    </MFrame>
  );
}

function SearchPage() { useLive(); return <Pick d={() => <SearchDesk />} m={() => <SearchPhone />} />; }

// ================================================================ /searching: the live wall, then the payoff
type Tile = { id: string; platform: string; poster: string | null; views: number | null; name: string; kept: boolean; why: string | null; over?: number | null; kind?: Kind | null; measuring?: boolean };
type LaneV = { app: string; status: string; detail?: string | null; found: number; onTopic: number; measured: number; toMeasure: number; usd: number; error: string | null; fix: string | null; note: string | null; finds: number; byKind: Record<string, number>; tiles: Tile[] };
const sum = (ls: LaneV[], f: (l: LaneV) => number) => ls.reduce((t, l) => t + (f(l) || 0), 0);
const troubled = (l: LaneV) => ["failed", "skipped", "stopped", "not connected"].includes(l.status);

/** The search as the page draws it: running (the job's progress), done (the saved search), or neither. */
function useSearchView() {
  useD();
  const job = D.status?.searchJob ?? null;
  const running = D.status?.search === "running";
  const P = running ? job?.progress ?? null : null;
  const failedJob = !running && job?.status === "failed" ? job : null;
  const byVideo = useMemo(() => { const m = new Map<string, Kind>(); if (D.live) for (const f of feed()) if (f.videoId) m.set(f.videoId, f.kind); return m; }, [D.videos]); // eslint-disable-line react-hooks/exhaustive-deps
  let lanes: LaneV[] = [];
  if (running && P) {
    lanes = Object.entries(P.lanes ?? {}).filter(([, l]: any) => l.status !== "off").map(([app, l]: any) => ({
      app, status: l.status, detail: l.detail, found: l.found ?? 0, onTopic: l.onTopic ?? 0, measured: l.measured ?? 0, toMeasure: l.toMeasure ?? 0, usd: l.usd ?? 0,
      error: l.error ?? null, fix: l.fix ?? null, note: l.status === "skipped" || l.status === "stopped" ? l.detail ?? null : null, finds: 0, byKind: {},
      tiles: ((l.recent ?? []) as any[]).map((r) => ({ ...r, measuring: r.kept && l.status === "measuring" })).reverse(),
    }));
  } else if (!running && D.search) {
    const F = D.finds ?? {};
    lanes = Object.entries(D.search.apps ?? {}).filter(([, a]: any) => a.status && a.status !== "off").map(([app, a]: any) => {
      const byKind: Record<string, number> = { breakout: 0, steady: 0, rising: 0 };
      for (const kd of ["breakout", "steady", "rising"]) byKind[kd] = ((F[kd] ?? []) as any[]).filter((x) => x.platform === app).length;
      const kept: Tile[] = ((D.videos ?? []) as any[]).filter((v) => v.platform === app && v.poster).map((v) => ({ id: v.id, platform: app, poster: v.poster, views: v.views, name: v.name, kept: true, why: null, over: v.over, kind: byVideo.get(v.id) ?? null }));
      const out: Tile[] = ((D.search.dropped ?? []) as any[]).filter((d) => d.platform === app).map((d, i) => ({ id: `out-${app}-${i}`, platform: app, poster: null, views: d.views, name: d.name, kept: false, why: d.why }));
      const tiles: Tile[] = []; let i = 0, j = 0;
      while (i < kept.length || j < out.length) { if (i < kept.length) tiles.push(kept[i++]); if (i < kept.length) tiles.push(kept[i++]); if (j < out.length) tiles.push(out[j++]); }
      return { app, status: a.status, found: a.found ?? 0, onTopic: a.onTopic ?? 0, measured: a.measured ?? 0, toMeasure: a.measured ?? 0, usd: a.usd ?? 0, error: a.error ?? null, fix: a.fix ?? null, note: a.note ?? null, finds: byKind.breakout + byKind.steady + byKind.rising, byKind, tiles };
    });
  }
  lanes.sort((a, b) => APPS.indexOf(a.app as any) - APPS.indexOf(b.app as any));
  const mode: "running" | "done" | "none" = running ? "running" : D.search ? "done" : "none";
  return { mode, job, P, failedJob, lanes };
}

/** What happened, what was kept, and the one fix, in one line (petri-design §7). */
function laneSays(l: LaneV) {
  const name = APP_NAME[l.app];
  const cause = l.error ?? l.note ?? (l.status === "not connected" ? `${OWNER[l.app]} isn't connected on One` : l.status === "stopped" ? "It reached your limit" : "It stopped early");
  const happened = l.found ? `${name} stopped after ${plural(l.found, "video")}.` : `${name} didn't start.`;
  const kept = l.found ? `Kept ${num(l.onTopic)} on topic${l.measured ? `, ${plural(l.measured, "creator")} measured` : ""}.` : "Nothing was kept.";
  return `${happened} ${cause.replace(/\.$/, "")}. ${kept}`;
}
function LaneFix({ l, dark, size = "sm" }: { l: LaneV; dark?: boolean; size?: "sm" | "md" }) {
  const nav = useNavigate();
  const [price, setPrice] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const retryTikTok = l.app === "tiktok" && l.fix === "retry";
  useEffect(() => { if (!retryTikTok || PROTO) return; quoteMore({ add: ["tiktok"] }).then((q: any) => setPrice(q?.options?.tiktok?.available ? q.options.tiktok.usd : null)).catch(() => setPrice(null)); }, [retryTikTok]);
  const back = typeof location !== "undefined" ? location.pathname : "/searching";
  const owner = l.app === "youtube" ? "YouTube" : OWNER[l.app];
  let el: ReactNode = null;
  if (l.fix === "connect" || l.fix === "reconnect" || l.status === "not connected") el = <Btn kind="secondary" dark={dark} size={size} onClick={() => location.assign(authorizeUrl(back))}>{l.fix === "reconnect" ? `Reconnect ${owner}` : `Connect ${owner}`}</Btn>;
  else if (retryTikTok && price != null) el = <Btn kind="secondary" dark={dark} size={size} cost={money(price)} onClick={async () => { setBusy(true); setErr(null); try { await searchMore({ add: ["tiktok"] }); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); } }}>{busy ? "Starting" : "Retry TikTok"}</Btn>;
  else if (l.fix === "apify") el = <a href="https://console.apify.com/billing" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5" style={{ fontSize: 13, fontWeight: 500, color: dark ? "#9BE3BF" : "#447D5D", textDecoration: "none" }}>Top up Apify<ArrowSquareOut size={13} /></a>;
  else if (l.fix === "wait") el = <span className="t-small" style={{ color: dark ? "#A8A69E" : "#57564F" }}>Try again tomorrow</span>;
  else if (l.fix === "credits") el = <span className="t-small" style={{ color: dark ? "#A8A69E" : "#57564F" }}>Add {owner} credits, then search again</span>;
  else if (l.fix === "limit") el = <Btn kind="secondary" dark={dark} size={size} onClick={() => nav(to("/search"))}>Raise your limit</Btn>;
  else el = <Btn kind="secondary" dark={dark} size={size} onClick={() => nav(to("/search"))}>Search again</Btn>;
  return <span className="inline-flex flex-wrap items-center gap-2">{el}{err && <span className="t-small" style={{ color: dark ? "#F7F7F2" : "#B42318" }}>{err}</span>}</span>;
}

function KeptTile({ t, w }: { t: Tile; w: number }) {
  const isFind = t.kind === "breakout" || t.kind === "steady" || t.kind === "rising";
  const asFind = { kind: (t.kind ?? "most") as Kind, platform: t.platform, poster: t.poster, views: t.views, hist: [], id: t.id, name: t.name, handle: "", line: "", short: "" } as Find;
  return (
    <div style={{ flexShrink: 0 }}>
      <div style={{ position: "relative" }}>
        <Cover f={asFind} w={w} chip={isFind} views={false} style={t.measuring ? { outline: "1.5px dashed #9BE3BF", outlineOffset: 2 } : undefined} />
        <div style={{ position: "absolute", left: 6, right: 6, bottom: 6 }}>
          {t.measuring ? <span className="inline-flex items-center gap-1.5 whitespace-nowrap" style={{ height: 20, padding: "0 7px", borderRadius: 6, fontSize: 11, fontWeight: 500, background: "rgba(11,12,10,.72)", color: "#9BE3BF" }}><span className="live-dot" style={{ width: 6, height: 6 }} />Measuring</span>
            : t.over != null ? <span className="mono inline-flex items-center whitespace-nowrap" style={{ height: 20, padding: "0 7px", borderRadius: 6, fontSize: 11, background: isFind ? "#F7F7F2" : "rgba(11,12,10,.66)", color: isFind ? "#0B0C0A" : "#F7F7F2" }}>{times(t.over)}{w >= 90 ? " avg" : ""}</span> : null}
        </div>
      </div>
      <div className="mono clamp1" style={{ width: w, fontSize: 11, lineHeight: "14px", color: "#A8A69E", marginTop: 6 }}>{k(t.views)} views</div>
    </div>
  );
}
function OutTile({ t, w }: { t: Tile; w: number }) {
  return (
    <div style={{ flexShrink: 0, width: w }}>
      <div style={{ width: w, height: Math.round((w * 16) / 9), borderRadius: 12, border: "1px dashed rgba(247,247,242,.16)", background: "rgba(247,247,242,.03)", padding: 8, display: "flex", flexDirection: "column", opacity: 0.85 }}>
        <span style={{ opacity: 0.4, display: "inline-flex" }}><PLogo p={t.platform} s={13} white /></span>
        <div className="clamp2" style={{ fontSize: 12, lineHeight: "16px", fontWeight: 600, color: "rgba(247,247,242,.5)", marginTop: "auto" }}>{t.name}</div>
        <div className="clamp3" style={{ fontSize: 11, lineHeight: "14px", color: "rgba(247,247,242,.4)", marginTop: 4 }}>{t.why}</div>
      </div>
      <div className="mono clamp1" style={{ fontSize: 11, lineHeight: "14px", color: "rgba(247,247,242,.3)", marginTop: 6 }}>Left out</div>
    </div>
  );
}
function LaneStrip({ l, w, live }: { l: LaneV; w: number; live: boolean }) {
  const fade: CSSProperties = { WebkitMaskImage: "linear-gradient(90deg, #000 80%, transparent)", maskImage: "linear-gradient(90deg, #000 80%, transparent)" };
  if (!l.tiles.length) return (
    <div className="flex items-center gap-2" style={{ height: 40, marginTop: 10, fontSize: 13, color: "#A8A69E" }}>{live && !troubled(l) && <span className="live-dot" style={{ width: 6, height: 6 }} />}{l.detail ?? (live ? "Waiting" : "No covers kept")}</div>
  );
  return (
    <div className="flex no-scrollbar" style={{ gap: 8, overflowX: PROTO ? "hidden" : "auto", marginTop: 10, paddingBottom: 2, ...fade }}>
      {l.tiles.slice(0, 24).map((t, i) => <div key={`${t.id}-${i}`} className={live && i < 3 ? "su-slide" : undefined}>{t.kept ? <KeptTile t={t} w={w} /> : <OutTile t={t} w={w} />}</div>)}
    </div>
  );
}

function Funnel({ lanes, live, spent }: { lanes: LaneV[]; live: boolean; spent: number }) {
  const cells: [ReactNode, string, boolean?][] = [
    [num(sum(lanes, (l) => l.found)), "found"],
    [num(sum(lanes, (l) => l.onTopic)), "on your topics"],
    [<>{num(live ? sum(lanes, (l) => l.measured) : (D.creators as any[])?.length || sum(lanes, (l) => l.measured))}{live && <span style={{ color: "#A8A69E", fontSize: 15 }}> of {num(sum(lanes, (l) => l.toMeasure))}</span>}</>, "creators measured"],
  ];
  if (!live) cells.push([num(sum(lanes, (l) => l.finds)), "finds", true]);
  return (
    <div className="flex flex-wrap items-end" style={{ columnGap: 28, rowGap: 14 }}>
      <div className="flex items-center gap-2" style={{ paddingBottom: 4, minWidth: 120 }}>{live && <span className="live-dot" />}<span className="t-label" style={{ color: "#A8A69E" }}>{live ? "All apps, live" : "All apps"}</span></div>
      {cells.map(([v, l, mint], i) => (
        <div key={i}>
          <div className="mono" style={{ fontSize: 22, lineHeight: "28px", fontWeight: 500, color: mint ? "#9BE3BF" : "#F7F7F2" }}>{v}</div>
          <div style={{ fontSize: 12, lineHeight: "16px", color: "#A8A69E" }}>{l}</div>
        </div>
      ))}
      <div style={{ marginLeft: "auto", textAlign: "right" }}>
        <div className="mono" style={{ fontSize: 15, lineHeight: "28px", color: "#F7F7F2" }}>{money(spent) || "–"}</div>
        <div style={{ fontSize: 12, lineHeight: "16px", color: "#A8A69E" }}>spent</div>
      </div>
    </div>
  );
}
function LaneHead({ l, live }: { l: LaneV; live: boolean }) {
  const busy = live && !troubled(l) && l.status !== "done";
  return (
    <div className="flex flex-wrap items-center" style={{ columnGap: 18, rowGap: 4, minHeight: 28 }}>
      <div className="flex items-center gap-2" style={{ minWidth: 120 }}><PLogo p={l.app} s={16} white={l.app === "tiktok" || l.app === "x"} /><span style={{ fontSize: 14, fontWeight: 600 }}>{APP_NAME[l.app]}</span>{busy && <span className="live-dot" style={{ width: 6, height: 6 }} />}</div>
      <span className="mono" style={{ fontSize: 12, color: "#A8A69E" }}><span style={{ color: "#F7F7F2" }}>{num(l.found)}</span> found · <span style={{ color: "#F7F7F2" }}>{num(l.onTopic)}</span> on topic · <span style={{ color: "#F7F7F2" }}>{num(l.measured)}</span>{live ? ` of ${num(l.toMeasure)}` : ""} measured{!live ? <> · <span style={{ color: "#9BE3BF" }}>{l.finds}</span> finds</> : null}</span>
      {live && l.detail && !troubled(l) && <span className="t-small clamp1" style={{ color: "#A8A69E", minWidth: 0 }}>{l.detail}</span>}
      <span className="mono" style={{ marginLeft: "auto", fontSize: 12, color: "#A8A69E" }}>{money(l.usd)}</span>
    </div>
  );
}
function TroubleLine({ l, dark = true }: { l: LaneV; dark?: boolean }) {
  return (
    <div className="flex flex-wrap items-center" style={{ gap: 10, marginTop: 8 }}>
      <span style={{ fontSize: 13, lineHeight: "18px", color: dark ? "#F7F7F2" : "#0B0C0A", flex: "1 1 260px" }}>{laneSays(l)}</span>
      <LaneFix l={l} dark={dark} />
    </div>
  );
}

function SideCard({ V, width }: { V: ReturnType<typeof useSearchView>; width?: number | string }) {
  const P = V.P;
  const cap = P?.plan?.capUsd ?? D.search?.plan?.capUsd ?? 5;
  const spent = P?.spent ?? 0;
  const first: any[] = P?.first ?? [];
  const log: any[] = (P?.log ?? []).slice(0, 5);
  const paid = V.lanes.filter((l) => l.app === "instagram" || l.app === "tiktok").map((l) => APP_NAME[l.app]);
  const counted = P && P.phase !== "finding";
  return (
    <div className="card" style={{ width, flexShrink: 0, padding: 20, display: "flex", flexDirection: "column" }}>
      <div className="flex items-baseline justify-between"><Label>Finds so far</Label><span className="mono" style={{ fontSize: 13 }}>{counted ? P.counts?.breakouts ?? 0 : "–"}</span></div>
      <div className="flex items-center justify-between" style={{ marginTop: 14 }}><KindChip kind="breakout" /><span className="mono" style={{ fontSize: 13 }}>{counted ? P.counts?.breakouts ?? 0 : "–"}</span></div>
      <div className="t-small muted" style={{ marginTop: 8 }}>{counted ? "Steady and rising are counted when it ends" : "Counted once creators are measured"}</div>
      {first.length > 0 && <>
        <div style={{ height: 1, background: "#E6E4DE", margin: "18px 0 14px" }} />
        <Label>Just landed</Label>
        <div className="flex flex-col" style={{ gap: 10, marginTop: 12 }}>
          {first.slice(0, 4).map((f, i) => (
            <div key={f.id} className={`flex items-center gap-3 ${i === 0 ? "su-pop" : ""}`}>
              <div style={{ width: 36, height: 64, borderRadius: 8, overflow: "hidden", background: "#E6E4DE", flexShrink: 0 }}>{f.poster && <img src={f.poster} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}</div>
              <div className="min-w-0 flex-1">
                <div className="clamp1" style={{ fontSize: 13, fontWeight: 600, lineHeight: "18px" }}>{f.name}</div>
                <div style={{ marginTop: 4 }}><KindChip kind="breakout" size="sm" /></div>
                <div className="mono clamp1" style={{ fontSize: 11, color: "#57564F", marginTop: 4 }}>{times(f.over)} their average</div>
              </div>
            </div>
          ))}
        </div>
      </>}
      {log.length > 0 && <>
        <div style={{ height: 1, background: "#E6E4DE", margin: "18px 0 14px" }} />
        <Label>Latest</Label>
        <div className="flex flex-col" style={{ gap: 8, marginTop: 10 }}>
          {log.map((x, i) => <div key={i} className="flex gap-2" style={{ fontSize: 13, lineHeight: "18px" }}><span className="mono" style={{ fontSize: 11, color: "#7C7A72", paddingTop: 1, flexShrink: 0 }}>{clock(x.at)}</span><span className="muted">{x.text}</span></div>)}
        </div>
      </>}
      <div style={{ flex: 1, minHeight: 16 }} />
      <div>
        <div className="flex items-baseline justify-between" style={{ fontSize: 13 }}><span className="muted">Spent so far</span><span className="mono">{money(spent) || "$0.00"}<span className="faint"> of ${cap}</span></span></div>
        <div style={{ height: 6, borderRadius: 3, background: "#F0EFEA", marginTop: 8, overflow: "hidden" }}><div style={{ width: `${Math.min(100, (spent / cap) * 100)}%`, height: "100%", background: "#447D5D", borderRadius: 3 }} /></div>
        {paid.length > 0 && <div className="t-tiny faint" style={{ marginTop: 8 }}>{paid.join(" and ")} on your Apify</div>}
      </div>
    </div>
  );
}

function JobFailed({ job, phone }: { job: any; phone?: boolean }) {
  const nav = useNavigate();
  return (
    <div className="card flex flex-wrap items-center" style={{ padding: phone ? 16 : 20, gap: 12, marginTop: phone ? 0 : 20 }}>
      <span style={{ width: 8, height: 8, borderRadius: 99, background: "#8A5A3B", flexShrink: 0 }} />
      <span style={{ fontSize: 14, flex: "1 1 260px" }}>Your last search didn't run. {String(job.error ?? "It stopped before finding anything").replace(/\.$/, "")}. Nothing was spent.</span>
      <Btn kind="secondary" size="sm" onClick={() => nav(to("/search"))}>Back to your search</Btn>
    </div>
  );
}

function SearchEmpty({ phone }: { phone?: boolean }) {
  const nav = useNavigate();
  return (
    <div style={{ position: "relative", overflow: "hidden", minHeight: phone ? 440 : 520, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 24 }}>
      <Ascii name="scope" tone="ink" size={phone ? 300 : 440} opacity={0.1} style={{ left: "50%", top: "50%", transform: "translate(-50%,-50%)" }} />
      <div style={{ position: "relative" }}>
        <div className="serif" style={{ fontSize: phone ? 28 : 34, lineHeight: 1.15 }}>No search yet</div>
        <div style={{ marginTop: 20, display: "inline-flex" }}><Btn arrow onClick={() => nav(to("/search"))}>Set up your search</Btn></div>
      </div>
    </div>
  );
}

function topThree(): Find[] {
  const all = findsList();
  const best = (kd: Kind, by: (f: Find) => number) => all.filter((f) => f.kind === kd && f.poster).sort((a, b) => by(b) - by(a))[0];
  const out = [best("breakout", (f) => f.over ?? 0), best("steady", (f) => Number(f.short.split("/")[0]) / Number(f.short.split("/")[1] || 1)), best("rising", (f) => parseFloat(f.short) || 0)].filter(Boolean) as Find[];
  if (out.length < 3) for (const f of all.filter((x) => x.poster && !out.includes(x))) { if (out.length >= 3) break; out.push(f); }
  return out;
}

function AppTable({ lanes }: { lanes: LaneV[] }) {
  const cols = "minmax(96px,1.3fr) 52px 64px 72px 44px minmax(52px,0.8fr)";
  const Num = ({ children, c }: { children: ReactNode; c?: string }) => <span className="mono" style={{ fontSize: 13, color: c }}>{children}</span>;
  return (
    <div>
      <div className="grid" style={{ gridTemplateColumns: cols, fontSize: 12, color: "#7C7A72", paddingBottom: 8, borderBottom: "1px solid #E6E4DE" }}>
        <span /><span>Found</span><span>On topic</span><span>Measured</span><span>Finds</span><span style={{ textAlign: "right" }}>Spent</span>
      </div>
      {lanes.map((l) => (
        <div key={l.app} style={{ borderBottom: "1px solid #E6E4DE", padding: "10px 0" }}>
          <div className="grid items-center" style={{ gridTemplateColumns: cols }}>
            <span className="flex items-center gap-2" style={{ fontSize: 14, fontWeight: 500 }}><PLogo p={l.app} s={15} />{APP_NAME[l.app]}</span>
            <Num>{num(l.found)}</Num><Num>{num(l.onTopic)}</Num><Num>{num(l.measured)}</Num><Num c="#447D5D">{l.finds}</Num>
            <span className="mono" style={{ fontSize: 13, textAlign: "right" }}>{money(l.usd)}</span>
          </div>
          {troubled(l) && <TroubleLine l={l} dark={false} />}
        </div>
      ))}
      <div className="grid items-center" style={{ gridTemplateColumns: cols, height: 40 }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>Total</span>
        <Num>{num(sum(lanes, (l) => l.found))}</Num><Num>{num(sum(lanes, (l) => l.onTopic))}</Num><Num>{num(sum(lanes, (l) => l.measured))}</Num><Num c="#447D5D">{sum(lanes, (l) => l.finds)}</Num>
        <span className="mono" style={{ fontSize: 13, textAlign: "right", fontWeight: 500 }}>{money(D.search?.spent)}</span>
      </div>
    </div>
  );
}

function DoneTitle() {
  const old = D.at && (D.sites ?? []).find((s: any) => s.host === D.host)?.searches?.find((s: any) => s.at === D.at && !s.current);
  return old ? <>Search of {day(D.at)}</> : <>Search done</>;
}
function doneHeadline() {
  const F = D.finds ?? {};
  const b = F.breakout?.length ?? 0, s = F.steady?.length ?? 0, r = F.rising?.length ?? 0;
  if (!b && !s && !r) return (F.mostViewed?.length ?? 0) ? `No breakouts yet, ${plural(F.mostViewed.length, "most viewed video")}` : "Nothing broke out this time";
  return findsLine(b, s, r);
}

function SearchingDesk() {
  useD();
  const nav = useNavigate();
  const vw = useWidth();
  const V = useSearchView();
  if (!ready()) return <Loading nav="searching" />;
  const wide = vw >= 1320;
  if (V.mode === "running") {
    const P = V.P;
    const stopping = !!V.job?.stopping;
    return (
      <Frame nav="searching">
        <SetupCSS /><LiveCSS />
        <Header eyebrow="Set up" title="Searching" actions={<Btn kind="secondary" onClick={() => stopSearch()} style={{ opacity: stopping ? 0.55 : 1 }}>{stopping ? "Stopping, keeping what's found" : "Stop and keep what's found"}</Btn>} />
        <div className={wide ? "flex" : "flex flex-col"} style={{ gap: wide ? 24 : 16, marginTop: 20, alignItems: "stretch" }}>
          <Stage night style={{ flex: 1, minWidth: 0, padding: 24 }}>
            <Ascii name="scope" size={540} style={{ right: -190, top: -170 }} opacity={0.07} />
            <div style={{ position: "relative" }}>
              <Funnel lanes={V.lanes} live spent={P?.spent ?? 0} />
              <div style={{ height: 1, background: "rgba(247,247,242,.14)", margin: "16px 0 18px" }} />
              {!P && <div className="flex items-center gap-2" style={{ fontSize: 14, color: "#A8A69E" }}><span className="live-dot" />Starting the search</div>}
              {V.lanes.map((l, i) => (
                <div key={l.app} style={{ marginTop: i ? 22 : 0 }}>
                  <LaneHead l={l} live />
                  {troubled(l) ? <TroubleLine l={l} /> : <LaneStrip l={l} w={98} live />}
                </div>
              ))}
              {P && P.phase !== "finding" && P.phaseDetail && <div className="t-small" style={{ color: "#A8A69E", marginTop: 18 }}>{P.phaseDetail}</div>}
            </div>
          </Stage>
          <SideCard V={V} width={wide ? 300 : "auto"} />
        </div>
      </Frame>
    );
  }
  if (V.mode === "none") return <Frame nav="searching"><SetupCSS /><LiveCSS /><Header eyebrow="Set up" title="Searching" />{V.failedJob && <JobFailed job={V.failedJob} />}<SearchEmpty /></Frame>;
  const L = V.lanes;
  const creators = (D.creators ?? []) as any[];
  const F = D.finds ?? {};
  const top = topThree();
  return (
    <Frame nav="searching">
      <SetupCSS /><LiveCSS />
      <Header eyebrow="Set up" title={<DoneTitle />} actions={<><Btn kind="secondary" onClick={() => nav(to("/search"))}>Search again</Btn><Btn arrow onClick={() => nav(to("/working"))}>See what's working</Btn></>} />
      {V.failedJob && <JobFailed job={V.failedJob} />}
      <div className={wide ? "flex" : "flex flex-col"} style={{ gap: wide ? 24 : 16, marginTop: 20, alignItems: "stretch" }}>
        <Stage style={{ flex: 1, minWidth: 0, padding: "32px 36px" }}>
          <div className="flex items-center gap-2"><Tick s={16} dark /><span className="t-label" style={{ color: "#9BE3BF" }}>Your finds</span></div>
          <div className="t-title" style={{ marginTop: 14, maxWidth: 560 }}>{doneHeadline()}</div>
          <div className="mono" style={{ fontSize: 13, color: "#A8A69E", marginTop: 12 }}>from {plural(sum(L, (l) => l.found), "video")} and {plural((D.creators as any[])?.length || sum(L, (l) => l.measured), "creator")} measured{money(D.search?.spent) ? ` · ${money(D.search?.spent)} spent` : ""}</div>
          <div className="flex no-scrollbar" style={{ gap: 22, marginTop: 30, overflowX: "auto" }}>
            {top.map((f, i) => (
              <button key={f.id} type="button" onClick={() => nav(to(`/working/${encodeURIComponent(f.videoId ?? f.id)}`))} className="su-pop text-left" style={{ animationDelay: `${0.15 + i * 0.15}s`, border: 0, background: "none", padding: 0, color: "inherit" }}>
                <Cover f={f} w={168} views={false} style={{ boxShadow: "0 1px 2px rgba(0,0,0,.2), 0 24px 48px -16px rgba(0,0,0,.6)" }} />
                <div style={{ marginTop: 12, width: 168 }}>
                  <div className="clamp1" style={{ fontSize: 14, fontWeight: 600 }}>{f.name}</div>
                  <div className="mono clamp2" style={{ fontSize: 12, lineHeight: "16px", color: "#A8A69E", marginTop: 2 }}>{f.line}</div>
                </div>
              </button>
            ))}
          </div>
        </Stage>
        <div className="card" style={{ width: wide ? 440 : "auto", flexShrink: 0, padding: 24, display: "flex", flexDirection: "column", gap: 24 }}>
          <div><Label style={{ marginBottom: 12 }}>Each app</Label><AppTable lanes={L} /></div>
          <div>
            <div className="flex items-baseline justify-between" style={{ marginBottom: 12 }}><Label>Creators measured</Label><span className="mono" style={{ fontSize: 12, color: "#57564F" }}>{creators.length}</span></div>
            <div className="flex flex-wrap" style={{ gap: 8 }}>{creators.slice(0, 32).map((c) => <button key={c.key} type="button" title={c.name} onClick={() => nav(to(`/creators/${encodeURIComponent(c.key)}`))} style={{ border: 0, background: "none", padding: 0, borderRadius: 99 }}><Avatar src={c.pic} s={40} name={c.name} /></button>)}</div>
          </div>
          <div>
            <Label style={{ marginBottom: 12 }}>Finds</Label>
            <div className="flex flex-wrap" style={{ gap: 6 }}>
              <KindCount kind="breakout" n={F.breakout?.length ?? 0} /><KindCount kind="steady" n={F.steady?.length ?? 0} /><KindCount kind="rising" n={F.rising?.length ?? 0} /><KindCount kind="most" n={F.mostViewed?.length ?? 0} />
            </div>
          </div>
        </div>
      </div>
    </Frame>
  );
}

function SearchingPhone() {
  useD();
  const nav = useNavigate();
  const V = useSearchView();
  if (!ready()) return <Loading nav="searching" phone />;
  if (V.mode === "none") return <MFrame><SetupCSS /><PhoneHead title="Searching" />{V.failedJob && <div style={{ padding: "0 16px" }}><JobFailed job={V.failedJob} phone /></div>}<SearchEmpty phone /></MFrame>;
  const live = V.mode === "running";
  const L = V.lanes;
  const P = V.P;
  const F = D.finds ?? {};
  const cells: [ReactNode, string, boolean?][] = [
    [num(sum(L, (l) => l.found)), "found"], [num(sum(L, (l) => l.onTopic)), "on topic"],
    [<>{num(sum(L, (l) => l.measured))}{live && <span style={{ color: "#A8A69E", fontSize: 12 }}>/{num(sum(L, (l) => l.toMeasure))}</span>}</>, "measured"],
    [live ? (P && P.phase !== "finding" ? num(P.counts?.breakouts ?? 0) : "–") : num(sum(L, (l) => l.finds)), live ? "breakouts" : "finds", true],
  ];
  const bottom = live ? <Btn kind="secondary" full size="lg" onClick={() => stopSearch()}>{V.job?.stopping ? "Stopping, keeping what's found" : "Stop and keep what's found"}</Btn> : <Btn full size="lg" arrow onClick={() => nav(to("/working"))}>See what's working</Btn>;
  return (
    <MFrame bottom={bottom}>
      <SetupCSS /><LiveCSS />
      <PhoneHead title={live ? "Searching" : <DoneTitle />} />
      <div style={{ padding: "0 16px 16px" }}>
        {V.failedJob && <div style={{ marginBottom: 12 }}><JobFailed job={V.failedJob} phone /></div>}
        <Stage night={live} style={{ padding: 16 }}>
          <Ascii name="scope" size={380} style={{ right: -150, top: -120 }} opacity={0.07} />
          {!live && <div className="t-head" style={{ position: "relative", marginBottom: 16 }}>{doneHeadline()}</div>}
          <div className="grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", position: "relative" }}>
            {cells.map(([v, l, mint], i) => (
              <div key={i} style={{ borderLeft: i ? "1px solid rgba(247,247,242,.14)" : "none", paddingLeft: i ? 10 : 0 }}>
                <div className="mono" style={{ fontSize: 18, lineHeight: "24px", fontWeight: 500, color: mint ? "#9BE3BF" : "#F7F7F2" }}>{v}</div>
                <div style={{ fontSize: 11, lineHeight: "14px", color: "#A8A69E" }}>{l}</div>
              </div>
            ))}
          </div>
          {live && !P && <div className="flex items-center gap-2" style={{ fontSize: 13, color: "#A8A69E", marginTop: 16, position: "relative" }}><span className="live-dot" />Starting the search</div>}
          {L.map((l) => (
            <div key={l.app} style={{ marginTop: 20, position: "relative", paddingTop: troubled(l) ? 14 : 0, borderTop: troubled(l) ? "1px solid rgba(247,247,242,.14)" : "none" }}>
              <div className="flex items-center gap-2" style={{ fontSize: 13 }}>
                <PLogo p={l.app} s={15} white={l.app === "tiktok" || l.app === "x"} /><span style={{ fontWeight: 600 }}>{APP_NAME[l.app]}</span>
                {live && !troubled(l) && l.status !== "done" && <span className="live-dot" style={{ width: 6, height: 6 }} />}
                <span className="mono" style={{ marginLeft: "auto", fontSize: 11, color: "#A8A69E" }}>{l.found} · {l.onTopic} · {l.measured}{live ? `/${l.toMeasure}` : ""}{!live && <> · <span style={{ color: "#9BE3BF" }}>{l.finds}</span></>}</span>
                <span className="mono" style={{ fontSize: 11, color: "#F7F7F2", width: 40, textAlign: "right" }}>{money(l.usd)}</span>
              </div>
              {troubled(l) ? <TroubleLine l={l} /> : <LaneStrip l={l} w={78} live={live} />}
            </div>
          ))}
        </Stage>
        <div className="card" style={{ padding: 16, marginTop: 12 }}>
          {live ? <>
            <div className="flex items-baseline justify-between"><Label>Latest</Label><span className="mono" style={{ fontSize: 12 }}>{P?.counts?.breakouts ? `${P.counts.breakouts} breakouts` : ""}</span></div>
            <div className="flex flex-col" style={{ gap: 8, marginTop: 10 }}>{((P?.log ?? []) as any[]).slice(0, 3).map((x, i) => <div key={i} className="t-small muted">{x.text}</div>)}</div>
            <div className="flex items-baseline justify-between" style={{ fontSize: 13, marginTop: 14 }}><span className="muted">Spent so far</span><span className="mono">{money(P?.spent) || "$0.00"}<span className="faint"> of ${P?.plan?.capUsd ?? 5}</span></span></div>
          </> : <>
            <div className="flex items-baseline justify-between"><Label>Finds</Label><span className="mono" style={{ fontSize: 13 }}>{money(D.search?.spent)}</span></div>
            <div className="flex flex-wrap" style={{ gap: 6, marginTop: 12 }}>
              <KindCount kind="breakout" n={F.breakout?.length ?? 0} /><KindCount kind="steady" n={F.steady?.length ?? 0} /><KindCount kind="rising" n={F.rising?.length ?? 0} /><KindCount kind="most" n={F.mostViewed?.length ?? 0} />
            </div>
          </>}
        </div>
      </div>
    </MFrame>
  );
}

function SearchingPage() { useLive(); return <Pick d={() => <SearchingDesk />} m={() => <SearchingPhone />} />; }

// ================================================================ /read: reading live, then what Petri learned
const IDS: Box["id"][] = ["sell", "say", "do"];
/** Where the three things sit on a page, from what the read measured on it (no guesses). */
function boxesLive(p: any): Box[] {
  const vw = p?.probe?.vw ?? 1920, vh = 1080;
  const out: Box[] = [];
  const add = (id: Box["id"], b: any) => b && b.w > 0 && b.h > 0 && b.y < vh && out.push({ id, x: b.x / vw, y: b.y / vh, w: b.w / vw, h: Math.min(b.h, vh - b.y) / vh });
  add("sell", p?.probe?.h1); add("say", p?.probe?.sub); add("do", p?.probe?.cta);
  return out;
}
const cap1 = (s?: string | null) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");
function answersOf(pages: any[], learned: any, offer?: string | null): Record<Box["id"], string | null> {
  const home = pages.find((p) => p.path === "/") ?? pages[0];
  return {
    sell: offer || learned?.offer || home?.probe?.h1?.text || null,
    say: cap1(learned?.voice) || home?.probe?.sub?.text || null,
    do: home?.probe?.cta?.text || pages.find((p) => p.probe?.cta?.text)?.probe?.cta?.text || null,
  };
}

function Answers({ ans, live, compact }: { ans: Record<Box["id"], string | null>; live?: boolean; compact?: boolean }) {
  return (
    <div className="flex flex-col" style={{ gap: compact ? 12 : 16 }}>
      {IDS.map((id) => {
        const text = ans[id];
        const waiting = live && !text;
        return (
          <div key={id} className="flex gap-3">
            <BoxN n={BOX_N[id]} live={waiting} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2" style={{ fontSize: 13, lineHeight: "18px", color: "#A8A69E" }}>{BOX_NAME[id]}{waiting && <span className="live-dot" style={{ width: 6, height: 6 }} />}</div>
              <div style={{ fontSize: compact ? 14 : 15, lineHeight: compact ? "20px" : "22px", color: text ? "#F7F7F2" : "#A8A69E", marginTop: 2 }}>
                {text ?? (live ? <span className="su-breathe" style={{ display: "inline-block", width: 8, height: 16, background: "#9BE3BF", verticalAlign: "-2px", borderRadius: 1 }} /> : "Not on the page")}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The read the page shows: the running one (pages stream in), and a failure of the last read this tab started. */
function useRead() {
  useD();
  const reading = D.status?.read === "running" ? D.status?.reading : null;
  const [failed, setFailed] = useState<string | null>(null);
  const id = lastRead?.host === D.host ? lastRead?.id : null;
  useEffect(() => {
    if (!id || PROTO) return;
    let stop = false;
    let t: ReturnType<typeof setTimeout>;
    const tick = async () => {
      const s: any = await api(`/api/scan/${id}`).catch(() => null);
      if (stop || !s) return;
      if (s.status === "failed") setFailed(s.error ?? "The read stopped");
      else if (s.status !== "done") t = setTimeout(tick, 1500);
    };
    tick();
    return () => { stop = true; clearTimeout(t); };
  }, [id]);
  return { reading, failed: reading ? null : failed };
}

function readCopy(r: any) {
  const pages: any[] = r?.pages ?? [];
  const started = pages.filter((p) => p.status !== "queued").length;
  const done = pages.filter((p) => p.status === "read").length;
  const busy = pages.filter((p) => p.status === "reading" || p.status === "waiting").length;
  return { pages, started, done, busy, credits: creditsAt(started), mapped: r?.map?.total ?? 0 };
}

function ReadingBrowser({ r, labels = true }: { r: any; labels?: boolean | "n" }) {
  const { pages } = readCopy(r);
  const shown = [...pages].reverse().find((p) => p.status === "read" && p.screenshot);
  const now = pages.find((p) => p.status === "reading" || p.status === "waiting");
  return (
    <Browser url={r?.host ?? D.host} status={<span className="flex items-center gap-1.5"><span className="live-dot" style={{ width: 6, height: 6, background: "#447D5D" }} />{r?.status === "mapping" ? "Mapping" : r?.status === "understanding" ? "Writing your brief" : now?.path === "/" ? "Reading closely" : "Reading"}</span>} style={{ width: "100%" }}>
      <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", background: "#1B1B19" }}>
        {shown ? <PageShot page={shown} boxes={boxesLive(shown)} labels={labels} fill /> : (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#A8A69E", fontSize: 14 }}>{r?.status === "mapping" ? "Finding every page" : `Reading ${now?.path === "/" || !now ? "the home page" : now.path}`}</div>
        )}
        <div className="su-scanline" />
      </div>
    </Browser>
  );
}

function ReadFailed({ error, phone }: { error: string; phone?: boolean }) {
  const [busy, setBusy] = useState(false);
  const host = D.host;
  return (
    <div className="card flex flex-wrap items-center" style={{ padding: phone ? 16 : 20, gap: 12, marginTop: phone ? 0 : 20 }}>
      <span style={{ width: 8, height: 8, borderRadius: 99, background: "#8A5A3B", flexShrink: 0 }} />
      <span style={{ fontSize: 14, flex: "1 1 260px" }}>The read of {host} stopped. {String(error).replace(/\.$/, "").slice(0, 140)}.</span>
      {host && <Btn kind="secondary" size="sm" cost={`up to ${MAX_READ_CREDITS} credits`} onClick={async () => { setBusy(true); try { await readSite(host, { fresh: true }); } catch { /* the page shows the next state */ } finally { setBusy(false); } }}>{busy ? "Starting" : "Try again"}</Btn>}
    </div>
  );
}

/** Type a site to read. Signed out, readSite sends the person to One's sign-in first. */
function ReadForm({ phone, onStarted, autoFocus }: { phone?: boolean; onStarted?: () => void; autoFocus?: boolean }) {
  const [v, setV] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ text: string; connect: boolean } | null>(null);
  async function go(e: React.FormEvent) {
    e.preventDefault();
    const url = v.trim();
    if (!/\.[a-z]{2,}/i.test(url)) { setErr({ text: "Type a site, like yourproduct.com", connect: false }); return; }
    setBusy(true); setErr(null);
    try { await readSite(url); onStarted?.(); }
    catch (x: any) { setErr({ text: x?.message ?? "Petri couldn't start the read", connect: x?.code === "not_connected" }); }
    finally { setBusy(false); }
  }
  return (
    <form onSubmit={go}>
      <div className={phone ? "flex flex-col gap-2" : "flex gap-2"}>
        <div className="flex min-w-0 items-center gap-1" style={{ flex: phone ? "none" : 1, height: phone ? 48 : 40, borderRadius: 10, background: "#F0EFEA", padding: "0 12px" }}>
          <span className="mono" style={{ fontSize: 13, color: "#7C7A72" }}>https://</span>
          <input autoFocus={autoFocus} value={v} onChange={(e) => setV(e.target.value)} placeholder="yourproduct.com" className="su-input" style={{ flex: 1, minWidth: 0, border: 0, background: "transparent", fontSize: 14, height: "100%" }} />
        </div>
        <Btn size={phone ? "lg" : "md"} full={phone} cost={busy ? undefined : `up to ${MAX_READ_CREDITS} credits`} icon={<Plus size={15} />}>{busy ? "Starting" : "Read"}</Btn>
      </div>
      {err && <div className="t-small" style={{ color: "#B42318", marginTop: 8 }}>{err.text}{err.connect && <> <a href={authorizeUrl("/read")} style={{ color: "#447D5D", fontWeight: 500 }}>Connect Firecrawl</a></>}</div>}
      <div className="t-tiny faint" style={{ marginTop: 8 }}>A site Petri read before opens at once, at no cost</div>
    </form>
  );
}

function ReadEmpty({ phone }: { phone?: boolean }) {
  const nav = useNavigate();
  return (
    <div style={{ position: "relative", overflow: "hidden", minHeight: phone ? 440 : 520, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: phone ? 16 : 24 }}>
      <Ascii name="magnifier" tone="ink" size={phone ? 300 : 440} opacity={0.1} style={{ left: "50%", top: "50%", transform: "translate(-50%,-50%)" }} />
      <div style={{ position: "relative", width: "100%", maxWidth: 520, textAlign: "center" }}>
        <div className="serif" style={{ fontSize: phone ? 28 : 34, lineHeight: 1.15 }}>Paste your site</div>
        <div className="card" style={{ padding: 16, marginTop: 20, textAlign: "left" }}><ReadForm phone={phone} autoFocus={!phone} onStarted={() => nav(to("/read"))} /></div>
      </div>
    </div>
  );
}

function Learned({ phone }: { phone?: boolean }) {
  const b = D.brief;
  const pages: any[] = D.scan?.pages ?? [];
  const ans = answersOf(pages, D.scan?.learned, b?.offer);
  const features: any[] = b?.features ?? [];
  const aud: string[] = b?.audience ?? [];
  const riv: string[] = (b?.rivals ?? []).map((r: any) => r.name);
  const mk: any[] = (b?.markets ?? []).filter((m: any) => m.on !== false);
  const Row = ({ label, children }: { label: string; children: ReactNode }) => <div><Label style={{ marginBottom: 8 }}>{label}</Label>{children}</div>;
  const shown = [...features].sort((x, y) => Number(!!y.star) - Number(!!x.star)).slice(0, 6);
  const priced = mk.find((m) => m.price);
  return (
    <div className="card" style={{ width: phone ? "auto" : "100%", padding: phone ? 16 : 24, display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="flex flex-col" style={{ gap: 16 }}>
        {IDS.map((id) => (
          <div key={id} className="flex gap-3">
            <BoxN n={BOX_N[id]} dark={false} />
            <div className="min-w-0 flex-1">
              <div className="t-small muted">{BOX_NAME[id]}</div>
              <div style={{ fontSize: id === "sell" ? 17 : 15, lineHeight: id === "sell" ? "25px" : "22px", fontWeight: 500, marginTop: 2, color: ans[id] ? "#0B0C0A" : "#7C7A72" }}>{ans[id] ?? "Not on the page"}</div>
            </div>
          </div>
        ))}
      </div>
      {!!features.length && <>
        <div style={{ height: 1, background: "#E6E4DE" }} />
        <Row label={`Features · ${features.length}`}>
          <div className="flex flex-wrap" style={{ gap: 6 }}>
            {shown.map((f) => <span key={f.name} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full" style={{ height: 30, padding: "0 12px", fontSize: 13, fontWeight: 500, background: "#F0EFEA" }}>{f.star && <Star size={12} weight="fill" color="#447D5D" />}{f.name}</span>)}
            {features.length > shown.length && <span className="inline-flex items-center rounded-full" style={{ height: 30, padding: "0 12px", fontSize: 13, fontWeight: 500, color: "#57564F", border: "1px solid #E6E4DE" }}>+{features.length - shown.length} more</span>}
          </div>
          {features.some((f) => f.star) && <div className="t-tiny faint flex items-center gap-1" style={{ marginTop: 8 }}><Star size={10} weight="fill" color="#447D5D" />searched first</div>}
        </Row>
      </>}
      {!!aud.length && <Row label="Who it's for"><div className="t-body">{aud.slice(0, 2).join(" · ")}{aud.length > 2 && <span className="muted"> · +{aud.length - 2} more</span>}</div></Row>}
      {!!mk.length && <Row label="Where it sells"><div className="t-body">{mk.map((m) => shortCountry(m.code, m.name)).join(" · ")}{priced && <span className="mono muted" style={{ fontSize: 12 }}>  {String(priced.price).split(" · ")[0]} in {shortCountry(priced.code, priced.name)}</span>}</div></Row>}
      {!!riv.length && <Row label="Rivals"><div className="t-body">{riv.slice(0, 3).join(" · ")}{riv.length > 3 && <span className="muted"> · +{riv.length - 3} more</span>}</div></Row>}
    </div>
  );
}

function useAutoRead() {
  useD();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const url = params.get("url");
  const started = useRef(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!url || started.current || PROTO || !D.loaded) return;
    started.current = true;
    nav(to("/read"), { replace: true });
    readSite(url).catch((e) => setErr((e as Error).message));
  }, [url, D.loaded]); // eslint-disable-line react-hooks/exhaustive-deps
  return err;
}

function ReadDesk() {
  useD();
  const nav = useNavigate();
  const vw = useWidth();
  const R = useRead();
  const autoErr = useAutoRead();
  const [again, setAgain] = useState(false);
  if (!ready()) return <Loading nav="read" />;
  const r = R.reading;
  if (r) {
    const c = readCopy(r);
    const ans = answersOf(c.pages, r.learned);
    const words: string[] = r.learned?.keywords ?? [];
    return (
      <Frame nav="read" reading>
        <SetupCSS /><LiveCSS />
        <Header eyebrow="Set up" title="Reading your site" lead={r.status === "understanding" ? "Every page read. Writing your brief" : undefined} />
        <Stage night style={{ marginTop: 20, padding: 28 }}>
          <Ascii name="magnifier" size={500} style={{ right: -150, bottom: -170 }} opacity={0.08} />
          <div className="flex flex-wrap items-center justify-between gap-2" style={{ position: "relative" }}>
            <div className="mono flex items-center gap-2" style={{ fontSize: 12, lineHeight: "16px" }}>
              <span className="live-dot" />
              {r.status === "mapping" ? <span>Mapping {r.host}<span style={{ color: "#A8A69E" }}> · </span>{c.credits} Firecrawl credit</span>
                : <span>Mapped {num(c.mapped)} pages<span style={{ color: "#A8A69E" }}> · </span>reading {Math.min(c.started, c.pages.length)} of {c.pages.length}<span style={{ color: "#A8A69E" }}> · </span>{c.credits} Firecrawl credits</span>}
            </div>
            <span className="t-tiny" style={{ color: "#A8A69E" }}>on your Firecrawl</span>
          </div>
          <div className="flex flex-wrap" style={{ gap: 32, marginTop: 18, position: "relative" }}>
            <div style={{ flex: "1 1 520px", minWidth: 0, maxWidth: 760 }}><ReadingBrowser r={r} /></div>
            <div className="flex min-w-0 flex-col" style={{ flex: "1 1 260px" }}>
              <Label style={{ color: "#A8A69E", marginBottom: 14 }}>On the home page</Label>
              <Answers ans={ans} live />
              <div style={{ height: 1, background: "rgba(247,247,242,.14)", margin: "22px 0 18px" }} />
              <div className="flex items-center justify-between" style={{ marginBottom: 12 }}><Label style={{ color: "#A8A69E" }}>What people search</Label><span className="mono" style={{ fontSize: 12, color: "#9BE3BF" }}>{words.length || ""}</span></div>
              <div className="flex flex-wrap" style={{ gap: 6 }}>
                {words.length ? words.map((w, i) => <span key={w} className="su-pop" style={{ animationDelay: `${0.1 + i * 0.08}s` }}><Chip dark style={{ height: 28, fontSize: 13, padding: "0 11px" }}>{w}</Chip></span>) : <span className="t-small" style={{ color: "#A8A69E" }}>After the home page</span>}
              </div>
            </div>
          </div>
          {c.pages.length > 0 && <>
            <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginTop: 26, position: "relative" }}>
              <Label style={{ color: "#A8A69E" }}>{c.pages.length} pages chosen of {num(c.mapped)}</Label>
              <span className="t-tiny" style={{ color: "#A8A69E" }}>{c.done} read · {c.busy} reading · {c.pages.length - c.started} to go</span>
            </div>
            <div className="flex no-scrollbar" style={{ gap: 10, marginTop: 12, overflowX: "auto", position: "relative", WebkitMaskImage: "linear-gradient(90deg, #000 88%, transparent)", maskImage: "linear-gradient(90deg, #000 88%, transparent)" }}>
              {c.pages.map((p: any) => <PageTile key={p.path} p={p} state={p.status === "read" && p.screenshot ? "done" : p.status === "reading" || p.status === "waiting" ? "live" : "queued"} w={100} />)}
            </div>
          </>}
        </Stage>
      </Frame>
    );
  }
  if (!D.scan) return (
    <Frame nav="read">
      <SetupCSS /><LiveCSS />
      <Header eyebrow="Set up" title="Read your site" lead="Petri reads your pages, then searches your niche" />
      {(R.failed || autoErr) && <ReadFailed error={(R.failed || autoErr) as string} />}
      <ReadEmpty />
    </Frame>
  );
  const pages: any[] = D.scan.pages ?? [];
  const read = pages.filter((p) => p.status === "read");
  const home = pages.find((p) => p.path === "/" && p.screenshot) ?? read.find((p) => p.screenshot);
  const wide = vw >= 1280;
  const cols = wide ? 8 : 6;
  const acts = <>
    <Btn kind="secondary" cost={`up to ${MAX_READ_CREDITS} credits`} onClick={async () => { if (again) return; setAgain(true); try { await readSite(D.host, { fresh: true }); } catch { /* shown by the next state */ } finally { setAgain(false); } }}>{again ? "Starting" : "Read again"}</Btn>
    <Btn arrow onClick={() => nav(to("/search"))}>Check your search</Btn>
  </>;
  return (
    <Frame nav="read">
      <SetupCSS /><LiveCSS />
      <Header eyebrow="Set up" title="Read your site" lead={<>What Petri learned from {plural(read.length, "page")} of {D.host}</>} actions={wide ? acts : undefined} />
      {!wide && <div className="flex flex-wrap" style={{ gap: 8, marginTop: 16 }}>{acts}</div>}
      {R.failed && <ReadFailed error={R.failed} />}
      <div className={wide ? "flex" : "flex flex-col"} style={{ gap: wide ? 24 : 16, marginTop: 20, alignItems: wide ? "flex-start" : "stretch" }}>
        <Stage style={{ flex: 1, minWidth: 0, padding: 24, display: "flex", flexDirection: "column" }}>
          <div className="mono flex items-center gap-2" style={{ fontSize: 12, lineHeight: "16px" }}>
            <Tick s={14} dark /><span>Read {read.length} of {num(D.scan.mapped || pages.length)} pages<span style={{ color: "#A8A69E" }}> · </span>{creditsAt(pages.length)} Firecrawl credits{D.scan.finishedAt ? <><span style={{ color: "#A8A69E" }}> · </span>{day(D.scan.finishedAt)}</> : null}</span>
          </div>
          <div style={{ marginTop: 16 }}>
            <Browser url={D.host} status={<span className="flex items-center gap-1.5"><Tick s={12} />Read</span>}>
              <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", background: "#1B1B19" }}>{home && <PageShot page={home} boxes={boxesLive(home)} fill />}</div>
            </Browser>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginTop: 22 }}>
            <Label style={{ color: "#A8A69E" }}>Every page read</Label>
            <span className="t-tiny" style={{ color: "#A8A69E" }}>{read.length} of {num(D.scan.mapped || pages.length)}</span>
          </div>
          <div className="grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 8, marginTop: 12 }}>
            {read.filter((p) => p.screenshot).map((p) => <div key={p.path} title={p.path} className="min-w-0"><PageShot page={p} /><div className="mono clamp1" style={{ fontSize: 10, color: "#A8A69E", marginTop: 5 }}>{p.path}</div></div>)}
          </div>
        </Stage>
        <div style={{ width: wide ? 424 : "auto", flexShrink: 0 }}><Learned /></div>
      </div>
    </Frame>
  );
}

function ReadPhone() {
  useD();
  const nav = useNavigate();
  const R = useRead();
  const autoErr = useAutoRead();
  if (!ready()) return <Loading nav="read" phone />;
  const r = R.reading;
  if (r) {
    const c = readCopy(r);
    const ans = answersOf(c.pages, r.learned);
    return (
      <MFrame>
        <SetupCSS /><LiveCSS />
        <PhoneHead title="Reading your site" />
        <div style={{ padding: "0 16px 16px" }}>
          <Stage night style={{ padding: 16 }}>
            <Ascii name="magnifier" size={360} style={{ right: -130, bottom: -110 }} opacity={0.08} />
            <div className="mono flex items-center gap-2" style={{ fontSize: 11, lineHeight: "16px", position: "relative" }}>
              <span className="live-dot" />
              {r.status === "mapping" ? <span>Mapping {r.host}</span> : <span>Reading {Math.min(c.started, c.pages.length)} of {c.pages.length}<span style={{ color: "#A8A69E" }}> · </span>{num(c.mapped)} mapped<span style={{ color: "#A8A69E" }}> · </span>{c.credits} credits</span>}
            </div>
            <div style={{ marginTop: 14, position: "relative" }}><ReadingBrowser r={r} labels="n" /></div>
            <div style={{ marginTop: 18, position: "relative" }}><Answers ans={ans} live compact /></div>
            {c.pages.length > 0 && <div className="flex no-scrollbar" style={{ gap: 8, marginTop: 20, overflowX: "auto", position: "relative" }}>
              {c.pages.map((p: any) => <PageTile key={p.path} p={p} state={p.status === "read" && p.screenshot ? "done" : p.status === "reading" || p.status === "waiting" ? "live" : "queued"} w={76} />)}
            </div>}
          </Stage>
        </div>
      </MFrame>
    );
  }
  if (!D.scan) return <MFrame><SetupCSS /><LiveCSS /><PhoneHead title="Read your site" />{(R.failed || autoErr) && <div style={{ padding: "0 16px" }}><ReadFailed error={(R.failed || autoErr) as string} phone /></div>}<ReadEmpty phone /></MFrame>;
  const pages: any[] = D.scan.pages ?? [];
  const read = pages.filter((p) => p.status === "read");
  const home = pages.find((p) => p.path === "/" && p.screenshot) ?? read.find((p) => p.screenshot);
  return (
    <MFrame bottom={<Btn full size="lg" arrow onClick={() => nav(to("/search"))}>Check your search</Btn>}>
      <SetupCSS /><LiveCSS />
      <PhoneHead title="Read your site" />
      <div className="flex flex-col" style={{ padding: "0 16px 16px", gap: 12 }}>
        {R.failed && <ReadFailed error={R.failed} phone />}
        <Stage style={{ padding: 16 }}>
          <div className="mono flex items-center gap-2" style={{ fontSize: 11, lineHeight: "16px" }}><Tick s={14} dark /><span>Read {read.length} of {num(D.scan.mapped || pages.length)} pages · {creditsAt(pages.length)} credits</span></div>
          <div style={{ marginTop: 14 }}>
            <Browser url={D.host} status={<Tick s={12} />}>
              <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", background: "#1B1B19" }}>{home && <PageShot page={home} boxes={boxesLive(home)} labels="n" fill />}</div>
            </Browser>
          </div>
          <div className="flex no-scrollbar" style={{ gap: 8, marginTop: 16, overflowX: "auto" }}>
            {read.filter((p) => p.screenshot).map((p) => <PageTile key={p.path} p={p} state="done" w={76} />)}
          </div>
        </Stage>
        <Learned phone />
      </div>
    </MFrame>
  );
}

function ReadPage() { useLive(); return <Pick d={() => <ReadDesk />} m={() => <ReadPhone />} />; }

// ================================================================ /sites: every site and every search
function SiteCard({ s, phone }: { s: any; phone?: boolean }) {
  const nav = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const current = s.host === D.host;
  const searches: any[] = s.searches ?? [];
  async function open(at: string | null, where: string) {
    setBusy(at ?? "site"); setErr(null);
    try { await chooseSite(s.host, at); nav(to(where)); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(null); }
  }
  return (
    <div className="card" style={{ padding: phone ? 16 : 20, borderColor: current ? "#0B0C0A" : undefined }}>
      <div className="flex items-start gap-3">
        <SiteBadge host={s.host} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center" style={{ columnGap: 8 }}><span style={{ fontSize: 15, fontWeight: 600, lineHeight: "20px", overflowWrap: "anywhere" }}>{s.host}</span>{current && <span className="inline-flex items-center gap-1 t-small" style={{ color: "#447D5D", fontWeight: 500, flexShrink: 0 }}><Check size={13} weight="bold" />Open now</span>}</div>
          <div className="t-small muted clamp1">{[s.kind, s.pages ? `${plural(s.pages, "page")} read${s.readAt ? ` ${day(s.readAt)}` : ""}` : "Not read yet"].filter(Boolean).join(" · ")}</div>
        </div>
      </div>
      <div style={{ marginTop: 14 }}>
        {!searches.length && <div className="flex flex-wrap items-center justify-between gap-2" style={{ padding: "10px 0 0", borderTop: "1px solid #E6E4DE" }}><span className="t-small muted">No search yet</span><Btn kind="ghost" size="sm" arrow onClick={() => open(null, "/search")}>Set up a search</Btn></div>}
        {searches.map((x) => {
          const f = x.finds ?? {};
          const kinds: [Kind, number][] = ([["breakout", f.breakout], ["steady", f.steady], ["rising", f.rising], ["most", f.mostViewed]] as [Kind, number][]).filter(([, n]) => n > 0);
          const viewing = current && (D.at === x.at || (!D.at && x.current));
          return (
            <div key={x.at} className={phone ? "flex flex-col" : "flex items-center"} style={{ gap: phone ? 8 : 16, padding: "12px 0", borderTop: "1px solid #E6E4DE" }}>
              <div className="flex items-center gap-2" style={{ width: phone ? "auto" : 170, flexShrink: 0 }}>
                <span className="mono" style={{ fontSize: 12 }}>{day(x.at)} · {clock(x.at)}</span>
                {x.current && <span className="t-tiny" style={{ padding: "1px 6px", borderRadius: 99, background: "#E3FFF3", color: "#1E4234" }}>latest</span>}
              </div>
              <div className="flex min-w-0 flex-1 flex-wrap items-center" style={{ gap: 6 }}>
                <span className="inline-flex items-center gap-1" style={{ marginRight: 4 }}>{APPS.filter((a) => (x.apps ?? []).includes(a)).map((a) => <PLogo key={a} p={a} s={13} />)}</span>
                {kinds.length ? kinds.map(([kd, n]) => <KindCount key={kd} kind={kd} n={n} />) : <span className="t-small muted">No finds</span>}
              </div>
              <div className="flex items-center gap-3" style={{ flexShrink: 0, justifyContent: phone ? "space-between" : undefined }}>
                <span className="mono" style={{ fontSize: 11, color: "#7C7A72" }}>{plural(x.found, "video")}{money(x.spent) ? ` · ${money(x.spent)}` : ""}</span>
                {viewing ? <span className="t-small" style={{ color: "#447D5D", fontWeight: 500, minWidth: 64, textAlign: "right" }}>Showing</span>
                  : <Btn kind="secondary" size="sm" onClick={() => open(x.current ? null : x.at, "/working")}>{busy === (x.current ? "site" : x.at) ? "Opening" : "Open"}</Btn>}
              </div>
            </div>
          );
        })}
      </div>
      {err && <div className="t-small" style={{ color: "#B42318", marginTop: 8 }}>{err}</div>}
    </div>
  );
}

function SitesDesk() {
  useD();
  const nav = useNavigate();
  if (!ready()) return <Loading nav="sites" />;
  const sites: any[] = D.sites ?? [];
  return (
    <Frame nav="sites">
      <SetupCSS /><LiveCSS />
      <Header eyebrow="Set up" title="Your sites" lead="Every site Petri read, and each search" />
      <div className="flex flex-col" style={{ gap: 16, marginTop: 20, maxWidth: 880 }}>
        <div className="card" style={{ padding: 20 }}>
          <Label style={{ marginBottom: 10 }}>Read a new site</Label>
          <ReadForm onStarted={() => nav(to("/read"))} />
        </div>
        {sites.map((s) => <SiteCard key={s.host} s={s} />)}
        {!sites.length && <div className="t-small muted">No sites yet. Paste yours above.</div>}
      </div>
    </Frame>
  );
}
function SitesPhone() {
  useD();
  const nav = useNavigate();
  if (!ready()) return <Loading nav="sites" phone />;
  const sites: any[] = D.sites ?? [];
  return (
    <MFrame>
      <SetupCSS /><LiveCSS />
      <PhoneHead title="Your sites" />
      <div className="flex flex-col" style={{ padding: "0 16px 24px", gap: 12 }}>
        <div className="card" style={{ padding: 16 }}><Label style={{ marginBottom: 10 }}>Read a new site</Label><ReadForm phone onStarted={() => nav(to("/read"))} /></div>
        {sites.map((s) => <SiteCard key={s.host} s={s} phone />)}
      </div>
    </MFrame>
  );
}
function SitesPage() { useLive(); return <Pick d={() => <SitesDesk />} m={() => <SitesPhone />} />; }

export const liveSetup: LiveRoute[] = [
  { path: "/sites", el: SitesPage },
  { path: "/read", el: ReadPage },
  { path: "/search", el: SearchPage },
  { path: "/searching", el: SearchingPage },
];

import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowClockwise, ArrowRight, Check, CircleNotch, Minus } from "@phosphor-icons/react";
import bundled from "../../lib/scan-withone.json";
import { LOGO } from "../../components/kit";
import { Brand, q, still } from "./ui";
import { api, loadMe, u, useLive } from "./live";
import { ConnectGate } from "./Connect";

type Box = { x: number; y: number; w: number; h: number; text: string } | null;
type ScanPage = { url: string; path: string; title?: string; status: string; screenshot?: string; probe?: { h1: Box; sub: Box; cta: Box; vw: number }; keywords?: string[]; headings?: string[]; description?: string };
type Scan = { id: string; url: string; host: string; status: string; startedAt: number; finishedAt?: number; cached?: boolean; map: { total: number; groups: { seg: string; name: string; n: number; skip: boolean }[] } | null; pages: ScanPage[]; learned: { audience: string[]; voice: string; keywords: string[]; rivals: string[]; offer?: string } | null; error?: string };

const API = "/api/scan";
const TAGS: [keyof NonNullable<ScanPage["probe"]>, string, string][] = [["h1", "What you sell", "#447D5D"], ["sub", "How you say it", "#0B0C0A"], ["cta", "What you want them to do", "#B07A52"]];
const PER_PAGE = 2600;

export function Steps({ at }: { at: number }) {
  return (
    <div className="flex items-center gap-2 text-[14px]">
      {["Connect your apps", "Read your site", "Your feed"].map((s, i) => (
        <span key={s} className="flex items-center gap-2">
          {i > 0 && <span className="mx-1 h-px w-4 bg-line md:w-8" />}
          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-12 font-semibold ${i < at ? "bg-green text-white" : i === at ? "bg-ink text-white" : "border border-line text-faint"}`}>{i < at ? <Check size={12} weight="bold" /> : i + 1}</span>
          <span className={`${i === at ? "" : "hidden md:inline"} ${i <= at ? "font-medium text-ink" : "text-faint"}`}>{s}</span>
        </span>
      ))}
    </div>
  );
}

/** The read, on the person's own Firecrawl. Starts once they are signed in with Firecrawl connected. */
function useScan(site: string, on: boolean, again: number) {
  const [scan, setScan] = useState<Scan | null>(still() ? (bundled as unknown as Scan) : null);
  useEffect(() => {
    if (still() || !on || !site) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const failed = (e: Error) => alive && setScan({ id: "", url: site, host: site, status: "failed", startedAt: Date.now(), map: null, pages: [], learned: null, error: e.message } as Scan);
    const poll = (id: string) =>
      api<Scan>(`${API}/${id}`).then((j) => {
        if (!alive) return;
        setScan(j);
        if (j.status !== "done" && j.status !== "failed") timer = setTimeout(() => poll(id), 1000);
        else loadMe();
      }).catch(failed);
    setScan(null);
    api<Scan>(`${API}/start?url=${encodeURIComponent(site)}${again || q().has("fresh") ? "&fresh" : ""}`)
      .then((j) => { if (!alive) return; setScan(j); if (j.status !== "done") poll(j.id); else loadMe(); })
      .catch(failed);
    return () => { alive = false; clearTimeout(timer); };
  }, [site, on, again]);
  return scan;
}

/** Before the read: sign in with One, and Firecrawl among the apps. */
function Gate({ site, firecrawlOnly }: { site: string; firecrawlOnly: boolean }) {
  return (
    <div className="min-h-screen bg-ground">
      <div className="relative z-10 flex h-16 items-center justify-between border-b border-line bg-white/80 px-5 backdrop-blur sm:px-8">
        <Brand />
        <div className="md:absolute md:left-1/2 md:-translate-x-1/2"><Steps at={0} /></div>
      </div>
      <ConnectGate site={site} firecrawlOnly={firecrawlOnly} />
    </div>
  );
}

/** A web page before its screenshot arrives: the shape of one, being scanned. */
function Skeleton() {
  const bar = (w: string, h: number, extra = "") => <span className={`block rounded-[6px] bg-[#DDD9CE] ${extra}`} style={{ width: w, height: h }} />;
  return (
    <div className="absolute inset-0 animate-pulse px-[7%] pt-[3.2%]">
      <div className="flex items-center gap-[2.4%]">{bar("9%", 16)}<span className="flex-1" />{["6%", "7%", "5%", "6%", "5%"].map((w, i) => <span key={i} style={{ width: w }}>{bar("100%", 9)}</span>)}<span className="flex-1" />{bar("10%", 26, "rounded-full")}</div>
      <div className="mt-[7%] grid grid-cols-[1.1fr_1fr] gap-[5%]">
        <div className="flex flex-col gap-3">{bar("92%", 30)}{bar("70%", 30)}<div className="h-2" />{bar("96%", 10)}{bar("88%", 10)}{bar("60%", 10)}<div className="h-3" />{bar("34%", 34, "rounded-full")}</div>
        <span className="block rounded-[12px] bg-[#DDD9CE]" style={{ height: 210 }} />
      </div>
      <div className="mt-[6%] grid grid-cols-3 gap-[3%]">{[0, 1, 2].map((i) => <span key={i} className="block rounded-[10px] bg-[#E6E2D8]" style={{ height: 70 }} />)}</div>
    </div>
  );
}

export default function Reading() {
  const L = useLive();
  const site = (q().get("url") || L.me?.site || (still() ? "withone.ai" : "")).replace(/^https?:\/\//, "").replace(/\/$/, "");
  const signedIn = !!L.me?.signedIn;
  const hasFirecrawl = !!L.me?.read;
  const [again, setAgain] = useState(0);
  const scan = useScan(site, signedIn && hasFirecrawl, again);
  if (!still()) {
    if (!L.me) return <div className="flex min-h-screen items-center justify-center gap-2 bg-ground text-[14px] text-muted"><CircleNotch size={15} className="animate-spin" /> Checking your sign-in</div>;
    if (!site) return <Navigate to={u("/")} replace />;
    if (!signedIn || !hasFirecrawl) return <Gate site={site} firecrawlOnly={signedIn} />;
  }
  return <ReadingView key={again} site={site} scan={scan} readAgain={() => setAgain((x) => x + 1)} />;
}

function ReadingView({ site, scan, readAgain }: { site: string; scan: Scan | null; readAgain: () => void }) {
  const read = scan?.pages.filter((p) => p.status === "read" || p.status === "failed").length ?? 0;
  const midStill = q().has("mid");
  const [shown, setShown] = useState(still() ? (midStill ? 3 : 6) : 0);
  const [pick, setPick] = useState<number | null>(q().get("page") ? Number(q().get("page")) : null);
  const [t0] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (still()) return;
    const iv = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(iv);
  }, []);
  // Show pages one at a time, never ahead of what has really been read.
  useEffect(() => {
    if (still() || !scan) return;
    const cap = scan.status === "done" ? scan.pages.length : read;
    if (shown >= cap) return;
    const t = setTimeout(() => setShown((s) => Math.min(cap, s + 1)), shown === 0 ? 900 : PER_PAGE);
    return () => clearTimeout(t);
  }, [scan, read, shown]);

  const pages = scan?.pages ?? [];
  const done = !!scan && scan.status === "done" && shown >= pages.length;
  const cur = pick ?? Math.max(0, Math.min(shown, pages.length) - (done ? pages.length : 1));
  const page = pages[done && pick == null ? 0 : cur] as ScanPage | undefined;
  const scanning = !still() && !done && pick == null;
  // what Firecrawl is doing right now, from the server's own status
  const failed = scan?.status === "failed";
  const working = !still() && !done && !failed;
  const live = pages.find((p) => p.status === "reading" || p.status === "waiting");
  const doing = !scan || scan.status === "mapping" ? `Mapping every page on ${site}`
    : live?.status === "waiting" ? "Firecrawl asked Petri to wait a minute. Carrying on"
    : live ? `Reading ${live.path === "/" ? "the home page" : live.path}`
    : shown < pages.length ? `Marking what you sell on ${pages[Math.min(shown, pages.length - 1)]?.path ?? "/"}`
    : "Finishing the read";
  const secs = still() ? (midStill ? 14 : 31) : Math.round(((scan?.finishedAt && !scan.cached ? scan.finishedAt : now) - (scan?.cached ? t0 : scan?.startedAt ?? t0)) / 1000);
  const home = pages[0];
  // their own headline from the home page; else the AI read's one line; else another page's headline
  const other = pages.find((p) => p.probe?.h1?.text)?.probe;
  const sells = home?.probe?.h1?.text ? { head: home.probe.h1.text, sub: home.probe.sub?.text ?? "", yours: true }
    : scan?.learned?.offer ? { head: scan.learned.offer, sub: "Petri’s summary of your pages.", yours: false }
    : other?.h1 ? { head: other.h1.text, sub: other.sub?.text ?? "", yours: true } : null;
  const learnedOn = shown >= 1 || still();
  const kw = useMemo(() => ((home?.keywords?.length ? home.keywords : scan?.learned?.keywords) ?? []).slice(0, 6), [home, scan]);
  const groups = (scan?.map?.groups ?? []).filter((g) => g.n > 1 || g.seg === "").slice(0, 10);
  const readSeg = new Set(pages.slice(0, shown).map((p) => (p.path.split("/")[1] ?? "")));
  const W = 812;
  const scale = page?.probe?.vw ? W / page.probe.vw : W / 1920;

  return (
    <div className="min-h-screen bg-ground">
      <div className="flex h-16 items-center border-b border-line bg-white px-8">
        <Brand />
        <div className="absolute left-1/2 -translate-x-1/2"><Steps at={1} /></div>
      </div>
      <main className="mx-auto grid max-w-[1360px] grid-cols-[812px_minmax(0,1fr)] gap-10 px-10 pb-10 pt-8">
        <div>
          <div className="overflow-hidden rounded-[16px] border border-line bg-white" style={{ boxShadow: "0 30px 70px -40px rgba(11,12,10,.45)" }}>
            <div className="flex h-11 items-center gap-2 border-b border-line bg-[#FBFBF9] px-4">
              {[0, 1, 2].map((i) => <span key={i} className="h-3 w-3 rounded-full bg-[#E6E4DE]" />)}
              <span className="mx-auto flex h-7 min-w-[300px] items-center justify-center gap-2 rounded-[8px] bg-ground2 px-4 font-mono text-12 text-muted">
                {scanning ? <CircleNotch size={12} className="animate-spin" /> : <Check size={12} className="text-green" />}
                {site}{page && page.path !== "/" ? page.path : ""}
              </span>
              <span className="flex items-center gap-1.5 text-12 text-muted"><img src={LOGO.firecrawl} alt="" className="h-3.5 w-3.5" /> Firecrawl</span>
            </div>
            <div className="relative overflow-hidden bg-[#F4F3EF]" style={{ width: W, height: Math.round((W * 1080) / 1920) }}>
              {page?.screenshot ? <img key={page.url} src={page.screenshot} alt="" className="absolute inset-0 h-full w-full object-cover object-top" /> : <Skeleton />}
              {page?.screenshot && midStill && <div className="pointer-events-none absolute inset-x-0 h-[120px]" style={{ top: "38%", background: "linear-gradient(to bottom, rgba(68,125,93,0), rgba(68,125,93,.14) 85%, rgba(68,125,93,.9) 100%)" }} />}
              {working && (
                <div className="pointer-events-none absolute inset-0 z-10">
                  <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(to bottom, rgba(68,125,93,.035) 0 1px, transparent 1px 22px)" }} />
                  <div className="absolute inset-x-0 h-[120px] animate-[petri-sweep_2.6s_cubic-bezier(.45,0,.55,1)_infinite]" style={{ background: "linear-gradient(to bottom, rgba(68,125,93,0), rgba(68,125,93,.16) 85%, rgba(68,125,93,.95) 100%)" }} />
                  <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-[rgba(11,12,10,0.86)] py-1.5 pl-2.5 pr-3.5 text-12 font-medium text-white shadow-[0_4px_14px_rgba(11,12,10,0.18)] backdrop-blur">
                    <span className="relative flex h-2 w-2"><span className="petri-pulse absolute inset-0 rounded-full bg-[#7FC49A]" /><span className="relative h-2 w-2 rounded-full bg-[#7FC49A]" /></span>
                    {doing}
                  </div>
                </div>
              )}
              {page?.probe &&
                TAGS.map(([key, label, tone], j) => {
                  const b = page.probe![key] as Box;
                  if (!b || key === "vw") return null;
                  if (key === "cta" && (b.h > 80 || b.w > 420)) return null;
                  const pad = 6;
                  return (
                    <div key={`${page.url}-${key}`} className="petri-rise absolute" style={{ left: b.x * scale - pad, top: b.y * scale - pad, width: b.w * scale + pad * 2, height: b.h * scale + pad * 2, border: `2px solid ${tone}`, borderRadius: 8, animationDelay: `${(scanning ? 900 : 0) + j * 260}ms`, animationFillMode: "backwards" }}>
                      <span className="absolute left-[calc(100%+8px)] top-1/2 flex -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-[6px] py-[3px] pl-1.5 pr-2 font-mono text-[10.5px] uppercase tracking-[.05em] text-white" style={{ background: tone, boxShadow: "0 4px 14px -4px rgba(0,0,0,.35)" }}>
                        <span className="h-1.5 w-1.5 rounded-full bg-white" />{label}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
          <div className="mt-4 grid grid-cols-6 gap-2.5">
            {(pages.length ? pages : Array.from({ length: 6 }, () => null)).map((p, i) => {
              const ok = p && i < shown && p.status !== "failed";
              const bad = p && i < shown && p.status === "failed";
              const active = p && (pick ?? (done ? 0 : cur)) === i;
              return (
                <button key={i} type="button" disabled={!ok} onClick={() => setPick(i)} className={`group overflow-hidden rounded-[10px] border bg-white text-left ${active ? "border-ink" : "border-line"}`}>
                  <div className="relative h-[62px] bg-ground2">
                    {ok && p?.screenshot && <img src={p.screenshot} alt="" className="h-full w-full object-cover object-top" />}
                  </div>
                  <div className="flex items-center gap-1.5 px-2 py-1.5 text-[11.5px]">
                    {ok ? <Check size={11} weight="bold" className="shrink-0 text-green" /> : bad ? <Minus size={11} className="shrink-0 text-[#B07A52]" /> : p && i === shown ? <CircleNotch size={11} className="shrink-0 animate-spin text-muted" /> : <Minus size={11} className="shrink-0 text-faint" />}
                    <span className={`truncate font-mono ${ok ? "text-ink" : "text-faint"}`}>{bad ? `${p?.path} · skipped` : p?.path ?? "…"}</span>
                  </div>
                </button>
              );
            })}
          </div>
          <div className={`mt-4 grid grid-cols-[1.25fr_1fr_1fr] gap-5 rounded-[14px] border border-line bg-white p-4 transition-opacity duration-500 ${learnedOn && (home?.probe || scan?.learned) ? "opacity-100" : "opacity-40"}`}>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-12 text-muted"><span className="h-2 w-2 rounded-[2px] bg-green" />{sells && !sells.yours ? "What you sell" : "What you sell, in your words"}</div>
              <div className="mt-1.5 text-[15px] font-semibold leading-[20px]">{sells?.head ?? "…"}</div>
              <div className="mt-0.5 line-clamp-2 text-12 leading-[17px] text-muted">{sells?.sub ?? ""}</div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-12 text-muted"><span className="h-2 w-2 rounded-[2px] bg-ink" />Who it’s for</div>
              <div className="mt-1.5 flex flex-wrap gap-1">{(scan?.learned?.audience ?? []).map((a) => <span key={a} className="rounded-full bg-ground2 px-2 py-0.5 text-12">{a}</span>)}</div>
              {scan?.learned?.rivals?.length ? <div className="mt-1.5 line-clamp-2 text-12 leading-[17px] text-muted">Compared with {scan.learned.rivals.slice(0, 3).join(", ")}</div> : null}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-12 text-muted"><span className="h-2 w-2 rounded-[2px] bg-[#B07A52]" />Words Petri will search</div>
              <div className="mt-1.5 flex flex-wrap gap-1">{kw.slice(0, 4).map((a) => <span key={a} className="rounded-full border border-line px-2 py-0.5 font-mono text-[11px]">{a.toLowerCase()}</span>)}</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col">
          <h1 className="text-[32px] font-semibold leading-[38px] tracking-[-0.03em]">{done ? `We read ${site}` : `Reading all of ${site}`}</h1>
          <p className="mt-2 text-[15px] leading-[23px] text-muted">Not just the home page. Petri maps every page, then reads the ones that say what you sell and who it’s for. Check it before we look for videos.</p>
          {failed && <div className="mt-3 rounded-[12px] border border-line bg-white p-3 text-13 text-[#B07A52]">{scan?.error ?? "Petri couldn’t reach its server. Is it running?"}</div>}
          {scan?.cached && done && <div className="mt-3 text-13 text-muted">{`Your read from ${new Date(scan.finishedAt ?? scan.startedAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.`}</div>}

          <div className="mt-5 rounded-[14px] border border-line bg-white">
            <div className="flex items-center gap-2 border-b border-line px-4 py-3 text-[14px]">
              <img src={LOGO.firecrawl} alt="" className="h-4 w-4" />
              <span className="font-medium">{scan?.map ? `Found ${scan.map.total.toLocaleString("en-US")} pages` : "Finding every page"}</span>
              {scan?.map && <span className="text-muted">· read {pages.slice(0, shown).filter((p) => p.status === "read").length} of {pages.length}</span>}
              <span className="tnum ml-auto font-mono text-12 text-faint">{secs}s</span>
            </div>
            <div className="px-4 py-1.5">
              {(groups.length ? groups : Array.from({ length: 6 }, () => null)).map((g, i) => (
                <div key={i} className="flex items-center gap-3 py-[5px] text-13">
                  {g ? (g.skip ? <Minus size={12} className="text-faint" /> : readSeg.has(g.seg) ? <Check size={12} weight="bold" className="text-green" /> : <span className="h-1.5 w-1.5 rounded-full bg-[#D6D3CA]" style={{ margin: "0 3px" }} />) : <span className="h-3 w-3 rounded-full bg-ground2" />}
                  <span className={`flex-1 truncate ${g ? "text-ink" : "text-transparent"}`}>{g?.name ?? "…"}</span>
                  <span className="tnum text-12 text-muted">{g ? (g.skip ? `${g.n.toLocaleString("en-US")} skipped` : `${g.n.toLocaleString("en-US")} ${g.n === 1 ? "page" : "pages"}`) : ""}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-[14px] border border-dashed border-strong p-4">
            <div className="flex items-center gap-2 text-[14px] font-medium">
              Next, Petri looks for videos
              <span className="ml-auto flex items-center gap-1.5">{["instagram", "tiktok", "youtube", "x"].map((p) => <img key={p} src={LOGO[p]} alt="" className="h-4 w-4 object-contain" />)}</span>
            </div>
            <div className="mt-1 text-13 leading-[19px] text-muted">On Instagram, TikTok, YouTube and X, using your words. A video counts when it got at least 5× its creator’s usual views in the last 90 days.</div>
          </div>
          <div className="mt-auto flex items-center gap-2 pt-5">
            <Link to={u("/first-look")} className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-[12px] text-[15px] font-medium ${done || (still() && !midStill) ? "bg-green text-white" : "pointer-events-none bg-ground2 text-faint"}`}>
              {done || (still() && !midStill) ? "Looks right, show me what’s viral" : "Reading…"} <ArrowRight size={15} weight="bold" />
            </Link>
            <button type="button" onClick={readAgain} disabled={working} className="flex h-12 items-center gap-1.5 rounded-[12px] border border-line bg-white px-4 text-[14px] disabled:opacity-50"><ArrowClockwise size={14} /> Read again</button>
          </div>
        </div>
      </main>
    </div>
  );
}

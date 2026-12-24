// Step 1: Petri reads the site. The real page being read is on screen (Firecrawl's own screenshot),
// with what it found boxed; every page read sits in a strip below; the features come at the end.
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowsClockwise, Check as CheckIcon, CircleNotch, Warning } from "@phosphor-icons/react";
import { ConnectGate } from "../screens/v8/Connect";
import { Btn, Label, Logo, Steps } from "./shell";
import { useLive, useScan, type ScanPage } from "./store";

const TAGS: ["h1" | "sub" | "cta", string, string][] = [["h1", "What you sell", "#447D5D"], ["sub", "How you say it", "#0B0C0A"], ["cta", "What you want them to do", "#8A5A3B"]];
const W = 578;

function Browser({ page, host, live }: { page: ScanPage | undefined; host: string; live: boolean }) {
  const scale = W / (page?.probe?.vw || 1920);
  return (
    <div className="overflow-hidden rounded-surface border border-line bg-white" style={{ boxShadow: "0 24px 60px -28px rgba(11,12,10,.28)" }}>
      <div className="flex h-10 items-center gap-2 border-b border-line bg-ground px-3">
        <span className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="h-2.5 w-2.5 rounded-full bg-strong" />)}</span>
        <span className="ml-2 flex h-6 flex-1 items-center rounded-[6px] border border-line bg-white px-2 font-mono text-[11px] text-muted">{host}{page?.path === "/" ? "/" : page?.path ?? "/"}</span>
        <span className="flex items-center gap-1.5 font-mono text-[11px] text-faint">{live && <CircleNotch size={11} className="animate-spin" />}{live ? "reading" : "read"}</span>
      </div>
      <div className="relative overflow-hidden bg-ground2" style={{ width: W, height: W * 0.5625 }}>
        {page?.screenshot ? <img key={page.url} src={page.screenshot} alt="" className="absolute inset-0 h-full w-full object-cover object-top" /> : (
          <div className="absolute inset-0 flex flex-col gap-3 p-8">
            {[70, 45, 90, 60, 80].map((w, i) => <span key={i} className="h-3 animate-pulse rounded bg-strong/60" style={{ width: `${w}%` }} />)}
          </div>
        )}
        {page?.screenshot && page.probe && TAGS.map(([key, label, tone]) => {
          const b = page.probe?.[key];
          if (!b || b.y * scale > W * 0.5625) return null;
          return (
            <div key={`${page.url}-${key}`} className="petri-rise absolute" style={{ left: b.x * scale - 4, top: b.y * scale - 4, width: b.w * scale + 8, height: b.h * scale + 8, border: `2px solid ${tone}`, borderRadius: 6 }}>
              <span className="absolute -top-[19px] left-0 whitespace-nowrap rounded-[4px] px-1.5 py-[1px] text-[10px] font-medium text-white" style={{ background: tone }}>{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Read() {
  const L = useLive();
  const params = new URLSearchParams(location.search);
  const site = params.get("url") || L.me?.site || null;
  const fresh = params.has("fresh");
  const can = !!L.me?.signedIn && !!L.me?.read;
  const { scan, error } = useScan(can ? site : null, fresh);
  const [pick, setPick] = useState<number | null>(null);
  const pages = scan?.pages ?? [];
  const live = pages.findIndex((p) => p.status === "reading" || p.status === "waiting");
  const lastRead = pages.map((p, i) => (p.status === "read" ? i : -1)).filter((i) => i >= 0).pop() ?? -1;
  const at = pick ?? (live >= 0 ? (pages[live].screenshot ? live : Math.max(0, lastRead)) : 0);
  const done = scan?.status === "done";
  const old = done && !scan?.brief;
  const read = pages.filter((p) => p.status === "read").length;
  const groups = scan?.map?.groups ?? [];
  const total = scan?.map?.total ?? 0;
  const sampled = groups.filter((g) => !g.skip && g.n > 15 && g.read > 0);
  const left = Math.max(0, total - pages.length);
  useEffect(() => { if (live >= 0) setPick(null); }, [live]);
  const features = scan?.brief?.features ?? [];
  const bar = useMemo(() => groups.filter((g) => g.n > 0).slice(0, 14), [groups]);

  if (L.me && !L.me.signedIn) return <div className="min-h-screen bg-ground"><Steps at={0} /><ConnectGate site={site ?? ""} firecrawlOnly={false} /></div>;
  if (L.me?.signedIn && !L.me.read) return <div className="min-h-screen bg-ground"><Steps at={0} /><ConnectGate site={site ?? ""} firecrawlOnly /></div>;
  if (!site) return <div className="min-h-screen bg-ground"><Steps at={0} /><div className="mx-auto mt-24 max-w-[520px] text-center text-muted">Type your site on the first page to start.<div className="mt-5"><Btn to="/">Type your site</Btn></div></div></div>;

  return (
    <div className="min-h-screen bg-ground text-ink">
      <Steps at={0} />
      <main className="mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)_580px] gap-14 px-10 py-12">
        <div>
          <div className="flex items-center gap-2 text-13 text-muted">
            <img src={`https://www.google.com/s2/favicons?domain=${scan?.host ?? site}&sz=64`} alt="" className="h-5 w-5 rounded-[5px]" />{scan?.host ?? site}
          </div>
          <h1 className="mt-3 text-[40px] font-semibold leading-[1.08] tracking-[-0.035em]">{done ? "Petri read your site." : "Reading your site to learn what you sell."}</h1>
          <p className="mt-3 max-w-[520px] text-[15px] leading-relaxed text-muted">Petri maps every page, picks the ones that describe the product, and reads each one in full. Next you check what it found.</p>

          {error && <div className="mt-6 flex items-start gap-2 rounded-panel bg-amberbg px-4 py-3 text-[14px] text-amber"><Warning size={16} weight="fill" className="mt-0.5" />{error.message}</div>}
          {scan?.status === "failed" && <div className="mt-6 flex items-start gap-2 rounded-panel bg-amberbg px-4 py-3 text-[14px] text-amber"><Warning size={16} weight="fill" className="mt-0.5" />The read stopped: {scan.error}</div>}

          <div className="mt-8 divide-y divide-line border-y border-line">
            <div className="py-5">
              <div className="flex items-center gap-3">
                <StepDot state={scan?.map ? "done" : "now"} />
                <span className="text-[16px] font-semibold">{scan?.map ? `Mapped ${total.toLocaleString("en-US")} pages` : "Mapping every page"}</span>
                <span className="ml-auto font-mono text-[11px] text-faint">1 credit</span>
              </div>
              {scan?.map && (
                <div className="ml-9 mt-3">
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-ground2">{bar.map((g, i) => <span key={g.seg} style={{ width: `${(g.n / total) * 100}%`, minWidth: 3, background: g.skip ? "#E6E4DE" : g.read ? "#0B0C0A" : i % 2 ? "#B9B5AA" : "#D6D3CA" }} />)}</div>
                  <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">{groups.filter((g) => g.n > 1).slice(0, 9).map((g) => <span key={g.seg}><span className="tnum font-medium text-ink">{g.n.toLocaleString("en-US")}</span> {g.name.toLowerCase()}</span>)}</div>
                </div>
              )}
            </div>
            {scan?.map && (
              <div className="py-5">
                <div className="flex items-center gap-3"><StepDot state="done" /><span className="text-[16px] font-semibold">Chose {pages.length} pages that describe the product</span></div>
                <div className="ml-9 mt-1.5 text-[13px] leading-relaxed text-muted">
                  {sampled.length > 0 && <>One sample each from {sampled.map((g) => `${g.n.toLocaleString("en-US")} ${g.name.toLowerCase()}`).join(", ")}. </>}
                  {left > 0 && <>Left the other {left.toLocaleString("en-US")}: blog posts, legal and account pages, and repeats of the same page.</>}
                </div>
              </div>
            )}
            {pages.length > 0 && (
              <div className="py-5">
                <div className="flex items-center gap-3">
                  <StepDot state={done || scan?.status === "understanding" ? "done" : "now"} />
                  <span className="text-[16px] font-semibold">{read === pages.length ? `Read ${read} pages` : `Reading ${Math.min(read + 1, pages.length)} of ${pages.length}`}</span>
                  <span className="ml-auto font-mono text-[11px] text-faint">{read + 4} credits so far</span>
                </div>
                <div className="ml-9 mt-3 h-1.5 overflow-hidden rounded-full bg-ground2"><div className="h-full rounded-full bg-ink transition-all" style={{ width: `${(read / pages.length) * 100}%` }} /></div>
                <div className="ml-9 mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5 font-mono text-[12px]">
                  {pages.map((p, i) => (
                    <button key={p.url} type="button" onClick={() => setPick(i)} className={`flex items-center gap-2 text-left ${i === at ? "text-ink" : p.status === "read" ? "text-muted" : "text-faint"}`}>
                      {p.status === "read" ? <CheckIcon size={11} /> : p.status === "reading" ? <span className="h-2 w-2 rounded-full bg-ink" /> : p.status === "failed" ? <Warning size={11} className="text-amber" /> : <span className="w-[11px] text-center">·</span>}
                      <span className="truncate">{p.path}</span>{p.status === "waiting" && <span className="text-amber">waiting a minute</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {(scan?.status === "understanding" || done) && (
              <div className="py-5">
                <div className="flex items-center gap-3"><StepDot state={done ? "done" : "now"} /><span className="text-[16px] font-semibold">{done ? (old ? `This read covered ${read} pages. Petri lists the features when you open the brief` : `Found ${features.length} features`) : "Listing every feature, with the page it came from"}</span></div>
                {scan?.briefError && <div className="ml-9 mt-1.5 text-[13px] text-amber">Claude Code couldn't write the brief: {scan.briefError}</div>}
              </div>
            )}
          </div>
          <div className="mt-6 flex items-center gap-3 text-[12px] text-muted">
            <Logo id="firecrawl" size={14} />
            {L.me?.read === "key" ? "Firecrawl, on Petri's key until you add yours on One" : "Firecrawl, on your own account"}
          </div>
          {done && (
            <div className="mt-8 flex items-center gap-3">
              <Btn to="/brief" size="lg">Check what Petri found <ArrowRight size={16} /></Btn>
              <Btn kind={old ? "secondary" : "ghost"} to={`/reading?url=${encodeURIComponent(scan!.host)}&fresh`}><ArrowsClockwise size={14} /> {old ? "Read every page, up to 29 Firecrawl credits" : "Read again, up to 29 Firecrawl credits"}</Btn>
            </div>
          )}
        </div>

        <div className="sticky top-24 self-start">
          <Browser page={pages[at]} host={scan?.host ?? site} live={!done && at === live} />
          {pages.some((p) => p.screenshot) && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {pages.map((p, i) => p.screenshot && (
                <button key={p.url} type="button" onClick={() => setPick(i)} className={`h-[52px] w-[92px] shrink-0 overflow-hidden rounded-[6px] border ${i === at ? "border-ink" : "border-line opacity-70 hover:opacity-100"}`}>
                  <img src={p.screenshot} alt={p.path} className="h-full w-full object-cover object-top" />
                </button>
              ))}
            </div>
          )}
          {features.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between"><Label>Features found</Label><span className="tnum text-13 text-muted">{features.length}</span></div>
              <div className="mt-2 divide-y divide-line border-y border-line">
                {features.map((f) => (
                  <div key={f.name} className="flex items-center justify-between gap-4 py-2 text-[14px]">
                    <span className="font-medium">{f.name}</span>
                    <span className="truncate font-mono text-[11px] text-faint">{f.from.join("  ")}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function StepDot({ state }: { state: "done" | "now" }) {
  return state === "done"
    ? <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-white"><CheckIcon size={12} weight="bold" /></span>
    : <span className="flex h-6 w-6 items-center justify-center rounded-full border-[1.5px] border-ink"><span className="h-2 w-2 animate-pulse rounded-full bg-ink" /></span>;
}

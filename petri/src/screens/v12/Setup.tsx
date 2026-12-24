// Set up (shared): the pieces the Read, Search and Searching boards share. Real data only (D from kit).
// Numbers for a state halfway through are derived from the real finals here, in one place, so every
// board shows the same number for the same thing.
import type { CSSProperties, ReactNode } from "react";
import { Check, Star, ArrowRight, Globe, Translate, CalendarBlank, UsersThree, PencilSimple, Plus, X } from "@phosphor-icons/react";
import { D, KIND, KindChip, Kind, PLogo, SiteBadge, k, usd, findsList, feed, Find, Btn, Label, Dot } from "./kit";

// ---------------------------------------------------------------- the read
export const PAGES = D.scan.pages as any[];
export const HOME = PAGES[0];
export const MAPPED = D.scan.mapped as number; // 1,585
export const LEARNED = D.scan.learned as { offer: string; voice: string; audience: string[]; rivals: string[]; keywords: string[] };
/** Firecrawl credits: map 1, the home page read closely 5, every other page 1 (24 pages = 29). */
export const creditsAt = (pagesStarted: number) => 1 + (pagesStarted >= 1 ? 5 : 0) + Math.max(0, pagesStarted - 1);
export const READ_CREDITS = creditsAt(PAGES.length);
/** The live read is frozen at page 9: home read closely, pages 2–8 done, page 9 being read. */
export const READING_AT = 9;
export const CTA_TEXT: string = (PAGES.find((p) => p.probe?.cta)?.probe.cta.text as string) ?? "Download on the App Store";

/** Where the three things sit on a page (fractions of the 1920×1080 shot). The home page has no probe, so its hero is placed by eye. */
export type Box = { id: "sell" | "say" | "do"; x: number; y: number; w: number; h: number };
export function boxesOf(p: any): Box[] {
  if (p.path === "/") return [
    { id: "sell", x: 0.302, y: 0.352, w: 0.396, h: 0.156 },
    { id: "say", x: 0.358, y: 0.516, w: 0.284, h: 0.07 },
    { id: "do", x: 0.457, y: 0.6, w: 0.086, h: 0.06 },
  ];
  const vw = p.probe?.vw ?? 1920, vh = 1080;
  const out: Box[] = [];
  const add = (id: Box["id"], b: any) => b && out.push({ id, x: b.x / vw, y: b.y / vh, w: b.w / vw, h: Math.min(b.h, vh - b.y) / vh });
  add("sell", p.probe?.h1); add("say", p.probe?.sub); add("do", p.probe?.cta);
  return out;
}
export const BOX_NAME: Record<Box["id"], string> = { sell: "What you sell", say: "How you say it", do: "What you want them to do" };
export const BOX_N: Record<Box["id"], number> = { sell: 1, say: 2, do: 3 };
export const BOX_ANSWER: Record<Box["id"], string> = { sell: LEARNED.offer, say: cap(LEARNED.voice), do: CTA_TEXT };
function cap(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }

/** Features in the order the read met them (first page each was seen on). */
export const FEATURES = D.brief.features as { name: string; from: string[]; star: boolean; on: boolean }[];
export function featuresFoundBy(pathsDone: string[]) {
  return FEATURES.filter((f) => f.from.some((p) => pathsDone.includes(p)));
}

/** Search topics exactly as the app builds them: one per phrase group, hashtags dealt round the topics. */
export type Topic = { name: string; phrases: string[]; hashtags: string[]; star: boolean };
export const TOPICS: Topic[] = (() => {
  const byName = new Map(FEATURES.map((f) => [f.name.toLowerCase(), f]));
  const out: Topic[] = (D.brief.phrases as any[]).filter((g) => g.items.length).map((g) => ({ name: g.feature, phrases: g.items, hashtags: [], star: !!byName.get(g.feature.toLowerCase())?.star }));
  (D.brief.hashtags as string[]).forEach((h, i) => out[i % out.length].hashtags.push(h));
  return out;
})();

// ---------------------------------------------------------------- the search
export const APPS3 = ["youtube", "instagram", "tiktok"] as const;
export type App = (typeof APPS3)[number];
export const APP_NAME: Record<string, string> = { youtube: "YouTube", instagram: "Instagram", tiktok: "TikTok", x: "X" };
export const PLAN = D.search.plan;
export const QUOTE = D.search.quote;
export const SPENT = D.search.spent as number; // 0.903
export const TIKTOK_MIN = 0.5; // from D.search.apps.tiktok.error: "the allowed minimum of $0.50"
const FIND_KINDS = ["breakout", "steady", "rising"] as const;
const findKeys = (kd: (typeof FIND_KINDS)[number]) => (D.finds[kd] as any[]).map((x) => ({ key: x.key as string, platform: x.platform as string, kind: kd }));
export const ALL_FINDS = FIND_KINDS.flatMap(findKeys);
const youtubeCreators = (D.creators as any[]).filter((c) => c.platform === "youtube");
const instagramCreators = (D.creators as any[]).filter((c) => c.platform === "instagram");

export type Lane = { app: App; found: number; onTopic: number; measured: number; toMeasure: number; finds: number; byKind: Record<string, number>; usd: number; failed: boolean };
function laneOf(app: App, measuredKeys: Set<string> | null): Lane {
  const a = D.search.apps[app];
  const creators = (D.creators as any[]).filter((c) => c.platform === app);
  const measured = measuredKeys ? creators.filter((c) => measuredKeys.has(c.key)).length : a.measured;
  const fs = ALL_FINDS.filter((f) => f.platform === app && (!measuredKeys || measuredKeys.has(f.key)));
  const byKind: Record<string, number> = { breakout: 0, steady: 0, rising: 0 };
  fs.forEach((f) => byKind[f.kind]++);
  return { app, found: a.found, onTopic: a.onTopic, measured, toMeasure: a.measured, finds: fs.length, byKind, usd: a.usd, failed: a.status === "failed" };
}
/** Finished search: the real numbers. */
export const FINAL = APPS3.map((a) => laneOf(a, null));
/** Halfway: finding and topic checks are done, Instagram is measured, YouTube has measured 11 of its 18 creators
 *  (the first 11 in the saved order). Spend is Instagram's real $0.90 (YouTube is free), so it already equals the final. */
export const MID_YT_MEASURED = 11;
export const MEASURED_MID = new Set<string>([...instagramCreators.map((c) => c.key), ...youtubeCreators.slice(0, MID_YT_MEASURED).map((c) => c.key)]);
export const MID = APPS3.map((a) => laneOf(a, MEASURED_MID));
export const sum = (ls: Lane[], f: (l: Lane) => number) => ls.reduce((s, l) => s + f(l), 0);
export const kindTotal = (ls: Lane[], kd: string) => sum(ls, (l) => l.byKind[kd] ?? 0);

// ---------------------------------------------------------------- videos for the lanes
const FEED = feed();
export const feedOf = (videoId: string) => FEED.find((f) => f.videoId === videoId) ?? null;
export type Item = { t: "kept"; v: any; f: Find | null } | { t: "out"; name: string; why: string; views: number; platform: string };
/** One lane's stream: real kept videos (with covers) and real left-out ones (no cover was kept, only the reason). */
export function laneItems(app: string, keptFirst = true): Item[] {
  const kept: Item[] = (D.videos as any[]).filter((v) => v.platform === app && v.poster).map((v) => ({ t: "kept", v, f: feedOf(v.id) }));
  const out: Item[] = (D.search.dropped as any[]).filter((d) => d.platform === app).map((d) => ({ t: "out", name: d.name, why: d.why, views: d.views, platform: d.platform }));
  const res: Item[] = [];
  let i = 0, j = 0;
  // two kept, one left out: about the real ratio on YouTube (54 kept of 113) and close on Instagram
  while (i < kept.length || j < out.length) {
    if (keptFirst) { if (i < kept.length) res.push(kept[i++]); if (i < kept.length) res.push(kept[i++]); if (j < out.length) res.push(out[j++]); }
    else { if (j < out.length) res.push(out[j++]); if (i < kept.length) res.push(kept[i++]); if (i < kept.length) res.push(kept[i++]); }
  }
  return res;
}

// ---------------------------------------------------------------- top finds (the payoff)
const ALLF = findsList();
const best = (kd: Kind, by: (f: Find) => number) => ALLF.filter((f) => f.kind === kd && f.poster).sort((a, b) => by(b) - by(a))[0];
export const TOP3: Find[] = [
  best("breakout", (f) => f.over ?? 0),
  best("steady", (f) => Number(f.short.split("/")[0]) / Number(f.short.split("/")[1] || 1)),
  best("rising", (f) => parseFloat(f.short) || 0),
].filter(Boolean);
export const exampleOf = (kd: Kind): Find => ALLF.find((f) => f.kind === kd && f.hist.length >= 10) ?? ALLF.find((f) => f.kind === kd)!;

// ---------------------------------------------------------------- sites
export const SITES = D.sites as any[];
export const fmtDay = (s?: string | null) => (s ? new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");

// ---------------------------------------------------------------- small pieces
export function SetupCSS() {
  return (
    <style>{`
@keyframes su-pop { from { opacity: 0; transform: translateY(6px) scale(.96); } to { opacity: 1; transform: none; } }
@keyframes su-slide { from { opacity: 0; transform: translateX(-28px); } to { opacity: 1; transform: none; } }
@keyframes su-breathe { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }
@keyframes su-glow { 0%, 100% { box-shadow: 0 0 10px 2px rgba(155,227,191,.45); } 50% { box-shadow: 0 0 22px 6px rgba(155,227,191,.7); } }
@keyframes su-dash { to { background-position: 12px 0, -12px 100%, 0 -12px, 100% 12px; } }
@keyframes su-tile-scan { from { top: 8%; } to { top: 88%; } }
@keyframes su-caret { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
.v12 .su-caret { animation: su-caret 1.05s step-end infinite; }
.v12 .su-pop { animation: su-pop .5s cubic-bezier(.2,.8,.2,1) both; }
.v12 .su-slide { animation: su-slide .7s cubic-bezier(.2,.8,.2,1) both; }
.v12 .su-breathe { animation: su-breathe 1.6s ease-in-out infinite; }
.v12 .su-glow { animation: su-glow 2.2s ease-in-out infinite; }
.v12 .su-tile-scan { animation: su-tile-scan 2.4s ease-in-out infinite alternate; }
.v12 .su-landing { background-image: linear-gradient(90deg, #9BE3BF 50%, transparent 0), linear-gradient(90deg, #9BE3BF 50%, transparent 0), linear-gradient(0deg, #9BE3BF 50%, transparent 0), linear-gradient(0deg, #9BE3BF 50%, transparent 0);
  background-repeat: repeat-x, repeat-x, repeat-y, repeat-y; background-size: 12px 1.5px, 12px 1.5px, 1.5px 12px, 1.5px 12px; background-position: 0 0, 0 100%, 0 0, 100% 0; animation: su-dash .8s linear infinite; }
`}</style>
  );
}

/** On/off switch. Forest when on. With onClick (the app) it is a real switch; boards draw it still. */
export function Toggle({ on, dark, size = "md", onClick, label }: { on: boolean; dark?: boolean; size?: "sm" | "md"; onClick?: () => void; label?: string }) {
  const w = size === "sm" ? 28 : 34, h = size === "sm" ? 16 : 20, kn = h - 4;
  const knob = (
    <span aria-hidden style={{ width: w, height: h, borderRadius: 999, background: on ? "#447D5D" : dark ? "rgba(247,247,242,.18)" : "#D6D3CA", position: "relative", display: "inline-block", flexShrink: 0, transition: "background .15s" }}>
      <span style={{ position: "absolute", top: 2, left: on ? w - kn - 2 : 2, width: kn, height: kn, borderRadius: 999, background: "#fff", boxShadow: "0 1px 2px rgba(11,12,10,.2)", transition: "left .15s" }} />
    </span>
  );
  if (!onClick) return knob;
  return <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onClick} style={{ border: 0, background: "none", padding: 0, display: "inline-flex", alignItems: "center", minHeight: 24 }}>{knob}</button>;
}

/** A word Petri searches for: a phrase, or a hashtag. */
export function Word({ children, tag, dark, remove, onRemove, style }: { children: ReactNode; tag?: boolean; dark?: boolean; remove?: boolean; onRemove?: () => void; style?: CSSProperties }) {
  const x = { width: 18, height: 18, marginLeft: 3, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center", color: "#7C7A72" } as CSSProperties;
  return (
    <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full" style={{ height: 26, padding: remove || onRemove ? "0 4px 0 10px" : "0 10px", fontSize: 13, lineHeight: "18px", background: dark ? "rgba(247,247,242,.08)" : "#F0EFEA", color: tag ? (dark ? "#A8A69E" : "#57564F") : dark ? "#F7F7F2" : "#0B0C0A", ...style }}>
      {tag && <span style={{ opacity: 0.6, marginRight: 1 }}>#</span>}{children}
      {onRemove ? <button type="button" aria-label={`Remove ${typeof children === "string" ? children : ""}`.trim()} onClick={onRemove} className="v12-x" style={{ ...x, border: 0, background: "none", padding: 0 }}><X size={10} weight="bold" /></button>
        : remove && <span aria-label="Remove" style={x}><X size={10} weight="bold" /></span>}
    </span>
  );
}

/** The chip that adds a word. While typing it becomes an input (focused shows the caret and the forest ring). */
export function AddWord({ label, typed, focused }: { label: string; typed?: string; focused?: boolean }) {
  if (typed != null) return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full" style={{ height: 26, padding: "0 10px", fontSize: 13, lineHeight: "18px", background: "#fff", color: "#0B0C0A", border: focused ? "1.5px solid #447D5D" : "1.5px dashed #447D5D", boxShadow: focused ? "0 0 0 3px rgba(68,125,93,.16)" : undefined }}>
      {typed}{focused && <span className="su-caret" style={{ display: "inline-block", width: 1.5, height: 15, background: "#0B0C0A", marginLeft: -4 }} />}
      <span className="mono" style={{ fontSize: 10, color: "#7C7A72" }}>↵</span>
    </span>
  );
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full" style={{ height: 26, padding: "0 10px 0 8px", fontSize: 13, lineHeight: "18px", color: "#57564F", border: "1px dashed #D6D3CA" }}>
      <Plus size={11} weight="bold" />{label}
    </span>
  );
}

/** A count of one kind of find, drawn in that kind's colours. */
export function KindCount({ kind, n, label, zero }: { kind: Kind; n: number; label?: string; zero?: boolean }) {
  if (!n && !zero) return null;
  const c = KIND[kind];
  const name = label ?? (kind === "breakout" ? (n === 1 ? "breakout" : "breakouts") : kind === "most" ? "most viewed" : kind === "check" ? "to check" : kind);
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full" style={{ background: c.bg, color: c.fg, border: c.border ? `1px solid ${c.border}` : undefined, fontSize: 11, lineHeight: "16px", padding: "2px 8px", fontWeight: 500 }}>
      <span className="mono" style={{ fontWeight: 500 }}>{n}</span>{name}
    </span>
  );
}

/** Round tick: done. */
export const Tick = ({ s = 16, dark }: { s?: number; dark?: boolean }) => (
  <span style={{ width: s, height: s, borderRadius: 99, background: dark ? "#9BE3BF" : "#447D5D", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
    <Check size={s * 0.62} weight="bold" color={dark ? "#1E4234" : "#fff"} />
  </span>
);

/** The number marker shared by a box on the page and its answer. */
export const BoxN = ({ n, dark = true, live }: { n: number; dark?: boolean; live?: boolean }) => (
  <span className="mono" style={{ width: 18, height: 18, borderRadius: 6, background: live ? "transparent" : dark ? "#9BE3BF" : "#447D5D", border: live ? "1.5px dashed #9BE3BF" : "none", color: live ? "#9BE3BF" : dark ? "#1E4234" : "#fff", fontSize: 11, fontWeight: 500, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{n}</span>
);

/** A page screenshot with the three boxes on it and, while reading, the scan line. */
export function PageShot({ page, boxes = [], landing, scanAt, labels = true, scale = 1, fill }: { page: any; boxes?: Box[]; landing?: Box["id"] | null; scanAt?: number | null; labels?: boolean | "n"; scale?: number; fill?: boolean }) {
  const body = <PageShotBody page={page} boxes={boxes} landing={landing} scanAt={scanAt} labels={labels} scale={scale} />;
  if (!fill) return <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", overflow: "hidden", background: "#1B1B19" }}>{body}</div>;
  // Fill any box: the 16:9 page is scaled to cover it and centred, so the boxes stay on their words.
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#1B1B19", containerType: "size" } as CSSProperties}>
      <div style={{ position: "absolute", left: "50%", top: 0, width: "max(100cqw, 177.78cqh)", height: "max(100cqh, 56.25cqw)", transform: "translateX(-50%)" }}>{body}</div>
    </div>
  );
}

function PageShotBody({ page, boxes = [], landing, scanAt, labels = true, scale = 1 }: { page: any; boxes?: Box[]; landing?: Box["id"] | null; scanAt?: number | null; labels?: boolean | "n"; scale?: number }) {
  return (
    <>
      <img src={page.screenshot} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />
      {scanAt != null && (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: `${scanAt * 100}%`, bottom: 0, background: "rgba(11,12,10,.5)" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: `calc(${scanAt * 100}% - 70px)`, height: 70, background: "linear-gradient(180deg, rgba(155,227,191,0), rgba(155,227,191,.16))" }} />
          <div className="su-glow" style={{ position: "absolute", left: 0, right: 0, top: `${scanAt * 100}%`, height: 2, background: "#9BE3BF" }} />
        </>
      )}
      {boxes.map((b, i) => {
        const live = landing === b.id;
        const side = b.id === "sell" ? "top" : b.id === "say" ? "left" : "right";
        const tag: CSSProperties = side === "top" ? { left: -1, bottom: "calc(100% + 6px)" } : side === "left" ? { right: "calc(100% + 8px)", top: "50%", transform: "translateY(-50%)" } : { left: "calc(100% + 8px)", top: "50%", transform: "translateY(-50%)" };
        return (
          <div key={b.id} className={live ? "su-landing" : "su-pop"} style={{ position: "absolute", left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%`, borderRadius: 6 * scale, border: live ? "none" : "1.5px solid #9BE3BF", background: live ? "rgba(155,227,191,.06)" : "rgba(155,227,191,.10)", animationDelay: live ? undefined : `${0.25 + i * 0.35}s` }}>
            {labels === "n" && <span style={{ position: "absolute", left: -7, top: -9 }}><BoxN n={BOX_N[b.id]} live={live} /></span>}
            {labels === true && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap" style={{ position: "absolute", ...tag, height: 22 * scale, padding: `0 ${8 * scale}px 0 ${3 * scale}px`, borderRadius: 7 * scale, background: live ? "rgba(11,12,10,.78)" : "#9BE3BF", color: live ? "#9BE3BF" : "#1E4234", fontSize: 12 * scale, fontWeight: 600, border: live ? "1px solid rgba(155,227,191,.5)" : "none" }}>
                <BoxN n={BOX_N[b.id]} live={live} />{BOX_NAME[b.id]}{live && <span className="live-dot" style={{ width: 6, height: 6 }} />}
              </span>
            )}
          </div>
        );
      })}
    </>
  );
}

/** One page in the strip: real screenshot when read, path only while queued. */
export function PageTile({ p, state, w = 104, path = true, onScreen }: { p: any; state: "done" | "live" | "queued"; w?: number; path?: boolean; onScreen?: boolean }) {
  const h = Math.round((w * 9) / 16);
  return (
    <div style={{ width: w, flexShrink: 0 }}>
      <div style={{ width: w, height: h, borderRadius: 8, overflow: "hidden", position: "relative", background: state === "queued" ? "rgba(247,247,242,.04)" : "#1B1B19", border: state === "queued" ? "1px dashed rgba(247,247,242,.18)" : onScreen ? "1.5px solid #F7F7F2" : state === "live" ? "1.5px solid #9BE3BF" : "1px solid rgba(247,247,242,.10)" }}>
        {state !== "queued" && <img src={p.screenshot} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top", opacity: state === "live" ? 0.9 : 1 }} />}
        {state === "live" && !onScreen && <div className="su-tile-scan" style={{ position: "absolute", left: 0, right: 0, height: 1.5, background: "#9BE3BF", boxShadow: "0 0 8px 2px rgba(155,227,191,.6)" }} />}
        {state === "done" && <span style={{ position: "absolute", right: 4, top: 4 }}><Tick s={14} dark /></span>}
        {state === "live" && <span style={{ position: "absolute", right: 5, top: 5, width: 14, height: 14, borderRadius: 99, background: "rgba(11,12,10,.75)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><span className="live-dot" style={{ width: 6, height: 6 }} /></span>}
        {state === "queued" && path && <span className="mono clamp1" style={{ position: "absolute", left: 6, right: 6, top: "50%", transform: "translateY(-50%)", fontSize: 10, color: "rgba(247,247,242,.35)", textAlign: "center" }}>{p.path}</span>}
      </div>
      {path && <div className="mono clamp1" style={{ fontSize: 11, lineHeight: "14px", marginTop: 6, color: state === "queued" ? "rgba(247,247,242,.35)" : state === "live" ? "#9BE3BF" : "#A8A69E" }}>{p.path === "/" ? "/ home" : p.path}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- your sites (switcher popover and phone sheet)
export function SitesList({ current = "getnummo.com", phone }: { current?: string; phone?: boolean }) {
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between" style={{ padding: phone ? "0 0 10px" : "4px 8px 10px" }}>
        <Label>Your sites</Label><span className="t-tiny faint">{SITES.length} read</span>
      </div>
      {SITES.map((s) => {
        const on = s.host === current;
        const f = s.finds ?? {};
        const kinds: [Kind, number][] = ([["breakout", f.breakout], ["steady", f.steady], ["rising", f.rising], ["most", f.mostViewed]] as [Kind, number][]).filter(([, n]) => n > 0);
        return (
          <div key={s.host} className="flex gap-3" style={{ padding: phone ? "14px 12px" : 12, borderRadius: 12, background: on ? "#F7F7F2" : "transparent", border: on ? "1px solid #E6E4DE" : "1px solid transparent", marginBottom: 4 }}>
            <SiteBadge host={s.host} size={36} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="clamp1" style={{ fontSize: 14, fontWeight: 600, lineHeight: "20px" }}>{s.host}</span>
                {on && <Check size={15} weight="bold" color="#447D5D" style={{ marginLeft: "auto", flexShrink: 0 }} />}
              </div>
              <div className="t-small muted clamp1">{s.kind} · searched {fmtDay(s.searchedAt)}</div>
              <div className="flex flex-wrap gap-1" style={{ marginTop: 8 }}>{kinds.map(([kd, n]) => <KindCount key={kd} kind={kd} n={n} />)}</div>
              <div className="mono" style={{ fontSize: 11, color: "#7C7A72", marginTop: 8 }}>{s.pages} pages · {s.found} videos · {usd(s.spent)}</div>
            </div>
          </div>
        );
      })}
      <div style={{ height: 1, background: "#E6E4DE", margin: phone ? "8px 0 14px" : "6px 0 12px" }} />
      <div style={{ padding: phone ? 0 : "0 8px 4px" }}>
        <Label style={{ marginBottom: 8 }}>Read a new site</Label>
        <div className="flex gap-2">
          <div className="flex flex-1 items-center gap-1" style={{ height: phone ? 44 : 40, borderRadius: 10, background: "#F0EFEA", padding: "0 12px", fontSize: 14, minWidth: 0 }}>
            <span className="mono" style={{ fontSize: 13, color: "#7C7A72" }}>https://</span><span style={{ color: "#7C7A72" }}>yourproduct.com</span>
          </div>
          <Btn kind="secondary" size={phone ? "lg" : "md"} icon={<Plus size={15} />}>Read</Btn>
        </div>
      </div>
    </div>
  );
}

export { Star, ArrowRight, Globe, Translate, CalendarBlank, UsersThree, PencilSimple, Dot, k };

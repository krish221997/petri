// Results: what each video you posted brought in, views (the platform) → link clicks (Dub) → sign-ups (PostHog).
// There is no results data yet. The populated boards use ILLUSTRATIVE numbers (VIDS below), flagged on the
// whiteboard, never on screen. Everything else (titles of finds, × their average, the Make video, stills) is real.
import type { ReactNode } from "react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarBlank, CaretDown, Check, Copy, LinkSimple } from "@phosphor-icons/react";
import { Ascii, Avatar, Btn, D, Dot, Frame, Header, KindChip, Label, MFrame, PLogo, PLATFORM_NAME, PROTO, Stage, creatorOf, k, mmss, still, times, to, useD } from "./kit";
import { authorizeUrl, resultsApi } from "./live";

const F = D.finds;
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
const MAKE_TITLE = sentence(String(D.make.script.title)); // "Six rules for your paycheck"

/** ILLUSTRATIVE (whiteboard-flagged): daily views, link clicks and sign-ups since each video went live. */
type Vid = { id: string; title: string; short: string; platform: string; cover: string; like: string; views: number[]; clicks: number[]; signups: number[] };
export const VIDS: Vid[] = [
  { id: "v1", title: MAKE_TITLE, short: "Six rules", platform: "instagram", cover: still(0), like: "instagram:peterstewiestartup", views: [3100, 9800, 12400, 8600, 6200, 4500, 3600], clicks: [82, 252, 318, 221, 160, 116, 91], signups: [9, 38, 49, 34, 25, 17, 14] },
  { id: "v2", title: "Spend $4,000 or $3,000", short: "$4,000 or $3,000", platform: "instagram", cover: still(40), like: "instagram:walletpsychology", views: [1900, 3400, 3100, 2400, 1800], clicks: [47, 84, 77, 59, 43], signups: [6, 11, 10, 8, 6] },
  { id: "v3", title: "One number for today", short: "One number", platform: "youtube", cover: still(51), like: "youtube:Money with Meghna", views: [1400, 2600, 2100], clicks: [29, 55, 44], signups: [4, 7, 6] },
];
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const tot = (v: Vid) => ({ views: sum(v.views), clicks: sum(v.clicks), signups: sum(v.signups) });
const T = { views: sum(VIDS.map((v) => tot(v).views)), clicks: sum(VIDS.map((v) => tot(v).clicks)), signups: sum(VIDS.map((v) => tot(v).signups)) };
const n = (x: number) => x.toLocaleString("en-US");
const pct = (a: number, b: number) => `${((a / b) * 100).toFixed(1)}%`;
const BEST = VIDS[0];
const BT = tot(BEST);
const share = BT.signups / T.signups; // 186 / 244
const madeLike = (v: Vid) => { const c = creatorOf(v.like); const b = (F.breakout as any[]).find((x) => x.key === v.like); return { c, over: b?.over as number | undefined }; };

const STRAND = ["#9BE3BF", "rgba(247,247,242,.46)", "rgba(247,247,242,.24)"];
const RIBBON = ["rgba(155,227,191,.42)", "rgba(247,247,242,.16)", "rgba(247,247,242,.09)"];

// ---------------------------------------------------------------- the flow (a funnel that pours)
/** Three nodes (views, link clicks, sign-ups); each video is one strand that narrows as people drop off.
 *  Node sizes are drawn, not to scale (66,900 vs 244 would vanish); within a node, strands are to scale. */
function Flow({ w, h, vertical, sizes, at }: { w: number; h: number; vertical?: boolean; sizes: [number, number, number]; at: [number, number, number] }) {
  const T_ = 8, gap = 2;
  const vals = [VIDS.map((v) => tot(v).views), VIDS.map((v) => tot(v).clicks), VIDS.map((v) => tot(v).signups)];
  const C = vertical ? w / 2 : h / 2;
  const segs = sizes.map((H, j) => {
    const total = sum(vals[j]); const room = H - gap * (VIDS.length - 1);
    let y = C - H / 2;
    return vals[j].map((x) => { const s = Math.max(2, (x / total) * room); const seg = { a: y, b: y + s }; y += s + gap; return seg; });
  });
  const P = (m: number, c: number) => (vertical ? `${c} ${m}` : `${m} ${c}`);
  const ribbons: ReactNode[] = [];
  for (let j = 0; j < 2; j++) {
    const m1 = at[j] + T_, m2 = at[j + 1], mid = (m1 + m2) / 2;
    VIDS.forEach((_, i) => {
      const s1 = segs[j][i], s2 = segs[j + 1][i];
      ribbons.push(<path key={`${j}-${i}`} d={`M${P(m1, s1.a)} C${P(mid, s1.a)} ${P(mid, s2.a)} ${P(m2, s2.a)} L${P(m2, s2.b)} C${P(mid, s2.b)} ${P(mid, s1.b)} ${P(m1, s1.b)} Z`} fill={RIBBON[i]} />);
    });
  }
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", overflow: "visible" }}>
      {ribbons}
      {segs.map((col, j) => col.map((s, i) => vertical
        ? <rect key={`n${j}${i}`} x={s.a} y={at[j]} width={s.b - s.a} height={T_} rx={2} fill={STRAND[i]} />
        : <rect key={`n${j}${i}`} x={at[j]} y={s.a} width={T_} height={s.b - s.a} rx={2} fill={STRAND[i]} />))}
    </svg>
  );
}

function Spark({ v, w = 88, h = 28, days = 7, color = "#0B0C0A" }: { v: number[]; w?: number; h?: number; days?: number; color?: string }) {
  const max = Math.max(...v, 1); const step = w / (days - 1);
  const pts = v.map((x, i) => [i * step, h - 3 - (x / max) * (h - 6)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", flexShrink: 0, overflow: "visible" }}>
      <line x1={0} x2={w} y1={h - 0.5} y2={h - 0.5} stroke="#E6E4DE" strokeDasharray="2 3" />
      <path d={`${line} L${last[0]} ${h} L0 ${h} Z`} fill="rgba(11,12,10,.05)" />
      <path d={line} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r={2.5} fill={color} />
    </svg>
  );
}

const Logos = ({ ps, s = 16, white }: { ps: string[]; s?: number; white?: boolean }) => <span className="inline-flex items-center gap-1.5">{ps.map((p) => <span key={p} style={{ width: s + 8, height: s + 8, borderRadius: 7, background: white ? "rgba(247,247,242,.08)" : "#fff", border: white ? "1px solid rgba(247,247,242,.14)" : "1px solid #E6E4DE", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><PLogo p={p} s={s - 2} white={white && (p === "instagram" || p === "youtube")} /></span>)}</span>;

const STEPS = [
  { label: "Views", n: n(T.views), sub: "on Instagram and YouTube", apps: ["instagram", "youtube"] },
  { label: "Link clicks", n: n(T.clicks), sub: `${pct(T.clicks, T.views)} of views`, apps: ["dub"] },
  { label: "Sign-ups", n: n(T.signups), sub: `${pct(T.signups, T.clicks)} of clicks`, apps: ["posthog"] },
];

// ---------------------------------------------------------------- D20 Results
function FunnelStage() {
  const W = 668; const at: [number, number, number] = [0, Math.round(W * 0.4), Math.round(W * 0.78)];
  return (
    <Stage style={{ flex: 1, minWidth: 0, height: 400, padding: 28 }}>
      <div className="flex items-center justify-between">
        <span className="t-label" style={{ color: "#A8A69E" }}>Since you posted · {VIDS.length} videos</span>
        <div className="flex items-center gap-4">
          {VIDS.map((v, i) => <span key={v.id} className="flex items-center gap-1.5 t-small" style={{ color: i ? "#A8A69E" : "#F7F7F2" }}><span style={{ width: 8, height: 8, borderRadius: 2, background: STRAND[i] }} />{v.short}</span>)}
        </div>
      </div>
      <div style={{ position: "relative", height: 104, marginTop: 18 }}>
        {STEPS.map((s, i) => (
          <div key={s.label} style={{ position: "absolute", left: at[i], top: 0, width: i === 2 ? W - at[i] : at[1] - 16 }}>
            <div className="flex items-center gap-2"><Logos ps={s.apps} s={14} white /><span className="t-small" style={{ color: "#A8A69E" }}>{s.label}</span></div>
            <div className="t-big" style={{ marginTop: 10, color: i === 2 ? "#9BE3BF" : "#F7F7F2" }}>{s.n}</div>
            <div className="t-small clamp1" style={{ color: "#A8A69E", marginTop: 2 }}>{s.sub}</div>
          </div>
        ))}
      </div>
      <div style={{ position: "relative", marginTop: 8 }}>
        <Flow w={W} h={196} sizes={[192, 80, 40]} at={at} />
        <div style={{ position: "absolute", left: at[2] + 22, top: 98 - 26, whiteSpace: "nowrap" }}>
          <div className="flex items-baseline gap-2"><span className="mono" style={{ fontSize: 15, color: "#9BE3BF" }}>{BT.signups}</span><span className="t-small" style={{ color: "#A8A69E" }}>{BEST.short}</span></div>
          <div className="flex items-baseline gap-2" style={{ marginTop: 8 }}><span className="mono" style={{ fontSize: 15, color: "#F7F7F2" }}>{T.signups - BT.signups}</span><span className="t-small" style={{ color: "#A8A69E" }}>the other two</span></div>
        </div>
      </div>
    </Stage>
  );
}

function PlayingCover({ src, w, live = 0.62 }: { src: string; w: number; live?: number }) {
  const h = Math.round((w * 16) / 9);
  return (
    <div style={{ width: w, height: h, borderRadius: 12, overflow: "hidden", position: "relative", flexShrink: 0, background: "#F7F7F2", border: "1px solid #E6E4DE" }}>
      <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 3, background: "rgba(11,12,10,.12)" }}><div style={{ width: `${live * 100}%`, height: "100%", background: "#0B0C0A" }} /></div>
    </div>
  );
}

function MadeLike({ v, size = 20 }: { v: Vid; size?: number }) {
  const { c, over } = madeLike(v);
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Avatar src={c?.pic} s={size} name={c?.name} />
      <div className="min-w-0">
        <div className="clamp1" style={{ fontSize: 13, fontWeight: 600, lineHeight: "18px" }}>{c?.name}</div>
        <div className="flex items-center gap-1.5"><KindChip kind="breakout" size="sm" style={{ fontSize: 10, padding: "0 6px", lineHeight: "15px" }} /><span className="mono" style={{ fontSize: 11, color: "#57564F" }}>{times(over)} their average</span></div>
      </div>
    </div>
  );
}

function BestCard() {
  const s = (num: string, l: string) => <div><div className="mono" style={{ fontSize: 18, lineHeight: "24px", fontWeight: 500 }}>{num}</div><div className="t-small muted">{l}</div></div>;
  return (
    <div className="card flex flex-col" style={{ width: 372, flexShrink: 0, height: 400, padding: 20 }}>
      <div className="flex items-center justify-between"><Label>Best video</Label><span className="t-tiny faint">{BEST.views.length} days live</span></div>
      <div className="flex" style={{ gap: 16, marginTop: 14 }}>
        <PlayingCover src={BEST.cover} w={104} />
        <div className="flex min-w-0 flex-1 flex-col">
          <div style={{ fontSize: 16, fontWeight: 600, lineHeight: "22px" }}>{BEST.title}</div>
          <div className="t-small muted flex items-center gap-1.5" style={{ marginTop: 4 }}><PLogo p={BEST.platform} s={12} />{PLATFORM_NAME[BEST.platform]} · {mmss(D.make.videos?.[0]?.secs)}</div>
          <div style={{ marginTop: "auto" }}>
            <Label style={{ marginBottom: 8 }}>Made like</Label>
            <MadeLike v={BEST} size={28} />
          </div>
        </div>
      </div>
      <div className="grid" style={{ gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginTop: 18 }}>
        {s(n(BT.views), "views")}
        {s(n(BT.clicks), "link clicks")}
        {s(n(BT.signups), "sign-ups")}
      </div>
      <div style={{ flex: 1 }} />
      <div className="flex items-center gap-3" style={{ padding: "10px 12px", borderRadius: 10, background: "#E3FFF3" }}>
        <div style={{ flex: 1, height: 6, borderRadius: 99, background: "rgba(68,125,93,.18)", overflow: "hidden" }}><div style={{ width: `${share * 100}%`, height: "100%", background: "#447D5D" }} /></div>
        <span className="t-small" style={{ color: "#1E4234", whiteSpace: "nowrap" }}><span className="mono" style={{ fontSize: 12 }}>{BT.signups} of {T.signups}</span> sign-ups</span>
      </div>
    </div>
  );
}

const COLS = "minmax(0, 1fr) 210px 180px 130px 130px";

function Videos() {
  const head = (l: string, apps?: string[]) => <div className="flex items-center gap-2"><Label>{l}</Label>{apps && <span className="flex gap-1">{apps.map((p) => <PLogo key={p} p={p} s={12} />)}</span>}</div>;
  return (
    <div className="card" style={{ marginTop: 16, overflow: "hidden" }}>
      <div className="grid items-center" style={{ gridTemplateColumns: COLS, gap: 20, height: 44, padding: "0 20px", borderBottom: "1px solid #E6E4DE" }}>
        {head("Videos you posted")}{head("Made like")}{head("Views", ["instagram", "youtube"])}{head("Link clicks", ["dub"])}{head("Sign-ups", ["posthog"])}
      </div>
      {VIDS.map((v, i) => {
        const t = tot(v);
        return (
          <div key={v.id} className="grid items-center" style={{ gridTemplateColumns: COLS, gap: 20, padding: "10px 20px", borderBottom: "1px solid #F0EFEA" }}>
            <div className="flex min-w-0 items-center gap-3">
              <div style={{ width: 38, height: 68, borderRadius: 8, overflow: "hidden", border: "1px solid #E6E4DE", flexShrink: 0 }}><img src={v.cover} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>
              <div className="min-w-0">
                <div className="flex items-center gap-2"><span className="clamp1" style={{ fontSize: 14, fontWeight: 600 }}>{v.title}</span>{i === 0 && <span className="t-tiny" style={{ background: "#E3FFF3", color: "#1E4234", padding: "1px 6px", borderRadius: 99 }}>Best</span>}</div>
                <div className="t-small muted flex items-center gap-1.5" style={{ marginTop: 2 }}><PLogo p={v.platform} s={12} />{PLATFORM_NAME[v.platform]} · <span className="mono" style={{ fontSize: 12 }}>{v.views.length}</span> days live</div>
              </div>
            </div>
            <MadeLike v={v} />
            <div className="flex items-center gap-3"><Spark v={v.views} w={84} /><span className="mono" style={{ fontSize: 13 }}>{n(t.views)}</span></div>
            <div><div className="mono" style={{ fontSize: 13 }}>{n(t.clicks)}</div><div className="t-small muted">{pct(t.clicks, t.views)} of views</div></div>
            <div><div className="mono" style={{ fontSize: 13 }}>{n(t.signups)}</div><div className="t-small muted">{pct(t.signups, t.clicks)} of clicks</div></div>
          </div>
        );
      })}
      <div className="grid items-center" style={{ gridTemplateColumns: COLS, gap: 20, height: 52, padding: "0 20px", background: "#FBFBF8" }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Total</span><span />
        <span className="mono" style={{ fontSize: 13, fontWeight: 500, paddingLeft: 96 }}>{n(T.views)}</span>
        <span className="mono" style={{ fontSize: 13, fontWeight: 500 }}>{n(T.clicks)}</span>
        <span className="mono" style={{ fontSize: 13, fontWeight: 500 }}>{n(T.signups)}</span>
      </div>
    </div>
  );
}

export function Results() {
  return (
    <Frame nav="results">
      <Header
        eyebrow="Your finds"
        title="Results"
        lead={<>{BEST.title} brought 3 in 4 sign-ups</>}
        actions={<>
          <Btn kind="secondary" icon={<CalendarBlank size={16} />}>Since you posted<CaretDown size={13} /></Btn>
          <Btn arrow>Make more like this</Btn>
        </>}
      />
      <div className="flex" style={{ gap: 16, marginTop: 24 }}>
        <FunnelStage />
        <BestCard />
      </div>
      <Videos />
    </Frame>
  );
}

// ---------------------------------------------------------------- D21 Results · empty
function Need({ apps, label, sub, ready, status, row }: { apps: string[]; label: string; sub: string; ready?: boolean; status?: string; row?: boolean }) {
  if (row) return (
    <div className="flex items-center gap-3" style={{ padding: "12px 14px", borderRadius: 14, background: "#F7F7F2", border: "1px solid #E6E4DE", minWidth: 0 }}>
      <Logos ps={apps} s={16} />
      <div className="min-w-0 flex-1">
        <div style={{ fontSize: 14, fontWeight: 600, lineHeight: "20px" }}>{label}</div>
        <div className="t-small muted clamp1">{sub}</div>
        <div className="flex items-center gap-1.5 t-small" style={{ marginTop: 2, color: ready ? "#447D5D" : "#7C7A72" }}><Dot c={ready ? "#447D5D" : "#D6D3CA"} /><span className="clamp1">{status ?? (ready ? "Ready" : "Not connected")}</span></div>
      </div>
    </div>
  );
  return (
    <div className="flex flex-1 flex-col" style={{ padding: 16, borderRadius: 14, background: "#F7F7F2", border: "1px solid #E6E4DE", minWidth: 0 }}>
      <Logos ps={apps} s={16} />
      <div style={{ fontSize: 14, fontWeight: 600, marginTop: 14 }}>{label}</div>
      <div className="t-small muted clamp2">{sub}</div>
      <div className="mono" style={{ fontSize: 22, lineHeight: "28px", color: "#D6D3CA", marginTop: 12 }}>–</div>
      <div className="flex items-start gap-1.5 t-small" style={{ marginTop: 10, color: ready ? "#447D5D" : "#7C7A72" }}><span style={{ paddingTop: 5 }}><Dot c={ready ? "#447D5D" : "#D6D3CA"} /></span><span className="clamp2">{status ?? (ready ? "Ready" : "Not connected")}</span></div>
    </div>
  );
}

export function ResultsEmpty() {
  const vid = D.make.videos?.[0];
  return (
    <Frame nav="results">
      <Header eyebrow="Your finds" title="Results" lead="Views, link clicks and sign-ups for every video you post" />
      <div className="card" style={{ position: "relative", overflow: "hidden", marginTop: 24, minHeight: 600, padding: "56px 56px 40px" }}>
        <Ascii name="star" tone="ink" size={600} opacity={0.11} style={{ right: -110, top: -70 }} />
        <div style={{ position: "relative", maxWidth: 680 }}>
          <div className="t-big">Your first results land here after you post.</div>
          <div className="flex items-stretch" style={{ gap: 10, marginTop: 36 }}>
            <Need apps={["instagram", "youtube"]} label="Views" sub="From the post itself" ready />
            <span className="flex items-center faint" style={{ fontSize: 18 }}>→</span>
            <Need apps={["dub"]} label="Link clicks" sub="A short link in your bio" />
            <span className="flex items-center faint" style={{ fontSize: 18 }}>→</span>
            <Need apps={["posthog"]} label="Sign-ups" sub="On getnummo.com" />
          </div>
          <div className="flex items-center gap-3" style={{ marginTop: 32 }}>
            <Btn size="lg">Connect Dub and PostHog</Btn>
          </div>
        </div>
        <div className="flex items-center gap-3" style={{ position: "absolute", left: 56, right: 56, bottom: 32, paddingTop: 20, borderTop: "1px solid #E6E4DE" }}>
          <div style={{ width: 30, height: 53, borderRadius: 6, overflow: "hidden", border: "1px solid #E6E4DE", flexShrink: 0 }}><img src={still(0)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>
          <div className="min-w-0 flex-1">
            <div style={{ fontSize: 14, fontWeight: 600 }}>{MAKE_TITLE}</div>
            <div className="t-small muted">Ready to post · <span className="mono" style={{ fontSize: 12 }}>{mmss(vid?.secs)}</span> · made in Make yours</div>
          </div>
          <Btn kind="ghost" size="sm" arrow>Open it</Btn>
        </div>
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------- M11 Results (phone)
export function MResults() {
  const at: [number, number, number] = [0, 112, 224];
  return (
    <MFrame tabs tab="results" bottom={<Btn full size="lg" arrow>Make more like this</Btn>}>
      <div style={{ padding: "20px 16px 0" }}>
        <h1 className="t-title">Results</h1>
        <p className="t-small muted" style={{ marginTop: 4 }}>{BEST.title} brought 3 in 4 sign-ups</p>
      </div>
      <div style={{ padding: "16px 16px 0" }}>
        <Stage style={{ padding: "20px 18px", height: 354 }}>
          <div className="t-label" style={{ color: "#A8A69E" }}>Since you posted · {VIDS.length} videos</div>
          <div className="flex" style={{ marginTop: 14, gap: 16 }}>
            <div style={{ width: 124, flexShrink: 0 }}><Flow w={124} h={232} vertical sizes={[120, 58, 30]} at={at} /></div>
            <div className="min-w-0 flex-1" style={{ position: "relative", height: 290 }}>
              {STEPS.map((s, i) => (
                <div key={s.label} style={{ position: "absolute", left: 0, right: 0, top: at[i] - 4 }}>
                  <div className="flex items-center gap-1.5"><Logos ps={s.apps} s={12} white /><span className="t-small" style={{ color: "#A8A69E" }}>{s.label}</span></div>
                  <div className="serif" style={{ fontSize: 24, lineHeight: "30px", marginTop: 4, color: i === 2 ? "#9BE3BF" : "#F7F7F2" }}>{s.n}</div>
                  <div className="clamp1" style={{ fontSize: 12, lineHeight: "16px", color: "#A8A69E" }}>{s.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </Stage>
      </div>
      <div style={{ padding: "20px 16px 24px" }}>
        <Label style={{ marginBottom: 10 }}>Videos you posted</Label>
        <div className="flex flex-col" style={{ gap: 8 }}>
          {VIDS.map((v, i) => {
            const t = tot(v);
            return (
              <div key={v.id} className="card flex" style={{ padding: 12, gap: 12 }}>
                <div style={{ width: 44, height: 78, borderRadius: 8, overflow: "hidden", border: "1px solid #E6E4DE", flexShrink: 0 }}><img src={v.cover} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-center gap-2"><span className="clamp1" style={{ fontSize: 14, fontWeight: 600 }}>{v.title}</span>{i === 0 && <span className="t-tiny" style={{ background: "#E3FFF3", color: "#1E4234", padding: "1px 6px", borderRadius: 99, flexShrink: 0 }}>Best</span>}</div>
                  <div className="t-small muted flex items-center gap-1.5"><PLogo p={v.platform} s={11} />{PLATFORM_NAME[v.platform]} · <span className="mono" style={{ fontSize: 12 }}>{v.views.length}</span> days live</div>
                  <div className="grid" style={{ gridTemplateColumns: "1.2fr 1fr 1fr", gap: 6, marginTop: "auto" }}>
                    {[[n(t.views), "views"], [n(t.clicks), "clicks"], [n(t.signups), "sign-ups"]].map(([a, b]) => <div key={b}><div className="mono" style={{ fontSize: 13, lineHeight: "18px" }}>{a}</div><div className="t-tiny faint">{b}</div></div>)}
                  </div>
                </div>
                <div style={{ alignSelf: "center" }}><Spark v={v.views} w={52} h={26} /></div>
              </div>
            );
          })}
        </div>
      </div>
    </MFrame>
  );
}

// ---------------------------------------------------------------- live: the app's Results (GET /api/results, POST /api/results/link, /post)
// Only what the person's own apps say: clicks on their Dub links, visits and sign-ups in their PostHog, their
// reels' numbers read again from Instagram. Nothing estimated; a part with no data says what it needs.
type Series = { day: string; clicks?: number; visits?: number; signups?: number };
type LinkRow = { id?: string; short?: string; url: string; from?: string | null; at: string; ok?: boolean; error?: string | null; series: Series[] };
export type Res = {
  links: LinkRow[];
  product: { ok: boolean; error?: string; project?: string | null; rows?: Series[] };
  posts: any[]; outreach: any[];
  can: { dub: boolean; posthog: boolean; apify: boolean };
};

let RS: { host: string | null; data: Res | null; error: string | null; busy: boolean } = { host: null, data: null, error: null, busy: false };
let rsVer = 0;
const rsSubs = new Set<() => void>();
const rsSet = (p: Partial<typeof RS>) => { RS = { ...RS, ...p }; rsVer++; rsSubs.forEach((f) => f()); };
async function loadResults(force = false) {
  if (PROTO || !D.loaded || !D.host) return;
  if (!force && RS.host === D.host && (RS.data || RS.busy || RS.error)) return;
  rsSet({ host: D.host, busy: true, error: null, ...(RS.host !== D.host ? { data: null } : {}) });
  try { rsSet({ data: (await resultsApi.get()) as Res, busy: false }); } catch (e) { rsSet({ error: (e as Error).message, busy: false }); }
}
function useResults() {
  useD();
  useSyncExternalStore((cb) => { rsSubs.add(cb); return () => rsSubs.delete(cb); }, () => rsVer);
  useEffect(() => { loadResults(); }, [D.loaded, D.host]);
  return RS;
}

const L = (x: any): any[] => (Array.isArray(x) ? x : []);
function totals(d: Res) {
  const rows = d.product?.ok ? L(d.product.rows) : null;
  const clicksByDay = new Map<string, number>();
  for (const l of L(d.links)) for (const p of L(l.series)) clicksByDay.set(p.day, (clicksByDay.get(p.day) ?? 0) + (p.clicks ?? 0));
  const days = [...clicksByDay.keys()].sort();
  return {
    views: L(d.posts).length ? sum(L(d.posts).map((p) => p.views ?? 0)) : null,
    clicks: d.can?.dub && L(d.links).length ? sum([...clicksByDay.values()]) : null,
    clickDays: days.map((x) => clicksByDay.get(x) ?? 0),
    signups: rows ? sum(rows.map((r) => r.signups ?? 0)) : null,
    visits: rows ? sum(rows.map((r) => r.visits ?? 0)) : null,
    signupDays: rows ? rows.map((r) => r.signups ?? 0) : [],
  };
}
const isEmpty = (d: Res) => !L(d.links).length && !L(d.posts).length && !(d.product?.ok && L(d.product.rows).some((r) => r.visits || r.signups));
const plural = (x: number, w: string) => `${x.toLocaleString("en-US")} ${w}${x === 1 ? "" : "s"}`;
const latestMake = () => L(D.makes).slice().sort((a, b) => String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? "")))[0] ?? null;
const missingApps = (d: Res) => [!d.can?.dub && "Dub", !d.can?.posthog && "PostHog"].filter(Boolean) as string[];
/** Reading one reel again: one result on Apify's Instagram scraper, priced at Petri's table ($2.60 per 1,000). */
const READ_COST = "under $0.01";

/** The one action while nothing has come in: connect what is missing, else make the bio link. */
function useNextStep(d: Res | null) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const miss = d ? missingApps(d) : [];
  const make = latestMake();
  if (!d) return null;
  if (miss.length) return { label: `Connect ${miss.join(" and ")}`, run: () => location.assign(authorizeUrl("/results")), busy, error, note: "Through One, on your own accounts" };
  return {
    label: busy ? "Making your link…" : "Make your bio link", busy, error, note: "A Dub link to your site that counts every click",
    run: async () => {
      if (busy) return;
      setBusy(true); setError(null);
      try { await resultsApi.link({ url: `https://${D.host}`, from: make?.title ?? null }); await loadResults(true); } catch (e) { setError((e as Error).message); }
      setBusy(false);
    },
  };
}

function MakeFoot({ phone }: { phone?: boolean }) {
  const nav = useNavigate();
  const m = latestMake();
  if (!m) return null;
  const ready = m.step === "video" && m.videos > 0;
  return (
    <div className="flex items-center gap-3" style={{ paddingTop: 16, borderTop: "1px solid #E6E4DE" }}>
      <div className="min-w-0 flex-1">
        <div className="clamp1" style={{ fontSize: 14, fontWeight: 600 }}>{sentence(String(m.title ?? "Your video"))}</div>
        <div className="t-small muted clamp1">{ready ? "Ready to post · " : ""}made in Make yours</div>
      </div>
      <Btn kind="ghost" size="sm" arrow onClick={() => nav(to(`/make/${encodeURIComponent(m.id)}`))}>{phone ? "Open" : "Open it"}</Btn>
    </div>
  );
}

function needs(d: Res) {
  const links = L(d.links).length;
  return [
    { apps: ["instagram"], label: "Views", sub: "Read again from your reel", ready: d.can?.apify, status: d.can?.apify ? "Ready" : "Connect Apify" },
    { apps: ["dub"], label: "Link clicks", sub: "A short link in your bio", ready: d.can?.dub, status: d.can?.dub ? (links ? plural(links, "link") : "Connected, no link yet") : "Not connected" },
    { apps: ["posthog"], label: "Sign-ups", sub: `On ${D.host}`, ready: d.can?.posthog && d.product?.ok, status: !d.can?.posthog ? "Not connected" : d.product?.ok ? `Reading ${d.product.project ?? "your project"}` : d.product?.error ?? "PostHog did not answer" },
  ];
}

function LiveEmpty({ d }: { d: Res }) {
  const step = useNextStep(d);
  return (
    <div className="card" style={{ position: "relative", overflow: "hidden", marginTop: 24, minHeight: 560, padding: "clamp(28px, 4vw, 56px)", display: "flex", flexDirection: "column" }}>
      <Ascii name="star" tone="ink" size={600} opacity={0.11} style={{ right: -230, top: -70 }} />
      <div style={{ position: "relative", maxWidth: 780 }}>
        <div className="t-big">Your first results land here after you post.</div>
        <div className="grid items-stretch" style={{ gridTemplateColumns: "minmax(0,1fr) auto minmax(0,1fr) auto minmax(0,1fr)", gap: 10, marginTop: 36 }}>
          {needs(d).flatMap((x, i) => [...(i > 0 ? [<span key={`a${i}`} className="flex items-center faint" style={{ fontSize: 18 }}>→</span>] : []), <Need key={x.label} {...x} />])}
        </div>
        {step && <div style={{ marginTop: 32 }}>
          {step.error && <div className="t-small" style={{ color: "#8A5A3B", marginBottom: 10 }}>{step.error}</div>}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><Btn size="lg" onClick={step.run} style={step.busy ? { opacity: 0.7 } : undefined}>{step.label}</Btn><span className="t-small muted">{step.note}</span></div>
        </div>}
      </div>
      <div style={{ flex: 1, minHeight: 32 }} />
      <div style={{ position: "relative" }}><MakeFoot /></div>
    </div>
  );
}

function DarkSpark({ v, w = 160, h = 28 }: { v: number[]; w?: number; h?: number }) {
  if (v.length < 2) return null;
  const max = Math.max(...v, 1); const step = w / (v.length - 1);
  const line = v.map((x, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)} ${(h - 3 - (x / max) * (h - 6)).toFixed(1)}`).join(" ");
  return <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ display: "block", maxWidth: w }}><path d={line} fill="none" stroke="#9BE3BF" strokeWidth={1.5} vectorEffect="non-scaling-stroke" /></svg>;
}

/** Views → link clicks → sign-ups, each from its own app, or what that part needs. */
function LiveFunnel({ d, phone }: { d: Res; phone?: boolean }) {
  const t = totals(d);
  const posts = L(d.posts).length, links = L(d.links).length;
  const cols = [
    { apps: ["instagram"], label: "Views", n: t.views, sub: t.views != null ? `on ${plural(posts, "reel")} you track` : d.can?.apify ? "Add your reel below" : "Connect Apify", spark: [] as number[] },
    { apps: ["dub"], label: "Link clicks", n: t.clicks, sub: t.clicks != null ? `${plural(links, "link")} · last 30 days` : d.can?.dub ? "Make your bio link" : "Connect Dub", spark: t.clickDays },
    { apps: ["posthog"], label: "Sign-ups", n: t.signups, sub: t.signups != null ? `${plural(t.visits ?? 0, "visit")} · last 30 days` : d.can?.posthog ? d.product?.error ?? "PostHog did not answer" : "Connect PostHog", spark: t.signupDays },
  ];
  return (
    <Stage style={{ padding: phone ? "20px 18px" : 28 }}>
      <span className="t-label" style={{ color: "#A8A69E" }}>From your own apps</span>
      <div className="grid" style={{ gridTemplateColumns: phone ? "1fr" : "repeat(3, minmax(0, 1fr))", gap: phone ? 18 : 24, marginTop: 18 }}>
        {cols.map((c, i) => (
          <div key={c.label} className="min-w-0" style={{ borderTop: phone && i ? "1px solid rgba(247,247,242,.14)" : "none", paddingTop: phone && i ? 16 : 0 }}>
            <div className="flex items-center gap-2"><Logos ps={c.apps} s={14} white /><span className="t-small" style={{ color: "#A8A69E" }}>{c.label}</span></div>
            <div className={phone ? "serif" : "t-big"} style={{ marginTop: 10, color: c.n == null ? "rgba(247,247,242,.3)" : i === 2 ? "#9BE3BF" : "#F7F7F2", fontSize: phone ? 28 : undefined, lineHeight: phone ? "34px" : undefined }}>{c.n == null ? "–" : c.n.toLocaleString("en-US")}</div>
            <div className="t-small clamp1" style={{ color: "#A8A69E", marginTop: 2 }}>{c.sub}</div>
            {c.spark.length > 1 && <div style={{ marginTop: 12 }}><DarkSpark v={c.spark} /></div>}
          </div>
        ))}
      </div>
    </Stage>
  );
}

function LinksCard({ d }: { d: Res }) {
  const [copied, setCopied] = useState<string | null>(null);
  const step = useNextStep(d);
  const links = L(d.links);
  return (
    <div className="card" style={{ padding: 20 }}>
      <div className="flex items-center justify-between gap-3"><Label>Your bio links</Label><span className="t-tiny faint flex items-center gap-1.5"><PLogo p="dub" s={11} />on Dub</span></div>
      {!links.length ? (
        <div style={{ marginTop: 14 }}>
          <div className="t-small muted">{d.can?.dub ? "No link yet. Put one in your bio to count clicks." : "Connect Dub to count clicks from your bio."}</div>
          {step && !L(d.links).length && <div style={{ marginTop: 12 }}><Btn kind="secondary" size="sm" icon={<LinkSimple size={14} />} onClick={step.run}>{d.can?.dub ? (step.busy ? "Making your link…" : "Make your bio link") : "Connect Dub"}</Btn></div>}
        </div>
      ) : links.map((l, i) => {
        const clicks = sum(L(l.series).map((p) => p.clicks ?? 0));
        return (
          <div key={l.id ?? l.url} className="flex items-center gap-3" style={{ padding: "12px 0", borderTop: i ? "1px solid #F0EFEA" : "none", marginTop: i ? 0 : 10 }}>
            <div className="min-w-0 flex-1">
              <div className="mono clamp1" style={{ fontSize: 13 }}>{(l.short ?? l.url).replace(/^https?:\/\//, "")}</div>
              <div className="t-small muted clamp1">{l.error ? l.error : l.from ? `For ${sentence(String(l.from))}` : `Made ${new Date(l.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`}</div>
            </div>
            <div className="shrink-0 text-right"><div className="mono" style={{ fontSize: 13 }}>{l.ok === false ? "–" : clicks.toLocaleString("en-US")}</div><div className="t-tiny faint">clicks · 30 days</div></div>
            {l.short && <button aria-label="Copy link" onClick={() => { navigator.clipboard?.writeText(l.short!); setCopied(l.short!); setTimeout(() => setCopied(null), 1600); }} style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid #E6E4DE", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, padding: 0 }}>{copied === l.short ? <Check size={14} color="#447D5D" weight="bold" /> : <Copy size={14} />}</button>}
          </div>
        );
      })}
    </div>
  );
}

function PostsCard({ d }: { d: Res }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const posts = L(d.posts);
  const read = async (u: string) => {
    if (busy) return;
    setBusy(u); setError(null);
    try { await resultsApi.post(u); setUrl(""); await loadResults(true); } catch (e) { setError((e as Error).message); }
    setBusy(null);
  };
  const days = (iso?: string) => (iso ? Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 86_400_000)) : null);
  return (
    <div className="card" style={{ padding: 20 }}>
      <div className="flex items-center justify-between gap-3"><Label>Reels you posted</Label><span className="t-tiny faint flex items-center gap-1.5"><PLogo p="instagram" s={11} />read on Instagram</span></div>
      {posts.map((p, i) => {
        const first = L(p.snaps)[0];
        const gain = first && p.views != null && first.views != null && p.views > first.views ? p.views - first.views : null;
        const live = days(p.posted);
        return (
          <div key={p.url} className="flex items-center gap-3" style={{ padding: "12px 0", borderTop: i ? "1px solid #F0EFEA" : "none", marginTop: i ? 0 : 10 }}>
            <div style={{ width: 34, height: 60, borderRadius: 7, overflow: "hidden", background: "#E6E4DE", flexShrink: 0 }}>{p.poster && <img src={p.poster} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}</div>
            <div className="min-w-0 flex-1">
              <a href={p.url} target="_blank" rel="noreferrer" className="clamp1" style={{ fontSize: 14, fontWeight: 600, color: "inherit", textDecoration: "none" }}>{String(p.caption ?? p.title ?? "Your reel").split("\n")[0] || "Your reel"}</a>
              <div className="t-small muted clamp1">{live != null ? `${plural(live, "day")} live · ` : ""}<span className="mono" style={{ fontSize: 12 }}>{k(p.likes)}</span> likes · <span className="mono" style={{ fontSize: 12 }}>{k(p.comments)}</span> comments</div>
            </div>
            <div className="shrink-0 text-right"><div className="mono" style={{ fontSize: 13 }}>{p.views != null ? p.views.toLocaleString("en-US") : "–"}</div><div className="t-tiny faint">{gain ? `+${k(gain)} since first read` : "views"}</div></div>
            {d.can?.apify && <Btn kind="ghost" size="sm" cost={READ_COST} onClick={() => read(p.url)}>{busy === p.url ? "Reading…" : "Read again"}</Btn>}
          </div>
        );
      })}
      {d.can?.apify ? (
        <div className="flex flex-wrap items-center gap-2" style={{ marginTop: posts.length ? 6 : 14 }}>
          <input value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && url.trim()) read(url.trim()); }} placeholder="instagram.com/reel/…" aria-label="Your reel's link" style={{ flex: "1 1 200px", minWidth: 0, height: 40, borderRadius: 10, border: "1px solid #D6D3CA", padding: "0 12px", fontSize: 14, background: "#fff", outline: "none" }} />
          <Btn kind="secondary" cost={READ_COST} onClick={() => url.trim() && read(url.trim())}>{busy && busy === url.trim() ? "Reading…" : "Add your reel"}</Btn>
        </div>
      ) : <div className="t-small muted" style={{ marginTop: 14 }}>Connect Apify to read your reels' views.</div>}
      {error && <div className="t-small" style={{ color: "#8A5A3B", marginTop: 10 }}>{error}</div>}
    </div>
  );
}

function AskedCard({ d }: { d: Res }) {
  const list = L(d.outreach);
  if (!list.length) return null;
  return (
    <div className="card" style={{ padding: 20 }}>
      <div className="flex items-center justify-between gap-3"><Label>Creators you asked</Label><span className="t-tiny faint flex items-center gap-1.5"><PLogo p="gmail" s={11} />drafts in your Gmail</span></div>
      {list.slice(0, 6).map((o, i) => { const c = creatorOf(o.handle); return (
        <div key={o.handle} className="flex items-center gap-3" style={{ padding: "10px 0", borderTop: i ? "1px solid #F0EFEA" : "none", marginTop: i ? 0 : 10 }}>
          <Avatar src={c?.pic} s={28} name={c?.name ?? o.handle} />
          <div className="min-w-0 flex-1"><div className="clamp1" style={{ fontSize: 13, fontWeight: 600 }}>{c?.name ?? o.handle}</div><div className="t-small muted clamp1">{o.subject}</div></div>
          <span className="t-tiny faint shrink-0">{new Date(o.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
        </div>
      ); })}
    </div>
  );
}

function Loading({ phone }: { phone?: boolean }) {
  return (
    <div className={phone ? "" : "card"} style={{ position: "relative", overflow: "hidden", marginTop: phone ? 16 : 24, minHeight: phone ? 360 : 520, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Ascii name="star" tone="ink" size={phone ? 300 : 460} opacity={0.08} style={{ left: "50%", top: "50%", transform: "translate(-50%,-50%)" }} />
      <div className="serif" style={{ position: "relative", fontSize: phone ? 22 : 26, color: "#57564F" }}>Reading your apps…</div>
    </div>
  );
}

function Trouble({ error, phone }: { error: string; phone?: boolean }) {
  return (
    <div className="card" style={{ marginTop: phone ? 16 : 24, padding: phone ? 20 : 32 }}>
      <div className="serif" style={{ fontSize: phone ? 22 : 26 }}>Results did not load</div>
      <div className="t-small" style={{ color: "#8A5A3B", marginTop: 8 }}>{error}</div>
      <div style={{ marginTop: 16 }}><Btn kind="secondary" onClick={() => loadResults(true)}>Try again</Btn></div>
    </div>
  );
}

function NoSite({ phone }: { phone?: boolean }) {
  const nav = useNavigate();
  return (
    <div style={{ position: "relative", overflow: "hidden", marginTop: phone ? 0 : 24, minHeight: phone ? 440 : 520, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 24 }}>
      <Ascii name="star" tone="ink" size={phone ? 300 : 460} opacity={0.1} style={{ left: "50%", top: "50%", transform: "translate(-50%,-50%)" }} />
      <div style={{ position: "relative" }}>
        <div className="serif" style={{ fontSize: phone ? 28 : 36, lineHeight: 1.15 }}>Add your site first</div>
        <div style={{ marginTop: 20, display: "inline-flex" }}><Btn arrow onClick={() => nav(to("/"))}>Add your site</Btn></div>
      </div>
    </div>
  );
}

/** The app's Results page (desktop, 900px and up). */
export function ResultsDesk() {
  const S = useResults();
  const nav = useNavigate();
  const d = S.data;
  const filled = d && !isEmpty(d);
  return (
    <Frame nav="results">
      <Header
        eyebrow="Your finds"
        title="Results"
        lead={filled ? "The last 30 days, from your own apps" : "Views, link clicks and sign-ups for every video you post"}
        actions={filled ? <Btn arrow onClick={() => nav(to("/make"))}>Make more like this</Btn> : undefined}
      />
      {!D.loaded ? <Loading /> : !D.host ? <NoSite /> : !d ? (S.error ? <Trouble error={S.error} /> : <Loading />) : !filled ? <LiveEmpty d={d} /> : (
        <div className="flex flex-col" style={{ gap: 16, marginTop: 24 }}>
          <LiveFunnel d={d} />
          <div className="grid items-start" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(380px, 100%), 1fr))", gap: 16 }}>
            <PostsCard d={d} />
            <div className="flex flex-col" style={{ gap: 16 }}><LinksCard d={d} /><AskedCard d={d} /></div>
          </div>
        </div>
      )}
    </Frame>
  );
}

/** The app's Results page on a phone (360 to 899 wide): the same parts stacked, the one action at the bottom. */
export function MResultsLive() {
  const S = useResults();
  const nav = useNavigate();
  const d = S.data;
  const filled = d && !isEmpty(d);
  const step = useNextStep(d && !filled ? d : null);
  const bottom = filled ? <Btn full size="lg" arrow onClick={() => nav(to("/make"))}>Make more like this</Btn>
    : step ? <div className="flex flex-col gap-2">{step.error && <div className="t-small" style={{ color: "#8A5A3B" }}>{step.error}</div>}<Btn full size="lg" onClick={step.run} style={step.busy ? { opacity: 0.7 } : undefined}>{step.label}</Btn></div> : undefined;
  return (
    <MFrame tabs tab="results" bottom={D.loaded && D.host && d ? bottom : undefined}>
      <div style={{ maxWidth: 640, margin: "0 auto" }}>
        <div style={{ padding: "20px 16px 0" }}>
          <h1 className="t-title">Results</h1>
          <p className="t-small muted" style={{ marginTop: 4 }}>{filled ? "The last 30 days, from your own apps" : "Views, link clicks and sign-ups for every video you post"}</p>
        </div>
        {!D.loaded ? <Loading phone /> : !D.host ? <NoSite phone /> : !d ? (S.error ? <div style={{ padding: "0 16px" }}><Trouble error={S.error} phone /></div> : <Loading phone />) : !filled ? (
          <div style={{ padding: "16px 16px 24px" }}>
            <div className="card" style={{ position: "relative", overflow: "hidden", padding: 20 }}>
              <Ascii name="star" tone="ink" size={360} opacity={0.1} style={{ right: -120, top: -60 }} />
              <div style={{ position: "relative" }}>
                <div className="t-big">Your first results land here after you post.</div>
                <div className="flex flex-col" style={{ gap: 8, marginTop: 20 }}>{needs(d).map((x) => <Need key={x.label} {...x} row />)}</div>
                {step && <div className="t-small muted" style={{ marginTop: 12 }}>{step.note}</div>}
              </div>
            </div>
            <div style={{ marginTop: 16 }}><MakeFoot phone /></div>
          </div>
        ) : (
          <div className="flex flex-col" style={{ gap: 12, padding: "16px 16px 24px" }}>
            <LiveFunnel d={d} phone />
            <PostsCard d={d} />
            <LinksCard d={d} />
            <AskedCard d={d} />
          </div>
        )}
      </div>
    </MFrame>
  );
}

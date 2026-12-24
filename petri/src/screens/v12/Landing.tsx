// Landing: the layout Krish approved, in the brand's type. The phone and the card turn through real
// breakouts: one video far above its creator's own average.
import { ArrowRight, CaretDown, CaretUp, Check } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, D, Find, KIND, KindBars, Label, PLogo, Phone, PetriMark, PROTO, feed, k, to, useD, useNarrow, videoOf } from "./kit";
import { authorizeUrl, readSite, useLive } from "./live";
import { reasonsOf } from "./Working";

const FEED = feed();
const BREAKOUTS = FEED.filter((f) => f.kind === "breakout");
export const ROT: Find[] = BREAKOUTS.slice(0, 6);
const fmtDate = (f: Find) => { const v = f.videoId ? videoOf(f.videoId) : null; return v?.posted ? new Date(v.posted).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : ""; };

/** One breakout, read in a glance: how far above their average, the numbers, their last posts, why it worked. */
export function WhyCard({ f, i = 0, of = ROT, style }: { f: Find; i?: number; of?: Find[]; style?: React.CSSProperties }) {
  const r = reasonsOf(f).slice(0, 3);
  const inner = (typeof style?.width === "number" ? style.width : 300) - 40;
  return (
    <div className="card float" style={{ width: 300, padding: 20, borderRadius: 20, ...style }}>
      <div className="flex gap-1">{of.map((x, j) => (
        <span key={x.id} style={{ flex: 1, height: 3, borderRadius: 3, background: "#E6E4DE", overflow: "hidden" }}>
          <span style={{ display: "block", height: "100%", borderRadius: 3, background: "#447D5D", width: j < i ? "100%" : j === i && PROTO ? "45%" : "0%", animation: j === i && !PROTO ? "petri-fill 7s linear forwards" : undefined }} />
        </span>
      ))}</div>
      <div className="flex items-center gap-2" style={{ marginTop: 16 }}>
        <PLogo p={f.platform} s={14} /><span className="t-small clamp1" style={{ fontWeight: 500 }}>{f.handle || f.name}</span><span className="t-small faint">· {fmtDate(f)}</span>
        <span className="t-tiny faint" style={{ marginLeft: "auto" }}>{i + 1} of {of.length}</span>
      </div>
      <div className="flex items-end gap-3" style={{ marginTop: 16 }}>
        <span className="serif" style={{ fontSize: 56, lineHeight: "58px", color: "#447D5D" }}>{f.short}</span>
        <span className="t-small muted" style={{ paddingBottom: 8, lineHeight: "17px", whiteSpace: "nowrap" }}>their average<br />views</span>
      </div>
      <div className="t-num" style={{ marginTop: 6 }}>{k(f.views ?? 0)} views.{f.usual ? ` Averages ${k(f.usual)}.` : ""}</div>
      <div style={{ marginTop: 12 }}><KindBars f={f} w={inner} h={40} /></div>
      <div className="flex items-center gap-1.5 t-tiny muted" style={{ marginTop: 6 }}>
        <span style={{ width: 8, height: 8, borderRadius: 2, background: KIND.breakout.bar }} />this reel
        <span style={{ width: 8, height: 8, borderRadius: 2, background: "#DAD8D0", marginLeft: 6 }} />their other recent reels
      </div>
      <div style={{ height: 1, background: "#E6E4DE", margin: "16px 0 14px" }} />
      <Label>Why it worked</Label>
      <div className="flex flex-col" style={{ gap: 10, marginTop: 10 }}>
        {r.map((x, j) => (
          <div key={j} className="flex gap-2.5">
            <span className="mono" style={{ width: 18, height: 18, borderRadius: 99, background: "#F0EFEA", fontSize: 10, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>{j + 1}</span>
            <div className="min-w-0"><div style={{ fontSize: 13, fontWeight: 600, lineHeight: "18px" }}>{x.n}</div><div className="t-small muted clamp2">{x.d}</div></div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1.5" style={{ marginTop: 16, fontSize: 13, fontWeight: 500, borderBottom: "1px solid #0B0C0A", width: "fit-content", paddingBottom: 1 }}>See it second by second <ArrowRight size={13} /></div>
    </div>
  );
}

function Headline({ size }: { size: number }) {
  return (
    <h1 className="serif" style={{ fontWeight: 300, fontSize: size, lineHeight: `${Math.round(size * 1.02)}px`, letterSpacing: "-0.025em" }}>
      Catch what’s{" "}
      <span style={{ position: "relative", display: "inline-block" }}>
        working
        <svg style={{ position: "absolute", left: "-9%", top: "-4%", width: "118%", height: "116%", pointerEvents: "none" }} viewBox="0 0 120 70" preserveAspectRatio="none">
          <path d="M8 38 C 6 14, 46 4, 78 8 C 108 12, 118 30, 110 48 C 100 66, 50 68, 22 58 C 6 52, 4 40, 14 30" fill="none" stroke="#447D5D" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </span>{" "}
      in your space.
    </h1>
  );
}

const TOTAL = BREAKOUTS.reduce((t, f) => t + (f.views ?? 0), 0);
const avatars = [...new Map(BREAKOUTS.filter((f) => f.pic).map((f) => [f.name, f])).values()].slice(0, 6);
function Proof() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex shrink-0">{avatars.map((f, j) => <span key={f.id} style={{ marginLeft: j ? -8 : 0, borderRadius: 99, boxShadow: "0 0 0 2px #F7F7F2" }}><Avatar src={f.pic} s={32} name={f.name} /></span>)}</div>
      <div className="t-small muted" style={{ lineHeight: "18px" }}><span style={{ color: "#0B0C0A", fontWeight: 600 }}>In budgeting apps:</span> {BREAKOUTS.length} videos broke out in the last 90 days, {k(TOTAL)} views between them.</div>
    </div>
  );
}

function Pill() {
  return (
    <span className="inline-flex items-center gap-2" style={{ border: "1px solid #E6E4DE", background: "#fff", borderRadius: 99, padding: "6px 14px 6px 8px", fontSize: 13, color: "#57564F", whiteSpace: "nowrap" }}>
      <span className="flex items-center gap-1">{["instagram", "tiktok", "youtube", "x"].map((p) => <PLogo key={p} p={p} s={14} />)}</span>
      Watching Instagram, TikTok, YouTube and X
    </span>
  );
}

/** The landing's moving parts: the phone turns every 7 s (↑ ↓ step it), the URL box starts a read. */
function useLanding(start: number) {
  useLive(); useD();
  const nav = useNavigate();
  const [i, setI] = useState(start);
  const [url, setUrl] = useState("");
  const [need, setNeed] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (PROTO) return; const t = setTimeout(() => setI((x) => (x + 1) % ROT.length), 7000); return () => clearTimeout(t); }, [i]);
  const step = (d: number) => setI((x) => (x + d + ROT.length) % ROT.length);
  const go = async () => {
    const raw = (url || D.host || "").trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
    if (!/^[\w-]+(\.[\w-]+)+/.test(raw)) { setNeed(true); return; }
    setBusy(true);
    try { const j = await readSite(raw); if (j) nav(to("/read")); } finally { setBusy(false); }
  };
  const signIn = () => { if (PROTO) return; if (D.signedIn) nav(to(D.host ? "/working" : "/sites")); else location.assign(authorizeUrl("/sites")); };
  return { i, step, url, setUrl, need, busy, go, signIn };
}

function UrlBox({ L, h = 60, phone }: { L: ReturnType<typeof useLanding>; h?: number; phone?: boolean }) {
  const input = <input value={L.url} onChange={(e) => L.setUrl(e.target.value)} onKeyDown={(e) => e.key === "Enter" && L.go()} placeholder="yourproduct.com" aria-label="Your site" style={{ marginLeft: 6, fontSize: phone ? 16 : 17, flex: 1, minWidth: 0, border: 0, outline: "none", background: "transparent", color: "#0B0C0A" }} />;
  const btn = <button onClick={L.go} disabled={L.busy} className="flex items-center justify-center gap-2" style={{ height: phone ? 54 : 48, padding: "0 20px", borderRadius: 99, background: "#447D5D", color: "#fff", fontSize: phone ? 16 : 15, fontWeight: 500, border: 0, cursor: "pointer", opacity: L.busy ? 0.7 : 1 }}>{L.busy ? "Opening…" : "Find what works"} <ArrowRight size={15} weight="bold" /></button>;
  if (phone) return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center" style={{ height: 54, borderRadius: 99, border: `1px solid ${L.need ? "#B07A52" : "#E6E4DE"}`, background: "#fff", padding: "0 20px" }}><span className="mono faint" style={{ fontSize: 14 }}>https://</span>{input}</div>
      {btn}
    </div>
  );
  return (
    <div className="flex items-center" style={{ height: h, maxWidth: 560, borderRadius: 99, border: `1px solid ${L.need ? "#B07A52" : "#E6E4DE"}`, background: "#fff", padding: "0 6px 0 24px", boxShadow: "0 18px 40px -24px rgba(11,12,10,.35)" }}>
      <span className="mono faint" style={{ fontSize: 15 }}>https://</span>{input}{btn}
    </div>
  );
}

export function Landing({ at = 1 }: { at?: number }) {
  const narrow = useNarrow();
  const L = useLanding(at);
  if (narrow && !PROTO) return <MLanding at={L.i} L={L} />;
  const f = ROT[PROTO ? at : L.i];
  return (
    <div className="v12" style={{ position: "relative", overflow: "hidden", minHeight: 900, background: "radial-gradient(ellipse 70% 60% at 72% 46%, #FFFFFF 0%, #F7F7F2 62%, #F1F0EA 100%)" }}>
      <div style={{ position: "absolute", width: 1500, height: 1500, left: "50%", top: 120, transform: "translateX(-28%)", borderRadius: 9999, border: "1px solid rgba(11,12,10,.06)", boxShadow: "inset 0 0 0 80px rgba(255,255,255,.35)", pointerEvents: "none" }} />
      <header className="flex items-center" style={{ height: 72, padding: "0 40px", position: "relative" }}>
        <span className="flex items-center gap-2"><PetriMark s={24} /><span style={{ fontSize: 18, fontWeight: 600, letterSpacing: "-0.02em" }}>Petri</span><span className="flex items-center gap-1" style={{ marginLeft: 4, border: "1px solid #E6E4DE", borderRadius: 99, padding: "1px 8px", fontSize: 12, color: "#57564F" }}>by <img src="/brand/logos/one-mark-ink.svg" alt="" style={{ width: 12, height: 12 }} /> One</span></span>
        <nav className="flex gap-8 v12-land-nav" style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", fontSize: 14, color: "#57564F" }}><span>How it works</span><span>Examples</span><span>Pricing</span></nav>
        <span className="flex items-center gap-5" style={{ marginLeft: "auto", fontSize: 14 }}><button onClick={L.signIn} style={{ fontWeight: 500, background: "none", border: 0, cursor: "pointer", fontSize: 14 }}>{D.signedIn ? "Open Petri" : "Sign in with One"}</button><button onClick={() => document.querySelector<HTMLInputElement>("input[aria-label='Your site']")?.focus()} style={{ background: "#447D5D", color: "#fff", borderRadius: 99, padding: "8px 16px", fontWeight: 500, border: 0, cursor: "pointer", fontSize: 14 }}>Try Petri</button></span>
      </header>
      <main className="v12-land-main" style={{ position: "relative", display: "grid", alignItems: "center", maxWidth: 1360, margin: "0 auto", padding: "0 40px", minHeight: 828 }}>
        <div style={{ maxWidth: 600 }}>
          <Pill />
          <div style={{ marginTop: 24 }}><Headline size={68} /></div>
          <p style={{ marginTop: 20, maxWidth: 540, fontSize: 18, lineHeight: "28px", color: "#57564F" }}>Paste your site. Petri finds the short videos that broke out in your niche, shows you why each one worked, and helps you make yours.</p>
          <div style={{ marginTop: 32 }}><UrlBox L={L} /></div>
          <div className="t-small muted flex items-center gap-1.5" style={{ marginTop: 12, paddingLeft: 4 }}><Check size={13} color="#447D5D" />Runs on your own apps, through One. You choose what each may do.</div>
          <div style={{ marginTop: 40 }}><Proof /></div>
        </div>
        <div style={{ position: "relative" }}>
          <Phone f={f} w={318} />
          <div className="flex flex-col gap-2 v12-land-arrows" style={{ position: "absolute", right: -56, top: "50%", transform: "translateY(-50%)" }}>
            {[CaretUp, CaretDown].map((I, j) => <button key={j} onClick={() => L.step(j ? 1 : -1)} aria-label={j ? "Next video" : "Previous video"} style={{ width: 40, height: 40, borderRadius: 99, border: "1px solid #E6E4DE", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><I size={16} weight="bold" /></button>)}
          </div>
        </div>
        <div className="v12-land-card"><WhyCard f={f} i={PROTO ? at : L.i} /></div>
      </main>
    </div>
  );
}

export function MLanding({ at = 2, L: given }: { at?: number; L?: ReturnType<typeof useLanding> }) {
  const own = useLanding(at);
  const L = given ?? own;
  const f = ROT[PROTO ? at : L.i];
  return (
    <div className="v12 phone" style={{ width: PROTO ? 390 : "100%", background: "radial-gradient(ellipse 90% 50% at 50% 40%, #FFFFFF 0%, #F7F7F2 70%)", paddingBottom: 40 }}>
      <header className="flex items-center" style={{ height: 60, padding: "0 20px" }}>
        <PetriMark s={22} /><span style={{ fontSize: 17, fontWeight: 600, marginLeft: 8 }}>Petri</span>
        <button onClick={L.signIn} style={{ marginLeft: "auto", fontSize: 14, fontWeight: 500, background: "none", border: 0 }}>{D.signedIn ? "Open" : "Sign in"}</button>
      </header>
      <div style={{ padding: "12px 20px 0" }}>
        <span className="inline-flex items-center gap-2" style={{ border: "1px solid #E6E4DE", background: "#fff", borderRadius: 99, padding: "5px 12px 5px 8px", fontSize: 12, color: "#57564F" }}><span className="flex gap-1">{["instagram", "tiktok", "youtube", "x"].map((p) => <PLogo key={p} p={p} s={13} />)}</span>Watching reels on 4 apps</span>
        <div style={{ marginTop: 18 }}><Headline size={44} /></div>
        <p style={{ marginTop: 14, fontSize: 16, lineHeight: "24px", color: "#57564F" }}>Paste your site. Petri finds the short videos that broke out in your niche, shows you why each one worked, and helps you make yours.</p>
        <div style={{ marginTop: 22 }}><UrlBox L={L} phone /></div>
      </div>
      <div className="flex justify-center" style={{ marginTop: 32 }}><Phone f={f} w={280} /></div>
      <div className="flex justify-center" style={{ marginTop: 20 }}><WhyCard f={f} i={PROTO ? at : L.i} style={{ width: 350 }} /></div>
      <div style={{ padding: "24px 20px 0" }}><Proof /></div>
    </div>
  );
}

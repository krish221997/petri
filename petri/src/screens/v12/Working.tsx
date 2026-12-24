// What's working: the breakouts as a phone you swipe, with why each one worked beside it. Every find is a
// breakout (one video at 5× or more its creator's own average), so nothing here names a kind.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CaretDown, CaretUp, Rows, SquaresFour, MagnifyingGlass, X } from "@phosphor-icons/react";
import { Sig, rowByKey } from "./People";
import { Avatar, Bars30, Btn, Cover, D, Find, Frame, Header, KindBars, Label, MFrame, PLogo, PLATFORM_NAME, Phone, Pick, PROTO, ReelCounts, breakouts, k, times, to, useD, videoOf, subOf } from "./kit";
import { ReelMedia } from "./player";
import { useLive } from "./live";

const fmtDate = (s?: string | null) => (s ? new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");
const first = (n: string) => n.split(/[\s|–]/)[0];

/** Reasons built only from the video's own numbers and Petri's read of it. */
export function reasonsOf(f: Find) {
  const v = f.videoId ? videoOf(f.videoId) : null;
  const out: { n: string; t: string; d: string }[] = [];
  if (v?.hook) out.push({ n: "Opens on one line", t: "", d: `“${v.hook}”` });
  if (v?.secs) out.push({ n: v.secs <= 20 ? "Short" : v.secs <= 60 ? "Under a minute" : "Long, and kept", t: "", d: `${Math.round(v.secs)} seconds` });
  if (v?.lr) out.push({ n: `${(v.lr * 100).toFixed(1)}% liked`, t: "", d: `${k(v.likes)} likes · ${k(v.comments)} comments` });
  return out.slice(0, 3);
}
export function madeOf(f: Find) {
  const v = f.videoId ? videoOf(f.videoId) : null;
  const fit = v?.fit;
  if (!fit) return null;
  const who = fit.person === "none" ? "No one on camera" : fit.person === "hands" ? "Hands only" : fit.person === "face" ? "A person on camera" : "Someone on camera";
  const bits = [who, fit.text ? "words on screen" : null, fit.screen ? "app screens" : null].filter(Boolean).join(" · ");
  return { bits, what: fit.what as string };
}

/** The breakout's number in Forest, then the creator's own average it is measured against. */
function BigNumber({ f, dark }: { f: Find; dark?: boolean }) {
  const muted = dark ? "var(--sMuted)" : "#57564F";
  return (<div><div className="serif" style={{ fontSize: 52, lineHeight: "56px", color: dark ? "var(--sGood)" : "#447D5D" }}>{times(f.over)}</div><div className="t-small" style={{ color: muted }}>their average of {k(f.usual)} views a reel</div></div>);
}

export function WhyPanel({ f, compact }: { f: Find; compact?: boolean }) {
  const v = f.videoId ? videoOf(f.videoId) : null;
  const made = madeOf(f);
  return (
    <div className="flex flex-col" style={{ gap: compact ? 16 : 20 }}>
      <div className="flex items-center gap-2">
        <span className="t-small muted flex items-center gap-1.5"><PLogo p={f.platform} s={13} />{PLATFORM_NAME[f.platform]}{v?.posted ? ` · ${fmtDate(v.posted)}` : ""}</span>
      </div>
      <BigNumber f={f} />
      <div>
        {(() => { const r = rowByKey(f.key); return r ? <Sig r={r} w={compact ? 340 : 336} h={56} detail /> : <Bars30 hist={f.hist} mark={f.views} w={compact ? 340 : 336} h={56} />; })()}
        <div className="flex justify-between t-tiny faint" style={{ marginTop: 6 }}><span>30 posts ago</span><span>Latest</span></div>
      </div>
      <div style={{ height: 1, background: "#E6E4DE" }} />
      <div>
        <Label>Why it worked</Label>
        <div className="flex flex-col" style={{ gap: 12, marginTop: 12 }}>
          {reasonsOf(f).map((r, i) => (
            <div key={i} className="flex gap-3">
              <span className="mono" style={{ fontSize: 11, color: "#7C7A72", width: 18, paddingTop: 2 }}>0{i + 1}</span>
              <div className="min-w-0"><div style={{ fontSize: 14, fontWeight: 600, lineHeight: "20px" }}>{r.n}</div><div className="t-small muted clamp2">{r.d}</div></div>
            </div>
          ))}
        </div>
      </div>
      {made && !compact && (
        <>
          <div style={{ height: 1, background: "#E6E4DE" }} />
          <div>
            <Label>How it's made</Label>
            <div style={{ fontSize: 14, fontWeight: 600, marginTop: 10 }}>{made.bits}</div>
            <div className="t-small muted clamp2" style={{ marginTop: 2 }}>{made.what}</div>
          </div>
        </>
      )}
    </div>
  );
}

function UpNext({ items, at, onPick }: { items: Find[]; at: number; onPick: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.querySelector(`[data-i="${at}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [at]);
  return (
    <div className="flex flex-col" style={{ gap: 4 }}>
      <Label style={{ padding: "0 8px 8px" }}>Up next</Label>
      <div ref={box} className="flex flex-col" style={{ gap: 4, maxHeight: PROTO ? "none" : 760, overflowY: PROTO ? "visible" : "auto" }}>
        {items.map((f, i) => (
          <button key={f.id} data-i={i} onClick={() => onPick(i)} className="flex items-center gap-3 text-left" style={{ padding: 8, borderRadius: 12, background: i === at ? "#fff" : "transparent", border: i === at ? "1px solid #E6E4DE" : "1px solid transparent", width: "100%" }}>
            <div style={{ width: 40, height: 71, borderRadius: 8, overflow: "hidden", background: "#E6E4DE", flexShrink: 0, position: "relative" }}>
              {f.poster && <img src={f.poster} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="clamp1" style={{ fontSize: 13, fontWeight: 600, lineHeight: "18px" }}>{f.name}</div>
              <div className="mono clamp1" style={{ fontSize: 11, color: "#57564F", marginTop: 4 }}>{f.short} avg</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Feed or grid: the one control left above the finds (all of them are breakouts, so there is nothing to filter). */
function ViewToggle({ view, setView }: { view: "feed" | "grid"; setView: (v: "feed" | "grid") => void }) {
  return (
    <div className="flex items-center" style={{ height: 32, padding: 3, borderRadius: 10, background: "#F0EFEA" }}>
      {([["feed", "Feed", <Rows size={14} />], ["grid", "Grid", <SquaresFour size={14} />]] as const).map(([id, l, ic]) => (
        <button key={id} onClick={() => setView(id)} className="flex items-center gap-1.5" style={{ height: 26, padding: "0 10px", borderRadius: 8, border: 0, background: view === id ? "#fff" : "transparent", fontSize: 13, fontWeight: 500, color: view === id ? "#0B0C0A" : "#57564F", boxShadow: view === id ? "0 1px 2px rgba(11,12,10,.08)" : "none" }}>{ic}{l}</button>
      ))}
    </div>
  );
}

/** True at `px` wide and up (always on the boards). */
function useMinW(px: number) {
  const q = `(min-width: ${px}px)`;
  const [n, setN] = useState(() => PROTO || (typeof matchMedia !== "undefined" && matchMedia(q).matches));
  useEffect(() => { if (PROTO) return; const m = matchMedia(q); const f = () => setN(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, [q]);
  return n;
}

/** The finds for this page: the breakouts, and which one is open. */
function useFinds(start: number) {
  useD();
  const { id } = useParams();
  const all = useMemo(() => breakouts(), [D]);
  const [view, setView] = useState<"feed" | "grid">("feed");
  const list = all;
  const fromUrl = id ? list.findIndex((f) => f.id === id || f.videoId === id) : -1;
  const [at, setAt] = useState(fromUrl >= 0 ? fromUrl : start);
  // /working/:id opened before the person's data loaded: show that breakout once it arrives
  useEffect(() => { if (fromUrl >= 0) setAt(fromUrl); }, [id, list.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const i = Math.min(at, Math.max(0, list.length - 1));
  const step = (d: number) => setAt((x) => Math.max(0, Math.min(list.length - 1, x + d)));
  useEffect(() => {
    if (PROTO) return;
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input,textarea")) return;
      if (e.key === "ArrowDown" || e.key === "j") { e.preventDefault(); step(1); }
      if (e.key === "ArrowUp" || e.key === "k") { e.preventDefault(); step(-1); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [list.length]);
  return { all, list, f: list[i], at: i, setAt, step, view, setView };
}

function Empty({ phone }: { phone?: boolean }) {
  const nav = useNavigate();
  const running = D.status?.search === "running";
  const loading = !PROTO && !D.loaded;
  const measured = !running && !!D.host && (D.creators?.length ?? 0) > 0; // searched, and nothing reached 5× an average
  return (
    <div style={{ position: "relative", overflow: "hidden", minHeight: phone ? 520 : 560, borderRadius: phone ? 0 : 24, background: "radial-gradient(ellipse 60% 55% at 50% 42%, #FFFFFF 0%, rgba(255,255,255,0) 100%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 24 }}>
      {!loading && <div style={{ position: "relative" }}>
        <div className="serif" style={{ fontSize: phone ? 28 : 36, lineHeight: 1.15 }}>{running ? "Searching now" : measured ? "Nothing broke out yet" : D.host ? "Nothing found yet" : "Add your site first"}</div>
        <p className="t-small muted" style={{ marginTop: 8 }}>{running ? "Breakouts land here as each app finishes." : measured ? "No video reached 5× its creator's average." : D.host ? "Run a search to see what works in your space." : "Petri reads it, then searches your niche."}</p>
        <div style={{ marginTop: 20, display: "inline-flex" }}><Btn arrow onClick={() => nav(to(running ? "/searching" : D.host ? "/search" : "/"))}>{running ? "Watch the search" : measured ? "Search for more" : D.host ? "Set up your search" : "Add your site"}</Btn></div>
      </div>}
    </div>
  );
}

function Grid({ list, onPick }: { list: Find[]; onPick: (i: number) => void }) {
  return (
    <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 16 }}>
      {list.map((f, i) => (
        <button key={f.id} onClick={() => onPick(i)} className="text-left" style={{ border: 0, background: "none", padding: 0 }}>
          <Cover f={f} w={170} style={{ width: "100%", height: "auto", aspectRatio: "9 / 16" }} />
          <div className="clamp1" style={{ fontSize: 13, fontWeight: 600, marginTop: 8 }}>{f.name}</div>
          <div className="mono clamp1" style={{ fontSize: 11, color: "#57564F", marginTop: 2 }}>{f.line}</div>
        </button>
      ))}
    </div>
  );
}

export function Working({ at = 0 }: { at?: number }) {
  const nav = useNavigate();
  const S = useFinds(at);
  const f = S.f;
  const wheel = useRef(0);
  const roomy = useMinW(1100); // room for the toggle beside "Search for more" without wrapping the title
  const upNext = useMinW(1400); // rail 248 + padding 80 + up next 224 + phone column 426 (phone + its arrows) + gap 24 + why 384
  return (
    <Frame nav="working">
      <Header
        eyebrow="Your finds"
        title="What's working"
        lead={S.all.length ? <>{S.all.length} {S.all.length === 1 ? "breakout" : "breakouts"}{D.search?.counts?.onTopic ? <>, from {D.search.counts.onTopic} videos on your topics</> : " on your topics"}</> : undefined}
        actions={<>{f && roomy && <ViewToggle view={S.view} setView={S.setView} />}<Btn kind="secondary" icon={<MagnifyingGlass size={16} />} onClick={() => nav(to("/search"))}>Search for more</Btn></>}
      />
      {!f ? <div style={{ marginTop: 20 }}><Empty /></div> : <>
      {!roomy && <div className="flex justify-end" style={{ marginTop: 20 }}><ViewToggle view={S.view} setView={S.setView} /></div>}
      {S.view === "grid" ? <div style={{ marginTop: 20 }}><Grid list={S.list} onPick={(i) => { S.setAt(i); S.setView("feed"); }} /></div> : (
      <div className="flex v12-working-row" style={{ gap: 24, marginTop: 20, alignItems: "stretch" }}>
        {upNext && <div className="v12-upnext" style={{ width: 200, flexShrink: 0 }}><UpNext items={PROTO ? S.list.slice(0, 8) : S.list} at={S.at} onPick={S.setAt} /></div>}
        {/* the phone, as on the landing: a real handset on the light ground, ↑ ↓ beside it */}
        <div onWheel={(e) => { if (PROTO) return; const now = Date.now(); if (now - wheel.current < 450 || Math.abs(e.deltaY) < 12) return; wheel.current = now; S.step(e.deltaY > 0 ? 1 : -1); }} style={{ flex: 1, minWidth: 380, position: "relative", display: "flex", justifyContent: "center", alignItems: "flex-start", paddingTop: 12, borderRadius: 28, background: "radial-gradient(ellipse 60% 55% at 50% 42%, #FFFFFF 0%, rgba(255,255,255,0) 100%)" }}>
          <div style={{ position: "absolute", left: "50%", top: 70, width: 520, maxWidth: "100%", height: 520, transform: "translateX(-50%)", borderRadius: 999, border: "1px solid #ECEAE3" }} />
          <div style={{ position: "absolute", left: "50%", top: 150, width: 360, height: 360, transform: "translateX(-50%)", borderRadius: 999, border: "1px solid #ECEAE3" }} />
          <div key={f.id} className="v12-swap" style={{ position: "relative" }}><Phone f={f} w={330} play={!PROTO} /></div>
          <div className="flex flex-col items-center" style={{ position: "absolute", right: 8, top: 300, gap: 10 }}>
            {[CaretUp, CaretDown].map((I, j) => (
              <button key={j} onClick={() => S.step(j ? 1 : -1)} aria-label={j ? "Next" : "Previous"} disabled={j === 0 ? S.at === 0 : S.at >= S.list.length - 1} style={{ width: 40, height: 40, borderRadius: 99, border: "1px solid #E6E4DE", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", opacity: (j === 0 ? S.at === 0 : S.at >= S.list.length - 1) ? 0.45 : 1, boxShadow: "0 1px 2px rgba(11,12,10,.06)" }}><I size={16} weight="bold" /></button>
            ))}
            <span className="mono" style={{ fontSize: 11, color: "#7C7A72", marginTop: 4 }}>{S.at + 1} of {S.list.length}</span>
          </div>
        </div>
        <div className="card v12-why" style={{ width: 384, flexShrink: 0, padding: 24, display: "flex", flexDirection: "column", alignSelf: "flex-start", boxShadow: "0 1px 2px rgba(11,12,10,.04), 0 24px 48px -24px rgba(11,12,10,.18)" }}>
          <div className="flex" style={{ gap: 4, marginBottom: 18 }}>{S.list.slice(Math.max(0, Math.min(S.at - 3, S.list.length - 8)), Math.max(0, Math.min(S.at - 3, S.list.length - 8)) + 8).map((x) => <span key={x.id} style={{ flex: 1, height: 3, borderRadius: 3, background: x.id === f.id ? "#0B0C0A" : S.list.indexOf(x) < S.at ? "#447D5D" : "#E6E4DE" }} />)}</div>
          <div className="flex items-center gap-3" style={{ marginBottom: 20 }}>
            <Avatar src={f.pic} s={40} name={f.name} />
            <div className="min-w-0 flex-1"><div className="clamp1" style={{ fontSize: 15, fontWeight: 600 }}>{f.name}</div><div className="t-small muted">{k(f.followers)} followers</div></div>
            {f.url && <a href={f.url} target="_blank" rel="noreferrer" className="t-small" style={{ color: "#447D5D", fontWeight: 500, textDecoration: "none", whiteSpace: "nowrap" }}>Open on {PLATFORM_NAME[f.platform]}</a>}
          </div>
          <WhyPanel f={f} />
          <div className="flex flex-col gap-2" style={{ marginTop: 24 }}>
            <Btn full arrow size="lg" onClick={() => f.videoId && nav(to(`/make/${encodeURIComponent(f.videoId)}`))}>Make one like it</Btn>
            <Btn full kind="secondary" onClick={() => f.key && nav(to(`/creators/${encodeURIComponent(f.key)}`))}>Ask {first(f.name)} for one</Btn>
          </div>
        </div>
      </div>)}
      </>}
    </Frame>
  );
}

/** The app's page: desktop or the full-screen phone reel. */
export function WorkingPage() {
  useLive();
  return <Pick d={() => <Working />} m={() => <MWorking />} />;
}

// ---------------------------------------------------------------- phone
/** The reel on the phone. The video ends above the sheet at the foot (`bottom` px), so every control stays in view. */
function MReel({ f, children, play, bottom = 0 }: { f: Find; children?: React.ReactNode; play?: boolean; bottom?: number }) {
  const [box, setBox] = useState({ w: 390, h: 520 });
  const ref = useCallback((el: HTMLDivElement | null) => { if (el) setBox({ w: el.clientWidth || 390, h: el.clientHeight || 520 }); }, []);
  return (
    <div style={{ position: "absolute", inset: 0, background: "#1B1B19", overflow: "hidden", isolation: "isolate" }}>
      <div ref={ref} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom, overflow: "hidden" }}>
        {play ? <ReelMedia key={f.videoId ?? f.id} v={{ id: f.videoId ?? f.id, platform: f.platform, video: f.video, url: f.url, poster: f.poster }} box={box} top={52} />
          : f.poster && <img src={f.poster} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      </div>
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 2, background: "linear-gradient(180deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,0) 20%, rgba(0,0,0,0) 45%, rgba(0,0,0,.85) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 4 }}>{children}</div>
    </div>
  );
}

/** Swipe up and down on the reel (the app only). */
function useSwipe(step: (d: number) => void) {
  const y = useRef<number | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => { y.current = e.touches[0].clientY; },
    onTouchEnd: (e: React.TouchEvent) => { if (y.current == null) return; const d = y.current - e.changedTouches[0].clientY; y.current = null; if (Math.abs(d) > 50) step(d > 0 ? 1 : -1); },
  };
}

const reelH = PROTO ? 844 - 56 - 64 : "calc(100dvh - 56px - 64px)";

export function MWorking({ at = 0 }: { at?: number }) {
  const nav = useNavigate();
  const S = useFinds(at);
  const [why, setWhy] = useState(false);
  const swipe = useSwipe(S.step);
  const f = S.f;
  if (!f) return <MFrame tabs tab="working"><Empty phone /></MFrame>;
  if (why) return <MWorkingWhy at={S.at} S={S} onClose={() => setWhy(false)} />;
  return (
    <MFrame tabs tab="working" dark>
      <div {...swipe} style={{ position: "relative", height: reelH, overflow: "hidden" }}>
        <MReel f={f} play={!PROTO} bottom={172}>
          <div className="mono" style={{ position: "absolute", top: 16, right: 16, color: "#fff", fontSize: 11, background: "rgba(11,12,10,.55)", borderRadius: 99, padding: "3px 9px", backdropFilter: "blur(6px)" }}>{S.at + 1} of {S.list.length}</div>
          <div style={{ position: "absolute", right: 12, bottom: 250, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <Avatar src={f.pic} s={40} name={f.name} />
            <ReelCounts f={f} size={26} />
            <div className="mono" style={{ color: "#fff", fontSize: 11, textAlign: "center", filter: "drop-shadow(0 1px 2px rgba(0,0,0,.5))" }}>{k(f.views)}<br /><span style={{ opacity: 0.8 }}>views</span></div>
          </div>
          <div style={{ position: "absolute", left: 16, right: 72, bottom: 236, color: "#fff" }}>
            <div style={{ fontSize: 15, fontWeight: 600 }}>{f.name}</div>
            <div className="clamp2" style={{ fontSize: 13, lineHeight: "18px", opacity: 0.9, marginTop: 4 }}>{f.title}</div>
          </div>
        </MReel>
        <div onClick={() => !PROTO && setWhy(true)} style={{ position: "absolute", left: 8, right: 8, bottom: 8, background: "#F7F7F2", color: "#0B0C0A", borderRadius: 20, padding: "10px 16px 16px" }}>
          <div style={{ width: 36, height: 4, borderRadius: 4, background: "#D6D3CA", margin: "0 auto 12px" }} />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="serif" style={{ fontSize: 34, lineHeight: "40px", color: "#447D5D" }}>{f.short}</div>
              <div className="t-small muted">{subOf(f)}</div>
            </div>
            <KindBars f={f} w={110} h={52} />
          </div>
          <div className="flex gap-2" style={{ marginTop: 14 }} onClick={(e) => e.stopPropagation()}>
            <div className="flex-1"><Btn full arrow onClick={() => f.videoId && nav(to(`/make/${encodeURIComponent(f.videoId)}`))}>Make one like it</Btn></div>
            <Btn kind="secondary" style={{ padding: "0 16px" }} onClick={() => setWhy(true)}>Why</Btn>
          </div>
        </div>
      </div>
    </MFrame>
  );
}

export function MWorkingWhy({ at = 0, S: given, onClose }: { at?: number; S?: ReturnType<typeof useFinds>; onClose?: () => void }) {
  const nav = useNavigate();
  const own = useFinds(at);
  const S = given ?? own;
  const f = S.f;
  if (!f) return null;
  return (
    <MFrame tabs tab="working" dark>
      <div style={{ position: "relative", height: reelH, overflow: "hidden" }}>
        <MReel f={f} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, top: 150, background: "#F7F7F2", color: "#0B0C0A", borderRadius: "20px 20px 0 0", padding: "10px 16px 16px", overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <button onClick={onClose} aria-label="Close" style={{ border: 0, background: "none", padding: "0 0 16px", width: "100%" }}><div style={{ width: 36, height: 4, borderRadius: 4, background: "#D6D3CA", margin: "0 auto" }} /></button>
          <div className="flex items-center gap-3" style={{ marginBottom: 16 }}>
            <Avatar src={f.pic} s={36} name={f.name} />
            <div className="min-w-0 flex-1"><div className="clamp1" style={{ fontSize: 15, fontWeight: 600 }}>{f.name}</div><div className="t-small muted">{k(f.followers)} followers</div></div>
            {onClose && <button onClick={onClose} aria-label="Close" style={{ border: 0, background: "#F0EFEA", width: 32, height: 32, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><X size={16} /></button>}
          </div>
          <div style={{ flex: 1, overflowY: PROTO ? "hidden" : "auto", paddingBottom: 72 }}><WhyPanel f={f} compact /></div>
          <div className="flex" style={{ position: "absolute", left: 16, right: 16, bottom: 16, gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}><Btn full arrow size="lg" onClick={() => f.videoId && nav(to(`/make/${encodeURIComponent(f.videoId)}`))}>Make one like it</Btn></div>
            {f.key && <Btn kind="secondary" size="lg" onClick={() => nav(to(`/creators/${encodeURIComponent(f.key!)}`))}>Ask {first(f.name)}</Btn>}
          </div>
        </div>
      </div>
    </MFrame>
  );
}

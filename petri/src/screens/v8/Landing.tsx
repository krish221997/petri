import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CaretDown, CaretUp, Check } from "@phosphor-icons/react";
import { k } from "../../components/shell";
import { Bars, MutedPill, Phone, PlatformIcon, Reel, ReelsOverlay, ROTATION, reasons, still, q, Mark } from "./ui";
import { api, authorizeUrl, DATA, IS_SAMPLE, TOTAL, u, useLive } from "./live";
const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function useWide() {
  const [w, setW] = useState(window.innerWidth);
  useEffect(() => {
    const on = () => setW(window.innerWidth);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return w;
}

function WhyCard({ i, hold }: { i: number; hold?: boolean }) {
  const v = ROTATION[i];
  const his = /^(heidii|cindiezhu|sheila)/.test(v.handle) ? "her" : "their";
  return (
    <div key={v.id} className="petri-rise w-full rounded-[20px] bg-white p-5" style={{ boxShadow: "0 1px 0 rgba(11,12,10,.04), 0 24px 60px -28px rgba(11,12,10,.35)", border: "1px solid #E6E4DE" }}>
      <div className="mb-4 flex gap-1">
        {ROTATION.map((_, j) => (
          <span key={j} className="h-[3px] flex-1 overflow-hidden rounded-full bg-ground2">
            <span className="block h-full rounded-full bg-ink" style={{ width: j < i ? "100%" : j === i && still() ? "45%" : "0%", animation: j === i && !still() ? "petri-fill 7s linear forwards" : undefined, animationPlayState: hold ? "paused" : "running" }} />
          </span>
        ))}
      </div>
      <div className="flex items-center gap-2 text-13 text-muted">
        <PlatformIcon p={v.platform} size={14} />
        <span className="truncate">@{v.handle} · {date(v.posted)}</span>
        <span className="tnum ml-auto text-faint">{i + 1} of {ROTATION.length}</span>
      </div>
      <div className="mt-4 flex items-end gap-2.5">
        <span className="tnum text-[52px] font-semibold leading-[48px] tracking-[-0.04em] text-green">{v.over}×</span>
        <span className="pb-1 text-[14px] leading-[18px] text-muted">{`${his} usual`}<br />views</span>
      </div>
      <div className="tnum mt-2 text-[14px] text-ink">
        {k(v.views)} views. {v.usual ? `Usually ${k(v.usual)}.` : ""}
      </div>
      <div className="mt-3"><Bars h={v.handle} w={258} ht={40} /></div>
      <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-muted"><span className="h-2 w-2 rounded-[2px] bg-green" /> this reel <span className="ml-1 h-2 w-2 rounded-[2px] bg-[#D6D3CA]" /> their other recent reels</div>
      <div className="my-4 h-px bg-line" />
      <div className="label text-faint">Why it worked</div>
      <div className="mt-3 flex flex-col gap-3.5">
        {reasons(v).map((r, j) => (
          <div key={j} className="flex gap-3">
            <span className="tnum mt-[1px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ground2 text-[11px] font-semibold text-ink">{j + 1}</span>
            <div className="min-w-0">
              <div className="text-[14px] font-semibold leading-5">{r.title}</div>
              <div className="mt-0.5 text-13 leading-[19px] text-muted">{r.body}</div>
            </div>
          </div>
        ))}
      </div>
      <Link to={u(`/watch?id=${v.id}`)} className="mt-5 flex items-center gap-1.5 text-[14px] font-medium text-ink underline decoration-line underline-offset-4">See it second by second <ArrowRight size={13} /></Link>
    </div>
  );
}

export default function Landing() {
  const L = useLive();
  const nav = useNavigate();
  const W = useWide();
  const phone = W < 900;
  const [i, setI] = useState(Number(q().get("i") ?? 0) % ROTATION.length);
  const [hold, setHold] = useState(false);
  const [muted, setMuted] = useState(true);
  const [site, setSite] = useState("");
  const [need, setNeed] = useState(false);
  useEffect(() => {
    if (still() || hold) return;
    const t = setTimeout(() => setI((x) => (x + 1) % ROTATION.length), 7000);
    return () => clearTimeout(t);
  }, [i, hold]);
  const go = () => {
    const raw = (site || L.me?.site || "").trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
    if (!/^[\w-]+(\.[\w-]+)+/.test(raw)) { setNeed(true); return; }
    const next = u(`/reading?url=${encodeURIComponent(raw)}`);
    // signed in: straight to the read. Otherwise One's sign-in first, which comes back to the read.
    api("/api/me/site", { body: { host: raw } }).catch(() => {}).finally(() => (L.me?.signedIn ? nav(next) : location.assign(authorizeUrl(next))));
  };
  const pw = phone ? Math.min(300, W - 80) : 318;
  const avatars = [...new Map(DATA.videos.filter((v) => v.avatar).map((v) => [v.handle, v])).values()].slice(0, 6);
  const where = IS_SAMPLE ? "In AI agents:" : `In ${DATA.host ?? "your"}’s space:`;

  const copy = (
    <div className={phone ? "" : "max-w-[600px]"}>
      <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-2 pr-3.5 text-13 text-muted">
        <span className="flex items-center gap-1">{["instagram", "tiktok", "youtube", "x"].map((p) => <PlatformIcon key={p} p={p} size={14} />)}</span>
        {phone ? "Watching reels on 4 apps" : "Watching Instagram, TikTok, YouTube and X"}
      </span>
      <h1 className="mt-6 font-semibold tracking-[-0.045em] text-ink" style={{ fontSize: phone ? 44 : 68, lineHeight: phone ? "46px" : "68px", textWrap: "balance" as never }}>
        Catch what’s{" "}
        <span className="relative inline-block">
          working
          <svg className="pointer-events-none absolute" style={{ left: "-10%", top: "-6%", width: "120%", height: "118%" }} viewBox="0 0 120 70" preserveAspectRatio="none">
            <path d="M8 38 C 6 14, 46 4, 78 8 C 108 12, 118 30, 110 48 C 100 66, 50 68, 22 58 C 6 52, 4 40, 14 30" fill="none" stroke="#447D5D" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </span>{" "}
        in your space.
      </h1>
      <p className="mt-5 max-w-[540px] text-[18px] leading-[28px] text-muted">Paste your site. Petri finds the short videos and creators that work in your niche, from one-off hits to creators who land every time. It shows you why, and helps you make yours.</p>
      {phone ? (
        <form onSubmit={(e) => { e.preventDefault(); go(); }} className="mt-7 flex flex-col gap-2">
          <span className="flex h-14 items-center rounded-full border border-line bg-white px-5">
            <span className="font-mono text-[14px] text-faint">https://</span>
            <input value={site} onChange={(e) => setSite(e.target.value)} placeholder="yourproduct.com" className="ml-1.5 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-faint" />
          </span>
          <button type="submit" className="flex h-14 items-center justify-center gap-2 rounded-full bg-green text-[16px] font-medium text-white">Find what works <ArrowRight size={15} weight="bold" /></button>
        </form>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); go(); }} className="mt-8 flex h-[60px] max-w-[560px] items-center rounded-full border border-line bg-white pl-6 pr-1.5" style={{ boxShadow: "0 18px 40px -24px rgba(11,12,10,.35)" }}>
        <span className="font-mono text-[15px] text-faint">https://</span>
        <input value={site} onChange={(e) => setSite(e.target.value)} placeholder="yourproduct.com" className="ml-1.5 min-w-0 flex-1 bg-transparent text-[17px] text-ink outline-none placeholder:text-faint" />
        <button type="submit" className="flex h-12 items-center gap-2 rounded-full bg-green px-5 text-[15px] font-medium text-white">Find what works <ArrowRight size={15} weight="bold" /></button>
      </form>
      )}
      <div className={`mt-3 flex items-center gap-1.5 pl-1 text-13 ${need ? "text-[#B07A52]" : "text-muted"}`}>{need ? "Type your site, like yourproduct.com" : <><Check size={13} className="text-green" /> Runs on your own apps, through One. You choose what each may do.</>}</div>
      <div className="mt-10 flex items-center gap-3">
        <div className="flex shrink-0">
          {avatars.map((v, j) => <img key={v.handle} src={v.avatar ?? undefined} alt="" className="h-8 w-8 rounded-full object-cover ring-2 ring-[#F7F7F2]" style={{ marginLeft: j ? -8 : 0 }} />)}
        </div>
        <div className="text-13 leading-[18px] text-muted">
          <span className="font-medium text-ink">{where}</span> {`${DATA.videos.length} videos went viral in the last ${DATA.space.window} days, `}<span className="tnum">{k(TOTAL())}</span> views between them.
        </div>
      </div>
    </div>
  );

  const stage = (
    <div className="relative flex items-center gap-6" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="relative">
        <Phone w={pw}>
          <div className="absolute inset-0 transition-transform duration-[650ms]" style={{ transform: `translateY(${-i * 100}%)`, transitionTimingFunction: "cubic-bezier(.65,0,.25,1)" }}>
            {ROTATION.map((v, j) => (
              <div key={v.id} className="absolute inset-x-0 h-full" style={{ top: `${j * 100}%` }}>
                {Math.abs(j - i) <= 1 ? <Reel v={v} play={j === i} muted={muted || j !== i} /> : <img src={v.poster} alt="" className="h-full w-full object-cover" />}
                <ReelsOverlay v={v} scale={pw / 360} />
              </div>
            ))}
          </div>
          <MutedPill muted={muted} onClick={() => setMuted((m) => !m)} className="absolute right-[13px] top-[15.5%] z-10" />
        </Phone>
        {!phone && (
          <div className="absolute -right-[52px] top-1/2 flex -translate-y-1/2 flex-col gap-2">
            {[[CaretUp, -1], [CaretDown, 1]].map(([Ic, d]) => {
              const I = Ic as typeof CaretUp;
              return (
                <button key={d as number} type="button" onClick={() => setI((x) => (x + (d as number) + ROTATION.length) % ROTATION.length)} className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink hover:bg-ground2">
                  <I size={16} weight="bold" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen overflow-hidden" style={{ background: "radial-gradient(ellipse 70% 60% at 72% 46%, #FFFFFF 0%, #F7F7F2 62%, #F1F0EA 100%)" }}>
      <div className="pointer-events-none absolute rounded-full" style={{ width: 1500, height: 1500, left: "50%", top: 120, transform: "translateX(-28%)", border: "1px solid rgba(11,12,10,.06)", boxShadow: "inset 0 0 0 80px rgba(255,255,255,.35)" }} />
      <header className="relative z-10 flex h-[72px] items-center px-10">
        <span className="flex items-center gap-2">
          <Mark size={24} />
          <span className="text-[18px] font-semibold tracking-[-0.02em]">Petri</span>
          <span className="ml-1 flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-12 text-muted">by <img src="/logos/logo-light.svg" alt="" className="h-3 w-3" /> One</span>
        </span>
        {!phone && (
          <nav className="absolute left-1/2 flex -translate-x-1/2 gap-8 text-[14px] text-muted">
            <span>How it works</span>
            {L.space.status === "ready" ? <Link to={u("/viral")}>Your feed</Link> : <span>Examples</span>}
            <span>Pricing</span>
          </nav>
        )}
        <span className="ml-auto flex items-center gap-5 text-[14px]">
          {L.me?.signedIn ? <Link to={u("/activity")} className="font-medium">{`${L.me.connections.length} apps connected`}</Link> : <a href={authorizeUrl(u("/reading"))} className="font-medium">Sign in with One</a>}
          {!phone && (L.space.status === "ready" ? <Link to={u("/viral")} className="rounded-full bg-ink px-4 py-2 font-medium text-white">Open your feed</Link> : <button type="button" onClick={go} className="rounded-full bg-ink px-4 py-2 font-medium text-white">Try it free</button>)}
        </span>
      </header>

      {phone ? (
        <main className="relative z-10 flex flex-col gap-10 px-5 pb-12 pt-6">
          {copy}
          <div className="flex justify-center">{stage}</div>
          <WhyCard i={i} hold={hold} />
        </main>
      ) : (
        <main className="relative z-10 mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)_auto_300px] items-center gap-x-16 px-10" style={{ minHeight: "calc(100vh - 72px)" }}>
          {copy}
          {stage}
          <WhyCard i={i} hold={hold} />
        </main>
      )}
    </div>
  );
}

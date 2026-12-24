import { ArrowRight, BookmarkSimple, CaretDown, ChatCircle, Lightning, Play, Sparkle, ArrowUpRight, Pause, SpeakerHigh } from "@phosphor-icons/react";
import { AppNav, Btn, Dish, PhoneTabs, PlatformDot, Slide, Tag, VIDEOS, byHandle, clip, fmt, isPhone, type Video } from "../components/kit";

export function Tile({ v, w }: { v: Video; w: number }) {
  const h = Math.round((w * 16) / 9);
  const copy = v.copyOf ? VIDEOS.find((x) => x.handle === v.copyOf) : null;
  return (
    <div style={{ width: w }}>
      <div className="relative overflow-hidden rounded-[14px] bg-ink" style={{ height: h, boxShadow: "var(--shadow)" }}>
        <img src={v.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 h-2/5" style={{ backgroundImage: "linear-gradient(to top, rgba(0,0,0,.7), rgba(0,0,0,0))" }} />
        <div className="absolute left-2.5 top-2.5 flex gap-1.5">
          {v.over ? <span className="tnum rounded-[6px] bg-green px-1.5 py-[3px] font-mono text-[11px] font-medium text-white">{v.over}×</span> : null}
          {v.rising && <span className="flex items-center gap-1 rounded-[6px] bg-white px-1.5 py-[3px] font-mono text-[11px] font-medium text-[#4F48B8]"><Lightning size={10} weight="fill" />RISING</span>}
        </div>
        <div className="absolute right-2.5 top-2.5"><PlatformDot p={v.platform} size={22} ring={false} /></div>
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center gap-2.5 text-white">
          <span className="flex items-center gap-1 text-[12px] font-semibold tnum"><Play size={10} weight="fill" />{fmt(v.views)}</span>
          {v.comments ? <span className="flex items-center gap-1 text-[12px] font-medium tnum text-white/85"><ChatCircle size={11} weight="fill" />{fmt(v.comments)}</span> : null}
        </div>
      </div>
      <div className="mt-2.5 text-13 font-semibold leading-[18px] text-ink">{clip(v.hook, 62)}</div>
      <div className="mt-1 flex items-center gap-1.5 text-12 text-muted">
        <span className="truncate">{v.name}</span>
        {v.zero && <Tag tone="amber" className="!px-1 !py-0">Started it</Tag>}
        {copy && <Tag className="!px-1 !py-0">Copy</Tag>}
      </div>
    </div>
  );
}

const order = ["lukebuildsai", "anmoltalksgrowthh", "androo.agi", "chandlerintelligence", "sheilamaharani14", "marcoslevic", "restructureai", "opusjake", "agentmorphy", "Usam4krm", "raycfu", "danmartell", "massive.manas.exe", "taki.gpt", "techgik", "eggintech", "jakedavidsai", "hackswithbanks4"];
const wall = order.map((h) => byHandle(h)).filter(Boolean);

function Insight({ k, title, body, art, cta }: { k: string; title: string; body: string; art: React.ReactNode; cta: string }) {
  return (
    <div className="relative flex min-w-[300px] flex-1 gap-4 overflow-hidden rounded-surface border border-line bg-card p-4">
      <div className="relative h-[124px] w-[92px] shrink-0">{art}</div>
      <div className="flex min-w-0 flex-col">
        <span className="label text-faint">{k}</span>
        <span className="mt-1.5 text-[15px] font-semibold leading-[20px] tracking-[-0.01em] text-ink">{title}</span>
        <span className="mt-1 text-13 text-muted">{body}</span>
        <span className="mt-auto flex items-center gap-1 pt-2 text-13 font-medium text-green">{cta}<ArrowRight size={12} weight="bold" /></span>
      </div>
    </div>
  );
}

export function Wall() {
  const phone = isPhone();
  const w = phone ? 171 : 200;
  return (
    <div className="min-h-screen bg-ground pb-24">
      <AppNav active="viral" />
      <div className="mx-auto max-w-[1360px] px-4 md:px-8">
        <div className="flex flex-col gap-4 pt-4 md:flex-row md:items-end md:pt-6">
          <div>
            <span className="flex items-center gap-2 text-13 text-muted"><span className="h-2 w-2 rounded-full bg-green" />Watching · updated 2 hours ago</span>
            <h1 className="mt-2 text-[32px] font-bold leading-[1] tracking-[-0.04em] text-ink md:text-[48px]">What's viral in AI agents</h1>
            <p className="mt-2 text-[15px] text-muted">412 short videos from the last 90 days. 31 did much better than the creator's usual.</p>
          </div>
          <div className="flex gap-2 md:ml-auto">
            <Btn kind="line" size="sm"><BookmarkSimple size={14} />Saved 4</Btn>
            <Btn kind="ink" size="sm">Patterns<ArrowRight size={12} weight="bold" /></Btn>
          </div>
        </div>

        <div className={`mt-6 flex gap-3 ${phone ? "overflow-hidden" : ""}`}>
          <Insight k="Rising this week" title="What should an agent be allowed to touch?" body="388K views in 4 days, 18× usual. Nobody has answered it yet." cta="Make ours first"
            art={<Slide v={byHandle("anmoltalksgrowthh")} w={70} tilt={-4} style={{ left: 10, top: 0 }} />} />
          {!phone && <Insight k="Winning format" title="Comment a word, get the guide" body="5 of the top 10. They pull 1 comment for every 110 views." cta="See the format"
            art={<><Slide v={byHandle("opusjake")} w={58} tilt={-8} style={{ left: 0, top: 14 }} /><Slide v={byHandle("lukebuildsai")} w={66} tilt={5} style={{ left: 26, top: 0 }} /></>} />}
          {!phone && <Insight k="Where it happens" title="Instagram beats TikTok in your space" body="The top 3 are all Instagram Reels, 25M views between them." cta="Show Instagram only"
            art={<div className="flex h-full flex-col justify-center gap-2 pl-1">{[["instagram", 100], ["youtube", 34], ["tiktok", 12]].map(([p, n]) => <div key={p as string} className="flex items-center gap-1.5"><PlatformDot p={p as string} size={16} /><span className="h-2 rounded-full bg-green" style={{ width: (n as number) * 0.6, opacity: p === "instagram" ? 1 : 0.4 }} /></div>)}</div>} />}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border border-line bg-card p-1">
            {[["All", "412"], ["instagram", "168"], ["tiktok", "143"], ["youtube", "79"], ["x", "14"], ["linkedin", "8"]].map(([p, n], i) => (
              <span key={p} className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-13 ${i === 0 ? "bg-ink text-ground" : "text-muted"}`}>
                {i === 0 ? "All" : <PlatformDot p={p} size={16} ring={false} />}<span className="tnum">{n}</span>
              </span>
            ))}
          </div>
          {!phone && <span className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-13 text-ink">Any format<CaretDown size={11} className="text-muted" /></span>}
          <span className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-13 text-ink md:ml-auto">Most above usual<CaretDown size={11} className="text-muted" /></span>
          {!phone && <span className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-13 text-ink">90 days<CaretDown size={11} className="text-muted" /></span>}
        </div>

        <div className="mt-5 grid gap-x-4 gap-y-6" style={{ gridTemplateColumns: `repeat(${phone ? 2 : 6}, ${w}px)`, justifyContent: "space-between" }}>
          {wall.slice(0, phone ? 6 : 12).map((v) => <Tile key={v.id} v={v} w={w} />)}
        </div>
      </div>
      <PhoneTabs active="viral" />
    </div>
  );
}

/* ——— Under the microscope ——— */
const luke = byHandle("lukebuildsai");
const beats = [
  { k: "Hook", t: "0:00", e: "0:03", w: 6, line: "\"Hey, Jarvis. Wake up. Daddy's home.\"", bg: "bg-green text-white" },
  { k: "Proof", t: "0:03", e: "0:15", w: 17, line: "Jarvis reads out the app's stats from the last seven days", bg: "bg-agar text-agarink" },
  { k: "How", t: "0:15", e: "1:00", w: 62, line: "What Jarvis is built from, one screen at a time", bg: "bg-ground2 text-muted" },
  { k: "Ask", t: "1:00", e: "1:12", w: 15, line: "Comment JARVIS and I'll send you the link", bg: "bg-amberbg text-amber" },
];

export function Microscope() {
  const phone = isPhone();
  const copy = byHandle("chandlerintelligence");
  const luke2 = byHandle("lukebuildsai", 1);
  const W = phone ? 230 : 330;
  return (
    <div className="min-h-screen bg-ground pb-24">
      <AppNav active="viral" />
      <div className="mx-auto max-w-[1360px] px-4 md:px-8">
        <div className="flex items-center gap-2 pt-3 text-13 text-muted">What's viral <span className="text-faint">/</span> <span className="text-ink">Luke Cutting · Jarvis</span></div>
        <div className="mt-5 grid gap-8 md:grid-cols-[560px_1fr]">
          <div className="relative flex justify-center" style={{ height: phone ? 470 : 720 }}>
            <Dish size={phone ? 420 : 620} style={{ left: "50%", top: phone ? 20 : 40, marginLeft: phone ? -210 : -310 }} />
            {/* reticle ticks */}
            {!phone && Array.from({ length: 24 }).map((_, i) => {
              const a = (i / 24) * Math.PI * 2;
              const r = 318;
              return <span key={i} className="absolute bg-faint" style={{ width: i % 6 === 0 ? 14 : 7, height: 1.5, left: 280 + Math.cos(a) * r - (i % 6 === 0 ? 7 : 3.5), top: 350 + Math.sin(a) * r, transform: `rotate(${(a * 180) / Math.PI}deg)`, opacity: 0.6 }} />;
            })}
            <div className="relative mt-[50px] md:mt-[60px]" style={{ width: W }}>
              <div className="relative overflow-hidden rounded-[22px] bg-ink" style={{ height: Math.round((W * 16) / 9), boxShadow: "var(--shadow), 0 0 0 4px var(--card)" }}>
                <img src={luke.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 h-1/3" style={{ backgroundImage: "linear-gradient(to top, rgba(0,0,0,.75), rgba(0,0,0,0))" }} />
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="flex h-1 overflow-hidden rounded-full bg-white/25"><span className="w-[4%] bg-white" /></div>
                  <div className="mt-2 flex items-center gap-2 text-12 text-white"><Pause size={14} weight="fill" /><span className="tnum">0:03 / 1:12</span><SpeakerHigh size={14} className="ml-auto" /></div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <img src={luke.poster} className="h-10 w-10 rounded-full object-cover" alt="" />
              <div>
                <div className="flex items-center gap-2 text-[15px] font-semibold text-ink">Luke Cutting <Tag tone="amber">Started it</Tag></div>
                <div className="flex items-center gap-1.5 text-13 text-muted"><PlatformDot p="instagram" size={14} ring={false} />@lukebuildsai · posted 28 May</div>
              </div>
              <span className="ml-auto hidden items-center gap-1 text-13 font-medium text-ink md:flex">Open on Instagram<ArrowUpRight size={12} /></span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-panel border border-line bg-line md:grid-cols-4">
              {[["Views", "8.8M"], ["Comments", "127K"], ["Likes", "389K"], ["Vs his usual", "14×"]].map(([l, n]) => (
                <div key={l} className="bg-card px-4 py-3"><div className="label text-faint">{l}</div><div className="tnum mt-1 text-[22px] font-semibold tracking-[-0.02em] text-ink">{n}</div></div>
              ))}
            </div>

            <div className="label mt-7 text-faint">The hook · first 3 seconds</div>
            <p className="mt-2 text-[28px] font-bold leading-[1.12] tracking-[-0.03em] text-ink md:text-[34px]">"Hey, Jarvis. Wake up. Daddy's home."</p>
            <p className="mt-2 max-w-[620px] text-[15px] leading-[23px] text-muted">A line everyone knows from the films, said to a real screen that answers back. You see the payoff before you can scroll away.</p>

            <div className="label mt-7 text-faint">How it's built</div>
            <div className="mt-2 flex h-9 overflow-hidden rounded-[10px] text-12 font-medium">
              {beats.map((b) => <span key={b.k} className={`flex items-center justify-center ${b.bg}`} style={{ width: `${b.w}%` }}>{b.w > 10 ? b.k : ""}</span>)}
            </div>
            <div className="mt-3 flex flex-col">
              {beats.map((b) => (
                <div key={b.k} className="flex items-baseline gap-3 border-t border-line py-2 text-13">
                  <span className="w-12 font-semibold text-ink">{b.k}</span>
                  <span className="tnum w-[86px] shrink-0 font-mono text-11 text-faint">{b.t} – {b.e}</span>
                  <span className="text-muted">{b.line}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-panel bg-agar px-4 py-3">
              <div className="label text-agarink">The formula you can reuse</div>
              <div className="mt-1 text-[15px] font-semibold leading-[22px] text-ink">Talk to your agent like it's Jarvis → it does a real job on screen → "Comment a word and I'll send you the setup."</div>
            </div>

            <div className="label mt-7 text-faint">How it spread</div>
            <div className="mt-3 flex items-center gap-3 overflow-hidden">
              {[[luke, "28 May · started it"], [copy, "13 Jul · reposted, credits Luke"], [luke2, "4 Aug · Luke's follow-up"]].map(([v, l], i) => (
                <div key={i} className="flex items-center gap-3">
                  {i > 0 && <ArrowRight size={14} className="text-faint" />}
                  <div className="flex items-center gap-2.5 rounded-panel border border-line bg-card p-2 pr-3">
                    <img src={(v as Video).poster} className="h-12 w-[27px] rounded-[5px] object-cover" alt="" />
                    <div><div className="tnum text-13 font-semibold text-ink">{fmt((v as Video).views)}</div><div className="text-11 text-muted">{l as string}</div></div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-col gap-2 md:flex-row">
              <Btn size="lg"><Sparkle size={16} weight="fill" />Make our version</Btn>
              <Btn size="lg" kind="line">Book Luke for one</Btn>
              <Btn size="lg" kind="ghost"><BookmarkSimple size={16} />Save</Btn>
            </div>
          </div>
        </div>
      </div>
      <PhoneTabs active="viral" />
    </div>
  );
}

/* ——— Patterns ——— */
const strains = [
  { t: "Comment ___ and I'll send you ___", n: "Comment a word, get the guide", vids: ["lukebuildsai", "marcoslevic", "opusjake"], stat: "6 videos · 26M views", note: "1 comment for every 110 views. The comments push it to more people." },
  { t: "I built ___ AI agents. They run my ___.", n: "My agents run my company", vids: ["restructureai", "massive.manas.exe", "raycfu"], stat: "6 videos · 4.1M views", note: "A big number in the first line, then a map of every agent on screen." },
  { t: "I let an agent ___ on its own.", n: "Watch it do a real task", vids: ["sheilamaharani14", "agentmorphy", "Usam4krm"], stat: "7 videos · 11.1M views", note: "No talking head. The screen is the star. 24× followers on TikTok." },
  { t: "___ vs ___: what's the difference?", n: "This vs that", vids: ["danmartell", "DavidOndrej", "techgik"], stat: "6 videos · 3.8M views", note: "Answers a question people already search. Lasts for months." },
];

export function Patterns() {
  const phone = isPhone();
  return (
    <div className="min-h-screen bg-ground pb-24">
      <AppNav active="viral" />
      <div className="mx-auto max-w-[1360px] px-4 md:px-8">
        <div className="pt-4 md:pt-6">
          <div className="flex items-center gap-2 text-13 text-muted">What's viral <span className="text-faint">/</span> <span className="text-ink">Patterns</span></div>
          <h1 className="mt-2 text-[32px] font-bold leading-[1] tracking-[-0.04em] text-ink md:text-[48px]">4 formats win in AI agents. 1 is wide open.</h1>
        </div>
        <div className="mt-6 flex flex-col gap-4 rounded-surface night p-5 md:flex-row md:items-center md:p-6">
          <span className="flex items-center gap-1.5 rounded-[6px] bg-white px-2 py-1 font-mono text-[11px] font-medium text-[#4F48B8]"><Lightning size={11} weight="fill" />RISING</span>
          <div>
            <div className="text-[20px] font-semibold tracking-[-0.02em] md:text-[24px]">"What should an AI agent be allowed to touch?"</div>
            <div className="mt-1 text-13" style={{ color: "rgba(247,247,242,.7)" }}>One video so far, 388K views in 4 days. People want this answered, and your product is the answer.</div>
          </div>
          <div className="flex gap-2 md:ml-auto"><Btn className="bg-white !text-[#0B0C0A]"><Sparkle size={14} weight="fill" />Make ours first</Btn></div>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {strains.map((s, i) => (
            <div key={s.n} className="relative overflow-hidden rounded-surface border border-line bg-card p-5" style={{ minHeight: phone ? 380 : 300 }}>
              <Dish size={phone ? 300 : 340} style={{ right: phone ? -60 : -40, top: phone ? 140 : -30 }} />
              {[0, 2, 1].map((j) => { const h = s.vids[j]; return <Slide key={h} v={byHandle(h)} w={j === 1 ? 96 : 80} tilt={[-7, 2, 8][j]} style={{ right: phone ? [140, 60, 0][j] + 10 : [170, 80, 14][j] + 20, top: phone ? [190, 170, 200][j] : [64, 40, 74][j], zIndex: j === 1 ? 2 : 1 }} />; })}
              <div className="relative max-w-[300px]">
                <div className="font-mono text-12 text-green">0{i + 1}</div>
                <div className="mt-1 text-[13px] font-medium text-muted">{s.n}</div>
                <div className="mt-2 text-[22px] font-bold leading-[1.12] tracking-[-0.03em] text-ink">{s.t}</div>
                <div className="tnum mt-3 text-13 font-medium text-ink">{s.stat}</div>
                <div className="mt-1 text-13 leading-[19px] text-muted">{s.note}</div>
                <div className="mt-4 flex gap-2"><Btn size="sm">Make one</Btn><Btn size="sm" kind="line">See all</Btn></div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <PhoneTabs active="viral" />
    </div>
  );
}

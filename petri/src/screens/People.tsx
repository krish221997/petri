import { ArrowRight, ArrowUpRight, Check, CheckCircle, Eye, MagnifyingGlass, PaperPlaneTilt, ArrowsClockwise, X as XIcon, ChatCircleDots } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { AppNav, AppTile, Btn, PhoneTabs, PlatformDot, Tag, byHandle, fmt, isPhone, type Video } from "../components/kit";

type Person = { v: Video[]; name: string; handle: string; p: string; why: ReactNode; contact: "found" | "find" | "about" | "dm"; via: string; picked: boolean; followers?: string };
const people: Person[] = [
  { v: [byHandle("lukebuildsai"), byHandle("lukebuildsai", 1)], name: "Luke Cutting", handle: "@lukebuildsai", p: "instagram", why: <><Tag tone="amber">Started it</Tag><span>"Jarvis" format · 2 viral</span></>, contact: "found", via: "Link in bio · checked by Hunter", picked: true },
  { v: [byHandle("anmoltalksgrowthh")], name: "Anmol Madan", handle: "@anmoltalksgrowthh", p: "youtube", why: <><Tag tone="indigo">Rising</Tag><span>Agent permissions · 4 days old</span></>, contact: "about", via: "Email on his YouTube About page", picked: true },
  { v: [byHandle("sheilamaharani14")], name: "Sheila Maharani", handle: "@sheilamaharani14", p: "tiktok", why: <><Tag tone="green">24× followers</Tag><span>Small account, big reach</span></>, contact: "dm", via: "No business email found", picked: true, followers: "5.2K" },
  { v: [byHandle("opusjake")], name: "Opus Jake", handle: "@opusjake", p: "instagram", why: <><Tag tone="amber">Started it</Tag><span>"Claude arena" · 2.7M</span></>, contact: "find", via: "Not looked up yet", picked: false },
  { v: [byHandle("restructureai")], name: "ReStructure AI", handle: "@restructureai", p: "youtube", why: <><Tag tone="green">12× usual</Tag><span>"137 agents run a company"</span></>, contact: "found", via: "Their website · checked by Hunter", picked: false },
  { v: [byHandle("Usam4krm"), byHandle("Usam4krm", 1)], name: "Usama Akram", handle: "@Usam4krm", p: "youtube", why: <><span>Claude + n8n builds · 2 viral</span></>, contact: "find", via: "Not looked up yet", picked: false },
];

function Contact({ c, via, hunter = false }: { c: Person["contact"]; via: string; hunter?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      {c === "found" && <span className="flex items-center gap-1.5 font-mono text-12 text-ink"><CheckCircle size={14} weight="fill" className="text-green" />l•••••@l••••.ai</span>}
      {c === "about" && <span className="flex items-center gap-1 text-13 font-medium text-ink">Open About page<ArrowUpRight size={12} /></span>}
      {c === "dm" && <span className="flex items-center gap-1.5 text-13 font-medium text-ink"><ChatCircleDots size={14} />Copy a DM</span>}
      {c === "find" && <span className={`inline-flex w-fit items-center gap-1.5 rounded-control border px-2.5 py-1 text-12 font-medium text-ink ${hunter ? "border-ink" : "border-strong"}`}><MagnifyingGlass size={12} />Find email</span>}
      <span className="truncate text-11 text-muted">{via}</span>
    </div>
  );
}

export function Creators({ hunter = false }: { hunter?: boolean }) {
  const phone = isPhone();
  return (
    <div className="relative min-h-screen bg-ground pb-28">
      <AppNav active="creators" />
      <div className="mx-auto max-w-[1360px] px-4 md:px-8">
        <div className="pt-3 md:pt-6">
          <div className="text-13 text-muted">Creators · AI agents</div>
          <h1 className="mt-1 text-[30px] font-bold leading-[1.02] tracking-[-0.04em] text-ink md:text-[46px]">The people behind what's viral.</h1>
          <p className="mt-2 max-w-[700px] text-[15px] text-muted">Sorted by who started a format, not by followers. A small account that beats its usual is often the best deal.</p>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {["Started a format", "Rising", "Most views", "Small accounts"].map((t, i) => <span key={t} className={`rounded-full px-3 py-1.5 text-13 ${i === 0 ? "bg-ink text-ground" : "border border-line bg-card text-muted"}`}>{t}</span>)}
        </div>
        <div className="mt-5 overflow-hidden rounded-surface border border-line bg-card">
          {!phone && (
            <div className="grid grid-cols-[28px_300px_250px_1fr_220px] items-center gap-4 border-b border-line px-4 py-2.5">
              <span /><span className="label text-faint">Creator</span><span className="label text-faint">Their viral videos</span><span className="label text-faint">Why them</span><span className="label text-faint">Contact</span>
            </div>
          )}
          {people.map((p) => (
            <div key={p.handle} className={`border-b border-line px-4 py-3.5 ${phone ? "flex flex-col gap-3" : "grid grid-cols-[28px_300px_250px_1fr_220px] items-center gap-4"}`} style={{ background: p.picked ? "var(--agar)" : undefined }}>
              {!phone && <span className={`inline-flex h-4 w-4 items-center justify-center rounded-[4px] border ${p.picked ? "border-ink bg-ink text-ground" : "border-strong bg-card"}`}>{p.picked && <Check size={10} weight="bold" />}</span>}
              <div className="flex min-w-0 items-center gap-3">
                {phone && <span className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border ${p.picked ? "border-ink bg-ink text-ground" : "border-strong bg-card"}`}>{p.picked && <Check size={10} weight="bold" />}</span>}
                <span className="relative shrink-0">
                  <img src={p.v[0].avatar || p.v[0].poster} className="h-11 w-11 rounded-full object-cover" alt="" />
                  <span className="absolute -bottom-0.5 -right-0.5"><PlatformDot p={p.p} size={18} /></span>
                </span>
                <div className="min-w-0"><div className="text-[15px] font-semibold text-ink">{p.name}</div><div className="truncate text-13 text-muted">{p.handle}{p.followers ? ` · ${p.followers} followers` : ""}</div></div>
              </div>
              <div className="flex items-center gap-2">
                {p.v.map((v) => (
                  <div key={v.id} className="relative overflow-hidden rounded-[8px]" style={{ width: 54, height: 96 }}>
                    <img src={v.poster} className="absolute inset-0 h-full w-full object-cover" alt="" />
                    <span className="tnum absolute bottom-1 left-1 text-[11px] font-semibold text-white" style={{ textShadow: "0 1px 2px rgba(0,0,0,.8)" }}>{fmt(v.views)}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-13 text-muted">{p.why}</div>
              <Contact c={p.contact} via={p.via} hunter={hunter && p.handle === "@opusjake"} />
            </div>
          ))}
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-[72px] z-20 border-t border-line bg-card px-4 py-3 md:bottom-0 md:px-8">
        <div className="mx-auto flex max-w-[1360px] items-center gap-3">
          <span className="flex -space-x-2">{people.filter((p) => p.picked).map((p) => <img key={p.handle} src={p.v[0].avatar || p.v[0].poster} className="h-8 w-8 rounded-full border-2 border-card object-cover" alt="" />)}</span>
          <span className="text-13 text-muted"><span className="font-medium text-ink">3 picked</span>{phone ? "" : ". Each gets an email about their own video."}</span>
          <Btn className="ml-auto">Write to 3<ArrowRight size={14} weight="bold" /></Btn>
        </div>
      </div>
      <PhoneTabs active="creators" />
      {hunter && (
        <div className={`absolute z-40 w-[340px] rounded-panel border border-line bg-card p-4 ${phone ? "left-4 right-4 top-[520px] w-auto" : ""}`} style={phone ? { boxShadow: "0 24px 60px -12px rgba(0,0,0,.4)" } : { right: 40, top: 610, boxShadow: "0 24px 60px -12px rgba(0,0,0,.4)" }}>
          <div className="flex items-start gap-3"><AppTile k="hunter" size={30} radius={8} /><div><div className="text-[14px] font-semibold text-ink">Find Opus Jake's email?</div><div className="mt-0.5 text-13 text-muted">Uses 1 Hunter credit. You have 46 left.</div></div></div>
          <div className="mt-3 text-12 text-muted">We look for a business email only, then check it can receive mail.</div>
          <div className="mt-4 flex gap-2"><Btn kind="line" size="sm" className="flex-1">Not now</Btn><Btn size="sm" className="flex-1">Find email</Btn></div>
        </div>
      )}
    </div>
  );
}
export const CreatorsHunter = () => <Creators hunter />;

const drafts = [
  { name: "Luke Cutting", v: byHandle("lukebuildsai"), subj: "Your Jarvis reel, and a paid one for One" },
  { name: "Anmol Madan", v: byHandle("anmoltalksgrowthh"), subj: "Your agent permissions short" },
  { name: "Sheila Maharani", v: byHandle("sheilamaharani14"), subj: "DM · your phone agent video" },
];

export function Drafts({ saved = false }: { saved?: boolean }) {
  const phone = isPhone();
  return (
    <div className="relative min-h-screen bg-ground pb-24">
      <AppNav active="creators" />
      <div className="mx-auto max-w-[1360px] px-4 md:px-8">
        <div className="pt-3 md:pt-6">
          <div className="text-13 text-muted">Creators <span className="text-faint">/</span> Write to 3</div>
          <h1 className="mt-1 text-[28px] font-bold leading-[1.05] tracking-[-0.035em] text-ink md:text-[40px]">3 notes, each about their own video.</h1>
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-[300px_1fr]">
          {!phone && (
            <div className="flex flex-col gap-2">
              {drafts.map((d, i) => (
                <div key={d.name} className={`flex items-center gap-3 rounded-panel border p-3 ${i === 0 ? "border-ink bg-card" : "border-line bg-card"}`}>
                  <img src={d.v.poster} className="h-14 w-8 rounded-[6px] object-cover" alt="" />
                  <div className="min-w-0"><div className="text-13 font-semibold text-ink">{d.name}</div><div className="truncate text-12 text-muted">{d.subj}</div></div>
                  {saved && i < 2 && <Check size={14} weight="bold" className="ml-auto text-green" />}
                </div>
              ))}
              <div className="mt-2 rounded-panel bg-ground2 p-3 text-12 leading-[17px] text-muted">Sheila has no business email, so hers is a DM to copy into TikTok.</div>
            </div>
          )}
          <div className="rounded-surface border border-line bg-card">
            <div className="flex items-center gap-3 border-b border-line px-5 py-3 text-13">
              <span className="w-14 text-muted">To</span><span className="font-mono text-ink">l•••••@l••••.ai</span>
              <span className="flex items-center gap-1 rounded-control border border-strong px-2 py-0.5 text-12 font-medium text-ink"><Eye size={12} />Reveal</span>
              <span className="ml-auto hidden items-center gap-1.5 text-12 text-muted md:flex"><CheckCircle size={13} weight="fill" className="text-green" />Can receive mail</span>
            </div>
            <div className="flex items-center gap-3 border-b border-line px-5 py-3 text-13"><span className="w-14 text-muted">Subject</span><span className="font-medium text-ink">Your Jarvis reel, and a paid one for One</span></div>
            <div className="px-5 py-5 text-[15px] leading-[25px] text-ink">
              <p>Hi Luke,</p>
              <p className="mt-4">Your Jarvis reel is the best demo of an AI agent I've seen this year. <span className="font-semibold text-agarink">8.8 million views and 127,000 comments</span> says I'm not the only one.</p>
              <p className="mt-4">I work on One. We let people give agents like your Jarvis access to Gmail, Slack and other apps, with limits they choose.</p>
              <p className="mt-4">Would you make one in your style about that? Something like "Jarvis, clear my inbox, but don't send anything." We'd pay <span className="font-semibold text-amber">$1,500 to $3,000</span> for a Reel and a Story, marked as a paid partnership.</p>
              <p className="mt-4">The brief and a free account are here: <span className="font-mono text-[14px] text-green underline">dub.sh/one-luke</span></p>
              <p className="mt-4">Thanks,<br />Maya</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
              <span className="flex items-center gap-1.5 text-12 text-muted"><AppTile k="gmail" size={20} radius={5} />Saved as a draft. Petri can't send.</span>
              <Btn kind="ghost" size="sm" className="md:ml-auto"><ArrowsClockwise size={13} />Rewrite</Btn>
              <Btn size="sm" className={phone ? "w-full" : ""}>Save 2 drafts to Gmail</Btn>
            </div>
          </div>
        </div>
      </div>
      <PhoneTabs active="creators" />
      {saved && (
        <div className="fixed bottom-[92px] left-1/2 z-40 flex w-[calc(100%-32px)] max-w-[520px] -translate-x-1/2 items-center gap-3 rounded-panel bg-ink px-4 py-3 text-ground md:bottom-8" style={{ boxShadow: "0 20px 50px -12px rgba(0,0,0,.5)" }}>
          <CheckCircle size={18} weight="fill" className="text-[#9BE3BF]" />
          <span className="text-13">2 drafts are in your Gmail. Nothing was sent.</span>
          <span className="ml-auto flex items-center gap-1 whitespace-nowrap text-13 font-semibold">Open Gmail<ArrowUpRight size={12} /></span>
        </div>
      )}
    </div>
  );
}
export const DraftsSaved = () => <Drafts saved />;
export { XIcon, PaperPlaneTilt };

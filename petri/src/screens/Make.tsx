import { ArrowRight, Check, Copy, DownloadSimple, Microphone, User, Monitor, Sparkle, VideoCamera, X as XIcon, Link as LinkIcon, ArrowsClockwise } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { AppNav, AppTile, Btn, OneRing, PhoneTabs, PlatformDot, Tag, byHandle, fmt, isPhone } from "../components/kit";

const luke = byHandle("lukebuildsai");
const beats = [
  { k: "Hook", t: "0:00 – 0:03", orig: "\"Hey, Jarvis. Wake up. Daddy's home.\"", mine: "\"Hey Claude, clear my inbox.\"", chip: "@you-at-desk" },
  { k: "Proof", t: "0:03 – 0:15", orig: "Jarvis reads out the app's stats", mine: "Claude sorts 41 emails, writes 3 replies, and asks before it sends any of them.", chip: "@gmail-screen" },
  { k: "How", t: "0:15 – 1:00", orig: "What Jarvis is built from", mine: "Three steps: connect Gmail through One, set it to drafts only, then ask Claude.", chip: "@one-connect" },
  { k: "Ask", t: "1:00 – 1:12", orig: "\"Comment JARVIS and I'll send you the link\"", mine: "\"Comment ONE and I'll send you the setup.\"", chip: "@end-card" },
];

function Steps({ at }: { at: number }) {
  const s = ["Script", "Look and voice", "Make", "Post"];
  return (
    <div className="flex items-center gap-2 overflow-hidden">
      {s.map((x, i) => (
        <span key={x} className="flex items-center gap-2 text-13">
          <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] ${i < at ? "bg-green text-white" : i === at ? "bg-ink text-ground" : "border border-strong text-faint"}`}>{i < at ? <Check size={10} weight="bold" /> : i + 1}</span>
          <span className={`whitespace-nowrap ${i === at ? "font-medium text-ink" : "text-muted"}`}>{x}</span>
          {i < 3 && <span className="h-px w-6 bg-strong" />}
        </span>
      ))}
    </div>
  );
}

/** The frames of our version: drawn from the real One screens, never a fake person. */
export function Frame({ i, w }: { i: number; w: number }) {
  const h = Math.round((w * 16) / 9);
  const fs = Math.round(w * 0.075);
  const cap = (t: string) => (w < 90 ? null : <div className="absolute inset-x-2 text-center font-extrabold text-white" style={{ top: "62%", fontSize: fs, lineHeight: `${Math.round(fs * 1.25)}px`, textShadow: "0 1px 3px rgba(0,0,0,.9)" }}>{t}</div>);
  if (i === 0)
    return (
      <div className="relative overflow-hidden rounded-[10px]" style={{ width: w, height: h, background: "linear-gradient(160deg,#2a2f2b,#0B0C0A)" }}>
        {[[6, 6, "border-l-2 border-t-2"], [6, 6, "border-r-2 border-t-2"], [6, 6, "border-l-2 border-b-2"], [6, 6, "border-r-2 border-b-2"]].map((c, j) => (
          <span key={j} className={`absolute h-4 w-4 border-white/70 ${c[2]}`} style={{ left: j % 2 ? undefined : 8, right: j % 2 ? 8 : undefined, top: j < 2 ? 8 : undefined, bottom: j < 2 ? undefined : 8 }} />
        ))}
        <div className="absolute flex items-center justify-center rounded-full bg-white/10 text-white/80" style={{ width: w * 0.36, height: w * 0.36, left: w * 0.32, top: h * 0.26 }}><User size={Math.round(w * 0.16)} /></div>
        {cap("Hey Claude, clear my inbox.")}
        <span className="absolute left-2 top-2 h-1.5 w-1.5 rounded-full bg-[#F04438]" style={{ left: 30, top: 13 }} />
      </div>
    );
  if (i === 1)
    return (
      <div className="relative overflow-hidden rounded-[10px] bg-white" style={{ width: w, height: h }}>
        <div className="flex h-6 items-center gap-1.5 border-b border-[#E6E4DE] px-2"><img src="https://assets.withone.ai/connectors/gmail.svg" className="h-3 w-3" alt="" /><span className="text-[8px] font-semibold text-[#0B0C0A]">Inbox</span><span className="ml-auto rounded bg-[#E9F2EC] px-1 text-[7px] font-medium text-[#2F6A4C]">41 sorted</span></div>
        {["Invoice from Stripe", "Re: offsite dates", "Your Figma trial", "Lunch Thursday?", "Q1 plan draft", "Weekly report"].map((t, j) => (
          <div key={t} className="flex items-center gap-1.5 border-b border-[#F0EFEA] px-2 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: j < 3 ? "#447D5D" : "#D6D3CA" }} />
            <span className="truncate text-[8px] text-[#0B0C0A]">{t}</span>
            {j === 1 && <span className="ml-auto rounded bg-[#EFEDFC] px-1 text-[7px] text-[#4F48B8]">Draft</span>}
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 h-[42%]" style={{ background: "linear-gradient(to top, rgba(0,0,0,.65), rgba(0,0,0,0))" }} />
        {cap("41 emails sorted. 3 replies waiting for you.")}
      </div>
    );
  if (i === 2)
    return (
      <div className="relative overflow-hidden rounded-[10px] bg-[#F7F7F2]" style={{ width: w, height: h }}>
        <img src="/shots/consent-phone.png" className="absolute inset-0 h-full w-full object-cover object-top" alt="" />
        <div className="absolute inset-x-0 bottom-0 h-[42%]" style={{ background: "linear-gradient(to top, rgba(0,0,0,.65), rgba(0,0,0,0))" }} />
        {cap("Drafts only. It can't send.")}
      </div>
    );
  return (
    <div className="relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-[10px] bg-[#0B0C0A]" style={{ width: w, height: h }}>
      <OneRing size={Math.round(w * 0.26)} white />
      <div className="px-1 text-center font-extrabold text-white" style={{ fontSize: Math.round(w * 0.13), lineHeight: 1.1 }}>Comment <span className="text-[#9BE3BF]">ONE</span></div>
      {w >= 90 && <div className="px-2 text-center text-white/70" style={{ fontSize: Math.round(w * 0.06), lineHeight: 1.25 }}>and I'll send you the setup</div>}
    </div>
  );
}

function Option({ on, icon, t, d, cost, apps }: { on?: boolean; icon: ReactNode; t: string; d: string; cost: string; apps?: string[] }) {
  return (
    <div className={`flex gap-3 rounded-panel border bg-card p-3.5 ${on ? "border-ink" : "border-line"}`} style={{ boxShadow: on ? "0 0 0 1px var(--ink)" : undefined }}>
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-ground2 text-ink">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-ink">{t}{apps && <span className="flex gap-1">{apps.map((a) => <AppTile key={a} k={a} size={18} radius={5} />)}</span>}</div>
        <div className="mt-0.5 text-13 leading-[18px] text-muted">{d}</div>
      </div>
      <span className="tnum shrink-0 text-13 font-medium text-ink">{cost}</span>
    </div>
  );
}

export function Make({ spend = false }: { spend?: boolean }) {
  const phone = isPhone();
  return (
    <div className="relative min-h-screen bg-ground pb-28">
      <AppNav active="make" />
      <div className="mx-auto max-w-[1360px] px-4 md:px-8">
        <div className="flex flex-col gap-3 pt-3 md:flex-row md:items-center">
          <div>
            <div className="text-13 text-muted">Make yours · from a pattern</div>
            <h1 className="mt-1 text-[28px] font-bold leading-[1.05] tracking-[-0.035em] text-ink md:text-[38px]">Our version of "Comment a word, get the guide"</h1>
          </div>
          {!phone && <div className="md:ml-auto"><Steps at={1} /></div>}
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-[260px_1fr_360px]">
          {!phone && (
            <div className="rounded-surface border border-line bg-card p-4">
              <div className="label text-faint">Based on</div>
              <div className="relative mt-3 overflow-hidden rounded-[12px]" style={{ height: 300 }}>
                <img src={luke.poster} className="absolute inset-0 h-full w-full object-cover" alt="" />
                <div className="absolute bottom-2 left-2 flex items-center gap-1.5"><PlatformDot p="instagram" size={18} ring={false} /><span className="text-12 font-semibold text-white">{fmt(luke.views)}</span></div>
              </div>
              <div className="mt-3 text-13 font-semibold text-ink">Luke Cutting · Jarvis</div>
              <div className="mt-1 text-12 leading-[17px] text-muted">We keep the format, the timing and the ask. We never reuse his words, face or footage.</div>
            </div>
          )}

          <div className="rounded-surface border border-line bg-card">
            <div className="flex items-center border-b border-line px-4 py-3"><span className="text-[14px] font-semibold text-ink">Script</span><span className="ml-2 text-13 text-muted">Written by your Claude from your site</span><span className="ml-auto flex items-center gap-1 text-13 font-medium text-ink"><ArrowsClockwise size={13} />Rewrite</span></div>
            {beats.map((b, i) => (
              <div key={b.k} className="grid gap-3 border-b border-line px-4 py-3.5 md:grid-cols-[84px_1fr_72px]">
                <div><div className="text-13 font-semibold text-ink">{b.k}</div><div className="tnum font-mono text-11 text-faint">{b.t}</div></div>
                <div>
                  <div className="text-12 text-faint line-through decoration-faint/60">{b.orig}</div>
                  <div className="mt-1 text-[15px] font-medium leading-[22px] text-ink">{b.mine}</div>
                  <span className="mt-1.5 inline-flex rounded-[6px] bg-indigobg px-1.5 py-0.5 font-mono text-11 text-indigo">{b.chip}</span>
                </div>
                {!phone && <Frame i={i} w={64} />}
              </div>
            ))}
            {phone && <div className="flex gap-2 p-4">{[0, 1, 2, 3].map((i) => <Frame key={i} i={i} w={74} />)}</div>}
          </div>

          <div className="flex flex-col gap-3">
            <div className="label text-faint">Who's in it</div>
            <Option icon={<VideoCamera size={18} />} t="You, on camera" d="Read it off the teleprompter on your phone." cost="Free" />
            <Option on icon={<Sparkle size={18} />} t="AI presenter" d="Labelled 'Made with AI' on every post. Never shown as a customer." cost="~$3.40" apps={["higgsfield", "elevenlabs"]} />
            <Option icon={<Monitor size={18} />} t="Your screen and an AI voice" d="A screen recording of One, with a voice over." cost="~$0.30" apps={["elevenlabs"]} />
            <div className="mt-2 rounded-panel border border-line bg-card p-3.5">
              <div className="flex items-center gap-2 text-13"><Microphone size={14} className="text-muted" /><span className="text-muted">Voice</span><span className="ml-auto font-medium text-ink">Calm, British · ElevenLabs</span></div>
              <div className="mt-2.5 flex items-center gap-2 text-13"><span className="w-[14px]" /><span className="text-muted">Captions</span><span className="ml-auto font-medium text-ink">Bold, word by word</span></div>
              <div className="mt-2.5 flex items-center gap-2 text-13"><span className="w-[14px]" /><span className="text-muted">Length</span><span className="ml-auto font-medium text-ink">1:12 · 9:16</span></div>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-[72px] z-20 border-t border-line bg-card px-4 py-3 md:bottom-0 md:px-8">
        <div className="mx-auto flex max-w-[1360px] items-center gap-3">
          {!phone && <span className="flex gap-1"><AppTile k="higgsfield" size={26} radius={7} /><AppTile k="elevenlabs" size={26} radius={7} /></span>}
          <span className="text-13 text-muted"><span className="font-medium text-ink">About $3.40</span>{phone ? "" : " on your Higgsfield and ElevenLabs accounts. Asks before it spends."}</span>
          <Btn className="ml-auto">Make it<ArrowRight size={14} weight="bold" /></Btn>
        </div>
      </div>
      <PhoneTabs active="make" />

      {spend && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4" style={{ background: "rgba(11,12,10,.45)" }}>
          <div className="w-full max-w-[460px] rounded-surface border border-line bg-card p-6" style={{ boxShadow: "0 24px 60px -12px rgba(0,0,0,.45)" }}>
            <div className="flex items-start"><h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">Make this video?</h2><XIcon size={16} className="ml-auto mt-1 text-muted" /></div>
            <p className="mt-1 text-[14px] text-muted">It runs on your own accounts. Nothing gets posted.</p>
            <div className="mt-5 flex flex-col divide-y divide-line rounded-panel border border-line">
              {[["higgsfield", "Higgsfield", "AI presenter, 1:12 of video", "~$3.10"], ["elevenlabs", "ElevenLabs", "Voice, about 1,100 characters", "~$0.30"]].map(([k, n, d, c]) => (
                <div key={k} className="flex items-center gap-3 px-3.5 py-3"><AppTile k={k} size={30} radius={8} /><div className="flex-1"><div className="text-13 font-semibold text-ink">{n}</div><div className="text-12 text-muted">{d}</div></div><span className="tnum text-13 font-medium text-ink">{c}</span></div>
              ))}
              <div className="flex items-center px-3.5 py-3 text-13"><span className="text-muted">About</span><span className="tnum ml-auto text-[15px] font-semibold text-ink">$3.40</span></div>
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-panel bg-ground2 px-3.5 py-2.5 text-13 text-ink"><span className="inline-flex h-4 w-4 items-center justify-center rounded-[4px] bg-ink text-ground"><Check size={10} weight="bold" /></span>Stop if it goes over <span className="rounded-[6px] border border-strong bg-card px-1.5 font-medium">$5</span></div>
            <div className="mt-5 flex gap-2"><Btn kind="line" className="flex-1">Not now</Btn><Btn className="flex-1">Make it · ~$3.40</Btn></div>
          </div>
        </div>
      )}
    </div>
  );
}
export const MakeSpend = () => <Make spend />;

export function Take() {
  const phone = isPhone();
  const W = phone ? 146 : 270;
  const rows: [string, string, string][] = [
    ["instagram", "Instagram caption", "I asked Claude to clear my inbox. It sorted 41 emails and asked before sending a thing. Comment ONE and I'll send you the setup."],
    ["tiktok", "TikTok caption", "Claude cleared my inbox and couldn't send a single email without me. Comment ONE for the setup #claude #aiagents"],
    ["youtube", "YouTube title", "I let Claude into my Gmail (safely)"],
  ];
  return (
    <div className="min-h-screen bg-ground pb-24">
      <AppNav active="make" />
      <div className="mx-auto max-w-[1360px] px-4 md:px-8">
        <div className="flex flex-col gap-2 pt-3 md:flex-row md:items-end">
          <div>
            <div className="flex items-center gap-2 text-13 text-muted"><span className="h-2 w-2 rounded-full bg-green" />Ready · made in 3 min 12 s · $3.10 spent</div>
            <h1 className="mt-1 text-[28px] font-bold leading-[1.05] tracking-[-0.035em] text-ink md:text-[38px]">Your version is ready.</h1>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,1fr)_460px]">
          <div className="relative flex min-w-0 items-start justify-center gap-4 rounded-surface border border-line bg-card px-3 py-6 md:gap-10 md:px-4 md:py-8">
            {[["Original", null], ["Yours", true]].map(([l, mine]) => (
              <div key={l as string} className="flex flex-col items-center">
                <div className="mb-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1"><span className="text-13 font-semibold text-ink">{l}</span>{mine ? <Tag tone="indigo">Made with AI</Tag> : <span className="tnum text-12 text-muted">{fmt(luke.views)} views</span>}</div>
                <div className="relative overflow-hidden rounded-[20px]" style={{ width: W, height: Math.round((W * 16) / 9), boxShadow: "var(--shadow), 0 0 0 4px var(--ground2)" }}>
                  {mine ? <Frame i={1} w={W} /> : <><img src={luke.poster} className="absolute inset-0 h-full w-full object-cover" alt="" /></>}
                </div>
                {mine && <div className="mt-3 flex gap-1.5">{[0, 1, 2, 3].map((i) => <Frame key={i} i={i} w={phone ? 34 : 44} />)}</div>}
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-3">
            <div className="rounded-surface border border-line bg-card">
              <div className="flex items-center border-b border-line px-4 py-3"><span className="text-[14px] font-semibold text-ink">Ready to post</span><span className="ml-auto text-12 text-muted">You post it yourself</span></div>
              {rows.map(([p, l, t]) => (
                <div key={p} className="flex gap-3 border-b border-line px-4 py-3">
                  <PlatformDot p={p} size={22} />
                  <div className="min-w-0 flex-1"><div className="text-12 font-medium text-muted">{l}</div><div className="mt-0.5 text-13 leading-[19px] text-ink">{t}</div></div>
                  <Copy size={15} className="shrink-0 text-muted" />
                </div>
              ))}
              <div className="flex items-center gap-3 px-4 py-3">
                <AppTile k="dub" size={22} radius={6} />
                <div className="min-w-0 flex-1"><div className="text-12 font-medium text-muted">Link in bio</div><div className="font-mono text-13 text-ink">dub.sh/one-inbox</div></div>
                <Copy size={15} className="text-muted" />
              </div>
            </div>
            <div className="flex gap-2"><Btn className="flex-1"><DownloadSimple size={15} weight="bold" />Download video</Btn><Btn kind="line" className="flex-1"><LinkIcon size={15} />Track it</Btn></div>
            <div className="rounded-surface border border-line bg-card p-4">
              <div className="text-[14px] font-semibold text-ink">Try 3 more first lines</div>
              <div className="mt-1 text-13 text-muted">Same video, new hook. About $0.40 each, voice only.</div>
              <div className="mt-3 flex flex-col gap-2">
                {[["Result first", "\"41 emails. Zero sent without me.\""], ["Question first", "\"Would you let Claude into your Gmail?\""], ["Number first", "\"3 settings before an agent touches your inbox.\""]].map(([a, b]) => (
                  <div key={a} className="flex items-center gap-3 rounded-[10px] border border-line px-3 py-2"><span className="w-[104px] shrink-0 text-12 font-medium text-muted">{a}</span><span className="min-w-0 flex-1 truncate text-13 text-ink">{b}</span><span className="inline-flex h-4 w-4 shrink-0 rounded-[4px] border border-strong" /></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <PhoneTabs active="make" />
    </div>
  );
}
export { XIcon };

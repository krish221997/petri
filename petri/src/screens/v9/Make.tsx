import { ArrowRight, Check as CheckIcon, Copy, DeviceMobile, EnvelopeSimple, Minus, Sparkle, VideoCamera } from "@phosphor-icons/react";
import { Avatar, Btn, C, Header, Label, Logo, Page, cover, k, mult, n } from "./kit";

/* ───────────── Make yours ───────────── */
const SEEN: [string, boolean, string][] = [
  ["A face on camera", true, "from the first frame"],
  ["Her own voice", true, "she talks to camera"],
  ["Real money", true, "cash in hand, on screen"],
  ["App screen recording", false, "none"],
  ["Stock or AI footage", false, "none"],
];
const BEATS: [string, string, string, string][] = [
  ["0–3 s", "Payday. Let’s budget it before I spend it.", "You, phone in hand, to camera", ""],
  ["3–15 s", "Rent, bills and savings come off first.", "Screen: add this month’s paycheck", "Paycheck"],
  ["15–40 s", "Nine days to payday, and $1,572 is already spoken for.", "Screen: the bills Nummo found in your email", "Bills"],
  ["40–55 s", "So today I can spend $63. That’s the number.", "Screen: today’s number, full screen", "Today"],
  ["55–60 s", "Want my setup? Nummo is free on iPhone.", "You, to camera", ""],
];

export function Make() {
  const c = C("alice abella");
  const cr = C("Crystal");
  return (
    <Page>
      <Header sec="make" />
      <div className="px-14 pb-16 pt-9">
        <div className="flex items-center gap-1.5 text-[13px]"><span className="text-muted underline decoration-line underline-offset-4">Make yours</span><span className="text-strong">/</span><span>from alice abella’s “budget my paycheck with me!!”</span></div>

        <div className="mt-7 grid grid-cols-[150px_minmax(0,1fr)_400px] gap-10">
          <div className="relative overflow-hidden rounded-card bg-ink" style={{ width: 150, height: 267 }}>
            <img src={cover(c.vid)} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[12px] font-semibold">{mult(c.mult)}</span>
          </div>
          <div>
            <Label>Fit check</Label>
            <h1 className="mt-2 text-[40px] font-semibold leading-[46px] tracking-[-0.035em]">Film this one yourself.</h1>
            <p className="mt-3 max-w-[620px] text-[17px] leading-[26px] text-muted">It worked because a real person showed her real paycheck. An AI face would keep the words and lose the reason people watched.</p>
            <div className="mt-5 grid grid-cols-[repeat(5,minmax(0,1fr))] gap-3">
              {SEEN.map(([a, yes, b]) => (
                <div key={a} className="rounded-panel border border-line bg-white px-3 py-3">
                  <div className="flex items-center gap-1.5">{yes ? <CheckIcon size={14} weight="bold" className="text-ink" /> : <Minus size={14} className="text-faint" />}<span className={`text-[13px] font-semibold ${yes ? "" : "text-muted"}`}>{a}</span></div>
                  <div className="mt-1 text-[12px] leading-[17px] text-muted">{b}</div>
                </div>
              ))}
            </div>
            <div className="mt-2 text-[12px] text-faint">What Petri saw in 10 frames and the transcript. Nothing here is a guess.</div>
          </div>
          <div className="flex flex-col gap-2.5">
            {[
              [<VideoCamera size={18} />, "Film it yourself", "Script, shot list and your own app screens. $0.", true, ""],
              [<EnvelopeSimple size={18} />, "Ask a creator", "alice posts every day. Crystal posts a paycheck budget every two weeks.", false, ""],
              [<Sparkle size={18} />, "Make it with AI", "Not a good fit here: it needs a real person and real numbers.", false, "dim"],
            ].map(([icon, h, t, on, dim]) => (
              <div key={h as string} className={`flex gap-3 rounded-card border p-4 ${on ? "border-ink bg-white" : "border-line"} ${dim ? "opacity-70" : ""}`} style={on ? { boxShadow: "0 0 0 1px #0B0C0A" } : undefined}>
                <span className="mt-0.5 text-ink">{icon}</span>
                <div className="min-w-0 flex-1"><div className="flex items-center justify-between"><span className="text-[15px] font-semibold">{h as string}</span>{on && <span className="text-[12px] font-medium text-greenink">Best fit</span>}</div><div className="mt-1 text-[13px] leading-[19px] text-muted">{t as string}</div></div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 grid grid-cols-[minmax(0,1fr)_400px] gap-12">
          <div>
            <div className="flex items-baseline justify-between"><h2 className="text-[22px] font-semibold tracking-[-0.02em]">Your version, beat by beat</h2><span className="text-[13px] text-muted">Written by Claude from your brief. Every number is from your site.</span></div>
            <div className="mt-4 overflow-hidden rounded-card border border-line bg-white">
              <div className="grid grid-cols-[80px_minmax(0,1.3fr)_minmax(0,1fr)_120px] gap-5 border-b border-line bg-ground px-5 py-3">{["When", "You say", "What to film", "Your screen"].map((h) => <Label key={h}>{h}</Label>)}</div>
              {BEATS.map(([t, say, film, scr]) => (
                <div key={t} className="grid grid-cols-[80px_minmax(0,1.3fr)_minmax(0,1fr)_120px] items-center gap-5 border-b border-line px-5 py-4 last:border-0">
                  <span className="font-mono text-[13px] text-muted">{t}</span>
                  <span className="text-[15px] leading-[22px]">“{say}”</span>
                  <span className="text-[14px] leading-[20px] text-muted">{film}</span>
                  <span>{scr ? <span className="inline-flex items-center gap-1.5 rounded-[7px] bg-agar px-2 py-1 text-[12px] font-medium text-greenink"><DeviceMobile size={13} /> {scr}</span> : <span className="text-[13px] text-faint">You</span>}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-5 text-[13px] text-muted"><span>“$63 a day” and “$1,572 is spoken for” are the examples on getnummo.com.</span></div>

            <div className="mt-10 rounded-surface border border-line bg-white p-6">
              <div className="flex items-baseline justify-between"><h3 className="text-[18px] font-semibold">If you make it with AI instead</h3><span className="text-[13px] text-muted">exactly what Petri would send, before anything runs</span></div>
              <div className="mt-4 grid grid-cols-3 gap-4">
                {[
                  ["claude", "Claude Code", "Your brief, the beats above, and: “Never invent numbers, customers or claims the site does not make.”", "Your own plan"],
                  ["elevenlabs", "ElevenLabs", "The 5 lines above, 222 characters, in the voice you pick. Multilingual v2.", "about $0.02"],
                  ["higgsfield", "Higgsfield", "2 clips with no people: “a hand sets a phone on a kitchen table, morning light, handheld, 9:16”. 5 s each on Kling 4.5.", "about $0.34"],
                ].map(([id, a, b, d]) => (
                  <div key={a} className="rounded-panel bg-ground p-4">
                    <div className="flex items-center gap-2"><Logo id={id} size={14} /><span className="text-[14px] font-semibold">{a}</span><span className="tnum ml-auto font-mono text-[12px]">{d}</span></div>
                    <div className="mt-2 text-[13px] leading-[19px] text-muted">{b}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 text-[13px] leading-[20px] text-muted">Your 3 app screens go in as they are, never redrawn. Petri joins voice, clips and screens into one 60-second file with captions. Total about $0.36.</div>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <div className="rounded-surface bg-ink p-6 text-white">
              <Label className="!text-[#A8A69E]">Before you film</Label>
              <ul className="mt-3 flex flex-col gap-2.5 text-[14px] leading-[21px] text-[#E6E4DE]">
                <li>Film upright on your phone. One take per beat is fine.</li>
                <li>Use your real paycheck, or round numbers. Never someone else’s.</li>
                <li>Hers runs 2:13. Yours can be 60 seconds; the five beats fit.</li>
              </ul>
              <div className="mt-5 flex gap-2"><Btn><Copy size={15} /> Copy script</Btn><Btn kind="ghost" className="!text-white">Shot list</Btn></div>
            </div>
            <div>
              <Label>Your screens</Label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {["Paycheck", "Bills", "Today"].map((s) => (
                  <div key={s} className="flex flex-col items-center justify-center gap-1.5 rounded-panel border border-dashed border-strong bg-white" style={{ aspectRatio: "9 / 16" }}>
                    <DeviceMobile size={18} className="text-faint" /><span className="text-[12px] text-muted">{s}</span><span className="text-[11px] text-faint">Add</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-card border border-line bg-white p-5">
              <Label>Or ask a creator who already makes this</Label>
              {[c, cr].map((x) => (
                <div key={x.k} className="mt-3 flex items-center gap-3">
                  <Avatar src={x.pic} size={32} />
                  <div className="min-w-0"><div className="text-[14px] font-semibold">{x.name}</div><div className="text-[12px] text-muted">{k(x.subs)} followers · usual {n(x.usual)} views</div></div>
                  <Btn size="sm" kind="secondary" className="ml-auto">Draft email</Btn>
                </div>
              ))}
              <div className="mt-3 text-[12px] text-muted">Saved to your Gmail drafts. You send it.</div>
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}

/* ───────────── Results ───────────── */
const MADE: { title: string; how: string; plat: string; posted: string; clicks: number; signups: number; cost: string; daily: number[]; from: string }[] = [
  { title: "Payday, budgeted before I spend it", how: "Filmed by you", plat: "instagram", posted: "8 days ago", clicks: 1240, signups: 58, cost: "$0", daily: [40, 210, 380, 260, 140, 80, 60, 40, 30], from: "alice abella" },
  { title: "My paycheck, with Nummo", how: "Made by Crystal", plat: "youtube", posted: "4 days ago", clicks: 610, signups: 31, cost: "$150", daily: [90, 160, 140, 120, 100], from: "Crystal" },
  { title: "3 money leaks Nummo found this month", how: "Made with AI", plat: "tiktok", posted: "2 days ago", clicks: 180, signups: 4, cost: "$0.41", daily: [70, 60, 50], from: "Well & Wise" },
];

const TONES = ["#0B0C0A", "#8F8B80", "#D6D3CA"];
const DAYS: number[][] = [[2, 0, 0], [10, 0, 0], [18, 0, 0], [12, 0, 0], [6, 5, 0], [4, 8, 0], [3, 7, 2], [2, 6, 1], [1, 5, 1]].map((d) => [d[2], d[1], d[0]].reverse());
const MARK: Record<number, string> = { 0: "You posted", 4: "Crystal posted", 6: "AI video" };

function Spark({ d, w = 150, h = 34 }: { d: number[]; w?: number; h?: number }) {
  const m = Math.max(...d);
  const bw = w / 9;
  return <svg width={w} height={h}>{d.map((v, i) => <rect key={i} x={i * bw} y={h - (v / m) * h} width={bw - 3} height={(v / m) * h} rx={1.5} fill="#0B0C0A" />)}</svg>;
}

export function Results() {
  return (
    <Page>
      <Header sec="results" />
      <div className="px-14 pb-16 pt-10">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-[40px] font-semibold leading-[46px] tracking-[-0.035em]">Results</h1>
            <p className="mt-2 text-[16px] text-muted">Every video you made from a breakout, and what it brought back. Clicks counted by Dub, signups by PostHog.</p>
          </div>
          <div className="flex items-center gap-2 text-[13px] text-muted"><Logo id="dub" size={14} /><Logo id="posthog" size={14} /> Updated 4 min ago</div>
        </div>

        <div className="mt-8 grid grid-cols-4 border-y border-ink">
          {[["Signups", "93"], ["Link clicks", "2,030"], ["Spent", "$150.41"], ["Per signup", "$1.62"]].map(([a, b], i) => (
            <div key={a} className={`py-6 ${i ? "border-l border-line pl-8" : ""}`}><Label>{a}</Label><div className="tnum mt-2 text-[44px] font-semibold leading-[48px] tracking-[-0.04em]">{b}</div></div>
          ))}
        </div>

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)_380px] gap-12">
          <div>
            <div className="flex items-baseline justify-between"><h2 className="text-[22px] font-semibold tracking-[-0.02em]">Signups each day</h2><div className="flex items-center gap-4 text-[13px] text-muted">{TONES.map((t, i) => <span key={i} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: t }} />{MADE[i].how}</span>)}</div></div>
            <div className="mt-5 flex h-[190px] items-end gap-3 border-b border-ink pb-0">
              {DAYS.map((d, i) => (
                <div key={i} className="relative flex flex-1 flex-col items-center justify-end" style={{ height: "100%" }}>
                  {MARK[i] && <span className="absolute -top-1 whitespace-nowrap text-[12px] font-medium text-ink">{MARK[i]}</span>}
                  <span className="tnum mb-1 text-[12px] text-muted">{d.reduce((a, b) => a + b, 0)}</span>
                  {d.map((v, j) => v ? <span key={j} className="w-[60px]" style={{ height: v * 7, background: TONES[j], borderTop: "1px solid #F7F7F2" }} /> : null)}
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-3 font-mono text-[11px] text-faint">{DAYS.map((_, i) => <span key={i} className="flex-1 text-center">{i === 8 ? "today" : `${8 - i}d`}</span>)}</div>
            <h2 className="mt-12 text-[22px] font-semibold tracking-[-0.02em]">What you made</h2>
            <div className="mt-3 overflow-hidden rounded-card border border-line bg-white">
              <div className="grid grid-cols-[minmax(0,1fr)_160px_90px_80px_80px] gap-5 border-b border-line bg-ground px-5 py-3">{["Video", "Clicks a day", "Clicks", "Signups", "Cost"].map((h, i) => <Label key={h} className={i > 1 ? "text-right" : ""}>{h}</Label>)}</div>
              {MADE.map((m) => {
                const src = C(m.from);
                return (
                  <div key={m.title} className="grid grid-cols-[minmax(0,1fr)_160px_90px_80px_80px] items-center gap-5 border-b border-line px-5 py-4 last:border-0">
                    <div className="flex min-w-0 items-center gap-3">
                      <Logo id={m.plat} size={16} />
                      <div className="min-w-0"><div className="truncate text-[15px] font-semibold">{m.title}</div><div className="mt-0.5 text-[13px] text-muted">{m.how} · {m.posted}</div><div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-muted"><img src={cover(src.vid)} alt="" className="h-[22px] w-[13px] rounded-[3px] object-cover" /><span className="truncate">from {src.name}’s {mult(src.mult)} video</span></div></div>
                    </div>
                    <Spark d={m.daily} />
                    <span className="tnum text-right text-[15px]">{n(m.clicks)}</span>
                    <span className="tnum text-right text-[15px] font-semibold">{m.signups}</span>
                    <span className="tnum text-right font-mono text-[13px] text-muted">{m.cost}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-card border border-dashed border-strong px-5 py-4 text-[14px] text-muted"><EnvelopeSimple size={16} /> Asked alice abella for a video. Draft saved in Gmail 6 days ago. No reply yet.</div>
          </div>
          <div className="flex flex-col gap-6">
            <div className="rounded-surface bg-ink p-6 text-white">
              <Label className="!text-[#A8A69E]">What to make next</Label>
              <div className="mt-3 text-[22px] font-semibold leading-[29px] tracking-[-0.02em]">Another paycheck budget.</div>
              <p className="mt-3 text-[14px] leading-[22px] text-[#D6D3CA]">Your two paycheck videos brought 4.7% and 5.1% of clicks to a signup. The AI video brought 2.2%.</p>
              <Btn className="mt-5">Make another <ArrowRight size={15} /></Btn>
            </div>
            <div>
              <Label>Each link</Label>
              {MADE.map((m) => (
                <div key={m.title} className="flex items-center justify-between border-b border-line py-2.5 text-[13px]"><span className="font-mono text-muted">dub.sh/nummo-{m.plat.slice(0, 2)}{m.clicks % 7}</span><span className="tnum">{n(m.clicks)} clicks</span></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}

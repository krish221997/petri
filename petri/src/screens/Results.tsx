import { ArrowRight, Sparkle, ArrowsClockwise } from "@phosphor-icons/react";
import { AppNav, AppTile, Btn, Dish, PhoneTabs, PlatformDot, Tag, byHandle, isPhone } from "../components/kit";
import { Frame } from "./Make";

type Post = { who: string; mine: boolean; p: string; poster?: string; views: number; clicks: number; signups: number; cost: number; x: number; y: number };
const posts: Post[] = [
  { who: "Luke Cutting", mine: false, p: "instagram", poster: byHandle("lukebuildsai").poster, views: 1900000, clicks: 6100, signups: 402, cost: 2500, x: 0.38, y: 0.42 },
  { who: "Anmol Madan", mine: false, p: "youtube", poster: byHandle("anmoltalksgrowthh").poster, views: 240000, clicks: 1850, signups: 151, cost: 600, x: 0.72, y: 0.3 },
  { who: "Sheila Maharani", mine: false, p: "tiktok", poster: byHandle("sheilamaharani14").poster, views: 310000, clicks: 980, signups: 64, cost: 300, x: 0.68, y: 0.7 },
  { who: "Yours · clear my inbox", mine: true, p: "instagram", views: 84000, clicks: 420, signups: 31, cost: 3.1, x: 0.28, y: 0.78 },
  { who: "Yours · TikTok cut", mine: true, p: "tiktok", views: 22000, clicks: 90, signups: 6, cost: 0.4, x: 0.5, y: 0.86 },
];
const n = (x: number) => x.toLocaleString("en-US");
const money = (x: number) => (x < 1 ? `$${x.toFixed(2)}` : x < 100 ? `$${x.toFixed(2)}` : `$${n(Math.round(x))}`);

export function Results() {
  const phone = isPhone();
  const D = phone ? 340 : 560;
  return (
    <div className="min-h-screen bg-ground pb-24">
      <AppNav active="results" />
      <div className="mx-auto max-w-[1360px] px-4 md:px-8">
        <div className="pt-3 md:pt-6">
          <div className="text-13 text-muted">Results · last 30 days</div>
          <h1 className="mt-1 max-w-[900px] text-[30px] font-bold leading-[1.02] tracking-[-0.04em] text-ink md:text-[46px]">654 sign-ups from 5 videos.</h1>
          <p className="tnum mt-2 text-[15px] text-muted">2.6M views, 9,440 clicks, $3,404 spent. That's $5.20 a sign-up.</p>
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-[600px_1fr]">
          <div className="relative overflow-hidden rounded-surface border border-line bg-card" style={{ height: D + 40 }}>
            <Dish size={D} style={{ left: phone ? 0 : 20, top: 20 }}>
              {posts.map((p) => {
                const r = Math.max(34, Math.sqrt(p.signups) * (phone ? 6.4 : 10));
                return (
                  <div key={p.who} className="absolute flex flex-col items-center" style={{ left: p.x * D - r / 2, top: p.y * D - r / 2 }}>
                    <div className="relative overflow-hidden rounded-full" style={{ width: r, height: r, boxShadow: p.mine ? "0 0 0 3px var(--ink)" : "0 0 0 3px var(--green)" }}>
                      {p.poster ? <img src={p.poster} className="absolute inset-0 h-full w-full object-cover" alt="" /> : <div className="absolute inset-0"><Frame i={3} w={r} /></div>}
                    </div>
                    <span className="tnum mt-1.5 whitespace-nowrap rounded-full bg-card px-2 py-0.5 text-11 font-semibold text-ink" style={{ boxShadow: "0 0 0 1px var(--line)" }}>{p.signups} sign-ups</span>
                  </div>
                );
              })}
            </Dish>
            <div className="absolute bottom-3 left-4 flex gap-3 text-12 text-muted">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-green" />Creators you booked</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-ink" />Videos you made</span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="overflow-hidden rounded-surface border border-line bg-card">
              {!phone && (
                <div className="grid grid-cols-[1fr_80px_70px_74px_80px] gap-2 border-b border-line px-4 py-2.5">
                  {["Video", "Views", "Clicks", "Sign-ups", "Per sign-up"].map((h, i) => <span key={h} className={`label text-faint ${i ? "text-right" : ""}`}>{h}</span>)}
                </div>
              )}
              {posts.map((p) => (
                <div key={p.who} className={`items-center gap-2 border-b border-line px-4 py-3 ${phone ? "flex" : "grid grid-cols-[1fr_80px_70px_74px_80px]"}`}>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <PlatformDot p={p.p} size={20} />
                    <div className="min-w-0"><div className="truncate text-13 font-semibold text-ink">{p.who}</div><div className="tnum text-11 text-muted">{p.mine ? `Made · ${money(p.cost)}` : `Booked · ${money(p.cost)}`}</div></div>
                  </div>
                  {!phone && <span className="tnum text-right text-13 text-ink">{p.views >= 1e6 ? `${(p.views / 1e6).toFixed(1)}M` : `${Math.round(p.views / 1000)}K`}</span>}
                  {!phone && <span className="tnum text-right text-13 text-ink">{n(p.clicks)}</span>}
                  <span className="tnum ml-auto text-right text-13 font-semibold text-ink md:ml-0">{p.signups}</span>
                  <span className={`tnum text-right text-13 font-medium ${p.cost / p.signups < 1 ? "text-green" : "text-ink"}`}>{money(p.cost / p.signups)}</span>
                </div>
              ))}
              <div className="flex items-center gap-2 px-4 py-2.5 text-12 text-muted"><AppTile k="dub" size={18} radius={5} />Clicks from Dub<span className="mx-1">·</span><AppTile k="posthog" size={18} radius={5} />Sign-ups from PostHog</div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-surface night p-5">
                <Tag tone="green">Best value</Tag>
                <p className="mt-3 text-[17px] font-semibold leading-[23px]">Your own video cost 10¢ a sign-up.</p>
                <p className="mt-1 text-13" style={{ color: "rgba(247,247,242,.7)" }}>Same format, new first lines. Make 3 more for about $1.20.</p>
                <div className="mt-4"><Btn className="bg-white !text-[#0B0C0A]" size="sm"><Sparkle size={13} weight="fill" />Make 3 more</Btn></div>
              </div>
              <div className="rounded-surface border border-line bg-card p-5">
                <Tag tone="amber">Most sign-ups</Tag>
                <p className="mt-3 text-[17px] font-semibold leading-[23px] text-ink">Luke brought 402 sign-ups.</p>
                <p className="mt-1 text-13 text-muted">Ask him for a second one while the format is still hot.</p>
                <div className="mt-4 flex gap-2"><Btn kind="line" size="sm"><ArrowsClockwise size={13} />Book again</Btn></div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-13 text-muted"><span>Share this as a card</span><ArrowRight size={12} /></div>
          </div>
        </div>
      </div>
      <PhoneTabs active="results" />
    </div>
  );
}

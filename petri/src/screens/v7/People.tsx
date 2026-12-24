import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, EnvelopeSimple, MagnifyingGlass, PaperPlaneTilt, X as XIcon } from "@phosphor-icons/react";
import { AppLogo, F, V, k, type FVideo } from "../../components/shell";
import { ROWS } from "../v6/People";
import { Specimen } from "./Landing";
import { BenchBar, Crumbs, param } from "./ui";

type Row = (typeof ROWS)[number];

/** A creator's last reels as colonies on a line: the usual ones stay specks, the breakout is the big one. */
function Strip({ r, onPlay, w = 360 }: { r: Row; onPlay: (v: FVideo) => void; w?: number }) {
  const rec = (r.c.recent ?? []).filter((x) => !r.vids.some((v) => v.url?.includes(x.code)));
  type Dot = { plays: number; days: number; v?: FVideo };
  const dots: Dot[] = [...rec.map((x) => ({ plays: x.plays, days: x.days })), ...r.vids.map((v) => ({ plays: v.views, days: v.days, v }))].sort((a, b) => b.days - a.days);
  const max = Math.max(...dots.map((d) => d.plays));
  const H = 64;
  const size = (p: number, viral: boolean) => (viral ? Math.max(40, 56 * Math.sqrt(p / max)) : Math.max(4, 40 * Math.sqrt(p / max)));
  if (!rec.length)
    return (
      <div className="flex items-center gap-3" style={{ width: w, height: H }}>
        {r.vids.map((v) => (
          <button key={v.id} type="button" onClick={() => onPlay(v)} className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-[#F7F7F2]">
            <img src={v.poster} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
        <span className="text-12 leading-4 text-[#F7F7F2]/45">Their other reels aren’t public to us yet</span>
      </div>
    );
  const step = (w - 56) / Math.max(1, dots.length - 1);
  return (
    <div className="relative" style={{ width: w, height: H }}>
      <div className="absolute left-0 right-0 h-px bg-[#F7F7F2]/15" style={{ top: H / 2 }} />
      {dots.map((d, i) => {
        const s = size(d.plays, !!d.v);
        const x = 28 + i * step;
        return d.v ? (
          <button key={i} type="button" onClick={() => onPlay(d.v!)} className="absolute overflow-hidden rounded-full ring-2 ring-[#F7F7F2] transition-transform hover:scale-110" style={{ left: x - s / 2, top: H / 2 - s / 2, width: s, height: s, zIndex: 2 }} title="Play">
            <img src={d.v.poster} alt="" className="h-full w-full object-cover" />
          </button>
        ) : (
          <span key={i} className="absolute rounded-full bg-[#BDB6A5]" style={{ left: x - s / 2, top: H / 2 - s / 2, width: s, height: s }} />
        );
      })}
    </div>
  );
}

function Contact({ r, onDraft }: { r: Row; onDraft: () => void }) {
  const c = r.contact;
  if (c.kind === "email")
    return (
      <div>
        <div className="flex items-center gap-1.5 text-[14px] text-[#F7F7F2]"><EnvelopeSimple size={14} />{c.text}</div>
        <div className="mt-0.5 text-12 text-[#F7F7F2]/45">Public, from their {r.vids[0].platform === "tiktok" ? "TikTok" : "Instagram"} bio</div>
        <button type="button" onClick={onDraft} className="mt-2 flex h-8 items-center gap-1.5 rounded-[9px] bg-[#F7F7F2] px-3 text-[13px] font-medium text-[#0B0C0A]">Ask for a video <ArrowRight size={12} weight="bold" /></button>
      </div>
    );
  if (c.kind === "find")
    return (
      <div>
        <div className="text-[14px] text-[#F7F7F2]">No email on their profile</div>
        <div className="mt-0.5 text-12 text-[#F7F7F2]/45">Their site: {c.text}</div>
        <button type="button" className="mt-2 flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[9px] px-3 text-[13px] text-[#F7F7F2] ring-1 ring-[#F7F7F2]/25"><AppLogo k="hunter" size={13} /> Find email with Hunter</button>
      </div>
    );
  if (c.kind === "yt")
    return (
      <div>
        <div className="text-[14px] text-[#F7F7F2]">Email on their YouTube About page</div>
        <div className="mt-0.5 text-12 text-[#F7F7F2]/45">Behind a captcha, so you open it</div>
      </div>
    );
  return (
    <div>
      <div className="text-[14px] text-[#F7F7F2]">Message on {r.vids[0].platform === "tiktok" ? "TikTok" : "Instagram"}</div>
      <div className="mt-0.5 text-12 text-[#F7F7F2]/45">No email or site on their profile</div>
    </div>
  );
}

export function Creators() {
  const nav = useNavigate();
  const [play, setPlay] = useState<FVideo | null>(param("play") ? V(param("play")!) : null);
  const [draft, setDraft] = useState<string | null>(param("draft"));
  const [saved, setSaved] = useState(param("saved") !== null);
  const total = ROWS.reduce((a, r) => a + r.total, 0);
  const emails = ROWS.filter((r) => r.contact.kind === "email").length;
  const dr = draft ? ROWS.find((r) => r.h === draft) : null;
  return (
    <div className="bench relative min-h-screen pb-16">
      <BenchBar sec="creators" />
      <div className="mx-auto max-w-[1360px] px-10 pt-2">
        <Crumbs items={[["Creators", "/v7/creators"], ["Everyone who grew a breakout"]]} />
        <div className="mt-6 flex items-end justify-between">
          <div>
            <h1 className="text-[48px] font-semibold leading-[52px] tracking-[-0.04em] text-[#F7F7F2]">The people who grew them</h1>
            <p className="mt-3 max-w-[700px] text-[16px] leading-[25px] text-[#F7F7F2]/65">
              {ROWS.length} creators, {k(total)} views between their breakouts. Each line is their recent reels, oldest on the left: small dots are their usual, the big circle is the one that broke out. Press it to play.
            </p>
          </div>
          <div className="flex gap-2">
            <span className="flex h-10 items-center gap-2 rounded-[10px] px-3 text-[13px] text-[#F7F7F2]/60 ring-1 ring-[#F7F7F2]/15"><MagnifyingGlass size={14} /> Find a creator</span>
          </div>
        </div>
        <div className="mt-4 flex gap-2 text-[13px]">
          {[["All", ROWS.length], ["Public email", emails], ["Shortlist", 3], ["Asked", 2]].map(([l, n], i) => (
            <span key={l as string} className={`flex h-8 items-center gap-1.5 rounded-full px-3 ${i === 0 ? "bg-[#F7F7F2] text-[#0B0C0A]" : "text-[#F7F7F2]/70 ring-1 ring-[#F7F7F2]/15"}`}>{l} <span className="opacity-60">{n}</span></span>
          ))}
        </div>
      </div>

      <main className="mx-auto mt-6 max-w-[1360px] px-10">
        <div className="label grid grid-cols-[290px_360px_110px_100px_minmax(0,1fr)] gap-6 border-b border-[#F7F7F2]/10 pb-2 text-[#F7F7F2]/40">
          <span>Creator</span><span>Recent reels, and the breakout</span><span className="text-right">Views brought</span><span className="text-right">× usual</span><span>How to reach them</span>
        </div>
        {ROWS.map((r) => (
          <div key={r.h} className="grid grid-cols-[290px_360px_110px_100px_minmax(0,1fr)] items-center gap-6 border-b border-[#F7F7F2]/10 py-4">
            <div className="flex min-w-0 items-center gap-3">
              {r.c.pic ? <img src={r.c.pic} alt="" className="h-11 w-11 shrink-0 rounded-full bg-[#F7F7F2]/10 object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = "hidden"; }} /> : <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F7F7F2]/10 text-[15px] font-semibold text-[#F7F7F2]">{r.name[0]?.toUpperCase()}</span>}
              <div className="min-w-0">
                <div className="truncate text-[15px] font-medium text-[#F7F7F2]">{/[a-z]/i.test(r.name) ? r.name : r.h}</div>
                <div className="tnum flex items-center gap-1.5 truncate text-12 text-[#F7F7F2]/50"><AppLogo k={`${r.vids[0].platform}W`} size={11} />@{r.h}{r.c.followers ? ` · ${k(r.c.followers)} followers` : ""}</div>
              </div>
            </div>
            <Strip r={r} onPlay={setPlay} w={360} />
            <div className="text-right">
              <div className="tnum text-[18px] font-semibold text-[#F7F7F2]">{k(r.total)}</div>
              <div className="text-12 text-[#F7F7F2]/45">{r.vids.length > 1 ? `${r.vids.length} breakouts` : "1 breakout"}</div>
            </div>
            <div className="text-right">
              <div className="tnum text-[18px] font-semibold text-[#F7F7F2]">{r.best ? `${r.best}×` : "New"}</div>
              <div className="tnum text-12 text-[#F7F7F2]/45">{r.c.usual ? `usual ${k(r.c.usual)}` : "no usual yet"}</div>
            </div>
            <Contact r={r} onDraft={() => setDraft(r.h)} />
          </div>
        ))}
      </main>

      {play && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setPlay(null)}>
          <div onClick={(e) => e.stopPropagation()} className="relative">
            <Specimen v={play} onOpen={() => nav(`/v7/video?id=${play.id}`)} style={{ width: 520 }} />
            <button type="button" onClick={() => setPlay(null)} className="absolute -right-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F7F2] text-[#0B0C0A]"><XIcon size={14} weight="bold" /></button>
          </div>
        </div>
      )}

      {dr && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-[720px] overflow-hidden rounded-[20px] bg-[#F7F7F2] text-[#0B0C0A]" style={{ boxShadow: "0 40px 100px -20px rgba(0,0,0,.8)" }}>
            <div className="flex items-center gap-2 border-b border-[#E6E4DE] px-5 py-3 text-[14px]">
              <AppLogo k="gmail" size={16} /> New draft in your Gmail
              <button type="button" onClick={() => { setDraft(null); setSaved(false); }} className="ml-auto text-[#57564F]"><XIcon size={15} /></button>
            </div>
            {[["From", "maya@withone.ai"], ["To", dr.c.email ?? ""], ["Subject", `A paid reel for One, in your “${dr.vids[0].hook.replace(/[“”"]/g, "").replace(/\.$/, "").slice(0, 40)}” style`]].map(([a, b]) => (
              <div key={a} className="flex items-center gap-3 border-b border-[#E6E4DE] px-5 py-2.5 text-[14px]"><span className="w-16 text-[#57564F]">{a}</span><span className={a === "Subject" ? "font-medium" : ""}>{b}</span>{a === "To" && <span className="text-12 text-[#8F8B80]">public, from their bio</span>}</div>
            ))}
            <div className="px-5 py-4 text-[15px] leading-[24px]">
              <p>Hi {dr.name.split(" ")[0] === "AI" ? "Zygis" : dr.name.split(" ")[0]},</p>
              <p className="mt-3">Your “{dr.vids[0].hook.replace(/[“”"]/g, "").replace(/\.$/, "")}” reel is at {k(dr.vids[0].views)} views{dr.vids[0].over ? `, about ${dr.vids[0].over} times what your reels usually get` : ""}.</p>
              <p className="mt-3">I work on One. It lets Claude use Gmail, Slack, Stripe and 600+ other apps with one sign-in. Would you make one reel for us in your style? We’d pay $1,500 and send the setup so it takes 30 seconds on camera.</p>
              <p className="mt-3">Maya · One</p>
            </div>
            <div className="flex items-center gap-2 border-t border-[#E6E4DE] px-5 py-3">
              <button type="button" onClick={() => setSaved(true)} className="flex h-10 items-center gap-2 rounded-[10px] bg-[#447D5D] px-4 text-[14px] font-medium text-white"><PaperPlaneTilt size={14} /> Save to Gmail drafts</button>
              <button type="button" className="h-10 rounded-[10px] px-4 text-[14px] ring-1 ring-[#D6D3CA]">Make it shorter</button>
              <span className="ml-auto text-12 text-[#8F8B80]">Budget per creator $1,500 · nothing is sent</span>
            </div>
            {saved && (
              <div className="flex items-center gap-2.5 bg-[#0B0C0A] px-5 py-3 text-[14px] text-[#F7F7F2]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#447D5D]"><Check size={11} weight="bold" /></span>
                Saved to your Gmail drafts. Nothing was sent.
                <span className="ml-auto font-medium underline underline-offset-4">Open Gmail</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import { Link } from "react-router-dom";
import { ArrowRight, ChatCircle, Check, Heart, PaperPlaneTilt } from "@phosphor-icons/react";
import { AppLogo, F, V, k } from "../../components/shell";
import { Frame } from "../v6/Make";
import { Crumbs, Header, Phone, still } from "./ui";
import { u, useLive } from "./live";
import { SpaceStatus } from "./Status";
import ResultsLive from "./ResultsLive";

const DAILY = [38, 96, 121, 84, 41, 22, 10];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PLAYS = DAILY.reduce((a, b) => a + b, 0) * 1000;
const FUNNEL: [string, number, string][] = [
  ["Watched", PLAYS, "plays"],
  ["Commented ONE", 3140, "of viewers"],
  ["Opened the guide", 2870, "of commenters"],
  ["Signed up", 214, "of link opens"],
  ["Connected an app", 131, "of sign-ups"],
];
const pct = (a: number, b: number) => `${((a / b) * 100).toFixed(a / b < 0.1 ? 1 : 0)}%`;

/** The person's own results once they are signed in; the review boards keep the drawn sample. */
export default function Results() {
  const L = useLive();
  if (still()) return <ResultsBoard />;
  if (L.me?.signedIn && L.me.site) return <ResultsLive />;
  return (
    <div className="min-h-screen bg-ground">
      <Header sec="results" />
      <main className="mx-auto max-w-[1100px] px-10 py-12"><SpaceStatus /></main>
    </div>
  );
}

function ResultsBoard() {
  const hero = V("Dg8vemVyLvN")!;
  const usual = 24_110;
  const max = Math.max(...DAILY);
  return (
    <div className="min-h-screen bg-ground pb-14">
      <Header sec="results" />
      <main className="mx-auto max-w-[1240px] px-8 pt-5">
        <Crumbs items={[["Results", u("/results")], ["Claude just got all your apps"]]} />
        <div className="mt-5 grid grid-cols-[300px_minmax(0,1fr)] gap-10">
          <div>
            <Phone w={290}>
              <div className="absolute inset-0 flex items-center justify-center bg-black"><Frame i={0} w={290} /></div>
              <div className="absolute inset-x-0 bottom-0 h-[40%]" style={{ background: "linear-gradient(to top, rgba(0,0,0,.7), rgba(0,0,0,0))" }} />
              <div className="absolute bottom-5 left-4 right-14 text-white">
                <div className="flex items-center gap-2 text-13 font-semibold"><img src="/logos/logo-dark.svg" alt="" className="h-6 w-6 rounded-full bg-black p-1" /> withone.ai</div>
                <div className="mt-1.5 text-13 leading-[18px]">Claude just got all your apps. Comment ONE for the setup.</div>
              </div>
              <div className="absolute bottom-24 right-3 flex flex-col items-center gap-4 text-white">
                {[[Heart, "18.2K"], [ChatCircle, "3,140"], [PaperPlaneTilt, "6.9K"]].map(([Ic, v], i) => {
                  const I = Ic as typeof Heart;
                  return <span key={i} className="flex flex-col items-center gap-0.5 text-[11px] font-medium"><I size={22} />{v as string}</span>;
                })}
              </div>
            </Phone>
            <div className="mt-4 text-center text-13 text-muted">Posted Mon 5 Jan · Instagram and TikTok</div>
          </div>

          <div className="min-w-0">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-13 text-muted">Your reel · first 7 days</div>
                <h1 className="mt-1 text-[30px] font-semibold leading-9 tracking-[-0.025em]">131 people connected an app from one reel</h1>
              </div>
              <Link to={u("/make")} className="flex items-center gap-1.5 rounded-[11px] bg-green px-4 py-2.5 text-[14px] font-medium text-white">Make version 2 <ArrowRight size={13} weight="bold" /></Link>
            </div>

            <div className="mt-6 grid grid-cols-4 gap-3">
              {[[k(PLAYS), "plays", `${Math.round(PLAYS / usual)}× your usual`], ["3,140", "comments", "most say ONE"], ["6,920", "shares", "17 per 1,000 plays"], ["131", "connected an app", "$0.38 each with ads"]].map(([a, b, c]) => (
                <div key={b} className="rounded-[14px] border border-line bg-white p-4">
                  <div className="tnum text-[26px] font-semibold leading-8 tracking-[-0.02em]">{a}</div>
                  <div className="text-13 text-ink">{b}</div>
                  <div className="mt-0.5 text-12 text-muted">{c}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-4">
              <div className="rounded-[14px] border border-line bg-white p-5">
                <div className="flex items-center justify-between text-13"><span className="font-medium">Plays each day</span><span className="text-muted">Usual reel: {k(usual)} in a week</span></div>
                <div className="mt-5 flex h-[170px] items-end gap-3">
                  {DAILY.map((d, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="tnum text-[11.5px] text-muted">{d}K</span>
                      <span className="w-full rounded-[6px]" style={{ height: (d / max) * 132, background: i === 2 ? "#447D5D" : "#C9D8CE" }} />
                      <span className="text-[11.5px] text-muted">{DAYS[i]}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-[14px] border border-line bg-white p-5">
                <div className="flex items-center justify-between text-13"><span className="font-medium">From play to connected app</span><span className="flex items-center gap-1.5 text-muted"><AppLogo k="dub" size={13} /> <AppLogo k="posthog" size={13} /> Dub and PostHog</span></div>
                <div className="mt-4 flex flex-col gap-3">
                  {FUNNEL.map(([label, n], i) => (
                    <div key={label}>
                      <div className="flex items-baseline justify-between text-13">
                        <span>{label}</span>
                        <span className="tnum"><span className="font-semibold">{n.toLocaleString("en-US")}</span>{i > 0 && <span className="text-muted"> · {pct(n, FUNNEL[i - 1][1])} {FUNNEL[i][2]}</span>}</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-ground2"><span className="block h-full rounded-full" style={{ width: `${Math.max(2, Math.sqrt(n / PLAYS) * 100)}%`, background: i === FUNNEL.length - 1 ? "#447D5D" : "#0B0C0A" }} /></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="rounded-[14px] border border-line bg-white p-5">
                <div className="text-13 font-medium">Next to the reel you copied</div>
                <div className="mt-3 flex flex-col">
                  {[["", "Yours", "@" + hero.handle], ["Plays, week 1", k(PLAYS), "1.1M"], ["Comments per 1,000", "7.6", String(hero.cpk)], ["Shares per 1,000", "16.8", String(hero.spk)], ["Length", "38s", `${hero.secs}s`]].map(([a, b, c], i) => (
                    <div key={i} className={`grid grid-cols-[1fr_90px_110px] py-1.5 text-13 ${i === 0 ? "text-12 text-muted" : "border-t border-line"}`}>
                      <span className={i ? "text-muted" : ""}>{a}</span>
                      <span className={`tnum text-right ${i ? "font-semibold" : ""}`}>{b}</span>
                      <span className="tnum truncate text-right">{c}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-[14px] border border-line bg-white p-5">
                <div className="text-13 font-medium">Creators you asked</div>
                <div className="mt-3 flex flex-col gap-3">
                  {[["ai.zygis", "Replied. Making it this week.", true], ["adilet.fndr", "Draft waiting in your Gmail", false]].map(([h, s, ok]) => {
                    const c = F.creators[h as string];
                    return (
                      <div key={h as string} className="flex items-center gap-3">
                        {c?.pic ? <img src={c.pic} alt="" className="h-9 w-9 rounded-full object-cover" /> : <span className="h-9 w-9 rounded-full bg-ground2" />}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-13 font-medium">@{h as string}</div>
                          <div className="flex items-center gap-1.5 text-12 text-muted">{ok ? <Check size={11} weight="bold" className="text-green" /> : <AppLogo k="gmail" size={11} />}{s as string}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <Link to={u("/creators")} className="mt-4 inline-flex items-center gap-1 text-13 font-medium underline decoration-line underline-offset-4">Ask another creator <ArrowRight size={12} /></Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

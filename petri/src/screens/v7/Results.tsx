import { ArrowRight } from "@phosphor-icons/react";
import { AppLogo, byH, k } from "../../components/shell";
import { Plate } from "./plate";
import { Frame } from "../v6/Make";
import { BenchBar, Crumbs } from "./ui";

const DAYS = [38_000, 96_000, 121_000, 84_000, 41_000, 22_000, 10_000];
const TOTAL = DAYS.reduce((a, b) => a + b, 0);
const FUNNEL: [string, number][] = [["Watched", TOTAL], ["Commented ONE", 3140], ["Opened the setup link", 2870], ["Signed up", 214], ["Connected an app", 131]];

export function Results() {
  const peak = Math.max(...DAYS);
  return (
    <div className="bench min-h-screen pb-16">
      <BenchBar sec="results" />
      <div className="mx-auto max-w-[1360px] px-10 pt-2">
        <Crumbs items={[["Results", "/v7/results"], ["Claude just got all your apps"]]} />
      </div>
      <main className="mx-auto grid max-w-[1360px] grid-cols-[700px_minmax(0,1fr)] items-start gap-12 px-10 pt-4">
        <div className="relative">
          <Plate size={700} focus={["Dg8vemVyLvN", "DerFZ3CuwUH", "De7V3pbTWX6"]} you={{ views: TOTAL, days: 7, label: `Yours · ${k(TOTAL)}`, art: <Frame i={0} w={120} /> }} />
        </div>
        <div className="pt-6 text-[#F7F7F2]">
          <div className="label text-[#F7F7F2]/45">7 days after you posted</div>
          <h1 className="mt-3 text-[48px] font-semibold leading-[52px] tracking-[-0.04em]">Your reel joined the plate.</h1>
          <p className="mt-3 text-[16px] leading-[25px] text-[#F7F7F2]/65">
            “Claude just got all your apps” is the green circle, in the quarter that was almost empty. It peaked on day 3. Sign-ups come from the setup link only, so every one of them came from this reel.
          </p>

          <div className="mt-7 flex items-end gap-2" style={{ height: 120 }}>
            {DAYS.map((d, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="tnum font-mono text-[11px] text-[#F7F7F2]/60">{k(d)}</span>
                <div className="w-full rounded-t-[6px]" style={{ height: (d / peak) * 80, background: i === 2 ? "#447D5D" : "rgba(247,247,242,.22)" }} />
                <span className="font-mono text-[11px] text-[#F7F7F2]/40">Day {i + 1}</span>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col">
            {FUNNEL.map(([l, n], i) => (
              <div key={l} className="relative flex items-center border-t border-[#F7F7F2]/10 py-3">
                <div className="absolute inset-y-1.5 left-0 rounded-[8px]" style={{ width: `${Math.max(1.5, Math.sqrt(n / TOTAL) * 100)}%`, background: i === 4 ? "rgba(68,125,93,.45)" : "rgba(247,247,242,.07)" }} />
                <span className="relative pl-3 text-[15px]">{l}</span>
                <span className="tnum relative ml-auto text-[20px] font-semibold tracking-[-0.02em]">{n.toLocaleString("en-US")}</span>
                <span className="tnum relative w-[150px] text-right text-12 text-[#F7F7F2]/45">{i ? `${((n / FUNNEL[i - 1][1]) * 100).toFixed(n / FUNNEL[i - 1][1] < 0.1 ? 1 : 0)}% of ${["", "viewers", "commenters", "link opens", "sign-ups"][i]}` : "views"}</span>
              </div>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3">
            <div className="rounded-[18px] p-4 ring-1 ring-[#F7F7F2]/15">
              <div className="label text-[#F7F7F2]/45">From creators</div>
              {[["ai.zygis", "Zygis", "Replied. Making it this week."], ["adilet.fndr", "Adilet", "Draft waiting in your Gmail"]].map(([h, nm, st]) => (
                <div key={h} className="mt-3 flex items-center gap-3">
                  <img src={byH(h)[0]?.poster} alt="" className="h-9 w-9 rounded-full object-cover" />
                  <div className="min-w-0">
                    <div className="text-[14px]">{nm}</div>
                    <div className="text-12 text-[#F7F7F2]/55">{st}</div>
                  </div>
                  <AppLogo k="gmail" size={14} className="ml-auto" />
                </div>
              ))}
            </div>
            <div className="flex flex-col rounded-[18px] bg-[#F7F7F2] p-4 text-[#0B0C0A]">
              <div className="label text-[#8F8B80]">Grow the next one</div>
              <div className="mt-2 text-[15px] font-medium leading-[21px]">Zygis’s “Claude just killed Instagram” got 430× his usual. Make version 2 in his format.</div>
              <div className="flex-1" />
              <button type="button" className="mt-3 flex h-10 items-center justify-center gap-2 rounded-[10px] bg-[#447D5D] text-[14px] font-medium text-white">Make version 2 <ArrowRight size={14} weight="bold" /></button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

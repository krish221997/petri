import { ArrowRight, Check, FileCode, FileText, Monitor, UploadSimple, Waveform } from "@phosphor-icons/react";
import { AppLogo, HERO, V, k } from "../../components/shell";
import { Frame, OURS, ROWS as SCRIPT, SHOTS, THEIRS } from "../v6/Make";
import { BEATS } from "./Scope";
import { BenchBar, Crumbs, Tape } from "./ui";

const COL = 248;
const FROM = ["From your home page: “Your agents. Your apps. Your connection.”", "From /products/connect: 600+ apps", "From your docs quick start and access levels", "From /use-cases/usage-to-outreach", "His ask, with your word"];
const GAP = 16;
const W = COL * 5 + GAP * 4;

/** Their 62 seconds on top, your 38 below, at the same scale. Each beat is tied to its twin. */
function Splice() {
  const px = (W - 2) / 62;
  const H = 210;
  const yT = 36, yB = 150, bh = 22;
  return (
    <svg width={W} height={H} className="block overflow-visible">
      <text x={0} y={yT - 12} fontFamily="DM Mono" fontSize="11" letterSpacing=".05em" fill="rgba(247,247,242,.5)">PEDRAM · 62 SECONDS · 2.75M VIEWS</text>
      <text x={38 * px + 14} y={yB + 15} fontFamily="DM Mono" fontSize="11" letterSpacing=".05em" fill="#F7F7F2">YOURS · 38 SECONDS</text>
      {THEIRS.map(([a, b], i) => {
        const [c, d] = OURS[i];
        const col = i * (COL + GAP);
        const x0 = a * px, x1 = b * px, x2 = c * px, x3 = d * px;
        // ribbon from their beat, down to your beat, then on to the column below
        return (
          <g key={i}>
            <path d={`M ${x0} ${yT + bh} C ${x0} ${yT + 70}, ${x2} ${yB - 50}, ${x2} ${yB} L ${x3} ${yB} C ${x3} ${yB - 50}, ${x1} ${yT + 70}, ${x1} ${yT + bh} Z`} fill={BEATS[i].tone} opacity={0.18} />
            <rect x={x0 + 1} y={yT} width={Math.max(4, x1 - x0 - 2)} height={bh} rx={6} fill={BEATS[i].tone} opacity={0.55} />
            <rect x={x2 + 1} y={yB} width={Math.max(4, x3 - x2 - 2)} height={bh} rx={6} fill={BEATS[i].tone} />
            <path d={`M ${(x2 + x3) / 2} ${yB + bh} C ${(x2 + x3) / 2} ${H - 4}, ${col + COL / 2} ${H - 30}, ${col + COL / 2} ${H}`} fill="none" stroke={BEATS[i].tone} strokeWidth={1.5} strokeDasharray="3 4" opacity={0.8} />
          </g>
        );
      })}
    </svg>
  );
}

export function Make() {
  const v = V(HERO);
  const credits = SHOTS.reduce((a, s) => a + (s.credits ?? 0), 0);
  return (
    <div className="bench min-h-screen pb-16">
      <BenchBar sec="make" />
      <div className="mx-auto max-w-[1360px] px-10 pt-2">
        <Crumbs items={[["Make yours", "/v7/make"], ["Claude just got all your apps"]]} />
        <div className="mt-6 flex items-end justify-between gap-10">
          <div>
            <div className="flex items-center gap-2 text-[13px] text-[#F7F7F2]/55">
              <img src={v.poster} alt="" className="h-6 w-6 rounded-full object-cover" /> <span>{`From “Claude just killed YouTube” by @pedrambuilds, ${k(v.views)} views`}</span>
            </div>
            <h1 className="mt-3 text-[48px] font-semibold leading-[52px] tracking-[-0.04em] text-[#F7F7F2]">Claude just got all your apps.</h1>
            <p className="mt-3 max-w-[620px] text-[16px] leading-[25px] text-[#F7F7F2]/65">Your version keeps his five beats and swaps in your product. Every line comes from his reel or your site, and every shot has the exact prompt to make it.</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" className="h-11 rounded-[12px] px-4 text-[14px] text-[#F7F7F2] ring-1 ring-[#F7F7F2]/20">Write another version</button>
          </div>
        </div>
      </div>

      <main className="mx-auto mt-8 max-w-[1360px] px-10">
        <Splice />

        {/* one column per beat: the line, the frame, the prompt */}
        <div className="grid gap-x-4" style={{ gridTemplateColumns: `repeat(5, ${COL}px)` }}>
          {SHOTS.map((s, i) => (
            <div key={"h" + i} className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="rounded-full px-2.5 py-[3px] text-[12px] font-semibold" style={{ background: BEATS[i].tone, color: BEATS[i].ink }}>{BEATS[i].name}</span>
                <span className="tnum font-mono text-[12px] text-[#F7F7F2]/50">{s.time.replace(" to ", "–")}</span>
              </div>
              <div className="mt-3 text-[13px] leading-[19px] text-[#F7F7F2]/45">He says: “{SCRIPT[i].theirs.length > 90 ? SCRIPT[i].theirs.slice(0, 88).replace(/\s\S*$/, "") + "…" : SCRIPT[i].theirs}”</div>
              <div className="mt-2 text-[16px] font-medium leading-[23px] text-[#F7F7F2]">“{SCRIPT[i].ours}”</div>
              <div className="mt-2 text-12 text-[#F7F7F2]/45">{FROM[i]}</div>
            </div>
          ))}
          {SHOTS.map((s, i) => (
            <div key={"b" + i} className="mt-6 flex flex-col">
              <div className="flex items-end gap-3">
                <Frame i={i} w={118} />
                <div className="pb-1">
                  {s.by === "higgsfield" ? (
                    <div className="flex items-center gap-1.5 text-[13px] text-[#F7F7F2]"><AppLogo k="higgsfield" size={15} /> Higgsfield</div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-[13px] text-[#F7F7F2]"><Monitor size={15} /> You record</div>
                  )}
                  <div className="mt-1 text-12 leading-4 text-[#F7F7F2]/50">{s.settings.split(" · ").slice(0, 2).join(" · ")}</div>
                  {s.credits && <div className="tnum mt-1 text-12 font-medium text-[#F7F7F2]">{s.credits} credits</div>}
                </div>
              </div>
              <div className="mt-3 flex-1 rounded-[14px] bg-[#F7F7F2] p-3.5 text-[#0B0C0A]">
                <div className="label text-[10px] text-[#8F8B80]">{s.by === "higgsfield" ? "Prompt" : "What to record"}</div>
                <div className="mt-1.5 font-mono text-[12px] leading-[18px]">{s.prompt.join(" ")}</div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {s.marks.map((m) => (
                    <span key={m} className="rounded-[6px] bg-[#EEECE5] px-1.5 py-[2px] text-[11px] leading-[15px] text-[#57564F]">{m}</span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 grid grid-cols-[1.25fr_1fr_0.9fr] gap-4">
          <div className="rounded-[20px] bg-[#F7F7F2] p-5 text-[#0B0C0A]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[15px] font-semibold"><Waveform size={17} /> The voice</div>
              <span className="flex items-center gap-1.5 text-12 text-[#57564F]"><AppLogo k="elevenlabs" size={14} /> ElevenLabs</span>
            </div>
            <div className="mt-3 rounded-[12px] bg-white p-3.5 font-mono text-[12px] leading-[19px] ring-1 ring-[#E6E4DE]">
              <span className="text-[#447D5D]">[excited]</span> Claude just got all your apps. <span className="text-[#447D5D]">[pause]</span> You can now connect Claude to Gmail, Slack, Stripe and 600 more, and it works in all of them. <span className="text-[#447D5D]">[faster]</span> Here’s the setup in 30 seconds…
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[13px]">
              {[["Model", "Eleven v3, reads the tags"], ["Voice", "Maya, your cloned voice"], ["Stability", "0.40, livelier"], ["Speed", "1.1, about 2.9 words a second"], ["Length", "111 words, about 38s"], ["Pace from", "Pedram, 0:00 to 0:33"]].map(([a, b]) => (
                <div key={a} className="flex justify-between gap-3 border-b border-[#EEECE5] py-1"><span className="text-[#57564F]">{a}</span><span className="text-right">{b}</span></div>
              ))}
            </div>
          </div>

          <div className="rounded-[20px] p-5 ring-1 ring-[#F7F7F2]/15">
            <div className="flex items-center justify-between">
              <div className="text-[15px] font-semibold text-[#F7F7F2]">Your brand kit</div>
              <span className="text-12 text-[#F7F7F2]/45">Optional</span>
            </div>
            <div className="mt-3 flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#F7F7F2]/25 px-4 py-5 text-center">
              <UploadSimple size={20} className="text-[#F7F7F2]/70" />
              <div className="mt-2 text-[14px] text-[#F7F7F2]">Drop DESIGN.md, a design skill, CSS or a Tailwind config</div>
              <div className="mt-1 text-12 text-[#F7F7F2]/45">Petri uses your colours, fonts and words in every prompt and caption</div>
            </div>
            <div className="mt-3 flex flex-col gap-1.5">
              {[[<FileText size={14} />, "DESIGN.md", "voice and rules"], [<FileCode size={14} />, "globals.css", "300 tokens"], [<FileCode size={14} />, "tailwind.config.ts", "radii, fonts"]].map(([ic, f, d]) => (
                <div key={f as string} className="flex items-center gap-2 rounded-[10px] bg-[#F7F7F2]/[.06] px-3 py-2 text-[13px] text-[#F7F7F2]">
                  {ic}<span>{f}</span><span className="text-[#F7F7F2]/45">{d}</span><Check size={13} weight="bold" className="ml-auto text-[#8FC2A5]" />
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2">
              {["#0B0C0A", "#F7F7F2", "#447D5D", "#57564F", "#E6E4DE"].map((c) => <span key={c} className="h-6 w-6 rounded-full ring-1 ring-[#F7F7F2]/25" style={{ background: c }} />)}
              <span className="ml-1 text-12 text-[#F7F7F2]/55">Inter · DM Mono</span>
            </div>
          </div>

          <div className="flex flex-col rounded-[20px] bg-[#F7F7F2] p-5 text-[#0B0C0A]">
            <div className="text-[15px] font-semibold">Before anything is made</div>
            <div className="mt-3 flex flex-col text-[14px]">
              {[[<AppLogo k="higgsfield" size={14} />, "3 shots", `${credits} credits`], [<AppLogo k="elevenlabs" size={14} />, "Voice", "575 characters"], [<Monitor size={14} />, "2 screen clips", "you"]].map(([ic, a, b]) => (
                <div key={a as string} className="flex items-center gap-2 border-b border-[#E6E4DE] py-2">{ic}<span>{a}</span><span className="tnum ml-auto font-medium">{b}</span></div>
              ))}
            </div>
            <div className="mt-2 text-12 leading-[17px] text-[#57564F]">Prices from your Higgsfield account today, spent on your plans.</div>
            <div className="flex-1" />
            <button type="button" className="mt-4 flex h-12 items-center justify-center gap-2 rounded-[12px] bg-[#447D5D] text-[15px] font-medium text-white"><span>{`Make 3 shots for ${credits} credits`}</span> <ArrowRight size={15} weight="bold" /></button>
            <div className="mt-2 text-center text-12 text-[#57564F]">Labelled “made with AI” when you post</div>
          </div>
        </div>
      </main>
    </div>
  );
}

export { Tape };

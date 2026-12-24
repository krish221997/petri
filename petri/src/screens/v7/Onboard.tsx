import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, PencilSimple } from "@phosphor-icons/react";
import { AppLogo, F, HERO, V, k } from "../../components/shell";
import { LOGO } from "../../components/kit";
import { Plate } from "./plate";
import { BenchBar, Tape, param, still } from "./ui";

/* ── Reading: the whole site laid out on its own plate, one dot per page ───────────── */

const SITE: { path: string; name: string; total: number; read: number; note?: string }[] = [
  { path: "/", name: "Home", total: 1, read: 1 },
  { path: "/products", name: "Products", total: 7, read: 7 },
  { path: "/use-cases", name: "Use cases", total: 33, read: 33 },
  { path: "/connect", name: "Connect guides", total: 40, read: 12 },
  { path: "/blog", name: "Blog", total: 148, read: 20, note: "newest 20" },
  { path: "/docs", name: "Docs", total: 224, read: 8, note: "a sample" },
  { path: "/mcp", name: "MCP pages", total: 23, read: 3 },
  { path: "/pricing", name: "Pricing", total: 1, read: 1 },
  { path: "/about", name: "About", total: 2, read: 2 },
  { path: "/knowledge", name: "Action docs", total: 1185, read: 0, note: "skipped: about other apps" },
  { path: "/legal", name: "Legal and other", total: 42, read: 0, note: "skipped" },
];
const TOTAL = SITE.reduce((a, s) => a + s.total, 0);
const READ = SITE.reduce((a, s) => a + s.read, 0);

function SitePlate({ size, p }: { size: number; p: number }) {
  const c = size / 2;
  const GOLD = Math.PI * (3 - Math.sqrt(5));
  const clusters = useMemo(() => {
    // big skipped section takes the far side; the rest ring the middle
    const others = SITE.filter((s) => s.path !== "/knowledge" && s.path !== "/legal");
    const out = others.map((s, i) => {
      const a = -Math.PI / 2 + (i / others.length) * Math.PI * 1.25 - Math.PI * 0.62;
      const rr = s.total > 100 ? 0.5 : s.total > 20 ? 0.44 : 0.4;
      return { s, x: c + Math.cos(a) * size * rr * 0.62, y: c + Math.sin(a) * size * rr * 0.62, spread: 3.3 };
    });
    out.push({ s: SITE.find((s) => s.path === "/knowledge")!, x: c + size * 0.12, y: c + size * 0.19, spread: 3.3 });
    out.push({ s: SITE.find((s) => s.path === "/legal")!, x: c - size * 0.2, y: c + size * 0.3, spread: 3.3 });
    return out;
  }, [size, c]);
  let seen = 0;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <div className="pointer-events-none absolute rounded-full" style={{ inset: -size * 0.12, background: "radial-gradient(closest-side, rgba(247,247,242,.18), rgba(247,247,242,.05) 70%, rgba(247,247,242,0))" }} />
      <div className="absolute inset-0 rounded-full" style={{ background: "linear-gradient(140deg, rgba(255,255,255,.55), rgba(255,255,255,.1) 40%, rgba(255,255,255,.28) 75%, rgba(255,255,255,.08))", boxShadow: "0 40px 120px -20px rgba(0,0,0,.8), inset 0 0 0 1px rgba(255,255,255,.35)" }} />
      <div className="absolute overflow-hidden rounded-full" style={{ inset: 14, background: "radial-gradient(circle at 42% 38%, #FFFFFD 0%, #FAF9F3 50%, #F1EEE4 86%, #E6E1D3 100%)", boxShadow: "inset 0 0 0 1px rgba(11,12,10,.1), inset 0 18px 40px rgba(11,12,10,.1)" }}>
      </div>
      <svg className="absolute inset-0" width={size} height={size}>
        {clusters.map(({ s, x, y, spread }) =>
          Array.from({ length: s.total }).map((_, i) => {
            const r = spread * Math.sqrt(i + 0.5);
            const th = i * GOLD;
            const isRead = i < s.read;
            const lit = isRead && (seen++ / READ) < p;
            return <circle key={s.path + i} cx={x + r * Math.cos(th)} cy={y + r * Math.sin(th)} r={s.read === 0 ? 1.3 : 2.1} fill={lit ? "#0B0C0A" : s.read === 0 ? "#DCD7CA" : "#BDB6A5"} />;
          }),
        )}
      </svg>
      {clusters.map(({ s, x, y }) => {
        const r = 3.3 * Math.sqrt(s.total) + 8;
        const right = x > c;
        return (
          <div key={s.path} className="absolute z-10" style={{ left: right ? x + Math.min(r, 70) - 6 : undefined, right: right ? undefined : size - x + Math.min(r, 70) - 6, top: y - 14 }}>
            <Tape rotate={right ? 3 : -3}>
              {s.path} <span className="text-[#57564F]">{s.read ? `${s.read} of ${s.total}` : `${s.total} skipped`}</span>
            </Tape>
          </div>
        );
      })}
      <div className="pointer-events-none absolute inset-0 rounded-full" style={{ background: "radial-gradient(ellipse 60% 34% at 30% 16%, rgba(255,255,255,.34), rgba(255,255,255,0) 70%)", mixBlendMode: "screen" }} />
    </div>
  );
}

export function Reading() {
  const nav = useNavigate();
  const site = param("site") || "withone.ai";
  const [p, setP] = useState(still() ? 0.78 : 0);
  useEffect(() => {
    if (still()) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const x = Math.min(1, (now - t0) / 9000);
      setP(x);
      if (x < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const done = p >= 1;
  const read = Math.round(READ * p);
  const learned: [string, string][] = [
    ["What you sell", "One place for AI agents to use 600+ apps: one CLI, an MCP server and an SDK, with sign-in, access and logs handled."],
    ["Who buys it", "Developers building agents in Claude Code, Cursor and Codex."],
    ["How you talk", "Short and plain. “Your agents. Your apps. Your connection.”"],
    ["Who else is here", "Composio, Pipedream, Arcade, Zapier"],
  ];
  return (
    <div className="bench min-h-screen">
      <BenchBar steps={0} />
      <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)_460px] items-center gap-12 px-10 pb-10 pt-2">
        <div className="relative flex justify-center">
          <SitePlate size={720} p={p} />
          <div className="absolute left-2 top-4">
            <Tape rotate={-4} style={{ fontSize: 12, padding: "6px 10px" }}>{site} · plate 1</Tape>
          </div>
        </div>
        <div>
          <div className="label text-[#F7F7F2]/50">Step 1 of 3</div>
          <h1 className="mt-3 text-[40px] font-semibold leading-[44px] tracking-[-0.035em] text-[#F7F7F2]">Reading all of {site}</h1>
          <p className="mt-4 text-[16px] leading-[25px] text-[#F7F7F2]/65">
            Every dot is a page on your site. Petri maps all of them, then reads the ones that say what you sell, who buys it and how you sound. The dark dots are read.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-[14px] bg-[#F7F7F2]/10">
            {[
              [TOTAL.toLocaleString("en-US"), "pages found"],
              [`${read}`, `read of ${READ}`],
              [done ? "38s" : `${Math.round(38 * p)}s`, "so far"],
            ].map(([a, b]) => (
              <div key={b} className="bg-[#0B0C0A]/60 px-4 py-3">
                <div className="tnum text-[22px] font-semibold tracking-[-0.02em] text-[#F7F7F2]">{a}</div>
                <div className="text-12 text-[#F7F7F2]/50">{b}</div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2 text-12 text-[#F7F7F2]/45">
            <img src={LOGO.firecrawl} alt="" className="h-3.5 w-3.5" /> Pages found with Firecrawl
          </div>

          <div className="mt-6 rounded-[20px] bg-[#F7F7F2] p-5 text-[#0B0C0A]">
            <div className="label text-[#8F8B80]">What Petri learned</div>
            <div className="mt-3 flex flex-col gap-3.5">
              {learned.map(([l, t], i) => {
                const show = p > 0.18 + i * 0.18;
                return (
                  <div key={l} className="flex gap-3 transition-opacity duration-500" style={{ opacity: show ? 1 : 0.18 }}>
                    <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${show ? "bg-[#0B0C0A] text-[#F7F7F2]" : "ring-1 ring-[#D6D3CA]"}`}>{show && <Check size={10} weight="bold" />}</span>
                    <div>
                      <div className="text-12 text-[#57564F]">{l}</div>
                      <div className="text-[15px] leading-[22px]">{t}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-5 flex gap-2">
            <button type="button" onClick={() => nav("/v7/first-look")} className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-[12px] text-[15px] font-medium ${p > 0.7 ? "bg-[#447D5D] text-white" : "bg-[#F7F7F2]/10 text-[#F7F7F2]/40"}`}>
              Looks right, show my plate <ArrowRight size={15} weight="bold" />
            </button>
            <button type="button" className="flex h-12 items-center gap-2 rounded-[12px] px-4 text-[15px] text-[#F7F7F2] ring-1 ring-[#F7F7F2]/20"><PencilSimple size={15} /> Edit</button>
          </div>
        </div>
      </main>
    </div>
  );
}

/* ── First look: the same plate, lit up for your product, with a space for yours ───── */

const FIT = ["Dg8vemVyLvN", "DerFZ3CuwUH", "De7V3pbTWX6"];
export const LOGO_KEY: Record<string, string> = { "youtube-data": "youtube", "higgsfield-ai": "higgsfield", "hey-gen": "heygen", "fal-ai": "fal" };
export const ASK = ["firecrawl", "apify", "x", "youtube-data", "hunter", "gmail", "higgsfield-ai", "elevenlabs", "dub", "posthog", "apollo", "hey-gen", "fal-ai"];

export function FirstLook() {
  const nav = useNavigate();
  const v = V(HERO);
  const fam = FIT.map(V);
  const crowded = F.formats.find((f) => f.id === "list")!;
  const connect = () => {
    location.href = "http://localhost:3000/api/one/authorize";
  };
  return (
    <div className="bench min-h-screen">
      <BenchBar steps={1} />
      <main className="mx-auto grid max-w-[1400px] grid-cols-[minmax(0,1fr)_500px] items-center gap-6 px-8 pb-10">
        <div className="relative flex justify-center">
          <Plate size={800} focus={FIT} views="all" slot={{ format: "connect", label: "Yours goes here" }} />
        </div>
        <div>
          <div className="label text-[#F7F7F2]/50">Step 2 of 3 · Your plate</div>
          <h1 className="mt-3 text-[40px] font-semibold leading-[44px] tracking-[-0.035em] text-[#F7F7F2]" style={{ textWrap: "balance" as never }}>
            Everyone copies the crowded quarter. Yours is almost empty.
          </h1>
          <p className="mt-4 text-[16px] leading-[25px] text-[#F7F7F2]/65">
            {crowded.n} of the 21 breakouts are free-tool giveaways. Only 3 show Claude connected to an app, and they got {k(fam.reduce((a, x) => a + x.views, 0))} views between them. None of them sells a product like One.
          </p>

          <div className="mt-6 rounded-[20px] bg-[#F7F7F2] p-4 text-[#0B0C0A]">
            <div className="flex gap-4">
              <div className="relative h-[178px] w-[100px] shrink-0 overflow-hidden rounded-[12px] bg-[#0B0C0A]">
                {v.video ? <video src={v.video} poster={v.poster} muted autoPlay loop playsInline className="h-full w-full object-cover" /> : <img src={v.poster} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 py-0.5">
                <div className="label text-[#8F8B80]">Copy this one first</div>
                <div className="mt-1.5 text-[18px] font-semibold leading-6 tracking-[-0.01em]">“Claude just killed YouTube.”</div>
                <div className="tnum mt-1 text-[13px] text-[#57564F]">@pedrambuilds · {k(v.views)} views · {v.over}× his usual</div>
                <ul className="mt-3 flex flex-col gap-1.5 text-[14px] leading-5">
                  <li className="flex gap-2"><Check size={14} weight="bold" className="mt-[3px] shrink-0 text-[#447D5D]" />It shows Claude doing a job after one connection. That is One.</li>
                  <li className="flex gap-2"><Check size={14} weight="bold" className="mt-[3px] shrink-0 text-[#447D5D]" />Your version swaps YouTube for Gmail, Slack and Stripe at once.</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-[20px] p-4 ring-1 ring-[#F7F7F2]/15">
            <div className="text-[15px] font-medium text-[#F7F7F2]">To make yours and reach the people who made these, connect your tools once.</div>
            <div className="mt-3 flex items-center gap-2">
              <div className="flex">
                {ASK.slice(0, 9).map((a, i) => (
                  <span key={a} className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F7F2] ring-2 ring-[#0B0C0A]" style={{ marginLeft: i ? -6 : 0 }}>
                    <img src={LOGO[LOGO_KEY[a] ?? a]} alt="" className="h-[17px] w-[17px] object-contain" />
                  </span>
                ))}
              </div>
              <span className="text-[13px] text-[#F7F7F2]/60">and 4 more you can skip</span>
            </div>
            <button type="button" onClick={connect} className="mt-4 flex h-12 w-full items-center justify-center gap-2.5 rounded-[12px] bg-[#447D5D] text-[15px] font-medium text-white">
              <img src="/logos/logo-dark.svg" alt="" className="h-[18px] w-[18px]" /> Connect with One
            </button>
            <div className="mt-2.5 text-center text-12 text-[#F7F7F2]/45">You choose what each app allows. Change it or switch it off any time.</div>
          </div>
          <button type="button" onClick={() => nav("/v7/viral")} className="mt-4 w-full text-center text-[13px] text-[#F7F7F2]/55 underline decoration-[#F7F7F2]/20 underline-offset-4">Look around first</button>
        </div>
      </main>
    </div>
  );
}

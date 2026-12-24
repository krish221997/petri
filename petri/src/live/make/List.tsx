// Make yours, the list: every video that did far better than usual, each with the way to make one like it.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, Cover, Empty, Main } from "../shell";
import { APPLOGO } from "../../screens/v9/kit";
import { api, type Fit, type Space, type Video } from "../store";

const views = (x: number) => (x >= 1e6 ? `${(x / 1e6).toFixed(1).replace(/\.0$/, "")}M` : x >= 1e3 ? `${(x / 1e3).toFixed(x >= 1e5 ? 0 : 1).replace(/\.0$/, "")}K` : String(x));
const liked = (x: number) => `${(x * 100).toFixed(1).replace(/\.0$/, "")}%`;
export const times = (x: number) => `${x >= 10 ? Math.round(x).toLocaleString("en-US") : x.toFixed(1).replace(/\.0$/, "")}×`;

type Route = "ai" | "film" | "half" | "ask";
const ROUTE: Record<Route, { title: string; chip: string; text: string; blocks: string[] }> = {
  half: { title: "Half you, half AI", chip: "bg-[#F6EEE6]", text: "text-[#6B4A33]", blocks: ["#CFCBF7", "#B8E0C6"] },
  ai: { title: "Make it with AI", chip: "bg-[#EFEDFC]", text: "text-[#3F39A0]", blocks: ["#CFCBF7", "#CFCBF7"] },
  film: { title: "Film it yourself", chip: "bg-[#E9F2EC]", text: "text-[#2F6A4C]", blocks: ["#B8E0C6", "#B8E0C6"] },
  ask: { title: "Ask a creator", chip: "bg-[#E9F2EC]", text: "text-[#2F6A4C]", blocks: ["#B8E0C6", "#B8E0C6"] },
};
const FILTERS: [string, string][] = [["all", "All"], ["ai", "With AI"], ["film", "Film it"], ["half", "Half and half"]];

/** The plain reason under the route, from what Petri saw in the frames. */
function reason(fit: Fit | null): string {
  if (!fit) return "Petri hasn't looked at this one yet.";
  const sp = fit.split;
  if (fit.route === "half" && sp?.on && sp.aiHalf) {
    const me = sp.aiHalf === "top" ? "bottom" : "top";
    return `You talk in the ${me} half. AI makes the ${sp.aiHalf} half.`;
  }
  if (fit.route === "film") return fit.person === "face" ? "A real face talks to camera, so film it yourself." : "It needs real footage of you.";
  if (fit.route === "ask") return "Someone who already makes this could film it.";
  const who = fit.person === "none" ? "No one on camera" : fit.person === "hands" ? "Only hands on camera" : "AI can make the footage";
  return `${who}${fit.screen ? ", with app screens" : ""}${fit.text ? " and words on screen" : ""}.`;
}

/** What looks off, from the flags Petri set: the most common one, in plain words. */
function flagLine(checks: Video[]): string {
  const by = new Map<string, number>();
  for (const v of checks) if (v.flag) by.set(v.flag, (by.get(v.flag) ?? 0) + 1);
  const [top, c] = [...by.entries()].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  const say: Record<string, string> = { "Too little history": "creators with too few past posts to know their usual", "Few likes for the views": "videos with few likes for the views", "Views, no reactions": "videos with views but no reactions" };
  if (!top) return "Look before you copy them.";
  const lead = c === checks.length ? "All" : c > checks.length / 2 ? "Mostly" : "Some";
  return `${lead} ${say[top] ?? top.toLowerCase()}. You can still make one like them.`;
}

function RouteMark({ blocks }: { blocks: string[] }) {
  return (
    <span className="flex h-[30px] w-5 shrink-0 flex-col gap-[2px] rounded-[5px] bg-ink p-[2px]">
      <span className="flex-1 rounded-[2px]" style={{ background: blocks[0] }} />
      <span className="flex-1 rounded-[2px]" style={{ background: blocks[1] }} />
    </span>
  );
}

function Card({ v, fit, pic }: { v: Video; fit: Fit | null; pic: string | null }) {
  const route = (fit?.route ?? "ai") as Route;
  const r = ROUTE[route] ?? ROUTE.ai;
  return (
    <div className="flex w-full gap-[18px] rounded-[22px] border border-line bg-card p-3.5 shadow-[0_1px_2px_#0B0C0A0A]">
      <div className="relative h-[266px] w-[150px] shrink-0 overflow-hidden rounded-[14px] bg-ground2">
        <Cover v={v} className="h-full w-full" />
        <span className="absolute left-2 top-2 rounded-full bg-[#B8E0C6] px-2 py-0.5 text-[12px] font-bold text-ink">{times(v.over)}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col py-1">
        <div className="flex items-center gap-2">
          {pic ? <Avatar src={pic} size={22} /> : <span className="h-[22px] w-[22px] rounded-full bg-ground2" />}
          <span className="truncate text-[13px] font-semibold">{v.name}</span>
          {APPLOGO[v.platform] && <img src={APPLOGO[v.platform]} alt="" className="h-3 w-3 shrink-0" />}
        </div>
        <div className="mt-2.5 line-clamp-2 text-[17px] font-semibold leading-[23px] tracking-[-0.01em]">{v.title || v.caption.split("\n")[0]}</div>
        <div className="mt-2 flex gap-3.5 text-[13px] text-muted">
          <span><b className="font-semibold text-ink">{views(v.views)}</b> views</span>
          {v.lr !== null && <span><b className="font-semibold text-ink">{liked(v.lr)}</b> liked</span>}
        </div>
        <div className={`mt-auto flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 ${r.chip}`}>
          <RouteMark blocks={r.blocks} />
          <div className="min-w-0">
            <div className={`text-[14px] font-semibold ${r.text}`}>{r.title}</div>
            <div className={`text-[12px] leading-snug ${r.text} opacity-90`}>{reason(fit)}</div>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <Link to={`/make?id=${encodeURIComponent(v.id)}`} className="flex h-[38px] flex-1 items-center justify-center rounded-[10px] bg-ink text-[14px] font-medium text-white">Make this</Link>
          <a href={v.url} target="_blank" rel="noreferrer" className="flex h-[38px] items-center rounded-[10px] border border-strong bg-card px-3.5 text-[14px] font-medium">Watch</a>
        </div>
      </div>
    </div>
  );
}

export default function MakeList({ d }: { d: Space }) {
  const [fits, setFits] = useState<Record<string, Fit>>({});
  const [f, setF] = useState("all");
  useEffect(() => { api<Record<string, Fit>>(`/api/make/fits?host=${encodeURIComponent(d.host)}`).then(setFits).catch(() => setFits({})); }, [d.host]);
  const vs = d.videos.filter((v) => v.status === "breakout").sort((a, b) => b.over - a.over);
  const checks = d.videos.filter((v) => v.status === "check");
  const fitOf = (v: Video) => fits[v.id] ?? v.fit ?? null;
  const routeOf = (v: Video) => fitOf(v)?.route ?? "ai";
  const count = (id: string) => (id === "all" ? vs.length : vs.filter((v) => routeOf(v) === id).length);
  const shown = f === "all" ? vs : vs.filter((v) => routeOf(v) === f);
  if (!vs.length) return <Main><Empty title="Nothing to make yet" sub="When your search finds videos that did far better than usual, they show here with the way to make one like each." /></Main>;
  return (
    <main className="mx-auto w-full max-w-[1184px] px-6 pb-20 pt-9 lg:px-14">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="text-[13px] font-medium text-greenink">{vs.length} video{vs.length === 1 ? "" : "s"} that worked in your niche</div>
          <h1 className="mt-1.5 text-[34px] font-bold leading-[1.1] tracking-[-0.03em]">Make yours</h1>
          <p className="mt-2 max-w-[620px] text-[15px] leading-relaxed text-muted">Each one comes with Petri's best way to make yours. Pick one and Petri plans it around your app.</p>
        </div>
        <div className="flex rounded-[12px] border border-line bg-card p-[3px]">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => setF(id)} className={`flex h-8 items-center gap-1.5 rounded-[9px] px-3 text-[13px] ${f === id ? "bg-ink font-semibold text-white" : "text-muted hover:text-ink"}`}>
              {label}<span className={`tnum text-[12px] ${f === id ? "text-white/60" : "text-faint"}`}>{count(id)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mt-7 grid grid-cols-1 gap-5 xl:grid-cols-2">
        {shown.map((v) => <Card key={v.id} v={v} fit={fitOf(v)} pic={d.creators[v.key]?.pic ?? null} />)}
        {!shown.length && <div className="col-span-full rounded-[22px] border border-dashed border-strong p-10 text-center text-[14px] text-muted">None of these fit that way yet.</div>}
      </div>
      {checks.length > 0 && (
        <div className="mt-6 flex items-center gap-4 rounded-[18px] border border-[#E8D5C4] bg-[#F6EEE6] px-5 py-4">
          <div className="flex shrink-0 pl-2.5">
            {checks.slice(0, 4).map((v) => <Cover key={v.id} v={v} className="-ml-2.5 h-[52px] w-[34px] rounded-[6px] border-2 border-[#F6EEE6]" />)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-semibold">{checks.length} more did far better than usual, but something looks off</div>
            <div className="text-[13px] text-[#6B4A33]">{flagLine(checks)}</div>
          </div>
          <Link to="/creators?status=check" className="flex h-[38px] shrink-0 items-center rounded-[10px] border border-[#E8D5C4] bg-white px-4 text-[14px] font-medium">See all {checks.length}</Link>
        </div>
      )}
    </main>
  );
}

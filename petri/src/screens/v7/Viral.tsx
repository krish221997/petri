import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CaretDown, Circle, SquaresFour } from "@phosphor-icons/react";
import { AppLogo, F, FORMAT_NAME, k, type FVideo } from "../../components/shell";
import { PLACED, Plate, QUARTERS } from "./plate";
import { Specimen } from "./Landing";
import { BenchBar, Crumbs, param } from "./ui";

/** A quarter of a dish, filled in for the kind it stands for. */
function QuarterIcon({ id, on }: { id: string | null; on: boolean }) {
  const q = QUARTERS.findIndex((x) => x.id === id);
  const d = ["M12 12 L2 12 A10 10 0 0 1 12 2 Z", "M12 12 L12 2 A10 10 0 0 1 22 12 Z", "M12 12 L22 12 A10 10 0 0 1 12 22 Z", "M12 12 L12 22 A10 10 0 0 1 2 12 Z"];
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" className="shrink-0">
      <circle cx="12" cy="12" r="10" fill="none" stroke={on ? "#F7F7F2" : "rgba(247,247,242,.35)"} strokeWidth="1.3" />
      <line x1="2" y1="12" x2="22" y2="12" stroke="rgba(247,247,242,.35)" strokeWidth="1" />
      <line x1="12" y1="2" x2="12" y2="22" stroke="rgba(247,247,242,.35)" strokeWidth="1" />
      {q >= 0 ? <path d={d[q]} fill={on ? "#F7F7F2" : "rgba(247,247,242,.35)"} /> : <circle cx="12" cy="12" r="10" fill={on ? "rgba(247,247,242,.9)" : "rgba(247,247,242,.18)"} />}
    </svg>
  );
}

function Kinds({ kind, setKind }: { kind: string | null; setKind: (k: string | null) => void }) {
  const rows: [string | null, string, number, number][] = [[null, "Everything", F.videos.length, F.videos.reduce((a, v) => a + v.views, 0)], ...F.formats.map((f) => [f.id, FORMAT_NAME[f.id], f.n, f.views] as [string, string, number, number])];
  return (
    <div className="flex flex-col gap-1">
      <div className="label mb-2 px-3 text-[#F7F7F2]/45">Kinds of video</div>
      {rows.map(([id, name, nn, views]) => (
        <button key={name} type="button" onClick={() => setKind(id)} className={`flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-left ${kind === id ? "bg-[#F7F7F2]/10" : ""}`}>
          <QuarterIcon id={id} on={kind === id} />
          <span className="min-w-0 flex-1">
            <span className={`block text-[14px] leading-5 ${kind === id ? "font-medium text-[#F7F7F2]" : "text-[#F7F7F2]/75"}`}>{name}</span>
            <span className="tnum block text-12 text-[#F7F7F2]/45">{nn} reels · {k(views)} views</span>
          </span>
        </button>
      ))}
      <div className="mt-5 rounded-[14px] p-3.5 text-[13px] leading-5 text-[#F7F7F2]/60 ring-1 ring-[#F7F7F2]/10">
        A breakout got at least 5× its creator’s usual views, in the last 90 days. Checked today at 06:00.
        <button type="button" className="mt-2 block text-[#F7F7F2] underline decoration-[#F7F7F2]/25 underline-offset-4">How Petri picks</button>
      </div>
    </div>
  );
}

function Toolbar({ view }: { view: "plate" | "list" }) {
  const nav = useNavigate();
  return (
    <div className="mx-auto flex max-w-[1400px] items-center justify-between px-8 pt-1">
      <Crumbs items={[["What's viral", "/v7/viral"], [view === "plate" ? "The plate" : "List"]]} />
      <div className="flex items-center gap-2">
        <span className="flex h-9 items-center gap-2 rounded-[10px] px-3 text-[13px] text-[#F7F7F2] ring-1 ring-[#F7F7F2]/15">AI agents <CaretDown size={12} /></span>
        <span className="flex h-9 items-center gap-2 rounded-[10px] px-3 text-[13px] text-[#F7F7F2] ring-1 ring-[#F7F7F2]/15">Last 90 days <CaretDown size={12} /></span>
        <div className="flex rounded-[10px] p-0.5 ring-1 ring-[#F7F7F2]/15">
          <button type="button" onClick={() => nav("/v7/viral")} className={`flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[13px] ${view === "plate" ? "bg-[#F7F7F2] text-[#0B0C0A]" : "text-[#F7F7F2]/70"}`}><Circle size={13} /> Plate</button>
          <button type="button" onClick={() => nav("/v7/viral/list")} className={`flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[13px] ${view === "list" ? "bg-[#F7F7F2] text-[#0B0C0A]" : "text-[#F7F7F2]/70"}`}><SquaresFour size={13} /> List</button>
        </div>
      </div>
    </div>
  );
}

export function PlateHome() {
  const nav = useNavigate();
  const [kind, setKind] = useState<string | null>(param("kind"));
  const [open, setOpen] = useState<string | null>(param("open"));
  const focus = kind ? F.videos.filter((v) => v.format === kind).map((v) => v.id) : undefined;
  const rising = [...F.videos].filter((v) => v.days < 14).sort((a, b) => b.perDay - a.perDay);
  const ov = open ? F.videos.find((v) => v.id === open) : null;
  const [done, setDone] = useState<"ok" | "err" | null>(param("one_connect") ? "ok" : param("one_connect_error") || param("one_error") ? "err" : null);
  return (
    <div className="bench relative min-h-screen">
      <BenchBar sec="viral" />
      {done && (
        <div className="fixed bottom-6 left-1/2 z-[400] flex -translate-x-1/2 items-center gap-3 rounded-full bg-[#F7F7F2] py-2.5 pl-3 pr-4 text-[14px] text-[#0B0C0A]" style={{ boxShadow: "0 20px 50px -12px rgba(0,0,0,.7)" }}>
          {done === "ok" ? (
            <><span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#447D5D] text-[12px] text-white">✓</span>Your tools are connected. Petri can now read your site, find creators and draft emails.</>
          ) : (
            <><span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#B07A52] text-[12px] text-white">!</span>Connecting didn’t finish. Nothing was changed.<a href="http://localhost:3000/api/one/authorize" className="font-medium underline underline-offset-4">Try again</a></>
          )}
          <button type="button" onClick={() => setDone(null)} className="ml-1 text-[#8F8B80]">Close</button>
        </div>
      )}
      <Toolbar view="plate" />
      <main className="mx-auto grid max-w-[1400px] grid-cols-[260px_minmax(0,1fr)_300px] gap-6 px-8 pb-8 pt-4">
        <Kinds kind={kind} setKind={setKind} />
        <div className="relative flex justify-center">
          <Plate size={760} focus={focus} hover={open} onPick={(p) => setOpen(p.v.id)} />
          {ov && (
            <div className="absolute left-1/2 top-1/2 z-[200] -translate-x-1/2 -translate-y-1/2">
              <Specimen v={ov} onOpen={() => nav(`/v7/video?id=${ov.id}`)} style={{ width: 476 }} />
            </div>
          )}
        </div>
        <div>
          <div className="label mb-3 text-[#F7F7F2]/45">Still growing</div>
          <div className="flex flex-col gap-2">
            {rising.map((v) => (
              <button key={v.id} type="button" onClick={() => setOpen(v.id)} className="flex items-center gap-3 rounded-[14px] p-2 text-left ring-1 ring-[#F7F7F2]/10">
                <span className="relative">
                  <img src={v.poster} alt="" className="h-[60px] w-[60px] rounded-full object-cover" />
                  <span className="petri-pulse absolute inset-[-3px] rounded-full border border-[#F7F7F2]/50" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] text-[#F7F7F2]">{v.hook.replace(/[“”"]/g, "")}</span>
                  <span className="tnum block text-12 text-[#F7F7F2]/55">@{v.handle}</span>
                  <span className="tnum block text-12 text-[#F7F7F2]">{k(v.perDay)} a day · {Math.max(1, Math.round(v.days))}d old</span>
                </span>
              </button>
            ))}
          </div>
          <div className="mt-6 text-[13px] leading-5 text-[#F7F7F2]/50">These went up in the last two weeks and are still adding views every day. The rings on the plate pulse for them.</div>
        </div>
      </main>
    </div>
  );
}

function Card({ v, onOpen }: { v: FVideo; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="group text-left">
      <div className="relative overflow-hidden rounded-[14px] bg-[#1B1C19]" style={{ aspectRatio: "9 / 16" }}>
        <img src={v.poster} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
        <div className="absolute inset-x-0 bottom-0 h-1/2" style={{ background: "linear-gradient(to top, rgba(0,0,0,.75), rgba(0,0,0,0))" }} />
        {v.over && <span className="tnum absolute left-2 top-2 rounded-full bg-[#F7F7F2] px-1.5 py-[1px] text-12 font-semibold text-[#0B0C0A]">{v.over}×</span>}
        <span className="absolute bottom-2 left-2 flex items-center gap-1.5 text-12 font-semibold text-white"><AppLogo k={`${v.platform}W`} size={12} />{k(v.views)}</span>
        {v.days < 14 && <span className="label absolute right-2 top-2 rounded-full bg-[#0B0C0A]/70 px-1.5 py-[1px] text-[10px] text-[#F7F7F2]">growing</span>}
      </div>
      <div className="mt-2 line-clamp-2 text-[13px] leading-[18px] text-[#F7F7F2]/85">{v.hook.replace(/[“”"]/g, "")}</div>
      <div className="tnum mt-0.5 text-12 text-[#F7F7F2]/45">@{v.handle} · {Math.max(1, Math.round(v.days))}d</div>
    </button>
  );
}

export function List() {
  const nav = useNavigate();
  const [kind, setKind] = useState<string | null>(param("kind"));
  const vids = [...F.videos].filter((v) => !kind || v.format === kind).sort((a, b) => (b.over ?? 0) - (a.over ?? 0));
  return (
    <div className="bench min-h-screen">
      <BenchBar sec="viral" />
      <Toolbar view="list" />
      <main className="mx-auto grid max-w-[1400px] grid-cols-[260px_minmax(0,1fr)] gap-8 px-8 pb-12 pt-4">
        <Kinds kind={kind} setKind={setKind} />
        <div>
          <div className="mb-4 flex items-baseline justify-between">
            <div className="text-[15px] text-[#F7F7F2]">{vids.length} breakouts, most above their usual first</div>
            <div className="text-12 text-[#F7F7F2]/45">{PLACED.length} on the plate</div>
          </div>
          <div className="grid grid-cols-6 gap-x-4 gap-y-6">
            {vids.map((v) => <Card key={v.id} v={v} onOpen={() => nav(`/v7/viral?open=${v.id}`)} />)}
          </div>
        </div>
      </main>
    </div>
  );
}

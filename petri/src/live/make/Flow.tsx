// One video's make, as six steps: their video frame by frame, the idea, the script, the voice, the storyboard, your video.
// The older clip studio and rough cut stay reachable at step=clips and step=together.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "@phosphor-icons/react";
import { api, type Fit, type Space, type Video } from "../store";
import { STEPS, secs, useMake, type ReadOf, type Route, type Step } from "./data";
import { IdeaStep } from "./Idea";
import { TheirStep } from "./Their";
import { BoardStep, VideoStep } from "./Board";
import { ScriptStep } from "./Script";
import { VoiceStep } from "./Voice";
import { Studio } from "./Studio";
import { Note, Spin, Stepper } from "./ui";

export type RoutePick = { route: string; pick: string | null; set: (r: string) => void };


export default function Flow({ v, d }: { v: Video; d: Space }) {
  const loc = useLocation();
  const nav = useNavigate();
  const p = new URLSearchParams(loc.search);
  const host = d.host;
  const mk = useMake(v.id, host);
  const { m, setM, plan, loadPlan, look } = mk;
  const [read, setRead] = useState<ReadOf | null>(null);
  const [fit, setFit] = useState<Fit | null>(v.fit ?? null);
  const q = `?host=${encodeURIComponent(host)}`;
  const loadRead = () => api<ReadOf>(`/api/make/${v.id}/read${q}`).then(setRead).catch(() => undefined);
  useEffect(() => { loadRead(); api<Record<string, Fit>>(`/api/make/fits${q}`).then((f) => setFit(f[v.id] ?? v.fit ?? null)).catch(() => undefined); }, [v.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (m?.script) loadPlan(); }, [m?.script?.at, JSON.stringify(m?.script?.beats ?? null).length, m?.voice?.file, m?.model, JSON.stringify(m?.models ?? {}), Object.keys(m?.clips ?? {}).join(), JSON.stringify(m?.refs ?? []).length, look?.readAt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!m) return <div className="mt-24 flex justify-center"><Spin size={18} /></div>;
  const fallback: Step = m.videos?.length ? "video" : m.board ? "board" : m.voice ? "voice" : m.script ? "script" : m.idea ? "idea" : "read";
  const step = ([...STEPS.map(([s]) => s), "clips", "together"].includes(p.get("step") ?? "") ? p.get("step") : fallback) as Step;
  const to = (s: Step, extra = "") => `/make?id=${encodeURIComponent(v.id)}&step=${s}${extra}`;
  const go = (s: Step, extra = "") => nav(to(s, extra));
  const app = read?.app ?? host;
  const route = m.route ?? fit?.route ?? "ai";
  const aiSlots = plan?.slots.filter((s) => s.kind === "ai") ?? [];
  const done: Partial<Record<Step, boolean>> = {
    read: !!m.idea || !!read?.transcript, idea: !!m.idea && !!m.script, script: !!m.script, voice: !!plan?.voiceFits,
    clips: aiSlots.length > 0 && aiSlots.every((s) => s.clip?.url), together: !!m.cuts?.length, board: !!m.board, video: !!m.videos?.length,
  };
  const make = (m.make?.route ?? "graphics") as Route;
  const setMake = (r: Route) => { setM({ ...m, make: { ...(m.make ?? {}), route: r } }); api(`/api/make/${v.id}/how`, { method: "PUT", body: { route: r } }).then(() => mk.load()).catch(() => undefined); };
  const heading = (m.idea?.theirs.hook || read?.caption || v.caption).split(/(?<=[.!?])\s/)[0] || v.title;
  const made = Object.values(m.clips ?? {}).filter((c) => c.request && c.status !== "failed");
  const spent = made.length && made.every((c) => c.usd != null) ? made.reduce((a, c) => a + (c.usd ?? 0), 0) : null;
  const kicker = [`Make yours · one like ${v.name}'s`, plan ? `about ${secs(plan.secs)}` : null, step === "voice" ? (m.tries && Object.keys(m.tries).length ? null : "nothing spent on ElevenLabs yet") : spent !== null ? `spent $${spent.toFixed(2)} on fal so far` : null].filter(Boolean).join(" · ");
  const setRoute = (r: string) => api(`/api/make/${v.id}/route`, { method: "PUT", body: { route: r, split: fit?.split?.aiHalf ? { aiHalf: fit.split.aiHalf } : undefined } }).then(() => mk.load()).catch(() => undefined);
  const how: RoutePick = { route, pick: fit?.route ?? null, set: setRoute };
  const needScript = (step === "script" || step === "voice" || step === "clips" || step === "together" || step === "board" || step === "video") && !m.script;

  return (
    <main className={`mx-auto w-full px-6 pb-20 pt-9 lg:px-10 ${step === "clips" || step === "together" || step === "voice" || step === "board" || step === "video" || step === "read" ? "max-w-[1400px]" : "max-w-[1240px]"}`}>
      <Link to="/make" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink"><ArrowLeft size={13} /> All videos to make</Link>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <div className="text-[13px] font-medium text-greenink">{kicker}</div>
          <h1 className="mt-1.5 text-[34px] font-bold leading-[1.1] tracking-[-0.03em]">{heading}</h1>
        </div>
        <Stepper at={step} done={done} to={(s) => to(s)} />
      </div>
      {fit?.route === "film" && route === "film" && (step === "clips" || step === "together") && <div className="mt-4"><Note>Petri suggests filming this one yourself. The script has what to film for each beat; you can still make clips here.</Note></div>}
      {needScript ? (
        <div className="mt-6"><Note>Write the script from the idea first. <Link to={to("idea")} className="font-semibold underline">Go to the idea</Link></Note></div>
      ) : step === "read" ? (
        <TheirStep v={v} d={d} host={host} read={read} m={m} route={make} setRoute={setMake} next={() => go("idea")} />
      ) : step === "idea" ? (
        <IdeaStep v={v} d={d} m={m} setM={setM} host={host} read={read} look={look} again={p.get("again") === "1"} onWritten={() => go("script")} />
      ) : step === "script" ? (
        <ScriptStep id={v.id} m={m} setM={setM} plan={plan} look={look} app={app} again={() => go("idea", "&again=1")} next={() => go("voice")} />
      ) : step === "voice" ? (
        <VoiceStep id={v.id} m={m} setM={setM} plan={plan} next={() => go("board")} />
      ) : step === "board" ? (
        <BoardStep id={v.id} host={host} m={m} load={mk.load} look={look} route={make} next={() => go("video")} />
      ) : step === "video" ? (
        <VideoStep id={v.id} host={host} m={m} load={mk.load} back={() => go("board")} />
      ) : (
        <Studio id={v.id} m={m} setM={setM} plan={plan} loadPlan={loadPlan} look={look} step={step} route={route} app={app} go={(s) => to(s)} />
      )}
      {mk.error && <div className="mt-3"><Note tone="bad">{mk.error}</Note></div>}
    </main>
  );
}

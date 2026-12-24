// Step 3: the script, beat by beat, every line said with what is on screen while it is said.
import { useEffect, useRef, useState } from "react";
import { ArrowRight, DeviceMobile, Sparkle } from "@phosphor-icons/react";
import { api } from "../store";
import { err, linesOf, secs, type Beat, type Line, type Look, type MakeFile, type Plan } from "./data";
import { Act, Note, Panel, Pill } from "./ui";

function Grow({ value, onChange, onBlur, className }: { value: string; onChange: (v: string) => void; onBlur: () => void; className: string }) {
  const r = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const t = r.current; if (t) { t.style.height = "auto"; t.style.height = `${t.scrollHeight}px`; } }, [value]);
  return <textarea ref={r} rows={1} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} className={`w-full resize-none overflow-hidden bg-transparent outline-none ${className}`} />;
}

export function ScriptStep({ id, m, setM, plan, look, app, again, next }: { id: string; m: MakeFile; setM: (x: MakeFile) => void; plan: Plan | null; look: Look | null; app: string; again: () => void; next: () => void }) {
  const [beats, setBeats] = useState<Beat[]>(m.script?.beats ?? []);
  const [dirty, setDirty] = useState(false);
  const [e, setE] = useState<string | null>(null);
  useEffect(() => { setBeats(m.script?.beats ?? []); setDirty(false); }, [m.script?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m.script) return <div className="mt-6"><Note>Write the script from the idea first.</Note></div>;
  const all = linesOf(beats);
  const chars = all.reduce((a, l) => a + l.says.length, 0);
  const screens = look?.screens ?? [];
  const edit = (bi: number, li: number, patch: Partial<Line>) => {
    setBeats((bs) => bs.map((b, i) => {
      if (i !== bi) return b;
      const ls = (b.lines?.length ? b.lines : linesOf([b]).map(({ says, show, screen, ai }) => ({ says, show, screen, ai }))).map((l, j) => (j === li ? { ...l, ...patch } : l));
      return { ...b, lines: ls, ours: ls.map((l) => l.says).join(" ") };
    }));
    setDirty(true);
  };
  const save = async (bs = beats) => {
    if (!dirty) return;
    try { setM(await api<MakeFile>(`/api/make/${id}/script`, { method: "PUT", body: { beats: bs.map((b) => ({ lines: b.lines ?? linesOf([b]).map(({ says, show, screen, ai }) => ({ says, show, screen, ai })) })) } })); setDirty(false); } catch (x) { setE(err(x)); }
  };
  const time = (i: number) => plan?.lines?.[i]?.start;
  let n = 0;
  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-line bg-card px-6 py-4">
        <div>
          <div className="text-[20px] font-bold">{m.script.title}</div>
          <div className="mt-0.5 text-[13px] text-muted">
            {all.length} lines · <span className="font-mono">{chars.toLocaleString("en-US")}</span> characters · about <span className="font-mono">{secs(plan?.secs ?? chars / 14.7)}</span> spoken · {all.filter((l) => l.show === "screen").length} on your real screens
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Pill tone={dirty ? "plain" : "agar"}>{dirty ? "Not saved" : "Saved"}</Pill>
          <Act kind="line" onClick={again}>Write it again</Act>
          <Act onClick={() => { save(); next(); }}>Next: the voice <ArrowRight size={14} weight="bold" className="text-[#B8E0C6]" /></Act>
        </div>
      </div>
      {e && <div className="mt-3"><Note tone="bad">{e}</Note></div>}
      <div className="mt-4 space-y-4">
        {beats.map((b, bi) => {
          const ls = b.lines?.length ? b.lines : linesOf([b]);
          return (
            <Panel key={bi} className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
              <div>
                <div className="text-[16px] font-bold">{b.label}</div>
                <div className="mt-2 text-[12px] font-semibold text-faint">Theirs</div>
                <div className="mt-0.5 text-[13px] leading-[19px] text-muted">{b.theirs}</div>
                {b.shot && <><div className="mt-3 text-[12px] font-semibold text-faint">If you film it</div><div className="mt-0.5 text-[13px] leading-[19px] text-muted">{b.shot}</div></>}
              </div>
              <div className="divide-y divide-ground2">
                {ls.map((l, li) => {
                  const i = n++;
                  return (
                    <div key={li} className="flex gap-3 py-2.5 first:pt-0 last:pb-0">
                      <span className="w-10 shrink-0 pt-[3px] font-mono text-[11px] text-faint">{time(i) !== undefined ? secs(time(i)!) : i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <Grow value={l.says} onChange={(v) => edit(bi, li, { says: v })} onBlur={() => save()} className="text-[15px] leading-[22px]" />
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <button type="button" onClick={() => { edit(bi, li, { show: "ai" }); }} onBlur={() => save()} className={`flex items-center gap-1 rounded-[8px] px-2 py-0.5 text-[12px] ${l.show === "ai" ? "bg-indigobg font-medium text-[#3F39A0]" : "text-faint hover:text-ink"}`}><Sparkle size={11} />AI clip</button>
                          <button type="button" onClick={() => { edit(bi, li, { show: "screen", screen: l.screen ?? screens[0]?.name ?? null }); }} onBlur={() => save()} className={`flex items-center gap-1 rounded-[8px] px-2 py-0.5 text-[12px] ${l.show === "screen" ? "bg-[#FDFBF1] font-medium text-[#2E35A8] ring-1 ring-[#4B55E6]" : "text-faint hover:text-ink"}`}><DeviceMobile size={11} />Your screen</button>
                          {l.show === "screen" && (screens.length ? (
                            <select value={l.screen ?? ""} onChange={(x) => edit(bi, li, { screen: x.target.value })} onBlur={() => save()} className="h-6 rounded-[7px] border border-line bg-white px-1.5 text-[12px] outline-none">
                              {screens.map((s) => <option key={s.i} value={s.name}>{s.name}</option>)}
                            </select>
                          ) : <span className="text-[12px] text-amber">Add your screens in Your app's look</span>)}
                        </div>
                        {l.show === "ai" && <Grow value={l.ai} onChange={(v) => edit(bi, li, { ai: v })} onBlur={() => save()} className="mt-1 text-[12px] leading-[17px] text-muted" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          );
        })}
      </div>
      {m.script.caption && <Panel className="mt-4"><div className="text-[12px] font-semibold text-faint">Post caption</div><div className="mt-1 text-[14px] leading-5">{m.script.caption}</div></Panel>}
      <div className="mt-3 text-[12px] text-faint">Lines about {app} show your real screens as they are. AI clip lines get a prompt you can change here.</div>
    </div>
  );
}

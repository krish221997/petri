// Your app's look: Petri reads the app's own design files on this Mac, so AI clips and drawn screens
// follow its colors and rules. Real screens always go into the video as they are.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, FolderSimple } from "@phosphor-icons/react";
import { api } from "../store";
import { err, linesOf, type Look, type MakeFile } from "./data";
import { Note, Pill, Spin } from "./ui";

const ago = (iso?: string) => {
  if (!iso) return "";
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  return m < 1 ? "Read just now" : m < 60 ? `Read ${m} minute${m === 1 ? "" : "s"} ago` : m < 1440 ? `Read ${Math.round(m / 60)} hour${Math.round(m / 60) === 1 ? "" : "s"} ago` : `Read ${Math.round(m / 1440)} day${Math.round(m / 1440) === 1 ? "" : "s"} ago`;
};

export default function LookPage({ from, back, app }: { from: string | null; back?: string | null; app: string }) {
  const [look, setLook] = useState<Look | null>(null);
  const [folder, setFolder] = useState("");
  const [screens, setScreens] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [e, setE] = useState<string | null>(null);
  const [used, setUsed] = useState<string[]>([]);
  useEffect(() => {
    api<Look>("/api/look").then((l) => { setLook(l); setFolder(l.folderShown ?? ""); setScreens(l.screensShown ?? ""); }).catch(() => setLook({}));
    if (from) api<MakeFile>(`/api/make/${from}`).then((m) => setUsed(linesOf(m.script?.beats).filter((l) => l.show === "screen" && l.screen).map((l) => l.screen!))).catch(() => undefined);
  }, [from]);
  const read = async () => {
    setE(null); setBusy("read");
    try { const l = await api<Look>("/api/look", { method: "POST", body: { folder, screens: screens || undefined } }); setLook(l); setScreens(l.screensShown ?? screens); } catch (x) { setE(err(x)); } finally { setBusy(null); }
  };
  const readScreens = async () => {
    setE(null); setBusy("screens");
    try { setLook(await api<Look>("/api/look/screens", { method: "POST", body: { screens } })); } catch (x) { setE(err(x)); } finally { setBusy(null); }
  };
  const has = !!look?.palette?.length;
  return (
    <main className="mx-auto w-full max-w-[1184px] px-6 pb-20 pt-9 lg:px-14">
      {from && <Link to={`/make?id=${encodeURIComponent(from)}&step=${back === "idea" ? "idea" : "clips"}`} className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink"><ArrowLeft size={13} /> {back === "idea" ? "Back to the idea" : "Back to the studio"}</Link>}
      <div className="text-[13px] font-medium text-greenink">Make yours · used in every video you make</div>
      <h1 className="mt-1.5 text-[34px] font-bold leading-[1.1] tracking-[-0.03em]">Your app's look</h1>
      <p className="mt-2 max-w-[680px] text-[15px] leading-relaxed text-muted">So AI clips and drawn screens look like {app}, not like a stock app. Your real screens always go in as they are.</p>

      <div className="mt-7 space-y-4 rounded-[20px] border border-line bg-card p-6">
        <div className="flex items-center gap-3"><span className="text-[18px] font-bold">Your app's folder or design files</span>{look?.readAt && <Pill>{ago(look.readAt)}</Pill>}</div>
        <div className="flex gap-2">
          <label className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-[12px] border-[1.5px] border-ink px-3.5">
            <FolderSimple size={16} className="shrink-0 text-muted" />
            <input value={folder} onChange={(x) => setFolder(x.target.value)} placeholder="~/code/your-app  or  ~/code/your-app/DESIGN.md, ~/code/your-app/globals.css" spellCheck={false} className="min-w-0 flex-1 bg-transparent font-mono text-[14px] outline-none" />
          </label>
          <button type="button" onClick={read} disabled={!folder.trim() || busy === "read"} className="flex h-11 items-center gap-2 rounded-[10px] border border-strong px-4 text-[14px] font-medium disabled:opacity-50">{busy === "read" ? <><Spin /> Reading</> : look?.readAt ? "Read it again" : "Read it"}</button>
        </div>
        <div className="text-[13px] text-muted">A folder, or one or more files separated by commas. Your Claude Code reads them on this Mac. Nothing is uploaded.{look?.files?.length ? ` It found ${look.files.length} design file${look.files.length === 1 ? "" : "s"}:` : ""}</div>
        {!!look?.files?.length && (
          <div className="flex flex-wrap gap-2">{look.files.map((f) => <span key={f.path} className="flex items-baseline gap-2 rounded-[10px] bg-ground px-3 py-2"><span className="font-mono text-[12px]">{f.path}</span><span className="text-[12px] text-muted">{f.job}</span></span>)}</div>
        )}
        <div className="text-[12px] leading-[17px] text-faint">Petri looks for these. Web: tailwind.config, globals.css, tokens · iOS: Theme.swift, Colors.swift · Android: colors.xml, themes.xml · Flutter: theme.dart · Any app: DESIGN.md, AGENTS.md, CLAUDE.md. Or name your own .md and .css files.</div>
        {e && <Note tone="bad">{e}</Note>}
      </div>

      {has && (
        <div className="mt-5 flex flex-col gap-5 lg:flex-row">
          <div className="min-w-0 flex-1 rounded-[20px] border border-line bg-card p-6">
            <div className="flex items-baseline justify-between"><span className="text-[16px] font-bold">Colors, and the job of each</span><span className="text-[12px] text-faint">From your design files</span></div>
            <div className="mt-4 flex flex-wrap gap-3">
              {look!.palette!.map((c) => (
                <div key={c.hex + c.name} className="w-[150px]">
                  <div className="h-[54px] rounded-[10px] shadow-[inset_0_0_0_1px_rgba(11,12,10,.08)]" style={{ background: c.hex }} />
                  <div className="mt-1.5 text-[13px] font-semibold">{c.name} · {c.job}</div>
                  <div className="text-[11px] text-muted"><span className="font-mono">{c.hex}</span>{c.note ? ` · ${c.note}` : ""}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="w-full rounded-[20px] bg-[#0B0B0D] p-6 lg:w-[340px] lg:shrink-0">
            <div className="text-[13px] font-semibold text-[#BAB2FF]">Type and rules</div>
            <div className="mt-2 text-[30px] leading-[1.1] text-[#FDFBF1]">{look!.type?.family || "Not named"}</div>
            {look!.type?.detail && <div className="mt-1.5 text-[12px] leading-[17px] text-[#B9BBCC]">{look!.type.detail}</div>}
            <div className="my-4 h-px bg-[#2A2B33]" />
            <ul className="space-y-2">{(look!.rules ?? []).map((r) => <li key={r} className="text-[13px] leading-5 text-[#FDFBF1]">{r}</li>)}</ul>
          </div>
        </div>
      )}

      <div className="mt-5 rounded-[20px] border border-line bg-card p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <span className="text-[16px] font-bold">Your screens{look?.screens?.length ? ` · ${look.screens.length}` : ""}</span>
          <span className="text-[12px] text-faint">{look?.screensShown ? <>From the folder <span className="font-mono">{look.screensShown}</span></> : "A folder of your app's screenshots"}</span>
        </div>
        <div className="mt-3 flex gap-2">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-[10px] border border-strong px-3">
            <FolderSimple size={15} className="shrink-0 text-muted" />
            <input value={screens} onChange={(x) => setScreens(x.target.value)} placeholder="~/Desktop/your screenshots" spellCheck={false} className="min-w-0 flex-1 bg-transparent font-mono text-[13px] outline-none" />
          </label>
          <button type="button" onClick={readScreens} disabled={!screens.trim() || busy === "screens"} className="flex h-10 items-center gap-2 rounded-[10px] border border-strong px-3.5 text-[13px] font-medium disabled:opacity-50">{busy === "screens" ? <><Spin /> Reading</> : "Use this folder"}</button>
        </div>
        {!!look?.screens?.length && (
          <div className="mt-4 grid grid-cols-5 gap-2 lg:grid-cols-10">
            {look.screens.map((s) => {
              const on = used.includes(s.name);
              return (
                <div key={s.i} className={`relative h-[120px] overflow-hidden rounded-[10px] bg-ground2 ${on ? "border-[1.5px] border-[#4B55E6]" : "border border-line"}`}>
                  {s.thumb && <img src={`/api/look/screen/${s.i}`} alt="" className="h-full w-full object-cover object-top" />}
                  <span className={`absolute inset-x-0 bottom-0 truncate bg-white/90 px-1.5 py-1 text-[11px] font-semibold ${on ? "text-[#2E35A8]" : "text-ink"}`}>{s.name}</span>
                </div>
              );
            })}
          </div>
        )}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            `Real screens go into your video as they are, never redrawn.${from ? " Blue ones are in this video." : ""}`,
            "Every AI clip prompt gets your colors and rules, and models that take references get your screenshots too.",
            "Change the folder or a file, press \"Read it again\", and new videos follow.",
          ].map((t, i) => <div key={i} className="flex gap-2.5"><span className="text-[13px] font-bold text-green">{i + 1}</span><span className="text-[13px] leading-[19px] text-muted">{t}</span></div>)}
        </div>
      </div>
      
    </main>
  );
}

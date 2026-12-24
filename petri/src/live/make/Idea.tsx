// Steps 1 and 2: read the video, then the idea the person edits before any script is written.
import { useEffect, useRef, useState } from "react";
import { ArrowRight, FolderSimple, LinkSimple, Plus, UploadSimple, X } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { Avatar, Cover } from "../shell";
import { api, k, mult, pct, type Space, type Video } from "../store";
import { err, secs, usePoll, type Idea, type Look, type MakeFile, type ReadOf, type Ref, type Watch } from "./data";
import { Act, Note, Panel, Pill, Spin } from "./ui";
import type { RoutePick } from "./Flow";

const ROUTES: [string, string][] = [["ai", "Make it with AI"], ["half", "Half you, half AI"], ["film", "Film it yourself"]];

export function VideoCard({ v, d, read, how }: { v: Video; d: Space; read: ReadOf | null; how?: RoutePick }) {
  const c = d.creators[v.key];
  return (
    <Panel className="flex gap-4">
      <div className="relative h-[213px] w-[120px] shrink-0 overflow-hidden rounded-[12px] bg-ground2">
        <Cover v={v} className="h-full w-full" />
        <span className="absolute left-1.5 top-1.5 rounded-full bg-[#B8E0C6] px-1.5 py-0.5 text-[11px] font-bold">{mult(v.over)}</span>
      </div>
      <div className="flex min-w-0 flex-col py-1">
        <div className="flex items-center gap-2">{c?.pic && <Avatar src={c.pic} size={22} />}<span className="truncate text-[13px] font-semibold">{v.name}</span></div>
        <div className="mt-2 line-clamp-3 text-[15px] font-semibold leading-[21px]">{v.title || v.caption.split("\n")[0]}</div>
        <div className="mt-2 space-y-0.5 text-[13px] text-muted">
          <div><b className="font-semibold text-ink">{k(v.views)}</b> views · <b className="font-semibold text-ink">{mult(v.over)}</b> the usual</div>
          {v.secs ? <div><b className="font-semibold text-ink">{Math.floor(v.secs / 60) ? `${Math.floor(v.secs / 60)} min ` : ""}{v.secs % 60} s</b>{v.lr !== null && <> · {pct(v.lr)} liked</>}</div> : null}
          {v.comments != null && <div><b className="font-semibold text-ink">{v.comments.toLocaleString("en-US")}</b> comments</div>}
        </div>
        <div className="mt-auto pt-2 text-[12px] leading-snug text-faint">{read?.transcript ? "Petri wrote down every word with your ElevenLabs and read the full caption." : "Petri read the full caption."}</div>
        {how && (
          <select value={how.route} onChange={(e) => how.set(e.target.value)} className="mt-2 h-8 w-full rounded-[8px] border border-line bg-white px-2 text-[12px] font-medium outline-none">
            {ROUTES.map(([r, l]) => <option key={r} value={r}>{l}{how.pick === r ? " · Petri's pick" : ""}</option>)}
          </select>
        )}
      </div>
    </Panel>
  );
}

// ---- step 1 ------------------------------------------------------------------------------------------
export function ReadStep({ v, d, read, host, onRead, next, how }: { v: Video; d: Space; read: ReadOf | null; host: string; onRead: () => void; next: () => void; how?: RoutePick }) {
  const [w, setW] = useState<Watch | null>(null);
  const [e, setE] = useState<string | null>(null);
  const q = `?host=${encodeURIComponent(host)}`;
  useEffect(() => { api<Watch>(`/api/watch/${v.id}${q}`).then(setW).catch(() => setW(null)); }, [v.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const running = w?.status === "running";
  usePoll(running, () => api<Watch>(`/api/watch/${v.id}${q}`).then((x) => { setW(x); if (x.status !== "running") onRead(); }).catch(() => undefined), 4000);
  const start = () => { setE(null); api<Watch>(`/api/watch/${v.id}/start${q}`, { method: "POST" }).then(setW).catch((x) => setE(err(x))); };
  const t = read?.transcript;
  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[380px_1fr]">
      <div className="flex flex-col gap-4">
        <VideoCard v={v} d={d} read={read} how={how} />
        <Panel>
          <div className="text-[16px] font-bold">Every word, with its second</div>
          {t ? (
            <div className="mt-2 text-[13px] text-muted">Written down by ElevenLabs. Petri uses it for the idea and the script.</div>
          ) : (
            <>
              <div className="mt-2 text-[13px] leading-relaxed text-muted">Not written down yet, so Petri works from the full caption.</div>
              <div className="mt-3 rounded-[12px] border border-line bg-ground px-3.5 py-3">
                <div className="flex items-center justify-between text-[13px]"><span className="font-semibold">ElevenLabs speech to text</span><span className="text-muted"><span className="font-mono">{v.secs ? secs(v.secs) : "?"}</span> of audio</span></div>
                <div className="mt-1 text-[12px] leading-snug text-muted">On your own ElevenLabs plan. Nothing runs until you press it.</div>
              </div>
              {running ? (
                <div className="mt-3 space-y-1.5">{(w?.job?.steps ?? []).map((s) => <div key={s.id} className="flex items-center gap-2 text-[13px]">{s.status === "running" ? <Spin /> : <span className={`w-[14px] text-center ${s.status === "done" ? "text-green" : "text-faint"}`}>{s.status === "done" ? "✓" : "·"}</span>}{s.label}{s.detail && <span className="text-faint">· {s.detail}</span>}</div>)}</div>
              ) : (
                <Act className="mt-3 w-full" kind="line" onClick={start} disabled={!read?.hasFile}>Write down every word</Act>
              )}
              {!read?.hasFile && <div className="mt-2 text-[12px] text-faint">Petri has no file for this video, so it can't be written down.</div>}
              {(e || w?.status === "failed") && <div className="mt-2"><Note tone="bad">{e ?? w?.job?.error ?? "It didn't work."}</Note></div>}
            </>
          )}
        </Panel>
      </div>
      <Panel className="!p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-ground2 px-6 py-4">
          <div><div className="text-[20px] font-bold">What it says</div><div className="text-[13px] text-muted">{t ? "Every word, with its second" : "The full caption, word for word"}</div></div>
          <Act onClick={next}>Next: the idea <ArrowRight size={14} weight="bold" className="text-[#B8E0C6]" /></Act>
        </div>
        <div className="max-h-[620px] overflow-y-auto px-6 py-5">
          {t ? (
            <div className="space-y-1.5">{t.lines.map((l, i) => <div key={i} className="flex gap-3 text-[14px] leading-[21px]"><span className="w-10 shrink-0 font-mono text-[12px] text-faint">{secs(l.t)}</span><span>{l.text}</span></div>)}</div>
          ) : (
            <div className="whitespace-pre-wrap text-[15px] leading-[24px]">{read?.caption ?? v.caption}</div>
          )}
        </div>
      </Panel>
    </div>
  );
}

// ---- step 2 ------------------------------------------------------------------------------------------
const TONES = ["Calm and clear", "Upbeat", "Blunt"] as const;

function Seg<T extends string | number>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(([v, l]) => <button key={String(v)} type="button" onClick={() => onChange(v)} className={`rounded-[9px] px-[11px] py-1.5 text-[13px] ${value === v ? "bg-ink font-medium text-white" : "border border-strong text-muted hover:text-ink"}`}>{l}</button>)}
    </div>
  );
}

function Theirs({ idea }: { idea: Idea }) {
  const t = idea.theirs;
  const rows: [string, React.ReactNode][] = [
    ["Hook", t.hook], ["Setup", t.setup],
    ["Proof", <>{t.proof}{t.items.length > 0 && <ol className="mt-1.5 space-y-0.5 text-[13px] text-muted">{t.items.map((x) => <li key={x}>{x}</li>)}</ol>}</>],
    ["Payoff", t.payoff], ...(t.ask ? [["Ask", t.ask] as [string, string]] : []),
  ];
  return (
    <Panel>
      <div className="text-[16px] font-bold">How theirs works</div>
      <div className="mt-3 space-y-2.5">
        {rows.map(([l, x]) => <div key={l} className="flex gap-2"><span className="w-16 shrink-0 pt-0.5 text-[12px] font-semibold text-faint">{l}</span><div className="min-w-0 text-[14px] leading-5">{x}</div></div>)}
      </div>
      <div className="mt-3.5 rounded-[12px] bg-agar px-3.5 py-3">
        <div className="text-[12px] font-bold text-greenink">Why it worked, in one line</div>
        <div className="mt-1 text-[14px] leading-5">{t.why}</div>
      </div>
    </Panel>
  );
}

function LookLike({ v, d, m, setM, host }: { v: Video; d: Space; m: MakeFile; setM: (x: MakeFile) => void; host: string }) {
  const [adding, setAdding] = useState<"link" | null>(null);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [e, setE] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const refs = m.refs ?? [];
  const finds = d.videos.filter((x) => x.status === "breakout" && x.id !== v.id && (x.fit?.route ?? "ai") === (v.fit?.route ?? "ai")).sort((a, b) => b.over - a.over).slice(0, 2);
  const q = `?host=${encodeURIComponent(host)}`;
  const has = (vid: string) => refs.find((r) => r.vid === vid);
  const toggle = async (vid: string, kind: "this" | "find") => {
    setE(null); setBusy(vid);
    try {
      const r = has(vid);
      setM(r ? await api<MakeFile>(`/api/make/${v.id}/refs`, { method: "PUT", body: { id: r.id, remove: true } }) : await api<MakeFile>(`/api/make/${v.id}/refs${q}`, { method: "POST", body: { kind, vid } }));
    } catch (x) { setE(err(x)); } finally { setBusy(null); }
  };
  const addLink = async () => { setE(null); setBusy("link"); try { setM(await api<MakeFile>(`/api/make/${v.id}/refs${q}`, { method: "POST", body: { kind: "link", url } })); setAdding(null); setUrl(""); } catch (x) { setE(err(x)); } finally { setBusy(null); } };
  const upload = async (f: File) => {
    setE(null); setBusy("file");
    try {
      const ext = f.name.split(".").pop() ?? "";
      const r = await fetch(`/api/make/${v.id}/upload?kind=ref&ext=${encodeURIComponent(ext)}`, { method: "POST", body: f, credentials: "include" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Upload failed");
      setM(await api<MakeFile>(`/api/make/${v.id}/refs${q}`, { method: "POST", body: { kind: "file", file: j.file, name: f.name } }));
    } catch (x) { setE(err(x)); } finally { setBusy(null); }
  };
  const Thumb = ({ x, label, kind }: { x: Video; label: string; kind: "this" | "find" }) => (
    <button type="button" onClick={() => toggle(x.id, kind)} className="flex w-[100px] flex-col gap-1 text-left">
      <span className={`relative h-[140px] w-[100px] overflow-hidden rounded-[10px] ${has(x.id) ? "border-2 border-ink" : "border border-line opacity-70"}`}>
        <Cover v={x} className="h-full w-full" />
        {busy === x.id && <span className="absolute inset-0 flex items-center justify-center bg-white/60"><Spin /></span>}
        {has(x.id) && <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[11px] text-[#B8E0C6]">✓</span>}
      </span>
      <span className="truncate text-[12px] font-medium">{label}</span>
    </button>
  );
  const others = refs.filter((r) => r.kind === "link" || r.kind === "file");
  return (
    <Panel>
      <div className="flex items-baseline justify-between"><div className="text-[16px] font-bold">Look like</div><span className="text-[12px] text-faint">{refs.filter((r) => r.on).length ? `${refs.filter((r) => r.on).length} picked` : "Tap to pick"}</span></div>
      <div className="mt-3 flex flex-wrap gap-3">
        <Thumb x={v} label="This video" kind="this" />
        {finds.map((x) => <Thumb key={x.id} x={x} label={x.name} kind="find" />)}
        {others.map((r) => (
          <div key={r.id} className="flex w-[100px] flex-col gap-1">
            <span className="relative flex h-[140px] w-[100px] items-center justify-center overflow-hidden rounded-[10px] border-2 border-ink bg-ground2">
              {r.frames?.[0] ? <img src={`/api/make/ref/${r.frames[0]}`} alt="" className="h-full w-full object-cover" /> : <LinkSimple size={20} className="text-faint" />}
              <button type="button" onClick={() => api<MakeFile>(`/api/make/${v.id}/refs`, { method: "PUT", body: { id: r.id, remove: true } }).then(setM)} className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white"><X size={10} weight="bold" /></button>
            </span>
            <span className="truncate text-[12px] font-medium">{r.name}</span>
          </div>
        ))}
        <div className="flex w-[100px] flex-col gap-1">
          <button type="button" onClick={() => setAdding(adding ? null : "link")} className="flex h-[140px] w-[100px] flex-col items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-dashed border-strong text-center text-[12px] leading-tight text-muted hover:text-ink">
            {busy === "file" || busy === "link" ? <Spin /> : <Plus size={16} />}<span className="whitespace-pre-line">{"A find, a link\nor a file"}</span>
          </button>
          <span className="text-[12px] font-medium text-muted">Add one</span>
        </div>
      </div>
      {adding && (
        <div className="mt-3 flex gap-2">
          <input value={url} onChange={(x) => setUrl(x.target.value)} placeholder="https://… a video or picture link" className="h-9 min-w-0 flex-1 rounded-[10px] border border-strong px-3 text-[13px] outline-none focus:border-ink" />
          <Act h={36} onClick={addLink} disabled={!url.trim()}>Add</Act>
          <Act h={36} kind="line" onClick={() => file.current?.click()}><UploadSimple size={14} /> File</Act>
          <input ref={file} type="file" accept="video/*,image/*" className="hidden" onChange={(x) => { const f = x.target.files?.[0]; if (f) upload(f); x.target.value = ""; }} />
        </div>
      )}
      {e && <div className="mt-2"><Note tone="bad">{e}</Note></div>}
      {refs.some((r) => r.note) && <div className="mt-2 text-[12px] text-amber">{refs.find((r) => r.note)?.note}</div>}
      <div className="mt-3 text-[12px] leading-snug text-muted">They guide the style and pace. Only models that take pictures get them: two frames from each, and two of your app's screens. Models that take words only get none of these.</div>
    </Panel>
  );
}

/** Where the app's own code lives: Petri reads its design files so clips look like the app. */
function YourApp({ id, look, app }: { id: string; look: Look | null; app: string }) {
  const to = `/make?look=1&from=${encodeURIComponent(id)}&back=idea`;
  const has = !!look?.readAt;
  const files = look?.files?.length ?? 0;
  const screens = look?.screens?.length ?? 0;
  return (
    <Panel>
      <div className="text-[16px] font-bold">Your app's code</div>
      {has ? (
        <>
          <div className="mt-3 flex items-center gap-2 rounded-[10px] bg-ground px-3 py-2.5">
            <FolderSimple size={16} className="shrink-0 text-muted" />
            <span className="min-w-0 truncate font-mono text-[13px]">{look!.folderShown}</span>
          </div>
          <div className="mt-2.5 text-[13px] text-muted">{files} design file{files === 1 ? "" : "s"}{screens ? ` · ${screens} screen${screens === 1 ? "" : "s"}` : ""}</div>
          {!!look!.palette?.length && <div className="mt-2.5 flex flex-wrap gap-1.5">{look!.palette.slice(0, 9).map((c) => <span key={c.hex} title={`${c.name} · ${c.job}`} className="h-5 w-5 rounded-[5px] shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]" style={{ background: c.hex }} />)}</div>}
          <Link to={to} className="mt-3 inline-block text-[13px] font-semibold underline decoration-strong underline-offset-2">Change it or see what Petri read</Link>
        </>
      ) : (
        <>
          <div className="mt-2 text-[13px] leading-snug text-muted">Point Petri at {app}'s code folder, or just its DESIGN.md or CSS files. It reads them on this Mac, so your video uses your colors, fonts and screens.</div>
          <Link to={to} className="mt-3 inline-flex h-9 items-center gap-2 rounded-[10px] border border-strong px-3.5 text-[13px] font-medium"><FolderSimple size={14} /> Add your app's folder</Link>
        </>
      )}
    </Panel>
  );
}

type PromptOf = { petri: string; edited: string | null; text: string };

export function IdeaStep({ v, d, m, setM, host, read, look, again, onWritten, how }: { v: Video; d: Space; m: MakeFile; setM: (x: MakeFile) => void; host: string; read: ReadOf | null; look: Look | null; again: boolean; onWritten: () => void; how?: RoutePick }) {
  const [idea, setIdea] = useState<Idea | null>(m.idea ?? null);
  const [prompt, setPrompt] = useState<PromptOf | null>(null);
  const [text, setText] = useState("");
  const [all, setAll] = useState(false);
  const [moreOut, setMoreOut] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [saved, setSaved] = useState(true);
  const [e, setE] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const q = `?host=${encodeURIComponent(host)}`;
  const app = read?.app ?? d.host;
  const loadPrompt = () => api<PromptOf>(`/api/make/${v.id}/prompt${q}`).then((p) => { setPrompt(p); setText(p.text); }).catch(() => undefined);
  useEffect(() => { setIdea(m.idea ?? null); if (m.idea) loadPrompt(); }, [m.idea?.at]); // eslint-disable-line react-hooks/exhaustive-deps

  const draft = async () => { setE(null); setBusy("draft"); try { const x = await api<MakeFile>(`/api/make/${v.id}/idea${q}`, { method: "POST" }); setM(x); } catch (x) { setE(err(x)); } finally { setBusy(null); } };
  const change = (patch: Partial<Idea>) => {
    if (!idea) return;
    setIdea({ ...idea, ...patch });
    setSaved(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try { const x = await api<MakeFile>(`/api/make/${v.id}/idea`, { method: "PUT", body: patch }); setM(x); setSaved(true); loadPrompt(); } catch (y) { setE(err(y)); }
    }, 500);
  };
  const savePrompt = async (t: string | null) => { try { const p = await api<PromptOf>(`/api/make/${v.id}/prompt${q}`, { method: "PUT", body: { text: t } }); setPrompt(p); setText(p.text); } catch (y) { setE(err(y)); } };
  const write = async () => {
    setE(null); setBusy("write");
    try {
      if (prompt && text !== prompt.text) await savePrompt(text);
      setM(await api<MakeFile>(`/api/make/${v.id}/script${q}`, { method: "POST" }));
      onWritten();
    } catch (x) { setE(err(x)); } finally { setBusy(null); }
  };
  const move = (name: string) => {
    if (!idea) return;
    const from = idea.lead.includes(name) ? "lead" : idea.mention.includes(name) ? "mention" : "out";
    const to = from === "lead" ? "mention" : from === "mention" ? "out" : "lead";
    change({ [from]: idea[from].filter((x) => x !== name), [to]: [...idea[to], name] } as Partial<Idea>);
  };

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[380px_1fr]">
      <div className="flex flex-col gap-4">
        <VideoCard v={v} d={d} read={read} how={how} />
        {idea && <Theirs idea={idea} />}
        <LookLike v={v} d={d} m={m} setM={setM} host={host} />
        <YourApp id={v.id} look={look} app={app} />
      </div>
      <div className="overflow-hidden rounded-[20px] border border-line bg-card">
        <div className="flex items-start justify-between gap-4 px-6 py-5">
          <div>
            <div className="text-[20px] font-bold">Your version</div>
            <div className="mt-0.5 text-[13px] text-muted">{idea ? `Change anything. The script is written from this, about ${app}.` : `Petri drafts it from the whole caption and your brief, with your Claude Code.`}</div>
          </div>
          {idea && <Pill tone={saved ? "agar" : "plain"}>{saved ? "Saved" : "Saving"}</Pill>}
        </div>
        {again && idea && <div className="mx-6 mb-4"><Note tone="warn">Writing it again. Check the idea and what Petri sends, then press Write the script.</Note></div>}
        {!idea ? (
          <div className="border-t border-ground2 px-6 py-8">
            <div className="max-w-[520px] text-[14px] leading-relaxed text-muted">Petri reads the whole caption{read?.transcript ? " and every word said" : ""}, works out how theirs is built and why it worked, then suggests your version and where {app} comes in. You change it before any script is written.</div>
            <div className="mt-5 flex items-center gap-3">
              <Act h={44} onClick={draft} disabled={busy === "draft"}>{busy === "draft" ? <><Spin tone="#B8E0C6" /> Reading it</> : <>Draft the idea <ArrowRight size={14} weight="bold" className="text-[#B8E0C6]" /></>}</Act>
              <span className="text-[12px] text-faint">Uses your Claude Code plan.</span>
            </div>
            {e && <div className="mt-3"><Note tone="bad">{e}</Note></div>}
          </div>
        ) : (
          <>
            <section className="border-t border-ground2 px-6 py-5">
              <div className="mb-2 text-[13px] font-semibold">The idea</div>
              <textarea value={idea.text} onChange={(x) => change({ text: x.target.value })} rows={Math.max(3, Math.ceil(idea.text.length / 72))} className="w-full resize-y rounded-[12px] border-[1.5px] border-ink px-4 py-3.5 text-[16px] leading-6 outline-none" />
              {idea.from === "caption" && <div className="mt-1.5 text-[12px] text-faint">Drafted from the caption. Write down every word in step 1 for a closer read.</div>}
            </section>
            <section className="border-t border-ground2 px-6 py-5">
              <div className="mb-2.5 text-[13px] font-semibold">Keep from theirs</div>
              <div className="flex flex-wrap gap-2">
                {idea.keep.map((kp, i) => (
                  <button key={kp.label} type="button" onClick={() => change({ keep: idea.keep.map((y, j) => (j === i ? { ...y, on: !y.on } : y)) })} className={`flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-[13px] font-medium ${kp.on ? "bg-ink text-white" : "border border-strong text-muted"}`}>
                    {kp.on && <span className="text-[#B8E0C6]">✓</span>}{kp.label}
                  </button>
                ))}
              </div>
            </section>
            <section className="border-t border-ground2 px-6 py-5">
              <div className="flex items-baseline justify-between"><div className="text-[13px] font-semibold">Where {app} comes in</div><span className="text-[12px] text-faint">From your brief · tap to move</span></div>
              {([["lead", "Lead with", "text-greenink"], ["mention", "Can mention", "text-muted"], ["out", "Leave out", "text-amber"]] as const).map(([key, label, tone]) => (
                <div key={key} className="mt-3 flex gap-2">
                  <span className={`w-[84px] shrink-0 pt-1.5 text-[12px] font-semibold ${tone}`}>{label}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(key === "out" && !moreOut ? idea[key].slice(0, 3) : idea[key]).map((f) => (
                      <button key={f} type="button" onClick={() => move(f)} className={`rounded-[9px] px-2.5 py-1 text-[13px] ${key === "lead" ? "bg-agar font-medium text-greenink" : key === "mention" ? "border border-line text-ink" : "bg-amberbg text-amber line-through"}`}>{f}</button>
                    ))}
                    {key === "out" && !moreOut && idea.out.length > 3 && <button type="button" onClick={() => setMoreOut(true)} className="px-1 py-1 text-[13px] text-muted hover:text-ink">and {idea.out.length - 3} more</button>}
                    {!idea[key].length && <span className="pt-1 text-[12px] text-faint">None</span>}
                  </div>
                </div>
              ))}
            </section>
            <section className="grid grid-cols-1 gap-6 border-t border-ground2 px-6 py-5 md:grid-cols-2">
              <div>
                <div className="mb-2 text-[13px] font-semibold">Don't</div>
                <textarea value={idea.dont} onChange={(x) => change({ dont: x.target.value })} rows={4} className="w-full resize-y rounded-[12px] border border-strong px-3.5 py-2.5 text-[14px] leading-5 outline-none focus:border-ink" />
              </div>
              <div className="space-y-4">
                <div><div className="mb-2 text-[13px] font-semibold">Tone</div><Seg value={idea.tone} options={TONES.map((t) => [t, t])} onChange={(t) => change({ tone: t })} /></div>
                <div><div className="mb-2 text-[13px] font-semibold">Length</div><Seg value={idea.length} options={[["theirs", `Like theirs, ${v.secs ? secs(v.secs) : "?"}`], [60, "60 s"], [30, "30 s"]]} onChange={(t) => change({ length: t })} /></div>
              </div>
            </section>
            <section className="border-t border-ground2 bg-[#FAFAF7] px-6 py-5">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <div className="text-[13px] font-semibold">What Petri sends your Claude Code</div>
                {prompt?.edited && <Pill tone="indigo">You edited this</Pill>}
                <span className="ml-auto flex gap-3 text-[12px] font-medium">
                  {prompt?.edited && <button type="button" onClick={() => savePrompt(null)} className="text-muted hover:text-ink">Reset to Petri's</button>}
                  <button type="button" onClick={() => setAll(!all)} className="text-muted hover:text-ink">{all ? "Show less" : "Show all"}</button>
                </span>
              </div>
              <textarea value={text} onChange={(x) => setText(x.target.value)} onBlur={() => { if (prompt && text !== prompt.text) savePrompt(text); }} rows={all ? 34 : 9} spellCheck={false} className={`w-full resize-y rounded-[12px] border-[1.5px] bg-white px-3.5 py-3 font-mono text-[12px] leading-[19px] outline-none ${prompt?.edited ? "border-indigo" : "border-strong focus:border-indigo"}`} />
              {prompt?.edited && <div className="mt-1.5 text-[12px] text-muted">Petri sends your version as it is. Changes to the idea above don't reach it until you reset it.</div>}
            </section>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ground2 px-6 py-4">
              <span className="text-[12px] text-faint">Uses your Claude Code plan. Nothing is spent on other apps yet.</span>
              <button type="button" onClick={write} disabled={busy === "write"} className="flex h-11 items-center gap-2 rounded-[12px] bg-ink px-5 text-[14px] font-semibold text-white disabled:opacity-60">
                {busy === "write" ? <><Spin tone="#B8E0C6" /> Writing it</> : <>{m.script ? "Write the script again" : "Write the script"} <span className="text-[#B8E0C6]">→</span></>}
              </button>
            </div>
            {e && <div className="px-6 pb-4"><Note tone="bad">{e}</Note></div>}
          </>
        )}
      </div>
    </div>
  );
}

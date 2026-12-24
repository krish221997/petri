// Your look, live (localhost:3000/look): the app's own design files and screens, read on this Mac.
// Petri's server keeps one look per person (petri-connect/pipelines/look.mjs): the colours and the job of
// each, the type, the rules, and up to 30 screenshots. AI clip prompts get the colours and rules; real
// screens go into videos as they are. Nothing is uploaded: the server reads the folder the person names.
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { FolderSimple, Image as ImageIcon } from "@phosphor-icons/react";
import { Btn, Frame, Header, Label, MFrame, Pick, PROTO, setLookState } from "./kit";
import { api, useLive } from "./live";
import type { LiveRoute } from "./app-routes";

type Look = {
  app?: string | null; folderShown?: string | null; screensShown?: string | null; readAt?: string; line?: string;
  files?: { path: string; kind: string; bytes: number; job: string }[];
  palette?: { name: string; hex: string; job: string; note?: string }[];
  type?: { family?: string; detail?: string };
  rules?: string[];
  screens?: { i: number; name: string; bytes: number; thumb: boolean }[];
};

const LOOKS_FOR = "Web: tailwind.config, globals.css, tokens · iOS: Theme.swift, Colors.swift · Android: colors.xml, themes.xml · Flutter: theme.dart · Any app: DESIGN.md, AGENTS.md, CLAUDE.md";
const USES = [
  "Your real screens go into your video as they are, never redrawn.",
  "Every AI clip and drawn frame gets your colours, type and rules.",
  "Change a file or a screen, read it again, and new videos follow.",
];
const ago = (iso?: string) => {
  if (!iso) return "";
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 1) return "Read just now";
  if (m < 60) return `Read ${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.round(m / 60);
  if (m < 1440) return `Read ${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(m / 1440);
  return `Read ${d} day${d === 1 ? "" : "s"} ago`;
};
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

// ---------------------------------------------------------------- state
function useLook() {
  const [look, setLook] = useState<Look | null>(null);
  const [folder, setFolder] = useState("");
  const [screens, setScreens] = useState("");
  const [busy, setBusy] = useState<"read" | "screens" | null>(null);
  const [err, setErr] = useState<{ where: "read" | "screens"; text: string } | null>(null);
  const keep = (l: Look) => { setLook(l); setLookState(l); };
  useEffect(() => {
    if (PROTO) { setLook({}); return; }
    api<Look>("/api/look").then((l) => { keep(l); setFolder(l.folderShown ?? ""); setScreens(l.screensShown ?? ""); }).catch(() => setLook({}));
  }, []);
  const read = async () => {
    if (!folder.trim() || busy) return;
    setErr(null); setBusy("read");
    try { const l = await api<Look>("/api/look", { body: { folder: folder.trim(), screens: screens.trim() || undefined } }); keep(l); if (l.screensShown) setScreens(l.screensShown); }
    catch (e) { setErr({ where: "read", text: errText(e) }); }
    finally { setBusy(null); }
  };
  const readScreens = async () => {
    if (!screens.trim() || busy) return;
    setErr(null); setBusy("screens");
    try { keep(await api<Look>("/api/look/screens", { body: { screens: screens.trim() } })); }
    catch (e) { setErr({ where: "screens", text: errText(e) }); }
    finally { setBusy(null); }
  };
  return { look, folder, setFolder, screens, setScreens, busy, err, read, readScreens };
}
type L = ReturnType<typeof useLook>;

// ---------------------------------------------------------------- pieces
function PathInput({ value, onChange, onEnter, placeholder, icon }: { value: string; onChange: (v: string) => void; onEnter: () => void; placeholder: string; icon: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-1 items-center gap-2.5" style={{ height: 44, minHeight: 44, flexShrink: 0, flexBasis: "auto", padding: "0 14px", borderRadius: 12, border: "1px solid #D6D3CA", background: "#fff" }}>
      <span style={{ color: "#7C7A72", display: "inline-flex", flexShrink: 0 }}>{icon}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") onEnter(); }} placeholder={placeholder} spellCheck={false}
        className="mono min-w-0 flex-1" style={{ border: 0, outline: "none", background: "transparent", fontSize: 13, height: "100%", color: "#0B0C0A" }} />
    </label>
  );
}
const ErrLine = ({ children }: { children?: ReactNode }) => (children ? <div className="t-small" style={{ color: "#B42318", background: "#FDECEC", borderRadius: 10, padding: "10px 12px" }}>{children}</div> : null);
const Pill = ({ children }: { children: ReactNode }) => <span className="mono" style={{ fontSize: 11, color: "#2F5E45", background: "#E6F0EA", borderRadius: 99, padding: "3px 9px", whiteSpace: "nowrap" }}>{children}</span>;

/** The stage: your app, as Petri will draw it. Before a read, what the look is for. */
function LookStage({ look, phone }: { look: Look; phone?: boolean }) {
  const has = !!look.palette?.length;
  if (!has) {
    return (
      <div className="stage" style={{ padding: phone ? "24px 20px" : "36px 40px", display: "grid", gridTemplateColumns: phone ? "minmax(0, 1fr)" : "minmax(0, 5fr) minmax(0, 7fr)", gap: phone ? 22 : 48, alignItems: "center" }}>
        <div>
          <Label style={{ color: "var(--stageMuted)" }}>Your look</Label>
          <div className="serif" style={{ fontSize: phone ? 26 : 32, lineHeight: phone ? "33px" : "40px", marginTop: 10 }}>Show Petri your app, and every video looks like it.</div>
        </div>
        <ol className="flex flex-col" style={{ gap: 14, margin: 0, padding: 0, listStyle: "none" }}>
          {USES.map((u, i) => (
            <li key={u} className="flex items-start gap-3" style={{ fontSize: 16, lineHeight: "24px" }}>
              <span className="mono" style={{ width: 24, height: 24, borderRadius: 99, border: "1px solid rgba(255,255,255,.4)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, flexShrink: 0, marginTop: 0 }}>{i + 1}</span>{u}
            </li>
          ))}
        </ol>
      </div>
    );
  }
  const cols = phone ? "minmax(0, 1fr)" : "minmax(0, 5fr) minmax(0, 7fr)";
  return (
    <div className="stage" style={{ padding: phone ? "24px 20px" : "36px 40px" }}>
      <div style={{ display: "grid", gridTemplateColumns: cols, gap: phone ? 22 : 48 }}>
        <div className="min-w-0">
          <Label style={{ color: "var(--stageMuted)" }}>{look.files?.length ? `From ${plural(look.files.length, "design file")}` : "Your look"}{look.folderShown ? ` in ${look.folderShown}` : ""}</Label>
          <div className="serif" style={{ fontSize: phone ? 30 : 40, lineHeight: phone ? "36px" : "46px", marginTop: 10 }}>{look.app || "Your app"}</div>
          {look.line && <p style={{ fontSize: 15, lineHeight: "23px", color: "var(--stageMuted)", marginTop: 10 }}>{look.line}</p>}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${phone ? 90 : 96}px, 1fr))`, gap: phone ? 12 : 16, alignContent: "start" }}>
          {look.palette!.map((c) => (
            <div key={c.hex + c.name} className="min-w-0">
              <div style={{ height: 48, borderRadius: 10, background: c.hex, boxShadow: "inset 0 0 0 1px rgba(255,255,255,.28)" }} />
              <div className="clamp1" style={{ fontSize: 13, fontWeight: 600, marginTop: 7 }}>{c.name}</div>
              <div className="clamp1" style={{ fontSize: 12, lineHeight: "16px", color: "var(--stageMuted)" }}>{c.job}</div>
              <div className="mono" style={{ fontSize: 11, color: "var(--stageMuted)", marginTop: 2 }}>{c.hex}</div>
            </div>
          ))}
        </div>
      </div>
      {(look.type?.family || !!look.rules?.length) && (
        <div style={{ display: "grid", gridTemplateColumns: cols, gap: phone ? 16 : 48, marginTop: phone ? 22 : 28, paddingTop: phone ? 20 : 24, borderTop: "1px solid var(--stageLine)" }}>
          <div className="min-w-0">
            <Label style={{ color: "var(--stageMuted)" }}>Type</Label>
            <div className="serif" style={{ fontSize: 24, lineHeight: "30px", marginTop: 8 }}>{look.type?.family || "Not named"}</div>
            {look.type?.detail && <div style={{ fontSize: 13, lineHeight: "19px", color: "var(--stageMuted)", marginTop: 6 }}>{look.type.detail}</div>}
          </div>
          {!!look.rules?.length && (
            <div className="min-w-0">
              <Label style={{ color: "var(--stageMuted)" }}>Rules every video keeps</Label>
              <ul style={{ display: "grid", gridTemplateColumns: phone ? "minmax(0, 1fr)" : "repeat(2, minmax(0, 1fr))", gap: "8px 28px", margin: "8px 0 0", padding: 0, listStyle: "none" }}>
                {look.rules.map((r) => <li key={r} className="flex gap-2.5" style={{ fontSize: 14, lineHeight: "21px" }}><span style={{ width: 5, height: 5, borderRadius: 99, background: "#E3FFF3", flexShrink: 0, marginTop: 8 }} />{r}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Card 1: the folder or files Petri reads for colours, type and rules. */
function FilesCard({ S, phone }: { S: L; phone?: boolean }) {
  const l = S.look ?? {};
  return (
    <div className="card flex min-w-0 flex-col" style={{ padding: phone ? 20 : 28, gap: 16, borderRadius: 20 }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span style={{ fontSize: 17, fontWeight: 600 }}>Your app's folder or design files</span>
        {l.readAt && <Pill>{ago(l.readAt)}</Pill>}
      </div>
      <div className={phone ? "flex flex-col" : "flex"} style={{ gap: 10, maxWidth: phone ? undefined : 900 }}>
        <PathInput value={S.folder} onChange={S.setFolder} onEnter={S.read} icon={<FolderSimple size={16} />} placeholder="~/code/your-app  or  ~/code/your-app/DESIGN.md, ~/code/your-app/globals.css" />
        <Btn onClick={S.read} style={{ height: 44, opacity: S.folder.trim() ? 1 : 0.5 }}>{S.busy === "read" ? "Reading" : l.readAt ? "Read it again" : "Read"}</Btn>
      </div>
      <div className="t-small muted">A folder, or files separated by commas. Your Claude Code reads them on this Mac. Nothing is uploaded.</div>
      {S.err?.where === "read" && <ErrLine>{S.err.text}</ErrLine>}
      {!!l.files?.length && (
        <div>
          <Label style={{ marginBottom: 8 }}>{plural(l.files.length, "file")} read</Label>
          <div className="flex flex-wrap" style={{ gap: 8 }}>
            {l.files.map((f) => (
              <span key={f.path} className="flex min-w-0 items-baseline gap-2" style={{ background: "#F7F7F2", border: "1px solid #E6E4DE", borderRadius: 10, padding: "7px 10px", maxWidth: "100%" }}>
                <span className="mono clamp1" style={{ fontSize: 12 }}>{f.path}</span><span className="clamp1" style={{ fontSize: 12, color: "#57564F" }}>{f.job}</span>
              </span>
            ))}
          </div>
        </div>
      )}
      <div style={{ fontSize: 12, lineHeight: "18px", color: "#7C7A72" }}><span style={{ color: "#57564F", fontWeight: 500 }}>Petri looks for </span>{LOOKS_FOR}</div>
    </div>
  );
}

/** Card 2: a folder of the app's screenshots. */
function ScreensCard({ S, phone }: { S: L; phone?: boolean }) {
  const l = S.look ?? {};
  const list = l.screens ?? [];
  return (
    <div className="card flex min-w-0 flex-col" style={{ padding: phone ? 20 : 28, gap: 16, borderRadius: 20 }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span style={{ fontSize: 17, fontWeight: 600 }}>Your screens{list.length ? <span className="mono" style={{ fontSize: 13, color: "#7C7A72", fontWeight: 400 }}> · {list.length}</span> : null}</span>
        {l.screensShown && <span className="mono clamp1" style={{ fontSize: 11, color: "#7C7A72", maxWidth: "100%" }}>{l.screensShown}</span>}
      </div>
      <div className={phone ? "flex flex-col" : "flex"} style={{ gap: 10, maxWidth: phone ? undefined : 900 }}>
        <PathInput value={S.screens} onChange={S.setScreens} onEnter={S.readScreens} icon={<ImageIcon size={16} />} placeholder="~/Desktop/your app screenshots" />
        <Btn kind="secondary" onClick={S.readScreens} style={{ height: 44, opacity: S.screens.trim() ? 1 : 0.5 }}>{S.busy === "screens" ? "Reading" : list.length ? "Read them again" : "Read the screens"}</Btn>
      </div>
      <div className="t-small muted">A folder of PNG or JPG screenshots of your app, up to 30. They go into videos as they are.</div>
      {S.err?.where === "screens" && <ErrLine>{S.err.text}</ErrLine>}
      {!!list.length && (
        <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${phone ? 92 : 86}px, 1fr))`, gap: 12 }}>
          {list.map((s) => (
            <figure key={s.i} style={{ margin: 0, minWidth: 0 }}>
              <div style={{ aspectRatio: "9 / 19.5", borderRadius: 12, overflow: "hidden", background: "#F0EFEA", border: "1px solid #E6E4DE" }}>
                {s.thumb && <img src={`/api/look/screen/${s.i}`} alt={s.name} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top", display: "block" }} />}
              </div>
              <figcaption className="clamp1" style={{ fontSize: 12, marginTop: 6, color: "#0B0C0A" }}>{s.name}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- pages
function LookDesk() {
  const S = useLook();
  return (
    <Frame nav="look">
      <Header eyebrow="Set up" title="Your look" lead="Your app's design files and screens. Every video Petri makes follows them." />
      {!S.look ? <div className="t-small muted" style={{ marginTop: 24 }}>Loading your look</div> : (
        <div className="flex flex-col" style={{ gap: 24, marginTop: 28 }}>
          <LookStage look={S.look} />
          <FilesCard S={S} />
          <ScreensCard S={S} />
        </div>
      )}
    </Frame>
  );
}
function LookPhone() {
  const S = useLook();
  return (
    <MFrame>
      <div style={{ padding: "20px 16px 16px" }}>
        <div className="t-label" style={{ color: "#447D5D", marginBottom: 8 }}>Set up</div>
        <h1 className="t-title">Your look</h1>
        <p className="t-small muted" style={{ marginTop: 6 }}>Your app's design files and screens. Every video Petri makes follows them.</p>
      </div>
      {!S.look ? <div className="t-small muted" style={{ padding: 16 }}>Loading your look</div> : (
        <div className="flex flex-col" style={{ gap: 16, padding: "0 16px 32px" }}>
          <LookStage look={S.look} phone />
          <FilesCard S={S} phone />
          <ScreensCard S={S} phone />
        </div>
      )}
    </MFrame>
  );
}
function LookPage() { useLive(); return <Pick d={() => <LookDesk />} m={() => <LookPhone />} />; }

export const liveLook: LiveRoute[] = [{ path: "/look", el: LookPage }];

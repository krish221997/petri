// Make yours, step by step: their video → idea → script → voice → storyboard → your video (+ rendering).
// Every step is the same studio (Make.tsx). Numbers come from D.make / D.breakdown; derived ones are noted inline.
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { Check, ClosedCaptioning, Copy, DownloadSimple, FilmSlate, FilmStrip, FolderOpen, InstagramLogo, MagicWand, MusicNotes, Pause, PencilSimple, Play, Sparkle, UserFocus, VideoCamera, Waveform } from "@phosphor-icons/react";
import { Ascii, Btn, D, Label, Stage, still, bdThumb, times, k } from "./kit";
import {
  AskPetri, C, CAPTIONS, ChangeThread, EYEBROW, FIND, FRAMES, HOOK, LINES, MOMENTS, OUR_BEATS, OUR_SECS, PetriSays, SCRIPT_CHARS, SCRIPT_WORDS,
  STATS, Studio, THEIR, THEIR_BEATS, THEIR_SECS, TITLE, UpdateBanner, VIDEO, VOICE, Versions, WORDS, Wave, fmtDay, fmtTime, mb, n2, nz, shortVoice,
  statesAt, theirSays, theirsFor, tm, voiceDesc,
} from "./Make";

export const CW = 536;
const fits = (label: string, w: number) => w > label.length * 6.4 + 10; // centre column width in the studio (1440 − rail 248 − padding 80 − 232 − 304 − gaps 40)

// ---------------------------------------------------------------- D14 · their video
const WAYS = [
  { id: "drawn", icon: MagicWand, t: "Drawn", d: "Characters, numbers and cards", cost: "ElevenLabs", pick: true },
  { id: "film", icon: VideoCamera, t: "You on camera", d: "Teleprompter, your own voice" },
  { id: "avatar", icon: UserFocus, t: "AI presenter", d: "A made-up face reads it", cost: "fal · per beat", ai: true },
  { id: "story", icon: FilmSlate, t: "AI shots", d: "A still per shot, approved first", cost: "fal · per shot" },
] as { id: string; icon: typeof MagicWand; t: string; d: string; cost?: string; pick?: boolean; ai?: boolean }[];
const RECURS: [string, number][] = (D.breakdown.grammar.recurring as { name: string; share: number }[]).slice(0, 4).map((r, i) => [["Caption pill, lower band", "Two figures on one floor", "Money strip along the top", "Section tabs, current one lit"][i] ?? r.name, r.share]);
// 12 of their 101 moments: the big numbers and turns, none of them a chapter's first picture (those are in the chapters row)
const KEY = [3, 5, 9, 21, 31, 43, 53, 61, 71, 76, 87, 97];
const KINDS: [string, string][] = [["drawn character", "drawn characters"], ["number", "number cards"], ["chart", "charts"], ["text card", "text cards"]];
const kindCount = (k: string) => MOMENTS.filter((m) => m.kind === k).length;

export function MakeTheirs() {
  const IW = CW - 48;
  const sx = (t: number) => (t / THEIR_SECS) * IW;
  const sel = 2; // Rule 1, the chapter in focus
  const stats: [string, string][] = [[String(STATS.moments), "moments"], [`${STATS.avgShot} s`, "between new things"], [String(STATS.hardCuts), "hard cuts"], [`${STATS.captionEvery} s`, "per caption word"], [`${STATS.longestHold} s`, "longest hold"]];
  return (
    <Studio
      states={statesAt("theirs")}
      hi={sel}
      actions={<><Btn kind="secondary" icon={<InstagramLogo size={16} />}>Watch on Instagram</Btn><Btn arrow>Draft the idea</Btn></>}
      center={<>
        <Stage style={{ padding: 24 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 8 }}>
            {stats.map(([n, l]) => <div key={l}><div style={{ fontSize: 22, lineHeight: "28px", fontWeight: 500, color: C.stone }}>{n}</div><div style={{ fontSize: 12, lineHeight: "16px", color: C.sMuted, marginTop: 2 }}>{l}</div></div>)}
          </div>
          <div style={{ height: 1, background: C.sLine, margin: "18px 0 14px" }} />
          <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
            <Label style={{ color: C.sMuted }}>Chapters</Label>
            <span className="mono" style={{ fontSize: 11, color: C.sMuted }}>{THEIR_BEATS.length} chapters · {tm(THEIR_SECS)}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${THEIR_BEATS.length}, minmax(0, 1fr))`, gap: 5 }}>
            {THEIR_BEATS.map((b, i) => (
              <div key={b.label} className="min-w-0">
                <img src={bdThumb(b.moments[0].thumb)} alt="" style={{ width: "100%", aspectRatio: "9 / 16", objectFit: "cover", borderRadius: 6, display: "block", background: "#1B1B19", boxShadow: i === sel ? `0 0 0 2px ${C.mint}` : undefined }} />
                <div className="clamp1" style={{ fontSize: 12, lineHeight: "16px", marginTop: 7, fontWeight: i === sel ? 600 : 500, color: i === sel ? C.mint : C.stone }}>{b.label}</div>
                <div className="mono" style={{ fontSize: 10.5, color: C.sMuted }}>{tm(b.start)}</div>
              </div>
            ))}
          </div>
          <div style={{ position: "relative", height: 12, marginTop: 16 }}>
            {THEIR_BEATS.map((b, i) => <span key={b.label} style={{ position: "absolute", left: sx(b.start) + 1, width: Math.max(2, sx(b.end - b.start) - 2), top: i === sel ? 1 : 3, height: i === sel ? 10 : 6, borderRadius: 3, background: i === sel ? C.mint : "rgba(247,247,242,.28)" }} />)}
            <span style={{ position: "absolute", left: sx(THEIR_BEATS[sel].start) - 6, top: 0, width: 12, height: 12, borderRadius: 99, background: C.stone }} />
          </div>
          <div style={{ position: "relative", height: 14, marginTop: 6 }}>
            {[0, 30, 60, 90, 120].map((t) => <span key={t} className="mono" style={{ position: "absolute", left: sx(t), fontSize: 10.5, color: C.sMuted }}>{tm(t)}</span>)}
            <span className="mono" style={{ position: "absolute", right: 0, fontSize: 10.5, color: C.sMuted }}>{tm(THEIR_SECS)}</span>
          </div>
        </Stage>
        <div className="card" style={{ padding: "16px 18px 18px" }}>
          <div className="flex items-center justify-between"><span style={{ fontSize: 15, fontWeight: 600 }}>Key moments</span><span className="t-tiny faint">{KEY.length} of {MOMENTS.length}</span></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", columnGap: 18, rowGap: 12, marginTop: 14 }}>
            {KEY.map((i) => {
              const m = MOMENTS[i];
              const b = THEIR_BEATS.find((x) => m.t >= x.start && m.t < x.end) ?? THEIR_BEATS[0];
              return (
                <div key={i} className="flex gap-3">
                  <img src={bdThumb(m.thumb)} alt="" style={{ width: 36, height: 64, objectFit: "cover", borderRadius: 6, flexShrink: 0, display: "block", background: C.warm }} />
                  <div className="min-w-0">
                    <div className="mono" style={{ fontSize: 11, lineHeight: "16px" }}>{tm(m.t)} <span style={{ color: C.faint }}>· {b.label}</span></div>
                    <div className="clamp1" style={{ fontSize: 13, lineHeight: "18px", marginTop: 3 }}>{m.what}</div>
                    {m.says && <div className="clamp1" style={{ fontSize: 12, lineHeight: "17px", color: C.muted, marginTop: 3 }}>“{m.says}”</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between" style={{ marginBottom: 10 }}><Label>How to make yours</Label><span className="t-tiny faint">Petri's pick: drawn, no camera, like theirs</span></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8 }}>
            {WAYS.map((w) => (
              <div key={w.id} className="card flex flex-col" style={{ padding: 12, borderRadius: 14, border: w.pick ? `1.5px solid ${C.forest}` : undefined, background: w.pick ? "#F3F7F4" : "#fff" }}>
                <div className="flex items-center justify-between">
                  <w.icon size={18} color={w.pick ? C.forest : C.ink} />
                  {w.pick && <span style={{ width: 18, height: 18, borderRadius: 99, background: C.forest, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Check size={10} weight="bold" color="#fff" /></span>}
                  {w.ai && <span style={{ fontSize: 10.5, fontWeight: 500, color: C.clay, border: "1px solid #E2CDB8", background: C.clayBg, borderRadius: 99, padding: "0 6px", lineHeight: "16px" }}>Made with AI</span>}
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, lineHeight: "18px", marginTop: 10 }}>{w.t}</div>
                <div style={{ fontSize: 12, lineHeight: "16px", color: C.muted, marginTop: 4 }}>{w.d}</div>
                <div style={{ flex: 1, minHeight: 8 }} />
                {w.cost && <span className="mono" style={{ fontSize: 11, color: C.muted }}>{w.cost}</span>}
              </div>
            ))}
          </div>
        </div>
      </>}
      right={<AskPetri
        msgs={[
          { who: "petri", body: <>
            <div>Mostly drawn characters, then number cards and charts. <b style={{ fontWeight: 600 }}>Nothing to film.</b></div>
            <div className="flex flex-col" style={{ gap: 3, marginTop: 8 }}>
              {KINDS.map(([id, name]) => <div key={id} className="flex justify-between" style={{ fontSize: 12 }}><span>{name.charAt(0).toUpperCase() + name.slice(1)}</span><span className="mono" style={{ color: C.muted }}>{kindCount(id)}</span></div>)}
            </div>
            <div className="t-tiny faint" style={{ marginTop: 4 }}>pictures out of {MOMENTS.length}</div>
          </> },
          { who: "petri", body: <>
            <div style={{ fontWeight: 600 }}>What repeats through it</div>
            <div className="flex flex-col" style={{ gap: 8, marginTop: 8 }}>
              {RECURS.map(([n, s]) => (
                <div key={n}>
                  <div className="flex justify-between" style={{ fontSize: 12 }}><span>{n}</span><span className="mono" style={{ color: C.muted }}>{Math.round(s * 100)}%</span></div>
                  <div style={{ height: 4, borderRadius: 4, background: C.warm, marginTop: 3 }}><div style={{ width: `${s * 100}%`, height: "100%", borderRadius: 4, background: C.ink }} /></div>
                </div>
              ))}
            </div>
            <div className="t-tiny faint" style={{ marginTop: 6 }}>share of the video</div>
          </> },
          { who: "petri", body: <>
            <div style={{ fontWeight: 600 }}>How it did</div>
            <div className="mono" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", rowGap: 6, columnGap: 12, marginTop: 8, fontSize: 12 }}>
              {([[k(THEIR.views), "views"], [k(THEIR.likes), "likes"], [k(THEIR.shares), "shares"], [k(THEIR.comments), "comments"]] as [string, string][]).map(([n, l]) => <span key={l}><span style={{ color: C.ink }}>{n}</span> <span style={{ color: C.faint }}>{l}</span></span>)}
            </div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>Averages {k(FIND.usual)} views a reel</div>
          </>, meta: `posted ${fmtDay(THEIR.posted)}` },
        ]}
        chips={[`Why ${times(FIND.over)} their average?`, "Keep it under 2 minutes", "Use Nummo's colours"]}
        placeholder="Ask about their video"
      />}
    />
  );
}

// ---------------------------------------------------------------- D15 · idea
const IDEA = D.make.idea;
const OUR_RULES = LINES.filter((l) => /^Rule (one|two|three|four|five|six)\b/i.test(l.says)).map((l) => l.says.replace(/^Rule \w+\.\s*/, "").replace(/\.$/, ""));
function Cell({ children, them, style }: { children: ReactNode; them?: boolean; style?: CSSProperties }) {
  return <div style={{ padding: "16px 18px", fontSize: 14, lineHeight: "21px", color: them ? C.muted : C.ink, borderTop: `1px solid ${C.line}`, ...style }}>{children}</div>;
}
const Kept = () => <span className="inline-flex items-center gap-1" style={{ fontSize: 12, fontWeight: 500, color: C.forest }}><Check size={12} weight="bold" />Kept</span>;
const Changed = ({ children = "Changed" }: { children?: ReactNode }) => <span style={{ fontSize: 11, fontWeight: 500, color: C.clay, background: C.clayBg, border: "1px solid #E2CDB8", borderRadius: 99, padding: "0 7px", lineHeight: "17px", whiteSpace: "nowrap" }}>{children}</span>;
const Caret = ({ dark }: { dark?: boolean }) => <span style={{ display: "inline-block", width: 2, height: "0.95em", background: dark ? C.mint : C.forest, verticalAlign: "-0.1em", marginLeft: 2 }} />;

export function MakeIdea() {
  const theirHook = MOMENTS[0].says;
  const lesson = String(IDEA.text).match(/teaches the same thing: (.*?)\. It keeps/)?.[1] ?? IDEA.text;
  const nummo = "Late and short: what is left to spend each day";
  const rows: { l: string; them: ReactNode; ours: ReactNode; edit?: boolean }[] = [
    { l: "The person", them: IDEA.theirs.setup, ours: <div className="flex flex-col gap-1"><Kept /><span>Alex and his $5,000</span></div> },
    { l: "The lesson", them: <span>{IDEA.theirs.proof}</span>, ours: <span>{lesson.charAt(0).toUpperCase() + lesson.slice(1)}<Caret /></span>, edit: true },
    { l: "The rules", them: <div className="flex flex-col" style={{ gap: 6 }}>{(IDEA.theirs.items as string[]).map((t, i) => <span key={i} style={{ textDecoration: i === 5 ? "line-through" : undefined }}>{t}</span>)}</div>,
      ours: <div className="flex flex-col" style={{ gap: 6 }}>{OUR_RULES.map((t, i) => <span key={i}>{i + 1}. {t}{i >= 4 && <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: 99, background: C.clay, marginLeft: 7, verticalAlign: "middle" }} />}</span>)}</div> },
    { l: "Nummo", them: "Not in it", ours: <span className="flex flex-col items-start gap-1"><Changed>New</Changed><span>{nummo}</span></span> },
    { l: "Also", them: "The spending, not income closer, and the comment ask", ours: <Kept /> },
  ];
  return (
    <Studio
      states={statesAt("idea")}
      hi={0}
      actions={<Btn arrow>Write the script</Btn>}
      center={<>
        <Stage style={{ padding: 28 }}>
          <Label style={{ color: C.sMuted }}>Their hook · said at 0:00</Label>
          <div className="serif" style={{ fontSize: 19, lineHeight: "26px", color: C.sMuted, marginTop: 8 }}>“{theirHook}”</div>
          <div style={{ height: 1, background: C.sLine, margin: "20px 0" }} />
          <div className="flex items-center justify-between"><Label style={{ color: C.mint }}>Your hook</Label><span className="t-tiny" style={{ color: C.sMuted }}>their caption's first line, said out loud</span></div>
          <div className="serif" style={{ fontSize: 32, lineHeight: "40px", marginTop: 10 }}>{HOOK}<Caret dark /></div>
          <div className="mono" style={{ fontSize: 11, color: C.sMuted, marginTop: 12 }}>{HOOK.length} characters · about {Math.round(OUR_BEATS[0].end)} s</div>
        </Stage>
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ display: "grid", gridTemplateColumns: "96px minmax(0, 1fr) minmax(0, 1fr)" }}>
            <div />
            <div style={{ padding: "14px 18px" }}><Label>Theirs</Label></div>
            <div style={{ padding: "14px 18px", background: "#FBFBF8" }}><Label style={{ color: C.forest }}>Yours · click to edit</Label></div>
            {rows.map((r) => (
              <div key={r.l} style={{ display: "contents" }}>
                <Cell style={{ fontWeight: 600, color: C.ink }}>{r.l}</Cell>
                <Cell them>{r.them}</Cell>
                <Cell style={{ background: r.edit ? "#fff" : "#FBFBF8", boxShadow: r.edit ? `inset 0 0 0 1.5px ${C.forest}` : undefined, borderRadius: r.edit ? 8 : 0, position: "relative" }}>
                  {r.ours}
                  {r.edit && <PencilSimple size={14} color={C.forest} style={{ position: "absolute", right: 10, top: 10 }} />}
                </Cell>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2" style={{ padding: "12px 18px", borderTop: `1px solid ${C.line}`, fontSize: 13, color: C.muted }}>
            <span style={{ width: 6, height: 6, borderRadius: 99, background: C.clay }} />Rules 5 and 6 changed, so there's no investing or retirement advice
          </div>
        </div>
      </>}
      right={<AskPetri
        msgs={[
          { who: "petri", body: <>Kept Alex, the $5,000, the six rules, the closer and the ask.</>, meta: `drafted ${fmtDay(IDEA.at)} · ${fmtTime(IDEA.at)}` },
          { who: "petri", body: <>Rule 5 saves instead of invests, and the freedom number is out. <b style={{ fontWeight: 600 }}>No investing advice.</b></> },
          { who: "petri", body: <>Nummo comes in late and short, in the last few seconds.</> },
        ]}
        chips={["Make the hook shorter", "Use a different example", "Mention the bill finder"]}
        placeholder="Ask for a change to the idea"
        versions={[{ tag: "1", what: "Drafted by Claude", meta: `${fmtDay(IDEA.at)} · ${fmtTime(IDEA.at)}`, on: true }]}
      />}
    />
  );
}

// ---------------------------------------------------------------- D16 · script (and D16b · script changed)
const OLD_LINE = "Rule two. Keep essentials around half.";
const NEW_LINE = "Rule two. Essentials, about half.";
export const CHANGED_CHARS = SCRIPT_CHARS - OLD_LINE.length + NEW_LINE.length; // 1,511: the whole script is read again
const INTENT: Record<string, string> = { Hook: "stop the scroll", Setup: "meet Alex and his problem", "Rule 1": "housing", "Rule 2": "essentials", "Rule 3": "fun money", "Rule 4": "emergency fund", "Rule 5": "saving", "Rule 6": "monthly spending", Payoff: "the key word, then Nummo", Ask: "get comments" };
/** Their sentences (joined across moments, timed by the moment each starts in), and for each of your lines the one it
 *  adapts: same beat, at least two shared words that matter. No match = a new line of yours. */
const THEIR_SENTENCES: { s: string; t: number; end: number }[] = (() => {
  const out: { s: string; t: number; end: number }[] = []; let cur = ""; let t0: number | null = null;
  for (const m of MOMENTS) for (const p of (m.says || "").split(/(?<=[.?!])\s+/)) {
    if (!p) continue; if (t0 == null) t0 = m.t; cur += (cur ? " " : "") + p;
    if (/[.?!]$/.test(p)) { out.push({ s: cur.trim(), t: t0, end: m.end }); cur = ""; t0 = null; }
  }
  if (cur && t0 != null) out.push({ s: cur.trim(), t: t0, end: THEIR_SECS });
  return out;
})();
const STOP = new Set("the and for you your that thats this with are but its from into just about here there have has was which what who how any all can out get they them".split(" "));
const words = (s: string) => s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9$ ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
const THEIR_LINE: ({ s: string; t: number } | null)[] = LINES.map((l) => {
  const tb = THEIR_BEATS[OUR_BEATS.findIndex((b) => b.label === l.beat)];
  const lw = new Set(words(l.says)); let best: { s: string; t: number } | null = null; let sc = 1;
  for (const x of THEIR_SENTENCES) { if (x.end <= tb.start + 1e-6 || x.t >= tb.end - 1e-6) continue; /* said, at least in part, inside the matching beat */ const ov = words(x.s).filter((w) => lw.has(w)).length; if (ov > sc) { sc = ov; best = x; } }
  return best;
});

function LengthMeter({ hi }: { hi: number }) {
  const IW = CW - 48; const LW = IW - 40;
  const px = LW / THEIR_SECS;
  const yT = 16, yY = 64, bh = 18;
  const seg = (s: number, e: number) => [s * px + 1, Math.max(2, (e - s) * px - 2)] as const;
  return (
    <svg width={IW} height={yY + bh + 18} viewBox={`0 0 ${IW} ${yY + bh + 18}`} style={{ display: "block", overflow: "visible" }}>
      {OUR_BEATS.map((b, i) => { const t = THEIR_BEATS[i]; return <polygon key={i} points={`${t.start * px + 1},${yT + bh} ${t.end * px - 1},${yT + bh} ${b.end * px - 1},${yY} ${b.start * px + 1},${yY}`} fill={i === hi ? "rgba(155,227,191,.22)" : "rgba(247,247,242,.05)"} />; })}
      {THEIR_BEATS.map((b, i) => { const [x, w] = seg(b.start, b.end); return <g key={i}><rect x={x} y={yT} width={w} height={bh} rx={4} fill={i === hi ? C.mint : "rgba(247,247,242,.2)"} />{fits(b.label, w) && <text x={x + 6} y={yT + 13} fontSize={10.5} fontFamily="JetBrains Mono" fill={i === hi ? C.ink : C.stone}>{b.label}</text>}</g>; })}
      {OUR_BEATS.map((b, i) => { const [x, w] = seg(b.start, b.end); return <g key={i}><rect x={x} y={yY} width={w} height={bh} rx={4} fill={i === hi ? C.mint : "rgba(247,247,242,.2)"} />{fits(b.label, w) && <text x={x + 6} y={yY + 13} fontSize={10.5} fontFamily="JetBrains Mono" fill={i === hi ? C.ink : C.stone}>{b.label}</text>}</g>; })}
      <text x={THEIR_BEATS[hi].start * px + 1} y={yT - 6} fontSize={10.5} fontFamily="JetBrains Mono" fill={C.mint}>their {THEIR_BEATS[hi].label}</text>
      <text x={OUR_BEATS[hi].start * px + 1} y={yY + bh + 14} fontSize={10.5} fontFamily="JetBrains Mono" fill={C.mint}>your {OUR_BEATS[hi].label}</text>
      <text x={0} y={yT - 6} fontSize={10.5} fontFamily="JetBrains Mono" fill={C.sMuted}>THEIRS</text>
      <text x={0} y={yY + bh + 14} fontSize={10.5} fontFamily="JetBrains Mono" fill={C.sMuted}>YOURS</text>
      <text x={THEIR_SECS * px + 6} y={yT + 14} fontSize={11} fontFamily="JetBrains Mono" fill={C.stone}>{tm(THEIR_SECS)}</text>
      <text x={OUR_SECS * px + 6} y={yY + 14} fontSize={11} fontFamily="JetBrains Mono" fill={C.mint}>{tm(OUR_SECS)}</text>
    </svg>
  );
}

export function MakeScript({ changed }: { changed?: boolean }) {
  const hi = 3; // Rule 2
  const shorter = Math.round(THEIR_SECS - OUR_SECS);
  return (
    <Studio
      states={changed ? statesAt("script", { voice: "update", board: "update", video: "update" }) : statesAt("script")}
      hi={hi}
      actions={changed ? <Btn cost={`${n2(CHANGED_CHARS)} characters`}>Update the rest</Btn> : <Btn arrow>Choose a voice</Btn>}
      banner={changed ? <UpdateBanner cost={`ElevenLabs ${n2(CHANGED_CHARS)} characters`}>You shortened rule 2's title. Voice, storyboard and video need an update.</UpdateBanner> : undefined}
      center={<>
        <Stage style={{ padding: "20px 24px 22px" }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 18 }}>
            <Label style={{ color: C.sMuted }}>Beat by beat, against theirs</Label>
            <span className="mono" style={{ fontSize: 11, color: C.sMuted }}>yours <span style={{ color: C.mint }}>{tm(OUR_SECS)}</span> · theirs {tm(THEIR_SECS)} · {shorter} s shorter</span>
          </div>
          <LengthMeter hi={hi} />
        </Stage>
        <div className="card" style={{ padding: "18px 22px 8px" }}>
          <div className="flex items-center gap-3">
            <span style={{ fontSize: 15, fontWeight: 600 }}>Script</span>
            <span className="mono" style={{ fontSize: 11, color: C.muted }}>{LINES.length} lines · {SCRIPT_WORDS} words · {n2(changed ? CHANGED_CHARS : SCRIPT_CHARS)} characters</span>
            <span className="t-small faint" style={{ marginLeft: "auto" }}>Click a line to edit</span>
          </div>
          {OUR_BEATS.map((b, i) => {
            const t = THEIR_BEATS[i];
            const ls = LINES.filter((l) => l.beat === b.label);
            const on = i === hi;
            return (
              <div key={b.label} style={{ padding: "13px 0 15px", borderTop: `1px solid ${C.line}`, marginTop: i ? 0 : 14 }}>
                <div className="flex items-center gap-2" style={{ marginBottom: 10 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, lineHeight: "20px", padding: "0 8px", borderRadius: 6, background: on ? C.ink : C.warm, color: on ? C.stone : C.ink }}>{b.label}</span>
                  <span style={{ fontSize: 13, color: C.muted }}>{INTENT[b.label]}</span>
                  <span className="mono" style={{ marginLeft: "auto", fontSize: 11, color: C.muted }}>{tm(b.start)}–{tm(b.end)}</span>
                  <span className="mono" style={{ fontSize: 11, color: C.faint }}>theirs {tm(t.start)}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "44px minmax(0, 1fr)", rowGap: 9 }}>
                  {ls.map((l) => {
                    const th = THEIR_LINE[l.n];
                    const edit = on && l.says === OLD_LINE;
                    return (
                      <Fragment key={l.n}>
                        <span className="mono" style={{ fontSize: 11, lineHeight: "23px", color: C.faint, paddingTop: edit ? 8 : 0 }}>{tm(l.start)}</span>
                        <div className="min-w-0">
                          {edit ? (
                            <div style={{ background: "#fff", boxShadow: `inset 0 0 0 1.5px ${C.forest}`, borderRadius: 10, padding: "8px 12px", margin: "0 0 0 -12px" }}>
                              <div className="flex items-start gap-2">
                                <span style={{ fontSize: 15, lineHeight: "23px", flex: 1 }}>{changed ? NEW_LINE : OLD_LINE}<Caret /></span>
                                <PencilSimple size={14} color={C.forest} style={{ marginTop: 5, flexShrink: 0 }} />
                              </div>
                              <div className="mono" style={{ fontSize: 11, lineHeight: "16px", marginTop: 4, color: changed ? C.clay : C.muted }}>
                                {changed ? `was “${OLD_LINE}” · ${OLD_LINE.length - NEW_LINE.length} characters fewer` : `${OLD_LINE.length} characters · Enter to save`}
                              </div>
                            </div>
                          ) : (
                            <div style={{ fontSize: 15, lineHeight: "23px" }}>
                              {l.says}
                              {!th && <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 500, color: C.forest, background: "#E6F0EA", borderRadius: 99, padding: "1px 7px", whiteSpace: "nowrap", verticalAlign: "1px" }}>New</span>}
                            </div>
                          )}
                          {th && <div className="clamp1" style={{ fontSize: 12.5, lineHeight: "18px", color: C.faint, marginTop: 1 }}><span className="mono" style={{ fontSize: 10.5, marginRight: 6 }}>THEIRS {tm(th.t)}</span>{th.s}</div>}
                        </div>
                      </Fragment>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </>}
      right={<AskPetri
        msgs={changed ? [
          { who: "petri", body: <>Rule 2's card fits on one line now.</> },
          { who: "petri", body: <>Lyan reads the whole script again, then the storyboard and video follow.</>, cost: `${n2(CHANGED_CHARS)} characters`, meta: "ElevenLabs" },
        ] : [
          { who: "petri", body: <>{LINES.length} lines, {SCRIPT_WORDS} words. About {tm(OUR_SECS)}, {shorter} s shorter than theirs.</>, meta: `written ${fmtDay(D.make.script.at)} · ${fmtTime(D.make.script.at)}` },
          { who: "petri", body: <>Every beat matches one of theirs, in the same order. Their freedom number is out.</> },
        ]}
        chips={["Shorten rule 4", "Tighter setup", "Plainer words"]}
        placeholder="Ask for a change to the script"
        style={{ flex: "none" }}
        versions={changed
          ? [{ tag: "2", what: "Rule 2's title, shorter", meta: "just now", on: true }, { tag: "1", what: "Written from the idea", meta: fmtTime(D.make.script.at) }]
          : [{ tag: "1", what: "Written from the idea", meta: `${fmtDay(D.make.script.at)} · ${fmtTime(D.make.script.at)}`, on: true }]}
      />}
    />
  );
}

// ---------------------------------------------------------------- D17 · voice (and D17b · voiced)
// The two voices Petri used are real (D.make.voice, D.make.voices); the rest are ElevenLabs' own library voices.
const VOICES: { name: string; st: string; on?: boolean }[] = [
  { name: VOICE.name, st: "Yours", on: true },
  ...(D.make.voices as { name: string }[]).map((v) => ({ name: v.name, st: "Hook tried" })),
  { name: "Sarah - Mature, Reassuring, Confident", st: "Sample" },
  { name: "Liam - Energetic, Social Media Creator", st: "Sample" },
  { name: "Alice - Clear, Engaging Educator", st: "Sample" },
  { name: "Will - Relaxed Optimist", st: "Sample" },
];
const HOOK_END = OUR_BEATS[0].end; // 3.6 s
const HOOK_WORDS = (() => { const ws = HOOK.split(" "); const tot = HOOK.length + 1; let c = 0; return ws.map((w) => { const s = (c / tot) * HOOK_END; c += w.length + 1; return { w, s }; }); })();
function PlayDot({ on, s = 32, dark }: { on?: boolean; s?: number; dark?: boolean }) {
  return <span style={{ width: s, height: s, borderRadius: 99, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", background: on ? (dark ? C.mint : C.ink) : dark ? C.stone : "#fff", border: on || dark ? undefined : `1px solid ${C.strong}` }}>{on ? <Pause size={s * 0.42} weight="fill" color={dark ? C.ink : C.mint} /> : <Play size={s * 0.4} weight="fill" color={C.ink} style={{ marginLeft: 2 }} />}</span>;
}

export function MakeVoice() {
  const IW = CW - 56;
  const played = 2.3;
  return (
    <Studio
      states={statesAt("voice")}
      hi={0}
      actions={<Btn cost={`${n2(VOICE.chars)} characters`}>Voice it</Btn>}
      center={<>
        <div className="card" style={{ padding: 16 }}>
          <div className="flex items-center justify-between" style={{ margin: "0 4px 10px" }}><Label>Voices</Label><span className="t-tiny faint">your ElevenLabs</span></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 6 }}>
            {VOICES.map((v) => (
              <div key={v.name} className="flex items-center gap-2.5" style={{ height: 56, padding: "0 12px", borderRadius: 12, background: v.on ? "#F3F7F4" : "transparent", boxShadow: v.on ? `inset 0 0 0 1.5px ${C.forest}` : `inset 0 0 0 1px ${C.line}` }}>
                <PlayDot />
                <div className="min-w-0 flex-1">
                  <div style={{ fontSize: 14, fontWeight: 600, lineHeight: "18px" }}>{shortVoice(v.name)}</div>
                  <div className="clamp1" style={{ fontSize: 12, color: C.muted, lineHeight: "16px" }}>{voiceDesc(v.name)}</div>
                </div>
                <span className="mono" style={{ fontSize: 11, color: v.on ? C.forest : C.faint }}>{v.st}</span>
              </div>
            ))}
          </div>
        </div>
        <Stage style={{ padding: 28 }}>
          <Ascii name="chat" size={360} style={{ right: -120, top: -90 }} opacity={0.08} />
          <div className="flex items-center justify-between"><Label style={{ color: C.mint }}>{shortVoice(VOICE.name)} · your hook</Label><span className="mono" style={{ fontSize: 11, color: C.sMuted }}>{HOOK.length} characters · ElevenLabs</span></div>
          <div className="serif" style={{ fontSize: 26, lineHeight: "33px", marginTop: 12, maxWidth: 440 }}>“{HOOK}”</div>
          <div className="flex items-center gap-3" style={{ marginTop: 24 }}>
            <PlayDot on dark s={40} />
            <div style={{ position: "relative", flex: 1 }}>
              <Wave w={IW - 56} h={44} from={0} to={HOOK_END} played={played} bar={3} gap={2} />
            </div>
          </div>
          <div style={{ position: "relative", height: 16, marginLeft: 52, marginTop: 6 }}>
            {HOOK_WORDS.map((x, i) => <span key={i} style={{ position: "absolute", left: (x.s / HOOK_END) * (IW - 56), fontSize: 11, color: x.s <= played ? C.stone : C.sMuted, whiteSpace: "nowrap" }}>{x.w}</span>)}
          </div>
          <div className="mono flex justify-between" style={{ fontSize: 11, color: C.sMuted, marginTop: 14, marginLeft: 52 }}><span>{tm(played)} / {tm(HOOK_END)}</span><span>Read the hook again · {HOOK.length} characters</span></div>
        </Stage>
        <div className="card" style={{ padding: "6px 20px" }}>
          {[
            { st: "done", t: "Listen to samples", c: "" },
            { st: "done", t: `Try ${shortVoice(VOICE.name)} on your hook`, c: `${HOOK.length} characters` },
            { st: "next", t: "Voice the whole script", c: `${n2(VOICE.chars)} characters` },
          ].map((r, i) => (
            <div key={r.t} className="flex items-center gap-3" style={{ height: 48, borderTop: i ? `1px solid ${C.line}` : undefined }}>
              {r.st === "done" ? <span style={{ width: 20, height: 20, borderRadius: 99, background: C.forest, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Check size={11} weight="bold" color="#fff" /></span> : <span className="mono" style={{ width: 20, height: 20, borderRadius: 99, background: C.ink, color: C.stone, fontSize: 11, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>3</span>}
              <span style={{ fontSize: 14, fontWeight: r.st === "next" ? 600 : 500 }}>{r.t}</span>
              <span className="mono" style={{ marginLeft: "auto", fontSize: 12, color: C.ink }}>{r.c}</span>
            </div>
          ))}
        </div>
      </>}
      right={<AskPetri
        msgs={[
          { who: "petri", body: <>Each hook try used {HOOK.length} characters.</> },
          { who: "petri", body: <>You picked {shortVoice(VOICE.name)} after trying {shortVoice(D.make.voices[0].name)} on the hook.</> },
          { who: "petri", body: <>The whole script is {n2(VOICE.chars)} characters, about {tm(OUR_SECS)} read aloud.</> },
        ]}
        chips={["Slower", "Warmer", `Try ${shortVoice(D.make.voices[0].name)} again`]}
        placeholder="Ask for a change to the voice"
        versions={[{ tag: "Hook", what: shortVoice(VOICE.name), meta: `${HOOK.length} characters`, on: true }, { tag: "Hook", what: shortVoice(D.make.voices[0].name), meta: `${HOOK.length} characters` }]}
      />}
    />
  );
}

const Q_FRAME = FRAMES.find((f) => /\?$/.test(f.says) && f.beat === "Hook"); // "The lack of a plan is?": heard as a question
const Q_LINE = LINES.find((l) => Q_FRAME && l.says.startsWith(Q_FRAME.says.replace(/\?$/, "").slice(0, 12)));
export function MakeVoiceDone() {
  const IW = CW - 48;
  const win: [number, number] = [0, 6];
  const pxo = IW / OUR_SECS;
  const pxz = IW / (win[1] - win[0]);
  const maxB = Math.max(...THEIR_BEATS.map((b) => b.end - b.start), ...OUR_BEATS.map((b) => b.end - b.start));
  return (
    <Studio
      states={statesAt("voice")}
      hi={null}
      actions={<Btn arrow>Draw the storyboard</Btn>}
      center={<>
        <div className="card flex items-center gap-3" style={{ padding: "12px 16px" }}>
          <PlayDot />
          <div className="min-w-0 flex-1"><div style={{ fontSize: 14, fontWeight: 600 }}>{shortVoice(VOICE.name)} · {voiceDesc(VOICE.name)}</div><div className="mono" style={{ fontSize: 11, color: C.muted }}>ElevenLabs · {n2(VOICE.chars)} characters · {tm(OUR_SECS)}</div></div>
          <Btn kind="ghost" size="sm">Change voice</Btn>
        </div>
        <Stage style={{ padding: 24 }}>
          <div className="flex items-center justify-between"><Label style={{ color: C.mint }}>{shortVoice(VOICE.name)} read the whole script</Label><span className="mono" style={{ fontSize: 11, color: C.sMuted }}>{tm(OUR_SECS)} · {SCRIPT_WORDS} words</span></div>
          <div style={{ position: "relative", height: 16, marginTop: 18 }}>
            {OUR_BEATS.map((b) => { const w = (b.end - b.start) * pxo; return <span key={b.label} className="mono clamp1" style={{ position: "absolute", left: b.start * pxo, width: w, fontSize: 10.5, lineHeight: "16px", color: C.sMuted, paddingLeft: 4, borderLeft: `1px solid ${C.sLine}` }}>{fits(b.label, w) ? b.label : ""}</span>; })}
          </div>
          <div style={{ position: "relative", marginTop: 4 }}>
            <Wave w={IW} h={40} played={win[1]} bar={2} gap={1} color="rgba(247,247,242,.34)" />
            <span style={{ position: "absolute", left: 0, top: -3, width: win[1] * pxo, bottom: -3, borderRadius: 6, boxShadow: `inset 0 0 0 1.5px ${C.mint}` }} />
          </div>
          <div style={{ marginTop: 22, padding: 16, borderRadius: 14, background: "rgba(247,247,242,.05)", border: `1px solid ${C.sLine}` }}>
            <div className="mono flex justify-between" style={{ fontSize: 10.5, color: C.sMuted, marginBottom: 8 }}>{[0, 1, 2, 3, 4, 5, 6].map((t) => <span key={t}>{tm(t)}</span>)}</div>
            <Wave w={IW - 32} h={64} from={win[0]} to={win[1]} played={2.4} bar={3} gap={2} />
            <div style={{ position: "relative", height: 36, marginTop: 8 }}>
              {WORDS.filter((w) => w.start >= win[0] && w.start < win[1]).map((w, i) => {
                const q = Q_FRAME && w.frame === Q_FRAME.i && /\?$/.test(w.w);
                return <span key={i} style={{ position: "absolute", left: ((w.start - win[0]) / (win[1] - win[0])) * (IW - 32), top: i % 2 ? 18 : 0, fontSize: 12, lineHeight: "16px", whiteSpace: "nowrap", color: q ? C.ink : w.start < 2.4 ? C.stone : C.sMuted, background: q ? "#E9C9AE" : undefined, borderRadius: 4, padding: q ? "0 4px" : 0 }}>{w.w}</span>;
              })}
            </div>
          </div>
          <div className="mono flex justify-between" style={{ fontSize: 11, color: C.sMuted, marginTop: 12 }}><span>0:02 / {tm(OUR_SECS)}</span><span style={{ color: "#E9C9AE" }}>“is?” sounds like a question</span></div>
        </Stage>
        <div className="card" style={{ padding: "16px 20px" }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 8 }}><Label>Each beat, timed by the voice</Label><span className="t-tiny faint"><span style={{ color: C.forest }}>■</span> yours <span style={{ color: C.strong, marginLeft: 8 }}>■</span> theirs</span></div>
          {OUR_BEATS.map((b, i) => {
            const t = THEIR_BEATS[i]; const W = 150;
            return (
              <div key={b.label} className="flex items-center gap-3" style={{ height: 24 }}>
                <span style={{ width: 60, fontSize: 13, fontWeight: 500 }}>{b.label}</span>
                <span className="flex flex-col" style={{ width: W, gap: 2 }}>
                  <span style={{ height: 5, borderRadius: 3, width: ((b.end - b.start) / maxB) * W, background: C.forest }} />
                  <span style={{ height: 5, borderRadius: 3, width: ((t.end - t.start) / maxB) * W, background: C.strong }} />
                </span>
                <span className="mono" style={{ fontSize: 11, width: 50 }}>{(b.end - b.start).toFixed(1)} s</span>
                <span className="mono" style={{ fontSize: 11, color: C.faint, width: 60 }}>{(t.end - t.start).toFixed(1)} s</span>
                <span className="mono" style={{ fontSize: 11, color: C.faint, marginLeft: "auto" }}>{b.frames.length} frames</span>
              </div>
            );
          })}
        </div>
      </>}
      right={<AskPetri
        msgs={[
          { who: "petri", body: <>{shortVoice(VOICE.name)} read all {LINES.length} lines in {tm(OUR_SECS)}. The storyboard takes its timing from this.</>, cost: `${n2(VOICE.chars)} characters`, meta: "ElevenLabs" },
          { who: "petri", body: <>Line 2 ends like a question: <span className="mono" style={{ fontSize: 12, background: C.clayBg, color: C.clay, padding: "0 4px", borderRadius: 4 }}>{Q_FRAME?.says}</span></> },
        ]}
        chips={[`Read line 2 again · ${Q_LINE?.says.length ?? 22} characters`, "Slower in rule 4", "More energy on the hook"]}
        placeholder="Ask for a change to the voice"
        versions={[{ tag: "Full", what: `${shortVoice(VOICE.name)} · whole script`, meta: tm(OUR_SECS), on: true }, { tag: "Hook", what: shortVoice(VOICE.name), meta: `${HOOK.length} ch` }, { tag: "Hook", what: shortVoice(D.make.voices[0].name), meta: `${HOOK.length} ch` }]}
      />}
    />
  );
}

// ---------------------------------------------------------------- D18 · storyboard
export const SEL = 43; // frame 44: "Every dollar you don't need to spend brings freedom closer."
export const AI_PRICE = "$0.04"; // one fal still (assumed list price; data has no fal quote)
export const AI_IDEA = "Alex on a path toward the sunrise, drawn in your look";

/** Pace: their 101 moments against your 55 frames, on one time scale. */
export function Density({ w, sel = SEL, compact }: { w: number; sel?: number; compact?: boolean }) {
  const LBL = compact ? 46 : 52, TXT = compact ? 0 : 92;
  const LW = w - LBL - TXT - (compact ? 10 : 20);
  const px = LW / THEIR_SECS;
  const f = FRAMES[sel]; const m = theirsFor(f);
  const rows = [
    { l: "Theirs", ticks: MOMENTS.map((x) => x.t), end: THEIR_SECS, c: "rgba(247,247,242,.62)", a: `${MOMENTS.length} moments`, b: `one every ${STATS.avgShot} s` },
    { l: "Yours", ticks: FRAMES.map((x) => x.start), end: OUR_SECS, c: C.mint, a: `${FRAMES.length} frames`, b: `one every ${(OUR_SECS / FRAMES.length).toFixed(1)} s` },
  ];
  const H = 24, G = 18;
  return (
    <div className="flex" style={{ gap: 10 }}>
      {<div className="flex flex-col" style={{ width: LBL, gap: G, flexShrink: 0 }}>{rows.map((r) => <span key={r.l} className="mono" style={{ height: H, lineHeight: `${H}px`, fontSize: 10.5, color: r.l === "Yours" ? C.mint : C.sMuted }}>{r.l.toUpperCase()}</span>)}</div>}
      <svg width={LW} height={H * 2 + G} viewBox={`0 0 ${LW} ${H * 2 + G}`} style={{ display: "block", overflow: "visible", flexShrink: 0 }}>
        {rows.map((r, j) => (
          <g key={r.l} transform={`translate(0 ${j * (H + G)})`}>
            <rect x={0} y={H / 2 - 0.5} width={r.end * px} height={1} fill="rgba(247,247,242,.18)" />
            {r.ticks.map((t, i) => <rect key={i} x={t * px} y={3} width={1.5} height={H - 6} rx={0.75} fill={r.c} />)}
          </g>
        ))}
        <path d={`M ${m.t * px} ${H} C ${m.t * px} ${H + G / 2 + 4}, ${f.start * px} ${H + G / 2 - 4}, ${f.start * px} ${H + G}`} stroke={C.lav} strokeWidth={1.5} fill="none" strokeDasharray="3 3" />
        <circle cx={m.t * px} cy={H / 2} r={4} fill={C.lav} />
        <circle cx={f.start * px} cy={H + G + H / 2} r={4} fill={C.lav} />
      </svg>
      {!compact && <div className="flex flex-col" style={{ width: TXT, gap: G }}>
        {rows.map((r) => <div key={r.l} className="mono" style={{ height: H, fontSize: 10.5, lineHeight: "12px", whiteSpace: "nowrap" }}><div style={{ color: r.l === "Yours" ? C.mint : C.stone }}>{r.a}</div><div style={{ color: C.sMuted }}>{r.b}</div></div>)}
      </div>}
    </div>
  );
}

/** The 55 stills, grouped by beat (a labelled bar above each beat's run of frames). */
export function BoardGrid({ cols, sel = SEL, gap = 6, meta = true, from = 0 }: { cols: number; sel?: number; gap?: number; meta?: boolean; from?: number }) {
  const shade = ["rgba(247,247,242,.55)", "rgba(247,247,242,.22)"];
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, columnGap: gap, rowGap: 10 }}>
      {FRAMES.slice(from).map((f, idx) => {
        const bi = OUR_BEATS.findIndex((b) => b.frames.includes(f));
        const first = OUR_BEATS[bi].frames[0] === f;
        const isSel = f.i === sel;
        return (
          <div key={f.i} title={`${f.i + 1} · ${f.scene} · ${f.says}`} style={{ minWidth: 0 }}>
            <div style={{ position: "relative", height: 14 }}>
              {(first || idx % cols === 0) && <span className="mono" style={{ position: "absolute", left: 0, top: 0, fontSize: 9.5, lineHeight: "10px", color: first ? C.stone : C.sMuted, whiteSpace: "nowrap", zIndex: 1 }}>{first || idx === 0 ? OUR_BEATS[bi].label : ""}</span>}
              <span style={{ position: "absolute", left: 0, right: -gap, bottom: 0, height: 2, background: shade[bi % 2], borderRadius: first ? "2px 0 0 2px" : 0 }} />
            </div>
            <div style={{ position: "relative", marginTop: 4, borderRadius: 6, overflow: "hidden", aspectRatio: "9 / 16", boxShadow: isSel ? `0 0 0 2px ${C.lav}` : undefined }}>
              <img src={still(f.i)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              {isSel && <span style={{ position: "absolute", right: 3, top: 3, width: 18, height: 18, borderRadius: 99, background: C.lav, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Sparkle size={11} weight="fill" color={C.ink} /></span>}
            </div>
            {meta && <div className="mono flex justify-between" style={{ fontSize: 10, lineHeight: "14px", marginTop: 3, color: C.sMuted }}><span style={{ color: isSel ? C.lav : C.stone }}>{f.i + 1}</span><span>{tm(f.start)}</span></div>}
          </div>
        );
      })}
    </div>
  );
}

export function FrameDetail({ sel = SEL }: { sel?: number }) {
  const f = FRAMES[sel]; const m = theirsFor(f);
  return (
    <div className="card" style={{ padding: 16 }}>
      <div className="flex items-center gap-2">
        <span style={{ fontSize: 15, fontWeight: 600 }}>Frame {f.i + 1}</span>
        <span className="mono" style={{ fontSize: 11, color: C.muted }}>{tm(f.start)}–{tm(f.end)} · {(f.end - f.start).toFixed(1)} s</span>
        <span className="mono" style={{ marginLeft: "auto", fontSize: 11, padding: "1px 8px", borderRadius: 99, background: C.warm, color: C.muted }}>{f.scene}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 104px)", gap: 14, marginTop: 12 }}>
        {[{ src: still(f.i), l: "Yours", r: OUR_BEATS[OUR_BEATS.findIndex((b) => b.frames.includes(f))].label }, { src: bdThumb(m.thumb), l: "Theirs here", r: tm(m.t) }].map((x) => (
          <div key={x.l}>
            <img src={x.src} alt="" style={{ width: "100%", aspectRatio: "9 / 16", objectFit: "cover", borderRadius: 10, display: "block", border: `1px solid ${C.line}` }} />
            <div className="flex justify-between" style={{ marginTop: 6, fontSize: 12, fontWeight: 500 }}><span>{x.l}</span><span className="mono" style={{ fontSize: 11, color: C.faint }}>{x.r}</span></div>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 14, lineHeight: "20px", marginTop: 12 }}>“{f.says}”</div>
      <div className="t-small muted clamp1" style={{ marginTop: 4 }}>Theirs: {m.what}</div>
      <div style={{ marginTop: 14, padding: 14, borderRadius: 14, background: C.lav }}>
        <div className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 600 }}><Sparkle size={15} weight="fill" />AI shot · Petri's proposal</div>
        <div style={{ fontSize: 13, lineHeight: "19px", marginTop: 6 }}>{AI_IDEA}.</div>
        <div className="t-tiny" style={{ marginTop: 4, color: "#3A3A52" }}>One picture from fal, moved by Remotion</div>
        <div className="flex items-center gap-2" style={{ marginTop: 10 }}>
          <Btn kind="secondary" size="sm" icon={<Sparkle size={13} />} cost={AI_PRICE}>Make it</Btn>
          <Btn kind="ghost" size="sm">Skip</Btn>
        </div>
      </div>
    </div>
  );
}

export const BOARD_CHIPS = ["Fix titles in 14, 18", "Spell Nummo in 48"];
export function MakeBoard() {
  return (
    <Studio
      states={statesAt("board")}
      hi={THEIR_BEATS.findIndex((_, i) => OUR_BEATS[i].frames.some((f) => f.i === SEL))}
      actions={<Btn arrow>Make the video</Btn>}
      center={<>
        <Stage style={{ padding: "20px 20px 22px", flex: 1 }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
            <Label style={{ color: C.sMuted }}>{FRAMES.length} frames, timed to {shortVoice(VOICE.name)}'s voice</Label>
            <span className="mono" style={{ fontSize: 11, color: C.sMuted }}>{tm(OUR_SECS)}</span>
          </div>
          <Density w={CW - 40} />
          <div style={{ height: 1, background: C.sLine, margin: "18px 0 12px" }} />
          <BoardGrid cols={10} />
        </Stage>
      </>}
      right={<>
        <FrameDetail />
        <AskPetri
          msgs={[]}
          top={<div className="flex flex-col" style={{ gap: 14 }}><ChangeThread compact /></div>}
          chips={BOARD_CHIPS}
          placeholder="Ask for a change to any frame"
        />
      </>}
    />
  );
}

// ---------------------------------------------------------------- D19 · your video (and D19b · rendering)
const TRACKS: { id: string; l: string; icon: typeof FilmStrip; h: number }[] = [
  { id: "frames", l: "Frames", icon: FilmStrip, h: 44 },
  { id: "voice", l: "Voice", icon: Waveform, h: 24 },
  { id: "captions", l: "Captions", icon: ClosedCaptioning, h: 22 },
  { id: "music", l: "Music", icon: MusicNotes, h: 22 },
];
export function Timeline({ w, from = 0, to = OUR_SECS, drawn, head = 0, labels = true, fh = 44 }: { w: number; from?: number; to?: number; drawn?: number; head?: number; labels?: boolean; fh?: number }) {
  const TR = TRACKS.map((t, i) => (i === 0 ? { ...t, h: fh } : t));
  const LW = labels ? 78 : 0;
  const tw = w - LW;
  const sx = (t: number) => ((t - from) / (to - from)) * tw;
  const span = to - from;
  const step = span <= 12 ? 1 : span <= 40 ? 5 : 15;
  const ticks: number[] = []; for (let t = Math.ceil(from / step) * step; t <= to + 1e-6; t += step) ticks.push(t);
  const inWin = (s: number, e: number) => e > from && s < to;
  const full = from === 0 && to === OUR_SECS;
  const music = D.make.music;
  const cell = (s: number, e: number): CSSProperties => ({ position: "absolute", left: Math.max(0, sx(s)), width: Math.max(1, Math.min(tw, sx(e)) - Math.max(0, sx(s))) });
  return (
    <div>
      <div className="flex" style={{ height: 18, marginBottom: 4 }}>
        <div style={{ width: LW }} />
        <div style={{ position: "relative", flex: 1 }}>
          {ticks.filter((t) => t === to || sx(to) - sx(t) > 62).map((t) => <span key={t} className="mono" style={{ position: "absolute", left: sx(t), fontSize: 10, color: C.sMuted, transform: t === to ? "translateX(-100%)" : undefined }}>{tm(t)}</span>)}
        </div>
      </div>
      <div className="flex" style={{ position: "relative" }}>
        {labels && <div className="flex flex-col" style={{ width: LW, gap: 6 }}>
          {TR.map((t) => <div key={t.id} className="flex items-center gap-1.5" style={{ height: t.h, fontSize: 11, color: C.sMuted }}><t.icon size={13} />{t.l}</div>)}
        </div>}
        <div className="flex flex-col" style={{ position: "relative", flex: 1, gap: 6, overflow: "hidden" }}>
          <div style={{ position: "relative", height: TR[0].h }}>
            {FRAMES.filter((f) => inWin(f.start, f.end)).map((f) => {
              const st = drawn == null ? "done" : f.i < drawn ? "done" : f.i === drawn ? "now" : "todo";
              return (
                <div key={f.i} style={{ ...cell(f.start, f.end), top: 0, bottom: 0, borderRadius: 4, overflow: "hidden", padding: "0 1px" }}>
                  <div style={{ width: "100%", height: "100%", borderRadius: 4, overflow: "hidden", position: "relative", background: st === "todo" ? "transparent" : "#1B1B19", boxShadow: st === "todo" ? "inset 0 0 0 1px rgba(247,247,242,.16)" : st === "now" ? `inset 0 0 0 1.5px ${C.mint}` : undefined }}>
                    {st !== "todo" && <img src={still(f.i)} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 30%", opacity: st === "now" ? 0.55 : 1 }} />}
                    {!full && <span className="mono" style={{ position: "absolute", left: 3, bottom: 2, fontSize: 9, color: C.ink, background: "rgba(255,255,255,.85)", borderRadius: 3, padding: "0 3px" }}>{f.i + 1}</span>}
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ position: "relative", height: TR[1].h }}>
            {full ? <Wave w={tw} h={TR[1].h} bar={1.5} gap={1} color="rgba(155,227,191,.55)" />
              : WORDS.filter((x) => inWin(x.start, x.end)).map((x, i) => <span key={i} className="clamp1" style={{ ...cell(x.start, x.end), top: 0, bottom: 0, borderRadius: 4, background: "rgba(155,227,191,.16)", boxShadow: "inset 0 0 0 1px rgba(155,227,191,.3)", fontSize: 10, lineHeight: `${TR[1].h}px`, color: C.mint, padding: "0 3px", marginRight: 1 }}>{x.w}</span>)}
          </div>
          <div style={{ position: "relative", height: TR[2].h }}>
            {CAPTIONS.filter((x) => inWin(x.start, x.end)).map((x, i) => {
              const f = FRAMES.find((fr) => x.start >= fr.start && x.start < fr.end);
              const todo = drawn != null && f && f.i >= drawn;
              return <span key={i} className="clamp1" style={{ ...cell(x.start, x.end), top: 2, bottom: 2, borderRadius: 99, background: todo ? "transparent" : C.stone, boxShadow: todo ? "inset 0 0 0 1px rgba(247,247,242,.16)" : undefined, fontSize: 9.5, lineHeight: `${TR[2].h - 4}px`, color: C.ink, padding: "0 5px", fontWeight: 600 }}>{full ? "" : x.text}</span>;
            })}
          </div>
          <div style={{ position: "relative", height: TR[3].h, borderRadius: 4, overflow: "hidden", background: "rgba(197,197,251,.14)", boxShadow: "inset 0 0 0 1px rgba(197,197,251,.3)" }}>
            <Wave w={tw} h={TR[3].h} from={from} to={to} bar={2} gap={2} color="rgba(197,197,251,.35)" />
            <span className="mono" style={{ position: "absolute", left: 4, top: 4, fontSize: 9.5, lineHeight: `${TR[3].h - 8}px`, color: C.lav, background: "#1A1A2A", borderRadius: 3, padding: "0 4px" }}>{music.name}</span>
          </div>
          {head != null && head >= from && head <= to && <span style={{ position: "absolute", left: sx(head), top: -6, bottom: -4, width: 2, background: C.stone, borderRadius: 2 }}><span style={{ position: "absolute", left: -4, top: 0, width: 10, height: 10, borderRadius: 3, background: C.stone }} /></span>}
        </div>
      </div>
      {!full && (
        <div className="flex items-center" style={{ marginTop: 12 }}>
          <div style={{ width: LW }} className="mono"><span style={{ fontSize: 10, color: C.sMuted }}>Whole video</span></div>
          <div style={{ position: "relative", flex: 1, height: 16 }}>
            {FRAMES.map((f) => <span key={f.i} style={{ position: "absolute", left: (f.start / OUR_SECS) * tw + 0.5, width: Math.max(1, ((f.end - f.start) / OUR_SECS) * tw - 1), top: 3, bottom: 3, borderRadius: 2, background: "rgba(247,247,242,.2)" }} />)}
            <span style={{ position: "absolute", left: (from / OUR_SECS) * tw, width: ((to - from) / OUR_SECS) * tw, top: 0, bottom: 0, borderRadius: 4, boxShadow: `inset 0 0 0 1.5px ${C.stone}` }} />
            <span className="mono" style={{ position: "absolute", right: 0, top: -14, fontSize: 10, color: C.sMuted }}>{tm(OUR_SECS)}</span>
          </div>
        </div>
      )}
      {(
        <div className="flex" style={{ marginTop: full ? 10 : 6 }}>
          <div style={{ width: LW }} />
          <div style={{ position: "relative", flex: 1, height: 14 }}>
            {OUR_BEATS.map((bt, i) => {
              const nx = i + 1 < OUR_BEATS.length ? OUR_BEATS[i + 1].start : OUR_SECS;
              const bw = ((nx - bt.start) / OUR_SECS) * tw;
              return <span key={bt.label} className="mono" style={{ position: "absolute", left: (bt.start / OUR_SECS) * tw, width: bw, fontSize: 9.5, lineHeight: "14px", color: C.sMuted, borderLeft: `1px solid ${C.sLine}`, paddingLeft: 3, whiteSpace: "nowrap", overflow: "hidden" }}>{bw > bt.label.length * 6 + 8 ? bt.label : ""}</span>;
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function Player({ w, poster = still(0), children, chrome = true }: { w: number; poster?: string; children?: ReactNode; chrome?: boolean }) {
  const h = Math.round((w * 16) / 9);
  return (
    <div style={{ width: w, height: h, borderRadius: 16, overflow: "hidden", position: "relative", flexShrink: 0, background: "#1B1B19", boxShadow: "0 0 0 1px rgba(247,247,242,.12), 0 24px 48px -16px rgba(0,0,0,.6)" }}>
      <img src={poster} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
      {chrome && <>
        <span style={{ position: "absolute", left: "50%", top: "46%", transform: "translate(-50%,-50%)", width: 64, height: 64, borderRadius: 99, background: "rgba(11,12,10,.62)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Play size={26} weight="fill" color="#fff" style={{ marginLeft: 3 }} /></span>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "28px 14px 12px", background: "linear-gradient(180deg, rgba(11,12,10,0), rgba(11,12,10,.7))" }}>
          <div style={{ height: 3, borderRadius: 3, background: "rgba(255,255,255,.3)" }}><div style={{ width: 0, height: "100%", background: "#fff" }} /></div>
          <div className="mono flex justify-between" style={{ fontSize: 11, color: "#fff", marginTop: 6 }}><span>0:00</span><span>{tm(OUR_SECS)}</span></div>
        </div>
      </>}
      {children}
    </div>
  );
}

function CaptionCard() {
  const tags = (D.brief.hashtags as string[]).slice(0, 4).map((h) => `#${h}`).join(" ");
  return (
    <div className="card" style={{ padding: 18 }}>
      <div className="flex items-center justify-between"><Label>Caption to post</Label><Btn kind="secondary" size="sm" icon={<Copy size={14} />}>Copy</Btn></div>
      <div style={{ fontSize: 14, lineHeight: "21px", marginTop: 10 }}>{D.make.script.caption}</div>
      <div className="mono" style={{ fontSize: 11, color: C.muted, marginTop: 8 }}>{tags}</div>
    </div>
  );
}

const FACTS: [string, string][] = [
  ["Length", `${tm(VIDEO.secs)} · theirs ${tm(THEIR_SECS)}`],
  ["Size", "1080×1920"],
  ["File", `${mb(VIDEO.bytes)} · mp4`],
  ["Made", `in ${tm(VIDEO.ms / 1000)} on this Mac`],
];
export function MakeVideo() {
  const IW = CW - 48;
  return (
    <Studio
      states={statesAt("video")}
      hi={null}
      actions={<><Btn kind="secondary" icon={<FolderOpen size={16} />}>Show in Finder</Btn><Btn icon={<DownloadSimple size={16} weight="bold" />}>Download</Btn></>}
      center={<>
        <Stage style={{ padding: 24, flex: 1 }}>
          <div className="flex" style={{ gap: 24 }}>
            <Player w={264} />
            <div className="flex min-w-0 flex-1 flex-col">
              <Label style={{ color: C.sMuted }}>Versions</Label>
              <div className="flex items-center gap-2" style={{ marginTop: 10 }}>
                <span className="mono inline-flex items-center gap-1.5" style={{ height: 30, padding: "0 12px", borderRadius: 99, background: C.stone, color: C.ink, fontSize: 12, fontWeight: 500 }}><Check size={12} weight="bold" />v1</span>
                <span className="mono" style={{ fontSize: 11, color: C.sMuted }}>{fmtDay(VIDEO.at)} · {fmtTime(VIDEO.at)}</span>
              </div>
              <div className="flex flex-col" style={{ marginTop: 20 }}>
                {FACTS.map(([a, b]) => (
                  <div key={a} className="flex items-center justify-between" style={{ height: 34, borderTop: `1px solid ${C.sLine}` }}>
                    <span style={{ fontSize: 13, color: C.sMuted }}>{a}</span>
                    <span className="mono" style={{ fontSize: 12, color: C.stone }}>{b}</span>
                  </div>
                ))}
              </div>
              <div style={{ flex: 1 }} />
              <div style={{ padding: 14, borderRadius: 14, background: "rgba(247,247,242,.05)", border: `1px solid ${C.sLine}` }}>
                <div className="mono" style={{ fontSize: 10.5, color: C.sMuted }}>MADE FROM</div>
                <div className="flex flex-col" style={{ gap: 4, marginTop: 8, fontSize: 12, lineHeight: "17px" }}>
                  <span>{FRAMES.length} frames · {OUR_BEATS.length} beats</span>
                  <span>{shortVoice(VOICE.name)}'s voice · {n2(VOICE.chars)} characters</span>
                  <span className="clamp1">{D.make.music.name}</span>
                </div>
              </div>
            </div>
          </div>
          <div style={{ height: 1, background: C.sLine, margin: "22px 0 16px" }} />
          <Timeline w={IW} from={0} to={8} head={0} fh={84} />
        </Stage>
      </>}
      right={<>
        <AskPetri
          title="Ask for a change"
          msgs={[]}
          top={<div className="flex flex-col" style={{ gap: 14 }}><ChangeThread rendered /></div>}
          chips={BOARD_CHIPS}
          placeholder="Say what to change, Petri makes v2"
          style={{ flex: 1 }}
        />
        <CaptionCard />
      </>}
    />
  );
}

export const DRAWN = 33; // drawing frame 34 of 55 (0-based 33)
export function MakeRendering() {
  const IW = CW - 48;
  const per = VIDEO.ms / 1000 / FRAMES.length; // seconds per frame on this Mac (311 s / 55)
  const sofar = DRAWN * per; const left = (FRAMES.length - DRAWN) * per;
  return (
    <Studio
      states={statesAt("video", { video: "live" })}
      hi={null}
      actions={<Btn kind="secondary">Stop</Btn>}
      center={<>
        <Stage night style={{ padding: 24, flex: 1 }}>
          <Ascii name="record" size={500} style={{ right: -170, top: 40 }} opacity={0.09} />
          <div className="flex" style={{ gap: 24, position: "relative" }}>
            <Player w={264} poster={still(DRAWN)} chrome={false}>
              <div style={{ position: "absolute", left: 0, right: 0, top: "58%", bottom: 0, background: "rgba(15,29,23,.82)" }} />
              <div style={{ position: "absolute", left: 0, right: 0, top: "58%", height: 2, background: C.mint, boxShadow: `0 0 18px 2px ${C.mint}` }} />
              <span className="mono" style={{ position: "absolute", left: 10, top: 10, fontSize: 11, color: C.ink, background: C.mint, borderRadius: 6, padding: "1px 7px" }}>Frame {DRAWN + 1}</span>
            </Player>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-center gap-2" style={{ fontSize: 13, color: C.mint }}><span className="live-dot" />Making v1 on this Mac</span>
              <div className="serif" style={{ fontSize: 56, lineHeight: "60px", marginTop: 16 }}>{DRAWN + 1}<span style={{ fontSize: 30, color: C.sMuted }}> of {FRAMES.length}</span></div>
              <div className="t-small" style={{ color: C.sMuted }}>frames drawn so far</div>
              <div style={{ height: 6, borderRadius: 6, background: "rgba(247,247,242,.12)", marginTop: 18 }}><div style={{ width: `${(DRAWN / FRAMES.length) * 100}%`, height: "100%", borderRadius: 6, background: C.mint }} /></div>
              <div className="mono flex flex-col" style={{ gap: 6, marginTop: 18, fontSize: 12, color: C.sMuted }}>
                <span style={{ color: C.stone }}>Drawing frame {DRAWN + 1} of {FRAMES.length}</span>
                <span>{tm(sofar)} in · {Math.round(left / 60)} min left</span>
                <span>Remotion on this Mac</span>
              </div>
              <div style={{ flex: 1 }} />
              <div style={{ padding: 14, borderRadius: 14, background: "rgba(247,247,242,.05)", border: `1px solid ${C.sLine}` }}>
                <div className="mono" style={{ fontSize: 10.5, color: C.sMuted }}>NOW ON SCREEN</div>
                <div style={{ fontSize: 13, lineHeight: "19px", marginTop: 6 }}>“{FRAMES[DRAWN].says}”</div>
                <div className="mono" style={{ fontSize: 11, color: C.sMuted, marginTop: 4 }}>{OUR_BEATS.find((b) => b.frames.includes(FRAMES[DRAWN]))?.label} · {FRAMES[DRAWN].scene} · {tm(FRAMES[DRAWN].start)}</div>
              </div>
            </div>
          </div>
          <div style={{ height: 1, background: C.sLine, margin: "22px 0 16px" }} />
          <Timeline w={IW} drawn={DRAWN} head={FRAMES[DRAWN].start} fh={76} />
        </Stage>
      </>}
      right={<>
        <AskPetri
          title="Ask for a change"
          msgs={[]}
          top={<div className="flex flex-col" style={{ gap: 14 }}><ChangeThread /><PetriSays>Drawing v1 now. Ask for the next change any time; it goes into v2.</PetriSays></div>}
          chips={BOARD_CHIPS}
          placeholder="Ask now, Petri makes it next"
          style={{ flex: 1 }}
        />
        <div className="card" style={{ padding: 18 }}><Versions items={[{ tag: "v1", what: "Drawing", meta: `frame ${DRAWN + 1} of ${FRAMES.length}`, on: true }]} /></div>
      </>}
    />
  );
}

export { EYEBROW, TITLE, FIND };

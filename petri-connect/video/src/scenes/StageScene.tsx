// stage: one steady set that builds while the voice talks, instead of cutting. A strip across the top,
// one or two cast members standing lower middle, and a focal object between them that changes on the
// spoken word: a number on the accent card, a line of words, a big prop, tick or cross stamps, chips.
// When the frame before was a stage with the same cast, the set carries across the cut untouched.
import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence } from "remotion";
import { castOf, useScene } from "../ctx";
import { Character, type Action, type Mood } from "../kit/Character";
import { PlaceArt, type Place } from "../kit/Places";
import { HeldProp, type PropKind } from "../kit/Props";
import { fitSize, Money } from "../kit/Text";
import { alpha, zone } from "../theme";
import { CL, landOn, pop, ramp, settle } from "../time";
import { propColors } from "./CharacterScene";

type Pop = { say?: string; at?: number; kind: "number" | "text" | "prop" | "chip" | "check" | "cross"; text?: string; label?: string; prop?: PropKind; tone?: string; who?: string; mood?: Mood; action?: Action; holds?: PropKind | "none" };

const FOCAL = new Set(["number", "text", "prop"]);
const isFigure = (s: string) => /^[−-]?[$€£₹¥]?[\d,.]+[kKmM%]?$/.test(s);
const emOf = (s: string) => s.replace(/[$€£₹¥]/g, "").length * 0.56 + (/[$€£₹¥]/.test(s) ? 0.5 : 0);

export function StageScene() {
  const { frame, theme, f, fps, words, cast, captions, capPlace, prev, dur, index, assetBase, sfx } = useScene();
  const pr = frame.props ?? {};
  const z = zone(captions, capPlace);
  const ids: string[] = (Array.isArray(pr.who) ? pr.who : [pr.who ?? cast[0]?.id]).filter(Boolean).slice(0, 2);
  const people = ids.map((id, i) => castOf(cast, id, i));
  const carried = prev?.scene === "stage" && JSON.stringify((Array.isArray(prev.props?.who) ? prev.props.who : [prev.props?.who ?? cast[0]?.id]).slice(0, 2)) === JSON.stringify(ids);
  const sameStrip = carried && prev?.props?.strip === pr.strip;
  const t = f / fps;

  // when each pop lands (in frames), in order; a pop that is never said spreads evenly
  let last = 2;
  const pops: (Pop & { f0: number })[] = (pr.pops ?? []).slice(0, 8).map((p: Pop, i: number, all: Pop[]) => {
    const s = p.at !== undefined ? p.at : landOn(words, p.say ?? p.text, last / fps - 0.1);
    const f0 = s !== null && s !== undefined ? Math.max(last, Math.round((s - 0.06) * fps)) : last + (i ? Math.round(Math.max(8, (dur * 0.7) / all.length)) : 0);
    last = f0 + 4;
    return { ...p, f0 };
  });
  const live = pops.filter((p) => f >= p.f0);
  const focals = pops.filter((p) => FOCAL.has(p.kind));
  const curIdx = focals.reduce((a, p, i) => (f >= p.f0 ? i : a), -1);

  // the set
  const floorY = z.bottom - 8;
  const two = people.length === 2;
  const charH = Math.min(two ? 500 : 560, (floorY - z.top) * 0.46);
  const xs = two ? [300, 780] : [540];
  const focalTop = z.top + 150, focalBottom = floorY - charH * 0.93 - 20;
  const focalH = focalBottom - focalTop;
  const enter = carried ? 1 : settle(f, fps, 0, 170, 22);
  const stripIn = sameStrip ? 1 : settle(f, fps, 2, 200, 24);

  const stateOf = (who: string, i: number) => {
    let mood: Mood = (Array.isArray(pr.moods) ? pr.moods[i] : undefined) ?? "neutral";
    let action: Action = "stand";
    let holds: PropKind | "none" = (Array.isArray(pr.holds) ? pr.holds[i] : undefined) ?? "none";
    let since = 0;
    for (const p of live) if ((p.who ?? ids[0]) === who) { if (p.mood) { mood = p.mood; since = p.f0; } if (p.action) action = p.action; if (p.holds) holds = p.holds; }
    return { mood, action, holds, since };
  };

  const renderFocal = (p: Pop & { f0: number }, i: number) => {
    const inP = pop(f, fps, p.f0);
    const next = focals[i + 1];
    const out = next ? ramp(f, next.f0 - 1, 6) : 0;
    if (out >= 1 || f < p.f0) return null;
    const style: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: focalTop, height: focalH, display: "flex", alignItems: "center", justifyContent: "center", opacity: interpolate(inP, [0, 0.25], [0, 1], CL) * (1 - out), transform: `translateY(${out * -50}px) scale(${interpolate(inP, [0, 1], [0.82, 1]) * (1 - out * 0.1)})` };
    if (p.kind === "number") {
      const text = String(p.text ?? "");
      const size = Math.min(210, Math.floor(780 / Math.max(1, emOf(text))), focalH * 0.6);
      const stage = p.tone !== "good" && p.tone !== "bad";
      return (
        <div key={i} style={style}>
          <div style={{ background: stage ? theme.accent : theme.surface, borderRadius: theme.radius * 1.4, padding: "30px 52px 40px", boxShadow: `0 30px 70px ${alpha("#000", 0.4)}`, display: "flex", flexDirection: "column", alignItems: "flex-start", maxWidth: 912 }}>
            {p.label && <div style={{ fontFamily: theme.font.mono, fontSize: 30, letterSpacing: "0.12em", textTransform: "uppercase", color: alpha(theme.accentInk, 0.65), marginBottom: 8 }}>{p.label}</div>}
            {isFigure(text) ? <Money text={text} size={size} color={stage ? theme.accentInk : theme.tone(p.tone).solid} weight={400} /> : <div style={{ fontFamily: theme.font.num, fontSize: size * 0.8, color: theme.accentInk, letterSpacing: "-0.04em", lineHeight: 1 }}>{text}</div>}
          </div>
        </div>
      );
    }
    if (p.kind === "text") {
      const text = String(p.text ?? "");
      const lines = text.length > 16 ? (() => { const w = text.split(" "); let best = [text], d = 1e9; for (let k = 1; k < w.length; k++) { const a = w.slice(0, k).join(" "), b = w.slice(k).join(" "); if (Math.abs(a.length - b.length) < d) { d = Math.abs(a.length - b.length); best = [a, b]; } } return best; })() : [text];
      const size = Math.min(fitSize(lines, 912, 170, 70, 0.52), focalH / (lines.length * 1.08));
      const color = p.tone === "bad" ? theme.bad : p.tone === "good" ? theme.good : p.tone === "stage" ? theme.accentOnBg : theme.onBg;
      return <div key={i} style={style}><div style={{ fontFamily: theme.font.display, fontWeight: 600, fontSize: size, lineHeight: 1.04, letterSpacing: "-0.04em", color, textAlign: "center" }}>{lines.map((l, k) => <div key={k}>{l}</div>)}</div></div>;
    }
    // prop: the held prop drawn large, floating
    const bob = Math.sin(t * 2.2 + i) * 8;
    const ph = Math.min(focalH * 0.92, 470);
    return (
      <div key={i} style={style}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, transform: `translateY(${bob}px)` }}>
          <svg width={ph * 0.75} height={ph * (p.label ? 0.8 : 1)} viewBox="-90 -205 180 240" style={{ overflow: "visible", filter: `drop-shadow(0 24px 40px ${alpha("#000", 0.45)})` }}><HeldProp kind={p.prop ?? "payslip"} colors={propColors(theme)} t={t} /></svg>
          {p.label && <div style={{ fontFamily: theme.font.body, fontWeight: 600, fontSize: 44, color: theme.accentInk, background: theme.accent, padding: "12px 28px 14px", borderRadius: 999 }}>{p.label}</div>}
        </div>
      </div>
    );
  };

  const stamps = live.filter((p) => p.kind === "check" || p.kind === "cross");
  const chips = pops.filter((p) => p.kind === "chip");
  return (
    <AbsoluteFill>
      <PlaceArt place={(pr.place ?? "plain") as Place} theme={theme} floorY={floorY} t={t} />
      {/* top strip */}
      {pr.strip && (
        <div style={{ position: "absolute", top: z.top, left: 60, right: 60, height: 112, borderRadius: 999, background: theme.panel, border: `2px solid ${theme.line}`, display: "flex", alignItems: "center", padding: "0 40px", gap: 26, opacity: stripIn, transform: `translateY(${(1 - stripIn) * -30}px)` }}>
          {pr.step && <div style={{ width: 64, height: 64, borderRadius: 32, background: theme.accent, color: theme.accentInk, fontFamily: theme.font.num, fontWeight: 600, fontSize: 36, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{pr.step[0]}</div>}
          <div style={{ fontFamily: theme.font.display, fontWeight: 600, fontSize: String(pr.strip).length > 26 ? 40 : 46, letterSpacing: "-0.02em", color: theme.onBg, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flex: 1 }}>{pr.strip}</div>
          {pr.step && <div style={{ display: "flex", gap: 8 }}>{Array.from({ length: Number(pr.step[1]) || 0 }, (_, k) => <div key={k} style={{ width: 22, height: 10, borderRadius: 5, background: k < Number(pr.step[0]) ? theme.accent : alpha(theme.onBg, 0.18) }} />)}</div>}
        </div>
      )}
      {/* focal object */}
      {focals.map((p, i) => (i === curIdx || i === curIdx - 1 ? renderFocal(p, i) : null))}
      {/* stamps on the focal */}
      {stamps.map((p, i) => {
        const s = pop(f, fps, p.f0);
        const good = p.kind === "check";
        return (
          <div key={`s${i}`} style={{ position: "absolute", left: 540 + 300 + i * 20, top: focalTop + 10 + i * 20, width: 128, height: 128, marginLeft: -64, borderRadius: 64, background: good ? theme.goodSolid : theme.badSolid, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${s}) rotate(${(1 - s) * -30}deg)`, boxShadow: `0 16px 36px ${alpha("#000", 0.4)}` }}>
            <svg width={64} height={64} viewBox="0 0 64 64">{good ? <path d="M14 34 L27 47 L51 19" stroke="#FFF" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M18 18 L46 46 M46 18 L18 46" stroke="#FFF" strokeWidth={9} strokeLinecap="round" />}</svg>
          </div>
        );
      })}
      {/* chips build a row under the focal */}
      {chips.length > 0 && (
        <div style={{ position: "absolute", left: 60, right: 60, top: focalBottom - 88, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 14 }}>
          {chips.map((p, i) => {
            const s = pop(f, fps, p.f0);
            if (f < p.f0) return <div key={i} style={{ visibility: "hidden", fontSize: 38, padding: "12px 26px" }}>{p.text}</div>;
            return <div key={i} style={{ fontFamily: theme.font.body, fontWeight: 600, fontSize: 38, padding: "12px 26px 14px", borderRadius: 999, background: p.tone === "stage" ? theme.accent : theme.surface, color: theme.look.ink, transform: `scale(${s})`, opacity: interpolate(s, [0, 0.2], [0, 1], CL) }}>{p.text}</div>;
          })}
        </div>
      )}
      {/* the cast, lower middle */}
      {people.map((c, i) => {
        const st = stateOf(ids[i], i);
        const react = st.since ? pop(f, fps, st.since) : 1;
        const look = two ? (i === 0 ? "right" : "left") : "front";
        return (
          <React.Fragment key={c.id + i}>
            <div style={{ position: "absolute", left: xs[i] - charH * 0.22, top: floorY - charH * 0.02, width: charH * 0.44, height: charH * 0.05, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(0,0,0,0.45), transparent)", opacity: enter }} />
            <div style={{ position: "absolute", left: xs[i] - (charH * 400) / 640 / 2, top: floorY - charH * 0.975, transform: `translateY(${(1 - enter) * 80}px) scaleY(${1 - (1 - react) * 0.05})`, transformOrigin: "50% 100%", opacity: interpolate(enter, [0, 0.3], [0, 1], CL) }}>
              <Character c={c} f={f + (frame.start ? Math.round(frame.start * fps) : 0)} fps={fps} mood={st.mood} action={st.action} holds={st.holds} talking={pr.talks === ids[i] && words.some((w) => t >= w.s && t <= w.e + 0.04)} height={charH} seed={i * 3 + 1} poseIn={carried ? 1 : settle(f, fps, 4, 160, 20)} propColors={propColors(theme)} look={look} />
            </div>
          </React.Fragment>
        );
      })}
      {sfx && pops.map((p, i) => (p.f0 > 0 && p.f0 < dur - 2 ? <Sequence key={`a${i}`} from={p.f0} durationInFrames={8}><Audio src={`${assetBase}/sfx/${p.kind === "chip" || p.kind === "check" ? "tick" : "pop"}.wav`} volume={0.2} /></Sequence> : null))}
      {index < 0 && null}
    </AbsoluteFill>
  );
}

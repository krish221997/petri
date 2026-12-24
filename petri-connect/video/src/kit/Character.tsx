// An original flat character, drawn from board.cast: skin, hair (five styles), top, bottom, glasses.
// Moods change the brows, eyes and mouth; actions pose the two-part arms; a prop can sit in a hand.
// Idle life: a breath, a bob, a blink on its own clock, and a talking mouth while the voice speaks.
import React from "react";
import { interpolate } from "remotion";
import { mix } from "../theme";
import type { CastMember } from "../types";
import { HeldProp, type PropKind } from "./Props";

export type Mood = "happy" | "neutral" | "worried" | "shocked" | "shrug" | "thinking" | "proud";
export type Action = "stand" | "walk-in" | "wave" | "point" | "hold" | "shrug" | "think" | "proud" | "walk";

type ArmPose = { a1: number; a2: number };
type Pose = { L: ArmPose; R: ArmPose };
const POSES: Record<string, Pose> = {
  stand: { L: { a1: 9, a2: 4 }, R: { a1: 9, a2: 4 } },
  hold: { L: { a1: 9, a2: 4 }, R: { a1: 14, a2: -112 } },
  wave: { L: { a1: 9, a2: 4 }, R: { a1: 148, a2: 18 } },
  point: { L: { a1: 9, a2: 4 }, R: { a1: 92, a2: -4 } },
  shrug: { L: { a1: 48, a2: 92 }, R: { a1: 48, a2: 92 } },
  think: { L: { a1: 12, a2: -96 }, R: { a1: -6, a2: -150 } },
  proud: { L: { a1: 40, a2: -98 }, R: { a1: 40, a2: -98 } },
  walk: { L: { a1: 9, a2: 6 }, R: { a1: 9, a2: 6 } },
};
const lerpPose = (a: Pose, b: Pose, t: number): Pose => ({
  L: { a1: a.L.a1 + (b.L.a1 - a.L.a1) * t, a2: a.L.a2 + (b.L.a2 - a.L.a2) * t },
  R: { a1: a.R.a1 + (b.R.a1 - a.R.a1) * t, a2: a.R.a2 + (b.R.a2 - a.R.a2) * t },
});

export type CharacterProps = {
  c: CastMember; f: number; fps: number; mood?: Mood; action?: Action; holds?: PropKind | "none";
  talking?: boolean; height?: number; seed?: number; poseIn?: number; propColors: { accent: string; accentInk: string; ink: string; paper: string; good: string };
  look?: "front" | "left" | "right";
};

export function Character({ c, f, fps, mood = "neutral", action = "stand", holds = "none", talking = false, height = 560, seed = 0, poseIn = 1, propColors, look = "front" }: CharacterProps) {
  const t = f / fps;
  const skin = c.skin || "#E3A882";
  const skinShade = mix(skin, "#5A2E1A", 0.18);
  const hair = c.hair || "#2B2118";
  const top = c.top || "#4B55E6";
  const topShade = mix(top, "#000000", 0.2);
  const bottom = c.bottom || "#14152B";
  const lineC = mix(skin, "#1A0F0A", 0.82);

  const act: Action = action === "stand" && mood === "shrug" ? "shrug" : action === "stand" && mood === "thinking" ? "think" : action === "stand" && mood === "proud" ? "proud" : action === "stand" && holds !== "none" ? "hold" : action;
  const poseName = act === "walk-in" ? "walk" : act;
  const target = POSES[poseName] ?? POSES.stand;
  const pose = lerpPose(POSES.stand, target, poseIn);
  // waving hand and walking swing
  if (act === "wave") pose.R.a2 += Math.sin(t * 11) * 16 * poseIn;
  if (act === "walk-in" || act === "walk") { const sw = Math.sin(t * 9.5) * 16; pose.L.a1 += sw; pose.R.a1 -= sw; }
  if (act === "point") pose.R.a1 += Math.sin(t * 2.2) * 2;

  const breathe = 1 + Math.sin(t * 2.4 + seed) * 0.008;
  const bob = Math.sin(t * 2.4 + seed) * 4 + (act === "walk-in" || act === "walk" ? Math.abs(Math.sin(t * 9.5)) * -10 : 0);
  // blink: about every 3.4 s, offset per character
  const cyc = (t + seed * 1.7) % 3.4;
  const blink = cyc > 3.25 ? Math.max(0.08, Math.abs(cyc - 3.325) / 0.075) : 1;
  const mouthOpen = talking ? (Math.sin(t * 22) * 0.5 + 0.5) * (Math.sin(t * 7.3 + 1) * 0.3 + 0.7) : 0;

  const gaze = look === "left" ? -5 : look === "right" ? 5 : mood === "thinking" ? 4 : 0;
  const gazeY = mood === "thinking" ? -4 : 0;
  const eyeR = mood === "shocked" ? 13 : 10.5;

  const brows: Record<string, [string, string]> = {
    happy: ["M150 116 Q166 106 182 113", "M218 113 Q234 106 250 116"],
    neutral: ["M150 118 L182 114", "M218 114 L250 118"],
    worried: ["M150 112 L182 120", "M218 120 L250 112"],
    shocked: ["M150 104 Q166 94 182 102", "M218 102 Q234 94 250 104"],
    shrug: ["M150 112 L182 108", "M218 116 L250 120"],
    thinking: ["M150 116 L182 112", "M218 106 Q234 100 250 106"],
    proud: ["M150 114 Q166 108 182 114", "M218 114 Q234 108 250 114"],
  };
  const [bl, br] = brows[mood] ?? brows.neutral;

  const mouth = () => {
    if (mouthOpen > 0.05 && mood !== "shocked") {
      const h = 6 + mouthOpen * 14;
      return <path d={`M182 ${190} Q200 ${190 + h * 1.6} 218 ${190} Q200 ${196} 182 ${190} Z`} fill="#5B1D22" stroke={lineC} strokeWidth={4} strokeLinejoin="round" />;
    }
    switch (mood) {
      case "happy": return <path d="M176 186 Q200 214 224 186 Q200 196 176 186 Z" fill="#5B1D22" stroke={lineC} strokeWidth={4} strokeLinejoin="round" />;
      case "proud": return <path d="M174 184 Q200 216 226 184 Q200 194 174 184 Z" fill="#5B1D22" stroke={lineC} strokeWidth={4} strokeLinejoin="round" />;
      case "worried": return <path d="M182 200 Q200 186 218 200" stroke={lineC} strokeWidth={5.5} fill="none" strokeLinecap="round" />;
      case "shocked": return <ellipse cx={200} cy={198} rx={13} ry={17} fill="#5B1D22" stroke={lineC} strokeWidth={4} />;
      case "shrug": return <path d="M184 196 Q200 192 216 198" stroke={lineC} strokeWidth={5.5} fill="none" strokeLinecap="round" />;
      case "thinking": return <path d="M190 196 Q204 192 214 188" stroke={lineC} strokeWidth={5.5} fill="none" strokeLinecap="round" />;
      default: return <path d="M182 192 Q200 204 218 192" stroke={lineC} strokeWidth={5.5} fill="none" strokeLinecap="round" />;
    }
  };

  const closedEyes = mood === "proud";
  const Eye = ({ x }: { x: number }) => closedEyes
    ? <path d={`M${x - 10} 150 Q${x} 140 ${x + 10} 150`} stroke={lineC} strokeWidth={5.5} fill="none" strokeLinecap="round" />
    : <g>
      <ellipse cx={x + gaze} cy={150 + gazeY} rx={eyeR * 0.86} ry={eyeR * blink} fill="#14121A" />
      {blink > 0.6 && <circle cx={x + gaze + 3} cy={146 + gazeY} r={2.6} fill="#FFFFFF" opacity={0.9} />}
    </g>;

  const Arm = ({ side, p }: { side: "L" | "R"; p: ArmPose }) => {
    const sx = side === "L" ? 132 : 268;
    const dir = side === "L" ? 1 : -1; // outward rotation sign
    const held = side === "R" && holds !== "none" && (act === "hold" || act === "point" || act === "wave" || act === "stand" || act === "walk-in" || act === "walk");
    const hand = act === "point" && side === "R"
      ? <g><circle cx={0} cy={0} r={20} fill={skin} /><rect x={-7} y={6} width={14} height={34} rx={7} fill={skin} /></g>
      : <circle cx={0} cy={0} r={20} fill={skin} />;
    return (
      <g transform={`translate(${sx} 284) rotate(${dir * p.a1})`}>
        <rect x={-21} y={-14} width={42} height={112} rx={21} fill={top} />
        <g transform={`translate(0 92) rotate(${dir * p.a2})`}>
          <rect x={-19} y={-10} width={38} height={92} rx={19} fill={top} />
          <rect x={-19} y={60} width={38} height={18} rx={8} fill={topShade} />
          <g transform="translate(0 88)">
            {hand}
            {held && <g transform={`rotate(${-(dir * (p.a1 + p.a2))})`}><HeldProp kind={holds as PropKind} colors={propColors} t={t} /></g>}
          </g>
        </g>
      </g>
    );
  };

  const armsFront = act === "shrug" || act === "wave" || act === "point" || act === "hold" || act === "think" || act === "proud";
  const legSwing = act === "walk-in" || act === "walk" ? Math.sin(t * 9.5) * 10 : 0;

  const hairBack = () => {
    switch (c.hairStyle) {
      case "long": return <path d="M106 150 Q100 40 200 38 Q300 40 294 150 L300 300 Q290 330 262 318 L262 170 L138 170 L138 318 Q110 330 100 300 Z" fill={hair} />;
      case "bun": return <circle cx={200} cy={44} r={36} fill={hair} />;
      default: return null;
    }
  };
  const hairFront = () => {
    switch (c.hairStyle) {
      case "short": return <path d="M112 142 Q108 52 200 50 Q292 52 288 142 Q270 96 230 92 Q210 104 176 96 Q134 98 112 142 Z" fill={hair} />;
      case "long": return <path d="M112 148 Q106 52 200 50 Q294 52 288 148 Q262 86 200 92 Q150 88 112 148 Z" fill={hair} />;
      case "bun": return <path d="M114 140 Q110 60 200 58 Q290 60 286 140 Q256 92 200 94 Q144 92 114 140 Z" fill={hair} />;
      case "bald": return <path d="M140 74 Q200 52 260 74" stroke={mix(skin, "#000", 0.12)} strokeWidth={8} fill="none" strokeLinecap="round" />;
      default: // curly
        return <g fill={hair}>
          {[[124, 104, 30], [146, 74, 34], [182, 58, 36], [222, 58, 36], [258, 76, 33], [280, 108, 26], [114, 136, 20], [288, 138, 18], [202, 48, 28]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
        </g>;
    }
  };

  return (
    <svg width={height * 400 / 640} height={height} viewBox="0 0 400 640" style={{ overflow: "visible", display: "block" }}>
      <ellipse cx={200} cy={624} rx={124} ry={15} fill="#000000" opacity={0.28} />
      <g transform={`translate(0 ${bob})`}>
        {/* legs */}
        <g transform={`rotate(${legSwing} 172 440)`}><rect x={150} y={432} width={44} height={170} rx={20} fill={bottom} /><ellipse cx={166} cy={604} rx={38} ry={17} fill={mix(bottom, "#000", 0.35)} /></g>
        <g transform={`rotate(${-legSwing} 228 440)`}><rect x={206} y={432} width={44} height={170} rx={20} fill={bottom} /><ellipse cx={234} cy={604} rx={38} ry={17} fill={mix(bottom, "#000", 0.35)} /></g>
        {!armsFront && <><Arm side="L" p={pose.L} /><Arm side="R" p={pose.R} /></>}
        {armsFront && <Arm side="L" p={pose.L} />}
        {/* torso */}
        <g transform={`translate(200 450) scale(1 ${breathe}) translate(-200 -450)`}>
          <rect x={116} y={252} width={168} height={206} rx={62} fill={top} />
          <rect x={116} y={424} width={168} height={34} rx={16} fill={topShade} />
          <path d="M176 254 L200 284 L224 254 Z" fill={topShade} />
          <path d="M200 300 L200 420" stroke={topShade} strokeWidth={3} opacity={0.5} />
        </g>
        {armsFront && <Arm side="R" p={pose.R} />}
        {/* neck and head */}
        <rect x={182} y={218} width={36} height={44} rx={12} fill={skinShade} />
        {hairBack()}
        <circle cx={114} cy={160} r={17} fill={skin} />
        <circle cx={286} cy={160} r={17} fill={skin} />
        <ellipse cx={200} cy={150} rx={88} ry={94} fill={skin} />
        {hairFront()}
        <path d={bl} stroke={lineC} strokeWidth={6.5} strokeLinecap="round" fill="none" />
        <path d={br} stroke={lineC} strokeWidth={6.5} strokeLinecap="round" fill="none" />
        <Eye x={168} />
        <Eye x={232} />
        {c.extra === "glasses" && <g stroke={lineC} strokeWidth={4.5} fill="none"><circle cx={168} cy={150} r={22} /><circle cx={232} cy={150} r={22} /><path d="M190 150 L210 150" /></g>}
        <path d="M196 160 Q192 176 202 178" stroke={skinShade} strokeWidth={4} fill="none" strokeLinecap="round" />
        {mouth()}
        <circle cx={144} cy={182} r={12} fill="#F08A7C" opacity={mood === "happy" || mood === "proud" ? 0.5 : 0.22} />
        <circle cx={256} cy={182} r={12} fill="#F08A7C" opacity={mood === "happy" || mood === "proud" ? 0.5 : 0.22} />
        {mood === "worried" && <path d={`M282 ${96 + ((t * 30) % 20)} q10 18 0 26 q-10 -8 0 -26 Z`} fill="#8FD3FF" opacity={interpolate((t * 30) % 20, [0, 16, 20], [1, 1, 0])} />}
        {mood === "thinking" && [0, 1, 2].map((k) => <circle key={k} cx={292 + k * 26} cy={70 - k * 22} r={7 + k * 4} fill={propColors.paper} opacity={0.9 * Math.min(1, Math.max(0, (t * 2.5 - k * 0.5)))} />)}
      </g>
    </svg>
  );
}

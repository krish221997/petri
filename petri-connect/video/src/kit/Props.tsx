// Things a character can hold, drawn upright around the hand (0, 0).
import React from "react";
import { mix } from "../theme";

export type PropKind = "payslip" | "phone" | "coffee" | "wallet" | "card" | "jar" | "key";
type Colors = { accent: string; accentInk: string; ink: string; paper: string; good: string };

export function HeldProp({ kind, colors, t }: { kind: PropKind; colors: Colors; t: number }) {
  const { accent, accentInk, ink, paper, good } = colors;
  switch (kind) {
    case "payslip":
      return <g transform="translate(-10 -96) rotate(-6)">
        <rect x={-46} y={-20} width={112} height={142} rx={10} fill={paper} stroke={mix(paper, ink, 0.25)} strokeWidth={3} />
        <rect x={-32} y={-4} width={52} height={9} rx={4} fill={mix(paper, ink, 0.45)} />
        <rect x={-32} y={16} width={84} height={7} rx={3.5} fill={mix(paper, ink, 0.2)} />
        <rect x={-32} y={32} width={70} height={7} rx={3.5} fill={mix(paper, ink, 0.2)} />
        <rect x={-32} y={60} width={84} height={36} rx={8} fill={accent} />
        <text x={10} y={87} textAnchor="middle" fontSize={26} fontWeight={700} fill={accentInk} fontFamily="sans-serif">$</text>
      </g>;
    case "phone":
      return <g transform="translate(-4 -70)">
        <rect x={-34} y={-56} width={68} height={128} rx={14} fill={ink} />
        <rect x={-28} y={-48} width={56} height={110} rx={9} fill={accent} />
        <rect x={-20} y={-34} width={40} height={14} rx={5} fill={accentInk} opacity={0.75} />
        <rect x={-20} y={-12} width={30} height={6} rx={3} fill={accentInk} opacity={0.35} />
        <rect x={-20} y={0} width={36} height={6} rx={3} fill={accentInk} opacity={0.35} />
      </g>;
    case "coffee":
      return <g transform="translate(0 -60)">
        {[0, 1].map((k) => <path key={k} d={`M${-10 + k * 18} -58 q10 -14 0 -28 q-10 -14 0 -28`} stroke={mix(paper, ink, 0.15)} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.5 + 0.4 * Math.sin(t * 3 + k)} />)}
        <path d="M-34 -40 L34 -40 L26 56 L-26 56 Z" fill={paper} />
        <rect x={-38} y={-52} width={76} height={16} rx={6} fill={ink} />
        <rect x={-32} y={0} width={64} height={26} fill={accent} />
      </g>;
    case "wallet":
      return <g transform="translate(0 -50)">
        <rect x={-58} y={-40} width={116} height={80} rx={14} fill="#7A4A2E" />
        <rect x={-58} y={-40} width={116} height={30} rx={14} fill="#94603F" />
        <rect x={18} y={-6} width={44} height={28} rx={10} fill="#5E3620" />
        <circle cx={40} cy={8} r={6} fill="#E8C27A" />
      </g>;
    case "card":
      return <g transform="translate(0 -56) rotate(-10)">
        <rect x={-66} y={-42} width={132} height={84} rx={12} fill={accent} />
        <rect x={-50} y={-20} width={26} height={20} rx={4} fill="#E8C27A" />
        <rect x={-50} y={16} width={72} height={8} rx={4} fill={accentInk} opacity={0.5} />
      </g>;
    case "jar":
      return <g transform="translate(0 -64)">
        <rect x={-40} y={-62} width={80} height={16} rx={6} fill={mix(paper, ink, 0.35)} />
        <rect x={-46} y={-48} width={92} height={110} rx={22} fill={paper} opacity={0.35} stroke={paper} strokeWidth={4} />
        {[[-18, 40], [6, 44], [24, 34], [-4, 22], [16, 14], [-22, 16]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={16} ry={7} fill={i % 2 ? "#E8C27A" : "#D4A64E"} />)}
        <text x={0} y={-6} textAnchor="middle" fontSize={26} fontWeight={800} fill={good} fontFamily="sans-serif">$</text>
      </g>;
    case "key":
      return <g transform="translate(0 -40) rotate(-30)">
        <circle cx={0} cy={-30} r={22} fill="none" stroke="#E8C27A" strokeWidth={10} />
        <rect x={-5} y={-10} width={10} height={64} rx={4} fill="#E8C27A" />
        <rect x={4} y={34} width={14} height={8} rx={2} fill="#E8C27A" />
        <rect x={4} y={46} width={10} height={8} rx={2} fill="#E8C27A" />
      </g>;
    default:
      return null;
  }
}

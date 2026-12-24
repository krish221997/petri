// Simple flat places behind a character, in the look's own tones, kept quiet so the character reads first.
import React from "react";
import { alpha, mix, type Theme } from "../theme";

export type Place = "plain" | "home" | "desk" | "street" | "shop";

export function PlaceArt({ place, theme, floorY, t }: { place: Place; theme: Theme; floorY: number; t: number }) {
  const ink = theme.onBg;
  const soft = alpha(ink, theme.dark ? 0.07 : 0.06);
  const mid = alpha(ink, theme.dark ? 0.12 : 0.1);
  const acc = alpha(theme.accent, theme.dark ? 0.22 : 0.35);
  // the floor fades out instead of ending in a hard band; a soft line marks where feet stand
  const floor = (
    <g>
      <defs><linearGradient id="pc-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={ink} stopOpacity={theme.dark ? 0.07 : 0.06} /><stop offset="1" stopColor={ink} stopOpacity={0} /></linearGradient></defs>
      <rect x={0} y={floorY} width={1080} height={260} fill="url(#pc-floor)" />
      <rect x={80} y={floorY - 1} width={920} height={2} fill={alpha(ink, theme.dark ? 0.12 : 0.1)} />
    </g>
  );
  const disc = <circle cx={540} cy={floorY - 330} r={330} fill={acc} opacity={0.55} />;
  switch (place) {
    case "home":
      return <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {floor}
        <g transform={`translate(110 ${floorY - 760})`}>
          <rect width={300} height={380} rx={26} fill={alpha(theme.accent, theme.dark ? 0.12 : 0.2)} stroke={mid} strokeWidth={6} />
          <path d="M150 0 L150 380 M0 190 L300 190" stroke={mid} strokeWidth={6} />
          <circle cx={226} cy={92} r={34} fill={alpha(theme.accent, 0.35)} />
        </g>
        <g transform={`translate(800 ${floorY})`}>
          <path d="M-46 0 L-36 -110 L36 -110 L46 0 Z" fill={mid} />
          {[-60, -20, 20, 60].map((a, i) => <ellipse key={i} cx={Math.sin((a * Math.PI) / 180) * 70} cy={-190 + Math.abs(a)} rx={34} ry={86} transform={`rotate(${a + Math.sin(t * 1.3 + i) * 2} ${Math.sin((a * Math.PI) / 180) * 70} ${-190 + Math.abs(a)})`} fill={alpha(theme.good, 0.45)} />)}
        </g>
        <rect x={700} y={floorY - 820} width={190} height={130} rx={14} fill={soft} stroke={mid} strokeWidth={5} />
      </svg>;
    case "desk":
      return <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {floor}{disc}
        <g transform={`translate(0 ${floorY - 250})`}>
          <rect x={160} y={0} width={760} height={34} rx={12} fill={mix(theme.panel2, ink, 0.1)} />
          <rect x={200} y={34} width={30} height={216} fill={mid} />
          <rect x={850} y={34} width={30} height={216} fill={mid} />
          <rect x={600} y={-128} width={220} height={128} rx={12} fill={theme.panel2} stroke={mid} strokeWidth={4} />
          <rect x={612} y={-116} width={196} height={100} rx={6} fill={alpha(theme.accent, 0.4)} />
          <path d="M250 0 L250 -120 L320 -170" stroke={mid} strokeWidth={10} fill="none" strokeLinecap="round" />
          <path d="M290 -190 L360 -150 L330 -120 Z" fill={alpha(theme.warn, 0.6)} />
        </g>
      </svg>;
    case "street":
      return <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {floor}
        {[[60, 460], [230, 620], [420, 380], [600, 700], [790, 520], [930, 410]].map(([x, h], i) => (
          <g key={i}>
            <rect x={x} y={floorY - h} width={150} height={h} fill={i % 2 ? soft : mid} />
            {Array.from({ length: Math.floor(h / 90) }, (_, r) => [0, 1].map((cI) => <rect key={`${r}-${cI}`} x={x + 30 + cI * 56} y={floorY - h + 40 + r * 90} width={34} height={44} rx={6} fill={(r + cI + i) % 3 === 0 ? alpha(theme.accent, 0.5) : alpha(ink, 0.06)} />))}
          </g>
        ))}
      </svg>;
    case "shop":
      return <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {floor}
        <g transform={`translate(120 ${floorY - 900})`}>
          {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${i * 105} 0 h105 v90 q-52 40 -105 0 Z`} fill={i % 2 ? alpha(theme.accent, 0.55) : alpha(ink, 0.12)} />)}
        </g>
        <rect x={160} y={floorY - 230} width={760} height={230} rx={18} fill={theme.panel2} />
        <rect x={160} y={floorY - 230} width={760} height={24} rx={10} fill={mix(theme.panel2, ink, 0.12)} />
        <rect x={720} y={floorY - 330} width={150} height={100} rx={14} fill={mid} />
      </svg>;
    default:
      return <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>{disc}</svg>;
  }
}

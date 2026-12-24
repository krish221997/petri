import { F, type FVideo, k } from "./shell";

/** Every reel from the last 90 days, placed by date (x) and by how far it beat its creator's usual (y, log). */
export function RiseChart({ w, h, night = false, label = [], focus, ids, thumb = [34, 64], ticks = true, pad = { l: 64, r: 48, t: 40, b: 44 } }: {
  w: number; h: number; night?: boolean; label?: string[]; focus?: string[]; ids?: string[]; thumb?: [number, number]; ticks?: boolean; pad?: { l: number; r: number; t: number; b: number };
}) {
  const ink = night ? "247,247,242" : "11,12,10";
  const X = (d: number) => pad.l + ((90 - Math.min(90, Math.max(0, d))) / 90) * (w - pad.l - pad.r);
  const Y = (x: number) => {
    const l = Math.log10(Math.min(1000, Math.max(0.1, x)));
    return pad.t + ((3 - l) / 4) * (h - pad.t - pad.b);
  };
  const vids = F.videos.filter((v) => v.over && (!ids || ids.includes(v.id)));
  const maxV = Math.max(...vids.map((v) => v.views));
  const tw = (v: FVideo) => Math.round(thumb[0] + (thumb[1] - thumb[0]) * Math.sqrt(v.views / maxV));
  const grid: [number, string, boolean][] = [[1000, "1000×", false], [100, "100×", false], [10, "10×", false], [5, "5×", true], [1, "1×", false], [0.1, "0.1×", false]];
  const xt: [number, string][] = [[90, "23 Sep"], [60, "23 Oct"], [30, "22 Nov"], [0, "Today"]];
  return (
    <div className="relative" style={{ width: w, height: h }}>
      {grid.map(([g, t, dash]) => (
        <div key={g} className="absolute" style={{ left: pad.l, right: pad.r, top: Y(g), height: 0, borderTop: `1px ${dash ? "dashed" : "solid"} rgba(${ink},${g === 1 ? 0.35 : dash ? 0.45 : 0.08})` }} />
      ))}
      {ticks &&
        grid.map(([g, t, dash]) => (
          <div key={"t" + g} className="absolute text-right font-mono text-[11px] leading-[14px]" style={{ left: 0, width: pad.l - 12, top: Y(g) - 7, color: `rgba(${ink},${g === 1 || dash ? 0.75 : 0.4})` }}>{t}</div>
        ))}
      {ticks &&
        xt.map(([d, t]) => (
          <div key={t} className="absolute font-mono text-[11px] leading-[14px]" style={{ left: d === 0 ? X(d) - 60 : d === 90 ? X(d) : X(d) - 30, width: 60, textAlign: d === 0 ? "right" : d === 90 ? "left" : "center", top: h - pad.b + 14, color: `rgba(${ink},.45)` }}>{t}</div>
        ))}
      {F.dots.map((p, i) => (
        <div key={i} className="absolute rounded-full" style={{ left: X(p.d) - 3, top: Y(p.x) - 3, width: 6, height: 6, background: `rgba(${ink},${p.x >= 5 ? 0.9 : 0.22})` }} />
      ))}
      {vids
        .slice()
        .sort((a, b) => a.views - b.views)
        .map((v) => {
          const s = tw(v);
          const hh = Math.round((s * 16) / 9);
          const cx = X(v.days);
          const cy = Y(v.over!);
          return (
            <div key={v.id}>
              <div className="absolute" style={{ left: cx, top: cy, height: Math.max(0, Y(1) - cy), width: 0, borderLeft: `1px solid rgba(${ink},.35)` }} />
              <div className="absolute overflow-hidden" style={{ opacity: focus && !focus.includes(v.id) ? 0.3 : 1, left: Math.min(Math.max(cx - s / 2, 4), w - s - 4), top: Math.max(cy - hh / 2, 4), width: s, height: hh, borderRadius: 8, background: "#0B0C0A", boxShadow: `0 0 0 2px ${night ? "#0B0C0A" : "#FFFFFF"}, 0 8px 20px -8px rgba(0,0,0,.45)` }}>
                <img src={v.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
              </div>
            </div>
          );
        })}
      {vids
        .filter((v) => label.includes(v.id))
        .map((v) => {
          const s = tw(v);
          const cx = X(v.days);
          const cy = Y(v.over!);
          const right = cx > w * 0.72;
          return (
            <div key={"l" + v.id} className="absolute whitespace-nowrap rounded-[8px] px-2 py-1" style={{ ...(right ? { right: w - cx + s / 2 + 6, textAlign: "right" as const } : { left: cx + s / 2 + 6 }), top: cy - 20, background: night ? "rgba(18,19,17,.92)" : "rgba(255,255,255,.94)", boxShadow: `0 0 0 1px rgba(${ink},.10)` }}>
              <div className="text-[12px] font-semibold leading-[16px]" style={{ color: `rgb(${ink})` }}>@{v.handle}</div>
              <div className="tnum text-[12px] leading-[16px]" style={{ color: `rgba(${ink},.6)` }}>{v.over}× usual · {k(v.views)}</div>
            </div>
          );
        })}
    </div>
  );
}

// Small pieces every Make yours step shares.
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { STEPS, type Step } from "./data";

export function Stepper({ at, done, to }: { at: Step; done: Partial<Record<Step, boolean>>; to: (s: Step) => string }) {
  return (
    <nav className="flex flex-wrap gap-1 rounded-[12px] border border-line bg-card p-1">
      {STEPS.map(([id, label], i) => {
        const on = id === at;
        const ok = !on && done[id];
        return (
          <Link key={id} to={to(id)} className={`flex items-center gap-2 rounded-[9px] px-3 py-[7px] ${on ? "bg-ink" : "hover:bg-ground"}`}>
            <span className={`text-[12px] font-bold ${on ? "text-[#B8E0C6]" : ok ? "text-green" : "text-faint"}`}>{ok ? "✓" : i + 1}</span>
            <span className={`text-[13px] ${on ? "font-semibold text-white" : ok ? "font-medium text-ink" : "font-medium text-muted"}`}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function Panel({ children, className = "", pad = true }: { children: ReactNode; className?: string; pad?: boolean }) {
  return <div className={`rounded-[20px] border border-line bg-card ${pad ? "px-5 py-4" : ""} ${className}`}>{children}</div>;
}

export function Spin({ size = 14, tone = "#4F48B8" }: { size?: number; tone?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className="shrink-0 animate-spin">
      <circle cx="8" cy="8" r="6.5" fill="none" stroke="#E6E4DE" strokeWidth="2" />
      <path d="M8 1.5a6.5 6.5 0 0 1 6.5 6.5" fill="none" stroke={tone} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Pill({ children, tone = "agar" }: { children: ReactNode; tone?: "agar" | "indigo" | "amber" | "plain" }) {
  const c = tone === "agar" ? "bg-agar text-greenink" : tone === "indigo" ? "bg-indigobg text-indigo" : tone === "amber" ? "bg-amberbg text-amber" : "bg-ground2 text-muted";
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${c}`}>{children}</span>;
}

export function Note({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "warn" | "bad" }) {
  const c = tone === "warn" ? "border-[#E8D5C4] bg-amberbg text-[#6B4A33]" : tone === "bad" ? "border-[#F1C9C4] bg-[#FBEDEB] text-[#8A2B22]" : "border-line bg-ground text-muted";
  return <div className={`rounded-[12px] border px-3.5 py-2.5 text-[13px] leading-snug ${c}`}>{children}</div>;
}

/** A button in the studio's own sizes: ink (the one to press), line, or the green-on-dark of the voice stage. */
export function Act({ children, onClick, kind = "ink", h = 38, disabled, className = "", title }: { children: ReactNode; onClick?: () => void; kind?: "ink" | "line" | "mint" | "quiet"; h?: number; disabled?: boolean; className?: string; title?: string }) {
  const c = kind === "ink" ? "bg-ink text-white" : kind === "mint" ? "bg-[#B8E0C6] text-ink" : kind === "quiet" ? "border border-strong bg-ground text-faint" : "border border-strong bg-card text-ink hover:bg-ground";
  return (
    <button type="button" title={title} onClick={onClick} disabled={disabled} style={{ height: h }} className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-4 text-[14px] font-medium transition ${c} ${disabled ? "cursor-not-allowed opacity-50" : ""} ${className}`}>
      {children}
    </button>
  );
}

export const Mono = ({ children, className = "" }: { children: ReactNode; className?: string }) => <span className={`font-mono ${className}`}>{children}</span>;

import type { CSSProperties, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Check, MagnifyingGlass } from "@phosphor-icons/react";
import { Logo } from "../../components/shell";

export type Sec = "viral" | "creators" | "make" | "results";
const SECS: [Sec, string, string][] = [
  ["viral", "What's viral", "/v7/viral"],
  ["creators", "Creators", "/v7/creators"],
  ["make", "Make yours", "/v7/make"],
  ["results", "Results", "/v7/results"],
];

/** Labelling tape: the one piece of lab stationery the whole product uses for labels. */
export function Tape({ children, rotate = 0, className = "", style, dark = false }: { children: ReactNode; rotate?: number; className?: string; style?: CSSProperties; dark?: boolean }) {
  return (
    <span
      className={`label inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] px-2 py-1 text-[10px] leading-[13px] ${dark ? "bg-[#0B0C0A] text-[#F7F7F2]" : "bg-[#FAF8F0] text-[#0B0C0A]"} ${className}`}
      style={{ transform: rotate ? `rotate(${rotate}deg)` : undefined, boxShadow: dark ? undefined : "0 1px 3px rgba(0,0,0,.25), inset 0 0 0 1px rgba(11,12,10,.06)", ...style }}
    >
      {children}
    </span>
  );
}

export function Steps({ at }: { at: number }) {
  const s = ["Read your site", "Your plate", "Connect your tools"];
  return (
    <div className="flex items-center gap-5 text-[13px]">
      {s.map((t, i) => (
        <span key={t} className={`flex items-center gap-2 ${i <= at ? "text-[#F7F7F2]" : "text-[#F7F7F2]/40"}`}>
          <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${i < at ? "bg-[#F7F7F2] text-[#0B0C0A]" : i === at ? "ring-1 ring-[#F7F7F2]" : "ring-1 ring-[#F7F7F2]/25"}`}>
            {i < at ? <Check size={10} weight="bold" /> : i + 1}
          </span>
          {t}
        </span>
      ))}
    </div>
  );
}

/** Top bar on the dark bench. Onboarding shows its steps; the app shows its four sections. */
export function BenchBar({ steps, sec }: { steps?: number; sec?: Sec }) {
  const nav = useNavigate();
  return (
    <header className="relative z-[100] flex h-16 items-center justify-between px-6 md:px-8">
      <button type="button" onClick={() => nav("/v7")} className="flex items-center gap-2.5">
        <Logo size={17} white />
      </button>
      {steps !== undefined && <Steps at={steps} />}
      {sec && (
        <nav className="flex items-center gap-1 rounded-full p-1 ring-1 ring-[#F7F7F2]/15">
          {SECS.map(([id, label, to]) => (
            <button key={id} type="button" onClick={() => nav(to)} className={`h-8 rounded-full px-3.5 text-[14px] ${id === sec ? "bg-[#F7F7F2] font-medium text-[#0B0C0A]" : "text-[#F7F7F2]/70"}`}>
              {label}
            </button>
          ))}
        </nav>
      )}
      {sec ? (
        <div className="flex items-center gap-2">
          <span className="flex h-9 items-center gap-2 rounded-[10px] px-3 text-[13px] text-[#F7F7F2]/55 ring-1 ring-[#F7F7F2]/15"><MagnifyingGlass size={14} /> Search reels</span>
          <span className="flex h-9 items-center gap-2 rounded-[10px] pl-1.5 pr-3 text-[13px] text-[#F7F7F2] ring-1 ring-[#F7F7F2]/15">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F7F7F2] text-[11px] font-semibold text-[#0B0C0A]">M</span>maya@withone.ai
          </span>
        </div>
      ) : (
        <span className="w-[140px]" />
      )}
    </header>
  );
}

/** Breadcrumbs on the bench. */
export function Crumbs({ items }: { items: [string, string?][] }) {
  const nav = useNavigate();
  return (
    <div className="flex items-center gap-2 text-[13px]">
      {items.map(([l, to], i) => (
        <span key={l} className="flex items-center gap-2">
          {i > 0 && <span className="text-[#F7F7F2]/25">/</span>}
          {to ? (
            <button type="button" onClick={() => nav(to)} className="text-[#F7F7F2]/55 underline decoration-[#F7F7F2]/20 underline-offset-4">{l}</button>
          ) : (
            <span className="text-[#F7F7F2]">{l}</span>
          )}
        </span>
      ))}
    </div>
  );
}

export const still = () => new URLSearchParams(location.search).has("still");
export const param = (k: string) => new URLSearchParams(location.search).get(k);

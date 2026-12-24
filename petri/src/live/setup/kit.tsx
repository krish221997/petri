// Small pieces the brief and the search setup share: countries (all 195), flags, languages, the
// country search with region picks, chips that add a word in place, and the ink tick box.
import { useState, type ReactNode } from "react";
import { Check as CheckIcon, MagnifyingGlass, Plus, X as XIcon } from "@phosphor-icons/react";
import WORLD from "../../lib/countries.json";

export type Country = { code: string; name: string; lang: string; regions?: string[]; short?: string };
export const COUNTRIES = WORLD.countries as Country[];
export const LANGUAGES = WORLD.languages as Record<string, string>;
export const REGIONS = WORLD.regions as { id: string; label: string }[];
const BY = new Map(COUNTRIES.map((c) => [c.code, c]));
export const countryOf = (code: string) => BY.get(code);
export const countryName = (code: string) => BY.get(code)?.name ?? code;
/** "the UAE", "India": how a sentence names a country. */
export const countryShort = (code: string) => BY.get(code)?.short ?? countryName(code);
export const langName = (code: string) => LANGUAGES[code] ?? code;
export const inRegion = (region: string) => COUNTRIES.filter((c) => c.regions?.includes(region)).map((c) => c.code);

/** "A, B and C". */
export const and = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A country's flag: a small picture from flagcdn, with the code as a fallback. */
export function Flag({ code, w = 20, h = 14, className = "" }: { code: string; w?: number; h?: number; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <span className={`inline-flex shrink-0 items-center justify-center rounded-[3px] bg-ground2 font-mono text-[8px] text-muted ${className}`} style={{ width: w, height: h }}>{code}</span>;
  return <img src={`https://flagcdn.com/w80/${code.toLowerCase()}.png`} alt="" onError={() => setBroken(true)} className={`shrink-0 rounded-[3px] object-cover ${className}`} style={{ width: w, height: h, boxShadow: "0 0 0 0.5px rgba(11,12,10,.12)" }} />;
}

/** The ink tick box on picked cards; an empty outlined box when not picked. */
export function Tick({ on, size = 20 }: { on: boolean; size?: number }) {
  return on
    ? <span className="flex shrink-0 items-center justify-center rounded-md bg-ink text-white" style={{ width: size, height: size }}><CheckIcon size={size * 0.5} weight="bold" /></span>
    : <span className="shrink-0 rounded-md border-[1.5px] border-strong bg-white" style={{ width: size, height: size }} />;
}

/** A dashed "+ Add" chip that turns into a field in place. */
export function AddChip({ label, onAdd, className = "", round = false, placeholder }: { label: string; onAdd: (s: string) => void; className?: string; round?: boolean; placeholder?: string }) {
  const [typing, setTyping] = useState(false);
  const [v, setV] = useState("");
  const done = () => { if (v.trim()) onAdd(v.trim()); setV(""); setTyping(false); };
  const shape = round ? "rounded-full px-[11px]" : "rounded-lg px-2.5";
  if (typing) {
    return (
      <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) onAdd(v.trim()); setV(""); }} className="inline-flex">
        <input autoFocus value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onBlur={done} onKeyDown={(e) => e.key === "Escape" && (setV(""), setTyping(false))}
          className={`h-[30px] w-[190px] border border-ink bg-white py-1.5 text-[13px] leading-4 outline-none placeholder:text-faint ${shape}`} />
      </form>
    );
  }
  return (
    <button type="button" onClick={() => setTyping(true)} className={`inline-flex h-[30px] items-center gap-1 border border-dashed border-strong py-1.5 text-[13px] leading-4 text-muted hover:border-ink hover:text-ink ${shape} ${className}`}>
      <Plus size={11} /> {label}
    </button>
  );
}

/** A word on a chip, with a small remove button that shows on hover. */
export function WordChip({ children, onRemove, tone = "plain", round = false }: { children: ReactNode; onRemove?: () => void; tone?: "plain" | "agar" | "amber"; round?: boolean }) {
  const t = tone === "agar" ? "bg-agar text-ink" : tone === "amber" ? "bg-amberbg text-amber" : "border border-line bg-ground text-ink";
  return (
    <span className={`group/chip inline-flex h-[30px] items-center gap-1 py-1.5 text-[13px] leading-4 ${round ? "rounded-full px-[11px]" : "rounded-lg px-2.5"} ${t}`}>
      {children}
      {onRemove && <button type="button" onClick={onRemove} aria-label="Remove" className="-mr-1 ml-0.5 hidden h-4 w-4 items-center justify-center rounded-full text-faint hover:bg-white/70 hover:text-ink group-hover/chip:inline-flex"><XIcon size={10} weight="bold" /></button>}
    </span>
  );
}

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Countries whose name starts with (then contains) what was typed. */
export function findCountries(q: string, n = 5) {
  const f = fold(q.trim());
  if (!f) return [];
  const starts = COUNTRIES.filter((c) => fold(c.name).startsWith(f) || c.code.toLowerCase() === f || fold(c.short ?? "").replace(/^the /, "").startsWith(f));
  const has = COUNTRIES.filter((c) => !starts.includes(c) && fold(c.name).includes(f));
  return [...starts, ...has].slice(0, n);
}

/** Search all 195 countries; quick region picks under it. */
export function CountrySearch({ picked, onAdd, onRegion, onAnywhere, anywhere, autoFocus = false, compact = false }: { picked: Set<string>; onAdd: (code: string) => void; onRegion: (codes: string[]) => void; onAnywhere: () => void; anywhere: boolean; autoFocus?: boolean; compact?: boolean }) {
  const [q, setQ] = useState("");
  const hits = findCountries(q, compact ? 4 : 5);
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2.5 rounded-[14px] border border-strong bg-white p-3.5">
      <label className="flex h-10 shrink-0 items-center gap-2 rounded-[10px] bg-ground px-3">
        <MagnifyingGlass size={15} className="shrink-0 text-muted" />
        <input autoFocus={autoFocus} value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${COUNTRIES.length} countries`}
          onKeyDown={(e) => { if (e.key === "Enter" && hits[0] && !picked.has(hits[0].code)) { onAdd(hits[0].code); setQ(""); } }}
          className="min-w-0 flex-1 bg-transparent text-[14px] leading-[18px] outline-none placeholder:text-faint" />
        {q && <button type="button" onClick={() => setQ("")} aria-label="Clear" className="text-faint hover:text-ink"><XIcon size={12} /></button>}
      </label>
      {hits.map((c) => {
        const has = picked.has(c.code);
        return (
          <button key={c.code} type="button" disabled={has} onClick={() => { onAdd(c.code); setQ(""); }} className="flex items-center gap-2.5 rounded-lg px-1 py-1.5 text-left enabled:hover:bg-ground">
            <Flag code={c.code} />
            <span className="min-w-0 flex-1 truncate text-[14px] leading-[18px]">{c.name}</span>
            <span className={`text-[13px] leading-4 ${has ? "text-faint" : "font-medium text-greenink"}`}>{has ? "Added" : "Add"}</span>
          </button>
        );
      })}
      {q && !hits.length && <p className="px-1 py-1.5 text-[13px] text-muted">No country called “{q}”.</p>}
      {!q && <p className="px-1 py-1.5 text-[13px] leading-[19px] text-faint">Type a country, or add a whole region.</p>}
      <div className="mt-auto flex flex-wrap gap-1.5 border-t border-ground2 pt-2.5">
        {REGIONS.map((r) => {
          const codes = inRegion(r.id);
          const all = codes.every((c) => picked.has(c));
          return (
            <button key={r.id} type="button" disabled={all} onClick={() => onRegion(codes)} title={all ? `All of ${r.label} is in` : `Adds ${codes.length} countries`}
              className={`rounded-full border px-[9px] py-[5px] text-[12px] leading-4 ${all ? "border-line text-faint" : "border-line text-muted hover:border-strong hover:text-ink"}`}>
              {all ? r.label : `+ ${r.label}`}
            </button>
          );
        })}
        <button type="button" onClick={onAnywhere} className={`rounded-full border px-[9px] py-[5px] text-[12px] leading-4 ${anywhere ? "border-ink bg-ink text-white" : "border-line text-muted hover:border-strong hover:text-ink"}`}>Anywhere</button>
      </div>
    </div>
  );
}

/** The languages people use in these countries, other than the one given, in the order the countries came. */
export function languagesFor(codes: string[], except: string[] = []) {
  const out: string[] = [];
  for (const c of codes) { const l = countryOf(c)?.lang; if (l && !except.includes(l) && !out.includes(l)) out.push(l); }
  return out;
}

/** "$4.99/mo" from "$39.99 a year · $4.99 a month"; the first price when there is no monthly one. */
export function shortPrice(p: string) {
  const parts = p.split(/·|\||;/).map((x) => x.trim()).filter(Boolean);
  const month = parts.find((x) => /month|\/mo\b|monthly/i.test(x));
  const amount = (s: string) => s.match(/[^\s\d.,]{0,3}\s?\d[\d.,]*/)?.[0]?.trim();
  if (month && amount(month)) return `${amount(month)}/mo`;
  return parts[0] ?? p;
}

import { Check, CaretDown, CaretLeft, CaretRight, LockSimple, MagnifyingGlass, Buildings, User, Plus, ArrowRight } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { LOGO, PetriMark, isDark, isPhone } from "../components/kit";

/*
 * One's hosted Connect page (connect.withone.ai). Layout copied from the live page as captured on the
 * Docket/Caravan boards; every string comes from core-ui lib/oauth-connect/copy.ts (origin/one-development,
 * 19 Dec). It is One's screen, in One's palette, not Petri's.
 */
const L = { bg: "#F7F7F2", rail: "#0A0B09", ink: "#0B0C0A", muted: "#57564F", line: "#E6E4DE", control: "#D6D3CA", card: "#FFFFFF", green: "#447E5D", done: "#9BE3BF", ring: "#6FA98A", why: "#EFEBFC", whyInk: "#3F3A99", ground2: "#F0EFEA" };
const D = { bg: "#0B0C0A", rail: "#141412", ink: "#F7F7F2", muted: "#A8A69E", line: "#2A2A27", control: "#3A3A36", card: "#141412", green: "#447E5D", done: "#9BE3BF", ring: "#6FA98A", why: "#1D1C33", whyInk: "#C5C5FB", ground2: "#1B1B19" };
const C = () => (isDark() ? D : L);
const APP = "Petri";

export type Row = { key: string; name: string; account?: string; level?: string; asks: string; connected: boolean };

function Rail({ step, asks }: { step: 1 | 2 | 3; asks: string[] }) {
  const c = C();
  const steps = ["Sign in", "Choose a space", "Connect and set access"];
  return (
    <aside className="relative flex w-[420px] shrink-0 flex-col px-8 pb-8 pt-8" style={{ background: c.rail, borderRight: isDark() ? `1px solid ${c.line}` : undefined }}>
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border text-white" style={{ background: "rgba(255,255,255,.1)", borderColor: "rgba(255,255,255,.16)" }}><PetriMark size={24} /></span>
        <span className="text-[14px] font-semibold tracking-[-0.025em] text-white">{APP}</span>
      </div>
      <h1 className="mt-10 text-[20px] font-semibold leading-[27px] text-white">Connect your tools to {APP}</h1>
      <p className="mt-2.5 text-[13px] leading-[21px]" style={{ color: "rgba(255,255,255,.72)" }}>
        {APP}'s agents work across the tools you connect. The connections stay in your own One account, and you can change or cut them off at any time.
      </p>
      <div className="mt-9 flex flex-col gap-[18px]">
        {steps.map((s, i) => {
          const n = i + 1;
          const done = n < step, active = n === step;
          return (
            <div key={s} className="flex items-center gap-3">
              {done ? (
                <span className="inline-flex h-[22px] w-[22px] items-center justify-center rounded-full" style={{ background: c.done, color: "#0A0B09" }}><Check size={12} weight="bold" /></span>
              ) : (
                <span className="inline-flex h-[22px] w-[22px] items-center justify-center rounded-full border font-mono text-[11px] font-medium" style={{ borderColor: active ? c.ring : "rgba(255,255,255,.24)", color: active ? c.ring : "rgba(255,255,255,.4)" }}>{n}</span>
              )}
              <span className={`text-[13px] ${active ? "font-medium text-white" : ""}`} style={{ color: active ? undefined : done ? "rgba(255,255,255,.72)" : "rgba(255,255,255,.45)" }}>{s}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-auto flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="flex">
            {asks.slice(0, 3).map((k, i) => (
              <span key={k} className="inline-flex h-[22px] w-[22px] items-center justify-center rounded-full bg-white" style={{ marginLeft: i ? -6 : 0, boxShadow: `0 0 0 2px ${c.rail}` }}><img src={LOGO[k]} alt="" className="h-3.5 w-3.5" /></span>
            ))}
          </div>
          <span className="text-[11px] leading-[15px]" style={{ color: "rgba(255,255,255,.72)" }}>{APP} asks for {askNames(asks)}</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px]" style={{ color: "rgba(255,255,255,.72)" }}>
          <LockSimple size={12} weight="bold" /> Secured by <img src="/logos/one-ring-white.svg" alt="" className="ml-0.5 h-3 w-3" /> <span className="font-semibold text-white">One</span>
        </div>
        <div className="text-[12px] font-medium" style={{ color: "rgba(255,255,255,.6)" }}>Cancel and return to {APP}</div>
      </div>
    </aside>
  );
}
const NAMES: Record<string, string> = { apify: "Apify", x: "X", youtube: "YouTube", gmail: "Gmail", hunter: "Hunter", higgsfield: "Higgsfield", elevenlabs: "ElevenLabs", posthog: "PostHog", dub: "Dub" };
const askNames = (a: string[]) => {
  const n = a.map((k) => NAMES[k]);
  return n.length <= 2 ? n.join(" and ") : n.length === 3 ? `${n[0]}, ${n[1]} and ${n[2]}` : `${n[0]}, ${n[1]}, ${n[2]} and ${n.length - 3} more`;
};

function PhoneBar({ step }: { step: number }) {
  const c = C();
  return (
    <div className="flex h-14 items-center gap-2.5 px-4" style={{ background: c.rail }}>
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border text-white" style={{ background: "rgba(255,255,255,.1)", borderColor: "rgba(255,255,255,.16)" }}><PetriMark size={20} /></span>
      <span className="text-[14px] font-semibold text-white">{APP}</span>
      <span className="ml-auto whitespace-nowrap text-11" style={{ color: "rgba(255,255,255,.6)" }}>Step {step} of 3</span>
      <div className="flex gap-1">{[1, 2, 3].map((n) => <span key={n} className="h-1.5 w-4 rounded-full" style={{ background: n <= step ? c.done : "rgba(255,255,255,.2)" }} />)}</div>
    </div>
  );
}

function Shell({ step, asks, children, chip = true }: { step: 1 | 2 | 3; asks: string[]; children: ReactNode; chip?: boolean }) {
  const c = C();
  const phone = isPhone();
  if (phone)
    return (
      <div className="min-h-screen" style={{ background: c.bg, fontFamily: "Inter, system-ui" }}>
        <PhoneBar step={step} />
        <div className="px-4 pb-10 pt-5">{children}</div>
        <div className="flex items-center justify-center gap-1.5 pb-8 text-[11px]" style={{ color: c.muted }}><LockSimple size={12} weight="bold" /> Secured by <span className="font-semibold" style={{ color: c.ink }}>One</span></div>
      </div>
    );
  return (
    <div className="relative flex min-h-screen" style={{ background: c.bg, fontFamily: "Inter, system-ui" }}>
      <Rail step={step} asks={asks} />
      <main className="relative flex flex-1 justify-center">
        {chip && (
          <div className="absolute right-11 top-5 flex h-9 items-center gap-2 rounded-full border pl-1.5 pr-3" style={{ borderColor: c.line, background: c.card }}>
            <span className="relative inline-flex h-6 w-6 items-center justify-center rounded-full text-[9px] font-semibold" style={{ background: c.ground2, color: c.ink }}>M
              <span className="absolute bottom-[-1px] right-[-1px] h-2 w-2 rounded-full" style={{ background: "#2F6A48", boxShadow: `0 0 0 1.5px ${c.card}` }} />
            </span>
            <span className="text-[11px]" style={{ color: c.ink }}>maya@withone.ai</span>
            <span className="text-[11px]" style={{ color: c.muted }}>· Personal</span>
            <CaretDown size={12} style={{ color: c.muted }} />
          </div>
        )}
        <div className="w-[520px] pt-[76px]">{children}</div>
      </main>
    </div>
  );
}

const GreenBtn = ({ children, dim = false }: { children: ReactNode; dim?: boolean }) => {
  const c = C();
  return <div className="flex h-11 w-full items-center justify-center rounded-[10px] text-[12px] font-medium text-white" style={{ background: c.green, opacity: dim ? 0.45 : 1 }}>{children}</div>;
};

export function SignIn() {
  const c = C();
  const asks = ["apify", "x", "youtube"];
  return (
    <Shell step={1} asks={asks} chip={false}>
      <h2 className="text-[24px] font-semibold leading-[36px]" style={{ color: c.ink }}>Sign in to continue</h2>
      <p className="mt-2 text-[14px] leading-[23px]" style={{ color: c.muted }}>{APP} uses One to keep the connection between your tools and its agents. We send a code to your email, no password needed.</p>
      <div className="mt-6 flex items-center gap-2.5 rounded-[12px] border px-4 py-3" style={{ borderColor: c.line, background: c.card }}>
        <span className="text-[12px]" style={{ color: c.muted }}>{APP} is asking for</span>
        <span className="ml-auto flex">{asks.map((k, i) => <span key={k} className="inline-flex h-6 w-6 items-center justify-center rounded-full border bg-white" style={{ marginLeft: i ? -6 : 0, borderColor: c.line }}><img src={LOGO[k]} className="h-3.5 w-3.5" alt="" /></span>)}</span>
        <span className="text-[12px] font-medium" style={{ color: c.ink }}>Apify, X, YouTube</span>
      </div>
      <label className="mt-6 block text-[13px] font-medium" style={{ color: c.ink }}>Email</label>
      <div className="mt-2 flex h-11 items-center rounded-[10px] border px-3 text-[14px]" style={{ borderColor: c.control, background: c.card, color: c.ink }}>maya@withone.ai</div>
      <div className="mt-4"><GreenBtn>Email me a code</GreenBtn></div>
      <p className="mt-4 text-[12px] leading-[19px]" style={{ color: c.muted }}>{APP} never sees your passwords and only gets what you approve. Disconnect anything, any time.</p>
      <p className="mt-6 text-[11px]" style={{ color: c.muted }}>By continuing you agree to One's <u>Terms</u> and <u>Privacy Policy</u>.</p>
    </Shell>
  );
}

export function Code() {
  const c = C();
  const chars = ["K", "7", "Q", "2", "M", ""];
  return (
    <Shell step={1} asks={["apify", "x", "youtube"]} chip={false}>
      <div className="flex items-center gap-1.5 text-[12px]" style={{ color: c.muted }}><CaretLeft size={14} />Use a different email</div>
      <h2 className="mt-5 text-[24px] font-semibold leading-[36px]" style={{ color: c.ink }}>Check your email</h2>
      <p className="mt-2 text-[14px] leading-[23px]" style={{ color: c.muted }}>We sent a six-character code to <span style={{ color: c.ink }}>maya@withone.ai</span>. It works for 15 minutes.</p>
      <div className="mt-7 flex gap-2">
        {chars.map((ch, i) => (
          <span key={i} className="inline-flex h-14 w-[52px] items-center justify-center rounded-[10px] border font-mono text-[22px] font-medium" style={{ borderColor: i === 5 ? c.ink : c.control, background: c.card, color: c.ink, boxShadow: i === 5 ? `0 0 0 3px ${isDark() ? "rgba(247,247,242,.12)" : "rgba(11,12,10,.08)"}` : undefined }}>{ch}</span>
        ))}
      </div>
      <div className="mt-6"><GreenBtn dim>Sign in</GreenBtn></div>
      <p className="mt-4 text-[13px]" style={{ color: c.muted }}>Didn't get it? <span className="font-medium" style={{ color: c.ink }}>Send a new code</span> in 0:42</p>
    </Shell>
  );
}

export function Space() {
  const c = C();
  const opts = [
    { icon: <User size={18} />, t: "Personal", d: "Only you can use and manage these connections.", on: true },
    { icon: <Buildings size={18} />, t: "One", d: "Organization · 8 members can see that Petri is connected.", on: false },
  ];
  return (
    <Shell step={2} asks={["apify", "x", "youtube"]}>
      <h2 className="text-[24px] font-semibold leading-[36px]" style={{ color: c.ink }}>Where should these connections live?</h2>
      <p className="mt-2 text-[14px] leading-[23px]" style={{ color: c.muted }}>This decides who else can use and manage them. You can move them later.</p>
      <div className="mt-6 flex flex-col gap-3">
        {opts.map((o) => (
          <div key={o.t} className="flex items-center gap-3 rounded-[12px] border px-4 py-4" style={{ borderColor: o.on ? c.ink : c.line, background: c.card, boxShadow: o.on ? `0 0 0 1px ${c.ink}` : undefined }}>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[8px]" style={{ background: c.ground2, color: c.ink }}>{o.icon}</span>
            <div className="flex-1"><div className="text-[14px] font-semibold" style={{ color: c.ink }}>{o.t}</div><div className="text-[13px]" style={{ color: c.muted }}>{o.d}</div></div>
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border" style={{ borderColor: o.on ? c.ink : c.control }}>{o.on && <span className="h-2 w-2 rounded-full" style={{ background: c.ink }} />}</span>
          </div>
        ))}
      </div>
      <div className="mt-6"><GreenBtn>Continue</GreenBtn></div>
    </Shell>
  );
}

function ListCard({ rows, why, selecting = false }: { rows: Row[]; why: string; selecting?: boolean }) {
  const c = C();
  const done = rows.filter((r) => r.connected).length;
  return (
    <>
      <div className="mt-6 flex gap-3 rounded-[12px] px-4 py-3.5" style={{ background: c.why }}>
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-white" style={{ background: "#0B0C0A" }}><PetriMark size={20} /></span>
        <div>
          <div className="text-[11px] font-medium" style={{ color: c.whyInk }}>Why {APP} asks</div>
          <div className="mt-0.5 text-[13px] leading-[21px]" style={{ color: c.ink }}>{why}</div>
        </div>
      </div>
      <div className="mt-4 overflow-hidden rounded-[12px] border" style={{ borderColor: c.line, background: c.card }}>
        <div className="flex h-[45px] items-center border-b px-4" style={{ borderColor: c.line }}>
          <span className="text-[13px] font-semibold" style={{ color: c.ink }}>{rows.length} apps</span>
          <span className="ml-auto flex items-center gap-1">{rows.map((r, i) => <span key={i} className="h-1.5 w-1.5 rounded-full" style={{ background: r.connected ? c.green : c.control }} />)}</span>
          <span className="ml-2 text-[13px]" style={{ color: c.muted }}><b style={{ color: c.ink, fontWeight: 600 }}>{done} of {rows.length}</b> {selecting ? "selected" : "connected"}</span>
        </div>
        {rows.map((r, i) => (
          <div key={r.key} className="flex min-h-[60px] items-center gap-3 py-2.5 pl-4 pr-3" style={{ borderTop: i ? `1px solid ${c.line}` : undefined }}>
            {r.connected && <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] text-white" style={{ background: c.ink, color: c.card }}><Check size={10} weight="bold" /></span>}
            <span className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border bg-white" style={{ borderColor: c.line }}>
              <img src={LOGO[r.key]} alt="" className="h-5 w-5" />
              {r.connected && <span className="absolute bottom-[-4px] right-[-4px] inline-flex h-4 w-4 items-center justify-center rounded-full text-white" style={{ background: c.green, boxShadow: `0 0 0 2px ${c.card}` }}><Check size={8} weight="bold" /></span>}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-semibold leading-[21px]" style={{ color: c.ink }}>{r.name}</div>
              <div className="flex items-center gap-1 truncate text-[13px] leading-[19px]" style={{ color: c.muted }}>{r.connected ? <>{r.account}<CaretDown size={12} /></> : r.asks}</div>
            </div>
            {r.connected ? (
              <span className="inline-flex h-8 min-w-24 shrink-0 items-center justify-center gap-2 rounded-[10px] border px-3 text-[13px] font-medium" style={{ borderColor: c.control, color: c.ink, background: c.card }}>{r.level}<CaretDown size={10} /></span>
            ) : (
              <span className="inline-flex h-8 min-w-24 shrink-0 items-center justify-center rounded-[10px] border px-3.5 text-[13px] font-medium" style={{ borderColor: c.control, color: c.ink, background: c.card }}>Connect</span>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

export const LEARN_WHY = "Petri searches TikTok, Instagram and LinkedIn through your Apify account, X through your X account and YouTube for Shorts. It only reads public posts, and never posts for you.";

export function Consent({ rows, why, asks }: { rows: Row[]; why: string; asks: string[] }) {
  const c = C();
  const done = rows.filter((r) => r.connected).length;
  const all = done === rows.length;
  return (
    <Shell step={3} asks={asks}>
      <div className="flex items-center gap-1.5 text-[12px]" style={{ color: c.muted }}><CaretLeft size={14} />Back</div>
      <h2 className="mt-5 text-[24px] font-semibold leading-[36px]" style={{ color: c.ink }}>Connect and set access</h2>
      <p className="mt-2 text-[14px] leading-[23px]" style={{ color: c.muted }}>Choose what {APP} can reach. You can lower any level, and it only gets what you allow.</p>
      <ListCard rows={rows} why={why} />
      {done > 0 ? (
        <div className="mt-5 flex items-center gap-2.5">
          <div className="flex">{rows.filter((r) => r.connected).map((r, i) => <span key={r.key} className="inline-flex h-6 w-6 items-center justify-center rounded-full border bg-white" style={{ marginLeft: i ? -6 : 0, borderColor: c.bg }}><img src={LOGO[r.key]} alt="" className="h-3.5 w-3.5" /></span>)}</div>
          <span className="text-[13px]" style={{ color: c.muted }}>{APP} gets <b style={{ color: c.ink, fontWeight: 600 }}>{done} {done === 1 ? "app" : "apps"}</b></span>
          <span className="flex items-center gap-1 text-[13px] font-medium underline" style={{ color: c.ink }}>Review<CaretDown size={10} /></span>
        </div>
      ) : (
        <p className="mt-5 text-[13px]" style={{ color: c.muted }}>Connect at least one app to continue. You can add the others later.</p>
      )}
      <div className="mt-4"><GreenBtn dim={done === 0}>{done === 0 ? "Allow access" : `Allow access to ${done} ${done === 1 ? "app" : "apps"}`}</GreenBtn></div>
      <div className="mt-2 flex justify-center"><span className="inline-flex h-8 items-center px-3 text-[12px] font-medium" style={{ color: c.muted }}>Cancel</span></div>
      {!all && done > 0 && <span className="hidden">{all}</span>}
    </Shell>
  );
}

export function CustomActions() {
  const c = C();
  const groups: [string, [string, boolean][]][] = [
    ["Write", [["Create a draft", true], ["Send a draft", false], ["Send an email", false], ["Update a draft", false]]],
    ["Read", [["Get a message", false], ["List messages", false], ["Get a thread", false]]],
    ["Delete", [["Delete a draft", false], ["Trash a message", false]]],
  ];
  return (
    <Shell step={3} asks={["gmail", "hunter"]}>
      <div className="flex items-center gap-1.5 text-[12px]" style={{ color: c.muted }}><CaretLeft size={14} />Connect and set access <CaretRight size={10} /> <span style={{ color: c.ink }}>Custom actions</span></div>
      <h2 className="mt-5 text-[24px] font-semibold leading-[36px]" style={{ color: c.ink }}>Pick the exact actions</h2>
      <p className="mt-2 text-[14px] leading-[23px]" style={{ color: c.muted }}>Anything you leave off gets blocked for Gmail, even if {APP} asks for it.</p>
      <div className="mt-5 flex h-10 items-center gap-2 rounded-[10px] border px-3 text-[13px]" style={{ borderColor: c.control, background: c.card, color: c.muted }}><MagnifyingGlass size={14} />Search actions</div>
      <div className="mt-3 overflow-hidden rounded-[12px] border" style={{ borderColor: c.line, background: c.card }}>
        <div className="flex h-[45px] items-center gap-2 border-b px-4" style={{ borderColor: c.line }}>
          <img src={LOGO.gmail} className="h-4 w-4" alt="" />
          <span className="text-[13px] font-semibold" style={{ color: c.ink }}>Gmail actions</span>
          <span className="ml-auto text-[13px]" style={{ color: c.muted }}><b style={{ color: c.ink, fontWeight: 600 }}>1</b> selected</span>
          <span className="ml-3 text-[12px] font-medium" style={{ color: c.muted }}>Clear all</span>
        </div>
        {groups.map(([g, items]) => (
          <div key={g}>
            <div className="flex h-9 items-center px-4 text-[11px] font-medium" style={{ background: c.ground2, color: c.muted }}>{g} · {items.length}{g === "Write" ? " · 1 selected" : ""}</div>
            {items.map(([t, on]) => (
              <div key={t} className="flex h-11 items-center gap-3 px-4" style={{ borderTop: `1px solid ${c.line}` }}>
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-[4px] border" style={{ background: on ? c.ink : c.card, borderColor: on ? c.ink : c.control, color: c.card }}>{on && <Check size={10} weight="bold" />}</span>
                <span className="text-[13px]" style={{ color: c.ink }}>{t}</span>
                <span className="ml-auto font-mono text-[11px]" style={{ color: c.muted }}>{g === "Read" ? "read" : g === "Write" ? "write" : "del"}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <p className="mt-3 text-[12px]" style={{ color: c.muted }}>One blocks anything outside this list before it reaches Gmail.</p>
      <div className="mt-4"><GreenBtn>Save 1 action</GreenBtn></div>
    </Shell>
  );
}

export function Finishing({ asks }: { asks: string[] }) {
  const c = C();
  return (
    <Shell step={3} asks={asks}>
      <div className="flex flex-col items-center pt-16 text-center">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full" style={{ background: isDark() ? "#16231C" : "#E9F2EC", color: isDark() ? "#9BE3BF" : "#2F6A4C" }}><Check size={26} weight="bold" /></span>
        <h2 className="mt-6 text-[24px] font-semibold leading-[36px]" style={{ color: c.ink }}>{APP} is connected</h2>
        <p className="mt-2 max-w-[400px] text-[14px] leading-[23px]" style={{ color: c.muted }}>{APP} can now use these apps at the levels you set. You can change them any time in One.</p>
        <div className="mt-6 flex">{asks.map((k, i) => <span key={k} className="inline-flex h-9 w-9 items-center justify-center rounded-full border bg-white" style={{ marginLeft: i ? -8 : 0, borderColor: c.bg }}><img src={LOGO[k]} alt="" className="h-5 w-5" /></span>)}</div>
        <p className="mt-8 text-[13px]" style={{ color: c.muted }}>Taking you back in 3 seconds…</p>
        <span className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-4 text-[13px] font-medium" style={{ borderColor: c.control, color: c.ink, background: c.card }}>Return to {APP} now <ArrowRight size={12} /></span>
      </div>
    </Shell>
  );
}

/* Routes: the three asks Petri makes, each at the moment it needs them. */
export const LearnEmpty = () => (
  <Consent asks={["apify", "x", "youtube"]} why={LEARN_WHY} rows={[
    { key: "apify", name: "Apify", asks: "Asks for 2 specific actions", connected: false },
    { key: "x", name: "X", asks: "Asks for read only", connected: false },
    { key: "youtube", name: "YouTube", asks: "Asks for read only", connected: false },
  ]} />
);
export const LearnDone = () => (
  <Consent asks={["apify", "x", "youtube"]} why={LEARN_WHY} rows={[
    { key: "apify", name: "Apify", account: "maya-one", level: "2 actions", asks: "", connected: true },
    { key: "x", name: "X", account: "@maya_one", level: "Read only", asks: "", connected: true },
    { key: "youtube", name: "YouTube", account: "maya@withone.ai", level: "Read only", asks: "", connected: true },
  ]} />
);
export const ReachConsent = () => (
  <Consent asks={["gmail", "hunter"]} why="Petri finds a creator's business email with Hunter, then saves your message as a draft in Gmail. It can't send, read or delete your email." rows={[
    { key: "gmail", name: "Gmail", account: "maya@withone.ai", level: "1 action", asks: "", connected: true },
    { key: "hunter", name: "Hunter", account: "One", level: "Read only", asks: "", connected: true },
  ]} />
);
export const MakeConsent = () => (
  <Consent asks={["higgsfield", "elevenlabs"]} why="Petri makes your version of a video with your own Higgsfield and ElevenLabs accounts. It shows you the cost and asks before every render." rows={[
    { key: "higgsfield", name: "Higgsfield", asks: "Asks for read & write", connected: false },
    { key: "elevenlabs", name: "ElevenLabs", account: "One", level: "Read & write", asks: "", connected: true },
  ]} />
);
export const LearnFinishing = () => <Finishing asks={["apify", "x", "youtube"]} />;
export { Plus };

// Your search: the old "Your brief" and "Search setup" in one page (D06, M03), and Your sites (D03, M12).
import type { CSSProperties, ReactNode } from "react";
import { CaretDown, Globe, PencilSimple, Plus, Sparkle, Star, Translate, CalendarBlank, UsersThree } from "@phosphor-icons/react";
import { Btn, D, Find, Frame, Header, KindBars, KindChip, Kind, Label, MFrame, PLogo, findsList, k, usd } from "./kit";
import { APP_NAME, AddWord, FEATURES, LEARNED, PAGES, PLAN, QUOTE, SetupCSS, SitesList, TOPICS, Toggle, Word } from "./Setup";

const APPS4 = ["youtube", "instagram", "tiktok", "x"] as const;
const SWATCH: Record<string, string> = { youtube: "#0B0C0A", instagram: "#8F8B80", tiktok: "#D6D3CA" };
const per = (a: string) => QUOTE.per[a] as { videos: number; creators: number; usd: number } | undefined;
const ON = (a: string) => PLAN.apps.includes(a);
/** A cost only where money is spent; nothing at all for a free app. */
const money = (x: number) => (x > 0 ? `$${x.toFixed(2)}` : "");
const COUNTS: { kind: Kind; rule: string }[] = [
  { kind: "breakout", rule: `${D.search.rule.over}× their average or more` },
  { kind: "steady", rule: `${Math.round(D.finds.rules.steadyShare * D.finds.rules.window)} of ${D.finds.rules.window} above half their average` },
  { kind: "rising", rule: `Last ${D.finds.rules.window} at ${D.finds.rules.risingBy}× the ${D.finds.rules.window} before` },
  { kind: "most", rule: "Biggest on your topics" },
];
/** One real creator per kind whose last posts show the rule plainly. Rising shows 20 posts: the 10 before, then the newest 10. */
const ALLF = findsList();
export const EXAMPLE: Record<string, { f: Find; n: number }> = {
  breakout: { f: ALLF.find((f) => f.kind === "breakout")!, n: 10 },
  steady: { f: ALLF.find((f) => f.kind === "steady")!, n: 10 },
  rising: { f: ALLF.find((f) => f.kind === "rising" && f.name.startsWith("Technical Akbar")) ?? ALLF.find((f) => f.kind === "rising")!, n: 20 },
  most: { f: ALLF.find((f) => f.kind === "most" && f.views != null && f.views === Math.max(...f.hist)) ?? ALLF.find((f) => f.kind === "most")!, n: 10 },
};
const markets = (D.brief.markets as any[]).map((m) => (m.code === "AE" ? "UAE" : m.code === "US" ? "US" : m.name)).join(", ");
const lang = PLAN.language === "en" ? "English" : PLAN.language;
const sizes = `${k(PLAN.followers[0])} to ${k(PLAN.followers[1])} followers`;

function Section({ label, right, children, style }: { label: string; right?: ReactNode; children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="card" style={{ padding: 20, ...style }}>
      <div className="flex items-center justify-between" style={{ marginBottom: 14 }}><Label>{label}</Label>{right}</div>
      {children}
    </div>
  );
}

function Offer({ phone }: { phone?: boolean }) {
  return (
    <div className="flex items-center gap-3" style={{ minHeight: 44, borderRadius: 10, background: "#F0EFEA", padding: phone ? "10px 12px" : "0 14px" }}>
      <span className="flex-1" style={{ fontSize: 15, lineHeight: "22px" }}>{LEARNED.offer}</span>
      <PencilSimple size={16} color="#7C7A72" />
    </div>
  );
}

/** Board states for the topic editor: one row hovered, one row being edited. */
type RowState = "plain" | "hover" | "edit";
const HOVER_ROW = 1; // Inbox bill finder
const EDIT_ROW = 4; // Bank texts to spends
const TYPED = (LEARNED.keywords ?? []).find((w) => /track/.test(w)) ?? "money tracking"; // a real keyword from the read, being typed as a phrase
/** Features the read found that are not topics yet, leads first: quick adds. */
const QUICK = [...FEATURES].filter((f) => !TOPICS.some((t) => t.name.toLowerCase() === f.name.toLowerCase())).sort((x, y) => Number(y.star) - Number(x.star)).slice(0, 3);

function Caret() { return <span className="su-caret" style={{ display: "inline-block", width: 1.5, height: 17, background: "#0B0C0A", marginLeft: 1, verticalAlign: "-3px" }} />; }

function TopicName({ t, state }: { t: (typeof TOPICS)[number]; state: RowState }) {
  const leads = t.star && <div className="flex items-center gap-1" style={{ fontSize: 12, lineHeight: "16px", color: "#447D5D", fontWeight: 500, marginTop: 4 }}><Star size={11} weight="fill" />Leads</div>;
  if (state === "edit") return (
    <div>
      <div className="flex items-center" style={{ height: 32, margin: "-6px 0 0 -9px", padding: "0 8px", borderRadius: 8, background: "#fff", border: "1.5px solid #447D5D", boxShadow: "0 0 0 3px rgba(68,125,93,.16)", fontSize: 14, fontWeight: 600 }}>
        <span className="clamp1">{t.name}</span><Caret />
      </div>
      {leads}
      <div className="flex items-center gap-1.5" style={{ marginTop: 10, fontSize: 13, fontWeight: 500, color: "#0B0C0A" }}><Sparkle size={14} color="#447D5D" weight="fill" />Suggest phrases</div>
    </div>
  );
  return (
    <div>
      <div className="flex items-center gap-1.5" style={{ fontSize: 14, fontWeight: 600, lineHeight: "20px" }}>{t.name}{state === "hover" && <PencilSimple size={13} color="#7C7A72" />}</div>
      {leads}
    </div>
  );
}

function TopicRow({ t, first, state = "plain" }: { t: (typeof TOPICS)[number]; first?: boolean; state?: RowState }) {
  const live = state !== "plain";
  return (
    <div className="flex items-start" style={{ gap: 14, padding: "12px 10px", margin: "0 -10px", borderTop: first ? "none" : "1px solid #E6E4DE", borderRadius: live ? 12 : 0, background: live ? "#F7F7F2" : undefined }}>
      <div style={{ paddingTop: 3 }}><Toggle on /></div>
      <div style={{ width: 160, flexShrink: 0, paddingTop: 2 }}><TopicName t={t} state={state} /></div>
      <div className="flex min-w-0 flex-1 flex-col" style={{ gap: 6 }}>
        <div className="flex flex-wrap" style={{ gap: 6 }}>
          <span className="inline-flex items-center gap-1" style={{ height: 26, padding: "0 2px" }}><PLogo p="youtube" s={14} /><PLogo p="tiktok" s={12} /></span>
          {t.phrases.map((p) => <Word key={p} remove>{p}</Word>)}
          {state === "edit" ? <AddWord label="phrase" typed={TYPED} /> : <AddWord label="phrase" />}
        </div>
        <div className="flex flex-wrap" style={{ gap: 6 }}>
          <span className="inline-flex items-center" style={{ height: 26, padding: "0 3px" }}><PLogo p="instagram" s={13} /></span>
          {t.hashtags.map((h) => <Word key={h} tag remove>{h}</Word>)}
          <AddWord label="hashtag" />
        </div>
      </div>
    </div>
  );
}

function AddTopic({ phone }: { phone?: boolean }) {
  return (
    <div className="flex items-start" style={{ gap: phone ? 10 : 14, padding: phone ? "14px 0 0" : "14px 0 2px", borderTop: "1px solid #E6E4DE" }}>
      {!phone && <span style={{ width: 34, height: 36, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><span style={{ width: 22, height: 22, borderRadius: 99, border: "1px dashed #D6D3CA", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "#57564F" }}><Plus size={11} weight="bold" /></span></span>}
      <div className="min-w-0 flex-1">
        <div className="flex items-center" style={{ height: phone ? 44 : 36, padding: "0 12px", borderRadius: 10, border: "1px solid #D6D3CA", background: "#fff", fontSize: 14, color: "#7C7A72", maxWidth: phone ? undefined : 340 }}>A topic, like ‘splitting rent’</div>
        <div className="flex flex-wrap items-center" style={{ gap: 6, marginTop: 10 }}>
          <span className="t-small faint" style={{ marginRight: 2 }}>From your site</span>
          {QUICK.map((f) => <AddWord key={f.name} label={f.name} />)}
        </div>
      </div>
    </div>
  );
}

/** Phone: rows fold to their first phrase; the row being edited opens up. */
function MTopicRow({ t, first, state = "plain" }: { t: (typeof TOPICS)[number]; first?: boolean; state?: RowState }) {
  const more = t.phrases.length - 1 + t.hashtags.length;
  const name = (
    <span className="flex items-center gap-1.5" style={{ fontSize: 14, fontWeight: 600, lineHeight: "20px" }}>{t.name}{t.star && <Star size={12} weight="fill" color="#447D5D" />}<PencilSimple size={13} color="#7C7A72" /></span>
  );
  if (state === "edit") return (
    <div style={{ padding: 12, margin: "4px -12px 4px", borderRadius: 12, background: "#F7F7F2" }}>
      <div className="flex items-center justify-between gap-3" style={{ marginBottom: 10 }}>
        <div className="flex flex-1 items-center" style={{ height: 40, padding: "0 10px", borderRadius: 8, background: "#fff", border: "1px solid #D6D3CA", fontSize: 14, fontWeight: 600 }}>{t.name}</div>
        <Toggle on />
      </div>
      <div className="flex flex-wrap" style={{ gap: 6 }}>
        <span className="inline-flex items-center gap-1" style={{ height: 26, padding: "0 2px" }}><PLogo p="youtube" s={14} /><PLogo p="tiktok" s={12} /></span>
        {t.phrases.map((p) => <Word key={p} remove>{p}</Word>)}
        <AddWord label="phrase" typed={TYPED} focused />
      </div>
      <div className="flex flex-wrap" style={{ gap: 6, marginTop: 6 }}>
        <span className="inline-flex items-center" style={{ height: 26, padding: "0 3px" }}><PLogo p="instagram" s={13} /></span>
        {t.hashtags.map((h) => <Word key={h} tag remove>{h}</Word>)}
        <AddWord label="hashtag" />
      </div>
      <div className="flex items-center gap-1.5" style={{ marginTop: 12, fontSize: 13, fontWeight: 500 }}><Sparkle size={14} color="#447D5D" weight="fill" />Suggest phrases</div>
    </div>
  );
  return (
    <div style={{ padding: first ? "0 0 12px" : "12px 0", borderTop: first ? "none" : "1px solid #E6E4DE" }}>
      <div className="flex items-center justify-between gap-3" style={{ marginBottom: 8 }}>{name}<Toggle on /></div>
      <div className="flex flex-wrap" style={{ gap: 6 }}>
        {t.phrases.slice(0, 1).map((p) => <Word key={p} remove>{p}</Word>)}
        <Word style={{ background: "transparent", border: "1px solid #E6E4DE", color: "#57564F" }}>+{more}</Word>
      </div>
    </div>
  );
}

function CountTile({ c, w = 126 }: { c: (typeof COUNTS)[number]; w?: number }) {
  return (
    <div style={{ border: "1px solid #E6E4DE", borderRadius: 12, padding: 14 }}>
      <div className="flex items-center justify-between"><KindChip kind={c.kind} size="sm" /><Toggle on size="sm" /></div>
      <div style={{ marginTop: 14 }}><KindBars f={EXAMPLE[c.kind].f} n={EXAMPLE[c.kind].n} w={w} h={34} /></div>
      <div className="mono" style={{ fontSize: 11, lineHeight: "15px", color: "#57564F", marginTop: 10 }}>{c.rule}</div>
    </div>
  );
}

function Where({ phone }: { phone?: boolean }) {
  const items: [ReactNode, string][] = [[<Globe size={15} />, markets], [<Translate size={15} />, lang], [<CalendarBlank size={15} />, `Last ${PLAN.windowDays} days`], [<UsersThree size={15} />, sizes]];
  return (
    <div className="flex flex-wrap" style={{ gap: 8 }}>
      {items.map(([ic, l], i) => (
        <span key={i} className="inline-flex items-center gap-2 whitespace-nowrap" style={{ height: phone ? 36 : 34, padding: "0 10px", borderRadius: 10, border: "1px solid #E6E4DE", background: "#fff", fontSize: 13, fontWeight: 500 }}>
          <span style={{ color: "#57564F", display: "inline-flex" }}>{ic}</span>{l}<CaretDown size={12} color="#7C7A72" />
        </span>
      ))}
    </div>
  );
}

/** 300 dots, one per video the search will bring back, coloured by the app it comes from. */
function Dots({ cols = 30, s = 6, g = 3.5 }: { cols?: number; s?: number; g?: number }) {
  const dots: string[] = [];
  for (const a of PLAN.apps) for (let i = 0; i < (per(a)?.videos ?? 0); i++) dots.push(SWATCH[a]);
  const rows = Math.ceil(dots.length / cols);
  const W = cols * s + (cols - 1) * g, H = rows * s + (rows - 1) * g;
  // fill column by column so each app is one block, left to right
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: "block" }}>
      {dots.map((c, i) => { const col = Math.floor(i / rows), row = i % rows; return <rect key={i} x={col * (s + g)} y={row * (s + g)} width={s} height={s} rx={s / 2} fill={c} />; })}
    </svg>
  );
}

function Summary({ phone }: { phone?: boolean }) {
  const paid = PLAN.apps.filter((a: string) => (per(a)?.usd ?? 0) > 0).map((a: string) => APP_NAME[a]);
  return (
    <div className="card" style={{ width: phone ? "auto" : 360, flexShrink: 0, padding: phone ? 16 : 24, position: phone ? "relative" : "sticky", top: phone ? undefined : 24 }}>
      <Label>This search</Label>
      <div className="t-big" style={{ marginTop: 10, textWrap: "balance" } as CSSProperties}>About {PLAN.videos} videos and {PLAN.creators} creators</div>
      <div style={{ marginTop: 18 }}><Dots cols={phone ? 30 : 30} s={phone ? 6.4 : 6.6} g={phone ? 4 : 4} /></div>
      <div className="flex flex-col" style={{ marginTop: 18, gap: 4 }}>
        {APPS4.map((a) => {
          const q = per(a), on = !!(ON(a) && q);
          return (
            <div key={a} className="flex items-center gap-2.5" style={{ height: 36, fontSize: 14, color: on ? "#0B0C0A" : "#7C7A72" }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: on ? SWATCH[a] : "transparent", border: on ? "none" : "1px solid #D6D3CA", flexShrink: 0 }} />
              <span style={{ opacity: on ? 1 : 0.45, display: "inline-flex" }}><PLogo p={a} s={16} /></span>
              <span style={{ fontWeight: 500, width: phone ? 78 : 82 }}>{APP_NAME[a]}</span>
              <span className="mono flex-1" style={{ fontSize: 12, color: "#57564F" }}>{on ? `${q!.videos} videos` : "Off"}</span>
              <span className="mono" style={{ fontSize: 13, width: 44, textAlign: "right", color: "#0B0C0A" }}>{on ? money(q!.usd) : ""}</span>
              <Toggle on={on} size="sm" />
            </div>
          );
        })}
      </div>
      <div style={{ height: 1, background: "#E6E4DE", margin: "16px 0 12px" }} />
      <div className="flex items-baseline justify-between"><span style={{ fontSize: 15, fontWeight: 600 }}>Total</span><span className="mono" style={{ fontSize: 17, fontWeight: 500 }}>{usd(QUOTE.usd)}</span></div>
      <div className="t-small muted" style={{ marginTop: 4 }}>About {QUOTE.minutes} min · stops at <span className="mono" style={{ fontSize: 12 }}>${PLAN.capUsd}</span> · {paid.join(" and ")} on your Apify</div>
      {!phone && <div style={{ marginTop: 18 }}><Btn full size="lg" cost={usd(QUOTE.usd)}>Start search</Btn></div>}
    </div>
  );
}

function SearchBody() {
  return (
    <>
      <div className="flex" style={{ gap: 24, marginTop: 20, alignItems: "flex-start" }}>
        <div className="flex min-w-0 flex-1 flex-col" style={{ gap: 16 }}>
          <Section label="What you sell" right={<span className="t-tiny faint">from {PAGES.length} pages</span>}>
            <Offer />
            <div style={{ marginTop: 10 }}><Where /></div>
          </Section>
          <Section label="Topics" right={<span className="t-tiny faint flex items-center gap-1.5">{TOPICS.length} on · <PLogo p="youtube" s={11} /><PLogo p="tiktok" s={10} />phrases · <PLogo p="instagram" s={11} />hashtags</span>}>
            {TOPICS.map((t, i) => <TopicRow key={t.name} t={t} first={i === 0} state={i === EDIT_ROW ? "edit" : i === HOVER_ROW ? "hover" : "plain"} />)}
            <AddTopic />
          </Section>
        </div>
        <Summary />
      </div>
      <Section label="What counts" right={<span className="t-tiny faint">read from each creator's last 30 posts</span>} style={{ marginTop: 16 }}>
        <div className="grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>{COUNTS.map((c) => <CountTile key={c.kind} c={c} w={224} />)}</div>
      </Section>
    </>
  );
}

// ---------------------------------------------------------------- D06
export function Search() {
  return (
    <Frame nav="search">
      <SetupCSS />
      <Header eyebrow="Set up" title="Your search" lead="What Petri looks for, where, and what it costs" />
      <SearchBody />
    </Frame>
  );
}

// ---------------------------------------------------------------- D03 your sites (switcher open over Your search)
export function Sites() {
  return (
    <Frame nav="search" switcher>
      <SetupCSS />
      <Header eyebrow="Set up" title="Your search" lead="What Petri looks for, where, and what it costs" />
      <SearchBody />
      <div className="su-pop" style={{ position: "absolute", left: 14, top: 128, width: 424, zIndex: 40, background: "#fff", borderRadius: 16, border: "1px solid #E6E4DE", padding: 12, boxShadow: "0 1px 2px rgba(11,12,10,.06), 0 24px 48px -16px rgba(11,12,10,.28)" }}>
        <SitesList />
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------- M03 your search (phone)
function MSearchBody() {
  return (
    <>
      <div style={{ padding: "20px 16px 16px" }}>
        <div className="t-label" style={{ color: "#447D5D", marginBottom: 8 }}>Set up</div>
        <h1 className="t-title">Your search</h1>
      </div>
      <div className="flex flex-col" style={{ padding: "0 16px 24px", gap: 12 }}>
        <Summary phone />
        <Section label="What you sell" style={{ padding: 16 }}><Offer phone /><div style={{ marginTop: 10 }}><Where phone /></div></Section>
        <Section label="Topics" right={<span className="t-tiny faint flex items-center gap-1">{TOPICS.length} on · <Star size={10} weight="fill" color="#447D5D" />leads</span>} style={{ padding: 16 }}>
          {TOPICS.map((t, i) => <MTopicRow key={t.name} t={t} first={i === 0} state={i === EDIT_ROW ? "edit" : "plain"} />)}
          <div style={{ marginTop: 12 }}><AddTopic phone /></div>
        </Section>
        <Section label="What counts" style={{ padding: 16 }}>
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 8 }}>{COUNTS.map((c) => <CountTile key={c.kind} c={c} w={128} />)}</div>
        </Section>
      </div>
    </>
  );
}

export function MSearch() {
  return (
    <MFrame bottom={<Btn full size="lg" cost={usd(QUOTE.usd)}>Start search</Btn>}>
      <SetupCSS />
      <MSearchBody />
    </MFrame>
  );
}

// ---------------------------------------------------------------- M12 your sites (phone sheet)
export function MSites() {
  return (
    <div style={{ width: 390, height: "max(844px, 100vh)", overflow: "hidden", position: "relative" }}>
      <MFrame>
        <SetupCSS />
        <MSearchBody />
      </MFrame>
      <div style={{ position: "absolute", inset: 0, background: "rgba(11,12,10,.42)" }} />
      <div className="v12 su-pop" style={{ position: "absolute", left: 0, right: 0, bottom: 0, minHeight: 0, background: "#fff", borderRadius: "20px 20px 0 0", padding: "10px 16px 24px", boxShadow: "0 -12px 40px -12px rgba(11,12,10,.35)" }}>
        <div style={{ width: 36, height: 4, borderRadius: 4, background: "#D6D3CA", margin: "0 auto 16px" }} />
        <SitesList phone />
      </div>
    </div>
  );
}

// Read your site: Petri reads the real getnummo.com, live (D04, M02), then shows what it learned (D05).
import { Star } from "@phosphor-icons/react";
import { Ascii, Browser, Btn, Chip, D, Frame, Header, Label, MFrame, Stage } from "./kit";
import { BOX_ANSWER, BOX_N, BOX_NAME, BoxN, Box, FEATURES, HOME, MAPPED, PAGES, PageShot, PageTile, READING_AT, READ_CREDITS, SetupCSS, TOPICS, Tick, boxesOf, creditsAt, featuresFoundBy } from "./Setup";

const AT = READING_AT; // page 9 of 24 is being read
const DONE = PAGES.slice(1, AT - 1); // pages 2–8 read
const FOUND = featuresFoundBy(DONE.map((p) => p.path));
const CREDITS = creditsAt(AT); // 14
const stateOf = (i: number): "done" | "live" | "queued" => (i === 0 || i === AT - 1 ? "live" : i < AT - 1 ? "done" : "queued");
const IDS: Box["id"][] = ["sell", "say", "do"];
const n = (x: number) => x.toLocaleString("en-US");

function Progress({ dark = true, short }: { dark?: boolean; short?: boolean }) {
  return (
    <div className="mono flex items-center gap-2" style={{ fontSize: short ? 11 : 12, lineHeight: "16px", color: dark ? "#F7F7F2" : "#0B0C0A" }}>
      <span className="live-dot" />
      {short
        ? <span>Reading {AT} of {PAGES.length}<span style={{ color: "#A8A69E" }}> · </span>{n(MAPPED)} mapped<span style={{ color: "#A8A69E" }}> · </span>{CREDITS} credits</span>
        : <span>Mapped {n(MAPPED)} pages<span style={{ color: "#A8A69E" }}> · </span>reading {AT} of {PAGES.length}<span style={{ color: "#A8A69E" }}> · </span>{CREDITS} Firecrawl credits</span>}
    </div>
  );
}

/** The three things Petri looks for on the page, as they land. */
function Answers({ landing, compact }: { landing?: Box["id"] | null; compact?: boolean }) {
  return (
    <div className="flex flex-col" style={{ gap: compact ? 12 : 16 }}>
      {IDS.map((id) => {
        const live = id === landing;
        const text = BOX_ANSWER[id];
        return (
          <div key={id} className="flex gap-3">
            <BoxN n={BOX_N[id]} live={live} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2" style={{ fontSize: 13, lineHeight: "18px", color: "#A8A69E" }}>{BOX_NAME[id]}{live && <span className="live-dot" style={{ width: 6, height: 6 }} />}</div>
              <div style={{ fontSize: compact ? 14 : 15, lineHeight: compact ? "20px" : "22px", color: "#F7F7F2", marginTop: 2 }}>
                {live ? <>{text.split(" ").slice(0, 3).join(" ")}<span className="su-breathe" style={{ display: "inline-block", width: 8, height: 16, background: "#9BE3BF", marginLeft: 3, verticalAlign: "-2px", borderRadius: 1 }} /></> : text}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- D04 reading
export function Read() {
  return (
    <Frame nav="read" reading>
      <SetupCSS />
      <Header eyebrow="Set up" title="Reading your site" actions={<Btn kind="secondary">Stop</Btn>} />
      <Stage night style={{ marginTop: 20, padding: 28 }}>
        <Ascii name="magnifier" size={500} style={{ right: -150, bottom: -170 }} opacity={0.08} />
        <div className="flex items-center justify-between">
          <Progress />
          <span className="t-tiny" style={{ color: "#A8A69E" }}>on your Firecrawl</span>
        </div>
        <div className="flex" style={{ gap: 32, marginTop: 18, position: "relative" }}>
          <Browser url="getnummo.com" w={724} style={{ flexShrink: 0 }} status={<span className="flex items-center gap-1.5"><span className="live-dot" style={{ width: 6, height: 6, background: "#447D5D" }} />Reading closely</span>}>
            <PageShot page={HOME} boxes={boxesOf(HOME)} landing="do" scanAt={0.655} fill />
          </Browser>
          <div className="min-w-0 flex-1 flex flex-col">
            <Label style={{ color: "#A8A69E", marginBottom: 14 }}>On the home page</Label>
            <Answers landing="do" />
            <div style={{ height: 1, background: "rgba(247,247,242,.14)", margin: "22px 0 18px" }} />
            <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
              <Label style={{ color: "#A8A69E" }}>Features so far</Label>
              <span className="mono" style={{ fontSize: 12, color: "#9BE3BF" }}>{FOUND.length}</span>
            </div>
            <div className="flex flex-wrap" style={{ gap: 6 }}>
              {FOUND.map((f, i) => <span key={f.name} className="su-pop" style={{ animationDelay: `${0.1 + i * 0.08}s` }}><Chip dark style={{ height: 28, fontSize: 13, padding: "0 11px" }}>{f.name}</Chip></span>)}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between" style={{ marginTop: 26 }}>
          <Label style={{ color: "#A8A69E" }}>{PAGES.length} pages chosen of {n(MAPPED)}</Label>
          <span className="t-tiny" style={{ color: "#A8A69E" }}>{DONE.length} read · 2 reading · {PAGES.length - AT} to go</span>
        </div>
        <div className="flex" style={{ gap: 10, marginTop: 12, overflow: "hidden", WebkitMaskImage: "linear-gradient(90deg, #000 82%, transparent)", maskImage: "linear-gradient(90deg, #000 82%, transparent)" }}>
          {PAGES.map((p, i) => <PageTile key={p.path} p={p} state={stateOf(i)} w={100} onScreen={i === 0} />)}
        </div>
      </Stage>
    </Frame>
  );
}

// ---------------------------------------------------------------- D05 read
function Learned() {
  const more = FEATURES.length - TOPICS.length;
  const aud = D.brief.audience as string[];
  const riv = (D.brief.rivals as any[]).map((r) => r.name as string);
  const mk = D.brief.markets as any[];
  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div><Label style={{ marginBottom: 8 }}>{label}</Label>{children}</div>
  );
  return (
    <div className="card" style={{ width: 424, flexShrink: 0, padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="flex flex-col" style={{ gap: 16 }}>
        {IDS.map((id) => (
          <div key={id} className="flex gap-3">
            <BoxN n={BOX_N[id]} dark={false} />
            <div className="min-w-0 flex-1">
              <div className="t-small muted">{BOX_NAME[id]}</div>
              <div className={id === "sell" ? "t-head" : ""} style={id === "sell" ? { marginTop: 4, textWrap: "balance" } as React.CSSProperties : { fontSize: 15, lineHeight: "22px", fontWeight: 500, marginTop: 2 }}>{BOX_ANSWER[id]}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ height: 1, background: "#E6E4DE" }} />
      <Row label={`Features · ${FEATURES.length}`}>
        <div className="flex flex-wrap" style={{ gap: 6 }}>
          {TOPICS.map((t) => (
            <span key={t.name} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full" style={{ height: 30, padding: "0 12px", fontSize: 13, fontWeight: 500, background: "#F0EFEA" }}>
              {t.star && <Star size={12} weight="fill" color="#447D5D" />}{t.name}
            </span>
          ))}
          <span className="inline-flex items-center rounded-full" style={{ height: 30, padding: "0 12px", fontSize: 13, fontWeight: 500, color: "#57564F", border: "1px solid #E6E4DE" }}>+{more} more</span>
        </div>
        <div className="t-tiny faint flex items-center gap-1" style={{ marginTop: 8 }}><Star size={10} weight="fill" color="#447D5D" />searched first</div>
      </Row>
      <Row label="Who it's for">
        <div className="t-body">{aud.slice(0, 2).join(" · ")}<span className="muted"> · +{aud.length - 2} more</span></div>
      </Row>
      <Row label="Where it sells">
        <div className="t-body">{mk.map((m) => m.code === "AE" ? "UAE" : m.code === "US" ? "US" : m.name).join(" · ")}<span className="mono muted" style={{ fontSize: 12 }}>  {mk[0].price.split(" · ")[0]} in the US</span></div>
      </Row>
      <Row label="Rivals">
        <div className="t-body">{riv.slice(0, 3).join(" · ")}<span className="muted"> · +{riv.length - 3} more</span></div>
      </Row>
    </div>
  );
}

export function ReadDone() {
  const cols = 8, inner = 1112 - 424 - 24 - 48, gap = 8;
  const tw = Math.floor((inner - gap * (cols - 1)) / cols);
  return (
    <Frame nav="read">
      <SetupCSS />
      <Header eyebrow="Set up" title="Read your site" lead={<>What Petri learned from {PAGES.length} pages of getnummo.com</>}
        actions={<><Btn kind="secondary" cost={`up to ${READ_CREDITS} credits`}>Read again</Btn><Btn arrow>Check your search</Btn></>} />
      <div className="flex" style={{ gap: 24, marginTop: 20, alignItems: "stretch" }}>
        <Stage style={{ flex: 1, padding: 24, display: "flex", flexDirection: "column" }}>
          <div className="mono flex items-center gap-2" style={{ fontSize: 12, lineHeight: "16px" }}>
            <Tick s={14} dark /><span>Read {PAGES.length} of {n(MAPPED)} pages<span style={{ color: "#A8A69E" }}> · </span>{READ_CREDITS} Firecrawl credits</span>
          </div>
          <div style={{ marginTop: 16, flex: 1, minHeight: 380, display: "flex" }}>
            <Browser url="getnummo.com" status={<span className="flex items-center gap-1.5"><Tick s={12} />Read</span>}>
              <PageShot page={HOME} boxes={boxesOf(HOME)} fill />
            </Browser>
          </div>
          <div className="flex items-center justify-between" style={{ marginTop: 22 }}>
            <Label style={{ color: "#A8A69E" }}>Every page read</Label>
            <span className="t-tiny" style={{ color: "#A8A69E" }}>{PAGES.length} of {n(MAPPED)} · the rest are mostly card pages</span>
          </div>
          <div className="grid" style={{ gridTemplateColumns: `repeat(${cols}, ${tw}px)`, gap, marginTop: 12 }}>
            {PAGES.map((p) => <PageTile key={p.path} p={p} state="done" w={tw} path={false} />)}
          </div>
        </Stage>
        <Learned />
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------- M02 reading (phone)
export function MRead() {
  return (
    <MFrame bottom={<Btn kind="secondary" full size="lg">Stop</Btn>}>
      <SetupCSS />
      <div style={{ padding: "20px 16px 16px" }}>
        <div className="t-label" style={{ color: "#447D5D", marginBottom: 8 }}>Set up</div>
        <h1 className="t-title">Reading your site</h1>
      </div>
      <div style={{ padding: "0 16px" }}>
        <Stage night style={{ padding: 16 }}>
          <Ascii name="magnifier" size={360} style={{ right: -130, bottom: -110 }} opacity={0.08} />
          <Progress short />
          <div style={{ marginTop: 14, position: "relative" }}>
            <Browser url="getnummo.com" status={<span className="live-dot" style={{ width: 6, height: 6, background: "#447D5D" }} />}>
              <PageShot page={HOME} boxes={boxesOf(HOME)} landing="do" scanAt={0.655} labels="n" />
            </Browser>
          </div>
          <div style={{ marginTop: 18, position: "relative" }}><Answers landing="do" compact /></div>
          <div className="flex" style={{ gap: 8, marginTop: 20, overflow: "hidden", WebkitMaskImage: "linear-gradient(90deg, #000 78%, transparent)", maskImage: "linear-gradient(90deg, #000 78%, transparent)" }}>
            {PAGES.map((p, i) => <PageTile key={p.path} p={p} state={stateOf(i)} w={76} onScreen={i === 0} />)}
          </div>
          <div className="flex items-center justify-between" style={{ marginTop: 18, marginBottom: 10 }}>
            <Label style={{ color: "#A8A69E" }}>Features so far</Label>
            <span className="mono" style={{ fontSize: 12, color: "#9BE3BF" }}>{FOUND.length}</span>
          </div>
          <div className="flex flex-wrap" style={{ gap: 6, position: "relative" }}>
            {FOUND.slice(0, 5).map((f, i) => <span key={f.name} className="su-pop" style={{ animationDelay: `${0.1 + i * 0.08}s` }}><Chip dark style={{ height: 28, fontSize: 13, padding: "0 11px" }}>{f.name}</Chip></span>)}
            <Chip dark style={{ height: 28, fontSize: 13, padding: "0 11px", color: "#A8A69E" }}>+{FOUND.length - 5}</Chip>
          </div>
        </Stage>
      </div>
    </MFrame>
  );
}

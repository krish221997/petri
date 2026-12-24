// Searching: the live wall while Petri searches (D07, M04), and the payoff when it is done (D08).
// Halfway numbers come from Setup.tsx (MID), derived from the real finals; every total is the sum of its lanes.
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight as Arrow } from "@phosphor-icons/react";
import { Ascii, Avatar, Btn, Cover, D, Find, Frame, Header, KindChip, Label, MFrame, PLogo, Stage, findsList, k, times, usd } from "./kit";

/** "3 breakouts and 1 rising": the kinds found, zeros left out. */
export function findsLine(b: number, s: number, r: number) {
  const parts = [b ? `${b} breakout${b === 1 ? "" : "s"}` : "", s ? `${s} steady creator${s === 1 ? "" : "s"}` : "", r ? `${r} rising` : ""].filter(Boolean);
  if (!parts.length) return "Nothing stood out this time";
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}
import { APP_NAME, FINAL, Item, KindCount, Lane, MEASURED_MID, MID, PLAN, SPENT, SetupCSS, TIKTOK_MIN, TOP3, kindTotal, laneItems, sum } from "./Setup";

const ALLF = findsList();
/** A cost only where money is spent; a free app shows nothing. */
const money = (x: number) => (x > 0 ? `$${x.toFixed(2)}` : "");
const fail = `TikTok didn't start: Apify needs at least $${TIKTOK_MIN.toFixed(2)} a run.`;

// ---------------------------------------------------------------- one tile in a lane
function KeptTile({ it, w, measured }: { it: Extract<Item, { t: "kept" }>; w: number; measured: boolean }) {
  const v = it.v, f = it.f;
  const isFind = measured && f && (f.kind === "breakout" || f.kind === "steady" || f.kind === "rising");
  const asFind: Find = f ?? ({ kind: "most", platform: v.platform, poster: v.poster, views: v.views, hist: [], id: v.id, name: v.name, handle: v.handle, line: "", short: "" } as Find);
  return (
    <div style={{ flexShrink: 0 }}>
      <div style={{ position: "relative" }}>
      <Cover f={{ ...asFind, views: v.views }} w={w} chip={!!isFind} views={false} style={!measured ? { outline: "1.5px dashed #9BE3BF", outlineOffset: 2 } : undefined} />
      <div style={{ position: "absolute", left: 6, right: 6, bottom: 6 }}>
        {measured
          ? <span className="mono inline-flex items-center whitespace-nowrap" style={{ height: 20, padding: "0 7px", borderRadius: 6, fontSize: 11, background: isFind ? "#F7F7F2" : "rgba(11,12,10,.66)", color: isFind ? "#0B0C0A" : "#F7F7F2" }}>{times(v.over)}{w >= 90 ? " avg" : ""}</span>
          : <span className="inline-flex items-center gap-1.5 whitespace-nowrap" style={{ height: 20, padding: "0 7px", borderRadius: 6, fontSize: 11, fontWeight: 500, background: "rgba(11,12,10,.72)", color: "#9BE3BF" }}><span className="live-dot" style={{ width: 6, height: 6 }} />Measuring</span>}
      </div>
      </div>
      <div className="mono clamp1" style={{ width: w, fontSize: 11, lineHeight: "14px", color: "#A8A69E", marginTop: 6 }}>{k(v.views)} views</div>
    </div>
  );
}

function OutTile({ it, w }: { it: Extract<Item, { t: "out" }>; w: number }) {
  const h = Math.round((w * 16) / 9);
  return (
    <div style={{ flexShrink: 0, width: w }}>
      <div style={{ width: w, height: h, borderRadius: 12, border: "1px dashed rgba(247,247,242,.16)", background: "rgba(247,247,242,.03)", padding: 8, display: "flex", flexDirection: "column", opacity: 0.85 }}>
        <span style={{ opacity: 0.4, display: "inline-flex" }}><PLogo p={it.platform} s={13} white /></span>
        <div className="clamp2" style={{ fontSize: 12, lineHeight: "16px", fontWeight: 600, color: "rgba(247,247,242,.5)", marginTop: "auto" }}>{it.name}</div>
        <div className="clamp3" style={{ fontSize: 11, lineHeight: "14px", color: "rgba(247,247,242,.4)", marginTop: 4 }}>{it.why}</div>
      </div>
      <div className="mono clamp1" style={{ fontSize: 11, lineHeight: "14px", color: "rgba(247,247,242,.3)", marginTop: 6 }}>Left out</div>
    </div>
  );
}

/** A lane's stream, newest on the left. While measuring, the creators not yet measured come first. */
function stream(app: string, live: boolean): Item[] {
  const items = laneItems(app);
  if (!live) return items;
  const isM = (it: Item) => it.t !== "kept" || MEASURED_MID.has(it.v.key);
  const waiting = items.filter((it) => !isM(it));
  return [...waiting.slice(0, 2), ...items.filter((it) => isM(it))];
}

// ---------------------------------------------------------------- the funnel (one line, sums of the lanes)
const COLS = "164px 96px 136px 156px 1fr 64px";
function FunnelHead({ lanes, live }: { lanes: Lane[]; live: boolean }) {
  const cells: [ReactNode, string][] = [
    [sum(lanes, (l) => l.found), "found"],
    [sum(lanes, (l) => l.onTopic), "on your topics"],
    [<>{sum(lanes, (l) => l.measured)}<span style={{ color: "#A8A69E", fontSize: 15 }}> of {sum(lanes, (l) => l.toMeasure)}</span></>, "creators measured"],
    [sum(lanes, (l) => l.finds), "finds"],
  ];
  return (
    <div className="grid items-end" style={{ gridTemplateColumns: COLS, columnGap: 0 }}>
      <div className="flex items-center gap-2" style={{ paddingBottom: 4 }}>{live ? <span className="live-dot" /> : null}<span className="t-label" style={{ color: "#A8A69E" }}>{live ? "All apps, live" : "All apps"}</span></div>
      {cells.map(([n, l], i) => (
        <div key={i} className="flex items-end" style={{ gap: 10 }}>
          <div>
            <div className="mono" style={{ fontSize: 22, lineHeight: "28px", fontWeight: 500, color: i === 3 ? "#9BE3BF" : "#F7F7F2" }}>{n}</div>
            <div style={{ fontSize: 12, lineHeight: "16px", color: "#A8A69E" }}>{l}</div>
          </div>
          {i < 3 && <Arrow size={14} color="rgba(247,247,242,.35)" style={{ marginBottom: 16, marginLeft: "auto", marginRight: 14 }} />}
        </div>
      ))}
      <div style={{ textAlign: "right" }}>
        <div className="mono" style={{ fontSize: 15, lineHeight: "28px", color: "#F7F7F2" }}>{usd(sum(lanes, (l) => l.usd))}</div>
        <div style={{ fontSize: 12, lineHeight: "16px", color: "#A8A69E" }}>spent</div>
      </div>
    </div>
  );
}

function LaneHead({ l, live }: { l: Lane; live: boolean }) {
  const waiting = l.toMeasure - l.measured;
  return (
    <div className="grid items-center" style={{ gridTemplateColumns: COLS, height: 28 }}>
      <div className="flex items-center gap-2"><PLogo p={l.app} s={16} white={l.app !== "instagram" && l.app !== "youtube"} /><span style={{ fontSize: 14, fontWeight: 600 }}>{APP_NAME[l.app]}</span>{live && waiting > 0 && <span className="live-dot" style={{ width: 6, height: 6 }} />}</div>
      {l.failed ? (
        <div className="flex items-center gap-3" style={{ gridColumn: "2 / 6" }}>
          <span style={{ fontSize: 13, color: "#F7F7F2" }}>{fail}</span>
          <Btn kind="secondary" dark size="sm" cost={`$${TIKTOK_MIN.toFixed(2)}`}>Retry</Btn>
        </div>
      ) : (
        <>
          <span className="mono" style={{ fontSize: 13 }}>{l.found}</span>
          <span className="mono" style={{ fontSize: 13 }}>{l.onTopic}</span>
          <span className="mono" style={{ fontSize: 13 }}>{l.measured}<span style={{ color: "#A8A69E" }}> of {l.toMeasure}</span></span>
          <span className="mono" style={{ fontSize: 13, color: "#9BE3BF" }}>{l.finds}</span>
        </>
      )}
      <span className="mono" style={{ fontSize: 12, textAlign: "right", color: "#A8A69E" }}>{l.failed ? "$0.00" : money(l.usd)}</span>
    </div>
  );
}

function LaneStrip({ app, live, w }: { app: string; live: boolean; w: number }) {
  const items = stream(app, live);
  const fade: CSSProperties = { WebkitMaskImage: "linear-gradient(90deg, #000 80%, transparent)", maskImage: "linear-gradient(90deg, #000 80%, transparent)" };
  return (
    <div className="flex" style={{ gap: 8, overflow: "hidden", marginTop: 10, ...fade }}>
      {items.map((it, i) => (
        <div key={i} className={live && i < 3 ? "su-slide" : undefined} style={{ animationDelay: `${0.15 + (2 - i) * 0.25}s` }}>
          {it.t === "kept" ? <KeptTile it={it} w={w} measured={!live || MEASURED_MID.has(it.v.key)} /> : <OutTile it={it} w={w} />}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- finds landing (side card)
const LATEST_KEYS = ["youtube:Technical Akbar 07", "youtube:Ambition Arena Media", "youtube:Money with Meghna", "instagram:neuronvisuals"];
function FindsSoFar({ lanes }: { lanes: Lane[] }) {
  const latest = LATEST_KEYS.map((key) => ALLF.find((f) => (f.kind === "breakout" || f.kind === "rising" || f.kind === "steady") && (D.creators as any[]).find((c) => c.key === key)?.name === f.name && f.poster)).filter(Boolean) as Find[];
  const total = sum(lanes, (l) => l.finds);
  return (
    <div className="card" style={{ width: 300, flexShrink: 0, padding: 20, display: "flex", flexDirection: "column" }}>
      <div className="flex items-baseline justify-between"><Label>Finds so far</Label><span className="mono" style={{ fontSize: 13 }}>{total}</span></div>
      <div className="flex flex-col" style={{ gap: 8, marginTop: 14 }}>
        {(["breakout", "steady", "rising"] as const).map((kd) => (
          <div key={kd} className="flex items-center justify-between"><KindChip kind={kd} /><span className="mono" style={{ fontSize: 13 }}>{kindTotal(lanes, kd)}</span></div>
        ))}
      </div>
      <div style={{ height: 1, background: "#E6E4DE", margin: "18px 0 14px" }} />
      <Label>Just landed</Label>
      <div className="flex flex-col" style={{ gap: 10, marginTop: 12 }}>
        {latest.map((f, i) => (
          <div key={f.id} className={`flex items-center gap-3 ${i === 0 ? "su-pop" : ""}`} style={{ animationDelay: "1s" }}>
            <div style={{ width: 36, height: 64, borderRadius: 8, overflow: "hidden", background: "#E6E4DE", flexShrink: 0 }}>{f.poster && <img src={f.poster} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}</div>
            <div className="min-w-0 flex-1">
              <div className="clamp1" style={{ fontSize: 13, fontWeight: 600, lineHeight: "18px" }}>{f.name}</div>
              <div style={{ marginTop: 4 }}><KindChip kind={f.kind} size="sm" /></div>
              <div className="mono clamp1" style={{ fontSize: 11, color: "#57564F", marginTop: 4 }}>{f.line}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ flex: 1 }} />
      <div style={{ marginTop: 16 }}>
        <div className="flex items-baseline justify-between" style={{ fontSize: 13 }}><span className="muted">Spent so far</span><span className="mono">{usd(sum(lanes, (l) => l.usd))}<span className="faint"> of ${PLAN.capUsd}</span></span></div>
        <div style={{ height: 6, borderRadius: 3, background: "#F0EFEA", marginTop: 8, overflow: "hidden" }}><div style={{ width: `${(sum(lanes, (l) => l.usd) / PLAN.capUsd) * 100}%`, height: "100%", background: "#447D5D", borderRadius: 3 }} /></div>
        <div className="t-tiny faint" style={{ marginTop: 8 }}>Instagram on your Apify</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- D07 searching, live
export function Searching() {
  const lanes = MID;
  return (
    <Frame nav="searching">
      <SetupCSS />
      <Header eyebrow="Set up" title="Searching" actions={<Btn kind="secondary">Stop and keep what's found</Btn>} />
      <div className="flex" style={{ gap: 24, marginTop: 20, alignItems: "stretch" }}>
        <Stage night style={{ flex: 1, minWidth: 0, padding: 24 }}>
          <Ascii name="scope" size={540} style={{ right: -190, top: -170 }} opacity={0.07} />
          <div style={{ position: "relative" }}>
            <FunnelHead lanes={lanes} live />
            <div style={{ height: 1, background: "rgba(247,247,242,.14)", margin: "16px 0 18px" }} />
            {lanes.filter((l) => !l.failed).map((l, i) => (
              <div key={l.app} style={{ marginTop: i ? 22 : 0 }}>
                <LaneHead l={l} live />
                <LaneStrip app={l.app} live w={98} />
              </div>
            ))}
            <div style={{ height: 1, background: "rgba(247,247,242,.14)", margin: "20px 0 14px" }} />
            {lanes.filter((l) => l.failed).map((l) => <LaneHead key={l.app} l={l} live />)}
          </div>
        </Stage>
        <FindsSoFar lanes={lanes} />
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------- D08 searching, done
function AppTable() {
  const L = FINAL;
  const cols = "100px 52px 68px 74px 40px 1fr";
  const Num = ({ children, c }: { children: ReactNode; c?: string }) => <span className="mono" style={{ fontSize: 13, color: c }}>{children}</span>;
  return (
    <div>
      <div className="grid" style={{ gridTemplateColumns: cols, fontSize: 12, color: "#7C7A72", paddingBottom: 8, borderBottom: "1px solid #E6E4DE" }}>
        <span /><span>Found</span><span>On topic</span><span>Measured</span><span>Finds</span><span style={{ textAlign: "right" }}>Spent</span>
      </div>
      {L.map((l) => (
        <div key={l.app} className="grid items-center" style={{ gridTemplateColumns: cols, height: 40, borderBottom: "1px solid #E6E4DE" }}>
          <span className="flex items-center gap-2" style={{ fontSize: 14, fontWeight: 500 }}><PLogo p={l.app} s={15} />{APP_NAME[l.app]}</span>
          {l.failed
            ? <span className="flex items-center gap-2" style={{ gridColumn: "2 / 6" }}><span className="t-small muted">Didn't start</span><Btn kind="secondary" size="sm" cost={`$${TIKTOK_MIN.toFixed(2)}`} style={{ height: 28 }}>Retry</Btn></span>
            : <><Num>{l.found}</Num><Num>{l.onTopic}</Num><Num>{l.measured}</Num><Num c="#447D5D">{l.finds}</Num></>}
          <span className="mono" style={{ fontSize: 13, textAlign: "right" }}>{l.failed ? "$0.00" : money(l.usd)}</span>
        </div>
      ))}
      <div className="grid items-center" style={{ gridTemplateColumns: cols, height: 40 }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>Total</span>
        <Num>{sum(L, (l) => l.found)}</Num><Num>{sum(L, (l) => l.onTopic)}</Num><Num>{sum(L, (l) => l.measured)}</Num><Num c="#447D5D">{sum(L, (l) => l.finds)}</Num>
        <span className="mono" style={{ fontSize: 13, textAlign: "right", fontWeight: 500 }}>{usd(SPENT)}</span>
      </div>
    </div>
  );
}

export function SearchDone() {
  const L = FINAL;
  const b = kindTotal(L, "breakout"), s = kindTotal(L, "steady"), r = kindTotal(L, "rising");
  const found = sum(L, (l) => l.found), measured = sum(L, (l) => l.measured);
  const creators = D.creators as any[];
  return (
    <Frame nav="none">
      <SetupCSS />
      <Header eyebrow="Set up" title="Search done" actions={<Btn arrow>See what's working</Btn>} />
      <div className="flex" style={{ gap: 24, marginTop: 20, alignItems: "stretch" }}>
        <Stage style={{ flex: 1, minWidth: 0, padding: "32px 36px" }}>
          <div className="flex items-center gap-2"><span style={{ width: 16, height: 16, borderRadius: 99, background: "#9BE3BF", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><svg width="10" height="10" viewBox="0 0 10 10"><path d="M2 5.2L4.1 7.2L8 3" fill="none" stroke="#1E4234" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></span><span className="t-label" style={{ color: "#9BE3BF" }}>Your finds</span></div>
          <div className="t-title" style={{ marginTop: 14, maxWidth: 560 }}>{findsLine(b, s, r)}</div>
          <div className="mono" style={{ fontSize: 13, color: "#A8A69E", marginTop: 12 }}>from {found} videos and {measured} creators measured · {usd(SPENT)} spent</div>
          <div className="flex" style={{ gap: 22, marginTop: 30 }}>
            {TOP3.map((f, i) => (
              <div key={f.id} className="su-pop" style={{ animationDelay: `${0.15 + i * 0.15}s` }}>
                <Cover f={f} w={168} views={false} style={{ boxShadow: "0 1px 2px rgba(0,0,0,.2), 0 24px 48px -16px rgba(0,0,0,.6)" }} />
                <div style={{ marginTop: 12, width: 168 }}>
                  <div className="clamp1" style={{ fontSize: 14, fontWeight: 600 }}>{f.name}</div>
                  <div className="mono clamp2" style={{ fontSize: 12, lineHeight: "16px", color: "#A8A69E", marginTop: 2 }}>{f.line}</div>
                </div>
              </div>
            ))}
          </div>
        </Stage>
        <div className="card" style={{ width: 424, flexShrink: 0, padding: 24, display: "flex", flexDirection: "column", gap: 24 }}>
          <div><Label style={{ marginBottom: 12 }}>Each app</Label><AppTable /></div>
          <div>
            <div className="flex items-baseline justify-between" style={{ marginBottom: 12 }}><Label>Creators measured</Label><span className="mono" style={{ fontSize: 12, color: "#57564F" }}>{creators.length}</span></div>
            <div className="grid" style={{ gridTemplateColumns: "repeat(8, 40px)", justifyContent: "space-between", rowGap: 8 }}>{creators.map((c) => <Avatar key={c.key} src={c.pic} s={40} name={c.name} />)}</div>
          </div>
          <div>
            <Label style={{ marginBottom: 12 }}>Finds</Label>
            <div className="flex flex-wrap" style={{ gap: 6 }}>
              <KindCount kind="breakout" n={b} /><KindCount kind="steady" n={s} /><KindCount kind="rising" n={r} /><KindCount kind="most" n={D.finds.mostViewed.length} />
            </div>
          </div>
        </div>
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------- M04 searching (phone)
export function MSearching() {
  const lanes = MID;
  const cells: [ReactNode, string][] = [
    [sum(lanes, (l) => l.found), "found"],
    [sum(lanes, (l) => l.onTopic), "on topic"],
    [<>{sum(lanes, (l) => l.measured)}<span style={{ color: "#A8A69E", fontSize: 12 }}>/{sum(lanes, (l) => l.toMeasure)}</span></>, "measured"],
    [sum(lanes, (l) => l.finds), "finds"],
  ];
  return (
    <MFrame bottom={<Btn kind="secondary" full size="lg">Stop and keep what's found</Btn>}>
      <SetupCSS />
      <div style={{ padding: "20px 16px 16px" }}>
        <div className="t-label" style={{ color: "#447D5D", marginBottom: 8 }}>Set up</div>
        <h1 className="t-title">Searching</h1>
      </div>
      <div style={{ padding: "0 16px" }}>
        <Stage night style={{ padding: 16 }}>
          <Ascii name="scope" size={380} style={{ right: -150, top: -120 }} opacity={0.07} />
          <div className="grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", position: "relative" }}>
            {cells.map(([n, l], i) => (
              <div key={i} style={{ borderLeft: i ? "1px solid rgba(247,247,242,.14)" : "none", paddingLeft: i ? 10 : 0 }}>
                <div className="mono" style={{ fontSize: 18, lineHeight: "24px", fontWeight: 500, color: i === 3 ? "#9BE3BF" : "#F7F7F2" }}>{n}</div>
                <div style={{ fontSize: 11, lineHeight: "14px", color: "#A8A69E" }}>{l}</div>
              </div>
            ))}
          </div>
          {lanes.filter((l) => !l.failed).map((l) => (
            <div key={l.app} style={{ marginTop: 20, position: "relative" }}>
              <div className="flex items-center gap-2" style={{ fontSize: 13 }}>
                <PLogo p={l.app} s={15} /><span style={{ fontWeight: 600 }}>{APP_NAME[l.app]}</span>
                {l.measured < l.toMeasure && <span className="live-dot" style={{ width: 6, height: 6 }} />}
                <span className="mono" style={{ marginLeft: "auto", fontSize: 11, color: "#A8A69E" }}>{l.found} · {l.onTopic} · {l.measured}/{l.toMeasure} · <span style={{ color: "#9BE3BF" }}>{l.finds}</span></span>
                <span className="mono" style={{ fontSize: 11, color: "#F7F7F2", width: 40, textAlign: "right" }}>{money(l.usd)}</span>
              </div>
              <LaneStrip app={l.app} live w={78} />
            </div>
          ))}
          {lanes.filter((l) => l.failed).map((l) => (
            <div key={l.app} style={{ marginTop: 18, paddingTop: 14, borderTop: "1px solid rgba(247,247,242,.14)", position: "relative" }}>
              <div className="flex items-start gap-2" style={{ fontSize: 13, lineHeight: "18px" }}>
                <span style={{ paddingTop: 1 }}><PLogo p={l.app} s={15} white /></span>
                <span className="flex-1">{fail}</span>
              </div>
              <div style={{ marginTop: 10, paddingLeft: 23 }}><Btn kind="secondary" dark size="sm" cost={`$${TIKTOK_MIN.toFixed(2)}`}>Retry</Btn></div>
            </div>
          ))}
        </Stage>
        <div className="card" style={{ padding: 16, marginTop: 12 }}>
          <div className="flex items-baseline justify-between"><Label>Finds so far</Label><span className="mono" style={{ fontSize: 13 }}>{sum(lanes, (l) => l.finds)}</span></div>
          <div className="flex flex-wrap" style={{ gap: 6, marginTop: 12 }}>
            <KindCount kind="breakout" n={kindTotal(lanes, "breakout")} /><KindCount kind="steady" n={kindTotal(lanes, "steady")} /><KindCount kind="rising" n={kindTotal(lanes, "rising")} />
          </div>
          <div className="flex items-baseline justify-between" style={{ fontSize: 13, marginTop: 14 }}><span className="muted">Spent so far</span><span className="mono">{usd(sum(lanes, (l) => l.usd))}<span className="faint"> of ${PLAN.capUsd}</span></span></div>
        </div>
      </div>
    </MFrame>
  );
}



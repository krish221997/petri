// Whiteboards: explanation boards for Paper (answers, the design skill, the flow). Annotations allowed here only.
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight, CheckCircle, EnvelopeSimple, WarningCircle, Database, FolderSimple, FileText, ArrowsClockwise, Sparkle, FilmSlate, Microphone, PencilSimple, Lightbulb, Play, Rows } from "@phosphor-icons/react";
import { Bars30, Btn, Chip, Cost, D, KIND, KindBars, Label, PLogo, PetriMark, Stat, findsList, k, Kind } from "./kit";

const FIND = findsList();
const one = (kd: Kind) => FIND.find((f) => f.kind === kd)!;

function Board({ n, title, lead, children, w = 1600 }: { n: string; title: string; lead: string; children: ReactNode; w?: number }) {
  return (
    <div className="v12" style={{ width: w, padding: 64, background: "#F7F7F2", position: "relative", overflow: "hidden" }}>
      <div className="flex items-start justify-between" style={{ marginBottom: 40 }}>
        <div>
          <div className="t-label" style={{ color: "#447D5D" }}>{n}</div>
          <div className="serif" style={{ fontSize: 56, lineHeight: "62px", marginTop: 8, letterSpacing: "-0.02em" }}>{title}</div>
          <div className="t-lead muted" style={{ marginTop: 8 }}>{lead}</div>
        </div>
        <div className="flex items-center gap-2" style={{ marginTop: 6 }}><PetriMark s={22} /><span style={{ fontWeight: 600 }}>Petri</span><span className="mono faint" style={{ fontSize: 12 }}>· final design · 24 Dec</span></div>
      </div>
      {children}
    </div>
  );
}

const Box = ({ children, style, dark }: { children: ReactNode; style?: CSSProperties; dark?: boolean }) => (
  <div style={{ background: dark ? "#447D5D" : "#fff", color: dark ? "#FFFFFF" : "#0B0C0A", border: dark ? "none" : "1px solid #E6E4DE", borderRadius: 16, padding: 24, ...style }}>{children}</div>
);
const Q = ({ n, q }: { n: number; q: string }) => (
  <div className="flex items-start gap-3" style={{ marginBottom: 14 }}>
    <span className="mono" style={{ width: 26, height: 26, borderRadius: 99, background: "#0B0C0A", color: "#F7F7F2", fontSize: 12, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{n}</span>
    <div className="serif" style={{ fontSize: 24, lineHeight: "30px" }}>{q}</div>
  </div>
);
const Row = ({ cells, head, w }: { cells: ReactNode[]; head?: boolean; w: number[] }) => (
  <div className="flex" style={{ borderTop: head ? "none" : "1px solid #EEECE6", padding: "8px 0" }}>
    {cells.map((c, i) => <div key={i} className={head ? "t-label faint" : i ? "mono" : ""} style={{ width: w[i], fontSize: head ? undefined : 13, textAlign: i ? "right" : "left", fontWeight: !head && i === 0 ? 500 : undefined }}>{c}</div>)}
  </div>
);
const Arrow = () => <ArrowRight size={18} color="#A8A69E" style={{ flexShrink: 0 }} />;
const Pill = ({ children, c = "#F0EFEA", fg = "#0B0C0A" }: { children: ReactNode; c?: string; fg?: string }) => <span className="mono" style={{ background: c, color: fg, borderRadius: 8, padding: "3px 8px", fontSize: 12, whiteSpace: "nowrap" }}>{children}</span>;

// ---------------------------------------------------------------- W1 answers
export function W1() {
  const f = D.fork.apps;
  const lanes = [["instagram", f.instagram], ["tiktok", f.tiktok], ["youtube", f.youtube]] as const;
  return (
    <Board n="W1 · Your questions" title="Straight answers" lead="From the code and the saved files, not from memory.">
      <div className="grid" style={{ gridTemplateColumns: "1fr 1fr 1fr", gap: 24 }}>
        <Box>
          <Q n={1} q="Only breakouts?" />
          <div className="t-body muted">Yes. Across the 50 creators measured in three searches, the breakouts carry the signal. The other kinds added no video worth copying.</div>
          <div className="flex flex-col" style={{ gap: 12, marginTop: 16 }}>
            {[
              ["Breakout", "#447D5D", "#fff", "11 found, 10× to 2,922× the creator's own average."],
              ["Steady", "#F0EFEA", "#0B0C0A", "9 creators. 4 were breakouts already. 4 of the other 5 peaked at 1.2× to 4.2× their average; the fifth failed a check."],
              ["Rising", "#F0EFEA", "#0B0C0A", "7 creators, none with a breakout. 6 started under 500 views a reel (14 to 64 at the smallest)."],
              ["Most viewed", "#F0EFEA", "#0B0C0A", "The 6 biggest on getnummo.com were all breakouts already."],
            ].map(([n, c, fg, d]) => (
              <div key={n} className="flex items-start" style={{ gap: 12 }}>
                <div style={{ width: 92, flexShrink: 0 }}><Pill c={c} fg={fg}>{n}</Pill></div>
                <div className="t-small">{d}</div>
              </div>
            ))}
          </div>
          <div className="t-small" style={{ marginTop: 14 }}><b>Search:</b> where follower counts come free (TikTok, YouTube), Petri now measures likelier breakouts first. All 11 breakouts had views at least 2.5× their followers.</div>
        </Box>
        <Box>
          <Q n={2} q="Sidebar still said getnummo.com" />
          <div className="t-body muted">A real bug. The sidebar reads the site once, when the page loads. Starting a new read saves the new site but never tells the sidebar.</div>
          <div className="flex items-center gap-2" style={{ marginTop: 16 }}>
            <Pill>new site saved</Pill><Arrow /><Pill>read starts</Pill><Arrow /><Pill c="#F6E7DC" fg="#8A4B2A">rail not told</Pill>
          </div>
          <div className="t-small" style={{ marginTop: 14 }}><b>Fix:</b> tell the sidebar when a read starts and when it ends. The rail shows the new site with “Reading now” at once.</div>
          <div className="mono faint" style={{ fontSize: 11, marginTop: 10 }}>Landing.tsx:78 · live.tsx:91 chooseSite() exists, unused</div>
        </Box>
        <Box>
          <Q n={3} q="Can I go back to earlier searches?" />
          <div className="t-body muted">Partly. There is no database, just files on this Mac, one per site. Retyping a site reopens its last read. But each new search overwrites the last one.</div>
          <div className="flex items-center gap-2" style={{ marginTop: 16 }}>
            <Pill>sites list</Pill><Arrow /><Pill>searches kept</Pill><Arrow /><Pill c="#E3FFF3" fg="#1E4234">one-click switch</Pill>
          </div>
          <div className="t-small" style={{ marginTop: 14 }}><b>Plan:</b> a “Your sites” switcher at the top of the sidebar (boards D03, M12), and keep every search instead of overwriting it.</div>
        </Box>
      </div>

      <Box style={{ marginTop: 24 }}>
        <div className="flex items-start" style={{ gap: 48 }}>
          <div style={{ width: 470, flexShrink: 0 }}>
            <Q n={4} q="How it's built, in plain words" />
            <div className="t-body muted">Two small programs on your Mac. No Postgres. Everything Petri learns is saved as files in one folder, so it's easy to inspect and delete.</div>
          </div>
          <div className="flex items-center flex-1" style={{ gap: 16 }}>
            {[
              { i: <Play size={20} />, t: "The app", d: "what you see, port 3000" },
              { i: <ArrowsClockwise size={20} />, t: "The engine", d: "reads, searches, makes videos" },
              { i: <img src="/brand/logos/one-mark-ink.svg" style={{ width: 20, height: 20 }} />, t: "One", d: "your YouTube, Apify, Gmail, ElevenLabs" },
              { i: <FolderSimple size={20} />, t: "data/ folder", d: "one file per site, video, user" },
            ].map((x, j, a) => (
              <div key={j} className="flex items-center" style={{ gap: 16, flex: 1 }}>
                <div style={{ flex: 1, border: "1px solid #E6E4DE", borderRadius: 12, padding: 16, background: j === 3 ? "#F0EFEA" : "#fff" }}>
                  <div className="flex items-center gap-2" style={{ fontWeight: 600 }}>{x.i}{x.t}</div>
                  <div className="t-small muted" style={{ marginTop: 4 }}>{x.d}</div>
                </div>
                {j < a.length - 1 && <Arrow />}
              </div>
            ))}
          </div>
        </div>
        <div className="grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginTop: 20 }}>
          {[["scans/", "what Petri read on each site"], ["spaces/", "each site's search (overwritten today)"], ["make/", "each video being made"], ["media/", "rendered videos and voices"]].map(([a, b]) => (
            <div key={a} className="flex items-center gap-3"><FileText size={16} color="#57564F" /><span className="mono" style={{ fontSize: 13 }}>{a}</span><span className="t-small muted">{b}</span></div>
          ))}
        </div>
      </Box>

      <div className="grid" style={{ gridTemplateColumns: "1.05fr 1fr", gap: 24, marginTop: 24 }}>
        <Box>
          <Q n={5} q="searchable.forkable.dev: why 148, then 35, then “error”?" />
          <div className="t-body muted">The top counter adds each app when its step ends. 148 was YouTube 113 + Instagram 35, while TikTok was still running. The cards lied: YouTube said “Didn't run” while its numbers sat in the total.</div>
          <div style={{ marginTop: 18 }}>
            <Row head w={[170, 90, 90, 110, 90]} cells={["App", "Found", "On topic", "Creators", "Spent"]} />
            {lanes.map(([p, a]) => <Row key={p} w={[170, 90, 90, 110, 90]} cells={[<span className="flex items-center gap-2"><PLogo p={p} s={14} />{p === "youtube" ? "YouTube" : p === "tiktok" ? "TikTok" : "Instagram"}</span>, a.found, a.onTopic, a.measured, a.usd ? `$${a.usd.toFixed(2)}` : "$0"]} />)}
            <Row w={[170, 90, 90, 110, 90]} cells={[<b>Total</b>, <b>{D.fork.counts.found}</b>, <b>{D.fork.counts.onTopic}</b>, <b>{D.fork.counts.measured} of {D.fork.counts.toMeasure}</b>, <b>${D.fork.spent.toFixed(2)}</b>]} />
          </div>
          <div className="t-small muted" style={{ marginTop: 12 }}>Finished: 3 breakouts, all on TikTok. The 6 YouTube creators measured were thrown away when YouTube failed, so Creators shows 11.</div>
        </Box>
        <div className="flex flex-col" style={{ gap: 24 }}>
          <Box>
            <div className="flex items-center gap-2" style={{ marginBottom: 10 }}><PLogo p="youtube" s={18} /><div className="serif" style={{ fontSize: 22 }}>The YouTube error</div></div>
            <div className="t-body">Google turned down the sign-in at 09:09, after 113 videos. <span className="muted">Five calls failed at once, then the next one stopped the run. Most likely the access token ran out mid-search. Nothing was charged; YouTube is free.</span></div>
            <div className="mono" style={{ fontSize: 11, color: "#8A4B2A", background: "#FBF3EE", borderRadius: 8, padding: "8px 10px", marginTop: 12 }}>“Request had invalid authentication credentials. Expected OAuth 2 access token…”</div>
            <div className="t-small" style={{ marginTop: 10 }}><b>Fix:</b> renew the token and retry once; if it still fails, say “Google turned down the sign-in. Kept 38. [Reconnect]” and keep the creators.</div>
          </Box>
          <Box>
            <div className="flex items-center gap-2" style={{ marginBottom: 10 }}><PLogo p="instagram" s={18} /><div className="serif" style={{ fontSize: 22 }}>Instagram: 35 found, 0 kept</div></div>
            <div className="t-body">Only the first 4 hashtags were searched: <span className="mono" style={{ fontSize: 13 }}>#productivitytools #claudeai #aiassistant #crm</span>. <span className="muted">81 reels came back, 35 from the last 90 days. The topic check dropped all 35: CRM motorbikes, voice-assistant builds, Roblox, habit trackers, one not in English. The $0.06 paid for the hashtag search.</span></div>
            <div className="t-small" style={{ marginTop: 10 }}><b>Fix:</b> search all the hashtags, specific ones first, and show the left-out reels with their reason.</div>
          </Box>
        </div>
      </div>
    </Board>
  );
}

// ---------------------------------------------------------------- W2 the design skill
const SW = [
  ["Forest", "#447D5D", "#fff", "primary: the stage, the action"], ["Stone", "#F7F7F2", "#0B0C0A", "the ground"], ["Ink", "#0B0C0A", "#F7F7F2", "text"],
  ["Lavender", "#C5C5FB", "#0B0C0A", "one accent field"], ["Mint", "#9BE3BF", "#0B0C0A", "live, on dark"], ["Mint haze", "#E3FFF3", "#1E4234", "done, saved"],
  ["Warm grey", "#F0EFEA", "#0B0C0A", "quiet fills"], ["White", "#FFFFFF", "#0B0C0A", "cards, panels"], ["Clay", "#B07A52", "#fff", "problems"],
];
export function W2() {
  return (
    <Board n="W2 · The design skill" title="One system, every page" lead="Saved as a skill at ~/.claude/skills/petri-design. Every board follows it.">
      <div className="grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
        {[["Creative", "One memorable moment per page, on familiar app surfaces."], ["Consistent", "Same frame, header, type, buttons, chips on every page."], ["Easy", "One primary action per view. Costs inside the button."], ["Instant value", "The answer first. Real numbers, never placeholders."]].map(([a, b], i) => (
          <Box key={a} dark={i === 0} style={{ padding: 20 }}><div className="serif" style={{ fontSize: 26 }}>{a}</div><div className="t-small" style={{ marginTop: 6, color: i === 0 ? "#E3FFF3" : "#57564F" }}>{b}</div></Box>
        ))}
      </div>
      <div className="grid" style={{ gridTemplateColumns: "1.15fr 1fr", gap: 24 }}>
        <Box>
          <Label>Colour · from the One brand book</Label>
          <div className="grid" style={{ gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginTop: 14 }}>
            {SW.map(([n, c, fg, job]) => (
              <div key={n} style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #E6E4DE" }}>
                <div style={{ background: c, color: fg, height: 72, padding: 12, display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}><span style={{ fontWeight: 600 }}>{n}</span><span className="mono" style={{ fontSize: 11, opacity: 0.8 }}>{c}</span></div>
                <div className="t-small muted" style={{ padding: "8px 12px" }}>{job}</div>
              </div>
            ))}
          </div>
          <div className="t-small muted" style={{ marginTop: 14 }}>Forest is the primary (brand book p15). Per view: at most one Forest stage, one lavender field, one filled button.</div>
        </Box>
        <Box>
          <Label>Type · three faces</Label>
          <div className="flex flex-col" style={{ gap: 10, marginTop: 14 }}>
            {[["hero 64", <span className="serif" style={{ fontSize: 52, lineHeight: "54px", fontWeight: 300 }}>What's working</span>], ["title 40", <span className="serif" style={{ fontSize: 40, lineHeight: "46px" }}>Your search</span>], ["head 22", <span className="serif" style={{ fontSize: 22 }}>Why it worked</span>], ["lead 17", <span style={{ fontSize: 17 }}>8 videos broke out, from 69 on your topics</span>], ["body 15", <span style={{ fontSize: 15 }}>Opens on one line. Twelve seconds. Words on screen.</span>], ["label 11", <span className="t-label">YOUR FINDS · UP NEXT</span>], ["num 13", <span className="mono" style={{ fontSize: 13 }}>2,922× avg · $0.90 · 1:47</span>]].map(([a, b]) => (
              <div key={a as string} className="flex items-baseline" style={{ gap: 16, borderTop: "1px solid #EEECE6", paddingTop: 8 }}><span className="mono faint" style={{ fontSize: 11, width: 64, flexShrink: 0 }}>{a}</span>{b}</div>
            ))}
          </div>
          <div className="flex gap-6 t-small muted" style={{ marginTop: 12 }}><span><b style={{ color: "#0B0C0A" }}>Roboto Serif</b> titles, numbers that matter</span><span><b style={{ color: "#0B0C0A" }}>Instrument Sans</b> everything you read</span><span><b style={{ color: "#0B0C0A" }}>JetBrains Mono</b> counts, costs</span></div>
        </Box>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 24 }}>
        <Box>
          <Label>A breakout · always drawn the same way</Label>
          <div className="flex items-end" style={{ gap: 20, marginTop: 14 }}>
            <div className="flex items-end gap-2"><span className="serif" style={{ fontSize: 44, lineHeight: "46px", color: "#447D5D" }}>{one("breakout").short}</span><span className="t-small muted" style={{ paddingBottom: 6, lineHeight: "16px" }}>their average<br />views</span></div>
            <KindBars f={one("breakout")} w={150} h={40} />
          </div>
          <div className="t-small muted" style={{ marginTop: 8 }}>The number in Forest, then their recent posts with the one tall bar.</div>
          <div className="flex flex-col" style={{ gap: 8, marginTop: 16 }}>
            {["5× or more the creator's own average: the middle of their last 30 posts.", "Their average is 300 views or more, from 5 or more past posts.", "0.5% or more of viewers liked it, and it has at least 1 comment.", "A video that fails a check stays out of sight."].map((t) => (
              <div key={t} className="flex items-start gap-2 t-small"><CheckCircle size={16} color="#447D5D" style={{ flexShrink: 0, marginTop: 2 }} /><span>{t}</span></div>
            ))}
          </div>
        </Box>
        <Box>
          <Label>Components · one kit</Label>
          <div className="flex flex-wrap items-center" style={{ gap: 12, marginTop: 16 }}>
            <Btn arrow>Make one like it</Btn>
            <Btn cost="$0.90">Start search</Btn>
            <Btn kind="secondary">Ask for a video</Btn>
            <Btn kind="ghost">Read again</Btn>
          </div>
          <div className="flex flex-wrap items-center" style={{ gap: 8, marginTop: 14 }}>
            <Chip on count={FIND.filter((f) => f.kind === "breakout" && f.platform === "instagram").length}><PLogo p="instagram" s={14} white />Instagram</Chip><Chip><EnvelopeSimple size={14} />Has an email</Chip><Cost v="$0.42" />
          </div>
          <div className="flex items-end" style={{ gap: 28, marginTop: 18 }}>
            <Stat n="153" label="videos found" />
            <Stat n="29" label="creators measured" />
            <div><Bars30 hist={one("breakout").hist} mark={one("breakout").views} w={180} h={34} /><div className="t-tiny faint" style={{ marginTop: 4 }}>last 30 posts</div></div>
          </div>
          <div className="t-small muted" style={{ marginTop: 14 }}>Plus: Phone, Reel cover, Browser, Stepper, Timeline, Ask Petri, Sheet, Empty state. Icons: Phosphor. Logos: One CDN.</div>
        </Box>
      </div>

      <Box style={{ marginTop: 24 }} dark>
        <div className="flex items-start" style={{ gap: 40 }}>
          <div style={{ width: 360, flexShrink: 0 }}>
            <Label style={{ color: "#E3FFF3" }}>Waiting states · the real work</Label>
            <div className="serif" style={{ fontSize: 28, lineHeight: "34px", marginTop: 10 }}>Show the work itself on the Forest stage.</div>
            <div className="t-small" style={{ color: "#E3FFF3", marginTop: 10 }}>No drawings. White and Mint haze text only, the two the brand book allows on Forest.</div>
          </div>
          <div className="grid flex-1" style={{ gridTemplateColumns: "repeat(5, 1fr)", gap: 12 }}>
            {[["reading", "your site, page by page"], ["searching", "covers as they land"], ["measuring", "each creator's last 30"], ["voicing", "the voice, word by word"], ["rendering", "frames drawing in order"]].map(([a, b]) => (
              <div key={a} style={{ background: "rgba(255,255,255,.1)", border: "1px solid rgba(255,255,255,.22)", borderRadius: 12, height: 116, padding: 12, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <span className="mono" style={{ fontSize: 11, color: "#E3FFF3" }}>{a}</span>
                <span className="t-small" style={{ color: "#FFFFFF" }}>{b}</span>
              </div>
            ))}
          </div>
        </div>
      </Box>

      <div className="grid" style={{ gridTemplateColumns: "1fr 1fr 1fr", gap: 24, marginTop: 24 }}>
        <Box><Label>Copy</Label><div className="t-small" style={{ marginTop: 10, lineHeight: "22px" }}>Titles 1–4 words. One lead line, 12 words max. No paragraphs. Every number gets 2–4 words. Sentence case. No dashes as pauses, no “Demo”. Never invent a number.</div></Box>
        <Box><Label>Failures</Label><div className="t-small" style={{ marginTop: 10, lineHeight: "22px" }}>Say what happened, what was kept, and the one fix. <span className="mono" style={{ fontSize: 12 }}>“YouTube stopped after 113 videos. Google turned down the sign-in. Kept 38. [Reconnect]”</span></div></Box>
        <Box><Label>Desktop and phone</Label><div className="t-small" style={{ marginTop: 10, lineHeight: "22px" }}>Desktop: 248 rail, 40 padding, 1440 boards. Phone: 390, 56 top bar, 64 bottom tabs, sheets instead of side panels, finds as full-screen reels.</div></Box>
      </div>
    </Board>
  );
}

// ---------------------------------------------------------------- W3 the flow
const Step = ({ t, d, on, n }: { t: string; d: string; on?: boolean; n: string }) => (
  <div style={{ flex: 1, background: on ? "#447D5D" : "#fff", color: on ? "#FFFFFF" : "#0B0C0A", border: on ? "none" : "1px solid #E6E4DE", borderRadius: 14, padding: 16, minWidth: 0 }}>
    <div className="mono" style={{ fontSize: 11, color: on ? "#E3FFF3" : "#7C7A72" }}>{n}</div>
    <div style={{ fontWeight: 600, fontSize: 15, marginTop: 4 }}>{t}</div>
    <div className="t-small" style={{ color: on ? "#E3FFF3" : "#57564F", marginTop: 2 }}>{d}</div>
  </div>
);
export function W3() {
  return (
    <Board n="W3 · The flow" title="Three steps to set up, one studio to make" lead="What changed, and where each board sits.">
      <Box>
        <Label>The whole app</Label>
        <div className="flex items-center" style={{ gap: 10, marginTop: 14 }}>
          <Step n="D01" t="Landing" d="paste your site" />
          <Arrow />
          <Step n="D04–05" t="Read your site" d="see Petri read it" />
          <Arrow />
          <Step n="D06" t="Your search" d="brief + setup, one page" on />
          <Arrow />
          <Step n="D07–08" t="Searching" d="live lanes per app" />
          <Arrow />
          <div className="flex flex-col" style={{ gap: 8, flex: 1.3 }}>
            <Step n="D09" t="What's working" d="swipe the finds" />
            <Step n="D11–12" t="Creators" d="ask for a video" />
          </div>
          <Arrow />
          <Step n="D13–19" t="Make yours" d="the studio, 6 steps" on />
          <Arrow />
          <Step n="D20" t="Results" d="views to sign-ups" />
        </div>
        <div className="flex gap-8 t-small muted" style={{ marginTop: 14 }}>
          <span><b style={{ color: "#0B0C0A" }}>Merged:</b> Your brief + Search setup → Your search. Setup is now 3 steps, not 4.</span>
          <span><b style={{ color: "#0B0C0A" }}>New:</b> Your sites switcher (D03) keeps every site and search.</span>
        </div>
      </Box>

      <Box style={{ marginTop: 24 }}>
        <div className="flex items-start justify-between">
          <div><Label>Make yours · the studio</Label><div className="serif" style={{ fontSize: 30, marginTop: 8 }}>Same layout on every step. Change anything, anytime.</div></div>
          <div className="flex items-center gap-2 t-small muted"><ArrowsClockwise size={16} />An edit upstream marks later steps “Update”, with the cost.</div>
        </div>
        <div className="flex items-stretch" style={{ gap: 10, marginTop: 20 }}>
          {[
            { i: <Rows size={18} />, t: "Their video", d: "chapters and key shots", c: "" },
            { i: <Lightbulb size={18} />, t: "Idea", d: "your hook, lesson, example", c: "" },
            { i: <PencilSimple size={18} />, t: "Script", d: "beat for beat against theirs", c: "" },
            { i: <Microphone size={18} />, t: "Voice", d: "hear samples, then voice it", c: "ElevenLabs" },
            { i: <FilmSlate size={18} />, t: "Storyboard", d: "every frame as a still, timed", c: "" },
            { i: <Play size={18} />, t: "Your video", d: "Remotion renders on your Mac", c: "" },
          ].map((s, j, a) => (
            <div key={s.t} className="flex items-center" style={{ gap: 10, flex: 1 }}>
              <div style={{ flex: 1, border: "1px solid #E6E4DE", borderRadius: 14, padding: 16, background: j === 4 ? "#F0EFEA" : "#fff", position: "relative" }}>
                <div className="flex items-center justify-between"><span className="flex items-center gap-2" style={{ fontWeight: 600 }}>{s.i}{s.t}</span><Cost v={s.c} /></div>
                <div className="t-small muted" style={{ marginTop: 4 }}>{s.d}</div>
              </div>
              {j < a.length - 1 && <Arrow />}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2" style={{ marginTop: 14, background: "#FBF3EE", border: "1px dashed #B07A52", borderRadius: 10, padding: "10px 14px", fontSize: 13 }}><Sparkle size={16} color="#B07A52" /><b>fal or Higgsfield</b> only for a picture or clip Remotion can't draw. It shows on the storyboard frame that needs it, with its price and a “Make it” click, and goes inside the Remotion video.</div>
        <div className="grid" style={{ gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginTop: 20 }}>
          <div className="t-small"><b>Left:</b> their video and its beats, always visible.</div>
          <div className="t-small"><b>Centre:</b> the step's editor. Everything is editable in place.</div>
          <div className="t-small"><b>Right:</b> Ask Petri for a change in plain words, and every version.</div>
        </div>
      </Box>

      <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 24 }}>
        <Box>
          <Label>Data on these boards</Label>
          <div className="flex flex-col" style={{ gap: 10, marginTop: 12 }}>
            <div className="flex items-start gap-2 t-small"><CheckCircle size={16} color="#447D5D" style={{ flexShrink: 0, marginTop: 2 }} /><span><b>Real:</b> getnummo.com's read, search, finds, 29 creators, the PeterStewieStartup breakdown, 55 storyboard stills, the rendered v1. searchable.forkable.dev in the site switcher.</span></div>
            <div className="flex items-start gap-2 t-small"><WarningCircle size={16} color="#B07A52" style={{ flexShrink: 0, marginTop: 2 }} /><span><b>Illustrative:</b> Results (D20, M11): views, clicks, sign-ups and two of the three posted videos. Nothing has been posted yet.</span></div>
            <div className="flex items-start gap-2 t-small"><WarningCircle size={16} color="#B07A52" style={{ flexShrink: 0, marginTop: 2 }} /><span><b>Derived:</b> halfway counts while reading (D04) and searching (D07, M04), taken from the real finals so every total adds up.</span></div>
            <div className="flex items-start gap-2 t-small"><WarningCircle size={16} color="#B07A52" style={{ flexShrink: 0, marginTop: 2 }} /><span><b>Placed by eye:</b> the three boxes on Nummo's home page. The answers in them are real; the home page had no box positions saved.</span></div>
            <div className="flex items-start gap-2 t-small"><WarningCircle size={16} color="#B07A52" style={{ flexShrink: 0, marginTop: 2 }} /><span><b>Estimated:</b> the AI shot price on frame 44 ($0.04, about one fal picture). Sarah, Liam, Alice and Will are ElevenLabs library voices shown as samples.</span></div>
            <div className="flex items-start gap-2 t-small"><WarningCircle size={16} color="#B07A52" style={{ flexShrink: 0, marginTop: 2 }} /><span><b>Known gap:</b> the current script still borrows their example (Alex, $5,000) and their hook. The boards show it as it is; rewriting it is your call.</span></div>
            <div className="flex items-start gap-2 t-small"><WarningCircle size={16} color="#B07A52" style={{ flexShrink: 0, marginTop: 2 }} /><span><b>Covers</b> are embedded in Paper, because Instagram links expire on 27 Dec.</span></div>
          </div>
        </Box>
        <Box>
          <Label>To build after you approve</Label>
          <div className="flex flex-col" style={{ gap: 8, marginTop: 12 }}>
            {["Sidebar refreshes the moment a read starts", "Your sites list, and every search kept", "Lane cards match the totals; honest error lines", "Apify progress (no more “0 of 90”)", "Measured bar divides by creators, not videos", "Keep YouTube's creators when it fails", "Search every hashtag, specific ones first", "This design across every page, desktop and phone", "The studio for Make yours"].map((t, i) => (
              <div key={t} className="flex items-center gap-3 t-small"><span className="mono faint" style={{ width: 18, fontSize: 11 }}>{String(i + 1).padStart(2, "0")}</span>{t}</div>
            ))}
          </div>
        </Box>
      </div>
    </Board>
  );
}

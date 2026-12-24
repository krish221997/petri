import { ArrowRight, Check, FileCode, FileText, Monitor, Plus, UploadSimple, Waveform } from "@phosphor-icons/react";
import { AppLogo, Avatar, Button, Card, Chip, HERO, Label, MAKE_TABS, Page, Ring, SectionHead, Thumb, V, k } from "../../components/shell";

const TONE = ["#0B0C0A", "#57564F", "#8F8B80", "#447D5D", "#8A5A3B"];
const BEAT = ["Claim", "Promise", "Steps", "The trick", "Ask"];
export const THEIRS: [number, number][] = [[0, 1.8], [1.8, 8], [8.3, 33], [33.1, 53.6], [54.1, 62]];
export const OURS: [number, number][] = [[0, 2], [2, 10.5], [10.5, 24.5], [24.5, 35.5], [35.5, 38]];

export const ROWS: { theirs: string; at: string; ours: string; from: string }[] = [
  { theirs: "Claude just killed YouTube.", at: "0:00", ours: "Claude just got all your apps.", from: "Your home page: “Your agents. Your apps. Your connection.”" },
  { theirs: "So you can now connect Claude to YouTube and it runs your entire channel for you. So here's exactly how to set it up in the next 30 seconds.", at: "0:01", ours: "You can now connect Claude to Gmail, Slack, Stripe and 600 more, and it works in all of them. Here's the setup in 30 seconds.", from: "/products/connect: 600+ apps" },
  { theirs: "Go over to Claude, choose code, paste in this link and say install this skill. 12 YouTube skills… 10 titles, 30 formulas, three thumbnails.", at: "0:08", ours: "Install the One CLI and run one init. Pick Claude Code. Sign in once. Connect Gmail, Slack and Stripe from one screen, and choose what Claude can do in each: read only, read and write, or full access.", from: "/docs quick start and your access levels" },
  { theirs: "And now, here's the trick. Connect to Google Chrome… finds the exact moment viewers click away and fixes it in your next script.", at: "0:33", ours: "And here's the trick. Ask Claude who paid you this week and never got a thank-you. It reads Stripe, finds them, and writes every email as a draft in Gmail. You just press send.", from: "/use-cases/usage-to-outreach" },
  { theirs: "Follow me and drop tube in the comments.", at: "0:54", ours: "Comment ONE and I'll send you the setup.", from: "Same ask, your word" },
];

export function Frame({ i, w = 132 }: { i: number; w?: number }) {
  const h = Math.round((w * 16) / 9);
  const f = w / 132;
  const cap = (t: string, top = 0.18) => (
    <div className="absolute inset-x-0 px-2 text-center font-bold text-white" style={{ top: h * top, fontSize: 12 * f, lineHeight: `${15 * f}px`, textShadow: "0 1px 4px rgba(0,0,0,.6)" }}>{t}</div>
  );
  const base = "relative shrink-0 overflow-hidden rounded-[10px]";
  if (i === 0)
    return (
      <div className={base} style={{ width: w, height: h, background: "linear-gradient(160deg,#2B2A26 0%,#141412 70%)" }}>
        <div className="absolute rounded-full" style={{ width: w * 0.46, height: w * 0.46, left: w * 0.27, top: h * 0.42, background: "#3A3833" }} />
        <div className="absolute rounded-t-full" style={{ width: w * 0.8, height: h * 0.3, left: w * 0.1, bottom: 0, background: "#3A3833" }} />
        <div className="absolute flex items-center gap-1 rounded-[6px] bg-[#F7F7F2] px-1.5 py-1" style={{ left: w * 0.08, top: h * 0.3 }}>
          <AppLogo k="claude" size={10 * f} /><span className="h-px w-3 bg-[#8F8B80]" /><AppLogo k="gmail" size={10 * f} /><AppLogo k="slack" size={10 * f} /><AppLogo k="stripe" size={10 * f} />
        </div>
        {cap("Claude just got all your apps.", 0.1)}
      </div>
    );
  if (i === 1)
    return (
      <div className={base} style={{ width: w, height: h, background: "#F7F7F2" }}>
        <div className="absolute flex items-center justify-center rounded-[12px] bg-white" style={{ width: 40 * f, height: 40 * f, left: w / 2 - 20 * f, top: h / 2 - 20 * f, boxShadow: "0 4px 14px rgba(0,0,0,.12)" }}><AppLogo k="claude" size={24 * f} /></div>
        {["gmail", "slack", "stripe", "notion", "github", "posthog"].map((a, j) => {
          const ang = (j / 6) * Math.PI * 2 - Math.PI / 2;
          const r = 50 * f;
          return (
            <div key={a} className="absolute flex items-center justify-center rounded-[8px] bg-white" style={{ width: 24 * f, height: 24 * f, left: w / 2 + Math.cos(ang) * r - 12 * f, top: h / 2 + Math.sin(ang) * r * 1.25 - 12 * f, boxShadow: "0 2px 8px rgba(0,0,0,.1)" }}><AppLogo k={a} size={14 * f} /></div>
          );
        })}
        <div className="absolute inset-x-0 text-center font-semibold text-[#0B0C0A]" style={{ bottom: h * 0.12, fontSize: 11 * f }}>+ 600 more</div>
      </div>
    );
  if (i === 2)
    return (
      <div className={base} style={{ width: w, height: h, background: "#0B0C0A" }}>
        <div className="absolute inset-x-2 rounded-[6px] p-2 font-mono text-[#E6E4DE]" style={{ top: h * 0.3, background: "#1A1B18", fontSize: 9 * f, lineHeight: `${14 * f}px` }}>
          <div><span className="text-[#77756D]">$</span> one init</div>
          <div className="text-[#77756D]">? Which agent</div>
          <div><span className="text-[#7FB394]">›</span> Claude Code</div>
          <div className="text-[#7FB394]">✓ Signed in</div>
        </div>
        {cap("Sign in once.", 0.12)}
      </div>
    );
  if (i === 3)
    return (
      <div className={base} style={{ width: w, height: h, background: "#FFFFFF", boxShadow: "inset 0 0 0 1px #E6E4DE" }}>
        <div className="flex items-center gap-1 border-b border-[#E6E4DE] px-2" style={{ height: 22 * f, fontSize: 9 * f }}><AppLogo k="gmail" size={10 * f} /> Drafts</div>
        {["Thank you, Priya", "Thank you, Tom", "Thank you, Ana", "Thank you, Lee", "Thank you, Sam"].map((t) => (
          <div key={t} className="border-b border-[#F0EFEA] px-2 text-[#0B0C0A]" style={{ fontSize: 9 * f, lineHeight: `${20 * f}px` }}><span className="text-[#B4531F]">Draft</span> {t}</div>
        ))}
        <div className="absolute inset-x-0 px-2 text-center font-bold text-[#0B0C0A]" style={{ bottom: h * 0.14, fontSize: 12 * f, lineHeight: `${15 * f}px` }}>Every email, written as a draft.</div>
      </div>
    );
  return (
    <div className={base} style={{ width: w, height: h, background: "linear-gradient(160deg,#2B2A26 0%,#141412 70%)" }}>
      <div className="absolute inset-x-0 text-center font-bold text-white" style={{ top: h * 0.36, fontSize: 13 * f }}>Comment</div>
      <div className="absolute inset-x-0 text-center font-black tracking-[-0.03em] text-white" style={{ top: h * 0.43, fontSize: 34 * f }}>ONE</div>
      <div className="absolute inset-x-0 flex justify-center" style={{ bottom: h * 0.1 }}><Ring size={18 * f} white /></div>
    </div>
  );
}

function Bars({ spans, total, w, label }: { spans: [number, number][]; total: number; w: number; label: string }) {
  const end = spans[spans.length - 1][1];
  return (
    <div className="flex items-center gap-3">
      <span className="w-[120px] shrink-0 text-13 text-muted">{label}</span>
      <div className="flex h-2.5 gap-[2px] overflow-hidden rounded-full" style={{ width: (end / total) * w }}>
        {spans.map((s, i) => <span key={i} style={{ flex: s[1] - s[0], background: TONE[i] }} />)}
      </div>
      <span className="tnum text-13 font-medium">{Math.round(end)}s</span>
    </div>
  );
}

const crumbs = (last: string) => ["Make yours", "Claude just got all your apps", last];

export function Script() {
  const hero = V(HERO);
  return (
    <Page active="make">
      <SectionHead
        crumbs={crumbs("Script")}
        title="Claude just got all your apps"
        sub={<span className="flex items-center gap-2">Our version of <Avatar v={hero} size={16} /> “Claude just killed YouTube”, on the same five beats. Brand from your site.</span>}
        tabs={MAKE_TABS}
        tab="Script"
        right={<><Button kind="line" size="sm">Write another version</Button><Button size="sm">Next: shots and voice <ArrowRight size={13} weight="bold" /></Button></>}
      />
      <div className="mx-auto max-w-[1280px] px-8 py-6">
        <Card className="flex items-center gap-8 p-5">
          <div className="flex gap-2.5">{[0, 1, 2, 3, 4].map((i) => <Frame key={i} i={i} w={92} />)}</div>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <Bars spans={THEIRS} total={62} w={520} label="Pedram's" />
            <Bars spans={OURS} total={62} w={520} label="Yours" />
            <div className="flex flex-wrap gap-x-4 gap-y-1 pl-[132px] text-12 text-muted">
              {BEAT.map((b, i) => <span key={b} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: TONE[i] }} />{b}</span>)}
            </div>
            <div className="pl-[132px] text-13 text-muted">111 words at his pace, about 2.9 a second. 10 seconds under the middle reel in your space.</div>
          </div>
        </Card>
        <div className="mt-5 grid grid-cols-[110px_minmax(0,1fr)_minmax(0,1.15fr)_230px] gap-x-5 px-5 pb-2 text-12 font-medium text-muted">
          <span>Beat</span><span>What Pedram says</span><span>What you say</span><span>Taken from</span>
        </div>
        <Card>
          {ROWS.map((r, i) => (
            <div key={i} className="grid grid-cols-[110px_minmax(0,1fr)_minmax(0,1.15fr)_230px] gap-x-5 border-b border-line px-5 py-4 last:border-0">
              <div className="flex items-start gap-2 pt-0.5 text-13 font-medium"><span className="mt-[5px] h-2 w-2 shrink-0 rounded-full" style={{ background: TONE[i] }} />{BEAT[i]}</div>
              <div className="flex gap-2 text-[14px] leading-[21px] text-muted"><span className="tnum w-8 shrink-0 font-mono text-12 leading-[21px] text-faint">{r.at}</span><span>{r.theirs}</span></div>
              <div className={`text-[15px] leading-[23px] ${i === 0 ? "font-semibold" : ""}`}>{r.ours}</div>
              <div className="text-13 leading-[19px] text-muted">{r.from}</div>
            </div>
          ))}
        </Card>
      </div>
    </Page>
  );
}

export type Shot = { i: number; time: string; by: "higgsfield" | "screen"; title: string; prompt: string[]; marks: string[]; settings: string; credits?: number };
export const SHOTS: Shot[] = [
  {
    i: 0, time: "0:00 to 0:02", by: "higgsfield", title: "You, saying the claim",
    prompt: [
      "Vertical 9:16 talking head. The person in the start frame sits at a desk, eye level, and says one short line straight into the lens with a sure, slightly amused look.",
      "Soft window light from the left, a warm lamp behind, shallow depth of field, slight handheld drift.",
      "On the monitor behind: a coral starburst tile joined by a curved line to three plain app tiles.",
      "No text in frame.",
    ],
    marks: ["Framing and look: Pedram 0:00", "Starburst joined to apps: Zygis 0:00", "Text is added after, so nothing is misspelled"],
    settings: "Seedance 2.5 · image to video · start frame: your photo · 4s, cut to 2s",
    credits: 28,
  },
  {
    i: 1, time: "0:02 to 0:10", by: "higgsfield", title: "Claude reaching every app",
    prompt: [
      "Clean motion graphic on a warm off-white background (#F7F7F2). A white rounded tile with a coral starburst sits in the centre.",
      "Six plain white rounded tiles pop in around it one by one, each joined to the centre by a thin curved line that draws itself.",
      "Soft shadows, slow push in, calm and precise. 9:16. No text, no logos.",
    ],
    marks: ["Background #F7F7F2: your globals.css", "Real app logos placed on the tiles after"],
    settings: "Seedance 2.5 · text to video · 5s",
    credits: 35,
  },
  {
    i: 2, time: "0:10 to 0:24", by: "screen", title: "The setup, on your screen",
    prompt: ["Record your terminal: one init, pick Claude Code, sign in.", "Then the Connect screen: Gmail, Slack and Stripe, each set to an access level."],
    marks: ["AI video can't show your real product, so this one is you"],
    settings: "Your screen · about 14s · Petri adds captions in your font",
  },
  {
    i: 3, time: "0:24 to 0:35", by: "screen", title: "The trick, on your screen",
    prompt: ["Ask Claude: who paid me this week and never got a thank-you?", "Show it reading Stripe, then the Gmail drafts appearing."],
    marks: ["Held back to the end, like Pedram 0:33"],
    settings: "Your screen · about 12s",
  },
  {
    i: 4, time: "0:35 to 0:38", by: "higgsfield", title: "You, asking for the comment",
    prompt: ["Same person, same desk and light as shot 1. They lean in a little, smile and point down towards the comments.", "Handheld, 9:16, no text in frame."],
    marks: ["One-word ask: Pedram 0:54"],
    settings: "Seedance 2.5 · image to video · start frame: your photo · 4s, cut to 3s",
    credits: 28,
  },
];

export function Shots() {
  const total = SHOTS.reduce((a, s) => a + (s.credits ?? 0), 0);
  return (
    <Page active="make">
      <SectionHead
        crumbs={crumbs("Shots and voice")}
        title="Shots and voice"
        sub="Every prompt is written from what made Pedram's and Zygis's reels work, and from your brand. Nothing is made until you say so."
        tabs={MAKE_TABS}
        tab="Shots and voice"
      />
      <div className="mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)_380px] gap-6 px-8 py-6">
        <div className="flex flex-col gap-3">
          {SHOTS.map((s) => (
            <Card key={s.i} className="flex gap-5 p-4">
              <Frame i={s.i} w={104} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: TONE[s.i] }} />
                  <span className="text-[15px] font-semibold">{s.title}</span>
                  <span className="tnum font-mono text-12 text-faint">{s.time}</span>
                  <span className="ml-auto flex items-center gap-1.5 text-12 text-muted">
                    {s.by === "higgsfield" ? <><AppLogo k="higgsfield" size={14} /> Higgsfield</> : <><Monitor size={14} /> You record</>}
                  </span>
                </div>
                <div className={`mt-2.5 rounded-panel px-3.5 py-3 text-13 leading-[20px] ${s.by === "higgsfield" ? "bg-ground font-mono text-[12.5px]" : "border border-dashed border-strong"}`}>
                  {s.prompt.map((p) => <div key={p}>{p}</div>)}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {s.marks.map((m) => <Chip key={m} tone="soft">{m}</Chip>)}
                </div>
                <div className="mt-2.5 flex items-center text-12 text-muted">
                  <span>{s.settings}</span>
                  {s.credits && <span className="tnum ml-auto font-medium text-ink">{s.credits} credits</span>}
                </div>
              </div>
            </Card>
          ))}
        </div>
        <div className="flex flex-col gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-2"><AppLogo k="elevenlabs" size={16} /><span className="text-[15px] font-semibold">Voice</span><span className="ml-auto text-12 text-muted">ElevenLabs</span></div>
            <div className="mt-3 rounded-panel bg-ground px-3.5 py-3 font-mono text-[12.5px] leading-[20px]">
              <span className="text-muted">[excited]</span> Claude just got all your apps.{" "}You can now connect Claude to Gmail, Slack, Stripe and 600 more, and it works in all of them…
            </div>
            <div className="mt-3 flex flex-col text-13">
              {[["Model", "Eleven v3, for the tags in brackets"], ["Voice", "Maya, your cloned voice"], ["Stability", "0.40, livelier than default"], ["Speed", "1.1, about 2.9 words a second"], ["Length", "111 words, about 38s"]].map(([a, b]) => (
                <div key={a} className="flex justify-between gap-3 border-b border-line py-2 last:border-0"><span className="text-muted">{a}</span><span className="text-right">{b}</span></div>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2 rounded-panel border border-line px-3 py-2 text-13"><Waveform size={16} className="text-muted" /> Hear the first line before making the rest</div>
          </Card>
          <Card className="p-4">
            <div className="text-[15px] font-semibold">Before anything is made</div>
            <div className="mt-3 flex flex-col text-13">
              <div className="flex justify-between border-b border-line py-2"><span className="flex items-center gap-1.5 text-muted"><AppLogo k="higgsfield" size={13} /> 3 shots</span><span className="tnum font-medium">{total} credits</span></div>
              <div className="flex justify-between border-b border-line py-2"><span className="flex items-center gap-1.5 text-muted"><AppLogo k="elevenlabs" size={13} /> Voice</span><span className="tnum">575 characters</span></div>
              <div className="flex justify-between py-2"><span className="flex items-center gap-1.5 text-muted"><Monitor size={13} /> 2 screen clips</span><span>you</span></div>
            </div>
            <div className="mt-1 text-12 text-faint">Prices from your Higgsfield account today. Spent on your plans, not Petri's.</div>
            <Button className="mt-3 w-full">Make 3 shots for {total} credits</Button>
          </Card>
        </div>
      </div>
    </Page>
  );
}

const SWATCH: [string, string, string][] = [["#0B0C0A", "Ink", "--foreground"], ["#F7F7F2", "Stone", "--background"], ["#FFFFFF", "Card", "--card"], ["#447D5D", "Forest", "--primary"], ["#57564F", "Muted", "--muted-foreground"], ["#E6E4DE", "Line", "--border"]];

export function BrandKit() {
  const files: [React.ReactNode, string, string][] = [
    [<FileText size={16} />, "DESIGN.md", "Voice and layout rules"],
    [<FileCode size={16} />, "globals.css", "300 tokens"],
    [<FileCode size={16} />, "tailwind.config.ts", "Radii and type sizes"],
    [<img src="/logos/logo-light.svg" alt="" className="h-4 w-4" />, "logo-light.svg", "Your mark"],
  ];
  return (
    <Page active="make">
      <SectionHead
        crumbs={["Make yours", "Brand kit"]}
        title="Brand kit"
        sub="Optional. Petri already took your colours and type from withone.ai. Add your own files to make every caption, end card and prompt exact."
        tabs={MAKE_TABS}
        tab="Brand kit"
      />
      <div className="mx-auto grid max-w-[1280px] grid-cols-[400px_minmax(0,1fr)] gap-6 px-8 py-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col items-center rounded-card border-2 border-dashed border-strong bg-card px-6 py-8 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ground2"><UploadSimple size={18} /></span>
            <div className="mt-3 text-[15px] font-semibold">Drop your design files</div>
            <div className="mt-1 text-13 leading-[19px] text-muted">A design or brand .md, a design skill, a CSS or Tailwind file, logos and fonts.</div>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">{[".md", "SKILL.md", ".css", "tailwind.config", ".svg", ".woff2"].map((t) => <Chip key={t}>{t}</Chip>)}</div>
          </div>
          <Card>
            {files.map(([ic, n, d]) => (
              <div key={n} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0">
                <span className="text-muted">{ic}</span>
                <div className="min-w-0 flex-1"><div className="text-[14px] font-medium">{n}</div><div className="text-12 text-muted">{d}</div></div>
                <Check size={14} weight="bold" className="text-green" />
              </div>
            ))}
          </Card>
          <div className="flex items-center gap-2 text-13 text-muted"><Plus size={13} /> Or link a repo or a Figma file</div>
        </div>
        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <Label>Colours</Label>
            <div className="mt-3 grid grid-cols-6 gap-3">
              {SWATCH.map(([hex, nm, tok]) => (
                <div key={hex}>
                  <div className="h-14 rounded-panel" style={{ background: hex, boxShadow: "inset 0 0 0 1px rgba(11,12,10,.08)" }} />
                  <div className="mt-1.5 text-13 font-medium">{nm}</div>
                  <div className="font-mono text-[11px] text-muted">{hex}</div>
                  <div className="font-mono text-[11px] text-faint">{tok}</div>
                </div>
              ))}
            </div>
          </Card>
          <div className="grid grid-cols-2 gap-4">
            <Card className="p-5">
              <Label>Type</Label>
              <div className="mt-3 text-[28px] font-semibold tracking-[-0.02em]">Inter</div>
              <div className="text-13 text-muted">Headings and captions</div>
              <div className="mt-3 font-mono text-[18px]">DM Mono</div>
              <div className="text-13 text-muted">Labels and code</div>
            </Card>
            <Card className="p-5">
              <Label>Voice rules from DESIGN.md</Label>
              <div className="mt-3 flex flex-col gap-2 text-[14px]">
                {["Sentence case everywhere", "No em dashes", "Plain words, no hype", "Name the app, never the key"].map((t) => <div key={t} className="flex items-center gap-2"><Check size={13} weight="bold" className="text-green" />{t}</div>)}
              </div>
            </Card>
          </div>
          <Card className="p-5">
            <Label>Where it goes</Label>
            <div className="mt-3 grid grid-cols-[150px_minmax(0,1fr)] gap-x-4 gap-y-3 text-[14px]">
              <span className="text-muted">Captions</span><span>Inter Semibold, white on Ink at 92%, sentence case</span>
              <span className="text-muted">Shot 2 prompt</span><span className="font-mono text-13">“warm off-white background (#F7F7F2)”</span>
              <span className="text-muted">End card</span><span className="flex items-center gap-2"><Ring size={16} /> Your ring on Stone, no tagline</span>
              <span className="text-muted">Script</span><span>Checked against your voice rules before you see it</span>
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}

export { Thumb, k };

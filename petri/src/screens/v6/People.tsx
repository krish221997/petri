import { ArrowRight, CaretDown, Check, EnvelopeSimple, InstagramLogo, MagnifyingGlass, PaperPlaneTilt, Play, Plus, X as XIcon } from "@phosphor-icons/react";
import { AppLogo, Avatar, Button, Card, Chip, CREATOR_TABS, F, Label, Page, SectionHead, Thumb, V, byH, date, k, n } from "../../components/shell";

const HANDLES = [...new Set(F.videos.map((v) => v.handle))];
const EMPTY: (typeof F.creators)[string] = { name: null, followers: null, posts: null, verified: null, bio: null, url: null, email: null, emailFrom: null, pic: null, usual: null, n: null };
const NO_HUNTER = ["skool.com", "linktr.ee", "superprofile.bio", "youtu.be"];
const domain = (u: string | null) => (u ? u.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0] : null);

function row(h: string) {
  const vids = byH(h).sort((a, b) => b.views - a.views);
  const c = { ...EMPTY, ...(F.creators[h] ?? {}) };
  if (!c.usual && vids[0]?.usual) c.usual = vids[0].usual;
  const total = vids.reduce((a, v) => a + v.views, 0);
  const best = Math.max(0, ...vids.map((v) => v.over ?? 0));
  const d = domain(c.url);
  const yt = vids[0]?.platform === "youtube";
  const contact: { kind: "email" | "find" | "dm" | "yt"; text: string; from: string } = c.email
    ? { kind: "email", text: c.email, from: "Instagram bio" }
    : d && !NO_HUNTER.some((x) => d.includes(x))
      ? { kind: "find", text: d, from: "Hunter can look this up" }
      : yt
        ? { kind: "yt", text: "YouTube About page", from: "Email behind YouTube's captcha" }
        : { kind: "dm", text: `@${h}`, from: "No email on their profile" };
  return { h, c, vids, total, best, contact, name: c.name || vids[0]?.name || h };
}
export const ROWS = HANDLES.map(row).filter((r) => r.vids.length).sort((a, b) => b.total - a.total);

/** A creator's recent reels as bars, oldest left, with their viral one in ink. Linear scale, so the gap is honest. */
export function Spark({ h, w = 168, ht = 34, big = false }: { h: string; w?: number; ht?: number; big?: boolean }) {
  const c = F.creators[h];
  const vids = byH(h);
  if (!c?.recent?.length) return null;
  type B = { plays: number; days: number; viral: boolean };
  const bars: B[] = (c?.recent ?? []).filter((r) => !vids.some((v) => v.url?.includes(r.code))).map((r) => ({ plays: r.plays, days: r.days, viral: false }));
  vids.forEach((v) => bars.push({ plays: v.views, days: v.days, viral: true }));
  bars.sort((a, b) => b.days - a.days);
  const max = Math.max(...bars.map((b) => b.plays));
  const gap = big ? 4 : 2;
  const bw = (w - gap * (bars.length - 1)) / bars.length;
  return (
    <div className="flex items-end" style={{ width: w, height: ht, gap }}>
      {bars.map((b, i) => (
        <span key={i} className={b.viral ? "bg-ink" : "bg-strong"} style={{ width: bw, height: Math.max(2, (b.plays / max) * ht), borderRadius: 2 }} />
      ))}
    </div>
  );
}

function Contact({ r }: { r: ReturnType<typeof row> }) {
  if (r.contact.kind === "email")
    return (
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 truncate text-13 text-ink"><EnvelopeSimple size={13} className="shrink-0 text-muted" />{r.contact.text}</div>
        <div className="mt-0.5 flex items-center gap-1 text-12 text-faint"><InstagramLogo size={11} /> From their Instagram bio</div>
      </div>
    );
  if (r.contact.kind === "find")
    return (
      <div className="min-w-0">
        <span className="inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-control border border-strong bg-card px-2.5 text-12 font-medium"><AppLogo k="hunter" size={12} /> Find email</span>
        <div className="mt-0.5 text-12 text-faint">Their site: {r.contact.text}</div>
      </div>
    );
  if (r.contact.kind === "yt") return <div className="text-13 text-muted">Email on their YouTube About page<div className="text-12 text-faint">Behind a captcha, so you open it</div></div>;
  const where = r.vids[0]?.platform === "tiktok" ? "TikTok" : "Instagram";
  return <div className="text-13 text-muted">Message on {where}<div className="text-12 text-faint">No email on their profile</div></div>;
}

export function Creators({ dim = false }: { dim?: boolean }) {
  const total = ROWS.reduce((a, r) => a + r.total, 0);
  const emails = ROWS.filter((r) => r.contact.kind === "email").length;
  return (
    <Page active="creators">
      <SectionHead
        crumbs={["Creators", "All"]}
        title="The people behind what's viral"
        sub={`${ROWS.length} creators made the videos that broke out in AI agents since 23 Sep: ${k(total)} views between them. ${emails} list a public email.`}
        tabs={CREATOR_TABS}
        tab="All"
        right={<><Button kind="line" size="sm">Sorted by views brought <CaretDown size={12} /></Button></>}
      />
      <div className="mx-auto max-w-[1280px] px-8 py-6" style={{ opacity: dim ? 1 : 1 }}>
        <Card className="overflow-hidden">
          <div className="grid grid-cols-[240px_250px_104px_64px_92px_minmax(0,1fr)_36px] gap-4 border-b border-line bg-ground px-5 py-2.5 text-12 font-medium text-muted">
            <span>Creator</span><span>Viral reel and their recent ones</span><span className="text-right">Views brought</span><span className="text-right">× usual</span><span className="text-right">Usually gets</span><span>Contact</span><span />
          </div>
          {ROWS.map((r) => (
            <div key={r.h} className="grid grid-cols-[240px_250px_104px_64px_92px_minmax(0,1fr)_36px] items-center gap-4 border-b border-line px-5 py-3.5 last:border-0">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar v={r.vids[0]} size={38} />
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-semibold">{r.name}</div>
                  <div className="tnum truncate text-12 text-muted">@{r.h} · {r.c.followers ? `${k(r.c.followers)} followers` : ({ instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube" } as Record<string, string>)[r.vids[0].platform]}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Thumb v={r.vids[0]} w={36} over={false} meta={false} />
                  <span className="absolute left-1/2 top-1/2 flex h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/85"><Play size={8} weight="fill" className="text-[#0B0C0A]" /></span>
                </div>
                <Spark h={r.h} w={188} ht={40} />
              </div>
              <span className="tnum text-right text-[15px] font-semibold">{k(r.total)}</span>
              <span className="tnum text-right text-13">{r.best ? `${r.best}×` : "–"}</span>
              <span className="tnum text-right text-13 text-muted">{r.c.usual ? k(r.c.usual) : "–"}</span>
              <Contact r={r} />
              <div className="flex justify-end"><span className="flex h-8 w-8 items-center justify-center rounded-control border border-strong"><Plus size={13} /></span></div>
            </div>
          ))}
        </Card>
      </div>
    </Page>
  );
}

/** A creator's viral video, opened from the list: it plays here, with their numbers and contact beside it. */
export function CreatorPlay() {
  const r = ROWS.find((x) => x.h === "ai.zygis")!;
  const v = V("DerFZ3CuwUH");
  return (
    <div className="relative">
      <Creators dim />
      <div className="absolute inset-0" style={{ background: "rgba(11,12,10,.45)" }} />
      <div className="absolute left-1/2 top-[88px] flex w-[1040px] -translate-x-1/2 overflow-hidden rounded-surface bg-card" style={{ boxShadow: "0 40px 100px -30px rgba(0,0,0,.6)" }}>
        <div className="relative shrink-0 bg-[#0B0C0A]" style={{ width: 440 }}>
          <Thumb v={v} w={440} over={false} meta={false} style={{ borderRadius: 0 }} />
          <div className="absolute inset-x-0 bottom-[86px] px-6 text-center text-[20px] font-bold leading-[26px] text-white" style={{ textShadow: "0 2px 8px rgba(0,0,0,.7)" }}>It finds the best performing reels in your niche</div>
          <div className="absolute inset-x-0 bottom-0 px-5 pb-5">
            <div className="flex items-center gap-3 text-12 text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white"><span className="flex gap-[3px]"><span className="h-3 w-[3px] bg-[#0B0C0A]" /><span className="h-3 w-[3px] bg-[#0B0C0A]" /></span></span>
              <span className="tnum">0:34</span>
              <div className="relative h-1 flex-1 rounded-full bg-white/30"><div className="absolute inset-y-0 left-0 w-[63%] rounded-full bg-white" /></div>
              <span className="tnum">0:54</span>
            </div>
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col p-6">
          <div className="flex items-start gap-3">
            <Avatar v={v} size={44} />
            <div className="min-w-0 flex-1">
              <div className="text-[18px] font-semibold">{r.name}</div>
              <div className="text-13 text-muted">@{r.h} on Instagram · {n(r.c.followers!)} followers</div>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line"><XIcon size={14} /></span>
          </div>
          <div className="mt-5 text-[22px] font-semibold leading-[28px] tracking-[-0.02em]">“Claude just killed Instagram.”</div>
          <div className="mt-1 text-13 text-muted">Posted {date(v.posted)} · {Math.round(v.secs!)} seconds</div>
          <div className="mt-5 grid grid-cols-4 gap-2">
            {[["Views", k(v.views)], ["× his usual", `${v.over}×`], ["Comments", k(v.comments!)], ["Shares", k(v.shares!)]].map(([a, b]) => (
              <div key={a} className="rounded-panel bg-ground px-3 py-2.5"><div className="text-12 text-faint">{a}</div><div className="tnum text-[18px] font-semibold">{b}</div></div>
            ))}
          </div>
          <Label className="mt-6">His numbers in your space</Label>
          <div className="mt-2 grid grid-cols-3 gap-2 text-13">
            <div><div className="tnum text-[16px] font-semibold">{k(r.total)}</div><div className="text-muted">views brought</div></div>
            <div><div className="tnum text-[16px] font-semibold">{k(r.c.usual!)}</div><div className="text-muted">usual views</div></div>
            <div><div className="tnum text-[16px] font-semibold">{r.vids.length}</div><div className="text-muted">viral video</div></div>
          </div>
          <Label className="mt-6">His last 12 reels, and this one</Label>
          <div className="mt-3 flex items-end gap-4">
            <Spark h={r.h} w={420} ht={84} big />
            <div className="pb-0.5 text-12 leading-[17px] text-muted"><span className="font-semibold text-ink">{k(v.views)}</span> this one<br /><span className="font-semibold text-ink">{k(r.c.usual!)}</span> usually</div>
          </div>
          <Label className="mt-6">Contact</Label>
          <Card className="mt-2 flex items-center gap-3 p-3">
            <EnvelopeSimple size={16} className="text-muted" />
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-medium">{r.c.email}</div>
              <div className="text-12 text-faint">Public, from his Instagram bio</div>
            </div>
            <Chip tone="soft">Collabs</Chip>
          </Card>
          <div className="mt-auto flex gap-2 pt-6">
            <Button className="flex-1">Write to Zygis <ArrowRight size={13} weight="bold" /></Button>
            <Button kind="line">Open breakdown</Button>
            <Button kind="line"><Plus size={13} /> Shortlist</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function OutreachList({ saved }: { saved: boolean }) {
  const list: [string, string, string, string][] = [
    ["ai.zygis", "Zygis", "DerFZ3CuwUH", saved ? "In your Gmail drafts" : "Draft ready"],
    ["adilet.fndr", "Adilet", "De_3hwXIBYi", "Draft ready"],
  ];
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-line px-4 py-3 text-[14px] font-semibold">Outreach</div>
      {list.map(([h, nm, id, st], i) => (
        <div key={h} className={`flex items-center gap-3 border-b border-line px-4 py-3 last:border-0 ${i === 0 ? "bg-ground" : ""}`}>
          <Avatar v={V(id)} size={30} />
          <div className="min-w-0 flex-1">
            <div className="text-13 font-medium">{nm}</div>
            <div className="truncate text-12 text-muted">{F.creators[h].email}</div>
          </div>
          <span className={`flex items-center gap-1 text-12 ${st.startsWith("In") ? "text-greenink" : "text-muted"}`}>{st.startsWith("In") && <Check size={11} weight="bold" />}{st}</span>
        </div>
      ))}
      <div className="px-4 py-3 text-12 text-faint">Petri saves drafts only. You send them from Gmail.</div>
    </Card>
  );
}

export function Draft({ saved = false }: { saved?: boolean }) {
  const r = ROWS.find((x) => x.h === "ai.zygis")!;
  const v = V("DerFZ3CuwUH");
  return (
    <Page active="creators">
      <SectionHead crumbs={["Creators", "Outreach", "Zygis"]} title="Write to Zygis" sub="A first email about a paid video in his own format. It goes to your Gmail drafts; nothing is sent." tabs={CREATOR_TABS} tab="Outreach" />
      <div className="relative mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)_360px] gap-6 px-8 py-6">
        <Card className="overflow-hidden">
          <div className="flex items-center gap-3 border-b border-line px-5 py-3 text-[14px]">
            <span className="w-16 text-muted">From</span><span>maya@withone.ai</span><span className="ml-auto flex items-center gap-1.5 text-12 text-muted"><AppLogo k="gmail" size={14} /> Gmail</span>
          </div>
          <div className="flex items-center gap-3 border-b border-line px-5 py-3 text-[14px]">
            <span className="w-16 text-muted">To</span><span className="rounded-full bg-ground2 px-2.5 py-0.5">{r.c.email}</span><span className="text-12 text-faint">from his Instagram bio</span>
          </div>
          <div className="flex items-center gap-3 border-b border-line px-5 py-3 text-[14px]">
            <span className="w-16 text-muted">Subject</span><span className="font-medium">A paid reel for One, in your “Claude just killed Instagram” style</span>
          </div>
          <div className="px-5 py-5 text-[15px] leading-[25px]">
            <p>Hi Zygis,</p>
            <p className="mt-4">Your “Claude just killed Instagram” reel is at {k(v.views)} views, about {v.over} times what your reels usually get. Pedram used the same idea for YouTube on 15 Dec and is at {k(V("Dg8vemVyLvN").views)}.</p>
            <p className="mt-4">I work on One. It lets Claude use Gmail, Slack, Stripe and 600+ other apps, with one sign-in. It is the same promise your reel makes, for every app at once.</p>
            <p className="mt-4">Would you make one reel for us in your style? We can pay $1,500 and send you the setup so it takes you 30 seconds on camera, like yours. Happy to share the script idea first.</p>
            <p className="mt-4">Maya<br /><span className="text-muted">One · withone.ai</span></p>
          </div>
          <div className="flex items-center gap-2 border-t border-line px-5 py-3">
            <Button>Save to Gmail drafts</Button>
            <Button kind="line">Make it shorter</Button>
            <span className="ml-auto text-12 text-faint">Your budget per creator: $1,500 · change in settings</span>
          </div>
        </Card>
        <div className="flex flex-col gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Thumb v={v} w={56} over={false} meta={false} />
              <div>
                <div className="text-[14px] font-semibold">Why Zygis</div>
                <div className="mt-0.5 text-13 text-muted">His “Claude just killed Instagram” is the format closest to One: {v.over}× his usual.</div>
              </div>
            </div>
          </Card>
          <OutreachList saved={saved} />
        </div>
        {saved && (
          <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full bg-ink px-5 py-3 text-[14px] text-ground" style={{ boxShadow: "0 16px 40px -12px rgba(0,0,0,.5)" }}>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green"><Check size={11} weight="bold" className="text-white" /></span>
            Saved to your Gmail drafts. Nothing was sent.
            <span className="font-medium underline underline-offset-4">Open Gmail</span>
          </div>
        )}
      </div>
    </Page>
  );
}

export { MagnifyingGlass, PaperPlaneTilt };

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, EnvelopeSimple, Minus, PaperPlaneTilt, Play, X as XIcon, CaretDown } from "@phosphor-icons/react";
import { AppLogo, V, k } from "../../components/shell";
import { ROWS } from "../v6/People";
import { Bars, Crumbs, Header, PlatformIcon, Reel, q, still } from "./ui";
import { SpaceGate } from "./Status";
import CreatorsLive from "./CreatorsLive";
import { u } from "./live";

type Row = (typeof ROWS)[number];

function ContactRow({ r }: { r: Row }) {
  const where = r.vids[0]?.platform === "tiktok" ? "TikTok" : "Instagram";
  if (r.contact.kind === "email")
    return (
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 truncate text-13"><EnvelopeSimple size={13} className="shrink-0 text-muted" />{r.contact.text}</div>
          <div className="text-12 text-faint">From their bio</div>
        </div>
        <Link to={u(`/creators?draft=${r.h}`)} className="shrink-0 rounded-[10px] bg-ink px-3.5 py-2 text-13 font-medium text-white">Ask for a video</Link>
      </div>
    );
  if (r.contact.kind === "find")
    return (
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-13 text-muted">No email in their bio</div>
          <div className="truncate text-12 text-faint">Their site: {r.contact.text}</div>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-[10px] border border-line px-3 py-2 text-13 font-medium"><AppLogo k="hunter" size={13} /> Find email</span>
      </div>
    );
  if (r.contact.kind === "yt")
    return (
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 text-13 text-muted">Email on their YouTube page<div className="text-12 text-faint">Behind a captcha, you open it</div></div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-[10px] border border-line px-3 py-2 text-13 font-medium"><AppLogo k="youtube" size={13} /> Open</span>
      </div>
    );
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1 truncate text-13 text-muted">No email in their bio</div>
      <span className="flex shrink-0 items-center gap-1.5 rounded-[10px] border border-line px-3 py-2 text-13 font-medium"><PaperPlaneTilt size={13} /> Message on {where}</span>
    </div>
  );
}

function Profile({ r, playing, setPlaying }: { r: Row; playing: boolean; setPlaying: (h: string | null) => void }) {
  const v = r.vids[0];
  const usual = r.c.usual ?? v.usual;
  return (
    <div className="flex flex-col rounded-[20px] border border-line bg-white p-5">
      <div className="flex items-center gap-4">
        <span className="rounded-full p-[2.5px]" style={{ background: "conic-gradient(from 200deg, #F9CE34, #EE2A7B, #6228D7, #F9CE34)" }}>
          <span className="block rounded-full bg-white p-[2px]">
            {r.c.pic ? <img src={r.c.pic} alt="" className="h-[62px] w-[62px] rounded-full object-cover" onError={(e) => (e.currentTarget.style.visibility = "hidden")} /> : <span className="flex h-[62px] w-[62px] items-center justify-center rounded-full bg-ground2 text-[20px] font-semibold">{r.name[0]}</span>}
          </span>
        </span>
        <div className="grid flex-1 grid-cols-3 text-center">
          {[[r.c.posts ? String(r.c.posts) : "–", "posts"], [r.c.followers ? k(r.c.followers) : "–", "followers"], [usual ? k(usual) : "–", "usual views"]].map(([a, b]) => (
            <div key={b}>
              <div className="tnum text-[17px] font-semibold">{a}</div>
              <div className="text-12 text-muted">{b}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        <span className="truncate text-[15px] font-semibold">{/[a-z]/i.test(r.name) ? r.name : r.h}</span>
        <span className="flex items-center gap-1 truncate text-13 text-muted"><PlatformIcon p={v.platform} size={12} />@{r.h}</span>
      </div>
      {r.c.bio && <div className="mt-1 line-clamp-2 text-13 leading-[18px] text-muted">{r.c.bio.replace(/\n+/g, " · ")}</div>}

      <div className="mt-4 flex gap-3 rounded-[14px] bg-ground p-3">
        <button type="button" onClick={() => setPlaying(playing ? null : r.h)} className="relative h-[124px] w-[70px] shrink-0 overflow-hidden rounded-[9px] bg-ink">
          {playing ? <Reel v={v} /> : <img src={v.poster} alt="" className="h-full w-full object-cover" />}
          {!playing && <span className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90"><Play size={12} weight="fill" /></span>}
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-12 text-muted">Their breakout</div>
          <div className="mt-0.5 line-clamp-2 text-13 font-medium leading-[18px]">{v.hook}</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="tnum text-[22px] font-semibold leading-7 tracking-[-0.02em] text-green">{v.over ? `${v.over}×` : k(v.views)}</span>
            <span className="tnum text-12 text-muted">{v.over ? `${k(v.views)} views` : "views"}</span>
          </div>
          <Link to={u(`/watch?id=${v.id}`)} className="mt-1 inline-flex items-center gap-1 text-12 font-medium underline decoration-line underline-offset-4">Second by second <ArrowRight size={11} /></Link>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between text-12 text-muted"><span>Their last reels</span><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px] bg-green" /> went viral</span></div>
        <Bars h={r.h} w={318} ht={54} />
      </div>
      <div className="mt-4 border-t border-line pt-3"><ContactRow r={r} /></div>
    </div>
  );
}

function Compose({ h, saved }: { h: string; saved: boolean }) {
  const nav = useNavigate();
  const r = ROWS.find((x) => x.h === h) ?? ROWS[0];
  const v = r.vids[0];
  const first = (/[a-z]/i.test(r.name) ? r.name : r.h).replace(/^AI with /, "").split(" ")[0];
  const hero = V("Dg8vemVyLvN")!;
  const [done, setDone] = useState(saved);
  return (
    <>
      <div className="fixed inset-0 z-[300] bg-[rgba(11,12,10,.25)]" onClick={() => nav(u("/creators"))} />
      <div className="petri-rise fixed bottom-0 right-8 z-[310] w-[620px] overflow-hidden rounded-t-[14px] bg-white" style={{ boxShadow: "0 30px 80px -20px rgba(11,12,10,.55)" }}>
        <div className="flex items-center gap-2 bg-[#F2F2F0] px-4 py-2.5 text-[14px] font-medium">
          <AppLogo k="gmail" size={15} /> New message
          <span className="ml-auto flex items-center gap-3 text-muted"><Minus size={14} /><button type="button" onClick={() => nav(u("/creators"))}><XIcon size={14} /></button></span>
        </div>
        <div className="flex items-center gap-3 border-b border-line px-4 py-2.5 text-[14px]">
          <span className="text-muted">To</span>
          {r.contact.kind === "email" ? <span className="rounded-full bg-ground2 px-2.5 py-0.5">{r.contact.text}</span> : <span className="flex items-center gap-1.5 rounded-full border border-line px-2.5 py-0.5 text-13"><AppLogo k="hunter" size={12} /> Find their email first</span>}
          <span className="ml-auto text-12 text-faint">{r.contact.kind === "email" ? "from their bio" : ""}</span>
        </div>
        <div className="border-b border-line px-4 py-2.5 text-[14px]">A paid reel for One, in your “{v.hook.replace(/[.!]$/, "")}” style</div>
        <div className="px-4 py-4 text-[14px] leading-[22px]">
          <p>Hi {first},</p>
          <p className="mt-3">Your “{v.hook.replace(/[.!]$/, "")}” reel is at {k(v.views)} views{v.over ? `, about ${v.over} times what your reels usually get` : ""}.{r.h !== hero.handle ? ` Pedram used the same idea for YouTube this month and is at ${k(hero.views)}.` : ""}</p>
          <p className="mt-3">I work on One. It lets Claude use Gmail, Slack, Stripe and 600 more apps with one sign-in. It is the promise your reel makes, for every app at once.</p>
          <p className="mt-3">Would you make one reel for us in your style? We can pay $1,500 and send the setup, so it takes you 30 seconds on camera. Happy to share the script first.</p>
          <p className="mt-3">Maya<br /><span className="text-muted">One · withone.ai</span></p>
        </div>
        <div className="flex items-center gap-2 border-t border-line px-4 py-3">
          <button type="button" onClick={() => setDone(true)} className="rounded-full bg-[#0B57D0] px-5 py-2 text-[14px] font-medium text-white">Save to drafts</button>
          <span className="rounded-full border border-line px-4 py-2 text-13 font-medium">Make it shorter</span>
          <span className="ml-auto text-12 text-faint">Petri saves drafts. You press send.</span>
        </div>
      </div>
      {done && (
        <div className="fixed bottom-6 left-8 z-[320] flex items-center gap-3 rounded-full bg-ink px-5 py-3 text-[14px] text-white" style={{ boxShadow: "0 16px 40px -12px rgba(0,0,0,.5)" }}>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green"><Check size={11} weight="bold" /></span>
          Saved to your Gmail drafts. Nothing was sent.
          <span className="font-medium underline underline-offset-4">Open Gmail</span>
        </div>
      )}
    </>
  );
}

/** The person's own creators; the review boards keep the drawn sample. */
export default function Creators() {
  if (still()) return <CreatorsBoard />;
  return <SpaceGate sec="creators">{() => <CreatorsLive />}</SpaceGate>;
}

function CreatorsBoard() {
  const [playing, setPlaying] = useState<string | null>(null);
  const draft = q().get("draft");
  const rows = ROWS.slice(0, 9);
  const withEmail = ROWS.filter((r) => r.contact.kind === "email").length;
  return (
    <div className="min-h-screen bg-ground pb-14">
      <Header sec="creators" />
      <main className="mx-auto max-w-[1180px] px-8 pt-5">
        <Crumbs items={[["Creators", u("/creators")], ["Everyone"]]} />
        <div className="mt-4 flex items-end justify-between">
          <div>
            <h1 className="text-[30px] font-semibold leading-9 tracking-[-0.025em]">The people behind the breakouts</h1>
            <p className="mt-1 text-[15px] text-muted">{ROWS.length} creators. {withEmail} put an email in their bio. Ask one to make your version in their style.</p>
          </div>
          <div className="flex items-center gap-2">
            {["Everyone", "Shortlist · 3", "Asked · 2"].map((t, i) => <span key={t} className={`rounded-full px-3.5 py-1.5 text-13 font-medium ${i === 0 ? "bg-ink text-white" : "border border-line bg-white text-muted"}`}>{t}</span>)}
            <span className="ml-2 flex items-center gap-1.5 rounded-[10px] border border-line bg-white px-3 py-1.5 text-13">Most views <CaretDown size={12} className="text-muted" /></span>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-5">
          {rows.map((r) => <Profile key={r.h} r={r} playing={playing === r.h} setPlaying={setPlaying} />)}
        </div>
      </main>
      {draft && <Compose h={draft} saved={q().has("saved")} />}
    </div>
  );
}

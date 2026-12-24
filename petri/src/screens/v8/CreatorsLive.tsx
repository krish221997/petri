// Creators, live: the people behind the person's breakouts. Emails come only from a public bio or
// from Hunter on the person's own account; the note is written by their Claude Code; Gmail only
// ever gets a draft. Nothing is sent.
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, CircleNotch, EnvelopeSimple, Minus, Play, X as XIcon, ArrowSquareOut } from "@phosphor-icons/react";
import { AppLogo, k } from "../../components/shell";
import { api, DATA, liveNow, loadMe, type Video, u, useLive } from "./live";
import { ConnectCard } from "./Status";
import { Bars, Crumbs, Header, PlatformIcon, Reel, q } from "./ui";

type Row = { h: string; c: (typeof DATA.creators)[string]; vids: Video[]; total: number; best: number };
type Sent = { handle: string; to: string; subject: string; draftId: string | null; at: string; status: string };

const PROFILE: Record<string, (h: string) => string> = {
  instagram: (h) => `https://www.instagram.com/${h}/`,
  tiktok: (h) => `https://www.tiktok.com/@${h}`,
  youtube: (h) => `https://www.youtube.com/${h.startsWith("@") ? h : `@${h}`}`,
  x: (h) => `https://x.com/${h}`,
};
const nameOf = (r: Row) => (r.c.name && /[a-z]/i.test(r.c.name) ? r.c.name : r.h);
const connected = (p: string) => !!liveNow().me?.connections.some((c) => c.platform === p);

function rowsOf(): Row[] {
  const by = new Map<string, Video[]>();
  for (const v of DATA.videos) by.set(v.handle, [...(by.get(v.handle) ?? []), v]);
  return [...by].map(([h, vids]) => ({ h, c: DATA.creators[h] ?? ({} as Row["c"]), vids: vids.sort((a, b) => (b.over ?? 0) - (a.over ?? 0)), total: vids.reduce((a, v) => a + v.views, 0), best: Math.max(...vids.map((v) => v.over ?? 0)) }));
}

function ContactRow({ r, onFound }: { r: Row; onFound: () => void }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const platform = r.c.platform ?? r.vids[0]?.platform;
  const find = async () => {
    setBusy(true); setNote(null);
    try { const x = await api<{ email: string | null; note?: string }>(`/api/creators/${encodeURIComponent(r.h)}/email`, { method: "POST" }); if (x.email) onFound(); else setNote(x.note ?? "No email found."); }
    catch (e) { setNote((e as Error).message); }
    finally { setBusy(false); }
  };
  if (r.c.email)
    return (
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 truncate text-13"><EnvelopeSimple size={13} className="shrink-0 text-muted" />{r.c.email}</div>
          <div className="text-12 text-faint">{r.c.emailFrom === "hunter" ? `Found by Hunter${(r.c as { emailScore?: number }).emailScore ? `, ${(r.c as { emailScore?: number }).emailScore}% sure` : ""}` : "From their bio"}</div>
        </div>
        <Link to={u(`/creators?draft=${encodeURIComponent(r.h)}`)} className="shrink-0 rounded-[10px] bg-ink px-3.5 py-2 text-13 font-medium text-white">Ask for a video</Link>
      </div>
    );
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <div className="truncate text-13 text-muted">No email in their bio</div>
        <div className="truncate text-12 text-faint">{note ?? (r.c.url ? `Their site: ${r.c.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}` : "No website on their profile")}</div>
      </div>
      {r.c.url && connected("hunter") && !note ? (
        <button type="button" onClick={find} disabled={busy} className="flex shrink-0 items-center gap-1.5 rounded-[10px] border border-line px-3 py-2 text-13 font-medium disabled:opacity-60">{busy ? <CircleNotch size={13} className="animate-spin" /> : <AppLogo k="hunter" size={13} />} Find email</button>
      ) : (
        <a href={PROFILE[platform]?.(r.h) ?? "#"} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1.5 rounded-[10px] border border-line px-3 py-2 text-13 font-medium"><ArrowSquareOut size={13} /> Open profile</a>
      )}
    </div>
  );
}

function Profile({ r, playing, setPlaying, asked, onFound }: { r: Row; playing: boolean; setPlaying: (h: string | null) => void; asked?: Sent; onFound: () => void }) {
  const v = r.vids[0];
  const usual = r.c.usual ?? v.usual;
  const ig = (r.c.platform ?? v.platform) === "instagram";
  return (
    <div className="flex flex-col rounded-[20px] border border-line bg-white p-5">
      <div className="flex items-center gap-4">
        <span className="rounded-full p-[2.5px]" style={{ background: ig ? "conic-gradient(from 200deg, #F9CE34, #EE2A7B, #6228D7, #F9CE34)" : "#E6E4DE" }}>
          <span className="block rounded-full bg-white p-[2px]">
            {r.c.pic ? <img src={r.c.pic} alt="" className="h-[62px] w-[62px] rounded-full object-cover" onError={(e) => (e.currentTarget.style.visibility = "hidden")} /> : <span className="flex h-[62px] w-[62px] items-center justify-center rounded-full bg-ground2 text-[20px] font-semibold">{nameOf(r)[0]}</span>}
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
        <span className="truncate text-[15px] font-semibold">{nameOf(r)}</span>
        <span className="flex items-center gap-1 truncate text-13 text-muted"><PlatformIcon p={v.platform} size={12} />@{r.h}</span>
        {asked && <span className="ml-auto shrink-0 rounded-full bg-[#E8F0EA] px-2 py-0.5 text-12 font-medium text-green">Draft saved</span>}
      </div>
      {r.c.bio && <div className="mt-1 line-clamp-2 text-13 leading-[18px] text-muted">{r.c.bio.replace(/\n+/g, " · ")}</div>}

      <div className="mt-4 flex gap-3 rounded-[14px] bg-ground p-3">
        <button type="button" onClick={() => setPlaying(playing ? null : r.h)} className="relative h-[124px] w-[70px] shrink-0 overflow-hidden rounded-[9px] bg-ink">
          {playing ? <Reel v={v} /> : <img src={v.poster} alt="" className="h-full w-full object-cover" />}
          {!playing && <span className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90"><Play size={12} weight="fill" /></span>}
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-12 text-muted">{r.vids.length > 1 ? `Their best of ${r.vids.length} breakouts` : "Their breakout"}</div>
          <div className="mt-0.5 line-clamp-2 text-13 font-medium leading-[18px]">{v.hook}</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="tnum text-[22px] font-semibold leading-7 tracking-[-0.02em] text-green">{v.over ? `${v.over}×` : k(v.views)}</span>
            <span className="tnum text-12 text-muted">{v.over ? `${k(v.views)} views` : "views"}</span>
          </div>
          <Link to={u(`/watch?id=${v.id}`)} className="mt-1 inline-flex items-center gap-1 text-12 font-medium underline decoration-line underline-offset-4">Second by second <ArrowRight size={11} /></Link>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between text-12 text-muted"><span>Their last videos</span><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px] bg-green" /> went viral</span></div>
        <Bars h={r.h} w={318} ht={54} />
      </div>
      <div className="mt-4 border-t border-line pt-3"><ContactRow r={r} onFound={onFound} /></div>
    </div>
  );
}

function Compose({ r, onSaved }: { r: Row; onSaved: () => void }) {
  const nav = useNavigate();
  const [to, setTo] = useState(r.c.email ?? "");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [writing, setWriting] = useState(true);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    api<{ subject: string; body: string }>(`/api/creators/${encodeURIComponent(r.h)}/note`, { method: "POST" })
      .then((x) => { setSubject(x.subject); setBody(x.body); })
      .catch((e) => setErr(e.message))
      .finally(() => setWriting(false));
  }, [r.h]);
  const save = async () => {
    setSaving(true); setErr(null);
    try { await api(`/api/creators/${encodeURIComponent(r.h)}/draft`, { body: { to, subject, body } }); setDone(true); onSaved(); }
    catch (e) { setErr((e as Error).message); }
    finally { setSaving(false); }
  };
  const close = () => nav(u("/creators"));
  return (
    <>
      <div className="fixed inset-0 z-[300] bg-[rgba(11,12,10,.25)]" onClick={close} />
      <div className="petri-rise fixed bottom-0 right-8 z-[310] w-[620px] overflow-hidden rounded-t-[14px] bg-white" style={{ boxShadow: "0 30px 80px -20px rgba(11,12,10,.55)" }}>
        <div className="flex items-center gap-2 bg-[#F2F2F0] px-4 py-2.5 text-[14px] font-medium">
          <AppLogo k="gmail" size={15} /> New message
          <span className="ml-auto flex items-center gap-3 text-muted"><Minus size={14} /><button type="button" onClick={close}><XIcon size={14} /></button></span>
        </div>
        {!connected("gmail") ? (
          <div className="p-4"><ConnectCard title="Connect Gmail to save this draft" sub="Petri only saves drafts in your Gmail. You read it and press send." only={["gmail"]} /></div>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-line px-4 py-2.5 text-[14px]">
              <span className="text-muted">To</span>
              <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Their email" className="min-w-0 flex-1 outline-none" />
              <span className="text-12 text-faint">{r.c.emailFrom === "hunter" ? "found by Hunter" : r.c.email ? "from their bio" : ""}</span>
            </div>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={writing ? "Your Claude Code is writing" : "Subject"} className="w-full border-b border-line px-4 py-2.5 text-[14px] outline-none" />
            {writing ? (
              <div className="flex h-[240px] items-center justify-center gap-2 text-13 text-muted"><CircleNotch size={15} className="animate-spin" /> Your Claude Code is writing a short note</div>
            ) : (
              <textarea value={body} onChange={(e) => setBody(e.target.value)} className="h-[240px] w-full resize-none px-4 py-4 text-[14px] leading-[22px] outline-none" />
            )}
            {err && <div className="px-4 pb-2 text-13 text-[#B07A52]">{err}</div>}
            <div className="flex items-center gap-2 border-t border-line px-4 py-3">
              <button type="button" onClick={save} disabled={saving || writing || done || !to || !subject || !body} className="flex items-center gap-2 rounded-full bg-[#0B57D0] px-5 py-2 text-[14px] font-medium text-white disabled:opacity-50">{saving && <CircleNotch size={13} className="animate-spin" />} Save to drafts</button>
              <span className="ml-auto text-12 text-faint">Petri saves drafts. You press send.</span>
            </div>
          </>
        )}
      </div>
      {done && (
        <div className="fixed bottom-6 left-8 z-[320] flex items-center gap-3 rounded-full bg-ink px-5 py-3 text-[14px] text-white" style={{ boxShadow: "0 16px 40px -12px rgba(0,0,0,.5)" }}>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green"><Check size={11} weight="bold" /></span>
          Saved to your Gmail drafts. Nothing was sent.
          <a href="https://mail.google.com/mail/u/0/#drafts" target="_blank" rel="noreferrer" className="font-medium underline underline-offset-4">Open Gmail</a>
        </div>
      )}
    </>
  );
}

export default function CreatorsLive() {
  const L = useLive();
  const [playing, setPlaying] = useState<string | null>(null);
  const [tab, setTab] = useState<"all" | "email" | "asked">("all");
  const [sent, setSent] = useState<Sent[]>([]);
  const refresh = () => { api<{ outreach: Sent[] }>("/api/outreach").then((x) => setSent(x.outreach)).catch(() => {}); };
  useEffect(refresh, []);
  // a found email is written into the space on the server; re-read it
  const found = () => { loadMe(); };
  const rows = useMemo(() => rowsOf().sort((a, b) => b.best - a.best), [L.space.data]);
  const draft = q().get("draft");
  const withEmail = rows.filter((r) => r.c.email).length;
  const asked = new Map(sent.map((s) => [s.handle, s]));
  const shown = tab === "email" ? rows.filter((r) => r.c.email) : tab === "asked" ? rows.filter((r) => asked.has(r.h)) : rows;
  const draftRow = draft ? rows.find((r) => r.h === draft) : undefined;
  return (
    <div className="min-h-screen bg-ground pb-14">
      <Header sec="creators" />
      <main className="mx-auto max-w-[1180px] px-8 pt-5">
        <Crumbs items={[["Creators", u("/creators")], [tab === "all" ? "Everyone" : tab === "email" ? "With an email" : "Asked"]]} />
        <div className="mt-4 flex items-end justify-between">
          <div>
            <h1 className="text-[30px] font-semibold leading-9 tracking-[-0.025em]">The people behind the breakouts</h1>
            <p className="mt-1 text-[15px] text-muted">{`${rows.length} ${rows.length === 1 ? "creator" : "creators"}. ${withEmail ? `${withEmail} with an email you can use.` : "None put an email in their bio."} Ask one to make your version in their style.`}</p>
          </div>
          <div className="flex items-center gap-2">
            {([["all", "Everyone", rows.length], ["email", "With an email", withEmail], ["asked", "Asked", asked.size]] as const).map(([id, t, n]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={`rounded-full px-3.5 py-1.5 text-13 font-medium ${tab === id ? "bg-ink text-white" : "border border-line bg-white text-muted"}`}>{`${t} · ${n}`}</button>
            ))}
          </div>
        </div>
        {shown.length ? (
          <div className="mt-6 grid grid-cols-3 gap-5">
            {shown.map((r) => <Profile key={r.h} r={r} playing={playing === r.h} setPlaying={setPlaying} asked={asked.get(r.h)} onFound={found} />)}
          </div>
        ) : (
          <div className="mt-10 text-[15px] text-muted">{tab === "asked" ? "No drafts saved yet. Press Ask for a video on a creator with an email." : "No creator here has an email yet. Try Find email on the ones with a website."}</div>
        )}
      </main>
      {draftRow && <Compose r={draftRow} onSaved={refresh} />}
    </div>
  );
}

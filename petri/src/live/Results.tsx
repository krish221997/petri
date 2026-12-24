// Results, live: only what the person's own apps say. Clicks on their Dub link, visits and sign-ups
// in their PostHog, their posted video read again from Instagram, and the drafts Petri saved.
// A part with no data says so in one line.
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CircleNotch, Copy, Check, EnvelopeSimple, LinkSimple, Warning } from "@phosphor-icons/react";
import { AppLogo, k } from "../components/shell";
import { api, appLogo, useLive } from "../screens/v8/live";
import { Header } from "./shell";
import { ConnectCard } from "../screens/v8/Status";

type LinkRow = { id: string; short: string; url: string; from: string | null; at: string; ok: boolean; error: string | null; series: { day: string; clicks: number }[] };
type Post = { url: string; views: number; likes: number; comments: number; caption?: string; poster?: string; snaps: { at: string; views: number; likes: number; comments: number }[] };
type Res = {
  links: LinkRow[]; posts: Post[];
  product: { ok: boolean; error?: string; project?: string | null; rows?: { day: string; visits: number; signups: number }[] };
  outreach: { handle: string; to: string; subject: string; at: string; status: string }[];
  can: { dub: boolean; posthog: boolean; apify: boolean };
};

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function Section({ logo, title, note, children }: { logo: string; title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[20px] border border-line bg-white p-5">
      <div className="flex items-center gap-2.5">
        <img src={appLogo(logo)} alt="" className="h-5 w-5 object-contain" />
        <h2 className="text-[17px] font-semibold">{title}</h2>
        {note && <span className="ml-auto text-12 text-muted">{note}</span>}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Bars({ values, labels, tone = "#447D5D", h = 72 }: { values: number[]; labels: string[]; tone?: string; h?: number }) {
  const max = Math.max(1, ...values);
  return (
    <div>
      <div className="flex items-end gap-[3px]" style={{ height: h }}>
        {values.map((v, i) => <span key={i} title={`${labels[i]}: ${v}`} className="flex-1 rounded-[3px]" style={{ height: Math.max(2, (v / max) * h), background: v ? tone : "#E6E4DE" }} />)}
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[10.5px] text-faint"><span>{labels[0] && day(labels[0])}</span><span>{labels.at(-1) && day(labels.at(-1)!)}</span></div>
    </div>
  );
}

function Fail({ text }: { text: string }) {
  return <div className="flex items-center gap-2 text-13 text-[#8A5A36]"><Warning size={14} /> {text}</div>;
}

export default function Results() {
  const L = useLive();
  const host = L.me?.site ?? "";
  const [res, setRes] = useState<Res | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [url, setUrl] = useState(`https://${host}`);
  const [post, setPost] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const load = () => api<Res>("/api/results").then(setRes).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => { if (host) setUrl((x) => (x === "https://" ? `https://${host}` : x)); }, [host]);
  const act = async (what: string, f: () => Promise<unknown>) => { setBusy(what); setErr(null); try { await f(); await load(); } catch (e) { setErr((e as Error).message); } finally { setBusy(null); } };
  const copy = (s: string) => { navigator.clipboard.writeText(s).then(() => { setCopied(s); setTimeout(() => setCopied(null), 1500); }).catch(() => {}); };

  const clicks = res?.links.reduce((a, l) => a + l.series.reduce((b, d) => b + d.clicks, 0), 0) ?? 0;
  const rows = res?.product.rows ?? [];
  const visits = rows.reduce((a, r) => a + Number(r.visits || 0), 0);
  const signups = rows.reduce((a, r) => a + Number(r.signups || 0), 0);
  const headline = !res ? "Reading your apps" : signups ? `${signups} ${signups === 1 ? "person" : "people"} signed up from your videos` : clicks ? `${clicks} clicks on your link in 30 days` : res.posts.length ? `${k(res.posts[0].views)} views on your video` : "Nothing posted yet";

  return (
    <div className="min-h-screen bg-ground pb-14">
      <Header sec="results" />
      <main className="mx-auto max-w-[1240px] px-8 pt-5">
        
        <div className="mt-4 flex items-end justify-between">
          <div>
            <div className="text-13 text-muted">Last 30 days · from your own apps</div>
            <h1 className="mt-1 text-[30px] font-semibold leading-9 tracking-[-0.025em]">{headline}</h1>
          </div>
          <Link to={"/make"} className="flex items-center gap-1.5 rounded-[11px] bg-green px-4 py-2.5 text-[14px] font-medium text-white">Make a video <ArrowRight size={13} weight="bold" /></Link>
        </div>
        {err && <div className="mt-4"><Fail text={err} /></div>}
        {!res && !err && <div className="mt-8 flex items-center gap-2 text-[14px] text-muted"><CircleNotch size={15} className="animate-spin" /> Asking Dub and PostHog</div>}

        {res && (
          <div className="mt-6 grid grid-cols-2 gap-5">
            <Section logo="dub" title="Clicks on your link" note={res.can.dub && res.links.length ? `${clicks} clicks` : undefined}>
              {!res.can.dub ? <ConnectCard title="Connect Dub" sub="Petri makes a short link for each video and counts its clicks on your Dub account." only={["dub"]} /> : (
                <>
                  <div className="flex gap-2">
                    <input value={url} onChange={(e) => setUrl(e.target.value)} className="h-10 min-w-0 flex-1 rounded-[10px] border border-line px-3 text-13 outline-none focus:border-ink" />
                    <button type="button" onClick={() => act("link", () => api("/api/results/link", { body: { url } }))} disabled={!!busy} className="flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-4 text-13 font-medium text-white disabled:opacity-60">{busy === "link" ? <CircleNotch size={13} className="animate-spin" /> : <LinkSimple size={13} />} Make a link</button>
                  </div>
                  <div className="mt-1.5 text-12 text-muted">Tagged so PostHog can tell these visits came from your videos.</div>
                  {res.links.length === 0 ? <div className="mt-4 text-13 text-muted">No links yet. Make one and put it in your video’s caption or bio.</div> : (
                    <div className="mt-4 flex flex-col gap-4">
                      {res.links.map((l) => (
                        <div key={l.id} className="border-t border-line pt-3">
                          <div className="flex items-center gap-2 text-13">
                            <span className="font-medium">{l.short}</span>
                            <button type="button" onClick={() => copy(l.short)} className="text-muted">{copied === l.short ? <Check size={13} className="text-green" /> : <Copy size={13} />}</button>
                            <span className="tnum ml-auto text-muted">{l.series.reduce((a, d) => a + d.clicks, 0)} clicks</span>
                          </div>
                          {l.ok ? (l.series.length ? <div className="mt-2"><Bars values={l.series.map((d) => d.clicks)} labels={l.series.map((d) => d.day)} h={44} /></div> : null) : <div className="mt-2"><Fail text={l.error ?? "Dub didn’t answer."} /></div>}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </Section>

            <Section logo="posthog" title="Visits and sign-ups" note={res.product.ok && res.product.project ? res.product.project : undefined}>
              {!res.can.posthog ? <ConnectCard title="Connect PostHog" sub="Petri counts visits and sign-ups that came from your video links, in your own PostHog." only={["posthog"]} /> : !res.product.ok ? <Fail text={res.product.error ?? "PostHog didn’t answer."} /> : rows.length === 0 ? (
                <div className="text-13 text-muted">No visits from your video links yet. They show here the day someone opens one.</div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {[[visits, "visits"], [signups, "sign-ups"]].map(([a, b]) => <div key={b as string}><div className="tnum text-[26px] font-semibold leading-8 tracking-[-0.02em]">{k(a as number)}</div><div className="text-13 text-muted">{b}</div></div>)}
                  </div>
                  <div className="mt-4"><Bars values={rows.map((r) => Number(r.visits))} labels={rows.map((r) => r.day)} /></div>
                </>
              )}
            </Section>

            <Section logo="apify" title="Your posted video" note={res.posts[0] ? `Read ${day(res.posts[0].snaps.at(-1)!.at)}` : undefined}>
              {!res.can.apify ? <ConnectCard title="Connect Apify" sub="Petri reads your posted video’s views, likes and comments from Instagram." only={["apify"]} /> : (
                <>
                  <div className="flex gap-2">
                    <input value={post} onChange={(e) => setPost(e.target.value)} placeholder="Link to your reel on Instagram" className="h-10 min-w-0 flex-1 rounded-[10px] border border-line px-3 text-13 outline-none focus:border-ink" />
                    <button type="button" onClick={() => act("post", () => api("/api/results/post", { body: { url: post } }))} disabled={!!busy || !post} className="flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-4 text-13 font-medium text-white disabled:opacity-50">{busy === "post" && <CircleNotch size={13} className="animate-spin" />} Read it</button>
                  </div>
                  {res.posts.length === 0 ? <div className="mt-4 text-13 text-muted">Paste your reel’s link after you post it. Read it again any day to see it grow.</div> : (
                    <div className="mt-4 flex flex-col gap-3">
                      {res.posts.map((p) => (
                        <div key={p.url} className="flex gap-3 border-t border-line pt-3">
                          {p.poster && <img src={p.poster} alt="" className="h-[84px] w-[48px] shrink-0 rounded-[8px] object-cover" />}
                          <div className="min-w-0 flex-1">
                            <div className="line-clamp-1 text-13 font-medium">{p.caption || p.url}</div>
                            <div className="tnum mt-1 text-13 text-muted">{`${k(p.views)} views · ${k(p.likes)} likes · ${k(p.comments)} comments`}</div>
                            {p.snaps.length > 1 && <div className="mt-2"><Bars values={p.snaps.map((s) => s.views)} labels={p.snaps.map((s) => s.at)} h={32} tone="#0B0C0A" /></div>}
                          </div>
                          <button type="button" onClick={() => act("post", () => api("/api/results/post", { body: { url: p.url } }))} disabled={!!busy} className="self-start text-12 font-medium underline underline-offset-2">Read again</button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </Section>

            <Section logo="gmail" title="Creators you asked" note={res.outreach.length ? `${res.outreach.length} drafts` : undefined}>
              {res.outreach.length === 0 ? (
                <div className="text-13 text-muted">No drafts yet. <Link to={"/creators"} className="underline underline-offset-2">Ask a creator</Link> for a video in their style.</div>
              ) : (
                <div className="flex flex-col">
                  {res.outreach.map((o) => (
                    <div key={o.handle} className="flex items-center gap-3 border-t border-line py-2.5 text-13 first:border-t-0">
                      <EnvelopeSimple size={14} className="text-muted" />
                      <div className="min-w-0 flex-1"><div className="truncate font-medium">{o.handle.includes(":") ? o.handle.split(":").slice(1).join(":") : `@${o.handle}`}</div><div className="truncate text-12 text-muted">{o.subject}</div></div>
                      <span className="text-12 text-muted">{`Draft saved ${day(o.at)}`}</span>
                    </div>
                  ))}
                  <a href="https://mail.google.com/mail/u/0/#drafts" target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-1.5 text-13 font-medium"><AppLogo k="gmail" size={13} /> Open your drafts</a>
                </div>
              )}
            </Section>
          </div>
        )}
      </main>
    </div>
  );
}

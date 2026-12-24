import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowClockwise, Check, CircleNotch, Minus, Warning } from "@phosphor-icons/react";
import { api, appLogo, APPS, startSpace, type Job, type Step, u, useLive } from "./live";
import { Header, still } from "./ui";
import { AppChip, ContinueWithOne, Setup } from "./Connect";

export type Site = { host: string; url: string; pages: { status: string; screenshot?: string; title?: string; probe?: { h1?: { text: string } | null; sub?: { text: string } | null } }[]; learned: { audience?: string[]; voice?: string; keywords?: string[]; rivals?: string[]; offer?: string } | null };

/** The person's read site, from the server's cache. */
export function useSite(host: string | null | undefined) {
  const [site, setSite] = useState<Site | null>(null);
  useEffect(() => { if (host) api<Site>(`/api/site?host=${encodeURIComponent(host)}`).then(setSite).catch(() => setSite(null)); }, [host]);
  return site;
}

/** One button to One's consent screen, and what each app is for. */
export function ConnectCard({ title, sub, only }: { title: ReactNode; sub?: ReactNode; only?: string[] }) {
  const L = useLive();
  const have = new Set(L.me?.connections.map((c) => c.platform));
  const label = L.me?.signedIn ? (only ? `Add ${APPS.filter((a) => only.includes(a.platform)).map((a) => a.title).join(" or ")} on One` : "Add or change apps on One") : "Continue with One";
  if (!only) return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="text-[20px] font-semibold tracking-[-0.02em]">{title}</div>
        {sub && <div className="mt-1 text-[15px] leading-[23px] text-muted">{sub}</div>}
      </div>
      <Setup />
      <div><ContinueWithOne label={label} /></div>
    </div>
  );
  return (
    <div className="rounded-[14px] border border-line bg-white p-4" style={{ boxShadow: "0 1px 2px rgba(11,12,10,.04), 0 16px 32px -24px rgba(11,12,10,.3)" }}>
      <div className="text-[15px] font-semibold tracking-[-0.01em]">{title}</div>
      {sub && <div className="mt-0.5 text-13 leading-[19px] text-muted">{sub}</div>}
      <div className="mt-3 flex flex-wrap gap-2">{only.map((p) => <AppChip key={p} platform={p} have={have.has(p)} quiet={false} />)}</div>
      <div className="mt-4"><ContinueWithOne size="md" label={label} /></div>
    </div>
  );
}

const ICON: Record<Step["status"], ReactNode> = {
  waiting: <span className="h-2 w-2 rounded-full bg-line" />,
  running: <CircleNotch size={15} className="animate-spin text-ink" />,
  done: <Check size={14} weight="bold" className="text-green" />,
  failed: <Warning size={14} weight="bold" className="text-[#B07A52]" />,
  skipped: <Minus size={14} weight="bold" className="text-faint" />,
};

/** A job's steps as they happen, with the real counts the server reports. */
export function Steps({ job }: { job: Job }) {
  return (
    <div className="flex flex-col">
      {job.steps.map((s) => (
        <div key={s.id} className="flex gap-3 border-t border-line py-2.5 first:border-t-0">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center">{ICON[s.status]}</span>
          <div className="min-w-0 flex-1">
            <div className={`text-[14px] leading-5 ${s.status === "waiting" || s.status === "skipped" ? "text-muted" : "font-medium text-ink"}`}>{s.label}</div>
            {s.detail && <div className="mt-0.5 break-words text-12 leading-[17px] text-muted">{s.detail}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Where the person's space stands, and the one thing to do next. */
export function SpaceStatus() {
  const L = useLive();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const go = () => { setBusy(true); setErr(null); startSpace().catch((e) => setErr(e.message)).finally(() => setBusy(false)); };
  if (!L.me) return <div className="flex items-center gap-2 text-[14px] text-muted"><CircleNotch size={15} className="animate-spin" /> Checking your sign-in</div>;
  if (!L.me.site) return (
    <div className="max-w-[560px]">
      <h2 className="text-[28px] font-semibold leading-[34px] tracking-[-0.02em]">Start with your site</h2>
      <p className="mt-2 text-[15px] leading-[23px] text-muted">Petri reads your site first, so it knows what you sell. Then it looks for the videos working in your space.</p>
      <Link to={u("/")} className="mt-5 inline-flex h-11 items-center rounded-[11px] bg-green px-5 text-[14px] font-medium text-white">Read your site</Link>
    </div>
  );
  if (!L.me.signedIn) return (
    <div className="max-w-[640px]">
      {L.me.ended && <div className="mb-4 rounded-[12px] border border-line bg-white p-3 text-13 text-muted">{L.me.ended}</div>}
      <ConnectCard title="Connect your apps to find the videos" sub={`Petri searches Instagram, TikTok, YouTube and X for videos about what ${L.me.site} sells, on your own accounts.`} />
    </div>
  );
  const job = L.space.job;
  if (L.space.status === "running" && job) {
    return (
      <div className="max-w-[640px]">
        <div className="flex items-center gap-2 text-[15px] font-medium"><CircleNotch size={16} className="animate-spin" /> Looking for the videos working in your space</div>
        <div className="mt-1 text-13 text-muted">On your own apps. This takes a few minutes; you can leave this page open or come back.</div>
        <div className="mt-4 rounded-[16px] border border-line bg-white px-4 py-1.5"><Steps job={job} /></div>
      </div>
    );
  }
  const have = new Set(L.me.connections.map((c) => c.platform));
  const finders = APPS.filter((a) => a.step === "Find");
  const canFind = finders.some((a) => have.has(a.platform));
  return (
    <div className="max-w-[640px]">
      {L.space.status === "failed" && (
        <div className="mb-4 rounded-[14px] border border-line bg-white p-4">
          <div className="flex items-center gap-2 text-[14px] font-medium"><Warning size={15} className="text-[#B07A52]" /> The last search stopped</div>
          <div className="mt-1 text-13 text-muted">{job?.error ?? "Petri's server did not answer."}</div>
          {job && <div className="mt-3"><Steps job={job} /></div>}
        </div>
      )}
      <h2 className="text-[28px] font-semibold leading-[34px] tracking-[-0.02em]">Find the videos working in your space</h2>
      <p className="mt-2 text-[15px] leading-[23px] text-muted">Petri turns what it learned on {L.me.site} into searches, reads each creator's recent posts, and keeps the videos that got at least 5× their creator's usual views in the last 90 days.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {finders.map((a) => (
          <span key={a.platform} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-13 ${have.has(a.platform) ? "border-line bg-white text-ink" : "border-dashed border-line text-faint"}`}>
            <img src={appLogo(a.platform)} alt="" className={`h-3.5 w-3.5 object-contain ${have.has(a.platform) ? "" : "opacity-40"}`} /> {a.title} {have.has(a.platform) ? <Check size={11} weight="bold" className="text-green" /> : "not connected"}
          </span>
        ))}
      </div>
      {canFind ? (
        <button type="button" onClick={go} disabled={busy} className="mt-5 inline-flex h-11 items-center gap-2 rounded-[11px] bg-green px-5 text-[14px] font-medium text-white disabled:opacity-60">
          {busy ? <CircleNotch size={15} className="animate-spin" /> : L.space.status === "failed" ? <ArrowClockwise size={15} /> : null} {L.space.status === "failed" ? "Search again" : "Find the videos"}
        </button>
      ) : (
        <div className="mt-5"><ConnectCard title="Connect an app that can search videos" sub="Apify searches Instagram and TikTok. YouTube and X search their own videos." only={["apify", "youtube-data", "x"]} /></div>
      )}
      {canFind && <div className="mt-2 text-12 text-muted">Runs on your accounts, so it uses a little of your Apify, YouTube and X allowance.</div>}
      {err && <div className="mt-2 text-13 text-[#B07A52]">{err}</div>}
    </div>
  );
}

/** App screens render only the person's own space. Until it is ready they say what is happening. */
export function SpaceGate({ sec, children }: { sec: string; children: () => ReactNode }) {
  const L = useLive();
  if (still() || (L.space.status === "ready" && L.space.data && (L.space.data.videos.length > 0 || sec === "results"))) return <>{children()}</>;
  return (
    <div className="min-h-screen bg-ground">
      <Header sec={sec} />
      <main className="mx-auto max-w-[1100px] px-10 py-12">
        {L.space.status === "ready" && L.space.data?.videos.length === 0 && <div className="mb-6 max-w-[640px] rounded-[14px] border border-line bg-white p-4 text-[14px]">{`The last search checked ${L.space.data.space.checked} videos and none passed ${L.space.data.space.over ?? 5}× its creator's usual. Try again later, or connect more apps to search.`}</div>}
        <SpaceStatus />
      </main>
    </div>
  );
}

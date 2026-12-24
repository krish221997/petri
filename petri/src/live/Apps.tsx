// What Petri did on the person's apps: which action it picked for each job (found at run time on
// their grant, never hard-coded), and every call it made, newest first.
import { useEffect, useState } from "react";
import { ArrowsClockwise, CircleNotch, SignOut } from "@phosphor-icons/react";
import { api, appLogo, APPS, authorizeUrl, loadMe, useLive } from "../screens/v8/live";
import { Header } from "./shell";
import { ConnectCard } from "../screens/v8/Status";
import { backFromOne } from "../screens/v8/Connect";

type Chosen = { need: string; platform: string; actionId: string; title: string; method: string; path: string; how: string; at: string };
type Call = { at: string; need: string; platform: string; action: string | null; method: string | null; status: number; ok: boolean; ms: number; error?: string | null };
type Activity = { chosen: Chosen[]; calls: Call[]; needs: { id: string; platform: string; why: string; say: string }[] };

const time = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });

export default function ActivityScreen() {
  const L = useLive();
  const [a, setA] = useState<Activity | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => api<Activity>("/api/activity").then(setA).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, []);
  const disconnect = async () => { setBusy(true); try { await api("/api/one/disconnect", { method: "POST" }); await loadMe(); } finally { setBusy(false); } };
  const byNeed = new Map((a?.chosen ?? []).map((c) => [c.need, c]));
  const have = new Map((L.me?.connections ?? []).map((c) => [c.platform, c]));
  const oops = backFromOne();
  // Site reads fall back to Petri's own Firecrawl key while the person's Firecrawl isn't in their grant.
  const onKey = (platform: string) => platform === "firecrawl" && !have.get(platform) && L.me?.read === "key";

  return (
    <div className="min-h-screen bg-ground pb-14">
      <Header sec="apps" />
      <main className="mx-auto max-w-[1240px] px-8 pt-5">
        
        <div className="mt-4 flex items-end justify-between">
          <div>
            <h1 className="text-[30px] font-semibold leading-9 tracking-[-0.025em]">What Petri does on your apps</h1>
            <p className="mt-1 text-[15px] text-muted">Each job uses an action Petri found on what you allowed in One. Every call is listed below.</p>
          </div>
          {L.me?.signedIn && (
            <div className="flex items-center gap-2">
              <a href={authorizeUrl()} className="flex h-10 items-center gap-1.5 rounded-[10px] border border-line bg-white px-3.5 text-13 font-medium"><ArrowsClockwise size={13} /> Change apps</a>
              <button type="button" onClick={disconnect} disabled={busy} className="flex h-10 items-center gap-1.5 rounded-[10px] border border-line bg-white px-3.5 text-13 font-medium">{busy ? <CircleNotch size={13} className="animate-spin" /> : <SignOut size={13} />} Disconnect</button>
            </div>
          )}
        </div>

        {oops && L.me?.signedIn && (
          <div className="mt-5 flex items-start gap-3 rounded-[12px] border border-[#E7D3B8] bg-[#FBF4EA] px-4 py-3 text-13">
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#B07A52]" />
            <span><span className="font-medium">{oops}</span> Petri still has the {L.me.connections.length} apps you allowed before.</span>
          </div>
        )}

        {!L.me?.signedIn ? (
          <div className="mt-6 max-w-[640px]"><ConnectCard title="Connect with One" sub="Then this page lists each app you allowed and every call Petri makes on it." /></div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 gap-4">
              {APPS.map((app) => {
                const c = have.get(app.platform);
                const key = onKey(app.platform);
                const needs = (a?.needs ?? []).filter((n) => n.platform === app.platform);
                return (
                  <div key={app.platform} className={`rounded-[14px] border bg-white p-4 ${c || key ? "border-line" : "border-dashed border-line"}`}>
                    <div className="flex items-center gap-2.5">
                      <img src={appLogo(app.platform)} alt="" className={`h-5 w-5 object-contain ${c || key ? "" : "opacity-40"}`} />
                      <span className="text-[15px] font-semibold">{app.title}</span>
                      <span className="truncate text-13 text-muted">{c ? [c.account, c.access].filter(Boolean).join(" · ") : key ? "Not in your One grant. Reading on Petri’s key for now" : "Not connected"}</span>
                      {key && <a href={authorizeUrl()} className="ml-auto shrink-0 text-13 font-medium underline decoration-line underline-offset-4">Add on One</a>}
                    </div>
                    <div className="mt-3 flex flex-col gap-1.5">
                      {needs.map((n) => {
                        const ch = byNeed.get(n.id);
                        const ok = L.me?.needs[n.id] || key;
                        return (
                          <div key={n.id} className="flex items-baseline gap-2 text-13">
                            <span className={`h-1.5 w-1.5 shrink-0 translate-y-[-2px] rounded-full ${ok ? "bg-green" : "bg-line"}`} />
                            <span className="w-[150px] shrink-0 text-muted">{n.why}</span>
                            <span className="min-w-0 flex-1 truncate">{ch ? <><span className="font-medium">{ch.title}</span> <span className="text-faint">{`from ${ch.how}`}</span></> : <span className="text-faint">{key ? "Runs on Petri’s Firecrawl key" : c ? (ok ? "Found when first used" : "Not in what you allowed") : "Needs this app"}</span>}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <h2 className="mt-8 text-[17px] font-semibold">Every call</h2>
            {!a?.calls.length ? <div className="mt-3 text-13 text-muted">No calls yet.</div> : (
              <div className="mt-3 overflow-hidden rounded-[14px] border border-line bg-white">
                {a.calls.map((c, i) => (
                  <div key={i} className="flex items-center gap-3 border-t border-line px-4 py-2 text-13 first:border-t-0">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${c.ok ? "bg-green" : "bg-[#B07A52]"}`} />
                    <img src={appLogo(c.platform)} alt="" className="h-4 w-4 object-contain" />
                    <span className="w-[260px] shrink-0 truncate font-medium">{c.action ?? a.needs.find((n) => n.id === c.need)?.why ?? c.need}</span>
                    <span className="min-w-0 flex-1 truncate text-muted">{c.ok ? `Answered ${c.status}` : c.error ?? `Answered ${c.status}`}</span>
                    <span className="tnum w-[64px] shrink-0 text-right font-mono text-12 text-muted">{c.ms < 1000 ? `${c.ms}ms` : `${(c.ms / 1000).toFixed(1)}s`}</span>
                    <span className="tnum w-[150px] shrink-0 text-right text-12 text-faint">{time(c.at)}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

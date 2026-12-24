// Your apps: what Petri does on each app the person allowed in One. For every job it shows the action Petri
// found on their grant (never hard-coded), and below, every call it made, newest first. Same data as before
// (/api/me + /api/activity), drawn in the v12 language.
import { useEffect, useState } from "react";
import { ArrowsClockwise, SignOut } from "@phosphor-icons/react";
import { Btn, D, Frame, Header, Label, MFrame, logo, useD, useNarrow } from "./kit";
import { api, authorizeUrl, loadMe, useLive } from "./live";

type Chosen = { need: string; platform: string; actionId: string; title: string; how: string; at: string };
type Call = { at: string; need: string; platform: string; action: string | null; status: number; ok: boolean; ms: number; error?: string | null };
type Need = { id: string; platform: string; why: string; say: string };
type Activity = { chosen: Chosen[]; calls: Call[]; needs: Need[] };

/** The apps Petri can use, in the order of the flow. */
const APPS: { platform: string; title: string; role: string }[] = [
  { platform: "firecrawl", title: "Firecrawl", role: "Reads your site" },
  { platform: "apify", title: "Apify", role: "Finds Instagram and TikTok videos" },
  { platform: "youtube-data", title: "YouTube", role: "Finds YouTube Shorts" },
  { platform: "x", title: "X", role: "Finds videos on X" },
  { platform: "hunter", title: "Hunter", role: "Finds creators' work emails" },
  { platform: "gmail", title: "Gmail", role: "Saves drafts, never sends" },
  { platform: "elevenlabs", title: "ElevenLabs", role: "Hears videos, reads your script" },
  { platform: "fal-ai", title: "fal", role: "Animates the shots you approve" },
  { platform: "higgsfield-ai", title: "Higgsfield", role: "Makes clips" },
  { platform: "dub", title: "Dub", role: "Counts clicks on your link" },
  { platform: "posthog", title: "PostHog", role: "Counts visits and sign-ups" },
];
const logoKey = (p: string) => (p === "youtube-data" ? "youtube" : p === "higgsfield-ai" ? "higgsfield" : p === "fal-ai" ? "fal" : p);
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const took = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

function Mark({ p, s = 18, dim }: { p: string; s?: number; dim?: boolean }) {
  const src = logo(logoKey(p));
  return (
    <span style={{ width: s + 14, height: s + 14, borderRadius: 9, border: "1px solid #E6E4DE", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, opacity: dim ? 0.45 : 1 }}>
      {src ? <img src={src} alt="" style={{ width: s, height: s, objectFit: "contain" }} /> : <span className="mono" style={{ fontSize: 11 }}>{p[0].toUpperCase()}</span>}
    </span>
  );
}

function useApps() {
  useLive(); useD();
  const [a, setA] = useState<Activity | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let on = true;
    const load = () => api<Activity>("/api/activity").then((x) => on && setA(x)).catch(() => {});
    load(); const t = setInterval(load, 5000);
    return () => { on = false; clearInterval(t); };
  }, []);
  const me = D.me as any;
  const have = new Map<string, any>((me?.connections ?? []).map((c: any) => [c.platform, c]));
  const byNeed = new Map((a?.chosen ?? []).map((c) => [c.need, c]));
  const disconnect = async () => { setBusy(true); try { await api("/api/one/disconnect", { body: {} }); await loadMe(); } finally { setBusy(false); } };
  // apps Petri knows plus any other app the grant holds, connected first
  const known = new Set(APPS.map((x) => x.platform));
  const extra = [...have.keys()].filter((p) => !known.has(p)).map((p) => ({ platform: p, title: have.get(p)?.title ?? p, role: "Allowed in One" }));
  const list = [...APPS, ...extra].sort((x, y) => Number(have.has(y.platform)) - Number(have.has(x.platform)));
  return { a, me, have, byNeed, list, busy, disconnect, signedIn: !!me?.signedIn };
}

function AppCard({ app, S }: { app: { platform: string; title: string; role: string }; S: ReturnType<typeof useApps> }) {
  const c = S.have.get(app.platform);
  const needs = (S.a?.needs ?? []).filter((n) => n.platform === app.platform);
  return (
    <div className="card" style={{ padding: 18, borderRadius: 16, borderStyle: c ? "solid" : "dashed", boxShadow: "none" }}>
      <div className="flex items-center gap-3">
        <Mark p={app.platform} dim={!c} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2"><span style={{ fontSize: 15, fontWeight: 600 }}>{app.title}</span><span className="t-small muted clamp1">{app.role}</span></div>
          <div className="t-small clamp1" style={{ color: c ? "#447D5D" : "#7C7A72", marginTop: 1 }}>{c ? [c.account, c.access].filter(Boolean).join(" · ") || "Connected" : "Not connected"}</div>
        </div>
      </div>
      {needs.length > 0 && (
        <div className="flex flex-col" style={{ gap: 7, marginTop: 14, paddingTop: 12, borderTop: "1px solid #F0EFEA" }}>
          {needs.map((n) => {
            const ch = S.byNeed.get(n.id);
            const ok = !!S.me?.needs?.[n.id];
            return (
              <div key={n.id} className="flex items-baseline gap-2.5" style={{ fontSize: 13, lineHeight: "18px" }}>
                <span style={{ width: 6, height: 6, borderRadius: 99, background: ok ? "#447D5D" : "#D6D3CA", flexShrink: 0, transform: "translateY(-1px)" }} />
                <span className="muted" style={{ width: 168, flexShrink: 0 }}>{n.why}</span>
                <span className="min-w-0 flex-1 clamp1">{ch ? <><span style={{ fontWeight: 500 }}>{ch.title}</span></> : <span className="faint">{c ? (ok ? "Found when first used" : "Not in what you allowed") : "Needs this app"}</span>}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Calls({ S, phone }: { S: ReturnType<typeof useApps>; phone?: boolean }) {
  const calls = S.a?.calls ?? [];
  const name = (c: Call) => c.action ?? S.a?.needs.find((n) => n.id === c.need)?.why ?? c.need;
  if (!calls.length) return <div className="t-small muted" style={{ marginTop: 10 }}>No calls yet. They show here as Petri works.</div>;
  return (
    <div className="card" style={{ marginTop: 12, padding: 0, overflow: "hidden", boxShadow: "none" }}>
      {calls.slice(0, 200).map((c, i) => (
        <div key={i} className="flex items-center gap-3" style={{ padding: phone ? "10px 14px" : "9px 16px", borderTop: i ? "1px solid #F0EFEA" : "none", fontSize: 13 }}>
          <span style={{ width: 7, height: 7, borderRadius: 99, background: c.ok ? "#447D5D" : "#B07A52", flexShrink: 0 }} />
          {logo(logoKey(c.platform)) ? <img src={logo(logoKey(c.platform))} alt="" style={{ width: 15, height: 15, objectFit: "contain", flexShrink: 0 }} /> : null}
          <div className="min-w-0 flex-1">
            <div className="clamp1" style={{ fontWeight: 500 }}>{name(c)}</div>
            {(phone || !c.ok) && <div className="t-small clamp1" style={{ color: c.ok ? "#7C7A72" : "#8A5A3B" }}>{c.ok ? `${took(c.ms)} · ${when(c.at)}` : c.error ?? `Answered ${c.status}`}</div>}
          </div>
          {!phone && <span className="mono faint" style={{ width: 64, textAlign: "right", fontSize: 12, flexShrink: 0 }}>{took(c.ms)}</span>}
          {!phone && <span className="faint" style={{ width: 120, textAlign: "right", fontSize: 12, flexShrink: 0 }}>{when(c.at)}</span>}
        </div>
      ))}
    </div>
  );
}

function SignedOut() {
  return (
    <div className="card" style={{ marginTop: 24, padding: 28, maxWidth: 620 }}>
      <div className="t-head">Connect your apps with One</div>
      <p className="t-small muted" style={{ marginTop: 6 }}>Then this page lists each app you allowed and every call Petri makes on it.</p>
      <div style={{ marginTop: 18 }}><Btn arrow onClick={() => location.assign(authorizeUrl("/activity"))}>Continue with One</Btn></div>
    </div>
  );
}

export function AppsPage() {
  const narrow = useNarrow();
  const S = useApps();
  const n = S.have.size;
  const acts = S.signedIn ? <><Btn kind="secondary" icon={<ArrowsClockwise size={14} />} onClick={() => location.assign(authorizeUrl("/activity"))}>Change apps</Btn><Btn kind="secondary" icon={<SignOut size={14} />} onClick={S.disconnect} style={S.busy ? { opacity: 0.6 } : undefined}>{S.busy ? "Disconnecting" : "Disconnect"}</Btn></> : null;
  if (narrow) return (
    <MFrame tabs>
      <div style={{ padding: "20px 16px 24px" }}>
        <Label style={{ color: "#447D5D" }}>Your apps</Label>
        <h1 className="t-title" style={{ marginTop: 8 }}>What Petri does on your apps</h1>
        <p className="t-small muted" style={{ marginTop: 6 }}>{S.signedIn ? `${n} app${n === 1 ? "" : "s"} allowed in One. Every call is listed below.` : "Each job runs on an app you allow in One."}</p>
        {S.signedIn && <div className="flex gap-2" style={{ marginTop: 14 }}>{acts}</div>}
        {!S.signedIn ? <SignedOut /> : <>
          <div className="flex flex-col" style={{ gap: 10, marginTop: 18 }}>{S.list.map((x) => <AppCard key={x.platform} app={x} S={S} />)}</div>
          <div style={{ marginTop: 24 }}><Label>Every call</Label><Calls S={S} phone /></div>
        </>}
      </div>
    </MFrame>
  );
  return (
    <Frame nav="none">
      <Header eyebrow="Your apps" title="What Petri does on your apps" lead={S.signedIn ? `${n} app${n === 1 ? "" : "s"} allowed in One. Each job uses an action Petri found there, and every call is listed below.` : "Each job runs on an app you allow in One."} actions={acts} />
      {!S.signedIn ? <SignedOut /> : <>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(420px, 1fr))", gap: 14, marginTop: 24 }}>{S.list.map((x) => <AppCard key={x.platform} app={x} S={S} />)}</div>
        <div style={{ marginTop: 32 }}><div className="flex items-baseline justify-between"><Label>Every call</Label><span className="t-tiny faint">newest first</span></div><Calls S={S} /></div>
      </>}
    </Frame>
  );
}

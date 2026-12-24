import { ArrowRight, Plus, Star, X as XIcon, PencilSimple, ArrowSquareOut, Pause } from "@phosphor-icons/react";
import { Avatar, BREAKOUTS, Btn, C, Check, Dot, Label, Logo, Page, Steps, Toggle, cover, k, mult, n } from "./kit";

/* ───────────── Read your site (live) ───────────── */
const GROUPS: [string, number][] = [["Cards", 1369], ["Blog", 47], ["Rent", 40], ["Cancel guides", 34], ["Tools", 24], ["Save", 20], ["Prices", 13], ["Refunds", 13], ["Compare", 12]];
const CHOSEN: [string, "read" | "reading" | "next"][] = [
  ["/", "read"], ["/pricing", "read"], ["/about", "read"], ["/security", "read"], ["/cards", "read"], ["/daily-budget-app", "read"],
  ["/subscription-tracker-app", "read"], ["/budget-app-no-bank-login", "reading"], ["/compare", "next"], ["/tools", "next"],
];
const HOME: [string, string | null][] = [
  ["What you can spend today, in one number.", "Daily number"],
  ["$63 a day. Here’s the math.", null],
  ["Every card and its bill, in one stack.", "Card wallet"],
  ["One extra payment. See the day it ends.", "Payoff date"],
  ["What people wrote, word for word.", null],
  ["Tell Nummo about December. It plans every day.", "Month plan"],
  ["Nine days to payday. $1,572 is spoken for.", "Payday view"],
];
const FOUND: [string, string][] = [
  ["Daily number", "/"], ["Card wallet", "/cards"], ["Payoff date", "/"], ["Month plan", "/"], ["Subscription tracker", "/subscription-tracker-app"],
  ["Money found", "/subscription-tracker-app"], ["“Can I afford it?”", "/pricing"], ["Shared spaces", "/pricing"], ["Bank-grade encryption", "/security"],
];

export function Read() {
  return (
    <Page>
      <Steps at={0} />
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)_560px] gap-12 px-14 py-12">
        <div>
          <div className="flex items-center gap-3 text-[14px] text-muted"><img src="https://www.google.com/s2/favicons?domain=getnummo.com&sz=64" alt="" className="h-5 w-5 rounded-[5px]" /> getnummo.com</div>
          <h1 className="mt-3 text-[40px] font-semibold leading-[46px] tracking-[-0.035em]">Reading your site to learn what you sell.</h1>
          <p className="mt-3 max-w-[640px] text-[17px] leading-[26px] text-muted">Petri maps every page, picks the ones that describe the product, and reads each one in full. Next you check what it found.</p>

          <div className="mt-10 flex flex-col">
            <div className="grid grid-cols-[28px_minmax(0,1fr)] gap-4 border-t border-line py-5">
              <span className="mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[12px] text-white">✓</span>
              <div>
                <div className="flex items-baseline justify-between"><span className="text-[17px] font-semibold">Mapped 1,585 pages</span><span className="font-mono text-[12px] text-faint">1 credit</span></div>
                <div className="mt-3 flex h-2.5 overflow-hidden rounded-full">
                  {GROUPS.map(([g, v], i) => <span key={g} style={{ flex: v, background: i === 0 ? "#D6D3CA" : i % 2 ? "#57564F" : "#8F8B80" }} className="mr-[2px]" />)}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">{GROUPS.map(([g, v]) => <span key={g}><span className="tnum text-ink">{n(v)}</span> {g.toLowerCase()}</span>)}</div>
              </div>
            </div>
            <div className="grid grid-cols-[28px_minmax(0,1fr)] gap-4 border-t border-line py-5">
              <span className="mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[12px] text-white">✓</span>
              <div>
                <div className="text-[17px] font-semibold">Chose 24 pages that describe the product</div>
                <div className="mt-1 text-[14px] text-muted">Skipped 1,368 single-card pages and 45 blog posts. Kept one card page as a sample.</div>
              </div>
            </div>
            <div className="grid grid-cols-[28px_minmax(0,1fr)] gap-4 border-y border-line py-5">
              <span className="relative mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full border-[1.5px] border-ink"><span className="h-2 w-2 rounded-full bg-ink" /></span>
              <div>
                <div className="flex items-baseline justify-between"><span className="text-[17px] font-semibold">Reading 8 of 24</span><span className="font-mono text-[12px] text-faint">9 credits so far</span></div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ground2"><div className="h-full rounded-full bg-ink" style={{ width: "33%" }} /></div>
                <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2">
                  {CHOSEN.map(([p, s]) => (
                    <div key={p} className={`flex items-center gap-2.5 font-mono text-[13px] ${s === "next" ? "text-faint" : "text-ink"}`}>
                      <span className="w-4 text-center">{s === "read" ? "✓" : s === "reading" ? "●" : "·"}</span>{p}
                    </div>
                  ))}
                </div>
                <div className="mt-2 pl-[26px] font-mono text-[13px] text-faint">and 14 more</div>
              </div>
            </div>
          </div>
          <div className="mt-6 flex items-center gap-3 text-[13px] text-muted"><Logo id="firecrawl" size={14} /> Firecrawl · on Petri’s key until you add yours on One</div>
        </div>

        <div className="flex flex-col gap-5">
          <div className="overflow-hidden rounded-surface border border-line bg-card" style={{ boxShadow: "0 1px 2px rgba(11,12,10,.05), 0 16px 40px -18px rgba(11,12,10,.2)" }}>
            <div className="flex items-center gap-2 border-b border-line bg-ground px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-strong" /><span className="h-2.5 w-2.5 rounded-full bg-strong" /><span className="h-2.5 w-2.5 rounded-full bg-strong" />
              <span className="ml-3 flex-1 rounded-[6px] bg-white px-3 py-1 font-mono text-[12px] text-muted">getnummo.com/</span>
              <span className="text-[12px] text-faint">read</span>
            </div>
            <div className="flex flex-col gap-1 px-6 py-5">
              {HOME.map(([h, f], i) => (
                <div key={h} className={`flex items-center justify-between gap-4 rounded-[8px] px-3 py-2 ${f ? "bg-agar" : ""}`}>
                  <span className={`${i === 0 ? "text-[19px] font-semibold tracking-[-0.02em]" : "text-[14px]"} ${f ? "text-ink" : "text-faint"}`}>{h}</span>
                  {f && <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.04em] text-greenink">{f}</span>}
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between"><Label>Features found so far</Label><span className="tnum text-[13px] text-muted">9</span></div>
            <div className="mt-3 flex flex-col">
              {FOUND.map(([f, p]) => (
                <div key={f} className="flex items-center justify-between border-b border-line py-2 text-[14px]"><span className="font-medium">{f}</span><span className="font-mono text-[12px] text-faint">{p}</span></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}

/* ───────────── Your brief (review and edit) ───────────── */
const FEATURES: [string, string, string[], boolean, boolean][] = [
  ["Daily number", "What you can spend today, in one number. Rent, bills and savings come off first.", ["/", "/daily-budget-app"], true, true],
  ["Bills from email", "Reads Gmail or Outlook, money emails only, read-only.", ["/budget-app-no-bank-login", "/security"], true, true],
  ["Bank texts", "Reads bank SMS through iPhone Shortcuts. Free for 30 days, then Pro.", ["/budget-app-no-bank-login"], true, false],
  ["Subscription tracker", "Charge days, free trials ending, price rises.", ["/subscription-tracker-app"], true, true],
  ["Card wallet", "Every card and its bill by due date. Stores only the first 6 and last 4 digits.", ["/cards", "/"], true, false],
  ["Better card picks", "Pro. 1,197 cards across 10 countries.", ["/pricing", "/cards"], true, false],
  ["Money found", "Late refunds, double charges, fees and price rises.", ["/subscription-tracker-app"], true, false],
  ["“Can I afford it?”", "Ask before you buy. 1 a day free, 10 on Pro.", ["/", "/pricing"], true, false],
  ["Savings goals", "Unlimited goals on Pro.", ["/daily-budget-app"], true, false],
  ["Shared spaces", "Couples, families and flatmates. Pro.", ["/pricing"], true, false],
  ["Free tools", "20 money calculators.", ["/tools"], false, false],
  ["Bank-grade encryption", "AES-256-GCM.", ["/security"], false, false],
];
const PHRASES: [string, string[]][] = [
  ["Daily number", ["daily budget app", "how much can I spend today", "budget my paycheck with me"]],
  ["Subscription tracker", ["subscription tracker app", "cancel subscriptions iphone", "free trial reminder"]],
  ["Bills from email", ["bill tracker app", "budget app without bank login"]],
  ["Card wallet", ["credit card due dates", "pay off credit card fast"]],
  ["Shared spaces", ["budget as a couple", "splitting bills with roommates"]],
  ["India", ["monthly budget on salary", "expense tracker app india"]],
];
const TAGS = ["budgettok", "paycheckbudget", "budgetwithme", "moneytok", "savingmoney", "subscriptions", "debtfree", "frugalliving", "personalfinance", "budgetingtips"];
const RIVALS = ["YNAB", "Monarch", "Rocket Money", "Copilot Money", "Money Manager", "Fold", "Walnut", "INDmoney", "Bobby", "SubSweeper"];

const Chip = ({ children, x = true, dim = false }: { children: React.ReactNode; x?: boolean; dim?: boolean }) => (
  <span className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] ${dim ? "border-line text-muted" : "border-strong bg-white text-ink"}`}>{children}{x && <XIcon size={11} className="text-faint" />}</span>
);
const AddChip = ({ children }: { children: React.ReactNode }) => <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-dashed border-strong px-3 text-[13px] text-muted"><Plus size={12} />{children}</span>;

function Section({ title, hint, children, n: count }: { title: string; hint?: string; children: React.ReactNode; n?: number }) {
  return (
    <section className="border-t border-line py-7">
      <div className="mb-4 flex items-baseline gap-3"><h2 className="text-[20px] font-semibold tracking-[-0.02em]">{title}</h2>{count !== undefined && <span className="tnum text-[14px] text-faint">{count}</span>}{hint && <span className="ml-auto text-[13px] text-muted">{hint}</span>}</div>
      {children}
    </section>
  );
}

export function Brief() {
  return (
    <Page>
      <Steps at={1} />
      <div className="grid grid-cols-[minmax(0,1fr)_420px] gap-14 px-14 pb-16 pt-12">
        <div>
          <h1 className="text-[44px] font-semibold leading-[50px] tracking-[-0.035em]">Here’s what Petri understood.<br /><span className="text-muted">Fix anything that’s off.</span></h1>
          <p className="mb-8 mt-3 text-[16px] text-muted">Read from 24 pages of getnummo.com. Every line shows the page it came from.</p>

          <Section title="What you sell">
            <div className="relative rounded-card border border-strong bg-white px-5 py-4 text-[18px] leading-[28px]">
              Nummo is an iPhone budget app that tells you what you can spend today, in one number. It finds your bills in your email, so you never link a bank.
              <PencilSimple size={16} className="absolute right-4 top-4 text-faint" />
            </div>
            <div className="mt-2 font-mono text-[12px] text-faint">from / and /about</div>
          </Section>

          <Section title="Features" n={12} hint="Ticked features become search words. Starred ones lead.">
            <div className="grid grid-cols-2 gap-3">
              {FEATURES.map(([name, line, src, on, lead]) => (
                <div key={name} className={`flex gap-3 rounded-card border p-4 ${on ? "border-line bg-white" : "border-line bg-transparent"}`}>
                  <Check on={on} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><span className={`text-[15px] font-semibold ${on ? "" : "text-muted"}`}>{name}</span>{lead && <Star size={13} weight="fill" className="text-ink" />}</div>
                    <div className="mt-1 text-[13px] leading-[19px] text-muted">{line}</div>
                    <div className="mt-2 flex flex-wrap gap-x-3 font-mono text-[11px] text-faint">{src.map((s) => <span key={s}>{s}</span>)}</div>
                  </div>
                </div>
              ))}
              <div className="col-span-2 flex h-12 items-center justify-center gap-2 rounded-card border border-dashed border-strong text-[14px] text-muted"><Plus size={14} /> Add a feature Petri missed</div>
            </div>
          </Section>

          <Section title="Who it’s for">
            <div className="flex flex-wrap gap-2">{["People paid weekly or biweekly", "Couples", "Families", "Flatmates", "People who won’t link a bank"].map((a) => <Chip key={a}>{a}</Chip>)}<AddChip>Add</AddChip></div>
          </Section>

          <Section title="Where you sell" hint="Sets the region and language of the search">
            <div className="grid grid-cols-3 gap-3">
              {[["United States", "$39.99 a year · $4.99 a month", true], ["India", "₹999 a year · ₹199 a month", true], ["Everywhere else", "Priced in local currency", false]].map(([a, b, on]) => (
                <div key={a as string} className={`flex gap-3 rounded-card border p-4 ${on ? "border-ink bg-white" : "border-line"}`}>
                  <Check on={on as boolean} /><div><div className="text-[15px] font-semibold">{a as string}</div><div className="mt-1 text-[13px] text-muted">{b as string}</div></div>
                </div>
              ))}
            </div>
            <div className="mt-2 font-mono text-[12px] text-faint">from /pricing</div>
          </Section>

          <Section title="Rivals" n={10} hint={undefined}>
            <div className="flex flex-wrap gap-2">{RIVALS.map((r) => <Chip key={r}>{r}</Chip>)}<AddChip>Add</AddChip></div>
            <div className="mt-4 flex items-center gap-3 text-[14px]"><Toggle on /> Also find videos that name them</div>
            <div className="mt-2 font-mono text-[12px] text-faint">from /compare, /subscription-tracker-app and /daily-budget-app</div>
          </Section>

          <Section title="Leave out">
            <div className="flex flex-wrap gap-2">{["Investing", "Crypto", "Apps that need a bank login"].map((r) => <Chip key={r}>{r}</Chip>)}<AddChip>Add</AddChip></div>
          </Section>
        </div>

        <div>
          <div className="rounded-surface border border-line bg-white p-6" style={{ boxShadow: "0 1px 2px rgba(11,12,10,.04), 0 18px 40px -22px rgba(11,12,10,.22)" }}>
            <div className="flex items-baseline justify-between"><Label>Petri will search for</Label><span className="text-[12px] text-muted">updates as you edit</span></div>
            <div className="mt-4 flex flex-col gap-4">
              {PHRASES.map(([f, ps]) => (
                <div key={f}>
                  <div className="text-[12px] font-medium text-faint">{f}</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">{ps.map((p) => <span key={p} className="rounded-[7px] bg-ground2 px-2 py-1 text-[13px]">“{p}”</span>)}</div>
                </div>
              ))}
              <div>
                <div className="text-[12px] font-medium text-faint">Hashtags</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">{TAGS.map((t) => <span key={t} className="rounded-[7px] bg-ground2 px-2 py-1 text-[13px]">#{t}</span>)}</div>
              </div>
              <div>
                <div className="text-[12px] font-medium text-faint">Rivals named in the video</div>
                <div className="mt-1.5 text-[13px] text-muted">{RIVALS.join(", ")}</div>
              </div>
            </div>
            <div className="mt-6 border-t border-line pt-5">
              <Btn size="lg" className="w-full">Looks right, set up the search <ArrowRight size={16} /></Btn>
              <div className="mt-3 text-center text-[13px] text-muted">Nothing runs yet. Next you pick apps, market and depth.</div>
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}

/* ───────────── Search setup ───────────── */
const APPS: [string, string, string, string, boolean, boolean][] = [
  ["youtube", "YouTube", "Shorts on every phrase", "Free · 20 of 100 daily searches", true, true],
  ["instagram", "Instagram", "Reels on every hashtag, through Apify", "About $4.00", true, true],
  ["tiktok", "TikTok", "Videos on every phrase, through Apify", "About $5.55", true, true],
  ["x", "X", "Posts with video on every phrase", "Out of credits. Top up on X to add it.", false, false],
];
const BANDS: [string, number][] = [["under 1K", 125], ["1K–10K", 41], ["10K–100K", 47], ["100K–1M", 30], ["1M+", 13]];

export function Setup() {
  return (
    <Page>
      <Steps at={2} />
      <div className="grid grid-cols-[minmax(0,1fr)_420px] gap-14 px-14 pb-16 pt-12">
        <div>
          <h1 className="text-[44px] font-semibold leading-[50px] tracking-[-0.035em]">Set up the search.</h1>
          <p className="mb-8 mt-3 max-w-[700px] text-[16px] leading-[25px] text-muted">These choices change what Petri fetches, so they come first. Follower range, engagement and contact are filters you can change for free afterwards.</p>

          <Section title="Apps to search">
            <div className="flex flex-col">
              {APPS.map(([id, name, what, cost, on, can]) => (
                <div key={id} className="grid grid-cols-[36px_150px_minmax(0,1fr)_260px_48px] items-center gap-3 border-b border-line py-3.5 last:border-0">
                  <Logo id={id} size={18} />
                  <span className={`text-[15px] font-semibold ${can ? "" : "text-muted"}`}>{name}</span>
                  <span className="text-[14px] text-muted">{what}</span>
                  <span className={`text-right text-[13px] ${can ? "tnum font-mono" : "text-amber"}`}>{cost}</span>
                  <span className="flex justify-end"><Toggle on={on} /></span>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Market and language" hint="From your brief">
            <div className="flex flex-wrap gap-2">
              {[["United States", true], ["India", true], ["United Kingdom", false], ["Canada", false], ["Australia", false], ["Anywhere", false]].map(([r, on]) => (
                <span key={r as string} className={`inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[14px] ${on ? "border-ink bg-ink text-white" : "border-strong bg-white"}`}>{on ? "✓ " : ""}{r as string}</span>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {[["English", true], ["Hindi", false], ["Tamil", false]].map(([r, on]) => (
                <span key={r as string} className={`inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[14px] ${on ? "border-ink bg-ink text-white" : "border-strong bg-white"}`}>{on ? "✓ " : ""}{r as string}</span>
              ))}
              <AddChip>Language</AddChip>
            </div>
            <p className="mt-4 text-[13px] leading-[20px] text-muted">YouTube and TikTok say where a creator is. Instagram usually doesn’t, so Petri judges by the captions and marks those creators “region unknown”.</p>
          </Section>

          <Section title="Posted in the last">
            <div className="inline-flex rounded-control border border-strong bg-white p-1">
              {["30 days", "90 days", "6 months"].map((t, i) => <span key={t} className={`rounded-[7px] px-4 py-1.5 text-[14px] ${i === 1 ? "bg-ink text-white" : "text-muted"}`}>{t}</span>)}
            </div>
          </Section>

          <Section title="Creators to hire" hint="Shapes the Creators list only">
            <div className="flex items-end gap-2">
              {BANDS.map(([b, v], i) => (
                <div key={b} className="flex flex-1 flex-col items-center gap-2">
                  <div className="w-full rounded-t-[6px]" style={{ height: 8 + v * 0.7, background: i === 1 || i === 2 ? "#0B0C0A" : "#E6E4DE" }} />
                  <span className="text-[12px] text-muted">{b}</span>
                </div>
              ))}
            </div>
            <div className="relative mt-4 h-1.5 rounded-full bg-ground2">
              <div className="absolute inset-y-0 rounded-full bg-ink" style={{ left: "20%", right: "40%" }} />
              <span className="absolute -top-[7px] h-5 w-5 rounded-full border-2 border-ink bg-white" style={{ left: "calc(20% - 10px)" }} />
              <span className="absolute -top-[7px] h-5 w-5 rounded-full border-2 border-ink bg-white" style={{ left: "calc(60% - 10px)" }} />
            </div>
            <div className="mt-4 flex items-center justify-between text-[14px]"><span><span className="font-semibold">1K to 100K followers</span> <span className="text-muted">· 88 of 256 channels in a test search</span></span><span className="text-muted">Breakouts of any size still show in What’s viral</span></div>
          </Section>

          <Section title="How deep">
            <div className="grid grid-cols-3 gap-3">
              {[["Quick", "300 videos", "40 creators", "about $3", "about 3 min", false], ["Standard", "1,000 videos", "140 creators", "about $9.55", "about 8 min", true], ["Deep", "2,000 videos", "280 creators", "about $19", "about 15 min", false]].map(([a, b, c, d, e, on]) => (
                <div key={a as string} className={`rounded-card border p-5 ${on ? "border-ink bg-white" : "border-line"}`} style={on ? { boxShadow: "0 0 0 1px #0B0C0A" } : undefined}>
                  <div className="flex items-center justify-between"><span className="text-[16px] font-semibold">{a as string}</span>{on && <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[11px] text-white">✓</span>}</div>
                  <div className="mt-3 text-[14px] leading-[22px]">{b as string}<br />{c as string}</div>
                  <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3 text-[13px]"><span className="tnum font-mono">{d as string}</span><span className="text-muted">{e as string}</span></div>
                </div>
              ))}
            </div>
          </Section>
        </div>

        <div>
          <div className="rounded-surface border border-line bg-white p-6" style={{ boxShadow: "0 1px 2px rgba(11,12,10,.04), 0 18px 40px -22px rgba(11,12,10,.22)" }}>
            <Label>This search</Label>
            <div className="mt-3 text-[26px] font-semibold leading-[32px] tracking-[-0.025em]">About 1,000 videos and 140 creators, in English, from the US and India.</div>
            <div className="mt-5 flex flex-col">
              {[["youtube", "YouTube", "$0"], ["instagram", "Instagram", "$4.00"], ["tiktok", "TikTok", "$5.55"]].map(([id, a, b]) => (
                <div key={id} className="flex items-center gap-3 border-b border-line py-2.5 text-[14px]"><Logo id={id} size={14} /><span>{a}</span><span className="tnum ml-auto font-mono text-[13px]">{b}</span></div>
              ))}
              <div className="flex items-center justify-between py-3 text-[15px] font-semibold"><span>Total, about</span><span className="tnum font-mono">$9.55</span></div>
            </div>
            <div className="rounded-control bg-ground px-4 py-3 text-[13px] leading-[20px] text-muted">Charged by Apify to your own account. Petri adds nothing.</div>
            <div className="mt-4 flex items-center justify-between rounded-control border border-strong px-4 py-3 text-[14px]"><span>Stop if it passes</span><span className="tnum font-mono font-medium">$15.00</span></div>
            <Btn size="lg" className="mt-5 w-full">Start search · about $9.55 <ArrowRight size={16} /></Btn>
            <div className="mt-3 text-center text-[13px] text-muted">You can stop it at any time and keep what it found.</div>
          </div>
        </div>
      </div>
    </Page>
  );
}

/* ───────────── Searching (loading) ───────────── */
const LANES: { id: string; name: string; state: string; pct: number; stat: string; cost: string; done?: boolean; off?: boolean }[] = [
  { id: "youtube", name: "YouTube", state: "Done", pct: 100, stat: "286 videos · 23 creators measured · 9 breakouts", cost: "$0", done: true },
  { id: "instagram", name: "Instagram", state: "Measuring creators, 27 of 40", pct: 72, stat: "300 videos · 2 of 3 Apify runs", cost: "$2.10 so far" },
  { id: "tiktok", name: "TikTok", state: "Finding videos, 230 of 300", pct: 38, stat: "1 of 3 Apify runs", cost: "$0.85 so far" },
  { id: "x", name: "X", state: "Skipped: out of credits", pct: 0, stat: "", cost: "", off: true },
];
const FUNNEL: [string, string, number][] = [["Videos found", "816", 1], ["On topic", "511", 0.63], ["Creators measured", "50 of 103", 0.49], ["Breakouts", "12", 0.12]];

export function Searching() {
  const firsts = ["alice abella", "Teo Fatherhood", "Caleb Hammer", "Crystal", "Ray Fong"].map(C);
  return (
    <Page>
      <Steps at={3} />
      <div className="px-14 pb-14 pt-12">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-[44px] font-semibold leading-[50px] tracking-[-0.035em]">Searching budgeting videos for Nummo.</h1>
            <p className="mt-3 text-[16px] text-muted">4 minutes in. About 4 to go. You can close this tab; the search keeps running on your computer.</p>
          </div>
          <Btn kind="secondary"><Pause size={14} weight="fill" /> Stop and keep results</Btn>
        </div>

        <div className="mt-10 grid grid-cols-4 gap-0 border-y border-ink">
          {FUNNEL.map(([a, b, w], i) => (
            <div key={a} className={`px-6 py-6 ${i ? "border-l border-line" : "pl-0"}`}>
              <Label>{a}</Label>
              <div className="tnum mt-2 text-[44px] font-semibold leading-[48px] tracking-[-0.04em]">{b}</div>
              <div className="mt-4 h-1 rounded-full bg-ground2"><div className="h-full rounded-full" style={{ width: `${w * 100}%`, background: i === 3 ? "#447D5D" : "#0B0C0A" }} /></div>
            </div>
          ))}
        </div>

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)_460px] gap-14">
          <div>
            <Label>Each app</Label>
            <div className="mt-3 flex flex-col">
              {LANES.map((l) => (
                <div key={l.id} className="grid grid-cols-[36px_120px_minmax(0,1fr)_120px] items-center gap-4 border-b border-line py-5">
                  <Logo id={l.id} size={18} />
                  <span className={`text-[15px] font-semibold ${l.off ? "text-muted" : ""}`}>{l.name}</span>
                  <div>
                    <div className="flex items-center gap-2 text-[14px]">{l.done ? <Dot tone="ok" /> : l.off ? <Dot tone="off" /> : <span className="inline-block h-2 w-2 rounded-full bg-ink" />}<span className={l.off ? "text-amber" : "font-medium"}>{l.state}</span></div>
                    {!l.off && <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-ground2"><div className="h-full rounded-full" style={{ width: `${l.pct}%`, background: l.done ? "#447D5D" : "#0B0C0A" }} /></div>}
                    {l.stat && <div className="mt-2 text-[13px] text-muted">{l.stat}</div>}
                  </div>
                  <span className="tnum text-right font-mono text-[13px] text-muted">{l.cost}</span>
                </div>
              ))}
            </div>
            <div className="mt-8"><Label>What Petri is doing</Label></div>
            <div className="mt-3 flex flex-col gap-1.5 font-mono text-[13px] leading-[20px]">
              {[
                ["4:12", "Instagram · reading the last 30 reels of 13 more creators"],
                ["4:09", "Dropped 45 videos not in English, and GTA 6 clips found by “how to save money fast”"],
                ["4:02", "Measured Crystal · 30 videos · usual 511 · one at 20×"],
                ["3:58", "Measured alice abella · 30 videos · usual 4,973 · one at 148×"],
                ["3:51", "Dropped Ambition Arena Media · 25,266 views, 0 likes, 0 comments"],
                ["3:40", "TikTok · run 1 of 3 started (100 videos)"],
              ].map(([t, s], i) => (
                <div key={t} className={`grid grid-cols-[48px_minmax(0,1fr)] ${i ? "text-muted" : "text-ink"}`}><span className="text-faint">{t}</span>{s}</div>
              ))}
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between"><Label>First breakouts</Label><span className="text-[13px] text-muted">more arrive as creators are measured</span></div>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {firsts.map((c) => (
                <div key={c.k} className="relative overflow-hidden rounded-[10px] bg-ink" style={{ aspectRatio: "9 / 16" }}>
                  <img src={cover(c.vid)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 pb-2 pt-6 text-white">
                    <div className="tnum text-[15px] font-semibold">{mult(c.mult)}</div>
                    <div className="truncate text-[11px] opacity-80">{k(c.views)} views</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-col">
              {firsts.slice(0, 3).map((c) => (
                <div key={c.k} className="flex items-center gap-3 border-b border-line py-2.5"><Avatar src={c.pic} size={28} /><span className="truncate text-[14px] font-medium">{c.name}</span><span className="ml-auto truncate text-[13px] text-muted">{k(c.views)} vs usual {k(c.usual)}</span></div>
              ))}
            </div>
            <Btn kind="ink" className="mt-5 w-full">Open the feed now <ArrowRight size={15} /></Btn>
          </div>
        </div>
      </div>
    </Page>
  );
}

export const _o = { BREAKOUTS, ArrowSquareOut };

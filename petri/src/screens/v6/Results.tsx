import { ArrowRight, CaretDown } from "@phosphor-icons/react";
import { AppLogo, Avatar, Button, Card, Chip, F, Label, Page, RESULT_TABS, SectionHead, V, k } from "../../components/shell";

/** Views per day for the first 7 days: your reel against Pedram's (his from his reel's age and total; yours is example data). */
const YOURS = [38_000, 96_000, 121_000, 84_000, 41_000, 22_000, 10_000];
const HIS = 2_753_389 / 7;

export function Overview() {
  const views = YOURS.reduce((a, b) => a + b, 0);
  const funnel: [string, string, number, string][] = [
    ["instagram", "Views", views, "Instagram"],
    ["instagram", "Commented ONE", 3140, "Instagram"],
    ["dub", "Opened the setup link", 2870, "Dub"],
    ["posthog", "Signed up", 214, "PostHog"],
    ["posthog", "Connected an app", 131, "PostHog"],
  ];
  const max = Math.max(...YOURS, HIS);
  return (
    <Page active="results">
      <SectionHead
        crumbs={["Results", "Overview"]}
        title="What your video brought in"
        sub="“Claude just got all your apps”, posted 7 days ago. Signups are counted from the setup link only."
        tabs={RESULT_TABS}
        tab="Overview"
        right={<Button kind="line" size="sm">Last 7 days <CaretDown size={12} /></Button>}
      />
      <div className="mx-auto max-w-[1280px] px-8 py-6">
        <div className="grid grid-cols-5 gap-3">
          {funnel.map(([logo, label, val], i) => (
            <Card key={label} className="p-4">
              <div className="flex items-center gap-1.5 text-13 text-muted"><AppLogo k={logo} size={13} />{label}</div>
              <div className="tnum mt-2 text-[28px] font-semibold leading-[32px] tracking-[-0.02em]">{val >= 10000 ? k(val) : val.toLocaleString("en-US")}</div>
              <div className="tnum mt-1 text-12 text-faint">{i === 0 ? "38× your usual" : `${((val / funnel[i - 1][2]) * 100).toFixed(i === 1 ? 2 : 0)}% of the step before`}</div>
            </Card>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_380px] gap-4">
          <Card className="p-5">
            <div className="flex items-center">
              <div className="text-[15px] font-semibold">Views a day, first 7 days</div>
              <div className="ml-auto flex items-center gap-4 text-12 text-muted">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] bg-green" /> Yours</span>
                <span className="flex items-center gap-1.5"><span className="h-px w-4 border-t border-dashed border-ink" /> Pedram's average a day</span>
              </div>
            </div>
            <div className="relative mt-5 flex h-[220px] items-end gap-4 border-b border-line">
              <div className="absolute inset-x-0 border-t border-dashed border-ink" style={{ bottom: (HIS / max) * 220 }}>
                <span className="absolute -top-5 right-0 text-12 text-muted">{k(HIS)}</span>
              </div>
              {YOURS.map((v, i) => (
                <div key={i} className="flex flex-1 flex-col items-center justify-end">
                  <span className="tnum mb-1 text-12 text-muted">{k(v)}</span>
                  <div className="w-full rounded-t-[6px] bg-green" style={{ height: (v / max) * 196 }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-4 text-12 text-faint">{YOURS.map((_, i) => <span key={i} className="flex-1 text-center">Day {i + 1}</span>)}</div>
            <div className="mt-4 text-[14px]">It peaked on day 3. Pedram's averaged 393K a day over the same 7 days.</div>
          </Card>
          <div className="flex flex-col gap-4">
            <Card className="p-4">
              <div className="text-[15px] font-semibold">From creators</div>
              {([["ai.zygis", "DerFZ3CuwUH", "Replied, making it", "rise"], ["adilet.fndr", "De_3hwXIBYi", "Draft in Gmail", "soft"]] as const).map(([h, id, st, tone]) => (
                <div key={h} className="mt-3 flex items-center gap-3">
                  <Avatar v={V(id)} size={30} />
                  <div className="min-w-0 flex-1"><div className="text-13 font-medium">{F.creators[h].name}</div><div className="text-12 text-muted">@{h}</div></div>
                  <Chip tone={tone}>{st}</Chip>
                </div>
              ))}
            </Card>
            <Card className="p-4">
              <Label>Next</Label>
              <div className="mt-2 text-[14px] leading-[21px]">Make the next one on Zygis's format, “Claude just killed Instagram”. It got 430× his usual views.</div>
              <Button size="sm" className="mt-3">Make version 2 <ArrowRight size={12} weight="bold" /></Button>
            </Card>
          </div>
        </div>
      </div>
    </Page>
  );
}

// Break down one video in this process and print each step as it changes.
// node tools/run-breakdown.mjs [uid] [host] [id] [--keep]   (--keep reuses a saved breakdown)
import { breakdownState, startBreakdown } from "../pipelines/breakdown.mjs";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const [uid = "usr_JSFNWV4x9x3Z", host = "getnummo.com", id = "ig-Dd6NIc8CR1t"] = args;
const fresh = !process.argv.includes("--keep");
const t0 = Date.now();
const first = startBreakdown(uid, host, id, { fresh });
if (!first.job) { console.log("Kept breakdown:", first.breakdown?.stats); process.exit(0); }
let seen = "";
for (;;) {
  const { job, breakdown } = breakdownState(uid, host, id);
  const now = job.steps.map((s) => `${s.label}: ${s.status}${s.detail ? ` (${s.detail})` : ""}`).join("\n");
  if (now !== seen) { console.log(`--- ${((Date.now() - t0) / 1000).toFixed(0)} s\n${now}`); seen = now; }
  if (job.status !== "running") {
    if (job.status === "failed") { console.log("FAILED:", job.error); process.exit(1); }
    console.log("DONE", JSON.stringify({ stats: breakdown.stats, took: breakdown.took, calls: breakdown.calls }));
    process.exit(0);
  }
  await new Promise((r) => setTimeout(r, 1500));
}

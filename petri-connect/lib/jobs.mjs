// Long work (a site read, a space search) runs as a job: the page polls it and draws each step as
// it happens. A job is one per key (a person and a site); asking again while it runs returns it.
import { randomBytes } from "node:crypto";

const jobs = new Map();
const byKey = new Map();

export function startJob(key, steps, work) {
  const running = byKey.get(key);
  if (running && jobs.get(running)?.status === "running") return jobs.get(running);
  const job = {
    id: randomBytes(6).toString("hex"), key, status: "running", startedAt: Date.now(), endedAt: null, error: null, result: null,
    steps: steps.map(([id, label]) => ({ id, label, status: "waiting", detail: null, n: null })),
  };
  jobs.set(job.id, job);
  byKey.set(key, job.id);
  const step = (id, patch) => { const s = job.steps.find((x) => x.id === id); if (s) Object.assign(s, typeof patch === "string" ? { status: patch } : patch); };
  Promise.resolve()
    .then(() => work({ step, job }))
    .then((result) => { job.result = result; job.status = "done"; })
    .catch((e) => { job.error = e?.message ?? String(e); job.status = "failed"; console.log("[petri] job", key, "failed:", job.error); })
    .finally(() => { job.endedAt = Date.now(); for (const s of job.steps) if (s.status === "running") s.status = job.status === "done" ? "done" : "failed"; });
  return job;
}

export const getJob = (id) => jobs.get(id) ?? null;
export const jobFor = (key) => jobs.get(byKey.get(key)) ?? null;
export const view = (job) => job && { id: job.id, status: job.status, error: job.error, steps: job.steps, ms: (job.endedAt ?? Date.now()) - job.startedAt, result: job.status === "done" ? job.result : null, progress: job.progress ?? null, stopping: !!job.stop };

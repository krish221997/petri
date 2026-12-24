// Petri's token store for One Connect in token mode: one access + refresh pair per person, sealed
// (lib/seal.mjs) in data/tokens.json (0600). One process serves Petri, so the per-person lock is an
// in-process queue; the SDK takes it around every refresh, so a refresh token is never spent twice.
import { DATA } from "./env.mjs";
import { readJson, writeJson } from "./files.mjs";
import { seal, unseal } from "./seal.mjs";

const FILE = DATA + "tokens.json";
const ENDED = "Your sign-in with One ended. It was revoked in One or not used for 30 days. Connect with One again.";
const read = () => readJson(FILE, {});
const write = (all) => writeJson(FILE, all, { secret: true });
const queues = new Map();

export function withLock(userId, run) {
  const before = queues.get(userId) ?? Promise.resolve();
  const turn = before.catch(() => {}).then(run);
  queues.set(userId, turn.catch(() => {}));
  return turn;
}

export const tokenStore = {
  async saveTokens(userId, tokens) {
    const all = read();
    all[userId] = { sealed: seal(userId, tokens), expiresAt: tokens.expiresAt, savedAt: Date.now(), ended: null };
    write(all);
  },
  async loadTokens(userId) {
    const row = read()[userId];
    return row?.sealed ? unseal(userId, row.sealed) : null;
  },
  async clearTokens(userId, failed) {
    const all = read();
    const row = all[userId];
    if (!row) return;
    if (failed) {
      // a newer pair saved meanwhile (a reconnect) must survive an old pair's failure
      const now = row.sealed ? unseal(userId, row.sealed) : null;
      if (now && now.refreshToken !== failed.refreshToken) return;
      all[userId] = { sealed: null, expiresAt: null, savedAt: Date.now(), ended: "invalid_grant" };
      console.log("[petri] One ended a sign-in (revoked, or unused for 30 days); that person connects again");
    } else delete all[userId];
    write(all);
  },
  withLock,
};

/** People with a live pair, for the refresh timer. */
export const signedIn = () => Object.entries(read()).filter(([, r]) => r.sealed).map(([id]) => id);
/** One plain line when One ended this person's sign-in. */
export const endedNote = (userId) => (read()[userId]?.ended ? ENDED : null);
export const pairInfo = (userId) => { const r = read()[userId]; return r?.sealed ? { expiresAt: r.expiresAt, savedAt: r.savedAt } : null; };

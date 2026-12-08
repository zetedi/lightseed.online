import { line } from './words';

// THE NODE'S REFUSAL, AS THE SHELL HEARS IT (ring 2026-12-08, the origin's words).
// The independent node answers a refused act with `{ error: word }`. A few refusals carry a
// number their sentence needs (`node_full_seed`, `limit_lifetrees`: {max}); the node sends it as
// `params`, and the shell carries it on in the one spoken-line shape (`word::{json}`), the same
// string the origin's own gate produces (domain/limits).
//
// Plain contract. Guaranteed: the answer is the word alone, the word with its params as a spoken
// line, or `api_unavailable` when the body names nothing usable; a word is lower-case letters and
// underscores (at most 64); params are at most four, each a small non-negative integer under a
// plain name, and anything else is dropped whole (the word still speaks). NOT guaranteed: that
// the word is a dictionary key — that is held door by door (tests/parityAudit.test.ts).
export const seedRefusal = (said: unknown): string => {
  const body = said && typeof said === 'object' && !Array.isArray(said) ? said as { error?: unknown; params?: unknown } : {};
  if (typeof body.error !== 'string' || !/^[a-z_]{1,64}$/.test(body.error)) return 'api_unavailable';
  const params = body.params;
  if (!params || typeof params !== 'object' || Array.isArray(params)) return body.error;
  const entries = Object.entries(params as Record<string, unknown>);
  const sound = entries.length >= 1 && entries.length <= 4 && entries.every(([name, value]) =>
    /^[a-z][A-Za-z]{0,23}$/.test(name) && typeof value === 'number' && Number.isSafeInteger(value) && value >= 0);
  return sound ? line(body.error, Object.fromEntries(entries) as Record<string, number>) : body.error;
};

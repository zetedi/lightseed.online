import type { Stamp } from './time';
import type { Lifetree } from './lifetree';
import { dissolvedAtMsOf } from './dissolution';

// --- Watering: scheduled caring of a (usually guarded) tree ---------------------------
// Watering is the most literal form of caring. A *confirmed* watering is a growth pulse
// (a real block on the tree's chain) that re-lights the tree's living validation; the
// *need* for watering is a flag on the tree + a reach to its guardians — a message, not a
// block, so the chain stays meaningful. This module is the pure law shared by the client
// and (mirrored, since functions/ is a separate TS project) the daily scheduled sweep.

export type WateringMode = 'scheduled' | 'self_sustaining';

// The tree's growth stage — the human story behind the watering mode:
//   'potted'          — a seed growing in a pot; the most fragile, cared for on a schedule.
//   'planted'         — in the ground but still needs care; cared for on a schedule.
//   'self_sustaining' — established; no scheduled watering.
// The stage refines the mode (potted/planted ⇒ 'scheduled', self_sustaining ⇒ 'self_sustaining').
// MODE stays canonical — the daily sweep queries on it and treeStage() defers to it — so an
// inconsistent pair can never hide a cared for-looking tree from the sweep.
export type TreeStage = 'potted' | 'planted' | 'self_sustaining';

export interface WateringSchedule {
  mode?: WateringMode;        // absent only on partial legacy maps (an off-chain tick on a never-scheduled tree)
  stage?: TreeStage;          // growth stage; legacy docs derive it from mode (see treeStage)
  intervalDays?: number;      // for 'scheduled' — how many days between waterings
  lastWateredAt?: Stamp;  // last confirmed watering (or when the schedule was set)
  lastWateredBy?: string;     // the hand that watered last (uid) — so a co-carer can see WHO, not only when
  lastWateredByName?: string; // their display name at the time (denormalised for the card)
  nextDueAt?: Stamp;      // denormalised lastWateredAt + intervalDays (for display)
  overdue?: boolean;          // raised by the daily sweep / client check, cleared on watering
  lastAlertAt?: Stamp;    // idempotency: when guardians were last pinged about it
  alertThreadId?: string;     // the guardians group thread the "water me" reach lives in
  alertPulseId?: string;      // the ONE standing ask, rewritten while it stands (domain: standingAlertId)
}

// The witness's reading of a watering photo — produced by the AI, or stood in for by a
// guardian. Confidence is 0-100; >= AI_CONFIRM_THRESHOLD auto-confirms.
export interface WateringAnalysis {
  watering: boolean;
  confidence: number;
  note: string;
  model?: string;
  provider?: string;
}

// At or above this AI confidence, a watering is auto-confirmed; below it, a guardian confirms.
export const AI_CONFIRM_THRESHOLD = 70;

export const DAY_MS = 24 * 60 * 60 * 1000;

// Robustly read milliseconds from a Firestore Stamp, a JS Date, or a number.
const toMs = (t: any): number =>
  t?.toMillis ? t.toMillis() : (t instanceof Date ? t.getTime() : (typeof t === 'number' ? t : 0));

type TreeLike = (Pick<Lifetree, 'watering' | 'createdAt'> & Pick<Partial<Lifetree>, 'dissolvedAt'>) | null | undefined;

export const wateringOf = (tree: TreeLike): WateringSchedule | undefined =>
  (tree as any)?.watering as WateringSchedule | undefined;

// The tree's growth stage. Mode is canonical (the sweep queries it), so a self-sustaining
// mode always reads as self-sustaining regardless of a stray stage; within scheduled care,
// stage distinguishes the pot from the ground. Legacy docs with only a mode — and trees with
// no watering record at all — read as 'planted': caredFor, just not staged yet.
export const treeStage = (tree: TreeLike): TreeStage => {
  const w = wateringOf(tree);
  if (w?.mode === 'self_sustaining') return 'self_sustaining';
  return w?.stage === 'potted' ? 'potted' : 'planted';
};

// A tree is on a watering schedule (vs. self-sustaining / no schedule) when it has a mode
// of 'scheduled' and a positive interval. A dissolved tree is on none (domain/dissolution): it
// is never thirsty, on any face.
export const isOnWateringSchedule = (tree: TreeLike): boolean => {
  if (dissolvedAtMsOf(tree?.dissolvedAt) !== null) return false;
  const w = wateringOf(tree);
  return !!w && w.mode === 'scheduled' && !!w.intervalDays && w.intervalDays > 0;
};

// When the tree was last watered — the confirmed watering, falling back to its birth so a
// freshly-scheduled tree isn't instantly overdue from epoch 0.
export const lastWateredMillis = (tree: TreeLike): number => {
  const w = wateringOf(tree);
  return toMs(w?.lastWateredAt) || toMs((tree as any)?.createdAt) || 0;
};

// Compute the next-due moment from a last-watered moment + interval (the single formula).
export const computeNextDueMillis = (lastWateredMs: number, intervalDays: number): number =>
  lastWateredMs + Math.max(1, intervalDays) * DAY_MS;

// The moment watering is next due. Prefers an explicit nextDueAt, else derives it.
export const nextDueMillis = (tree: TreeLike): number => {
  const w = wateringOf(tree);
  if (!w || w.mode !== 'scheduled' || !w.intervalDays) return 0;
  return toMs(w.nextDueAt) || computeNextDueMillis(lastWateredMillis(tree), w.intervalDays);
};

// Overdue = on a schedule and past the due moment. Self-sustaining trees are never overdue.
export const isWateringOverdue = (tree: TreeLike, now: number = Date.now()): boolean =>
  isOnWateringSchedule(tree) && now >= nextDueMillis(tree);

// THE DROPLET A TREE WEARS IN A LIST (2026-11-17): a tree on a watering schedule always carries
// one — quiet while the next watering is still ahead, thirsty once it is due. A tree with no
// schedule carries none: there is nothing to say about its water.
export type WateringSign = 'none' | 'quiet' | 'thirsty';
export const wateringSignOf = (tree: TreeLike, now: number = Date.now()): WateringSign =>
  !isOnWateringSchedule(tree) ? 'none' : isWateringOverdue(tree, now) ? 'thirsty' : 'quiet';

// Days until the next watering (negative once overdue). 0 when not scheduled.
export const daysUntilWatering = (tree: TreeLike, now: number = Date.now()): number => {
  if (!isOnWateringSchedule(tree)) return 0;
  return Math.ceil((nextDueMillis(tree) - now) / DAY_MS);
};

// Whole days a tree has been overdue (0 if not overdue).
export const daysOverdue = (tree: TreeLike, now: number = Date.now()): number =>
  isWateringOverdue(tree, now) ? Math.max(0, Math.floor((now - nextDueMillis(tree)) / DAY_MS)) : 0;

// Two instants fall on the same UTC day — used to ping guardians at most once per day.
const sameUtcDay = (a: number, b: number): boolean => {
  if (!a || !b) return false;
  const da = new Date(a), dbb = new Date(b);
  return da.getUTCFullYear() === dbb.getUTCFullYear()
    && da.getUTCMonth() === dbb.getUTCMonth()
    && da.getUTCDate() === dbb.getUTCDate();
};

// Have the tree's guardians already been alerted today? Keeps the daily routine + the
// client-side check from double-pinging the same circle.
export const wateringAlertedToday = (tree: TreeLike, now: number = Date.now()): boolean => {
  const w = wateringOf(tree);
  return !!w && sameUtcDay(toMs(w.lastAlertAt), now);
};

// Should we raise a fresh "water me" alert right now? Overdue and not yet alerted today.
export const shouldAlertForWatering = (tree: TreeLike, now: number = Date.now()): boolean =>
  isWateringOverdue(tree, now) && !wateringAlertedToday(tree, now);

// ONE STANDING ASK (ring 2026-09-11). A tree that goes a week unwatered used to leave a week of
// identical "water me" lines in its guardians' thread — one nudge a day, each one true, together
// a wall. A thirsty tree asks ONCE and the ask keeps saying today's count: while an ask still
// stands (raised, and no watering since), the same message is rewritten; a watering answers it,
// and the next thirst raises a new one.
//
// Plain contract — guaranteed: standingAlertId answers the pulse to rewrite, or null when the
// next ask must be a new message. The answer is null the moment a watering lands after the ask,
// so an answered ask is never reopened — the thread keeps it as said. Enforced by
// tests/watering.test.ts; the rewrite itself is allowed by ONE narrow firestore rule (the
// author of a careAlert may refresh its words), and the daily sweep does the same with the
// server's hand.
export const standingAlertId = (tree: TreeLike): string | null => {
  const w = wateringOf(tree);
  if (!w?.alertPulseId || !w.lastAlertAt) return null;
  const raised = toMs(w.lastAlertAt);
  if (!raised) return null;
  // A watering after the ask answers it: the next thirst speaks anew.
  return toMs(w.lastWateredAt) > raised ? null : w.alertPulseId;
};

// THE WATERING REACHES EVERY LOADED COPY (ring 2026-09-20): a dotted update ('watering.x': v)
// folded into the nested `watering` the shell reads, so a session's trees, an open thread's
// quench and a tree's care tab all learn the tree drank — without a reload.
export const wateringPatchOf = (
  tree: Pick<Lifetree, 'watering'>, update: Record<string, unknown>,
): { watering: Record<string, unknown> } => {
  const watering: Record<string, unknown> = { ...(tree.watering || {}) };
  for (const [k, v] of Object.entries(update)) if (k.startsWith('watering.')) watering[k.slice('watering.'.length)] = v;
  return { watering };
};

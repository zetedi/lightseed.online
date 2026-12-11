import { DAY_MS } from './watering';
import type { Being } from './being';
import { treeLives } from './dissolution';

// THE LAW OF LIGHT: the five rings of 2026-07-19 as arithmetic, pure and testable:
//
//   The sun is the origin        light enters ONLY through witnessed care for the living
//   The nights / the mornings    one ray per witnessed daily care; a ray spoken as 108
//   The ray                      lid-bearing, branching at prisms, fading by spreading
//   The tax of light             conserved at the prism: branches + glow = what arrived
//   The glow                     every attenuation lights the birth community's commons
//
// Everything later (the server-side mint, the profile face, the community glow, the map's
// shine) imports THIS module; nothing here touches a backend or a clock it wasn't handed.
// Magnitudes stay the council's to tune (the dials are parameters, not opinions).
//
// Two things are NOT arithmetic and live in the service/visibility layer (ring 2026-07-20,
// "Light is a birthright, glow a belonging"): WHERE a prism's shed light accrues (the
// community the light circulates THROUGH, whose dial the prism uses; not the birth
// community), and WHO may see a carer's light (a being not yet in a community sees their
// own light alone, never a public balance).

// ── The unit ──────────────────────────────────────────────────────────────────────────────
// One ray is spoken as ONE HUNDRED AND EIGHT: the geometry of light itself (the Sun stands
// ~108 solar diameters from Earth, the Moon ~108 lunar diameters, the Sun spans ~108 Earths;
// the proportion by which sunlight reaches a tree), the mala's count, 1^1 x 2^2 x 3^3. Close
// enough to the world's night prices to keep the adoption echo; an echo, never a peg. And a
// hidden exactness: a week of care (7 x 108 = 756) witnessed at a seventh is EXACTLY one ray,
// no remainder. Integer units keep conservation exact. (Ring 2026-07-21; was 100.)
export const RAY_UNITS = 108;

// Light spoken for humans: whole rays where it divides, otherwise exact light units. This is
// deliberately neutral formatting — a holding, a contribution's suggested appreciation, and a
// circulating branch are all light; none becomes a purchase merely by being named.
// The unit word is the COIN's code when a community named one (domain/coin); rays are rays
// everywhere — the physics is not a community's to rename.
export const formatLight = (units: number, coin?: { code: string } | null): string => {
  const unit = coin?.code || 'light';
  if (!Number.isFinite(units) || units <= 0) return `0 ${unit}`;
  if (units % RAY_UNITS === 0) {
    const rays = units / RAY_UNITS;
    return `${rays} ray${rays === 1 ? '' : 's'}`;
  }
  return `${units} ${unit}`;
};

// One witnessed daily care kindles one ray (the nights are covered by the mornings).
export const KINDLE_UNITS_PER_WITNESSED_CARE = RAY_UNITS;

// ── The sun: what kindles ─────────────────────────────────────────────────────────────────
// A care act kindles ONLY when a HUMAN of the tree's circle witnesses it (its keeper, a
// keeper, a steward or a guardian — never the carer; ring 2026-09-03), and only for the living.
// AI validation is a hint for the witness's eye (it lights the tree's validation display),
// never a witness: it holds no light and kindles none (ring 2026-07-20, "The mint stands on
// server ground"; a trustworthy server-side AI witness is a coming rung). Unwitnessed care
// warms the world but mints nothing; that is the forgery-resistance of the whole economy.
export interface CareAct {
  witnessed: boolean; // a human circle member's authenticated hand (the witnessWatering callable)
  treeAlive: boolean; // the cared for being still lives (a dissolved tree kindles memory, not light)
}

export const kindles = (act: CareAct): boolean => act.witnessed && act.treeAlive;

// One kindling per tree per day: the tree's own rhythm bounds the supply (life is the
// central bank). `lastKindledAtMs` null = never kindled from this tree before.
export const canKindleAgain = (lastKindledAtMs: number | null, nowMs: number): boolean =>
  lastKindledAtMs === null || nowMs - lastKindledAtMs >= DAY_MS;

// The witness's seventh (ring 2026-07-20, "the witness of care"): light enters ONLY through
// witnessed care, so the eye that vouches co-creates the light and its own care flows back to
// it. A HUMAN witness kindles 1/7 of a ray, ADDITIONAL (the carer keeps their whole ray, so a
// day's sleep stays covered exactly); it funds the web of trust and is the engine of community
// formation, since guarding another's tree becomes a source of light. The AI witness holds no
// light (not a being), and no one witnesses their own care.
export const WITNESS_SHARE_DENOMINATOR = 7;
export const witnessShareUnits = (rayUnits: number = RAY_UNITS): number =>
  Math.floor(rayUnits / WITNESS_SHARE_DENOMINATOR);

// What a witnessed care brings into the world: the carer's whole ray, plus the witness's
// seventh. The ONE allocation rule the server mint mirrors (functions/src/mint.ts, held to
// this module by tests/mint.test.ts). A kindle REQUIRES a human witness distinct from the
// carer: no witness, a self-witness, or a lifeless tree kindles nothing (the sun); AI
// validation alone is a hint, never a witness (ring 2026-07-20).
export interface KindleInput {
  treeAlive: boolean;
  carerUid: string;
  // The authenticated human who witnessed (circle standing, judged by the server). Absent =
  // unwitnessed (AI validation alone).
  witnessUid?: string;
}

export interface KindledRay {
  holderUid: string;
  role: 'carer' | 'witness';
  units: number;
}

export const kindleRays = (input: KindleInput): KindledRay[] => {
  const witnessed = Boolean(input.witnessUid && input.witnessUid !== input.carerUid);
  if (!kindles({ witnessed, treeAlive: input.treeAlive })) return [];
  return [
    { holderUid: input.carerUid, role: 'carer', units: RAY_UNITS },
    { holderUid: input.witnessUid as string, role: 'witness', units: witnessShareUnits() },
  ];
};

// ── The ray: the shared shape ─────────────────────────────────────────────────────────────
// A ray is a lid-bearing BEING (extends Being; type-only, so this module stays pure). This is
// the shape every holder of one agrees on; where it is stored (and how its stations chain) is
// the service layer's concern, later.
export interface Ray extends Being {
  lid: string;
  sourceUid: string;      // whose witnessed care kindled it
  treeId: string;         // the living being whose caring brought it into the world
  communityId?: string;   // provenance: the community it was kindled in, if any (a solo carer has none)
  units: number;          // directed light still on this branch
  kindledAtMs: number;
}

// ── The prism: conservation and the tax ───────────────────────────────────────────────────
// At every prism the arriving light divides into what travels on and what dissolves into
// the glow of the community the light is CIRCULATING through (ring 2026-07-20). NOTHING IS
// LOST: glow + spendable = what arrived, to the
// last unit. The glow share is each community's dial (1/7 here, 1/8 there), given as the
// denominator; the integer remainder rides on with the spendable, a bias toward
// circulation (the commons is fed by every hop either way).
export interface PrismSplit {
  glow: number;
  spendable: number;
}

// The dial's default, until per-community dials exist: a seventh, the same seventh the witness
// of care receives. The server mirrors this constant (functions/src/mint.ts), held true by
// tests/mint.test.ts.
export const DEFAULT_GLOW_SHARE_DENOMINATOR = 7;

export const prismSplit = (units: number, glowShareDenominator: number): PrismSplit => {
  if (!Number.isInteger(units) || units < 0) return { glow: 0, spendable: Math.max(0, Math.floor(units) || 0) };
  const d = Number.isInteger(glowShareDenominator) && glowShareDenominator >= 1 ? glowShareDenominator : 1;
  const glow = Math.floor(units / d);
  return { glow, spendable: units - glow };
};

// A branching is VALID only when it conserves: the glow share taken at this community's
// dial plus every branch equals exactly what arrived, and no branch is empty (an empty
// branch would be a station without light, a lie on a chain).
export const validBranching = (
  unitsIn: number,
  branches: readonly number[],
  glowShareDenominator: number,
): boolean => {
  const { glow, spendable } = prismSplit(unitsIn, glowShareDenominator);
  if (branches.some(b => !Number.isInteger(b) || b <= 0)) return false;
  const sum = branches.reduce((a, b) => a + b, 0);
  return glow + sum === unitsIn && sum === spendable;
};

// Divide spendable light evenly across n branches, remainder-exact: the earliest branches
// carry the extra units (deterministic, nothing lost). Zero branches returns [].
export const splitEvenly = (spendable: number, n: number): number[] => {
  if (!Number.isInteger(n) || n <= 0 || spendable <= 0) return [];
  const base = Math.floor(spendable / n);
  const extra = spendable - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < extra ? 1 : 0)).filter(u => u > 0);
};

// ── Fading: idle light dims into the same glow ────────────────────────────────────────────
// Hoarded light dies alone (and even that is not loss: it feeds the birth community's
// glow). The RATE is a council magnitude, injected: units dimmed per whole elapsed week.
// Conservation holds here too: remaining + toGlow = units, always.
export interface IdleFade {
  remaining: number;
  toGlow: number;
}

export const idleFade = (units: number, elapsedMs: number, dimPerWeek: number): IdleFade => {
  if (units <= 0) return { remaining: 0, toGlow: 0 };
  const weeks = Math.max(0, Math.floor(elapsedMs / (7 * DAY_MS)));
  const toGlow = Math.min(units, Math.max(0, Math.floor(dimPerWeek)) * weeks);
  return { remaining: units - toGlow, toGlow };
};

// ── Attention: the sovereign dial ─────────────────────────────────────────────────────────
// The source's veto RIGHT follows their light to the last unit; their ATTENTION is their
// own to bound. A station notifies the source only while the branch still carries at
// least the source's floor ("set the veto dial to one ray" = a floor of RAY_UNITS).
export const visibleToSource = (branchUnits: number, attentionFloorUnits: number): boolean =>
  branchUnits >= Math.max(0, attentionFloorUnits);

// ── THE MINT'S JUDGMENT (lifted from functions/src/mint.ts on 2026-11-02, so the independent
// node's API speaks the same law from this one source; tests/mint.test.ts holds the functions
// mirror equal). Every decision witnessWatering makes, with no storage in reach.
export const kindleDayKeyFromMs = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
export const NODE_GLOW_HOME = 'NODE'; // glow/NODE: the instance commons, the home of last resort

export interface DepartingRay { units: number; communityId: string | null }
export interface RayRelease { toHeir: number; glow: number; glowHome: string }
// THE LAST SPEND: a departing ray's disposition — to a chosen heir through the prism, else dissolved.
export const releaseRay = (ray: DepartingRay, hasHeir: boolean): RayRelease => {
  const glowHome = ray.communityId || NODE_GLOW_HOME;
  const units = Number.isInteger(ray.units) && ray.units > 0 ? ray.units : 0;
  if (!hasHeir) return { toHeir: 0, glow: units, glowHome };
  const { glow, spendable } = prismSplit(units, DEFAULT_GLOW_SHARE_DENOMINATOR);
  return { toHeir: spendable, glow, glowHome };
};

export interface WitnessFacts {
  witnessUid: string;
  pulse: { exists: boolean; care?: unknown; wateringConfirmedBy?: unknown; carerUid: string; treeId: string; createdAtMs: number | null };
  witnessSinceMs: number | null;
  tree: { exists: boolean; treeType?: unknown; dissolvedAtMs: number | null };
  carerRayExists: boolean;
  witnessRayExists: boolean;
}
export type WitnessJudgment =
  | { outcome: 'reject'; code: 'not-found' | 'failed-precondition' | 'permission-denied'; message: string }
  | { outcome: 'already' }
  | { outcome: 'kindle'; dayKey: string; carerRay: { holderUid: string; role: 'carer'; units: number } | null; witnessRay: { holderUid: string; role: 'witness'; units: number } | null };

export function judgeWitness(f: WitnessFacts): WitnessJudgment {
  const reject = (code: 'not-found' | 'failed-precondition' | 'permission-denied', message: string): WitnessJudgment => ({ outcome: 'reject', code, message });
  if (!f.pulse.exists) return reject('not-found', 'That watering no longer exists.');
  if (f.pulse.care !== 'watering') return reject('failed-precondition', 'That is not a watering.');
  if (f.pulse.wateringConfirmedBy === 'guardian') return { outcome: 'already' };
  if (!f.pulse.carerUid || !f.pulse.treeId) return reject('failed-precondition', 'That watering is malformed.');
  if (f.pulse.createdAtMs === null) return reject('failed-precondition', 'That watering carries no birth time.');
  if (f.witnessUid === f.pulse.carerUid) return reject('failed-precondition', 'You cannot witness your own care.');
  if (f.witnessSinceMs === null) return reject('permission-denied', "Only the tree's circle — its keeper, keepers, stewards and guardians — may witness it.");
  if (f.witnessSinceMs > f.pulse.createdAtMs) return reject('failed-precondition', 'Your standing on this tree began after this watering.');
  if (!f.tree.exists) return reject('not-found', 'That tree no longer exists.');
  if (f.tree.treeType === 'BED') return reject('failed-precondition', 'A bed is not cared for for light.');
  if (!treeLives(f.tree)) return reject('failed-precondition', 'A tree that has dissolved kindles memory, not light.');
  const dayKey = kindleDayKeyFromMs(f.pulse.createdAtMs);
  if (f.tree.treeType === 'SECRET') return { outcome: 'kindle', dayKey, carerRay: null, witnessRay: null };
  const carerRay = f.carerRayExists ? null : { holderUid: f.pulse.carerUid, role: 'carer' as const, units: RAY_UNITS };
  const witnessRay = (f.carerRayExists || f.witnessRayExists) ? null : { holderUid: f.witnessUid, role: 'witness' as const, units: witnessShareUnits() };
  return { outcome: 'kindle', dayKey, carerRay, witnessRay };
}

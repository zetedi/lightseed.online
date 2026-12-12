// THE LIVING PATH, NAMED ONCE (ring 2026-12-08, the walk on both soils).
//
// The living suite is a journey: three beings arrive, plant, trust, water, reach, keep, gather
// and love (the Grove), and then the world they lived travels to a second database (the
// Crossing). It is walked on BOTH soils:
//   · the origin — tests/living/the-node-multiplies.living-test.ts, through the REAL rules,
//     callables and triggers of the Firebase emulators;
//   · the independent node — tests/living/the-node-multiplies.postgres-test.ts, through the
//     REAL HTTP API as the restricted runtime role, against real PostgreSQL.
//
// Plain contract — guaranteed: every step named here is walked on the origin, in this order;
// the node walks every step too, in the same order, except the ones NOT_ON_THE_NODE names with
// their reason; and neither file holds a step this list does not name. tests/livingPath.test.ts
// (in `npm run check`) reads both files and holds them to it, so a step added to one soil's walk
// fails the gate until the other soil walks it or says aloud why it cannot.
// NOT guaranteed: that the two walks assert the same things inside a step — each soil proves
// the step in its own terms (a rule's refusal there, a command's refusal here), and the words
// after the key are each soil's own.

export const LIVING_PATH = [
  // The Grove
  'arrive', 'plant', 'trust', 'guardian', 'water', 'reach', 'vision', 'chain', 'signed',
  'community', 'treeCircle', 'keeperCircle', 'lightHouse', 'event', 'eventCircle', 'heldAgain',
  'love', 'parallelLoves', 'forest', 'treeKeepers', 'dissolve',
  // The Crossing
  'export', 'attacks', 'seal', 'restore',
] as const;

export type LivingStep = typeof LIVING_PATH[number];

// The steps the node does not walk, each with its reason said aloud. Empty is the aim.
export const NOT_ON_THE_NODE: Partial<Record<LivingStep, string>> = {};

// A step's title: the words are the soil's own, the key is the path's. The title a runner
// prints is the words alone (the origin's titles read as they always have).
export const step = (_key: LivingStep, words: string): string => words;

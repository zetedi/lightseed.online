import type { DomainKey } from './words';

// THE HOLON (2026-12-13; Ken Wilber's four drives, as Zoltán named them on 2026-12-11). A being
// is a whole and a part at once, and it moves four ways:
//   agency         — the seeding and the drive to grow; the I;
//   communion      — the horizontal growth: union with others;
//   transcendence  — growing and transforming upward, into something larger;
//   dissolution    — completion or death: the wind blowing the mandala into everything.
// A being's face wears ONE mark for this — a circle quartered in four — and the mark opens the
// four quarters: what each drive is, and how it lives in that kind of being. Told as story, never
// as a score: nothing here counts, ranks or measures a being.
//
// This file holds only WHICH WORDS stand in which quarter for which kind (the words live in the
// dictionary). A kind's quarter is null where no hand in the code lives that drive yet; the face
// then says "not yet" in plain words. Poetry must not claim a drive the model does not have.
//
// Plain contract — GUARANTEED (tests/holon.test.ts): four drives, in this order; every kind
// answers all four; every key named exists in every complete tongue; dissolution is claimed only
// for the tree (domain/dissolution) and the person (the last spend of their light, domain/wallet).
// NOT GUARANTEED: that each sentence stays true as the code grows — a sentence here is a claim
// about other files, held by review, not by a test. A bed, a secret tree, a Light House and the
// node have no quarter mapping yet and wear no mark.

export const HOLON_DRIVES = ['agency', 'communion', 'transcendence', 'dissolution'] as const;
export type HolonDrive = typeof HOLON_DRIVES[number];

export const HOLON_KINDS = ['tree', 'vision', 'community', 'person'] as const;
export type HolonKind = typeof HOLON_KINDS[number];

// The drive's name and what it means, for every being alike.
export const HOLON_DRIVE_WORDS: Record<HolonDrive, { name: DomainKey; meaning: DomainKey }> = {
  agency: { name: 'holon_agency', meaning: 'holon_agency_meaning' },
  communion: { name: 'holon_communion', meaning: 'holon_communion_meaning' },
  transcendence: { name: 'holon_transcendence', meaning: 'holon_transcendence_meaning' },
  dissolution: { name: 'holon_dissolution', meaning: 'holon_dissolution_meaning' },
};

// How each drive lives in each kind of being; null = not lived yet.
export const HOLON_LIVES: Record<HolonKind, Record<HolonDrive, DomainKey | null>> = {
  tree: {
    agency: 'holon_tree_agency', communion: 'holon_tree_communion',
    transcendence: 'holon_tree_transcendence', dissolution: 'holon_tree_dissolution',
  },
  vision: {
    agency: 'holon_vision_agency', communion: 'holon_vision_communion',
    transcendence: 'holon_vision_transcendence', dissolution: null,
  },
  community: {
    agency: 'holon_community_agency', communion: 'holon_community_communion',
    transcendence: 'holon_community_transcendence', dissolution: null,
  },
  person: {
    agency: 'holon_person_agency', communion: 'holon_person_communion',
    transcendence: 'holon_person_transcendence', dissolution: 'holon_person_dissolution',
  },
};

export interface HolonQuarter { drive: HolonDrive; name: DomainKey; meaning: DomainKey; lives: DomainKey | null }

// The four quarters of one kind of being, in the drives' order.
export const holonQuartersOf = (kind: HolonKind): HolonQuarter[] =>
  HOLON_DRIVES.map(drive => ({ drive, ...HOLON_DRIVE_WORDS[drive], lives: HOLON_LIVES[kind][drive] }));

// THE LINEAGE OF A GATHERING (ring 2026-09-27). Zoltán: "The chain of the event would be its
// duplication / repetition, so the event would grow in refinement, lineage, reach maybe." A
// gathering's story is not a hash chain — an event is a living record its host keeps editing,
// and a seal over a parent would break at the parent's first edit — but a TREE of `descends_from`
// links, each copy naming the occurrence it was copied from: one root, many stems (the Pando
// shape), forks welcome. Everything a lineage says is DERIVED from those edges, never stored:
// lineage (the path back to the root, its length the generation), refinement (what this host
// changed against the parent), reach (how wide the tree grew, how many places and hosts).
//
// Plain contract — GUARANTEED: the edge is minted only by functions/duplicateEvent (the rules
// refuse it to every client hand, staff included) and never deleted; the cached fields on a copy
// (descendsFromId, lineageRootId, generation) are the server's reading of the edge at birth.
// NOT GUARANTEED: that a lineage is one gathering "in spirit" — a host may copy anything they
// may edit; the lineage records the act of copying, and the reader judges the kinship.

export interface LineageNode {
  id: string;
  descendsFromId?: string | null;
  lineageRootId?: string | null;
  generation?: number | null;
  domain?: string | null;
  authorId?: string | null;
}

// The root of a node's lineage: what its cache names, else itself (a root, or a pre-lineage event).
export const lineageRootOf = (n: Pick<LineageNode, 'id' | 'lineageRootId'>): string =>
  typeof n.lineageRootId === 'string' && n.lineageRootId ? n.lineageRootId : n.id;

// The cached reading a copy is born with, from its parent's.
export const lineageOfCopy = (parent: Pick<LineageNode, 'id' | 'lineageRootId' | 'generation'>): { descendsFromId: string; lineageRootId: string; generation: number } => ({
  descendsFromId: parent.id,
  lineageRootId: lineageRootOf(parent),
  generation: (Number(parent.generation) || 0) + 1,
});

// The fields a host refines between occurrences (the event's own words and frame).
export const REFINABLE_EVENT_FIELDS = ['title', 'body', 'content', 'imageUrl', 'imageUrls', 'eventDate', 'eventEndDate', 'eventLocation', 'eventMaxParticipants', 'eventBeds', 'visibility'] as const;

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
// The beds switch is on only as `true` (domain/eventStay offersBeds): an older gathering
// without the field and one that says `false` offer the same — nothing.
const read = (field: string, value: unknown): unknown => (field === 'eventBeds' ? value === true : value);

// What this occurrence changed against its parent — the refinement, as field names.
export const refinementOf = (parent: Record<string, unknown>, child: Record<string, unknown>): string[] =>
  REFINABLE_EVENT_FIELDS.filter(f => !same(read(f, parent[f]), read(f, child[f])));

export interface LineageReach {
  occurrences: number;   // every node of the tree, the root included
  depth: number;         // the longest path from the root, in hands
  branches: number;      // the widest fork: the most copies any one occurrence has
  places: number;        // distinct domains the gatherings stood on
  hosts: number;         // distinct hands that hosted an occurrence
}

// The reach of a lineage, from its nodes alone (children counted by descendsFromId).
export function lineageReach(nodes: readonly LineageNode[]): LineageReach {
  const children = new Map<string, number>();
  for (const n of nodes) if (n.descendsFromId) children.set(n.descendsFromId, (children.get(n.descendsFromId) || 0) + 1);
  return {
    occurrences: nodes.length,
    depth: nodes.reduce((m, n) => Math.max(m, Number(n.generation) || 0), 0),
    branches: Math.max(0, ...children.values()),
    places: new Set(nodes.map(n => (n.domain || '').trim().toLowerCase()).filter(Boolean)).size,
    hosts: new Set(nodes.map(n => n.authorId || '').filter(Boolean)).size,
  };
}

// WHAT A COPY CARRIES from its parent: the gathering's words and frame, never its previous
// author, identity, signatures, participation or remembered community formation.
// A COPY IS BORN WITHOUT A DATE (Zoltán, 2026-12-08). It once wore its parent's day, so a copy
// of a gathering already held was itself a past gathering until its date was changed, and the
// home, which shows what is coming, hid it. Now neither `eventDate` nor `eventEndDate` is
// carried: the new occurrence has no day until its host gives it one.
// Plain contract — guaranteed: the copy's record holds neither key, on both soils (this one
// list is read by the origin's `duplicateEvent` and, through domain/eventDuplication, by the
// node's `prepareEventDuplication`; tests/seedEvent.test.ts and both living walks assert it).
// NOT guaranteed: that a day is ever given — an undated gathering is lawful (domain/calendar
// isPastEvent: what cannot be dated never ages out), so an unedited copy stands among the
// coming gatherings until it is dated or removed.
export const COPIED_EVENT_FIELDS = ['title', 'body', 'content', 'imageUrl', 'imageUrls', 'eventLocation', 'eventMaxParticipants', 'eventBeds', 'webLinks', 'visibility', 'communityId', 'communityName', 'domain'] as const;

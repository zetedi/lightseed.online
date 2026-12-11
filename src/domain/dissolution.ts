import type { DomainKey } from './words';
import { VETO_WINDOW_MS } from './guardianVeto';

// THE DISSOLUTION (proposal 2026-12-11, step 1: the law). A being is a holon: it holds itself
// (agency), it relates (communion), it becomes part of something larger (transcendence), and it
// ends (dissolution). The first three already live here — the lid, the chain and the anchor; the
// links and the twin blocks; the Council and the graduating bed. This is the fourth.
//
// A tree DISSOLVES by the will of every one of its keepers. It dissolves INTO another tree, whose
// keeper says yes (Mahameru into Phoenix), or into THE WIND, which has no receiver. What ends is
// the tree's agency, never its story: its lid, its chain and its face stay where they stood, the
// chain takes one last block and is closed. Nothing crosses silently — keepers, guardians, grounds,
// a tree circle and a Light House stay with the dissolved tree as its history, and the receiving
// tree invites anew whoever it wishes.
//
// HOW IT IS HELD. The intent is the dissolving tree's own (`lifetrees/{id}.dissolving`, written by
// the server alone, seen as far as the tree is seen): where it goes, why, and each keeper's yes
// with its moment. The knock at the receiving tree is a link (`A__dissolve_request__B`); the
// standing relation, once sealed, is a link for ever (`A__dissolved_into__B`). A WITHDRAWAL ENDS
// THE INTENT WHOLE: any keeper of either tree stops it, and whoever still wishes it begins again.
//
// WHERE THIS LEANS ON LIN'S SECOND PRINCIPLE ("where two beings must both consent, the relation is
// a link"), said plainly: the keepers' yeses are a map on the tree's own record, uid → moment.
// They are one being's many hands becoming one voice, not a relation between two beings. The
// receiving keeper's yes is also held on that record WHILE THE INTENT IS PENDING (`acceptedBy`,
// `acceptedAtMs`), so one record is judged at the seal; the relation between the two trees is the
// two links, and the sealed one names who said yes.
//
// THE WINDOW COMES BEFORE THE SEAL. A block cannot be unsaid, so nothing is written on a chain
// until every keeper has said yes, the receiving keeper has said yes, and 72 hours have passed
// since the last of those yeses. Then a keeper of the dissolving tree seals it with a present
// hand: no timer dissolves a tree.
//
// Plain contract — GUARANTEED BY THIS FILE ALONE (tests/dissolution.test.ts): the judgments below,
// and the shape of the two blocks; and (domain/unmint) that no hand, staff included, takes a
// dissolution block back. NOT GUARANTEED YET — everything a hand must do, and three judgments of
// other laws:
//   · no server hand, rule or migration asks this law, on either soil, and no hand writes
//     `dissolvedAt`;
//   · `dissolvedAt` and `dissolving` are NOT frozen: a carer's own hand can still write either
//     through the ordinary tree update (firestore.rules lifetrees; seed/schema/051), as it could
//     write the old field;
//   · THE CHAIN IS NOT CLOSED BY ANY LAW: the birth of a block (domain/chain/birth), the release
//     of a ground (domain/grounding groundReleaseRefusal) and the offerer's side of an accepted
//     offering (domain/offering) do not ask whether the tree lives, so each could still write on
//     a dissolved tree's chain, past the head the carrying block sealed;
//   · a tree is still deleted by its keeper's bare hand, and an account's departure still removes
//     its trees.
// NEVER GUARANTEED: that the living tree in the soil has died or stands — the reason is the
// keepers' word, sealed as theirs.
//
// NOT IN THIS LAW (said plainly): a bed does not dissolve yet; a secret tree does not dissolve yet
// (its keepers' seats live in the quiet room, and so must its knock); nothing private dissolves
// INTO another tree (the link and the twin block would tell) — a private tree returns to the wind.
// A secret tree and a bed therefore keep today's delete (treeDeleteRefusal), so neither is left
// with no way to end.

// from = the dissolved tree's id, to = the tree that carries it. Minted at the seal, never removed.
export const DISSOLVED_INTO = 'dissolved_into' as const;
// The knock: from = the dissolving tree's id, to = the tree asked. Grants nothing.
export const DISSOLVE_REQUEST = 'dissolve_request' as const;

// The same seventy-two hours as the guardians' veto: the root has one length for second thoughts.
export const DISSOLVE_WINDOW_MS = VETO_WINDOW_MS;

// WHY — the keepers' word, sealed on the last block.
//   died      — the living tree is gone;
//   completed — its work is done;
//   given     — it gives its story into another tree (and so needs one).
export const DISSOLVE_REASONS = ['died', 'completed', 'given'] as const;
export type DissolveReason = typeof DISSOLVE_REASONS[number];
export const isDissolveReason = (v: unknown): v is DissolveReason => (DISSOLVE_REASONS as readonly unknown[]).includes(v);

type Visibility = 'public' | 'node' | 'private';

export interface DissolveTreeFacts {
  treeType?: string | null;       // absent = 'LIFETREE'
  visibility?: string | null;     // absent = 'public' (the tree's legacy default)
  dissolvedAtMs?: number | null;
}

// THE LIVING GATE HAS ONE HOME: a tree lives until it has dissolved. Every law that asks whether a
// tree lives (light, grounds, offerings, guardianship, invitations) asks this field and no other.
export const treeLives = (tree: Pick<DissolveTreeFacts, 'dissolvedAtMs'>): boolean => tree.dissolvedAtMs == null;

// How far a tree is seen. An unknown word is read as the most hidden, so a typo never opens.
const reach = (v: string | null | undefined): number =>
  v == null || v === 'public' ? 2 : (v as Visibility) === 'node' ? 1 : 0;

// THE INTENT, as the dissolving tree carries it.
export interface DissolvingIntent {
  into: string | null;                 // the receiving tree's id; null = the wind
  reason: DissolveReason;
  openedBy: string;
  openedAtMs: number;
  consents: Record<string, number>;    // keeper uid → the moment of their yes
  acceptedBy: string | null;           // the receiving tree's keeper who said yes
  acceptedAtMs: number | null;
}

// A MOMENT IS A FINITE NUMBER OF MILLISECONDS, AND A YES IS THE KEEPER'S OWN ENTRY. Anything else
// (a text, a stamp object, NaN, a name the map only inherits) is no yes and no moment: the window
// must never open because a hand wrote a time in another shape.
const isMoment = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const yesAt = (intent: DissolvingIntent, uid: string): number | null => {
  const at: unknown = Object.hasOwn(intent.consents, uid) ? intent.consents[uid] : null;
  return isMoment(at) ? at : null;
};
const heirSaidYes = (intent: DissolvingIntent): boolean => !!intent.acceptedBy && isMoment(intent.acceptedAtMs);

// MAY THIS TREE DISSOLVE AT ALL? — its kind and its life.
export const dissolveKindRefusal = (tree: DissolveTreeFacts): DomainKey | null => {
  if (tree.treeType === 'BED') return 'dissolve_bed';
  if (tree.treeType === 'SECRET') return 'dissolve_secret';
  if (!treeLives(tree)) return 'dissolve_already';
  return null;
};

// MAY IT DISSOLVE INTO THAT TREE? — asked at the opening, at the receiver's yes and at the seal:
// a tree may dissolve, turn private or change between any two of them.
export const dissolveIntoRefusal = (
  tree: { id: string } & DissolveTreeFacts,
  into: { id: string } & DissolveTreeFacts,
): DomainKey | null => {
  if (!into.id || into.id === tree.id) return 'dissolve_into_self';
  if (into.treeType === 'BED' || into.treeType === 'SECRET') return 'dissolve_into_kind';
  if (!treeLives(into)) return 'dissolve_into_gone';
  if (reach(tree.visibility) < 1 || reach(into.visibility) < 1) return 'dissolve_private_heir';
  return null;
};

// THE OPENING — a keeper names where and why. Their own yes is the first.
export interface DissolveOpenFacts {
  uid: string;
  keeps: boolean;                       // the hand is a keeper of the dissolving tree (anchor or keeper link)
  tree: { id: string } & DissolveTreeFacts;
  standing: boolean;                    // an intent already stands on this tree
  reason: unknown;
  into: ({ id: string } & DissolveTreeFacts) | null;   // null = the wind; a named tree that does not exist is refused by the hand
}
export const dissolveOpenRefusal = (f: DissolveOpenFacts): DomainKey | null => {
  if (!f.uid || !f.keeps) return 'dissolve_keeper_only';
  const kind = dissolveKindRefusal(f.tree);
  if (kind) return kind;
  if (f.standing) return 'dissolve_already_open';
  if (!isDissolveReason(f.reason)) return 'dissolve_reason';
  if (f.reason === 'given' && !f.into) return 'dissolve_given_needs_heir';
  return f.into ? dissolveIntoRefusal(f.tree, f.into) : null;
};
export const dissolvingIntentOf = (f: { uid: string; reason: DissolveReason; into: string | null; nowMs: number }): DissolvingIntent => ({
  into: f.into, reason: f.reason, openedBy: f.uid, openedAtMs: f.nowMs,
  consents: { [f.uid]: f.nowMs }, acceptedBy: null, acceptedAtMs: null,
});

// A KEEPER'S YES — every keeper says their own; no one says another's.
export interface DissolveConsentFacts {
  uid: string;
  keeps: boolean;
  tree: DissolveTreeFacts;
  intent: DissolvingIntent | null;
}
export const dissolveConsentRefusal = (f: DissolveConsentFacts): DomainKey | null => {
  if (!f.uid || !f.keeps) return 'dissolve_keeper_only';
  if (!treeLives(f.tree)) return 'dissolve_already';
  if (!f.intent) return 'dissolve_not_open';
  if (yesAt(f.intent, f.uid) !== null) return 'dissolve_already_consented';
  return null;
};

// THE RECEIVER'S YES — one keeper of the receiving tree (a steward shares the tending, not this).
// A yes given by a hand that has since left the receiving tree's keeping no longer stands, and
// another keeper may give theirs.
export interface DissolveAcceptFacts {
  uid: string;
  keepsInto: boolean;                   // the hand is a keeper of the receiving tree
  tree: { id: string } & DissolveTreeFacts;
  into: { id: string } & DissolveTreeFacts;
  intent: DissolvingIntent | null;
  accepterKeepsNow: boolean;            // the hand recorded in `acceptedBy` still keeps the receiving tree
}
export const dissolveAcceptRefusal = (f: DissolveAcceptFacts): DomainKey | null => {
  if (!f.intent || f.intent.into !== f.into.id) return 'dissolve_not_open';
  if (!f.uid || !f.keepsInto) return 'dissolve_accept_keeper_only';
  if (!treeLives(f.tree)) return 'dissolve_already';
  if (heirSaidYes(f.intent) && f.accepterKeepsNow) return 'dissolve_already_accepted';
  return dissolveIntoRefusal(f.tree, f.into);
};

// THE WITHDRAWAL — any keeper of either tree, at any moment before the seal. It ends the intent
// whole: the tree's `dissolving` and the knock are removed, and nothing is written on a chain
// (a knock was never an agreement).
export interface DissolveWithdrawFacts {
  uid: string;
  keeps: boolean;
  keepsInto: boolean;
  tree: DissolveTreeFacts;
  intent: DissolvingIntent | null;
}
export const dissolveWithdrawRefusal = (f: DissolveWithdrawFacts): DomainKey | null => {
  if (!treeLives(f.tree)) return 'dissolve_already';   // what is sealed is not withdrawn
  if (!f.intent) return 'dissolve_not_open';
  if (!f.uid || !(f.keeps || f.keepsInto)) return 'dissolve_withdraw_not_yours';
  return null;
};

// WHO HAS NOT YET SAID YES — of the keepers the tree has NOW. A keeper who joined after the
// opening is asked too; a yes left by one who is no longer a keeper counts for nothing.
export const dissolveWaitingKeepers = (intent: DissolvingIntent, keeperUids: readonly string[]): string[] =>
  [...new Set(keeperUids)].filter(uid => uid && yesAt(intent, uid) === null);

// WHEN THE SEAL OPENS: seventy-two hours after the LAST needed yes — every present keeper's, and
// the receiver's when there is one. null while any is missing. Derived, never stored: a keeper
// who joins, or a receiver's yes given anew, moves it by being what it is.
export const dissolveReadyAtMs = (intent: DissolvingIntent, keeperUids: readonly string[]): number | null => {
  const keepers = [...new Set(keeperUids)].filter(Boolean);
  if (!keepers.length || dissolveWaitingKeepers(intent, keepers).length) return null;
  if (intent.into !== null && !heirSaidYes(intent)) return null;
  const last = Math.max(...keepers.map(uid => yesAt(intent, uid) as number), intent.into !== null ? intent.acceptedAtMs as number : -Infinity);
  return last + DISSOLVE_WINDOW_MS;
};

// THE SEAL — a keeper of the dissolving tree, present, after the window. Everything is judged
// again from what stands at that moment.
export interface DissolveSealFacts {
  uid: string;
  keeps: boolean;
  tree: { id: string } & DissolveTreeFacts;
  intent: DissolvingIntent | null;
  keeperUids: readonly string[];        // every keeper the tree has now: the anchor and each keeper link
  into: (({ id: string } & DissolveTreeFacts) & { accepterKeepsNow: boolean }) | null;   // the receiving tree as it stands; null = the wind, or gone
  nowMs: number;
}
export const dissolveSealRefusal = (f: DissolveSealFacts): DomainKey | null => {
  if (!f.uid || !f.keeps || !f.keeperUids.includes(f.uid)) return 'dissolve_keeper_only';
  const kind = dissolveKindRefusal(f.tree);
  if (kind) return kind;
  if (!f.intent) return 'dissolve_not_open';
  if (!isDissolveReason(f.intent.reason)) return 'dissolve_reason';
  if (!f.keeperUids.length || dissolveWaitingKeepers(f.intent, f.keeperUids).length) return 'dissolve_waiting_keepers';
  if (f.intent.into !== null) {
    if (!f.into || f.into.id !== f.intent.into) return 'dissolve_into_gone';
    const refused = dissolveIntoRefusal(f.tree, f.into);
    if (refused) return refused;
    if (!heirSaidYes(f.intent) || !f.into.accepterKeepsNow) return 'dissolve_waiting_heir';
  } else if (f.intent.reason === 'given') return 'dissolve_given_needs_heir';
  const readyAt = dissolveReadyAtMs(f.intent, f.keeperUids);
  // Said so that only a real moment at or past the opening passes: an unreadable clock keeps it shut.
  if (readyAt === null || !isMoment(f.nowMs) || !(f.nowMs >= readyAt)) return 'dissolve_window_open';
  return null;
};

// ── THE BLOCKS ──────────────────────────────────────────────────────────────────────────────
// THE LAST BLOCK closes the dissolving tree's chain. Into another tree it names that tree by id
// and true name and carries the head the receiving chain wore at that moment. THE CARRYING BLOCK
// is written on the receiving chain in the same act and holds the whole of the dissolved one: its
// id, its true name, its genesis, and the hash and height of its last block. Since the last block
// is sealed over the receiver's head and the carrying block over the last block's hash, neither
// can be forged without the other; and when the receiver itself dissolves one day, what carries it
// carries this too.
//
// Both blocks are authored by the keeper who sealed. They are seen as far as the more hidden of
// the two trees (nothing private dissolves into another, so 'public' or 'node'); the wind's one
// block is seen as far as its own tree.
export type DissolveRole = 'dissolved' | 'carrier';

export const dissolveBlockVisibility = (treeVisibility: string | null | undefined, intoVisibility?: string | null): Visibility => {
  const quiet = intoVisibility === undefined ? reach(treeVisibility) : Math.min(reach(treeVisibility), reach(intoVisibility));
  return quiet === 2 ? 'public' : quiet === 1 ? 'node' : 'private';
};

export interface DissolveBlockSource {
  reason: DissolveReason;
  tree: { id: string; lid: string; visibility?: string | null };
  into: { id: string; lid: string; visibility?: string | null; headHash: string } | null;   // the receiver and the head it wears before its carrying block
  actor: { uid: string; name: string };
}
export function dissolveLastBlockOf(source: DissolveBlockSource, prose: { title: string; body: string }) {
  return {
    type: 'standard' as const, title: prose.title, body: prose.body,
    dissolveRole: 'dissolved' as DissolveRole, dissolveReason: source.reason,
    ...(source.into ? { dissolveTwinOf: source.into.id, dissolveTwinLid: source.into.lid, dissolveTwinHead: source.into.headHash } : {}),
    authorId: source.actor.uid, authorName: source.actor.name,
    visibility: source.into ? dissolveBlockVisibility(source.tree.visibility, source.into.visibility) : dissolveBlockVisibility(source.tree.visibility),
  };
}
// `last` is the dissolving tree's last block as it was just sealed; `genesisHash` its first.
export function dissolveCarryingBlockOf(
  source: DissolveBlockSource & { into: NonNullable<DissolveBlockSource['into']> },
  dissolved: { genesisHash: string; lastHash: string; lastHeight: number },
  prose: { title: string; body: string },
) {
  return {
    type: 'standard' as const, title: prose.title, body: prose.body,
    dissolveRole: 'carrier' as DissolveRole, dissolveReason: source.reason,
    dissolveTwinOf: source.tree.id, dissolveTwinLid: source.tree.lid,
    dissolveTwinHead: dissolved.lastHash, dissolveTwinGenesis: dissolved.genesisHash, dissolveTwinHeight: dissolved.lastHeight,
    authorId: source.actor.uid, authorName: source.actor.name,
    visibility: dissolveBlockVisibility(source.tree.visibility, source.into.visibility),
  };
}

// ── THE KEEPER WHO WOULD BE LEFT WITHOUT A TREE ─────────────────────────────────────────────
// Standing here is held through a living lifetree of one's own (domain/guardianship
// isLivingLifetree, over the trees a being anchors). When the dissolving tree is a keeper's only
// one, their standing ends with it and does not follow into the receiving tree — the face must
// say so before the yes.
export const dissolutionLeavesTreeless = (ownLivingLifetreeIds: readonly string[], treeId: string): boolean => {
  const own = new Set(ownLivingLifetreeIds);
  return own.size === 1 && own.has(treeId);
};

// ── DELETE IS FOR A TREE THAT WAS ONLY AN ACT ────────────────────────────────────────────────
// A tree with a story dissolves; it is not deleted. Delete remains for a BARE tree: nothing on its
// chain beyond its birth, and nothing leaning on it. Staff's mend may still remove a living tree
// that is not bare (a forgery, a mistake), visibly; a dissolved tree is removed by no hand.
export interface TreeBareFacts {
  blockHeight: number;            // 0 at birth; every block since raises it
  otherKeepers: number;           // keeper links beyond the anchor
  circle: number;                 // guardians, stewards and observers
  grounds: number;                // visions standing in it, and knocks waiting
  agreements: number;             // accepted offerings and alignments sealed on its chain (0 follows from blockHeight 0; asked for honesty)
  hasCircleCommunity: boolean;    // a tree circle is rooted in it
  holdsLightHouse: boolean;       // it is a mother tree
}
// Exactly zero, each of them: a count that cannot be read is not a count of nothing.
export const treeIsBare = (f: TreeBareFacts): boolean =>
  f.blockHeight === 0 && f.otherKeepers === 0 && f.circle === 0 && f.grounds === 0 && f.agreements === 0
  && f.hasCircleCommunity === false && f.holdsLightHouse === false;

export interface TreeDeleteFacts {
  uid: string;
  keeps: boolean;
  staff: boolean;
  tree: DissolveTreeFacts;
  bare: TreeBareFacts;
}
export const treeDeleteRefusal = (f: TreeDeleteFacts): DomainKey | null => {
  if (!f.uid || !(f.keeps || f.staff)) return 'tree_delete_not_yours';
  if (!treeLives(f.tree)) return 'tree_delete_dissolved';
  // A bed and a secret tree cannot dissolve yet, so they keep today's delete: neither is left without an end.
  if (f.tree.treeType === 'BED' || f.tree.treeType === 'SECRET') return null;
  if (!f.staff && !treeIsBare(f.bare)) return 'tree_delete_has_story';
  return null;
};

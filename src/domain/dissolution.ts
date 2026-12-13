import type { DomainKey } from './words';
import { VETO_WINDOW_MS } from './guardianVeto';

// THE DISSOLUTION (2026-12-11: the law, the hands on both soils, and since 2026-12-13 the faces). A being is a holon: it holds itself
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
// Plain contract — GUARANTEED BY THIS FILE (tests/dissolution.test.ts): the judgments below, the
// shape of the two blocks, one reading of the stored field (dissolvedAtMsOf) and of a stored
// height (chainHeightOf); and (domain/unmint) that no unmint, staff's included, takes a
// dissolution block back or takes anything off a dissolved tree's chain.
// GUARANTEED BY THE HANDS, ON BOTH SOILS (the origin: functions/src/dissolution.ts and
// firestore.rules; the node: seed/schema/079 and seed/api/dissolution.mjs; walked on both in
// tests/living, step `dissolve`):
//   · every act asks this law inside one transaction, from what stands at that moment; no client
//     hand writes `dissolving`, `dissolvedAt` or `dissolvedAs`, makes or removes the knock or the
//     sealed link, or deletes a tree;
//   · "EVERY KEEPER" MEANS THE KEEPERS THE TREE HAS AT THE SEAL (its anchor and its keeper
//     links). Guardians and stewards are not asked. One keeper of the receiving tree answers for
//     that tree;
//   · A DISSOLVED TREE'S CHAIN IS CLOSED: the birth of a block (domain/chain/birth), an
//     alignment's twin (domain/alignment), an offering's twin on either side (domain/offering),
//     a ground's release and the unmint all ask chainIsOpen; a ground is still let go, and only
//     the vision's chain says so. The node holds the head once more at the soil (a trigger on
//     the tree's record, binding every function). The origin has no such belt: it is held by
//     each server hand that writes a tree's head asking the law (stageBlock for the mint, the
//     alignment, the ground and the seal; acceptOffering; unmintBlock) — a stay's leaf is
//     written on beds alone, and a bed does not dissolve;
//   · staff's mend of a pulse does not touch a dissolution's marks (they are inside the seal);
//   · a dissolved tree's face is changed by staff's lent hand alone, which lights no validation
//     on it and does not change its true name; it is still loved;
//   · no one makes themself a guardian of a dissolved tree (mend 2026-12-13; the one law is
//     domain/guardianship treeTakesOpenGuard, held by firestore.rules openToGuarding and by the
//     node's seed.link_command since migration 081). A guardian already there may lay the
//     guarding down and a keeper may take one back; a guardian link that stood before the mend
//     is not looked for; staff's link mint on the origin (the `link_mint` hand, which may lay
//     any link) asks nothing of the tree's life;
//   · delete is the server's, asked of treeDeleteRefusal. A knock waiting at a tree is not its
//     story and goes with it.
// GUARANTEED BY THE FACES, ON BOTH SOILS (2026-12-13; one shell code over the graph port and the
// five hands: components/lifetree/TreeDissolution, read through hooks/useDissolution, judged for
// display by domain/views/dissolution — tests/dissolutionView.test.ts, and the step `dissolve`
// of the living walk reads on both soils what a face reads):
//   · a hand of the dissolution (the yes, the receiving yes, the decline, the stop, the seal) is
//     offered only where this law lets it pass over what the page has read — on the dissolving
//     tree's card and on the knock at the receiving tree alike (dissolutionFaceOf, knockFaceOf);
//   · a tree's menu offers a keeper the dissolution of a tree with a story, and the delete only
//     where treeDeleteRefusal allows it (a bare tree; a bed or a secret tree; staff's mend) —
//     and neither until every fact of bareness has been read;
//   · a keeper whose only living lifetree it is must confirm a modal saying their standing ends
//     with it — before the opening yes and before a consenting yes;
//   · a dissolved tree is never the session's active tree (domain/secretTree anchoredTreeLists),
//     and its page and its card offer no hand that writes on the tree or its chain, staff's edit
//     apart: no care, no witness, no validation, no snap, no carried pulse, no invitation, no new
//     guardian, no ground accepted, no thirst shown (domain/watering). What stays open is what
//     the servers allow: to love it and share it, to export it, to lay a guarding down, to
//     release or decline a ground. The page asks the tree's end of a fresh read, not of the copy
//     it was opened with;
//   · a keeper's own profile says when a yes is asked of them (a tree they keep is dissolving,
//     or a tree asks to dissolve into one of theirs).
// NOT GUARANTEED YET:
//   · THE FACE'S READING IS A MOMENT OLD, AND THE ONLY-TREE MODAL IS THE SHELL'S: the server
//     judges every act again and does not know whether the keeper read the modal — a hand that
//     calls the server directly is not asked it;
//   · NO MAIL, PUSH OR REACH tells a keeper that a yes is asked: they learn it on their own
//     profile, or on the tree's page. A keeper who does not open either is waited for;
//   · a keeper can pick a receiving tree only among the trees they keep; to dissolve into
//     another being's tree they open that tree's page (there is no search inside the dialog);
//   · a dissolved tree still counts against its anchor's planting cap;
//   · AN ACCOUNT'S DEPARTURE BREAKS ALL OF IT (the server's purge asks no law, on either soil):
//     it removes the trees the leaving being anchors, dissolved ones included, AND EVERY BLOCK
//     THEY AUTHORED — so a sealer's departure takes both dissolution blocks, the carrying block
//     off the receiving tree's chain too, and leaves the sealed link pointing at nothing. "Never
//     taken back" and "for ever" hold against every hand but that one;
//   · staff's mend of a pulse may still change other sealed fields of a block (the block then no
//     longer verifies), and staff may delete a living receiving tree, leaving the sealed link
//     without its end;
//   · a keeper link is believed by its id alone, for a tree and a community alike. Since
//     2026-12-12 both soils refuse a tree and a community born under one id (firestore.rules
//     noCommunityUnder / noTreeUnder; the node's migration 080), so no new community lends its
//     keepers a tree. A pair born before that mend is not found or mended by any code path:
//     scripts/audit-shared-ids.mjs reads the origin for one;
//   · a keeper seated in the very instant of a seal may not have been asked (the keepers are read
//     inside the transaction, but a link written beside it is not held by it);
//   · the window is seventy-two hours by the server's clock on the origin; on the node each yes
//     is stamped by the API and accepted within five minutes of the database's clock, which then
//     measures the window;
//   · the intent's `into` is a field naming another tree while the intent stands; the knock is
//     its mirror for readers, and no hand takes authority from the knock;
//   · the knock and the sealed link are read by the world, as every link is: a tree seen only by
//     its node is named by them to anyone who asks the ledger (a ground does the same);
//   · what leaned on a dissolved tree is not tidied: its keepers and guardians keep their links
//     (and with them the reading of it), its grounds stand until let go, its tree circle and its
//     Light House are untouched, and a keeper may still be invited to it; a receiving tree may
//     itself dissolve later, and then carries nothing on;
//   · bareness reads the tree's stored height, which the planter's own hand set at birth;
//   · on the origin a staff hand may remove a standing knock (the intent stays and can still be
//     answered); the server's own writes are bound by the code, not by a rule.
// NEVER GUARANTEED: that the living tree in the soil has died or stands — the reason is the
// keepers' word, sealed as theirs.
//
// NOT IN THIS LAW (said plainly): a bed does not dissolve yet; a secret tree does not dissolve yet
// (its keepers' seats live in the quiet room, and so must its knock); nothing private dissolves
// INTO another tree (the link and the twin block would tell) — a private tree returns to the wind.
// A secret tree and a bed therefore keep today's delete (treeDeleteRefusal), so neither is left
// with no way to end.

// from = the dissolved tree's id, to = the tree that carries it. Minted at the seal; no client hand,
// staff's included, removes it (an account's departure and a deleted receiver are the header's caveats).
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
// tree lives (light, grounds, offerings, the guardian's asking and the open guardian door,
// invitations) asks this field and no other.
export const treeLives = (tree: Pick<DissolveTreeFacts, 'dissolvedAtMs'>): boolean => tree.dissolvedAtMs == null;

// ONE READING OF THE STORED FIELD, for every hand on both soils. Absent or null: the tree lives.
// A number of milliseconds, an ISO text (the node's stamp) or a stamp object (the origin's) is its
// moment. ANYTHING ELSE THAT IS PRESENT READS AS DISSOLVED (moment 1): a value no hand can read
// must never open a gate that dissolution closes.
export const dissolvedAtMsOf = (stored: unknown): number | null => {
  if (stored === undefined || stored === null) return null;
  if (typeof stored === 'number') return Number.isFinite(stored) ? stored : 1;
  if (typeof stored === 'string') { const ms = Date.parse(stored); return Number.isFinite(ms) ? ms : 1; }
  if (typeof stored === 'object') {
    const stamp = stored as { toMillis?: unknown; seconds?: unknown };
    if (typeof stamp.toMillis === 'function') { const ms: unknown = stamp.toMillis(); return typeof ms === 'number' && Number.isFinite(ms) ? ms : 1; }
    if (typeof stamp.seconds === 'number' && Number.isFinite(stamp.seconds)) return stamp.seconds * 1000;
  }
  return 1;
};

// ONE READING OF A STORED CHAIN HEIGHT, for the hands that ask whether a tree is bare. Absent or
// null: no block was ever counted (0). A whole number, or a text of digits, is itself. Anything
// else is NaN — a count that cannot be read is not a count of nothing, and NaN is never bare.
export const chainHeightOf = (stored: unknown): number => {
  if (stored === undefined || stored === null) return 0;
  if (typeof stored === 'number') return Number.isSafeInteger(stored) && stored >= 0 ? stored : NaN;
  if (typeof stored === 'string' && /^[0-9]{1,15}$/.test(stored)) return Number(stored);
  return NaN;
};

// A DISSOLVED TREE'S CHAIN IS CLOSED: no block follows its last. Every hand that would write on a
// tree's chain asks this first — the birth of a block (domain/chain/birth), an alignment's and an
// offering's twin, a ground's release — and the node holds it once more at the soil.
export const chainIsOpen = (tree: Pick<DissolveTreeFacts, 'dissolvedAtMs'>): boolean => treeLives(tree);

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

// THE INTENT AS A HAND READS IT FROM THE TREE'S RECORD. Shape only: whether the reason is one of
// the three and whether each moment is a moment is judged by the laws below, so a damaged record
// is refused by name and never mistaken for an absent one.
export const readDissolvingIntent = (stored: unknown): DissolvingIntent | null => {
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return null;
  const r = stored as Record<string, unknown>;
  const consents = r.consents && typeof r.consents === 'object' && !Array.isArray(r.consents) ? r.consents as Record<string, number> : {};
  return {
    into: typeof r.into === 'string' && r.into ? r.into : null,
    reason: r.reason as DissolveReason,
    openedBy: typeof r.openedBy === 'string' ? r.openedBy : '',
    openedAtMs: typeof r.openedAtMs === 'number' ? r.openedAtMs : 0,
    consents,
    acceptedBy: typeof r.acceptedBy === 'string' && r.acceptedBy ? r.acceptedBy : null,
    acceptedAtMs: typeof r.acceptedAtMs === 'number' ? r.acceptedAtMs : null,
  };
};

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
// Standing is asked first: a hand that keeps neither tree learns nothing of the tree's state.
export const dissolveWithdrawRefusal = (f: DissolveWithdrawFacts): DomainKey | null => {
  if (!f.uid || !(f.keeps || f.keepsInto)) return 'dissolve_withdraw_not_yours';
  if (!treeLives(f.tree)) return 'dissolve_already';   // what is sealed is not withdrawn
  if (!f.intent) return 'dissolve_not_open';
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

// THE WORDS SEALED ON THE BLOCKS — in English, as every server-born block's are, and the same on
// both soils. `intoName` null = the wind.
const REASON_WORDS: Record<DissolveReason, string> = {
  died: 'The living tree died.', completed: 'Its work is complete.', given: 'It was given.',
};
export const dissolveProse = (f: { reason: DissolveReason; treeName: string; intoName: string | null; actorName: string }) => ({
  last: {
    title: 'A tree dissolves',
    body: f.intoName === null
      ? `${f.treeName} dissolved into the wind, by the yes of all its keepers; ${f.actorName} sealed it. ${REASON_WORDS[f.reason]} Its story stays here.`
      : `${f.treeName} dissolved into ${f.intoName}, by the yes of all its keepers and of a keeper of ${f.intoName}; ${f.actorName} sealed it. ${REASON_WORDS[f.reason]} Its story stays here.`,
  },
  carrying: {
    title: 'A tree is received',
    body: `${f.treeName} dissolved into this tree. ${REASON_WORDS[f.reason]} ${f.intoName ?? 'This tree'} carries its whole story from here.`,
  },
});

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
  blockHeight: number;            // chainHeightOf(the stored height): 0 at birth; every block since raises it (growth, an alignment, an accepted offering, a ground)
  otherKeepers: number;           // keeper links beyond the anchor
  circle: number;                 // guardians, stewards and observers who are not its keepers (a guarded tree's planter is its first guardian)
  grounds: number;                // visions standing in it. A knock waiting at it (a vision's for ground, a tree's to dissolve into it) is not its story: no stranger's ask holds a bare tree, and the delete takes the knocks with it
  hasCircleCommunity: boolean;    // a tree circle is rooted in it
  holdsLightHouse: boolean;       // it is a mother tree
}
// Exactly zero, each of them: a count that cannot be read is not a count of nothing.
export const treeIsBare = (f: TreeBareFacts): boolean =>
  f.blockHeight === 0 && f.otherKeepers === 0 && f.circle === 0 && f.grounds === 0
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

import type { DomainKey } from '../words';
import {
  type DissolveTreeFacts, type DissolvingIntent, type TreeBareFacts,
  dissolveKindRefusal, dissolveConsentRefusal, dissolveAcceptRefusal, dissolveWithdrawRefusal,
  dissolveSealRefusal, dissolveWaitingKeepers, dissolveReadyAtMs, treeDeleteRefusal,
  dissolveIntoRefusal, dissolvedAtMsOf, chainHeightOf, readDissolvingIntent,
} from '../dissolution';

// WHAT A FACE SHOWS OF A DISSOLUTION (2026-12-13) — a prism over the law (domain/dissolution),
// nothing of its own. A face reads the tree, its keepers and the receiving tree, hands them here,
// and learns which hands to offer this reader. Pure — no backend, no React.
//
// Plain contract — GUARANTEED: every answer below is the law's own judgment over the facts given
// (tests/dissolutionView.test.ts). NOT GUARANTEED: that the facts are still true when the hand is
// pressed. A face's reading is a moment old; the server judges every act again from what stands
// then, and its refusal is what the reader is told.

type TreeAt = { id: string } & DissolveTreeFacts;

export interface DissolutionFaceFacts {
  uid: string | null;                       // the reader; null when signed out
  nowMs: number;
  tree: TreeAt;                             // the dissolving tree
  intent: DissolvingIntent;                 // the intent standing on it
  keeperUids: readonly string[];            // its anchor and its keeper links
  into: TreeAt | null;                      // the receiving tree AS THIS READER SEES IT; null when the intent names none, or it is gone or hidden
  intoKeeperUids: readonly string[];        // the receiving tree's anchor and keeper links
}

export interface DissolutionFace {
  toTheWind: boolean;                       // the intent names no receiving tree
  said: { uid: string; atMs: number }[];    // the present keepers who said yes, eldest yes first
  waiting: string[];                        // the present keepers who have not
  heirSaidYes: boolean;                     // a present keeper of the receiving tree said yes
  readyAtMs: number | null;                 // when the seal opens; null while a yes is missing
  mayConsent: boolean;
  mayAccept: boolean;
  mayWithdraw: boolean;
  maySeal: boolean;
  sealWaitsFor: DomainKey | null;           // for a keeper who may not seal yet: the law's reason
}

export const dissolutionFaceOf = (f: DissolutionFaceFacts): DissolutionFace => {
  const uid = f.uid || '';
  const keepers = [...new Set(f.keeperUids)].filter(Boolean);
  const keeps = !!uid && keepers.includes(uid);
  const keepsInto = !!uid && f.intoKeeperUids.includes(uid);
  const toTheWind = f.intent.into === null;
  const accepterKeepsNow = !!f.intent.acceptedBy && f.intoKeeperUids.includes(f.intent.acceptedBy);
  const heirSaidYes = !toTheWind && accepterKeepsNow
    && typeof f.intent.acceptedAtMs === 'number' && Number.isFinite(f.intent.acceptedAtMs);
  const waiting = dissolveWaitingKeepers(f.intent, keepers);
  const said = keepers.filter(k => !waiting.includes(k))
    .map(k => ({ uid: k, atMs: f.intent.consents[k] }))
    .sort((a, b) => a.atMs - b.atMs);
  const sealRefusal = dissolveSealRefusal({
    uid, keeps, tree: f.tree, intent: f.intent, keeperUids: keepers,
    into: f.into ? { ...f.into, accepterKeepsNow } : null, nowMs: f.nowMs,
  });
  return {
    toTheWind, said, waiting, heirSaidYes,
    // The law's moment counts a receiver's yes whoever gave it; a yes whose giver has left the
    // receiving tree's keeping no longer stands, so no moment is shown for it.
    readyAtMs: toTheWind || heirSaidYes ? dissolveReadyAtMs(f.intent, keepers) : null,
    mayConsent: dissolveConsentRefusal({ uid, keeps, tree: f.tree, intent: f.intent }) === null,
    mayAccept: !!f.into && dissolveAcceptRefusal({ uid, keepsInto, tree: f.tree, into: f.into, intent: f.intent, accepterKeepsNow }) === null,
    mayWithdraw: dissolveWithdrawRefusal({ uid, keeps, keepsInto, tree: f.tree, intent: f.intent }) === null,
    maySeal: sealRefusal === null,
    sealWaitsFor: keeps ? sealRefusal : null,
  };
};

// THE TWO ENDINGS A TREE'S MENU MAY OFFER THIS READER. A tree with a story dissolves; a bare one
// (and, for now, a bed and a secret tree) is deleted; staff's mend may delete a living tree that
// is not bare. Never both for a keeper: where the law lets a keeper delete, there is no story to
// dissolve — a bare tree is offered the delete alone.
export interface TreeEndingFacts {
  uid: string | null;
  keeps: boolean;
  staff: boolean;
  tree: DissolveTreeFacts;
  standing: boolean;                        // an intent already stands on the tree
  bare: TreeBareFacts;
  known: boolean;                           // every fact of bareness has been read (the circle, the grounds, the Light Houses)
}
export const treeEndingsOf = (f: TreeEndingFacts): { dissolve: boolean; remove: boolean } => {
  const uid = f.uid || '';
  const remove = treeDeleteRefusal({ uid, keeps: f.keeps, staff: f.staff, tree: f.tree, bare: f.bare }) === null;
  const keeperMayDelete = treeDeleteRefusal({ uid, keeps: f.keeps, staff: false, tree: f.tree, bare: f.bare }) === null;
  return {
    // Until the facts are read the menu offers a keeper neither ending: a bare tree must not be
    // offered the dissolution for a moment and the delete the next.
    dissolve: !!uid && f.keeps && f.known && !f.standing && !keeperMayDelete && dissolveKindRefusal(f.tree) === null,
    remove,
  };
};

// WHAT IS ASKED OF A KEEPER, read off a tree's own document (the reader's profile says it):
//   · consentAsked — a dissolution stands open on a living tree and this hand has not said yes.
//     The caller passes only trees the reader keeps: the keeping is not judged here.
//   · knockWaits   — an intent still names this tree as its receiver and no keeper has answered.
export const consentAsked = (uid: string | null | undefined, tree: { dissolvedAt?: unknown; dissolving?: unknown }): boolean => {
  if (!uid || dissolvedAtMsOf(tree.dissolvedAt) !== null) return false;
  const intent = readDissolvingIntent(tree.dissolving);
  return !!intent && !Object.hasOwn(intent.consents, uid);
};
//     A yes given by one who no longer keeps the receiving tree is no yes (the law's accepterKeepsNow).
export const knockWaits = (intent: DissolvingIntent | null, intoId: string, intoKeeperUids: readonly string[]): boolean =>
  !!intent && !!intoId && intent.into === intoId && !(!!intent.acceptedBy && intoKeeperUids.includes(intent.acceptedBy));

// THE LAW'S FACTS OF A TREE, from a tree as a hand reads it.
export const dissolveFactsOf = (tree: { id: string; treeType?: string | null; visibility?: string | null; dissolvedAt?: unknown }): { id: string } & DissolveTreeFacts => ({
  id: tree.id, treeType: tree.treeType ?? null, visibility: tree.visibility ?? null, dissolvedAtMs: dissolvedAtMsOf(tree.dissolvedAt),
});

// WHAT THE LAW ASKS OF A BARE TREE, from what a page has read. Anything the page has not read
// (null) becomes a fact that is never bare: NaN for a count, true for the Light House.
// `circleMembers` are the guardians, stewards and observers; a keeper among them is not counted.
export const treeBareFactsOf = (f: {
  blockHeight: unknown; keeperUids: readonly string[] | null; circleMembers: readonly string[] | null; grounds: number | null;
  communityId?: string | null; holdsLightHouse: boolean | null;
}): TreeBareFacts => ({
  blockHeight: chainHeightOf(f.blockHeight),
  otherKeepers: f.keeperUids ? Math.max(0, new Set(f.keeperUids).size - 1) : NaN,
  circle: f.keeperUids && f.circleMembers ? new Set(f.circleMembers.filter(u => u && !f.keeperUids!.includes(u))).size : NaN,
  grounds: f.grounds ?? NaN,
  hasCircleCommunity: !!f.communityId,
  holdsLightHouse: f.holdsLightHouse ?? true,
});

// A KNOCK AT THE RECEIVING TREE, for one reader of that tree's page: has a keeper of it said yes,
// may this reader receive it, may they decline it. The law's own judgment (the accept and the
// withdrawal), read from the receiving side — the knocking tree's keepers are not asked here.
export interface KnockFaceFacts {
  uid: string | null;
  nowMs: number;
  tree: { id: string } & DissolveTreeFacts;      // the tree that knocks
  intent: DissolvingIntent | null;               // its intent, as this reader read it
  into: { id: string } & DissolveTreeFacts;      // the tree whose page this is
  intoKeeperUids: readonly string[];
}
export const knockFaceOf = (f: KnockFaceFacts): { heirSaidYes: boolean; mayAccept: boolean; mayDecline: boolean } => {
  if (!f.intent || f.intent.into !== f.into.id) return { heirSaidYes: false, mayAccept: false, mayDecline: false };
  const face = dissolutionFaceOf({ uid: f.uid, nowMs: f.nowMs, tree: f.tree, intent: f.intent, keeperUids: [], into: f.into, intoKeeperUids: f.intoKeeperUids });
  return { heirSaidYes: face.heirSaidYes, mayAccept: face.mayAccept, mayDecline: face.mayWithdraw };
};

// THE TREES A READER KEEPS THAT COULD DISSOLVE INTO THIS ONE — each with the law's reason when it
// cannot enter it. A tree that may not dissolve at all (a bed, a secret tree, a dissolved one) or
// that already stands open to a dissolution is not listed; nothing is listed when the receiving
// tree cannot receive (dissolved, a bed, a secret tree).
export const treesToDissolveInto = <T extends { id: string; treeType?: string | null; visibility?: string | null; dissolvedAt?: unknown; dissolving?: unknown }>(
  kept: readonly T[], into: { id: string; treeType?: string | null; visibility?: string | null; dissolvedAt?: unknown },
): { tree: T; refusal: DomainKey | null }[] => {
  const receiver = dissolveFactsOf(into);
  if (receiver.dissolvedAtMs !== null || receiver.treeType === 'BED' || receiver.treeType === 'SECRET') return [];
  return kept
    .filter(tr => tr.id !== into.id && dissolveKindRefusal(dissolveFactsOf(tr)) === null && readDissolvingIntent(tr.dissolving) === null)
    .map(tr => ({ tree: tr, refusal: dissolveIntoRefusal(dissolveFactsOf(tr), receiver) }));
};

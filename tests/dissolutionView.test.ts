import { describe, it, expect } from 'vitest';
import {
  dissolutionFaceOf, treeEndingsOf, consentAsked, knockWaits, knockFaceOf, treesToDissolveInto, dissolveFactsOf, treeBareFactsOf,
  type DissolutionFaceFacts, type TreeEndingFacts,
} from '../src/domain/views/dissolution';
import { DISSOLVE_WINDOW_MS, dissolvingIntentOf, type DissolvingIntent, type TreeBareFacts } from '../src/domain/dissolution';

// WHAT A FACE OFFERS OF A DISSOLUTION (domain/views/dissolution) — the law's own judgments, read
// for one reader. These tests hold that the face offers a hand exactly where the law would let it
// pass, and nothing where it would not.

const T0 = 1_800_000_000_000;
const HOUR = 3600_000;
const A = { id: 'a', treeType: 'LIFETREE', visibility: 'public', dissolvedAtMs: null };
const B = { id: 'b', treeType: 'LIFETREE', visibility: 'public', dissolvedAtMs: null };

const intentOf = (over: Partial<DissolvingIntent> = {}): DissolvingIntent =>
  ({ ...dissolvingIntentOf({ uid: 'k1', reason: 'died', into: null, nowMs: T0 }), ...over });

const facts = (over: Partial<DissolutionFaceFacts> = {}): DissolutionFaceFacts => ({
  uid: 'k1', nowMs: T0, tree: A, intent: intentOf(), keeperUids: ['k1'], into: null, intoKeeperUids: [], ...over,
});

describe('an open dissolution, as one reader sees it', () => {
  it('into the wind with one keeper: the opener has said yes, the seal waits seventy-two hours', () => {
    const face = dissolutionFaceOf(facts());
    expect(face.toTheWind).toBe(true);
    expect(face.said).toEqual([{ uid: 'k1', atMs: T0 }]);
    expect(face.waiting).toEqual([]);
    expect(face.readyAtMs).toBe(T0 + DISSOLVE_WINDOW_MS);
    expect(face.mayConsent).toBe(false);          // their yes is given
    expect(face.maySeal).toBe(false);
    expect(face.sealWaitsFor).toBe('dissolve_window_open');
    expect(face.mayWithdraw).toBe(true);
    expect(face.mayAccept).toBe(false);           // the wind has no receiver
  });

  it('the seal opens at the moment the window ends, not one millisecond before', () => {
    const at = T0 + DISSOLVE_WINDOW_MS;
    expect(dissolutionFaceOf(facts({ nowMs: at - 1 })).maySeal).toBe(false);
    const face = dissolutionFaceOf(facts({ nowMs: at }));
    expect(face.maySeal).toBe(true);
    expect(face.sealWaitsFor).toBeNull();
  });

  it('a second keeper is waited for, is offered their yes, and holds the seal shut until they give it', () => {
    const two = facts({ keeperUids: ['k1', 'k2'], nowMs: T0 + 100 * HOUR });
    const opener = dissolutionFaceOf(two);
    expect(opener.waiting).toEqual(['k2']);
    expect(opener.readyAtMs).toBeNull();
    expect(opener.maySeal).toBe(false);
    expect(opener.sealWaitsFor).toBe('dissolve_waiting_keepers');
    const second = dissolutionFaceOf({ ...two, uid: 'k2' });
    expect(second.mayConsent).toBe(true);
    expect(second.mayWithdraw).toBe(true);
    // Once both have said yes the window runs from the LATER yes.
    const both = dissolutionFaceOf(facts({ keeperUids: ['k1', 'k2'], intent: intentOf({ consents: { k1: T0, k2: T0 + 5 * HOUR } }) }));
    expect(both.said.map(s => s.uid)).toEqual(['k1', 'k2']);
    expect(both.readyAtMs).toBe(T0 + 5 * HOUR + DISSOLVE_WINDOW_MS);
  });

  it('a yes left by one who no longer keeps the tree counts for nothing and is not shown', () => {
    const face = dissolutionFaceOf(facts({ keeperUids: ['k2'], uid: 'k2', intent: intentOf({ consents: { k1: T0 } }) }));
    expect(face.said).toEqual([]);
    expect(face.waiting).toEqual(['k2']);
    expect(face.mayConsent).toBe(true);
  });

  it('a stranger and a signed-out reader are offered nothing', () => {
    for (const uid of ['stranger', null]) {
      const face = dissolutionFaceOf(facts({ uid, nowMs: T0 + 100 * HOUR }));
      expect([face.mayConsent, face.mayAccept, face.mayWithdraw, face.maySeal]).toEqual([false, false, false, false]);
      expect(face.sealWaitsFor).toBeNull();     // the reason is a keeper's to read
    }
  });

  describe('into another tree', () => {
    const into = facts({ intent: intentOf({ into: 'b', reason: 'given' }), into: B, intoKeeperUids: ['h1'] });

    it('the receiving keeper is offered the yes and the stop; the dissolving keeper is not offered the receiver\'s yes', () => {
      const heir = dissolutionFaceOf({ ...into, uid: 'h1' });
      expect(heir.mayAccept).toBe(true);
      expect(heir.mayWithdraw).toBe(true);
      expect(heir.mayConsent).toBe(false);
      expect(heir.maySeal).toBe(false);
      const keeper = dissolutionFaceOf(into);
      expect(keeper.mayAccept).toBe(false);
      expect(keeper.heirSaidYes).toBe(false);
      expect(keeper.readyAtMs).toBeNull();
      expect(dissolutionFaceOf({ ...into, nowMs: T0 + 100 * HOUR }).sealWaitsFor).toBe('dissolve_waiting_heir');
    });

    it('the window runs from the receiver\'s yes when it is the last', () => {
      const accepted = { ...into, intent: intentOf({ into: 'b', reason: 'given', acceptedBy: 'h1', acceptedAtMs: T0 + 10 * HOUR }) };
      const face = dissolutionFaceOf(accepted);
      expect(face.heirSaidYes).toBe(true);
      expect(face.readyAtMs).toBe(T0 + 10 * HOUR + DISSOLVE_WINDOW_MS);
      expect(dissolutionFaceOf({ ...accepted, uid: 'h1' }).mayAccept).toBe(false);   // already said
      expect(dissolutionFaceOf({ ...accepted, nowMs: T0 + 10 * HOUR + DISSOLVE_WINDOW_MS }).maySeal).toBe(true);
    });

    it('a receiver\'s yes whose giver has left the keeping no longer stands: no moment is shown, another keeper may give theirs', () => {
      const left = { ...into, intoKeeperUids: ['h2'], nowMs: T0 + 200 * HOUR,
        intent: intentOf({ into: 'b', reason: 'given', acceptedBy: 'h1', acceptedAtMs: T0 + HOUR }) };
      const face = dissolutionFaceOf(left);
      expect(face.heirSaidYes).toBe(false);
      expect(face.readyAtMs).toBeNull();
      expect(face.maySeal).toBe(false);
      expect(dissolutionFaceOf({ ...left, uid: 'h2' }).mayAccept).toBe(true);
    });

    it('a receiving tree this reader cannot see is never accepted or sealed from this face', () => {
      const hidden = { ...into, into: null, intoKeeperUids: [], nowMs: T0 + 200 * HOUR,
        intent: intentOf({ into: 'b', reason: 'given', acceptedBy: 'h1', acceptedAtMs: T0 + HOUR }) };
      const face = dissolutionFaceOf(hidden);
      expect(face.toTheWind).toBe(false);
      expect(face.mayAccept).toBe(false);
      expect(face.maySeal).toBe(false);
      expect(face.mayWithdraw).toBe(true);    // the dissolving tree's keeper may always stop it
    });

    it('a receiving tree that has itself dissolved closes the receiver\'s yes', () => {
      const gone = { ...into, uid: 'h1', into: { ...B, dissolvedAtMs: T0 } };
      expect(dissolutionFaceOf(gone).mayAccept).toBe(false);
    });
  });
});

describe('the two endings a tree\'s menu offers', () => {
  const BARE: TreeBareFacts = { blockHeight: 0, otherKeepers: 0, circle: 0, grounds: 0, hasCircleCommunity: false, holdsLightHouse: false };
  const ending = (over: Partial<TreeEndingFacts> = {}): TreeEndingFacts =>
    ({ uid: 'k1', keeps: true, staff: false, tree: A, standing: false, bare: BARE, known: true, ...over });

  it('a bare tree is deleted, never dissolved: it was only an act', () => {
    expect(treeEndingsOf(ending())).toEqual({ dissolve: false, remove: true });
  });

  it('a tree with a story dissolves and is not deleted — one block is a story, and so is one guardian', () => {
    expect(treeEndingsOf(ending({ bare: { ...BARE, blockHeight: 1 } }))).toEqual({ dissolve: true, remove: false });
    expect(treeEndingsOf(ending({ bare: { ...BARE, circle: 1 } }))).toEqual({ dissolve: true, remove: false });
    expect(treeEndingsOf(ending({ bare: { ...BARE, grounds: 1 } }))).toEqual({ dissolve: true, remove: false });
  });

  it('what the page has not read yet is not a count of nothing: an unread tree is offered neither ending', () => {
    expect(treeEndingsOf(ending({ known: false, bare: { ...BARE, otherKeepers: NaN } }))).toEqual({ dissolve: false, remove: false });
    expect(treeEndingsOf(ending({ known: false, bare: { ...BARE, grounds: NaN } }))).toEqual({ dissolve: false, remove: false });
    // A bare tree whose facts are still being read is not offered the dissolution for a moment.
    expect(treeEndingsOf(ending({ known: false, bare: { ...BARE, holdsLightHouse: true } }))).toEqual({ dissolve: false, remove: false });
    // Staff's mend of a living tree asks no bareness, read or unread.
    expect(treeEndingsOf(ending({ known: false, keeps: false, staff: true, bare: { ...BARE, circle: NaN } }))).toEqual({ dissolve: false, remove: true });
  });

  it('an open dissolution is not opened twice', () => {
    expect(treeEndingsOf(ending({ standing: true, bare: { ...BARE, blockHeight: 3 } })).dissolve).toBe(false);
  });

  it('a dissolved tree is offered neither, to a keeper and to staff alike', () => {
    const gone = { ...A, dissolvedAtMs: T0 };
    expect(treeEndingsOf(ending({ tree: gone, bare: { ...BARE, blockHeight: 3 } }))).toEqual({ dissolve: false, remove: false });
    expect(treeEndingsOf(ending({ tree: gone, staff: true, keeps: false }))).toEqual({ dissolve: false, remove: false });
  });

  it('staff may delete a living tree with a story; staff who do not keep it are not offered its dissolution', () => {
    expect(treeEndingsOf(ending({ keeps: false, staff: true, bare: { ...BARE, blockHeight: 5 } }))).toEqual({ dissolve: false, remove: true });
    // A keeper who is also staff is offered both: the story's ending, and the mend.
    expect(treeEndingsOf(ending({ staff: true, bare: { ...BARE, blockHeight: 5 } }))).toEqual({ dissolve: true, remove: true });
  });

  it('a secret tree and a bed keep the delete they had and are never offered a dissolution', () => {
    for (const treeType of ['SECRET', 'BED']) {
      expect(treeEndingsOf(ending({ tree: { ...A, treeType }, bare: { ...BARE, blockHeight: 9 } }))).toEqual({ dissolve: false, remove: true });
    }
  });

  it('a stranger and a signed-out reader are offered nothing', () => {
    expect(treeEndingsOf(ending({ keeps: false, bare: { ...BARE, blockHeight: 2 } }))).toEqual({ dissolve: false, remove: false });
    expect(treeEndingsOf(ending({ uid: null, bare: { ...BARE, blockHeight: 2 } }))).toEqual({ dissolve: false, remove: false });
  });
});

describe('what is asked of a keeper (the profile\'s telling)', () => {
  const open = dissolvingIntentOf({ uid: 'chen', reason: 'completed', into: 'heir', nowMs: T0 });
  it('asks a keeper who has not said yes, on a living tree with an intent', () => {
    expect(consentAsked('ana', { dissolving: open })).toBe(true);
  });
  it('does not ask the one who opened it, nor one who has said yes', () => {
    expect(consentAsked('chen', { dissolving: open })).toBe(false);
    expect(consentAsked('ana', { dissolving: { ...open, consents: { ...open.consents, ana: T0 + 1 } } })).toBe(false);
  });
  it('asks no one without an intent, on a dissolved tree, or signed out', () => {
    expect(consentAsked('ana', {})).toBe(false);
    expect(consentAsked('ana', { dissolving: open, dissolvedAt: T0 })).toBe(false);
    expect(consentAsked(null, { dissolving: open })).toBe(false);
  });
  it('reads a name that only looks like a key as its own', () => {
    expect(consentAsked('toString', { dissolving: open })).toBe(true);
  });
  it('a knock waits while the intent names this tree and no keeper has answered', () => {
    expect(knockWaits(open, 'heir', ['bakr'])).toBe(true);
    expect(knockWaits(open, 'other', ['bakr'])).toBe(false);
    expect(knockWaits({ ...open, acceptedBy: 'bakr', acceptedAtMs: T0 + 5 }, 'heir', ['bakr'])).toBe(false);
    expect(knockWaits({ ...open, into: null }, 'heir', ['bakr'])).toBe(false);
    expect(knockWaits(null, 'heir', ['bakr'])).toBe(false);
  });
  it('a yes from one who no longer keeps the receiving tree is no yes: the knock waits again', () => {
    expect(knockWaits({ ...open, acceptedBy: 'left', acceptedAtMs: T0 + 5 }, 'heir', ['bakr'])).toBe(true);
  });
});

describe('a knock at the receiving tree (the row on its page)', () => {
  const knocking = { id: 'a', treeType: 'LIFETREE', visibility: 'public', dissolvedAtMs: null };
  const heir = { id: 'heir', treeType: 'LIFETREE', visibility: 'public', dissolvedAtMs: null };
  const open = dissolvingIntentOf({ uid: 'chen', reason: 'given', into: 'heir', nowMs: T0 });
  const knock = (over: Partial<Parameters<typeof knockFaceOf>[0]> = {}) =>
    knockFaceOf({ uid: 'bakr', nowMs: T0 + 1, tree: knocking, intent: open, into: heir, intoKeeperUids: ['bakr'], ...over });

  it('a keeper of the receiving tree may receive it or decline it', () => {
    expect(knock()).toEqual({ heirSaidYes: false, mayAccept: true, mayDecline: true });
  });
  it('once a present keeper has said yes there is nothing to receive; it may still be declined', () => {
    const said = { ...open, acceptedBy: 'bakr', acceptedAtMs: T0 + 5 };
    expect(knock({ intent: said })).toEqual({ heirSaidYes: true, mayAccept: false, mayDecline: true });
  });
  it('a yes from one who left the keeping is no yes: another keeper may give it', () => {
    const stale = { ...open, acceptedBy: 'left', acceptedAtMs: T0 + 5 };
    expect(knock({ intent: stale })).toEqual({ heirSaidYes: false, mayAccept: true, mayDecline: true });
  });
  it('a reader who does not keep the receiving tree is offered nothing', () => {
    expect(knock({ uid: 'stranger' })).toEqual({ heirSaidYes: false, mayAccept: false, mayDecline: false });
    expect(knock({ uid: null })).toEqual({ heirSaidYes: false, mayAccept: false, mayDecline: false });
  });
  it('a receiving tree that has dissolved, or either tree gone private, receives nothing (the law refuses the yes)', () => {
    expect(knock({ into: { ...heir, dissolvedAtMs: T0 } }).mayAccept).toBe(false);
    expect(knock({ into: { ...heir, visibility: 'private' } }).mayAccept).toBe(false);
    expect(knock({ tree: { ...knocking, visibility: 'private' } }).mayAccept).toBe(false);
  });
  it('an intent that no longer names this tree is no knock here', () => {
    expect(knock({ intent: { ...open, into: 'elsewhere' } })).toEqual({ heirSaidYes: false, mayAccept: false, mayDecline: false });
    expect(knock({ intent: null })).toEqual({ heirSaidYes: false, mayAccept: false, mayDecline: false });
  });
});

describe('the trees a reader keeps that could dissolve into this one (the menu\'s door)', () => {
  const tree = (id: string, over: Record<string, unknown> = {}) => ({ id, treeType: 'LIFETREE', visibility: 'public', ...over });
  const into = tree('heir');
  it('lists each kept tree with the law\'s reason when it cannot enter', () => {
    const list = treesToDissolveInto([tree('a'), tree('p', { visibility: 'private' })], into);
    expect(list.map(m => [m.tree.id, m.refusal])).toEqual([['a', null], ['p', 'dissolve_private_heir']]);
  });
  it('never lists the receiving tree itself, a tree that cannot dissolve, or one already dissolving', () => {
    const open = dissolvingIntentOf({ uid: 'k', reason: 'completed', into: null, nowMs: T0 });
    const list = treesToDissolveInto([
      tree('heir'), tree('bed', { treeType: 'BED' }), tree('s', { treeType: 'SECRET' }), tree('gone', { dissolvedAt: T0 }), tree('opening', { dissolving: open }),
    ], into);
    expect(list).toEqual([]);
  });
  it('lists nothing when the receiving tree cannot receive', () => {
    expect(treesToDissolveInto([tree('a')], tree('heir', { dissolvedAt: T0 }))).toEqual([]);
    expect(treesToDissolveInto([tree('a')], tree('heir', { treeType: 'BED' }))).toEqual([]);
    expect(treesToDissolveInto([tree('a')], tree('heir', { treeType: 'SECRET' }))).toEqual([]);
  });
});

describe('the facts a page hands the law', () => {
  it('dissolveFactsOf reads the stored end once, and absent fields as absent', () => {
    expect(dissolveFactsOf({ id: 'a' })).toEqual({ id: 'a', treeType: null, visibility: null, dissolvedAtMs: null });
    expect(dissolveFactsOf({ id: 'a', treeType: 'GUARDED', visibility: 'node', dissolvedAt: T0 })).toEqual({ id: 'a', treeType: 'GUARDED', visibility: 'node', dissolvedAtMs: T0 });
  });
  it('treeBareFactsOf counts the circle beyond the keepers, each being once', () => {
    const facts = treeBareFactsOf({ blockHeight: 0, keeperUids: ['anchor', 'k2'], circleMembers: ['anchor', 'g1', 'g1', 's1'], grounds: 0, holdsLightHouse: false });
    expect(facts).toEqual({ blockHeight: 0, otherKeepers: 1, circle: 2, grounds: 0, hasCircleCommunity: false, holdsLightHouse: false });
  });
  it('a guarded tree\'s planter, its first guardian, is not counted against it', () => {
    expect(treeBareFactsOf({ blockHeight: 0, keeperUids: ['anchor'], circleMembers: ['anchor'], grounds: 0, holdsLightHouse: false }).circle).toBe(0);
  });
  it('whatever the page has not read is never bare', () => {
    const unread = treeBareFactsOf({ blockHeight: 0, keeperUids: null, circleMembers: null, grounds: null, holdsLightHouse: null });
    expect(Number.isNaN(unread.otherKeepers)).toBe(true);
    expect(Number.isNaN(unread.circle)).toBe(true);
    expect(Number.isNaN(unread.grounds)).toBe(true);
    expect(unread.holdsLightHouse).toBe(true);
    expect(treeBareFactsOf({ blockHeight: 0, keeperUids: ['a'], circleMembers: [], grounds: 0, communityId: 'c1', holdsLightHouse: false }).hasCircleCommunity).toBe(true);
  });
});

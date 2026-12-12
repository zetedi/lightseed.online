import { describe, it, expect } from 'vitest';
import {
  DISSOLVED_INTO, DISSOLVE_REQUEST, DISSOLVE_WINDOW_MS, DISSOLVE_REASONS,
  treeLives, dissolveKindRefusal, dissolveIntoRefusal, dissolveOpenRefusal, dissolvingIntentOf,
  dissolveConsentRefusal, dissolveAcceptRefusal, dissolveWithdrawRefusal, dissolveWaitingKeepers,
  dissolveReadyAtMs, dissolveSealRefusal, dissolveLastBlockOf, dissolveCarryingBlockOf, dissolveBlockVisibility,
  dissolutionLeavesTreeless, treeIsBare, treeDeleteRefusal,
  dissolvedAtMsOf, chainHeightOf, chainIsOpen, readDissolvingIntent, dissolveProse,
  type DissolvingIntent, type DissolveOpenFacts, type DissolveSealFacts, type TreeBareFacts,
} from '../src/domain/dissolution';
import { VETO_WINDOW_MS } from '../src/domain/guardianVeto';
import { groundTreeLives, groundRefusal } from '../src/domain/grounding';
import { isLivingLifetree } from '../src/domain/guardianship';
import { isCoHeld, unmintRefusal, STAFF_OVERRIDABLE_REFUSALS } from '../src/domain/unmint';
import { DOMAIN_KEYS } from '../src/domain/words';
import { judgeBlockBirth } from '../src/domain/chain/birth';
import { judgeOfferingAccept } from '../src/domain/offering';
import { judgeAlignmentAcceptance } from '../src/domain/alignment';
import { seedDissolutionCommand } from '../src/domain/seedOrgans.mjs';
import { seedRequest } from '../src/domain/seedRequest.mjs';
import { linkFromIsUid } from '../src/domain/bundle';
import { BLOCK_CONTENT_FIELDS } from '../src/domain/chain/verify';

// THE DISSOLUTION (2026-12-11): a tree ends by the will of all its keepers, into another tree or
// into the wind. What ends is its agency, never its story.

const HOUR = 3600 * 1000;
const T0 = Date.UTC(2026, 11, 11, 12);
const mahameru = { id: 'mahameru', treeType: 'LIFETREE', visibility: 'public', dissolvedAtMs: null };
const phoenix = { id: 'phoenix', treeType: 'LIFETREE', visibility: 'public', dissolvedAtMs: null };

const intent = (over: Partial<DissolvingIntent> = {}): DissolvingIntent => ({
  into: 'phoenix', reason: 'died', openedBy: 'ana', openedAtMs: T0,
  consents: { ana: T0 }, acceptedBy: null, acceptedAtMs: null, ...over,
});

describe('the living gate has one home', () => {
  it('a tree lives until it has dissolved', () => {
    expect(treeLives({})).toBe(true);
    expect(treeLives({ dissolvedAtMs: null })).toBe(true);
    expect(treeLives({ dissolvedAtMs: T0 })).toBe(false);
  });
  it('the ground and guardianship ask the same gate', () => {
    expect(groundTreeLives({ dissolvedAtMs: T0 })).toBe(false);
    expect(groundRefusal({ treeType: 'LIFETREE', dissolvedAtMs: T0 }, {})).toBe('ground_tree_gone');
    expect(isLivingLifetree({ treeType: 'LIFETREE', dissolvedAtMs: null })).toBe(true);
    expect(isLivingLifetree({ treeType: 'LIFETREE', dissolvedAtMs: T0 })).toBe(false);
  });
  it('the window is the guardians’ seventy-two hours', () => {
    expect(DISSOLVE_WINDOW_MS).toBe(VETO_WINDOW_MS);
    expect(DISSOLVE_WINDOW_MS).toBe(72 * HOUR);
  });
});

describe('which tree may dissolve, and into which', () => {
  it('a lifetree and a guarded tree may; a tree with no kind is a lifetree', () => {
    expect(dissolveKindRefusal(mahameru)).toBeNull();
    expect(dissolveKindRefusal({ treeType: 'GUARDED' })).toBeNull();
    expect(dissolveKindRefusal({})).toBeNull();
  });
  it('a bed and a secret tree do not dissolve yet, and nothing dissolves twice', () => {
    expect(dissolveKindRefusal({ treeType: 'BED' })).toBe('dissolve_bed');
    expect(dissolveKindRefusal({ treeType: 'SECRET' })).toBe('dissolve_secret');
    expect(dissolveKindRefusal({ ...mahameru, dissolvedAtMs: T0 })).toBe('dissolve_already');
  });
  it('never into itself, a bed, a secret tree, or a tree that has dissolved', () => {
    expect(dissolveIntoRefusal(mahameru, phoenix)).toBeNull();
    expect(dissolveIntoRefusal(mahameru, { ...phoenix, treeType: 'GUARDED' })).toBeNull();
    expect(dissolveIntoRefusal(mahameru, { ...mahameru })).toBe('dissolve_into_self');
    expect(dissolveIntoRefusal(mahameru, { ...phoenix, id: '' })).toBe('dissolve_into_self');
    expect(dissolveIntoRefusal(mahameru, { ...phoenix, treeType: 'BED' })).toBe('dissolve_into_kind');
    expect(dissolveIntoRefusal(mahameru, { ...phoenix, treeType: 'SECRET' })).toBe('dissolve_into_kind');
    expect(dissolveIntoRefusal(mahameru, { ...phoenix, dissolvedAtMs: T0 })).toBe('dissolve_into_gone');
  });
  it('nothing private dissolves into another: the link would tell', () => {
    expect(dissolveIntoRefusal({ ...mahameru, visibility: 'private' }, phoenix)).toBe('dissolve_private_heir');
    expect(dissolveIntoRefusal(mahameru, { ...phoenix, visibility: 'private' })).toBe('dissolve_private_heir');
    expect(dissolveIntoRefusal(mahameru, { ...phoenix, visibility: 'privat' })).toBe('dissolve_private_heir'); // a typo never opens
    expect(dissolveIntoRefusal({ ...mahameru, visibility: 'node' }, phoenix)).toBeNull();
    expect(dissolveIntoRefusal(mahameru, { ...phoenix, visibility: 'node' })).toBeNull();
  });
});

describe('the opening', () => {
  const open = (over: Partial<DissolveOpenFacts> = {}): DissolveOpenFacts =>
    ({ uid: 'ana', keeps: true, tree: mahameru, standing: false, reason: 'died', into: phoenix, ...over });

  it('a keeper opens, into a tree or into the wind', () => {
    expect(dissolveOpenRefusal(open())).toBeNull();
    expect(dissolveOpenRefusal(open({ into: null }))).toBeNull();
    expect(dissolveOpenRefusal(open({ into: null, reason: 'completed' }))).toBeNull();
    // a private tree returns to the wind
    expect(dissolveOpenRefusal(open({ tree: { ...mahameru, visibility: 'private' }, into: null }))).toBeNull();
  });
  it('only a keeper, only once, only with a reason', () => {
    expect(dissolveOpenRefusal(open({ keeps: false }))).toBe('dissolve_keeper_only');
    expect(dissolveOpenRefusal(open({ uid: '' }))).toBe('dissolve_keeper_only');
    expect(dissolveOpenRefusal(open({ standing: true }))).toBe('dissolve_already_open');
    expect(dissolveOpenRefusal(open({ reason: 'bored' }))).toBe('dissolve_reason');
    expect(dissolveOpenRefusal(open({ reason: undefined }))).toBe('dissolve_reason');
  });
  it('a tree that is given needs a tree to receive it', () => {
    expect(dissolveOpenRefusal(open({ reason: 'given', into: null }))).toBe('dissolve_given_needs_heir');
    expect(dissolveOpenRefusal(open({ reason: 'given' }))).toBeNull();
  });
  it('the kind and the receiver are judged at the opening', () => {
    expect(dissolveOpenRefusal(open({ tree: { ...mahameru, treeType: 'BED' } }))).toBe('dissolve_bed');
    expect(dissolveOpenRefusal(open({ tree: { ...mahameru, dissolvedAtMs: 1 } }))).toBe('dissolve_already');
    expect(dissolveOpenRefusal(open({ into: { ...phoenix, dissolvedAtMs: 1 } }))).toBe('dissolve_into_gone');
    expect(dissolveOpenRefusal(open({ tree: { ...mahameru, visibility: 'private' } }))).toBe('dissolve_private_heir');
  });
  it('the opener’s own yes is the first, and no one else’s is written', () => {
    expect(dissolvingIntentOf({ uid: 'ana', reason: 'died', into: 'phoenix', nowMs: T0 })).toEqual({
      into: 'phoenix', reason: 'died', openedBy: 'ana', openedAtMs: T0, consents: { ana: T0 }, acceptedBy: null, acceptedAtMs: null,
    });
    expect(dissolvingIntentOf({ uid: 'ana', reason: 'completed', into: null, nowMs: T0 }).into).toBeNull();
  });
});

describe('every keeper says their own yes', () => {
  it('a keeper who has not yet spoken may', () => {
    expect(dissolveConsentRefusal({ uid: 'ben', keeps: true, tree: mahameru, intent: intent() })).toBeNull();
  });
  it('not a stranger, not twice, not without an intent, not after the end', () => {
    expect(dissolveConsentRefusal({ uid: 'eve', keeps: false, tree: mahameru, intent: intent() })).toBe('dissolve_keeper_only');
    expect(dissolveConsentRefusal({ uid: 'ana', keeps: true, tree: mahameru, intent: intent() })).toBe('dissolve_already_consented');
    expect(dissolveConsentRefusal({ uid: 'ben', keeps: true, tree: mahameru, intent: null })).toBe('dissolve_not_open');
    expect(dissolveConsentRefusal({ uid: 'ben', keeps: true, tree: { ...mahameru, dissolvedAtMs: 1 }, intent: intent() })).toBe('dissolve_already');
  });
  it('who is still waited for is asked of the keepers the tree has now', () => {
    expect(dissolveWaitingKeepers(intent(), ['ana', 'ben', 'cy'])).toEqual(['ben', 'cy']);
    expect(dissolveWaitingKeepers(intent({ consents: { ana: T0, ben: T0, gone: T0 } }), ['ana', 'ben', 'ana'])).toEqual([]);
  });
});

describe('the receiver’s yes', () => {
  const accept = (over = {}) => ({ uid: 'pia', keepsInto: true, tree: mahameru, into: phoenix, intent: intent(), accepterKeepsNow: false, ...over });

  it('one keeper of the receiving tree says yes', () => {
    expect(dissolveAcceptRefusal(accept())).toBeNull();
  });
  it('only a keeper of that tree, only for the intent that names it', () => {
    expect(dissolveAcceptRefusal(accept({ keepsInto: false }))).toBe('dissolve_accept_keeper_only');
    expect(dissolveAcceptRefusal(accept({ intent: null }))).toBe('dissolve_not_open');
    expect(dissolveAcceptRefusal(accept({ intent: intent({ into: 'another' }) }))).toBe('dissolve_not_open');
    expect(dissolveAcceptRefusal(accept({ intent: intent({ into: null }) }))).toBe('dissolve_not_open');
  });
  it('a standing yes is not said twice; a yes whose hand has left may be given anew', () => {
    const said = intent({ acceptedBy: 'pia', acceptedAtMs: T0 });
    expect(dissolveAcceptRefusal(accept({ uid: 'quinn', intent: said, accepterKeepsNow: true }))).toBe('dissolve_already_accepted');
    expect(dissolveAcceptRefusal(accept({ uid: 'quinn', intent: said, accepterKeepsNow: false }))).toBeNull();
  });
  it('a yes with no readable moment is no yes: it is given anew, never left waiting for ever', () => {
    const damaged = intent({ acceptedBy: 'pia', acceptedAtMs: null });
    expect(dissolveAcceptRefusal(accept({ uid: 'pia', intent: damaged, accepterKeepsNow: true }))).toBeNull();
  });
  it('both trees are judged again at the yes', () => {
    expect(dissolveAcceptRefusal(accept({ tree: { ...mahameru, dissolvedAtMs: 1 } }))).toBe('dissolve_already');
    expect(dissolveAcceptRefusal(accept({ into: { ...phoenix, visibility: 'private' } }))).toBe('dissolve_private_heir');
    expect(dissolveAcceptRefusal(accept({ into: { ...phoenix, dissolvedAtMs: 1 } }))).toBe('dissolve_into_gone');
  });
});

describe('a withdrawal ends the intent whole', () => {
  it('any keeper of either tree may stop it', () => {
    expect(dissolveWithdrawRefusal({ uid: 'ben', keeps: true, keepsInto: false, tree: mahameru, intent: intent() })).toBeNull();
    expect(dissolveWithdrawRefusal({ uid: 'pia', keeps: false, keepsInto: true, tree: mahameru, intent: intent() })).toBeNull();
  });
  it('no one else, and nothing where no intent stands', () => {
    expect(dissolveWithdrawRefusal({ uid: 'eve', keeps: false, keepsInto: false, tree: mahameru, intent: intent() })).toBe('dissolve_withdraw_not_yours');
    expect(dissolveWithdrawRefusal({ uid: 'ana', keeps: true, keepsInto: false, tree: mahameru, intent: null })).toBe('dissolve_not_open');
  });
  it('a hand that keeps neither tree learns nothing of its state', () => {
    for (const tree of [mahameru, { ...mahameru, dissolvedAtMs: T0 }]) for (const standing of [intent(), null])
      expect(dissolveWithdrawRefusal({ uid: 'eve', keeps: false, keepsInto: false, tree, intent: standing })).toBe('dissolve_withdraw_not_yours');
  });
  it('what is sealed is not withdrawn', () => {
    expect(dissolveWithdrawRefusal({ uid: 'ana', keeps: true, keepsInto: false, tree: { ...mahameru, dissolvedAtMs: T0 }, intent: intent() })).toBe('dissolve_already');
  });
});

describe('the window comes before the seal', () => {
  const whole = intent({ consents: { ana: T0, ben: T0 + 2 * HOUR }, acceptedBy: 'pia', acceptedAtMs: T0 + 5 * HOUR });

  it('opens seventy-two hours after the LAST needed yes', () => {
    expect(dissolveReadyAtMs(whole, ['ana', 'ben'])).toBe(T0 + 5 * HOUR + DISSOLVE_WINDOW_MS);
    // the wind waits for the keepers alone
    expect(dissolveReadyAtMs(intent({ into: null, consents: { ana: T0, ben: T0 + 2 * HOUR } }), ['ana', 'ben'])).toBe(T0 + 2 * HOUR + DISSOLVE_WINDOW_MS);
  });
  it('is not open while any yes is missing', () => {
    expect(dissolveReadyAtMs(intent(), ['ana', 'ben'])).toBeNull();
    expect(dissolveReadyAtMs(intent({ consents: { ana: T0, ben: T0 } }), ['ana', 'ben'])).toBeNull(); // the receiver has not answered
    expect(dissolveReadyAtMs(whole, [])).toBeNull();
  });
  it('a keeper who joins is waited for, and their yes moves the window', () => {
    expect(dissolveReadyAtMs(whole, ['ana', 'ben', 'cy'])).toBeNull();
    const joined = { ...whole, consents: { ...whole.consents, cy: T0 + 40 * HOUR } };
    expect(dissolveReadyAtMs(joined, ['ana', 'ben', 'cy'])).toBe(T0 + 40 * HOUR + DISSOLVE_WINDOW_MS);
  });
  it('a yes left by one who no longer keeps counts for nothing', () => {
    const late = { ...whole, consents: { ana: T0, ben: T0 + 2 * HOUR, gone: T0 + 60 * HOUR } };
    expect(dissolveReadyAtMs(late, ['ana', 'ben'])).toBe(T0 + 5 * HOUR + DISSOLVE_WINDOW_MS);
  });
});

describe('a moment is a finite number, and a yes is the keeper’s own entry', () => {
  const whole = intent({ consents: { ana: T0, ben: T0 }, acceptedBy: 'pia', acceptedAtMs: T0 });
  const early = T0 + 1;   // one millisecond after the last yes: the window is shut
  const seal = (over: Partial<DissolveSealFacts> = {}): DissolveSealFacts => ({
    uid: 'ana', keeps: true, tree: mahameru, intent: whole, keeperUids: ['ana', 'ben'],
    into: { ...phoenix, accepterKeepsNow: true }, nowMs: early, ...over,
  });
  const odd = (v: unknown) => v as number;

  it('the honest case is shut', () => {
    expect(dissolveSealRefusal(seal())).toBe('dissolve_window_open');
  });
  it('a consent written in another shape is no consent', () => {
    for (const at of [NaN, Infinity, '2026-12-11T12:00:00.000Z', { seconds: 1 }, null, undefined]) {
      const bent = { ...whole, consents: { ana: T0, ben: odd(at) } };
      expect(dissolveReadyAtMs(bent, ['ana', 'ben']), String(at)).toBeNull();
      expect(dissolveSealRefusal(seal({ intent: bent })), String(at)).toBe('dissolve_waiting_keepers');
      expect(dissolveSealRefusal(seal({ intent: bent, nowMs: T0 + 10 * DISSOLVE_WINDOW_MS })), String(at)).toBe('dissolve_waiting_keepers');
    }
  });
  it('a receiver’s yes written in another shape is no yes', () => {
    for (const at of [NaN, '2026-12-11T12:00:00.000Z', { seconds: 1 }]) {
      const bent = { ...whole, acceptedAtMs: odd(at) };
      expect(dissolveReadyAtMs(bent, ['ana', 'ben']), String(at)).toBeNull();
      expect(dissolveSealRefusal(seal({ intent: bent, nowMs: T0 + 10 * DISSOLVE_WINDOW_MS })), String(at)).toBe('dissolve_waiting_heir');
    }
  });
  it('an unreadable clock keeps the window shut', () => {
    for (const now of [NaN, undefined, '9999999999999', Infinity])
      expect(dissolveSealRefusal(seal({ nowMs: odd(now) })), String(now)).toBe('dissolve_window_open');
  });
  it('a keeper named like something every map inherits has not said yes', () => {
    for (const uid of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
      expect(dissolveWaitingKeepers(intent(), ['ana', uid])).toEqual([uid]);
      expect(dissolveConsentRefusal({ uid, keeps: true, tree: mahameru, intent: intent() })).toBeNull();
      expect(dissolveReadyAtMs(whole, ['ana', 'ben', uid])).toBeNull();
    }
  });
  it('the wind’s window stands on the keepers alone, whatever an unused field holds', () => {
    const wind = intent({ into: null, reason: 'completed', consents: { ana: T0, ben: T0 }, acceptedAtMs: odd(NaN) });
    expect(dissolveReadyAtMs(wind, ['ana', 'ben'])).toBe(T0 + DISSOLVE_WINDOW_MS);
  });
});

describe('the seal', () => {
  const whole = intent({ consents: { ana: T0, ben: T0 }, acceptedBy: 'pia', acceptedAtMs: T0 });
  const after = T0 + DISSOLVE_WINDOW_MS;
  const seal = (over: Partial<DissolveSealFacts> = {}): DissolveSealFacts => ({
    uid: 'ana', keeps: true, tree: mahameru, intent: whole, keeperUids: ['ana', 'ben'],
    into: { ...phoenix, accepterKeepsNow: true }, nowMs: after, ...over,
  });

  it('a keeper of the dissolving tree seals it once the window has passed', () => {
    expect(dissolveSealRefusal(seal())).toBeNull();
    expect(dissolveSealRefusal(seal({ uid: 'ben' }))).toBeNull();
  });
  it('not one millisecond early', () => {
    expect(dissolveSealRefusal(seal({ nowMs: after - 1 }))).toBe('dissolve_window_open');
  });
  it('the receiving keeper does not seal; no stranger does', () => {
    expect(dissolveSealRefusal(seal({ uid: 'pia', keeps: false }))).toBe('dissolve_keeper_only');
    // a hand called a keeper that the keepers' own list does not name
    expect(dissolveSealRefusal(seal({ uid: 'pia', keeps: true }))).toBe('dissolve_keeper_only');
  });
  it('every present keeper must have said yes', () => {
    expect(dissolveSealRefusal(seal({ keeperUids: ['ana', 'ben', 'cy'] }))).toBe('dissolve_waiting_keepers');
    expect(dissolveSealRefusal(seal({ keeperUids: [] }))).toBe('dissolve_keeper_only');
  });
  it('the receiver must have said yes, by a hand that still keeps it', () => {
    expect(dissolveSealRefusal(seal({ intent: { ...whole, acceptedBy: null, acceptedAtMs: null } }))).toBe('dissolve_waiting_heir');
    expect(dissolveSealRefusal(seal({ into: { ...phoenix, accepterKeepsNow: false } }))).toBe('dissolve_waiting_heir');
  });
  it('everything is judged again from what stands at the seal', () => {
    expect(dissolveSealRefusal(seal({ intent: null }))).toBe('dissolve_not_open');
    expect(dissolveSealRefusal(seal({ tree: { ...mahameru, dissolvedAtMs: 1 } }))).toBe('dissolve_already');
    expect(dissolveSealRefusal(seal({ into: null }))).toBe('dissolve_into_gone');
    expect(dissolveSealRefusal(seal({ into: { ...phoenix, id: 'another', accepterKeepsNow: true } }))).toBe('dissolve_into_gone');
    expect(dissolveSealRefusal(seal({ into: { ...phoenix, dissolvedAtMs: 1, accepterKeepsNow: true } }))).toBe('dissolve_into_gone');
    expect(dissolveSealRefusal(seal({ into: { ...phoenix, visibility: 'private', accepterKeepsNow: true } }))).toBe('dissolve_private_heir');
    expect(dissolveSealRefusal(seal({ tree: { ...mahameru, visibility: 'private' } }))).toBe('dissolve_private_heir');
  });
  it('the wind needs no receiver, and a private tree may return to it', () => {
    const wind = intent({ into: null, reason: 'completed', consents: { ana: T0, ben: T0 } });
    expect(dissolveSealRefusal(seal({ intent: wind, into: null }))).toBeNull();
    expect(dissolveSealRefusal(seal({ intent: wind, into: null, tree: { ...mahameru, visibility: 'private' } }))).toBeNull();
    expect(dissolveSealRefusal(seal({ intent: wind, into: null, nowMs: after - 1 }))).toBe('dissolve_window_open');
    expect(dissolveSealRefusal(seal({ intent: { ...wind, reason: 'given' }, into: null }))).toBe('dissolve_given_needs_heir');
  });
  it('a damaged reason seals nothing', () => {
    expect(dissolveSealRefusal(seal({ intent: { ...whole, reason: 'x' as never } }))).toBe('dissolve_reason');
  });
});

describe('the blocks', () => {
  const source = {
    reason: 'died' as const,
    tree: { id: 'mahameru', lid: 'lid-m', visibility: 'public' },
    into: { id: 'phoenix', lid: 'lid-p', visibility: 'node', headHash: 'head-p' },
    actor: { uid: 'ana', name: 'Ana' },
  };

  it('the last block names the receiver and the head it wore', () => {
    expect(dissolveLastBlockOf(source, { title: 'T', body: 'B' })).toEqual({
      type: 'standard', title: 'T', body: 'B', dissolveRole: 'dissolved', dissolveReason: 'died',
      dissolveTwinOf: 'phoenix', dissolveTwinLid: 'lid-p', dissolveTwinHead: 'head-p',
      authorId: 'ana', authorName: 'Ana', visibility: 'node',
    });
  });
  it('the carrying block holds the whole of the dissolved chain', () => {
    expect(dissolveCarryingBlockOf(source, { genesisHash: 'gen-m', lastHash: 'last-m', lastHeight: 7 }, { title: 'T', body: 'B' })).toEqual({
      type: 'standard', title: 'T', body: 'B', dissolveRole: 'carrier', dissolveReason: 'died',
      dissolveTwinOf: 'mahameru', dissolveTwinLid: 'lid-m', dissolveTwinHead: 'last-m', dissolveTwinGenesis: 'gen-m', dissolveTwinHeight: 7,
      authorId: 'ana', authorName: 'Ana', visibility: 'node',
    });
  });
  it('the wind’s one block names no one and is seen as far as its own tree', () => {
    const wind = dissolveLastBlockOf({ ...source, into: null, tree: { ...source.tree, visibility: 'private' } }, { title: 'T', body: 'B' });
    expect(wind).not.toHaveProperty('dissolveTwinOf');
    expect(wind).not.toHaveProperty('dissolveTwinHead');
    expect(wind.visibility).toBe('private');
  });
  it('two trees’ blocks are seen as far as the more hidden of the two', () => {
    expect(dissolveBlockVisibility(undefined, undefined)).toBe('public');
    expect(dissolveBlockVisibility('public', 'public')).toBe('public');
    expect(dissolveBlockVisibility('node', 'public')).toBe('node');
    expect(dissolveBlockVisibility('public', null)).toBe('public');
    expect(dissolveBlockVisibility('public', 'whatever')).toBe('private');
  });
  it('every field a dissolution block carries is sealed into its hash', () => {
    const last = dissolveLastBlockOf(source, { title: 'T', body: 'B' });
    const carrying = dissolveCarryingBlockOf(source, { genesisHash: 'g', lastHash: 'l', lastHeight: 1 }, { title: 'T', body: 'B' });
    for (const key of [...Object.keys(last), ...Object.keys(carrying)]) expect(BLOCK_CONTENT_FIELDS as readonly string[]).toContain(key);
  });
  it('a dissolution block is never taken back: not by its author, not by staff’s mend', () => {
    for (const dissolveRole of ['dissolved', 'carrier']) {
      const block = { authorId: 'ana', lifetreeId: 'mahameru', hash: 'h9', type: 'standard', dissolveRole };
      expect(unmintRefusal(block, { latestHash: 'h9' }, 'ana')).toBe('unmint_dissolution');
      // staff are another hand: the refusal they meet must be this one, which they may not pass
      expect(unmintRefusal(block, { latestHash: 'h9' }, 'staff')).toBe('unmint_dissolution');
    }
    expect(STAFF_OVERRIDABLE_REFUSALS.has('unmint_dissolution')).toBe(false);
    // it is its own guard, not a social one that staff pass
    expect(isCoHeld({ dissolveRole: 'dissolved' }, 'ana')).toBe(false);
    expect(DOMAIN_KEYS as readonly string[]).toContain('unmint_dissolution');
  });
  it('nothing is taken off a dissolved tree’s chain, even a block that lost its mark', () => {
    const block = { authorId: 'ana', lifetreeId: 'mahameru', hash: 'h9', type: 'standard' };
    for (const viewer of ['ana', 'staff']) expect(unmintRefusal(block, { latestHash: 'h9', dissolvedAtMs: 5 }, viewer)).toBe('unmint_dissolution');
    expect(unmintRefusal(block, { latestHash: 'h9', dissolvedAtMs: null }, 'ana')).toBeNull();
    expect(unmintRefusal(block, { latestHash: 'h9' }, 'ana')).toBeNull();
  });
});

describe('the keeper who would be left without a tree', () => {
  it('only when the dissolving tree is their one living lifetree', () => {
    expect(dissolutionLeavesTreeless(['mahameru'], 'mahameru')).toBe(true);
    expect(dissolutionLeavesTreeless(['mahameru', 'mahameru'], 'mahameru')).toBe(true);
    expect(dissolutionLeavesTreeless(['mahameru', 'phoenix'], 'mahameru')).toBe(false);
    expect(dissolutionLeavesTreeless(['phoenix'], 'mahameru')).toBe(false);   // a kept tree that is not their own
    expect(dissolutionLeavesTreeless([], 'mahameru')).toBe(false);
  });
});

describe('delete is for a tree that was only an act', () => {
  const bare: TreeBareFacts = { blockHeight: 0, otherKeepers: 0, circle: 0, grounds: 0, hasCircleCommunity: false, holdsLightHouse: false };
  const del = (over = {}) => ({ uid: 'ana', keeps: true, staff: false, tree: mahameru, bare, ...over });

  it('a bare tree is one with nothing on its chain and nothing leaning on it', () => {
    expect(treeIsBare(bare)).toBe(true);
    for (const leaning of [{ blockHeight: 1 }, { otherKeepers: 1 }, { circle: 1 }, { grounds: 1 }, { hasCircleCommunity: true }, { holdsLightHouse: true }])
      expect(treeIsBare({ ...bare, ...leaning })).toBe(false);
  });
  it('a count that cannot be read is not a count of nothing', () => {
    for (const unread of [{ blockHeight: NaN }, { blockHeight: undefined }, { otherKeepers: NaN }, { grounds: undefined }, { hasCircleCommunity: undefined }])
      expect(treeIsBare({ ...bare, ...unread } as TreeBareFacts)).toBe(false);
  });
  it('its keeper deletes a bare tree; a tree with a story dissolves instead', () => {
    expect(treeDeleteRefusal(del())).toBeNull();
    expect(treeDeleteRefusal(del({ bare: { ...bare, blockHeight: 3 } }))).toBe('tree_delete_has_story');
    expect(treeDeleteRefusal(del({ bare: { ...bare, circle: 1 } }))).toBe('tree_delete_has_story');
    expect(treeDeleteRefusal(del({ keeps: false }))).toBe('tree_delete_not_yours');
  });
  it('staff’s mend may remove a living tree; no hand removes a dissolved one', () => {
    expect(treeDeleteRefusal(del({ keeps: false, staff: true, bare: { ...bare, blockHeight: 3 } }))).toBeNull();
    expect(treeDeleteRefusal(del({ staff: true, tree: { ...mahameru, dissolvedAtMs: T0 } }))).toBe('tree_delete_dissolved');
    expect(treeDeleteRefusal(del({ tree: { ...mahameru, dissolvedAtMs: T0 } }))).toBe('tree_delete_dissolved');
  });
  it('a bed and a secret tree cannot dissolve yet, so they keep today’s delete: neither is left without an end', () => {
    for (const treeType of ['BED', 'SECRET']) {
      expect(dissolveKindRefusal({ treeType })).not.toBeNull();
      expect(treeDeleteRefusal(del({ tree: { treeType }, bare: { ...bare, blockHeight: 9 } }))).toBeNull();
      expect(treeDeleteRefusal(del({ keeps: false, tree: { treeType }, bare }))).toBe('tree_delete_not_yours');
    }
  });
});

describe('the words', () => {
  it('every refusal this law speaks is a word the dictionary must carry', () => {
    const spoken = ['dissolve_bed', 'dissolve_secret', 'dissolve_already', 'dissolve_into_self', 'dissolve_into_kind', 'dissolve_into_gone',
      'dissolve_private_heir', 'dissolve_keeper_only', 'dissolve_already_open', 'dissolve_reason', 'dissolve_given_needs_heir',
      'dissolve_not_open', 'dissolve_already_consented', 'dissolve_accept_keeper_only', 'dissolve_already_accepted',
      'dissolve_withdraw_not_yours', 'dissolve_waiting_keepers', 'dissolve_waiting_heir', 'dissolve_window_open',
      'tree_delete_not_yours', 'tree_delete_dissolved', 'tree_delete_has_story'];
    for (const key of spoken) expect(DOMAIN_KEYS as readonly string[]).toContain(key);
  });
  it('the two rels and the three reasons are what the hands will speak', () => {
    expect(DISSOLVED_INTO).toBe('dissolved_into');
    expect(DISSOLVE_REQUEST).toBe('dissolve_request');
    expect([...DISSOLVE_REASONS]).toEqual(['died', 'completed', 'given']);
  });
});

describe('one reading of the stored field, for every hand on both soils', () => {
  it('absent or null: the tree lives', () => {
    expect(dissolvedAtMsOf(undefined)).toBeNull();
    expect(dissolvedAtMsOf(null)).toBeNull();
  });
  it('a number, the node\'s ISO text and the origin\'s stamp are each its moment', () => {
    expect(dissolvedAtMsOf(1765400000000)).toBe(1765400000000);
    expect(dissolvedAtMsOf('2026-12-11T10:00:00.000000Z')).toBe(Date.parse('2026-12-11T10:00:00.000Z'));
    expect(dissolvedAtMsOf({ toMillis: () => 42 })).toBe(42);
    expect(dissolvedAtMsOf({ seconds: 7, nanoseconds: 0 })).toBe(7000);
  });
  it('anything else that is present reads as dissolved: an unreadable value never opens a gate', () => {
    for (const unread of ['yesterday', '', NaN, Infinity, true, false, {}, [], { toMillis: () => NaN }, { toMillis: () => 'soon' }, { seconds: 'x' }]) {
      const ms = dissolvedAtMsOf(unread);
      expect(ms).not.toBeNull();
      expect(treeLives({ dissolvedAtMs: ms })).toBe(false);
    }
  });
});

describe('one reading of a stored chain height', () => {
  it('absent is no block; a whole number or a text of digits is itself; anything else is no count at all', () => {
    for (const none of [undefined, null]) expect(chainHeightOf(none)).toBe(0);
    expect(chainHeightOf(0)).toBe(0); expect(chainHeightOf(7)).toBe(7); expect(chainHeightOf('5')).toBe(5); expect(chainHeightOf('0')).toBe(0);
    for (const unread of [-1, 1.5, NaN, Infinity, '', 'five', '-1', '1e3', true, {}, []]) expect(Number.isNaN(chainHeightOf(unread)), String(unread)).toBe(true);
  });
  it('a count that cannot be read is never the height of a bare tree', () => {
    const bare: TreeBareFacts = { blockHeight: 0, otherKeepers: 0, circle: 0, grounds: 0, hasCircleCommunity: false, holdsLightHouse: false };
    expect(treeIsBare(bare)).toBe(true);
    expect(treeIsBare({ ...bare, blockHeight: chainHeightOf('five') })).toBe(false);
    expect(treeIsBare({ ...bare, blockHeight: chainHeightOf(-1) })).toBe(false);
  });
});

describe('a dissolved tree\'s chain is closed', () => {
  it('the chain is open exactly while the tree lives', () => {
    expect(chainIsOpen({ dissolvedAtMs: null })).toBe(true);
    expect(chainIsOpen({})).toBe(true);
    expect(chainIsOpen({ dissolvedAtMs: 1 })).toBe(false);
  });
  it('no block is born on it — not a carer\'s, not staff\'s; a stranger is told only that the chain is not theirs', () => {
    const bearer = { exists: true, carer: true, latestHash: 'h9', genesisHash: 'g0', blockHeight: 9, dissolvedAtMs: 5 };
    for (const isStaff of [false, true]) {
      expect(judgeBlockBirth({ on: 'tree', minterUid: 'ana', isStaff, bearer, block: { type: 'tree_growth' } })).toEqual({ outcome: 'reject', refusal: 'block_bearer_dissolved' });
      expect(judgeBlockBirth({ on: 'tree', minterUid: 'ana', isStaff, bearer: { ...bearer, carer: isStaff ? false : true }, block: { type: 'standard', title: 'a', body: 'b' } }))
        .toEqual({ outcome: 'reject', refusal: 'block_bearer_dissolved' });
    }
    // The same answer as on a living tree: no oracle for whether it has dissolved.
    for (const dissolvedAtMs of [5, null])
      expect(judgeBlockBirth({ on: 'tree', minterUid: 'eve', isStaff: false, bearer: { ...bearer, carer: false, dissolvedAtMs }, block: { type: 'standard', title: 'a', body: 'b' } }))
        .toEqual({ outcome: 'reject', refusal: 'block_not_carer' });
    expect(judgeBlockBirth({ on: 'tree', minterUid: 'ana', isStaff: false, bearer: { ...bearer, dissolvedAtMs: null }, block: { type: 'standard', title: 'a', body: 'b' } }).outcome).toBe('mint');
  });
  it('a vision carries no such gate', () => {
    const bearer = { exists: true, carer: true, latestHash: 'h9', genesisHash: 'g0', blockHeight: 9, dissolvedAtMs: 5 };
    expect(judgeBlockBirth({ on: 'vision', minterUid: 'ana', isStaff: false, bearer, block: { type: 'vision_growth', title: 'a', body: 'b' } }).outcome).toBe('mint');
  });
  it('an offering made FROM a dissolved tree is not accepted: its twin would land on the closed chain', () => {
    const facts = {
      acceptorUid: 'bob',
      offering: { exists: true, type: 'offering', status: undefined, active: true, authorId: 'ana', toKind: 'tree', toId: 'treeB', fromTreeId: 'treeA' },
      receiver: { exists: true, standing: true, dissolvedAtMs: null },
      fromTree: { exists: true, standing: true, dissolvedAtMs: null as number | null },
    };
    expect(judgeOfferingAccept(facts)).toEqual({ outcome: 'accept' });
    facts.fromTree.dissolvedAtMs = 9;
    const judged = judgeOfferingAccept(facts);
    expect(judged.outcome).toBe('reject');
    if (judged.outcome === 'reject') { expect(judged.code).toBe('failed-precondition'); expect(judged.message).toMatch(/chain is closed/); }
  });
  it('an alignment with a dissolved tree on either side is refused whole', () => {
    const facts = () => ({
      uid: 'bob', proposal: { exists: true, status: 'PENDING', initiatorUid: 'alice', targetUid: 'bob', initiatorTreeId: 'oak', targetTreeId: 'willow' },
      source: { exists: true, carer: true, dissolvedAtMs: null as number | null }, target: { exists: true, carer: true, dissolvedAtMs: null as number | null },
    });
    expect(judgeAlignmentAcceptance(facts())).toEqual({ outcome: 'accept' });
    for (const side of ['source', 'target'] as const) {
      const f = facts(); f[side].dissolvedAtMs = 3;
      expect(judgeAlignmentAcceptance(f)).toEqual({ outcome: 'reject', refusal: 'block_bearer_dissolved' });
    }
  });
  it('the refusal is a word the dictionary carries', () => {
    expect(DOMAIN_KEYS as readonly string[]).toContain('block_bearer_dissolved');
  });
});

describe('the intent as a hand reads it from the tree\'s record', () => {
  it('nothing, or something that is not a record, is no intent', () => {
    for (const none of [undefined, null, 'open', 7, [], true]) expect(readDissolvingIntent(none)).toBeNull();
  });
  it('a stored intent is read back as it was written', () => {
    const written = dissolvingIntentOf({ uid: 'ana', reason: 'given', into: 'phoenix', nowMs: 1000 });
    expect(readDissolvingIntent(JSON.parse(JSON.stringify(written)))).toEqual(written);
  });
  it('a damaged record is still an intent — refused by name at the seal, never mistaken for none', () => {
    const damaged = readDissolvingIntent({ into: 7, reason: 'whim', consents: 'yes', acceptedBy: '', acceptedAtMs: 'now' });
    expect(damaged).toEqual({ into: null, reason: 'whim', openedBy: '', openedAtMs: 0, consents: {}, acceptedBy: null, acceptedAtMs: null });
    expect(dissolveSealRefusal({ uid: 'ana', keeps: true, tree: { id: 'mahameru', treeType: 'LIFETREE', visibility: 'public', dissolvedAtMs: null },
      intent: damaged, keeperUids: ['ana'], into: null, nowMs: 10 ** 13 })).toBe('dissolve_reason');
  });
});

describe('the words sealed on the blocks', () => {
  it('name both trees, the reason and the hand that sealed', () => {
    const prose = dissolveProse({ reason: 'given', treeName: 'Mahameru', intoName: 'Phoenix', actorName: 'Ana' });
    expect(prose.last.body).toBe('Mahameru dissolved into Phoenix, by the yes of all its keepers and of a keeper of Phoenix; Ana sealed it. It was given. Its story stays here.');
    expect(prose.carrying.body).toBe('Mahameru dissolved into this tree. It was given. Phoenix carries its whole story from here.');
  });
  it('the wind has one block, and says so', () => {
    const prose = dissolveProse({ reason: 'died', treeName: 'Mahameru', intoName: null, actorName: 'Ana' });
    expect(prose.last.body).toBe('Mahameru dissolved into the wind, by the yes of all its keepers; Ana sealed it. The living tree died. Its story stays here.');
  });
});

describe('the node\'s door for the six acts', () => {
  it('admits each act with the tree\'s id, and at the opening the receiving tree and the reason', () => {
    for (const action of ['consent', 'accept', 'withdraw', 'seal', 'delete'])
      expect(seedDissolutionCommand({ action, treeId: 't1' })).toEqual({ action, treeId: 't1' });
    expect(seedDissolutionCommand({ action: 'open', treeId: 't1', into: 't2', reason: 'given' })).toEqual({ action: 'open', treeId: 't1', into: 't2', reason: 'given' });
    expect(seedDissolutionCommand({ action: 'open', treeId: 't1', reason: 'died' })).toEqual({ action: 'open', treeId: 't1', into: null, reason: 'died' });
    expect(seedDissolutionCommand({ action: 'open', treeId: 't1', into: null, reason: 'died' })).toEqual({ action: 'open', treeId: 't1', into: null, reason: 'died' });
  });
  it('refuses what is not one of them, a missing or forged id, and any word beyond its own', () => {
    expect(seedDissolutionCommand({ action: 'burn', treeId: 't1' })).toBeNull();
    expect(seedDissolutionCommand({ action: 'seal' })).toBeNull();
    expect(seedDissolutionCommand({ action: 'seal', treeId: 'a__dissolved_into__b' })).toBeNull();
    expect(seedDissolutionCommand({ action: 'seal', treeId: 'x/y' })).toBeNull();
    expect(seedDissolutionCommand({ action: 'seal', treeId: 't1', nowMs: 1 })).toBeNull();
    expect(seedDissolutionCommand({ action: 'consent', treeId: 't1', into: 't2' })).toBeNull();
    expect(seedDissolutionCommand({ action: 'open', treeId: 't1', into: 'x/y', reason: 'given' })).toBeNull();
    expect(seedDissolutionCommand({ action: 'open', treeId: 't1', into: 7, reason: 'given' })).toBeNull();
    expect(seedDissolutionCommand({ action: 'open', treeId: 't1' })).toBeNull();
    expect(seedDissolutionCommand({ action: 'open', treeId: 't1', reason: 'died', consents: { ana: 1 } })).toBeNull();
    expect(seedDissolutionCommand(null)).toBeNull();
  });
  it('is reached only signed in, by POST', () => {
    expect(seedRequest('POST', '/v1/dissolution/command', null, true)).toMatchObject({ kind: 'dissolutionCommand' });
    expect(seedRequest('POST', '/v1/dissolution/command', null, false)).toMatchObject({ status: 401 });
    expect(seedRequest('GET', '/v1/dissolution/command', null, true)).toMatchObject({ status: 405 });
  });
});

describe('the two links start at a tree', () => {
  it('so a crossing never re-anchors their `from` as a person', () => {
    expect(linkFromIsUid(DISSOLVE_REQUEST)).toBe(false);
    expect(linkFromIsUid(DISSOLVED_INTO)).toBe(false);
  });
});

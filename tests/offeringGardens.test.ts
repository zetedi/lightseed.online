import { describe, it, expect } from 'vitest';
import {
  OFFERED_IN, MEMBERS_OF_MAX, OFFERING_VISIBILITIES, mayStandOffering, mayWithdrawOffering,
  membersOfInShape, membersOfFor, gardenMembersMayRead, gardenSuggestions, offeringsOfPlace,
} from '../src/domain/offeringGardens';
import { canView } from '../src/domain/pulseVisibility';
import { linkId } from '../src/domain/link';
import { linkFromIsUid } from '../src/domain/bundle';
import { seedLinkCommand } from '../src/domain/seedLink.mjs';

// AN OFFERING STANDS IN GARDENS, AND IS SHARED AT A LEVEL (ring 2026-12-08, the gardens). The
// same sentences the origin's rules (tests/rules) and the node (tests/seed) are asked.
const listing = (over: Record<string, unknown> = {}) => ({ type: 'offering', authorId: 'ama', visibility: 'public', ...over });
const outside = { member: false, doorKeeper: false };
const inside = { member: true, doorKeeper: false };
const keeping = { member: true, doorKeeper: true };

describe('mayStandOffering: the garden door', () => {
  it('the author steps in where the door is open', () => {
    expect(mayStandOffering({ uid: 'ama', offering: listing(), door: 'open', standing: outside })).toBe(true);
    expect(mayStandOffering({ uid: 'ama', offering: listing({ visibility: 'community' }), door: 'open', standing: outside })).toBe(true);
  });
  it('the author who is already inside stands it at any door; from outside a shut door stays shut', () => {
    expect(mayStandOffering({ uid: 'ama', offering: listing(), door: 'invite', standing: inside })).toBe(true);
    expect(mayStandOffering({ uid: 'ama', offering: listing({ visibility: 'private' }), door: 'closed', standing: inside })).toBe(true);
    expect(mayStandOffering({ uid: 'ama', offering: listing(), door: 'closed', standing: keeping })).toBe(true);
    expect(mayStandOffering({ uid: 'ama', offering: listing(), door: 'invite', standing: outside })).toBe(false);
    expect(mayStandOffering({ uid: 'ama', offering: listing(), door: 'closed', standing: outside })).toBe(false);
  });
  it("a door keeper welcomes another's offering only while it is public", () => {
    expect(mayStandOffering({ uid: 'kofi', offering: listing(), door: 'invite', standing: keeping })).toBe(true);
    expect(mayStandOffering({ uid: 'kofi', offering: listing({ visibility: undefined }), door: 'closed', standing: keeping })).toBe(true); // absent = public
    for (const visibility of ['node', 'community', 'private']) {
      expect(mayStandOffering({ uid: 'kofi', offering: listing({ visibility }), door: 'open', standing: keeping })).toBe(false);
    }
    // A member who keeps no door welcomes no one's offering, at any door.
    expect(mayStandOffering({ uid: 'kofi', offering: listing(), door: 'open', standing: inside })).toBe(false);
  });
  it('only a listing stands in a garden: never an offering made to a being, never another kind of pulse', () => {
    expect(mayStandOffering({ uid: 'ama', offering: listing({ offeredToKind: 'tree', offeringStatus: 'open' }), door: 'open', standing: keeping })).toBe(false);
    expect(mayStandOffering({ uid: 'ama', offering: listing({ offeredToKind: 'vision', offeringStatus: 'accepted' }), door: 'open', standing: keeping })).toBe(false);
    expect(mayStandOffering({ uid: 'ama', offering: listing({ type: 'event' }), door: 'open', standing: keeping })).toBe(false);
    expect(mayStandOffering({ uid: 'ama', offering: null, door: 'open', standing: keeping })).toBe(false);
  });
  it('no garden, no hand: nothing stands', () => {
    expect(mayStandOffering({ uid: 'ama', offering: listing(), door: null, standing: keeping })).toBe(false);
    expect(mayStandOffering({ uid: null, offering: listing(), door: 'open', standing: outside })).toBe(false);
  });
});

describe('mayWithdrawOffering', () => {
  it('the author, or the door keeper; no one else', () => {
    expect(mayWithdrawOffering({ uid: 'ama', offering: listing(), standing: { doorKeeper: false } })).toBe(true);
    expect(mayWithdrawOffering({ uid: 'kofi', offering: listing(), standing: { doorKeeper: true } })).toBe(true);
    expect(mayWithdrawOffering({ uid: 'kofi', offering: null, standing: { doorKeeper: true } })).toBe(true); // an edge whose offering is gone
    expect(mayWithdrawOffering({ uid: 'kofi', offering: listing(), standing: { doorKeeper: false } })).toBe(false);
    expect(mayWithdrawOffering({ uid: null, offering: listing(), standing: { doorKeeper: true } })).toBe(false);
  });
});

describe('membersOf: the author\'s statement', () => {
  it('its shape: a list of at most three non-empty strings', () => {
    expect(MEMBERS_OF_MAX).toBe(3);
    expect(membersOfInShape([])).toBe(true);
    expect(membersOfInShape(['a', 'b', 'c'])).toBe(true);
    expect(membersOfInShape(['a', 'b', 'c', 'd'])).toBe(false);
    expect(membersOfInShape(['a', ''])).toBe(false);
    expect(membersOfInShape(['a', 7])).toBe(false);
    expect(membersOfInShape('a')).toBe(false);
    expect(membersOfInShape(undefined)).toBe(false);
  });
  it('what the forms write: the chosen gardens, each once, the first three — and only at the members\' level', () => {
    expect(membersOfFor('community', ['a', 'b', 'a', '', 'c', 'd'])).toEqual(['a', 'b', 'c']);
    for (const level of ['public', 'node', 'private', undefined]) expect(membersOfFor(level, ['a', 'b'])).toEqual([]);
    expect(membersOfInShape(membersOfFor('community', ['a', 'b', 'c', 'd', 'e']))).toBe(true);
  });
  it('the form offers four levels, public first', () => {
    expect(OFFERING_VISIBILITIES).toEqual(['public', 'node', 'community', 'private']);
  });
});

describe('gardenMembersMayRead: the members\' read needs BOTH the author\'s word and the edge', () => {
  const shared = listing({ visibility: 'community', membersOf: ['garden', 'grove'] });
  it('a member of a named garden where the offering stands', () => {
    expect(gardenMembersMayRead(shared, { memberOf: ['grove'], standsIn: ['garden', 'grove'] })).toBe(true);
  });
  it('named but not standing there: a door that did not open reads as nothing', () => {
    expect(gardenMembersMayRead(shared, { memberOf: ['grove'], standsIn: ['garden'] })).toBe(false);
  });
  it("standing there but not named: a keeper's welcome without the author's word reads as nothing", () => {
    expect(gardenMembersMayRead(shared, { memberOf: ['meadow'], standsIn: ['garden', 'grove', 'meadow'] })).toBe(false);
  });
  it('not a member; not the members\' level; not an offering; a statement out of shape', () => {
    expect(gardenMembersMayRead(shared, { memberOf: [], standsIn: ['garden', 'grove'] })).toBe(false);
    expect(gardenMembersMayRead(listing({ visibility: 'private', membersOf: ['garden'] }), { memberOf: ['garden'], standsIn: ['garden'] })).toBe(false);
    expect(gardenMembersMayRead({ ...shared, type: 'event' }, { memberOf: ['garden'], standsIn: ['garden'] })).toBe(false);
    expect(gardenMembersMayRead(listing({ visibility: 'community', membersOf: ['a', 'b', 'c', 'garden'] }), { memberOf: ['garden'], standsIn: ['garden'] })).toBe(false);
    expect(gardenMembersMayRead(listing({ visibility: 'community' }), { memberOf: ['garden'], standsIn: ['garden'] })).toBe(false);
  });
  it('canView speaks the same sentence, and keeps every older one', () => {
    const pulse = { authorId: 'ama', visibility: 'community' as const, type: 'offering' as const, membersOf: ['garden'] };
    expect(canView(pulse, { uid: 'kofi', communityIds: ['garden'] }, ['garden'])).toBe(true);
    expect(canView(pulse, { uid: 'kofi', communityIds: ['garden'] })).toBe(false);          // the edge is not known to stand
    expect(canView(pulse, { uid: 'kofi', communityIds: [] }, ['garden'])).toBe(false);
    expect(canView(pulse, { communityIds: ['garden'] }, ['garden'])).toBe(false);          // signed out
    expect(canView(pulse, { uid: 'ama' })).toBe(true);                                       // the author
    expect(canView({ authorId: 'ama', visibility: 'community', communityId: 'garden' }, { uid: 'kofi', communityIds: ['garden'] })).toBe(true); // a community's own pulse, as before
    expect(canView({ authorId: 'ama', visibility: 'node' }, { uid: 'kofi' })).toBe(true);
    expect(canView({ authorId: 'ama', visibility: 'private' }, { uid: 'kofi' })).toBe(false);
  });
});

describe('the link, and what the faces show', () => {
  it('the edge runs from the offering to the garden; its start is not a person; the node knows the word', () => {
    expect(linkId('bowls', OFFERED_IN, 'garden')).toBe('bowls__offered_in__garden');
    expect(linkFromIsUid(OFFERED_IN)).toBe(false);
    expect(seedLinkCommand({ action: 'link', from: 'bowls', rel: 'offered_in', to: 'garden' })).toMatchObject({ rel: 'offered_in' });
    expect(seedLinkCommand({ action: 'unlink', from: 'bowls', rel: 'offered_in', to: 'garden' })).toMatchObject({ action: 'unlink' });
  });
  it('gardenSuggestions: the tree\'s gardens, then the gardens one is inside, then the place — each once, none chosen, only real ones', () => {
    const all = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id }));
    expect(gardenSuggestions(all, { treeGardens: ['c', 'gone'], memberOf: ['a', 'c'], hostId: 'e' }, []).map(c => c.id)).toEqual(['c', 'a', 'e']);
    expect(gardenSuggestions(all, { treeGardens: ['c'], memberOf: ['a'], hostId: 'a' }, ['c']).map(c => c.id)).toEqual(['a']);
    expect(gardenSuggestions(all, { treeGardens: ['a', 'b', 'c'], memberOf: ['d'], hostId: 'e' }, [], 2).map(c => c.id)).toEqual(['a', 'b']);
    expect(gardenSuggestions(all, { treeGardens: [], memberOf: [] }, [])).toEqual([]);
  });
  it('offeringsOfPlace: the feed, the garden\'s and one\'s own — each once, the newest first', () => {
    const o = (id: string, at: number) => ({ id, at });
    const list = offeringsOfPlace([o('feed1', 30), o('both', 20)], [o('both', 20), o('standing', 40)], [o('mine', 10), o('feed1', 30)], x => x.at);
    expect(list.map(x => x.id)).toEqual(['standing', 'feed1', 'both', 'mine']);
    expect(offeringsOfPlace([], [], [], (x: { id: string; at: number }) => x.at)).toEqual([]);
  });
});

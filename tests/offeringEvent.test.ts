import { describe, it, expect } from 'vitest';
import { offeringsOnHero, canHostOfferingEvent, eventSeedOf, mayRecordHeldFor, gatheringsOf, HELD_FOR, type OfferingFacts } from '../src/domain/offeringEvent';
import { linkId } from '../src/domain/link';
import { linkFromIsUid } from '../src/domain/bundle';
import { visibilitiesForScope } from '../src/domain/pulseVisibility';
import { webLinksOf } from '../src/domain/webLink';

const listing = (over: Partial<OfferingFacts> = {}): OfferingFacts => ({
  type: 'offering', authorId: 'ama', title: 'Sound bath', content: 'An hour of bowls.', ...over,
});
// An offering of care: made TO a being, so it carries a lifecycle.
const toTree = (status?: string, over: Partial<OfferingFacts> = {}): OfferingFacts =>
  listing({ offeredToKind: 'tree', ...(status ? { offeringStatus: status } : {}), ...over });

describe('offeringsOnHero: what the home banner may show', () => {
  it('keeps the standing listings, in the order given', () => {
    const a = listing({ title: 'a' });
    const b = listing({ title: 'b', offeringActive: true });
    const c = listing({ title: 'c' });
    expect(offeringsOnHero([a, b, c])).toEqual([a, b, c]);
  });
  it('leaves out a paused offering, even its author\'s own', () => {
    expect(offeringsOnHero([listing({ offeringActive: false })])).toEqual([]);
    expect(offeringsOnHero([listing({ offeringActive: true })])).toHaveLength(1);
  });
  it('leaves out an offering of care, open or answered: it is addressed to one being', () => {
    expect(offeringsOnHero([toTree(), toTree('open'), toTree('accepted'), toTree('withdrawn'), toTree('declined')])).toEqual([]);
    expect(offeringsOnHero([listing({ offeredToKind: 'vision' })])).toEqual([]);
  });
  it('leaves out anything that is not an offering', () => {
    expect(offeringsOnHero([listing({ type: 'event' }), listing({ type: undefined })])).toEqual([]);
  });
  it('a status on a standalone listing is not a lifecycle: the listing still stands', () => {
    // offeringStatusOf reads a lifecycle only where the offering is made to a being.
    expect(offeringsOnHero([listing({ offeringStatus: 'withdrawn' })])).toHaveLength(1);
  });
});

describe('canHostOfferingEvent: whose hand opens the event form', () => {
  it('the offering\'s own author may', () => {
    expect(canHostOfferingEvent(listing(), 'ama')).toBe(true);
  });
  it('no one else may, and no one signed out', () => {
    expect(canHostOfferingEvent(listing(), 'kofi')).toBe(false);
    expect(canHostOfferingEvent(listing(), '')).toBe(false);
    expect(canHostOfferingEvent(listing(), null)).toBe(false);
    expect(canHostOfferingEvent(listing({ authorId: undefined }), undefined)).toBe(false);
  });
  it('a paused offering may be prepared for; an accepted one may be held', () => {
    expect(canHostOfferingEvent(listing({ offeringActive: false }), 'ama')).toBe(true);
    expect(canHostOfferingEvent(toTree('accepted'), 'ama')).toBe(true);
    expect(canHostOfferingEvent(toTree('open'), 'ama')).toBe(true);
  });
  it('an offering taken back or declined has nothing to hold', () => {
    expect(canHostOfferingEvent(toTree('withdrawn'), 'ama')).toBe(false);
    expect(canHostOfferingEvent(toTree('declined'), 'ama')).toBe(false);
  });
  it('only an offering', () => {
    expect(canHostOfferingEvent(listing({ type: 'event' }), 'ama')).toBe(false);
  });
});

describe('eventSeedOf: what the event form is laid out with', () => {
  const node = visibilitiesForScope('node');
  const community = visibilitiesForScope('community');

  it('carries the title, the words and the pictures in their order', () => {
    const seed = eventSeedOf(listing({ title: '  Sound bath ', content: ' An hour of bowls. ', imageUrls: ['one', 'two'], imageUrl: 'one' }), node);
    expect(seed.title).toBe('Sound bath');
    expect(seed.body).toBe('An hour of bowls.');
    expect(seed.imageUrls).toEqual(['one', 'two']);
  });
  it('reads an older offering: body for the words, the single picture for the list', () => {
    const seed = eventSeedOf(listing({ content: undefined, body: 'old words', imageUrl: 'face' }), node);
    expect(seed.body).toBe('old words');
    expect(seed.imageUrls).toEqual(['face']);
  });
  it('an offering with nothing gives an empty form, never undefined', () => {
    expect(eventSeedOf({ type: 'offering' }, node)).toEqual({ title: '', body: '', imageUrls: [], webLinks: [], visibility: 'public' });
  });
  it('the offering\'s door becomes one web link, in the form the event\'s own law stores', () => {
    const seed = eventSeedOf(listing({ offeringUrl: 'example.org/bowls' }), node);
    expect(seed.webLinks).toEqual([{ url: 'https://example.org/bowls' }]);
    expect(webLinksOf(seed.webLinks)).toEqual({ links: seed.webLinks, problem: null });
  });
  it('a door that is not a web door is left behind', () => {
    expect(eventSeedOf(listing({ offeringUrl: 'javascript:alert(1)' }), node).webLinks).toEqual([]);
    expect(eventSeedOf(listing({ offeringUrl: '' }), node).webLinks).toEqual([]);
  });
  it('keeps the offering\'s level where the event\'s place offers it', () => {
    expect(eventSeedOf(listing(), node).visibility).toBe('public');                           // absent = public
    expect(eventSeedOf(listing({ visibility: 'node' }), node).visibility).toBe('node');
    expect(eventSeedOf(listing({ visibility: 'private' }), community).visibility).toBe('private');
    expect(eventSeedOf(listing({ visibility: 'community' }), community).visibility).toBe('community');
  });
  it('never opens wider by itself: a level the place does not offer falls to private', () => {
    expect(eventSeedOf(listing({ visibility: 'node' }), community).visibility).toBe('private');
    expect(eventSeedOf(listing({ visibility: 'community' }), node).visibility).toBe('private');
    expect(eventSeedOf(listing({ visibility: 'circle' }), node).visibility).toBe('private');
    expect(eventSeedOf(listing({ visibility: 'anything' }), node).visibility).toBe('private');
  });
});

describe('mayRecordHeldFor: who records that an event is held for an offering (ring 2026-12-08, the link)', () => {
  const event = { type: 'event', authorId: 'ama' };
  it('the hand that authors both', () => {
    expect(mayRecordHeldFor({ uid: 'ama', event, offering: listing() })).toBe(true);
    expect(mayRecordHeldFor({ uid: 'ama', event, offering: toTree('accepted') })).toBe(true);
    expect(mayRecordHeldFor({ uid: 'ama', event, offering: listing({ offeringActive: false }) })).toBe(true);
  });
  it('never a hand that authors only one of them, and no one signed out', () => {
    expect(mayRecordHeldFor({ uid: 'kofi', event: { type: 'event', authorId: 'kofi' }, offering: listing() })).toBe(false); // another's offering
    expect(mayRecordHeldFor({ uid: 'ama', event: { type: 'event', authorId: 'kofi' }, offering: listing() })).toBe(false); // another's event
    expect(mayRecordHeldFor({ uid: null, event, offering: listing() })).toBe(false);
    expect(mayRecordHeldFor({ uid: '', event, offering: listing() })).toBe(false);
  });
  it('never for an offering taken back or declined, nor for what is not an event or not an offering', () => {
    expect(mayRecordHeldFor({ uid: 'ama', event, offering: toTree('withdrawn') })).toBe(false);
    expect(mayRecordHeldFor({ uid: 'ama', event, offering: toTree('declined') })).toBe(false);
    expect(mayRecordHeldFor({ uid: 'ama', event: { type: 'reach', authorId: 'ama' }, offering: listing() })).toBe(false);
    expect(mayRecordHeldFor({ uid: 'ama', event, offering: listing({ type: 'event' }) })).toBe(false);
    expect(mayRecordHeldFor({ uid: 'ama', event: null, offering: listing() })).toBe(false);
    expect(mayRecordHeldFor({ uid: 'ama', event, offering: null })).toBe(false);
  });
  it('the link is an edge from the event to the offering, and its start is not a person', () => {
    expect(linkId('gather1', HELD_FOR, 'bowls')).toBe('gather1__held_for__bowls');
    expect(linkFromIsUid(HELD_FOR)).toBe(false);
  });
});

describe('gatheringsOf: what an offering\'s face lists', () => {
  const e = (id: string, eventDate?: string) => ({ id, type: 'event', ...(eventDate ? { eventDate } : {}) });
  it('the latest first, the undated last in the order given', () => {
    const list = gatheringsOf([e('undated1'), e('spring', '2027-03-21T10:00'), e('winter', '2026-12-21T18:00'), e('undated2'), e('summer', '2027-06-21T09:00')]);
    expect(list.map(x => x.id)).toEqual(['summer', 'spring', 'winter', 'undated1', 'undated2']);
  });
  it('passes over an end that is gone or may not be read, and what is not an event', () => {
    expect(gatheringsOf([null, undefined, e('a', '2027-01-01T10:00'), { id: 'o', type: 'offering' }]).map(x => x.id)).toEqual(['a']);
    expect(gatheringsOf([])).toEqual([]);
  });
  it('each gathering once', () => {
    expect(gatheringsOf([e('a', '2027-01-01T10:00'), e('a', '2027-01-01T10:00')])).toHaveLength(1);
  });
});

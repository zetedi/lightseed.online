import { describe, it, expect } from 'vitest';
import { canView, queryableLevels, mergeAuthored, pulseScope, eventFeedScope, feedLevels, eventsOnView, ownMergeUid, domainWideLevels, placeOfRecordDomain, memberEventsPlace, eventBirthScope, mergeMemberEvents, canAdoptEvent, eventEditScope } from '../src/domain/pulseVisibility';

describe('members-only events on a face (ring 2026-09-21)', () => {
  const stamp = (ms: number) => ({ toMillis: () => ms });
  it('the face asks for the host\'s members-only events only when the viewer stands there', () => {
    expect(memberEventsPlace({ uid: 'u' }, { member: true, keeper: false }, 'pa')).toBe('pa');
    expect(memberEventsPlace({ uid: 'u' }, { member: false, keeper: true }, 'pa')).toBe('pa');
    expect(memberEventsPlace({ uid: 'u', isStaff: true }, { member: false, keeper: false }, 'pa')).toBe('pa');
    expect(memberEventsPlace({ uid: 'u' }, { member: false, keeper: false }, 'pa')).toBe(null);
    expect(memberEventsPlace({ uid: undefined }, { member: true, keeper: true }, 'pa')).toBe(null);
    expect(memberEventsPlace({ uid: 'u' }, { member: true, keeper: true }, undefined)).toBe(null);
  });
  it('a keeper\'s event is born in the community; a member\'s stays standalone', () => {
    expect(eventBirthScope({ member: true, keeper: true })).toBe('community');
    expect(eventBirthScope({ member: true, keeper: false })).toBe('node');
  });
  it('a keeper adopts a standalone event only into the place rooted at its own domain', () => {
    const pa = { id: 'pa', domain: 'seed.perauset.org' };
    const keeper = { member: true, keeper: true }; const member = { member: true, keeper: false };
    expect(canAdoptEvent({ domain: 'seed.perauset.org' }, pa, keeper)).toBe(true);
    expect(canAdoptEvent({ domain: 'WWW.Seed.Perauset.org' }, pa, keeper)).toBe(true);
    expect(canAdoptEvent({ domain: 'seed.perauset.org' }, pa, member)).toBe(false);
    expect(canAdoptEvent({ domain: 'lightseed.online' }, pa, keeper)).toBe(false);
    expect(canAdoptEvent({ domain: 'seed.perauset.org', communityId: 'pa' }, pa, keeper)).toBe(false);
    expect(canAdoptEvent({}, pa, keeper)).toBe(false);
    expect(eventEditScope({ communityId: 'pa' }, null, member)).toBe('community');
    expect(eventEditScope({ domain: 'seed.perauset.org' }, pa, keeper)).toBe('community');
    expect(eventEditScope({ domain: 'seed.perauset.org' }, pa, member)).toBe('node');
  });
  it('the two answers merge newest first, each event once', () => {
    const place = [{ id: 'a', createdAt: stamp(3) }, { id: 'b', createdAt: stamp(1) }];
    const members = [{ id: 'b', createdAt: stamp(1) }, { id: 'c', createdAt: stamp(2) }];
    expect(mergeMemberEvents(place, members).map(e => e.id)).toEqual(['a', 'c', 'b']);
  });
});

describe('the host\'s events are the place\'s (ring 2026-09-07)', () => {
  it('a domain-wide query carries only what is provable for every document on the domain', () => {
    expect(domainWideLevels(['public', 'node', 'community', 'circle'])).toEqual(['public', 'node']);
    expect(domainWideLevels(['public'])).toEqual(['public']);
  });
  it('the stamp is the host\'s canonical domain, else the hostname, never www', () => {
    expect(placeOfRecordDomain({ domain: 'theohouse.org' }, 'seed.theohouse.org')).toBe('theohouse.org');
    expect(placeOfRecordDomain(null, 'www.enlightenednations.web.app')).toBe('enlightenednations.web.app');
    expect(placeOfRecordDomain({ domain: '' }, 'Lightseed.Online')).toBe('lightseed.online');
  });
});

// THE AUTHOR'S OWN. canView has always said an author sees their own pulse at every visibility;
// queryableLevels has always spoken about STANDING, not authorship. Between those two truths an
// author's own node-visible event fell out of every feed — invisible to the one who made it, most
// completely on a reflecting hub, which asks for 'public' and nothing else. These tests hold both
// halves: the gap that made the bug, and the merge that closes it.

const ev = (over: Record<string, unknown> = {}) => ({
  id: 'e1', authorId: 'zoltan', visibility: 'node' as const, ...over,
});

describe('the gap that hid an author from their own event', () => {
  it('canView lets the author see their own node-visible event', () => {
    expect(canView(ev(), { uid: 'zoltan' })).toBe(true);
  });

  it('but the levels a reflecting feed may request never mention authorship', () => {
    // A reflecting hub asks as the world asks: public only. The author's own node event is not
    // in the answer, and no visibility level the author could be granted would put it there.
    expect(queryableLevels({})).toEqual(['public']);
    expect(queryableLevels({ uid: 'zoltan' })).toEqual(['public', 'node']);
    expect(queryableLevels({})).not.toContain('node');
  });

  it('a standalone event is node-scoped: rooted in no community and no tree', () => {
    expect(pulseScope(ev())).toBe('node');
  });
});

describe('mergeAuthored: folding the author\'s own back in', () => {
  const at = (p: { ms: number }) => p.ms;

  it('adds what the feed could not ask for, newest first', () => {
    const feed = [{ id: 'a', ms: 300 }, { id: 'b', ms: 100 }];
    const own = [{ id: 'mine', ms: 200 }];
    expect(mergeAuthored(feed, own, at).map(p => p.id)).toEqual(['a', 'mine', 'b']);
  });

  it('never duplicates one the feed already carried', () => {
    const feed = [{ id: 'a', ms: 300 }, { id: 'mine', ms: 200 }];
    const own = [{ id: 'mine', ms: 200 }];
    const merged = mergeAuthored(feed, own, at);
    expect(merged).toHaveLength(2);
    expect(merged.filter(p => p.id === 'mine')).toHaveLength(1);
  });

  it('leaves the caller\'s arrays untouched — a feed page is not ours to reorder', () => {
    const feed = [{ id: 'a', ms: 100 }, { id: 'b', ms: 300 }];
    const own = [{ id: 'mine', ms: 200 }];
    mergeAuthored(feed, own, at);
    expect(feed.map(p => p.id)).toEqual(['a', 'b']);
    expect(own.map(p => p.id)).toEqual(['mine']);
  });

  it('holds when either side is empty, and when nothing is dated', () => {
    expect(mergeAuthored([], [{ id: 'mine', ms: 1 }], at).map(p => p.id)).toEqual(['mine']);
    expect(mergeAuthored([{ id: 'a', ms: 1 }], [], at).map(p => p.id)).toEqual(['a']);
    expect(mergeAuthored([], [], at)).toEqual([]);
    // An unsaved createdAt reads as 0 (serverTimestamp lands a breath later) — it sorts last
    // rather than throwing the whole list away.
    const undated = mergeAuthored([{ id: 'a', ms: 5 }], [{ id: 'mine', ms: 0 }], at);
    expect(undated.map(p => p.id)).toEqual(['a', 'mine']);
  });
});

describe('ownMergeUid — the creator-never-lost courtesy speaks one sentence (ring 2026-08-18)', () => {
  it('a strict, scoped place suppresses the own-tree merge — this place only', () => {
    expect(ownMergeUid('zoltan', { reflectsPublic: false, strictScope: true })).toBeUndefined();
  });

  it('a lenient place keeps the courtesy, scoped or reflecting', () => {
    expect(ownMergeUid('zoltan', { reflectsPublic: false, strictScope: false })).toBe('zoltan');
    expect(ownMergeUid('zoltan', {})).toBe('zoltan'); // absent flags = scoped lenient
    expect(ownMergeUid('zoltan', { reflectsPublic: true, strictScope: false })).toBe('zoltan');
  });

  it('strict wins over reflection (ring 2026-09-07): my own items live in my profile, nowhere else', () => {
    expect(ownMergeUid('zoltan', { reflectsPublic: true, strictScope: true })).toBeUndefined();
    expect(eventFeedScope({ uid: 'zoltan' }, { reflectsPublic: true, strictScope: true })).toEqual({ levels: ['public'], anchorUid: undefined });
  });

  it('no viewer, no merge — and eventFeedScope derives from the SAME sentence', () => {
    expect(ownMergeUid(undefined, { strictScope: false })).toBeUndefined();
    for (const host of [
      { reflectsPublic: false, strictScope: true },
      { reflectsPublic: false, strictScope: false },
      { reflectsPublic: true, strictScope: true },
      {},
    ]) {
      expect(eventFeedScope({ uid: 'zoltan' }, host).anchorUid).toBe(ownMergeUid('zoltan', host));
    }
  });
});

describe('eventFeedScope — the one sentence both event surfaces speak', () => {
  // Ring 2026-08-11: the home hero box leaked a lightseed event onto Per Auset because the
  // banner carried a hand-copy of the feed's derivation and only the feed learned strictScope.
  const zoltan = { uid: 'zoltan', isStaff: false };

  it('reflecting: public-only plus the viewer\'s own', () => {
    const { levels, anchorUid } = eventFeedScope(zoltan, { reflectsPublic: true, strictScope: false });
    expect(levels).toEqual(['public']);
    expect(anchorUid).toBe('zoltan');
  });
  it('scoped strict: the place and nothing else — no owner merge', () => {
    const { levels, anchorUid } = eventFeedScope(zoltan, { reflectsPublic: false, strictScope: true });
    expect(levels).toEqual(['public', 'node']);
    expect(anchorUid).toBeUndefined();
  });
  it('scoped lenient: the place plus the viewer\'s own (creator never lost)', () => {
    const { levels, anchorUid } = eventFeedScope(zoltan, { reflectsPublic: false, strictScope: false });
    expect(levels).toEqual(['public', 'node']);
    expect(anchorUid).toBe('zoltan');
    expect(eventFeedScope(zoltan, {}).anchorUid).toBe('zoltan'); // absent flags = scoped lenient
  });
  it('a signed-out visitor: public only, no one to merge', () => {
    const { levels, anchorUid } = eventFeedScope({}, { reflectsPublic: false });
    expect(levels).toEqual(['public']);
    expect(anchorUid).toBeUndefined();
  });
});

describe('feedLevels — what a broad feed asks for, said once (ring 2026-12-08)', () => {
  it('a reflecting place asks for public only, whoever looks', () => {
    expect(feedLevels({ uid: 'zoltan' }, { reflectsPublic: true })).toEqual(['public']);
    expect(feedLevels({ uid: 'staff', isStaff: true }, { reflectsPublic: true })).toEqual(['public']);
  });
  it('a scoped place asks for the viewer\'s ordinary readable levels', () => {
    expect(feedLevels({}, { reflectsPublic: false })).toEqual(['public']);
    expect(feedLevels({ uid: 'zoltan' }, {})).toEqual(['public', 'node']); // absent flag = scoped
    expect(feedLevels({ uid: 'staff', isStaff: true }, {})).toEqual(['public', 'node', 'community', 'circle']);
  });
  it('is the sentence the events\' scope speaks', () => {
    for (const host of [{ reflectsPublic: true }, { reflectsPublic: false }, {}]) {
      expect(eventFeedScope({ uid: 'zoltan' }, host).levels).toEqual(feedLevels({ uid: 'zoltan' }, host));
    }
  });
});

describe('eventsOnView — the shared viewer cut (visitors see the node; past days rest)', () => {
  const NOON = new Date(2026, 7, 11, 12, 0).getTime();
  const iso = (d: Date) => d.toISOString();
  const nodeEv = { id: 'n', authorId: 'a', visibility: 'public' as const, eventDate: iso(new Date(2026, 7, 20)) };
  const communityEv = { id: 'c', authorId: 'a', visibility: 'public' as const, communityId: 'com1', eventDate: iso(new Date(2026, 7, 20)) };
  const pastEv = { id: 'p', authorId: 'a', visibility: 'public' as const, eventDate: iso(new Date(2026, 7, 8)) };
  const undatedEv = { id: 'u', authorId: 'a', visibility: 'public' as const };

  it('signed-out visitors see only node-scoped events', () => {
    const seen = eventsOnView([nodeEv, communityEv], { signedIn: false, showPast: true, nowMs: NOON });
    expect(seen.map(e => e.id)).toEqual(['n']);
  });
  it('past days rest hidden by default; the toggle wakes them; undated never ages out', () => {
    expect(eventsOnView([nodeEv, pastEv, undatedEv], { signedIn: true, showPast: false, nowMs: NOON }).map(e => e.id)).toEqual(['n', 'u']);
    expect(eventsOnView([nodeEv, pastEv, undatedEv], { signedIn: true, showPast: true, nowMs: NOON }).map(e => e.id)).toEqual(['n', 'p', 'u']);
  });
});

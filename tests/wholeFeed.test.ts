import { describe, expect, it } from 'vitest';
import { feedWholeness, wholeFeedStep, type FeedStanding } from '../src/domain/wholeFeed';

// READING A FEED TO ITS END (ring 2026-12-09): the calendar's feed is read on, page after page.

const standing = (over: Partial<FeedStanding> = {}): FeedStanding =>
  ({ wanted: true, loading: false, hasMore: true, cursor: 'A', asked: null, ...over });

describe('the next page is asked for once', () => {
  it('asks when the whole is wanted, nothing is in flight, and the bookmark is new', () => {
    expect(wholeFeedStep(standing())).toEqual({ ask: true, asked: 'A' });
  });
  it('does not ask while the whole is not wanted, a page is in flight, or the door has ended', () => {
    expect(wholeFeedStep(standing({ wanted: false }))).toEqual({ ask: false, asked: null });
    expect(wholeFeedStep(standing({ loading: true }))).toEqual({ ask: false, asked: null });
    expect(wholeFeedStep(standing({ hasMore: false }))).toEqual({ ask: false, asked: null });
  });
  it('never asks twice from the same bookmark — a failed page is not stormed', () => {
    expect(wholeFeedStep(standing({ asked: 'A' }))).toEqual({ ask: false, asked: 'A' });
  });
  it('asks on from each new bookmark, whatever its shape', () => {
    expect(wholeFeedStep(standing({ cursor: 'B', asked: 'A' }))).toEqual({ ask: true, asked: 'B' });
    const first = ['2026-12-09T10:00:00Z', 'p1'], same = ['2026-12-09T10:00:00Z', 'p1'];
    expect(wholeFeedStep(standing({ cursor: first, asked: first })).ask).toBe(false);
    // A bookmark is the door's own; two that read alike are still two readings.
    expect(wholeFeedStep(standing({ cursor: same, asked: first }))).toEqual({ ask: true, asked: same });
  });
  it('a feed that begins again forgets what was asked', () => {
    expect(wholeFeedStep(standing({ cursor: null, asked: 'A' }))).toEqual({ ask: false, asked: null });
    expect(wholeFeedStep(standing({ cursor: undefined, asked: 'A', wanted: false }))).toEqual({ ask: false, asked: null });
    // …so the same bookmark, met on the fresh reading, is asked from again.
    const forgotten = wholeFeedStep(standing({ cursor: null, asked: 'A' })).asked;
    expect(wholeFeedStep(standing({ cursor: 'A', asked: forgotten }))).toEqual({ ask: true, asked: 'A' });
  });
  it('walks a three-page feed to its end and stops', () => {
    let asked: unknown = null;
    const asks: unknown[] = [];
    for (const cursor of [null, 'A', 'B', null]) {
      const step = wholeFeedStep(standing({ cursor, asked, hasMore: cursor !== null || asks.length === 0 }));
      if (step.ask) asks.push(cursor);
      asked = step.asked;
    }
    expect(asks).toEqual(['A', 'B']);
    expect(asked).toBeNull();
  });
});

describe('what the shell says of the feed', () => {
  it('whole once the door has no more', () => {
    expect(feedWholeness(standing({ hasMore: false, cursor: null }))).toBe('whole');
    expect(feedWholeness(standing({ hasMore: false, loading: true }))).toBe('whole');
  });
  it('gathering before the first page, while a page is in flight, and before a new bookmark is asked from', () => {
    expect(feedWholeness(standing({ cursor: null }))).toBe('gathering');
    expect(feedWholeness(standing({ loading: true, asked: 'A' }))).toBe('gathering');
    expect(feedWholeness(standing({ cursor: 'B', asked: 'A' }))).toBe('gathering');
  });
  it('stalled when the page asked for did not arrive', () => {
    expect(feedWholeness(standing({ asked: 'A' }))).toBe('stalled');
  });
});

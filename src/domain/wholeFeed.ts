// READING A FEED TO ITS END (ring 2026-12-09). A list page reads its feed a page at a time, as
// the reader scrolls. A calendar cannot: a month drawn from the first page alone would show
// empty days that are not empty. So while a calendar is open the feed is read on, page after
// page, until the door says there is no more.
//
// Plain contract — GUARANTEED: a page is asked for only while the whole is wanted, nothing is
// in flight, the door still holds a bookmark, and THAT bookmark has not been asked from
// already. So a page that fails is not asked again on its own (no storm of failing requests):
// the feed is then STALLED, which the shell says aloud and the reader may retry. A feed that
// begins again (its bookmark gone) forgets what was asked, so the same bookmark met on a fresh
// reading is asked from again.
// NOT GUARANTEED: a ceiling — a place with a great many events is read whole; and that every
// page arrives (a stalled feed is a beginning, and is named as one).
// Enforced by tests/wholeFeed.test.ts.

export interface FeedStanding {
  wanted: boolean;    // is the whole asked for (a calendar is open)
  loading: boolean;   // a page is in flight
  hasMore: boolean;   // the door still holds a bookmark
  cursor: unknown;    // the bookmark itself; null/undefined before the first page and at the end
  asked: unknown;     // the bookmark the last read-on asked from
}

export interface FeedStep {
  ask: boolean;       // ask for the next page now
  asked: unknown;     // what to remember as asked
}

export const wholeFeedStep = (feed: FeedStanding): FeedStep => {
  if (feed.cursor === null || feed.cursor === undefined) return { ask: false, asked: null };
  const ask = feed.wanted && !feed.loading && feed.hasMore && feed.cursor !== feed.asked;
  return { ask, asked: ask ? feed.cursor : feed.asked };
};

export type FeedWholeness = 'whole' | 'gathering' | 'stalled';

// What the shell says of the feed while the whole is wanted: every page is in, more are on
// their way, or the reading stopped short at a page that did not arrive.
export const feedWholeness = (feed: FeedStanding): FeedWholeness => {
  if (!feed.hasMore) return 'whole';
  if (feed.loading || feed.cursor === null || feed.cursor === undefined) return 'gathering';
  return feed.cursor === feed.asked ? 'stalled' : 'gathering';
};

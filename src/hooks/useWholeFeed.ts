import { useLayoutEffect, useRef, useState } from 'react';
import { feedWholeness, wholeFeedStep, type FeedWholeness } from '../domain/wholeFeed';

// THE FEED, READ TO ITS END (domain/wholeFeed, ring 2026-12-09): while `wanted` (a calendar is
// open) the feed's next page is asked for as soon as the last one lands, until the door has no
// more. Answers how whole the feed is, so the calendar can say when it is still a beginning.
export function useWholeFeed(wanted: boolean, feed: {
  loadContent: (reset?: boolean) => Promise<void>;
  loadingMore: boolean;
  hasMore: boolean;
  cursor: unknown;
}): { wholeness: FeedWholeness; retry: () => void } {
  const [asked, setAsked] = useState<unknown>(null);
  const standing = { wanted, loading: feed.loadingMore, hasMore: feed.hasMore, cursor: feed.cursor, asked };
  const step = wholeFeedStep(standing);
  // Remembered while rendering (the same pattern as useArrivalSignal): the ask itself waits
  // for the commit below.
  if (step.asked !== asked) setAsked(step.asked);

  // loadContent is recreated each render and closes over that render's bookmark, so the hand
  // is taken up again at every commit — in a layout effect, ahead of the ask below (a passive
  // effect would run after it and leave the ask holding the page before).
  const load = useRef(feed.loadContent);
  useLayoutEffect(() => { load.current = feed.loadContent; });
  // Before paint, so the feed reads "gathering" and never flashes "stalled" between the
  // decision and the request.
  useLayoutEffect(() => {
    if (asked !== null) void load.current(false);
  }, [asked]);

  return {
    wholeness: wanted ? feedWholeness({ ...standing, asked: step.asked }) : 'whole',
    retry: () => { void load.current(false); },
  };
}

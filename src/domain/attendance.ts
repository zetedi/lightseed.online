// A PERSON GOES TO A GATHERING (ring 2026-12-14; root/DECISIONS.md). A tree does not travel to
// a retreat, a being does: going is the person's own `attends` link, from their uid to the
// event's id (domain/link). This file holds the law the faces share; the soils hold the rest.
//
// Plain contract — GUARANTEED: the link is laid only by its person, only to a gathering they
// may read (firestore.rules attendableEvent; seed/schema/084 link_command), laid down by them
// (staff mend); it grants nothing; a tree's `participant` link no longer reaches a gathering on
// either soil. NOT GUARANTEED: the room — the soils count no places, so `roomIsFull` is the
// face's law alone; who goes is readable by anyone who knows the gathering's id, as every link
// is (QUESTIONS).
import { isPastEvent } from './calendar';
import { eventLastIso, type EventSpan } from './eventSpan';

// Who goes: each person once, in the order they joined (the link's moment in ms, read by the
// caller; a tie by uid).
export const attendeesOf = (links: readonly { from: string; rel: string; atMs: number }[]): string[] => {
  const seen = new Set<string>();
  return links
    .filter(l => l.rel === 'attends' && typeof l.from === 'string' && l.from !== '')
    .slice()
    .sort((a, b) => a.atMs - b.atMs || (a.from < b.from ? -1 : a.from > b.from ? 1 : 0))
    .map(l => l.from)
    .filter(uid => (seen.has(uid) ? false : (seen.add(uid), true)));
};

// The gathering's room (`eventMaxParticipants`): full once as many go as it holds. No number,
// or none above zero, is a room without walls.
export const roomIsFull = (count: number, max: number | null | undefined): boolean =>
  typeof max === 'number' && max > 0 && count >= max;

// Has the gathering ended where the reader stands? Its last day is over (the forest's Past,
// domain/pulseVisibility eventsOnView, reads the same law). A gathering without a day never ends.
export const gatheringEnded = (ev: EventSpan, nowMs: number): boolean =>
  isPastEvent(eventLastIso(ev), nowMs);

// The gatherings a person goes to, on view: the coming ones (one under way among them),
// soonest first, a gathering without a day last; or, with `history`, the ones that have ended,
// the latest first.
export function attendedOnView<T extends EventSpan>(events: readonly T[], view: { history: boolean; nowMs: number }): T[] {
  const startOf = (ev: T): number => {
    const t = ev.eventDate ? Date.parse(ev.eventDate) : NaN;
    return Number.isNaN(t) ? Infinity : t;
  };
  const on = events.filter(ev => gatheringEnded(ev, view.nowMs) === view.history);
  return view.history
    ? on.sort((a, b) => startOf(b) - startOf(a))
    : on.sort((a, b) => startOf(a) - startOf(b));
}

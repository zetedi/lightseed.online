// A BED WITH THE SIGNUP (ring 2026-12-13). A gathering may offer beds with its signup: a switch
// on the event (`eventBeds`), turned by the hand that edits it. Where it is on, the being who
// enlists a tree may ask, in the same gesture, for a bed on the gathering's nights — an
// ordinary stay (domain/stay) of an ordinary bed, which the bed's keeper answers as any other.
// The stay remembers the gathering it was asked with (`eventId`; `eventTitle` when the
// gathering is public).
//
// THE NIGHTS OF A GATHERING. A gathering stands on the days it touches (domain/placeCalendar
// eventDays). Its nights are the nights BETWEEN its first day and its last: one arrives on a
// day of the gathering and leaves on a later one, at the latest on its last day. A gathering
// of one day has the one night that follows it (the departure is the morning after).
//
// THE BEDS OFFERED, AND WHO STANDS BEHIND THE OFFER (gatheringHouses). A gathering never lists
// the beds of a house whose keeper has not stood beside it:
//  · a gathering of a community (born or adopted there by its keeper, or by staff) offers the
//    housed beds of the Light Houses that shelter that community — the house's primary
//    community, or its `shelters` edge, each laid by the house's own keeper;
//  · a gathering without a community offers the housed beds of the Light Houses its AUTHOR
//    keeps (the house's anchor), and no other.
// Always as far as THIS reader may see them. A bed is offered for the chosen nights when every
// bed of the unit a stay of it would hold (domain/bedUnit) was read and is free.
//
// Plain contract — GUARANTEED (this law; tests/eventStay.test.ts):
//  · the switch reads on only as the boolean `true` on a record of type event; anything else
//    is off, so a record written badly offers nothing;
//  · the calendar holds the gathering's days and no other; an arrival is a night of the
//    gathering, a departure a later day up to the last (the morning after, for one day);
//  · a range outside those nights is refused before any write (signUpWith asks
//    eventStayProblem first: event_stay_outside, event_stay_undated, and the stay's own law —
//    domain/stay stayRequestProblem: the past, the order, the 90 nights);
//  · a bed is listed for a range only when its whole unit is free for the whole range; a bed
//    whose nights — or whose unit-mate's nights — could not be read is not listed, and a
//    night is called full only when every bed was read and none is free;
//  · the signup's two writes go in one order, the tree and then the bed, and each outcome has
//    its own word: a failed ask after the tree was enlisted says that the tree stands and the
//    bed was not asked (signUpWith, signupWord);
//  · a gathering that is not public is named on the stay by its id alone: the bed's keeper,
//    who may not be allowed to see it, reads that there is one and nothing of it.
// GUARANTEED BY THE SOILS (firestore.rules; the node's migration 082; tests on both): the
// event's edit doors name the switch's key, and a stay's `eventId` and `eventTitle` are short
// strings, frozen after the stay's birth.
// NOT GUARANTEED:
//  · THE SOIL DOES NOT JUDGE THE NIGHTS AGAINST THE GATHERING. A stay that names a gathering
//    is the guest's word, as its note is: no rule or migration asks that the gathering exists,
//    offers beds, or holds those nights, nor that the guest's tree stands there. It grants
//    nothing — the keeper answers every stay. The face alone keeps the range inside the days;
//  · WHICH BEDS ARE LISTED IS THE FACE'S LAW, NOT A PERMISSION: any signed-in being may ask
//    any bed they can see, as before, and may write any gathering's name on the stay;
//  · nothing is rolled back: a failed ask leaves the tree enlisted;
//  · leaving the gathering does not withdraw the stay, and withdrawing the stay does not
//    leave the gathering;
//  · a requested, unanswered stay reads free (occupancy holds accepted stays only), so two
//    beings may ask the same bed for the same nights and the keeper chooses;
//  · loose beds are not offered; the gathering's host does not choose among the beds of the
//    houses, and is told nothing of the asks (the bed's keeper is); no reading lists a
//    gathering's stays — the stay names its gathering in a field, as it names its bed;
//  · a day is read where the reader stands, never in the gathering's own zone (eventSpan);
//  · the rules hold the switch's KEY, not its value (the trust eventMaxParticipants has).

import { parseYmd, ymd } from './calendar';
import { eventDays } from './placeCalendar';
import type { EventSpan } from './eventSpan';
import { stayRequestProblem } from './stay';
import { unitIsFreeFor, unitNightTaken, unitOf, type BedMarks, type HeldNights, type StayUnit } from './bedUnit';
import type { DomainKey } from './words';

export type EventStayRefusal = Extract<DomainKey, 'event_stay_outside' | 'event_stay_undated'>;

// The switch, read strictly.
export const offersBeds = (event: { type?: unknown; eventBeds?: unknown } | null | undefined): boolean =>
  !!event && event.type === 'event' && event.eventBeds === true;

const dayAfter = (day: string): string => {
  const d = parseYmd(day);
  if (!d) return day;
  const next = new Date(d.year, d.month - 1, d.day + 1);
  return ymd(next.getFullYear(), next.getMonth() + 1, next.getDate());
};

// WHAT A STAY REMEMBERS OF ITS GATHERING: the event's id, and — for a PUBLIC gathering alone —
// its title as the guest read it. The stay is read by the bed's keeper, who may not be allowed
// to see a gathering that is not public; such a gathering leaves its id and an empty title.
// The title is cut to what both soils hold (firestore.rules and the node's rule_stays: an id
// of 1 to 128 characters, a title of at most 240), by whole characters — never through one.
// Nothing when the gathering has no usable id.
export const STAY_EVENT_ID_MAX = 128;
export const STAY_EVENT_TITLE_MAX = 240;
export const stayEventMark = (event: { id?: unknown; title?: unknown; visibility?: unknown } | null | undefined): { eventId: string; eventTitle: string } | null => {
  const id = typeof event?.id === 'string' ? event.id : '';
  if (!id || id.length > STAY_EVENT_ID_MAX) return null;
  let title = '';
  for (const char of event?.visibility === 'public' && typeof event.title === 'string' ? event.title : '') {
    if (title.length + char.length > STAY_EVENT_TITLE_MAX) break;
    title += char;
  }
  return { eventId: id, eventTitle: title };
};

// What a guest of the gathering may choose from.
export interface StayWindow {
  days: string[];          // the days the calendar shows: the gathering's own, first to last
  nights: string[];        // the days one may ARRIVE on (the night that begins on each)
  lastDeparture: string;   // the latest departure day
}

export const eventStayWindow = (span: EventSpan): StayWindow | null => {
  const days = eventDays(span);
  if (days.length === 0) return null;
  return days.length === 1
    ? { days, nights: days, lastDeparture: dayAfter(days[0]) }
    : { days, nights: days.slice(0, -1), lastDeparture: days[days.length - 1] };
};

// Is there still a night to ask for? (None once the last night has begun to pass, and none
// for an undated gathering.)
export const hasNightsAhead = (w: StayWindow | null, today: string): boolean =>
  !!w && w.nights.some(night => night >= today);

// The whole of what may still be asked: from the first night not yet past to the last
// departure — what the calendar wears when the bed is first added. Nothing when every night
// has passed.
export interface NightPick { from?: string; to?: string }
export const wholeEventStay = (w: StayWindow, today: string): NightPick => {
  const from = w.nights.find(night => night >= today);
  return from ? { from, to: w.lastDeparture } : {};
};

// THE GESTURE, the single bed's own (components/beds/BedCalendar): a first tap names the
// arrival, a later day the departure; a tap after both begins again. The last day is no
// arrival: tapped first it changes nothing, and tapped after both it moves the departure to
// itself (the stay is lengthened to the last morning without beginning again). A day outside
// the gathering changes nothing. A gathering of one day has one night: the tap takes it, a
// second tap lays it down.
export const pickEventNight = (w: StayWindow, pick: NightPick, day: string): NightPick => {
  if (!w.days.includes(day)) return pick;
  if (w.days.length === 1) return pick.from ? {} : { from: day, to: w.lastDeparture };
  const arrival = w.nights.includes(day);
  if (!pick.from) return arrival ? { from: day } : pick;
  if (pick.to) return arrival ? { from: day } : day > pick.from && day !== pick.to ? { from: pick.from, to: day } : pick;
  if (day > pick.from) return { from: pick.from, to: day };
  return arrival ? { from: day } : pick;
};

// Is this day one of the chosen nights? [from, to): the departure day is not a night.
export const isPickedNight = (pick: NightPick, day: string): boolean =>
  !!pick.from && (pick.to ? day >= pick.from && day < pick.to : day === pick.from);

// Why this range cannot be asked with this gathering — or null when it may. A key the
// dictionary speaks, or the stay law's own line.
export const eventStayProblem = (w: StayWindow | null, fromDate: string | undefined, toDate: string | undefined, nowMs: number): string | null => {
  if (!w) return 'event_stay_undated' satisfies EventStayRefusal;
  if (!fromDate || !toDate) return 'stay_choose_nights';
  if (!w.nights.includes(fromDate) || toDate <= fromDate || toDate > w.lastDeparture) return 'event_stay_outside' satisfies EventStayRefusal;
  return stayRequestProblem(fromDate, toDate, nowMs);
};

// THE HOUSES OF A GATHERING, among the Light Houses this reader may see — only houses whose
// keeper stands beside the gathering. With a community: the houses that shelter it (their
// primary community, or a `shelters` edge to it; both are the house's keeper's own acts), for
// a gathering born or adopted there by the community's keeper. Without one: the houses the
// gathering's author keeps. A gathering with neither a community nor an author has no house.
export const gatheringHouses = <H extends { id: string; communityId?: string; anchorUid?: string }>(
  event: { communityId?: string | null; authorId?: string | null },
  houses: readonly H[],
  shelteringIds: ReadonlySet<string>,
): H[] => {
  const community = typeof event.communityId === 'string' ? event.communityId : '';
  if (community) return houses.filter(h => h.communityId === community || shelteringIds.has(h.id));
  const author = typeof event.authorId === 'string' ? event.authorId : '';
  return author ? houses.filter(h => !!h.anchorUid && h.anchorUid === author) : [];
};

// What was read of the beds' nights: each bed's ranges by its id; absent or null = not read.
export type BedsNights = ReadonlyMap<string, readonly HeldNights[] | null>;

// The unit a stay of this bed would hold, with the nights of every bed of it — or null when
// any of them was not read.
const readUnit = <B extends BedMarks>(bed: B, beds: readonly B[], nights: BedsNights): { unit: StayUnit<B>; held: Map<string, readonly HeldNights[]> } | null => {
  const unit = unitOf(bed, beds);
  const held = new Map<string, readonly HeldNights[]>();
  for (const b of unit.beds) {
    const ranges = nights.get(b.id);
    if (!ranges) return null;
    held.set(b.id, ranges);
  }
  return { unit, held };
};

export interface OfferedBed<B extends BedMarks = BedMarks> { bed: B; unit: StayUnit<B> }

// The beds that may be asked for the whole range, in the order they were given.
export const bedsFreeForNights = <B extends BedMarks>(beds: readonly B[], nights: BedsNights, fromDate: string, toDate: string): OfferedBed<B>[] =>
  beds.flatMap(bed => {
    const read = readUnit(bed, beds, nights);
    return read && unitIsFreeFor(read.unit.beds.map(b => b.id), read.held, fromDate, toDate) ? [{ bed, unit: read.unit }] : [];
  });

// Is this night full? Only when every bed was read and none of them is free: a bed that could
// not be read leaves the night unknown, never full.
export const nightIsFull = (beds: readonly BedMarks[], nights: BedsNights, night: string): boolean =>
  beds.length > 0 && beds.every(bed => {
    const read = readUnit(bed, beds, nights);
    return !!read && unitNightTaken(read.unit.beds.map(b => b.id), read.held, night);
  });

// How many beds could not be judged, their own nights or a unit-mate's unread.
export const bedsUnread = (beds: readonly BedMarks[], nights: BedsNights): number =>
  beds.filter(bed => !readUnit(bed, beds, nights)).length;

// THE SIGNUP'S TWO WRITES, in their one order: the tree is enlisted (unless it already stands
// there), then the bed is asked. The range is judged BEFORE either write; nothing is rolled
// back afterwards. The hands are the caller's (hooks/useEventSignup) — this law holds the
// order and names what happened.
export type SignupOutcome =
  | { outcome: 'done'; enlisted: boolean; bedAsked: boolean }
  | { outcome: 'refused'; problem: string }                         // nothing was written
  | { outcome: 'enlist_failed'; message: string }                   // nothing was written
  | { outcome: 'bed_failed'; enlisted: boolean; message: string };  // the bed was not asked; the tree stands if it was enlisted here

const messageOf = (e: unknown): string => (e instanceof Error ? e.message : '');

export const signUpWith = async (
  plan: { joined: boolean; window: StayWindow | null; nowMs: number; ask?: { fromDate: string; toDate: string } },
  hands: { enlist: () => Promise<unknown>; askBed: () => Promise<unknown> },
): Promise<SignupOutcome> => {
  if (plan.ask) {
    const problem = eventStayProblem(plan.window, plan.ask.fromDate, plan.ask.toDate, plan.nowMs);
    if (problem) return { outcome: 'refused', problem };
  }
  const enlisting = !plan.joined;
  if (enlisting) {
    try { await hands.enlist(); } catch (e) { return { outcome: 'enlist_failed', message: messageOf(e) }; }
  }
  if (!plan.ask) return { outcome: 'done', enlisted: enlisting, bedAsked: false };
  try { await hands.askBed(); } catch (e) { return { outcome: 'bed_failed', enlisted: enlisting, message: messageOf(e) }; }
  return { outcome: 'done', enlisted: enlisting, bedAsked: true };
};

// What is said of an outcome: a key the dictionary speaks, or the soil's own line. A failed
// ask after the tree was enlisted has its own sentence — the tree stands, the bed was not
// asked — whatever the soil said.
export type SignupWord = Extract<DomainKey,
  'event_signup_toast' | 'event_signup_bed_toast' | 'stay_requested_toast' | 'event_signup_bed_failed' | 'err_participation' | 'err_stay_request'>;
export const signupWord = (r: SignupOutcome): string => {
  switch (r.outcome) {
    case 'refused': return r.problem;
    case 'enlist_failed': return r.message || ('err_participation' satisfies SignupWord);
    case 'bed_failed': return r.enlisted ? ('event_signup_bed_failed' satisfies SignupWord) : r.message || ('err_stay_request' satisfies SignupWord);
    case 'done': return (!r.bedAsked ? 'event_signup_toast' : r.enlisted ? 'event_signup_bed_toast' : 'stay_requested_toast') satisfies SignupWord;
  }
};
// Is the gesture over? When all was done — and when the tree was enlisted here though the bed
// failed: what remains is asked again from the participants, not from a form that would
// enlist the tree a second time.
export const signupEnded = (r: SignupOutcome): boolean =>
  r.outcome === 'done' || (r.outcome === 'bed_failed' && r.enlisted);

// THE CALENDAR'S SHAPE: the gathering's days laid in weeks (Sunday first, as domain/calendar
// monthGrid), every other cell empty. A month that begins inside the span is told by its
// first shown day (`monthStart`).
export interface EventDayCell { dateStr: string; day: number; month: number; year: number; monthStart: boolean }
export const eventDayGrid = (days: readonly string[]): (EventDayCell | null)[][] => {
  const weeks: (EventDayCell | null)[][] = [];
  let week: (EventDayCell | null)[] = [];
  let lastMonth = '';
  for (const dateStr of days) {
    const d = parseYmd(dateStr);
    if (!d) continue;
    const weekday = new Date(d.year, d.month - 1, d.day).getDay();
    // A day whose place in the week is already behind us begins the next week.
    if (week.length > weekday) {
      while (week.length < 7) week.push(null);
      weeks.push(week);
      week = [];
    }
    while (week.length < weekday) week.push(null);
    const monthKey = `${d.year}-${d.month}`;
    week.push({ dateStr, day: d.day, month: d.month, year: d.year, monthStart: monthKey !== lastMonth });
    lastMonth = monthKey;
  }
  if (week.length) {
    while (week.length < 7) week.push(null);
    weeks.push(week);
  }
  return weeks;
};

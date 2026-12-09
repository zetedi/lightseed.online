// THE CALENDAR OF A PLACE (ring 2026-12-09). The lists a place already shows — its gatherings
// and its beds — laid on the days of a month. Nothing new is read: the events are the events
// tab's own, the beds are the beds page's own, and a bed's busy nights are its public,
// identity-free occupancy (domain/stay; the same ranges a single bed's calendar reads).
//
// Plain contract — GUARANTEED:
//  · A gathering stands on every local day it touches, from its first day to its last
//    (domain/eventSpan: the end counts only when it stands), where the reader stands. A
//    gathering without a readable date stands on no day and is returned apart (undatedOf), so
//    the calendar can name what it could not place instead of losing it.
//  · A span is drawn for at most MAX_EVENT_DAYS days; a record whose end was written years
//    away cannot fill every month of the calendar.
//  · Within a day, gatherings stand in the order they begin (a retreat already under way before
//    the evening's circle); equal beginnings keep the order they were given.
//  · A day in the beds calendar is the NIGHT that begins on it: a bed is occupied on a day when
//    an occupancy range holds that night, [arrival, departure) — the departure day is free
//    (domain/calendar isNightBooked, the single bed's own reading). A bed whose occupancy could
//    not be read is counted neither free nor occupied: it is returned apart (unread).
// NOT GUARANTEED: that the lists handed in are whole (the events feed arrives page by page — the
// shell says so while it gathers); a wall-clock date is read where the reader stands, never in
// the gathering's own zone; occupancy holds ACCEPTED stays only, so a requested night reads free.
// Enforced by tests/placeCalendar.test.ts.

import { isNightBooked, ymd } from './calendar';
import { eventEndMs, eventStartMs, type EventSpan } from './eventSpan';

export const MAX_EVENT_DAYS = 366;

const dayOf = (d: Date): string => ymd(d.getFullYear(), d.getMonth() + 1, d.getDate());

// The local days a gathering touches, first to last; none without a readable beginning.
export const eventDays = (span: EventSpan): string[] => {
  const start = eventStartMs(span);
  if (start === null) return [];
  const first = new Date(start);
  const last = dayOf(new Date(eventEndMs(span) ?? start));
  const days: string[] = [];
  // Whole days through the Date constructor, so a clock change never skips or repeats a day.
  for (let i = 0; i < MAX_EVENT_DAYS; i++) {
    const day = dayOf(new Date(first.getFullYear(), first.getMonth(), first.getDate() + i));
    days.push(day);
    if (day >= last) break;
  }
  return days;
};

// Every day that holds a gathering, with its gatherings in the order they begin.
export const eventsByDay = <T extends EventSpan>(events: readonly T[]): Map<string, T[]> => {
  const byDay = new Map<string, T[]>();
  const dated = events
    .map((event, given) => ({ event, given, start: eventStartMs(event) }))
    .filter((e): e is { event: T; given: number; start: number } => e.start !== null)
    .sort((a, b) => a.start - b.start || a.given - b.given);
  for (const { event } of dated) {
    for (const day of eventDays(event)) {
      const held = byDay.get(day);
      if (held) held.push(event); else byDay.set(day, [event]);
    }
  }
  return byDay;
};

// The gatherings the calendar cannot place, in the order they were given.
export const undatedOf = <T extends EventSpan>(events: readonly T[]): T[] =>
  events.filter(event => eventStartMs(event) === null);

export interface NightRange { fromDate: string; toDate: string }

export interface BedsOnNight<B> {
  occupied: B[];
  free: B[];
  unread: B[];   // occupancy not read: neither free nor occupied
}

// The beds of a place on one night. `occupancy` holds each bed's ranges by its id; a bed absent
// from it, or held as null, was not read.
export const bedsOnNight = <B extends { id: string }>(
  beds: readonly B[],
  occupancy: ReadonlyMap<string, readonly NightRange[] | null>,
  night: string,
): BedsOnNight<B> => {
  const result: BedsOnNight<B> = { occupied: [], free: [], unread: [] };
  for (const bed of beds) {
    const ranges = occupancy.get(bed.id);
    if (!ranges) result.unread.push(bed);
    else if (isNightBooked(night, ranges as NightRange[])) result.occupied.push(bed);
    else result.free.push(bed);
  }
  return result;
};

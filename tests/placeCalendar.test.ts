import { describe, expect, it } from 'vitest';
import { MAX_EVENT_DAYS, bedsOnNight, eventDays, eventsByDay, undatedOf } from '../src/domain/placeCalendar';

// THE CALENDAR OF A PLACE (ring 2026-12-09): gatherings and beds laid on the days of a month.
// Dates are built in the runner's own zone, as the event forms write them, so the days are the
// same under any zone the runner stands in.

const local = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min).toISOString();

describe('a gathering stands on every day it touches', () => {
  it('a single moment stands on its one day', () => {
    expect(eventDays({ eventDate: local(2026, 12, 24, 13, 37) })).toEqual(['2026-12-24']);
  });
  it('reads the wall-clock form the event forms write', () => {
    expect(eventDays({ eventDate: '2026-10-20T18:00' })).toEqual(['2026-10-20']);
    expect(eventDays({ eventDate: '2026-10-20T18:00', eventEndDate: '2026-10-22T10:00' }))
      .toEqual(['2026-10-20', '2026-10-21', '2026-10-22']);
  });
  it('a span stands from its first day to its last, across a month and a year', () => {
    expect(eventDays({ eventDate: local(2026, 12, 30, 18), eventEndDate: local(2027, 1, 2, 9) }))
      .toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  });
  it('a span within one day is one day, however late it ends', () => {
    expect(eventDays({ eventDate: local(2026, 11, 6, 9), eventEndDate: local(2026, 11, 6, 23, 59) })).toEqual(['2026-11-06']);
  });
  it('neither skips nor repeats a day across a clock change', () => {
    expect(eventDays({ eventDate: local(2026, 10, 24, 20), eventEndDate: local(2026, 10, 26, 10) }))
      .toEqual(['2026-10-24', '2026-10-25', '2026-10-26']);
    expect(eventDays({ eventDate: local(2027, 3, 27, 20), eventEndDate: local(2027, 3, 29, 10) }))
      .toEqual(['2027-03-27', '2027-03-28', '2027-03-29']);
  });
  it('an end that does not stand is no end', () => {
    expect(eventDays({ eventDate: local(2026, 11, 6), eventEndDate: local(2026, 11, 1) })).toEqual(['2026-11-06']);
    expect(eventDays({ eventDate: local(2026, 11, 6), eventEndDate: 'not a date' })).toEqual(['2026-11-06']);
  });
  it('without a readable beginning it stands on no day', () => {
    expect(eventDays({})).toEqual([]);
    expect(eventDays({ eventDate: '' })).toEqual([]);
    expect(eventDays({ eventDate: null })).toEqual([]);
    expect(eventDays({ eventDate: 'soon' })).toEqual([]);
    expect(eventDays({ eventEndDate: local(2026, 11, 8) })).toEqual([]);
  });
  it('an end written years away is drawn for a bounded number of days', () => {
    const days = eventDays({ eventDate: local(2026, 1, 1), eventEndDate: local(2099, 1, 1) });
    expect(days).toHaveLength(MAX_EVENT_DAYS);
    expect(days[0]).toBe('2026-01-01');
    expect(days[days.length - 1]).toBe('2027-01-01');
  });
});

describe('the days of a place hold its gatherings', () => {
  type Gathering = { id: string; eventDate?: string; eventEndDate?: string };
  const retreat = { id: 'retreat', eventDate: local(2026, 12, 10, 9), eventEndDate: local(2026, 12, 12, 15) };
  const circle = { id: 'circle', eventDate: local(2026, 12, 11, 19) };
  const dawn = { id: 'dawn', eventDate: local(2026, 12, 11, 6) };
  const unplaced: Gathering = { id: 'copy' };
  const unreadable = { id: 'odd', eventDate: 'whenever' };

  it('each day lists what touches it, in the order it begins', () => {
    const byDay = eventsByDay<Gathering>([circle, unplaced, retreat, dawn, unreadable]);
    expect([...byDay.keys()].sort()).toEqual(['2026-12-10', '2026-12-11', '2026-12-12']);
    expect(byDay.get('2026-12-10')!.map(e => e.id)).toEqual(['retreat']);
    // The retreat began the day before, so it stands first; then the dawn, then the evening.
    expect(byDay.get('2026-12-11')!.map(e => e.id)).toEqual(['retreat', 'dawn', 'circle']);
    expect(byDay.get('2026-12-12')!.map(e => e.id)).toEqual(['retreat']);
  });
  it('equal beginnings keep the order they were given', () => {
    const a = { id: 'a', eventDate: local(2026, 12, 11, 19) };
    const b = { id: 'b', eventDate: local(2026, 12, 11, 19) };
    expect(eventsByDay([b, a]).get('2026-12-11')!.map(e => e.id)).toEqual(['b', 'a']);
    expect(eventsByDay([a, b]).get('2026-12-11')!.map(e => e.id)).toEqual(['a', 'b']);
  });
  it('what cannot be placed is returned apart, never lost', () => {
    expect(undatedOf<Gathering>([circle, unplaced, retreat, unreadable]).map(e => e.id)).toEqual(['copy', 'odd']);
    const placed = new Set([...eventsByDay<Gathering>([circle, unplaced, retreat, unreadable]).values()].flat().map(e => e.id));
    expect(placed).toEqual(new Set(['circle', 'retreat']));
  });
  it('an empty place has an empty calendar', () => {
    expect(eventsByDay([]).size).toBe(0);
    expect(undatedOf([])).toEqual([]);
  });
});

describe('the beds of a place on one night', () => {
  const beds = [{ id: 'oak' }, { id: 'reed' }, { id: 'fig' }, { id: 'moss' }];
  const occupancy = new Map<string, { fromDate: string; toDate: string }[] | null>([
    ['oak', [{ fromDate: '2026-12-10', toDate: '2026-12-13' }]],
    ['reed', []],
    ['fig', [{ fromDate: '2026-12-01', toDate: '2026-12-03' }, { fromDate: '2026-12-12', toDate: '2026-12-14' }]],
    ['moss', null],
  ]);
  const ids = (r: { occupied: { id: string }[]; free: { id: string }[]; unread: { id: string }[] }) =>
    ({ occupied: r.occupied.map(b => b.id), free: r.free.map(b => b.id), unread: r.unread.map(b => b.id) });

  it('a held night is occupied, an empty one free, in the order the beds were given', () => {
    expect(ids(bedsOnNight(beds, occupancy, '2026-12-10'))).toEqual({ occupied: ['oak'], free: ['reed', 'fig'], unread: ['moss'] });
    expect(ids(bedsOnNight(beds, occupancy, '2026-12-12'))).toEqual({ occupied: ['oak', 'fig'], free: ['reed'], unread: ['moss'] });
  });
  it('the departure day is free — the night belongs to the next guest', () => {
    expect(ids(bedsOnNight(beds, occupancy, '2026-12-13')).occupied).toEqual(['fig']);
    expect(ids(bedsOnNight(beds, occupancy, '2026-12-14')).occupied).toEqual([]);
    expect(ids(bedsOnNight(beds, occupancy, '2026-12-09')).occupied).toEqual([]);
  });
  it('a bed that was not read is neither free nor occupied', () => {
    const night = bedsOnNight([...beds, { id: 'new' }], occupancy, '2026-12-10');
    expect(night.unread.map(b => b.id)).toEqual(['moss', 'new']);
    expect(night.occupied.length + night.free.length).toBe(3);
  });
  it('no beds, no night', () => {
    expect(bedsOnNight([], occupancy, '2026-12-10')).toEqual({ occupied: [], free: [], unread: [] });
  });
});

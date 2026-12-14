import { describe, it, expect } from 'vitest';
import { attendeesOf, roomIsFull, gatheringEnded, attendedOnView } from '../src/domain/attendance';
import { eventsOnView } from '../src/domain/pulseVisibility';

// A PERSON GOES TO A GATHERING (ring 2026-12-14): the law the faces share — who goes, whether
// the room is full, whether the gathering has ended, and a person's gatherings on view.

const NOW = new Date(2027, 0, 15, 12).getTime();

describe('attendeesOf — each person once, in the order they joined', () => {
  it('keeps only attends links, orders by moment, then by uid, and names each person once', () => {
    expect(attendeesOf([
      { from: 'cara', rel: 'attends', atMs: 30 },
      { from: 'ana', rel: 'attends', atMs: 10 },
      { from: 'tree1', rel: 'participant', atMs: 5 },
      { from: 'bo', rel: 'attends', atMs: 10 },
      { from: 'ana', rel: 'attends', atMs: 40 },
      { from: '', rel: 'attends', atMs: 1 },
    ])).toEqual(['ana', 'bo', 'cara']);
  });
  it('an empty gathering has no one', () => { expect(attendeesOf([])).toEqual([]); });
});

describe('roomIsFull — the face\'s law; the soils count no places', () => {
  it('fills at the number it holds', () => {
    expect(roomIsFull(2, 3)).toBe(false);
    expect(roomIsFull(3, 3)).toBe(true);
    expect(roomIsFull(4, 3)).toBe(true);
  });
  it('a room without a number, or with none above zero, has no walls', () => {
    for (const max of [undefined, null, 0, -1]) expect(roomIsFull(99, max)).toBe(false);
  });
});

describe('gatheringEnded — the forest\'s Past, the same law', () => {
  it('ends once its last day is over, never while it runs, never without a day', () => {
    expect(gatheringEnded({ eventDate: '2027-01-14T18:00' }, NOW)).toBe(true);
    expect(gatheringEnded({ eventDate: '2027-01-15T08:00' }, NOW)).toBe(false);
    expect(gatheringEnded({ eventDate: '2027-01-10T18:00', eventEndDate: '2027-01-16T12:00' }, NOW)).toBe(false);
    expect(gatheringEnded({}, NOW)).toBe(false);
  });
  it('agrees with eventsOnView: what the forest hides as past is what has ended here', () => {
    const base = { authorId: 'u', lifetreeId: '', communityId: '', visibility: 'public' as const };
    const evs = [
      { ...base, eventDate: '2027-01-14T18:00' },
      { ...base, eventDate: '2027-01-15T08:00' },
      { ...base, eventDate: '2027-01-10T18:00', eventEndDate: '2027-01-16T12:00' },
    ];
    const shown = new Set(eventsOnView(evs, { signedIn: true, showPast: false, nowMs: NOW }));
    expect(shown.size).toBe(2);
    for (const ev of evs) expect(gatheringEnded(ev, NOW)).toBe(!shown.has(ev));
  });
});

describe('attendedOnView — the coming ones, or the history', () => {
  const evs = [
    { id: 'last-week', eventDate: '2027-01-08T10:00' },
    { id: 'yesterday', eventDate: '2027-01-14T10:00' },
    { id: 'retreat-now', eventDate: '2027-01-12T10:00', eventEndDate: '2027-01-18T10:00' },
    { id: 'next-month', eventDate: '2027-02-15T10:00' },
    { id: 'tomorrow', eventDate: '2027-01-16T10:00' },
    { id: 'undated' },
  ];
  it('the coming ones, soonest first, the one under way among them, the undated last', () => {
    expect(attendedOnView(evs, { history: false, nowMs: NOW }).map(e => e.id)).toEqual(['retreat-now', 'tomorrow', 'next-month', 'undated']);
  });
  it('the history, the latest first', () => {
    expect(attendedOnView(evs, { history: true, nowMs: NOW }).map(e => e.id)).toEqual(['yesterday', 'last-week']);
  });
  it('leaves the list it was given as it was', () => {
    const copy = evs.map(e => e.id);
    attendedOnView(evs, { history: false, nowMs: NOW });
    expect(evs.map(e => e.id)).toEqual(copy);
  });
});

import { describe, expect, it } from 'vitest';
import {
  offersBeds, eventStayWindow, wholeEventStay, pickEventNight, isPickedNight, eventStayProblem,
  gatheringHouses, bedsFreeForNights, nightIsFull, bedsUnread, eventDayGrid, stayEventMark, hasNightsAhead,
  signUpWith, signupWord, signupEnded, type SignupOutcome,
} from '../src/domain/eventStay';
import { DOMAIN_KEYS } from '../src/domain/words';

// A BED WITH THE SIGNUP (ring 2026-12-13): the nights of a gathering, the gesture that chooses
// them, and the beds that may be asked for them.

const retreat = { eventDate: '2027-01-10T16:00', eventEndDate: '2027-01-13T11:00' };   // Sun → Wed
const evening = { eventDate: '2027-01-10T19:00' };
const NOW = new Date(2027, 0, 1, 12).getTime();
const bed = (id: string, extra: Record<string, unknown> = {}) => ({ id, treeType: 'BED', lightHouseId: 'house', anchorUid: 'keeper', ...extra });

describe('offersBeds — the switch is read strictly', () => {
  it('is on only as the boolean true on an event', () => {
    expect(offersBeds({ type: 'event', eventBeds: true })).toBe(true);
    expect(offersBeds({ type: 'event' })).toBe(false);
    expect(offersBeds({ type: 'event', eventBeds: false })).toBe(false);
    expect(offersBeds({ type: 'event', eventBeds: 'true' })).toBe(false);
    expect(offersBeds({ type: 'event', eventBeds: 1 })).toBe(false);
    expect(offersBeds({ type: 'offering', eventBeds: true })).toBe(false);
    expect(offersBeds(null)).toBe(false);
  });
});

describe('stayEventMark — what a stay remembers of its gathering', () => {
  it('the id, and the title of a public gathering as read', () => {
    expect(stayEventMark({ id: 'ev1', title: 'Winter retreat', visibility: 'public' })).toEqual({ eventId: 'ev1', eventTitle: 'Winter retreat' });
    expect(stayEventMark({ id: 'ev1', visibility: 'public' })).toEqual({ eventId: 'ev1', eventTitle: '' });
  });
  it('a gathering that is not public is named by its id alone — the bed\'s keeper may not see it', () => {
    for (const visibility of ['private', 'community', 'node', 'invited', undefined, '', 'PUBLIC']) {
      expect(stayEventMark({ id: 'ev1', title: 'Closed circle', visibility }), String(visibility)).toEqual({ eventId: 'ev1', eventTitle: '' });
    }
  });
  it('a title is cut to what the soils hold, never through a character', () => {
    const open = (title: string) => stayEventMark({ id: 'ev1', title, visibility: 'public' })!.eventTitle;
    expect(open('x'.repeat(300))).toHaveLength(240);
    const suns = open('🌞'.repeat(200));
    expect(suns.length).toBe(240);
    expect([...suns]).toHaveLength(120);
    expect(open('x'.repeat(239) + '🌞')).toBe('x'.repeat(239));
    expect(open('聚'.repeat(300))).toBe('聚'.repeat(240));
  });
  it('a gathering without a usable id leaves no mark', () => {
    expect(stayEventMark(null)).toBeNull();
    expect(stayEventMark({ title: 'Nameless', visibility: 'public' })).toBeNull();
    expect(stayEventMark({ id: '' })).toBeNull();
    expect(stayEventMark({ id: 'x'.repeat(129) })).toBeNull();
  });
});

describe('eventStayWindow — the nights of a gathering', () => {
  it('a gathering of days offers the nights between its first day and its last', () => {
    expect(eventStayWindow(retreat)).toEqual({
      days: ['2027-01-10', '2027-01-11', '2027-01-12', '2027-01-13'],
      nights: ['2027-01-10', '2027-01-11', '2027-01-12'],
      lastDeparture: '2027-01-13',
    });
  });
  it('a gathering of one day offers the one night that follows it', () => {
    expect(eventStayWindow(evening)).toEqual({ days: ['2027-01-10'], nights: ['2027-01-10'], lastDeparture: '2027-01-11' });
    expect(eventStayWindow({ eventDate: '2027-01-31T19:00' })?.lastDeparture).toBe('2027-02-01');
    expect(eventStayWindow({ eventDate: '2026-12-31T19:00' })?.lastDeparture).toBe('2027-01-01');
  });
  it('a gathering across midnight has its one night', () => {
    expect(eventStayWindow({ eventDate: '2027-01-10T20:00', eventEndDate: '2027-01-11T02:00' }))
      .toEqual({ days: ['2027-01-10', '2027-01-11'], nights: ['2027-01-10'], lastDeparture: '2027-01-11' });
  });
  it('an undated gathering offers nothing', () => {
    expect(eventStayWindow({})).toBeNull();
    expect(eventStayWindow({ eventDate: 'soon' })).toBeNull();
  });
});

describe('wholeEventStay — what the calendar wears when the bed is added', () => {
  const w = eventStayWindow(retreat)!;
  it('the whole gathering while none of it has passed', () => {
    expect(wholeEventStay(w, '2027-01-01')).toEqual({ from: '2027-01-10', to: '2027-01-13' });
    expect(wholeEventStay(w, '2027-01-10')).toEqual({ from: '2027-01-10', to: '2027-01-13' });
  });
  it('says whether a night is still ahead', () => {
    expect(hasNightsAhead(w, '2027-01-12')).toBe(true);
    expect(hasNightsAhead(w, '2027-01-13')).toBe(false);
    expect(hasNightsAhead(null, '2027-01-01')).toBe(false);
  });
  it('from today once it has begun, and nothing once its last night has passed', () => {
    expect(wholeEventStay(w, '2027-01-12')).toEqual({ from: '2027-01-12', to: '2027-01-13' });
    expect(wholeEventStay(w, '2027-01-13')).toEqual({});
    expect(wholeEventStay(eventStayWindow(evening)!, '2027-01-10')).toEqual({ from: '2027-01-10', to: '2027-01-11' });
    expect(wholeEventStay(eventStayWindow(evening)!, '2027-01-11')).toEqual({});
  });
});

describe('pickEventNight — arrival, then departure, inside the gathering', () => {
  const w = eventStayWindow(retreat)!;
  it('a first tap names the arrival, a later day the departure', () => {
    const arrived = pickEventNight(w, {}, '2027-01-11');
    expect(arrived).toEqual({ from: '2027-01-11' });
    expect(pickEventNight(w, arrived, '2027-01-13')).toEqual({ from: '2027-01-11', to: '2027-01-13' });
  });
  it('an earlier day moves the arrival; a tap after both begins again', () => {
    expect(pickEventNight(w, { from: '2027-01-12' }, '2027-01-10')).toEqual({ from: '2027-01-10' });
    expect(pickEventNight(w, { from: '2027-01-10', to: '2027-01-13' }, '2027-01-11')).toEqual({ from: '2027-01-11' });
  });
  it('the last day is a departure only, and a day outside the gathering changes nothing', () => {
    expect(pickEventNight(w, {}, '2027-01-13')).toEqual({});
    const whole = { from: '2027-01-10', to: '2027-01-13' };
    expect(pickEventNight(w, whole, '2027-01-13')).toBe(whole);
    expect(pickEventNight(w, whole, '2027-01-14')).toBe(whole);
    expect(pickEventNight(w, whole, '2027-01-09')).toBe(whole);
  });
  it('after both are chosen, the last day lengthens the stay to itself; any other day begins again', () => {
    const short = { from: '2027-01-10', to: '2027-01-12' };
    expect(pickEventNight(w, short, '2027-01-13')).toEqual({ from: '2027-01-10', to: '2027-01-13' });
    expect(pickEventNight(w, short, '2027-01-12')).toEqual({ from: '2027-01-12' });
    expect(pickEventNight(w, short, '2027-01-10')).toEqual({ from: '2027-01-10' });
  });
  it('a gathering of one day: the tap takes its night, a second lays it down', () => {
    const one = eventStayWindow(evening)!;
    const taken = pickEventNight(one, {}, '2027-01-10');
    expect(taken).toEqual({ from: '2027-01-10', to: '2027-01-11' });
    expect(pickEventNight(one, taken, '2027-01-10')).toEqual({});
  });
  it('the chosen nights are [arrival, departure)', () => {
    const pick = { from: '2027-01-10', to: '2027-01-12' };
    expect(['2027-01-10', '2027-01-11', '2027-01-12'].map(d => isPickedNight(pick, d))).toEqual([true, true, false]);
    expect(isPickedNight({ from: '2027-01-10' }, '2027-01-10')).toBe(true);
    expect(isPickedNight({}, '2027-01-10')).toBe(false);
  });
});

describe('eventStayProblem — what is refused before the write', () => {
  const w = eventStayWindow(retreat)!;
  it('a range inside the gathering may be asked', () => {
    expect(eventStayProblem(w, '2027-01-10', '2027-01-13', NOW)).toBeNull();
    expect(eventStayProblem(w, '2027-01-12', '2027-01-13', NOW)).toBeNull();
    expect(eventStayProblem(eventStayWindow(evening), '2027-01-10', '2027-01-11', NOW)).toBeNull();
  });
  it('a range that leaves the gathering is refused', () => {
    expect(eventStayProblem(w, '2027-01-09', '2027-01-12', NOW)).toBe('event_stay_outside');
    expect(eventStayProblem(w, '2027-01-10', '2027-01-14', NOW)).toBe('event_stay_outside');
    expect(eventStayProblem(w, '2027-01-13', '2027-01-14', NOW)).toBe('event_stay_outside');   // the last day is no arrival
    expect(eventStayProblem(w, '2027-01-12', '2027-01-11', NOW)).toBe('event_stay_outside');
    expect(eventStayProblem(eventStayWindow(evening), '2027-01-10', '2027-01-12', NOW)).toBe('event_stay_outside');
  });
  it('an undated gathering, an unfinished choice and a past night are each named', () => {
    expect(eventStayProblem(null, '2027-01-10', '2027-01-11', NOW)).toBe('event_stay_undated');
    expect(eventStayProblem(w, '2027-01-10', undefined, NOW)).toBe('stay_choose_nights');
    expect(eventStayProblem(w, '2027-01-10', '2027-01-13', new Date(2027, 0, 11, 9).getTime())).toBe('stay_past');
  });
  it('the refusals are words of the domain', () => {
    for (const key of ['event_stay_outside', 'event_stay_undated']) expect(DOMAIN_KEYS as readonly string[]).toContain(key);
  });
});

describe('gatheringHouses — only houses whose keeper stands beside the gathering', () => {
  const houses = [
    { id: 'h1', communityId: 'c1', anchorUid: 'ann' },
    { id: 'h2', communityId: 'c2', anchorUid: 'ben' },
    { id: 'h3', communityId: 'c3', anchorUid: 'ann' },
    { id: 'h4', anchorUid: 'cat' },
    { id: 'h5' },
  ];
  it('with a community: the houses that shelter it, by their own mark or by an edge', () => {
    expect(gatheringHouses({ communityId: 'c1', authorId: 'zed' }, houses, new Set()).map(h => h.id)).toEqual(['h1']);
    expect(gatheringHouses({ communityId: 'c1', authorId: 'zed' }, houses, new Set(['h3'])).map(h => h.id)).toEqual(['h1', 'h3']);
  });
  it('with a community, the author\'s own houses elsewhere are not offered', () => {
    expect(gatheringHouses({ communityId: 'c2', authorId: 'ann' }, houses, new Set()).map(h => h.id)).toEqual(['h2']);
  });
  it('without one: the houses its author keeps, and no other — a stranger\'s gathering lists no one\'s beds', () => {
    expect(gatheringHouses({ authorId: 'ann' }, houses, new Set(['h2'])).map(h => h.id)).toEqual(['h1', 'h3']);
    expect(gatheringHouses({ authorId: 'zed' }, houses, new Set(['h1', 'h2', 'h3', 'h4', 'h5']))).toEqual([]);
  });
  it('a gathering with neither a community nor an author has no house — not even a house without a keeper', () => {
    expect(gatheringHouses({}, houses, new Set(['h1']))).toEqual([]);
    expect(gatheringHouses({ communityId: '', authorId: '' }, houses, new Set())).toEqual([]);
    expect(gatheringHouses({ communityId: null, authorId: null }, houses, new Set())).toEqual([]);
  });
});

describe('bedsFreeForNights — a bed is offered only when its whole unit is free', () => {
  const beds = [bed('a'), bed('b'), bed('r1', { roomId: 'room', roomName: 'Loft' }), bed('r2', { roomId: 'room', roomName: 'Loft' })];
  const free = (nights: Map<string, { fromDate: string; toDate: string }[] | null>, from = '2027-01-10', to = '2027-01-13') =>
    bedsFreeForNights(beds, nights, from, to).map(o => o.bed.id);
  const all = () => new Map<string, { fromDate: string; toDate: string }[] | null>(beds.map(b => [b.id, []]));

  it('lists every bed while nothing is held, each with the unit a stay of it would hold', () => {
    const offered = bedsFreeForNights(beds, all(), '2027-01-10', '2027-01-13');
    expect(offered.map(o => o.bed.id)).toEqual(['a', 'b', 'r1', 'r2']);
    expect(offered.map(o => o.unit.kind)).toEqual(['bed', 'bed', 'room', 'room']);
    expect(offered[2].unit.beds.map(b => b.id)).toEqual(['r1', 'r2']);
  });
  it('a held night takes the bed out; the departure day is free', () => {
    const nights = all();
    nights.set('a', [{ fromDate: '2027-01-11', toDate: '2027-01-12' }]);
    nights.set('b', [{ fromDate: '2027-01-08', toDate: '2027-01-10' }]);
    expect(free(nights)).toEqual(['b', 'r1', 'r2']);
    expect(free(nights, '2027-01-12', '2027-01-13')).toEqual(['a', 'b', 'r1', 'r2']);
  });
  it('a private room goes whole: one held bed takes every bed of it out', () => {
    const nights = all();
    nights.set('r2', [{ fromDate: '2027-01-12', toDate: '2027-01-13' }]);
    expect(free(nights)).toEqual(['a', 'b']);
  });
  it('a bed whose nights, or whose room-mate\'s nights, were not read is not offered', () => {
    const nights = all();
    nights.set('a', null);
    nights.delete('r2');
    expect(free(nights)).toEqual(['b']);
  });
  it('a night is full only when every bed was read and none is free', () => {
    const nights = all();
    for (const id of ['a', 'b', 'r1']) nights.set(id, [{ fromDate: '2027-01-11', toDate: '2027-01-12' }]);
    expect(nightIsFull(beds, nights, '2027-01-11')).toBe(true);    // r2 goes with its room
    expect(nightIsFull(beds, nights, '2027-01-10')).toBe(false);
    expect(nightIsFull(beds, nights, '2027-01-12')).toBe(false);   // the departure day is free
    nights.set('b', []);
    expect(nightIsFull(beds, nights, '2027-01-11')).toBe(false);
  });
  it('a bed that could not be read leaves the night unknown, never full — and is counted', () => {
    const nights = all();
    for (const id of ['a', 'r1']) nights.set(id, [{ fromDate: '2027-01-11', toDate: '2027-01-12' }]);
    nights.set('b', null);
    expect(nightIsFull(beds, nights, '2027-01-11')).toBe(false);
    expect(bedsUnread(beds, nights)).toBe(1);
    nights.delete('r2');
    expect(bedsUnread(beds, nights)).toBe(3);                        // b, and both beds of the room
    expect(nightIsFull(beds, new Map(), '2027-01-10')).toBe(false);
    expect(bedsUnread(beds, all())).toBe(0);
    expect(nightIsFull([], all(), '2027-01-10')).toBe(false);       // no bed, no fullness
  });
});

describe('signUpWith — the tree, then the bed; judged before either', () => {
  const w = eventStayWindow(retreat)!;
  const ask = { fromDate: '2027-01-10', toDate: '2027-01-12' };
  const hands = (fail: { enlist?: string; askBed?: string } = {}) => {
    const calls: string[] = [];
    return {
      calls,
      enlist: async () => { calls.push('enlist'); if (fail.enlist !== undefined) throw new Error(fail.enlist); },
      askBed: async () => { calls.push('askBed'); if (fail.askBed !== undefined) throw new Error(fail.askBed); },
    };
  };
  const plan = (extra: Partial<Parameters<typeof signUpWith>[0]> = {}) => ({ joined: false, window: w, nowMs: NOW, ...extra });

  it('joining alone enlists the tree and asks no bed', async () => {
    const h = hands();
    expect(await signUpWith(plan(), h)).toEqual({ outcome: 'done', enlisted: true, bedAsked: false });
    expect(h.calls).toEqual(['enlist']);
  });
  it('with a bed: the tree first, then the bed', async () => {
    const h = hands();
    expect(await signUpWith(plan({ ask }), h)).toEqual({ outcome: 'done', enlisted: true, bedAsked: true });
    expect(h.calls).toEqual(['enlist', 'askBed']);
  });
  it('a tree that already stands there asks the bed alone', async () => {
    const h = hands();
    expect(await signUpWith(plan({ joined: true, ask }), h)).toEqual({ outcome: 'done', enlisted: false, bedAsked: true });
    expect(h.calls).toEqual(['askBed']);
  });
  it('a range the law refuses writes nothing — not even the tree', async () => {
    for (const [bad, window, problem] of [
      [{ fromDate: '2027-01-09', toDate: '2027-01-12' }, w, 'event_stay_outside'],
      [{ fromDate: '2027-01-13', toDate: '2027-01-14' }, w, 'event_stay_outside'],
      [ask, null, 'event_stay_undated'],
    ] as const) {
      const h = hands();
      expect(await signUpWith(plan({ ask: bad, window }), h)).toEqual({ outcome: 'refused', problem });
      expect(h.calls).toEqual([]);
    }
    const late = hands();
    expect(await signUpWith(plan({ ask, nowMs: new Date(2027, 0, 11, 9).getTime() }), late)).toEqual({ outcome: 'refused', problem: 'stay_past' });
    expect(late.calls).toEqual([]);
  });
  it('a failed enlisting stops there: the bed is never asked', async () => {
    const h = hands({ enlist: 'event_full' });
    expect(await signUpWith(plan({ ask }), h)).toEqual({ outcome: 'enlist_failed', message: 'event_full' });
    expect(h.calls).toEqual(['enlist']);
  });
  it('a failed ask leaves the tree enlisted, and says which', async () => {
    const h = hands({ askBed: 'stay_overlaps' });
    expect(await signUpWith(plan({ ask }), h)).toEqual({ outcome: 'bed_failed', enlisted: true, message: 'stay_overlaps' });
    expect(h.calls).toEqual(['enlist', 'askBed']);
    expect(await signUpWith(plan({ joined: true, ask }), hands({ askBed: '' }))).toEqual({ outcome: 'bed_failed', enlisted: false, message: '' });
  });
});

describe('signupWord, signupEnded — what is said of each outcome', () => {
  const cases: [SignupOutcome, string, boolean][] = [
    [{ outcome: 'done', enlisted: true, bedAsked: false }, 'event_signup_toast', true],
    [{ outcome: 'done', enlisted: true, bedAsked: true }, 'event_signup_bed_toast', true],
    [{ outcome: 'done', enlisted: false, bedAsked: true }, 'stay_requested_toast', true],
    [{ outcome: 'refused', problem: 'event_stay_outside' }, 'event_stay_outside', false],
    [{ outcome: 'enlist_failed', message: 'event_full' }, 'event_full', false],
    [{ outcome: 'enlist_failed', message: '' }, 'err_participation', false],
    // The tree stands and the bed was not asked: that sentence, whatever the soil said.
    [{ outcome: 'bed_failed', enlisted: true, message: 'stay_overlaps' }, 'event_signup_bed_failed', true],
    [{ outcome: 'bed_failed', enlisted: false, message: 'stay_overlaps' }, 'stay_overlaps', false],
    [{ outcome: 'bed_failed', enlisted: false, message: '' }, 'err_stay_request', false],
  ];
  it('each outcome has its word, and the gesture ends only when nothing here remains to do', () => {
    for (const [outcome, word, ended] of cases) {
      expect(signupWord(outcome), JSON.stringify(outcome)).toBe(word);
      expect(signupEnded(outcome), JSON.stringify(outcome)).toBe(ended);
    }
  });
  it('its own words are words of the domain', () => {
    for (const key of ['event_signup_toast', 'event_signup_bed_toast', 'stay_requested_toast', 'event_signup_bed_failed', 'err_participation', 'err_stay_request']) {
      expect(DOMAIN_KEYS as readonly string[]).toContain(key);
    }
  });
});

describe('eventDayGrid — only the days of the gathering, laid in weeks', () => {
  it('places each day under its weekday and leaves every other cell empty', () => {
    const grid = eventDayGrid(eventStayWindow(retreat)!.days);   // Sun 10 → Wed 13 Jan 2027
    expect(grid).toHaveLength(1);
    expect(grid[0].map(c => c?.day ?? null)).toEqual([10, 11, 12, 13, null, null, null]);
    expect(grid[0][0]?.monthStart).toBe(true);
    expect(grid[0][1]?.monthStart).toBe(false);
  });
  it('wraps into the next week and marks a month that begins inside the span', () => {
    const days = eventStayWindow({ eventDate: '2027-01-29T10:00', eventEndDate: '2027-02-02T10:00' })!.days;   // Fri → Tue
    const grid = eventDayGrid(days);
    expect(grid.map(week => week.map(c => c?.day ?? null))).toEqual([
      [null, null, null, null, null, 29, 30],
      [31, 1, 2, null, null, null, null],
    ]);
    expect(grid[1][1]).toMatchObject({ dateStr: '2027-02-01', month: 2, monthStart: true });
    expect(grid[1][2]?.monthStart).toBe(false);
  });
  it('no day, no grid', () => {
    expect(eventDayGrid([])).toEqual([]);
  });
});

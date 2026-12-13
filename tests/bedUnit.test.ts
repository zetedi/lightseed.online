import { describe, it, expect } from 'vitest';
import {
  unitOf, roomMates, pieceMates, roomIsShared, pieceIsShared, roomIdOf, askedUnitOf, unitToAsk,
  unitIsFreeFor, unitNightTaken, stayAcceptProblem, unitGivesLess, roomsOf, pieceOf, roomMarks, pieceMarks,
  NO_ROOM, NO_PIECE, roomNameProblem, pieceJoinProblem, isPieceKind, ROOM_NAME_MAX,
  type BedMarks, type HeldNights,
} from '../src/domain/bedUnit';
import { DOMAIN_KEYS } from '../src/domain/words';
import { speak } from '../src/utils/translations';

// A house of one keeper unless a test says otherwise.
const bed = (id: string, marks: Partial<BedMarks> = {}): BedMarks =>
  ({ id, treeType: 'BED', lightHouseId: 'house', anchorUid: 'keeper', ...marks });
const ids = (unit: { beds: { id: string }[] }) => unit.beds.map(b => b.id);
const occ = (entries: Record<string, HeldNights[]>) => new Map(Object.entries(entries));

describe('unitOf — the outermost closed set a bed stands in', () => {
  it('a bed with no marks is asked alone, as it always was', () => {
    const beds = [bed('a'), bed('b')];
    expect(unitOf(beds[0], beds)).toEqual({ kind: 'bed', beds: [beds[0]] });
  });

  it('a room that is not shared is taken whole, whichever bed is asked', () => {
    const beds = [bed('c', { roomId: 'r1' }), bed('a', { roomId: 'r1' }), bed('b', { roomId: 'r1' }), bed('z', { roomId: 'r2' }), bed('loose-in-house')];
    for (const asked of beds.slice(0, 3)) {
      const unit = unitOf(asked, beds);
      expect(unit.kind).toBe('room');
      expect(ids(unit)).toEqual(['a', 'b', 'c']);   // ordered by id, never by the order given
    }
  });

  it('a shared room (a dormitory) leaves each bed to be asked on its own', () => {
    const beds = [bed('a', { roomId: 'r1', roomShared: true }), bed('b', { roomId: 'r1', roomShared: true })];
    expect(unitOf(beds[0], beds)).toEqual({ kind: 'bed', beds: [beds[0]] });
  });

  it('a room is shared only when EVERY bed in it says so — disagreement reads closed', () => {
    const beds = [bed('a', { roomId: 'r1', roomShared: true }), bed('b', { roomId: 'r1' })];
    expect(roomIsShared(beds)).toBe(false);
    expect(unitOf(beds[0], beds).kind).toBe('room');
    // Anything but the boolean true is not shared (the marks are read defensively).
    expect(roomIsShared([bed('a', { roomShared: 'true' as unknown as boolean })])).toBe(false);
  });

  it('a closed room of one bed is still a room — the unit is named by what it is, not its size', () => {
    const only = bed('a', { roomId: 'r1' });
    expect(unitOf(only, [only])).toEqual({ kind: 'room', beds: [only] });
  });

  it('a double is two beds that are one piece, taken together', () => {
    const beds = [bed('left', { pieceId: 'p1', pieceKind: 'one' }), bed('right', { pieceId: 'p1', pieceKind: 'one' }), bed('single')];
    const unit = unitOf(beds[1], beds);
    expect(unit.kind).toBe('piece');
    expect(ids(unit)).toEqual(['left', 'right']);
    expect(unitOf(beds[2], beds).kind).toBe('bed');
  });

  it('a piece opened to others lets each side be asked alone; one closed side closes it', () => {
    const open = [bed('a', { pieceId: 'p', pieceShared: true }), bed('b', { pieceId: 'p', pieceShared: true })];
    expect(unitOf(open[0], open).kind).toBe('bed');
    const mixed = [bed('a', { pieceId: 'p', pieceShared: true }), bed('b', { pieceId: 'p' })];
    expect(pieceIsShared(mixed)).toBe(false);
    expect(unitOf(mixed[0], mixed).kind).toBe('piece');
  });

  it('a piece mark with no other side is a bed alone', () => {
    const lonely = bed('a', { pieceId: 'p' });
    expect(unitOf(lonely, [lonely, bed('b')])).toEqual({ kind: 'bed', beds: [lonely] });
  });

  it('a double standing in a dormitory: the room is open, the double is not', () => {
    const beds = [
      bed('d1', { roomId: 'dorm', roomShared: true, pieceId: 'p', pieceKind: 'one' }),
      bed('d2', { roomId: 'dorm', roomShared: true, pieceId: 'p', pieceKind: 'one' }),
      bed('s1', { roomId: 'dorm', roomShared: true }),
    ];
    expect(ids(unitOf(beds[0], beds))).toEqual(['d1', 'd2']);
    expect(unitOf(beds[0], beds).kind).toBe('piece');
    expect(ids(unitOf(beds[2], beds))).toEqual(['s1']);
  });

  it('the outermost closed set wins: a double in a private room is taken with the room', () => {
    const beds = [bed('d1', { roomId: 'r', pieceId: 'p' }), bed('d2', { roomId: 'r', pieceId: 'p' }), bed('s1', { roomId: 'r' })];
    const unit = unitOf(beds[0], beds);
    expect(unit.kind).toBe('room');
    expect(ids(unit)).toEqual(['d1', 'd2', 's1']);
  });

  it('a piece cannot stand in two rooms: sides in different rooms are not one piece', () => {
    const beds = [bed('a', { roomId: 'r1', roomShared: true, pieceId: 'p' }), bed('b', { roomId: 'r2', roomShared: true, pieceId: 'p' })];
    expect(pieceMates(beds[0], beds).map(b => b.id)).toEqual(['a']);
    expect(unitOf(beds[0], beds).kind).toBe('bed');
  });
});

describe('a unit answers to one keeper and one home', () => {
  it('a bed of another keeper wearing the same room mark stands apart', () => {
    const mine = bed('a', { roomId: 'r1' });
    const theirs = bed('b', { roomId: 'r1', anchorUid: 'someone-else' });
    expect(ids(unitOf(mine, [mine, theirs]))).toEqual(['a']);
    expect(ids(unitOf(theirs, [mine, theirs]))).toEqual(['b']);
  });

  it('a bed in another house wearing the same marks stands apart', () => {
    const here = bed('a', { roomId: 'r1', pieceId: 'p' });
    const there = bed('b', { roomId: 'r1', pieceId: 'p', lightHouseId: 'other-house' });
    expect(ids(unitOf(here, [here, there]))).toEqual(['a']);
  });

  it('a bed with no anchor joins nothing', () => {
    const a = bed('a', { roomId: 'r1', anchorUid: '' });
    const b = bed('b', { roomId: 'r1', anchorUid: '' });
    expect(ids(unitOf(a, [a, b]))).toEqual(['a']);
  });

  it('what is not a bed never joins a unit', () => {
    const a = bed('a', { roomId: 'r1' });
    const tree = { ...bed('t', { roomId: 'r1' }), treeType: 'LIFETREE' };
    expect(ids(unitOf(a, [a, tree]))).toEqual(['a']);
  });

  it('a room needs a roof: a loose bed stands in no room, but a loose double still stands', () => {
    const a = bed('a', { lightHouseId: '', roomId: 'r1', pieceId: 'p' });
    const b = bed('b', { lightHouseId: '', roomId: 'r1', pieceId: 'p' });
    const c = bed('c', { lightHouseId: '', roomId: 'r1' });
    expect(roomIdOf(a)).toBe('');
    expect(roomMates(c, [a, b, c]).map(x => x.id)).toEqual(['c']);
    const unit = unitOf(a, [a, b, c]);
    expect(unit.kind).toBe('piece');
    expect(ids(unit)).toEqual(['a', 'b']);
  });

  it('the asked bed counts even when the list given does not hold it', () => {
    const asked = bed('a', { roomId: 'r1' });
    expect(ids(unitOf(asked, [bed('b', { roomId: 'r1' })]))).toEqual(['a', 'b']);
  });
});

describe('what a stay remembers of its unit', () => {
  it('nothing for a bed alone, the kind otherwise', () => {
    expect(unitToAsk('bed')).toBeUndefined();
    expect(unitToAsk('piece')).toBe('piece');
    expect(unitToAsk('room')).toBe('room');
  });

  it('a stay with no unit was asked of a bed alone; anything unknown reads the same', () => {
    expect(askedUnitOf({})).toBe('bed');
    expect(askedUnitOf({ unit: 'room' })).toBe('room');
    expect(askedUnitOf({ unit: 'piece' })).toBe('piece');
    expect(askedUnitOf({ unit: 'palace' })).toBe('bed');
  });
});

describe('the nights of a unit', () => {
  const held = occ({ a: [{ id: 's1', fromDate: '2027-03-10', toDate: '2027-03-12' }], b: [] });

  it('a unit is free only when every bed in it is free for the whole range', () => {
    expect(unitIsFreeFor(['a', 'b'], held, '2027-03-12', '2027-03-14')).toBe(true);   // the departure day is free
    expect(unitIsFreeFor(['a', 'b'], held, '2027-03-11', '2027-03-13')).toBe(false);
    expect(unitIsFreeFor(['b'], held, '2027-03-11', '2027-03-13')).toBe(true);
  });

  it('a stay never collides with its own nights', () => {
    expect(unitIsFreeFor(['a', 'b'], held, '2027-03-10', '2027-03-12', 's1')).toBe(true);
    expect(unitIsFreeFor(['a', 'b'], held, '2027-03-10', '2027-03-12', 's2')).toBe(false);
  });
  it('a range that carries no stay id is still held: only the stay named is passed over', () => {
    const anonymous = new Map([['a', [{ fromDate: '2027-03-10', toDate: '2027-03-12' }]]]);
    expect(unitIsFreeFor(['a'], anonymous, '2027-03-11', '2027-03-13')).toBe(false);
    expect(unitIsFreeFor(['a'], anonymous, '2027-03-11', '2027-03-13', 's1')).toBe(false);
    expect(unitIsFreeFor(['a'], anonymous, '2027-03-12', '2027-03-13')).toBe(true);
  });

  it('a night is taken on the unit when any bed of it holds that night', () => {
    expect(unitNightTaken(['a', 'b'], held, '2027-03-10')).toBe(true);
    expect(unitNightTaken(['a', 'b'], held, '2027-03-12')).toBe(false);
    expect(unitNightTaken(['b'], held, '2027-03-10')).toBe(false);
  });
});

describe('stayAcceptProblem — a stay is never given less than it asked', () => {
  const room = { kind: 'room' as const, beds: [{ id: 'a' }, { id: 'b' }] };
  const free = occ({ a: [], b: [] });
  const nights = { fromDate: '2027-03-10', toDate: '2027-03-12' };

  it('a whole room asked and still closed, every bed free: it may be accepted', () => {
    expect(stayAcceptProblem({ stayId: 's', stay: { unit: 'room', ...nights }, unit: room, occupancy: free })).toBeNull();
  });

  it('the room was opened since the request: refused, the guest asks again', () => {
    expect(stayAcceptProblem({ stayId: 's', stay: { unit: 'room', ...nights }, unit: { kind: 'bed', beds: [{ id: 'a' }] }, occupancy: free }))
      .toBe('stay_unit_changed');
  });

  it('a double was asked and has been opened to another party: refused the same way', () => {
    expect(stayAcceptProblem({ stayId: 's', stay: { unit: 'piece', ...nights }, unit: { kind: 'bed', beds: [{ id: 'a' }] }, occupancy: free }))
      .toBe('stay_unit_changed');
    // …and a private room opened around a double that stays closed still gives less than a room.
    expect(stayAcceptProblem({ stayId: 's', stay: { unit: 'room', ...nights }, unit: { kind: 'piece', beds: [{ id: 'a' }, { id: 'b' }] }, occupancy: free }))
      .toBe('stay_unit_changed');
  });

  it('a stay is never given less than it asked — but a place that has closed since gives more, and stands', () => {
    // A dormitory bed was asked; the room has been closed since: the stay holds the whole room.
    expect(stayAcceptProblem({ stayId: 's', stay: { ...nights }, unit: room, occupancy: free })).toBeNull();
    expect(stayAcceptProblem({ stayId: 's', stay: { unit: 'piece', ...nights }, unit: room, occupancy: free })).toBeNull();
    expect(unitGivesLess('room', 'room')).toBe(false);
    expect(unitGivesLess('bed', 'piece')).toBe(false);
    expect(unitGivesLess('room', 'bed')).toBe(true);
    // …and then every bed of the larger unit must be free.
    const taken = occ({ a: [], b: [{ id: 'other', fromDate: '2027-03-11', toDate: '2027-03-15' }] });
    expect(stayAcceptProblem({ stayId: 's', stay: { ...nights }, unit: room, occupancy: taken })).toBe('stay_overlaps');
  });

  it('one bed of the room is taken for one of the nights: the whole request is refused', () => {
    const taken = occ({ a: [], b: [{ id: 'other', fromDate: '2027-03-11', toDate: '2027-03-15' }] });
    expect(stayAcceptProblem({ stayId: 's', stay: { unit: 'room', ...nights }, unit: room, occupancy: taken })).toBe('stay_overlaps');
  });

  it('the change is named before the nights (the request no longer means what it asked)', () => {
    const taken = occ({ a: [{ id: 'other', fromDate: '2027-03-10', toDate: '2027-03-11' }] });
    expect(stayAcceptProblem({ stayId: 's', stay: { unit: 'room', ...nights }, unit: { kind: 'bed', beds: [{ id: 'a' }] }, occupancy: taken }))
      .toBe('stay_unit_changed');
  });

  it('every refusal has words', () => {
    for (const key of ['stay_unit_changed', 'stay_overlaps', 'room_name', 'piece_apart', 'piece_full'] as const) {
      expect(DOMAIN_KEYS).toContain(key);
      expect(speak(key)).not.toBe(key);
    }
  });
});

describe('what the faces read', () => {
  it('a house laid out by room: rooms by name, beds as they were given, the rest apart', () => {
    const beds = [
      bed('b2', { roomId: 'r-oak', roomName: 'Oak' }), bed('b1', { roomId: 'r-oak', roomName: 'Oak' }),
      bed('c1', { roomId: 'r-cedar', roomName: 'Cedar', roomShared: true }),
      bed('x'),
    ];
    const { rooms, unroomed } = roomsOf(beds);
    expect(rooms.map(r => [r.name, r.shared, r.beds.map(b => b.id)])).toEqual([['Cedar', true, ['c1']], ['Oak', false, ['b2', 'b1']]]);
    expect(unroomed.map(b => b.id)).toEqual(['x']);
  });

  it('a room is named by the first bed, by id, that carries a name — whatever the list\'s order', () => {
    const { rooms } = roomsOf([bed('a', { roomId: 'r', roomName: ' ' }), bed('b', { roomId: 'r', roomName: 'Loft' })]);
    expect(rooms[0].name).toBe('Loft');
    const drifted = [bed('z', { roomId: 'r', roomName: 'Attic' }), bed('b', { roomId: 'r', roomName: 'Loft' })];
    expect(roomsOf(drifted).rooms[0].name).toBe('Loft');
    expect(roomsOf(drifted.slice().reverse()).rooms[0].name).toBe('Loft');
  });

  it('a piece is told by its sides; one side saying "one big bed" makes it one', () => {
    const beds = [bed('a', { pieceId: 'p', pieceKind: 'joined' }), bed('b', { pieceId: 'p', pieceKind: 'one' }), bed('c')];
    expect(pieceOf(beds[0], beds)).toEqual({ id: 'p', kind: 'one', shared: false, sides: 2 });
    expect(pieceOf(beds[2], beds)).toBeNull();
    const twins = [bed('a', { pieceId: 'p', pieceKind: 'joined', pieceShared: true }), bed('b', { pieceId: 'p', pieceKind: 'joined', pieceShared: true })];
    expect(pieceOf(twins[0], twins)).toEqual({ id: 'p', kind: 'joined', shared: true, sides: 2 });
  });
});

describe('what the keeper\'s hand writes', () => {
  it('a room\'s marks carry a trimmed, bounded name; none is three empty marks', () => {
    expect(roomMarks({ id: 'r', name: '  Oak  ', shared: true })).toEqual({ roomId: 'r', roomName: 'Oak', roomShared: true });
    expect(roomMarks({ id: 'r', name: 'x'.repeat(200), shared: false }).roomName).toHaveLength(ROOM_NAME_MAX);
    expect(NO_ROOM).toEqual({ roomId: '', roomName: '', roomShared: false });
    expect(roomNameProblem('  ')).toBe('room_name');
    expect(roomNameProblem('Oak')).toBeNull();
  });

  it('a piece\'s marks carry its kind', () => {
    expect(pieceMarks({ id: 'p', kind: 'one', shared: false })).toEqual({ pieceId: 'p', pieceKind: 'one', pieceShared: false });
    expect(NO_PIECE).toEqual({ pieceId: '', pieceKind: '', pieceShared: false });
    expect(isPieceKind('one')).toBe(true);
    expect(isPieceKind('bunk')).toBe(false);
  });

  it('two beds may be joined only where they could share a unit, in one room, up to three sides', () => {
    const a = bed('a', { roomId: 'r' });
    const b = bed('b', { roomId: 'r' });
    expect(pieceJoinProblem(a, b, [a, b])).toBeNull();
    expect(pieceJoinProblem(a, a, [a])).toBe('piece_apart');
    expect(pieceJoinProblem(a, bed('c', { roomId: 'other' }), [a])).toBe('piece_apart');
    expect(pieceJoinProblem(a, bed('c', { roomId: 'r', anchorUid: 'someone-else' }), [a])).toBe('piece_apart');
    const trio = [bed('t1', { roomId: 'r', pieceId: 'p' }), bed('t2', { roomId: 'r', pieceId: 'p' }), bed('t3', { roomId: 'r', pieceId: 'p' })];
    expect(pieceJoinProblem(a, trio[0], [a, ...trio])).toBe('piece_full');
    const pair = trio.slice(0, 2);
    expect(pieceJoinProblem(a, pair[0], [a, ...pair])).toBeNull();
  });
});

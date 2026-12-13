// THE UNIT OF A STAY (ring 2026-12-10). Between a Light House and its beds stand ROOMS, and
// between a room and a bed stands the FURNITURE: a double is two beds that are one piece. Both
// are the same idea at two sizes — a set of beds that belongs to one party at a time unless it
// is opened to others — and both are MARKS ON THE BED, nothing else:
//
//   roomId / roomName / roomShared      the room a housed bed stands in; shared = others may
//                                       come (a dormitory). Not shared: the room is taken whole.
//   pieceId / pieceKind / pieceShared   the piece of furniture a bed is one side of; the kind
//                                       says what the guest sleeps on ('one' big bed, or beds
//                                       'joined' that can be drawn apart); shared = another
//                                       party may take the other side.
//
// A stay is asked of ONE bed and holds a UNIT: the outermost closed set that bed stands in —
// its room when the room is not shared, else its piece when the piece is not shared, else the
// bed alone. Accepting the stay publishes its nights on EVERY bed of the unit (the bed's public,
// identity-free occupancy — the one place a night is ever taken), so every reading of a bed's
// calendar stays true without knowing what a room is.
//
// Plain contract — GUARANTEED (here, and by the two soils that judge with it:
// functions/onStayWritten on the origin, migration 077's seed.stay_unit and occupancy mirror on
// the node):
//  · CLOSED IS ATOMIC. A closed unit is never split between two parties: it is asked whole,
//    accepted whole and freed whole.
//  · No bed is ever held by two accepted stays on one night, whichever bed each was asked of.
//  · An open bed (no room or a shared one, no piece or a shared one) behaves as it always did.
//  · A stay is NEVER GIVEN LESS THAN IT ASKED: a stay remembers the unit it was asked for, and
//    if the place has since been opened (a private room made a dormitory, a double opened to
//    another party) the acceptance is refused — stay_unit_changed — and the guest asks again
//    of the place as it now stands. A place that has since CLOSED is accepted as it stands:
//    the stay holds the larger unit, which the keeper's shell shows before the yes. (So a
//    guest who could not see every bed of a unit, and asked for less than it is, is still
//    welcomed.)
//  · A unit answers to ONE keeper: only beds with the asked bed's anchor and home join it. A
//    bed of another keeper wearing the same mark stands apart, so no one can add their bed to
//    another's room and be held — or hold — through it.
//  · Marks that disagree read CLOSED: a room is shared only when every bed in it says so, a
//    piece likewise. A half-written change can make a set more private, never less.
// NOT GUARANTEED: a party taking several open beds in one request (one request per bed, as
// before); a guest count on a stay; a leaf on every bed of the unit (the stay's leaf grows on
// the bed it was asked of); that the marks are well-formed at rest (they are read defensively:
// anything but `true` is not shared); that a room exists with no bed in it (a room IS the beds
// that wear its mark); rooms for loose beds (a room needs a roof — a loose bed's room mark is
// read as none; a loose double still stands).
// Enforced by tests/bedUnit.test.ts; the soils by tests/rules/firestore.rules-test.ts and
// tests/seed/documents.postgres-test.ts.

import { isBedTree } from './bed';

export const PIECE_KINDS = ['one', 'joined'] as const;
export type PieceKind = (typeof PIECE_KINDS)[number];
export const isPieceKind = (k: unknown): k is PieceKind =>
  typeof k === 'string' && (PIECE_KINDS as readonly string[]).includes(k);
// A piece of furniture has two or three sides: a double, or three beds pushed together.
export const PIECE_MAX_SIDES = 3;
export const ROOM_NAME_MAX = 60;

// What the law reads of a bed. Every mark is optional; '' and absent both mean none.
export interface BedMarks {
  id: string;
  treeType?: string;
  lightHouseId?: string;
  anchorUid?: string;
  roomId?: string;
  roomName?: string;
  roomShared?: boolean;
  pieceId?: string;
  pieceKind?: string;
  pieceShared?: boolean;
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const byId = <B extends { id: string }>(a: B, b: B): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// A room needs a roof: a loose bed stands in none, whatever mark it still wears.
export const roomIdOf = (bed: BedMarks): string => (text(bed.lightHouseId) ? text(bed.roomId) : '');
export const pieceIdOf = (bed: BedMarks): string => text(bed.pieceId);

// The beds that may share a unit with this one: beds of the same home under the same keeper.
// The bed itself always counts, whether or not the list given holds it.
const kin = <B extends BedMarks>(bed: B, beds: readonly B[]): B[] => {
  const anchor = text(bed.anchorUid);
  const home = text(bed.lightHouseId);
  const others = beds.filter(b => b.id !== bed.id && isBedTree(b)
    && anchor !== '' && text(b.anchorUid) === anchor && text(b.lightHouseId) === home);
  return [beds.find(b => b.id === bed.id) ?? bed, ...others].sort(byId);
};

// The beds of this bed's room (itself among them); just itself when it stands in no room.
export const roomMates = <B extends BedMarks>(bed: B, beds: readonly B[]): B[] => {
  const room = roomIdOf(bed);
  const all = kin(bed, beds);
  return room ? all.filter(b => roomIdOf(b) === room) : all.filter(b => b.id === bed.id);
};

// The sides of this bed's piece of furniture (itself among them): the same piece mark, in the
// same room (a piece cannot stand in two rooms); just itself when it is one side of nothing.
export const pieceMates = <B extends BedMarks>(bed: B, beds: readonly B[]): B[] => {
  const piece = pieceIdOf(bed);
  const room = roomIdOf(bed);
  const all = kin(bed, beds);
  return piece ? all.filter(b => pieceIdOf(b) === piece && roomIdOf(b) === room) : all.filter(b => b.id === bed.id);
};

// Others may come only when EVERY bed of the set says so: disagreement reads closed.
export const roomIsShared = (room: readonly BedMarks[]): boolean => room.every(b => b.roomShared === true);
export const pieceIsShared = (piece: readonly BedMarks[]): boolean => piece.every(b => b.pieceShared === true);

export type UnitKind = 'bed' | 'piece' | 'room';
export interface StayUnit<B extends BedMarks = BedMarks> {
  kind: UnitKind;
  beds: B[];       // every bed the unit holds, the asked bed among them, ordered by id
}

// THE LAW. The outermost closed set the bed stands in: its room when the room is not shared,
// else its piece when it has other sides and is not shared, else the bed alone.
export const unitOf = <B extends BedMarks>(bed: B, beds: readonly B[]): StayUnit<B> => {
  if (roomIdOf(bed)) {
    const room = roomMates(bed, beds);
    if (!roomIsShared(room)) return { kind: 'room', beds: room };
  }
  const piece = pieceMates(bed, beds);
  if (piece.length > 1 && !pieceIsShared(piece)) return { kind: 'piece', beds: piece };
  return { kind: 'bed', beds: kin(bed, beds).filter(b => b.id === bed.id) };
};

// What a stay remembers of the unit it was asked for: nothing for a bed alone (the stay as it
// always was), else the kind. requestStay writes it; the acceptance is judged against it.
export type AskedUnit = 'piece' | 'room';
export const unitToAsk = (kind: UnitKind): AskedUnit | undefined => (kind === 'bed' ? undefined : kind);
export const askedUnitOf = (stay: { unit?: unknown }): UnitKind =>
  (stay.unit === 'room' ? 'room' : stay.unit === 'piece' ? 'piece' : 'bed');
// How much of the place a unit keeps to one party: a bed, the piece around it, the room around that.
const UNIT_REACH: Record<UnitKind, number> = { bed: 0, piece: 1, room: 2 };
// Would a stay asked for `asked` be given less by a unit of kind `now`?
export const unitGivesLess = (asked: UnitKind, now: UnitKind): boolean => UNIT_REACH[now] < UNIT_REACH[asked];

// The nights taken on a bed, as its public occupancy holds them. `id` is the stay that holds
// them (the occupancy entry's own id), so a stay never collides with itself.
export interface HeldNights { id?: string; fromDate: string; toDate: string }
export type UnitOccupancy = ReadonlyMap<string, readonly HeldNights[]>;

const overlaps = (held: HeldNights, fromDate: string, toDate: string): boolean =>
  held.fromDate < toDate && fromDate < held.toDate;   // [from, to): the departure day is free

// Is every bed of the unit free for the whole range? A bed absent from the occupancy given is
// read as free — the caller answers for having read every bed it names. Only the stay named
// (`exceptStayId`) is passed over: a range that carries no id is held by someone, never by
// the asker (mend 2026-12-13 — with no stay named, a range without an id once read as free).
export const unitIsFreeFor = (
  bedIds: readonly string[], occupancy: UnitOccupancy, fromDate: string, toDate: string, exceptStayId?: string,
): boolean =>
  !bedIds.some(id => (occupancy.get(id) ?? []).some(h =>
    !(exceptStayId !== undefined && h.id === exceptStayId) && overlaps(h, fromDate, toDate)));

// Is this night taken on any bed of the unit?
export const unitNightTaken = (bedIds: readonly string[], occupancy: UnitOccupancy, night: string): boolean =>
  bedIds.some(id => (occupancy.get(id) ?? []).some(h => night >= h.fromDate && night < h.toDate));

// Why this stay cannot be accepted as the place now stands — or null when it may. One verdict
// for the keeper's courteous refusal before the write and for the origin's own judgement after
// it (functions/onStayWritten); the node's occupancy mirror speaks the same two words.
export type StayAcceptRefusal = 'stay_unit_changed' | 'stay_overlaps';
export const stayAcceptProblem = (p: {
  stayId: string;
  stay: { unit?: unknown; fromDate: string; toDate: string };
  unit: { kind: UnitKind; beds: readonly { id: string }[] };
  occupancy: UnitOccupancy;
}): StayAcceptRefusal | null => {
  if (unitGivesLess(askedUnitOf(p.stay), p.unit.kind)) return 'stay_unit_changed';
  if (!unitIsFreeFor(p.unit.beds.map(b => b.id), p.occupancy, p.stay.fromDate, p.stay.toDate, p.stayId)) return 'stay_overlaps';
  return null;
};

// ── What the faces read ─────────────────────────────────────────────────────────────────────

export interface RoomView<B extends BedMarks> { id: string; name: string; shared: boolean; beds: B[] }

// A house's beds laid out by room, for a list: the rooms by name, each with its beds in the
// order they were given, and the beds that stand in no room. (A list's grouping reads the marks
// alone; whose keeping a bed is in matters only to the unit, above. The room's name is the
// first its beds carry, by id, so it does not change with the list's order.)
export const roomsOf = <B extends BedMarks>(beds: readonly B[]): { rooms: RoomView<B>[]; unroomed: B[] } => {
  const byRoom = new Map<string, B[]>();
  const unroomed: B[] = [];
  for (const bed of beds) {
    const room = roomIdOf(bed);
    if (!room) { unroomed.push(bed); continue; }
    const held = byRoom.get(room);
    if (held) held.push(bed); else byRoom.set(room, [bed]);
  }
  const rooms = [...byRoom.entries()].map(([id, list]) => {
    const sorted = list.slice().sort(byId);
    return { id, name: sorted.map(b => text(b.roomName).trim()).find(Boolean) ?? '', shared: roomIsShared(list), beds: list };
  }).sort((a, b) => a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1));
  return { rooms, unroomed };
};

export interface PieceView { id: string; kind: PieceKind; shared: boolean; sides: number }

// The piece of furniture a bed is one side of — null when it is a bed on its own. The piece is
// 'one' big bed as soon as any side says so (what cannot be drawn apart is not made separable
// by one side's word).
export const pieceOf = (bed: BedMarks, beds: readonly BedMarks[]): PieceView | null => {
  const sides = pieceMates(bed, beds);
  if (sides.length < 2) return null;
  return {
    id: pieceIdOf(bed),
    kind: sides.some(b => b.pieceKind === 'one') ? 'one' : 'joined',
    shared: pieceIsShared(sides),
    sides: sides.length,
  };
};

// ── What the keeper's hand writes ───────────────────────────────────────────────────────────

export type RoomMarks = Required<Pick<BedMarks, 'roomId' | 'roomName' | 'roomShared'>>;
export type PieceMarks = Required<Pick<BedMarks, 'pieceId' | 'pieceKind' | 'pieceShared'>>;

export const roomNameProblem = (name: string): 'room_name' | null => (name.trim() ? null : 'room_name');

// The marks of a bed standing in a room, and of one standing in none ('' is none, as a loose
// bed's home is '').
export const roomMarks = (room: { id: string; name: string; shared: boolean }): RoomMarks =>
  ({ roomId: room.id, roomName: room.name.trim().slice(0, ROOM_NAME_MAX), roomShared: room.shared === true });
export const NO_ROOM: RoomMarks = { roomId: '', roomName: '', roomShared: false };

export const pieceMarks = (piece: { id: string; kind: PieceKind; shared: boolean }): PieceMarks =>
  ({ pieceId: piece.id, pieceKind: piece.kind, pieceShared: piece.shared === true });
export const NO_PIECE: PieceMarks = { pieceId: '', pieceKind: '', pieceShared: false };

// May `other` become a side of `bed`'s piece? They must be able to share a unit (the same home
// and keeper), stand in the same room, be different beds, and leave the piece within its sides.
export const pieceJoinProblem = (bed: BedMarks, other: BedMarks, beds: readonly BedMarks[]): 'piece_apart' | 'piece_full' | null => {
  if (bed.id === other.id || !kin(bed, [other]).some(b => b.id === other.id) || roomIdOf(bed) !== roomIdOf(other)) return 'piece_apart';
  const sides = new Set([...pieceMates(bed, beds), ...pieceMates(other, beds)].map(b => b.id));
  return sides.size > PIECE_MAX_SIDES ? 'piece_full' : null;
};

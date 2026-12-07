import type { PulseVisibility } from './pulse';
import { offeringStatusOf } from './offering';

// AN OFFERING STANDS IN GARDENS, AND IS SHARED AT A LEVEL (ring 2026-12-08, the gardens).
//
// Two laws over one stored offering pulse:
//   · WHERE it stands — the gardens (communities) that show it. The relation is a link:
//     `offered_in`, from = the offering, to = the community. As a tree may stand in many forests
//     (grows_in), an offering may stand in many gardens.
//   · WHO may read it — public (anyone), node (anyone signed in), community (members of the
//     gardens the author names, where it stands), private (its author).
//
// Plain contract — guaranteed:
//   · mayStandOffering: only a LISTING stands in a garden (an offering made to a being waits on
//     that being's leaf). Its AUTHOR stands it where the door is open, or where the author is
//     already inside (a member) or keeps the door. A garden's DOOR KEEPER (the founding anchor, a
//     keeper, a steward) welcomes another's offering only while it is PUBLIC — a welcome never
//     widens who may read.
//   · mayWithdrawOffering: the author, or the garden's door keeper.
//   · gardenMembersMayRead: a members-level offering is read by a member of a garden only when
//     BOTH hold — the author names that garden (membersOf, the author's own statement, at most
//     MEMBERS_OF_MAX gardens) AND the offering stands there (the link, made by the door law).
//     Neither alone opens it: a keeper's welcome without the author's word reads as nothing, and
//     the author's word about a garden whose door did not open reads as nothing.
//   · membersOfFor: the statement the forms write — the gardens the author chose, each once, the
//     first MEMBERS_OF_MAX, and only at the members level (empty at every other level).
// The origin's rules (firestore.rules: canReadPulse's garden clause, the links' offered_in
// clauses, membersOfInShape) and the node (migration 073: seed.offering_garden_command,
// seed.can_read_pulse) mirror these; tests/rules and tests/seed prove each soil.
//
// NOT guaranteed: that membersOf lists every garden the offering stands in (it is a statement,
// bounded because the origin's rules can name gardens only one by one; a fourth garden's
// members read the offering only at the public or node level); that the link is removed when
// the offering is deleted (it stays, and the faces pass over an end that is gone); that a
// members-level offering appears in a LIST query on the origin — it is reached by its id,
// through the garden's links or its own door.
//
// WHY membersOf IS A FIELD AND NOT ONLY THE LINK: the origin's rules cannot enumerate links —
// they can ask whether one named link exists. The field names the gardens to ask about; the
// link remains the relation. Like participantUids on a thread, it is a parameter of the
// visibility level, written by the author alone.

export const OFFERED_IN = 'offered_in' as const;
export const MEMBERS_OF_MAX = 3;

// The levels an offering's form offers, the widest first (public is the form's first choice).
export const OFFERING_VISIBILITIES: PulseVisibility[] = ['public', 'node', 'community', 'private'];

export interface GardenOfferingFacts {
    type?: unknown;
    authorId?: string;
    visibility?: string;
    offeredToKind?: unknown;
    offeringStatus?: unknown;
    membersOf?: unknown;
}

// Where the hand stands at the garden: inside it (the member link or the founding anchor), and
// whether it keeps the door (the anchor, a keeper, a steward).
export interface GardenStanding { member: boolean; doorKeeper: boolean }

const isListing = (o: GardenOfferingFacts | null | undefined): o is GardenOfferingFacts =>
    !!o && o.type === 'offering' && offeringStatusOf(o) === null;

export const mayStandOffering = (facts: {
    uid: string | null | undefined;
    offering: GardenOfferingFacts | null | undefined;
    // The garden's door as it reads now; null/undefined = no such garden.
    door: 'open' | 'invite' | 'closed' | null | undefined;
    standing: GardenStanding;
}): boolean => {
    const { uid, offering, door, standing } = facts;
    if (!uid || !door || !isListing(offering)) return false;
    if (offering.authorId === uid) return door === 'open' || standing.member || standing.doorKeeper;
    return standing.doorKeeper && (offering.visibility || 'public') === 'public';
};

export const mayWithdrawOffering = (facts: {
    uid: string | null | undefined;
    offering: { authorId?: string } | null | undefined;
    standing: Pick<GardenStanding, 'doorKeeper'>;
}): boolean => !!facts.uid && ((!!facts.offering && facts.offering.authorId === facts.uid) || facts.standing.doorKeeper);

// The statement's shape, as both soils hold it: a list of at most MEMBERS_OF_MAX non-empty strings.
export const membersOfInShape = (value: unknown): value is string[] =>
    Array.isArray(value) && value.length <= MEMBERS_OF_MAX && value.every(g => typeof g === 'string' && g !== '');

export const membersOfFor = (visibility: string | undefined, gardenIds: readonly string[]): string[] =>
    visibility === 'community' ? [...new Set(gardenIds.filter(g => !!g))].slice(0, MEMBERS_OF_MAX) : [];

export const gardenMembersMayRead = (
    offering: GardenOfferingFacts,
    facts: { memberOf: readonly string[]; standsIn: readonly string[] },
): boolean =>
    offering.type === 'offering' && offering.visibility === 'community' && membersOfInShape(offering.membersOf)
    && offering.membersOf.some(g => facts.memberOf.includes(g) && facts.standsIn.includes(g));

// THE GARDENS A FORM SUGGESTS FIRST, before a word is typed: the gardens the author's tree
// already stands in, then the gardens the author is inside, then the place being viewed — each
// once, none already chosen, only gardens that exist. A suggestion grants nothing: the door
// decides when the hand reaches for it.
export const gardenSuggestions = <C extends { id: string }>(
    all: readonly C[],
    facts: { treeGardens: readonly string[]; memberOf: readonly string[]; hostId?: string | null },
    chosen: readonly string[],
    max = 6,
): C[] => {
    const byId = new Map(all.map(c => [c.id, c]));
    const out: C[] = [];
    for (const id of [...facts.treeGardens, ...facts.memberOf, ...(facts.hostId ? [facts.hostId] : [])]) {
        const c = byId.get(id);
        if (!c || chosen.includes(id) || out.includes(c)) continue;
        out.push(c);
        if (out.length >= max) break;
    }
    return out;
};

// WHAT A PLACE'S OFFERINGS SHOW: the place's own feed, the offerings standing in its garden and
// the viewer's own — each once, the newest first. Pure: the caller says how to read a moment.
export const offeringsOfPlace = <T extends { id: string }>(
    feed: readonly T[], standing: readonly T[], own: readonly T[], millisOf: (item: T) => number,
): T[] => {
    const seen = new Set<string>();
    const all: T[] = [];
    for (const item of [...feed, ...standing, ...own]) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        all.push(item);
    }
    return all.sort((a, b) => millisOf(b) - millisOf(a));
};

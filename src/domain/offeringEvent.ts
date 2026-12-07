import type { PulseVisibility } from './pulse';
import { picturesOf } from './pictures';
import { normalizeWebLink, type WebLink } from './webLink';
import { offeringStatusOf } from './offering';

// AN OFFERING ON THE HOME, AND AN EVENT FROM AN OFFERING (ring 2026-12-08).
//
// Two small laws over one stored offering pulse:
//   · which offerings the home's banner may show (offeringsOnHero);
//   · whose hand may open the event form from an offering (canHostOfferingEvent), and what that
//     form is laid out with (eventSeedOf).
//
// An event made from an offering is an ORDINARY event: born by the ordinary birth, authored by
// the hand that made it, with its own true name and seal. The seed is what the form starts
// from; the hand may change every word of it before the event is born.
//
// Plain contract — guaranteed: offeringsOnHero keeps only LISTINGS that stand — offering pulses
// not paused by their author and not made to a being — in the order given (an offering of care
// is addressed to one tree or vision and waits on its leaf; the home shows what a visitor could
// take up); canHostOfferingEvent is true only for the offering's own author, and never for an
// offering withdrawn or declined; eventSeedOf carries the offering's title, words, pictures (in
// their order) and its one door as a web link when the door is a web door, and a visibility
// that is the offering's own when the event's place offers that level and PRIVATE otherwise
// (the seed never opens wider than the offering by itself). Enforced by
// tests/offeringEvent.test.ts.
// NOT guaranteed: any record of the relation. The event does not name its offering and the
// offering does not name its events; no link is minted. Who may see the offering in the first
// place is the pulse's visibility law, not this one.

export interface OfferingFacts {
    type?: unknown;
    authorId?: string;
    title?: string;
    content?: string;
    body?: string;
    imageUrl?: string | null;
    imageUrls?: readonly string[] | null;
    offeringUrl?: string;
    visibility?: string;
    offeringActive?: boolean;
    offeredToKind?: unknown;
    offeringStatus?: unknown;
}

// What the event form is laid out with.
export interface EventSeed {
    title: string;
    body: string;
    imageUrls: string[];
    webLinks: WebLink[];
    visibility: PulseVisibility;
}

// Standing for whoever comes: a listing (offeringStatusOf reads null where an offering is made
// to no being), not paused by its author.
const standsForAll = (o: OfferingFacts): boolean =>
    o.type === 'offering' && o.offeringActive !== false && offeringStatusOf(o) === null;

export const offeringsOnHero = <T extends OfferingFacts>(items: readonly T[]): T[] => items.filter(standsForAll);

// The offerer's own hand. An accepted offering of care may still be held as a gathering; one
// taken back or declined has nothing to hold. A paused offering may be prepared for.
export const canHostOfferingEvent = (o: OfferingFacts, uid: string | null | undefined): boolean => {
    if (o.type !== 'offering' || !uid || o.authorId !== uid) return false;
    const status = offeringStatusOf(o);
    return status !== 'withdrawn' && status !== 'declined';
};

export const eventSeedOf = (o: OfferingFacts, allowed: readonly PulseVisibility[]): EventSeed => {
    const door = normalizeWebLink(o.offeringUrl);
    const level = (o.visibility || 'public') as PulseVisibility;
    return {
        title: (o.title || '').trim(),
        body: (o.content || o.body || '').trim(),
        imageUrls: picturesOf(o),
        webLinks: door ? [{ url: door }] : [],
        visibility: allowed.includes(level) ? level : 'private',
    };
};

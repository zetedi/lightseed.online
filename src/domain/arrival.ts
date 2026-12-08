// ARRIVAL (Zoltán, 2026-12-08): a view's memory of being RETURNED TO. A view that reads once and
// then trusts whispers can stand stale — the whisper was missed, or another hand changed the
// world meanwhile. So a view counts its arrivals, and reads again on each one.
//
// Plain contract — guaranteed: the count rises by exactly one each time `here` turns true after
// having been false; it never rises while `here` stays true, nor when the view is left; an
// unchanged `here` returns the SAME object (a caller may compare by identity). The first
// presence is not an arrival: a view born present reads by its own first effect.
// NOT guaranteed: that anything is read — the count is only a signal; the reader is the hook
// that lists it as a dependency (hooks/useArrivalSignal → useHeroEvents, useHeroOfferings).

export interface Arrival {
  here: boolean;
  arrivals: number;
}

export const firstPresence = (here: boolean): Arrival => ({ here, arrivals: 0 });

export const arrivalOf = (seen: Arrival, here: boolean): Arrival =>
  seen.here === here ? seen : { here, arrivals: seen.arrivals + (here ? 1 : 0) };

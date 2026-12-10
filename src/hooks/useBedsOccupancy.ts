import { useEffect, useMemo, useState } from 'react';
import { readBedOccupancy } from '@backend';
import { useRefreshSignal } from './useRefreshSignal';
import type { HeldNights } from '../domain/bedUnit';

// THE BUSY NIGHTS OF MANY BEDS (ring 2026-12-09, the beds calendar). One reading of each bed's
// public occupancy — dates alone, no guest, each range with the id of the stay that holds it
// (the ranges a single bed's calendar reads; a room's stay holds the same nights on every bed
// of its unit, domain/bedUnit) — one read per bed, taken when the beds are first handed in and
// again when the beds topic is announced (a stay answered, a bed planted). A bed whose read
// failed is held as null: the law (domain/placeCalendar bedsOnNight) counts it neither free
// nor occupied.
//
// Answers null while the reading for THESE beds is not in yet — a reading for another set of
// beds (the search narrowed, a bed was planted) is never handed out as this one.
export function useBedsOccupancy(bedIds: readonly string[]): ReadonlyMap<string, HeldNights[] | null> | null {
  const signal = useRefreshSignal(['beds']);
  const idsKey = useMemo(() => [...bedIds].sort().join(' '), [bedIds]);
  const readingKey = `${idsKey}#${signal}`;
  const [reading, setReading] = useState<{ key: string; occupancy: Map<string, HeldNights[] | null> } | null>(null);
  useEffect(() => {
    let alive = true;
    const ids = idsKey ? idsKey.split(' ') : [];
    Promise.all(ids.map(id => readBedOccupancy(id).then(r => [id, r] as const).catch(() => [id, null] as const)))
      .then(entries => { if (alive) setReading({ key: readingKey, occupancy: new Map(entries) }); });
    return () => { alive = false; };
  }, [idsKey, readingKey]);
  return reading && reading.key === readingKey ? reading.occupancy : null;
}

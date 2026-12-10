import { useEffect, useState } from 'react';
import { getBedsForLightHouse, getMyBeds } from '@backend';
import { useRefreshSignal } from './useRefreshSignal';
import { isLooseBed } from '../domain/bed';
import type { Lifetree } from '../types';

// THE BEDS THAT MAY SHARE A UNIT WITH THIS ONE (domain/bedUnit, ring 2026-12-10), as THIS reader
// may see them: a housed bed's house-mates (the house's beds this reader may read), a loose
// bed's fellow loose beds when the reader is their keeper, and nothing otherwise. Re-read when
// the beds topic is announced (a room renamed, a bed planted, a stay answered).
//
// Not guaranteed: that the list is whole — a bed drawn back to private is hidden from a guest.
// So a guest may see a unit as smaller than it is; the soil judges with every bed, and a stay
// is never given less than it asked (domain/bedUnit).
const NONE: Lifetree[] = [];

export function useBedKin(bed: Pick<Lifetree, 'id' | 'lightHouseId' | 'anchorUid'>, viewerUid?: string): Lifetree[] {
  const signal = useRefreshSignal(['beds']);
  const house = bed.lightHouseId || '';
  const keeper = !!viewerUid && bed.anchorUid === viewerUid ? viewerUid : '';
  const key = `${bed.id}#${house}#${keeper}#${signal}`;
  const [reading, setReading] = useState<{ key: string; beds: Lifetree[] } | null>(null);
  useEffect(() => {
    let alive = true;
    const read = house ? getBedsForLightHouse(house)
      : keeper ? getMyBeds(keeper).then(mine => mine.filter(isLooseBed))
      : Promise.resolve<Lifetree[]>([]);
    read.then(beds => { if (alive) setReading({ key, beds }); })
      .catch(() => { if (alive) setReading({ key, beds: [] }); });
    return () => { alive = false; };
  }, [key, house, keeper]);
  return reading && reading.key === key ? reading.beds : NONE;
}

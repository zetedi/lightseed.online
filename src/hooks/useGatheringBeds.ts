import { useEffect, useMemo, useState } from 'react';
import { getBedsForLightHouse } from '@backend';
import { graphStore } from '../services/store';
import { useVisibleLightHousesReading } from './useVisibleLightHouses';
import { useBedsOccupancy } from './useBedsOccupancy';
import { useRefreshSignal } from './useRefreshSignal';
import { gatheringHouses, type BedsNights } from '../domain/eventStay';
import type { LightHouse } from '../domain/lightHouse';
import type { Lifetree } from '../types';

// THE BEDS A GATHERING OFFERS (domain/eventStay, ring 2026-12-13), as THIS reader may see them:
// the housed beds of the gathering's houses (gatheringHouses: the Light Houses that shelter
// its community, else those its author keeps), and each bed's public, identity-free nights.
// Nothing new is read: the houses are the reader's visible Light Houses, the beds each
// house's own list, the nights the beds calendar's reading (hooks/useBedsOccupancy) — one
// read per bed, taken when the hook mounts and again when the beds topic is announced.
//
// `ready` is false until every reading for THIS gathering is in, so a face never says "no bed"
// while the beds are still on their way. `failed` says that a reading did not come — the
// houses, the sheltering edges, or one house's beds — so a face never says "no bed" of what
// could not be read either (a bed whose own nights were not read is told by the law:
// domain/eventStay bedsUnread). What was read is still listed.
export interface GatheringBed { bed: Lifetree; house: LightHouse }
export interface GatheringBeds { ready: boolean; failed: boolean; beds: GatheringBed[]; nights: BedsNights }

const NO_BEDS: GatheringBed[] = [];
const NO_NIGHTS: BedsNights = new Map();
const NO_HOUSES = new Set<string>();

export function useGatheringBeds(event: { communityId?: string | null; authorId?: string | null }): GatheringBeds {
  const community = event.communityId || '';
  const author = event.authorId || '';
  // Wherever they are rooted: a gathering's houses are told by who keeps them, not by a door.
  const visible = useVisibleLightHousesReading(null);

  // The houses that shelter the community by an edge (lightHouse __shelters__ community).
  const [sheltering, setSheltering] = useState<{ community: string; ids: Set<string>; failed: boolean } | null>(null);
  useEffect(() => {
    if (!community) return;
    let alive = true;
    graphStore.linksTo(community, 'shelters')
      .then(links => { if (alive) setSheltering({ community, ids: new Set(links.map(l => l.from)), failed: false }); })
      .catch(() => { if (alive) setSheltering({ community, ids: new Set(), failed: true }); });
    return () => { alive = false; };
  }, [community]);
  const shelteringRead = community && sheltering?.community === community ? sheltering : null;
  const shelteringIn = !community || !!shelteringRead;
  const shelteringIds = shelteringRead ? shelteringRead.ids : NO_HOUSES;

  const houses = useMemo(
    () => gatheringHouses({ communityId: community, authorId: author }, visible.houses, shelteringIds),
    [community, author, visible.houses, shelteringIds],
  );
  const housesIn = visible.ready && shelteringIn;

  const signal = useRefreshSignal(['beds']);
  const readingKey = `${houses.map(h => h.id).sort().join(' ')}#${signal}`;
  const [reading, setReading] = useState<{ key: string; beds: GatheringBed[]; failed: boolean } | null>(null);
  useEffect(() => {
    if (!housesIn) return;
    let alive = true;
    Promise.all(houses.map(house =>
      getBedsForLightHouse(house.id).then(beds => beds.map(bed => ({ bed, house }))).catch(() => null)))
      .then(groups => {
        if (alive) setReading({ key: readingKey, beds: groups.flatMap(g => g ?? []), failed: groups.some(g => g === null) });
      });
    return () => { alive = false; };
  }, [housesIn, houses, readingKey]);
  const read = housesIn && reading?.key === readingKey ? reading : null;

  const nights = useBedsOccupancy(useMemo(() => (read?.beds ?? NO_BEDS).map(b => b.bed.id), [read]));
  return read && nights
    ? { ready: true, failed: visible.failed || !!shelteringRead?.failed || read.failed, beds: read.beds, nights }
    : { ready: false, failed: false, beds: NO_BEDS, nights: NO_NIGHTS };
}

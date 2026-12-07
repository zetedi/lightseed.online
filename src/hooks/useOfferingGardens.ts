import { useEffect, useState } from 'react';
import type { Community, Pulse } from '../types';
import {
  fetchCommunities, communitiesTreeStandsIn, communitiesOfferingStandsIn,
  standOfferingInCommunity, withdrawOfferingFromCommunity, updateOffering,
} from '@backend';
import { graphStore } from '../services/store';
import { membersOfFor } from '../domain/offeringGardens';

// THE GARDENS' HANDS (ring 2026-12-08, the gardens; domain/offeringGardens) — what the faces of
// an offering's gardens ask of the backend, kept here so the faces stay faces.

// What the hand knows of the gardens: every community, the ones this being is inside, the ones
// whose door it keeps, and where its tree already stands. Grants nothing: it only lets a face
// suggest what the door would accept.
export interface GardenKnowledge { all: Community[]; memberOf: string[]; kept: string[]; treeGardens: string[] }
const NOTHING: GardenKnowledge = { all: [], memberOf: [], kept: [], treeGardens: [] };

export function useGardenKnowledge(uid: string | undefined, treeId: string | undefined): GardenKnowledge {
  const [known, setKnown] = useState<GardenKnowledge>(NOTHING);
  useEffect(() => {
    let alive = true;
    const linked = (rel: 'member' | 'keeper' | 'steward') =>
      uid ? graphStore.linksFrom(uid, rel).then(links => links.map(l => l.to)).catch(() => [] as string[]) : Promise.resolve([] as string[]);
    Promise.all([
      fetchCommunities().catch(() => [] as Community[]),
      linked('member'), linked('keeper'), linked('steward'),
      treeId ? communitiesTreeStandsIn(treeId).catch(() => [] as string[]) : Promise.resolve([] as string[]),
    ]).then(([all, member, keeper, steward, treeGardens]) => {
      if (!alive) return;
      const anchored = uid ? all.filter(c => c.anchorUid === uid).map(c => c.id) : [];
      setKnown({
        all,
        memberOf: [...new Set([...member, ...anchored])],
        kept: [...new Set([...keeper, ...steward, ...anchored])],
        treeGardens,
      });
    });
    return () => { alive = false; };
  }, [uid, treeId]);
  return known;
}

// Where an offering stands, as its offered_in links say (world-readable).
export function useOfferingStandsIn(offeringId: string | undefined): [string[], (ids: string[]) => void] {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    if (!offeringId) return;
    let alive = true;
    communitiesOfferingStandsIn(offeringId).then(found => { if (alive) setIds(found); }).catch(() => {});
    return () => { alive = false; };
  }, [offeringId]);
  return [ids, setIds];
}

// The gestures on an offering that already stands: each made at once, through the garden's door.
// `stand` answers whether the door opened. While the level is the members', the author's
// statement (membersOf) keeps step with the gardens — the author's hand alone retells it.
export function useOfferingGardenHands(offering: Pulse, isAuthor: boolean, onUpdate?: (u: Partial<Pulse>) => void) {
  const [standingIds, setStandingIds] = useOfferingStandsIn(offering.id);
  const [busy, setBusy] = useState<string | null>(null);
  const restate = async (ids: string[]) => {
    if (!isAuthor || offering.visibility !== 'community') return;
    const membersOf = membersOfFor('community', ids);
    try { await updateOffering(offering.id, { membersOf }); onUpdate?.({ membersOf }); } catch { /* the gardens stand; the statement is retold at the next edit */ }
  };
  const stand = async (c: Community): Promise<boolean> => {
    setBusy(c.id);
    try {
      await standOfferingInCommunity(offering.id, c.id);
      const next = [...standingIds.filter(id => id !== c.id), c.id];
      setStandingIds(next);
      await restate(next);
      return true;
    } catch { return false; } finally { setBusy(null); }
  };
  const withdraw = async (c: Community): Promise<void> => {
    setBusy(c.id);
    try {
      await withdrawOfferingFromCommunity(offering.id, c.id);
      const next = standingIds.filter(id => id !== c.id);
      setStandingIds(next);
      await restate(next);
    } catch { /* the chip stays: the edge outlived the click */ } finally { setBusy(null); }
  };
  return { standingIds, busy, stand, withdraw };
}

// The gardens of a draft, stood in one by one once the offering is born: each door answers for
// itself. Returns the gardens whose door stayed shut.
export async function standOfferingInGardens(offeringId: string, gardenIds: readonly string[]): Promise<string[]> {
  const shut: string[] = [];
  for (const id of gardenIds) {
    try { await standOfferingInCommunity(offeringId, id); } catch { shut.push(id); }
  }
  return shut;
}

import { useState, useEffect, useRef } from 'react';
import type { Community, Lightseed, Pulse } from '../types';
import { fetchOfferingPulses, offeringsStandingIn } from '@backend';
import { feedLevels } from '../domain/pulseVisibility';
import { offeringsOnHero } from '../domain/offeringEvent';
import { offeringsOfPlace } from '../domain/offeringGardens';
import { useRefreshSignal } from './useRefreshSignal';

const NONE: Pulse[] = [];

// THE HERO'S OFFERINGS (ring 2026-12-08) — the offerings banner on the signed-in home: the first
// page of the SAME feed the Offerings tab reads (one place, one sentence for its levels:
// domain/pulseVisibility feedLevels), cut to what stands for whoever comes (domain/offeringEvent
// offeringsOnHero: listings, not paused; an offering made to a being waits on its leaf). The
// banner is drawn for a signed-in reader only, so nothing is asked for a visitor; the reading is
// keyed to the account it was made for, so one being's node-level offerings never stand for a
// breath on another's home. Re-fetches on the 'pulses' whisper (an offering made, retold,
// paused, answered) and each time the home is returned to (homeArrival). Like the events' banner
// it waits for the host community to answer: until then the place's scope is unknown.
// THE GARDEN'S OFFERINGS stand here too (ring 2026-12-08, the gardens): the offerings held in
// this place by an offered_in link join the place's own, each once, the newest first.
export function useHeroOfferings(params: {
  hostCommunityResolved: boolean;
  authLoading: boolean;
  lightseed: Lightseed | null;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  activeCommunity: Community | null;
  activeDataDomain: string | undefined;
  homeArrival?: number;
}): Pulse[] {
  const { hostCommunityResolved, authLoading, lightseed, isSuperAdmin, isAdmin, activeCommunity, activeDataDomain, homeArrival } = params;
  const [reading, setReading] = useState<{ uid: string; items: Pulse[] } | null>(null);
  const refresh = useRefreshSignal(['pulses']);
  const seqRef = useRef(0);
  useEffect(() => {
    const uid = lightseed?.uid;
    if (!uid || !hostCommunityResolved || authLoading) return;
    const seq = ++seqRef.current;
    const levels = feedLevels({ uid, isStaff: isSuperAdmin || isAdmin }, { reflectsPublic: activeCommunity?.reflectsPublic });
    // …and the offerings standing in this garden (ring 2026-12-08, the gardens): each read by its
    // own law, so a members-level one reaches a member of the garden and no one else.
    const gardenId = activeCommunity?.id;
    Promise.all([
      fetchOfferingPulses(undefined, activeDataDomain, levels),
      gardenId ? offeringsStandingIn(gardenId).catch(() => [] as Pulse[]) : Promise.resolve([] as Pulse[]),
    ])
      .then(([r, standing]) => {
        if (seq !== seqRef.current) return;
        setReading({ uid, items: offeringsOnHero(offeringsOfPlace(r.items as Pulse[], standing, [], p => p.createdAt?.toMillis?.() || 0)) });
      })
      .catch(() => {});
  }, [lightseed?.uid, isSuperAdmin, isAdmin, refresh, activeDataDomain, activeCommunity?.reflectsPublic, activeCommunity?.id, hostCommunityResolved, authLoading, homeArrival]);
  return reading && reading.uid === lightseed?.uid ? reading.items : NONE;
}

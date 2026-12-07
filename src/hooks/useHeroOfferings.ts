import { useState, useEffect, useRef } from 'react';
import type { Community, Lightseed, Pulse } from '../types';
import { fetchOfferingPulses } from '@backend';
import { feedLevels } from '../domain/pulseVisibility';
import { offeringsOnHero } from '../domain/offeringEvent';
import { useRefreshSignal } from './useRefreshSignal';

const NONE: Pulse[] = [];

// THE HERO'S OFFERINGS (ring 2026-12-08) — the offerings banner on the signed-in home: the first
// page of the SAME feed the Offerings tab reads (one place, one sentence for its levels:
// domain/pulseVisibility feedLevels), cut to what stands for whoever comes (domain/offeringEvent
// offeringsOnHero: listings, not paused; an offering made to a being waits on its leaf). The
// banner is drawn for a signed-in reader only, so nothing is asked for a visitor; the reading is
// keyed to the account it was made for, so one being's node-level offerings never stand for a
// breath on another's home. Re-fetches on the 'pulses' whisper (an offering made, retold,
// paused, answered). Like the events' banner it waits for the host community to answer: until
// then the place's scope is unknown.
export function useHeroOfferings(params: {
  hostCommunityResolved: boolean;
  authLoading: boolean;
  lightseed: Lightseed | null;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  activeCommunity: Community | null;
  activeDataDomain: string | undefined;
}): Pulse[] {
  const { hostCommunityResolved, authLoading, lightseed, isSuperAdmin, isAdmin, activeCommunity, activeDataDomain } = params;
  const [reading, setReading] = useState<{ uid: string; items: Pulse[] } | null>(null);
  const refresh = useRefreshSignal(['pulses']);
  const seqRef = useRef(0);
  useEffect(() => {
    const uid = lightseed?.uid;
    if (!uid || !hostCommunityResolved || authLoading) return;
    const seq = ++seqRef.current;
    const levels = feedLevels({ uid, isStaff: isSuperAdmin || isAdmin }, { reflectsPublic: activeCommunity?.reflectsPublic });
    fetchOfferingPulses(undefined, activeDataDomain, levels)
      .then(r => { if (seq === seqRef.current) setReading({ uid, items: offeringsOnHero(r.items) }); })
      .catch(() => {});
  }, [lightseed?.uid, isSuperAdmin, isAdmin, refresh, activeDataDomain, activeCommunity?.reflectsPublic, hostCommunityResolved, authLoading]);
  return reading && reading.uid === lightseed?.uid ? reading.items : NONE;
}

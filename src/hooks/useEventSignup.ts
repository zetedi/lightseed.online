import { useCallback, useEffect, useState } from 'react';
import { requestStay, getMyStays, withdrawStay } from '@backend';
import { graphStore } from '../services/store';
import { announce } from '../services/refreshBus';
import { useRefreshSignal } from './useRefreshSignal';
import { unitToAsk } from '../domain/bedUnit';
import { eventStayWindow, signUpWith, type OfferedBed, type SignupOutcome } from '../domain/eventStay';
import type { Stay } from '../domain/stay';
import type { Lifetree, Pulse } from '../types';

// THE HANDS OF A GATHERING'S SIGNUP (domain/eventStay, ring 2026-12-13) — the faces
// (components/event/EventSignup) reach the soil through here.
//
// The order and the outcomes are the law's (domain/eventStay signUpWith): the range is judged,
// then the person goes (their own `attends` link, ring 2026-12-14), then the bed is asked (an
// ordinary stay that names the gathering). Nothing is rolled back. This file lends the two
// hands. With `going` the person already goes and the bed alone is asked.

export interface BedAsk { offered: OfferedBed<Lifetree>; fromDate: string; toDate: string; note: string }

export const signUpForEvent = (p: {
  event: Pick<Pulse, 'id' | 'title' | 'visibility' | 'eventDate' | 'eventEndDate'>;
  going: boolean;
  // The guest: the uid that goes and that the stay is bound to, the public name the keeper reads,
  // and the tree the guest keeps, if any — shown to the bed's keeper beside the ask, nothing more.
  guest: { uid: string; name: string; tree?: Lifetree | null };
  nowMs: number;
  ask?: BedAsk;
}): Promise<SignupOutcome> => {
  const ask = p.ask;
  return signUpWith(
    { going: p.going, window: eventStayWindow(p.event), nowMs: p.nowMs, ask: ask && { fromDate: ask.fromDate, toDate: ask.toDate } },
    {
      attend: async () => {
        await graphStore.link(p.guest.uid, 'attends', p.event.id);
        announce('attending', p.event.id);
      },
      askBed: async () => {
        if (!ask) return;
        await requestStay(
          ask.offered.bed,
          { uid: p.guest.uid, name: p.guest.name, ...(p.guest.tree ? { tree: { id: p.guest.tree.id, name: p.guest.tree.name, growthUrl: p.guest.tree.latestGrowthUrl || p.guest.tree.imageUrl || '' } } : {}) },
          {
            fromDate: ask.fromDate, toDate: ask.toDate, note: ask.note, unit: unitToAsk(ask.offered.unit.kind),
            // The stay names the gathering; its title rides only when the gathering is public
            // (domain/eventStay stayEventMark — the bed's keeper may not see another).
            event: { id: p.event.id, title: p.event.title, visibility: p.event.visibility },
          },
        );
        announce('beds', ask.offered.bed.id);
      },
    },
  );
};

// THE READER'S OWN BED ASKS FOR A GATHERING: the stays of theirs that name it, earliest first,
// re-read when the beds topic is announced (the list before stays while the next is read),
// and the hand that withdraws one.
export function useEventBedAsks(eventId: string, uid: string): {
  stays: Stay[];
  busyId: string;
  withdraw: (stay: Stay) => Promise<boolean>;
} {
  const signal = useRefreshSignal(['beds']);
  const scope = `${eventId}#${uid}`;
  const [reading, setReading] = useState<{ scope: string; stays: Stay[] } | null>(null);
  const [busyId, setBusyId] = useState('');
  useEffect(() => {
    let alive = true;
    getMyStays(uid)
      .then(stays => { if (alive) setReading({ scope, stays: stays.filter(s => s.eventId === eventId).sort((a, b) => a.fromDate.localeCompare(b.fromDate)) }); })
      // A read that failed keeps what was shown for this gathering; it never invents an empty list over it.
      .catch(() => { if (alive) setReading(r => (r?.scope === scope ? r : { scope, stays: [] })); });
    return () => { alive = false; };
  }, [scope, uid, eventId, signal]);
  const withdraw = useCallback(async (stay: Stay): Promise<boolean> => {
    setBusyId(stay.id);
    try {
      await withdrawStay(stay.id);
      announce('beds', stay.bedId);
      return true;
    } catch {
      return false;
    } finally {
      setBusyId('');
    }
  }, []);
  return { stays: reading && reading.scope === scope ? reading.stays : [], busyId, withdraw };
}

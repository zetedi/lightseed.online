import { useCallback, useEffect, useState } from 'react';
import { getPersonName, getAttendedEvents } from '@backend';
import type { Pulse } from '../types';
import { graphStore } from '../services/store';
import { announce } from '../services/refreshBus';
import { useRefreshSignal } from './useRefreshSignal';
import { attendeesOf } from '../domain/attendance';
import { msOf } from '../domain/time';

// THE PEOPLE WHO GO TO A GATHERING (domain/attendance, ring 2026-12-14). Going is the person's
// own `attends` link; the signup lays it (hooks/useEventSignup signUpForEvent), `leave` lays it
// down. Both announce 'attending' with the gathering's id, and every reading of it here re-reads.

export interface EventAttendance {
  attendees: string[];     // the uids, in the order they joined
  loaded: boolean;         // false until the first reading of this gathering stood
  going: boolean;          // the reader is among them
  leaving: boolean;
  leave: () => Promise<boolean>;
}

export function useEventAttendance(eventId: string, uid?: string | null): EventAttendance {
  const signal = useRefreshSignal(['attending']);
  const [reading, setReading] = useState<{ eventId: string; uids: string[] } | null>(null);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    let alive = true;
    graphStore.linksTo(eventId, 'attends')
      .then(links => { if (alive) setReading({ eventId, uids: attendeesOf(links.map(l => ({ from: l.from, rel: l.rel, atMs: msOf(l.createdAt) }))) }); })
      // A read that failed keeps what was shown for this gathering; it never invents an empty list over it.
      .catch(() => { if (alive) setReading(r => (r?.eventId === eventId ? r : { eventId, uids: [] })); });
    return () => { alive = false; };
  }, [eventId, signal]);
  const uids = reading?.eventId === eventId ? reading.uids : null;
  const leave = useCallback(async (): Promise<boolean> => {
    if (!uid) return false;
    setLeaving(true);
    try {
      await graphStore.unlink(uid, 'attends', eventId);
      announce('attending', eventId);
      return true;
    } catch {
      return false;
    } finally {
      setLeaving(false);
    }
  }, [uid, eventId]);
  return { attendees: uids ?? [], loaded: uids !== null, going: !!uid && !!uids?.includes(uid), leaving, leave };
}

// The public names of the people listed (domain/publicName, through getPersonName: an anonymous
// being is named by its tree). A name not yet read, or one that could not be, is absent.
export function usePublicNames(uids: readonly string[]): Map<string, string> {
  const [names, setNames] = useState<Map<string, string>>(() => new Map());
  const key = uids.join(',');
  useEffect(() => {
    let alive = true;
    const wanted = key ? key.split(',') : [];
    Promise.all(wanted.map(async u => [u, (await getPersonName(u).catch(() => undefined)) || ''] as const))
      .then(pairs => { if (alive) setNames(new Map(pairs.filter(([, n]) => n))); });
    return () => { alive = false; };
  }, [key]);
  return names;
}

// The gatherings a person goes to (profile/AttendedEvents): their own `attends` links, each
// gathering read under the soil's law; null until the first reading of this person stood.
export function useAttendedEvents(uid: string): Pulse[] | null {
  const signal = useRefreshSignal(['attending', 'events']);
  const [reading, setReading] = useState<{ uid: string; events: Pulse[] } | null>(null);
  useEffect(() => {
    let alive = true;
    getAttendedEvents(uid)
      .then(events => { if (alive) setReading({ uid, events }); })
      // A read that failed keeps what was shown; it never invents an empty list over it.
      .catch(() => { if (alive) setReading(r => (r?.uid === uid ? r : { uid, events: [] })); });
    return () => { alive = false; };
  }, [uid, signal]);
  return reading?.uid === uid ? reading.events : null;
}

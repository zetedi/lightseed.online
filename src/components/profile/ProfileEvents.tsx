import React, { useCallback } from 'react';
import { Pulse } from '../../types';
import { createEvent, getMyEvents } from '@backend';
import { beingStoragePath } from '../../domain/beingIndex';
import { useSession } from '../../contexts/SessionContext';
import { EventsSection, type EventDraft } from '../sections/EventsSection';
import { AttendedEvents } from './AttendedEvents';

interface ProfileEventsProps {
  uid: string;
  // Author identity stamped onto events created here.
  name?: string | null;
  photo?: string | null;
  // The place of record stamped on an event planted here (the host's canonical domain).
  placeDomain?: string;
  onViewEvent?: (event: Pulse) => void;
}

// My Events tab: every event this being has planted — at every visibility, on every domain, and
// whether or not a community formed around it. The feeds can only ever ask for the levels a
// VIEWER may query, so this is the one surface where an author's own node- or private-visibility
// event is certain to be. A thin personal binding over the entity-generic EventsSection, exactly
// as CommunityEvents is its community twin; creation goes through createEvent (standalone), so an
// event planted here belongs to no community until one gathers around it. Beneath them, the
// gatherings this being goes to, with their History (profile/AttendedEvents, ring 2026-12-14).
export const ProfileEvents: React.FC<ProfileEventsProps> = ({ uid, name, photo, placeDomain, onViewEvent }) => {
  const { personLid, publicName } = useSession();
  // Both bindings are memoized — EventsSection's refresh effect keys on loadEvents.
  const loadEvents = useCallback(() => getMyEvents(uid), [uid]);
  const handleCreate = useCallback((draft: EventDraft) => createEvent(placeDomain ? { ...draft, domain: placeDomain } : draft), [placeDomain]);

  return (
    <>
      <EventsSection
        scope="personal"
        canEdit
        scopeAnchorUid={uid}
        currentUserId={uid}
        currentUserName={publicName || name}
        currentUserPhoto={photo}
        onViewEvent={onViewEvent}
        loadEvents={loadEvents}
        onCreate={handleCreate}
        // Filed under the being's TRUE NAME, falling back to the uid folder until the lid
        // resolves — both are writable by their owner (storage.rules).
        uploadPathPrefix={beingStoragePath(personLid || '', 'events') || `users/${uid}/events`}
        fallbackAuthorName="Soul"
      />
      <AttendedEvents uid={uid} onViewEvent={onViewEvent} />
    </>
  );
};

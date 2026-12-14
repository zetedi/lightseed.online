import React, { useId, useState, useEffect, useCallback, useRef } from 'react';
import { showAlert, showConfirm } from '../ui/Dialog';
import { askToSave } from '../../services/dialogBus';
import { sameValue } from '../../domain/autosave';
import { webLinksOf, type WebLink } from '../../domain/webLink';
import { spanProblem } from '../../domain/eventSpan';
import { whenOf } from '../../utils/eventWhen';
import { WebLinksEditor, rowsOf, type WebLinkRow } from '../ui/WebLinksEditor';
import { notify } from '../ui/Toast';
import { speak } from '../../utils/translations';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSession } from '../../contexts/SessionContext';
import { announce } from '../../services/refreshBus';
import { useRefreshSignal } from '../../hooks/useRefreshSignal';
import { SuperDot } from '../ui/SuperDot';
import { Icons } from '../ui/Icons';
import { Pulse } from '../../types';
// updateEvent and deleteCommunityEvent are scope-agnostic despite the latter's name: both
// operate on a pulse id in the one ledger (events are pulses of type 'event' everywhere).
import { updateEvent, deleteCommunityEvent, uploadImage, duplicateEvent } from '@backend';
import { ImageStrip } from '../ui/ImageStrip';
import { SectionTitle } from '../ui/SectionTitle';
import { EventWeather } from '../event/EventWeather';
import { visibilitiesForScope } from '../../domain/pulseVisibility';
import type { PulseVisibility } from '../../domain/pulse';

import { Picture } from '../ui/Picture';
import { FullViewButton } from '../ui/FullView';
import { FieldLabel, TEXT_INPUT, TEXT_AREA } from '../ui/Field';
import { SettingRow } from '../ui/SettingRow';
import { submitForm } from '../ui/Modal';
import { Switch } from '../ui/Switch';
// Being-generic events section. Events are conceptually the same for communities, nodes and
// personal profiles — only where they're rooted (and therefore how they're fetched/created)
// differs, so the owner binds those via `loadEvents` / `onCreate`. CommunityEvents is a thin
// wrapper over this; node- and personal-profile events tabs can bind their own scoping.
// IntelligenceSection follows the same pattern (CommunityIntelligence is its thin wrapper).

export type EventsScope = 'community' | 'node' | 'personal';

// The editable content of an event plus the author stamp — exactly the fields the form owns.
export interface EventDraft {
  title: string;
  body: string;
  content: string;
  imageUrl: string;
  imageUrls: string[];
  eventDate: string;
  eventEndDate: string; // the span's end, '' on a single moment (domain/eventSpan)
  eventLocation: string;
  eventBeds: boolean;   // the signup offers beds (domain/eventStay) — on only as true
  visibility: PulseVisibility;
  webLinks?: WebLink[];
  authorId: string;
  authorName: string;
  authorPhoto?: string;
}

interface EventsSectionProps {
  scope: EventsScope;
  canEdit: boolean;
  currentUserId?: string;
  // Author identity stamped onto newly created events.
  currentUserName?: string | null;
  currentUserPhoto?: string | null;
  onViewEvent?: (event: Pulse) => void;
  // Scope-bound fetch (already restricted to the visibility levels the viewer may query).
  // Must be referentially stable (useCallback in the owner) — it drives the refresh effect.
  loadEvents: () => Promise<Pulse[]>;
  // Scope-bound create (community/node/personal scoping is the caller's concern).
  onCreate: (draft: EventDraft) => Promise<unknown>;
  // Storage folder for event images, e.g. `communities/{id}/events`.
  uploadPathPrefix: string;
  // Author name used when the creator has no display name.
  fallbackAuthorName?: string;
  // Background for list thumbnails without an image (the owner's theme accent).
  placeholderColor?: string;
  // Who owns the scope these events live in (community keeper / profile owner). Used only
  // to decide whether a staff viewer's delete right is privilege (amber dot) or their own.
  scopeAnchorUid?: string;
}

// The inline event form's values — what is compared to tell a pending change.
type EventFormValues = {
  eventTitle: string; eventDate: string; eventEndDate: string; eventLocation: string; eventBody: string;
  eventVisibility: PulseVisibility; eventBeds: boolean; eventImageUrls: string[]; eventLinkRows: WebLinkRow[];
};
const EMPTY_EVENT_FORM: EventFormValues = {
  eventTitle: '', eventDate: '', eventEndDate: '', eventLocation: '', eventBody: '',
  eventVisibility: 'public', eventBeds: false, eventImageUrls: [], eventLinkRows: [],
};

// Events section — list, create and edit events for any entity (community, node, personal).
export const EventsSection: React.FC<EventsSectionProps> = ({
  scope,
  canEdit,
  scopeAnchorUid,
  currentUserId,
  currentUserName,
  currentUserPhoto,
  onViewEvent,
  loadEvents,
  onCreate,
  uploadPathPrefix,
  fallbackAuthorName = 'Member',
  placeholderColor,
}) => {
  const { t } = useLanguage();
  const { isAdmin, isSuperAdmin } = useSession();
  const isStaff = isAdmin || isSuperAdmin;

  const [events, setEvents] = useState<Pulse[]>([]);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventEndDate, setEventEndDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [eventBody, setEventBody] = useState('');
  const [eventVisibility, setEventVisibility] = useState<PulseVisibility>('public');
  // A BED WITH THE SIGNUP (domain/eventStay, ring 2026-12-13): the gathering offers beds with
  // its signup — on only as the boolean true.
  const [eventBeds, setEventBeds] = useState(false);
  const [eventImageUrls, setEventImageUrls] = useState<string[]>([]);
  const [eventLinkRows, setEventLinkRows] = useState<WebLinkRow[]>([]);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [isEventSaving, setIsEventSaving] = useState(false);
  const [isUploadingEventImage, setIsUploadingEventImage] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  // THE FORM AS IT OPENED (ring 2026-12-14): empty for a new event, the event's own values for an
  // edit. Closing asks only when the form now holds something else (dialogBus askToSave).
  const formId = useId();
  const formNow: EventFormValues = { eventTitle, eventDate, eventEndDate, eventLocation, eventBody, eventVisibility, eventBeds, eventImageUrls, eventLinkRows };
  const [formOpenedWith, setFormOpenedWith] = useState<EventFormValues>(EMPTY_EVENT_FORM);
  const formPending = showEventForm && !sameValue(formOpenedWith, formNow);
  // Fill the form — and remember it as the form's opening, so only a later hand reads as pending.
  const fillEventForm = (f: EventFormValues) => {
    setEventTitle(f.eventTitle);
    setEventDate(f.eventDate);
    setEventEndDate(f.eventEndDate);
    setEventLocation(f.eventLocation);
    setEventBody(f.eventBody);
    setEventVisibility(f.eventVisibility);
    setEventBeds(f.eventBeds);
    setEventImageUrls(f.eventImageUrls);
    setEventLinkRows(f.eventLinkRows);
    setFormOpenedWith(f);
  };
  // Put the form away, emptied: a create opened later never inherits an edit's values.
  const closeEventForm = () => {
    fillEventForm(EMPTY_EVENT_FORM);
    setEditingEventId(null);
    setShowEventForm(false);
  };
  // The header's toggle: opens an empty form, or closes the open one — asking first when it holds
  // pending changes ("Save" submits the form, which closes it when the save stands).
  const toggleEventForm = async () => {
    if (!showEventForm) { fillEventForm(EMPTY_EVENT_FORM); setShowEventForm(true); return; }
    if (!formPending) { closeEventForm(); return; }
    const canSave = !!eventTitle.trim() && !isEventSaving && !isUploadingEventImage;
    const answer = await askToSave(canSave, editingEventId ? 'save_changes' : 'create_event');
    if (answer === 'save') submitForm(formId);
    else if (answer === 'discard') closeEventForm();
  };

  // Visibility choices follow the pulse scope. A personal profile has no dedicated pulse
  // scope (yet) — personal events live on the node ledger, so they get node-level audiences.
  const visibilityScope = scope === 'community' ? 'community' : 'node';

  // Only the newest fetch may land: membership (and so the visible levels) resolves a beat
  // after mount, and the wider second fetch must never be overwritten by the narrower first.
  const eventsSeq = useRef(0);
  const refreshEvents = useCallback(() => {
    const seq = ++eventsSeq.current;
    loadEvents().then(list => { if (seq === eventsSeq.current) setEvents(list); }).catch(() => {});
  }, [loadEvents]);
  // Re-fetch when an event changes anywhere else (e.g. deleted on its profile page).
  const eventsSignal = useRefreshSignal(['events']);
  useEffect(() => { refreshEvents(); }, [refreshEvents, eventsSignal]);

  const handleDeleteEvent = async (eventId: string) => {
    if (!(await showConfirm(t('delete_event_confirm'), { title: t('delete'), confirmText: t('delete'), danger: true }))) return;
    try {
      await deleteCommunityEvent(eventId);
      setEvents(prev => prev.filter(e => e.id !== eventId));
      announce('events', eventId);
    } catch (e: any) {
      showAlert(e?.message || 'err_event_delete');
    }
  };

  const handleAddEventImage = async (file: File) => {
    setIsUploadingEventImage(true);
    try {
      const url = await uploadImage(file, `${uploadPathPrefix}/${Date.now()}`);
      setEventImageUrls(prev => [...prev, url]);
    } catch (e) {
      console.error(e);
      showAlert('err_event_image');
    }
    setIsUploadingEventImage(false);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId || !eventTitle.trim() || isEventSaving) return;
    const doors = webLinksOf(eventLinkRows);
    if (doors.problem) { showAlert(speak(doors.problem)); return; }
    const span = spanProblem(eventDate, eventEndDate);
    if (span) { showAlert(speak(span)); return; }
    setIsEventSaving(true);
    try {
      const payload = {
        title: eventTitle.trim(),
        body: eventBody.trim(),
        content: eventBody.trim(),
        imageUrl: eventImageUrls[0] || '',
        imageUrls: eventImageUrls,
        eventDate: eventDate || '',
        eventEndDate: eventEndDate || '',
        eventLocation: eventLocation.trim(),
        // Always a boolean, so an edit can turn the beds off again.
        eventBeds,
        webLinks: doors.links,
        visibility: eventVisibility,
      };
      if (editingEventId) {
        await updateEvent(editingEventId, payload); // author preserved
      } else {
        await onCreate({
          ...payload,
          authorId: currentUserId,
          authorName: currentUserName || fallbackAuthorName,
          authorPhoto: currentUserPhoto || undefined,
        });
      }
      closeEventForm();
      refreshEvents();
      // A NEW event tells every other events view (the dashboard banner, other tabs) to
      // re-fetch. An EDIT already announced itself from updateEvent, patch and all — a second,
      // patchless announce with the id would read as a removal and prune the event it just saved.
      if (!editingEventId) announce('events');
    } catch (error: any) {
      console.error(error);
      showAlert(error?.message || 'err_event_save');
    }
    setIsEventSaving(false);
  };

  // DUPLICATE (ring 2026-09-27): the copy is the SERVER's (duplicateEvent births the new
  // occurrence and its descends_from edge); its edit form opens at once — the hand changes what
  // differs (usually the date) and saves.
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const handleDuplicateEvent = async (ev: Pulse) => {
    if (!currentUserId || duplicatingId) return;
    setDuplicatingId(ev.id);
    try {
      const copy = await duplicateEvent(ev);
      refreshEvents();
      startEditEvent(copy);
      notify(speak('event_duplicated'));
    } catch (error: any) {
      showAlert(error?.message || 'err_event_save');
    }
    setDuplicatingId(null);
  };

  // Begin editing an existing event: prefill the form and reveal it.
  const startEditEvent = (ev: Pulse) => {
    setEditingEventId(ev.id);
    fillEventForm({
      eventTitle: ev.title || '',
      eventBody: ev.content || ev.body || '',
      eventDate: ev.eventDate || '',
      eventEndDate: ev.eventEndDate || '',
      eventLocation: ev.eventLocation || '',
      eventVisibility: (ev.visibility as PulseVisibility) || 'public',
      eventBeds: ev.eventBeds === true,
      eventImageUrls: ev.imageUrls?.length ? ev.imageUrls : (ev.imageUrl ? [ev.imageUrl] : []),
      eventLinkRows: rowsOf(ev.webLinks),
    });
    setShowEventForm(true);
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <SectionTitle title={t('events')} sub={t('events_sub')} />
        {canEdit && (
          <button onClick={() => void toggleEventForm()} className="inline-flex shrink-0 items-center gap-1.5 rounded-full btn-theme px-4 py-2 text-xs font-bold text-white shadow-md transition-colors">
            {showEventForm ? <Icons.Close /> : <Icons.Plus />}<span>{editingEventId ? t('edit_event') : t('create_event')}</span>
          </button>
        )}
      </div>

      {canEdit && showEventForm && (
        <form id={formId} onSubmit={handleCreateEvent} className="mb-8 space-y-3 rounded-2xl border border-slate-100 bg-slate-50/50 p-5 dark:bg-slate-900/50 dark:border-slate-800">
          <input dir="auto" value={eventTitle} onChange={e => setEventTitle(e.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-slate-900 dark:border-slate-700" placeholder={t('event_title_ph')} required />
          {/* The span (domain/eventSpan): from, and for a retreat until — optional, after the beginning. */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <FieldLabel>{t('event_from')}</FieldLabel>
              <input type="datetime-local" value={eventDate} onChange={e => setEventDate(e.target.value)} className={TEXT_INPUT} />
            </label>
            <label className="block">
              <FieldLabel>{t('event_until')}</FieldLabel>
              <input type="datetime-local" value={eventEndDate} min={eventDate || undefined} onChange={e => setEventEndDate(e.target.value)} className={TEXT_INPUT} />
            </label>
          </div>
          <input dir="auto" value={eventLocation} onChange={e => setEventLocation(e.target.value)} className={TEXT_INPUT} placeholder={t('location')} />
          {/* The signup may offer a bed on the gathering's nights (domain/eventStay). */}
          <SettingRow
            icon={<Icons.Moon />}
            title={t('event_beds_switch')}
            note={t('event_beds_switch_note')}
            control={<Switch on={eventBeds} onChange={setEventBeds} title={t('event_beds_switch')} />}
          />
          <textarea dir="auto" value={eventBody} onChange={e => setEventBody(e.target.value)} className={`min-h-24 ${TEXT_AREA}`} placeholder={t('event_details_ph')} />
          <WebLinksEditor rows={eventLinkRows} onChange={setEventLinkRows} />
          <label className="block">
            <FieldLabel>{t('visibility')}</FieldLabel>
            <select value={eventVisibility} onChange={e => setEventVisibility(e.target.value as PulseVisibility)} className={TEXT_INPUT}>
              {visibilitiesForScope(visibilityScope).map(v => <option key={v} value={v}>{t(`vis_${v}` as any)}</option>)}
            </select>
          </label>
          {/* The pictures, in the order they are kept — the first is the event's face (ui/ImageStrip). */}
          <ImageStrip images={eventImageUrls} onChange={setEventImageUrls} onAdd={handleAddEventImage} uploading={isUploadingEventImage} cover alt={i => `${t('events')} ${i + 1}`} />
          {/* THE PINNED ROW (ring 2026-12-14): the save stays at the screen's foot while the form
              is in view, however long the form grows. */}
          <div className="sticky bottom-0 z-10 -mx-5 -mb-5 rounded-b-2xl border-t border-slate-100 bg-slate-50/95 px-5 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
            <button type="submit" disabled={isEventSaving || isUploadingEventImage || !eventTitle.trim()} className="w-full rounded-2xl btn-theme py-3 text-sm font-bold text-white shadow-lg shadow-sky-600/20 transition-all disabled:opacity-50">
              {isEventSaving ? t('creating') : (editingEventId ? t('save_changes') : t('create_event'))}
            </button>
          </div>
        </form>
      )}

      {events.length === 0 ? (
        <p className="text-center text-slate-400 py-10 text-sm">{t('no_events')}</p>
      ) : (
        <div className="space-y-3">
          {events.map(ev => (
            <div
              key={ev.id}
              onClick={() => onViewEvent?.(ev)}
              className={`group flex items-center gap-4 rounded-xl border border-slate-100 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 ${onViewEvent ? 'cursor-pointer transition-shadow hover:shadow-md' : ''}`}
            >
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                {ev.imageUrl ? <FullViewButton wrap src={ev.imageUrl} alt={ev.title} className="h-full w-full"><Picture size={480} src={ev.imageUrl} className="h-full w-full object-cover" alt={ev.title} /></FullViewButton> : <div className="h-full w-full" style={{ backgroundColor: placeholderColor }} />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-bold text-slate-800 dark:text-slate-100">{ev.title}</p>
                <p className="truncate text-xs text-slate-500">
                  {whenOf(ev) || ''}{ev.eventLocation ? ` · ${ev.eventLocation}` : ''}
                </p>
              </div>
              <EventWeather location={ev.eventLocation} dateIso={ev.eventDate} className="shrink-0 rounded-full bg-sky-50 px-2 py-1 text-sky-800 dark:bg-sky-950/40 dark:text-sky-200" />
              {(canEdit || ev.authorId === currentUserId) && (
                <button onClick={(e) => { e.stopPropagation(); startEditEvent(ev); }} title={t('edit')} className="shrink-0 rounded-full p-2 text-slate-400 transition-colors hover:bg-sky-50 hover:text-sky-600 sm:opacity-0 sm:group-hover:opacity-100">
                  <Icons.Pencil />
                </button>
              )}
              {canEdit && (
                <button onClick={(e) => { e.stopPropagation(); handleDuplicateEvent(ev); }} disabled={duplicatingId === ev.id} title={t('event_duplicate')} className="shrink-0 rounded-full p-2 text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50 sm:opacity-0 sm:group-hover:opacity-100">
                  <Icons.Copy />
                </button>
              )}
              {canEdit && (
                <button onClick={(e) => { e.stopPropagation(); handleDeleteEvent(ev.id); }} title={t('delete')} className="relative shrink-0 rounded-full p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 sm:opacity-0 sm:group-hover:opacity-100">
                  <Icons.Trash />
                  {isStaff && ev.authorId !== currentUserId && scopeAnchorUid !== currentUserId && <SuperDot />}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

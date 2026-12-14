import { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSession } from '../../contexts/SessionContext';
import { Icons } from '../ui/Icons';
import { EmptyState } from '../ui/EmptyState';
import { showAlert } from '../ui/Dialog';
import { notify } from '../ui/Toast';
import { speak, say } from '../../utils/translations';
import { EventSignup } from './EventSignup';
import { signUpForEvent } from '../../hooks/useEventSignup';
import { usePublicNames, type EventAttendance } from '../../hooks/useEventAttendance';
import { roomIsFull, gatheringEnded } from '../../domain/attendance';
import { eventStayWindow, hasNightsAhead, offersBeds, signupWord } from '../../domain/eventStay';
import { todayStr } from '../../domain/calendar';
import type { Pulse } from '../../types';

// A PERSON GOES TO A GATHERING (domain/attendance, ring 2026-12-14) — the faces of going. The
// reading is the event page's own (hooks/useEventAttendance, read once and handed to both):
//   AttendButton   — go, or leave; where the gathering offers beds with a night ahead, going
//                    opens the signup (event/EventSignup) and one who goes may add a bed.
//   EventAttendees — the people who go, by their public names, the places taken, the button.
// The room is the face's law (domain/attendance roomIsFull): the soils count no places.

export const AttendButton = ({ event, attendance }: { event: Pulse; attendance: EventAttendance }) => {
  const { t } = useLanguage();
  const { lightseed, publicName } = useSession();
  const uid = lightseed?.uid;
  // Captured once — the day, not a ticking clock (and render stays pure).
  const [nowMs] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [signup, setSignup] = useState<null | 'go' | 'bed'>(null);
  if (!uid || !attendance.loaded) return null;

  const ended = gatheringEnded(event, nowMs);
  const bedAhead = offersBeds(event) && hasNightsAhead(eventStayWindow(event), todayStr(nowMs));
  const full = roomIsFull(attendance.attendees.length, event.eventMaxParticipants);

  const go = async () => {
    if (busy) return;
    if (bedAhead) { setSignup('go'); return; }
    setBusy(true);
    const result = await signUpForEvent({ event, going: false, guest: { uid, name: publicName || '' }, nowMs: Date.now() });
    const word = signupWord(result);
    if (result.outcome === 'done') notify(speak(ended ? 'attend_was_there_toast' : word));
    else showAlert(word);
    setBusy(false);
  };
  const leave = async () => {
    if (await attendance.leave()) notify(speak('attend_left_toast'));
    else showAlert('err_participation');
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {attendance.going ? (
        <>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            <span aria-hidden>✓</span> {t(ended ? 'attend_went' : 'attend_going')}
          </span>
          {bedAhead && (
            <button type="button" onClick={() => setSignup('bed')}
              className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300">
              {t('event_signup_add_bed')}
            </button>
          )}
          <button type="button" onClick={leave} disabled={attendance.leaving}
            className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:border-slate-700">
            {attendance.leaving ? '…' : t('leave')}
          </button>
        </>
      ) : full && !ended ? (
        <p className="rounded-xl border border-dashed border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-700 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
          {t('gathering_full')}
        </p>
      ) : (
        <button type="button" onClick={go} disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-full btn-theme px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors disabled:opacity-50">
          <Icons.Users size={14} /> {busy ? '…' : t(ended ? 'attend_was_there' : 'event_signup_join')}
        </button>
      )}
      {signup && <EventSignup event={event} going={signup === 'bed'} onClose={() => setSignup(null)} />}
    </div>
  );
};

export const EventAttendees = ({ event, attendance }: { event: Pulse; attendance: EventAttendance }) => {
  const { t } = useLanguage();
  const { lightseed } = useSession();
  const names = usePublicNames(attendance.attendees);
  const max = event.eventMaxParticipants;
  const bounded = typeof max === 'number' && max > 0;

  return (
    <div className="space-y-6">
      {!attendance.loaded ? (
        <p className="text-sm text-slate-400">{t('loading')}</p>
      ) : attendance.attendees.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {attendance.attendees.map(person => (
            <div key={person} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-950/40"><Icons.Profile /></div>
              <p dir="auto" className="min-w-0 flex-1 truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                {person === lightseed?.uid ? t('you') : names.get(person) || t('someone')}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState>{t('attend_none')}</EmptyState>
      )}

      {bounded && (
        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
          {say('places_taken', { n: Math.min(attendance.attendees.length, max), max })}
        </p>
      )}

      <AttendButton event={event} attendance={attendance} />
    </div>
  );
};

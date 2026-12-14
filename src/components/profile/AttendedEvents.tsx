import { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAttendedEvents } from '../../hooks/useEventAttendance';
import { attendedOnView } from '../../domain/attendance';
import { whenOf } from '../../utils/eventWhen';
import { SectionTitle } from '../ui/SectionTitle';
import { Picture } from '../ui/Picture';
import { Icons } from '../ui/Icons';
import { Loading } from '../ui/Loading';
import type { Pulse } from '../../types';

// THE GATHERINGS A PERSON GOES TO (ring 2026-12-14, a person goes to a gathering) — beneath the
// gatherings they made, on their profile's Events tab. The coming ones first; the History button
// shows the ones that have ended, by the same law as the forest's Past (domain/attendance
// attendedOnView). A gathering they may no longer read falls away (the backends' read).
export const AttendedEvents = ({ uid, onViewEvent }: { uid: string; onViewEvent?: (event: Pulse) => void }) => {
  const { t } = useLanguage();
  const events = useAttendedEvents(uid);
  const [history, setHistory] = useState(false);
  // Captured once — the day, not a ticking clock (and render stays pure).
  const [nowMs] = useState(() => Date.now());
  const shown = events ? attendedOnView(events, { history, nowMs }) : [];

  return (
    <div className="mt-10">
      <div className="mb-4 flex items-center justify-between gap-3">
        <SectionTitle title={t(history ? 'attended_history_title' : 'attended_title')} sub={t(history ? 'attended_history_sub' : 'attended_sub')} />
        <button type="button" onClick={() => setHistory(h => !h)} aria-pressed={history}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition-colors ${history ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'}`}>
          <Icons.History /> {t(history ? 'attended_coming' : 'attended_history')}
        </button>
      </div>
      {!events ? (
        <div className="flex justify-center py-6"><Loading /></div>
      ) : shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">{t(history ? 'attended_history_none' : 'attended_none')}</p>
      ) : (
        <div className="space-y-3">
          {shown.map(ev => (
            <button key={ev.id} type="button" onClick={() => onViewEvent?.(ev)} disabled={!onViewEvent}
              className="flex w-full items-center gap-4 rounded-xl border border-slate-100 bg-white p-3 text-start shadow-sm transition-shadow enabled:hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                {ev.imageUrl
                  ? <Picture size={480} src={ev.imageUrl} className="h-full w-full object-cover" alt="" />
                  : <div className="flex h-full w-full items-center justify-center text-slate-300"><Icons.Loc /></div>}
              </div>
              <div className="min-w-0 flex-1">
                <p dir="auto" className="break-words text-sm font-bold text-slate-800 dark:text-slate-100">{ev.title}</p>
                <p className="truncate text-xs text-slate-500">{whenOf(ev) || ''}{ev.eventLocation ? ` · ${ev.eventLocation}` : ''}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

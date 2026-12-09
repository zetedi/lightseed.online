import { useMemo, useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { Icons } from '../ui/Icons';
import { MonthCalendar, type YearMonth } from '../ui/MonthCalendar';
import { parseYmd, todayStr, type CalendarDay } from '../../domain/calendar';
import { eventsByDay, undatedOf } from '../../domain/placeCalendar';
import type { FeedWholeness } from '../../domain/wholeFeed';
import { whenOf } from '../../utils/eventWhen';
import type { Pulse } from '../../types';

// THE GATHERINGS OF A PLACE, ON THE DAYS OF A MONTH (domain/placeCalendar, ring 2026-12-09).
// The events are the events tab's own list (every day, past ones too — the month chooses, not
// the Past switch), laid on each day they touch. A day shows how many gather on it (their
// names too, where there is room); choosing a day lists them beneath, each a door to the
// gathering. What has no date yet is listed apart, so nothing is lost by turning to the calendar.
export const EventsCalendar = ({ events, onOpen, wholeness, onRetry }: {
  events: Pulse[];
  onOpen: (event: Pulse) => void;
  wholeness: FeedWholeness;      // is the list whole, still arriving, or stopped short
  onRetry: () => void;
}) => {
  const { t, language } = useLanguage();
  // Captured once — a calendar needs a day, not a ticking clock (and render stays pure).
  const [nowMs] = useState(() => Date.now());
  const today = todayStr(nowMs);
  const [ym, setYm] = useState<YearMonth>(() => { const d = parseYmd(todayStr(Date.now()))!; return { year: d.year, month: d.month }; });
  const [selected, setSelected] = useState(today);

  const byDay = useMemo(() => eventsByDay(events), [events]);
  const undated = useMemo(() => undatedOf(events), [events]);
  const onDay = byDay.get(selected) || [];

  const selectedDate = parseYmd(selected);
  const selectedLabel = selectedDate
    ? new Date(selectedDate.year, selectedDate.month - 1, selectedDate.day)
        .toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : selected;

  const cell = (day: CalendarDay) => {
    const held = byDay.get(day.dateStr);
    if (!held?.length) return null;
    return (
      <>
        {/* Phones: the count alone. From tablet: the first two names, then how many more. */}
        <span className="self-start rounded-full bg-amber-400 px-1.5 text-[10px] font-bold leading-4 text-amber-950 sm:hidden">{held.length}</span>
        <span className="hidden min-w-0 flex-col gap-0.5 sm:flex">
          {held.slice(0, 2).map(ev => (
            <span key={ev.id} className="truncate rounded bg-amber-100 px-1 text-[10px] font-medium leading-4 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">{ev.title}</span>
          ))}
          {held.length > 2 && <span className="px-1 text-[10px] leading-4 text-slate-400">+{held.length - 2}</span>}
        </span>
      </>
    );
  };

  const row = (ev: Pulse) => (
    <button key={ev.id} type="button" onClick={() => onOpen(ev)}
      className="group flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"><Icons.Calendar /></span>
      <span className="min-w-0 flex-1">
        <span dir="auto" className="block truncate text-sm font-bold text-slate-800 dark:text-slate-100">{ev.title}</span>
        <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
          {[whenOf(ev), ev.eventLocation].filter(Boolean).join(' · ') || t('calendar_no_date')}
        </span>
      </span>
      <span className="flex-none text-slate-300 group-hover:text-slate-500 rtl:rotate-180 [&>svg]:h-4 [&>svg]:w-4"><Icons.ChevronRight /></span>
    </button>
  );

  return (
    <div className="space-y-5">
      {wholeness !== 'whole' && (
        <div role="status" className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
          {wholeness === 'gathering'
            ? <><span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" aria-hidden="true" /><span>{t('calendar_gathering')}</span></>
            : <>
                <span>{t('calendar_stalled')}</span>
                <button type="button" onClick={onRetry} className="rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200">{t('calendar_retry')}</button>
              </>}
        </div>
      )}

      <MonthCalendar
        ym={ym} onYm={setYm} today={today} selected={selected} onSelect={setSelected} cell={cell}
        dayLabel={day => t('calendar_events_n').replace('{n}', String(byDay.get(day.dateStr)?.length || 0))}
      />

      <section aria-live="polite">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{selectedLabel}</h3>
        {onDay.length
          ? <div className="space-y-2">{onDay.map(row)}</div>
          : <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-400 dark:border-slate-700">{t('calendar_day_empty')}</p>}
      </section>

      {undated.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('calendar_no_date')} · {undated.length}</h3>
          <div className="space-y-2">{undated.map(row)}</div>
        </section>
      )}
    </div>
  );
};

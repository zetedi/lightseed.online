import React, { useMemo } from 'react';
import { Icons } from './Icons';
import { useLanguage } from '../../contexts/LanguageContext';
import { addMonths, monthGrid, parseYmd, type CalendarDay } from '../../domain/calendar';

// A MONTH OF DAYS (ring 2026-12-09) — the frame the place's calendars share (events, beds): the
// month's name between its two arrows, a way back to today, the weekdays, and a grid of days
// (domain/calendar monthGrid). What a day HOLDS is the caller's (`cell`); the frame owns only
// the days themselves: which is today, which is chosen, which belong to a neighbouring month.
// Choosing a neighbouring month's day turns the page to it.

// Weekday and month names are translation keys — the calendar speaks the viewer's tongue.
const WEEKDAY_KEYS = ['wd_su', 'wd_mo', 'wd_tu', 'wd_we', 'wd_th', 'wd_fr', 'wd_sa'] as const;
const MONTH_KEYS = ['month_1', 'month_2', 'month_3', 'month_4', 'month_5', 'month_6', 'month_7', 'month_8', 'month_9', 'month_10', 'month_11', 'month_12'] as const;

export interface YearMonth { year: number; month: number }

export const MonthCalendar = ({ ym, onYm, today, selected, onSelect, cell, dayLabel, note }: {
  ym: YearMonth;
  onYm: (ym: YearMonth) => void;
  today: string;                                  // yyyy-mm-dd, where the reader stands
  selected: string;
  onSelect: (dateStr: string) => void;
  cell: (day: CalendarDay) => React.ReactNode;    // what the day holds, under its number
  dayLabel?: (day: CalendarDay) => string;        // what a screen reader hears after the date
  note?: React.ReactNode;                         // one quiet line under the grid
}) => {
  const { t } = useLanguage();
  const weeks = useMemo(() => monthGrid(ym.year, ym.month), [ym.year, ym.month]);
  const here = parseYmd(today);
  const onThisMonth = !!here && here.year === ym.year && here.month === ym.month;
  const choose = (day: CalendarDay) => {
    const at = parseYmd(day.dateStr);
    if (at && !day.inMonth) onYm({ year: at.year, month: at.month });
    onSelect(day.dateStr);
  };
  const arrow = 'rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200';

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-2 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button type="button" onClick={() => onYm(addMonths(ym.year, ym.month, -1))} className={arrow} aria-label={t('prev_month')} title={t('prev_month')}>
          <span className="inline-block rotate-180 rtl:rotate-0 [&>svg]:h-4 [&>svg]:w-4"><Icons.ChevronRight /></span>
        </button>
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="truncate text-sm font-semibold tracking-wide text-slate-700 sm:text-base dark:text-slate-200">{t(MONTH_KEYS[ym.month - 1])} {ym.year}</h3>
          {here && !(onThisMonth && selected === today) && (
            <button type="button" onClick={() => { onYm({ year: here.year, month: here.month }); onSelect(today); }}
              className="shrink-0 rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
              {t('today')}
            </button>
          )}
        </div>
        <button type="button" onClick={() => onYm(addMonths(ym.year, ym.month, 1))} className={arrow} aria-label={t('next_month')} title={t('next_month')}>
          <span className="inline-block rtl:rotate-180 [&>svg]:h-4 [&>svg]:w-4"><Icons.ChevronRight /></span>
        </button>
      </div>
      <div className="mb-1 grid grid-cols-7 gap-0.5 text-center text-[10px] font-bold uppercase tracking-wide text-slate-400 sm:gap-1 sm:text-[11px]">
        {WEEKDAY_KEYS.map(d => <div key={d}>{t(d)}</div>)}
      </div>
      {/* Phones keep the days as wide as they can be: a bed count such as 11/12 must fit. */}
      <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
        {weeks.flat().map(day => {
          const isToday = day.dateStr === today;
          const isSelected = day.dateStr === selected;
          const said = dayLabel?.(day);
          return (
            <button key={day.dateStr} type="button" onClick={() => choose(day)}
              aria-pressed={isSelected} aria-current={isToday ? 'date' : undefined}
              aria-label={said ? `${day.dateStr} · ${said}` : day.dateStr}
              className={`flex min-h-[3.25rem] min-w-0 flex-col items-stretch gap-0.5 overflow-hidden rounded-lg border p-0.5 text-left transition-colors sm:min-h-[5.5rem] sm:p-1.5 ${
                isSelected
                  ? 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/30'
                  : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'
              } ${day.inMonth ? '' : 'opacity-40'}`}>
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center self-start rounded-full text-[11px] font-semibold sm:h-6 sm:w-6 sm:text-xs ${
                isToday ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}>{day.day}</span>
              {cell(day)}
            </button>
          );
        })}
      </div>
      {note && <div className="mt-3 text-center text-[11px] text-slate-400">{note}</div>}
    </div>
  );
};

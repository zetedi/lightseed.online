import { useMemo, useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { Icons } from '../ui/Icons';
import { Loading } from '../ui/Loading';
import { MonthCalendar, type YearMonth } from '../ui/MonthCalendar';
import { useBedsOccupancy } from '../../hooks/useBedsOccupancy';
import { parseYmd, todayStr, type CalendarDay } from '../../domain/calendar';
import { bedsOnNight } from '../../domain/placeCalendar';
import { roomIdOf } from '../../domain/bedUnit';
import type { Lifetree } from '../../types';

// THE BEDS OF A PLACE, NIGHT BY NIGHT (domain/placeCalendar, ring 2026-12-09). The beds are the
// beds page's own list (so the search narrows the calendar too); each bed's busy nights are its
// public occupancy — dates alone, no guest (hooks/useBedsOccupancy: the same ranges the single
// bed's calendar reads, one read per bed when the calendar opens). A day is the NIGHT that
// begins on it: it wears occupied/all (1/12 = one bed taken of twelve), and choosing it lists
// the beds free and the beds occupied that night, each a door to the bed. A bed whose occupancy
// could not be read is counted in neither and named apart.
export interface CalendarBed { bed: Lifetree; houseName: string }

export const BedsCalendar = ({ beds, onViewTree }: {
  beds: CalendarBed[];
  onViewTree: (bed: Lifetree) => void;
}) => {
  const { t, language } = useLanguage();
  // Captured once — a calendar needs a day, not a ticking clock (and render stays pure).
  const [nowMs] = useState(() => Date.now());
  const today = todayStr(nowMs);
  const [ym, setYm] = useState<YearMonth>(() => { const d = parseYmd(todayStr(Date.now()))!; return { year: d.year, month: d.month }; });
  const [selected, setSelected] = useState(today);

  const bedList = useMemo(() => beds.map(b => b.bed), [beds]);
  // Every listed bed's busy nights (hooks/useBedsOccupancy); null until this list's reading is in.
  const occupancy = useBedsOccupancy(useMemo(() => bedList.map(b => b.id), [bedList]));

  const houseOf = useMemo(() => new Map(beds.map(b => [b.bed.id, b.houseName])), [beds]);
  const night = useMemo(() => (occupancy ? bedsOnNight(bedList, occupancy, selected) : null), [bedList, occupancy, selected]);

  const selectedDate = parseYmd(selected);
  const selectedLabel = selectedDate
    ? new Date(selectedDate.year, selectedDate.month - 1, selectedDate.day)
        .toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : selected;

  if (!occupancy) return <div className="flex justify-center py-24"><Loading /></div>;

  const countOf = (dateStr: string) => {
    const n = bedsOnNight(bedList, occupancy, dateStr);
    return { occupied: n.occupied.length, all: n.occupied.length + n.free.length };
  };

  const cell = (day: CalendarDay) => {
    const { occupied, all } = countOf(day.dateStr);
    if (!all) return null;
    const full = occupied === all;
    // A phone's day is some 35px wide: "11/12" fits at the small size, a longer count steps down.
    const size = `${occupied}/${all}`.length > 5 ? 'text-[9px] tracking-tighter' : 'text-[10px]';
    return (
      <>
        <span dir="ltr" className={`self-start rounded px-0.5 font-bold leading-4 tabular-nums sm:px-1 sm:text-xs sm:leading-5 sm:tracking-normal ${size} ${
          full ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
            : occupied ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
        }`}>{occupied}/{all}</span>
        {/* How full the night is, as a bar — the number's shape at a glance. */}
        <span className="mt-auto hidden h-1 w-full overflow-hidden rounded-full bg-slate-100 sm:block dark:bg-slate-800" aria-hidden="true">
          <span className={`block h-full ${full ? 'bg-rose-400' : 'bg-amber-400'}`} style={{ width: `${Math.round((occupied / all) * 100)}%` }} />
        </span>
      </>
    );
  };

  const bedRow = (bed: Lifetree, taken: boolean) => {
    const img = bed.latestGrowthUrl || bed.imageUrl || '';
    return (
      <button key={bed.id} type="button" onClick={() => onViewTree(bed)}
        className="group flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-white p-2.5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
        {img
          ? <img src={img} alt="" className={`h-9 w-9 flex-none rounded-lg object-cover ${taken ? 'opacity-60' : ''}`} />
          : <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-gradient-to-br from-indigo-400 to-violet-500 text-white [&>svg]:h-5 [&>svg]:w-5 ${taken ? 'opacity-60' : ''}`}><Icons.Moon /></span>}
        <span className="min-w-0 flex-1">
          <span dir="auto" className="block truncate text-sm font-bold text-slate-800 dark:text-slate-100">{bed.name}</span>
          <span dir="auto" className="block truncate text-[11px] text-slate-400">{[houseOf.get(bed.id), roomIdOf(bed) && bed.roomName].filter(Boolean).join(' · ')}</span>
        </span>
        <span className="flex-none text-slate-300 group-hover:text-slate-500 rtl:rotate-180 [&>svg]:h-4 [&>svg]:w-4"><Icons.ChevronRight /></span>
      </button>
    );
  };

  const group = (label: string, list: Lifetree[], tone: string, taken: boolean) => (
    <div className="min-w-0">
      <p className={`mb-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${tone}`}>{label} · {list.length}</p>
      {list.length
        ? <div className="space-y-2">{list.map(b => bedRow(b, taken))}</div>
        : <p className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-400 dark:border-slate-700">—</p>}
    </div>
  );

  return (
    <div className="space-y-5">
      <MonthCalendar
        ym={ym} onYm={setYm} today={today} selected={selected} onSelect={setSelected} cell={cell}
        dayLabel={day => { const c = countOf(day.dateStr); return t('beds_calendar_day').replace('{occupied}', String(c.occupied)).replace('{all}', String(c.all)); }}
        note={t('beds_calendar_note')}
      />

      {night && (
        <section aria-live="polite">
          <h3 className="mb-3 flex flex-wrap items-baseline gap-x-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <span>{selectedLabel}</span>
            <span dir="ltr" className="tabular-nums text-slate-400">{night.occupied.length}/{night.occupied.length + night.free.length}</span>
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {group(t('available'), night.free, 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300', false)}
            {group(t('occupied'), night.occupied, 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300', true)}
          </div>
          {night.unread.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs text-amber-700 dark:text-amber-300">{t('beds_calendar_unread').replace('{n}', String(night.unread.length))}</p>
              <div className="space-y-2">{night.unread.map(b => bedRow(b, false))}</div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

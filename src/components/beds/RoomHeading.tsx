import { useLanguage } from '../../contexts/LanguageContext';

// A ROOM'S LINE IN A LIST OF BEDS (domain/bedUnit, ring 2026-12-10): its name, whether it is
// private (taken whole) or a dormitory (each bed on its own), and how many beds stand in it.
// With no room given it heads the beds that stand in none.
export const RoomHeading = ({ room, count }: {
  room: { name: string; shared: boolean } | null;
  count: number;
}) => {
  const { t } = useLanguage();
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2">
      <p dir="auto" className="truncate text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {room ? (room.name || t('room')) : t('room_none')}
      </p>
      {room && (
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${room.shared
          ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
          : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'}`}>
          {t(room.shared ? 'room_dorm' : 'room_private')}
        </span>
      )}
      <span className="shrink-0 text-[11px] text-slate-400">{t('beds_count').replace('{n}', String(count))}</span>
    </div>
  );
};

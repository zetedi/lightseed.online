import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSession } from '../../contexts/SessionContext';
import { Modal, modalButton } from '../ui/Modal';
import { Switch } from '../ui/Switch';
import { SettingRow } from '../ui/SettingRow';
import { Icons } from '../ui/Icons';
import { Loading } from '../ui/Loading';
import { Picture } from '../ui/Picture';
import { Caption } from '../ui/Field';
import { showAlert } from '../ui/Dialog';
import { notify } from '../ui/Toast';
import { speak, say } from '../../utils/translations';
import { useGatheringBeds } from '../../hooks/useGatheringBeds';
import { signUpForEvent, useEventBedAsks, type BedAsk } from '../../hooks/useEventSignup';
import { parseYmd, todayStr } from '../../domain/calendar';
import { nightsBetween, type Stay } from '../../domain/stay';
import { roomIdOf } from '../../domain/bedUnit';
import {
  eventStayWindow, wholeEventStay, pickEventNight, isPickedNight, eventStayProblem, hasNightsAhead,
  bedsFreeForNights, nightIsFull, bedsUnread, eventDayGrid, signupWord, signupEnded,
  type NightPick, type StayWindow,
} from '../../domain/eventStay';
import type { Lifetree, Pulse } from '../../types';

// THE SIGNUP OF A GATHERING THAT OFFERS BEDS (domain/eventStay, ring 2026-12-13). Where the
// event's switch is on, enlisting a tree opens this modal: the tree that will stand there, and
// a switch to add a bed — the nights chosen on a calendar that holds only the gathering's
// days, the bed among those of the gathering's place that are free for all of them
// (hooks/useGatheringBeds). Joining is the participant link it always was; the bed is an
// ordinary stay the bed's keeper answers, remembering the gathering it was asked with.
//
// Two writes, in the law's order (domain/eventStay signUpWith, through hooks/useEventSignup):
// the tree is enlisted, then the bed is asked. A failed ask leaves the tree enlisted and says
// so (signupWord). With `joined` the tree already stands there and the modal asks for the bed
// alone.

const WEEKDAY_KEYS = ['wd_su', 'wd_mo', 'wd_tu', 'wd_we', 'wd_th', 'wd_fr', 'wd_sa'] as const;
// A line said inside the bed list's frame, where the list would stand.
const BED_FRAME_NOTE = 'flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 text-center text-xs text-slate-500 dark:border-slate-700';

const dayLabel = (dateStr: string, language: string, options: Intl.DateTimeFormatOptions): string => {
  const d = parseYmd(dateStr);
  return d ? new Date(d.year, d.month - 1, d.day).toLocaleDateString(language, options) : dateStr;
};

// The nights and the bed. Mounted only while the bed is being added, so the beds are read
// only then.
const BedAskPanel = ({ event, stayWindow: w, nowMs, busy, confirmLabel, onConfirm, actionSlot }: {
  event: Pulse;
  stayWindow: StayWindow;
  nowMs: number;
  busy: boolean;
  confirmLabel: string;
  onConfirm: (ask: BedAsk) => void;
  // The modal's pinned row (ui/Modal footer): the ask is seated there, in sight, while the
  // nights and the bed it carries stay this panel's own.
  actionSlot: HTMLElement | null;
}) => {
  const { t, language } = useLanguage();
  const today = todayStr(nowMs);
  const { ready, failed, beds, nights } = useGatheringBeds(event);
  const bedList = useMemo(() => beds.map(b => b.bed), [beds]);
  const houseOf = useMemo(() => new Map(beds.map(b => [b.bed.id, b.house.name])), [beds]);

  const [pick, setPick] = useState<NightPick>(() => wholeEventStay(w, today));
  const [bedId, setBedId] = useState('');
  const [note, setNote] = useState('');

  const weeks = useMemo(() => eventDayGrid(w.days), [w]);
  const oneNight = w.days.length === 1;
  const offered = useMemo(
    () => (ready && pick.from && pick.to ? bedsFreeForNights(bedList, nights, pick.from, pick.to) : []),
    [ready, bedList, nights, pick.from, pick.to],
  );
  // The chosen bed counts only while it is still offered for these nights.
  const chosen = offered.find(o => o.bed.id === bedId);
  const problem = eventStayProblem(w, pick.from, pick.to, nowMs);
  const nightCount = pick.from && pick.to ? nightsBetween(pick.from, pick.to) : 0;
  // The nights with no bed free — said only once the beds are read, and only of a night whose
  // every bed was read (domain/eventStay nightIsFull).
  const fullNights = useMemo(
    () => new Set(ready ? w.nights.filter(night => nightIsFull(bedList, nights, night)) : []),
    [ready, bedList, nights, w],
  );
  // Something could not be read — the houses, a house's beds, or a bed's nights: "no bed" is
  // then never said as a fact.
  const unread = ready && (failed || bedsUnread(bedList, nights) > 0);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <p className="mb-3 text-center text-[11px] text-slate-400">{t(oneNight ? 'event_signup_one_night' : 'event_signup_tap_nights')}</p>
        <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wide text-slate-300">
          {WEEKDAY_KEYS.map(d => <div key={d}>{t(d)}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {weeks.flat().map((cell, i) => {
            if (!cell) return <div key={i} />;
            const past = cell.dateStr < today;
            const full = fullNights.has(cell.dateStr);
            const picked = isPickedNight(pick, cell.dateStr);
            const departure = !oneNight && !!pick.to && cell.dateStr === pick.to;
            // A full night reads as full even inside the chosen span (the single bed's calendar:
            // taken wins) — it is why no bed is free for the whole of it.
            const tone = past ? 'text-slate-300'
              : full ? 'bg-rose-50 text-rose-400 line-through dark:bg-rose-950/40'
              : picked ? 'bg-emerald-600 text-white font-semibold'
              : 'text-slate-600 hover:bg-emerald-50 dark:text-slate-300 dark:hover:bg-emerald-950/40';
            const label = dayLabel(cell.dateStr, language, { weekday: 'long', day: 'numeric', month: 'long' });
            return (
              <button key={i} type="button" disabled={past || busy}
                aria-pressed={picked} aria-label={full ? `${label} · ${t('event_signup_night_full')}` : label}
                onClick={() => setPick(p => pickEventNight(w, p, cell.dateStr))}
                className={`flex aspect-square flex-col items-center justify-center rounded-lg text-xs transition-colors ${tone} ${departure ? 'ring-2 ring-emerald-500 ring-offset-1 dark:ring-offset-slate-900' : ''} ${past ? 'cursor-default' : ''}`}>
                {cell.monthStart && <span className="text-[9px] uppercase leading-none opacity-70">{dayLabel(cell.dateStr, language, { month: 'short' })}</span>}
                <span>{cell.day}</span>
              </button>
            );
          })}
        </div>
        {fullNights.size > 0 && (
          <p className="mt-2 flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-100 dark:bg-rose-950/40" />{t('event_signup_night_full')}
          </p>
        )}
        <div className="mt-3 flex items-center justify-between gap-3 text-sm">
          <span className="text-slate-500">{t('arrival')} → {t('departure')}</span>
          <span className="text-end font-semibold text-slate-700 dark:text-slate-200">
            {pick.from ? dayLabel(pick.from, language, { day: 'numeric', month: 'short' }) : '—'} → {pick.to ? dayLabel(pick.to, language, { day: 'numeric', month: 'short' }) : '—'}
            {nightCount > 0 && <span className="font-normal text-slate-400"> · {nightCount} {t('nights').toLowerCase()}</span>}
          </span>
        </div>
      </div>

      {/* The beds free for every chosen night. The frame keeps one height whatever it holds, so
          the calendar above never moves under the finger that is choosing nights. */}
      <div>
        <Caption>{t('event_signup_choose_bed')}</Caption>
        <div className="mt-2 h-56 overflow-y-auto pe-1">
          {problem ? (
            <p className={BED_FRAME_NOTE}>{speak(problem)}</p>
          ) : !ready ? (
            <div className="flex h-full items-center justify-center"><Loading /></div>
          ) : offered.length === 0 ? (
            <p className={BED_FRAME_NOTE}>{t(unread ? 'event_signup_beds_unread' : bedList.length === 0 ? 'event_signup_no_beds_here' : 'event_signup_no_bed')}</p>
          ) : (
            <div role="radiogroup" aria-label={t('event_signup_choose_bed')} className="space-y-2">
              {offered.map(({ bed, unit }) => {
                const img = bed.latestGrowthUrl || bed.imageUrl || '';
                const on = bed.id === bedId;
                return (
                  <button key={bed.id} type="button" role="radio" aria-checked={on} disabled={busy} onClick={() => setBedId(bed.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-start transition-colors ${on ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40' : 'border-slate-100 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'}`}>
                    {img
                      ? <Picture size={480} src={img} alt="" className="h-9 w-9 flex-none rounded-lg object-cover" referrerPolicy="no-referrer" />
                      : <span className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-gradient-to-br from-indigo-400 to-violet-500 text-white [&>svg]:h-5 [&>svg]:w-5"><Icons.Moon /></span>}
                    <span className="min-w-0 flex-1">
                      <span dir="auto" className="block truncate text-sm font-bold text-slate-800 dark:text-slate-100">{bed.name}</span>
                      <span dir="auto" className="block truncate text-[11px] text-slate-400">{[houseOf.get(bed.id), roomIdOf(bed) && bed.roomName].filter(Boolean).join(' · ')}</span>
                      {unit.kind !== 'bed' && (
                        <span className="block text-[11px] text-indigo-600 dark:text-indigo-300">
                          {unit.kind === 'room' ? say('unit_room_note', { room: bed.roomName || t('room') }) : t('unit_piece_note')}
                          {unit.beds.length > 1 && <> · {say('beds_count', { n: unit.beds.length })}</>}
                        </span>
                      )}
                    </span>
                    <span className={`flex h-4 w-4 flex-none items-center justify-center rounded-full border ${on ? 'border-emerald-600' : 'border-slate-300 dark:border-slate-600'}`}>
                      {on && <span className="h-2 w-2 rounded-full bg-emerald-600" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        {unread && offered.length > 0 && <p className="mt-1.5 text-center text-[11px] text-amber-600 dark:text-amber-400">{t('event_signup_beds_unread')}</p>}
      </div>

      <textarea dir="auto" value={note} onChange={e => setNote(e.target.value)} rows={2} disabled={busy}
        placeholder={t('stay_word_keeper_ph')}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50" />

      {actionSlot && createPortal(
        <button type="button" disabled={busy || !!problem || !chosen}
          onClick={() => { if (chosen && pick.from && pick.to) onConfirm({ offered: chosen, fromDate: pick.from, toDate: pick.to, note }); }}
          className={modalButton('primary', { hue: 'sky' })}>
          {busy ? '…' : problem ? speak(problem) : !chosen ? t('event_signup_choose_bed') : confirmLabel}
        </button>,
        actionSlot,
      )}
    </div>
  );
};

export const EventSignup = ({ event, tree, joined = false, onClose, onDone }: {
  event: Pulse;
  tree: Lifetree;            // the tree that stands, or will stand, at the gathering
  joined?: boolean;          // it already stands there: the bed alone is asked
  onClose: () => void;
  onDone: () => void;        // a write stood: the lists that show it re-read
}) => {
  const { t } = useLanguage();
  const { lightseed, nameAs } = useSession();
  const uid = lightseed?.uid;
  // Captured once — a calendar needs a day, not a ticking clock (and render stays pure).
  const [nowMs] = useState(() => Date.now());
  const w = useMemo(() => eventStayWindow(event), [event]);
  const nightsAhead = hasNightsAhead(w, todayStr(nowMs));
  const [addBed, setAddBed] = useState(joined);
  const [busy, setBusy] = useState(false);
  // The pinned row's seat for the bed panel's ask (a callback ref: set when the row is drawn).
  const [actionSlot, setActionSlot] = useState<HTMLDivElement | null>(null);
  const asking = !!w && nightsAhead && addBed;

  const confirm = async (ask?: BedAsk) => {
    if (busy || !uid) return;
    setBusy(true);
    // The guest is named by the public name (domain/publicName). The range is judged at the
    // moment of the write, not of the modal's opening.
    const result = await signUpForEvent({ event, tree, joined, guest: { uid, name: nameAs(tree.name) || '' }, nowMs: Date.now(), ask });
    // The tree was enlisted here: the list that shows it re-reads, whatever became of the bed.
    if ((result.outcome === 'done' || result.outcome === 'bed_failed') && result.enlisted) onDone();
    const word = signupWord(result);
    if (result.outcome === 'done') notify(result.bedAsked ? `🛏️ ${speak(word)}` : speak(word));
    else showAlert(word);
    // Over — or the modal stays, with what was chosen, for another try.
    if (signupEnded(result)) onClose();
    else setBusy(false);
  };

  const img = tree.latestGrowthUrl || tree.imageUrl || '';
  return (
    <Modal title={t(joined ? 'event_signup_bed_title' : 'event_signup_title')} onClose={onClose}
      footer={asking ? <div ref={setActionSlot} /> : joined ? undefined : (
        <button type="button" disabled={busy} onClick={() => confirm()} className={modalButton('primary', { hue: 'sky' })}>
          {busy ? '…' : t('event_signup_join')}
        </button>
      )}>
      <div className="space-y-4">
        <div>
          <p dir="auto" className="mb-2 truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{event.title}</p>
          <Caption>{t('event_signup_tree')}</Caption>
          <div className="mt-2 flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
            {img
              ? <Picture size={480} src={img} alt="" className="h-9 w-9 flex-none rounded-full object-cover" referrerPolicy="no-referrer" />
              : <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-950/40"><Icons.Tree /></span>}
            <span dir="auto" className="min-w-0 flex-1 truncate text-sm font-bold text-slate-800 dark:text-slate-100">{tree.name}</span>
          </div>
        </div>

        {!joined && (
          <SettingRow
            icon={<Icons.Moon />}
            title={t('event_signup_add_bed')}
            note={!w ? t('event_stay_undated') : !nightsAhead ? t('event_signup_nights_past') : t('event_signup_add_bed_note')}
            control={<Switch on={addBed && nightsAhead} onChange={setAddBed} disabled={busy || !nightsAhead} title={t('event_signup_add_bed')} />}
          />
        )}

        {asking && w ? (
          <BedAskPanel event={event} stayWindow={w} nowMs={nowMs} busy={busy} onConfirm={confirm} actionSlot={actionSlot}
            confirmLabel={t(joined ? 'event_signup_ask_bed' : 'event_signup_join_with_bed')} />
        ) : joined ? (
          <p className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-500 dark:border-slate-700">
            {t(!w ? 'event_stay_undated' : 'event_signup_nights_past')}
          </p>
        ) : null}
      </div>
    </Modal>
  );
};

// THE READER'S OWN BED ASKS FOR THIS GATHERING: the stays that name it (a stay names its
// gathering in the guest's own word — domain/eventStay), each with its answer and a way to
// withdraw. Shown on the gathering's participants page; nothing for a reader without one.
export const EventBedAsks = ({ event, currentUserId }: { event: Pick<Pulse, 'id'>; currentUserId: string }) => {
  const { t } = useLanguage();
  const { stays, busyId, withdraw: withdrawAsk } = useEventBedAsks(event.id, currentUserId);
  if (stays.length === 0) return null;

  const withdraw = async (stay: Stay) => {
    if (await withdrawAsk(stay)) notify(speak('withdrawn_toast'));
    else notify(speak('err_withdraw'), 'error');
  };
  const pill: Record<Stay['status'], string> = {
    requested: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
    accepted: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
    declined: 'bg-slate-100 text-slate-400 dark:bg-slate-800',
  };
  const word = (s: Stay['status']) => (s === 'requested' ? t('requested') : s === 'accepted' ? t('accepted') : t('offering_status_declined'));

  return (
    <div className="mt-6 rounded-2xl border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <Caption>{t('event_bed_asks_title')}</Caption>
      <div className="mt-3 space-y-2">
        {stays.map(s => (
          <div key={s.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2.5 dark:border-slate-800">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-gradient-to-br from-indigo-400 to-violet-500 text-white [&>svg]:h-5 [&>svg]:w-5"><Icons.Moon /></span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span dir="auto" className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{s.bedName || t('a_bed')}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${pill[s.status]}`}>{word(s.status)}</span>
              </div>
              <div className="text-xs text-slate-400">
                {[s.lightHouseName, `${s.fromDate} → ${s.toDate}`, `${s.nights} ${t('nights').toLowerCase()}`].filter(Boolean).join(' · ')}
              </div>
            </div>
            {s.status !== 'declined' && (
              <button type="button" disabled={busyId === s.id} onClick={() => withdraw(s)}
                className="flex-none rounded-full px-2 py-1 text-[11px] text-slate-400 hover:text-rose-500 disabled:opacity-50">{t('withdraw').toLowerCase()}</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

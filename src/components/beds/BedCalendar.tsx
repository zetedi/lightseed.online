import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from '../../contexts/SessionContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Icons } from '../ui/Icons';
import { notify } from '../ui/Toast';
import { announce } from '../../services/refreshBus';
import { useRefreshSignal } from '../../hooks/useRefreshSignal';
import { addMonths, monthGrid, parseYmd, todayStr } from '../../domain/calendar';
import { stayRequestProblem, type Stay } from '../../domain/stay';
import { holdBlocks, type Hold } from '../../domain/hold';
import {
  unitOf, unitToAsk, unitIsFreeFor, unitNightTaken, stayAcceptProblem, askedUnitOf, unitGivesLess, roomsOf,
  type HeldNights,
} from '../../domain/bedUnit';
import { useBedKin } from '../../hooks/useBedKin';
import { useBedsOccupancy } from '../../hooks/useBedsOccupancy';
import {
  requestStay, getStaysForHost, getMyStays, readBedOccupancy, setStayStatus, withdrawStay,
  placeHold, releaseHold, getBedHolds, getLifetreeById,
} from '@backend';
import type { Lifetree } from '../../types';
import { speak, say } from '../../utils/translations';

// The bed's calendar — a month of nights, busy or free, and the door to reserve one. Availability
// is read from the bed's public occupancy (identity-free), so a prospective guest sees busy/free
// without reading anyone's stay. The host additionally sees the real reservations, each wearing the
// guest's chosen tree. A soft view-hold (domain/hold.ts) whispers when another is choosing.
//
// A stay is asked of this bed and holds a UNIT (domain/bedUnit, ring 2026-12-10): the bed's whole
// room when the room is private, else the whole piece of furniture it is one side of, else the
// bed alone. So a night reads taken when ANY bed of the unit holds it, the request says what it
// will hold, and the keeper sees every stay that touches this bed — also one asked of another
// bed of the room. The keeper's yes is judged first here (stayAcceptProblem, with the beds'
// nights read at that moment) so a refusal is said in words; the soil judges again.

// Weekday and month names are translation keys — the calendar speaks the viewer's tongue.
const WEEKDAY_KEYS = ['wd_su', 'wd_mo', 'wd_tu', 'wd_we', 'wd_th', 'wd_fr', 'wd_sa'] as const;
const MONTH_KEYS = ['month_1', 'month_2', 'month_3', 'month_4', 'month_5', 'month_6', 'month_7', 'month_8', 'month_9', 'month_10', 'month_11', 'month_12'] as const;
const growth = (s: { guestTreeGrowthUrl?: string }) => s.guestTreeGrowthUrl || '/seed.webp';

export const BedCalendar: React.FC<{ bed: Lifetree; onViewTree?: (t: Lifetree) => void }> = ({ bed, onViewTree }) => {
  const { t } = useLanguage();
  const { lightseed, activeTree, nameAs } = useSession();
  const uid = lightseed?.uid;
  const isHost = !!uid && bed.anchorUid === uid;
  const bump = useRefreshSignal(['beds']);
  // Captured once — a calendar needs a day, not a ticking clock (and render stays pure).
  const [nowMs] = useState(() => Date.now());

  const start = parseYmd(todayStr(nowMs))!;
  const [ym, setYm] = useState({ year: start.year, month: start.month });
  // The unit a stay asked of this bed holds, as this reader may see it, and its beds' nights.
  const kin = useBedKin(bed, uid);
  const unit = useMemo(() => unitOf(bed, kin), [bed, kin]);
  const unitIds = useMemo(() => unit.beds.map(b => b.id), [unit]);
  const read = useBedsOccupancy(unitIds);
  const occupancy = useMemo(() => {
    const held = new Map<string, HeldNights[]>();
    read?.forEach((nights, id) => held.set(id, nights ?? []));
    return held;
  }, [read]);
  const room = useMemo(() => roomsOf(unit.beds).rooms[0], [unit]);
  const [stays, setStays] = useState<Stay[]>([]);
  const [holds, setHolds] = useState<Hold[]>([]);
  const [pick, setPick] = useState<{ from?: string; to?: string }>({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  // The reader's stays in this bed's home (its house, or — loose — wherever they are): the ones
  // that touch this bed are chosen below, once its unit and its nights are known.
  const home = bed.lightHouseId || undefined;
  useEffect(() => {
    let alive = true;
    getBedHolds(bed.id).then(h => { if (alive) setHolds(h); }).catch(() => {});
    (isHost ? getStaysForHost(uid!, home) : uid ? getMyStays(uid, home) : Promise.resolve<Stay[]>([]))
      .then(s => { if (alive) setStays(s.slice().sort((a, b) => a.fromDate.localeCompare(b.fromDate))); })
      .catch(() => {});
    return () => { alive = false; };
  }, [bed.id, home, uid, isHost, bump]);
  // A stay touches this bed when it was asked of it, or of another bed of its unit, or holds
  // nights on it (a stay accepted when the room stood otherwise).
  const touching = useMemo(() => {
    const heldHere = new Set((occupancy.get(bed.id) ?? []).map(h => h.id));
    return stays.filter(s => unitIds.includes(s.bedId) || heldHere.has(s.id));
  }, [stays, unitIds, occupancy, bed.id]);

  // A guest choosing nights places a soft hold; it lapses on its own, and we release on leaving.
  useEffect(() => {
    if (!uid || isHost) return;
    placeHold(bed.id, uid).catch(() => {});
    return () => { releaseHold(bed.id, uid).catch(() => {}); };
  }, [bed.id, uid, isHost]);

  const weeks = useMemo(() => monthGrid(ym.year, ym.month), [ym]);
  const today = todayStr(nowMs);
  const othersChoosing = !!holds.find(h => holdBlocks(h, uid || '', nowMs));

  // A night is taken if any bed of the unit holds it ([from, to) — departure is free).
  const nightTaken = useCallback(
    (dateStr: string) => unitNightTaken(unitIds, occupancy, dateStr),
    [unitIds, occupancy],
  );
  const rangeFree = (from: string, to: string) => unitIsFreeFor(unitIds, occupancy, from, to);

  // `asDeparture` marks a click on an occupied cell being used as the check-out morning (a taken
  // cell later than the chosen arrival — legitimately free; rangeFree validates the span).
  const onPick = (dateStr: string, asDeparture: boolean) => {
    setPick(p => {
      if (asDeparture && p.from) return { from: p.from, to: dateStr };
      if (!p.from || (p.from && p.to)) return { from: dateStr };
      if (dateStr <= p.from) return { from: dateStr };
      return { from: p.from, to: dateStr };
    });
  };

  const problem = !pick.from
    ? t('arrival') + ' → ' + t('departure')
    : !pick.to
    ? t('pick_departure_day')
    : ((p => p && speak(p))(stayRequestProblem(pick.from, pick.to, nowMs)) || (rangeFree(pick.from, pick.to) ? null : t('booked')));

  const request = async () => {
    if (!uid || !pick.from || !pick.to || problem) return;
    setBusy(true);
    try {
      await requestStay(
        bed,
        {
          uid,
          // The guest is named by the public name (domain/publicName) — an anonymous guest
          // arrives as their tree, and the host still sees the uid the stay is bound to.
          name: nameAs(activeTree?.name) || '',
          tree: activeTree ? { id: activeTree.id, name: activeTree.name, growthUrl: activeTree.latestGrowthUrl || activeTree.imageUrl || '' } : undefined,
        },
        { fromDate: pick.from, toDate: pick.to, note, unit: unitToAsk(unit.kind) },
      );
      notify(`🛏️ ${t('stay_requested_toast')}`);
      announce('beds', bed.id);
      setPick({});
      setNote('');
      releaseHold(bed.id, uid).catch(() => {});
    } catch (e) {
      notify(e instanceof Error ? e.message : t('err_stay_request'), 'error');
    }
    setBusy(false);
  };

  // The unit a stay holds as the place now stands: the unit of the bed it was asked of.
  const unitOfStay = useCallback(
    (stay: Stay) => unitOf(kin.find(b => b.id === stay.bedId) ?? bed, kin),
    [kin, bed],
  );

  const answer = async (stay: Stay, status: 'accepted' | 'declined') => {
    setBusy(true);
    try {
      if (status === 'accepted') {
        // The courteous refusal before the write (the soil judges again): the nights of every
        // bed the stay would hold, read now.
        const held = unitOfStay(stay);
        const nights = new Map(await Promise.all(held.beds.map(async b => [b.id, await readBedOccupancy(b.id)] as const)));
        const refusal = stayAcceptProblem({ stayId: stay.id, stay, unit: held, occupancy: nights });
        if (refusal) { notify(speak(refusal), 'error'); setBusy(false); return; }
      }
      await setStayStatus(stay.id, status);
      notify(status === 'accepted' ? `🛏️ ${t('stay_welcomed_toast')}` : t('offer_declined_toast'));
      announce('beds', bed.id);
    } catch (e) {
      // The node refuses at the write and names why; any other failure keeps the plain line.
      const word = e instanceof Error ? e.message : '';
      notify(speak(word === 'stay_overlaps' || word === 'stay_unit_changed' ? word : 'err_stay_answer'), 'error');
    }
    setBusy(false);
  };

  const withdraw = async (stay: Stay) => {
    setBusy(true);
    try {
      await withdrawStay(stay.id);
      notify(speak('withdrawn_toast'));
      announce('beds', bed.id);
    } catch {
      notify(speak('err_withdraw'), 'error');
    }
    setBusy(false);
  };

  // The host may open the guest's chosen tree — the face the guest denormalised onto the stay
  // expressly for this. A private/absent tree simply doesn't open (graceful, no error).
  const openGuestTree = async (s: Stay) => {
    if (!onViewTree || !s.guestTreeId) return;
    try {
      const tree = await getLifetreeById(s.guestTreeId);
      if (tree) onViewTree(tree);
    } catch { /* the guest's tree is private or gone — nothing to open */ }
  };

  const statusPill = (s: Stay['status']) => {
    const map: Record<string, string> = {
      requested: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
      accepted: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
      declined: 'bg-slate-100 text-slate-400 dark:bg-slate-800',
    };
    const face = s === 'requested' ? t('requested') : s === 'accepted' ? t('accepted') : t('offering_status_declined');
    return <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${map[s]}`}>{face}</span>;
  };

  return (
    <div className="space-y-5">
      {/* The month grid */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5 dark:bg-slate-900 dark:border-slate-800">
        <div className="mb-4 flex items-center justify-between">
          <button type="button" onClick={() => setYm(addMonths(ym.year, ym.month, -1))}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={t('prev_month')}>
            <span className="inline-block rotate-180 [&>svg]:h-4 [&>svg]:w-4"><Icons.ChevronRight /></span>
          </button>
          <h3 className="text-sm font-semibold tracking-wide text-slate-700 dark:text-slate-200">{t(MONTH_KEYS[ym.month - 1])} {ym.year}</h3>
          <button type="button" onClick={() => setYm(addMonths(ym.year, ym.month, 1))}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={t('next_month')}>
            <span className="inline-block [&>svg]:h-4 [&>svg]:w-4"><Icons.ChevronRight /></span>
          </button>
        </div>
        {/* What a stay here holds, when it is more than this bed (domain/bedUnit). */}
        {unit.kind !== 'bed' && (
          <p className="mb-3 rounded-lg bg-indigo-50 px-3 py-2 text-center text-xs text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
            {unit.kind === 'room'
              ? t('unit_room_note').replace('{room}', room?.name || t('room'))
              : t('unit_piece_note')}
            {unit.beds.length > 1 && <> · {t('beds_count').replace('{n}', String(unit.beds.length))}</>}
          </p>
        )}
        {uid && (
          <p className="mb-2 text-center text-[11px] text-slate-400">{t('stay_tap_nights')}</p>
        )}
        <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wide text-slate-300">
          {WEEKDAY_KEYS.map(d => <div key={d}>{t(d)}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {weeks.flat().map((cell, i) => {
            const past = cell.dateStr < today;
            const taken = nightTaken(cell.dateStr);
            const disabled = past || taken || !cell.inMonth;
            // [from, to) — the departure day is a non-night, so N nights highlight N cells.
            const inRange = pick.from && (pick.to
              ? cell.dateStr >= pick.from && cell.dateStr < pick.to
              : cell.dateStr === pick.from);
            // Checking out on someone's check-in day is free: an occupied cell later than the chosen
            // arrival may still be picked as the DEPARTURE morning (taken, yet a valid endpoint).
            const asDeparture = taken && !!pick.from && !past && cell.inMonth && cell.dateStr > pick.from;
            const isDeparture = !!pick.to && cell.dateStr === pick.to && cell.inMonth;
            const clickable = !disabled || asDeparture;
            const base = 'aspect-square rounded-lg text-xs flex items-center justify-center transition-colors';
            // A booked night always reads as booked, even inside a picked span (taken wins).
            const tone = !cell.inMonth ? 'text-slate-200'
              : taken ? 'bg-rose-50 text-rose-300 line-through dark:bg-rose-950/40'
              : inRange ? 'bg-emerald-600 text-white font-semibold'
              : past ? 'text-slate-300'
              : 'text-slate-600 hover:bg-emerald-50 dark:text-slate-300';
            // The chosen check-out morning gets a distinct ring so the second tap plainly registers.
            const ring = isDeparture ? 'ring-2 ring-emerald-500 ring-offset-1' : '';
            return (
              <button key={i} type="button" disabled={!clickable || !uid}
                onClick={() => onPick(cell.dateStr, asDeparture)}
                className={`${base} ${tone} ${ring} ${!clickable ? 'cursor-default' : ''}`}>
                {cell.day}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-center gap-4 text-[10px] text-slate-400">
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-rose-100 dark:bg-rose-950/40" />{t('booked')}</span>
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-100 dark:bg-emerald-950/40" />{t('available')}</span>
        </div>
      </div>

      {/* Reserve — for any signed-in being, INCLUDING the host reserving their own bed (a
          personal hold; it still rides the request→accept flow, which the host completes). */}
      {uid && (
        <div className="rounded-2xl border border-slate-100 bg-white p-5 dark:bg-slate-900 dark:border-slate-800">
          {isHost && (
            <p className="mb-3 rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">{t('stay_own_bed_note')}</p>
          )}
          {othersChoosing && !isHost && (
            <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">{t('bed_being_viewed')}</p>
          )}
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="text-slate-500">{t('arrival')} → {t('departure')}</span>
            <span className="font-semibold text-slate-700 dark:text-slate-200">{pick.from || '—'} → {pick.to || '—'}</span>
          </div>
          <textarea value={note} onChange={e => setNote(e.target.value)} rows={2}
            placeholder={t('stay_word_keeper_ph')}
            className="mb-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:text-slate-50" />
          <button type="button" onClick={request} disabled={!!problem || busy}
            className="w-full rounded-xl btn-theme py-3 text-sm font-bold text-white transition-colors disabled:opacity-50">
            {problem || t('request_stay')}
          </button>
          <p className="mt-2 text-center text-[11px] text-slate-400">{t('view_hold_note')}</p>
        </div>
      )}

      {/* The reservations — host sees every guest's tree; a guest sees their own requests */}
      {uid && touching.length > 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-5 dark:bg-slate-900 dark:border-slate-800">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-400">{isHost ? t('who_stayed') : t('reserve')}</h3>
          <div className="space-y-2">
            {touching.map(s => {
              // What the stay asked for, and — for the keeper, before the yes — what it would hold.
              const asked = askedUnitOf(s);
              const held = isHost && s.status === 'requested' ? unitOfStay(s) : null;
              const elsewhere = s.bedId !== bed.id;
              return (
              <div key={s.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2.5 dark:border-slate-800">
                {isHost && s.guestTreeId
                  ? <button type="button" onClick={() => openGuestTree(s)} aria-label={s.guestTreeName || t('guest_tree')}
                      className="h-9 w-9 flex-none rounded-full ring-emerald-200 transition-shadow hover:ring-2">
                      <img src={growth(s)} alt="" className="h-9 w-9 rounded-full object-cover" />
                    </button>
                  : <img src={growth(s)} alt="" className="h-9 w-9 flex-none rounded-full object-cover" />}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{isHost ? (s.guestTreeName || s.guestName || t('a_guest')) : (s.bedName || bed.name)}</span>
                    {statusPill(s.status)}
                  </div>
                  <div className="text-xs text-slate-400">{s.fromDate} → {s.toDate} · {s.nights} {t('nights').toLowerCase()}</div>
                  {/* The gathering the stay was asked with — the guest's word, judged by no soil
                      (domain/eventStay); the title rides only for a public gathering. */}
                  {s.eventId && (
                    <div dir="auto" className="mt-0.5 truncate text-[11px] text-sky-600 dark:text-sky-300">
                      {s.eventTitle ? say('stay_for_event', { title: s.eventTitle }) : t('stay_for_an_event')}
                    </div>
                  )}
                  {(asked !== 'bed' || elsewhere || (held && held.beds.length > 1)) && (
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-indigo-600 dark:text-indigo-300">
                      {asked !== 'bed' && <span>{t(asked === 'room' ? 'unit_room' : 'unit_piece')}</span>}
                      {elsewhere && <span>{t('stay_asked_of').replace('{bed}', s.bedName || '')}</span>}
                      {held && held.beds.length > 1 && !unitGivesLess(asked, held.kind) && (
                        <span>{t('stay_holds').replace('{n}', String(held.beds.length))}</span>
                      )}
                      {held && unitGivesLess(asked, held.kind) && <span className="text-rose-500">{t('stay_unit_changed')}</span>}
                    </div>
                  )}
                </div>
                {isHost && s.status === 'requested' && (
                  <div className="flex flex-none gap-1.5">
                    <button type="button" disabled={busy} onClick={() => answer(s, 'accepted')}
                      className="rounded-full btn-theme px-3 py-1 text-xs font-bold text-white disabled:opacity-50">✓</button>
                    <button type="button" disabled={busy} onClick={() => answer(s, 'declined')}
                      className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500 hover:bg-slate-200 disabled:opacity-50 dark:bg-slate-800">✕</button>
                  </div>
                )}
                {!isHost && s.status !== 'declined' && (
                  <button type="button" disabled={busy} onClick={() => withdraw(s)}
                    className="flex-none rounded-full px-2 py-1 text-[11px] text-slate-400 hover:text-rose-500">{t('withdraw').toLowerCase()}</button>
                )}
              </div>
              );
            })}
          </div>
        </div>
      )}

      {!uid && (
        <p className="rounded-2xl border border-slate-100 bg-white p-6 text-center text-sm text-slate-400 dark:bg-slate-900 dark:border-slate-800">
          {t('sign_in_reserve')}
        </p>
      )}
    </div>
  );
};

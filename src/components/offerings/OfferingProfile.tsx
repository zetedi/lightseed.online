import React, { useState, useEffect } from 'react';
import { useSession } from '../../contexts/SessionContext';
import { Icons } from '../ui/Icons';
import { OutwardLink } from '../ui/OutwardLink';
import { Picture } from '../ui/Picture';
import { FullViewButton } from '../ui/FullView';
import { PictureGallery } from '../ui/PictureGallery';
import { picturesOf } from '../../domain/pictures';
import { linkLabel } from '../../domain/webLink';
import { BeingQr } from '../ui/BeingQr';
import { SharePill } from '../ui/SharePill';
import { SectionTitle } from '../ui/SectionTitle';
import { LoveButton } from '../ui/LoveButton';
import { mintBeingQr } from '@backend/beings';
import { setOfferingActive, acceptOffering, declineOffering, withdrawOffering, getOfferingEvents } from '@backend';
import { whenOf } from '../../utils/eventWhen';
import { useRefreshSignal } from '../../hooks/useRefreshSignal';
import { offeringStatusOf, canWithdrawOffering, canAnswerOffering } from '../../domain/offering';
import { giftsWaiting } from '../../domain/gift';
import { canHostOfferingEvent } from '../../domain/offeringEvent';
import { announce } from '../../services/refreshBus';
import { appreciateOffering, hasAppreciated } from '@backend/light';
import { say, speak } from '../../utils/translations';
import { BeingProfile, type BeingSection } from '../sections/BeingProfile';
import { ChainTree } from '../sections/ChainTree';
import { formatLight, RAY_UNITS } from '../../domain/light';
import { useCoin } from '../../hooks/useCoin';
import { tabTone } from '../../utils/tabTheme';
import { notify } from '../ui/Toast';
import { showAlert } from '../ui/Dialog';
import type { Pulse } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { DETAIL_PAGE } from '../ui/DetailPage';
import { Switch } from '../ui/Switch';
import { Caption } from '../ui/Field';
import { OfferingGardens } from './OfferingGardens';

// THE OFFERING'S OWN FACE — an offering is a being (it carries a lid, a QR, a heart), so it
// wears the shared BeingProfile like a tree or a bed. It opens on its DETAILS, laid out as an
// event's are (ring 2026-12-08): every picture seen whole, what is asked and by whom, then the
// offering's own words. Its tree view is its LIFECYCLE: the offering stands as the chain's root
// today, and the acts of its life (stays, appreciations, renewals) will grow the chain above it
// as those rungs arrive. The author may pause and rewake it here; a paused offering leaves the
// shared feed but never loses its history. Share rides beside the name, as on an event; and the
// author may open the event form from it (domain/offeringEvent).

interface OfferingProfileProps {
  offering: Pulse;
  onClose: () => void;
  onUpdate?: (u: Partial<Pulse>) => void;
  onEdit?: () => void;
  // Opens the event form laid out from this offering (the shell holds the form).
  onCreateEvent?: () => void;
  // Where a gathering this offering has been held as opens (the event's own face).
  onOpenEvent?: (event: Pulse) => void;
}

export const OfferingProfile: React.FC<OfferingProfileProps> = ({ offering, onClose, onUpdate, onEdit, onCreateEvent, onOpenEvent }) => {
    const { t } = useLanguage();
    const coin = useCoin();
  const { lightseed, myTrees, tendedTrees } = useSession();
  const isAuthor = !!lightseed && offering.authorId === lightseed.uid;
  const [active, setActive] = useState(offering.offeringActive !== false);
  const [busy, setBusy] = useState(false);

  // THE OFFERING OF CARE (ring 2026-09-06): made TO a being, answered here. The receiver's
  // side — the tree's keeper, keepers and stewards, the vision's author — sees a green
  // Accept (yes / not now) and a Decline; the author sees Withdraw while it is open. Accepting
  // calls the server, which mints the twin blocks on both chains (functions/acceptOffering).
  const [status, setStatus] = useState(offeringStatusOf(offering));
  const [confirming, setConfirming] = useState(false);
  const uid = lightseed?.uid || '';
  const standsForReceiver = !!uid && (
    offering.offeredToKeeperUid === uid
    || (offering.offeredToKind === 'tree' && [...(myTrees || []), ...(tendedTrees || []).map(x => x.tree)].some(tr => tr.id === offering.offeredToId))
  );
  const lifecycle = { authorId: offering.authorId, offeredToKind: offering.offeredToKind, offeringStatus: status };
  const mayAnswer = canAnswerOffering(lifecycle, uid, standsForReceiver);
  const mayWithdraw = canWithdrawOffering(lifecycle, uid);

  // SPENDING IS A GATE (ring 2026-09-30; domain/spend): the hand that RECEIVED this offering — the
  // one that accepted it — may appreciate it with whole units of its own light, once. The light
  // waits at the offering for whoever comes next (the suspended gift); the offerer is never paid.
  const [suspended, setSuspended] = useState(offering.offeringSuspendedLight || 0);
  const [appreciated, setAppreciated] = useState(false);
  const [giveUnits, setGiveUnits] = useState(String(offering.offeringAppreciationLight || RAY_UNITS));
  const [giving, setGiving] = useState(false);
  const receiver = status === 'accepted' && !!uid && offering.offeringAnsweredBy === uid && offering.authorId !== uid;
  useEffect(() => {
    let alive = true;
    if (receiver) hasAppreciated(offering.id, uid).then(given => { if (alive && given) setAppreciated(true); });
    return () => { alive = false; };
  }, [receiver, offering.id, uid]);
  const mayAppreciate = receiver && !appreciated;
  // THE GATHERINGS this offering has been held as (ring 2026-12-08, the link; domain/offeringEvent
  // gatheringsOf): the events at the other end of its held_for edges, each read by the event's
  // own law — one this reader may not see is simply not listed. Read again when an event is born.
  const [gatherings, setGatherings] = useState<Pulse[]>([]);
  const eventsBorn = useRefreshSignal(['events']);
  useEffect(() => {
    let alive = true;
    getOfferingEvents({ id: offering.id }).then(list => { if (alive) setGatherings(list); }).catch(() => {});
    return () => { alive = false; };
  }, [offering.id, eventsBorn]);
  const appreciate = async () => {
    const units = Number.parseInt(giveUnits, 10);
    if (giving || !Number.isInteger(units) || units <= 0) return;
    setGiving(true);
    try {
      const moved = await appreciateOffering(offering.id, units);
      setSuspended(s => s + moved.suspended);
      setAppreciated(true);
      onUpdate?.({ offeringSuspendedLight: suspended + moved.suspended });
      notify('🌞 ' + say('appreciated_toast', { n: units }));
    } catch (err: any) {
      const code = String(err?.message || '').split(' ').pop() || '';
      showAlert(code.includes('_') ? speak(code as never) : (err?.message || 'err_offering_change'));
    }
    setGiving(false);
  };
  const waiting = giftsWaiting(suspended, offering.offeringAppreciationLight || 0);

  const answer = async (what: 'accept' | 'decline' | 'withdraw') => {
    if (busy) return;
    setBusy(true);
    try {
      if (what === 'accept') { await acceptOffering(offering.id); setStatus('accepted'); onUpdate?.({ offeringStatus: 'accepted' }); notify(t('offer_accepted_toast')); }
      else if (what === 'decline') { await declineOffering(offering.id, uid); setStatus('declined'); onUpdate?.({ offeringStatus: 'declined' }); notify(t('offer_declined_toast')); }
      else { await withdrawOffering(offering.id); setStatus('withdrawn'); onUpdate?.({ offeringStatus: 'withdrawn' }); notify(t('offer_withdrawn_toast')); }
    } catch (err: any) {
      showAlert(err?.message || 'err_offering_change');
    }
    setConfirming(false);
    setBusy(false);
  };

  const statusTone = { open: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300', accepted: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300', withdrawn: 'bg-slate-100 text-slate-500 dark:bg-slate-800', declined: 'bg-slate-100 text-slate-500 dark:bg-slate-800' } as const;
  // The offered-to card: visible in every section (BeingProfile's banner seat).
  const careBanner = status ? (
    <div className="mx-auto mb-4 max-w-2xl rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm dark:bg-slate-900 dark:border-emerald-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{t('offering_offered_to')}</div>
          <p dir="auto" className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{offering.offeredToName || (offering.offeredToKind === 'vision' ? t('a_vision') : t('a_tree'))}</p>
          {offering.offeringFromTreeName && <p className="truncate text-xs text-slate-500">{t('offering_from')} {offering.offeringFromTreeName}</p>}
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${statusTone[status]}`}>{t(`offering_status_${status}`)}</span>
      </div>
      {(mayAnswer || mayWithdraw || mayAppreciate) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          {mayAnswer && !confirming && (
            <>
              <button type="button" disabled={busy} onClick={() => setConfirming(true)}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:brightness-110 active:scale-95 disabled:opacity-50"
                style={{ backgroundColor: tabTone('offerings') }}>
                <span className="[&>svg]:h-3.5 [&>svg]:w-3.5"><Icons.Sun /></span> {t('offer_accept')}
              </button>
              <button type="button" disabled={busy} onClick={() => answer('decline')}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700">
                {t('offer_decline')}
              </button>
            </>
          )}
          {mayAnswer && confirming && (
            <div className="flex w-full flex-wrap items-center gap-2">
              <p className="mr-auto text-xs font-medium text-slate-600 dark:text-slate-300">{t('offer_accept_q')}</p>
              <button type="button" disabled={busy} onClick={() => answer('accept')}
                className="rounded-full px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:brightness-110 active:scale-95 disabled:opacity-50"
                style={{ backgroundColor: tabTone('offerings') }}>
                {busy ? t('saving') : t('offer_accept_yes')}
              </button>
              <button type="button" disabled={busy} onClick={() => setConfirming(false)}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-500 transition-colors hover:bg-slate-50 dark:border-slate-700">
                {t('offer_accept_no')}
              </button>
            </div>
          )}
          {mayAppreciate && (
            <div className="flex w-full flex-wrap items-center gap-2">
              <p className="mr-auto text-xs font-medium text-slate-600 dark:text-slate-300">{t('appreciate_hint')}</p>
              <input type="number" min={1} step={1} inputMode="numeric" value={giveUnits} onChange={e => setGiveUnits(e.target.value)} aria-label={t('appreciate_units_ph')}
                className="h-9 w-24 rounded-xl border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 dark:bg-slate-900 dark:border-slate-700" />
              <button type="button" disabled={giving} onClick={() => void appreciate()}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:brightness-110 active:scale-95 disabled:opacity-50">
                <span className="[&>svg]:h-3.5 [&>svg]:w-3.5"><Icons.Sun /></span> {giving ? t('saving') : t('appreciate_button')}
              </button>
            </div>
          )}
          {mayWithdraw && (
            <button type="button" disabled={busy} onClick={() => answer('withdraw')}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700">
              {t('offer_withdraw')}
            </button>
          )}
        </div>
      )}
    </div>
  ) : null;
  const HEART = tabTone('offerings');
  const isBed = offering.offeringKind === 'bed';
  const isProduct = offering.offeringKind === 'product';
  // The same face the card wears: the first picture (domain/pictures).
  const pictures = picturesOf(offering);
  const img = pictures[0] || '';

  const toggleActive = async () => {
    if (!isAuthor || busy) return;
    const next = !active;
    setBusy(true);
    try {
      await setOfferingActive(offering.id, next);
      setActive(next);
      onUpdate?.({ offeringActive: next });
      // The open lists and the home's banner hear it: a resting offering leaves them.
      announce('pulses', offering.id, { offeringActive: next });
      notify(next ? '🌿 ' + t('offering_stands_again') : t('offering_rests'));
    } catch {
      showAlert('err_offering_change');
    }
    setBusy(false);
  };

  const createdLabel = offering.createdAt?.toDate
    ? offering.createdAt.toDate().toLocaleDateString()
    : '';

  const chainRoot = {
    imageUrl: img || null,
    name: offering.title,
    body: offering.content || offering.body || null,
    plantedLabel: `${createdLabel}${offering.authorName ? ` ${t('by_author').replace('{name}', offering.authorName)}` : ''}`,
    hash: offering.hash,
  };

  // The author's hand alone, and never from an offering taken back or declined.
  const mayHostEvent = !!onCreateEvent && canHostOfferingEvent({ ...offering, offeringStatus: status ?? undefined }, uid);
  const words = offering.content || offering.body;

  const sections: BeingSection[] = [
    {
      key: 'details', label: t('details'), icon: <Icons.Info />, render: () => (
        <div>
          <SectionTitle title={t('offering_details')} sub={t('offering_details_sub')} />
          {/* The level it is shared at, when it is not the whole world's (ring 2026-12-08, the gardens). */}
          {offering.visibility && offering.visibility !== 'public' && offeringStatusOf(offering) === null && (
            <p className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <span className="[&>svg]:h-3.5 [&>svg]:w-3.5"><Icons.Eye /></span>
              {offering.visibility === 'node' ? t('vis_node_chip') : offering.visibility === 'community' ? t('vis_community_chip') : t('vis_private_chip')}
            </p>
          )}
          {/* Every picture, seen whole — the frame follows the picture, as on an event. */}
          <PictureGallery images={pictures} alt={offering.title} className="mb-6" fit="contain" eager />
          <div className="mb-6 grid gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2 dark:bg-slate-900 dark:border-slate-800">
            <div>
              <Caption>{t('offer_suggested')}</Caption>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-200">
                <span className="text-amber-500 [&>svg]:h-4 [&>svg]:w-4"><Icons.Sun /></span>
                {formatLight(offering.offeringAppreciationLight || 0, coin)}
                <span className="text-xs text-slate-400">{t('offer_after_receiving')}</span>
              </p>
              {suspended > 0 && (
                <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                  {say('light_waiting', { light: formatLight(suspended, coin), n: waiting })}
                </p>
              )}
            </div>

            {offering.authorName && (
              <div>
                <Caption>{t('offered_by')}</Caption>
                <p className="mt-1 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                  {offering.authorPhoto
                    ? <Picture src={offering.authorPhoto} alt="" className="h-6 w-6 rounded-full object-cover" referrerPolicy="no-referrer" />
                    : <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 [&>svg]:h-3.5 [&>svg]:w-3.5 dark:bg-emerald-950/40 dark:text-emerald-300"><Icons.Tree /></span>}
                  {offering.authorName}
                </p>
              </div>
            )}

            {offering.offeringBedName && (
              <div>
                <Caption>{t('offering_bed_label')}</Caption>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-200">
                  <span className="text-indigo-400 [&>svg]:h-4 [&>svg]:w-4"><Icons.Moon /></span>
                  {offering.offeringBedName}
                </p>
              </div>
            )}

            {offering.offeringUrl && (
              <div className="min-w-0">
                <Caption>{t('more_detail')}</Caption>
                <OutwardLink href={offering.offeringUrl}
                  className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <span className="[&>svg]:h-3.5 [&>svg]:w-3.5"><Icons.Globe /></span>
                  <span className="truncate">{linkLabel(offering.offeringUrl)}</span>
                </OutwardLink>
              </div>
            )}
          </div>

          {/* The offering's own words, in an event's voice. */}
          {words && (
            <p dir="auto" className="whitespace-pre-wrap font-serif text-lg leading-relaxed text-slate-600 dark:text-slate-300">{words}</p>
          )}

          {/* The gardens that show it (ring 2026-12-08, the gardens): where it stands, and the hands' gestures. */}
          <OfferingGardens offering={offering} onUpdate={onUpdate} />

          {/* The gatherings it has been held as, the latest first; each opens the event's own face. */}
          {gatherings.length > 0 && (
            <div className="mt-6">
              <Caption>{t('offering_gatherings')}</Caption>
              <ul className="mt-2 space-y-1.5">
                {gatherings.map(g => (
                  <li key={g.id}>
                    <button type="button" onClick={() => onOpenEvent?.(g)} disabled={!onOpenEvent}
                      className="flex w-full items-center gap-2 rounded-xl border border-slate-100 bg-white px-3 py-2 text-left text-sm transition-colors enabled:hover:border-sky-200 enabled:hover:bg-sky-50 dark:border-slate-800 dark:bg-slate-900 dark:enabled:hover:bg-slate-800">
                      <span className="shrink-0 text-sky-500 [&>svg]:h-4 [&>svg]:w-4"><Icons.Loc /></span>
                      <span dir="auto" className="min-w-0 flex-1 truncate text-slate-700 dark:text-slate-200">{g.title}</span>
                      {whenOf(g, 'date') && <span className="shrink-0 text-xs text-slate-400">{whenOf(g, 'date')}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isAuthor && (
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{active ? t('offering_standing') : t('offering_resting')}</p>
                <p className="text-xs text-slate-500">{active ? t('offering_standing_note') : t('offering_resting_note')}</p>
              </div>
              <Switch on={active} onChange={() => toggleActive()} disabled={busy} />
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'lifecycle', label: t('lifecycle'), icon: <Icons.Leaf />, render: () => (
        <ChainTree
          blocks={[]}
          loading={false}
          onViewPulse={() => {}}
          emptyText={t('offering_lifecycle_empty')}
          root={chainRoot}
        />
      ),
    },
  ];

  return (
    <BeingProfile
      className={DETAIL_PAGE}
      onClose={onClose}
      banner={careBanner}
      backLabel={t('back_forest')}
      hero={{
        imageUrl: img,
        // The author's hand: hold this offering as a gathering (the event form, laid out from it).
        actions: mayHostEvent ? (
          <button type="button" onClick={onCreateEvent} title={t('offering_create_event_title')} aria-label={t('offering_create_event_title')}
            className="flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-white/25 dark:bg-slate-900/10">
            <Icons.Plus size={16} /> <span>{t('create_event')}</span>
          </button>
        ) : undefined,
        avatar: (
          <div className="relative">
            {img
              ? <><Picture src={img} alt={offering.title} className="h-16 w-16 rounded-full border-4 border-white bg-white object-cover shadow-xl md:h-24 md:w-24 dark:bg-slate-900" /><FullViewButton src={img} alt={offering.title} className="-bottom-1 -right-1" /></>
              : <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white text-white shadow-xl md:h-24 md:w-24 [&>svg]:h-8 [&>svg]:w-8" style={{ backgroundColor: HEART }}>{isBed ? <Icons.Moon /> : <Icons.Drop />}</div>}
          </div>
        ),
        title: offering.title,
        subtitle: <p className="mt-1 text-sm text-white/60">{isBed ? t('offering_bed_trust') : isProduct ? t('offering_product_trust') : t('offering_service_trust')}</p>,
        chips: (
          <>
            {/* Share + QR ride beside the name, exactly like an event's. */}
            <SharePill lid={offering.lid} name={offering.title} title={t('share_this_offering')} />
            <BeingQr lid={offering.lid} name={offering.title} savedHref={offering.qr?.href} canMint={isAuthor}
              onMint={(href) => mintBeingQr('pulses', offering.id, href)} className="h-7 w-7 bg-white/15 text-white hover:bg-white/25 dark:bg-slate-900/15" />
            <span className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white" style={{ backgroundColor: HEART }}>
              {isBed ? t('offering_kind_bed') : isProduct ? t('offering_kind_product') : t('offering_kind_service')}
            </span>
            {!active && (
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white/80 dark:bg-slate-900/20">{t('offering_resting')}</span>
            )}
            {!!offering.offeringAppreciationLight && (
              <span title={t('offer_suggested_title')} className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-amber-950">
                <span className="[&>svg]:h-2.5 [&>svg]:w-2.5"><Icons.Sun /></span> {formatLight(offering.offeringAppreciationLight, coin)}
              </span>
            )}
            {isAuthor && onEdit && (
              <button type="button" onClick={onEdit}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-white/25 dark:bg-slate-900/15">
                <span className="[&>svg]:h-3 [&>svg]:w-3"><Icons.Pencil /></span> {t('edit')}
              </button>
            )}
            <LoveButton collection="pulses" id={offering.id} initialCount={offering.loveCount || 0} className="rounded-full bg-white/15 px-2 py-0.5 text-white hover:bg-white/25 dark:bg-slate-900/15" />
          </>
        ),
      }}
      sections={sections}
    />
  );
};

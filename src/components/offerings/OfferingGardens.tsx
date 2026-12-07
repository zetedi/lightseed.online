import { useMemo, useState } from 'react';
import type { Community, Pulse } from '../../types';
import { doorOf } from '../../domain/communityDoor';
import { gardenSuggestions, mayStandOffering, MEMBERS_OF_MAX } from '../../domain/offeringGardens';
import { offeringStatusOf } from '../../domain/offering';
import { useGardenKnowledge, useOfferingGardenHands, type GardenKnowledge } from '../../hooks/useOfferingGardens';
import { useSession } from '../../contexts/SessionContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { showAlert } from '../ui/Dialog';
import { Icons } from '../ui/Icons';
import { Caption } from '../ui/Field';

// THE GARDENS AN OFFERING STANDS IN (ring 2026-12-08, the gardens; domain/offeringGardens). As a
// tree may stand in many forests, an offering may stand in many gardens: each is an offered_in
// link, made through the garden's own door. Two faces share the picker below:
//   · the offer form, where the gardens are a DRAFT until the offering is born (GardenPicker);
//   · the offering's page, where each gesture is made at once (OfferingGardens).
// Nothing here grants: the picker only offers what the door would accept, and the door decides.
// The backend's hands live in hooks/useOfferingGardens.


export const GardenPicker = ({ known, chosenIds, suggested, canAdd, canRemove, busyId, onAdd, onRemove, hint }: {
  known: GardenKnowledge;
  chosenIds: string[];
  // The gardens offered before a word is typed.
  suggested: Community[];
  canAdd: boolean;
  canRemove: (c: Community) => boolean;
  busyId?: string | null;
  onAdd: (c: Community) => void;
  onRemove: (c: Community) => void;
  hint?: string;
}) => {
  const { t } = useLanguage();
  const [term, setTerm] = useState('');
  const chosen = useMemo(() => known.all.filter(c => chosenIds.includes(c.id)), [known.all, chosenIds]);
  const found = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!q) return [];
    return known.all
      .filter(c => !chosenIds.includes(c.id))
      .filter(c => `${c.name || ''} ${c.domain || ''}`.toLowerCase().includes(q))
      .slice(0, 6);
  }, [known.all, chosenIds, term]);
  const doorChip = (c: Community) => (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${doorOf(c) === 'open' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'}`}>
      {doorOf(c) === 'open' ? t('door_open') : t('door_keeper')}
    </span>
  );

  return (
    <div>
      <Caption>{t('offering_gardens')}</Caption>
      {hint && <p className="mt-1 text-[12px] text-slate-500">{hint}</p>}
      {chosen.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {chosen.map(c => (
            <span key={c.id} className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              <span dir="auto">{c.name}</span>
              {canRemove(c) && (
                <button type="button" disabled={busyId === c.id} onClick={() => onRemove(c)}
                  className="ml-0.5 rounded-full text-emerald-500 transition-colors hover:text-red-500" aria-label={`${t('remove')} ${c.name}`}>
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
      )}
      {canAdd && suggested.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {suggested.map(c => (
            <button key={c.id} type="button" disabled={busyId === c.id} onClick={() => onAdd(c)}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-emerald-400 hover:text-emerald-700 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300">
              <span aria-hidden>+</span><span dir="auto">{c.name}</span>
            </button>
          ))}
        </div>
      )}
      {canAdd && (
        <div className="relative mt-2">
          <input dir="auto" value={term} onChange={e => setTerm(e.target.value)} placeholder={t('garden_search_ph')}
            className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" />
          {found.length > 0 && (
            <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
              {found.map(c => (
                <button key={c.id} type="button" disabled={busyId === c.id} onClick={() => { onAdd(c); setTerm(''); }}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-emerald-50 disabled:opacity-50 dark:hover:bg-slate-800">
                  <span className="min-w-0">
                    <span dir="auto" className="font-bold text-slate-700 dark:text-slate-200">{c.name}</span>
                    <span className="ml-2 font-mono text-[11px] text-slate-400">{c.domain}</span>
                  </span>
                  {doorChip(c)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// The offering's page: where it stands, for every reader; the gestures, for the hands the door
// would accept — its author, and a door keeper welcoming a public offering into their garden or
// curating it out.
export const OfferingGardens = ({ offering, onUpdate }: { offering: Pulse; onUpdate?: (u: Partial<Pulse>) => void }) => {
  const { t } = useLanguage();
  const { lightseed, activeTree } = useSession();
  const uid = lightseed?.uid;
  const isAuthor = !!uid && offering.authorId === uid;
  const listing = offering.type === 'offering' && offeringStatusOf(offering) === null;
  const known = useGardenKnowledge(uid, isAuthor ? activeTree?.id : undefined);
  const { standingIds, busy, stand, withdraw } = useOfferingGardenHands(offering, isAuthor, onUpdate);
  const reach = async (c: Community) => { if (!(await stand(c))) showAlert('offering_garden_door_closed'); };

  // What the hand may reach for: the author's suggestions; for a door keeper who is not the
  // author, the gardens they keep — and only while the door law would let them welcome it.
  const suggested = useMemo(() => {
    if (!uid || !listing) return [];
    if (isAuthor) return gardenSuggestions(known.all, { treeGardens: known.treeGardens, memberOf: known.memberOf }, standingIds);
    return known.all.filter(c => known.kept.includes(c.id) && !standingIds.includes(c.id)
      && mayStandOffering({ uid, offering, door: doorOf(c), standing: { member: true, doorKeeper: true } }));
  }, [uid, listing, isAuthor, known, standingIds, offering]);

  const canAdd = listing && (isAuthor || suggested.length > 0);
  if (!listing || (!canAdd && standingIds.length === 0)) return null;
  const beyond = offering.visibility === 'community' && standingIds.length > MEMBERS_OF_MAX;

  return (
    <div className="mt-6">
      <GardenPicker
        known={isAuthor ? known : { ...known, all: known.all.filter(c => standingIds.includes(c.id) || known.kept.includes(c.id)) }}
        chosenIds={standingIds}
        suggested={suggested}
        canAdd={canAdd}
        canRemove={c => isAuthor || known.kept.includes(c.id)}
        busyId={busy}
        onAdd={reach}
        onRemove={withdraw}
        hint={isAuthor ? t('offering_gardens_hint') : undefined}
      />
      {isAuthor && beyond && (
        <p className="mt-2 flex items-start gap-1.5 text-[12px] text-amber-700 dark:text-amber-300">
          <span className="mt-0.5 shrink-0 [&>svg]:h-3.5 [&>svg]:w-3.5"><Icons.Info /></span>
          <span>{t('offering_members_of_limit')}</span>
        </p>
      )}
    </div>
  );
};

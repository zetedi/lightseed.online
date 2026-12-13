import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { say } from '../../utils/translations';
import type { Community, Lifetree } from '../../types';
import { charter } from '../../config/charter';
import {
  PAID_DEFAULT_OFFER_KEYS, PAID_LEVELS, paidEurosOf, paidOffersOf, paidReceiverOf, paidStands, treesOfferedToGuard,
  type PaidLevel, type PaidStatus,
} from '../../domain/paidMembership';
import { usePaidMembership } from '../../hooks/usePaidMembership';
import { PaidPlanForm } from './PaidPlanForm';

// THE PAID MEMBERSHIP AT A COMMUNITY (domain/paidMembership, ring 2026-12-13). Three yearly
// levels, each with what it asks and what it offers; one the community admitted may take one,
// and pays on the rail's own page. What stands here is what the node holds from the rail's
// word — never the way back from that page. A member is shown the community's trees the open
// guardian door takes: guarding is the being's own act, and light comes from witnessed care as
// it always did. The community's keepers set the plan and read who holds a level. MONEY AND
// LIGHT ARE NEVER SHOWN TOGETHER (ring 2026-07-19): the cards that carry an amount in euros say
// nothing of light (the default lists hold no such line, domain PAID_DEFAULT_OFFER_KEYS), and
// the card of the trees, which alone speaks of light, carries no amount.

interface CommunityPaidMembershipProps {
  community: Community;
  currentUserId?: string;
  admitted: boolean;            // holds the member link, or keeps the community
  canEdit: boolean;             // a keeper of the community, or staff: reads who holds a level and the ledger
  keepsPlan: boolean;           // a keeper of the community (anchor or keeper link): the plan is theirs ALONE to write
  trees: Lifetree[];            // the community's garden
  guardedTreeIds: ReadonlySet<string>;
  togglingId: string | null;
  onToggleGuardian: (tree: Lifetree) => void;
  onCommunityUpdate?: (updates: Partial<Community>) => void;
}

const STATUS_KEY: Record<PaidStatus, 'paid_status_active' | 'paid_status_past_due' | 'paid_status_ended'> = {
  active: 'paid_status_active', past_due: 'paid_status_past_due', ended: 'paid_status_ended',
};
const CARD = 'mb-5 rounded-2xl border border-slate-100 bg-white p-4 dark:bg-slate-900 dark:border-slate-800';
const TREES_SHOWN = 12;

export const CommunityPaidMembership: React.FC<CommunityPaidMembershipProps> = ({
  community, currentUserId, admitted, canEdit, keepsPlan, trees, guardedTreeIds, togglingId, onToggleGuardian, onCommunityUpdate,
}) => {
  const { t, language } = useLanguage();
  const paid = usePaidMembership(community, currentUserId, canEdit, onCommunityUpdate);
  const receiver = paidReceiverOf(charter);
  const membership = paid.membership;
  const stands = paidStands(membership);
  if (!paid.read || !paid.membershipRead) return null;
  // A visitor of a community that offers nothing is shown nothing; one who still holds a level, or keeps the place, is.
  if (!paid.plan.enabled && !canEdit && !membership) return null;

  const day = (ms: number) => new Date(ms).toLocaleDateString(language, { year: 'numeric', month: 'long', day: 'numeric' });
  const offersOf = (level: PaidLevel): string[] => {
    const own = paidOffersOf(paid.plan.levels[level].offers);
    return own.length ? own : PAID_DEFAULT_OFFER_KEYS[level].map(key => t(key));
  };
  const mayTake = paid.plan.enabled && !!receiver && !!currentUserId && admitted && !stands;
  const offered = currentUserId && stands ? treesOfferedToGuard(trees, currentUserId, guardedTreeIds) : [];
  const guardingHere = trees.filter(tree => guardedTreeIds.has(tree.id)).length;
  const received = (paid.payments ?? []).reduce((sum, p) => sum + p.amountCents, 0);
  const refunded = (paid.payments ?? []).reduce((sum, p) => sum + (p.refundedCents ?? 0), 0);

  return (
    <div>
      {(paid.plan.enabled || membership) && (
        <div className={CARD}>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('paid_title')}</p>
          {paid.plan.enabled && <p dir="auto" className="mt-1 text-[11px] leading-relaxed text-slate-500">{t('paid_intro')}</p>}

          {paid.returned === 'left' && <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{t('paid_back_left')}</p>}
          {paid.returned === 'paid' && currentUserId && (
            <p role="status" className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {stands ? t('paid_back_paid') : paid.confirming ? t('paid_back_wait') : t('paid_back_unconfirmed')}
            </p>
          )}

          {membership && (
            <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3 dark:bg-slate-900/50 dark:border-slate-800">
              {stands ? (
                <>
                  <p dir="auto" className="text-sm font-bold text-slate-800 dark:text-slate-100">{say('paid_standing', { level: membership.level })}</p>
                  <p dir="auto" className={`mt-1 text-xs ${membership.status === 'past_due' ? 'text-amber-700 dark:text-amber-300' : 'text-slate-500'}`}>
                    {membership.status === 'past_due' ? t('paid_past_due')
                      : membership.periodEndMs ? say(membership.renews ? 'paid_renews_on' : 'paid_ends_on', { date: day(membership.periodEndMs) }) : ''}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <button onClick={() => void paid.manage()} disabled={paid.busy !== null}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300">
                      {paid.busy === 'manage' ? t('paid_opening') : t('paid_manage')}
                    </button>
                    <span dir="auto" className="text-[11px] text-slate-400">{t('paid_change_note')}</span>
                  </div>
                </>
              ) : (
                <p dir="auto" className="text-xs text-slate-500">{t('paid_ended')}</p>
              )}
            </div>
          )}

          {paid.plan.enabled && (
            <>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                {PAID_LEVELS.map(level => {
                  const holds = stands && membership?.level === level;
                  return (
                    <div key={level} className={`flex flex-col rounded-xl border p-3 ${holds ? 'border-slate-400 dark:border-slate-500' : 'border-slate-100 dark:border-slate-800'}`}>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{say('paid_level', { level })}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{say('paid_per_year', { amount: paidEurosOf(paid.plan.levels[level].amountCents) })}</p>
                      <ul className="mt-2 flex-1 list-disc space-y-1 ps-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {/* the line finds its own direction INSIDE the item: the bullet stays on the list's side */}
                        {offersOf(level).map((offer, i) => <li key={i}><span dir="auto">{offer}</span></li>)}
                      </ul>
                      {mayTake && (
                        <button onClick={() => void paid.take(level)} disabled={paid.busy !== null || paid.confirming}
                          className="mt-3 rounded-lg btn-theme px-3 py-1.5 text-xs font-bold text-white transition-colors disabled:opacity-50">
                          {paid.busy === 'take' && paid.taking === level ? t('paid_opening') : t('paid_take')}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {/* WHO RECEIVES THE MONEY is said to everyone who sees a price, signed in or not, member or not. */}
              <p dir="auto" className="mt-3 text-[11px] leading-relaxed text-slate-500">{receiver ? say('paid_receiver', { receiver }) : t('paid_membership_rail')}</p>
              {!!receiver && !stands && (!currentUserId || !admitted) && (
                <p dir="auto" className="mt-1 text-[11px] leading-relaxed text-slate-500">{!currentUserId ? t('paid_sign_in') : t('paid_membership_door')}</p>
              )}
            </>
          )}
        </div>
      )}

      {stands && (
        <div className={CARD}>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('paid_trees_title')}</p>
          <p dir="auto" className="mt-1 text-[11px] leading-relaxed text-slate-500">{t('paid_trees_note')}</p>
          {guardingHere > 0 && <p dir="auto" className="mt-2 text-xs text-slate-600 dark:text-slate-300">{say('paid_guarding_count', { count: guardingHere })}</p>}
          {offered.length === 0 ? (
            guardingHere === 0 && <p dir="auto" className="mt-2 text-xs text-slate-500">{t('paid_trees_none')}</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              {offered.slice(0, TREES_SHOWN).map(tree => (
                <li key={tree.id} className="flex items-center justify-between gap-3 py-2">
                  <span dir="auto" className="min-w-0 truncate text-sm text-slate-700 dark:text-slate-200">{tree.name}</span>
                  <button onClick={() => onToggleGuardian(tree)} disabled={togglingId !== null}
                    className="shrink-0 rounded-lg btn-theme px-3 py-1.5 text-xs font-bold text-white transition-colors disabled:opacity-50">
                    {t('paid_guard')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {canEdit && (
        <div className={CARD}>
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">{t('paid_keeper_title')}</p>
          {!paid.nodeOffers && <p dir="auto" className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">{t('paid_keeper_node_off')}</p>}
          {/* The plan is its keepers' alone (rules; seed.rule_communities): staff read the list below, and are told so. */}
          {keepsPlan ? (
            <PaidPlanForm key={community.id} stored={community.membership} fallbackCents={{ 1: paid.nodePlan.levels[1].amountCents, 2: paid.nodePlan.levels[2].amountCents, 3: paid.nodePlan.levels[3].amountCents }}
              switchLabel={t('paid_keeper_switch')} saving={paid.busy === 'save'} onSave={paid.save} />
          ) : <p dir="auto" className="text-xs text-slate-500">{t('paid_plan_keepers_only')}</p>}

          {paid.members && (
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('paid_members_title')}</p>
              {paid.members.length === 0 ? <p className="mt-2 text-xs text-slate-500">{t('paid_members_none')}</p> : (
                <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
                  {paid.members.map(m => (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 text-xs">
                      <span dir="auto" className="min-w-0 truncate text-sm text-slate-700 dark:text-slate-200">{m.name}</span>
                      <span className="shrink-0 text-slate-500">
                        {say('paid_level', { level: m.level })} · {t(STATUS_KEY[m.status])}
                        {m.status !== 'ended' && m.periodEndMs ? ` · ${day(m.periodEndMs)}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {paid.payments && paid.payments.length > 0 && (
                <p dir="auto" className="mt-3 text-[11px] text-slate-500">
                  {say('paid_payments_sum', { count: paid.payments.length, amount: paidEurosOf(received), refunded: paidEurosOf(refunded) })}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

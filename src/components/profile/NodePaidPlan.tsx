import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { say } from '../../utils/translations';
import { charter } from '../../config/charter';
import { PAID_DEFAULT_CENTS, paidReceiverOf } from '../../domain/paidMembership';
import { useNodePaidPlan } from '../../hooks/usePaidMembership';
import { PaidPlanForm } from '../community/PaidPlanForm';

// THE NODE'S PLAN for the paid membership (domain/paidMembership, ring 2026-12-13): whether the
// node's communities may offer it at all, and the amounts and lists a community falls back to.
// Staff-written (rules config/membership; the node's seed.rule_config). Who receives is the
// charter's word, shown here and never set here.
export const NodePaidPlan: React.FC = () => {
  const { t } = useLanguage();
  const node = useNodePaidPlan();
  const receiver = paidReceiverOf(charter);
  if (!node.read) return null;
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 dark:bg-slate-900 dark:border-slate-800">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('paid_node_title')}</p>
      <p dir="auto" className="mt-1 text-[11px] leading-relaxed text-slate-500">{t('paid_node_note')}</p>
      <p dir="auto" className={`mt-2 mb-3 text-xs ${receiver ? 'text-slate-600 dark:text-slate-300' : 'text-amber-700 dark:text-amber-300'}`}>
        {receiver ? say('paid_node_receiver', { receiver }) : t('paid_node_no_receiver')}
      </p>
      <PaidPlanForm stored={{ enabled: node.plan.enabled, levels: node.plan.levels }} fallbackCents={PAID_DEFAULT_CENTS}
        switchLabel={t('paid_node_switch')} switchDisabled={!receiver} saving={node.saving} onSave={node.save} />
    </div>
  );
};

import React, { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { say } from '../../utils/translations';
import {
  PAID_LEVELS, PAID_OFFERS_MAX_CHARS, paidCentsOf, paidEurosOf, paidOwnPlanOf,
  type PaidLevel,
} from '../../domain/paidMembership';
import type { PaidDraft } from '../../hooks/usePaidMembership';

// THE PLAN'S FORM (domain/paidMembership) — one form for the node's plan and for a community's
// own: the switch, and for each of the three levels an amount in euros and a list of what it
// offers, one line each. The form shows the keeper's OWN words (paidOwnPlanOf): a field left
// empty stores nothing and falls back — to the node's amount, to the default list. What is
// stored is only what the law holds sound (the hook stores through paidPlanDraft).

interface PaidPlanFormProps {
  stored: unknown;                               // the document as kept (config/membership, or the community's `membership`)
  fallbackCents: Record<PaidLevel, number>;      // what an empty amount resolves to
  switchLabel: string;
  switchDisabled?: boolean;
  saving: boolean;
  onSave: (draft: PaidDraft) => Promise<boolean>;
}

export const PaidPlanForm: React.FC<PaidPlanFormProps> = ({ stored, fallbackCents, switchLabel, switchDisabled, saving, onSave }) => {
  const { t } = useLanguage();
  const own = paidOwnPlanOf(stored);
  const [enabled, setEnabled] = useState(own.enabled);
  const [amounts, setAmounts] = useState<Record<PaidLevel, string>>(() => ({
    1: own.levels[1].amountCents === null ? '' : paidEurosOf(own.levels[1].amountCents),
    2: own.levels[2].amountCents === null ? '' : paidEurosOf(own.levels[2].amountCents),
    3: own.levels[3].amountCents === null ? '' : paidEurosOf(own.levels[3].amountCents),
  }));
  const [offers, setOffers] = useState<Record<PaidLevel, string>>(() => ({ 1: own.levels[1].offers, 2: own.levels[2].offers, 3: own.levels[3].offers }));
  const [saved, setSaved] = useState(false);
  const badAmount = (level: PaidLevel) => amounts[level].trim() !== '' && paidCentsOf(amounts[level]) === null;
  const anyBad = PAID_LEVELS.some(badAmount);

  const save = async () => {
    if (anyBad) return;
    const levels = {} as Record<PaidLevel, { amountCents: number | null; offers: string }>;
    for (const level of PAID_LEVELS) levels[level] = { amountCents: amounts[level].trim() === '' ? null : paidCentsOf(amounts[level]), offers: offers[level] };
    setSaved(await onSave({ enabled, levels }));
  };
  const touch = () => setSaved(false);

  return (
    <div>
      <label className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
        <input type="checkbox" checked={enabled} disabled={switchDisabled} onChange={e => { setEnabled(e.target.checked); touch(); }} className="h-4 w-4 rounded border-slate-300" />
        <span dir="auto">{switchLabel}</span>
      </label>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {PAID_LEVELS.map(level => (
          <div key={level} className="rounded-xl border border-slate-100 bg-slate-50/50 p-3 dark:bg-slate-900/50 dark:border-slate-800">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500" htmlFor={`paid-amount-${level}`}>{say('paid_amount_label', { level })}</label>
            <input id={`paid-amount-${level}`} inputMode="decimal" value={amounts[level]} onChange={e => { setAmounts(a => ({ ...a, [level]: e.target.value })); touch(); }}
              placeholder={paidEurosOf(fallbackCents[level])} aria-invalid={badAmount(level)}
              className={`mt-1 w-full rounded-lg border bg-white px-3 py-1.5 text-sm dark:bg-slate-900 ${badAmount(level) ? 'border-rose-400' : 'border-slate-200 dark:border-slate-700'}`} />
            <p className={`mt-1 text-[11px] ${badAmount(level) ? 'text-rose-600' : 'text-slate-400'}`}>
              {badAmount(level) ? t('paid_amount_bad') : say('paid_amount_hint', { amount: paidEurosOf(fallbackCents[level]) })}
            </p>
            <label className="mt-3 block text-[11px] font-bold uppercase tracking-wider text-slate-500" htmlFor={`paid-offers-${level}`}>{say('paid_offers_label', { level })}</label>
            <textarea id={`paid-offers-${level}`} dir="auto" rows={4} maxLength={PAID_OFFERS_MAX_CHARS} value={offers[level]} onChange={e => { setOffers(o => ({ ...o, [level]: e.target.value })); touch(); }}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:bg-slate-900 dark:border-slate-700" />
            <p className="mt-1 text-[11px] text-slate-400">{t('paid_offers_hint')}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-slate-500">{t('paid_amount_note')}</p>
      <div className="mt-3 flex items-center gap-3">
        <button onClick={save} disabled={saving || anyBad} className="rounded-lg btn-theme px-4 py-1.5 text-xs font-bold text-white transition-colors disabled:opacity-50">{saving ? t('saving') : t('save_changes')}</button>
        {saved && <span role="status" className="text-xs text-slate-500">{t('paid_plan_saved')}</span>}
      </div>
    </div>
  );
};

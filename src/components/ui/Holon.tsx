import { useState } from 'react';
import { Icons } from './Icons';
import { Modal } from './Modal';
import { useLanguage } from '../../contexts/LanguageContext';
import { holonQuartersOf, type HolonDrive, type HolonKind } from '../../domain/holon';

// THE HOLON MARK (domain/holon, 2026-12-13) — a circle quartered in four, worn on a being's face.
// One touch opens the four quarters: what each drive is, and how it lives in this kind of being.
// A quarter no hand lives yet says so. A story about the being, never a score: no number, no
// bar, no rank stands here. (The amber dot means staff power; this mark means nothing of the kind.)

// Which quarter of the circle a drive lights in its card: the four in reading order.
const QUARTER_PATH: Record<HolonDrive, string> = {
    agency: 'M12 12V3a9 9 0 0 0-9 9z',
    communion: 'M12 12h9a9 9 0 0 0-9-9z',
    transcendence: 'M12 12H3a9 9 0 0 0 9 9z',
    dissolution: 'M12 12v9a9 9 0 0 0 9-9z',
};
const QuarterGlyph = ({ drive }: { drive: HolonDrive }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" aria-hidden="true" className="shrink-0">
        <path d={QUARTER_PATH[drive]} fill="currentColor" stroke="none" opacity={0.85} />
        <circle cx="12" cy="12" r="9" /><path d="M12 3v18M3 12h18" />
    </svg>
);

export const HolonMark = ({ kind, name, className = '' }: { kind: HolonKind; name?: string; className?: string }) => {
    const { t } = useLanguage();
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(true); }} title={t('holon_open')} aria-label={t('holon_open')}
                className={`inline-flex shrink-0 items-center justify-center rounded-full transition-colors ${className}`}>
                <Icons.Holon size={16} />
            </button>
            {open && (
                <Modal title={t('holon_title')} onClose={() => setOpen(false)} wide>
                    <div className="space-y-4 text-slate-700 dark:text-slate-200">
                        {name && <p dir="auto" className="text-lg font-light tracking-wide text-slate-900 dark:text-slate-50">{name}</p>}
                        <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">{t('holon_intro')}</p>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {holonQuartersOf(kind).map(q => (
                                <section key={q.drive} className="rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                                    <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
                                        <QuarterGlyph drive={q.drive} /> {t(q.name)}
                                    </h4>
                                    <p className="mt-2 text-xs italic leading-relaxed text-slate-500 dark:text-slate-400">{t(q.meaning)}</p>
                                    <p className={`mt-2 text-sm leading-relaxed ${q.lives ? '' : 'text-slate-400'}`}>{t(q.lives ?? 'holon_not_yet')}</p>
                                </section>
                            ))}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-400">{t('holon_lightseed')}</p>
                    </div>
                </Modal>
            )}
        </>
    );
};

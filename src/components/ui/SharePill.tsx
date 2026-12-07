import { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { beingUrl } from '../../domain/beingLink';
import { Icons } from './Icons';

// THE ONE SHARE (ring 2026-12-08) — the pill that rides beside a being's name in its hero: an
// event's, an offering's. The link is the being door (/b/<lid>) when the being carries its true
// name; an older record without one falls back to the place's own address. Where the device has a
// share sheet it opens; elsewhere the link is copied and the pill says so for a breath.
export const SharePill = ({ lid, name, title }: {
    lid?: string | null;
    /** The being's name, handed to the share sheet. */
    name?: string;
    /** The pill's hover title, in the reader's tongue (e.g. t('share_this_event')). */
    title: string;
}) => {
    const { t } = useLanguage();
    const [shared, setShared] = useState(false);
    const share = async () => {
        const url = lid ? beingUrl(lid, window.location.origin) : window.location.origin;
        try {
            if (navigator.share) await navigator.share({ title: name, url });
            else { await navigator.clipboard.writeText(url); setShared(true); setTimeout(() => setShared(false), 1500); }
        } catch { /* the share sheet was closed, or the clipboard is not allowed */ }
    };
    return (
        <button type="button" onClick={share} title={title} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-bold text-white transition-colors hover:bg-white/25 dark:bg-slate-900/15">
            <Icons.Link /> <span>{shared ? t('copied') : t('share')}</span>
        </button>
    );
};

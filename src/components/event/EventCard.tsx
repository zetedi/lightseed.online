import React, { useEffect, useState } from 'react';
import { picturesOf } from '../../domain/pictures';
import { CardCarousel } from '../ui/CardCarousel';
import { Icons } from '../ui/Icons';
import { LoveButton } from '../ui/LoveButton';
import { graphStore } from '../../services/store';
import type { Community, Pulse } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { say } from '../../utils/translations';

import { Picture } from '../ui/Picture';
import { useEventCommunity } from '../../hooks/useEventCommunity';
import { useRefreshSignal } from '../../hooks/useRefreshSignal';
import { countdownOf } from '../../domain/eventSpan';
import { whenOf } from '../../utils/eventWhen';
// ONE event card, shared by the home hero banner and the Events section (DRY). A solid card, so
// it reads the same on a coloured banner or a white page. The image carries four corners:
//   top-left  — the countdown (In / N / days; Today in one word; Now while a span runs)
//   top-right — the full view of the picture (ui/FullView, worn by the carousel)
//   bottom-left  — the EVENT'S OWN community's face (a door to it; hooks/useEventCommunity)
//   bottom-right — the loves, and the seats (participants, N/max) beneath them (ring 2026-09-16)
// Title + when/where sit beneath; an optional `actions` slot holds edit/delete on the events page.
export const EventCard = ({ event, onOpen, community, onOpenCommunity, participantCount, actions, className, isDark = false }: {
    event: Pulse;
    onOpen: () => void;
    community?: Community | null;   // a hint: the place the caller holds — worn only if the event is its own
    onOpenCommunity?: (community: Community) => void; // when set, the face becomes a door to the event's community
    participantCount?: number;      // supply to skip the card's own read; else it reads once
    actions?: React.ReactNode;      // edit/delete etc. (events page); absent on the hero
    className?: string;             // width/shrink for the context (default w-full)
    isDark?: boolean;               // the night theme (prop-driven, like Dashboard's isDark)
}) => {
    const { t } = useLanguage();
    // When the caller supplies the count, use it directly; otherwise read who goes — the people's
    // `attends` links (ring 2026-12-14) — once, and again when someone goes or leaves (the async
    // callback sets state, so no synchronous setState in the effect body).
    const attending = useRefreshSignal(['attending']);
    const [fetched, setFetched] = useState<number | null>(null);
    useEffect(() => {
        if (typeof participantCount === 'number') return;
        let alive = true;
        graphStore.linksTo(event.id, 'attends').then(l => { if (alive) setFetched(new Set(l.map(x => x.from)).size); }).catch(() => {});
        return () => { alive = false; };
    }, [event.id, participantCount, attending]);
    const count = typeof participantCount === 'number' ? participantCount : (fetched ?? 0);

    // eslint-disable-next-line react-hooks/purity -- a countdown reads "now"; frequent re-renders keep it honest
    const nowMs = Date.now();
    // Calendar days to the first day; Today on it; Now once a span that began earlier still runs;
    // nothing after the last day has ended (domain/eventSpan countdownOf).
    const countdown = countdownOf(event, nowMs);
    const max = event.eventMaxParticipants || 0;
    const face = useEventCommunity(event, community);
    const faceName = event.communityName || face?.name || t('community_label');
    const showFace = !!(event.communityId || event.domain || face);
    const openFace = onOpenCommunity && face ? () => onOpenCommunity(face) : undefined;

    return (
        <button onClick={onOpen} className={`group relative flex h-full flex-col self-stretch overflow-hidden rounded-xl border text-left shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg ${isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'} ${className ?? 'w-full'}`}>
            <div className={`relative aspect-[4/3] w-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-100 dark:bg-slate-800'}`}>
                {picturesOf(event).length
                    ? <CardCarousel images={picturesOf(event)} alt={event.title} />
                    : <div className="flex h-full w-full items-center justify-center text-slate-300"><Icons.Loc /></div>}

                {/* top-left: how soon */}
                {countdown && (
                    <span className="absolute left-1.5 top-1.5 flex flex-col items-center rounded-md bg-black/30 px-1.5 py-0.5 leading-tight text-white backdrop-blur-sm">
                        {countdown.kind === 'now' ? (
                            <span className="text-[10px] font-bold">{t('countdown_now')}</span>
                        ) : countdown.kind === 'today' ? (
                            <span className="text-[10px] font-bold">{t('today')}</span>
                        ) : (
                            <>
                                <span className="text-[8px] uppercase tracking-wide text-white/75">{t('countdown_in')}</span>
                                <span className="text-xs font-bold tabular-nums">{countdown.days}</span>
                                <span className="text-[8px] uppercase tracking-wide text-white/75">{countdown.days === 1 ? t('countdown_day') : t('countdown_days')}</span>
                            </>
                        )}
                    </span>
                )}

                {/* bottom-left: the host community's face, a door to its profile */}
                {showFace && (
                    <span
                        role={onOpenCommunity ? 'button' : undefined}
                        tabIndex={onOpenCommunity ? 0 : undefined}
                        title={say('hosted_by', { name: faceName })}
                        onClick={openFace ? (e) => { e.stopPropagation(); openFace(); } : undefined}
                        onKeyDown={openFace ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); openFace(); } } : undefined}
                        className={`absolute bottom-1.5 left-1.5 flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-emerald-600 text-[11px] font-bold text-white shadow-md ${onOpenCommunity ? 'transition-transform hover:scale-110' : ''}`}
                    >
                        {face?.logoUrl
                            ? <Picture size={480} src={face.logoUrl} className="h-full w-full object-cover" alt={faceName} referrerPolicy="no-referrer" />
                            : faceName.charAt(0).toUpperCase()}
                    </span>
                )}

                {/* bottom-right: love this event, and the gathering's seats beneath (moved down from
                    the top-right corner, which the full-view button now wears). The shared heart,
                    rendered inline (a <span role=button>) so it never nests a <button> inside the
                    card's own button; a badge bg appears once there are loves. */}
                <span className="absolute bottom-1.5 right-1.5 flex flex-col items-end gap-1">
                    <LoveButton
                        inline
                        collection="pulses"
                        id={event.id}
                        initialCount={event.loveCount || 0}
                        noun="love_this_event"
                        className="rounded-full px-1.5 py-0.5 text-white"
                        activeClassName="bg-black/30 backdrop-blur-sm"
                        // The empty heart is slate elsewhere; on a photograph that vanished, so here its
                        // outline is red whether loved or not (Zoltán, 2026-09-16).
                        iconClassName="[&>svg]:h-4 [&>svg]:w-4 [&>svg]:text-red-500 drop-shadow"
                    />
                    {(max > 0 || count > 0) && (
                        <span className="flex items-baseline gap-1 rounded-md bg-black/30 px-1.5 py-0.5 leading-tight text-white backdrop-blur-sm">
                            <span className="text-xs font-bold tabular-nums">{max ? `${count}/${max}` : count}</span>
                            <span className="text-[8px] uppercase tracking-wide text-white/75">{count === 1 && !max ? t('count_person') : t('count_people')}</span>
                        </span>
                    )}
                </span>
            </div>

            {/* EVERY CARD ENDS ON ONE LINE (ring 2026-09-11): the row stretches its cards to the
                tallest, and this block grows into whatever height that leaves — a card whose event
                said nothing simply ends in quiet space instead of being shorter than its neighbours. */}
            <div className="flex min-w-0 flex-1 items-start justify-between gap-2 p-2.5">
                {/* flex-1 so the text column (and the hairline) always fill the card width, even when
                    the title/description are short; otherwise the column shrinks to its content and
                    the separator stops short of the right edge. */}
                <div className="min-w-0 flex-1">
                    <p className={`truncate text-base font-light tracking-wide ${isDark ? 'text-slate-100' : 'text-slate-800 dark:text-slate-100'}`}>{event.title}</p>
                    <p className={`truncate text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {whenOf(event, 'date') || ''}{event.eventLocation ? ` · ${event.eventLocation}` : ''}{max ? ` · ${t('max_n').replace('{n}', String(max))}` : ''}
                    </p>
                    {/* The event's own words, small, beneath the place; a hairline parts them. */}
                    {(event.content || event.body) && (
                        <>
                            <div className={`mt-1.5 border-t ${isDark ? 'border-slate-800/60' : 'border-slate-100 dark:border-slate-800'}`} />
                            <p dir="auto" className="mt-1.5 line-clamp-2 text-[10px] leading-snug text-slate-400">{event.content || event.body}</p>
                        </>
                    )}
                </div>
                {actions && (
                    <div className="flex shrink-0 items-center gap-0.5" onClick={(e) => e.stopPropagation()}>{actions}</div>
                )}
            </div>
        </button>
    );
};

import { useState, useEffect } from 'react';
import { useSession } from '../../contexts/SessionContext';
import { showAlert, showConfirm } from '../ui/Dialog';
import { deleteCommunityEvent, mendPulseDomain, formCircleFromEvent, getCommunityById, getEventLineage, getEventOffering, type EventLineage } from '@backend';
import { formEventCircleRefusal } from '../../domain/eventCircle';
import { notify } from '../ui/Toast';
import { PlaceOfRecord } from '../ui/PlaceOfRecord';
import { showsPlaceOfRecord } from '../../domain/communityDoor';
import { announce } from '../../services/refreshBus';
import { BeingQr } from '../ui/BeingQr';
import { SharePill } from '../ui/SharePill';
import { EditPill, DeletePill, DuplicatePill } from '../ui/HeroPills';
import { mintBeingQr } from '@backend/beings';
import { Pulse, Lifetree, Community } from '../../types';
import { Icons } from '../ui/Icons';
import { WebLinksList } from '../ui/WebLinksList';
import { MahameruAvatar } from '../ui/MahameruAvatar';
import { EventWeather } from './EventWeather';
import { ProfileHero } from '../ui/ProfileHero';
import { ProfileLayout } from '../ui/ProfileLayout';
import { SectionTitle } from '../ui/SectionTitle';
import { SectionMenu, SectionItem } from '../ui/SectionMenu';
import { PulseInsightPanel } from '../pulse/PulseInsightPanel';
import { EventBedAsks } from './EventSignup';
import { AttendButton, EventAttendees } from './EventAttendance';
import { useEventAttendance } from '../../hooks/useEventAttendance';
import { offersBeds, eventStayWindow, hasNightsAhead } from '../../domain/eventStay';
import { todayStr } from '../../domain/calendar';
import { useLanguage } from '../../contexts/LanguageContext';
import { spokenLine, speak, say } from '../../utils/translations';
import { whenOf } from '../../utils/eventWhen';
import { eventSpanDays } from '../../domain/eventSpan';

import { Picture } from '../ui/Picture';
import { PictureGallery } from '../ui/PictureGallery';
import { picturesOf } from '../../domain/pictures';
import { HeroBack, DETAIL_PAGE } from '../ui/DetailPage';
// The event view, rendered through the shared profile scaffold (ProfileHero + ProfileLayout) so an
// event reads like the community / lifetree / lightseed profiles rather than a generic pulse. Events
// are pulses of type 'event'; this is the read view — editing still goes through EventModal (onEdit).
// The "Participants" section lists the people who go (ring 2026-12-14, a person goes to a gathering).
interface EventProfileProps {
    pulse: Pulse;
    activeTree?: Lifetree | null;
    onClose: () => void;
    canEdit?: boolean;
    onEdit?: () => void;
    // A copy of this event, opened for editing at once (ring 2026-09-27).
    onDuplicate?: () => void;
    // Where a formed circle opens (the community's own face).
    onOpenCommunity?: (community: Community) => void;
    // Where an occurrence of the lineage opens (the first held, a parent).
    onOpenEvent?: (event: Pulse) => void;
    // Where the offering this event is held for opens (its own face).
    onOpenOffering?: (offering: Pulse) => void;
    currentUserId?: string;
    // The community's colours: the event header links to the theme; the body stays neutral.
    theme?: { primary?: string };
    // The host's scoping — a strict-scoped host shows one place by definition, so the
    // place-of-record stamp (staff sight, staff mend) is hidden there entirely.
    hostStrictScope?: boolean | null;
}

type EventSection = 'about' | 'participants' | 'reflect';

export const EventProfile = ({ pulse, activeTree, onClose, canEdit, onEdit, onDuplicate, onOpenCommunity, onOpenEvent, onOpenOffering, currentUserId, theme, hostStrictScope }: EventProfileProps) => {
    const { t } = useLanguage();
    const { isAdmin, isSuperAdmin } = useSession();
    // Deletion mirrors the rules: the author may, and staff may. The amber dot marks the
    // latter — power by role, not authorship.
    const isAuthor = !!currentUserId && pulse.authorId === currentUserId;
    const canDelete = isAuthor || isAdmin || isSuperAdmin;
    const [isDeleting, setIsDeleting] = useState(false);
    const handleDelete = async () => {
        if (!(await showConfirm(spokenLine('event_delete_confirm', { title: pulse.title || '' }), { title: 'delete_event', confirmText: 'delete', danger: true }))) return;
        setIsDeleting(true);
        try {
            await deleteCommunityEvent(pulse.id);
            announce('events', pulse.id);
            onClose();
        } catch (e: any) {
            showAlert(e?.message || 'err_event_delete');
            setIsDeleting(false);
        }
    };
    const [section, setSection] = useState<EventSection>('about');

    // THE EVENT CIRCLE (domain/eventCircle): the hand that may edit may form; the server is the
    // one hand that forms (functions/formCircleFromEvent), this panel carries the ask and the
    // name. The event remembers its circle, so the panel becomes a door once formed.
    const [circleName, setCircleName] = useState('');
    const [forming, setForming] = useState(false);
    // This occurrence's own memory of the circle, and the LINEAGE it stands in (domain/eventLineage):
    // the circle belongs to the root; a later occurrence gathers its newcomers into it.
    const [ownCircleId, setOwnCircleId] = useState<string | null>(pulse.circleCommunityId || null);
    const [lineage, setLineage] = useState<EventLineage | null>(null);
    useEffect(() => {
        let alive = true;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- re-keys the memory when the face switches events
        setOwnCircleId(pulse.circleCommunityId || null); setLineage(null);
        getEventLineage({ id: pulse.id, descendsFromId: pulse.descendsFromId, lineageRootId: pulse.lineageRootId }).then(l => { if (alive) setLineage(l); }).catch(() => {});
        return () => { alive = false; };
    }, [pulse.id, pulse.circleCommunityId, pulse.descendsFromId, pulse.lineageRootId]);
    const rootCircleId = lineage?.root?.circleCommunityId || ownCircleId;
    // HELD FOR AN OFFERING (ring 2026-12-08, the link; domain/offeringEvent): the offering at the
    // other end of this event's held_for edge — read by the offering's own law, so one this
    // reader may not see (or one that is gone) shows nothing.
    const [heldFor, setHeldFor] = useState<Pulse | null>(null);
    useEffect(() => {
        let alive = true;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- another event's offering must not stand while this one's is read
        setHeldFor(null);
        getEventOffering({ id: pulse.id }).then(o => { if (alive) setHeldFor(o); }).catch(() => {});
        return () => { alive = false; };
    }, [pulse.id]);
    const [duplicating, setDuplicating] = useState(false);
    // WHO GOES (domain/attendance, ring 2026-12-14): read once for the page — the front's button,
    // the participants list, and the circle's gate share it.
    const attendance = useEventAttendance(pulse.id, currentUserId);
    const circleRefusal = formEventCircleRefusal({
        isEvent: pulse.type === 'event', isHand: !!canEdit, rootCircleCommunityId: rootCircleId,
        attendeeCount: attendance.attendees.length,
    });
    const handleFormCircle = async () => {
        if (forming) return;
        setForming(true);
        try {
            const res = await formCircleFromEvent(pulse.id, circleName.trim());
            setOwnCircleId(res.communityId);
            announce('communities');
            announce('events', pulse.id, { circleCommunityId: res.communityId });
            notify(res.gathered ? spokenLine('event_circle_gathered', { n: res.members, name: res.name }) : spokenLine('event_circle_formed', { name: res.name }));
        } catch (e: any) {
            showAlert(String(e?.message || 'err_action'));
        }
        setForming(false);
    };
    const handleOpenCircle = async () => {
        if (!rootCircleId) return;
        const community = await getCommunityById(rootCircleId).catch(() => null);
        if (community && onOpenCommunity) onOpenCommunity(community);
    };
    const handleDuplicate = async () => {
        if (duplicating || !onDuplicate) return;
        setDuplicating(true);
        try { await onDuplicate(); } finally { setDuplicating(false); }
    };
    const images = picturesOf(pulse);
    // A BED WITH THE SIGNUP (domain/eventStay, ring 2026-12-13): the switch, read strictly —
    // and said on the page only while a night of the gathering is still ahead to ask for.
    const bedsWithSignup = offersBeds(pulse);
    const [today] = useState(() => todayStr(Date.now()));
    const bedsAhead = bedsWithSignup && hasNightsAhead(eventStayWindow(pulse), today);
    // Whether the details grid renders the place-of-record row (the row itself lives in
    // ui/PlaceOfRecord; the container needs the same law or staff on a strict host would
    // see an empty box).
    const showPlace = showsPlaceOfRecord(isAdmin || isSuperAdmin, hostStrictScope);

    const sections: SectionItem[] = [
        { key: 'about', label: t('event_details'), icon: <Icons.Info /> },
        { key: 'participants', label: t('participants'), icon: <Icons.Users /> },
        { key: 'reflect', label: t('reflect'), icon: <Icons.Intelligence /> },
    ];

    // One moment, or a span read "beginning – end" (domain/eventSpan); a retreat also says its days.
    const whenText = whenOf(pulse);
    const spanDays = eventSpanDays(pulse);

    // The visibility chip — a level is an enum in the data and a word on the screen.
    const visibilityChip = (level?: string): string =>
        level === 'node' ? t('vis_node_chip')
            : level === 'community' ? t('vis_community_chip')
            : level === 'circle' ? t('vis_circle_chip')
            : level === 'private' ? t('vis_private_chip')
            : t('vis_public_chip');

    return (
        <div className={`${DETAIL_PAGE} pb-20`}>
            {/* The hero wears the tree view's exact clothes: same image dimming, same gradient,
                so an event and a tree read as one family of beings. */}
            <ProfileHero
                heroImageUrl={images[0]}
                imageClassName="opacity-70"
                alwaysOverlay
                overlayClassName="bg-gradient-to-b from-slate-900/45 via-slate-900/55 to-slate-900/85"
                style={theme?.primary ? { background: theme.primary } : undefined}
            >
                {/* Top bar — back + edit */}
                <div className="flex items-center justify-between mb-6">
                    <HeroBack onClick={onClose} label={t('back')} />
                    <div className="flex items-center gap-2">
                        {/* One height for the whole action row (32px): the shared Edit/Delete
                            pills and the chips. The QR lives beside the name, like the tree's. */}
                        {canEdit && onEdit && <EditPill onClick={onEdit} themeColor={theme?.primary} />}
                        {canEdit && onDuplicate && <DuplicatePill onClick={handleDuplicate} disabled={duplicating} title={t('event_duplicate')} />}
                        {canDelete && <DeletePill onClick={handleDelete} disabled={isDeleting} staffDot={!isAuthor} title={t('delete_event')} />}
                        <EventWeather location={pulse.eventLocation} dateIso={pulse.eventDate} className="rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs text-slate-100 dark:bg-slate-900/10" />
                        <span className="hidden rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold uppercase tracking-wide text-slate-200 sm:inline-flex dark:bg-slate-900/10">{t('event_chip')}</span>
                    </div>
                </div>

                {/* Avatar + name + meta on one wrapping row */}
                <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5">
                    <div className="flex h-16 w-16 md:h-24 md:w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-white shadow-xl dark:bg-slate-900">
                        {images[0] ? (
                            <Picture size={1200} src={images[0]} className="h-full w-full object-cover" alt={pulse.title} referrerPolicy="no-referrer" />
                        ) : (
                            <MahameruAvatar className="h-full w-full" />
                        )}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 justify-center sm:justify-start">
                            <h1 dir="auto" className="min-w-0 break-words text-2xl font-light tracking-wide md:text-3xl">{pulse.title}</h1>
                            {/* Share + QR ride beside the name, exactly like the tree profile. */}
                            <SharePill lid={pulse.lid} name={pulse.title} title={t('share_this_event')} />
                            <BeingQr lid={pulse.lid} name={pulse.title} savedHref={pulse.qr?.href}
                                canMint={isAuthor || isAdmin || isSuperAdmin}
                                onMint={(href) => mintBeingQr('pulses', pulse.id, href)}
                                className="h-7 w-7 bg-white/15 text-white hover:bg-white/25 dark:bg-slate-900/15" />
                            {whenText && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white/90 dark:bg-slate-900/10">
                                    {whenText}
                                </span>
                            )}
                            {pulse.eventLocation && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-xs text-slate-200 dark:bg-slate-900/10">
                                    <Icons.Map size={12} /> {pulse.eventLocation}
                                </span>
                            )}
                            {pulse.communityName && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2.5 py-0.5 text-xs text-emerald-300">
                                    <Icons.Globe size={12} /> {pulse.communityName}
                                </span>
                            )}
                            {pulse.visibility && pulse.visibility !== 'public' && (
                                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide dark:bg-slate-900/15">{visibilityChip(pulse.visibility)}</span>
                            )}
                        </div>
                        {pulse.authorName && <p className="mt-1 text-xs text-slate-300 text-center sm:text-left">{t('hosted_by').replace('{name}', pulse.authorName)}</p>}
                    </div>
                </div>
            </ProfileHero>

            <ProfileLayout
                overlapClassName="-mt-8"
                menu={<SectionMenu items={sections} active={section} onSelect={(k) => setSection(k as EventSection)} />}
            >
                {section === 'about' && (
                    <div>
                        <SectionTitle title={t('event_details')} sub={t('event_details_sub')} />
                        {/* A flyer is seen whole (ring 2026-10-18): the frame follows the picture. */}
                        <PictureGallery images={images} alt={pulse.title} className="mb-6" fit="contain" eager />
                        {/* Going is on the gathering's own face (ring 2026-12-14), not only behind a tab. */}
                        {currentUserId && <div className="mb-6"><AttendButton event={pulse} attendance={attendance} /></div>}
                        {(whenText || pulse.eventLocation || pulse.eventMaxParticipants || bedsAhead || showPlace) && (
                            <div className="mb-6 grid gap-2 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-800">
                                {whenText && <div><span className="font-bold">{t('when')}:</span> {whenText}{spanDays && spanDays > 1 ? ` · ${say('event_span_days', { n: spanDays })}` : ''}</div>}
                                {pulse.eventLocation && <div><span className="font-bold">{t('where')}:</span> {pulse.eventLocation}</div>}
                                {!!pulse.eventMaxParticipants && <div><span className="font-bold">{t('participants')}:</span> {t('up_to_n').replace('{n}', String(pulse.eventMaxParticipants))}</div>}
                                {bedsAhead && <div><span className="font-bold">{t('beds')}:</span> {t('event_beds_offered')}</div>}
                                {/* The place-of-record stamp — staff sight, staff mend; PlaceOfRecord hides
                                    itself on a strict-scoped host. `domain` is outside the hashed block
                                    fields, so moving an event home never breaks its seal. */}
                                <PlaceOfRecord
                                    beingId={pulse.id}
                                    domain={pulse.domain}
                                    hostStrictScope={hostStrictScope}
                                    onMend={async (home) => { await mendPulseDomain(pulse.id, home); announce('events', pulse.id); }}
                                />
                            </div>
                        )}
                        <p dir="auto" className="whitespace-pre-wrap font-serif text-lg leading-relaxed text-slate-600 dark:text-slate-300">
                            {pulse.content || pulse.body}
                        </p>
                        <WebLinksList links={pulse.webLinks} />
                        {/* The offering this gathering is held for: a door to its own face. */}
                        {heldFor && (
                            <div className="mt-6 flex flex-wrap items-center gap-2 text-xs">
                                <button type="button" onClick={() => onOpenOffering?.(heldFor)} disabled={!onOpenOffering}
                                    className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-amber-800 enabled:hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-200">
                                    <span className="shrink-0 [&>svg]:h-3.5 [&>svg]:w-3.5"><Icons.Sun /></span>
                                    <span dir="auto" className="truncate">{say('event_held_for', { title: heldFor.title || '' })}</span>
                                </button>
                            </div>
                        )}
                        {/* THE LINEAGE (domain/eventLineage): where this occurrence stands in its gathering's
                            tree — the first held, the hand it is from the root, the occurrences copied from it. */}
                        {lineage && (pulse.descendsFromId || lineage.childCount > 0) && (
                            <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                {typeof pulse.generation === 'number' && pulse.generation > 0 && (
                                    <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">{speak(spokenLine('event_lineage_generation', { n: pulse.generation + 1 }))}</span>
                                )}
                                {lineage.root && (
                                    <button onClick={() => onOpenEvent?.(lineage.root!)} className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300">
                                        {speak(spokenLine('event_lineage_root', { title: lineage.root.title || '' }))}
                                    </button>
                                )}
                                {lineage.childCount > 0 && (
                                    <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">{speak(spokenLine('event_lineage_children', { n: lineage.childCount }))}</span>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {section === 'participants' && (
                    <div>
                        <SectionTitle title={t('participants')} sub={t('event_participants_sub')} />
                        <EventAttendees event={pulse} attendance={attendance} />
                        {/* The reader's own bed asks for this gathering (domain/eventStay) — read only
                            where the gathering offers beds; every stay of theirs is on their profile. */}
                        {currentUserId && bedsWithSignup && <EventBedAsks event={pulse} currentUserId={currentUserId} />}
                        {rootCircleId ? (
                            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
                                <p className="text-sm text-emerald-800 dark:text-emerald-200">{t('event_circle_already')}</p>
                                <div className="flex flex-wrap gap-2">
                                    {canEdit && !ownCircleId && circleRefusal === null && (
                                        <button onClick={handleFormCircle} disabled={forming} className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-700 shadow-sm transition-colors hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300">
                                            <Icons.Users size={14} /> {forming ? '…' : t('event_circle_gather')}
                                        </button>
                                    )}
                                    <button onClick={handleOpenCircle} className="inline-flex items-center gap-1.5 rounded-full btn-theme px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors">
                                        <Icons.Users size={14} /> {t('event_circle_open')}
                                    </button>
                                </div>
                            </div>
                        ) : canEdit && attendance.loaded && (
                            <div className="mt-6 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{t('event_circle_title')}</p>
                                <p className="mt-1 text-xs text-slate-500">{t('event_circle_desc')}</p>
                                {circleRefusal === 'event_circle_no_participants' ? (
                                    <p className="mt-3 text-xs text-amber-700 dark:text-amber-300">{t('event_circle_no_participants')}</p>
                                ) : circleRefusal === null && (
                                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                                        <input dir="auto" value={circleName} onChange={e => setCircleName(e.target.value)} placeholder={pulse.title ? `${pulse.title} Circle` : t('event_circle_name_ph')} className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-slate-900 dark:border-slate-700" />
                                        <button onClick={handleFormCircle} disabled={forming} className="inline-flex items-center justify-center gap-1.5 rounded-xl btn-theme px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors disabled:opacity-50">
                                            <Icons.Users size={14} /> {forming ? '…' : t('event_circle_button')}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {section === 'reflect' && (
                    <div>
                        <SectionTitle title={t('reflect')} sub={t('reflect_event_sub')} />
                        <PulseInsightPanel pulse={pulse} activeTree={activeTree} />
                    </div>
                )}
            </ProfileLayout>
        </div>
    );
};

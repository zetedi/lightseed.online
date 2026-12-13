import { useState, useEffect } from 'react';
import { Lifetree, Pulse } from '../../types';
import { Icons } from '../ui/Icons';
import { showAlert } from '../ui/Dialog';
import { graphStore } from '../../services/store';
import { getParticipatingTrees } from '@backend';
import { useLanguage } from '../../contexts/LanguageContext';

import { Picture } from '../ui/Picture';
import { EmptyState } from '../ui/EmptyState';
import { EventSignup } from '../event/EventSignup';
import { eventStayWindow, hasNightsAhead } from '../../domain/eventStay';
import { todayStr } from '../../domain/calendar';
// The trees gathered around an event or vision, plus (for signed-in owners) a picker to enlist their
// own trees. Participation is a 'participant' link from the TREE to the entity — created/removed here
// through the same Store port the rest of the LIN uses. Shared by EventProfile and VisionProfile.
//
// A GATHERING THAT OFFERS BEDS (domain/eventStay, ring 2026-12-13) hands itself in as
// `signupWith`: while one of its nights is still ahead, enlisting a tree opens the signup modal
// (event/EventSignup), where a bed may be added for the gathering's nights, and a tree of the
// reader's that already stands there may ask for one. With no night ahead — a gathering past
// or without a day — joining is the one tap it always was.
export const TreeParticipants = ({ entityId, currentUserId, myTrees = [], maxParticipants, onCount, signupWith }: {
    entityId: string;
    currentUserId?: string;
    myTrees?: Lifetree[];
    // The gathering's room (events may bound it): joining closes when the places are taken.
    maxParticipants?: number;
    // How many trees stand here, told to the owner after each load (the event circle's gate).
    onCount?: (n: number) => void;
    // The event, when its signup offers beds (domain/eventStay offersBeds).
    signupWith?: Pulse;
}) => {
    const { t } = useLanguage();
    const [trees, setTrees] = useState<Lifetree[]>([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [nonce, setNonce] = useState(0);
    // The signup modal: the tree it is opened for, and whether that tree already stands here.
    const [signup, setSignup] = useState<{ tree: Lifetree; joined: boolean } | null>(null);
    // Captured once — the day, not a ticking clock (and render stays pure).
    const [today] = useState(() => todayStr(Date.now()));
    const bedAhead = !!signupWith && hasNightsAhead(eventStayWindow(signupWith), today);

    useEffect(() => {
        let alive = true;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- flips the loading flag synchronously before the async participants fetch below
        setLoading(true);
        getParticipatingTrees(entityId)
            .then(ts => { if (alive) { setTrees(ts); setLoading(false); onCount?.(ts.length); } })
            .catch(() => { if (alive) setLoading(false); });
        return () => { alive = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- onCount is a setter, stable by contract
    }, [entityId, nonce]);

    const participatingIds = new Set(trees.map(t => t.id));
    const addable = myTrees.filter(t => !participatingIds.has(t.id));
    const bounded = typeof maxParticipants === 'number' && maxParticipants > 0;
    const full = bounded && trees.length >= maxParticipants;

    const toggle = async (tree: Lifetree, joining: boolean) => {
        if (busyId) return;
        setBusyId(tree.id);
        try {
            if (joining) await graphStore.link(tree.id, 'participant', entityId);
            else await graphStore.unlink(tree.id, 'participant', entityId);
            setNonce(n => n + 1);
        } catch (e: any) {
            showAlert(e?.message || 'err_participation');
        }
        setBusyId(null);
    };

    const treeImg = (t: Lifetree) => t.latestGrowthUrl || t.imageUrl || '';

    return (
        <div className="space-y-6">
            {loading ? (
                <p className="text-sm text-slate-400">{t('loading_trees')}</p>
            ) : trees.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {trees.map(tree => (
                        <div key={tree.id} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 shadow-sm dark:bg-slate-900 dark:border-slate-800">
                            {treeImg(tree) ? (
                                <Picture size={480} src={treeImg(tree)} className="h-10 w-10 shrink-0 rounded-full object-cover" alt="" referrerPolicy="no-referrer" />
                            ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-950/40"><Icons.Tree /></div>
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">{tree.name}</p>
                                {tree.shortTitle && <p className="truncate text-xs text-slate-400">{tree.shortTitle}</p>}
                            </div>
                            {currentUserId && tree.anchorUid === currentUserId && bedAhead && (
                                <button
                                    onClick={() => setSignup({ tree, joined: true })}
                                    className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300"
                                >
                                    {t('event_signup_add_bed')}
                                </button>
                            )}
                            {currentUserId && tree.anchorUid === currentUserId && (
                                <button
                                    onClick={() => toggle(tree, false)}
                                    disabled={busyId === tree.id}
                                    className="shrink-0 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:border-slate-700"
                                >
                                    {busyId === tree.id ? '…' : t('remove')}
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <EmptyState>{t('no_trees_joined')}</EmptyState>
            )}

            {bounded && (
                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    {t('places_taken').replace('{n}', String(Math.min(trees.length, maxParticipants))).replace('{max}', String(maxParticipants))}
                </p>
            )}

            {currentUserId && addable.length > 0 && full && (
                <p className="rounded-xl border border-dashed border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-700 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                    {t('gathering_full')}
                </p>
            )}

            {currentUserId && addable.length > 0 && !full && (
                <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">{t('add_your_tree')}</p>
                    <div className="flex flex-wrap gap-2">
                        {addable.map(tree => (
                            <button
                                key={tree.id}
                                onClick={() => (bedAhead ? setSignup({ tree, joined: false }) : toggle(tree, true))}
                                disabled={busyId === tree.id}
                                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                            >
                                <Icons.Tree /> {busyId === tree.id ? '…' : tree.name}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {signup && signupWith && (
                <EventSignup event={signupWith} tree={signup.tree} joined={signup.joined}
                    onClose={() => setSignup(null)} onDone={() => setNonce(n => n + 1)} />
            )}
        </div>
    );
};

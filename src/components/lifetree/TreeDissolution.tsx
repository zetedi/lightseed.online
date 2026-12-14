import React, { useEffect, useMemo, useState } from 'react';
import type { Lifetree } from '../../types';
import { Icons } from '../ui/Icons';
import { SectionCard } from '../ui/SectionCard';
import { Modal, ModalActions, modalButton } from '../ui/Modal';
import { showAlert, showConfirm } from '../ui/Dialog';
import { notify } from '../ui/Toast';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSession } from '../../contexts/SessionContext';
import { spokenLine, type TranslationKey } from '../../utils/translations';
import {
    DISSOLVE_REASONS, type DissolveReason, isDissolveReason, dissolvedAtMsOf, readDissolvingIntent,
    dissolveIntoRefusal, dissolveOpenRefusal, dissolutionLeavesTreeless,
} from '../../domain/dissolution';
import { dissolutionFaceOf, knockFaceOf, treesToDissolveInto, dissolveFactsOf } from '../../domain/views/dissolution';
import { isLivingLifetree } from '../../domain/guardianship';
import {
    dissolutionActs, freshDissolutionPatch, useKeeperNames, useDissolutionAsks,
    type DissolutionReading, type DissolutionEnd,
} from '../../hooks/useDissolution';

// THE FACES OF A DISSOLUTION (domain/dissolution, 2026-12-13). Three things a tree's page shows,
// and one dialog:
//   · on a tree whose keepers have opened it: who has said yes, who is waited for, when the seal
//     opens — and, for the hands the law allows, the yes, the stop and the seal;
//   · on a dissolved tree: when, why, and into what; its story stays;
//   · on a receiving tree: the trees asking to dissolve into it (its keepers answer) and the trees
//     it carries; a keeper of another tree dissolves theirs into this one from the tree's menu;
//   · THE DIALOG, where a keeper names where and why. When the tree is the keeper's only living
//     tree a second modal says, before the yes, that their standing ends with it.
// Every act is the server's; this face only asks, and shows a refusal in the reader's tongue.

const REASON_KEY: Record<DissolveReason, TranslationKey> = {
    died: 'dissolved_as_died', completed: 'dissolved_as_completed', given: 'dissolved_as_given',
};
const REASON_CHOICE: Record<DissolveReason, TranslationKey> = {
    died: 'dissolve_reason_died', completed: 'dissolve_reason_completed', given: 'dissolve_reason_given',
};
const reasonKeyOf = (reason: unknown): TranslationKey | null => (isDissolveReason(reason) ? REASON_KEY[reason] : null);
const when = (ms: number): string => new Date(ms).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' });
const messageOf = (e: unknown): string => (e instanceof Error && e.message) || 'err_action';

const quiet = 'rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800';
const solid = 'rounded-full btn-theme px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50';
const grave = 'rounded-full bg-slate-800 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-200 dark:text-slate-900';

// The trees this reader keeps (anchors, or holds a keeper link to), living ones first read.
const useKeptTrees = (): Lifetree[] => {
    const { lightseed, myTrees, guardedTrees, tendedTrees } = useSession();
    const uid = lightseed?.uid;
    return useMemo(() => {
        const byId = new Map<string, Lifetree>();
        for (const tr of myTrees) byId.set(tr.id, tr);
        for (const tr of guardedTrees) if (uid && tr.anchorUid === uid) byId.set(tr.id, tr);
        for (const x of tendedTrees) if (x.role === 'keeper') byId.set(x.tree.id, x.tree);
        return [...byId.values()];
    }, [uid, myTrees, guardedTrees, tendedTrees]);
};

// Is this the reader's only living lifetree? (domain/dissolution dissolutionLeavesTreeless, over
// the trees the session says they anchor.)
const useLeavesTreeless = (treeId: string): boolean => {
    const { myTrees } = useSession();
    return useMemo(() => dissolutionLeavesTreeless(
        myTrees.filter(tr => isLivingLifetree({ treeType: tr.treeType, isNature: tr.isNature, dissolvedAtMs: dissolvedAtMsOf(tr.dissolvedAt) })).map(tr => tr.id),
        treeId,
    ), [myTrees, treeId]);
};

// THE YESES ASKED OF THE READER — on their own profile, above their trees: each row opens the
// tree where the yes is given (a tree they keep that is dissolving, or a tree of theirs another
// asks to dissolve into). Nothing when nothing is asked.
export const DissolutionAsks = ({ onViewTree }: { onViewTree: (tree: Lifetree) => void }) => {
    const { t } = useLanguage();
    const { lightseed } = useSession();
    const kept = useKeptTrees();
    const { consents, knocks } = useDissolutionAsks(lightseed?.uid, kept);
    if (consents.length === 0 && knocks.length === 0) return null;
    const row = 'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-white/70 dark:hover:bg-slate-900/60';
    return (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <p className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800 [&>svg]:h-4 [&>svg]:w-4 dark:text-slate-100"><Icons.Wind /> {t('dissolve_asks_title')}</p>
            {consents.map(tr => (
                <button key={`c:${tr.id}`} type="button" className={row} onClick={() => onViewTree(tr)}>
                    <span dir="auto" className="min-w-0 truncate text-slate-700 dark:text-slate-200">{t('dissolve_ask_consent').replace('{tree}', tr.name)}</span>
                    <Icons.ChevronRight />
                </button>
            ))}
            {knocks.map(k => (
                <button key={`k:${k.from.id}:${k.into.id}`} type="button" className={row} onClick={() => onViewTree(k.into)}>
                    <span dir="auto" className="min-w-0 truncate text-slate-700 dark:text-slate-200">
                        {t('dissolve_ask_accept').replace('{from}', k.from.tree ? k.from.tree.name : t('dissolve_hidden_tree')).replace('{tree}', k.into.name)}
                    </span>
                    <Icons.ChevronRight />
                </button>
            ))}
        </div>
    );
};

// THE ONLY-TREE MODAL — the keeper reads what ends, says so, and only then may say yes.
const OnlyTreeModal = ({ treeName, busy, onBack, onYes }: { treeName: string; busy: boolean; onBack: () => void; onYes: () => void }) => {
    const { t } = useLanguage();
    const [understood, setUnderstood] = useState(false);
    return (
        <Modal title={t('dissolve_only_tree_title')} onClose={onBack}
            footer={
                <ModalActions>
                    <button type="button" className={modalButton('secondary')} onClick={onBack}>{t('back')}</button>
                    <button type="button" className={modalButton('primary', { hue: 'slate' })} disabled={!understood || busy} onClick={onYes}>{t('dissolve_only_tree_confirm')}</button>
                </ModalActions>
            }>
            <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40">
                    <span className="mt-0.5 text-amber-500"><Icons.Tree /></span>
                    <p dir="auto" className="text-sm leading-relaxed text-amber-900 dark:text-amber-100">{t('dissolve_only_tree_body').replace('{tree}', treeName)}</p>
                </div>
                <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
                    <input type="checkbox" checked={understood} onChange={e => setUnderstood(e.target.checked)} className="mt-1 h-4 w-4 shrink-0" />
                    <span>{t('dissolve_only_tree_ack')}</span>
                </label>
            </div>
        </Modal>
    );
};

// THE DIALOG — where and why. `fixedInto` is set when the dialog is opened from the receiving
// tree's page: the keeper came there to see the tree first, so the where is already said.
export const DissolveDialog = ({ tree, fixedInto, onClose, onOpened }: {
    tree: Lifetree;
    fixedInto?: Lifetree;
    onClose: () => void;
    onOpened: () => void;
}) => {
    const { t } = useLanguage();
    const { lightseed } = useSession();
    const kept = useKeptTrees();
    const treeless = useLeavesTreeless(tree.id);
    const facts = dissolveFactsOf(tree);
    // The trees this keeper also keeps, each with the law's reason when it cannot receive this one.
    const candidates = useMemo(() => kept.filter(tr => tr.id !== tree.id).map(tr => ({
        tree: tr, refusal: dissolveIntoRefusal(dissolveFactsOf(tree), dissolveFactsOf(tr)),
        // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on what the law reads of the tree
    })), [kept, tree.id, tree.treeType, tree.visibility, tree.dissolvedAt]);
    const [reason, setReason] = useState<DissolveReason | null>(null);
    const [toTree, setToTree] = useState<boolean>(!!fixedInto);
    const [intoId, setIntoId] = useState<string | null>(fixedInto?.id ?? null);
    const [busy, setBusy] = useState(false);
    const [askOnlyTree, setAskOnlyTree] = useState(false);

    const into = fixedInto ?? candidates.find(c => c.tree.id === intoId)?.tree ?? null;
    // The law's own answer to what is chosen so far (the server asks it again).
    const refusal = dissolveOpenRefusal({
        uid: lightseed?.uid || '', keeps: true, tree: facts, standing: false, reason,
        into: toTree && into ? dissolveFactsOf(into) : null,
    });
    const incomplete = !reason || (toTree && !into);

    const open = async () => {
        if (busy || incomplete || refusal || !reason) return;
        setBusy(true);
        try {
            await dissolutionActs.open(tree.id, toTree && into ? into.id : null, reason);
            notify('dissolve_opened');
            onOpened();
            onClose();
        } catch (e) { showAlert(messageOf(e)); setAskOnlyTree(false); }
        setBusy(false);
    };
    const press = () => { if (treeless) setAskOnlyTree(true); else open(); };

    if (askOnlyTree) return <OnlyTreeModal treeName={tree.name} busy={busy} onBack={() => setAskOnlyTree(false)} onYes={open} />;

    const choice = (picked: boolean) => `flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm transition-colors ${picked
        ? 'border-slate-800 bg-slate-50 dark:border-slate-200 dark:bg-slate-800'
        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'}`;
    const dot = (picked: boolean) => <span className={`mt-1 h-3 w-3 shrink-0 rounded-full border ${picked ? 'border-slate-800 bg-slate-800 dark:border-slate-100 dark:bg-slate-100' : 'border-slate-300 dark:border-slate-600'}`} />;

    return (
        <Modal title={t('dissolve_title')} onClose={onClose} wide
            footer={
                <div className="space-y-2">
                    {!incomplete && refusal && <p className="text-sm font-medium text-red-600 dark:text-red-400">{t(refusal)}</p>}
                    <ModalActions>
                        <button type="button" className={modalButton('secondary')} onClick={onClose}>{t('cancel')}</button>
                        <button type="button" className={modalButton('primary', { hue: 'slate' })} disabled={busy || incomplete || !!refusal} onClick={press}>{t('dissolve_open_action')}</button>
                    </ModalActions>
                </div>
            }>
            <div className="space-y-5 text-slate-700 dark:text-slate-200">
                <div>
                    <p dir="auto" className="text-lg font-light tracking-wide text-slate-900 dark:text-slate-50">{tree.name}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{t('dissolve_intro')}</p>
                </div>

                <fieldset className="space-y-2">
                    <legend className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">{t('dissolve_why')}</legend>
                    {DISSOLVE_REASONS.map(r => (
                        <button key={r} type="button" role="radio" aria-checked={reason === r} className={choice(reason === r)}
                            onClick={() => { setReason(r); if (r === 'given') setToTree(true); }}>
                            {dot(reason === r)}<span>{t(REASON_CHOICE[r])}</span>
                        </button>
                    ))}
                </fieldset>

                <fieldset className="space-y-2">
                    <legend className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">{t('dissolve_where')}</legend>
                    {!fixedInto && (
                        <button type="button" role="radio" aria-checked={!toTree} disabled={reason === 'given'} className={`${choice(!toTree)} disabled:opacity-50`}
                            title={reason === 'given' ? t('dissolve_given_needs_heir') : undefined}
                            onClick={() => setToTree(false)}>
                            {dot(!toTree)}
                            <span><span className="font-bold">{t('dissolve_to_wind')}</span><span className="block text-xs text-slate-500 dark:text-slate-400">{t('dissolve_to_wind_sub')}</span></span>
                        </button>
                    )}
                    <button type="button" role="radio" aria-checked={toTree} className={choice(toTree)} onClick={() => setToTree(true)}>
                        {dot(toTree)}
                        <span>
                            <span className="font-bold">{fixedInto ? t('dissolving_into_tree').replace('{name}', fixedInto.name) : t('dissolve_to_tree')}</span>
                            <span className="block text-xs text-slate-500 dark:text-slate-400">{t('dissolve_to_tree_sub')}</span>
                        </span>
                    </button>
                    {toTree && !fixedInto && (
                        <div className="space-y-1 rounded-xl border border-dashed border-slate-200 p-3 dark:border-slate-700">
                            {candidates.length === 0 && <p className="text-sm text-slate-400">{t('dissolve_no_candidates')}</p>}
                            {candidates.map(c => (
                                <button key={c.tree.id} type="button" role="radio" aria-checked={intoId === c.tree.id} disabled={!!c.refusal} title={c.refusal ? t(c.refusal) : undefined}
                                    className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors disabled:opacity-60 ${intoId === c.tree.id ? 'bg-slate-100 dark:bg-slate-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                                    onClick={() => setIntoId(c.tree.id)}>
                                    <span dir="auto" className="block truncate font-medium">{c.tree.name}</span>
                                    {c.refusal && <span className="block text-xs leading-relaxed text-slate-400">{t(c.refusal)}</span>}
                                </button>
                            ))}
                            <p className="pt-1 text-xs leading-relaxed text-slate-400">{t('dissolve_other_tree_hint')}</p>
                        </div>
                    )}
                </fieldset>

                <div className="rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed dark:bg-slate-800/60">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">{t('dissolve_steps_title')}</p>
                    <ol className="list-decimal space-y-1 ps-5">
                        <li>{t('dissolve_step_keepers')}</li>
                        {toTree && <li>{t('dissolve_step_heir')}</li>}
                        <li>{t('dissolve_step_window')}</li>
                    </ol>
                    <p className="mt-3">{t('dissolve_step_stop')}</p>
                    <p className="mt-3 text-slate-500 dark:text-slate-400">{t('dissolve_not_crossing')}</p>
                </div>

            </div>
        </Modal>
    );
};

// THE DOOR FROM THE RECEIVING TREE'S PAGE — "dissolve a tree of mine into this one". A keeper of
// another tree stands on the tree they wish to dissolve into, picks which of theirs, and the
// ordinary dialog opens with the receiver fixed. The list is domain/views treesToDissolveInto
// over the trees the session says this reader keeps; empty when signed out.
export const useTreesToDissolveInto = (into: Lifetree): { tree: Lifetree; refusal: TranslationKey | null }[] => {
    const { lightseed } = useSession();
    const kept = useKeptTrees();
    const uid = lightseed?.uid;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on what the law reads of the receiving tree
    return useMemo(() => (uid ? treesToDissolveInto(kept, into) : []), [uid, kept, into.id, into.treeType, into.visibility, into.dissolvedAt]);
};
export const DissolveMineDialog = ({ into, onClose, onOpened }: { into: Lifetree; onClose: () => void; onOpened: () => void }) => {
    const { t } = useLanguage();
    const { refreshTrees } = useSession();
    const mine = useTreesToDissolveInto(into);
    const [picked, setPicked] = useState<Lifetree | null>(null);
    if (picked) return <DissolveDialog tree={picked} fixedInto={into} onClose={onClose} onOpened={() => { onOpened(); refreshTrees(); }} />;
    return (
        <Modal title={t('dissolve_mine_here')} onClose={onClose}
            footer={
                <ModalActions>
                    <button type="button" className={modalButton('secondary')} onClick={onClose}>{t('cancel')}</button>
                </ModalActions>
            }>
            <div className="space-y-3">
                <p dir="auto" className="text-lg font-light tracking-wide text-slate-900 dark:text-slate-50">{into.name}</p>
                <div className="space-y-1">
                    {mine.map(m => (
                        <button key={m.tree.id} type="button" disabled={!!m.refusal}
                            className="block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-slate-50 disabled:opacity-60 dark:hover:bg-slate-800"
                            onClick={() => setPicked(m.tree)}>
                            <span dir="auto" className="block truncate font-medium text-slate-700 dark:text-slate-200">{m.tree.name}</span>
                            {m.refusal && <span className="block text-xs leading-relaxed text-slate-400">{t(m.refusal)}</span>}
                        </button>
                    ))}
                </div>
            </div>
        </Modal>
    );
};

// One row naming a tree at the other end: its name opens it; a tree this reader may not see is
// said so and opens nothing.
const TreeRow = ({ end, note, onViewTree, children }: { end: DissolutionEnd; note?: string; onViewTree?: (tree: Lifetree) => void; children?: React.ReactNode }) => {
    const { t } = useLanguage();
    return (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800"><Icons.Tree /></span>
            <button type="button" disabled={!end.tree || !onViewTree} onClick={() => end.tree && onViewTree?.(end.tree)} className="min-w-0 flex-1 text-left">
                <p dir="auto" className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">{end.tree ? end.tree.name : t('dissolve_hidden_tree')}</p>
                {note && <p className="truncate text-xs text-slate-400">{note}</p>}
            </button>
            {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
        </div>
    );
};

export const TreeDissolution = ({ tree, reading, reload, keeperUids, onViewTree, onChanged }: {
    tree: Lifetree;
    reading: DissolutionReading | null;
    reload: () => void;
    // This tree's keepers as the page has read them (its anchor and its keeper links); null until read.
    keeperUids: readonly string[] | null;
    onViewTree?: (tree: Lifetree) => void;
    // What the tree's record holds after an act on THIS tree, for the page and the lists to follow.
    onChanged: (patch: Partial<Lifetree>) => void;
}) => {
    const { t } = useLanguage();
    const { lightseed, refreshTrees } = useSession();
    const uid = lightseed?.uid || null;
    const treeless = useLeavesTreeless(tree.id);
    const [busy, setBusy] = useState<string | null>(null);
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const tick = setInterval(() => setNow(Date.now()), 30_000);
        return () => clearInterval(tick);
    }, []);
    const [askOnlyTree, setAskOnlyTree] = useState(false);

    const live = reading?.tree ?? tree;
    const intent = reading ? reading.intent : readDissolvingIntent(tree.dissolving);
    const dissolvedAtMs = dissolvedAtMsOf(live.dissolvedAt);
    const keepers = keeperUids ?? [];
    const keepsThis = !!uid && keepers.includes(uid);
    const names = useKeeperNames(intent ? keepers : []);

    // An act on THIS tree: ask, tell, then let the page follow what the record now holds.
    const act = async (key: string, work: () => Promise<unknown>, done: TranslationKey, onThisTree: boolean) => {
        if (busy) return;
        setBusy(key);
        try {
            await work();
            notify(done);
            if (onThisTree) {
                onChanged(await freshDissolutionPatch(tree.id));
                // The session's own lists follow (a sealed tree leaves the worn ones at once).
                refreshTrees().catch(() => {});
            }
            reload();
        } catch (e) { showAlert(messageOf(e)); }
        setBusy(null);
        setAskOnlyTree(false);
    };

    // The open card waits for both readings (the tree's ends and its keepers): a face must not
    // say "a tree you cannot see" of one it has simply not read yet.
    const face = reading && keeperUids && intent && dissolvedAtMs === null ? dissolutionFaceOf({
        uid, nowMs: now, tree: dissolveFactsOf(live), intent, keeperUids: keepers,
        into: reading?.into ? dissolveFactsOf(reading.into) : null, intoKeeperUids: reading?.intoKeeperUids ?? [],
    }) : null;
    const consent = () => act('consent', () => dissolutionActs.consent(tree.id), 'dissolve_consented', true);

    const knocks = reading?.knocks ?? [];
    const carried = reading?.carried ?? [];

    if (askOnlyTree) return <OnlyTreeModal treeName={tree.name} busy={!!busy} onBack={() => setAskOnlyTree(false)} onYes={consent} />;

    const receiving = knocks.length > 0 || carried.length > 0;
    if (dissolvedAtMs === null && !face && !receiving) return null;

    return (
        <div className="space-y-4">
            {/* A DISSOLVED TREE — when, why, into what. */}
            {dissolvedAtMs !== null && (
                <SectionCard title={t('dissolved_chip')} icon={<Icons.Wind />} bodyClassName="space-y-3">
                    <p dir="auto" className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        {(!reading ? t('dissolved_banner_plain')
                            : reading.carrier ? t('dissolved_banner_tree').replace('{name}', reading.carrier.tree ? reading.carrier.tree.name : t('dissolve_hidden_tree'))
                            : t('dissolved_banner_wind')).replace('{date}', when(dissolvedAtMs))}
                        {reasonKeyOf(live.dissolvedAs) && <> {t(reasonKeyOf(live.dissolvedAs)!)}</>}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-400">{t('dissolved_closed_note')}</p>
                    {reading?.carrier && <TreeRow end={reading.carrier} note={t('dissolved_carried_by')} onViewTree={onViewTree} />}
                </SectionCard>
            )}

            {/* AN OPEN DISSOLUTION — the yeses, the wait, the seal. */}
            {intent && face && (
                <SectionCard title={t('dissolving_title')} icon={<Icons.Wind />} bodyClassName="space-y-4">
                    <div>
                        <p dir="auto" className="text-sm font-bold text-slate-800 dark:text-slate-100">{face.toTheWind ? t('dissolving_into_wind')
                            : t('dissolving_into_tree').replace('{name}', reading?.into ? reading.into.name : t('dissolve_hidden_tree'))}</p>
                        {isDissolveReason(intent.reason) && <p className="text-xs text-slate-500 dark:text-slate-400">{t(REASON_CHOICE[intent.reason])}</p>}
                    </div>

                    <div>
                        <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">{t('dissolving_keepers')}</p>
                        <ul className="space-y-1 text-sm">
                            {face.said.map(k => (
                                <li key={k.uid} className="flex items-center justify-between gap-3">
                                    <span dir="auto" className="truncate text-slate-700 dark:text-slate-200">{names[k.uid] || t('dissolving_a_keeper')}</span>
                                    <span className="shrink-0 text-xs text-emerald-600 dark:text-emerald-300">{t('dissolving_said_yes')} · {when(k.atMs)}</span>
                                </li>
                            ))}
                            {face.waiting.map(k => (
                                <li key={k} className="flex items-center justify-between gap-3">
                                    <span dir="auto" className="truncate text-slate-700 dark:text-slate-200">{names[k] || t('dissolving_a_keeper')}</span>
                                    <span className="shrink-0 text-xs text-slate-400">{t('dissolving_waiting')}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {!face.toTheWind && (
                        <div>
                            <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">{t('dissolving_heir')}</p>
                            {reading?.into
                                ? <TreeRow end={{ id: reading.into.id, tree: reading.into, intent: null }} note={t(face.heirSaidYes ? 'dissolving_heir_yes' : 'dissolving_heir_waiting')} onViewTree={onViewTree} />
                                : <p className="text-sm text-slate-400">{t('dissolve_hidden_tree')}</p>}
                        </div>
                    )}

                    <p className="text-sm text-slate-600 dark:text-slate-300">
                        {face.readyAtMs === null ? t('dissolving_seal_needs')
                            : now >= face.readyAtMs ? t('dissolving_seal_ready')
                            : t('dissolving_seal_at').replace('{when}', when(face.readyAtMs))}
                    </p>

                    {(face.mayConsent || face.mayAccept || face.maySeal || face.mayWithdraw) && (
                        <div className="flex flex-wrap gap-2">
                            {face.mayConsent && (
                                <button type="button" disabled={!!busy} className={solid} onClick={() => { if (treeless) setAskOnlyTree(true); else consent(); }}>{t('dissolve_consent')}</button>
                            )}
                            {face.mayAccept && (
                                <button type="button" disabled={!!busy} className={solid} onClick={() => act('accept', () => dissolutionActs.accept(tree.id), 'dissolve_accepted', true)}>{t('dissolve_accept')}</button>
                            )}
                            {face.maySeal && (
                                <button type="button" disabled={!!busy} className={grave}
                                    onClick={async () => {
                                        if (await showConfirm(spokenLine('dissolve_seal_confirm', { tree: tree.name || '—' }), { title: 'dissolve_seal', confirmText: 'dissolve_seal', danger: true })) act('seal', () => dissolutionActs.seal(tree.id), 'dissolve_sealed', true);
                                    }}>{t('dissolve_seal')}</button>
                            )}
                            {face.mayWithdraw && (
                                <button type="button" disabled={!!busy} className={quiet}
                                    onClick={async () => {
                                        if (await showConfirm('dissolve_stop_confirm', { title: 'dissolve_stop', confirmText: 'dissolve_stop' })) act('withdraw', () => dissolutionActs.withdraw(tree.id), 'dissolve_stopped', true);
                                    }}>{t('dissolve_stop')}</button>
                            )}
                        </div>
                    )}
                    {keepsThis && !face.maySeal && face.readyAtMs !== null && now >= face.readyAtMs && face.sealWaitsFor && (
                        <p className="text-xs text-slate-400">{t(face.sealWaitsFor)}</p>
                    )}
                </SectionCard>
            )}

            {/* A RECEIVING TREE — who asks to dissolve into it, and what it carries. */}
            {receiving && (
                <SectionCard title={t('dissolve_receiving_title')} icon={<Icons.Wind />} bodyClassName="space-y-3">
                    {knocks.length > 0 && <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">{t('dissolve_knocks_title')}</p>}
                    {knocks.map(k => {
                        // The law's judgment of this knock for this reader — only once this tree's
                        // keepers are read: an unread circle says neither "waiting" nor "yes".
                        const kf = k.tree && keeperUids ? knockFaceOf({ uid, nowMs: now, tree: dissolveFactsOf(k.tree), intent: k.intent, into: dissolveFactsOf(live), intoKeeperUids: keepers }) : null;
                        const why = isDissolveReason(k.intent?.reason) ? t(REASON_CHOICE[k.intent.reason]) : '';
                        const heard = kf ? t(kf.heirSaidYes ? 'dissolving_heir_yes' : 'dissolving_heir_waiting') : '';
                        return (
                            <TreeRow key={k.id} end={k} onViewTree={onViewTree} note={[why, heard].filter(Boolean).join(' · ') || undefined}>
                                {kf?.mayAccept && (
                                    <button type="button" disabled={!!busy} className={solid} onClick={() => act(`a:${k.id}`, () => dissolutionActs.accept(k.id), 'dissolve_accepted', false)}>{t('dissolve_accept')}</button>
                                )}
                                {kf?.mayDecline && (
                                    <button type="button" disabled={!!busy} className={quiet}
                                        onClick={async () => {
                                            if (await showConfirm('dissolve_stop_confirm', { title: 'dissolve_decline', confirmText: 'dissolve_decline' })) act(`d:${k.id}`, () => dissolutionActs.withdraw(k.id), 'dissolve_stopped', false);
                                        }}>{t('dissolve_decline')}</button>
                                )}
                            </TreeRow>
                        );
                    })}

                    {carried.length > 0 && (
                        <>
                            <p className="pt-1 text-[11px] font-bold uppercase tracking-widest text-slate-400">{t('dissolve_carried_title')}</p>
                            <p className="text-xs leading-relaxed text-slate-400">{t('dissolve_carried_sub')}</p>
                            {carried.map(c => <TreeRow key={c.id} end={c} onViewTree={onViewTree}
                                note={c.tree && dissolvedAtMsOf(c.tree.dissolvedAt) !== null ? when(dissolvedAtMsOf(c.tree.dissolvedAt)!) : undefined} />)}
                        </>
                    )}

                </SectionCard>
            )}
        </div>
    );
};

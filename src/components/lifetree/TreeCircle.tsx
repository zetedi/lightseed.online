import React, { useState, useEffect, useMemo } from 'react';
import { notify } from '../ui/Toast';
import { showAlert, showConfirm } from '../ui/Dialog';
import { useLanguage } from '../../contexts/LanguageContext';
import { Icons } from '../ui/Icons';
import { graphStore } from '../../services/store';
import { canCareForTree } from '../../domain/policy';
import { SectionCard } from '../ui/SectionCard';
import { fetchAllLifetrees, getPersonName, createTreeInvite, getSentTreeInvites, revokeTreeInvite, resignTreeKeeper, getPendingTreeInvites, acceptTreeInvite, declineTreeInvite } from '@backend';
import { mintOpenTreeInvite } from '@backend/trees';
import { treeInviteUrl } from '../../domain/treeInvite';
import { LinkQr } from '../ui/LinkQr';
import { invitableRolesFor, isSecretTree } from '../../domain/secretTree';
import { treeCircle } from '../../domain/views/circle';
import { roleLabelKey, roleDescKey, type TreeRelationRole, type InvitableRole, type TreeKeepingInvite } from '../../domain/treeCircle';
// `translations.en` feeds only the STORED invite message (data on the invite doc — the
// invitee's language is unknown at mint time, so the record keeps the canonical English);
// everything the VIEWER reads goes through t().
import { translations, spokenLine, speak } from '../../utils/translations';
import { WitnessWaterings } from './WitnessWaterings';
import type { Lifetree, Pulse } from '../../types';
import { dissolvedAtMsOf } from '../../domain/dissolution';
import { treeTakesOpenGuard } from '../../domain/guardianship';

import { Picture } from '../ui/Picture';
import { EmptyState } from '../ui/EmptyState';
import { Caption } from '../ui/Field';
// THE CIRCLE — the whole circle of care around a Lifetree, one view (the two old tabs merged). It
// is a prism over the tree's incoming links (domain/views/circle), which already groups owner +
// keeper + guardian + steward + observer. Two layers of belonging live here, kept legible, never
// collapsed: CARING (owner / co-guardian / steward — power to shape and schedule) and WITNESSING
// (guardian — a no-privilege, self-serve follow; the seat of the collective veto). Guardianship is
// the open door anyone may enter; caring is the deeper, invited commitment. Each being is shown AS
// their tree (identity is the tree): the freshest of their public trees lends its face.
type TreeCircleView = ReturnType<typeof treeCircle>;

interface TreeCircleProps {
    tree: Pick<Lifetree, 'id' | 'name' | 'anchorUid'> & Partial<Pick<Lifetree, 'visibility' | 'treeType' | 'dissolvedAt'>>;
    currentUserId?: string;
    currentUserName?: string | null;
    circle: TreeCircleView;
    // The tree's growth blocks (newest first), loaded by the shell and shared with the Digital
    // Tree and Care: the waterings awaiting a witness are read from them.
    growthBlocks: Pulse[];
    // Carer (owner / keeper / steward / staff): may report danger and invite guardians.
    canEdit: boolean;
    // Owner / staff: may also invite the deeper CARING roles (co-guardian / steward).
    canInviteRoles: boolean;
    // The viewer stands in the circle (keeper / keeper / steward / guardian) and may witness.
    canWitness: boolean;
    status: 'HEALTHY' | 'DANGER';
    busy: boolean;
    onToggleDanger: () => void;
    // Re-reads the circle in the shell so this view stays in step after a guardian join/leave.
    onGuardianChange: () => void;
    // Reload the shell's chain after a witness landed on a watering.
    onChainRefresh: () => void;
}

interface Face { name?: string; imageUrl?: string }

// A being shown as their tree: the freshest of their public trees with a growth image. `default`
// is private (users doc), so this public freshest tree is the honest public stand-in.
const faceFromForest = (uid: string, forest: Lifetree[]): Face => {
    const mine = forest
        .filter(t => t.anchorUid === uid && t.treeType !== 'BED' && t.treeType !== 'SECRET')
        .sort((a, b) => ((b.updatedAt as any)?.toMillis?.() || (b.createdAt as any)?.toMillis?.() || 0)
            - ((a.updatedAt as any)?.toMillis?.() || (a.createdAt as any)?.toMillis?.() || 0));
    const withImage = mine.find(t => t.latestGrowthUrl || t.imageUrl) || mine[0];
    return { name: withImage?.name, imageUrl: withImage?.latestGrowthUrl || withImage?.imageUrl };
};

const Avatar: React.FC<{ imageUrl?: string; seed: string; ring?: string }> = ({ imageUrl, seed, ring = 'ring-slate-100' }) => (
    imageUrl
        ? <Picture size={480} src={imageUrl} alt="" className={`h-11 w-11 shrink-0 rounded-full object-cover ring-2 ${ring}`} />
        : <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-emerald-500 text-sm font-bold text-white ring-2 ${ring}`}>
            {(seed || '?').slice(0, 1).toUpperCase()}
          </span>
);

// Caring roles read warm (emerald), witnessing cool (sky) — power vs witness, at a glance.
const ROLE_RING: Record<TreeRelationRole, string> = {
    keeper: 'ring-amber-200', steward: 'ring-emerald-100',
    guardian: 'ring-sky-100', observer: 'ring-slate-100',
};

export const TreeCircle: React.FC<TreeCircleProps> = ({
    tree, currentUserId, currentUserName, circle, growthBlocks, canEdit, canInviteRoles, canWitness, status, busy, onToggleDanger, onGuardianChange, onChainRefresh,
}) => {
    const treeId = tree.id;
    const { t } = useLanguage();
    // The circle speaks the reader's language through the domain's typed key references —
    // a role without words in translations.ts would fail compilation right here.
    const roleName = (r: TreeRelationRole) => t(roleLabelKey(r));
    const roleDesc = (r: TreeRelationRole) => t(roleDescKey(r));
    const [forest, setForest] = useState<Lifetree[]>([]);
    const [names, setNames] = useState<Record<string, string>>({});
    const [toggleBusy, setToggleBusy] = useState(false);

    // The uids in the circle, and whether I am already a guardian.
    const circleUids = useMemo(() => [...new Set(circle.groups.flatMap(g => g.members))], [circle]);
    const isGuardian = useMemo(
        () => !!currentUserId && circle.groups.some(g => g.role === 'guardian' && g.members.includes(currentUserId)),
        [circle, currentUserId],
    );

    // ── The invitation ledger: who was invited into this circle, as what — and the hand to
    // withdraw an invitation still waiting. Read by the circle's carers (rules: list by
    // lifetreeId is theirs); revocation is a mark on the record, never a delete.
    const [sentInvites, setSentInvites] = useState<TreeKeepingInvite[]>([]);
    const [inviteNonce, setInviteNonce] = useState(0);
    const [revoking, setRevoking] = useState<string | null>(null);
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- clears the ledger for a viewer outside the circle before the async read below
        if (!canEdit || !currentUserId) { setSentInvites([]); return; }
        let alive = true;
        getSentTreeInvites(treeId)
            .then(list => { if (alive) setSentInvites(list.filter(i => i.status === 'pending')); })
            .catch(() => { if (alive) setSentInvites([]); });
        return () => { alive = false; };
    }, [treeId, canEdit, currentUserId, inviteNonce]);

    // MY OWN INVITATIONS INTO THIS CIRCLE (Zoltán, 2026-09-29): the seats offered to the viewer on
    // THIS tree, answered here — the same hands the profile's banners hold (acceptTreeInvite is
    // the server's; decline is the invitee's own mark), so no one has to walk to the profile.
    const [myInvites, setMyInvites] = useState<TreeKeepingInvite[]>([]);
    const [answeringMine, setAnsweringMine] = useState<string | null>(null);
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- clears the offers for a signed-out viewer before the async read below
        if (!currentUserId) { setMyInvites([]); return; }
        let alive = true;
        getPendingTreeInvites(currentUserId)
            .then(list => { if (alive) setMyInvites(list.filter(i => i.lifetreeId === treeId)); })
            .catch(() => { if (alive) setMyInvites([]); });
        return () => { alive = false; };
    }, [treeId, currentUserId, inviteNonce]);
    const handleAcceptMine = async (inv: TreeKeepingInvite) => {
        setAnsweringMine(inv.id);
        try {
            const res = await acceptTreeInvite(inv.id);
            setMyInvites(prev => prev.filter(i => i.id !== inv.id));
            onGuardianChange(); // the shell re-reads the circle
            if (inv.role === 'guardian') {
                const name = tree.name || '—';
                notify(res.validated ? speak('guard_thanks').replace('{tree}', name) : speak('guard_thanks_more').replace('{tree}', name).replace('{n}', String(res.guardiansNeeded ?? 1)));
            } else {
                notify(speak(spokenLine('circle_joined_as', { role: roleName(inv.role).toLowerCase(), tree: tree.name || '—' })));
            }
        } catch (e: any) {
            const m = String(e?.message || '');
            showAlert(m.includes('no_tree') ? 'keeper_no_tree' : m || 'err_invite_accept');
        }
        setAnsweringMine(null);
    };
    const handleDeclineMine = async (inv: TreeKeepingInvite) => {
        setAnsweringMine(inv.id);
        try { await declineTreeInvite(inv.id); setMyInvites(prev => prev.filter(i => i.id !== inv.id)); }
        catch (e: any) { showAlert(e?.message || 'err_invite_decline'); }
        setAnsweringMine(null);
    };

    // The visible forest, once — lends both the faces and the invite search. Rules-safe (public/node).
    useEffect(() => {
        let alive = true;
        fetchAllLifetrees(undefined, undefined, ['public', 'node']).then(f => { if (alive) setForest(f); }).catch(() => {});
        return () => { alive = false; };
    }, []);

    // Person names as a fallback label for beings whose tree has no face yet — the circle's
    // members and the invited alike. Batched, best-effort.
    const nameUids = useMemo(
        () => [...new Set([...circleUids, ...sentInvites.map(i => i.invitedUserId).filter(Boolean)])],
        [circleUids, sentInvites],
    );
    useEffect(() => {
        let alive = true;
        const missing = nameUids.filter(uid => !(uid in names));
        if (!missing.length) return;
        Promise.all(missing.map(async uid => [uid, (await getPersonName(uid).catch(() => '')) || ''] as const))
            .then(pairs => { if (alive) setNames(prev => ({ ...prev, ...Object.fromEntries(pairs) })); });
        return () => { alive = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `names` is the accumulator, not a trigger
    }, [nameUids]);

    const labelFor = (uid: string, face: Face) => uid === currentUserId ? t('you') : (face.name || names[uid] || `${uid.slice(0, 8)}…`);

    // Stepping down is one's own hand: any circle role but the owner's may be laid down
    // (the rules' from == uid delete clause). The owner is the tree's anchor and stays.
    const [steppingDown, setSteppingDown] = useState(false);
    const handleStepDown = async (role: InvitableRole) => {
        if (!currentUserId) return;
        if (!(await showConfirm(spokenLine('step_down_confirm', { role: roleName(role).toLowerCase(), tree: tree.name || '—' }), { title: 'step_down', confirmText: 'confirm', danger: true }))) return;
        setSteppingDown(true);
        try {
            // A KEEPER steps down by the server's hand (resignTreeKeeper): a link holder simply
            // leaves; the anchor hands the anchor on, and never leaves the tree keeperless.
            if (role === 'keeper') await resignTreeKeeper(treeId);
            else await graphStore.unlink(currentUserId, role, treeId);
            onGuardianChange(); // the shell re-reads the circle
        } catch (e) { showAlert(e instanceof Error ? e.message : String(e)); }
        setSteppingDown(false);
    };

    // A KEEPER RELEASES A GUARDIAN (the mend of 2026-10-02; rules: the guardian-link delete clause).
    // A guardian link reads a private tree, so the circle's keepers must be able to take it back.
    const [releasing, setReleasing] = useState<string | null>(null);
    const handleReleaseGuardian = async (uid: string, name: string) => {
        if (!(await showConfirm(spokenLine('guardian_release_q', { name, tree: tree.name || '—' }), { title: 'release', confirmText: 'release', danger: true }))) return;
        setReleasing(uid);
        try {
            await graphStore.unlink(uid, 'guardian', treeId);
            onGuardianChange(); // the shell re-reads the circle
        } catch (e) { showAlert(e instanceof Error ? e.message : String(e)); }
        setReleasing(null);
    };

    const handleToggleGuardian = async () => {
        if (!canCareForTree(currentUserId)) return;
        setToggleBusy(true);
        try {
            await (isGuardian ? graphStore.unlink(currentUserId, 'guardian', treeId) : graphStore.link(currentUserId, 'guardian', treeId));
            onGuardianChange(); // the shell re-reads the circle, which flips isGuardian
        } catch (e) { showAlert(e instanceof Error ? e.message : String(e)); }
        setToggleBusy(false);
    };

    // ── Keepership knocks (domain/keeperCircle, ring 2026-08-12): anyone signed-in may ASK to
    // help keep this tree; the knock grants nothing. The keeper answers through the invite box
    // below, choosing the role — the existing circle machinery stays the only privileged door.
    const [keepAsks, setKeepAsks] = useState<{ uid: string; name: string }[]>([]);
    const [myAsk, setMyAsk] = useState(false);
    const [askBusy, setAskBusy] = useState(false);
    const [askNonce, setAskNonce] = useState(0);
    useEffect(() => {
        let alive = true;
        graphStore.linksTo(treeId, 'keeper_request').then(async links => {
            if (!alive) return;
            setMyAsk(!!currentUserId && links.some(l => l.from === currentUserId));
            const rows = await Promise.all(links.map(async l =>
                ({ uid: l.from, name: (await getPersonName(l.from).catch(() => '')) || `${l.from.slice(0, 8)}…` })));
            if (alive) setKeepAsks(rows);
        }).catch(() => {});
        return () => { alive = false; };
    }, [treeId, currentUserId, askNonce]);

    const handleAskToKeep = async () => {
        if (!currentUserId) return;
        setAskBusy(true);
        try {
            await (myAsk
                ? graphStore.unlink(currentUserId, 'keeper_request', treeId)
                : graphStore.link(currentUserId, 'keeper_request', treeId));
            if (!myAsk) notify(speak('keeper_request_sent'));
            setAskNonce(n => n + 1);
        } catch (e) { showAlert(e instanceof Error ? e.message : String(e)); }
        setAskBusy(false);
    };

    const handleDeclineAsk = async (uid: string) => {
        try {
            await graphStore.unlink(uid, 'keeper_request', treeId);
            setAskNonce(n => n + 1);
        } catch (e) { showAlert(e instanceof Error ? e.message : String(e)); }
    };

    // Answering a knock stays inside the circle's ONE privileged door: the keeper sends the
    // asker an invitation in the chosen role, and the knock is withdrawn — keeping begins
    // only when the asker confirms the role they are offered.
    // The seats this tree offers: a secret tree's only seat is keeping (domain/secretTree).
    const roles = invitableRolesFor(tree);
    const secretTree = isSecretTree(tree);
    const [askRole, setAskRole] = useState<InvitableRole>(secretTree ? 'keeper' : canInviteRoles ? 'steward' : 'guardian');
    const [answering, setAnswering] = useState<string | null>(null);
    const handleAnswerAsk = async (r: { uid: string; name: string }) => {
        if (!currentUserId) return;
        setAnswering(r.uid);
        try {
            await createTreeInvite({
                lifetree: tree as Lifetree,
                invitedUserId: r.uid,
                role: askRole,
                invitedByUserId: currentUserId,
                invitedByName: currentUserName || undefined,
                message: askRole === 'guardian' ? translations.en.guard_ask : `Would you join the circle of ${tree.name || 'this tree'} as ${translations.en[roleLabelKey(askRole)].toLowerCase()}?`,
            });
            await graphStore.unlink(r.uid, 'keeper_request', treeId);
            setAskNonce(n => n + 1);
            setInviteNonce(n => n + 1);
            notify(speak(spokenLine('circle_invite_sent', { name: r.name, role: roleName(askRole).toLowerCase(), tree: tree.name || '—' })));
        } catch (e) { showAlert(e instanceof Error ? e.message : String(e)); }
        setAnswering(null);
    };

    // OFFERING CO-OWNERSHIP TO A GUARDIAN (ring 2026-09-19): the same one door — an invitation
    // in the keeper role, confirmed by the guardian — opened from their row, so a keeper who
    // has watched a guardian witness need not search for them in the invite box.
    const [offeringTo, setOfferingTo] = useState<string | null>(null);
    const pendingFor = (uid: string) => sentInvites.find(i => i.invitedUserId === uid);
    const handleOfferKeeping = async (uid: string) => {
        if (!currentUserId || !canInviteRoles) return;
        setOfferingTo(uid);
        try {
            await createTreeInvite({
                lifetree: tree as Lifetree,
                invitedUserId: uid,
                role: 'keeper',
                invitedByUserId: currentUserId,
                invitedByName: currentUserName || undefined,
                message: `Would you join the circle of ${tree.name || 'this tree'} as ${translations.en[roleLabelKey('keeper')].toLowerCase()}?`,
            });
            setInviteNonce(n => n + 1);
            notify(speak(spokenLine('circle_invite_sent', { name: labelFor(uid, faceFromForest(uid, forest)), role: roleName('keeper').toLowerCase(), tree: tree.name || '—' })));
        } catch (e) { showAlert(e instanceof Error ? e.message : String(e)); }
        setOfferingTo(null);
    };

    // Withdrawing an invitation that still waits: the inviter's own hand, or the keeper's for
    // any invitation on their tree (rules). The record stays, marked revoked.
    const handleRevokeInvite = async (inv: TreeKeepingInvite) => {
        const who = names[inv.invitedUserId] || faceFromForest(inv.invitedUserId, forest).name || `${inv.invitedUserId.slice(0, 8)}…`;
        if (!(await showConfirm(spokenLine('circle_invite_revoke_confirm', { name: who }), { title: 'invite_revoke', confirmText: 'revoke', danger: true }))) return;
        setRevoking(inv.id);
        try {
            await revokeTreeInvite(inv.id);
            setSentInvites(prev => prev.filter(i => i.id !== inv.id));
        } catch (e) { showAlert(e instanceof Error ? e.message : String(e)); }
        setRevoking(null);
    };

    // ── Invite by tree name ─────────────────────────────────────────────────────────────────────
    const [term, setTerm] = useState('');
    const [inviteRole, setInviteRole] = useState<InvitableRole>(secretTree ? 'keeper' : 'guardian');
    const [inviting, setInviting] = useState<string | null>(null);
    const [invited, setInvited] = useState<Set<string>>(new Set());

    const circleSet = useMemo(() => new Set(circleUids), [circleUids]);
    // Matching trees, each carrying the reason it cannot be invited — or null when it can.
    // An invitation goes to the tree's KEEPER, so a tree kept by this tree's own keeper, or by
    // someone already in the circle, is shown DISABLED with its reason instead of silently
    // omitted (silent omission is how "Phoenix" seemed to not exist: it was the searcher's own).
    const matches = useMemo(() => {
        const q = term.trim().toLowerCase();
        if (q.length < 2) return [];
        return forest
            .filter(t => t.treeType !== 'BED' && t.id !== treeId && (t.name || '').toLowerCase().includes(q))
            .map(t => ({
                tree: t,
                reason: t.anchorUid === tree.anchorUid
                    ? ('invite_reason_own' as const)
                    : circleSet.has(t.anchorUid)
                        ? ('invite_reason_in_circle' as const)
                        : null,
            }))
            .sort((a, b) => Number(!!a.reason) - Number(!!b.reason)) // invitable first
            .slice(0, 6);
    }, [term, forest, treeId, tree.anchorUid, circleSet]);

    // THE OPEN DOOR (ring 2026-10-01; domain/treeInvite): a link for someone not here yet. Minted in
    // the chosen role, copied to the clipboard; the first signed-in hand to open it takes the seat.
    const [mintingLink, setMintingLink] = useState(false);
    const handleMintLink = async () => {
        if (!currentUserId || mintingLink) return;
        setMintingLink(true);
        try {
            const id = await mintOpenTreeInvite({ lifetree: tree as Lifetree, role: inviteRole, invitedByUserId: currentUserId, invitedByName: currentUserName || undefined });
            setInviteNonce(n => n + 1);
            const url = treeInviteUrl(window.location.origin, id);
            try { await navigator.clipboard.writeText(url); notify(t('tree_invite_link_copied')); }
            catch { showAlert(url); } // clipboard unavailable: show the link instead
        } catch (e) { showAlert(e instanceof Error ? e.message : String(e)); }
        setMintingLink(false);
    };

    const copyOpenLink = async (inviteId: string) => {
        const url = treeInviteUrl(window.location.origin, inviteId);
        try { await navigator.clipboard.writeText(url); notify(t('tree_invite_link_copied')); }
        catch { showAlert(url); } // clipboard unavailable: show the link instead
    };

    const handleInvite = async (candidate: Lifetree) => {
        if (!currentUserId) return;
        setInviting(candidate.id);
        try {
            await createTreeInvite({
                lifetree: tree as Lifetree,
                invitedUserId: candidate.anchorUid,
                role: inviteRole,
                invitedByUserId: currentUserId,
                invitedByName: currentUserName || undefined,
                message: inviteRole === 'guardian' ? translations.en.guard_ask : `Would you join the circle of ${tree.name || 'this tree'} as ${translations.en[roleLabelKey(inviteRole)].toLowerCase()}?`,
            });
            setInvited(prev => new Set(prev).add(candidate.anchorUid));
            setInviteNonce(n => n + 1); // the ledger below shows it at once
            notify(speak(spokenLine('circle_invite_sent', { name: candidate.name || '—', role: roleName(inviteRole).toLowerCase(), tree: tree.name || '—' })));
        } catch (e) { showAlert(e instanceof Error ? e.message : String(e)); }
        setInviting(null);
    };

    const isBusy = busy || toggleBusy;
    const isAnchor = !!currentUserId && currentUserId === tree.anchorUid;

    return (
        <SectionCard title={t('circle')} icon={<Icons.Venn />}>
            <p className="mb-5 text-sm text-slate-500">{t('circle_intro')}</p>

            {/* The seats offered to the viewer on this tree — answered right here. */}
            {myInvites.length > 0 && (
                <div className="mb-5 space-y-2">
                    {myInvites.map(inv => (
                        <div key={inv.id} className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm sm:flex-row sm:items-center dark:border-emerald-900 dark:bg-emerald-950/40">
                            <div className="min-w-0 flex-1">
                                <p className="text-sm text-emerald-900 dark:text-emerald-200">
                                    {t('invite_banner_tree')
                                        .replace('{name}', inv.invitedByName || t('someone'))
                                        .replace('{role}', roleName(inv.role).toLowerCase())
                                        .replace('{tree}', tree.name || t('a_lifetree'))}
                                </p>
                                {inv.message && <p className="mt-1 text-xs italic text-emerald-700/80">“{inv.message}”</p>}
                            </div>
                            <div className="flex shrink-0 gap-2">
                                <button onClick={() => void handleAcceptMine(inv)} disabled={answeringMine === inv.id} className="rounded-full btn-theme px-4 py-2 text-xs font-bold shadow disabled:opacity-50">{answeringMine === inv.id ? '…' : t('accept')}</button>
                                <button onClick={() => void handleDeclineMine(inv)} disabled={answeringMine === inv.id} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">{t('decline')}</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Everyone, grouped by role, each shown as their tree. */}
            {circle.groups.length > 0 ? (
                <div className="mb-5 space-y-4">
                    {circle.groups.map(g => (
                        <div key={g.role}>
                            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                                {roleName(g.role)} · {g.members.length}
                            </p>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {g.members.map(uid => {
                                    const face = faceFromForest(uid, forest);
                                    return (
                                        <div key={`${g.role}:${uid}`} className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-2.5 shadow-sm dark:bg-slate-900 dark:border-slate-800">
                                            <Avatar imageUrl={face.imageUrl} seed={labelFor(uid, face)} ring={ROLE_RING[g.role]} />
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">{labelFor(uid, face)}</p>
                                                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{roleName(g.role)}</p>
                                            </div>
                                            {/* A keeper offers a guardian the deeper seat — an invitation they confirm —
                                                or releases them (a guardian link reads a private tree: a key the
                                                keepers can take back). */}
                                            {canInviteRoles && g.role === 'guardian' && uid !== currentUserId && (
                                                <div className="ml-auto flex shrink-0 items-center gap-1.5">
                                                    {pendingFor(uid) ? (
                                                        <span className="rounded-lg border border-emerald-100 bg-emerald-50/50 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-500 dark:border-emerald-900 dark:bg-emerald-950/30">{t('keeping_offered')}</span>
                                                    ) : (
                                                        <button onClick={() => void handleOfferKeeping(uid)} disabled={offeringTo === uid}
                                                            className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-50 dark:bg-slate-900 dark:border-emerald-900 dark:text-emerald-300">
                                                            {offeringTo === uid ? '…' : t('offer_keeping')}
                                                        </button>
                                                    )}
                                                    <button onClick={() => void handleReleaseGuardian(uid, labelFor(uid, face))} disabled={releasing === uid}
                                                        className="rounded-lg border border-red-100 bg-white px-2.5 py-1 text-[11px] font-bold text-red-500 transition-colors hover:bg-red-50 disabled:opacity-50 dark:bg-slate-900 dark:border-red-900">
                                                        {releasing === uid ? '…' : t('release')}
                                                    </button>
                                                </div>
                                            )}
                                            {uid === currentUserId && (
                                                <button onClick={() => handleStepDown(g.role as InvitableRole)} disabled={steppingDown}
                                                    className="ml-auto shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:bg-slate-900 dark:border-slate-700">
                                                    {t('step_down')}
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <EmptyState size="sm" className="mb-5">{t('circle_empty')}</EmptyState>
            )}

            {/* Actions — compact pills, never full width. */}
            <div className="flex flex-wrap items-center gap-2">
                {/* Guarding is a self-serve door only on a tree the world may see (rules: openToGuarding):
                    a private or secret tree's guardians come through invitations. One already
                    guarding may always lay it down. */}
                {/* The open door is the law's (domain/guardianship treeTakesOpenGuard); one already guarding may still lay it down. */}
                {!isGuardian && !treeTakesOpenGuard({ treeType: tree.treeType, visibility: tree.visibility, dissolvedAtMs: dissolvedAtMsOf(tree.dissolvedAt) }) ? null : currentUserId ? (
                    <button
                        onClick={handleToggleGuardian}
                        disabled={isBusy}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-colors active:scale-95 disabled:opacity-50 ${isGuardian ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300' : 'bg-sky-600 text-white hover:bg-sky-700'}`}
                    >
                        <span className="[&>svg]:h-3.5 [&>svg]:w-3.5"><Icons.Shield /></span>
                        {isGuardian ? t('guard_leave') : t('guard_this_tree')}
                    </button>
                ) : (
                    <p className="text-xs italic text-slate-400">{t('signin_guard')}</p>
                )}

                {canEdit && (
                    <button
                        onClick={onToggleDanger}
                        disabled={isBusy}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-colors active:scale-95 disabled:opacity-50 ${status === 'DANGER' ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-300'}`}
                    >
                        {status === 'DANGER' ? <span>{t('danger_resolve')}</span> : <><span className="[&>svg]:h-3.5 [&>svg]:w-3.5"><Icons.Siren /></span><span>{speak(spokenLine('danger_report_tree', { tree: tree.name || '—' }))}</span></>}
                    </button>
                )}
                {/* What danger means, and what the button does (Zoltán, 2026-09-29). */}
                {canEdit && <p className="basis-full text-xs text-slate-400">{t('danger_hint')}</p>}

                {/* Ask to help KEEP — a knock at the circle (keeper_request). */}
                {currentUserId && !circleSet.has(currentUserId) && (
                    <button
                        onClick={handleAskToKeep}
                        disabled={askBusy}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-colors active:scale-95 disabled:opacity-50 ${myAsk ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300' : 'bg-violet-600 text-white hover:bg-violet-700'}`}
                    >
                        🗝 {myAsk ? t('withdraw_ask') : t('ask_to_keep_tree')}
                    </button>
                )}
            </div>

            {/* Keepership knocks — answered on the row itself, still through the circle's ONE
                privileged door: accepting sends the asker an invitation in the chosen role. */}
            {canEdit && keepAsks.length > 0 && (
                <div className="mt-5 rounded-2xl border border-violet-200 bg-violet-50/60 p-4 dark:border-violet-900 dark:bg-violet-950/60">
                    <div className="mb-1 flex items-center justify-between gap-2">
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-violet-700 dark:text-violet-300">{t('keeper_requests')}</p>
                        {canInviteRoles && roles.length > 1 && (
                            <select value={askRole} onChange={e => setAskRole(e.target.value as InvitableRole)}
                                className="h-8 rounded-lg border border-violet-200 bg-white px-2 text-xs font-bold text-slate-600 focus:outline-none focus:ring-2 focus:ring-violet-500 dark:bg-slate-900 dark:text-slate-300 dark:border-violet-900">
                                {(roles as readonly InvitableRole[]).map(r => (
                                    <option key={r} value={r}>{t('invite_as_role').replace('{role}', roleName(r))}</option>
                                ))}
                            </select>
                        )}
                    </div>
                    <p className="mb-2 text-[11px] italic text-violet-600 dark:text-violet-300">{t('keeper_knock_tree_hint')}</p>
                    {/* What the chosen role truly is — read before anyone offers a word they cannot picture. */}
                    <p className="mb-2 text-xs leading-relaxed text-slate-500">
                        <span className="font-bold text-slate-600 dark:text-slate-300">{roleName(askRole)}</span> — {roleDesc(askRole)}
                    </p>
                    <div className="space-y-1.5">
                        {keepAsks.map(r => (
                            <div key={r.uid} className="flex items-center justify-between gap-2 rounded-lg border border-violet-100 bg-white px-3 py-2 dark:bg-slate-900 dark:border-violet-900">
                                <p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{r.name}</p>
                                <div className="flex shrink-0 items-center gap-1.5">
                                    <button onClick={() => handleAnswerAsk(r)} disabled={answering === r.uid}
                                        className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-violet-500 disabled:opacity-50">
                                        {answering === r.uid ? '…' : t('accept')}
                                    </button>
                                    <button onClick={() => handleDeclineAsk(r.uid)} disabled={answering === r.uid}
                                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-500 transition-colors hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-700">
                                        {t('decline')}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* The invitation ledger — who was invited, as what, since when; withdrawable while it waits. */}
            {canEdit && currentUserId && (
                <div className="mt-5 rounded-2xl border border-slate-100 bg-white p-4 dark:bg-slate-900 dark:border-slate-800">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">{t('circle_invitations_pending')}</p>
                    {sentInvites.length === 0 ? (
                        <p className="text-[11px] italic text-slate-400">{t('circle_invitations_none')}</p>
                    ) : (
                        <div className="space-y-1.5">
                            {sentInvites.map(inv => {
                                const face = inv.invitedUserId ? faceFromForest(inv.invitedUserId, forest) : {};
                                const mayRevoke = canInviteRoles || isAnchor || inv.invitedByUserId === currentUserId;
                                const openLink = inv.open === true && !inv.invitedUserId;
                                return (
                                    <div key={inv.id} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-2 dark:bg-slate-900/50 dark:border-slate-800">
                                        <Avatar imageUrl={face.imageUrl} seed={openLink ? '🗝' : labelFor(inv.invitedUserId, face)} ring={ROLE_RING[inv.role]} />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-bold text-slate-700 dark:text-slate-200">{openLink ? t('tree_invite_open_row') : labelFor(inv.invitedUserId, face)}</p>
                                            <p className="truncate text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                                {roleName(inv.role)}
                                                <span className="ml-1.5 normal-case tracking-normal font-normal">
                                                    · {inv.createdAt?.toMillis ? speak(spokenLine('invited_on', { date: new Date(inv.createdAt.toMillis()).toLocaleDateString() })) : t('pending')}
                                                </span>
                                            </p>
                                        </div>
                                        {/* An open link stays shareable while it waits: copy it again, or show its QR
                                            to a friend in person (the door is its id; a keeper may always revoke it). */}
                                        {openLink && (
                                            <>
                                                <button type="button" onClick={() => void copyOpenLink(inv.id)}
                                                    className="shrink-0 rounded-lg border border-emerald-100 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-50 dark:bg-slate-900 dark:border-emerald-900 dark:text-emerald-300">
                                                    {t('copy_link')}
                                                </button>
                                                <LinkQr url={treeInviteUrl(window.location.origin, inv.id)} title={`${tree.name || t('a_tree')} · ${roleName(inv.role)}`} />
                                            </>
                                        )}
                                        {mayRevoke && (
                                            <button onClick={() => handleRevokeInvite(inv)} disabled={revoking === inv.id}
                                                className="shrink-0 rounded-lg border border-red-100 bg-white px-2.5 py-1 text-[11px] font-bold text-red-500 transition-colors hover:bg-red-50 disabled:opacity-50 dark:bg-slate-900 dark:border-red-900">
                                                {revoking === inv.id ? '…' : t('revoke')}
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Witnessing — the circle confirms care it witnessed, kindling its light (the sun ring).
                The same face as on the Care tab; it reads the shell's chain. */}
            {canWitness && (
                <WitnessWaterings
                    className="mt-6"
                    treeName={tree.name}
                    pulses={growthBlocks}
                    currentUserId={currentUserId}
                    canWitness={canWitness}
                    onWitnessed={onChainRefresh}
                />
            )}

            {/* Invite a tree into the circle, found by name. Anyone with edit rights invites
                guardians (the open layer); the owner may also invite the deeper caring roles. */}
            {canEdit && currentUserId && (
                <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                        <Caption>{t('invite_into_circle')}</Caption>
                        {canInviteRoles && roles.length > 1 && (
                            <select value={inviteRole} onChange={e => setInviteRole(e.target.value as InvitableRole)}
                                className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700">
                                {(roles as readonly InvitableRole[]).map(r => (
                                    <option key={r} value={r}>{t('invite_as_role').replace('{role}', roleName(r))}</option>
                                ))}
                            </select>
                        )}
                    </div>
                    {/* What the chosen role truly is (domain/treeCircle, spoken via role_* keys) — read
                        before anyone accepts a word they cannot picture. */}
                    <p className="mb-2 text-xs leading-relaxed text-slate-500">
                        <span className="font-bold text-slate-600 dark:text-slate-300">{roleName(inviteRole)}</span> — {roleDesc(inviteRole)}{' '}
                        <span className="text-slate-400">{t('invite_goes_to_keeper')}</span>
                    </p>
                    <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 [&>svg]:h-4 [&>svg]:w-4"><Icons.Search /></span>
                        <input
                            value={term}
                            onChange={e => setTerm(e.target.value)}
                            placeholder={t('find_tree_by_name')}
                            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 dark:bg-slate-900 dark:border-slate-700"
                        />
                    </div>
                    {matches.length > 0 && (
                        <div className="mt-2 space-y-1.5">
                            {matches.map(({ tree: m, reason }) => {
                                const already = invited.has(m.anchorUid) || sentInvites.some(i => i.invitedUserId === m.anchorUid && i.role === inviteRole);
                                return (
                                    <div key={m.id} className={`flex items-center gap-3 rounded-xl border border-slate-100 p-2 shadow-sm dark:border-slate-800 ${reason ? 'bg-slate-50/60 dark:bg-slate-900/60' : 'bg-white dark:bg-slate-900'}`}>
                                        <Avatar imageUrl={m.latestGrowthUrl || m.imageUrl} seed={m.name || '?'} ring={reason ? 'ring-slate-100' : 'ring-emerald-100'} />
                                        <div className="min-w-0 flex-1">
                                            <p className={`truncate text-sm font-bold ${reason ? 'text-slate-400' : 'text-slate-700 dark:text-slate-200'}`}>{m.name || t('a_tree')}</p>
                                            {reason && <p className="truncate text-[11px] italic text-slate-400">{t(reason)}</p>}
                                        </div>
                                        {!reason && (
                                            <button
                                                onClick={() => handleInvite(m)}
                                                disabled={inviting === m.id || already}
                                                className="shrink-0 rounded-full btn-theme px-3.5 py-1.5 text-xs font-bold text-white transition-colors disabled:opacity-50"
                                            >
                                                {already ? t('invited') : inviting === m.id ? '…' : t('invite')}
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                    {term.trim().length >= 2 && matches.length === 0 && (
                        <p className="mt-2 text-xs italic text-slate-400">{t('no_tree_to_invite')}</p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button type="button" onClick={() => void handleMintLink()} disabled={mintingLink}
                            className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-300 px-3.5 py-1.5 text-xs font-bold text-slate-600 transition-colors hover:border-emerald-400 hover:text-emerald-700 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300">
                            <span className="[&>svg]:h-3.5 [&>svg]:w-3.5"><Icons.Link /></span> {mintingLink ? '…' : t('tree_invite_link')} · {roleName(inviteRole)}
                        </button>
                        <span className="text-[11px] text-slate-400">{t('tree_invite_link_hint')}</span>
                    </div>
                </div>
            )}
        </SectionCard>
    );
};

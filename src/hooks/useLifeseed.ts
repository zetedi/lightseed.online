
import { useState, useEffect, useRef } from 'react';
import { onRefresh } from '../services/refreshBus';
import { graphStore } from '../services/store';
import { setDefaultTreeOnProfile } from '@backend/accounts';
import { onAuthChange, getMyLifetrees, getGuardedTrees, getTendedTrees, checkIsAdmin, checkIsSuperAdmin, getSuperAdminUid, claimSuperAdmin, listenToUserProfile, updateUserProfile, ensurePersonEntity, type TendedTree } from '@backend';
import { getInitiateByUid, type Initiate } from '../domain/initiation';
import { charter } from '../config/charter';
import { publicNameOf } from '../domain/publicName';
import { anchoredTreeLists } from '../domain/secretTree';
import { type Lightseed, type Lifetree } from '../types';

// The keeper's seat is the charter's (node.json), never a name by heart.
const SUPERADMIN_EMAIL = charter.keeper.email;


// Owned trees split into what a being WEARS (personal lifetrees), what it GUARDS (nature
// trees) and what it keeps in SECRET (domain/secretTree anchoredTreeLists: a secret tree is never
// worn, so it is never the active tree). Legacy nature trees planted before the guardian edge
// existed are merged into the guarded list and their missing 'guardian' link is self-healed,
// best-effort.
// A DISSOLVED tree (domain/dissolution) is kept apart too: it keeps its face and its story on the
// profile, and it is worn no more — never the active tree, never healed with a guardian link.
const splitTreeLists = (uid: string, owned: Lifetree[], guarded: Lifetree[]): { personal: Lifetree[]; guardedAll: Lifetree[]; secret: Lifetree[]; dissolved: Lifetree[] } => {
    const { personal, nature: ownedNature, secret, dissolved } = anchoredTreeLists(owned);
    const guardedIds = new Set(guarded.map(t => t.id));
    for (const t of ownedNature.filter(x => !guardedIds.has(x.id))) {
        graphStore.link(uid, 'guardian', t.id).catch(() => {});
    }
    const guardedAll = [...guarded, ...ownedNature.filter(x => !guardedIds.has(x.id))];
    return { personal, guardedAll, secret, dissolved };
};

export const useLifeseed = () => {
    const [lightseed, setLightseed] = useState<Lightseed | null>(null);
    const [myTrees, setMyTrees] = useState<Lifetree[]>([]);
    const [guardedTrees, setGuardedTrees] = useState<Lifetree[]>([]);
    // Trees tended through the circle's caring layer (keeper/steward links) — not owned,
    // not guarded: the third prism, so an accepted invitation shows on the profile.
    const [tendedTrees, setTendedTrees] = useState<TendedTree[]>([]);
    // The SECRET trees this being anchors (domain/secretTree) — kept apart from myTrees so none is
    // ever the active tree; shown on the own profile alone. (Secret trees KEPT beside another
    // anchor arrive through tendedTrees, as every kept tree does.)
    const [secretTrees, setSecretTrees] = useState<Lifetree[]>([]);
    // The trees this being anchored that have DISSOLVED (domain/dissolution) — kept apart from
    // myTrees so none is ever the active tree; shown on the own profile, each with its story.
    const [dissolvedTrees, setDissolvedTrees] = useState<Lifetree[]>([]);
    const [isAdmin, setIsAdmin] = useState(false);
    const [isSuperAdmin, setIsSuperAdmin] = useState(false);
    const [superAdminExists, setSuperAdminExists] = useState(true);
    // The initiated layer (git ledger, mirrored to /initiates.json) — null until resolved.
    const [initiate, setInitiate] = useState<Initiate | null>(null);
    // The signed-in being's TRUE NAME (users/{uid}.lid). The uid is local to this auth provider;
    // the lid is portable, and it is what lid-addressed things (storage under beings/{lid}) are
    // named by. ensurePersonEntity already mints or backfills it at sign-in — we simply keep it.
    const [personLid, setPersonLid] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    // The user's chosen "closest" tree (users/{uid}.defaultTreeId). Drives `activeTree`.
    const [defaultTreeId, setDefaultTreeId] = useState<string | undefined>(undefined);
    // ANONYMOUS (users/{uid}.anonymous, ring 2026-09-10): the being's name is spoken by no one;
    // its tree speaks for it. Read live so a flip in Settings changes the next stamp at once.
    const [anonymous, setAnonymous] = useState(false);
    // The user's chosen default VISION (users/{uid}.defaultVisionId) — the star among visions,
    // mirroring the default tree; the care corner offers it beside the tree when set.
    const [defaultVisionId, setDefaultVisionId] = useState<string | undefined>(undefined);

    useEffect(() => {
        const authTimeout = window.setTimeout(() => {
            setLoading(false);
            console.warn("Auth state took too long to resolve; continuing without blocking the app shell.");
        }, 12000);

        // One count per sign-in: a late answer from a previous session's checks must not paint
        // its flags over the next one (or over a sign-out).
        let generation = 0;
        const unsub = onAuthChange(async (user) => {
            window.clearTimeout(authTimeout);
            const mine = ++generation;
            if (user) {
                setLightseed({
                    uid: user.uid,
                    email: user.email,
                    displayName: user.displayName,
                    photoURL: user.photoURL
                });

                // Trees — critical, must not be blocked by admin check errors
                try {
                    const [owned, guarded, tended] = await Promise.all([
                        getMyLifetrees(user.uid),
                        getGuardedTrees(user.uid),
                        getTendedTrees(user.uid),
                    ]);
                    const { personal, guardedAll, secret, dissolved } = splitTreeLists(user.uid, owned, guarded);
                    setMyTrees(personal);
                    setGuardedTrees(guardedAll);
                    setTendedTrees(tended);
                    setSecretTrees(secret);
                    setDissolvedTrees(dissolved);
                } catch (e) {
                    console.error("Failed to fetch user trees", e);
                }

                // Identity Stage 1: ensure this user has a canonical person entity (idempotent).
                ensurePersonEntity(user.uid, user.displayName)
                    .then(person => setPersonLid(person.lid))
                    .catch(() => {});

                // The initiated layer: is this account bound to a git-ledger initiate? Best-effort.
                getInitiateByUid(user.uid).then(setInitiate).catch(() => setInitiate(null));

                // Roles — email-based superadmin takes priority, Firestore checks are best-effort.
                // They are OFF the boot path: nothing on first paint needs a staff flag, and the
                // feed waits for `loading` (App), so awaiting them here cost every reader a whole
                // round trip before the forest could even be asked for. The email answer is
                // immediate; the Firestore answers land when they land (staff see their amber dots
                // a moment later, and the feed re-asks once with staff sight — few and cheap).
                const emailIsSuperAdmin = user.email === SUPERADMIN_EMAIL;
                setIsSuperAdmin(emailIsSuperAdmin);
                setIsAdmin(emailIsSuperAdmin);
                setSuperAdminExists(emailIsSuperAdmin);
                Promise.all([checkIsAdmin(user.uid), checkIsSuperAdmin(user.uid), getSuperAdminUid()])
                    .then(([firestoreAdmin, firestoreSuperAdmin, superAdminUid]) => {
                        if (mine !== generation) return;
                        const resolvedSuperAdmin = emailIsSuperAdmin || firestoreSuperAdmin;
                        setIsSuperAdmin(resolvedSuperAdmin);
                        setIsAdmin(resolvedSuperAdmin || firestoreAdmin);
                        setSuperAdminExists(!!superAdminUid || emailIsSuperAdmin);
                        // Auto-claim Firestore superadmin record for the designated email
                        if (emailIsSuperAdmin && !superAdminUid) claimSuperAdmin(user.uid).catch(() => {});
                    })
                    .catch((e) => console.warn("Admin check failed (permissions?), falling back to email check", e));
            } else {
                setLightseed(null);
                setMyTrees([]);
                setGuardedTrees([]);
                setTendedTrees([]);
                setSecretTrees([]);
                setDissolvedTrees([]);
                setIsAdmin(false);
                setIsSuperAdmin(false);
                setInitiate(null);
                setPersonLid(null);
            }
            setLoading(false);
        });
        return () => {
            window.clearTimeout(authTimeout);
            unsub();
        };
    }, []);

    // Track the user's chosen default tree from their profile (live).
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- clears the default tree when the user signs out
        if (!lightseed?.uid) { setDefaultTreeId(undefined); setDefaultVisionId(undefined); return; }
        const unsub = listenToUserProfile(lightseed.uid, (data) => {
            setDefaultTreeId(data?.defaultTreeId || undefined);
            setDefaultVisionId(data?.defaultVisionId || undefined);
            setAnonymous(!!data?.anonymous);
        });
        return () => unsub();
    }, [lightseed?.uid]);

    const refreshTrees = async () => {
        if (lightseed) {
            const [owned, guarded, tended] = await Promise.all([
                getMyLifetrees(lightseed.uid),
                getGuardedTrees(lightseed.uid),
                getTendedTrees(lightseed.uid),
            ]);
            const { personal, guardedAll, secret, dissolved } = splitTreeLists(lightseed.uid, owned, guarded);
            setMyTrees(personal);
            setGuardedTrees(guardedAll);
            setTendedTrees(tended);
            setSecretTrees(secret);
            setDissolvedTrees(dissolved);
        }
    };

    // THE SESSION'S TREES FOLLOW THE BUS (ring 2026-09-20): a tree announced with a patch is
    // merged into every list that holds it (my trees, guarded, tended, secret); announced bare, the
    // lists re-read. Before this a watering confirmed from a reach left the session's copy dry,
    // so the thread's care ping stayed until the next full load.
    const refreshRef = useRef(refreshTrees);
    useEffect(() => { refreshRef.current = refreshTrees; });
    useEffect(() => {
        if (!lightseed?.uid) return;
        return onRefresh((e) => {
            if (e.topic !== 'trees' || !e.id) return;
            if (!e.patch) { refreshRef.current().catch(() => {}); return; }
            const patch = e.patch;
            const mend = (t: Lifetree): Lifetree => (t.id === e.id ? { ...t, ...patch } as Lifetree : t);
            setMyTrees(prev => prev.map(mend));
            setGuardedTrees(prev => prev.map(mend));
            setSecretTrees(prev => prev.map(mend));
            setDissolvedTrees(prev => prev.map(mend));
            setTendedTrees(prev => prev.map(item => ('tree' in item && item.tree?.id === e.id ? { ...item, tree: mend(item.tree) } : item)));
        });
    }, [lightseed?.uid]);

    // Persist the default tree; the profile listener echoes it back into defaultTreeId.
    const setDefaultTree = async (treeId: string) => {
        if (!lightseed?.uid) return;
        setDefaultTreeId(treeId); // optimistic
        // The profile keeps it and the world-readable person mirrors it (the backend's one hand).
        await setDefaultTreeOnProfile(lightseed.uid, treeId).catch(() => {});
    };

    // Persist the default vision the same way (starring it again clears the star).
    const setDefaultVision = async (visionId: string | null) => {
        if (!lightseed?.uid) return;
        setDefaultVisionId(visionId || undefined); // optimistic
        await updateUserProfile(lightseed.uid, { defaultVisionId: visionId || '' }).catch(() => {});
    };

    // The "closest" tree: the chosen default if it's still one of mine, else the first.
    const activeTree = myTrees.find(t => t.id === defaultTreeId) || (myTrees.length > 0 ? myTrees[0] : null);
    // The name the network may stamp on what this being does (domain/publicName): its own, or
    // — anonymous — its closest tree's. Null when nothing may be said; callers fall back to
    // t('someone'). nameAs(tree) prefers the tree in context over the closest one.
    const nameAs = (treeName?: string | null) =>
        publicNameOf({ displayName: lightseed?.displayName, anonymous, treeName: treeName || activeTree?.name });
    const publicName = nameAs();
    // A rename lands in the session at once (onAuthStateChanged does not fire for a profile edit).
    const setDisplayName = (displayName: string) => setLightseed(prev => prev ? { ...prev, displayName } : prev);

    return { lightseed, personLid, myTrees, guardedTrees, tendedTrees, secretTrees, dissolvedTrees, activeTree, defaultTreeId, setDefaultTree, defaultVisionId, setDefaultVision, anonymous, publicName, nameAs, isAdmin, isSuperAdmin, superAdminExists, initiate, isInitiate: !!initiate, loading, refreshTrees, setDisplayName };
};

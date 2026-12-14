import { query, orderBy, getDocs, addDoc, serverTimestamp, doc, getDoc, where, collection, updateDoc, limit, startAfter, QueryDocumentSnapshot, arrayUnion, onSnapshot, getCountFromServer } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { type Pulse, type Lifetree, type Vision, type ReachAudience } from '../../types';
import { uuidv7 } from '../../utils/id';
import {
    blockBirthOf, judgeBlockBirth, chainHeadOf, blockSignaturePayload, BLOCK_SIGNATURE_DOMAIN,
    type ChainBearerKind, type BlockSignatureClaim,
} from '../../domain/chain';
import { getPublishedSigningIdentity, sign as signWithKey, SigningKeyNeedsRestoreError, SigningKeyFrozenError } from './keys';
import { normalizePulseType, NON_FEED_PULSE_TYPES, isReachType, type PulseVisibility } from '../../domain/pulse';
import { mergeAuthored } from '../../domain/pulseVisibility';
import { isExplicitlyValidatedTree } from '../../utils/validation';
import { buildThreadId, buildGroupThreadId, reachAudienceLabels } from '../../utils/reachPermissions';
import { db, auth, functions, toMillis, mapDoc, mapPulse, pulsesCollection } from './core';
import { announce } from '../refreshBus';
import { myNaming } from './accounts';
import { linksToTree } from '../../services/store';

// The visibility levels a plain (viewer-agnostic) list query may request and PROVE to
// canListPulse: 'public' always, 'node' once signed in. Timelines that pin a communityId or
// lifetreeId can widen to community/circle via their own viewer-aware callers; these generic
// readers stay at the provable floor so no query is ever refused (ring 2026-08-25).
const listableLevels = (): PulseVisibility[] => (auth.currentUser ? ['public', 'node'] : ['public']);

// RETRACT a reach message of your own: the mark, never the erasure. A tree-sent reach is a
// block on the sender's chain, so the doc (and its text, hashed on locked chains) stands
// forever — but the room stops showing it. Rules overlay (h) binds this to the author.
export const retractReachMessage = (pulseId: string) =>
    updateDoc(doc(db, 'pulses', pulseId), { retractedAt: serverTimestamp(), updatedAt: serverTimestamp() });

// The guardians' veto — a guardian appends exactly their own uid to a growth mint's
// vetoes (rules clause (e) enforces the shape; domain/guardianVeto derives consensus).
export const vetoGrowthPulse = (pulseId: string, uid: string) =>
    updateDoc(doc(db, 'pulses', pulseId), { vetoes: arrayUnion(uid), updatedAt: serverTimestamp() });

// Staff mend: move a pulse to its true place of record. `domain` rides OUTSIDE the hashed
// block fields (domain/chain BLOCK_CONTENT_FIELDS), so re-homing never breaks a seal; the
// rules admit this write through the staff mend clause only — no author overlay carries it.
export const mendPulseDomain = (pulseId: string, domain: string) =>
    updateDoc(doc(db, 'pulses', pulseId), { domain, updatedAt: serverTimestamp() });

// The chain's HEAD block, fetched for the unmint door on the tree page. Constrained to the
// VIEWER's own authorship so the list is rules-provable (a private reach at the head would
// make an unconstrained lifetreeId+hash query unprovable and refused whole) — which is
// exactly the unmintable-by-this-viewer set anyway. Equality-only, so no composite index.
export const getMyHeadBlock = async (treeId: string, latestHash: string, uid: string): Promise<Pulse | null> => {
    if (!latestHash || !uid) return null;
    const snap = await getDocs(query(pulsesCollection,
        where('authorId', '==', uid), where('lifetreeId', '==', treeId), where('hash', '==', latestHash), limit(1)));
    return snap.empty ? null : mapPulse(snap.docs[0]);
};

// UNMINT the accidental LAST mint (domain/unmint, ring 2026-08-15) — by the SERVER's hand
// since ring 2026-09-23 (functions/unmintBlock): the head is the server's to move, so the
// delete and the rollback happen there, in one transaction, under the same law the UI
// checked first (unmintRefusal); a mint that stopped being last between click and call
// refuses instead of severing. The tree's new head is announced so every loaded copy follows.
export const unmintLastPulse = async (pulse: Pick<Pulse, 'id' | 'lifetreeId'> & Partial<Pick<Pulse, 'care'>>): Promise<{ latestHash: string; blockHeight: number }> => {
    const fn = httpsCallable<{ pulseId: string }, { latestHash: string; blockHeight: number; lifted?: string[] }>(functions, 'unmintBlock');
    const head = (await fn({ pulseId: pulse.id })).data;
    if (pulse.lifetreeId) {
        // THE TOUCH IS LIFTED WITH THE LINK (domain/unmint, ring 2026-10-21): the server restored what
        // the block had changed on the tree — the face, the care stamp, a watering's clock. The tree
        // is read once so every loaded copy wears what it wears now, not only the new head.
        const fresh = await getLifetreeById(pulse.lifetreeId).catch(() => null);
        announce('trees', pulse.lifetreeId, fresh
            ? { latestHash: head.latestHash, blockHeight: head.blockHeight, watering: fresh.watering, latestGrowthUrl: fresh.latestGrowthUrl, lastCaredAt: fresh.lastCaredAt }
            : head);
        // A watering taken back is said where its thanks was said: in the circle's thread.
        const me = auth.currentUser;
        if (pulse.care === 'watering' && fresh && me) {
            const naming = await myNaming();
            await postGuardiansNotice(fresh, { uid: me.uid, displayName: me.displayName, photoURL: me.photoURL }, `💧 ${naming.name || 'A guardian'} took back the watering.`);
        }
    }
    return head;
};

// THE TREE'S OWN NOTICE TO ITS CIRCLE (ring 2026-10-21): a line the tree speaks into its guardians'
// thread — "watered me, thank you", "the watering was taken back" — a nudge like the thirst ask
// (WATER_ALERT), rooted in the WATER_NOTICE sentinel, never a chain block. Before this the thanks
// was minted as a tree-sent reach ON the chain: it sat on top of the watering it announced, so the
// watering could never be the head to take back, and an off-chain tick advanced the chain after
// all. Needs a circle beyond the hand itself; the rules bind the hand to the tree's circle. Best-
// effort: the care stands even when the thread cannot hear. Announces the thread.
export const postGuardiansNotice = async (
    tree: Lifetree,
    sender: { uid: string; displayName?: string | null; photoURL?: string | null },
    text: string,
): Promise<boolean> => {
    try {
        if (!tree.anchorUid) return false;
        const circle = await resolveCircleUids(tree, 'guardians');
        if (circle.filter(u => u !== sender.uid).length === 0) return false;
        const participantUids = Array.from(new Set([sender.uid, ...circle].filter(Boolean)));
        await addDoc(pulsesCollection, {
            lid: uuidv7(),
            lifetreeId: tree.id,
            type: 'reach',
            visibility: 'private',
            title: `Reach: ${tree.name} -> ${tree.name} (Guardians)`,
            body: text,
            content: text,
            reachTreeId: tree.id,
            reachTreeName: tree.name,
            recipientName: tree.name,
            recipientUid: null,
            participantUids,
            threadId: buildGroupThreadId(tree.id, 'guardians', tree.anchorUid),
            threadName: `${tree.name} · Guardians`,
            audience: 'guardians',
            isGroup: true,
            seenBy: [],
            authorId: sender.uid,
            authorName: tree.name,
            authorPhoto: tree.imageUrl || undefined,
            domain: tree.domain || '',
            loveCount: 0,
            commentCount: 0,
            previousHash: 'WATER_NOTICE', // a nudge, not a chain block (the WATER_ALERT shape)
            hash: uuidv7(),               // a plain unique id — never chain-verified
            createdAt: serverTimestamp(),
        });
        // An open inbox is a mounted view showing this thread — tell the bus, or it keeps its stale alert.
        announce('reaches', tree.id);
        return true;
    } catch (e) { console.warn('The circle could not hear the notice', e); return false; }
};

// Newest first, on the server, scoped or not: the composite indexes (domain[, type]
// [, visibility], createdAt DESC) exist since ring 2026-09-03, so a scoped page is a real
// page of the stream and the cursor continues it — not an id-ordered sample re-sorted on
// the client, which is why a reload used to show a different set (tests/indexes.test.ts
// holds the index file to the shapes queried here).
const newestFirst = (a: Pulse, b: Pulse) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0);

// The page's bookmark is this backend's own (a snapshot here, a string on the independent node).
export type PulsePageCursor = QueryDocumentSnapshot;
const fetchPulsesRaw = async (lastD?: PulsePageCursor, domainFilter?: string, levels?: PulseVisibility[], pageSize?: number, typeFilter?: string) => {
    // Visibility-scope the broad feed so a restricted pulse in this domain can't get the
    // whole query rejected. Broad feeds carry no scope context, so `levels` is public + node.
    const visFilter = levels && levels.length ? [where('visibility', 'in', levels)] : [];
    // A typed feed (events, offerings) filters server-side, so every page is dense with its
    // own kind.
    const typeF = typeFilter ? [where('type', '==', typeFilter)] : [];
    const scoped = !!domainFilter;
    const lim = pageSize ?? (scoped ? 24 : 12);
    const scopeF = scoped ? [where('domain', '==', domainFilter!.replace(/^www\./, ''))] : [];
    let q = query(pulsesCollection, ...scopeF, ...typeF, ...visFilter, orderBy('createdAt', 'desc'), limit(lim));
    if (lastD) q = query(q, startAfter(lastD));

    try {
        const snap = await getDocs(q);
        return { items: snap.docs.map(mapPulse), lastDoc: snap.docs[snap.docs.length-1] || null };
    } catch (e) {
        if (!scoped) throw e;
        // The scoped composite may still be building right after a deploy — fall back to the
        // old filter-only page, sorted here. Its cursor belongs to another query shape, so
        // pagination ends on this page rather than continuing in the wrong order.
        console.warn('Pulse feed query fell back (composite index building?)', e);
        const snap = await getDocs(query(pulsesCollection, ...scopeF, ...typeF, ...visFilter, limit(lim)));
        return { items: snap.docs.map(mapPulse).sort(newestFirst), lastDoc: null };
    }
}

// The main Pulses feed shows offerings, dreams and other content pulses.
// Reaches live in the Inspiration view, so they are excluded here.
// Pulse types that have their own surfaces and must not bleed into the general pulse feed.

// The number of feed pulses a user has authored — server-side COUNTs instead of downloading every
// doc just to measure length. Excludes the same non-feed types as getMyPulses; computed as
// (all authored) − (each non-feed type) so it only needs the existing indexes — a `not-in` count
// would require a composite (authorId, type) index that isn't defined.
export const getMyPulseCount = async (uid: string): Promise<number> => {
    const [total, ...nonFeed] = await Promise.all([
        getCountFromServer(query(pulsesCollection, where('authorId', '==', uid))),
        ...Array.from(NON_FEED_PULSE_TYPES).map(type =>
            getCountFromServer(query(pulsesCollection, where('authorId', '==', uid), where('type', '==', type)))),
    ]);
    const excluded = nonFeed.reduce((n, s) => n + s.data().count, 0);
    return Math.max(0, total.data().count - excluded);
};

export const fetchPulses = async (lastD?: PulsePageCursor, domainFilter?: string, levels?: PulseVisibility[]) => {
    const res = await fetchPulsesRaw(lastD, domainFilter, levels);
    return {
        items: res.items.filter(pulse => !NON_FEED_PULSE_TYPES.has(String(pulse.type))),
        lastDoc: res.lastDoc
    };
}

// Every event a being has authored — at ANY visibility, on any domain, newest first. The author
// clause in canReadPulse (rules) and canView (domain) both grant this, so a node- or
// private-visibility event stays reachable by the one who made it. Server-sorted on the existing
// (type, authorId, createdAt) index.
export const getMyEvents = async (uid: string): Promise<Pulse[]> =>
    (await getDocs(query(
        pulsesCollection,
        where('type', '==', 'event'),
        where('authorId', '==', uid),
        orderBy('createdAt', 'desc'),
    ))).docs.map(mapPulse);

// The gatherings a person goes to (ring 2026-12-14, a person goes to a gathering): a prism over
// their own `attends` links, then each gathering read — one the rules no longer let them read
// (its visibility narrowed since) falls away, as does one that is gone.
export const getAttendedEvents = async (uid: string): Promise<Pulse[]> => {
    const links = await getDocs(query(collection(db, 'links'), where('from', '==', uid), where('rel', '==', 'attends')));
    const events = await Promise.all(links.docs.map(async d => {
        try {
            const snap = await getDoc(doc(db, 'pulses', String(d.data().to)));
            return snap.exists() ? mapPulse(snap) : null;
        } catch { return null; }
    }));
    return events.filter((e): e is Pulse => !!e && e.type === 'event');
};

// Every offering a being has authored, at any level (ring 2026-12-08, the gardens): the feeds ask
// only for the levels provable for every document, so a node-, members- or private-level
// offering reaches its own author through this door. The same index the events' door reads.
export const getMyOfferings = async (uid: string): Promise<Pulse[]> =>
    (await getDocs(query(
        pulsesCollection,
        where('type', '==', 'offering'),
        where('authorId', '==', uid),
        orderBy('createdAt', 'desc'),
    ))).docs.map(mapPulse);

export const fetchEventPulses = async (lastD?: PulsePageCursor, domainFilter?: string, levels?: PulseVisibility[], anchorUid?: string) => {
    // Server-side type filter (the composite indexes exist since ring 2026-08-28): every
    // page is pure events, so pagination is real instead of a widened window's leftovers.
    const res = await fetchPulsesRaw(lastD, domainFilter, levels, 24, 'event');
    const items = res.items.filter(pulse => pulse.type === 'event');
    // The author always sees their own (domain/pulseVisibility.canView) — but no feed may REQUEST
    // the levels that would carry them, so merge the viewer's own in on the first page, exactly as
    // the forest merges a creator's own trees. Their absence is what hid a node-visible event from
    // its own maker on a reflecting hub.
    const mine = (anchorUid && !lastD) ? await getMyEvents(anchorUid).catch(() => []) : [];
    return {
        items: mergeAuthored(items, mine, p => p.createdAt?.toMillis?.() || 0),
        lastDoc: res.lastDoc
    };
};

// Offerings (beds / services for light) — typed server-side like events, so every page is
// dense with offerings instead of the leftovers of an 80-pulse window (ring 2026-09-03).
export const fetchOfferingPulses = async (lastD?: QueryDocumentSnapshot, domainFilter?: string, levels?: PulseVisibility[]) => {
    const res = await fetchPulsesRaw(lastD, domainFilter, levels, 24, 'offering');
    return {
        items: res.items.filter(pulse => pulse.type === 'offering'),
        lastDoc: res.lastDoc,
    };
};

// Reaches (and legacy 'tree_chat' pulses) power the Inspiration threads.
const isReachPulse = (p: Pulse) => isReachType(p.type);

// The open Inspiration feed. `levels` (public + node + the viewer's qualifying scopes) keeps
// the query to docs the rules allow — without it the visibility-filter is dropped and a single
// private reach in range would reject the whole query. Only PUBLIC reach reflections (minted
// "Mint Wisdom" pulses) belong here; private DMs and group threads carry participantUids /
// recipientUid and are filtered out, so a direct message never surfaces in this public feed.
export const fetchReachPulses = async (lastD?: QueryDocumentSnapshot, domainFilter?: string, levels?: PulseVisibility[]) => {
    const res = await fetchPulsesRaw(lastD, domainFilter, levels);
    return {
        items: res.items.filter(p =>
            isReachPulse(p)
            && (p.visibility || 'public') === 'public'
            && !p.participantUids
            && !p.recipientUid),
        lastDoc: res.lastDoc
    };
};


// Load my 1:1 conversation with a partner tree's owner, oldest first.
//
// PRIVACY: we query ONLY documents the viewer is allowed to read under the hardened
// rules — reaches I authored to the partner, and reaches addressed to me from the
// partner. A query that matched a reach I cannot read (e.g. the partner's messages with
// someone else) would be rejected wholesale by Firestore, so the old "fetch everything
// touching the tree, then filter" approach is both a leak AND rule-incompatible. Group
// reaches (isGroup) are excluded here — those open by threadId via fetchThreadById.
export const fetchReachThread = async (
    partnerId: string,
    viewer: { uid?: string | null; treeIds?: string[] },
) => {
    const myUid = viewer.uid || undefined;
    if (!myUid) return [];
    const [outgoing, incoming, legacy] = await Promise.all([
        getDocs(query(pulsesCollection, where('authorId', '==', myUid), where('reachTreeId', '==', partnerId))),
        getDocs(query(pulsesCollection, where('recipientUid', '==', myUid), where('lifetreeId', '==', partnerId))),
        // Legacy 'tree_chat' pulses (no recipientUid, no visibility) are un-provable to the
        // hardened list rule — isolate so a denial degrades to empty, never poisons the thread.
        getDocs(query(pulsesCollection, where('chatTreeId', '==', partnerId))).catch(() => ({ docs: [] as QueryDocumentSnapshot[] })),
    ]);
    const byId = new Map<string, Pulse>();
    [...outgoing.docs, ...incoming.docs, ...legacy.docs].forEach(d => {
        const p = mapDoc(d) as Pulse;
        if (isReachPulse(p) && !p.isGroup) byId.set(p.id, p);
    });
    return Array.from(byId.values()).sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
};

// Load every message in one thread (1:1 or group) by its threadId, oldest first. Used to
// open a thread chosen from the inbox. The rules confine reach reads to participants, so a
// returned thread is only ever one the viewer belongs to.
export const fetchThreadById = async (threadId: string, viewerUid?: string) => {
    if (!threadId || !viewerUid) return [];
    // Pin the viewer: every message in a thread they belong to carries them in
    // participantUids, so this is lossless and canListPulse-provable. (threadId, participantUids).
    const snap = await getDocs(query(pulsesCollection, where('threadId', '==', threadId), where('participantUids', 'array-contains', viewerUid)));
    return snap.docs
        .map(d => (mapDoc(d) as Pulse))
        .filter(isReachPulse)
        .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
};

// All reaches involving me, newest first — my personal Inspiration inbox. Three single-field
// queries, merged: ones I authored, classic 1:1 ones addressed to me (recipientUid), and any
// thread (1:1 or group) I'm a participant of. The participantUids branch is what surfaces
// group threads where I'm a recipient but not the author.
export const fetchMyReaches = async (uid: string) => {
    const [authored, received, partOf] = await Promise.all([
        getDocs(query(pulsesCollection, where('authorId', '==', uid))),
        getDocs(query(pulsesCollection, where('recipientUid', '==', uid))),
        getDocs(query(pulsesCollection, where('participantUids', 'array-contains', uid))),
    ]);
    const byId = new Map<string, Pulse>();
    [...authored.docs, ...received.docs, ...partOf.docs].forEach(d => {
        const p = mapDoc(d) as Pulse;
        if (isReachPulse(p)) byId.set(p.id, p);
    });
    const items = Array.from(byId.values()).sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    return { items, lastDoc: null };
};

// Live stream of every thread I'm a participant of (1:1 and group), for the unread (green
// glow) indicator. participantUids array-contains me covers reaches addressed to me in both
// kinds of thread; single-field array index (no composite). Filtered to reaches client-side.
export const listenToMyReaches = (uid: string, callback: (pulses: Pulse[]) => void) =>
    onSnapshot(query(pulsesCollection, where('participantUids', 'array-contains', uid)), (snap) => {
        callback(snap.docs.map(d => (mapDoc(d) as Pulse)).filter(isReachPulse));
    });

// Live stream of reaches addressed to any of my trees. Belt-and-braces alongside
// listenToMyReaches: catches incoming reaches even when a legacy/edge send did not
// capture recipientUid, so the recipient still gets notified. Firestore 'in' caps at 10.
// RETIRED (ring 2026-08-25): a reachTreeId-`in` listener is un-provable to canListPulse and
// redundant — listenToMyReaches already surfaces every reach addressed to me (participantUids).
// The nav's unread indicator now stands on that one honest listener.

export const markReachesSeen = async (pulseIds: string[], uid: string) => {
    await Promise.all(pulseIds.map(id =>
        updateDoc(doc(db, 'pulses', id), { seenBy: arrayUnion(uid) }).catch(() => {})
    ));
};

// Public alias — batch-mark reach pulses as seen by a user (seenBy arrayUnion).
export const markReachPulsesSeen = markReachesSeen;

// Send a reach from one tree to another — either a 1:1 message to the target's owner
// (audience omitted) or a group message to a slice of the target's circle (audience
// 'owners' | 'guardians' | 'everyone'), which lands in a shared, multi-person thread.
//
// Every reach is written with `participantUids` and `visibility: 'private'` so the
// Firestore rules can confine reads to the people in the thread (see canReadPulse).
//
// The privacy gate is enforced here as well as in the UI: a "protected" target
// (owner has onlyValidatedCanReach) only accepts reaches from the owner themselves,
// an admin/super admin, or a sender whose active tree is explicitly validated.
//
// TODO(security): Firestore security rules cannot cheaply cross-read the target's
// privacy flag at write time, so this rule is enforced in the service + UI layers.
// The target's onlyValidatedCanReach is mirrored onto its (world-readable) tree doc,
// which we read here to evaluate the gate without weakening the rules.
// Resolve the user ids a group reach should reach, from the LIN links collection — the single
// source of truth (also what the Firestore rules check). The owner is always in their own
// circle. Audiences nest: owners ⊂ guardians ⊂ everyone. We deliberately do NOT read the legacy
// role arrays: writes are links-only now, so a stale array could otherwise re-include someone
// who was unlinked.
export const resolveCircleUids = async (tree: Lifetree, audience: ReachAudience): Promise<string[]> => {
    const anchor = tree.anchorUid ? [tree.anchorUid] : [];
    const byRel: Record<string, string[]> = { keeper: [], guardian: [], steward: [], observer: [] };
    try {
        // (linksToTree: a secret tree's keeper seats are read from the secret circle's own ledger.)
        const links = await linksToTree(tree);
        links.forEach(x => { if (x.rel && x.from && byRel[x.rel]) byRel[x.rel].push(x.from); });
    } catch (e) { console.warn('resolveCircleUids: link read failed', e); }
    const ids =
        audience === 'owners' ? [...anchor, ...byRel.keeper]
        : audience === 'guardians' ? [...anchor, ...byRel.keeper, ...byRel.guardian]
        : [...anchor, ...byRel.keeper, ...byRel.guardian, ...byRel.steward, ...byRel.observer];
    return Array.from(new Set(ids.filter(Boolean)));
};

// A reach spoken by a PERSON who has not planted a lifetree yet. Logged-in beings can always
// talk with trees: this writes the same reach shape, but never touches any chain — like the
// server's watering alerts it carries a sentinel previousHash (mintPulse would need an existing
// tree to chain onto). The person's uid stands in as the "from" node id.
const PERSON_REACH_SENTINEL = 'PERSON_REACH';
const addPersonReach = async (data: Partial<Pulse> & { lifetreeId: string }) => {
    const mintedAt = Date.now();
    return addDoc(pulsesCollection, {
        lid: uuidv7(mintedAt),
        type: 'reach',
        visibility: 'private',
        loveCount: 0,
        commentCount: 0,
        mintedAt,
        previousHash: PERSON_REACH_SENTINEL,
        hash: uuidv7(),
        domain: window.location.hostname.replace(/^www\./, ''),
        ...data,
        createdAt: serverTimestamp(),
    });
};

export const sendReach = async ({
    fromTree,
    toTree,
    text,
    sender,
    audience,
    mintNotice = false,
    isAdmin = false,
    isSuperAdmin = false,
}: {
    fromTree: Lifetree | null; // null = the sender speaks as a person (no lifetree yet)
    toTree: Lifetree;
    text: string;
    sender: { uid: string; displayName?: string | null; photoURL?: string | null };
    audience?: ReachAudience; // omitted/undefined = classic 1:1 reach to the owner
    mintNotice?: boolean;     // system line announcing the conversation was minted to the chain
    isAdmin?: boolean;
    isSuperAdmin?: boolean;
}) => {
    // A group reach needs the target's full circle (keepers / guardians / …), so always
    // resolve the freshest target when an audience is set; otherwise resolve only if the
    // lightweight tree object is missing its owner + privacy flag.
    let target = toTree;
    let personPartner = false;
    if (audience || !target.anchorUid) {
        const full = await getLifetreeById(toTree.id);
        if (full) target = full;
        // No such tree → the "tree" id is a person's uid (replying to a tree-less sender).
        else if (!target.anchorUid) personPartner = true;
    }
    const anchorUid = target.anchorUid || (personPartner ? target.id : null);

    const protectedTarget = target.onlyValidatedCanReach === true;
    const isSelf = !!anchorUid && anchorUid === sender.uid;
    if (protectedTarget && !isSelf && !isAdmin && !isSuperAdmin && !(fromTree && isExplicitlyValidatedTree(fromTree))) {
        throw new Error('err_dm_validated_only');
    }

    // The sender's face: their tree if planted, else themself (the person is the node) — and an
    // anonymous being is never named beside it (domain/publicName).
    const fromId = fromTree?.id || sender.uid;
    const naming = await myNaming(fromTree?.name);
    const fromName = fromTree?.name || naming.name || 'A lightseed';
    const write = fromTree ? mintPulse : addPersonReach;

    const base = {
        lifetreeId: fromId,
        type: 'reach' as const,
        body: text,
        content: text,
        reachTreeId: target.id,
        reachTreeName: target.name,
        recipientName: target.name,
        seenBy: [],
        visibility: 'private' as const,
        ...(mintNotice ? { mintNotice: true } : {}),
        authorId: sender.uid,
        authorName: fromName,
        authorPersonName: naming.personName,
        authorPhoto: fromTree?.imageUrl || sender.photoURL || undefined,
    };

    if (audience) {
        // Group reach to the tree's circle — one shared thread keyed by (tree, audience, me).
        // resolveCircleUids reads the LIN links (single source of truth) so every circle member
        // is reached however they were added (the guardian-split fix).
        const circle = await resolveCircleUids(target, audience);
        const participantUids = Array.from(new Set([sender.uid, ...circle].filter(Boolean)));
        if (participantUids.length <= 1) {
            throw new Error('err_circle_empty');
        }
        return write({
            ...base,
            title: `Reach: ${fromName} -> ${target.name} (${reachAudienceLabels[audience]})`,
            recipientUid: null,
            participantUids,
            threadId: buildGroupThreadId(target.id, audience, sender.uid),
            threadName: `${target.name} · ${reachAudienceLabels[audience]}`,
            audience,
            isGroup: true,
        });
    }

    // Classic 1:1 reach to the target's owner.
    const participantUids = Array.from(new Set([sender.uid, anchorUid].filter(Boolean) as string[]));
    return write({
        ...base,
        title: `Reach: ${fromName} -> ${target.name}`,
        recipientUid: anchorUid,
        participantUids,
        threadId: buildThreadId(fromId, target.id),
    });
};

// Reply within an EXISTING thread (group or 1:1), reusing its threadId + participantUids so
// everyone stays in the same shared conversation. Unlike sendReach it never re-derives the
// thread, so a guardian replying lands in the initiator's group thread instead of spawning a
// new per-initiator one. Used when a thread was opened from the inbox.
export const sendThreadMessage = async ({
    thread,
    fromTree,
    sender,
    text,
    mintNotice = false,
}: {
    thread: {
        threadId: string;
        participantUids: string[];
        reachTreeId?: string;
        reachTreeName?: string;
        threadName?: string;
        audience?: ReachAudience;
        isGroup?: boolean;
    };
    fromTree: Lifetree | null; // null = the sender speaks as a person (no lifetree yet)
    sender: { uid: string; displayName?: string | null; photoURL?: string | null };
    text: string;
    mintNotice?: boolean;
}) => {
    const participantUids = Array.from(new Set([sender.uid, ...(thread.participantUids || [])].filter(Boolean)));
    const isGroup = thread.isGroup ?? participantUids.length > 2;
    const naming = await myNaming(fromTree?.name);
    const fromName = fromTree?.name || naming.name || 'A lightseed';
    const write = fromTree ? mintPulse : addPersonReach;
    return write({
        lifetreeId: fromTree?.id || sender.uid,
        type: 'reach',
        title: `Reach: ${fromName} -> ${thread.threadName || thread.reachTreeName || 'thread'}`,
        body: text,
        content: text,
        reachTreeId: thread.reachTreeId,
        reachTreeName: thread.reachTreeName,
        // 1:1 keeps a single recipientUid (the other party); a group routes by participantUids.
        recipientUid: isGroup ? null : (participantUids.find(u => u !== sender.uid) || null),
        recipientName: thread.reachTreeName,
        participantUids,
        threadId: thread.threadId,
        threadName: thread.threadName,
        audience: thread.audience,
        isGroup,
        ...(mintNotice ? { mintNotice: true } : {}),
        seenBy: [],
        visibility: 'private',
        authorId: sender.uid,
        authorName: fromName,
        authorPersonName: naming.personName,
        authorPhoto: fromTree?.imageUrl || sender.photoURL || undefined,
    });
};

export const getLifetreeById = async (id: string): Promise<Lifetree | null> => {
    const snap = await getDoc(doc(db, 'lifetrees', id));
    return snap.exists() ? mapDoc<Lifetree>(snap) : null;
};

// A single pulse by id (used to hydrate alignment cards with the two matched pulses' text).
export const getPulseById = async (id: string): Promise<Pulse | null> => {
    const snap = await getDoc(doc(db, 'pulses', id));
    return snap.exists() ? mapPulse(snap) : null;
};

export const getMyPulses = async (uid: string) => (await getDocs(query(pulsesCollection, where('authorId', '==', uid)))).docs.map(mapPulse).filter(p => !NON_FEED_PULSE_TYPES.has((p as any).type)).sort((a,b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
// Tree growth pulses — canonical 'tree_growth' plus legacy 'GROWTH' (until migration runs). Old
// VISION growths ('growth'/'vision_growth') are deliberately excluded, so there is no transition
// window where they leak into a tree's growth timeline.
export const fetchGrowthPulses = async (treeId: string) => (await getDocs(query(pulsesCollection, where('lifetreeId', '==', treeId), where('type', 'in', ['tree_growth', 'GROWTH']), where('visibility', '==', 'public')))).docs.map(mapPulse).sort((a,b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));

// A vision's CONTRIBUTIONS — every pulse tagged with this visionId, newest first. This surfaces
// BOTH the vision's own chain (new growVision blocks) AND the historical vision_growth pulses that
// were once sealed onto the rooted tree (they still carry visionId) — so the idea-twin's timeline
// stays whole across the divergence. Single-field equality + client sort (no composite index).
export const getPulsesByVisionId = async (visionId: string) => {
    const snap = await getDocs(query(pulsesCollection, where('visionId', '==', visionId), where('visibility', 'in', listableLevels())));
    return snap.docs.map(mapPulse).sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
};

// The host's MEMBERS-ONLY events (ring 2026-09-21; domain/pulseVisibility memberEventsPlace):
// asked only for a viewer who stands in the community, on the (communityId, visibility) index;
// the rules refuse the list to anyone else, so an unentitled ask fails closed, not open.
export const fetchMemberEvents = async (communityId: string): Promise<Pulse[]> => {
    const snap = await getDocs(query(pulsesCollection, where('communityId', '==', communityId), where('visibility', 'in', ['community'])));
    return snap.docs.map(mapPulse).filter(p => p.type === 'event');
};

// A community's own chain: the pulses scoped to it (events, decisions, offerings), newest first.
// Reaches never carry a communityId, so the DM exclusion the tree query needs isn't required here.
export const getPulsesByCommunity = async (communityId: string) => {
    const snap = await getDocs(query(pulsesCollection, where('communityId', '==', communityId), where('visibility', 'in', listableLevels())));
    return snap.docs.map(mapPulse).sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
};

export const getPulsesByTreeId = async (treeId: string) => {
    // The tree's public timeline. canListPulse proves a list from its constraints, so the
    // query pins VISIBILITY (public, or +node when signed in); reaches/tree_chat are DMs and
    // are filtered out CLIENT-side (Firestore forbids `type not-in` beside `visibility in`).
    // Needs the (lifetreeId, visibility) index.
    const q = query(pulsesCollection, where('lifetreeId', '==', treeId), where('visibility', 'in', listableLevels()));
    // A PRIVATE tree's growth is the circle's (ring 2026-10-02; domain/chain/birth): a signed-in
    // viewer also asks for the tree's 'circle' blocks (the rules admit the list only to its circle —
    // anyone else is refused, and that ask quietly yields nothing) and their OWN 'private' blocks.
    const uid = auth.currentUser?.uid;
    const quiet = (p: Promise<{ docs: QueryDocumentSnapshot[] }>) => p.then(r => r.docs).catch(() => [] as QueryDocumentSnapshot[]);
    const [open, circle, own] = await Promise.all([
        getDocs(q).then(r => r.docs),
        uid ? quiet(getDocs(query(pulsesCollection, where('lifetreeId', '==', treeId), where('visibility', '==', 'circle')))) : Promise.resolve([] as QueryDocumentSnapshot[]),
        uid ? quiet(getDocs(query(pulsesCollection, where('lifetreeId', '==', treeId), where('visibility', '==', 'private'), where('authorId', '==', uid)))) : Promise.resolve([] as QueryDocumentSnapshot[]),
    ]);
    const seen = new Set<string>();
    const docs = [...open, ...circle, ...own].filter(d => (seen.has(d.id) ? false : (seen.add(d.id), true)));
    const pulses = docs.map(mapPulse).filter(p => p.type !== 'reach' && (p as { type?: string }).type !== 'tree_chat');
    // Sort Descending (Newest -> Oldest/Genesis) so the timeline can be rendered top-down
    return pulses.sort((a,b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
}

// THE MINT IS THE SERVER'S (ring 2026-09-23, server-held heads). A hand says what it may about a
// block (domain/chain/birth BLOCK_BIRTH_FIELDS — the rest is stripped here, never sent); the
// callable reads the bearer's head inside its transaction, judges the birth, seals the block
// canonically and moves the head — block and head in one write. authorId is the signed-in hand
// (the server's, from request.auth), domain the bearer's own place of record, mintedAt the
// server's clock. A watering's schedule reset rides in the same server transaction (the old
// extraTreeUpdate). The head after the mint is whispered on the refresh bus, so every open
// view of this tree follows it without a reload.
export interface MintedBlock {
    pulseId: string; lid: string; hash: string; previousHash: string; blockHeight: number; mintedAt: number;
    latestGrowthUrl?: string;
}
// THE AUTHOR'S SIGNATURE (signed blocks, ring 2026-09-23): a person whose signing key is
// published signs every block they mint — over the chain position (the head this device read)
// and the content the server will store, reached by running the SAME pure law the server runs
// (judgeBlockBirth) over the bearer read here. The server verifies with the published key and
// seals the signature into the block. A person without a key mints unsigned, said plainly. A
// device that lacks the published key cannot mint until the phrase is restored (Settings) —
// the key IS the hand. If the head moves between read and call, the server says so and the
// signing is done once more over the new head.
const signatureFor = async (on: ChainBearerKind, id: string, block: Record<string, unknown>): Promise<BlockSignatureClaim | undefined> => {
    const uid = auth.currentUser?.uid;
    if (!uid) return undefined;
    const identity = await getPublishedSigningIdentity(uid);
    if (!identity) return undefined;
    if (identity.state === 'frozen') throw new SigningKeyFrozenError();
    const bearerSnap = await getDoc(doc(db, on === 'tree' ? 'lifetrees' : 'visions', id));
    const bearer = (bearerSnap.data() ?? {}) as Record<string, unknown>;
    const judged = judgeBlockBirth({
        on, minterUid: uid, isStaff: true,   // standing is the server's to judge; here only the content is wanted
        bearer: { exists: bearerSnap.exists(), carer: true, latestHash: bearer.latestHash, genesisHash: bearer.genesisHash, blockHeight: bearer.blockHeight, title: bearer.title, visibility: bearer.visibility },
        block,
    });
    if (judged.outcome === 'reject') return undefined; // the server will name the refusal
    const previousHash = chainHeadOf(bearer);
    let sig: string;
    try {
        sig = await signWithKey(blockSignaturePayload({
            on, bearerId: id, previousHash, content: judged.content,
            signerUid: uid, keyFingerprint: identity.fingerprint, epochId: identity.epochId,
        }), BLOCK_SIGNATURE_DOMAIN, uid);
    } catch (e) {
        if (e instanceof SigningKeyNeedsRestoreError) throw new Error('block_key_restore');
        throw e;
    }
    return { sig, keyFingerprint: identity.fingerprint, epochId: identity.epochId, previousHash };
};

const mintOn = async (on: ChainBearerKind, id: string, data: Record<string, unknown>): Promise<MintedBlock> => {
    const block = blockBirthOf({ ...data, ...(data.type ? { type: normalizePulseType(String(data.type)) } : {}) });
    const fn = httpsCallable<{ on: ChainBearerKind; id: string; block: Record<string, unknown>; signature?: BlockSignatureClaim }, MintedBlock>(functions, 'mintBlock');
    for (let attempt = 0; ; attempt++) {
        const signature = await signatureFor(on, id, block);
        try {
            return (await fn({ on, id, block, ...(signature ? { signature } : {}) })).data;
        } catch (e) {
            // The head moved under the signature: read it again and sign once more, once.
            if (attempt === 0 && e instanceof Error && e.message.includes('block_head_moved')) continue;
            throw e;
        }
    }
};

export const mintPulse = async (pulseData: Partial<Pulse> & { lifetreeId: string }): Promise<MintedBlock> => {
    const { lifetreeId, ...rest } = pulseData;
    const head = await mintOn('tree', lifetreeId, rest as Record<string, unknown>);
    announce('trees', lifetreeId, {
        latestHash: head.hash,
        blockHeight: head.blockHeight,
        ...(head.latestGrowthUrl ? { latestGrowthUrl: head.latestGrowthUrl } : {}),
    });
    return head;
};

// Grow a VISION — a CONTRIBUTION block onto the VISION'S OWN chain (not the rooted tree's): the
// twin of mintPulse, the same server hand (mintBlock on: 'vision'). The tree grows by caring,
// the vision by contributions, and each keeps its own append-only ledger; the vision's title
// and default visibility are the server's to read, so they are not sent.
export const growVision = async (
    vision: Pick<Vision, 'id'>,
    data: {
        title?: string; body?: string; imageUrl?: string; imageUrls?: string[]; growthCategory?: string;
        webLinks?: Pulse['webLinks'];
        authorId: string; authorName?: string; authorPhoto?: string;
        visibility?: Pulse['visibility'];
    },
): Promise<MintedBlock> => {
    const { authorId: _author, ...rest } = data;
    void _author; // the server names the hand from request.auth; the client's word is not sent
    const head = await mintOn('vision', vision.id, {
        type: 'vision_growth',
        ...rest,
        ...(rest.title?.trim() ? { title: rest.title.trim() } : {}),
        body: rest.body || '',
    });
    // (No 'visions' topic on the refresh bus yet: the caller re-reads the vision — App.handleGrowVision.)
    return head;
};

// An explicit care — the lightweight "it still lives" confirmation. A REAL block now (ring
// 2026-08-17): mintPulse seals it and advances the head in ONE transaction. Before this,
// careForTree computed a hash and advanced the head while storing NO block — every cared
// tree's chain grew a GHOST link no one could ever recompute (the timestamp died with the
// call), which quietly voided end-to-end verification for the whole forest (first-sight
// finding 2's sharpest tooth; scripts/heal-ghost-blocks.mjs recovers the ghosts already
// standing, timestamp brute-forced back from their own successors' previousHash).
export const careForTree = async (tree: Pick<Lifetree, 'id'>): Promise<void> => {
    const user = auth.currentUser;
    await mintPulse({
        lifetreeId: tree.id,
        type: 'tree_growth',
        care: true,
        title: 'Care',
        body: '',
        visibility: 'public',
        ...(user ? { authorId: user.uid, authorPersonName: user.displayName || undefined } : {}),
    });
};

// A pulse's AI reading, saved beside it (ring 2026-11-01: lifted from PulseInsightPanel, which
// wrote the document itself). The rules decide who may save one; this is the one hand that asks.
export const savePulseInterpretation = (pulseId: string, aiInterpretation: NonNullable<Pulse['aiInterpretation']>) =>
    updateDoc(doc(db, 'pulses', pulseId), { aiInterpretation });

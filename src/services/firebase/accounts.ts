import { collection, query, orderBy, getDocs, addDoc, setDoc, serverTimestamp, doc, runTransaction, getDoc, where, updateDoc, limit, startAfter, QueryDocumentSnapshot, writeBatch, onSnapshot, Timestamp, type Query, type DocumentData } from 'firebase/firestore';
import { signInWithPopup, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, updateProfile, type User as FirebaseUser, signOut as firebaseSignOut } from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import { type Pulse, type Lifetree, type Vision } from '../../types';
import { excludeBedTrees } from '../../domain/bed';
import { dissolvedAtMsOf } from '../../domain/dissolution';
import { publicNameOf } from '../../domain/publicName';
import type { Desires } from '../../domain/desires';
import { charter } from '../../config/charter';
import { subscriptionIdOf, isSubscriberEmail, normalizeSubscriberEmail, normalizePlaceDomain, NEWSLETTER_DIGEST_SIZE } from '../../domain/newsletter';
import { uuidv7 } from '../../utils/id';
import { getCommunityByDomain } from './spaces';
import { auth, db, functions, googleProvider, mapDoc, lifetreesCollection, visionsCollection, pulsesCollection, networkInvitesCollection, newsletterConfigRef } from './core';

// Identity Stage 1: the canonical PERSON entity, one per user (doc id = uid, so it's
// deterministic and never duplicated). uid stays the auth key; the person carries a portable
// `lid` and a reserved `publicKeyPem` for later keypair signing. Idempotent get-or-create —
// safe to call on every login (new and existing users). See src/domain/person.ts.
export const ensurePersonEntity = async (uid: string, displayName?: string | null): Promise<{ lid: string; uid: string }> => {
    const ref = doc(db, 'persons', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
        const d = snap.data() as Record<string, unknown>;
        // Backfill a lid if an older person doc somehow lacks one.
        if (!d.lid) { const lid = uuidv7(); await setDoc(ref, { lid }, { merge: true }); return { lid, uid }; }
        return { lid: d.lid as string, uid };
    }
    const lid = uuidv7();
    await setDoc(ref, { lid, uid, displayName: displayName || '', publicKeyPem: null, createdAt: serverTimestamp() });
    return { lid, uid };
};

// A person's public display name by uid (persons/{uid} is world-readable). Used to attribute an
// alignment request to the human behind the initiating tree. Returns undefined if unknown/empty.
export const getPersonName = async (uid: string): Promise<string | undefined> => {
    try {
        const presence = await getPersonPresence(uid);
        if (!presence) return undefined;
        // An anonymous being is named by its tree (domain/publicName): the default tree if it
        // still stands, else the first it owns. lifetrees are world-readable; persons carries
        // the defaultTreeId mirror so one read finds the tree.
        const treeName = presence.anonymous ? await ownedTreeName(uid, presence.defaultTreeId) : null;
        return publicNameOf({ displayName: presence.displayName, anonymous: presence.anonymous, treeName }) || undefined;
    } catch { return undefined; }
};

// What persons/{uid} says about how a being wishes to be named (world-readable).
export interface PersonPresence { displayName: string; anonymous: boolean; defaultTreeId?: string }
export const getPersonPresence = async (uid: string): Promise<PersonPresence | null> => {
    const snap = await getDoc(doc(db, 'persons', uid));
    if (!snap.exists()) return null;
    const d = snap.data() as { displayName?: string; anonymous?: boolean; defaultTreeId?: string };
    return { displayName: String(d.displayName || ''), anonymous: !!d.anonymous, defaultTreeId: d.defaultTreeId || undefined };
};

const ownedTreeName = async (uid: string, defaultTreeId?: string): Promise<string | null> => {
    if (defaultTreeId) {
        const t = await getDoc(doc(db, 'lifetrees', defaultTreeId));
        const tree = t.exists() ? (t.data() as Partial<Lifetree>) : null;
        if (tree && tree.anchorUid === uid) return String(tree.name || '') || null;
    }
    const first = await getDocs(query(lifetreesCollection, where('anchorUid', '==', uid), limit(1)));
    return first.empty ? null : (String((first.docs[0].data() as Partial<Lifetree>).name || '') || null);
};

// THE SIGNED-IN BEING'S NAMING (ring 2026-09-10) — for a service that stamps a name without the
// session at hand. `name` is what the network may say (the tree in context wins over the default
// tree); `personName` is the being's own name and is ABSENT while they are anonymous, so a seat
// that shows the person beside the tree (a reach's "(name)", a watering's witness line) simply
// has nothing to show. One persons read.
export const myNaming = async (treeName?: string | null): Promise<{ name: string | null; personName?: string }> => {
    const user = auth.currentUser;
    if (!user) return { name: null };
    const presence = await getPersonPresence(user.uid).catch(() => null);
    const anonymous = !!presence?.anonymous;
    const displayName = presence?.displayName || user.displayName || '';
    const tree = treeName || (anonymous ? await ownedTreeName(user.uid, presence?.defaultTreeId).catch(() => null) : null);
    const name = publicNameOf({ displayName, anonymous, treeName: tree });
    return anonymous || !displayName ? { name } : { name, personName: displayName };
};

// The public name alone, for a seat that stamps only authorName.
export const myPublicName = async (treeName?: string | null): Promise<string | null> =>
    (await myNaming(treeName)).name;

// ANONYMOUS (ring 2026-09-10): the flag lives on users/{uid} (the settings listener) and is
// mirrored onto persons/{uid} (world-readable — every reader of a name must be able to see it).
export const setAnonymous = async (uid: string, value: boolean): Promise<void> => {
    await setDoc(doc(db, 'users', uid), { anonymous: value, updatedAt: serverTimestamp() }, { merge: true });
    await setDoc(doc(db, 'persons', uid), { anonymous: value }, { merge: true });
};

// Create the user's profile document the first time they appear. Direct-message email
// notifications are on by default (early network — don't let people miss reaches).
const ensureUserProfile = async (user: FirebaseUser, extra: Record<string, any> = {}): Promise<boolean> => {
    const ref = doc(db, 'users', user.uid);
    if ((await getDoc(ref)).exists()) return false;
    await setDoc(ref, {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || (extra as { displayName?: string }).displayName || '',
        createdAt: serverTimestamp(),
        newsletterSubscribed: false,
        emailNotifications: { directMessages: true },
        invitesRemaining: 7,
        dailyAiText: 0,
        dailyAiImage: 0,
        lastAiReset: Date.now(),
        ...extra,
    });
    try {
        await triggerSystemEmail(user.email || "", "Welcome to lightseed",
            `Welcome to lightseed${user.displayName ? ", " + user.displayName : ""}. You have planted your intention. Now you may plant your tree.`, user.uid);
    } catch (e) { console.warn("Welcome email could not be sent:", e); }
    return true;
};

// Throws Error('INVITE_ONLY') when a brand-new account is blocked by invite-only mode.
const resolveInviteOnSignup = async (_email: string | null, opts: { inviteId?: string; inviteOnly?: boolean }): Promise<{ invitedBy?: string; consume?: string }> => {
    if (!opts.inviteOnly) {
        if (!opts.inviteId) return {};
        const invite = await getNetworkInvite(opts.inviteId);
        return invite && invite.status === 'pending' ? { invitedBy: invite.invitedByUserId, consume: invite.id } : {};
    }
    const invite = opts.inviteId ? await getNetworkInvite(opts.inviteId) : null;
    if (!invite || invite.status !== 'pending') throw new Error('INVITE_ONLY');
    return { invitedBy: invite.invitedByUserId, consume: invite.id };
};

export const signInWithGoogle = async (opts: { inviteId?: string; inviteOnly?: boolean } = {}) => {
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    const existing = await getDoc(doc(db, 'users', user.uid));
    if (!existing.exists()) {
        let resolved;
        try {
            resolved = await resolveInviteOnSignup(user.email, opts);
        } catch (e) {
            await firebaseSignOut(auth); // new account blocked by invite-only
            throw e;
        }
        if (resolved.consume) await consumeNetworkInvite(resolved.consume, user.uid);
        await ensureUserProfile(user, { acceptedTerms: true, ...(resolved.invitedBy ? { invitedBy: resolved.invitedBy } : {}) });
    }
    return user;
};

export const signUpWithEmail = async (email: string, password: string, displayName: string, opts: { inviteId?: string; inviteOnly?: boolean } = {}) => {
    const resolved = await resolveInviteOnSignup(email, opts); // validate the invite before creating the account
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const user = cred.user;
    if (displayName.trim()) { try { await updateProfile(user, { displayName: displayName.trim() }); } catch {} }
    if (resolved.consume) await consumeNetworkInvite(resolved.consume, user.uid);
    await ensureUserProfile(user, { displayName: displayName.trim(), acceptedTerms: true, ...(resolved.invitedBy ? { invitedBy: resolved.invitedBy } : {}) });
    // No verification email here — emailVerified is read nowhere, so a second, unbranded mail is
    // pure friction (and reads like phishing). The branded welcome from ensureUserProfile stands alone.
    return user;
};

export const signInWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    // Self-heal: a half-deleted account (the Auth user survived a failed account deletion, but its
    // profile doc was already gone) would otherwise sign in to nothing. ensureUserProfile is
    // idempotent — a no-op when the profile exists, a rebuild when it doesn't. Non-fatal.
    try { await ensureUserProfile(cred.user); } catch (e) { console.warn('Profile self-heal skipped:', e); }
    return cred.user;
};

export const sendVerificationEmail = () =>
    auth.currentUser ? sendEmailVerification(auth.currentUser) : Promise.reject(new Error('Not signed in'));

export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email.trim());

// --- Network onboarding invites (distinct from Tree Circle role invites) ----------
// Invite allotments: a node manager (superadmin) is unlimited (pass opts.unlimited); a community
// manager has 144 (granted on createCommunity); a member has the default 7. Unlimited callers
// skip the per-user counter entirely.
export const createNetworkInvite = async (email: string, invitedByUserId: string, message = '', opts?: { unlimited?: boolean }): Promise<{ id?: string; link?: string; alreadyMember?: boolean; alreadyInvited?: boolean }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) throw new Error('err_email_invalid');

    // Already a member? (Readable by staff; for others the query degrades to "unknown".)
    const memberSnap = await getDocs(query(collection(db, 'users'), where('email', '==', cleanEmail), limit(1))).catch(() => null);
    if (memberSnap && !memberSnap.empty) return { alreadyMember: true };

    // Already invited? A duplicate costs NO invite — but the intention still flies (a second
    // invite doc + email), so the invited soul may well see two invitations. Staff see every
    // pending invite; others at least see their own.
    let alreadyInvited = false;
    const anyPending = await getDocs(query(networkInvitesCollection, where('email', '==', cleanEmail), where('status', '==', 'pending'), limit(1))).catch(() => null);
    if (anyPending) alreadyInvited = !anyPending.empty;
    else {
        const minePending = await getDocs(query(networkInvitesCollection, where('invitedByUserId', '==', invitedByUserId), where('email', '==', cleanEmail), where('status', '==', 'pending'), limit(1))).catch(() => null);
        alreadyInvited = !!minePending && !minePending.empty;
    }
    // Staff are ALWAYS unlimited, checked here rather than trusted to every caller — the
    // approve-request flow used to forget opts.unlimited and told the node owner
    // "No invites remaining".
    let unlimited = opts?.unlimited === true;
    if (!unlimited) {
        const [superadmin, adminDoc] = await Promise.all([
            getDoc(doc(db, 'config', 'superadmin')).catch(() => null),
            getDoc(doc(db, 'admins', invitedByUserId)).catch(() => null),
        ]);
        unlimited = (superadmin?.exists() && (superadmin.data() as { uid?: string } | undefined)?.uid === invitedByUserId) || !!adminDoc?.exists();
    }
    if (!unlimited && !alreadyInvited) {
        // Spend one of the inviter's allotment atomically (a duplicate costs nothing).
        await runTransaction(db, async (t) => {
            const ref = doc(db, 'users', invitedByUserId);
            const snap = await t.get(ref);
            if (!snap.exists()) throw new Error('err_profile_not_found');
            const remaining = snap.data().invitesRemaining || 0;
            if (remaining <= 0) throw new Error('err_no_invites');
            t.update(ref, { invitesRemaining: remaining - 1 });
        });
    }
    // Stamp the NODE this invite is sent from (the host community of the current domain), so
    // acceptance can mint membership of it. The Cloud Function verifies the inviter actually
    // belongs to that node before minting — a stranger can't grant membership by stamping a node.
    const normHost = window.location.hostname.replace(/^www\./, '');
    const host = await getCommunityByDomain(normHost).catch(() => null); // who WEARS the host (one law, ring 2026-11-14)
    const hostNode = host ? { id: host.id, domain: host.domain || normHost } : null;

    const ref = await addDoc(networkInvitesCollection, {
        email: cleanEmail, invitedByUserId, status: 'pending', message, createdAt: serverTimestamp(),
        ...(hostNode ? { nodeCommunityId: hostNode.id, nodeDomain: hostNode.domain } : {}),
    });
    const link = `${window.location.origin}?invite=${ref.id}`;
    try {
        await triggerSystemEmail(cleanEmail, 'You are invited to lightseed',
            `${message ? `"${message}"\n\n` : ''}You have been invited to join the lightseed network.`, invitedByUserId,
            { ctaUrl: link, ctaLabel: 'Accept your invitation' });
    } catch (e) { console.warn('Invite email failed:', e); }
    return { id: ref.id, link, alreadyInvited };
};

export const getNetworkInvite = async (inviteId: string): Promise<any | null> => {
    const snap = await getDoc(doc(db, 'networkInvites', inviteId));
    return snap.exists() ? mapDoc<Record<string, unknown> & { id: string }>(snap) : null;
};

const INVITE_PAGE = 12;
// An invitation or a request as the admin lists read it: the three fields every row has, the rest as stored.
export type InviteRow = { id: string; email: string; status: string } & DocumentData;
// The page's bookmark is this backend's own (a snapshot here, a string on the independent node);
// the shell carries it back unopened.
export type InvitePageCursor = QueryDocumentSnapshot;
type Paged = { items: InviteRow[]; lastDoc: InvitePageCursor | null; hasMore: boolean };

export const getSentInvites = async (userId: string, lastDoc?: InvitePageCursor): Promise<Paged> => {
    let q = query(networkInvitesCollection, where('invitedByUserId', '==', userId), orderBy('createdAt', 'desc'), limit(INVITE_PAGE));
    if (lastDoc) q = query(q, startAfter(lastDoc));
    const snap = await getDocs(q);
    return { items: snap.docs.map(d => mapDoc<InviteRow>(d)), lastDoc: snap.docs[snap.docs.length - 1] || null, hasMore: snap.docs.length === INVITE_PAGE };
};

// The welcomed_by mark for a network invitation is minted SERVER-SIDE
// (onNetworkInviteAccepted) — the acceptance transition is the trigger, so the mark
// stands even if the client dies mid-signup.
export const consumeNetworkInvite = (inviteId: string, acceptedByUserId: string) =>
    updateDoc(doc(db, 'networkInvites', inviteId), { status: 'accepted', acceptedByUserId, acceptedAt: serverTimestamp() });

// --- Invite requests (people without an invitation asking to join) ----------------
const inviteRequestsCollection = collection(db, 'inviteRequests');

export const createInviteRequest = async (email: string, reason: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) throw new Error('err_email_invalid');
    await addDoc(inviteRequestsCollection, {
        email: cleanEmail, reason: reason.trim(), status: 'pending', createdAt: serverTimestamp(),
    });
};

// Requests (pending + approved + declined), newest first, paginated — the admin filters the view.
export const getInviteRequests = async (lastDoc?: InvitePageCursor): Promise<Paged> => {
    let q = query(inviteRequestsCollection, orderBy('createdAt', 'desc'), limit(INVITE_PAGE));
    if (lastDoc) q = query(q, startAfter(lastDoc));
    const snap = await getDocs(q);
    return { items: snap.docs.map(d => mapDoc<InviteRow>(d)), lastDoc: snap.docs[snap.docs.length - 1] || null, hasMore: snap.docs.length === INVITE_PAGE };
};

// Submitting a request goes through a Cloud Function so it can (with admin rights) check
// whether a pending invitation or request already exists for that email.
// Returns one of: 'created' | 'pending_invite_exists' | 'already_requested'.
export const submitInviteRequest = async (email: string, reason: string): Promise<string> => {
    const callable = httpsCallable(functions, 'requestInvite');
    const res = await callable({ email, reason });
    return (res.data as { status?: string } | undefined)?.status as string;
};

// Approve → mint a real invitation to that email and mark the request handled.
export const approveInviteRequest = async (requestId: string, adminUid: string) => {
    const reqRef = doc(db, 'inviteRequests', requestId);
    const snap = await getDoc(reqRef);
    if (!snap.exists()) throw new Error('err_request_not_found');
    const invite = await createNetworkInvite(String((snap.data() as { email?: string }).email || ''), adminUid);
    await updateDoc(reqRef, { status: 'approved', approvedBy: adminUid, approvedAt: serverTimestamp() });
    return invite;
};

export const declineInviteRequest = (requestId: string) =>
    updateDoc(doc(db, 'inviteRequests', requestId), { status: 'declined', declinedAt: serverTimestamp() });

export const logout = () => firebaseSignOut(auth);

// The users document as stored — Firestore's own untyped shape at this boundary; each reader
// names the fields it takes (a typed person profile is a rung still to climb).
export const listenToUserProfile = (userId: string, callback: (data: DocumentData) => void) => {
    return onSnapshot(doc(db, 'users', userId), (docSnap) => {
        if (docSnap.exists()) callback(docSnap.data());
    });
}

export const updateUserSiteTheme = (userId: string, data: { siteTheme?: Record<string, string>; siteLogoUrl?: string; siteHeroUrl?: string; siteInherit?: boolean }) =>
    setDoc(doc(db, 'users', userId), { ...data, updatedAt: serverTimestamp() }, { merge: true });

// A DESIRE follows the being (domain/desires): written on the person when chosen while signed in.
export const saveDesires = (userId: string, desires: Desires) =>
    setDoc(doc(db, 'users', userId), { desires: { ...desires }, updatedAt: serverTimestamp() }, { merge: true });

export const updateUserProfile = (userId: string, data: Record<string, unknown>) =>
    setDoc(doc(db, 'users', userId), { ...data, updatedAt: serverTimestamp() }, { merge: true });

// The closest tree, chosen (ring 2026-11-01: lifted from useLifeseed, which wrote the person
// itself): the private profile keeps it, and the world-readable person mirrors it so an
// anonymous being is named by the right tree (domain/publicName).
export const setDefaultTreeOnProfile = async (userId: string, treeId: string): Promise<void> => {
    await updateUserProfile(userId, { defaultTreeId: treeId });
    await setDoc(doc(db, 'persons', userId), { defaultTreeId: treeId }, { merge: true }).catch(() => {});
};

// A being renames itself (ring 2026-09-07): the auth profile (what the session reads at sign-in)
// and the users document (what the server and the letters read) move together. The caller has
// already passed the name through domain/personName; pulses already minted keep the authorName
// they were signed with — the chain remembers what was said, by whom, as they were then called.
export const renamePerson = async (name: string): Promise<string> => {
    const user = auth.currentUser;
    if (!user) throw new Error('err_email_uid');
    await updateProfile(user, { displayName: name });
    await updateUserProfile(user.uid, { displayName: name });
    // persons/{uid} is the name every other being reads (getPersonName) — it moves too.
    await setDoc(doc(db, 'persons', user.uid), { displayName: name }, { merge: true }).catch(() => {});
    return name;
};

// Contact privacy. The canonical flag lives on users/{uid}, but we mirror it onto every
// tree the user owns because lifetrees are world-readable and the reach gate reads the
// flag straight off the target tree (no cross-user profile read required).
export const setOnlyValidatedCanReach = async (userId: string, value: boolean) => {
    await setDoc(doc(db, 'users', userId), { onlyValidatedCanReach: value, updatedAt: serverTimestamp() }, { merge: true });
    try {
        const mine = await getDocs(query(lifetreesCollection, where('anchorUid', '==', userId)));
        // A dissolved tree is no longer its keeper's to write (domain/dissolution); one refused
        // write would undo the whole batch, so it is left out.
        const living = mine.docs.filter(d => dissolvedAtMsOf(d.data().dissolvedAt) === null);
        if (living.length) {
            const batch = writeBatch(db);
            living.forEach(d => batch.update(d.ref, { onlyValidatedCanReach: value }));
            await batch.commit();
        }
    } catch (e) {
        console.warn('Failed to mirror onlyValidatedCanReach onto trees', e);
    }
};

export const deleteUserAccount = async (heirUid?: string) => {
    const user = auth.currentUser;
    if (!user) throw new Error('err_no_identity');
    // Server-side (deleteMyAccount CF): the content, profile and Auth user are removed in order
    // with admin rights — so a stale login can't leave a half-deleted account behind (docs gone,
    // Auth user stranded), the way the old client-first delete did. Then sign out locally.
    // `heirUid` is the last spend's chosen heir (ring 2026-07-21): who receives the departing
    // light, through the prism; absent, it dissolves into the communities' (or node's) glow.
    const fn = httpsCallable(functions, 'deleteMyAccount');
    await fn({ heirUid: heirUid || null });
    await firebaseSignOut(auth).catch(() => undefined);
}

export const checkAndIncrementAiUsage = async (type: 'text' | 'image'): Promise<boolean> => {
    const user = auth.currentUser;
    if (!user) return false;
    const userRef = doc(db, 'users', user.uid);
    try {
        await runTransaction(db, async (t) => {
            const docSnap = await t.get(userRef);
            if (!docSnap.exists()) throw new Error('err_profile_not_found');
            const data = docSnap.data();
            const now = Date.now();
            // Reset when the calendar day (local) differs. Comparing the full date — not just
            // getDate() (day-of-month) — so a limit hit on e.g. the 5th doesn't stay stuck until
            // the 5th of the NEXT month; any two same-numbered days a month apart used to collide.
            const isSameDay = new Date(data.lastAiReset || 0).toDateString() === new Date(now).toDateString();
            let textCount = data.dailyAiText || 0;
            let imageCount = data.dailyAiImage || 0;
            if (!isSameDay) { textCount = 0; imageCount = 0; }
            if (type === 'text') {
                if (textCount >= 21) throw new Error('err_oracle_limit');
                textCount++;
            } else {
                if (imageCount >= 3) throw new Error('err_vision_limit');
                imageCount++;
            }
            t.update(userRef, { dailyAiText: textCount, dailyAiImage: imageCount, lastAiReset: now });
        });
        return true;
    } catch (e) { throw e; }
}

export const triggerSystemEmail = async (to: string, subject: string, text: string, userId?: string, opts?: { ctaUrl?: string; ctaLabel?: string }) => {
    const effectiveUid = userId || auth.currentUser?.uid;
    if (!effectiveUid) throw new Error('err_email_uid');

    // The branded HTML shell + CTA button are composed server-side (sendSystemEmail) from this
    // plain text and an optional CTA — the client no longer sends raw HTML.
    try {
        const sendEmailFn = httpsCallable(functions, 'sendSystemEmail');
        // The door this hand stands at, so the sender may speak for the place (charter mailFromOf).
        return await sendEmailFn({ to: [to], subject, text, ctaUrl: opts?.ctaUrl, ctaLabel: opts?.ctaLabel, domain: window.location.hostname });
    } catch (e) {
        console.error("Email trigger failed:", e);
        throw e;
    }
}

export const sendInvite = async (targetEmail: string, customMessage: string, userId: string, inviteLink: string) => {
    const userRef = doc(db, 'users', userId);
    await runTransaction(db, async (t) => {
        const userDoc = await t.get(userRef);
        if (!userDoc.exists()) throw new Error('err_profile_not_found');
        const currentInvites = userDoc.data().invitesRemaining || 0;
        if (currentInvites <= 0) throw new Error('err_no_invites');
        t.update(userRef, { invitesRemaining: currentInvites - 1 });
    });
    await triggerSystemEmail(targetEmail, "You have been invited to lightseed", `${customMessage ? `"${customMessage}"\n\n` : ""}You have been invited to join the lightseed network. Join here: ${inviteLink}`, userId);
}

export const monitorMailStatus = (docId: string, onChange: (status: unknown) => void) => {
    return onSnapshot(doc(db, 'mail', docId), (docSnap) => {
        if (docSnap.exists()) onChange(docSnap.data().delivery);
    }, (error) => {
        if (error.code === 'permission-denied') onChange({ state: 'ERROR', error: 'Permission denied' });
    });
}

// THE LETTER OF A PLACE (ring 2026-09-08, domain/newsletter): a subscription is stamped with
// the place it was made at — the host community's canonical domain — under one document per
// (place, address). Public signup (the footer) and the profile toggle write the same shape, so
// the send filter (active, domain) and the one-click unsubscribe (by token) find them alike.
export const subscribeToNewsletter = async (email: string, place: string) => {
    if (!isSubscriberEmail(email)) throw new Error('err_email_invalid');
    const domain = normalizePlaceDomain(place);
    if (!domain) throw new Error('err_email_invalid');
    return setDoc(doc(db, 'subscriptions', subscriptionIdOf(domain, email)), {
        email: normalizeSubscriberEmail(email),
        domain,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    }, { merge: true });
};

export const setNewsletterSubscription = async (uid: string, email: string, subscribe: boolean, place: string) => {
    const userRef = doc(db, 'users', uid);
    const domain = normalizePlaceDomain(place);
    const subRef = doc(db, 'subscriptions', subscriptionIdOf(domain, email));
    const normalizedEmail = normalizeSubscriberEmail(email);

    // The profile mirrors its places: newsletterPlaces[domain]. The legacy boolean stays for
    // the node's own letter, which is what it always meant.
    await setDoc(userRef, { newsletterPlaces: { [domain]: subscribe }, ...(domain === charter.domain ? { newsletterSubscribed: subscribe } : {}) }, { merge: true });

    if (subscribe) {
        await setDoc(subRef, {
            uid,
            email: normalizedEmail,
            domain,
            active: true,
            updatedAt: serverTimestamp(),
            createdAt: serverTimestamp(),
        }, { merge: true });
    } else {
        await setDoc(subRef, {
            uid,
            email: normalizedEmail,
            active: false,
            updatedAt: serverTimestamp(),
        }, { merge: true });
    }

    try {
        await triggerSystemEmail(
            email,
            subscribe ? "Newsletter subscription confirmed" : "Newsletter unsubscribed",
            subscribe
                ? "You are now subscribed to the lightseed newsletter. We will send you updates from the network."
                : "You have been unsubscribed from the lightseed newsletter. You can subscribe again anytime from your profile.",
            uid
        );
    } catch (e) {
        console.warn('Newsletter confirmation email failed', e);
    }
};


const fetchNewsletterChanges = async <T>(
    collectionRef: Query, lastSentAt: Timestamp | null, mapper: (doc: QueryDocumentSnapshot) => T,
    sieve?: (items: T[]) => T[], domain?: string,
) => {
    // A sieve (excludeBedTrees) runs BEFORE the newest-N slice: over-fetch head-room so the
    // rows it removes never occupy digest slots — a burst of new beds must not displace
    // real trees from the digest. A PLACE's letter digests the place's own beings (domain).
    const fetchLimit = sieve ? NEWSLETTER_DIGEST_SIZE * 6 : NEWSLETTER_DIGEST_SIZE;
    const scope = domain ? [where('domain', '==', domain)] : [];
    const q = lastSentAt
        ? query(collectionRef, ...scope, where('createdAt', '>', lastSentAt), orderBy('createdAt', 'desc'), limit(fetchLimit))
        : query(collectionRef, ...scope, orderBy('createdAt', 'desc'), limit(fetchLimit));

    const snap = await getDocs(q);
    const items = snap.docs.map(mapper);
    return (sieve ? sieve(items) : items).slice(0, NEWSLETTER_DIGEST_SIZE);
};

export const getNewsletterDraftData = async (place: { id: string; domain?: string; newsletterLastSentAt?: unknown } | null) => {
    // The place's own last letter (communities/{id}.newsletterLastSentAt, server-stamped); the
    // node's legacy stamp (config/newsletter) stands in for the node until its next letter.
    let lastSentAt: Timestamp | null = ((place?.newsletterLastSentAt as Timestamp | undefined) ?? null);
    if (!lastSentAt && (!place?.domain || place.domain === charter.domain)) {
        try {
            const configSnap = await getDoc(newsletterConfigRef);
            lastSentAt = (configSnap.exists() ? ((configSnap.data() as { lastSentAt?: Timestamp | null }).lastSentAt ?? null) : null) || null;
        } catch (e) {
            console.warn('Newsletter config read skipped', e);
        }
    }
    const domain = place?.domain;

    const [trees, visions, pulses] = await Promise.all([
        // Beds are furniture, not forest — the digest of new trees never names one, and the
        // sieve runs before the slice so beds cannot displace real trees (domain/bed.ts).
        fetchNewsletterChanges(lifetreesCollection, lastSentAt, (d) => (mapDoc(d) as Lifetree), excludeBedTrees, domain),
        fetchNewsletterChanges(visionsCollection, lastSentAt, (d) => (mapDoc(d) as Vision), undefined, domain),
        fetchNewsletterChanges(pulsesCollection, lastSentAt, (d) => (mapDoc(d) as Pulse), undefined, domain),
    ]);

    return { lastSentAt, trees, visions, pulses };
};

// Newsletter — sent server-side through Resend (batched, with one-click unsubscribe + footer),
// so it scales and is compliant. The Cloud Function gates to staff and stamps config/newsletter.
export const sendNewsletter = async ({ subject, html, communityId }: { subject: string; html: string; communityId: string }) => {
    const fn = httpsCallable(functions, 'sendNewsletterEmails');
    const res = await fn({ subject, html, communityId });
    return (res.data as { sent?: number } | undefined)?.sent ?? 0;
};

// Admin: delete a user (their data + Auth record) via a staff-only Cloud Function. Handy for
// re-testing onboarding. Returns the per-collection counts removed.
export const deleteUserAsAdmin = async (uid: string): Promise<{ deleted: boolean }> => {
    const fn = httpsCallable(functions, 'deleteUserAsAdmin');
    const res = await fn({ uid });
    return res.data as { deleted: boolean };
};

export type AdminUserRow = { uid: string; email: string | null; displayName: string; createdAt: number | null; isSuperAdmin: boolean };

// Admin: browse users (staff-only Cloud Function) — the roster behind the deletion tool.
export const listUsersAsAdmin = async (): Promise<AdminUserRow[]> => {
    const fn = httpsCallable(functions, 'listUsersAsAdmin');
    const res = await fn({});
    return ((res.data as { users?: AdminUserRow[] } | undefined)?.users || []);
};


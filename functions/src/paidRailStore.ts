// paidRailStore.ts — THE ORIGIN'S STORE for the paid membership (ring 2026-12-13). The law is
// src/domain/paidMembership (compiled into this build, like every law); this file is only where
// that law's notes are kept on Firestore. It takes the database as an argument and imports no
// function runtime, so the living suite can drive the SAME store against the emulator.
//
// Three collections, all written here and nowhere else (rules: write false on each):
//   memberships/{communityId__uid}   the standing, readable by the member, the community's keepers, staff
//   membershipPayments/{invoiceId}   one record per paid invoice, same readers
//   membershipRail/{…}               the rail's ids for the above: read by no client at all
//     checkout__{sessionId}      whose payment page this node opened (uid, community, level, amount)
//     subscription__{id}         whose standing a subscription is, and the rail's customer for it
//     standing__{membershipId}   which subscription the standing rests on, when it was last read, the open page
//                                (kept until what it paid for is settled: closePage)
//     customer__{uid}            the rail's customer for the being, reused at the next checkout
//     portal                     the rail's settings for the payment page
import type { Firestore } from "firebase-admin/firestore";
import {
    isPaidLevel, paidMembershipId,
    type PaidFacts, type PaidMembership, type PaidPayment, type RailMapping, type RailStanding, type RailStore,
} from "../../src/domain/paidMembership";

export const MEMBERSHIPS = "memberships";
export const MEMBERSHIP_PAYMENTS = "membershipPayments";
export const MEMBERSHIP_RAIL = "membershipRail";
export const MEMBERSHIP_CONFIG = "config/membership";

type Data = Record<string, unknown> | undefined;
const text = (v: unknown): string => (typeof v === "string" ? v : "");
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);

const mappingOf = (d: Data): RailMapping | null => {
    if (!d || !text(d.uid) || !text(d.communityId) || !isPaidLevel(d.level) || typeof d.amountCents !== "number") return null;
    return { uid: text(d.uid), communityId: text(d.communityId), level: d.level, amountCents: d.amountCents };
};

// The standing as the law holds it: the readable record AND the rail's note for it, or nothing.
const standingOf = (id: string, membership: Data, note: Data): RailStanding | null => {
    const subscriptionId = text(note?.subscriptionId);
    if (!membership || !subscriptionId || !isPaidLevel(membership.level)) return null;
    const status = membership.status === "active" || membership.status === "past_due" ? membership.status : "ended";
    const record: PaidMembership = {
        id, communityId: text(membership.communityId), uid: text(membership.uid), level: membership.level, status,
        amountCents: num(membership.amountCents), currency: text(membership.currency), periodEndMs: num(membership.periodEndMs),
        renews: membership.renews === true, sinceMs: num(membership.sinceMs), updatedAtMs: num(membership.updatedAtMs),
    };
    return { membership: record, subscriptionId, readAtMs: num(note?.readAtMs) };
};

export const firestoreRailStore = (db: Firestore): RailStore => {
    const rail = (id: string) => db.collection(MEMBERSHIP_RAIL).doc(id);
    const standingRef = (membershipId: string) => rail(`standing__${membershipId}`);
    const membershipRef = (membershipId: string) => db.collection(MEMBERSHIPS).doc(membershipId);
    const eachOf = async (collection: string, uid: string, act: (batch: FirebaseFirestore.WriteBatch, ref: FirebaseFirestore.DocumentReference) => void) => {
        const found = await db.collection(collection).where("uid", "==", uid).get();
        for (let i = 0; i < found.docs.length; i += 400) {
            const batch = db.batch();
            found.docs.slice(i, i + 400).forEach((d) => act(batch, d.ref));
            await batch.commit();
        }
    };

    return {
        async facts(uid, communityId): Promise<PaidFacts> {
            const id = paidMembershipId(communityId, uid);
            const [plan, community, member, keeper, membership, note, customer] = await Promise.all([
                db.doc(MEMBERSHIP_CONFIG).get(),
                db.collection("communities").doc(communityId).get(),
                db.collection("links").doc(`${uid}__member__${communityId}`).get(),
                db.collection("links").doc(`${uid}__keeper__${communityId}`).get(),
                membershipRef(id).get(), standingRef(id).get(), rail(`customer__${uid}`).get(),
            ]);
            const c = community.data();
            const standing = standingOf(id, membership.data(), note.data());
            // The payment page of a standing is opened for the customer its subscription belongs to.
            const ofStanding = standing ? text((await rail(`subscription__${standing.subscriptionId}`).get()).data()?.customerId) : "";
            return {
                nodePlan: plan.data(),
                // A community with no true name has no door to return to: it is not offered here.
                community: c && text(c.lid) ? {
                    id: communityId, lid: text(c.lid), name: text(c.name), plan: c.membership,
                    doors: Array.isArray(c.domainAliases) ? c.domainAliases.filter((d): d is string => typeof d === "string") : [],
                } : null,
                admitted: !!c && (member.exists || keeper.exists || c.anchorUid === uid),
                standing,
                customerId: ofStanding || text(customer.data()?.customerId) || null,
                openSessionId: text(note.data()?.openSessionId) || null,
            };
        },

        async noteCheckout(n) {
            const id = paidMembershipId(n.communityId, n.uid);
            const batch = db.batch();
            batch.set(rail(`checkout__${n.sessionId}`), { kind: "checkout", uid: n.uid, communityId: n.communityId, level: n.level, amountCents: n.amountCents, atMs: n.atMs });
            batch.set(standingRef(id), { kind: "standing", uid: n.uid, communityId: n.communityId, openSessionId: n.sessionId }, { merge: true });
            await batch.commit();
        },

        async checkoutOf(sessionId) { return mappingOf((await rail(`checkout__${sessionId}`).get()).data()); },
        async subscriptionOf(subscriptionId) { return mappingOf((await rail(`subscription__${subscriptionId}`).get()).data()); },

        async bindSubscription(subscriptionId, customerId, m) {
            const batch = db.batch();
            batch.set(rail(`subscription__${subscriptionId}`), { kind: "subscription", subscriptionId, ...m, ...(customerId ? { customerId } : {}) }, { merge: true });
            if (customerId) batch.set(rail(`customer__${m.uid}`), { kind: "customer", uid: m.uid, customerId });
            await batch.commit();
        },

        // Only the page still noted is closed: a late word about an earlier page leaves a newer one noted.
        async closePage(sessionId, m) {
            const ref = standingRef(paidMembershipId(m.communityId, m.uid));
            await db.runTransaction(async (t) => { if (text((await t.get(ref)).data()?.openSessionId) === sessionId) t.set(ref, { openSessionId: null }, { merge: true }); });
        },

        async openPagesOf(uid) {
            const found = await db.collection(MEMBERSHIP_RAIL).where("uid", "==", uid).get();
            return found.docs.map((d) => d.data()).filter((d) => d.kind === "standing").map((d) => text(d.openSessionId)).filter(Boolean);
        },

        async settle(membershipId, judge) {
            await db.runTransaction(async (t) => {
                const [membership, note] = await Promise.all([t.get(membershipRef(membershipId)), t.get(standingRef(membershipId))]);
                const next = judge(standingOf(membershipId, membership.data(), note.data()));
                if (!next) return;
                const { id: _id, ...record } = next.membership;
                t.set(membershipRef(membershipId), record);
                t.set(standingRef(membershipId), { kind: "standing", uid: record.uid, communityId: record.communityId, subscriptionId: next.subscriptionId, readAtMs: next.readAtMs }, { merge: true });
            });
        },

        // Merged, so a mark already on the record (a refund, a dispute) survives the invoice being heard again.
        async savePayment(p: PaidPayment) {
            const { id, ...record } = p;
            await db.collection(MEMBERSHIP_PAYMENTS).doc(id).set(record, { merge: true });
        },

        async markPayment(invoiceId, patch) {
            const ref = db.collection(MEMBERSHIP_PAYMENTS).doc(invoiceId);
            await db.runTransaction(async (t) => { if ((await t.get(ref)).exists) t.set(ref, patch, { merge: true }); });
        },

        async portalConfig() { return text((await rail("portal").get()).data()?.configurationId) || null; },
        async savePortalConfig(id) { await rail("portal").set({ kind: "portal", configurationId: id }); },

        async subscriptionsOf(uid) {
            const found = await db.collection(MEMBERSHIP_RAIL).where("uid", "==", uid).get();
            return found.docs.map((d) => d.data()).filter((d) => d.kind === "subscription").map((d) => text(d.subscriptionId)).filter(Boolean);
        },

        // The standings and every id of the rail's go; the payments stay as the ledger of what was
        // received, with no being named on them.
        async forget(uid) {
            await eachOf(MEMBERSHIPS, uid, (batch, ref) => batch.delete(ref));
            await eachOf(MEMBERSHIP_RAIL, uid, (batch, ref) => batch.delete(ref));
            await eachOf(MEMBERSHIP_PAYMENTS, uid, (batch, ref) => batch.set(ref, { uid: "", membershipId: "" }, { merge: true }));
        },
    };
};

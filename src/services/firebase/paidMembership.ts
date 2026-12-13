import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { isPaidLevel, paidMembershipId, paidPlanDraft, type PaidLevel, type PaidMembership, type PaidPayment } from '../../domain/paidMembership';
import { db, functions } from './core';

// THE PAID MEMBERSHIP, FROM THE SHELL (domain/paidMembership, ring 2026-12-13). The shell reads
// the plan and the standings and asks for the rail's pages; it never writes a standing and never
// names an amount to charge (rules: write false on memberships, membershipPayments,
// membershipRail; functions/src/paidMembership reads the amount through the law).
//   getNodePaidPlan / setNodePaidPlan   config/membership: world-readable, staff-written
//   setCommunityPaidPlan                the community's own `membership` field: its keepers'
//   getMyPaidMembership                 the being's own standing in one community (or null)
//   getPaidMembersOf / getPaidPaymentsOf  a kept community's standings and its ledger
//   startPaidMembership / managePaidMembership  the address of the rail's page to go to
//   refreshPaidMembership               asks the node to ask the rail again (the way back)
// A refusal arrives as an Error whose message is a dictionary key.

export type PaidPlanDraft = ReturnType<typeof paidPlanDraft>;

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const membershipOf = (id: string, d: Record<string, unknown>): PaidMembership | null => {
    if (!isPaidLevel(d.level)) return null;
    return {
        id, communityId: String(d.communityId || ''), uid: String(d.uid || ''), level: d.level,
        status: d.status === 'active' || d.status === 'past_due' ? d.status : 'ended',
        amountCents: num(d.amountCents), currency: String(d.currency || ''), periodEndMs: num(d.periodEndMs),
        renews: d.renews === true, sinceMs: num(d.sinceMs), updatedAtMs: num(d.updatedAtMs),
    };
};
const paymentOf = (id: string, d: Record<string, unknown>): PaidPayment | null => {
    if (!isPaidLevel(d.level)) return null;
    return {
        id, membershipId: String(d.membershipId || ''), communityId: String(d.communityId || ''), uid: String(d.uid || ''), level: d.level,
        amountCents: num(d.amountCents), currency: String(d.currency || ''), paidAtMs: num(d.paidAtMs),
        ...(typeof d.refundedCents === 'number' ? { refundedCents: d.refundedCents } : {}),
        ...(typeof d.disputedAtMs === 'number' ? { disputedAtMs: d.disputedAtMs } : {}),
        ...(typeof d.warnedAtMs === 'number' ? { warnedAtMs: d.warnedAtMs } : {}),
    };
};
const present = <T>(v: T | null): v is T => v !== null;

// The node's plan as stored (the law reads it: nodePaidPlanOf); null when the keeper never set one.
export const getNodePaidPlan = async (): Promise<unknown> => {
    const snap = await getDoc(doc(db, 'config', 'membership'));
    return snap.exists() ? snap.data() : null;
};
export const setNodePaidPlan = async (draft: PaidPlanDraft): Promise<void> => { await setDoc(doc(db, 'config', 'membership'), draft); };
export const setCommunityPaidPlan = async (communityId: string, draft: PaidPlanDraft): Promise<void> => {
    await updateDoc(doc(db, 'communities', communityId), { membership: draft, updatedAt: serverTimestamp() });
};

export const getMyPaidMembership = async (communityId: string, uid: string): Promise<PaidMembership | null> => {
    const snap = await getDoc(doc(db, 'memberships', paidMembershipId(communityId, uid)));
    return snap.exists() ? membershipOf(snap.id, snap.data()) : null;
};
export const getPaidMembersOf = async (communityId: string): Promise<PaidMembership[]> =>
    (await getDocs(query(collection(db, 'memberships'), where('communityId', '==', communityId)))).docs.map(d => membershipOf(d.id, d.data())).filter(present);
export const getPaidPaymentsOf = async (communityId: string): Promise<PaidPayment[]> =>
    (await getDocs(query(collection(db, 'membershipPayments'), where('communityId', '==', communityId)))).docs.map(d => paymentOf(d.id, d.data())).filter(present);

const call = async <I, R>(name: string, data: I): Promise<R> => (await httpsCallable<I, R>(functions, name)(data)).data;
export const startPaidMembership = async (communityId: string, level: PaidLevel): Promise<string> =>
    (await call<{ communityId: string; level: PaidLevel }, { url: string }>('startPaidMembership', { communityId, level })).url;
export const managePaidMembership = async (communityId: string): Promise<string> =>
    (await call<{ communityId: string }, { url: string }>('managePaidMembership', { communityId })).url;
export const refreshPaidMembership = async (communityId: string): Promise<string> =>
    (await call<{ communityId: string }, { said: string }>('refreshPaidMembership', { communityId })).said;

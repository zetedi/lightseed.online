// THE PAID MEMBERSHIP ON THIS SOIL (ring 2026-12-13): the same readings and asks the Firebase
// backend offers (../firebase/paidMembership), spoken to the node's own hands. The plan rests in
// the document door (config/membership, the community's own `membership` field); the standings
// and the rail's pages are the membership command's — POST /v1/membership/command
// (seed/api/paidMembership.mjs over seed/schema/083), where the shared law judges. A refusal
// arrives as an Error whose message is a dictionary key, as on the origin.
import type * as F from '../firebase/paidMembership';
import type { PaidMembership, PaidPayment } from '../../domain/paidMembership';
import { session } from './core';
import { docGet, docCommand, serverTime } from './docs';

export type { PaidPlanDraft } from '../firebase/paidMembership';

export const getNodePaidPlan: typeof F.getNodePaidPlan = async () => docGet('config', 'membership');
export const setNodePaidPlan: typeof F.setNodePaidPlan = async (draft) => {
    await docCommand({ action: 'set', collection: 'config', id: 'membership', data: { ...draft } });
};
export const setCommunityPaidPlan: typeof F.setCommunityPaidPlan = async (communityId, draft) => {
    await docCommand({ action: 'update', collection: 'communities', id: communityId, patch: { membership: draft, updatedAt: serverTime() } });
};

export const getMyPaidMembership: typeof F.getMyPaidMembership = async (communityId) =>
    ((await session.paidCommand({ action: 'mine', communityId })) as { membership: PaidMembership | null }).membership ?? null;
const ofCommunity = async (communityId: string) =>
    (await session.paidCommand({ action: 'of_community', communityId })) as { memberships: PaidMembership[]; payments: PaidPayment[] };
export const getPaidMembersOf: typeof F.getPaidMembersOf = async (communityId) => (await ofCommunity(communityId)).memberships;
export const getPaidPaymentsOf: typeof F.getPaidPaymentsOf = async (communityId) => (await ofCommunity(communityId)).payments;

export const startPaidMembership: typeof F.startPaidMembership = async (communityId, level) =>
    ((await session.paidCommand({ action: 'start', communityId, level })) as { url: string }).url;
export const managePaidMembership: typeof F.managePaidMembership = async (communityId) =>
    ((await session.paidCommand({ action: 'manage', communityId })) as { url: string }).url;
export const refreshPaidMembership: typeof F.refreshPaidMembership = async (communityId) =>
    ((await session.paidCommand({ action: 'refresh', communityId })) as { said: string }).said;

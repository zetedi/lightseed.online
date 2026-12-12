// A TREE DISSOLVES ON THIS SOIL (2026-12-11): the same five acts the Firebase backend offers
// (../firebase/dissolution), spoken to the node's own hands — POST /v1/dissolution/command
// (seed/api/dissolution.mjs over seed/schema/079), where the shared law (domain/dissolution) is
// judged under locks.
import type * as F from '../firebase/dissolution';
import { session } from './core';

export type { DissolutionStanding, DissolutionSealed } from '../firebase/dissolution';

export const openDissolution: typeof F.openDissolution = (treeId, into, reason) =>
    session.dissolutionCommand({ action: 'open', treeId, into, reason }) as Promise<F.DissolutionStanding>;
export const consentDissolution: typeof F.consentDissolution = (treeId) =>
    session.dissolutionCommand({ action: 'consent', treeId }) as Promise<F.DissolutionStanding>;
export const acceptDissolution: typeof F.acceptDissolution = (treeId) =>
    session.dissolutionCommand({ action: 'accept', treeId }) as Promise<F.DissolutionStanding>;
export const withdrawDissolution: typeof F.withdrawDissolution = async (treeId) => { await session.dissolutionCommand({ action: 'withdraw', treeId }); };
export const sealDissolution: typeof F.sealDissolution = (treeId) =>
    session.dissolutionCommand({ action: 'seal', treeId }) as Promise<F.DissolutionSealed>;

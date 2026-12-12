import { httpsCallable } from 'firebase/functions';
import type { DissolveReason, DissolvingIntent } from '../../domain/dissolution';
import { functions } from './core';

// A TREE DISSOLVES, FROM THE SHELL (domain/dissolution, 2026-12-11). Every act is the server's
// (functions/src/dissolution.ts); the shell only asks, and every refusal comes back as a
// dictionary key.
//   openDissolution     a keeper names where (a tree, or null for the wind) and why; their yes is the first;
//   consentDissolution  another keeper of the tree says their own yes;
//   acceptDissolution   a keeper of the receiving tree says yes;
//   withdrawDissolution any keeper of either tree stops it, whole;
//   sealDissolution     a keeper of the dissolving tree, seventy-two hours after the last yes.
// What stands after an act: the intent as the tree now holds it, and the moment the seal opens
// (null while a yes is still missing).
export interface DissolutionStanding { dissolving: DissolvingIntent; readyAtMs: number | null }
export interface DissolutionSealed { dissolved: true; into: string | null; dissolvedPulseId: string; carrierPulseId: string | null }

const call = async <R>(name: string, data: Record<string, unknown>): Promise<R> => (await httpsCallable<Record<string, unknown>, R>(functions, name)(data)).data;

export const openDissolution = (treeId: string, into: string | null, reason: DissolveReason): Promise<DissolutionStanding> =>
    call<DissolutionStanding>('openDissolution', { treeId, into, reason });
export const consentDissolution = (treeId: string): Promise<DissolutionStanding> => call<DissolutionStanding>('consentDissolution', { treeId });
export const acceptDissolution = (treeId: string): Promise<DissolutionStanding> => call<DissolutionStanding>('acceptDissolution', { treeId });
export const withdrawDissolution = async (treeId: string): Promise<void> => { await call('withdrawDissolution', { treeId }); };
export const sealDissolution = (treeId: string): Promise<DissolutionSealed> => call<DissolutionSealed>('sealDissolution', { treeId });

// THE INDEPENDENT NODE'S HAND for stays — the mirror of ../firebase/stays.ts (rings 2026-11-01/02).
// A stay is a request to sleep in a bed: the guest writes it through the document door (the law
// binds the host to the bed's keeper), the host answers with a status, and the node's occupancy
// mirror (migrations 051, 077) publishes the identity-free nights on every bed of the stay's unit
// (domain/bedUnit) or refuses: stay_overlaps, stay_unit_changed.
import type * as F from '../firebase/stays';
import { docAll, docCommand, serverTime } from './docs';
import { nightsBetween, type Stay } from '../../domain/stay';
import { uuidv7 } from '../../utils/id';
import { stayEventMark } from '../../domain/eventStay';

export const requestStay: typeof F.requestStay = async (bed, guest, draft) => {
    const born = await docCommand({ action: 'create', collection: 'stays', data: {
        lid: uuidv7(), bedId: bed.id, bedName: bed.name || '', ...(draft.unit ? { unit: draft.unit } : {}), ...(stayEventMark(draft.event) ?? {}), lightHouseId: bed.lightHouseId || '', uid: guest.uid, guestName: guest.name || '',
        guestTreeId: guest.tree?.id || '', guestTreeName: guest.tree?.name || '', guestTreeGrowthUrl: guest.tree?.growthUrl || '',
        hostUid: bed.anchorUid, fromDate: draft.fromDate, toDate: draft.toDate, nights: nightsBetween(draft.fromDate, draft.toDate),
        note: draft.note || '', status: 'requested', createdAt: serverTime(),
    } });
    return born.id;
};
export const readBedOccupancy: typeof F.readBedOccupancy = async (bedId) =>
    (await docAll<{ id: string; fromDate?: string; toDate?: string }>('lifetree_occupancy', { parent: bedId })).map(x => ({ id: x.id, fromDate: x.fromDate || '', toDate: x.toDate || '' }));
export const getStaysForHost: typeof F.getStaysForHost = (hostUid, lightHouseId) => docAll<Stay>('stays', { where: { hostUid, ...(lightHouseId ? { lightHouseId } : {}) } });
export const getMyStays: typeof F.getMyStays = (uid, lightHouseId) => docAll<Stay>('stays', { where: { uid, ...(lightHouseId ? { lightHouseId } : {}) } });
export const setStayStatus: typeof F.setStayStatus = async (stayId, status) => {
    await docCommand({ action: 'update', collection: 'stays', id: stayId, patch: { status, updatedAt: serverTime() } });
};
export const withdrawStay: typeof F.withdrawStay = async (stayId) => { await docCommand({ action: 'delete', collection: 'stays', id: stayId }); };

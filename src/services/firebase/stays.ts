import { addDoc, collection, getDocs, query, serverTimestamp, where, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db, mapDoc } from './core';
import { uuidv7 } from '../../utils/id';
import { nightsBetween, type Stay, type StayStatus } from '../../domain/stay';
import type { Lifetree } from '../../types';
import type { AskedUnit } from '../../domain/bedUnit';
import { stayEventMark } from '../../domain/eventStay';

// Stays — a request to sleep in a specific BED (housed or loose). The stay denormalises the
// bed's keeper (hostUid) and the guest's chosen face (guestTree*) so the rules, the keeper's
// inbox, and the reservation card all stand on plain fields — the host can't read the guest's
// private profile. Availability itself is public and identity-free: it lives in the bed's
// occupancy subcollection, written by the Cloud Function when the keeper accepts.

const staysCollection = collection(db, 'stays');

export const requestStay = async (
    bed: Lifetree,
    guest: { uid: string; name?: string; tree?: { id: string; name?: string; growthUrl?: string } },
    // `unit`: the unit asked for when it is more than the bed alone (domain/bedUnit unitToAsk).
    // `event`: the gathering this bed is asked with (domain/eventStay stayEventMark) — the stay
    // remembers its id and, for a public gathering alone, its title: the guest's word.
    draft: { fromDate: string; toDate: string; note?: string; unit?: AskedUnit; event?: { id: string; title?: string; visibility?: string } },
): Promise<string> => {
    const ref = await addDoc(staysCollection, {
        lid: uuidv7(),
        bedId: bed.id,
        bedName: bed.name || '',
        ...(draft.unit ? { unit: draft.unit } : {}),
        ...(stayEventMark(draft.event) ?? {}),
        lightHouseId: bed.lightHouseId || '', // '' for a loose bed
        uid: guest.uid,
        guestName: guest.name || '',
        guestTreeId: guest.tree?.id || '',
        guestTreeName: guest.tree?.name || '',
        guestTreeGrowthUrl: guest.tree?.growthUrl || '',
        hostUid: bed.anchorUid, // the rules verify this equals the bed's anchorUid
        fromDate: draft.fromDate,
        toDate: draft.toDate,
        nights: nightsBetween(draft.fromDate, draft.toDate),
        note: draft.note || '',
        status: 'requested',
        createdAt: serverTimestamp(),
    });
    return ref.id;
};

// PUBLIC availability — the bed's accepted date-ranges, no identity. Any signed-in being may
// read this to see busy/free nights; the full stays stay host/guest-only. Each range carries
// the id of the stay that holds it (the entry's own id, as public as the entry): a stay of a
// room or a double holds the same nights on every bed of its unit (domain/bedUnit), and by the
// id a stay is told from the others — it names no one.
export const readBedOccupancy = async (bedId: string): Promise<{ id: string; fromDate: string; toDate: string }[]> =>
    (await getDocs(collection(db, 'lifetrees', bedId, 'occupancy'))).docs.map(d => {
        const x = d.data() as { fromDate?: string; toDate?: string };
        return { id: d.id, fromDate: x.fromDate || '', toDate: x.toDate || '' };
    });

// The keeper's whole-inbox view across all their beds (hostUid makes the query provable).
export const getStaysForHost = async (hostUid: string, lightHouseId?: string): Promise<Stay[]> => {
    const q = lightHouseId
        ? query(staysCollection, where('hostUid', '==', hostUid), where('lightHouseId', '==', lightHouseId))
        : query(staysCollection, where('hostUid', '==', hostUid));
    return (await getDocs(q)).docs.map(d => (mapDoc(d) as Stay));
};

// The guest's own requests across a house (kept for the guest's stay list).
export const getMyStays = async (uid: string, lightHouseId?: string): Promise<Stay[]> => {
    const q = lightHouseId
        ? query(staysCollection, where('uid', '==', uid), where('lightHouseId', '==', lightHouseId))
        : query(staysCollection, where('uid', '==', uid));
    return (await getDocs(q)).docs.map(d => (mapDoc(d) as Stay));
};

export const setStayStatus = (stayId: string, status: StayStatus) =>
    updateDoc(doc(db, 'stays', stayId), { status, updatedAt: serverTimestamp() });

export const withdrawStay = (stayId: string) => deleteDoc(doc(db, 'stays', stayId));

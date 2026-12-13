import { useEffect, useMemo, useState } from 'react';
import { useSession } from '../contexts/SessionContext';
import { graphStore } from '../services/store';
import { getAllLightHouses, getLightHousesByDomain } from '@backend/trees';
import { canViewLightHouse, type LightHouse } from '../domain/lightHouse';
import { useRefreshSignal } from './useRefreshSignal';

// The Light Houses THIS viewer may see, scoped like the trees: a community domain shows its
// own, while a reflecting view (domain null) shows them all. One source for the map markers AND the forest
// grid cards: fetch what the rules allow (public-only when signed out), then gate per-doc
// with canViewLightHouse using the viewer's member links.

// The signed-out reader's member communities: one empty set, so its identity never changes.
const NO_COMMUNITIES = new Set<string>();

// The same houses, with whether THIS reading is in (`ready`): the viewer's member links were
// read and the houses fetched for this scope. Before that the list is empty or the one before
// — a face that must not say "none" while the houses are still on their way asks here
// (hooks/useGatheringBeds). A read that failed is ready too — it has nothing more to bring —
// and says so (`failed`), so "none" is never said of what could not be read.
export const useVisibleLightHousesReading = (domain: string | null, refreshKey = 0, publicOnly = false): { houses: LightHouse[]; ready: boolean; failed: boolean } => {
    const { lightseed, isAdmin, isSuperAdmin } = useSession();
    const viewerUid = lightseed?.uid;
    const signal = useRefreshSignal(['lightHouses']);

    // The member links of the viewer they were read for; another viewer's are never handed out.
    const [members, setMembers] = useState<{ uid: string; ids: Set<string>; failed: boolean } | null>(null);
    useEffect(() => {
        if (!viewerUid) return;
        let alive = true;
        graphStore.linksFrom(viewerUid, 'member')
            .then(links => { if (alive) setMembers({ uid: viewerUid, ids: new Set(links.map(l => l.to)), failed: false }); })
            .catch(() => { if (alive) setMembers(m => (m?.uid === viewerUid ? m : { uid: viewerUid, ids: NO_COMMUNITIES, failed: true })); });
        return () => { alive = false; };
    }, [viewerUid]);
    const membersIn = !viewerUid || members?.uid === viewerUid;
    const memberCommunityIds = viewerUid && members?.uid === viewerUid ? members.ids : NO_COMMUNITIES;

    const [all, setAll] = useState<LightHouse[]>([]);
    // Belonging is LIN edges (lightHouse __shelters__ community) — one query, grouped.
    const [homesOf, setHomesOf] = useState<Map<string, string[]>>(new Map());
    // Which scope the houses above were read for.
    const fetchKey = useMemo(
        () => [domain ?? '*', viewerUid ?? '', publicOnly ? 1 : 0, refreshKey, signal, [...memberCommunityIds].sort().join(',')].join('#'),
        [domain, viewerUid, publicOnly, refreshKey, signal, memberCommunityIds],
    );
    const [read, setRead] = useState<{ key: string; failed: boolean } | null>(null);
    useEffect(() => {
        let alive = true;
        // The service reads the rule-provable UNION (public ∪ node ∪ my-community ∪ my-own); we
        // hand it the member communities already derived above so it skips a duplicate links read.
        const opts = { publicOnly: !viewerUid || publicOnly, viewerUid, memberCommunityIds: [...memberCommunityIds] };
        Promise.all([
            (domain ? getLightHousesByDomain(domain, opts) : getAllLightHouses(opts)),
            viewerUid ? graphStore.linksByRel('shelters').catch(() => []) : Promise.resolve([]),
        ])
            .then(([list, links]) => {
                if (!alive) return;
                const map = new Map<string, string[]>();
                for (const l of links) map.set(l.from, [...(map.get(l.from) || []), l.to]);
                setAll(list);
                setHomesOf(map);
                setRead({ key: fetchKey, failed: false });
            })
            .catch(() => { if (alive) setRead({ key: fetchKey, failed: true }); });
        return () => { alive = false; };
    }, [domain, refreshKey, viewerUid, signal, memberCommunityIds, publicOnly, fetchKey]);

    const houses = useMemo(
        () => all.filter(s => canViewLightHouse(
            s,
            { uid: viewerUid, isStaff: isAdmin || isSuperAdmin, memberCommunityIds },
            [...(s.communityId ? [s.communityId] : []), ...(homesOf.get(s.id) || [])],
        )),
        [all, homesOf, viewerUid, isAdmin, isSuperAdmin, memberCommunityIds],
    );
    const readIn = read?.key === fetchKey;
    return {
        houses,
        ready: membersIn && readIn,
        failed: (!!viewerUid && members?.uid === viewerUid && members.failed) || (readIn && !!read?.failed),
    };
};

export const useVisibleLightHouses = (domain: string | null, refreshKey = 0, publicOnly = false): LightHouse[] =>
    useVisibleLightHousesReading(domain, refreshKey, publicOnly).houses;

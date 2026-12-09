import { useEffect, useRef, useState } from 'react';
import { getMyPrivateTreesAt } from '@backend/trees';
import type { Alignment, Lightseed, Pulse } from '../types';
import {
  fetchAllLifetrees, fetchLifetrees, fetchPulses, fetchEventPulses, fetchOfferingPulses, fetchReachPulses, fetchVisions,
  getPendingAlignments, treesStandingIn, fetchMemberEvents, offeringsStandingIn, getMyOfferings,
} from '@backend';
import { feedLevels as feedLevelsOf, eventFeedScope, ownMergeUid, mergeMemberEvents } from '../domain/pulseVisibility';
import { dataDomainFor, reflectsInstancePublic } from '../domain/communityDoor';
import { excludeBedTrees } from '../domain/bed';
import { offeringsOfPlace } from '../domain/offeringGardens';

// The paginated forest / pulse / vision / event / reach feed and its infinite scroll. Owns `data`
// plus the cursor / loading / hasMore machinery; loadContent(reset) (re)loads the current tab,
// deduping by id when appending. The map view loads the whole forest at once (no pagination); the
// Observatory branch loads pending alignments (hence setAlignments). Extracted from App verbatim.
export function useForestFeed(params: {
  tab: string;
  viewMode: 'grid' | 'map';
  lightseed: Lightseed | null;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  setAlignments: (a: Alignment[]) => void;
  // The active node's commons setting: when it reflects the instance's public, the feed is
  // unscoped (shows every domain's public); otherwise it scopes to this place. Undefined =
  // scoped: opening reflection is always an explicit community decision.
  hostReflectsPublic?: boolean;
  // The active node's CANONICAL domain (impersonated || host community). Scoping keys on this,
  // not the raw hostname — so impersonation and alternate seed-shell hosts scope by the place
  // actually being viewed, matching how trees/pulses are tagged (plantLifetree).
  hostDomain?: string;
  // Strict scope: hide even the viewer's own off-domain trees (a "this place only" forest),
  // scoped or reflecting. See domain/community.strictScope and domain ownMergeUid.
  hostStrictScope?: boolean;
  // The active community's id: a scoped forest also shows the trees STANDING here through
  // grows_in edges (ring 2026-08-24) — they entered through the door, so even strict shows them.
  hostCommunityId?: string;
  // The host community whose MEMBERS-ONLY events this viewer may ask for (domain memberEventsPlace),
  // or null when they stand outside it (ring 2026-09-21).
  memberEventsOf?: string | null;
}) {
  const { tab, viewMode, lightseed, isSuperAdmin, isAdmin, setAlignments, hostReflectsPublic, hostDomain, hostStrictScope, hostCommunityId, memberEventsOf } = params;

  const [data, setData] = useState<any[]>([]);
  const [lastDoc, setLastDoc] = useState<any>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  // Which tab the pages in hand were read for. The feed begins again only after the tab has
  // changed, so for one render it still holds the tab before's pages and bookmark; whoever
  // reads on from the bookmark (hooks/useWholeFeed) must know whose it is.
  const [feedTab, setFeedTab] = useState<string | null>(null);
  const forestSentinelRef = useRef<HTMLDivElement>(null);
  // Only the NEWEST load may land. A reset (tab change, re-scope, a sign-in resolving) that
  // fires while an older query is still in flight used to lose the race: whichever response
  // arrived last won, so a wider, stale set could replace the fresh narrower one — items
  // appearing, then vanishing. Every await below checks it is still the newest request.
  const seqRef = useRef(0);

  const loadContent = async (reset = false) => {
    const seq = ++seqRef.current;
    const stale = () => seq !== seqRef.current;
    if (reset) {
      setData([]);
      setLastDoc(null);
      setHasMore(true);
      setFeedTab(tab);
      // Note: synergies are intentionally NOT cleared here — they're tab-independent and
      // cached, so they remain visible in the Observatory after analysing in Visions.
    }

    if (!reset && !hasMore) return;

    setLoadingMore(true);
    const currentLastDoc = reset ? undefined : lastDoc;
    const isDevHost = /localhost|127\.0\.0\.1|^192\.168\.|\.local$/.test(window.location.hostname);
    // The place being viewed: its canonical community domain (so impersonation scopes by the
    // right community), falling back to the raw hostname. Dev superadmin sees the whole network.
    const activeDomain = (isDevHost && isSuperAdmin) ? undefined : (hostDomain || window.location.hostname);
    // Commons mode: if this node reflects the instance's public, pass no domain (every feed
    // treats an absent domain as unscoped → the whole instance); otherwise scope to this node.
    // No hostname has an inherited role: absent/false is scoped; true opens the canopy.
    const reflects = reflectsInstancePublic(hostReflectsPublic);
    const currentDomain = dataDomainFor(activeDomain, hostReflectsPublic);
    // The tree feeds merge the viewer's OWN trees so a creator is never lost on a custom
    // domain; a strict, scoped node suppresses the merge. ONE derivation (domain
    // ownMergeUid) — the hand-copy era ended with the Nūr-on-Per-Auset leak.
    const feedAnchorUid = ownMergeUid(lightseed?.uid, { reflectsPublic: hostReflectsPublic, strictScope: hostStrictScope });
    // A reflecting feed requests PUBLIC only. A scoped feed keeps the viewer's ordinary
    // readable levels; reflection must never carry another place's node-visible records.
    const feedLevels = feedLevelsOf({ uid: lightseed?.uid, isStaff: isSuperAdmin || isAdmin }, { reflectsPublic: hostReflectsPublic });
    // Tree visibility levels this viewer may query (null = staff, no filter).
    const treeLevels: string[] | null = reflects
      ? ['public']
      : ((isSuperAdmin || isAdmin) ? null : (lightseed ? ['public', 'node'] : ['public']));

    try {
      if (tab === 'forest') {
        // Trees standing here through the door (grows_in) join a SCOPED forest — map and
        // grid alike; the service absorbs per-doc refusals so unseen trees stay unseen.
        const standing = (currentDomain && hostCommunityId)
          ? await treesStandingIn(hostCommunityId).catch(() => [])
          : [];
        // The viewer's own PRIVATE trees of this place — anchored, or held by a circle seat, secret
        // ones included (ring 2026-10-02): a strict face keeps out other places' trees, never this
        // place's own from its circle. Scoped feeds only; nothing private ever reflects.
        const minePrivate = (currentDomain && lightseed?.uid)
          ? await getMyPrivateTreesAt(lightseed.uid, currentDomain).catch(() => [])
          : [];
        if (stale()) return;
        const unionStanding = (items: any[]) => {
          const seen = new Set(items.map((t: any) => t.id));
          const extra = [...standing, ...minePrivate].filter(t => !seen.has(t.id) && (seen.add(t.id), true));
          return [...items, ...extra];
        };
        if (viewMode === 'map') {
          // The map shows the whole forest at once (no pagination) so every tree appears.
          // Beds are already excluded at the service layer — the guard here is the belt
          // to that braces (a bed must never reach the forest, whatever the source).
          const all = unionStanding(excludeBedTrees(await fetchAllLifetrees(currentDomain, feedAnchorUid, treeLevels)));
          if (stale()) return;
          setData(all);
          setLastDoc(null);
          setHasMore(false);
        } else {
          const res = await fetchLifetrees(currentLastDoc, currentDomain, feedAnchorUid, treeLevels);
          if (stale()) return;
          setData(prev => {
            const newItems = reset ? unionStanding(excludeBedTrees(res.items)) : excludeBedTrees(res.items);
            if (reset) return newItems;
            // Deduplicate items based on ID to prevent visual duplicates
            const existingIds = new Set(prev.map(p => p.id));
            return [...prev, ...newItems.filter(i => !existingIds.has(i.id))];
          });
          setLastDoc(res.lastDoc);
          setHasMore(!!res.lastDoc);
        }
      }
      else if (tab === 'pulses') {
        const res = await fetchPulses(currentLastDoc, currentDomain, feedLevels);
        if (stale()) return;
        setData(prev => {
          const newItems = res.items;
          if (reset) return newItems;
          const existingIds = new Set(prev.map(p => p.id));
          return [...prev, ...newItems.filter(i => !existingIds.has(i.id))];
        });
        setLastDoc(res.lastDoc);
        setHasMore(!!res.lastDoc);
      }
      else if (tab === 'events') {
        // The events tab and the home hero box derive their scope from ONE sentence
        // (domain/pulseVisibility eventFeedScope) — the banner leak taught us what two
        // hand-copies of the same law cost. anchorUid folds the viewer's OWN events in;
        // a strict scoped node suppresses it, like the trees.
        const { levels, anchorUid } = eventFeedScope(
          { uid: lightseed?.uid, isStaff: isSuperAdmin || isAdmin },
          { reflectsPublic: hostReflectsPublic, strictScope: hostStrictScope },
        );
        const res = await fetchEventPulses(currentLastDoc, currentDomain, levels, anchorUid);
        // The face's second question, on the first page only: the host's members-only events,
        // for a viewer who stands there (ring 2026-09-21).
        const members = (reset && memberEventsOf) ? await fetchMemberEvents(memberEventsOf).catch(() => [] as Pulse[]) : [];
        if (stale()) return;
        setData(prev => {
          const newItems = members.length ? mergeMemberEvents(res.items, members) : res.items;
          if (reset) return newItems;
          const existingIds = new Set(prev.map(p => p.id));
          return [...prev, ...newItems.filter(i => !existingIds.has(i.id))];
        });
        setLastDoc(res.lastDoc);
        setHasMore(!!res.lastDoc);
      }
      else if (tab === 'offerings') {
        const res = await fetchOfferingPulses(currentLastDoc, currentDomain, feedLevels);
        // THE PLACE'S OFFERINGS (ring 2026-12-08, the gardens; domain/offeringGardens offeringsOfPlace),
        // on the first page: the offerings standing in this garden (each read by its own law, so
        // a members-level one reaches a member and no one else), and the viewer's own at every
        // level — the same courtesy and the same strict silence as the trees and the events.
        const standingHere = (reset && hostCommunityId) ? await offeringsStandingIn(hostCommunityId).catch(() => [] as Pulse[]) : [];
        const mine = (reset && feedAnchorUid) ? await getMyOfferings(feedAnchorUid).catch(() => [] as Pulse[]) : [];
        if (stale()) return;
        setData(prev => {
          // A paused offering leaves the shared feed but stays visible to its own author
          // (who sees it wearing the PAUSED chip and may rewake it from its profile).
          const newItems = offeringsOfPlace(res.items as Pulse[], standingHere, mine, (p: Pulse) => p.createdAt?.toMillis?.() || 0).filter(
            (p: Pulse) => p.offeringActive !== false || p.authorId === lightseed?.uid,
          );
          if (reset) return newItems;
          const existingIds = new Set(prev.map(p => p.id));
          return [...prev, ...newItems.filter(i => !existingIds.has(i.id))];
        });
        setLastDoc(res.lastDoc);
        setHasMore(!!res.lastDoc);
      }
      else if (tab === 'inspiration') {
        const res = await fetchReachPulses(currentLastDoc, currentDomain, feedLevels);
        if (stale()) return;
        setData(prev => {
          const newItems = res.items;
          if (reset) return newItems;
          const existingIds = new Set(prev.map(p => p.id));
          return [...prev, ...newItems.filter(i => !existingIds.has(i.id))];
        });
        setLastDoc(res.lastDoc);
        setHasMore(!!res.lastDoc);
      }
      else if (tab === 'visions') {
        const res = await fetchVisions(currentLastDoc, currentDomain, {
          uid: lightseed?.uid,
          isStaff: isSuperAdmin || isAdmin,
          publicOnly: reflects,
        });
        if (stale()) return;
        setData(prev => {
          const newItems = res.items;
          if (reset) return newItems;
          const existingIds = new Set(prev.map(p => p.id));
          return [...prev, ...newItems.filter(i => !existingIds.has(i.id))];
        });
        setLastDoc(res.lastDoc);
        setHasMore(!!res.lastDoc);
      }
      else if (tab === 'observatory' && lightseed) {
        const res = await getPendingAlignments(lightseed.uid);
        if (stale()) return;
        setAlignments(res);
      }
    } catch (e) {
      console.error("Load Content Error:", e);
    }
    if (!stale()) setLoadingMore(false);
  };

  useEffect(() => {
    const handleScroll = () => {
      if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 500) {
        if (!loadingMore && hasMore && tab !== 'dashboard' && tab !== 'observatory' && tab !== 'inspiration' && tab !== 'profile' && tab !== 'about' && tab !== 'forest') {
          loadContent(false);
        }
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loadContent is recreated each render; its inputs (tab, lastDoc, hasMore, loadingMore) are already deps, adding it would re-attach every render
  }, [loadingMore, hasMore, tab, lastDoc]);

  // IntersectionObserver sentinel for forest list view
  useEffect(() => {
    if (tab !== 'forest' || viewMode !== 'grid') return;
    const sentinel = forestSentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadContent(false);
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loadContent is recreated each render; its inputs (tab, lastDoc, hasMore, loadingMore) are already deps, adding it would rebuild the observer every render
  }, [tab, viewMode, hasMore, loadingMore, lastDoc]);

  // hasMore and the bookmark itself are handed out for the calendar (hooks/useWholeFeed), which
  // reads the feed to its end instead of waiting for a scroll.
  return { data, setData, loadContent, loadingMore, hasMore, cursor: lastDoc as unknown, feedTab, forestSentinelRef };
}

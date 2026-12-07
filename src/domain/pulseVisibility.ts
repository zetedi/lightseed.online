import type { Pulse, PulseVisibility } from './pulse';
import type { Community } from './community';
import { reflectsInstancePublic } from './communityDoor';
import { isPastEvent } from './calendar';
import { eventLastIso, type EventSpan } from './eventSpan';
import { gardenMembersMayRead } from './offeringGardens';

// The visibility generator — the single source of truth for "who may see a pulse".
// The Firestore rules (firestore.rules → canReadPulse) mirror canView() exactly, and the
// list-query filters (queryableLevels) keep client queries to docs the rules will allow,
// so Firestore never rejects a whole query. Change this and the rules together.

export type PulseScope = 'tree' | 'community' | 'node';

export const PULSE_VISIBILITIES: PulseVisibility[] = ['public', 'node', 'community', 'circle', 'private'];

// A pulse just enough to reason about its audience — works for partial/raw docs too.
type ScopedPulse = Pick<Pulse, 'lifetreeId' | 'communityId' | 'authorId' | 'visibility'> & Partial<Pick<Pulse, 'type' | 'membersOf'>>;

const treeIdOf = (p: ScopedPulse): string | undefined => p.lifetreeId;
const visOf = (p: ScopedPulse): PulseVisibility => p.visibility || 'public';

// Scope is DERIVED from where the pulse is rooted — never stored. (The edge hiding in the node.)
export function pulseScope(p: ScopedPulse): PulseScope {
  if (treeIdOf(p)) return 'tree';
  if (p.communityId) return 'community';
  return 'node';
}

// The visibility levels a creator may choose at a given scope (drives the form selector).
export function visibilitiesForScope(scope: PulseScope): PulseVisibility[] {
  switch (scope) {
    case 'tree': return ['public', 'circle', 'private'];
    case 'community': return ['public', 'community', 'private'];
    case 'node': return ['public', 'node', 'private'];
  }
}

// Events are invitations, so they default to the widest audience; the creator narrows them.
export function defaultVisibility(_scope: PulseScope): PulseVisibility {
  return 'public';
}

// The viewer's relationship to the commons — exactly the facts the Firestore rules check.
export interface Viewer {
  uid?: string | null;
  isStaff?: boolean;
  communityIds?: string[];   // communities the viewer belongs to (member or anchor)
  guardedTreeIds?: string[]; // trees the viewer guards, owns or stewards
}

// THE generator: may this viewer see that this pulse exists? Firestore's canReadPulse mirrors this.
// `standsIn` (ring 2026-12-08, the gardens): the gardens an OFFERING stands in, as its
// offered_in links say — a members-level offering is read by a member of a garden its author
// names AND it stands in (domain/offeringGardens gardenMembersMayRead).
export function canView(pulse: ScopedPulse, viewer: Viewer, standsIn: readonly string[] = []): boolean {
  if (viewer.isStaff) return true;
  if (viewer.uid && pulse.authorId === viewer.uid) return true; // the author always sees their own
  switch (visOf(pulse)) {
    case 'public': return true;
    case 'node': return !!viewer.uid;
    case 'community': return (!!pulse.communityId && (viewer.communityIds || []).includes(pulse.communityId))
      || (!!viewer.uid && gardenMembersMayRead(pulse, { memberOf: viewer.communityIds || [], standsIn }));
    case 'circle': { const t = treeIdOf(pulse); return !!t && (viewer.guardedTreeIds || []).includes(t); }
    case 'private': return false; // author/staff already handled above
    default: return true;
  }
}

// The levels a viewer may REQUEST in a scoped list query, so Firestore won't reject it.
// Excludes 'private' (those are reached only via author-scoped queries, which are self-safe).
// 'community'/'circle' are included ONLY when the viewer qualifies for the scope being queried —
// so a broad feed (no scope ctx) requests just public + node, and members-only pulses surface
// only in their own scoped views (a community's events tab, a tree's page).
export function queryableLevels(viewer: Viewer, ctx?: { communityId?: string; treeId?: string }): PulseVisibility[] {
  if (viewer.isStaff) return PULSE_VISIBILITIES.filter(v => v !== 'private');
  const levels: PulseVisibility[] = ['public'];
  if (viewer.uid) levels.push('node');
  if (ctx?.communityId && (viewer.communityIds || []).includes(ctx.communityId)) levels.push('community');
  if (ctx?.treeId && (viewer.guardedTreeIds || []).includes(ctx.treeId)) levels.push('circle');
  return levels;
}

// THE AUTHOR CLAUSE, kept in the feed. canView() grants an author their own pulse at EVERY
// visibility — but a list query can only REQUEST the levels queryableLevels() permits, and those
// are about the viewer's standing, never their authorship. So an author's own node/private records
// are simply absent from the feeds they stand in: most sharply on a reflecting hub, which requests
// 'public' only and therefore shows no one the node's own node-level happenings, their makers
// included. The forest already solved this for trees with an owner merge (fetchLifetrees); this is
// the same law for pulses — fold the viewer's own in, newest first, never duplicating what the
// feed already carried. Pure: the caller says how to read a timestamp, so Firestore stays outside.
export function mergeAuthored<T extends { id: string }>(
  feed: T[],
  own: T[],
  millisOf: (item: T) => number,
): T[] {
  const carried = new Set(feed.map(item => item.id));
  return [...feed, ...own.filter(item => !carried.has(item.id))]
    .sort((a, b) => millisOf(b) - millisOf(a));
}

// THE EVENT SURFACES SPEAK ONE SENTENCE. The home hero box leaked a lightseed event onto Per
// Auset (ring 2026-08-11) precisely because this derivation lived as two hand-copies — the
// feed's and the banner's — and only one learned strictScope. Now both derive their query
// here: reflecting → public-only (plus the viewer's own unless strict); scoped strict → the
// place and nothing else; scoped lenient → the place plus the viewer's own (the courtesy).
export function eventFeedScope(
  viewer: Viewer,
  host: { reflectsPublic?: boolean | null; strictScope?: boolean | null },
): { levels: PulseVisibility[]; anchorUid: string | undefined } {
  return {
    levels: feedLevels(viewer, host),
    anchorUid: ownMergeUid(viewer.uid, host),
  };
}

// THE LEVELS A BROAD FEED ASKS FOR, said once (ring 2026-12-08): a reflecting place requests
// PUBLIC only — reflection must never carry another place's node-visible records — and a scoped
// place the viewer's ordinary readable levels. The events' scope above, the pulses, offerings and
// reaches tabs (hooks/useForestFeed) and the home's offerings (hooks/useHeroOfferings) read it here.
export function feedLevels(viewer: Viewer, host: { reflectsPublic?: boolean | null }): PulseVisibility[] {
  return reflectsInstancePublic(host.reflectsPublic) ? queryableLevels({}) : queryableLevels(viewer);
}

// THE HOST'S EVENTS ARE THE PLACE'S (ring 2026-09-07). A community that IS a domain's host
// shows, on its own Events tab, the happenings of its domain too — the node-level events
// planted at the door belong to the place, not to nobody. A domain-wide query can carry only
// the levels provable for EVERY document on the domain: public, and node for the signed-in;
// 'community'/'circle' are provable only inside their own scope and would have the whole
// query refused. The place-of-record stamp is the host's canonical domain, never the raw
// hostname a door happens to wear (an alias door stamping itself made its events invisible
// on the canonical scope).
export function domainWideLevels(levels: PulseVisibility[]): PulseVisibility[] {
  return levels.filter(l => l === 'public' || l === 'node');
}
export function placeOfRecordDomain(host: { domain?: string | null } | null | undefined, hostname: string): string {
  return (host?.domain || hostname).toLowerCase().replace(/^www\./, '');
}

// THE CREATOR-NEVER-LOST COURTESY SPEAKS ONE SENTENCE TOO (ring 2026-08-18). Scoped
// surfaces merge the viewer's OWN beings in so a creator is never lost on a custom
// domain — unless the place is STRICT ("this place only"), which suppresses the merge.
// The forest feed and the event surfaces each learned this; getTreesByDomain's callers
// kept a hand-copy that never did, and an off-domain tree walked onto a strict face
// (Nūr on Per Auset). Every own-merge now derives from HERE.
// STRICT WINS (ring 2026-09-07): strict used to bite only while scoped, so a reflecting
// strict face still folded the viewer's own private and off-domain happenings into its
// Events. The keeper's sentence: on a strict place, my own items live in my profile and
// nowhere else. Reflection still decides WHAT the place shows of the commons; strict
// decides that the viewer's own is not merged in on top.
export function ownMergeUid(
  viewerUid: string | null | undefined,
  host: { reflectsPublic?: boolean | null; strictScope?: boolean | null },
): string | undefined {
  return host.strictScope === true ? undefined : (viewerUid || undefined);
}

// The viewer-side cut both event surfaces share: signed-out visitors see only the node's own
// happenings (not every community/tree event), and past gatherings — a day fully ended
// (domain/calendar isPastEvent) — rest hidden unless deliberately asked for. A gathering that
// spans days ends with its LAST day (domain/eventSpan eventLastIso), so a retreat under way
// is never a past event.
export function eventsOnView<T extends ScopedPulse & EventSpan>(
  events: T[],
  view: { signedIn: boolean; showPast: boolean; nowMs: number },
): T[] {
  return events
    .filter(ev => view.signedIn || pulseScope(ev) === 'node')
    .filter(ev => view.showPast || !isPastEvent(eventLastIso(ev), view.nowMs));
}

// MEMBERS-ONLY EVENTS ON A FACE (ring 2026-09-21). Some happenings are sensitive to light, or
// drafts. A domain-wide feed can ask only for what is provable for every record on the domain
// (public, node), so a members-only event never reached its own face — only the community's
// profile tab. Now: the face asks a SECOND question, the host community's events at the
// 'community' rung, and only when the viewer STANDS there (member link, keeper, staff); the
// rules answer it as they always did (isCommunityMember). And an event born at a face by a
// KEEPER is born IN the host community — so the form may offer Members, and the create rule
// (a community event is a keeper's or staff's) accepts it; a member's event stays standalone.
export interface HostStanding { member: boolean; keeper: boolean }
export function memberEventsPlace(viewer: Viewer, standing: HostStanding, hostCommunityId?: string | null): string | null {
  if (!viewer.uid || !hostCommunityId) return null;
  return (standing.member || standing.keeper || !!viewer.isStaff) ? hostCommunityId : null;
}
export function eventBirthScope(standing: HostStanding): PulseScope {
  return standing.keeper ? 'community' : 'node';
}
// A KEEPER may ADOPT a standalone event into their place — the community rooted at the event's
// own domain — so an older event can be made members-only (rules branch f2). The author alone
// cannot move an event between places; nowhere else may it go.
export function canAdoptEvent(
  event: Pick<Pulse, 'communityId' | 'domain'>,
  place: { id: string; domain?: string | null } | null | undefined,
  standing: HostStanding,
): boolean {
  if (!place || !standing.keeper || event.communityId) return false;
  const norm = (d?: string | null) => (d || '').trim().toLowerCase().replace(/^www\./, '');
  return !!norm(event.domain) && norm(event.domain) === norm(place.domain);
}
// The scope an EDIT form offers: the event's own community, else adoption's, else the node.
export function eventEditScope(
  event: Pick<Pulse, 'communityId' | 'domain'>,
  place: { id: string; domain?: string | null } | null | undefined,
  standing: HostStanding,
): PulseScope {
  return event.communityId || canAdoptEvent(event, place, standing) ? 'community' : 'node';
}
// The face's two answers as one list: newest first, each event once.
export function mergeMemberEvents<T extends { id: string; createdAt?: { toMillis?: () => number } | null }>(place: T[], members: T[]): T[] {
  const seen = new Set(place.map(p => p.id));
  const ms = (p: T) => p.createdAt?.toMillis?.() ?? 0;
  return [...place, ...members.filter(m => !seen.has(m.id))].sort((a, b) => ms(b) - ms(a));
}

// Who may edit (or delete) an event: its creator, the admin (owner) of its community when it
// is a community event, or the owner of the node (host community) when it is a node event.
// Staff always. `community` is the event's community; `hostCommunity` is the node's.
export function canEditEvent(
  event: Pick<Pulse, 'authorId' | 'communityId'>,
  viewer: Viewer,
  ctx?: { hostCommunity?: Community | null; community?: Community | null },
): boolean {
  if (!viewer.uid) return false;
  if (viewer.isStaff) return true;
  if (event.authorId === viewer.uid) return true;                  // the creator
  if (event.communityId) return ctx?.community?.anchorUid === viewer.uid; // community admin
  return ctx?.hostCommunity?.anchorUid === viewer.uid;               // the node's anchor
}

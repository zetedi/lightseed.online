import type { Being } from './being';

// A relationship is itself an Being: a directed edge between two LIDs. The network (LIN) is
// the living graph these links form, persisted in the `links` collection — the single source
// of truth for relations (see src/adapters/firestore.ts and memory/lid-lin-entity).
// Some edges begin at a non-person Being: participant/grows_in at a LIFETREE,
// rooted/shelters at a Light House, and the Interbeing Matrix relations at a community.
// 'join_request' is a person asking to become a community member — the owner or a steward
// accepting it replaces the edge with a 'member' link (see domain/communityDoor for the door).
// 'rooted': a LIGHT HOUSE rooted in a lifetree — the tree that holds it becomes a MOTHER
// TREE. A lightHouse is never built before a tree is planted.
// 'shelters': a LIGHT HOUSE shelters a community — belonging as an edge, never an array.
// 'invited_by': provenance — HOW someone arrived into a community (newcomer → community; the
// inviter is the carried invitation's createdBy, via inviteId). Per-community, so arriving in
// two places leaves two marks. Append-only (the rules refuse even its subject's delete) and
// grants nothing (no rule reads it); admitted only with a real keeper-minted invitation. It is
// deliberately NOT guardianship: power over a being flows from that being's keeper's later
// choice, never from the door itself (guardians hold veto standing).
// 'party': WHO a covenant binds (partyUid __party__ covenantId) — the two-sided mint's roster
// (domain/covenant.ts). Minted ONLY by the covenant's proposer (naming each party); grants no
// power on its own — the crypto lives in the covenants/{id}/signatures subcollection, where each
// party signs ONLY their own slot. The party link is the immutable statement of who; the signature
// doc is the proof they signed. (Links are immutable, so a signature can't live on the link.)
// 'keeper': a community keeper — FULL PEER of the founding anchorUid (domain/keeperCircle).
// Never self-serve: minted only server-side (acceptKeeperInvite / acceptKeeperRequest) after
// proving the newcomer owns a living tree. Holder may step down (own-link delete) because
// anchorUid always remains — the circle is never keeperless.
// ONE NAME, ONE BEING (mend 2026-12-12): 'keeper' and 'steward' point at a bare id, and the same
// link is read for a tree and for a community, so the two never share an id. The soils hold it
// at birth (firestore.rules noCommunityUnder / noTreeUnder; the node's migration 080); no
// function here can, the id being chosen before any law is asked.
// 'keeper_request': a knock for keepership — at a community (a sitting keeper answers,
// server mints) or at a LIFETREE (the owner answers through the tree-circle invite, choosing
// the role). Grants nothing; deletable by its author or the target's keeper/owner.
// 'grows_in' (ring 2026-08-24): a LIFETREE stands in ANOTHER community's forest — from =
// the tree's id (like 'participant'), to = the community. The tree's `domain` stays its
// one place-of-record; grows_in only widens which gardens SHOW it. Minted through the
// community's own DOOR (open → the tree's owner steps in self-serve; else the keeper
// welcomes); either side may delete (the owner withdraws, the keeper curates). Grants
// NOTHING — no rule reads it for privileges.
// 'invited_by' vs 'welcomed_by' — two questions, two edges, both append-only provenance:
//   'invited_by'  newcomer → COMMUNITY: WHERE did you arrive, through which invitation
//                 (per-community, so arriving in two places leaves two marks);
//   'welcomed_by' newcomer → PERSON: WHO vouched for you — one direct query answers
//                 "who did X welcome", and it covers ALL acceptances (community, network,
//                 tree-circle, keeper), where invited_by exists only for community arrivals.
// Interbeing relations are COMMUNITY → COMMUNITY attestations. The first directed edge is a
// proposal; the matching reverse edge is the other community's own attestation. Reciprocity is
// derived, never stored as status and never read for authority. The first vocabulary is limited
// to mutual meanings so reversing an edge cannot silently change the statement.
export type LinkRel = 'guardian' | 'keeper' | 'steward' | 'observer' | 'member' | 'joined' | 'participant' | 'join_request' | 'rooted' | 'shelters' | 'invited_by' | 'welcomed_by' | 'party' | 'keeper' | 'keeper_request' | 'grows_in' | 'collaborates_with' | 'recognises' | 'shares_resources_with' | 'accepts_coin_of' | 'descends_from' | 'held_for' | 'offered_in' | 'attests_charter' | 'grounded_in' | 'ground_request' | 'dissolve_request' | 'dissolved_into' | 'attends';
// 'attends' (ring 2026-12-14, a person goes to a gathering): a PERSON goes to an EVENT — from = the
// person's uid, to = the event's id. Laid and laid down by that person alone, only to a gathering they
// may read; one person, one place. A tree no longer participates in a gathering: the soils refuse a
// 'participant' link whose `to` is a pulse. Grants nothing — no rule reads it for privileges; the
// event circle's server hand reads it for its members.
// 'dissolve_request' / 'dissolved_into' (domain/dissolution, 2026-12-11): a TREE dissolves into a tree — from = the
// dissolving tree's id, to = the receiving tree's. The knock stands while the intent is open; the sealed link is
// minted at the seal and stays for ever. Both are the server's alone, on both soils. Neither grants anything.
// 'grounded_in' / 'ground_request' (domain/grounding, 2026-11-17): a VISION stands in a tree — from =
// the vision's id, to = the tree's. The request is the author's knock; the ground is minted only by
// the server (functions/acceptGround) after a carer of the tree says yes, and let go only by
// releaseGround; the rules let the author write the knock and nothing else. Neither grants anything.
// 'descends_from' (ring 2026-09-27): a duplicated EVENT names the occurrence it was copied from —
// from = the copy, to = the original; minted only by the server's duplicate hand, append-only.
// A lineage is a TREE of these edges (one root, many stems), never a hash chain: an event is a
// living record its host keeps editing, and a seal over a parent would break at its first edit.
// 'held_for' (ring 2026-12-08, the link, domain/offeringEvent): an EVENT is held for an OFFERING — from = the
// event, to = the offering. Minted only with the event's birth, in the same atomic write, by the
// hand that authors both (the origin's rules prove the pair; the node's birth hand mints it);
// append-only; grants nothing — no rule reads it.
// 'offered_in' (ring 2026-12-08, the gardens, domain/offeringGardens): an OFFERING stands in a
// garden — from = the offering, to = the community. Made through the garden's door (the author
// where the door is open or the author is inside; a door keeper for a public offering), ended by
// the author or the door keeper. It widens which gardens SHOW the offering, and for a
// members-level offering it is one of the two things a member's read needs (the other is the
// author's membersOf statement).
// 'attests_charter' (ring 2026-12-08, the mark, domain/charterMark): the governing node's community attests
// that another community of the same database follows its charter — from = the node's
// community, to = the community. The link carries the charter's two paper hashes (genesisMd,
// linMd). Minted and withdrawn by the issuer's keepers alone; grants nothing — it lets the
// community show the charter's mark as a badge.

export interface Link extends Being {
  type: 'link';
  rel: LinkRel;
  from: string;    // the actor's id (uid) — or, for 'participant', the lifetree's id (to a vision or a community)
  to: string;      // the target entity's id (lifetree / community / vision / event)
  weight?: number; // attention / heat — the energy carried on the edge
  // The invitation that carried this edge through the door ('member' minted via an invite,
  // and every 'invited_by' mark) — the rules get() this doc to verify the claim.
  inviteId?: string;
  // An `attests_charter` link names the charter by its two root papers (domain/charterMark).
  genesisMd?: string;
  linMd?: string;
}

// Deterministic id so rules can exists()-check an edge without a query, and writes are idempotent.
export const linkId = (from: string, rel: LinkRel, to: string) => `${from}__${rel}__${to}`;

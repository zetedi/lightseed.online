import type { DataAuthority } from './dataAuthority';

// THE PLACE'S PATTERN, AND THE CHARTER'S MARK (ring 2026-12-08, the mark).
//
// Three laws:
//   · THE PATTERN — the ground a place's page is drawn on: plain, the leaf vein, or the yantra
//     (the tiled circles). A place's keeper chooses it on the Appearance tab; the node's keeper
//     chooses for the node, through the node's own community.
//   · THE YANTRA IS A CHARTER'S MARK — the mark of lightseed's charter. A place may wear it only
//     where the charter is kept: in the database lightseed is the custodian of.
//   · THE ATTESTATION — a link, `attests_charter`, from the governing node's community to
//     another community of the same database: the node's keepers say "this community follows
//     our charter", naming the charter by the hashes of its two root papers. The community may
//     then choose to show the mark as a badge; the badge is a door to the issuer.
//
// Plain contract — guaranteed:
//   · patternOf never answers yantra for a place that is not entitled, whatever is stored; a
//     place that has not chosen wears the yantra where entitled (what every place wore before
//     this ring) and the leaf elsewhere; a stored value that is not a pattern reads as no choice.
//   · yantraEntitled is true only when the database's declared custodian (config/dataAuthority)
//     is lightseed's node, by its true name.
//   · mayAttestCharter is true only for a keeper of the community the database names as its
//     governing node, about ANOTHER community; attestationOf reads a link only when its hashes
//     are two sha-256 hex strings; charterMarkShown needs BOTH the community's own choice and a
//     standing attestation.
//   · standingAttestation answers only the word of the community the database names as its
//     governing node TODAY — the reader checks the issuer again, beside the soil's rule.
//   · attestationVersion says whether the charter attested is the one this shell serves today.
// The origin's rules (firestore.rules, the links' attests_charter clauses) and the node
// (migration 074, seed.charter_attestation) mirror mayAttestCharter; tests/rules and tests/seed
// prove each soil. Each soil proves one thing MORE than this sentence can: that the community
// IS the being the node's lid names. A community's lid is written by its founder at birth, so
// carrying the name proves nothing. The origin asks its server-written lid index (beings/{lid});
// the node, which keeps no such index, refuses every attestation while two communities carry
// the node's lid. The pattern and the badge are drawn by the shell and enforced nowhere else:
// they are what the page shows, never a permission.
//
// NOT guaranteed, and not built: a place on ANOTHER node attested by lightseed. That needs a
// record one node signs and another can read (root/QUESTIONS.md, "A charter attested across
// nodes"); until then a node that is not lightseed's cannot wear the yantra at all. Nor that a
// shell someone else builds honours any of this — the mark is verifiable at the issuer, not
// impossible to imitate. Nor that the charter attested is unchanged: the link names the papers
// as they were, and attestationVersion says when they have moved on.

export const PATTERNS = ['plain', 'leaf', 'yantra'] as const;
export type PatternId = (typeof PATTERNS)[number];
export const isPattern = (value: unknown): value is PatternId => (PATTERNS as readonly unknown[]).includes(value);

// Lightseed's node, by its true name (the origin charter's nodeLid; tests/charterMark.test.ts
// holds the two equal).
export const YANTRA_NODE_LID = '019ea86e-74ae-7cc2-a320-c0cfadc3bf17';

export const yantraEntitled = (authority: Pick<DataAuthority, 'nodeLid'> | null | undefined): boolean =>
    authority?.nodeLid === YANTRA_NODE_LID;

export const patternOf = (place: { pattern?: unknown } | null | undefined, entitled: boolean): PatternId => {
    const chosen = isPattern(place?.pattern) ? place.pattern : null;
    if (chosen === 'plain' || chosen === 'leaf') return chosen;
    return entitled ? 'yantra' : 'leaf';
};

// The patterns a place's keeper is offered: the yantra only where it may be worn.
export const patternsOffered = (entitled: boolean): PatternId[] => PATTERNS.filter(p => p !== 'yantra' || entitled);

// ── The attestation ─────────────────────────────────────────────────────────────────────
export const ATTESTS_CHARTER = 'attests_charter' as const;

// The charter, named by its two root papers (the same pair a bundle's head carries).
export interface CharterHashes { genesisMd: string; linMd: string }
const HEX64 = /^[0-9a-f]{64}$/;
export const isCharterHashes = (value: unknown): value is CharterHashes => {
    if (!value || typeof value !== 'object') return false;
    const v = value as { genesisMd?: unknown; linMd?: unknown };
    return typeof v.genesisMd === 'string' && HEX64.test(v.genesisMd) && typeof v.linMd === 'string' && HEX64.test(v.linMd);
};

export interface CharterAttestation extends CharterHashes { issuerId: string; communityId: string }

// A link read as an attestation, or nothing when it is not one in shape.
export const attestationOf = (link: unknown): CharterAttestation | null => {
    if (!link || typeof link !== 'object') return null;
    const { rel, from, to, genesisMd, linMd } = link as { rel?: unknown; from?: unknown; to?: unknown; genesisMd?: unknown; linMd?: unknown };
    if (rel !== ATTESTS_CHARTER || typeof from !== 'string' || !from || typeof to !== 'string' || !to || from === to) return null;
    const hashes = { genesisMd, linMd };
    if (!isCharterHashes(hashes)) return null;
    return { issuerId: from, communityId: to, genesisMd: hashes.genesisMd, linMd: hashes.linMd };
};

export const mayAttestCharter = (facts: {
    uid: string | null | undefined;
    // The community that would speak, and whether this hand keeps it (the anchor or a keeper).
    issuer: { id: string; lid?: string | null } | null | undefined;
    keepsIssuer: boolean;
    authority: Pick<DataAuthority, 'nodeLid'> | null | undefined;
    subjectId: string | null | undefined;
}): boolean => {
    const { uid, issuer, keepsIssuer, authority, subjectId } = facts;
    return !!uid && !!issuer && keepsIssuer && !!authority?.nodeLid && issuer.lid === authority.nodeLid
        && !!subjectId && subjectId !== issuer.id;
};

// The attestation that STANDS for a community: the one given by the community this database
// names as its governing node today. A word left by an earlier custodian reads as none.
export const standingAttestation = (
    attestations: readonly CharterAttestation[],
    issuers: readonly ({ id: string; lid?: string | null } | null | undefined)[],
    authority: Pick<DataAuthority, 'nodeLid'> | null | undefined,
): CharterAttestation | null => {
    if (!authority?.nodeLid) return null;
    const node = issuers.find(c => !!c && c.lid === authority.nodeLid);
    return (node && attestations.find(a => a.issuerId === node.id)) || null;
};

export type AttestationVersion = 'current' | 'earlier' | 'unknown';
export const attestationVersion = (attested: CharterHashes, current: CharterHashes | null | undefined): AttestationVersion =>
    !current ? 'unknown' : (attested.genesisMd === current.genesisMd && attested.linMd === current.linMd ? 'current' : 'earlier');

// The badge: the community's own choice AND a standing attestation.
export const charterMarkShown = (place: { showCharterMark?: unknown } | null | undefined, attestation: CharterAttestation | null | undefined): boolean =>
    place?.showCharterMark === true && !!attestation;

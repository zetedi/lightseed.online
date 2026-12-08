// THE PLACE'S PATTERN, AND THE CHARTER'S MARK (ring 2026-12-08, the mark): the pure law both
// soils mirror (firestore.rules nodeAttestsCharter; seed/schema/074). The rules suite and the
// node's suite ask each soil the same sentences.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {
  PATTERNS, isPattern, patternOf, patternsOffered, yantraEntitled, YANTRA_NODE_LID,
  ATTESTS_CHARTER, attestationOf, isCharterHashes, mayAttestCharter, standingAttestation,
  attestationVersion, charterMarkShown,
} from '../src/domain/charterMark';
import { patternTile } from '../src/domain/patternTile';

const NODE = YANTRA_NODE_LID;
const ELSEWHERE = '019ea86e-0000-7000-8000-00000000bf18';
const G = 'a'.repeat(64);
const L = 'b'.repeat(64);

describe('the pattern', () => {
  it('there are three, and only they are patterns', () => {
    expect(PATTERNS).toEqual(['plain', 'leaf', 'yantra']);
    for (const p of PATTERNS) expect(isPattern(p)).toBe(true);
    for (const v of ['', 'Yantra', 'circles', null, undefined, 1, {}]) expect(isPattern(v)).toBe(false);
  });
  it('the yantra is worn only where the database names lightseed as its custodian', () => {
    expect(YANTRA_NODE_LID).toBe(JSON.parse(readFileSync('node.json', 'utf8')).nodeLid);
    expect(yantraEntitled({ nodeLid: NODE })).toBe(true);
    for (const a of [null, undefined, { nodeLid: ELSEWHERE }, { nodeLid: '' }]) expect(yantraEntitled(a)).toBe(false);
  });
  it('a place that has not chosen wears the yantra where entitled, the leaf elsewhere', () => {
    for (const place of [null, undefined, {}, { pattern: 'circles' }, { pattern: 7 }]) {
      expect(patternOf(place, true)).toBe('yantra');
      expect(patternOf(place, false)).toBe('leaf');
    }
  });
  it('a choice is honoured — but the yantra never without the entitlement', () => {
    for (const entitled of [true, false]) {
      expect(patternOf({ pattern: 'plain' }, entitled)).toBe('plain');
      expect(patternOf({ pattern: 'leaf' }, entitled)).toBe('leaf');
    }
    expect(patternOf({ pattern: 'yantra' }, true)).toBe('yantra');
    expect(patternOf({ pattern: 'yantra' }, false)).toBe('leaf');
  });
  it('the picker offers the yantra only where it may be worn', () => {
    expect(patternsOffered(true)).toEqual(['plain', 'leaf', 'yantra']);
    expect(patternsOffered(false)).toEqual(['plain', 'leaf']);
  });
});

describe("the pattern's tile", () => {
  const sha = (s: string) => createHash('sha256').update(s).digest('hex');
  it('plain draws nothing', () => {
    expect(patternTile('plain', '#ffffff', false)).toBeNull();
  });
  it('the yantra is the tile every place wore before this ring, byte for byte', () => {
    // The hashes of what hooks/useSiteTheme built at commit 1181516 for these two grounds.
    expect(sha(patternTile('yantra', '#ffffff', false)!.image)).toBe('8b317d81678b304cd9a5419acfd382b386199abc1918c4723b8dcf8b3c992aa7');
    expect(sha(patternTile('yantra', '#0f172a', true)!.image)).toBe('a5b323607e019e81913ce507cec3d1b420d783266baa2582982ea7f0d347e07b');
    expect(patternTile('yantra', '#ffffff', false)!.size).toBe('108px');
  });
  it('every tile is a data URL whose colours never reach it raw, and whose ink follows the ground', () => {
    for (const p of ['leaf', 'yantra'] as const) {
      for (const dark of [true, false]) {
        const tile = patternTile(p, '#0f172a', dark)!;
        expect(tile.image.startsWith('data:image/svg+xml,')).toBe(true);
        expect(tile.image).not.toContain('#');
        expect(tile.image).toContain('%230f172a');
        expect(tile.image).toContain(dark ? '%23fff' : '%23000');
        expect(tile.image).not.toContain(dark ? "'%23000'" : "'%23fff'");
        expect(tile.size).toMatch(/^\d+px$/);
      }
    }
  });
});

describe('the attestation', () => {
  const link = (over: Record<string, unknown> = {}) => ({ rel: ATTESTS_CHARTER, from: 'node', to: 'garden', genesisMd: G, linMd: L, ...over });
  it('is read only from a link in shape', () => {
    expect(attestationOf(link())).toEqual({ issuerId: 'node', communityId: 'garden', genesisMd: G, linMd: L });
    for (const bad of [null, 'x', link({ rel: 'recognises' }), link({ to: 'node' }), link({ from: '' }), link({ to: 7 }),
      link({ genesisMd: G.toUpperCase() }), link({ linMd: L.slice(1) }), link({ genesisMd: undefined }), link({ linMd: 1 })]) {
      expect(attestationOf(bad)).toBeNull();
    }
    expect(isCharterHashes({ genesisMd: G, linMd: L })).toBe(true);
    expect(isCharterHashes({ genesisMd: G })).toBe(false);
  });
  it("is given only by a keeper of the database's governing community, about another community", () => {
    const facts = { uid: 'alice', issuer: { id: 'node', lid: NODE }, keepsIssuer: true, authority: { nodeLid: NODE }, subjectId: 'garden' };
    expect(mayAttestCharter(facts)).toBe(true);
    // The law does not name lightseed: whichever community the database names as its node may speak of ITS charter.
    expect(mayAttestCharter({ ...facts, issuer: { id: 'node', lid: ELSEWHERE }, authority: { nodeLid: ELSEWHERE } })).toBe(true);
    for (const over of [{ uid: null }, { keepsIssuer: false }, { issuer: null }, { issuer: { id: 'node', lid: ELSEWHERE } },
      { issuer: { id: 'node' } }, { authority: null }, { authority: { nodeLid: '' } }, { subjectId: 'node' }, { subjectId: '' }, { subjectId: null }]) {
      expect(mayAttestCharter({ ...facts, ...over })).toBe(false);
    }
  });
  it("stands only as the word of today's governing community", () => {
    const fromNode = attestationOf(link())!;
    const fromOld = attestationOf(link({ from: 'old' }))!;
    const issuers = [{ id: 'node', lid: NODE }, { id: 'old', lid: ELSEWHERE }, null];
    expect(standingAttestation([fromOld, fromNode], issuers, { nodeLid: NODE })).toEqual(fromNode);
    expect(standingAttestation([fromOld], issuers, { nodeLid: NODE })).toBeNull();
    expect(standingAttestation([fromNode], issuers, null)).toBeNull();
    expect(standingAttestation([fromNode], [null], { nodeLid: NODE })).toBeNull(); // the issuer could not be read
    expect(standingAttestation([], issuers, { nodeLid: NODE })).toBeNull();
  });
  it('names the charter as it was: today’s text, an earlier one, or unknown', () => {
    expect(attestationVersion({ genesisMd: G, linMd: L }, { genesisMd: G, linMd: L })).toBe('current');
    expect(attestationVersion({ genesisMd: G, linMd: L }, { genesisMd: G, linMd: G })).toBe('earlier');
    expect(attestationVersion({ genesisMd: G, linMd: L }, null)).toBe('unknown');
  });
  it('the badge needs both the community’s choice and a standing attestation', () => {
    const attestation = attestationOf(link());
    expect(charterMarkShown({ showCharterMark: true }, attestation)).toBe(true);
    expect(charterMarkShown({ showCharterMark: true }, null)).toBe(false);
    expect(charterMarkShown({ showCharterMark: false }, attestation)).toBe(false);
    expect(charterMarkShown({ showCharterMark: 'yes' }, attestation)).toBe(false);
    expect(charterMarkShown(null, attestation)).toBe(false);
  });
});

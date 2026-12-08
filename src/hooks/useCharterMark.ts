import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getDataAuthority, getCommunityById, fetchCommunities,
  charterAttestationsOf, charterAttestationsBy, attestCharter, withdrawCharterAttestation,
} from '@backend';
import type { Community, DataAuthority } from '../types';
import {
  standingAttestation, yantraEntitled, mayAttestCharter, attestationVersion,
  type CharterAttestation, type CharterHashes, type AttestationVersion,
} from '../domain/charterMark';
import { isTreeCircle } from '../domain/treeCircle';
import { sha256 } from '../domain/chain/hash';
import { fetchRootPaper } from '../services/rootPapers';

// THE CHARTER'S MARK, READ AND GIVEN (ring 2026-12-08, the mark; domain/charterMark is the
// law). The backend's hands live here so the faces stay presentational:
//   · the database's custody statement, asked once per page;
//   · the attestation that stands for a community (and who gave it);
//   · for the governing node's community: the attestations it has given, and the two gestures.
// Nothing here grants: each soil's door judges every gesture.

let authorityOnce: Promise<DataAuthority | null> | null = null;
const databaseAuthority = (): Promise<DataAuthority | null> => {
  if (!authorityOnce) authorityOnce = getDataAuthority().catch(() => { authorityOnce = null; return null; });
  return authorityOnce;
};

// undefined = not yet answered (or not asked); null = the database names no custodian.
// `ask` false asks nothing: a face that shows no mark spends no read.
export const useDatabaseAuthority = (ask = true): DataAuthority | null | undefined => {
  const [authority, setAuthority] = useState<DataAuthority | null | undefined>(undefined);
  useEffect(() => {
    if (!ask) return;
    let alive = true;
    databaseAuthority().then(a => { if (alive) setAuthority(a); });
    return () => { alive = false; };
  }, [ask]);
  return authority;
};

// The charter as THIS shell serves it: the two root papers, hashed as a bundle's head hashes them.
let charterOnce: Promise<CharterHashes | null> | null = null;
export const servedCharter = (): Promise<CharterHashes | null> => {
  if (!charterOnce) {
    charterOnce = Promise.all([fetchRootPaper('GENESIS'), fetchRootPaper('LIN')])
      .then(async ([genesis, lin]) => ({ genesisMd: await sha256(genesis), linMd: await sha256(lin) }))
      .catch(() => { charterOnce = null; return null; });
  }
  return charterOnce;
};

export interface CharterStanding {
  // May a place in this database wear the yantra as its ground?
  entitled: boolean;
  // Is this community the one the database names as its governing node?
  isNode: boolean;
  attestation: CharterAttestation | null;
  issuer: Community | null;
  resolved: boolean;
  refresh: () => void;
}

// `read` false skips the links (a face that does not show the mark asks nothing).
export const useCharterStanding = (community: Pick<Community, 'id' | 'lid'> | null | undefined, read = true): CharterStanding => {
  const authority = useDatabaseAuthority(read);
  const [found, setFound] = useState<{ id: string; attestation: CharterAttestation | null; issuer: Community | null } | null>(null);
  const [turn, setTurn] = useState(0);
  const id = community?.id;
  useEffect(() => {
    if (!id || !read || authority === undefined) return;
    let alive = true;
    (async () => {
      const attestations = authority ? await charterAttestationsOf(id) : [];
      const issuers = await Promise.all([...new Set(attestations.map(a => a.issuerId))].map(i => getCommunityById(i).catch(() => null)));
      const attestation = standingAttestation(attestations, issuers, authority);
      return { id, attestation, issuer: attestation ? issuers.find(c => c?.id === attestation.issuerId) || null : null };
    })().catch(() => ({ id, attestation: null, issuer: null })).then(next => { if (alive) setFound(next); });
    return () => { alive = false; };
  }, [id, read, authority, turn]);
  const refresh = useCallback(() => setTurn(n => n + 1), []);
  const mine = found && found.id === id ? found : null;
  return {
    entitled: yantraEntitled(authority),
    isNode: !!authority && !!community?.lid && community.lid === authority.nodeLid,
    attestation: mine?.attestation || null,
    issuer: mine?.issuer || null,
    resolved: authority !== undefined && (!read || !!mine),
    refresh,
  };
};

export interface GivenAttestation { attestation: CharterAttestation; community: Community | null; version: AttestationVersion }

// The governing node's community: what it has attested, whom it may attest, and the gestures.
// `active` false asks nothing (every other community's page).
export const useCharterAttesting = (issuer: Pick<Community, 'id' | 'lid'>, active: boolean, uid: string | null | undefined, keepsIssuer: boolean) => {
  const authority = useDatabaseAuthority();
  const [all, setAll] = useState<Community[]>([]);
  const [attestations, setAttestations] = useState<CharterAttestation[]>([]);
  const [current, setCurrent] = useState<CharterHashes | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!active) return;
    let alive = true;
    Promise.all([fetchCommunities(), charterAttestationsBy(issuer.id), servedCharter()])
      .then(([communities, given, served]) => { if (alive) { setAll(communities); setAttestations(given); setCurrent(served); setLoaded(true); } })
      .catch(() => { if (alive) setLoaded(true); });
    return () => { alive = false; };
  }, [active, issuer.id, turn]);

  const given = useMemo<GivenAttestation[]>(() => attestations.map(attestation => ({
    attestation,
    community: all.find(c => c.id === attestation.communityId) || null,
    version: attestationVersion(attestation, current),
  })), [attestations, all, current]);
  const candidates = useMemo(() => all.filter(c => !isTreeCircle(c) && !attestations.some(a => a.communityId === c.id)
    && mayAttestCharter({ uid, issuer, keepsIssuer, authority, subjectId: c.id })), [all, attestations, uid, issuer, keepsIssuer, authority]);

  // 'papers' = the charter could not be read, so there is nothing to name; 'refused' = the door said no.
  const attest = useCallback(async (communityId: string): Promise<'ok' | 'papers' | 'refused'> => {
    setBusy(communityId);
    try {
      const served = await servedCharter();
      if (!served) return 'papers';
      await attestCharter(issuer.id, communityId, served);
      return 'ok';
    } catch { return 'refused'; } finally { setBusy(null); setTurn(n => n + 1); }
  }, [issuer.id]);
  const withdraw = useCallback(async (communityId: string): Promise<boolean> => {
    setBusy(communityId);
    try { await withdrawCharterAttestation(issuer.id, communityId); return true; }
    catch { return false; } finally { setBusy(null); setTurn(n => n + 1); }
  }, [issuer.id]);
  // An edge that stands is not written over: the word is withdrawn and given again.
  const renew = useCallback(async (communityId: string): Promise<'ok' | 'papers' | 'refused'> => {
    if (!(await servedCharter())) return 'papers';
    if (!(await withdraw(communityId))) return 'refused';
    return attest(communityId);
  }, [attest, withdraw]);

  return { given, candidates, busy, loaded, attest, withdraw, renew };
};

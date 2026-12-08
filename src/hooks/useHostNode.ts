import { useState, useEffect } from 'react';
import type { Community, DataAuthority } from '../types';
import { ensureGenesis, syncInitiatesMirror, getCommunityByDomain, getDataAuthority } from '@backend';
import { isSeedShellHost } from './useConfig';
import { dataDomainFor } from '../domain/communityDoor';
import { setChainLocked } from '../domain/chain';
import { setTokenisationEnabled } from '../domain/tokenisation';
import { charter } from '../config/charter';
import { yantraEntitled } from '../domain/charterMark';

// THE GROUND THE SHELL STANDS ON (ring 2026-09-16, lifted out of App.tsx unchanged). The
// host community at this hostname and the backend's custody declaration, resolved once per
// session; the lightseed community as the About fallback; the superadmin's "community view"
// (impersonation) and the seed/landing switch; and the two flags a node's community sets on
// the whole shell (the chain lock, tokenisation). From these the ACTIVE community and the
// data domain every scoped read uses.
export function useHostNode(params: { uid: string | undefined; isSuperAdmin: boolean; selectedCommunity: Community | null }) {
  const { uid, isSuperAdmin, selectedCommunity } = params;
  const [hostCommunity, setHostCommunity] = useState<Community | null>(null);
  // The backend's public custody declaration. Until it resolves and matches a hosting
  // community, the crown stays "About" — sovereignty is never inferred from a hostname.
  const [dataAuthority, setDataAuthority] = useState<DataAuthority | null>(null);
  // The custody statement has been read (whatever it says) — distinct from "not yet" and "failed".
  const [authorityRead, setAuthorityRead] = useState(false);
  // Custom-landing domains: false = the organisation's own page fills the screen;
  // true = the visitor stepped through the corner seed-logo into the full app.
  const [seedView, setSeedView] = useState(false);
  // Outside the seed shell, hold the shell until we know whether this domain has a custom
  // landing — otherwise the seed flashes first and then jumps to the organisation's page.
  const [hostResolved, setHostResolved] = useState(() => isSeedShellHost(window.location.hostname));
  // The host community's answer has arrived (found or not) — the feed scopes only after this,
  // on every host (hostResolved above is the seed shell's paint gate, true from the start there).
  const [hostCommunityResolved, setHostCommunityResolved] = useState(false);
  // The lightseed community is the default "About" page when this node has none of its own.
  const [defaultCommunity, setDefaultCommunity] = useState<Community | null>(null);
  // The fallback's answer has arrived (found or not): a node with no community of its own yet
  // says so on About, instead of waiting for one that will never come.
  const [defaultCommunityResolved, setDefaultCommunityResolved] = useState(false);
  // Superadmin "switch to community view" — when set, the whole shell (theme, logo,
  // name, About page) renders as if this were the host community. Cleared via "Exit community".
  const [impersonatedCommunity, setImpersonatedCommunity] = useState<Community | null>(null);

  const activeCommunity = impersonatedCommunity || hostCommunity;
  const isDevHost = /localhost|127\.0\.0\.1|^192\.168\.|\.local$/.test(window.location.hostname);
  // The App-level scope shared by the home carousel, Light Houses and beds. Feed content
  // derives the same law inside useForestFeed because it also needs the raw domain for strict
  // owner-tree behavior.
  const activeDataDomain = (isDevHost && isSuperAdmin)
    ? undefined
    : dataDomainFor(activeCommunity?.domain || window.location.hostname, activeCommunity?.reflectsPublic);

  // Genesis + the host community depend only on the signed-in user, not the tab — so run them
  // once per session (and on login), not on every tab/view switch as they used to.
  useEffect(() => {
    ensureGenesis();
    syncInitiatesMirror(); // superadmin-gated inside; keeps initiates/{uid} true to the git ledger
    Promise.all([
      getCommunityByDomain(window.location.hostname).catch(() => null),
      // A custody statement that could not be READ is not one that says nothing: `false` here,
      // so the ground below keeps the built charter's word instead of changing on a lost packet.
      getDataAuthority().then(authority => ({ read: true, authority })).catch(() => ({ read: false, authority: null })),
    ]).then(([community, custody]) => {
      setHostCommunity(community);
      setDataAuthority(custody.authority);
      if (custody.read) setAuthorityRead(true);
    }).finally(() => { setHostResolved(true); setHostCommunityResolved(true); });
  }, [uid]);

  // Load the lightseed community once as the default About page fallback.
  useEffect(() => {
    getCommunityByDomain(charter.domain).then(setDefaultCommunity).catch(() => {})
      .finally(() => setDefaultCommunityResolved(true));
  }, []);

  // Sync the chain-lock flag from the node's community ("big red stamp"). Off until a node sets it.
  useEffect(() => {
    setChainLocked(!!(impersonatedCommunity || hostCommunity)?.chainLocked);
  }, [impersonatedCommunity, hostCommunity]);

  // The browser tab wears the community's name AS ITS PROPERTIES SAY IT — the community
  // being viewed first, then the one driving the whole site (impersonated/host).
  useEffect(() => {
    const c = selectedCommunity || impersonatedCommunity || hostCommunity;
    document.title = c?.name ? c.name : '.seed: Lightseed, life recognising life';
  }, [selectedCommunity, impersonatedCommunity, hostCommunity]);

  // Sync the tokenisation flag (AI-token economy) from the node's community. Off until enabled.
  useEffect(() => {
    setTokenisationEnabled(!!(impersonatedCommunity || hostCommunity)?.tokenisationEnabled);
  }, [impersonatedCommunity, hostCommunity]);

  // MAY THIS PLACE WEAR THE YANTRA (domain/charterMark): the database's own custody statement
  // decides, once it has been read. Until then — the first paint, or a read that failed — the
  // charter this shell was built with stands in, so lightseed's own shell does not change its
  // ground and change it back. A shell built with another charter never draws it provisionally.
  const yantra = authorityRead ? yantraEntitled(dataAuthority) : yantraEntitled({ nodeLid: charter.nodeLid });

  return {
    yantra,
    hostCommunity, setHostCommunity, dataAuthority, seedView, setSeedView,
    hostResolved, hostCommunityResolved, defaultCommunity, setDefaultCommunity, defaultCommunityResolved,
    impersonatedCommunity, setImpersonatedCommunity,
    activeCommunity, activeDataDomain,
  };
}
export type HostNode = ReturnType<typeof useHostNode>;

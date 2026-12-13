import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Lifetree } from '../types';
import {
  openDissolution, consentDissolution, acceptDissolution, withdrawDissolution, sealDissolution,
  getLifetreeById, getPersonPresence,
} from '@backend';
import { graphStore, linksToTree } from '../services/store';
import {
  DISSOLVED_INTO, DISSOLVE_REQUEST, dissolvedAtMsOf, readDissolvingIntent,
  type DissolvingIntent,
} from '../domain/dissolution';
import { consentAsked, knockWaits } from '../domain/views/dissolution';
import { GROUNDED_IN } from '../domain/grounding';
import { showsPersonName } from '../domain/publicName';

// A TREE DISSOLVES, FOR THE FACES (domain/dissolution, 2026-12-13). The faces of a dissolution —
// the dissolving tree's card, the receiving tree's card, the dialog — read and act through this
// hook, never by their own hand (eslint.faces-ratchet). Every reading walks the LIN through the
// graph port and hydrates each tree through the ordinary read, so the same code serves the origin
// and the independent node, and a tree this reader may not see comes back null on both.
//
// What a face may trust: the readings are a moment old. Every act is the server's to judge; a
// refusal arrives as an Error whose message is a dictionary key.

export const dissolutionActs = {
  open: openDissolution,
  consent: consentDissolution,
  accept: acceptDissolution,
  withdraw: withdrawDissolution,
  seal: sealDissolution,
};

// A tree's keepers as the law counts them: its anchor and every keeper link.
const keeperUidsOf = async (tree: Lifetree): Promise<string[]> => {
  const links = await linksToTree(tree);
  return [...new Set([tree.anchorUid, ...links.filter(l => l.rel === 'keeper').map(l => l.from)])].filter(Boolean);
};

const treeAt = (id: string): Promise<Lifetree | null> => getLifetreeById(id).then(t => (t as Lifetree | null) ?? null).catch(() => null);

// What a tree's record holds of its dissolution right now — for the page and the lists to follow
// after an act (the intent as it stands, or the end and the closed chain's last head).
export const freshDissolutionPatch = async (treeId: string): Promise<Partial<Lifetree>> => {
  const fresh = await treeAt(treeId);
  if (!fresh) return {};
  return {
    dissolving: fresh.dissolving, dissolvedAt: fresh.dissolvedAt, dissolvedAs: fresh.dissolvedAs,
    validated: fresh.validated, latestHash: fresh.latestHash, blockHeight: fresh.blockHeight,
  };
};

// One tree at the other end of a dissolution link. `tree` is null when it is gone, or hidden
// from this reader.
export interface DissolutionEnd { id: string; tree: Lifetree | null; intent: DissolvingIntent | null }
const endsOf = async (ids: string[]): Promise<DissolutionEnd[]> =>
  Promise.all([...new Set(ids)].filter(Boolean).map(async id => {
    const tree = await treeAt(id);
    return { id, tree, intent: tree ? readDissolvingIntent(tree.dissolving) : null };
  }));

export interface DissolutionReading {
  treeId: string;
  tree: Lifetree;                       // the tree as just read — or the page's own copy when that read did not land
  intent: DissolvingIntent | null;      // the intent standing on it
  into: Lifetree | null;                // the tree the intent names, as this reader sees it
  intoKeeperUids: string[];
  carrier: DissolutionEnd | null;       // for a dissolved tree: the tree that carries it (none = the wind)
  knocks: DissolutionEnd[];             // trees asking to dissolve into this one
  carried: DissolutionEnd[];            // trees that dissolved into this one
  grounds: number;                      // visions standing in it (one of the facts of a bare tree)
}

// Everything a tree's page shows of dissolution. `reading` is null until the first reading
// lands, and never shown under another tree's name.
export const useTreeDissolution = (tree: Lifetree) => {
  const [read, setRead] = useState<DissolutionReading | null>(null);
  const [nonce, setNonce] = useState(0);
  const treeId = tree.id;
  useEffect(() => {
    let alive = true;
    (async () => {
      const fresh = (await treeAt(treeId)) ?? tree;
      const intent = readDissolvingIntent(fresh.dissolving);
      const dissolved = dissolvedAtMsOf(fresh.dissolvedAt) !== null;
      const [into, carrierLinks, knockLinks, carriedLinks, groundLinks] = await Promise.all([
        intent?.into ? treeAt(intent.into) : Promise.resolve(null),
        dissolved ? graphStore.linksFrom(treeId, DISSOLVED_INTO) : Promise.resolve([]),
        graphStore.linksTo(treeId, DISSOLVE_REQUEST),
        graphStore.linksTo(treeId, DISSOLVED_INTO),
        graphStore.linksTo(treeId, GROUNDED_IN),
      ]);
      const [intoKeeperUids, carrier, knocks, carried] = await Promise.all([
        into ? keeperUidsOf(into) : Promise.resolve([]),
        endsOf(carrierLinks.map(l => l.to)),
        endsOf(knockLinks.map(l => l.from)),
        endsOf(carriedLinks.map(l => l.from)),
      ]);
      if (!alive) return;
      setRead({
        treeId, tree: fresh, intent, into, intoKeeperUids,
        carrier: carrier[0] ?? null,
        // A knock is the intent's mirror: one whose tree no longer names this tree is not shown.
        knocks: knocks.filter(k => !k.tree || k.intent?.into === treeId),
        carried, grounds: groundLinks.length,
      });
    })().catch(() => { /* an unread reading stays unread: a face must not speak from a read that never landed */ });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the tree's identity and on what the page already knows of its end
  }, [treeId, nonce, tree.dissolvedAt, tree.dissolving]);
  // After an act the old reading is dropped at once: the page falls back to its own (patched)
  // copy of the tree and offers no hand from a reading the act has made untrue.
  const reload = useCallback(() => { setRead(null); setNonce(n => n + 1); }, []);
  return { reading: read?.treeId === treeId ? read : null, reload };
};

// The names a card shows beside each yes: a being's public name, or null when they are
// anonymous, unnamed or not readable — the card then says "a keeper".
export const useKeeperNames = (uids: readonly string[]): Record<string, string | null> => {
  const key = useMemo(() => [...new Set(uids)].filter(Boolean).sort().join(','), [uids]);
  const [names, setNames] = useState<Record<string, string | null>>({});
  useEffect(() => {
    let alive = true;
    const list = key ? key.split(',') : [];
    Promise.all(list.map(uid => getPersonPresence(uid)
      .then(p => [uid, p && showsPersonName(p) ? p.displayName : null] as const)
      .catch(() => [uid, null] as const)))
      .then(pairs => { if (alive) setNames(Object.fromEntries(pairs)); });
    return () => { alive = false; };
  }, [key]);
  return names;
};

// THE YESES ASKED OF THIS READER (2026-12-13) — so an open dissolution does not wait on a keeper
// who was never told. Over the trees the session says they keep:
//   `consents` — a dissolution stands open on the tree and this keeper has not said yes;
//   `knocks`   — another tree asks to dissolve into the tree and no present keeper has answered.
// The first is read off the session's own copies; the second is one links read per kept tree
// (few). Shown on the reader's own profile; it is the only telling there is — no mail, no push.
export interface DissolutionAsks { consents: Lifetree[]; knocks: { into: Lifetree; from: DissolutionEnd }[] }
export const useDissolutionAsks = (uid: string | null | undefined, kept: readonly Lifetree[]): DissolutionAsks => {
  const living = useMemo(() => kept.filter(tr => dissolvedAtMsOf(tr.dissolvedAt) === null), [kept]);
  const consents = useMemo(() => living.filter(tr => consentAsked(uid, tr)), [living, uid]);
  const key = useMemo(() => living.map(tr => tr.id).sort().join(','), [living]);
  const [knocks, setKnocks] = useState<{ key: string; list: DissolutionAsks['knocks'] }>({ key: '', list: [] });
  useEffect(() => {
    if (!uid || !key) return;
    let alive = true;
    Promise.all(living.map(async into => {
      const links = await graphStore.linksTo(into.id, DISSOLVE_REQUEST).catch(() => []);
      if (links.length === 0) return [];
      const [ends, keepers] = await Promise.all([endsOf(links.map(l => l.from)), keeperUidsOf(into)]);
      return ends.filter(e => knockWaits(e.intent, into.id, keepers)).map(from => ({ into, from }));
    })).then(per => { if (alive) setKnocks({ key, list: per.flat() }); }).catch(() => {});
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the SET of kept trees, not the array's identity
  }, [uid, key]);
  return { consents, knocks: uid && knocks.key === key ? knocks.list : [] };
};

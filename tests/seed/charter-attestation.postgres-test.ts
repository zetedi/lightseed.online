// THE NODE ATTESTS A CHARTER against real PostgreSQL (ring 2026-12-08, the mark): the origin's
// law (firestore.rules nodeAttestsCharter, charterAttestationInShape) on the independent node,
// asked through the API as the restricted runtime role with real bearers. The same sentences
// (src/domain/charterMark.ts mayAttestCharter) hold on both soils;
// tests/rules/firestore.rules-test.ts asks the origin the same questions.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startCluster, type Cluster } from './harness';
import { createApi } from '../../seed/api/server.mjs';
import { createAuthenticator } from '../../seed/api/auth.mjs';
import { authFixture } from './auth-fixture.mjs';
import { attestationOf } from '../../src/domain/charterMark';

let cluster: Cluster;
beforeAll(() => { cluster = startCluster(55464); });
afterAll(() => cluster.stop());

type Json = Record<string, any>;
const LID = (n: number) => `019a0000-0000-7000-8000-${String(n).padStart(12, '0')}`;
const NODE_LID = LID(10);
const G = 'a'.repeat(64);
const L = 'b'.repeat(64);
const PEOPLE = ['alice', 'bob', 'mallory', 'carol', 'staff'];
const serve = async () => {
  const { db } = await cluster.fresh(3);
  const fixture = authFixture();
  for (const uid of PEOPLE.slice(2)) fixture.config.bindings.push({ subject: `issuer-${uid}`, uid });
  const server = createApi(db, await createAuthenticator(fixture.config), { nodeDomain: 'node.example' });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('missing_address');
  const base = `http://127.0.0.1:${address.port}`;
  const bearer = (who?: string): Record<string, string> => (who ? { authorization: 'Bearer ' + fixture.token({ sub: `issuer-${who}` }) } : {});
  const post = async (path: string, command: Json, who?: string) => {
    const r = await fetch(base + path, { method: 'POST', body: JSON.stringify(command), headers: { ...bearer(who), 'content-type': 'application/json' } });
    return { status: r.status, body: await r.json() as Json };
  };
  const get = async (path: string, who?: string) => {
    const r = await fetch(base + path, { headers: bearer(who) });
    return { status: r.status, body: await r.json() as Json };
  };
  const close = async () => { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); await db.close(); };
  const count = (where: string) => Number(cluster.sql(`SELECT count(*) FROM ${where}`));
  // The gestures as the shell makes them.
  const attest = (who: string | undefined, from = 'node', to = 'garden', over: Json = {}) =>
    post('/v1/links/command', { action: 'link', from, rel: 'attests_charter', to, genesisMd: G, linMd: L, ...over }, who);
  const withdraw = (who: string | undefined, from = 'node', to = 'garden') => post('/v1/links/command', { action: 'unlink', from, rel: 'attests_charter', to }, who);
  return { post, get, close, sql: cluster.sql, count, attest, withdraw };
};

// ALICE founded `node`, the community the database names as its governing node; MALLORY holds a
// keeper link on it, CAROL a steward link. BOB founded `garden`; ALICE also founded `other`.
const world = (sql: (q: string) => string) => sql(`
  INSERT INTO users VALUES ${PEOPLE.map(p => `('${p}','{"displayName":"${p}"}')`).join(',')};
  INSERT INTO persons VALUES ${PEOPLE.map((p, i) => `('${p}','{"uid":"${p}","lid":"${LID(i + 1)}","displayName":"${p}"}')`).join(',')};
  INSERT INTO admins VALUES ('staff','{}');
  INSERT INTO config VALUES ('dataAuthority','{"version":1,"nodeLid":"${NODE_LID}"}');
  INSERT INTO communities VALUES
    ('node','{"lid":"${NODE_LID}","name":"The node","anchorUid":"alice","domain":"node.example"}'),
    ('garden','{"lid":"${LID(11)}","name":"Garden","anchorUid":"bob","domain":"garden.example"}'),
    ('other','{"lid":"${LID(12)}","name":"Other","anchorUid":"alice","domain":"other.example"}');
  INSERT INTO links(from_id,rel,to_id,lid) VALUES
    ('mallory','keeper','node','${LID(21)}'),('carol','steward','node','${LID(22)}'),('carol','member','node','${LID(23)}');
`);

describe("the node's word about its charter on the independent node", () => {
  it("the governing community's keepers attest another community; the edge is read by anyone, as an attestation", async () => {
    const t = await serve();
    try {
      world(t.sql);
      const made = await t.attest('alice');
      expect(made.status).toBe(200);
      expect(made.body).toMatchObject({ from: 'node', rel: 'attests_charter', to: 'garden', linked: true });
      expect((await t.attest('mallory', 'node', 'other')).status).toBe(200);   // a keeper link: a full peer
      expect(t.sql(`SELECT lid ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7' FROM links WHERE from_id='node' AND rel='attests_charter' AND to_id='garden'`)).toBe('t');
      // Both directions through the graph door, signed out — and each row reads as the law's attestation.
      const received = await t.get('/v1/links?to=garden&rel=attests_charter');
      expect(received.status).toBe(200);
      expect(received.body.links.map(attestationOf)).toEqual([{ issuerId: 'node', communityId: 'garden', genesisMd: G, linMd: L }]);
      const given = await t.get('/v1/links?from=node&rel=attests_charter');
      expect(given.body.links.map((l: Json) => l.to).sort()).toEqual(['garden', 'other']);
    } finally { await t.close(); }
  });

  it('never a steward, a member, a stranger, the attested community, staff — nor signed out', async () => {
    const t = await serve();
    try {
      world(t.sql);
      for (const who of ['carol', 'bob', 'staff']) expect((await t.attest(who)).status).toBe(403);
      expect((await t.attest(undefined)).status).toBe(401);
      expect(t.count(`links WHERE rel='attests_charter'`)).toBe(0);
    } finally { await t.close(); }
  });

  it('only the community the database names: another community speaks no charter here', async () => {
    const t = await serve();
    try {
      world(t.sql);
      expect((await t.attest('alice', 'other', 'garden')).status).toBe(403);   // ALICE keeps `other` — it is not the node
      expect((await t.attest('bob', 'garden', 'other')).status).toBe(403);
      t.sql(`UPDATE config SET doc='{"version":2,"nodeLid":"${NODE_LID}"}' WHERE id='dataAuthority'`);
      expect((await t.attest('alice')).status).toBe(403);                       // a custody statement this seed does not know
      t.sql(`DELETE FROM config WHERE id='dataAuthority'`);
      expect((await t.attest('alice')).status).toBe(403);                       // a database that names no custodian attests nothing
      expect(t.count(`links WHERE rel='attests_charter'`)).toBe(0);
    } finally { await t.close(); }
  });

  it("carrying the node's true name proves nothing: while a twin wears it, no one speaks for the node", async () => {
    const t = await serve();
    try {
      world(t.sql);
      // A lid is its founder's to write at birth: BOB founds a twin that wears the node's name.
      t.sql(`INSERT INTO communities VALUES ('twin','{"lid":"${NODE_LID}","name":"The node","anchorUid":"bob","domain":"twin.example"}')`);
      expect((await t.attest('bob', 'twin', 'garden')).status).toBe(403);
      expect((await t.attest('alice')).status).toBe(403);     // fail closed: the true node waits for the mend
      expect(t.count(`links WHERE rel='attests_charter'`)).toBe(0);
      expect(t.count(`communities WHERE doc->>'lid'='${NODE_LID}'`)).toBe(2);   // what the keeper's audit (seed.repair_lid_index) reports as twins
      t.sql(`DELETE FROM communities WHERE id='twin'`);
      expect((await t.attest('alice')).status).toBe(200);
    } finally { await t.close(); }
  });

  it('about another community that exists — never itself, never nothing', async () => {
    const t = await serve();
    try {
      world(t.sql);
      expect((await t.attest('alice', 'node', 'node')).status).toBe(400);
      expect((await t.attest('alice', 'node', 'nowhere')).status).toBe(403);
      expect((await t.attest('alice', 'nowhere', 'garden')).status).toBe(403);
      expect(t.count(`links WHERE rel='attests_charter'`)).toBe(0);
    } finally { await t.close(); }
  });

  it("carries the charter's two paper hashes, in shape, and nothing else", async () => {
    const t = await serve();
    try {
      world(t.sql);
      for (const over of [{ genesisMd: G.toUpperCase() }, { linMd: L.slice(1) }, { linMd: 7 }, { weight: 9 }, { lid: LID(99) }, { createdAt: 'forged' }]) {
        expect((await t.attest('alice', 'node', 'garden', over)).status).toBe(400);
      }
      expect((await t.post('/v1/links/command', { action: 'link', from: 'node', rel: 'attests_charter', to: 'garden', linMd: L }, 'alice')).status).toBe(400);
      // The hashes ride on no other relation, and an unlink carries none.
      expect((await t.post('/v1/links/command', { action: 'link', from: 'node', rel: 'recognises', to: 'garden', genesisMd: G, linMd: L }, 'alice')).status).toBe(400);
      expect((await t.post('/v1/links/command', { action: 'unlink', from: 'node', rel: 'attests_charter', to: 'garden', genesisMd: G, linMd: L }, 'alice')).status).toBe(400);
      expect(t.count(`links WHERE rel='attests_charter'`)).toBe(0);
      expect((await t.attest('alice')).status).toBe(200);
    } finally { await t.close(); }
  });

  it('a word that stands is not written over: it is withdrawn and given again', async () => {
    const t = await serve();
    try {
      world(t.sql);
      expect((await t.attest('alice')).status).toBe(200);
      expect((await t.attest('alice', 'node', 'garden', { genesisMd: L })).status).toBe(403);
      expect(t.sql(`SELECT doc->>'genesisMd' FROM links WHERE from_id='node' AND rel='attests_charter' AND to_id='garden'`)).toBe(G);
      expect((await t.withdraw('alice')).status).toBe(200);
      expect((await t.attest('alice', 'node', 'garden', { genesisMd: L })).status).toBe(200);
      expect(t.sql(`SELECT doc->>'genesisMd' FROM links WHERE from_id='node' AND rel='attests_charter' AND to_id='garden'`)).toBe(L);
    } finally { await t.close(); }
  });

  it("withdrawn by the issuer's keepers, or staff's mend — never by the attested community", async () => {
    const t = await serve();
    try {
      world(t.sql);
      expect((await t.attest('alice')).status).toBe(200);
      for (const who of ['bob', 'carol']) expect((await t.withdraw(who)).status).toBe(403);
      expect((await t.withdraw(undefined)).status).toBe(401);
      expect(t.count(`links WHERE rel='attests_charter'`)).toBe(1);
      expect((await t.withdraw('staff')).status).toBe(200);
      expect((await t.attest('alice')).status).toBe(200);
      expect((await t.withdraw('mallory')).status).toBe(200);
      expect(t.count(`links WHERE rel='attests_charter'`)).toBe(0);
      // The runtime role's own withdrawal policy never releases the relation.
      expect(t.sql(`SELECT pg_get_expr(polqual, polrelid) LIKE '%attests_charter%' FROM pg_policy WHERE polname='links_own_withdraw'`)).toBe('t');
    } finally { await t.close(); }
  });

  it("the pattern and the badge are the community's own dials: its keeper turns them, no one else", async () => {
    const t = await serve();
    try {
      world(t.sql);
      const turn = (who: string, patch: Json) => t.post('/v1/docs/command', { action: 'update', collection: 'communities', id: 'garden', patch }, who);
      expect((await turn('bob', { pattern: 'leaf', showCharterMark: true })).status).toBe(200);
      expect(t.sql(`SELECT doc->>'pattern', doc->>'showCharterMark' FROM communities WHERE id='garden'`)).toBe('leaf|true');
      expect((await turn('mallory', { pattern: 'plain' })).status).toBe(403);
      expect((await turn('alice', { showCharterMark: false })).status).toBe(403);   // the issuer attests; it does not dress the garden
    } finally { await t.close(); }
  });
});

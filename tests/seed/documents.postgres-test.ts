// THE DOCUMENT DOOR against real PostgreSQL (ring 2026-11-02): the law of firestore.rules, asked
// through the API as the restricted runtime role — reads under the row policies, writes through
// seed.doc_write, love through seed.love_toggle — with the refusals the rules tests prove on the
// Firebase side: forged anchors, frozen fields, another's slot, a chain block's deletion, the
// outsider's touch on a circle's decision, a double-booked bed.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startCluster, type Cluster } from './harness';
import { createApi } from '../../seed/api/server.mjs';
import { createAuthenticator } from '../../seed/api/auth.mjs';
import { authFixture } from './auth-fixture.mjs';
import type { BedMarks } from '../../src/domain/bedUnit';

let cluster: Cluster;
beforeAll(() => { cluster = startCluster(55441); });
afterAll(() => cluster.stop());

type Json = Record<string, any>;
const serve = async () => {
  const { db } = await cluster.fresh(3);
  const fixture = authFixture();
  fixture.config.bindings.push({ subject: 'issuer-carol', uid: 'carol' }, { subject: 'issuer-staff', uid: 'staff' });
  const server = createApi(db, await createAuthenticator(fixture.config), { nodeDomain: 'node.example' });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('missing_address');
  const base = `http://127.0.0.1:${address.port}`;
  const tokens: Record<string, string> = { alice: fixture.token(), bob: fixture.token({ sub: 'issuer-bob' }), carol: fixture.token({ sub: 'issuer-carol' }), staff: fixture.token({ sub: 'issuer-staff' }) };
  const headers = (who?: string): Record<string, string> => (who ? { authorization: 'Bearer ' + tokens[who] } : {});
  const get = async (path: string, who?: string) => { const r = await fetch(base + path, { headers: headers(who) }); return { status: r.status, body: await r.json() as Json }; };
  const post = async (command: Json, who?: string) => {
    const r = await fetch(base + '/v1/docs/command', { method: 'POST', body: JSON.stringify(command), headers: { ...headers(who), 'content-type': 'application/json' } });
    return { status: r.status, body: await r.json() as Json };
  };
  const close = async () => { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); await db.close(); };
  return { db, get, post, close, sql: cluster.sql };
};

describe('the document door', () => {
  // ONE NAME, ONE BEING (migration 080): a keeper or steward link is read by id alone, so a tree
  // and a community never stand under one id, whichever hand writes the row.
  it('refuses a community under a tree\'s id and a tree under a community\'s, from every hand', async () => {
    const t = await serve();
    try {
      t.sql(`INSERT INTO admins VALUES ('staff','{}');
        INSERT INTO lifetrees VALUES ('t1','{"name":"Oak","anchorUid":"bob","treeType":"LIFETREE","visibility":"public"}');
        INSERT INTO communities VALUES ('c1','{"name":"Circle","anchorUid":"bob","domain":"c.example","door":"invite"}');`);
      const community = (anchorUid: string) => ({ name: 'Born', anchorUid, domain: 'born.example' });
      const tree = (anchorUid: string) => ({ name: 'Born', anchorUid, treeType: 'LIFETREE', visibility: 'public', validated: false, validatorId: null });
      // A stranger, the tree's own keeper and staff are each refused, with the door's plain word.
      for (const who of ['alice', 'bob', 'staff']) {
        const refusedCommunity = await t.post({ action: 'create', collection: 'communities', id: 't1', data: community(who) }, who);
        expect([refusedCommunity.status, refusedCommunity.body]).toEqual([403, { error: 'forbidden' }]);
        const refusedTree = await t.post({ action: 'create', collection: 'lifetrees', id: 'c1', data: tree(who) }, who);
        expect([refusedTree.status, refusedTree.body]).toEqual([403, { error: 'forbidden' }]);
      }
      // The same births under a free id pass: the refusal was the id's.
      expect((await t.post({ action: 'create', collection: 'communities', id: 'free1', data: community('alice') }, 'alice')).status).toBe(200);
      expect((await t.post({ action: 'create', collection: 'lifetrees', id: 'free2', data: tree('alice') }, 'alice')).status).toBe(200);
      // The soil itself holds it, whatever door a row comes through: the owner's own hand is refused too,
      // on a birth and on a row renamed into the other's id.
      expect(() => t.sql(`INSERT INTO communities VALUES ('t1','{"name":"X","anchorUid":"alice"}');`)).toThrow(/never share an id/);
      expect(() => t.sql(`INSERT INTO lifetrees VALUES ('c1','{"name":"X","anchorUid":"alice"}');`)).toThrow(/never share an id/);
      expect(() => t.sql(`UPDATE communities SET id='t1' WHERE id='free1';`)).toThrow(/never share an id/);
      expect(() => t.sql(`UPDATE lifetrees SET id='c1' WHERE id='free2';`)).toThrow(/never share an id/);
      expect(t.sql(`SELECT count(*) FROM (SELECT id FROM lifetrees INTERSECT SELECT id FROM communities) s;`)).toBe('0');
    } finally { await t.close(); }
  });
  it('reads one document under the get law and pages under the row policies, as the asking hand alone', async () => {
    const t = await serve();
    try {
      t.sql(`INSERT INTO users VALUES ('alice','{"displayName":"Alice","invitesRemaining":7}'),('bob','{"displayName":"Bob"}');
        INSERT INTO persons VALUES ('alice','{"uid":"alice","lid":"019a0000-0000-7000-8000-000000000001","displayName":"Alice","anonymous":true}');
        INSERT INTO stays VALUES ('s1','{"uid":"bob","hostUid":"alice","bedId":"bed1","status":"requested","fromDate":"2026-12-01","toDate":"2026-12-02","createdAt":"2026-11-01T10:00:00.000000Z"}'),
          ('s2','{"uid":"carol","hostUid":"alice","bedId":"bed1","status":"requested","fromDate":"2026-12-05","toDate":"2026-12-06","createdAt":"2026-11-01T11:00:00.000000Z"}');
        INSERT INTO network_invites VALUES ('token1','{"email":"x@y.z","invitedByUserId":"alice","status":"pending"}');
        INSERT INTO rays VALUES ('t1__2026-11-01__carer','{"holderUid":"alice","units":1,"treeId":"t1"}');`);
      expect((await t.get('/v1/docs/users?id=alice', 'alice')).body.doc).toMatchObject({ id: 'alice', displayName: 'Alice' });
      expect((await t.get('/v1/docs/users?id=alice', 'bob')).status).toBe(404);
      expect((await t.get('/v1/docs/users?id=alice')).status).toBe(404);
      expect((await t.get('/v1/docs/persons?id=alice')).body.doc.anonymous).toBe(true);
      // Lists: the host sees both stays newest-first with a cursor; a guest sees only their own; strangers none.
      const host = (await t.get('/v1/docs/stays?f.hostUid=alice&order=newest&limit=1', 'alice')).body;
      expect(host.items.map((s: Json) => s.id)).toEqual(['s2']); expect(host.next).toEqual(expect.any(Array));
      const more = (await t.get('/v1/docs/stays?f.hostUid=alice&order=newest&limit=1&after=' + encodeURIComponent(JSON.stringify(host.next)), 'alice')).body;
      expect(more.items.map((s: Json) => s.id)).toEqual(['s1']); expect(more.next).toBeNull();
      expect((await t.get('/v1/docs/stays?f.hostUid=alice', 'bob')).body.items.map((s: Json) => s.id)).toEqual(['s1']);
      expect((await t.get('/v1/docs/stays?f.hostUid=alice')).body.items).toEqual([]);
      expect((await t.get('/v1/docs/rays?f.holderUid=alice', 'alice')).body.items).toHaveLength(1);
      expect((await t.get('/v1/docs/rays?f.holderUid=alice', 'bob')).body.items).toHaveLength(0);
      // A capability token is fetched by anyone holding it; its list stays with the inviter.
      expect((await t.get('/v1/docs/network_invites?id=token1')).body.doc.email).toBe('x@y.z');
      expect((await t.get('/v1/docs/network_invites?f.email=x@y.z', 'bob')).body.items).toEqual([]);
      expect((await t.get('/v1/docs/network_invites?f.email=x@y.z', 'alice')).body.items).toHaveLength(1);
      // Malformed asks never reach the database.
      expect((await t.get('/v1/docs/stays?f.note=x', 'alice')).status).toBe(400);
      expect((await t.get('/v1/docs/nowhere?id=x', 'alice')).status).toBe(400);
      expect((await t.get('/v1/docs/stays?id=s1&f.uid=bob', 'alice')).status).toBe(400);
      expect((await t.get('/v1/docs/pulse_signatures?id=x', 'alice')).status).toBe(400);
    } finally { await t.close(); }
  });

  it('writes as a claim: own profile, frozen identity, the forest law, the circle law, the one ledger', async () => {
    const t = await serve();
    try {
      // Users: self-create, never inflate the allowance, spend it, never touch another's.
      expect((await t.post({ action: 'create', collection: 'users', id: 'alice', data: { uid: 'alice', displayName: 'Alice', invitesRemaining: 7, createdAt: { $op: 'serverTime' } } }, 'alice')).status).toBe(200);
      expect((await t.post({ action: 'update', collection: 'users', id: 'alice', patch: { invitesRemaining: 1_000_000 } }, 'alice')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'users', id: 'alice', patch: { invitesRemaining: 6, 'siteTheme.primary': '#123' } }, 'alice')).body.doc).toMatchObject({ invitesRemaining: 6, siteTheme: { primary: '#123' } });
      expect((await t.post({ action: 'set', collection: 'users', id: 'alice', merge: true, data: { desires: { tree: true } } }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'set', collection: 'users', id: 'alice', merge: true, data: { desires: { tree: true } } }, 'alice')).body.doc.desires).toEqual({ tree: true });
      // Persons: own creation with a true name; the lid is frozen; signing fields are the signing command's.
      expect((await t.post({ action: 'create', collection: 'persons', id: 'alice', data: { uid: 'alice', lid: '019a0000-0000-7000-8000-000000000001', displayName: 'Alice', publicKeyPem: null } }, 'alice')).status).toBe(200);
      expect((await t.post({ action: 'update', collection: 'persons', id: 'alice', patch: { lid: '019a0000-0000-7000-8000-000000000009' } }, 'alice')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'persons', id: 'alice', patch: { signingState: 'active' } }, 'alice')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'persons', id: 'alice', patch: { anonymous: true } }, 'alice')).body.doc.anonymous).toBe(true);
      expect((await t.post({ action: 'create', collection: 'persons', id: 'bob', data: { uid: 'bob' } }, 'alice')).status).toBe(403);
      // Trees: born with the planter's own anchor, unvalidated, at the root; a stranger cannot edit; the anchor cannot self-validate.
      const born = await t.post({ action: 'create', collection: 'lifetrees', id: 't1', data: { name: 'Oak', anchorUid: 'alice', treeType: 'LIFETREE', visibility: 'public', domain: 'node.example', genesisHash: 'g', latestHash: 'g', blockHeight: 0, validated: false, validatorId: null } }, 'alice');
      expect(born.status).toBe(200);
      expect((await t.post({ action: 'create', collection: 'lifetrees', id: 't2', data: { name: 'Forged', anchorUid: 'bob', treeType: 'LIFETREE' } }, 'alice')).status).toBe(403);
      expect((await t.post({ action: 'create', collection: 'lifetrees', id: 't3', data: { name: 'Claimed', anchorUid: 'alice', treeType: 'LIFETREE', validated: true, validatorId: 'alice' } }, 'alice')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'lifetrees', id: 't1', patch: { name: 'Great Oak', updatedAt: { $op: 'serverTime' } } }, 'alice')).body.doc.name).toBe('Great Oak');
      expect((await t.post({ action: 'update', collection: 'lifetrees', id: 't1', patch: { name: 'Mine' } }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'lifetrees', id: 't1', patch: { validated: true, validatorId: 'alice' } }, 'alice')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'lifetrees', id: 't1', patch: { latestHash: 'moved', blockHeight: 1 } }, 'alice')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'lifetrees', id: 't1', patch: { anchorUid: 'bob' } }, 'alice')).status).toBe(403);
      // A bed: domainless, at a real place or in a house; a secret tree born public is refused.
      expect((await t.post({ action: 'create', collection: 'lifetrees', id: 'bed1', data: { name: 'Bed', anchorUid: 'alice', treeType: 'BED', domain: '', latitude: 47.5, longitude: 19.0, visibility: 'node' } }, 'alice')).status).toBe(200);
      expect((await t.post({ action: 'create', collection: 'lifetrees', id: 'bed2', data: { name: 'Bed', anchorUid: 'alice', treeType: 'BED', domain: 'node.example', latitude: 47.5, longitude: 19.0 } }, 'alice')).status).toBe(403);
      expect((await t.post({ action: 'create', collection: 'lifetrees', id: 'bed3', data: { name: 'Nowhere', anchorUid: 'alice', treeType: 'BED', domain: '', latitude: 999, longitude: 0 } }, 'alice')).status).toBe(403);
      expect((await t.post({ action: 'create', collection: 'lifetrees', id: 'secret', data: { name: 'S', anchorUid: 'alice', treeType: 'SECRET', visibility: 'public' } }, 'alice')).status).toBe(403);
      // Love: one atomic gesture, the own slot readable by its holder alone, the tally public.
      expect((await t.post({ action: 'love', kind: 'lifetrees', id: 't1' }, 'bob')).body).toEqual({ loved: true, loveCount: 1 });
      expect((await t.post({ action: 'love', kind: 'lifetrees', id: 't1' }, 'alice')).body).toEqual({ loved: true, loveCount: 2 });
      expect((await t.post({ action: 'love', kind: 'lifetrees', id: 't1' }, 'bob')).body).toEqual({ loved: false, loveCount: 1 });
      expect((await t.get('/v1/docs/lifetree_loves?parent=t1&id=alice', 'alice')).status).toBe(200);
      expect((await t.get('/v1/docs/lifetree_loves?parent=t1&id=alice', 'bob')).status).toBe(404);
      expect((await t.get('/v1/docs/lifetrees?id=t1')).body.doc.loveCount).toBe(1);
      expect((await t.post({ action: 'create', collection: 'lifetree_loves', parent: 't1', id: 'carol', data: { uid: 'carol' } }, 'carol')).status).toBe(403);
      // The circle's decision: born standalone by a member; an outsider cannot even mark it seen; a hand appends only itself.
      t.sql(`INSERT INTO communities VALUES ('c1','{"name":"Circle","anchorUid":"alice","domain":"c.example","door":"invite"}');
        INSERT INTO links(from_id,rel,to_id,lid) VALUES ('bob','member','c1','l1');`);
      const decision = { type: 'decision', communityId: 'c1', authorId: 'bob', proposedBy: 'bob', visibility: 'community', nature: 'general', title: 'T', body: '', previousHash: 'DECISION', hash: 'h', status: 'open', positions: [], createdAt: { $op: 'serverTime' } };
      expect((await t.post({ action: 'create', collection: 'pulses', id: 'd1', data: decision }, 'bob')).status).toBe(200);
      expect((await t.post({ action: 'create', collection: 'pulses', id: 'd2', data: { ...decision, authorId: 'alice' } }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'create', collection: 'pulses', id: 'd3', data: { ...decision, lifetreeId: 't1' } }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'd1', patch: { seenBy: { $op: 'arrayUnion', values: ['carol'] } } }, 'carol')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'd1', patch: { seenBy: { $op: 'arrayUnion', values: ['alice'] } } }, 'alice')).body.doc.seenBy).toEqual(['alice']);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'd1', patch: { seenBy: { $op: 'arrayUnion', values: ['bob'] } } }, 'alice')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'd1', patch: { title: 'Rewritten' } }, 'bob')).status).toBe(403);
      // A concern by a member enters listening; only the proposer, a keeper or staff lifts it; a passed decision never erases.
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'd1', patch: { listening: true, concerns: [{ by: 'alice', note: 'wait', at: '2026-11-01T10:00:00.000Z' }] } }, 'alice')).status).toBe(200);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'd1', patch: { listening: false } }, 'carol')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'd1', patch: { listening: false } }, 'bob')).status).toBe(200);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'd1', patch: { status: 'withdrawn', withdrawnHash: 'w', withdrawnAt: { $op: 'serverTime' } }, expect: { status: 'open' } }, 'bob')).status).toBe(200);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'd1', patch: { status: 'open' }, expect: { status: 'open' } }, 'bob')).status).toBe(409);
      // A chain block is never deleted from a client; a standalone record by its author is.
      t.sql(`INSERT INTO pulses VALUES ('b1','{"type":"tree_growth","lifetreeId":"t1","authorId":"alice","hash":"h1","previousHash":"g","visibility":"public"}');`);
      expect((await t.post({ action: 'delete', collection: 'pulses', id: 'b1' }, 'alice')).status).toBe(403);
      expect((await t.post({ action: 'delete', collection: 'pulses', id: 'b1' }, 'staff')).status).toBe(403);
      expect((await t.post({ action: 'create', collection: 'pulses', id: 'e1', data: { type: 'event', title: 'Gathering', authorId: 'alice', domain: 'node.example', visibility: 'public', previousHash: 'EVENT', hash: 'e' } }, 'alice')).status).toBe(200);
      // A bed with the signup (migration 082): the switch is one of the event's own keys, and
      // only a hand that may edit the gathering turns it.
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'e1', patch: { eventBeds: true } }, 'alice')).status).toBe(200);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'e1', patch: { eventBeds: false } }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'e1', patch: { eventBeds: false, circleCommunityId: 'x' } }, 'alice')).status).toBe(403);
      expect((await t.get('/v1/docs/pulses?id=e1', 'alice')).body.doc.eventBeds).toBe(true);
      // The shell's own birth (the document door) carries the switch from the first moment.
      expect((await t.post({ action: 'create', collection: 'pulses', id: 'e2', data: { type: 'event', title: 'Vigil', authorId: 'alice', domain: 'node.example', visibility: 'public', previousHash: 'EVENT', hash: 'e2', eventBeds: true } }, 'alice')).status).toBe(200);
      expect((await t.get('/v1/docs/pulses?id=e2', 'alice')).body.doc.eventBeds).toBe(true);
      // The keeper of the gathering's community turns it too, though another authored it; a member does not.
      t.sql(`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('alice','keeper','c1','k1');
        INSERT INTO pulses VALUES ('e3','{"type":"event","title":"Circle night","authorId":"dora","communityId":"c1","domain":"c.example","visibility":"public","previousHash":"COMMUNITY_EVENT","hash":"e3"}');`);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'e3', patch: { eventBeds: true } }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'e3', patch: { eventBeds: true } }, 'alice')).status).toBe(200);
      // ...and a keeper's adoption of a standalone gathering may carry it (f2).
      t.sql(`INSERT INTO pulses VALUES ('e4','{"type":"event","title":"At the door","authorId":"dora","domain":"c.example","visibility":"public","previousHash":"EVENT","hash":"e4"}');`);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'e4', patch: { communityId: 'c1', eventBeds: true } }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'pulses', id: 'e4', patch: { communityId: 'c1', eventBeds: true } }, 'alice')).status).toBe(200);
      expect((await t.get('/v1/docs/pulses?id=e4', 'alice')).body.doc).toMatchObject({ communityId: 'c1', eventBeds: true });
      expect((await t.post({ action: 'delete', collection: 'pulses', id: 'e1' }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'delete', collection: 'pulses', id: 'e1' }, 'alice')).body).toEqual({ id: 'e1', doc: null });
      // Staff: named from governed records, never a claim.
      t.sql(`INSERT INTO admins VALUES ('staff','{}');`);
      expect((await t.post({ action: 'update', collection: 'lifetrees', id: 't1', patch: { validated: true, validatorId: 'staff' } }, 'staff')).status).toBe(200);
      expect((await t.post({ action: 'set', collection: 'config', id: 'limits', data: { maxLifetrees: 3 }, merge: true }, 'staff')).status).toBe(200);
      expect((await t.post({ action: 'set', collection: 'config', id: 'limits', data: { maxLifetrees: 300 }, merge: true }, 'alice')).status).toBe(403);
      expect((await t.get('/v1/docs/config?id=limits')).body.doc.maxLifetrees).toBe(3);
      expect((await t.get('/v1/docs/admins', 'alice')).body.items.map((a: Json) => a.id)).toEqual(['staff']);
      expect((await t.get('/v1/docs/admins')).body.items).toEqual([]);
    } finally { await t.close(); }
  });

  it('keeps a bed honest: a stay by its guest, answered by its host, mirrored as identity-free nights, never double-booked', async () => {
    const t = await serve();
    try {
      t.sql(`INSERT INTO lifetrees VALUES ('bed1','{"name":"Bed","anchorUid":"alice","treeType":"BED","visibility":"node","latitude":1,"longitude":2}');`);
      const stay = (uid: string, id: string, from: string, to: string, host = 'alice') =>
        t.post({ action: 'create', collection: 'stays', id, data: { uid, bedId: 'bed1', hostUid: host, fromDate: from, toDate: to, status: 'requested', nights: 2, lightHouseId: '', createdAt: { $op: 'serverTime' } } }, uid);
      expect((await stay('bob', 's1', '2026-12-01', '2026-12-03')).status).toBe(200);
      expect((await stay('bob', 's2', '2026-12-01', '2026-12-03', 'bob')).status).toBe(403);
      expect((await stay('bob', 's3', '2026-12-03', '2026-12-01')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'stays', id: 's1', patch: { status: 'accepted' } }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'stays', id: 's1', patch: { status: 'accepted', bedId: 'other' } }, 'alice')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'stays', id: 's1', patch: { status: 'accepted', updatedAt: { $op: 'serverTime' } } }, 'alice')).status).toBe(200);
      expect((await t.get('/v1/docs/lifetree_occupancy?parent=bed1')).body.items).toEqual([{ id: 's1', fromDate: '2026-12-01', toDate: '2026-12-03', stayId: 's1' }]);
      expect((await stay('carol', 's4', '2026-12-02', '2026-12-05')).status).toBe(200);
      expect((await t.post({ action: 'update', collection: 'stays', id: 's4', patch: { status: 'accepted' } }, 'alice')).body.error).toBe('stay_overlaps');
      expect((await t.post({ action: 'update', collection: 'stays', id: 's1', patch: { status: 'declined' } }, 'alice')).status).toBe(200);
      expect((await t.get('/v1/docs/lifetree_occupancy?parent=bed1')).body.items).toEqual([]);
      expect((await t.post({ action: 'update', collection: 'stays', id: 's4', patch: { status: 'accepted' } }, 'alice')).status).toBe(200);
      expect((await t.post({ action: 'delete', collection: 'stays', id: 's4' }, 'carol')).status).toBe(200);
      expect((await t.get('/v1/docs/lifetree_occupancy?parent=bed1')).body.items).toEqual([]);
      // A stay may name the gathering it was asked with (migration 082; domain/eventStay): two
      // short strings, judged against nothing — the name grants nothing — and frozen after birth.
      const asked = (id: string, extra: Json) =>
        t.post({ action: 'create', collection: 'stays', id, data: { uid: 'bob', bedId: 'bed1', hostUid: 'alice', fromDate: '2027-01-10', toDate: '2027-01-12', status: 'requested', nights: 2, lightHouseId: '', ...extra } }, 'bob');
      expect((await asked('e1', { eventId: 'gathering', eventTitle: 'Retreat' })).status).toBe(200);
      expect((await asked('e2', { eventId: 'no-such-gathering' })).status).toBe(200);
      expect((await asked('e3', { eventId: 'gathering', eventTitle: 'x'.repeat(240) })).status).toBe(200);
      // The length is counted in characters, not bytes: a title in another script fits as long.
      expect((await asked('e10', { eventId: 'gathering', eventTitle: '聚'.repeat(240) })).status).toBe(200);
      const refused: [string, Json][] = [['e4', { eventId: '' }], ['e5', { eventId: 7 }], ['e6', { eventId: null }], ['e7', { eventId: 'x'.repeat(129) }],
        ['e8', { eventId: 'gathering', eventTitle: 'x'.repeat(241) }], ['e9', { eventId: 'gathering', eventTitle: ['Retreat'] }]];
      for (const [id, extra] of refused) expect((await asked(id, extra)).status, id).toBe(403);
      expect((await t.post({ action: 'update', collection: 'stays', id: 'e1', patch: { status: 'accepted', eventId: 'another' } }, 'alice')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'stays', id: 'e2', patch: { status: 'accepted', eventTitle: 'Invented' } }, 'alice')).status).toBe(403);
      expect((await t.get('/v1/docs/stays?id=e1', 'alice')).body.doc).toMatchObject({ eventId: 'gathering', eventTitle: 'Retreat', status: 'requested' });
      // A view-hold is one's own, near-future only; anyone signed in sees it.
      expect((await t.post({ action: 'set', collection: 'bed_holds', parent: 'bed1', id: 'bob', data: { holderUid: 'bob', expiresAt: Date.now() + 120_000 } }, 'bob')).status).toBe(200);
      expect((await t.post({ action: 'set', collection: 'bed_holds', parent: 'bed1', id: 'carol', data: { holderUid: 'carol', expiresAt: Date.now() + 120_000 } }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'set', collection: 'bed_holds', parent: 'bed1', id: 'bob', data: { holderUid: 'bob', expiresAt: Date.now() + 86_400_000 } }, 'bob')).status).toBe(403);
      expect((await t.get('/v1/docs/bed_holds?parent=bed1', 'carol')).body.items).toHaveLength(1);
      expect((await t.get('/v1/docs/bed_holds?parent=bed1')).body.items).toHaveLength(0);
    } finally { await t.close(); }
  });

  // ROOMS AND FURNITURE (ring 2026-12-10, migration 077): a stay is asked of one bed and holds
  // a unit — closed is atomic. The origin judges with domain/bedUnit in functions/onStayWritten;
  // the node's seed.stay_unit is held to the same answers below.
  it('holds a closed unit whole: a private room, a double in a dormitory, freed whole, never given less than it asked', async () => {
    const t = await serve();
    try {
      const plant = (id: string, marks: Json = {}, anchor = 'alice', house = 'h1') =>
        t.sql(`INSERT INTO lifetrees VALUES ('${id}','${JSON.stringify({ name: id, anchorUid: anchor, treeType: 'BED', visibility: 'node', lightHouseId: house, ...marks })}');`);
      plant('oak1', { roomId: 'oak', roomName: 'Oak' }); plant('oak2', { roomId: 'oak', roomName: 'Oak' }); plant('oak3', { roomId: 'oak', roomName: 'Oak' });
      plant('dbl1', { roomId: 'dorm', roomShared: true, pieceId: 'p', pieceKind: 'one' }); plant('dbl2', { roomId: 'dorm', roomShared: true, pieceId: 'p', pieceKind: 'one' });
      plant('dorm3', { roomId: 'dorm', roomShared: true });
      const ask = (uid: string, id: string, bedId: string, from: string, to: string, unit?: string) =>
        t.post({ action: 'create', collection: 'stays', id, data: { uid, bedId, hostUid: 'alice', fromDate: from, toDate: to, status: 'requested', nights: 2, lightHouseId: 'h1', ...(unit ? { unit } : {}) } }, uid);
      const answer = (id: string, status: string) => t.post({ action: 'update', collection: 'stays', id, patch: { status } }, 'alice');
      const nights = async (bedId: string) => (await t.get(`/v1/docs/lifetree_occupancy?parent=${bedId}`)).body.items.map((o: Json) => o.id).sort();

      // The marks are the bed's own fields: its keeper sets them through the bed's edit door, no one else.
      expect((await t.post({ action: 'update', collection: 'lifetrees', id: 'oak1', patch: { roomName: 'The Oak Room' } }, 'alice')).status).toBe(200);
      expect((await t.post({ action: 'update', collection: 'lifetrees', id: 'oak1', patch: { roomShared: true } }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'lifetrees', id: 'dbl1', patch: { pieceId: '' } }, 'bob')).status).toBe(403);
      // A stay may name its unit, and only a known one.
      expect((await ask('bob', 'r1', 'oak2', '2027-01-10', '2027-01-12', 'room')).status).toBe(200);
      expect((await ask('bob', 'bad', 'oak2', '2027-01-10', '2027-01-12', 'palace')).status).toBe(403);
      // The private room is held whole, whichever bed was asked.
      expect((await answer('r1', 'accepted')).status).toBe(200);
      expect([await nights('oak1'), await nights('oak2'), await nights('oak3')]).toEqual([['r1'], ['r1'], ['r1']]);
      // Another party cannot take a bed of it for those nights, by any bed.
      expect((await ask('carol', 'r2', 'oak3', '2027-01-11', '2027-01-13', 'room')).status).toBe(200);
      expect((await answer('r2', 'accepted')).body.error).toBe('stay_overlaps');
      // The unit is frozen with the rest of the stay.
      expect((await ask('carol', 'r3', 'oak1', '2027-02-01', '2027-02-03')).status).toBe(200);
      expect((await t.post({ action: 'update', collection: 'stays', id: 'r3', patch: { status: 'accepted', unit: 'room' } }, 'alice')).status).toBe(403);
      // A bed alone asked of a closed room (a guest who saw less than the place is) is given
      // more, never less: the stay stands and holds the whole room.
      expect((await answer('r3', 'accepted')).status).toBe(200);
      expect([await nights('oak1'), await nights('oak2'), await nights('oak3')]).toEqual([['r1', 'r3'], ['r1', 'r3'], ['r1', 'r3']]);
      expect((await answer('r3', 'declined')).status).toBe(200);
      // Freed whole: the guest withdraws and every bed is free again.
      expect((await t.post({ action: 'delete', collection: 'stays', id: 'r1' }, 'bob')).status).toBe(200);
      expect([await nights('oak1'), await nights('oak2'), await nights('oak3')]).toEqual([[], [], []]);
      expect((await answer('r2', 'accepted')).status).toBe(200);
      expect((await answer('r2', 'declined')).status).toBe(200);
      expect(await nights('oak2')).toEqual([]);

      // A double in a dormitory: both sides go together, the single beside it stays its own.
      expect((await ask('bob', 'd1', 'dbl1', '2027-01-10', '2027-01-12', 'piece')).status).toBe(200);
      expect((await answer('d1', 'accepted')).status).toBe(200);
      expect([await nights('dbl1'), await nights('dbl2'), await nights('dorm3')]).toEqual([['d1'], ['d1'], []]);
      expect((await ask('carol', 'd2', 'dorm3', '2027-01-10', '2027-01-12')).status).toBe(200);
      expect((await answer('d2', 'accepted')).status).toBe(200);
      expect(await nights('dorm3')).toEqual(['d2']);
      // A stay is never given less than it asked: the double is opened to another party while
      // a request for the whole piece waits — refused, the guest asks again.
      expect((await ask('carol', 'd3', 'dbl2', '2027-03-01', '2027-03-03', 'piece')).status).toBe(200);
      t.sql(`UPDATE lifetrees SET doc=doc||'{"pieceShared":true}' WHERE id IN ('dbl1','dbl2');`);
      expect((await answer('d3', 'accepted')).body.error).toBe('stay_unit_changed');
      // The keeper closes the dormitory while a bed-alone request waits: given more, it stands,
      // and holds the whole room.
      expect((await ask('carol', 'd4', 'dorm3', '2027-04-01', '2027-04-03')).status).toBe(200);
      t.sql(`UPDATE lifetrees SET doc=doc||'{"roomShared":false}' WHERE id IN ('dbl1','dbl2','dorm3');`);
      expect((await answer('d4', 'accepted')).status).toBe(200);
      // …and what was accepted before keeps exactly the nights it held.
      expect([await nights('dbl1'), await nights('dbl2'), await nights('dorm3')]).toEqual([['d1', 'd4'], ['d1', 'd4'], ['d2', 'd4']]);

      // Accepted at the same moment, asked of different beds of one room: exactly one stands,
      // the other is told the nights are taken (neither waits on the other's bed forever).
      for (let round = 0; round < 6; round++) {
        const from = `2027-0${round + 5}-01`, to = `2027-0${round + 5}-03`;
        expect((await ask('bob', `c${round}a`, 'oak1', from, to, 'room')).status).toBe(200);
        expect((await ask('carol', `c${round}b`, 'oak3', from, to, 'room')).status).toBe(200);
        const both = await Promise.all([answer(`c${round}a`, 'accepted'), answer(`c${round}b`, 'accepted')]);
        expect(both.map(r => r.status).sort()).toEqual([200, 409]);
        expect(both.find(r => r.status === 409)?.body.error).toBe('stay_overlaps');
      }
    } finally { await t.close(); }
  });

  it('seed.stay_unit answers as domain/bedUnit unitOf does, bed for bed', async () => {
    const t = await serve();
    try {
      const { unitOf } = await import('../../src/domain/bedUnit');
      const beds: Json[] = [
        { id: 'plain' },
        { id: 'oak1', roomId: 'oak' }, { id: 'oak2', roomId: 'oak', roomShared: true }, { id: 'oak-theirs', roomId: 'oak', anchorUid: 'bob' },
        { id: 'dorm1', roomId: 'dorm', roomShared: true }, { id: 'dorm2', roomId: 'dorm', roomShared: true, pieceId: 'p1' }, { id: 'dorm3', roomId: 'dorm', roomShared: true, pieceId: 'p1' },
        { id: 'open1', roomId: 'open', roomShared: true, pieceId: 'p2', pieceShared: true }, { id: 'open2', roomId: 'open', roomShared: true, pieceId: 'p2', pieceShared: true },
        { id: 'split1', roomId: 'a', roomShared: true, pieceId: 'p3' }, { id: 'split2', roomId: 'b', roomShared: true, pieceId: 'p3' },
        { id: 'lonely', pieceId: 'p4' }, { id: 'said', roomId: 'said', roomShared: 'true' },
        { id: 'far', roomId: 'oak', lightHouseId: 'h2' },
        { id: 'loose1', lightHouseId: '', roomId: 'oak', pieceId: 'p5', latitude: 1, longitude: 2 }, { id: 'loose2', lightHouseId: '', roomId: 'elsewhere', pieceId: 'p5', latitude: 1, longitude: 2 },
        { id: 'orphan1', roomId: 'none', anchorUid: '' }, { id: 'orphan2', roomId: 'none', anchorUid: '' },
        { id: 'Zed', roomId: 'case' }, { id: 'abe', roomId: 'case' },
      ].map(b => ({ treeType: 'BED', anchorUid: 'alice', lightHouseId: 'h1', visibility: 'node', ...b }));
      const tree = { id: 'tree', treeType: 'LIFETREE', anchorUid: 'alice', lightHouseId: 'h1', roomId: 'oak', visibility: 'node' };
      for (const b of [...beds, tree]) { const { id, ...doc } = b; t.sql(`INSERT INTO lifetrees VALUES ('${id}','${JSON.stringify(doc)}');`); }
      for (const b of beds) {
        const law = unitOf(b as BedMarks, [...beds, tree] as BedMarks[]);
        const soil = t.sql(`SELECT kind||'|'||array_to_string(bed_ids,',') FROM seed.stay_unit('${b.id}');`);
        expect(soil, b.id).toBe(`${law.kind}|${law.beds.map(x => x.id).join(',')}`);
      }
    } finally { await t.close(); }
  });

  it('opens the doors that stand open: an invitation request from no one, a token consumed once, a letter subscribed', async () => {
    const t = await serve();
    try {
      expect((await t.post({ action: 'create', collection: 'invite_requests', data: { email: 'a@b.c', reason: 'r', status: 'pending', createdAt: { $op: 'serverTime' } } })).status).toBe(200);
      expect((await t.post({ action: 'create', collection: 'invite_requests', data: { email: 'a@b.c', reason: 'r', status: 'approved' } })).status).toBe(403);
      expect((await t.get('/v1/docs/invite_requests', 'alice')).body.items).toEqual([]);
      t.sql(`INSERT INTO admins VALUES ('staff','{}');`);
      expect((await t.get('/v1/docs/invite_requests', 'staff')).body.items).toHaveLength(1);
      expect((await t.post({ action: 'create', collection: 'network_invites', id: 'tok', data: { email: 'x@y.z', invitedByUserId: 'alice', status: 'pending', createdAt: { $op: 'serverTime' } } }, 'alice')).status).toBe(200);
      expect((await t.post({ action: 'create', collection: 'network_invites', id: 'tok2', data: { email: 'x@y.z', invitedByUserId: 'alice', status: 'pending' } }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'network_invites', id: 'tok', patch: { status: 'accepted', acceptedByUserId: 'bob', email: 'other@y.z' } }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'network_invites', id: 'tok', patch: { status: 'accepted', acceptedByUserId: 'bob', acceptedAt: { $op: 'serverTime' } } }, 'bob')).status).toBe(200);
      expect((await t.post({ action: 'update', collection: 'network_invites', id: 'tok', patch: { status: 'accepted', acceptedByUserId: 'carol' } }, 'carol')).status).toBe(403);
      expect((await t.post({ action: 'set', collection: 'subscriptions', id: 'node.example__a@b.c', data: { email: 'a@b.c', domain: 'node.example', active: true, createdAt: { $op: 'serverTime' } }, merge: true })).status).toBe(200);
      expect((await t.post({ action: 'set', collection: 'subscriptions', id: 'node.example__c@b.c', data: { email: 'c@b.c', domain: 'node.example', active: true, unsubToken: 'mine' } })).status).toBe(403);
      expect((await t.post({ action: 'update', collection: 'subscriptions', id: 'node.example__a@b.c', patch: { active: false } }, 'bob')).status).toBe(403);
      expect((await t.post({ action: 'set', collection: 'subscriptions', id: 'node.example__bob', data: { uid: 'bob', email: 'bob@b.c', domain: 'node.example', active: true } }, 'bob')).status).toBe(200);
      expect((await t.post({ action: 'update', collection: 'subscriptions', id: 'node.example__bob', patch: { active: false } }, 'bob')).body.doc.active).toBe(false);
      expect((await t.get('/v1/docs/subscriptions?f.uid=bob', 'bob')).body.items).toHaveLength(1);
      expect((await t.get('/v1/docs/subscriptions?f.domain=node.example', 'alice')).body.items).toEqual([]);
      // Malformed commands are refused before the law is asked.
      expect((await t.post({ action: 'update', collection: 'users', id: 'alice', patch: {} }, 'alice')).status).toBe(400);
      expect((await t.post({ action: 'create', collection: 'users', id: 'alice', data: { id: 'x' } }, 'alice')).status).toBe(400);
      expect((await t.post({ action: 'create', collection: 'stays', parent: 'x', data: {} }, 'alice')).status).toBe(400);
      expect((await t.post({ action: 'update', collection: 'users', id: 'alice', patch: { '$op': 'x' } }, 'alice')).status).toBe(400);
    } finally { await t.close(); }
  });
});

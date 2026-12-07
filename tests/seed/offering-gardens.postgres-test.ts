// AN OFFERING STANDS IN GARDENS, AND IS READ AT ITS LEVEL against real PostgreSQL (ring 2026-12-08,
// the gardens): the origin's three laws (firestore.rules offeringStandsByDoor, canReadPulse's garden
// clause, membersOfInShape) on the independent node, asked through the API as the restricted runtime
// role with real bearers. The same sentences (src/domain/offeringGardens.ts) hold on both soils;
// tests/rules/firestore.rules-test.ts asks the origin the same questions.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startCluster, type Cluster } from './harness';
import { createApi } from '../../seed/api/server.mjs';
import { createAuthenticator } from '../../seed/api/auth.mjs';
import { authFixture } from './auth-fixture.mjs';

let cluster: Cluster;
beforeAll(() => { cluster = startCluster(55463); });
afterAll(() => cluster.stop());

type Json = Record<string, any>;
const LID = (n: number) => `019a0000-0000-7000-8000-${String(n).padStart(12, '0')}`;
const PEOPLE = ['alice', 'bob', 'mallory', 'carol', 'dora', 'erin', 'staff'];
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
  const stand = (who: string | undefined, from: string, to: string) => post('/v1/links/command', { action: 'link', from, rel: 'offered_in', to }, who);
  const withdraw = (who: string | undefined, from: string, to: string) => post('/v1/links/command', { action: 'unlink', from, rel: 'offered_in', to }, who);
  const read = async (who: string | undefined, id: string) => (await get(`/v1/docs/pulses?id=${id}`, who)).status;
  const edit = (who: string, id: string, patch: Json) => post('/v1/docs/command', { action: 'update', collection: 'pulses', id, patch }, who);
  return { post, get, close, sql: cluster.sql, count, stand, withdraw, read, edit };
};

const offering = (id: string, n: number, over: Json = {}) =>
  `('${id}','${JSON.stringify({ lid: LID(n), type: 'offering', title: id, authorId: 'alice', visibility: 'public', previousHash: 'OFFERING', hash: `h${n}`, domain: 'node.example', ...over }).replace(/'/g, "''")}')`;
// ALICE authors the offerings. BOB founded garden1 (invite), garden2 (open), garden4 (closed);
// CAROL founded garden3. MALLORY is inside garden2, DORA garden4, ERIN garden1.
const world = (sql: (q: string) => string) => sql(`
  INSERT INTO users VALUES ${PEOPLE.map(p => `('${p}','{"displayName":"${p}"}')`).join(',')};
  INSERT INTO persons VALUES ${PEOPLE.map((p, i) => `('${p}','{"uid":"${p}","lid":"${LID(i + 1)}","displayName":"${p}"}')`).join(',')};
  INSERT INTO admins VALUES ('staff','{}');
  INSERT INTO communities VALUES
    ('garden1','{"lid":"${LID(11)}","name":"Garden one","anchorUid":"bob","domain":"one.example","door":"invite"}'),
    ('garden2','{"lid":"${LID(12)}","name":"Garden two","anchorUid":"bob","domain":"two.example","door":"open"}'),
    ('garden3','{"lid":"${LID(13)}","name":"Garden three","anchorUid":"carol","domain":"three.example"}'),
    ('garden4','{"lid":"${LID(14)}","name":"Garden four","anchorUid":"bob","domain":"four.example","door":"closed"}');
  INSERT INTO links(from_id,rel,to_id,lid) VALUES
    ('mallory','member','garden2','${LID(21)}'),('dora','member','garden4','${LID(22)}'),('erin','member','garden1','${LID(23)}');
  INSERT INTO pulses VALUES
    ${offering('bowls', 31)},
    ${offering('signedIn', 32, { visibility: 'node' })},
    ${offering('members', 33, { visibility: 'community', membersOf: ['garden1', 'garden2', 'garden3'] })},
    ${offering('quiet', 34, { visibility: 'private' })},
    ${offering('care', 35, { offeredToKind: 'tree', offeredToId: 't1', offeringStatus: 'accepted' })},
    ('gathering','{"lid":"${LID(36)}","type":"event","title":"An event","authorId":"alice","visibility":"public","previousHash":"EVENT","hash":"e0","domain":"node.example"}');
`);
const stood = (sql: (q: string) => string, from: string, to: string, n: number) =>
  sql(`INSERT INTO links(from_id,rel,to_id,lid,doc) VALUES ('${from}','offered_in','${to}','${LID(n)}','{"type":"link"}')`);

describe('an offering stands in gardens on the independent node', () => {
  it('the author steps in where the door is open, or from inside; a shut door stays shut from outside', async () => {
    const t = await serve();
    try {
      world(t.sql);
      expect((await t.stand('mallory', 'bowls', 'garden2')).status).toBe(403);    // another hand may not stand it for her
      const made = await t.stand('alice', 'bowls', 'garden2');                    // the open door
      expect(made.status).toBe(200);
      expect(made.body).toMatchObject({ from: 'bowls', rel: 'offered_in', to: 'garden2', linked: true });
      expect((await t.get('/v1/links?to=garden2&rel=offered_in')).body.links.map((l: Json) => l.from)).toEqual(['bowls']); // read by anyone
      expect((await t.stand('alice', 'bowls', 'garden1')).status).toBe(403);      // outside an invite door
      expect((await t.stand('alice', 'bowls', 'garden4')).status).toBe(403);      // outside a closed door
      t.sql(`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('alice','member','garden1','${LID(51)}'),('alice','member','garden4','${LID(52)}'),('alice','steward','garden3','${LID(53)}')`);
      expect((await t.stand('alice', 'quiet', 'garden1')).status).toBe(200);      // inside: at any level
      expect((await t.stand('alice', 'bowls', 'garden4')).status).toBe(200);      // a closed door admits no one new; she is already in
      expect((await t.stand('alice', 'bowls', 'garden3')).status).toBe(200);      // she keeps that door
      expect((await t.stand('alice', 'bowls', 'garden2')).status).toBe(200);      // said twice, it stands once
      expect(t.count(`links WHERE rel='offered_in'`)).toBe(4);
      expect((await t.stand(undefined, 'bowls', 'garden2')).status).toBe(401);
    } finally { await t.close(); }
  });

  it("a door keeper welcomes another's offering only while it is public", async () => {
    const t = await serve();
    try {
      world(t.sql);
      expect((await t.stand('bob', 'bowls', 'garden1')).status).toBe(200);
      for (const id of ['signedIn', 'members', 'quiet']) expect((await t.stand('bob', id, 'garden1')).status).toBe(403);
      expect((await t.stand('erin', 'bowls', 'garden1')).status).toBe(403);       // a member keeps no door
      expect((await t.stand('staff', 'bowls', 'garden2')).status).toBe(403);      // staff stand no one's offering
      expect(t.count(`links WHERE rel='offered_in'`)).toBe(1);
    } finally { await t.close(); }
  });

  it('only a listing stands in a garden, and only in a garden that exists', async () => {
    const t = await serve();
    try {
      world(t.sql);
      for (const id of ['care', 'gathering', 'missing']) expect((await t.stand('alice', id, 'garden2')).status).toBe(403);
      expect((await t.stand('alice', 'bowls', 'nowhere')).status).toBe(403);
      expect((await t.post('/v1/links/command', { action: 'link', from: 'bowls', rel: 'offered_in', to: 'garden2', extra: 1 }, 'alice')).status).toBe(400);
      expect(t.count(`links WHERE rel='offered_in'`)).toBe(0);
    } finally { await t.close(); }
  });

  it('the author withdraws it, the door keeper curates it out, staff mend; no one else', async () => {
    const t = await serve();
    try {
      world(t.sql);
      stood(t.sql, 'bowls', 'garden2', 61);
      expect((await t.withdraw('mallory', 'bowls', 'garden2')).status).toBe(403);
      expect((await t.withdraw('carol', 'bowls', 'garden2')).status).toBe(403);   // a keeper of another garden
      expect((await t.withdraw('alice', 'bowls', 'garden2')).status).toBe(200);
      stood(t.sql, 'bowls', 'garden2', 62);
      expect((await t.withdraw('bob', 'bowls', 'garden2')).status).toBe(200);
      stood(t.sql, 'bowls', 'garden2', 63);
      expect((await t.withdraw('staff', 'bowls', 'garden2')).status).toBe(200);
      // An edge whose offering is gone is still the door keeper's to clear.
      stood(t.sql, 'gone', 'garden2', 64);
      expect((await t.withdraw('alice', 'gone', 'garden2')).status).toBe(403);
      expect((await t.withdraw('bob', 'gone', 'garden2')).status).toBe(200);
      expect(t.count(`links WHERE rel='offered_in'`)).toBe(0);
      // The table's own withdrawal policy never releases it (an offering named after a being).
      expect(t.sql(`SELECT pg_get_expr(polqual, polrelid) LIKE '%offered_in%' FROM pg_policy WHERE polname='links_own_withdraw'`)).toBe('t');
    } finally { await t.close(); }
  });
});

describe("an offering is read at its level on the independent node", () => {
  it("the members' level: a member reads it only where the author names the garden AND it stands there", async () => {
    const t = await serve();
    try {
      world(t.sql);
      stood(t.sql, 'members', 'garden2', 71); stood(t.sql, 'members', 'garden3', 72); stood(t.sql, 'members', 'garden4', 73);
      expect(await t.read('mallory', 'members')).toBe(200);   // inside garden2: named, and it stands there
      expect(await t.read('carol', 'members')).toBe(200);     // the founder of the third garden
      expect(await t.read('erin', 'members')).toBe(404);      // inside garden1: named, but it does not stand there
      expect(await t.read('dora', 'members')).toBe(404);      // inside garden4: it stands there, but the author did not name it
      expect(await t.read('bob', 'members')).toBe(200);       // the founder of garden2 is inside it
      expect(await t.read(undefined, 'members')).toBe(404);
      expect(await t.read('alice', 'members')).toBe(200);
      expect(await t.read('staff', 'members')).toBe(200);
      // The lists speak the same sentence (the table's own policy): the garden's member finds it, a stranger does not.
      const listed = async (who?: string) => ((await t.get('/v1/pulses?type=offering', who)).body.pulses as Json[]).map(p => p.id);
      expect(await listed('mallory')).toContain('members');
      expect(await listed('erin')).not.toContain('members');
      expect(await listed()).not.toContain('members');
      // A member may love what they may read, and mark it seen; one who may not read it may do neither.
      expect((await t.post('/v1/docs/command', { action: 'love', kind: 'pulses', id: 'members' }, 'mallory')).status).toBe(200);
      expect((await t.post('/v1/docs/command', { action: 'love', kind: 'pulses', id: 'members' }, 'erin')).status).not.toBe(200);
      expect((await t.edit('mallory', 'members', { seenBy: ['mallory'] })).status).toBe(200);
      expect((await t.edit('erin', 'members', { seenBy: ['erin'] })).status).not.toBe(200);
      // The door keeper curates it out of garden2: its members no longer read it.
      expect((await t.withdraw('bob', 'members', 'garden2')).status).toBe(200);
      expect(await t.read('mallory', 'members')).toBe(404);
    } finally { await t.close(); }
  });

  it("a keeper's welcome never widens who may read", async () => {
    const t = await serve();
    try {
      world(t.sql);
      expect((await t.stand('bob', 'bowls', 'garden1')).status).toBe(200);     // welcomed while public
      expect((await t.stand('alice', 'bowls', 'garden2')).status).toBe(200);
      expect((await t.edit('alice', 'bowls', { visibility: 'community', membersOf: ['garden2'] })).status).toBe(200);
      expect(await t.read('erin', 'bowls')).toBe(404);                           // inside garden1, where it stands — unnamed
      expect(await t.read('mallory', 'bowls')).toBe(200);
      expect((await t.edit('alice', 'bowls', { membersOf: ['garden2', 'garden1'] })).status).toBe(200);
      expect(await t.read('erin', 'bowls')).toBe(200);
    } finally { await t.close(); }
  });

  it('the other levels: node for the signed-in, private for the author', async () => {
    const t = await serve();
    try {
      world(t.sql);
      expect(await t.read('mallory', 'signedIn')).toBe(200);
      expect(await t.read(undefined, 'signedIn')).toBe(404);
      expect(await t.read('alice', 'quiet')).toBe(200);
      expect(await t.read('mallory', 'quiet')).toBe(404);
    } finally { await t.close(); }
  });

  it("the statement is in shape at birth and at every retelling, and it is the author's", async () => {
    const t = await serve();
    try {
      world(t.sql);
      const born = (data: Json) => t.post('/v1/docs/command', { action: 'create', collection: 'pulses', data: { title: 'New', authorId: 'alice', domain: 'node.example', visibility: 'community', previousHash: 'OFFERING', hash: 'n', type: 'offering', ...data } }, 'alice');
      expect((await born({ membersOf: ['a', 'b', 'c'] })).status).toBe(200);
      expect((await born({ visibility: 'node' })).status).toBe(200);
      for (const membersOf of [['a', 'b', 'c', 'd'], ['a', 7], ['a', ''], 'a']) expect((await born({ membersOf })).status).toBe(403);
      expect((await born({ type: 'event', previousHash: 'EVENT', visibility: 'public', membersOf: ['a'] })).status).toBe(403);
      // Retold by its author, in shape; never by a reader — alone or riding on a seen-mark.
      expect((await t.edit('alice', 'bowls', { membersOf: ['garden1'] })).status).toBe(200);
      expect((await t.edit('alice', 'bowls', { membersOf: ['a', 'b', 'c', 'd'] })).status).toBe(403);
      expect((await t.edit('mallory', 'bowls', { membersOf: ['mallorys'] })).status).toBe(403);
      expect((await t.edit('mallory', 'bowls', { membersOf: ['mallorys'], seenBy: ['mallory'] })).status).toBe(403);
      expect((await t.edit('mallory', 'bowls', { seenBy: ['mallory'] })).status).toBe(200);
      expect(t.sql(`SELECT doc->'membersOf' FROM pulses WHERE id='bowls'`)).toBe('["garden1"]');
      // The agreed words stand: an accepted offering of care is not retold.
      expect((await t.edit('alice', 'care', { membersOf: ['garden1'] })).status).toBe(403);
    } finally { await t.close(); }
  });
});

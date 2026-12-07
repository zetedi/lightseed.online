// AN EVENT HELD FOR AN OFFERING against real PostgreSQL (ring 2026-12-08, the link): the origin's
// one batch (the event's birth and its `held_for` edge, proved by firestore.rules heldForAtBirth)
// on the independent node, asked through the API as the restricted runtime role with real
// bearers. The same sentence (src/domain/offeringEvent.ts mayRecordHeldFor) holds on both soils;
// tests/rules/firestore.rules-test.ts asks the origin the same questions.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startCluster, type Cluster } from './harness';
import { createApi } from '../../seed/api/server.mjs';
import { createAuthenticator } from '../../seed/api/auth.mjs';
import { authFixture } from './auth-fixture.mjs';

let cluster: Cluster;
beforeAll(() => { cluster = startCluster(55462); });
afterAll(() => cluster.stop());

type Json = Record<string, any>;
const LID = (n: number) => `019a0000-0000-7000-8000-${String(n).padStart(12, '0')}`;
const serve = async () => {
  const { db } = await cluster.fresh(3);
  const fixture = authFixture();
  fixture.config.bindings.push({ subject: 'issuer-staff', uid: 'staff' });
  const server = createApi(db, await createAuthenticator(fixture.config), { nodeDomain: 'node.example' });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('missing_address');
  const base = `http://127.0.0.1:${address.port}`;
  const tokens: Record<string, string> = { alice: fixture.token(), bob: fixture.token({ sub: 'issuer-bob' }), staff: fixture.token({ sub: 'issuer-staff' }) };
  const post = async (path: string, command: Json, who?: string) => {
    const r = await fetch(base + path, { method: 'POST', body: JSON.stringify(command), headers: { ...(who ? { authorization: 'Bearer ' + tokens[who] } : {}), 'content-type': 'application/json' } });
    return { status: r.status, body: await r.json() as Json };
  };
  const get = async (path: string, who?: string) => {
    const r = await fetch(base + path, { headers: who ? { authorization: 'Bearer ' + tokens[who] } : {} });
    return { status: r.status, body: await r.json() as Json };
  };
  const close = async () => { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); await db.close(); };
  const count = (where: string) => Number(cluster.sql(`SELECT count(*) FROM ${where}`));
  return { post, get, close, sql: cluster.sql, count };
};

const event = (who: string, over: Json = {}): Json => ({ type: 'event', title: 'Sound bath on Friday', authorId: who, domain: 'node.example', visibility: 'public', previousHash: 'EVENT', hash: 'e', ...over });
// The birth as the shell sends it: the ordinary pulse birth, naming the offering it is held for.
const born = (t: Awaited<ReturnType<typeof serve>>, who: string | undefined, heldFor: unknown, data: Json = event(who ?? 'alice'), id?: string) =>
  t.post('/v1/docs/command', { action: 'create', collection: 'pulses', ...(id ? { id } : {}), data, heldFor }, who);

// ALICE authors the offerings: a standing listing (bowls), a resting one, and offerings of care in
// each answer. BOB authors one listing of his own. STAFF is staff.
const world = (sql: (q: string) => string) => sql(`
  INSERT INTO users VALUES ('alice','{"displayName":"Alice"}'),('bob','{"displayName":"Bob"}'),('staff','{"displayName":"Staff"}');
  INSERT INTO persons VALUES ('alice','{"uid":"alice","lid":"${LID(1)}","displayName":"Alice"}'),('bob','{"uid":"bob","lid":"${LID(2)}","displayName":"Bob"}'),('staff','{"uid":"staff","lid":"${LID(4)}","displayName":"Staff"}');
  INSERT INTO admins VALUES ('staff','{}');
  INSERT INTO pulses VALUES
    ('bowls','{"lid":"${LID(31)}","type":"offering","title":"Sound bath","authorId":"alice","visibility":"public","previousHash":"OFFERING","hash":"o1","domain":"node.example"}'),
    ('resting','{"lid":"${LID(32)}","type":"offering","title":"Resting","authorId":"alice","visibility":"public","offeringActive":false,"previousHash":"OFFERING","hash":"o2","domain":"node.example"}'),
    ('accepted','{"lid":"${LID(33)}","type":"offering","title":"Care","authorId":"alice","visibility":"public","offeredToKind":"tree","offeredToId":"t1","offeringStatus":"accepted","previousHash":"OFFERING","hash":"o3","domain":"node.example"}'),
    ('withdrawn','{"lid":"${LID(34)}","type":"offering","title":"Taken back","authorId":"alice","visibility":"public","offeredToKind":"tree","offeredToId":"t1","offeringStatus":"withdrawn","previousHash":"OFFERING","hash":"o4","domain":"node.example"}'),
    ('declined','{"lid":"${LID(35)}","type":"offering","title":"Declined","authorId":"alice","visibility":"public","offeredToKind":"vision","offeredToId":"v1","offeringStatus":"declined","previousHash":"OFFERING","hash":"o5","domain":"node.example"}'),
    ('private','{"lid":"${LID(36)}","type":"offering","title":"Quiet","authorId":"alice","visibility":"private","previousHash":"OFFERING","hash":"o6","domain":"node.example"}'),
    ('bobs','{"lid":"${LID(37)}","type":"offering","title":"Bob''s bread","authorId":"bob","visibility":"public","previousHash":"OFFERING","hash":"o7","domain":"node.example"}'),
    ('older','{"lid":"${LID(41)}","type":"event","title":"An older gathering","authorId":"alice","visibility":"public","previousHash":"EVENT","hash":"e0","domain":"node.example"}');
`);

describe('an event held for an offering on the independent node', () => {
  it('the author of both: the event is born and the edge stands, in one act', async () => {
    const t = await serve();
    try {
      world(t.sql);
      const made = await born(t, 'alice', 'bowls');
      expect(made.status).toBe(200);
      const id = made.body.id as string;
      expect(made.body.heldFor).toBe('bowls');
      expect(made.body.doc).toMatchObject({ type: 'event', authorId: 'alice', title: 'Sound bath on Friday' });
      // No field on the event names the offering: the link is the whole record.
      expect(t.sql(`SELECT doc::text FROM pulses WHERE id='${id}'`)).not.toContain('bowls');
      expect(t.sql(`SELECT lid ~ '^[0-9a-f]{8}-[0-9a-f]{4}-7' FROM links WHERE from_id='${id}' AND rel='held_for' AND to_id='bowls'`)).toBe('t');
      // Both directions read through the graph door, as the faces read them — by anyone.
      const fromEvent = await t.get(`/v1/links?from=${id}&rel=held_for`);
      expect(fromEvent.status).toBe(200);
      expect(fromEvent.body.links.map((l: Json) => l.to)).toEqual(['bowls']);
      const toOffering = await t.get('/v1/links?to=bowls&rel=held_for');
      expect(toOffering.body.links.map((l: Json) => l.from)).toEqual([id]);
      // An accepted offering of care may be held; a resting listing may be prepared for; a private one is still its author's.
      for (const offering of ['accepted', 'resting', 'private']) expect((await born(t, 'alice', offering)).status).toBe(200);
      expect(t.count(`links WHERE rel='held_for'`)).toBe(4);
    } finally { await t.close(); }
  });

  it("never to another's offering, never in another's name, never signed out", async () => {
    const t = await serve();
    try {
      world(t.sql);
      expect((await born(t, 'bob', 'bowls')).status).toBe(403);                    // Bob's event, Alice's offering
      expect((await born(t, 'alice', 'bobs')).status).toBe(403);                   // Alice's event, Bob's offering
      expect((await born(t, 'alice', 'bowls', event('bob'))).status).toBe(403);    // an event in Bob's name
      expect((await born(t, 'staff', 'bowls', event('alice'))).status).toBe(403);  // staff write no one's gathering for them
      expect((await born(t, 'staff', 'bowls')).status).toBe(403);                  // nor hold another's offering
      expect((await born(t, undefined, 'bowls')).status).toBe(401);
      expect(t.count(`links WHERE rel='held_for'`)).toBe(0);
      expect(t.count(`pulses WHERE doc->>'type'='event'`)).toBe(1); // only the older one: a refused edge leaves no event behind
    } finally { await t.close(); }
  });

  it('never for an offering taken back or declined, nor for what is not an offering', async () => {
    const t = await serve();
    try {
      world(t.sql);
      for (const offering of ['withdrawn', 'declined', 'older', 'missing']) expect((await born(t, 'alice', offering)).status).toBe(403);
      expect(t.count(`links WHERE rel='held_for'`)).toBe(0);
      expect(t.count(`pulses WHERE doc->>'type'='event'`)).toBe(1);
    } finally { await t.close(); }
  });

  it('only a birth, and only of an event', async () => {
    const t = await serve();
    try {
      world(t.sql);
      // An event that already stands cannot be born again to be tied (the door refuses the id).
      expect((await born(t, 'alice', 'bowls', event('alice'), 'older')).status).not.toBe(200);
      // The newborn must be an event: an offering held for an offering is not a sentence.
      expect((await born(t, 'alice', 'bowls', { type: 'offering', title: 'Second', authorId: 'alice', domain: 'node.example', visibility: 'public', previousHash: 'OFFERING', hash: 'x' })).status).toBe(400);
      // The command's shape: the offering is named by an id, and only a pulse's birth may name one.
      expect((await born(t, 'alice', 7)).status).toBe(400);
      expect((await born(t, 'alice', '')).status).toBe(400);
      expect((await t.post('/v1/docs/command', { action: 'update', collection: 'pulses', id: 'older', patch: { title: 'x' }, heldFor: 'bowls' }, 'alice')).status).toBe(400);
      expect((await t.post('/v1/docs/command', { action: 'create', collection: 'visions', data: { title: 'v', authorId: 'alice' }, heldFor: 'bowls' }, 'alice')).status).toBe(400);
      // A birth the pulses' own law refuses takes the edge down with it (an event born into a community the hand does not keep).
      expect((await born(t, 'alice', 'bowls', event('alice', { communityId: 'not-kept' }))).status).toBe(403);
      expect(t.count(`links WHERE rel='held_for'`)).toBe(0);
      expect(t.count(`pulses WHERE doc->>'type'='event'`)).toBe(1);
    } finally { await t.close(); }
  });

  it('no other door makes the edge or lays it down', async () => {
    const t = await serve();
    try {
      world(t.sql);
      // The link command does not know the relation — for the author of both, or for staff.
      for (const who of ['alice', 'staff']) {
        expect((await t.post('/v1/links/command', { action: 'link', from: 'older', rel: 'held_for', to: 'bowls' }, who)).status).toBe(400);
      }
      const made = await born(t, 'alice', 'bowls');
      expect(made.status).toBe(200);
      for (const who of ['alice', 'staff']) {
        expect((await t.post('/v1/links/command', { action: 'unlink', from: made.body.id, rel: 'held_for', to: 'bowls' }, who)).status).toBe(400);
      }
      expect(t.count(`links WHERE rel='held_for'`)).toBe(1);
    } finally { await t.close(); }
  });

  it("the runtime role's own withdrawal policy keeps the edge, even for an event named after its author", async () => {
    const t = await serve();
    try {
      world(t.sql);
      expect((await born(t, 'alice', 'bowls', event('alice'), 'alice')).status).toBe(200);
      expect(t.count(`links WHERE from_id='alice' AND rel='held_for' AND to_id='bowls'`)).toBe(1);
      // The policy speaks for from_id = seed.uid(): held_for is among the relations it never releases.
      expect(t.sql(`SELECT pg_get_expr(polqual, polrelid) LIKE '%held_for%' FROM pg_policy WHERE polname='links_own_withdraw'`)).toBe('t');
    } finally { await t.close(); }
  });
});

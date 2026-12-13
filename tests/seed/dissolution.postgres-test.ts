// A TREE DISSOLVES against real PostgreSQL (2026-12-11): the origin's openDissolution /
// consentDissolution / acceptDissolution / withdrawDissolution / sealDissolution / deleteLifetree
// on the independent node, asked through the API as the restricted runtime role with real
// bearers. The same law (src/domain/dissolution.ts) judges on both soils; this proves the soil
// holds it: every keeper's yes, the receiver's yes, the window by the soil's own clock, both
// chains, the closed chain afterwards, and that no other door writes an end, an intent, a knock
// or a sealed link.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startCluster, type Cluster } from './harness';
import { createApi } from '../../seed/api/server.mjs';
import { createAuthenticator } from '../../seed/api/auth.mjs';
import { authFixture } from './auth-fixture.mjs';
import { verifyBlockSeal } from '../../src/domain/chain/verify';
import { DISSOLVE_WINDOW_MS } from '../../src/domain/dissolution';

let cluster: Cluster;
beforeAll(() => { cluster = startCluster(55466); });
afterAll(() => cluster.stop());

type Json = Record<string, any>;
const LID = (n: number) => `019a0000-0000-7000-8000-${String(n).padStart(12, '0')}`;
const serve = async () => {
  const { db, credentials } = await cluster.fresh(3);
  const fixture = authFixture();
  fixture.config.bindings.push({ subject: 'issuer-carol', uid: 'carol' }, { subject: 'issuer-staff', uid: 'staff' });
  const server = createApi(db, await createAuthenticator(fixture.config), { nodeDomain: 'node.example' });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('missing_address');
  const base = `http://127.0.0.1:${address.port}`;
  const tokens: Record<string, string> = { alice: fixture.token(), bob: fixture.token({ sub: 'issuer-bob' }), carol: fixture.token({ sub: 'issuer-carol' }), staff: fixture.token({ sub: 'issuer-staff' }) };
  const post = async (path: string, command: Json, who?: string) => {
    const r = await fetch(base + path, { method: 'POST', body: JSON.stringify(command), headers: { ...(who ? { authorization: 'Bearer ' + tokens[who] } : {}), 'content-type': 'application/json' } });
    return { status: r.status, body: await r.json() as Json };
  };
  const act = (action: string, who: string | undefined, treeId = 't1', more: Json = {}) => post('/v1/dissolution/command', { action, treeId, ...more }, who);
  const close = async () => { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); await db.close(); };
  const sql = cluster.sql;
  const doc = (table: string, id: string): Json | null => { const row = sql(`SELECT doc::text FROM ${table} WHERE id='${id}'`); return row ? JSON.parse(row) : null; };
  const link = (rel: string, from = 't1', to = 't2'): Json | null => { const row = sql(`SELECT doc::text FROM links WHERE from_id='${from}' AND rel='${rel}' AND to_id='${to}'`); return row ? JSON.parse(row) : null; };
  const pulsesOn = (treeId: string): Json[] => JSON.parse(sql(`SELECT coalesce(jsonb_agg(doc ORDER BY (doc->>'mintedAt')::numeric),'[]')::text FROM pulses WHERE doc->>'lifetreeId'='${treeId}'`));
  // Every yes on the tree's intent is moved back past the window (the owner's hand: no API act can do this).
  const age = (treeId = 't1', byMs = DISSOLVE_WINDOW_MS + 60_000) => sql(`
    UPDATE lifetrees SET doc=jsonb_set(jsonb_set(doc,'{dissolving,consents}',
      (SELECT jsonb_object_agg(key,(value#>>'{}')::numeric-${byMs}) FROM jsonb_each(doc->'dissolving'->'consents'))),
      '{dissolving,acceptedAtMs}',CASE WHEN jsonb_typeof(doc->'dissolving'->'acceptedAtMs')='number' THEN to_jsonb((doc->'dissolving'->>'acceptedAtMs')::numeric-${byMs}) ELSE 'null'::jsonb END)
    WHERE id='${treeId}'`);
  // One statement as a signed-in hand, straight at the soil (the API believed nothing first).
  const asHand = (uid: string, statement: string) => sql(`SELECT set_config('seed.uid','${uid}',false); ${statement}`);
  // …and one as the restricted runtime role itself, where only the row policies stand.
  const asRuntime = (uid: string, statement: string) => sql(`SET ROLE "${credentials.PGUSER}"; SELECT set_config('seed.uid','${uid}',false); ${statement}`);
  return { post, act, close, sql, doc, link, pulsesOn, age, asHand, asRuntime };
};

// BOB anchors t1 (Oak) and CAROL keeps it with him. ALICE anchors t2 (Birch). STAFF is staff.
const world = (sql: (q: string) => string, over: { treeType?: string; visibility?: string; intoType?: string; intoVisibility?: string; soleKeeper?: boolean } = {}) => sql(`
  INSERT INTO users VALUES ('alice','{"displayName":"Alice"}'),('bob','{"displayName":"Bob"}'),('carol','{"displayName":"Carol"}'),('staff','{"displayName":"Staff"}');
  INSERT INTO persons VALUES ('alice','{"uid":"alice","lid":"${LID(1)}","displayName":"Alice"}'),('bob','{"uid":"bob","lid":"${LID(2)}","displayName":"Bob"}'),
    ('carol','{"uid":"carol","lid":"${LID(3)}","displayName":"Carol"}'),('staff','{"uid":"staff","lid":"${LID(4)}","displayName":"Staff"}');
  INSERT INTO admins VALUES ('staff','{}');
  INSERT INTO lifetrees VALUES ('t1','{"lid":"${LID(11)}","anchorUid":"bob","name":"Oak","treeType":"${over.treeType ?? 'LIFETREE'}","visibility":"${over.visibility ?? 'public'}","domain":"node.example","validated":true,"validatorId":"t2","createdAt":"2026-01-01T00:00:00.000000Z","genesisHash":"tgen","latestHash":"tgen","blockHeight":0}'),
    ('t2','{"lid":"${LID(12)}","anchorUid":"alice","name":"Birch","treeType":"${over.intoType ?? 'LIFETREE'}","visibility":"${over.intoVisibility ?? 'public'}","domain":"node.example","createdAt":"2026-01-01T00:00:00.000000Z","genesisHash":"t2gen","latestHash":"t2gen","blockHeight":0}');
  ${over.soleKeeper ? '' : `INSERT INTO links(from_id,rel,to_id,lid) VALUES ('carol','keeper','t1','${LID(61)}');`}
`);

describe('a tree dissolves into another on the independent node', () => {
  it('every keeper says yes, a keeper of the receiving tree says yes, the window passes, and both chains bear it', async () => {
    const t = await serve();
    try {
      world(t.sql);
      // Only a keeper opens — and a missing tree answers exactly as "not yours".
      expect((await t.act('open', undefined, 't1', { into: 't2', reason: 'given' })).status).toBe(401);
      expect((await t.act('open', 'alice', 't1', { into: 't2', reason: 'given' })).body).toEqual({ error: 'dissolve_keeper_only' });
      expect((await t.act('open', 'staff', 't1', { into: 't2', reason: 'given' })).body).toEqual({ error: 'dissolve_keeper_only' });
      expect((await t.act('open', 'bob', 'nowhere', { into: 't2', reason: 'given' })).body).toEqual({ error: 'dissolve_keeper_only' });
      // Where and why must both be lawful.
      expect((await t.act('open', 'bob', 't1', { into: 'nowhere', reason: 'given' })).body).toEqual({ error: 'dissolve_into_gone' });
      expect((await t.act('open', 'bob', 't1', { into: 't1', reason: 'given' })).body).toEqual({ error: 'dissolve_into_self' });
      expect((await t.act('open', 'bob', 't1', { into: 't2', reason: 'whim' })).body).toEqual({ error: 'dissolve_reason' });
      expect((await t.act('open', 'bob', 't1', { reason: 'given' })).body).toEqual({ error: 'dissolve_given_needs_heir' });
      // No yes, no seal and no withdrawal without an opening.
      expect((await t.act('consent', 'carol')).body).toEqual({ error: 'dissolve_not_open' });
      expect((await t.act('accept', 'alice')).body).toEqual({ error: 'dissolve_not_open' });
      expect((await t.act('seal', 'bob')).body).toEqual({ error: 'dissolve_not_open' });
      expect((await t.act('withdraw', 'bob')).body).toEqual({ error: 'dissolve_not_open' });

      const opened = await t.act('open', 'bob', 't1', { into: 't2', reason: 'given' });
      expect(opened.status).toBe(200);
      expect(opened.body.readyAtMs).toBeNull();
      expect(opened.body.dissolving).toMatchObject({ into: 't2', reason: 'given', openedBy: 'bob', acceptedBy: null, acceptedAtMs: null });
      expect(Object.keys(opened.body.dissolving.consents)).toEqual(['bob']);
      expect(t.doc('lifetrees', 't1')?.dissolving).toEqual(opened.body.dissolving);
      expect(t.link('dissolve_request')).toEqual({ requestedBy: 'bob', reason: 'given' });
      // The tree still lives, and is still tended, while it is asked.
      expect(t.doc('lifetrees', 't1')?.dissolvedAt).toBeUndefined();
      expect((await t.post('/v1/blocks/command', { action: 'mint', on: 'tree', id: 't1', block: { type: 'standard', title: 'Still here', body: 'a last season' } }, 'bob')).status).toBe(200);

      expect((await t.act('open', 'carol', 't1', { reason: 'died' })).body).toEqual({ error: 'dissolve_already_open' });
      expect((await t.act('consent', 'bob')).body).toEqual({ error: 'dissolve_already_consented' });
      expect((await t.act('consent', 'alice')).body).toEqual({ error: 'dissolve_keeper_only' });
      // Every keeper, not one: the seal waits for Carol.
      expect((await t.act('seal', 'bob')).body).toEqual({ error: 'dissolve_waiting_keepers' });
      const second = await t.act('consent', 'carol');
      expect(Object.keys(second.body.dissolving.consents).sort()).toEqual(['bob', 'carol']);
      expect(second.body.readyAtMs).toBeNull();
      // …and for a keeper of the receiving tree: not a keeper of the dissolving one, not staff.
      expect((await t.act('seal', 'bob')).body).toEqual({ error: 'dissolve_waiting_heir' });
      expect((await t.act('accept', 'bob')).body).toEqual({ error: 'dissolve_accept_keeper_only' });
      expect((await t.act('accept', 'staff')).body).toEqual({ error: 'dissolve_accept_keeper_only' });
      const yes = await t.act('accept', 'alice');
      expect(yes.body.dissolving).toMatchObject({ acceptedBy: 'alice' });
      expect(yes.body.readyAtMs).toBe(yes.body.dissolving.acceptedAtMs + DISSOLVE_WINDOW_MS);
      expect((await t.act('accept', 'alice')).body).toEqual({ error: 'dissolve_already_accepted' });
      // Seventy-two hours after the last yes — not before.
      expect((await t.act('seal', 'bob')).body).toEqual({ error: 'dissolve_window_open' });
      t.age('t1', DISSOLVE_WINDOW_MS - 60_000);
      expect((await t.act('seal', 'bob')).body).toEqual({ error: 'dissolve_window_open' });
      t.age('t1', 120_000);
      // The receiving tree's keeper does not seal; a keeper of the dissolving tree does.
      expect((await t.act('seal', 'alice')).body).toEqual({ error: 'dissolve_keeper_only' });
      const head = t.doc('lifetrees', 't1')!;
      const sealed = await t.act('seal', 'carol');
      expect(sealed.status).toBe(200);
      expect(sealed.body).toMatchObject({ dissolved: true, into: 't2' });

      const onOak = t.pulsesOn('t1'), onBirch = t.pulsesOn('t2');
      const last = onOak[onOak.length - 1], [carrier] = onBirch;
      expect(last).toMatchObject({ id: sealed.body.dissolvedPulseId, type: 'standard', dissolveRole: 'dissolved', dissolveReason: 'given',
        dissolveTwinOf: 't2', dissolveTwinLid: LID(12), dissolveTwinHead: 't2gen', authorId: 'carol', authorName: 'Carol', previousHash: head.latestHash, visibility: 'public' });
      expect(last.body).toBe('Oak dissolved into Birch, by the yes of all its keepers and of a keeper of Birch; Carol sealed it. It was given. Its story stays here.');
      expect(carrier).toMatchObject({ id: sealed.body.carrierPulseId, type: 'standard', dissolveRole: 'carrier', dissolveReason: 'given',
        dissolveTwinOf: 't1', dissolveTwinLid: LID(11), dissolveTwinHead: last.hash, dissolveTwinGenesis: 'tgen', dissolveTwinHeight: 2, authorId: 'carol', previousHash: 't2gen' });
      expect(await verifyBlockSeal(last as never)).toBe(true);
      expect(await verifyBlockSeal(carrier as never)).toBe(true);

      const oak = t.doc('lifetrees', 't1')!;
      expect(oak).toMatchObject({ latestHash: last.hash, blockHeight: 2, dissolvedAs: 'given', validated: false });
      expect(Number.isFinite(Date.parse(oak.dissolvedAt))).toBe(true);
      expect(oak.dissolving).toBeUndefined();
      expect(t.doc('lifetrees', 't2')).toMatchObject({ latestHash: carrier.hash, blockHeight: 1 });
      expect(t.link('dissolve_request')).toBeNull();
      expect(t.link('dissolved_into')).toEqual({ reason: 'given', sealedBy: 'carol', acceptedBy: 'alice',
        dissolvedPulseIds: { dissolved: last.id, carrier: carrier.id } });
      // Its keepers still keep its memory: no link of theirs was removed.
      expect(t.sql(`SELECT count(*) FROM links WHERE to_id='t1' AND rel='keeper'`)).toBe('1');
    } finally { await t.close(); }
  });

  it('after the seal nothing is taken back and nothing is added: the chain is closed to every hand', async () => {
    const t = await serve();
    try {
      world(t.sql, { soleKeeper: true });
      await t.act('open', 'bob', 't1', { into: 't2', reason: 'completed' });
      await t.act('accept', 'alice');
      t.age();
      expect((await t.act('seal', 'bob')).status).toBe(200);
      const oak = t.doc('lifetrees', 't1')!;

      for (const [action, who] of [['seal', 'bob'], ['consent', 'bob'], ['withdraw', 'bob']] as const)
        expect((await t.act(action, who)).body).toEqual({ error: 'dissolve_already' });
      // The receiving tree's keeper no longer stands at it at all: no intent names their tree.
      expect((await t.act('withdraw', 'alice')).body).toEqual({ error: 'dissolve_withdraw_not_yours' });
      expect((await t.act('open', 'bob', 't1', { reason: 'died' })).body).toEqual({ error: 'dissolve_already' });
      // Nothing dissolves into what has dissolved.
      expect((await t.act('open', 'alice', 't2', { into: 't1', reason: 'given' })).body).toEqual({ error: 'dissolve_into_gone' });
      // No block: not the keeper's, not staff's.
      for (const who of ['bob', 'staff'])
        expect((await t.post('/v1/blocks/command', { action: 'mint', on: 'tree', id: 't1', block: { type: 'standard', title: 'After', body: 'the end' } }, who)).body).toEqual({ error: 'block_bearer_dissolved' });
      // The last block is unminted by no one — its author, or staff.
      const last = t.pulsesOn('t1').pop()!;
      for (const who of ['bob', 'staff'])
        expect((await t.post('/v1/blocks/command', { action: 'unmint', pulseId: last.id }, who)).body).toEqual({ error: 'unmint_dissolution' });
      // …and the carrying block on the living tree is held the same way.
      const carrier = t.pulsesOn('t2').pop()!;
      expect((await t.post('/v1/blocks/command', { action: 'unmint', pulseId: carrier.id }, 'bob')).body).toEqual({ error: 'unmint_dissolution' });
      // Staff's mend of a pulse does not reach a dissolution's marks, so the two steps (strip the mark, then unmint) are closed.
      for (const block of [last, carrier]) for (const patch of [{ dissolveRole: '' }, { dissolveTwinHead: 'elsewhere' }, { dissolveReason: 'died' }])
        expect((await t.post('/v1/docs/command', { action: 'update', collection: 'pulses', id: block.id, patch }, 'staff')).status).toBe(403);
      expect((await t.post('/v1/docs/command', { action: 'update', collection: 'pulses', id: carrier.id, patch: { aiInterpretation: 'a mend that is staff\'s' } }, 'staff')).status).toBe(200);
      expect((await t.post('/v1/blocks/command', { action: 'unmint', pulseId: carrier.id }, 'staff')).body).toEqual({ error: 'unmint_dissolution' });
      // …and were the last block's mark ever lost (the owner's own statement), the closed chain still holds it.
      t.sql(`UPDATE pulses SET doc=doc-'dissolveRole' WHERE id='${last.id}'`);
      for (const who of ['bob', 'staff'])
        expect((await t.post('/v1/blocks/command', { action: 'unmint', pulseId: last.id }, who)).body).toEqual({ error: 'unmint_dissolution' });
      t.sql(`UPDATE pulses SET doc=doc||'{"dissolveRole":"dissolved"}' WHERE id='${last.id}'`);
      // No alignment's twin lands on it either, and the node says so by the origin's word.
      t.sql(`INSERT INTO alignments VALUES ('al1','{"lid":"${LID(81)}","initiatorTreeId":"t2","targetTreeId":"t1","initiatorUid":"alice","targetUid":"bob","status":"PENDING","createdAt":"2026-02-15T00:00:00.000000Z"}')`);
      expect((await t.post('/v1/alignments/command', { action: 'accept', id: 'al1' }, 'bob')).body).toEqual({ error: 'block_bearer_dissolved' });
      // The open guardian door is closed on it (migration 081), to a stranger and to its own keeper;
      // it stands open on the living tree beside it, and one who guarded the dissolved tree lays it down.
      const guard = (who: string, to: string, action = 'link') => t.post('/v1/links/command', { action, from: who, rel: 'guardian', to }, who);
      expect((await guard('alice', 't1')).status).toBe(403);
      expect((await guard('bob', 't1')).status).toBe(403);
      expect(t.sql(`SELECT count(*) FROM links WHERE rel='guardian' AND to_id='t1'`)).toBe('0');
      expect((await guard('bob', 't2')).status).toBe(200);
      expect((await guard('bob', 't2', 'unlink')).status).toBe(200);
      t.sql(`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('alice','guardian','t1','${LID(77)}')`);
      expect((await guard('alice', 't1', 'unlink')).status).toBe(200);
      // …and its keeper may still take a guardian back.
      t.sql(`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('alice','guardian','t1','${LID(78)}')`);
      expect((await t.post('/v1/links/command', { action: 'unlink', from: 'alice', rel: 'guardian', to: 't1' }, 'bob')).status).toBe(200);
      expect(t.sql(`SELECT count(*) FROM links WHERE rel='guardian' AND to_id='t1'`)).toBe('0');
      // The face is no longer its keeper's to change; the document door writes no end and deletes no tree.
      expect((await t.post('/v1/trees/command', { action: 'edit', id: 't1', name: 'Oak again', body: 'revived' }, 'bob')).status).toBe(403);
      expect((await t.post('/v1/docs/command', { action: 'update', collection: 'lifetrees', id: 't1', patch: { body: 'rewritten' } }, 'bob')).status).toBe(403);
      expect((await t.post('/v1/docs/command', { action: 'update', collection: 'lifetrees', id: 't1', patch: { updatedAt: new Date().toISOString() } }, 'bob')).status).toBe(403);
      expect((await t.post('/v1/docs/command', { action: 'update', collection: 'lifetrees', id: 't1', patch: { dissolvedAt: null } }, 'bob')).status).toBe(403);
      expect((await t.post('/v1/docs/command', { action: 'update', collection: 'lifetrees', id: 't1', patch: { dissolvedAt: null } }, 'staff')).status).toBe(403);
      expect((await t.post('/v1/docs/command', { action: 'delete', collection: 'lifetrees', id: 't1' }, 'bob')).status).toBe(403);
      // Staff's lent hand may still mend the face — never the end.
      expect((await t.post('/v1/docs/command', { action: 'update', collection: 'lifetrees', id: 't1', patch: { name: 'Oak (mended)' } }, 'staff')).status).toBe(200);
      // …and never its validation: validation is living.
      expect((await t.post('/v1/docs/command', { action: 'update', collection: 'lifetrees', id: 't1', patch: { validated: true } }, 'staff')).status).toBe(403);
      expect((await t.post('/v1/docs/command', { action: 'update', collection: 'lifetrees', id: 't1', patch: { lid: LID(97) } }, 'staff')).status).toBe(403);
      expect(t.doc('lifetrees', 't1')).toMatchObject({ validated: false, lid: oak.lid });
      // (the soil holds the same against any statement)
      expect(() => t.sql(`UPDATE lifetrees SET doc=doc||'{"validated":true}' WHERE id='t1'`)).toThrow(/block_bearer_dissolved/);
      // No hand deletes it.
      for (const who of ['bob', 'staff']) expect((await t.act('delete', who)).body).toEqual({ error: 'tree_delete_dissolved' });
      expect(t.doc('lifetrees', 't1')).toMatchObject({ latestHash: oak.latestHash, blockHeight: oak.blockHeight, dissolvedAt: oak.dissolvedAt, dissolvedAs: 'completed', name: 'Oak (mended)' });
      // The receiving tree lives on, and grows.
      expect((await t.post('/v1/blocks/command', { action: 'mint', on: 'tree', id: 't2', block: { type: 'standard', title: 'Carrying', body: 'two stories now' } }, 'alice')).status).toBe(200);
      // A dissolved tree does not thirst.
      t.sql(`UPDATE lifetrees SET doc=doc||'{"watering":{"mode":"scheduled","intervalDays":3}}' WHERE id IN ('t1','t2')`);
      expect(JSON.parse(t.sql('SELECT seed.thirst_trees()::text')).map((tree: Json) => tree.id)).toEqual(['t2']);
    } finally { await t.close(); }
  });

  it('into the wind: one block, no link, and a private tree may go this way', async () => {
    const t = await serve();
    try {
      world(t.sql, { soleKeeper: true, visibility: 'private' });
      // A private tree dissolves into no other tree.
      expect((await t.act('open', 'bob', 't1', { into: 't2', reason: 'given' })).body).toEqual({ error: 'dissolve_private_heir' });
      const opened = await t.act('open', 'bob', 't1', { reason: 'died' });
      // The only keeper's yes was the last needed: the window is already counting.
      expect(opened.body.readyAtMs).toBe(opened.body.dissolving.openedAtMs + DISSOLVE_WINDOW_MS);
      expect(t.sql(`SELECT count(*) FROM links WHERE rel='dissolve_request'`)).toBe('0');
      expect((await t.act('accept', 'alice')).body).toEqual({ error: 'dissolve_not_open' });
      expect((await t.act('seal', 'bob')).body).toEqual({ error: 'dissolve_window_open' });
      t.age();
      const sealed = await t.act('seal', 'bob');
      expect(sealed.body).toMatchObject({ dissolved: true, into: null, carrierPulseId: null });
      const [last] = t.pulsesOn('t1');
      expect(last).toMatchObject({ dissolveRole: 'dissolved', dissolveReason: 'died', visibility: 'private', previousHash: 'tgen' });
      for (const key of ['dissolveTwinOf', 'dissolveTwinLid', 'dissolveTwinHead', 'dissolveTwinGenesis', 'dissolveTwinHeight']) expect(last).not.toHaveProperty(key);
      expect(last.body).toBe('Oak dissolved into the wind, by the yes of all its keepers; Bob sealed it. The living tree died. Its story stays here.');
      expect(await verifyBlockSeal(last as never)).toBe(true);
      expect(t.doc('lifetrees', 't1')).toMatchObject({ dissolvedAs: 'died', blockHeight: 1, latestHash: last.hash });
      expect(t.sql(`SELECT count(*) FROM links WHERE rel IN ('dissolve_request','dissolved_into')`)).toBe('0');
      expect(t.pulsesOn('t2')).toHaveLength(0);
    } finally { await t.close(); }
  });

  it('any keeper of either tree stops it, whole; a stranger and staff do not', async () => {
    const t = await serve();
    try {
      world(t.sql);
      await t.act('open', 'bob', 't1', { into: 't2', reason: 'given' });
      expect((await t.act('withdraw', 'staff')).body).toEqual({ error: 'dissolve_withdraw_not_yours' });
      // The receiving tree's keeper declines.
      expect((await t.act('withdraw', 'alice')).body).toEqual({ withdrawn: true });
      expect(t.doc('lifetrees', 't1')?.dissolving).toBeUndefined();
      expect(t.link('dissolve_request')).toBeNull();
      expect(t.pulsesOn('t1')).toHaveLength(0);
      // Asked again; a keeper who never opened it takes it back, even after every yes was given.
      await t.act('open', 'bob', 't1', { into: 't2', reason: 'given' });
      await t.act('consent', 'carol'); await t.act('accept', 'alice');
      expect((await t.act('withdraw', 'carol')).body).toEqual({ withdrawn: true });
      expect(t.doc('lifetrees', 't1')).toMatchObject({ latestHash: 'tgen', blockHeight: 0, validated: true });
      expect(t.doc('lifetrees', 't1')?.dissolving).toBeUndefined();
      expect((await t.act('seal', 'bob')).body).toEqual({ error: 'dissolve_not_open' });
    } finally { await t.close(); }
  });

  it('a keeper who joins is asked too, and a yes left by one who left the receiving tree does not stand', async () => {
    const t = await serve();
    try {
      world(t.sql, { soleKeeper: true });
      await t.act('open', 'bob', 't1', { into: 't2', reason: 'given' });
      await t.act('accept', 'alice');
      t.age();
      // Carol becomes a keeper of the dissolving tree after every yes was given.
      t.sql(`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('carol','keeper','t1','${LID(61)}')`);
      expect((await t.act('seal', 'bob')).body).toEqual({ error: 'dissolve_waiting_keepers' });
      await t.act('consent', 'carol');
      // Her yes is the last one now: the window counts from it.
      expect((await t.act('seal', 'bob')).body).toEqual({ error: 'dissolve_window_open' });
      t.age();
      // Alice hands the receiving tree to Staff and is gone from its keeping: her yes no longer stands.
      t.sql(`UPDATE lifetrees SET doc=doc||'{"anchorUid":"staff"}' WHERE id='t2'`);
      expect((await t.act('seal', 'bob')).body).toEqual({ error: 'dissolve_waiting_heir' });
      const again = await t.act('accept', 'staff');
      expect(again.body.dissolving).toMatchObject({ acceptedBy: 'staff' });
      expect((await t.act('seal', 'bob')).body).toEqual({ error: 'dissolve_window_open' });
      t.age();
      expect((await t.act('seal', 'bob')).status).toBe(200);
      expect(t.link('dissolved_into')).toMatchObject({ acceptedBy: 'staff', sealedBy: 'bob' });
    } finally { await t.close(); }
  });

  it('a bed and a secret tree do not dissolve, and nothing dissolves into one', async () => {
    for (const [over, refusal, into] of [
      [{ treeType: 'BED' }, 'dissolve_bed', null],
      [{ treeType: 'SECRET', visibility: 'private' }, 'dissolve_secret', null],
      [{ intoType: 'BED' }, 'dissolve_into_kind', 't2'],
      [{ intoType: 'SECRET', intoVisibility: 'private' }, 'dissolve_into_kind', 't2'],
      [{ intoVisibility: 'private' }, 'dissolve_private_heir', 't2'],
    ] as const) {
      const t = await serve();
      try {
        world(t.sql, { ...over, soleKeeper: true });
        expect((await t.act('open', 'bob', 't1', { into, reason: 'completed' })).body).toEqual({ error: refusal });
        expect(t.doc('lifetrees', 't1')?.dissolving).toBeUndefined();
      } finally { await t.close(); }
    }
  });
});

describe('the soil holds the end whatever the API believed', () => {
  it('an apply that skipped the law is refused: a stranger, a missing yes, an early seal, a forged record', async () => {
    const t = await serve();
    try {
      world(t.sql);
      // (statement_timestamp: one moment for the whole statement, so the opening and its first yes are the same instant)
      const intent = (uid: string, at = 'floor(extract(epoch from statement_timestamp())*1000)') =>
        `jsonb_build_object('into','t2','reason','given','openedBy','${uid}','openedAtMs',${at},'consents',jsonb_build_object('${uid}',${at}),'acceptedBy',null,'acceptedAtMs',null)`;
      // A stranger's opening; an opening stamped three days ago (the window would already be over).
      expect(() => t.asHand('alice', `SELECT seed.apply_dissolution_open('t1','t2',${intent('alice')},'${LID(70)}')`)).toThrow(/dissolve_refused/);
      expect(() => t.asHand('bob', `SELECT seed.apply_dissolution_open('t1','t2',${intent('bob', '1765000000000')},'${LID(70)}')`)).toThrow(/dissolve_refused/);
      // One keeper saying another's yes.
      expect(() => t.asHand('bob', `SELECT seed.apply_dissolution_open('t1','t2',${intent('bob').replace(`jsonb_build_object('bob',`, `jsonb_build_object('carol',`)},'${LID(70)}')`)).toThrow(/dissolve_refused/);
      t.asHand('bob', `SELECT seed.apply_dissolution_open('t1','t2',${intent('bob')},'${LID(70)}')`);
      // A yes stamped in the past, a stranger's yes, a non-keeper's acceptance.
      expect(() => t.asHand('carol', `SELECT seed.apply_dissolution_consent('t1',1765000000000)`)).toThrow(/dissolve_refused/);
      expect(() => t.asHand('alice', `SELECT seed.apply_dissolution_consent('t1',(floor(extract(epoch from clock_timestamp())*1000))::bigint)`)).toThrow(/dissolve_refused/);
      expect(() => t.asHand('bob', `SELECT seed.apply_dissolution_accept('t1',(floor(extract(epoch from clock_timestamp())*1000))::bigint)`)).toThrow(/dissolve_refused/);
      const record = (id: string, role: string, tree: string, previous: string, more = '') =>
        `'{"id":"${id}","lid":"${LID(id === 'last1' ? 81 : 82)}","type":"standard","authorId":"bob","dissolveRole":"${role}","dissolveReason":"given","lifetreeId":"${tree}","visibility":"public","previousHash":"${previous}","hash":"${'a'.repeat(63)}${id === 'last1' ? 'b' : 'c'}","hashVersion":"lifeseed.block.v1"${more}}'::jsonb`;
      const last = record('last1', 'dissolved', 't1', 'tgen', `,"dissolveTwinOf":"t2","dissolveTwinLid":"${LID(12)}","dissolveTwinHead":"t2gen"`);
      const carrier = record('carry1', 'carrier', 't2', 't2gen', `,"dissolveTwinOf":"t1","dissolveTwinLid":"${LID(11)}","dissolveTwinHead":"${'a'.repeat(63)}b","dissolveTwinGenesis":"tgen","dissolveTwinHeight":1`);
      const seal = `SELECT seed.apply_dissolution_seal('t1',${last},${carrier},1,1,'${LID(71)}')`;
      // Carol has not said yes; then the receiver has not; then the window has not passed.
      expect(() => t.asHand('bob', seal)).toThrow(/dissolve_refused/);
      await t.act('consent', 'carol');
      expect(() => t.asHand('bob', seal)).toThrow(/dissolve_refused/);
      await t.act('accept', 'alice');
      expect(() => t.asHand('bob', seal)).toThrow(/dissolve_refused/);
      t.age();
      // The window is over: now only the records stand between the hand and the seal.
      expect(() => t.asHand('alice', seal)).toThrow(/dissolve_refused/);                                         // not a keeper of the dissolving tree
      expect(() => t.asHand('bob', seal.replace('"dissolveTwinHead":"t2gen"', '"dissolveTwinHead":"elsewhere"'))).toThrow(/Invalid dissolution record/);
      expect(() => t.asHand('bob', seal.replace('"dissolveTwinGenesis":"tgen"', '"dissolveTwinGenesis":"forged"'))).toThrow(/Invalid dissolution record/);
      expect(() => t.asHand('bob', seal.replace(`${carrier},1,1`, `null,1,null`))).toThrow(/Invalid dissolution record/);   // a receiver named, and no carrying block
      expect(() => t.asHand('bob', seal.replace('"previousHash":"tgen"', '"previousHash":"stale"'))).toThrow(/Chain head moved/);
      expect(() => t.asHand('bob', seal.replace('"dissolveReason":"given","lifetreeId":"t1"', '"dissolveReason":"died","lifetreeId":"t1"'))).toThrow(/Invalid dissolution record/);
      expect(t.doc('lifetrees', 't1')).toMatchObject({ latestHash: 'tgen', blockHeight: 0 });
      expect(t.pulsesOn('t1')).toHaveLength(0);
      // And the sound seal passes.
      t.asHand('bob', seal);
      expect(t.doc('lifetrees', 't1')).toMatchObject({ dissolvedAs: 'given', blockHeight: 1 });
    } finally { await t.close(); }
  });

  it('no statement — the owner\'s included — moves a dissolved tree\'s head, revives it, or ends a tree without its last block', async () => {
    const t = await serve();
    try {
      world(t.sql, { soleKeeper: true });
      // A tree's end is written only with its last block.
      expect(() => t.sql(`UPDATE lifetrees SET doc=doc||'{"dissolvedAt":"2026-12-11T00:00:00.000000Z","dissolvedAs":"died"}' WHERE id='t1'`)).toThrow(/dissolve_refused/);
      expect(() => t.sql(`UPDATE lifetrees SET doc=doc||'{"dissolvedAt":"2026-12-11T00:00:00.000000Z","dissolvedAs":"whim","latestHash":"x","blockHeight":1}' WHERE id='t1'`)).toThrow(/dissolve_refused/);
      await t.act('open', 'bob', 't1', { reason: 'completed' });
      t.age();
      await t.act('seal', 'bob');
      for (const patch of [`doc||'{"latestHash":"forged"}'`, `doc||'{"blockHeight":9}'`, `doc||'{"genesisHash":"other"}'`, `doc||'{"lid":"${LID(99)}"}'`,
        `doc-'dissolvedAt'`, `doc||'{"dissolvedAt":null}'`, `doc||'{"dissolvedAs":"died"}'`, `doc||'{"dissolving":{"reason":"died"}}'`])
        expect(() => t.sql(`UPDATE lifetrees SET doc=${patch} WHERE id='t1'`)).toThrow(/block_bearer_dissolved/);
      // A legacy tree that never had a true name may still be given one; it is then held like the rest.
      t.sql(`ALTER TABLE lifetrees DISABLE TRIGGER lifetrees_end_holds; UPDATE lifetrees SET doc=doc-'lid' WHERE id='t1'; ALTER TABLE lifetrees ENABLE TRIGGER lifetrees_end_holds`);
      t.sql(`UPDATE lifetrees SET doc=doc||'{"lid":"${LID(98)}"}' WHERE id='t1'`);
      expect(() => t.sql(`UPDATE lifetrees SET doc=doc||'{"lid":"${LID(99)}"}' WHERE id='t1'`)).toThrow(/block_bearer_dissolved/);
      // What is not the chain or the end may still be mended by the owner.
      t.sql(`UPDATE lifetrees SET doc=doc||'{"loveCount":3}' WHERE id='t1'`);
      expect(t.doc('lifetrees', 't1')).toMatchObject({ loveCount: 3, dissolvedAs: 'completed', blockHeight: 1 });
    } finally { await t.close(); }
  });

  it('no other door makes the knock or the sealed link, or lays one down', async () => {
    const t = await serve();
    try {
      world(t.sql);
      for (const rel of ['dissolve_request', 'dissolved_into']) {
        for (const who of ['bob', 'alice', 'staff']) {
          // The link door's vocabulary names neither rel, and the document door holds no links.
          expect((await t.post('/v1/links/command', { action: 'link', from: 't1', rel, to: 't2' }, who)).body).toEqual({ error: 'invalid_command' });
          expect((await t.post('/v1/links/command', { action: 'unlink', from: 't1', rel, to: 't2' }, who)).body).toEqual({ error: 'invalid_command' });
          expect((await t.post('/v1/docs/command', { action: 'set', collection: 'links', id: `t1__${rel}__t2`, data: { from: 't1', rel, to: 't2' } }, who)).status).toBe(400);
        }
        // The runtime role's own insert meets the table's policy.
        expect(() => t.asRuntime('bob', `INSERT INTO public.links(from_id,rel,to_id,lid) VALUES ('bob','${rel}','t2','${LID(74)}')`)).toThrow(/row-level security|permission denied/);
      }
      expect(t.sql(`SELECT count(*) FROM links WHERE rel IN ('dissolve_request','dissolved_into')`)).toBe('0');
      // A tree named after its keeper does not make its links that keeper's to withdraw.
      t.sql(`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('bob','dissolve_request','t2','${LID(72)}'),('bob','dissolved_into','t2','${LID(73)}')`);
      t.sql(`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('bob','joined','v9','${LID(75)}')`);
      t.asRuntime('bob', `DELETE FROM public.links WHERE from_id='bob'`);
      // The policy let his own `joined` go (so the statement was live) and held the other two.
      expect(t.sql(`SELECT string_agg(rel,',' ORDER BY rel) FROM links WHERE from_id='bob'`)).toBe('dissolve_request,dissolved_into');
      // The document door writes no intent on a living tree, for its keeper or for staff.
      for (const who of ['bob', 'staff'])
        expect((await t.post('/v1/docs/command', { action: 'update', collection: 'lifetrees', id: 't1', patch: { dissolving: { into: null, reason: 'died' } } }, who)).status).toBe(403);
      expect((await t.post('/v1/docs/command', { action: 'update', collection: 'lifetrees', id: 't1', patch: { body: 'tended' } }, 'bob')).status).toBe(200);
    } finally { await t.close(); }
  });
});

describe('a ground in a tree that dissolved', () => {
  it('is still let go, and only the vision\'s chain says so', async () => {
    const t = await serve();
    try {
      world(t.sql, { soleKeeper: true });
      t.sql(`INSERT INTO visions VALUES ('v1','{"lid":"${LID(21)}","authorId":"alice","title":"Clear water","body":"…","visibility":"public","domain":"node.example","createdAt":"2026-01-01T00:00:00.000000Z","genesisHash":"vgen","latestHash":"vgen","blockHeight":0}'),
        ('v2','{"lid":"${LID(22)}","authorId":"alice","title":"Deep roots","body":"…","visibility":"public","domain":"node.example","createdAt":"2026-01-01T00:00:00.000000Z","genesisHash":"v2gen","latestHash":"v2gen","blockHeight":0}')`);
      for (const visionId of ['v1', 'v2']) {
        await t.post('/v1/grounding/command', { action: 'ask', visionId, treeId: 't1' }, 'alice');
        expect((await t.post('/v1/grounding/command', { action: 'accept', visionId, treeId: 't1' }, 'bob')).status).toBe(200);
      }
      await t.act('open', 'bob', 't1', { reason: 'completed' });
      t.age();
      expect((await t.act('seal', 'bob')).status).toBe(200);
      const oak = t.doc('lifetrees', 't1')!;
      // The grounds did not cross anywhere and were not removed: they stand in a tree that gives no ground any more.
      expect(t.sql(`SELECT count(*) FROM links WHERE to_id='t1' AND rel='grounded_in'`)).toBe('2');
      expect((await t.post('/v1/grounding/command', { action: 'ask', visionId: 'v1', treeId: 't1' }, 'alice')).status).toBeGreaterThanOrEqual(400);
      // The author lets one go: a block on the vision, none on the tree.
      const before = t.pulsesOn('t1').length;
      const released = await t.post('/v1/grounding/command', { action: 'release', visionId: 'v1', treeId: 't1' }, 'alice');
      expect(released.status).toBe(200);
      expect(released.body.treePulseId ?? null).toBeNull();
      expect(typeof released.body.visionPulseId).toBe('string');
      expect(t.pulsesOn('t1')).toHaveLength(before);
      expect(t.doc('visions', 'v1')).toMatchObject({ blockHeight: 2 });
      // The other vision is released whole: its ground ends with it, and the tree's chain stays closed.
      expect((await t.post('/v1/visions/command', { action: 'release', id: 'v2' }, 'alice')).status).toBe(200);
      expect(t.sql(`SELECT count(*) FROM links WHERE to_id='t1' AND rel='grounded_in'`)).toBe('0');
      expect(t.doc('lifetrees', 't1')).toMatchObject({ latestHash: oak.latestHash, blockHeight: oak.blockHeight });
    } finally { await t.close(); }
  });
});

describe('delete is for a tree that was only an act', () => {
  it('a keeper deletes a bare tree; a tree with a story, a circle or a ground is dissolved instead', async () => {
    const t = await serve();
    try {
      world(t.sql, { soleKeeper: true });
      expect((await t.act('delete', undefined)).status).toBe(401);
      // One answer for a stranger and for a tree that does not exist.
      expect((await t.act('delete', 'alice')).body).toEqual({ error: 'tree_delete_not_yours' });
      expect((await t.act('delete', 'bob', 'nowhere')).body).toEqual({ error: 'tree_delete_not_yours' });
      // Each thing that leans on it, alone, keeps it from deletion.
      const leaning: [string, string][] = [
        [`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('carol','keeper','t1','${LID(61)}')`, `DELETE FROM links WHERE from_id='carol' AND to_id='t1'`],
        [`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('carol','guardian','t1','${LID(61)}')`, `DELETE FROM links WHERE from_id='carol' AND to_id='t1'`],
        [`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('v9','grounded_in','t1','${LID(61)}')`, `DELETE FROM links WHERE from_id='v9'`],
        [`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('house1','rooted','t1','${LID(61)}')`, `DELETE FROM links WHERE from_id='house1'`],
        [`UPDATE lifetrees SET doc=doc||'{"communityId":"circle1"}' WHERE id='t1'`, `UPDATE lifetrees SET doc=doc-'communityId' WHERE id='t1'`],
      ];
      for (const [lean, undo] of leaning) {
        t.sql(lean);
        expect((await t.act('delete', 'bob')).body).toEqual({ error: 'tree_delete_has_story' });
        t.sql(undo);
      }
      // The keeper's own guardian link (a guarded tree's planter) is not a circle. And a knock
      // waiting at it is not its story: no stranger's ask holds a bare tree, and the knocks go with it.
      t.sql(`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('bob','guardian','t1','${LID(62)}')`);
      expect((await t.act('open', 'alice', 't2', { into: 't1', reason: 'given' })).status).toBe(200);
      t.sql(`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('v9','ground_request','t1','${LID(63)}')`);
      expect((await t.act('delete', 'bob')).body).toEqual({ deleted: true });
      expect(t.doc('lifetrees', 't1')).toBeNull();
      expect(t.sql(`SELECT count(*) FROM links WHERE to_id='t1' AND rel IN ('dissolve_request','ground_request')`)).toBe('0');
      // The intent that named it stays its own tree's: answered as gone, and its keeper's to withdraw.
      expect(t.doc('lifetrees', 't2')!.dissolving.into).toBe('t1');
      expect((await t.act('seal', 'alice', 't2')).body).toEqual({ error: 'dissolve_into_gone' });
      expect((await t.act('withdraw', 'alice', 't2')).body).toEqual({ withdrawn: true });
    } finally { await t.close(); }
  });

  it('a block on its chain is a story; staff\'s mend may still remove a living tree; a bed keeps the delete it had', async () => {
    const t = await serve();
    try {
      world(t.sql, { soleKeeper: true });
      await t.post('/v1/blocks/command', { action: 'mint', on: 'tree', id: 't1', block: { type: 'standard', title: 'A season', body: 'lived' } }, 'bob');
      expect((await t.act('delete', 'bob')).body).toEqual({ error: 'tree_delete_has_story' });
      // The soil refuses the same, should the API be wrong.
      expect(() => t.asHand('bob', `SELECT seed.apply_tree_delete('t1')`)).toThrow(/dissolve_refused/);
      expect(() => t.asHand('alice', `SELECT seed.apply_tree_delete('t1')`)).toThrow(/Not yours/);
      // An open intent's knock goes with a deleted tree.
      await t.act('open', 'bob', 't1', { into: 't2', reason: 'given' });
      expect((await t.act('delete', 'staff')).body).toEqual({ deleted: true });
      expect(t.doc('lifetrees', 't1')).toBeNull();
      expect(t.sql(`SELECT count(*) FROM links WHERE rel='dissolve_request'`)).toBe('0');
      // A height the soil cannot read is not the height of a bare tree, by the API and by the soil alike.
      t.sql(`INSERT INTO lifetrees VALUES ('t5','{"lid":"${LID(75)}","name":"Elm","anchorUid":"bob","treeType":"LIFETREE","visibility":"public","blockHeight":"five","genesisHash":"t5gen","latestHash":"t5gen"}'),
        ('t6','{"lid":"${LID(76)}","name":"Ash","anchorUid":"bob","treeType":"LIFETREE","visibility":"public","genesisHash":"t6gen","latestHash":"t6gen"}')`);
      expect((await t.act('delete', 'bob', 't5')).body).toEqual({ error: 'tree_delete_has_story' });
      expect(() => t.asHand('bob', `SELECT seed.apply_tree_delete('t5')`)).toThrow(/dissolve_refused/);
      // …and a tree that never counted a block is bare.
      expect((await t.act('delete', 'bob', 't6')).body).toEqual({ deleted: true });
      // A bed with a story is still its keeper's to delete (beds do not dissolve yet).
      t.sql(`UPDATE lifetrees SET doc=doc||'{"treeType":"BED","blockHeight":4,"latestHash":"leaf4"}' WHERE id='t2'`);
      expect((await t.act('delete', 'alice', 't2')).body).toEqual({ deleted: true });
    } finally { await t.close(); }
  });
});

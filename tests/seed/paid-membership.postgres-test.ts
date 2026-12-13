// THE PAID MEMBERSHIP against real PostgreSQL (ring 2026-12-13): the origin's startPaidMembership /
// managePaidMembership / refreshPaidMembership, the rail's webhook and the ending before a being
// leaves, on the independent node — asked through the API as the restricted runtime role with real
// bearers, the OFFICIAL SDK speaking to a stand-in rail on this machine (tests/railStandIn.ts). The
// same law (src/domain/paidMembership.ts) judges on both soils; this proves the soil holds it: the
// amount is the plan's, a standing is the rail's word and never the browser's, only the member,
// the community's keepers and staff read it, and no row is reachable but through the node's hands.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startCluster, type Cluster } from './harness';
import { createApi } from '../../seed/api/server.mjs';
import { createAuthenticator } from '../../seed/api/auth.mjs';
import { createPaidOrgan, railOf } from '../../seed/api/paidMembership.mjs';
import { authFixture } from './auth-fixture.mjs';
import { startRailStandIn, STAND_IN_HOOK_SECRET, STAND_IN_KEY, type RailStandIn } from '../railStandIn';

let cluster: Cluster;
let standIn: RailStandIn;
beforeAll(async () => { cluster = startCluster(55467); standIn = await startRailStandIn(); });
afterAll(async () => { cluster.stop(); await standIn.close(); });

type Json = Record<string, any>;
const LID = (n: number) => `019a0000-0000-7000-8000-${String(n).padStart(12, '0')}`;
const ORIGIN = 'https://node.example';

const serve = async (over: { rail?: boolean; hook?: string | null; receiver?: string } = {}) => {
  const { db, credentials } = await cluster.fresh(3);
  const fixture = authFixture();
  fixture.config.bindings.push({ subject: 'issuer-carol', uid: 'carol' }, { subject: 'issuer-staff', uid: 'staff' });
  const stripe = over.rail === false ? null : railOf(STAND_IN_KEY, { host: '127.0.0.1', port: standIn.port, protocol: 'http', maxNetworkRetries: 0 });
  const said: string[] = [];
  const paid = createPaidOrgan({
    withSession: db.withSession, stripe, hookSecret: over.hook === undefined ? STAND_IN_HOOK_SECRET : over.hook,
    receiver: over.receiver ?? 'A Body Ltd.', hosts: ['node.example', 'face.example'], origin: ORIGIN, log: line => said.push(line),
  });
  const server = createApi(db, await createAuthenticator(fixture.config), { nodeDomain: 'node.example', paid });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('missing_address');
  const base = `http://127.0.0.1:${address.port}`;
  const tokens: Record<string, string> = { alice: fixture.token(), bob: fixture.token({ sub: 'issuer-bob' }), carol: fixture.token({ sub: 'issuer-carol' }), staff: fixture.token({ sub: 'issuer-staff' }) };
  const post = async (path: string, command: Json, who?: string, origin?: string) => {
    const r = await fetch(base + path, { method: 'POST', body: JSON.stringify(command), headers: { ...(who ? { authorization: 'Bearer ' + tokens[who] } : {}), ...(origin ? { origin } : {}), 'content-type': 'application/json' } });
    return { status: r.status, body: await r.json() as Json };
  };
  const ask = (action: string, who: string | undefined, more: Json = {}, origin?: string) => post('/v1/membership/command', { action, communityId: 'c1', ...more }, who, origin);
  // The rail tells the node: the payload signed with the SDK's own helper, as the rail signs it.
  const hear = async (type: string, object: Json, secret = STAND_IN_HOOK_SECRET) => {
    const payload = standIn.event(type, object);
    const signer = railOf(STAND_IN_KEY)!;
    const r = await fetch(base + '/v1/stripe/webhook', { method: 'POST', body: payload, headers: { 'content-type': 'application/json', 'stripe-signature': signer.webhooks.generateTestHeaderString({ payload, secret }) } });
    return { status: r.status, body: await r.json() as Json };
  };
  const close = async () => { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); await db.close(); };
  const sql = cluster.sql;
  const asRuntime = (uid: string, statement: string) => sql(`SET ROLE "${credentials.PGUSER}"; SELECT set_config('seed.uid','${uid}',false); ${statement}`);
  return { post, ask, hear, close, sql, asRuntime, said, base };
};

// ALICE anchors the community c1. BOB is its member. CAROL stands outside. STAFF is staff.
const world = (sql: (q: string) => string, plans: { node?: Json | null; community?: Json | null } = {}) => sql(`
  INSERT INTO users VALUES ('alice','{"displayName":"Alice"}'),('bob','{"displayName":"Bob"}'),('carol','{"displayName":"Carol"}'),('staff','{"displayName":"Staff"}');
  INSERT INTO persons VALUES ('alice','{"uid":"alice","lid":"${LID(1)}","displayName":"Alice"}'),('bob','{"uid":"bob","lid":"${LID(2)}","displayName":"Bob"}'),
    ('carol','{"uid":"carol","lid":"${LID(3)}","displayName":"Carol"}'),('staff','{"uid":"staff","lid":"${LID(4)}","displayName":"Staff"}');
  INSERT INTO admins VALUES ('staff','{}');
  INSERT INTO communities VALUES ('c1','${JSON.stringify({ lid: LID(31), name: 'The House', anchorUid: 'alice', domain: 'node.example', domainAliases: ['seed.house.example'], door: 'invite',
    createdAt: '2026-01-01T00:00:00.000000Z', ...(plans.community === null ? {} : { membership: plans.community ?? { enabled: true, levels: { 2: { amountCents: 750 } } } }) })}');
  INSERT INTO links(from_id,rel,to_id,lid) VALUES ('bob','member','c1','${LID(61)}');
  ${plans.node === null ? '' : `INSERT INTO config VALUES ('membership','${JSON.stringify(plans.node ?? { enabled: true })}');`}
`);
const paidRows = (sql: (q: string) => string) => ({
  memberships: JSON.parse(sql(`SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY id),'[]')::text FROM seed.paid_memberships m`)) as Json[],
  payments: JSON.parse(sql(`SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY paid_at_ms,id),'[]')::text FROM seed.paid_payments p`)) as Json[],
  rail: JSON.parse(sql(`SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY id),'[]')::text FROM seed.paid_rail r`)) as Json[],
});
const sessionIdOf = (url: string) => url.split('/').pop()!;
// A payment page ANOTHER hand opened on the same account at the rail: this node never noted it.
const pageOfAnotherHand = async (product: string): Promise<string> => {
  const r = await fetch(`http://127.0.0.1:${standIn.port}/v1/checkout/sessions`, {
    method: 'POST', headers: { authorization: `Bearer ${STAND_IN_KEY}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      mode: 'subscription', success_url: 'https://elsewhere.example/paid', cancel_url: 'https://elsewhere.example/left',
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'eur', 'line_items[0][price_data][unit_amount]': '900',
      'line_items[0][price_data][recurring][interval]': 'year', 'line_items[0][price_data][product]': product,
    }),
  });
  return ((await r.json()) as Json).id;
};

describe('the paid membership on the independent node', () => {
  it('the plan is the node keeper\'s and the community keepers\' to set, and anyone\'s to read', async () => {
    const t = await serve();
    try {
      world(t.sql, { node: null, community: null });
      const docs = (command: Json, who?: string) => t.post('/v1/docs/command', command, who);
      // Nothing is offered until both said so.
      expect((await t.ask('start', 'bob', { level: 1 })).body).toEqual({ error: 'paid_membership_off' });
      // The node's plan: staff alone writes it.
      expect((await docs({ action: 'set', collection: 'config', id: 'membership', data: { enabled: true } }, 'bob')).status).toBe(403);
      expect((await docs({ action: 'set', collection: 'config', id: 'membership', data: { enabled: true } }, 'alice')).status).toBe(403);
      expect((await docs({ action: 'set', collection: 'config', id: 'membership', data: { enabled: true, levels: { 1: { amountCents: 100 } } } }, 'staff')).status).toBe(200);
      expect(t.asRuntime('', `SELECT doc->>'enabled' FROM config WHERE id='membership'`).split('\n').pop()).toBe('true'); // read with no one signed in
      expect((await t.ask('start', 'bob', { level: 1 })).body).toEqual({ error: 'paid_membership_off' }); // the community has not said so
      // The community's own plan: its keepers alone.
      expect((await docs({ action: 'update', collection: 'communities', id: 'c1', patch: { membership: { enabled: true } } }, 'bob')).status).toBe(403);
      // Not a steward's either (the door's hand, not the money's)…
      t.sql(`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('carol','steward','c1','${LID(63)}')`);
      expect((await docs({ action: 'update', collection: 'communities', id: 'c1', patch: { membership: { enabled: true } } }, 'carol')).status).toBe(403);
      t.sql(`DELETE FROM links WHERE from_id='carol' AND rel='steward' AND to_id='c1'`);
      // …and not staff's: their hand edits a community (its name), yet never its plan.
      expect((await docs({ action: 'update', collection: 'communities', id: 'c1', patch: { name: 'Renamed by staff' } }, 'staff')).status).toBe(200);
      expect((await docs({ action: 'update', collection: 'communities', id: 'c1', patch: { membership: { enabled: true } } }, 'staff')).status).toBe(403);
      expect((await docs({ action: 'update', collection: 'communities', id: 'c1', patch: { name: 'Both at once', membership: { enabled: true } } }, 'staff')).status).toBe(403);
      expect((await docs({ action: 'update', collection: 'communities', id: 'c1', patch: { membership: { enabled: true, levels: { 3: { amountCents: 900 } } } } }, 'alice')).status).toBe(200);
      const opened = await t.ask('start', 'bob', { level: 3 }, ORIGIN);
      expect(opened.status).toBe(200);
      expect(standIn.sessions.get(sessionIdOf(opened.body.url))!.params.line_items[0].price_data.unit_amount).toBe('900');
    } finally { await t.close(); }
  });

  it('a level is taken by one the community admitted, at the amount the plan holds, and stands only on the rail\'s word', async () => {
    const t = await serve();
    try {
      world(t.sql);
      // Who may ask, and for what.
      expect((await t.ask('start', undefined, { level: 2 })).status).toBe(401);
      expect((await t.ask('start', 'carol', { level: 2 })).status).toBe(403);
      expect((await t.ask('start', 'carol', { level: 2 })).body).toEqual({ error: 'paid_membership_door' });
      expect((await t.ask('start', 'bob', { level: 9 })).body).toEqual({ error: 'paid_membership_level' });
      expect((await t.ask('start', 'bob', { level: 2, amountCents: 1 })).body).toEqual({ error: 'invalid_command' }); // no amount is ever the asker's
      expect((await t.post('/v1/membership/command', { action: 'start', communityId: 'c1/../x', level: 2 }, 'bob')).body).toEqual({ error: 'invalid_command' });
      expect((await t.post('/v1/membership/command', { action: 'start', communityId: 'nowhere', level: 2 }, 'bob')).body).toEqual({ error: 'paid_membership_off' });
      expect((await t.ask('manage', 'bob')).body).toEqual({ error: 'paid_membership_none' });
      expect((await t.ask('mine', 'bob')).body).toEqual({ membership: null });

      const before = standIn.requests.length;
      const opened = await t.ask('start', 'bob', { level: 2 }, 'https://seed.house.example');
      expect(opened.status).toBe(200);
      const sessionId = sessionIdOf(opened.body.url);
      const page = standIn.sessions.get(sessionId)!;
      // The amount is the community's own (750), the year is the law's, the way back one of the community's proved doors.
      expect(page.params.line_items).toEqual([{ quantity: '1', price_data: { currency: 'eur', unit_amount: '750', recurring: { interval: 'year' }, product: 'lsm_c1_2' } }]);
      expect(page.params.mode).toBe('subscription');
      expect(page.success_url).toBe(`https://seed.house.example/b/${LID(31)}?membership=paid`);
      expect(page.cancel_url).toBe(`https://seed.house.example/b/${LID(31)}?membership=left`);
      expect(standIn.products.get('lsm_c1_2')).toMatchObject({ name: 'The House: membership, level 2' });
      // Nothing about the being left the node: no id, no name, no address of theirs in anything sent.
      const sent = JSON.stringify(standIn.requests.slice(before));
      for (const word of ['bob', 'Bob', LID(2), 'issuer-bob']) expect(sent).not.toContain(word);
      // A page opened is not a standing; the browser coming back proves nothing.
      expect((await t.ask('mine', 'bob')).body).toEqual({ membership: null });
      expect((await t.ask('refresh', 'bob')).body).toEqual({ said: 'checkout_open' });
      expect(paidRows(t.sql).memberships).toEqual([]);

      // The being pays at the rail; the rail tells the node; the node asks the rail again and settles.
      const paid = standIn.pay(sessionId);
      expect((await t.hear('checkout.session.completed', { id: sessionId, subscription: paid.subscriptionId, customer: paid.customerId })).status).toBe(200);
      const mine = (await t.ask('mine', 'bob')).body.membership;
      expect(mine).toMatchObject({ id: 'c1__bob', communityId: 'c1', uid: 'bob', level: 2, status: 'active', amountCents: 750, currency: 'eur', renews: true });
      expect(mine.periodEndMs).toBe(standIn.subscriptions.get(paid.subscriptionId)!.items.data[0].current_period_end * 1000);
      expect(t.said.at(-1)).toMatch(/checkout\.session\.completed .*: checkout_written$/);

      // Who reads it: the member their own; the community's keepers and staff the community's; no one else anything.
      const kept = (await t.ask('of_community', 'alice')).body;
      expect(kept.memberships).toEqual([mine]);
      expect(kept.payments).toEqual([{ id: paid.invoiceId, membershipId: 'c1__bob', communityId: 'c1', uid: 'bob', level: 2, amountCents: 750, currency: 'eur', paidAtMs: kept.payments[0].paidAtMs }]);
      expect((await t.ask('of_community', 'staff')).body.memberships).toHaveLength(1);
      expect((await t.ask('of_community', 'bob')).status).toBe(403);
      expect((await t.ask('of_community', 'carol')).status).toBe(403);
      expect((await t.ask('of_community', undefined)).status).toBe(401);
      expect((await t.ask('mine', 'carol')).body).toEqual({ membership: null });
      expect((await t.ask('mine', 'alice')).body).toEqual({ membership: null });

      // One standing per being per community; the rail's own page for the rest.
      expect((await t.ask('start', 'bob', { level: 3 })).body).toEqual({ error: 'paid_membership_standing' });
      expect((await t.ask('start', 'bob', { level: 3 })).status).toBe(409);
      const managed = await t.ask('manage', 'bob', {}, ORIGIN);
      expect(managed.status).toBe(200);
      expect(standIn.portalSessions.at(-1)).toMatchObject({ customer: paid.customerId, return_url: `${ORIGIN}/b/${LID(31)}?membership=back` });
      expect((await t.ask('manage', 'carol')).body).toEqual({ error: 'paid_membership_none' });
    } finally { await t.close(); }
  });

  it('the rail\'s word is proven before it is read, and a word about another node\'s page writes nothing', async () => {
    const t = await serve();
    try {
      world(t.sql);
      const opened = await t.ask('start', 'bob', { level: 1 }, ORIGIN);
      const sessionId = sessionIdOf(opened.body.url);
      const paid = standIn.pay(sessionId);
      const completed = { id: sessionId, subscription: paid.subscriptionId, customer: paid.customerId };
      // Unsigned, wrongly signed, and signed over other bytes: refused, nothing read.
      expect((await t.hear('checkout.session.completed', completed, 'whsec_another0000000000')).status).toBe(400);
      const bare = await fetch(t.base + '/v1/stripe/webhook', { method: 'POST', body: standIn.event('checkout.session.completed', completed), headers: { 'content-type': 'application/json' } });
      expect(bare.status).toBe(400);
      const signer = railOf(STAND_IN_KEY)!;
      const signedOther = signer.webhooks.generateTestHeaderString({ payload: standIn.event('checkout.session.completed', { id: 'cs_other' }), secret: STAND_IN_HOOK_SECRET });
      const swapped = await fetch(t.base + '/v1/stripe/webhook', { method: 'POST', body: standIn.event('checkout.session.completed', completed), headers: { 'content-type': 'application/json', 'stripe-signature': signedOther } });
      expect(swapped.status).toBe(400);
      expect((await fetch(t.base + '/v1/stripe/webhook')).status).toBe(405);
      expect(paidRows(t.sql).memberships).toEqual([]);

      // Truly the rail's word, but about a page this node never opened — whatever it claims in its own fields.
      const foreign = standIn.pay(await pageOfAnotherHand('lsm_c1_1'));
      const claimed = await t.hear('checkout.session.completed', { id: foreign.sessionId, subscription: foreign.subscriptionId, customer: foreign.customerId, metadata: { uid: 'carol', communityId: 'c1', level: '3' }, client_reference_id: 'carol' });
      expect(claimed.status).toBe(200);
      expect(t.said.at(-1)).toMatch(/checkout_unknown$/);
      expect((await t.hear('invoice.paid', { id: foreign.invoiceId })).status).toBe(200);
      expect(t.said.at(-1)).toMatch(/invoice_unknown$/);
      expect(paidRows(t.sql).memberships).toEqual([]);
      expect(paidRows(t.sql).payments).toEqual([]);
      expect(JSON.stringify(paidRows(t.sql).rail)).not.toContain(foreign.subscriptionId);
      // Events that come before the checkout's are let pass; the checkout's then settles everything.
      expect((await t.hear('invoice.paid', { id: paid.invoiceId })).status).toBe(200);
      expect(t.said.at(-1)).toMatch(/invoice_unknown$/);
      expect((await t.hear('checkout.session.completed', completed)).status).toBe(200);
      expect(paidRows(t.sql).memberships).toHaveLength(1);
      expect(paidRows(t.sql).payments.map(p => p.id)).toEqual([paid.invoiceId]);
      // Heard twice: the same record.
      const once = paidRows(t.sql);
      await t.hear('checkout.session.completed', completed);
      const twice = paidRows(t.sql);
      expect(twice.payments).toEqual(once.payments);
      expect(twice.memberships.map(({ updated_at_ms: _u, read_at_ms: _r, ...rest }) => rest)).toEqual(once.memberships.map(({ updated_at_ms: _u, read_at_ms: _r, ...rest }) => rest));
    } finally { await t.close(); }
  });

  it('the member who comes back is settled even where the rail\'s word never arrived', async () => {
    const t = await serve({ hook: null });
    try {
      world(t.sql);
      const sessionId = sessionIdOf((await t.ask('start', 'bob', { level: 2 }, ORIGIN)).body.url);
      const paid = standIn.pay(sessionId);
      expect((await t.hear('checkout.session.completed', { id: sessionId, subscription: paid.subscriptionId, customer: paid.customerId })).status).toBe(503); // no secret: no word is taken
      expect((await t.ask('refresh', 'carol')).body).toEqual({ said: 'nothing_open' }); // another being's return settles nothing of bob's
      expect(paidRows(t.sql).memberships).toEqual([]);
      expect((await t.ask('refresh', 'bob')).body).toEqual({ said: 'checkout_written' });
      expect((await t.ask('mine', 'bob')).body.membership).toMatchObject({ level: 2, status: 'active', amountCents: 750 });
      expect(paidRows(t.sql).payments).toHaveLength(1);
      expect(paidRows(t.sql).rail.filter(r => r.kind === 'open')).toEqual([]);
    } finally { await t.close(); }
  });

  it('no one is sent to pay twice: an earlier page is closed, settled, or waited for before another opens', async () => {
    const t = await serve({ hook: null }); // the rail's word never arrives here: only the node's own asking
    try {
      world(t.sql);
      // Left open and chosen again: the earlier page is closed at the rail, so two cannot both be paid.
      const first = sessionIdOf((await t.ask('start', 'bob', { level: 2 }, ORIGIN)).body.url);
      const second = sessionIdOf((await t.ask('start', 'bob', { level: 1 }, ORIGIN)).body.url);
      expect(standIn.sessions.get(first)!.status).toBe('expired');
      expect(standIn.sessions.get(second)!.status).toBe('open');
      // Paid at the rail, and the being asks again: the node asks the rail about the page it opened,
      // settles it, and opens no second page.
      const paid = standIn.pay(second);
      const pages = standIn.sessions.size;
      const again = await t.ask('start', 'bob', { level: 3 }, ORIGIN);
      expect(again.status).toBe(409);
      expect(again.body).toEqual({ error: 'paid_membership_standing' });
      expect(standIn.sessions.size).toBe(pages);
      expect((await t.ask('mine', 'bob')).body.membership).toMatchObject({ level: 1, status: 'active', amountCents: 100 });
      expect(paidRows(t.sql).payments.map(p => p.id)).toEqual([paid.invoiceId]);
      expect(paidRows(t.sql).rail.filter(r => r.kind === 'open')).toEqual([]);

      // A payment the rail has not confirmed yet (alice anchors c1, so she is admitted): refused by
      // name, no second page, the page still noted, nothing standing.
      const page = sessionIdOf((await t.ask('start', 'alice', { level: 2 }, ORIGIN)).body.url);
      const slow = standIn.pay(page);
      standIn.subscriptions.get(slow.subscriptionId)!.status = 'incomplete';
      standIn.invoices.get(slow.invoiceId)!.status = 'open';
      for (let asked = 0; asked < 2; asked++) {
        const waiting = await t.ask('start', 'alice', { level: 2 }, ORIGIN);
        expect(waiting.status).toBe(409);
        expect(waiting.body).toEqual({ error: 'paid_membership_pending' });
      }
      expect(standIn.sessions.size).toBe(pages + 1);
      expect(paidRows(t.sql).rail.filter(r => r.kind === 'open').map(r => r.ref)).toEqual([page]);
      expect((await t.ask('mine', 'alice')).body).toEqual({ membership: null });
      expect((await t.ask('refresh', 'alice')).body).toEqual({ said: 'checkout_pending' });
      // The rail confirms: the same page settles at the next asking.
      standIn.subscriptions.get(slow.subscriptionId)!.status = 'active';
      standIn.invoices.get(slow.invoiceId)!.status = 'paid';
      expect((await t.ask('start', 'alice', { level: 2 }, ORIGIN)).body).toEqual({ error: 'paid_membership_standing' });
      expect((await t.ask('mine', 'alice')).body.membership).toMatchObject({ level: 2, status: 'active', amountCents: 750 });
      expect(paidRows(t.sql).payments.map(p => p.id).sort()).toEqual([paid.invoiceId, slow.invoiceId].sort());
      expect(paidRows(t.sql).rail.filter(r => r.kind === 'open')).toEqual([]);
    } finally { await t.close(); }
  });

  it('a year renews, a renewal is ended where the membership is no longer offered, and a refund marks the payment', async () => {
    const t = await serve();
    try {
      world(t.sql);
      const sessionId = sessionIdOf((await t.ask('start', 'bob', { level: 2 }, ORIGIN)).body.url);
      const paid = standIn.pay(sessionId);
      await t.hear('checkout.session.completed', { id: sessionId, subscription: paid.subscriptionId, customer: paid.customerId });
      const firstEnd = (await t.ask('mine', 'bob')).body.membership.periodEndMs;
      const upcoming = { parent: { type: 'subscription_details', subscription_details: { subscription: paid.subscriptionId } } };

      // Still offered, still admitted: the renewal is let be.
      await t.hear('invoice.upcoming', upcoming);
      expect(t.said.at(-1)).toMatch(/upcoming_renews$/);
      expect(standIn.subscriptions.get(paid.subscriptionId)!.cancel_at_period_end).toBe(false);
      const second = standIn.renew(paid.subscriptionId);
      await t.hear('invoice.paid', { id: second.invoiceId });
      const renewed = (await t.ask('mine', 'bob')).body.membership;
      expect(renewed.periodEndMs).toBeGreaterThan(firstEnd);
      expect(renewed.sinceMs).toBeLessThanOrEqual(renewed.updatedAtMs);
      expect((await t.ask('of_community', 'alice')).body.payments.map((p: Json) => p.id)).toEqual([paid.invoiceId, second.invoiceId]);

      // A refund at the rail marks the payment's record; the membership is the rail's subscription, untouched.
      // What was refunded is the rail's own reading of the charge, never the event's figure.
      standIn.charges.get(second.chargeId)!.amount_refunded = 750;
      await t.hear('charge.refunded', { id: second.chargeId, payment_intent: second.paymentIntentId, amount_refunded: 1 });
      await t.hear('charge.dispute.created', { id: 'du_1', charge: paid.chargeId, payment_intent: null });
      const ledger = (await t.ask('of_community', 'alice')).body.payments as Json[];
      expect(ledger[1].refundedCents).toBe(750);
      expect(typeof ledger[0].disputedAtMs).toBe('number');
      expect(ledger[0].refundedCents).toBeUndefined();
      expect((await t.ask('mine', 'bob')).body.membership.status).toBe('active');

      // The community lets the being go: the next year is not charged; the paid one is kept.
      t.sql(`DELETE FROM links WHERE from_id='bob' AND rel='member' AND to_id='c1'`);
      await t.hear('invoice.upcoming', upcoming);
      expect(t.said.at(-1)).toMatch(/upcoming_ended$/);
      expect(standIn.subscriptions.get(paid.subscriptionId)!.cancel_at_period_end).toBe(true);
      expect((await t.ask('mine', 'bob')).body.membership).toMatchObject({ status: 'active', renews: false });
      // The year ends at the rail: the standing ends, and a level may be taken again by one admitted again.
      standIn.subscriptions.get(paid.subscriptionId)!.status = 'canceled';
      await t.hear('customer.subscription.deleted', { id: paid.subscriptionId });
      expect((await t.ask('mine', 'bob')).body.membership).toMatchObject({ status: 'ended', renews: false, sinceMs: renewed.sinceMs });
      expect((await t.ask('start', 'bob', { level: 1 })).body).toEqual({ error: 'paid_membership_door' });
      t.sql(`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('bob','member','c1','${LID(62)}')`);
      const again = await t.ask('start', 'bob', { level: 1 }, ORIGIN);
      expect(again.status).toBe(200);
      expect(standIn.sessions.get(sessionIdOf(again.body.url))!.customer).toBe(paid.customerId); // the rail's customer is the same being's
    } finally { await t.close(); }
  });

  it('a being who leaves is not charged again; no one else can end what they pay for', async () => {
    const t = await serve();
    try {
      world(t.sql);
      const sessionId = sessionIdOf((await t.ask('start', 'bob', { level: 2 }, ORIGIN)).body.url);
      const paid = standIn.pay(sessionId);
      await t.hear('checkout.session.completed', { id: sessionId, subscription: paid.subscriptionId, customer: paid.customerId });
      // A stranger's "delete" of bob is refused BEFORE the rail is touched; so is a departure naming a missing heir.
      expect((await t.post('/v1/account/command', { action: 'delete_as_staff', uid: 'bob' }, 'carol')).status).toBe(403);
      expect((await t.post('/v1/account/command', { action: 'delete_mine', heirUid: 'nobody' }, 'bob')).status).toBe(404);
      expect(standIn.subscriptions.get(paid.subscriptionId)!.status).toBe('active');
      expect(paidRows(t.sql).memberships).toHaveLength(1);

      expect((await t.post('/v1/account/command', { action: 'delete_mine' }, 'bob')).body).toMatchObject({ deleted: true });
      expect(standIn.subscriptions.get(paid.subscriptionId)!.status).toBe('canceled');
      const rows = paidRows(t.sql);
      expect(rows.memberships).toEqual([]);
      expect(rows.rail).toEqual([]);
      expect(rows.payments).toMatchObject([{ id: paid.invoiceId, uid: '', membership_id: '', community_id: 'c1', amount_cents: 750 }]); // the ledger stays, unnamed
    } finally { await t.close(); }
  });

  it('one who paid and left before the rail was heard is not charged again either; a page left open is closed', async () => {
    const t = await serve({ hook: null }); // the rail's word never reaches this node
    try {
      world(t.sql);
      // Bob pays; nothing is heard, he never comes back: no subscription is bound here, only the page is noted.
      const paidPage = sessionIdOf((await t.ask('start', 'bob', { level: 2 }, ORIGIN)).body.url);
      const unheard = standIn.pay(paidPage);
      expect(paidRows(t.sql).rail.filter((r: Json) => r.kind === 'subscription')).toEqual([]);
      expect((await t.post('/v1/account/command', { action: 'delete_mine' }, 'bob')).body).toMatchObject({ deleted: true });
      expect(standIn.subscriptions.get(unheard.subscriptionId)!.status).toBe('canceled');
      expect(paidRows(t.sql).rail).toEqual([]);
      // Carol, admitted, opens a page and leaves it open (it could be paid for an hour yet): it is closed at the rail.
      t.sql(`INSERT INTO links(from_id,rel,to_id,lid) VALUES ('carol','member','c1','${LID(64)}')`);
      const openPage = sessionIdOf((await t.ask('start', 'carol', { level: 1 }, ORIGIN)).body.url);
      expect(standIn.sessions.get(openPage)!.status).toBe('open');
      expect((await t.post('/v1/account/command', { action: 'delete_mine' }, 'carol')).body).toMatchObject({ deleted: true });
      expect(standIn.sessions.get(openPage)!.status).toBe('expired');
    } finally { await t.close(); }
  });

  it('a node with no rail still answers its readings, refuses by name, and will not forget what it cannot end', async () => {
    const t = await serve({ rail: false });
    try {
      world(t.sql);
      expect((await t.ask('start', 'bob', { level: 2 })).body).toEqual({ error: 'paid_membership_rail' });
      expect((await t.ask('start', 'bob', { level: 2 })).status).toBe(409);
      expect((await t.ask('manage', 'bob')).body).toEqual({ error: 'paid_membership_rail' });
      expect((await t.ask('refresh', 'bob')).body).toEqual({ said: 'no_rail' });
      expect((await t.ask('mine', 'bob')).body).toEqual({ membership: null });
      expect((await t.ask('of_community', 'alice')).body).toEqual({ memberships: [], payments: [] });
      expect((await t.hear('invoice.paid', { id: 'in_x' })).status).toBe(503);
      // A subscription bound in an earlier season, and no rail now: the departure is refused, the being stays.
      t.sql(`INSERT INTO seed.paid_rail(id,kind,uid,community_id,level,amount_cents,ref) VALUES ('subscription__sub_old','subscription','bob','c1',2,750,'cus_old')`);
      expect((await t.post('/v1/account/command', { action: 'delete_mine' }, 'bob')).body).toEqual({ error: 'paid_membership_leaving' });
      expect(t.sql(`SELECT count(*) FROM users WHERE id='bob'`)).toBe('1');
      // One with nothing to end leaves freely.
      expect((await t.post('/v1/account/command', { action: 'delete_mine' }, 'carol')).body).toMatchObject({ deleted: true });
    } finally { await t.close(); }
  });

  it('a charter that names no receiver takes no payment', async () => {
    const t = await serve({ receiver: '' });
    try {
      world(t.sql);
      expect((await t.ask('start', 'bob', { level: 2 })).body).toEqual({ error: 'paid_membership_rail' });
    } finally { await t.close(); }
  });

  it('the soil itself: no row is reachable but through the node\'s hands, and the table holds the law\'s shapes', async () => {
    const t = await serve();
    try {
      world(t.sql);
      const sessionId = sessionIdOf((await t.ask('start', 'bob', { level: 2 }, 'https://evil.example')).body.url);
      expect(standIn.sessions.get(sessionId)!.success_url.startsWith(ORIGIN + '/b/')).toBe(true); // a foreign door is never returned to
      const paid = standIn.pay(sessionId);
      await t.hear('checkout.session.completed', { id: sessionId, subscription: paid.subscriptionId, customer: paid.customerId });
      // The runtime role holds no right on the three tables: only the functions reach them.
      for (const table of ['paid_memberships', 'paid_payments', 'paid_rail'])
        expect(() => t.asRuntime('bob', `SELECT count(*) FROM seed.${table}`)).toThrow(/permission denied/);
      for (const write of [`INSERT INTO seed.paid_memberships(id,community_id,uid,level,status,amount_cents,currency,period_end_ms,renews,since_ms,updated_at_ms,subscription_id,read_at_ms) VALUES ('c1__carol','c1','carol',3,'active',0,'eur',0,true,0,0,'s',0)`,
        `UPDATE seed.paid_memberships SET level=3`, `DELETE FROM seed.paid_payments`])
        expect(() => t.asRuntime('carol', write)).toThrow(/permission denied/);
      // A being's readings answer the session alone.
      expect(t.asRuntime('carol', `SELECT seed.paid_mine('c1') IS NULL`).split('\n').pop()).toBe('t');
      expect(JSON.parse(t.asRuntime('bob', `SELECT seed.paid_mine('c1')::text`).split('\n').pop()!)).toMatchObject({ uid: 'bob', level: 2 });
      expect(() => t.asRuntime('bob', `SELECT seed.paid_of_community('c1')`)).toThrow(/Forbidden/);
      expect(() => t.asRuntime('', `SELECT seed.paid_of_community('c1')`)).toThrow(/Authentication required/);
      expect(() => t.asRuntime('carol', `SELECT seed.paid_departure('bob',null)`)).toThrow(/Staff only/);
      // The table refuses what the law never writes.
      const bad = (set: string) => () => t.sql(`UPDATE seed.paid_memberships SET ${set} WHERE id='c1__bob'`);
      expect(bad(`level=4`)).toThrow(/check constraint/);
      expect(bad(`status='gold'`)).toThrow(/check constraint/);
      expect(bad(`uid='carol'`)).toThrow(/check constraint/); // the id IS the community and the being
      expect(bad(`amount_cents=-1`)).toThrow(/check constraint/);
    } finally { await t.close(); }
  });
});

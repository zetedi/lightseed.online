import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createHmac } from 'node:crypto';
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { uuidv7 } from '../../src/utils/id';
import { nodeOrigin } from '../../src/config/charter';
import { PROJECT_A, adminDbA, bringToLife, releasePersonas, wipeProject, type Persona } from './world';
import { startRailStandIn, STAND_IN_HOOK_SECRET, STAND_IN_KEY, type RailStandIn } from '../railStandIn';

// THE PAID MEMBERSHIP ON THE ORIGIN (ring 2026-12-13): the REAL callables, the REAL webhook and
// the REAL rules of the Firebase emulators, with the official SDK inside the functions pointed at
// the stand-in rail on this machine (tests/railStandIn.ts). The same sentences the independent
// node is asked in tests/seed/paid-membership.postgres-test.ts: the amount is the plan's, a
// standing is the rail's word and never the browser's, only the member, the community's keepers
// and staff read it, and a being who leaves is not charged again.
//
// It runs under `npm run test:living:origin`, which hands the emulator the stand-in's port and
// its two not-secrets (the functions read them once, at their start). It proves the origin's
// hands; that the stand-in's shapes are the rail's is proven only by a walk in a real sandbox.
//
// This is its own short journey beside the Grove (tests/living/path.ts names that one): it
// shares the emulators, wipes the ground before it starts, and the Grove wipes it again.

type Json = Record<string, any>;
const PORT = Number(process.env.PAID_RAIL_STAND_IN_PORT || 0);
const FUNCTIONS = `http://127.0.0.1:5001/${PROJECT_A}/us-central1`;
const HOUSE = 'house';
const HOUSE_LID = uuidv7();

let standIn: RailStandIn;
let ana: Persona;    // staff, and the community's anchor
let bakr: Persona;   // the community's member
let chen: Persona;   // stands outside

// What a callable refuses with: the code, and the key the shell speaks.
const refusalOf = async (call: Promise<unknown>): Promise<{ code: string; message: string }> => {
  try { await call; } catch (e) { const err = e as { code?: string; message?: string }; return { code: String(err.code), message: String(err.message) }; }
  throw new Error('the call was not refused');
};
const ask = <T = Json>(p: Persona, name: string, data: Json) => httpsCallable<Json, T>(p.fns, name)(data).then(r => r.data);
const start = (p: Persona, level: unknown, communityId = HOUSE) => ask<{ url: string }>(p, 'startPaidMembership', { communityId, level });
// The same callable with the door the being stood at named (the web SDK under Node sends none).
const startFrom = async (p: Persona, level: number, origin: string): Promise<string> => {
  const r = await fetch(`${FUNCTIONS}/startPaidMembership`, {
    method: 'POST', body: JSON.stringify({ data: { communityId: HOUSE, level } }),
    headers: { 'content-type': 'application/json', origin, authorization: `Bearer ${await p.auth.currentUser!.getIdToken()}` },
  });
  return ((await r.json()) as Json).result.url;
};
const sessionIdOf = (url: string) => url.split('/').pop()!;
// A payment page ANOTHER hand opened on the same account at the rail: this node never noted it.
const pageOfAnotherHand = async (): Promise<string> => {
  const r = await fetch(`http://127.0.0.1:${standIn.port}/v1/checkout/sessions`, {
    method: 'POST', headers: { authorization: `Bearer ${STAND_IN_KEY}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      mode: 'subscription', success_url: 'https://elsewhere.example/paid', cancel_url: 'https://elsewhere.example/left',
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'eur', 'line_items[0][price_data][unit_amount]': '900',
      'line_items[0][price_data][recurring][interval]': 'year', 'line_items[0][price_data][product]': `lsm_${HOUSE}_2`,
    }),
  });
  return ((await r.json()) as Json).id;
};

// The rail's signature as it documents it: HMAC-SHA256 over "<time>.<raw body>" with the endpoint's secret.
const signed = (payload: string, secret = STAND_IN_HOOK_SECRET) => {
  const at = Math.floor(Date.now() / 1000);
  return `t=${at},v1=${createHmac('sha256', secret).update(`${at}.${payload}`).digest('hex')}`;
};
const tell = (payload: string, signature?: string) => fetch(`${FUNCTIONS}/stripeWebhook`, {
  method: 'POST', body: payload, headers: { 'content-type': 'application/json', ...(signature === undefined ? {} : { 'stripe-signature': signature }) },
});
const hear = async (type: string, object: Json) => { const payload = standIn.event(type, object); return (await tell(payload, signed(payload))).status; };

const standingOf = async (reader: Persona, uid: string) => { const snap = await getDoc(doc(reader.db, 'memberships', `${HOUSE}__${uid}`)); return snap.exists() ? snap.data() as Json : null; };
const ledger = async () => (await adminDbA().collection('membershipPayments').get()).docs.map(d => ({ id: d.id, ...d.data() } as Json)).sort((a, b) => a.paidAtMs - b.paidAtMs || a.id.localeCompare(b.id));
const railNotes = async () => (await adminDbA().collection('membershipRail').get()).docs.map(d => ({ id: d.id, ...d.data() } as Json));
const refusedByRules = async (read: Promise<unknown>) => { await expect(read).rejects.toMatchObject({ code: 'permission-denied' }); };

beforeAll(async () => {
  if (!PORT) throw new Error('The stand-in rail has no port: walk this through `npm run test:living:origin`, which hands it to the emulator.');
  await wipeProject(PROJECT_A);
  standIn = await startRailStandIn(PORT);
  [ana, bakr, chen] = await Promise.all([bringToLife('Ana', uuidv7()), bringToLife('Bakr', uuidv7()), bringToLife('Chen', uuidv7())]);
  const admin = adminDbA();
  await admin.doc(`admins/${ana.uid}`).set({ grantedAt: new Date() });
  for (const p of [ana, bakr, chen]) {
    await admin.doc(`users/${p.uid}`).set({ lid: p.lid, email: `${p.name.toLowerCase()}@grove.demo`, displayName: p.name });
    await admin.doc(`persons/${p.uid}`).set({ uid: p.uid, lid: p.lid, displayName: p.name });
  }
  // The community and the door already walked (the Grove proves those hands): Ana anchors it, Bakr is its member.
  await admin.doc(`communities/${HOUSE}`).set({ lid: HOUSE_LID, anchorUid: ana.uid, name: 'The House', domain: 'house.example', loveCount: 0 });
  await admin.doc(`links/${bakr.uid}__member__${HOUSE}`).set({ lid: uuidv7(), type: 'link', rel: 'member', from: bakr.uid, to: HOUSE, createdAt: new Date() });
});

afterAll(async () => { await releasePersonas(); await standIn?.close(); });

describe('the paid membership on the origin: the real hands, the stand-in rail', () => {
  const taken = { sessionId: '', subscriptionId: '', customerId: '', invoiceId: '', chargeId: '', paymentIntentId: '' };

  it('nothing is offered until the node and the community both said so, each by its own keepers', async () => {
    expect(await refusalOf(start(bakr, 1))).toEqual({ code: 'functions/failed-precondition', message: 'paid_membership_off' });
    await refusedByRules(setDoc(doc(bakr.db, 'config', 'membership'), { enabled: true }));
    await setDoc(doc(ana.db, 'config', 'membership'), { enabled: true });            // staff: the node's plan
    expect((await getDoc(doc(chen.db, 'config', 'membership'))).data()).toEqual({ enabled: true });
    expect((await refusalOf(start(bakr, 1))).message).toBe('paid_membership_off');     // the community has not said so
    await refusedByRules(updateDoc(doc(bakr.db, 'communities', HOUSE), { membership: { enabled: true } }));
    await updateDoc(doc(ana.db, 'communities', HOUSE), { membership: { enabled: true, levels: { 2: { amountCents: 750 } } } }); // its keeper: its own plan
  });

  it('a level is taken by one the community admitted, at the amount the plan holds, and stands only on the rail\'s word', async () => {
    // Who may ask, and for what.
    expect(await refusalOf(start(chen, 2))).toEqual({ code: 'functions/permission-denied', message: 'paid_membership_door' });
    expect(await refusalOf(start(bakr, 9))).toEqual({ code: 'functions/invalid-argument', message: 'paid_membership_level' });
    expect((await refusalOf(start(bakr, 2, 'house/../x'))).code).toBe('functions/invalid-argument');
    expect((await refusalOf(start(bakr, 2, `${HOUSE}__${bakr.uid}`))).code).toBe('functions/invalid-argument');
    expect((await refusalOf(start(bakr, 2, 'nowhere'))).message).toBe('paid_membership_off');
    expect(await refusalOf(ask(bakr, 'managePaidMembership', { communityId: HOUSE }))).toEqual({ code: 'functions/not-found', message: 'paid_membership_none' });
    const unsigned = await fetch(`${FUNCTIONS}/startPaidMembership`, { method: 'POST', body: JSON.stringify({ data: { communityId: HOUSE, level: 2 } }), headers: { 'content-type': 'application/json' } });
    expect(unsigned.status).toBe(401);
    expect(await standingOf(bakr, bakr.uid)).toBeNull();

    const before = standIn.requests.length;
    const { url } = await start(bakr, 2);
    taken.sessionId = sessionIdOf(url);
    const page = standIn.sessions.get(taken.sessionId)!;
    // The amount is the community's own (750), the year is the law's, the way back the node's own door.
    expect(page.params.line_items).toEqual([{ quantity: '1', price_data: { currency: 'eur', unit_amount: '750', recurring: { interval: 'year' }, product: `lsm_${HOUSE}_2` } }]);
    expect(page.params.mode).toBe('subscription');
    expect(page.success_url).toBe(`${nodeOrigin}/b/${HOUSE_LID}?membership=paid`);
    expect(page.cancel_url).toBe(`${nodeOrigin}/b/${HOUSE_LID}?membership=left`);
    expect(standIn.products.get(`lsm_${HOUSE}_2`)).toMatchObject({ name: 'The House: membership, level 2' });
    // Nothing about the being left the node: no id, no name, no address of theirs in anything sent.
    const sent = JSON.stringify(standIn.requests.slice(before));
    for (const word of [bakr.uid, bakr.lid, 'Bakr', 'bakr@grove.demo']) expect(sent).not.toContain(word);
    // A page opened is not a standing; the browser coming back proves nothing.
    expect(await ask(bakr, 'refreshPaidMembership', { communityId: HOUSE })).toEqual({ said: 'checkout_open' });
    expect(await standingOf(bakr, bakr.uid)).toBeNull();

    // The being pays at the rail; the rail tells the node; the node asks the rail again and settles.
    Object.assign(taken, standIn.pay(taken.sessionId));
    expect(await hear('checkout.session.completed', { id: taken.sessionId, subscription: taken.subscriptionId, customer: taken.customerId })).toBe(200);
    const mine = await standingOf(bakr, bakr.uid);
    expect(mine).toMatchObject({ communityId: HOUSE, uid: bakr.uid, level: 2, status: 'active', amountCents: 750, currency: 'eur', renews: true });
    expect(mine!.periodEndMs).toBe(standIn.subscriptions.get(taken.subscriptionId)!.items.data[0].current_period_end * 1000);

    // Who reads it, through the rules: the member their own; the community's keeper and staff the community's; no one else.
    expect(await standingOf(ana, bakr.uid)).toMatchObject({ level: 2 });
    await refusedByRules(getDoc(doc(chen.db, 'memberships', `${HOUSE}__${bakr.uid}`)));
    expect((await getDocs(query(collection(ana.db, 'memberships'), where('communityId', '==', HOUSE)))).docs.map(d => d.id)).toEqual([`${HOUSE}__${bakr.uid}`]);
    expect((await getDocs(query(collection(bakr.db, 'memberships'), where('uid', '==', bakr.uid)))).size).toBe(1);
    await refusedByRules(getDocs(query(collection(chen.db, 'memberships'), where('communityId', '==', HOUSE))));
    expect((await getDocs(query(collection(ana.db, 'membershipPayments'), where('communityId', '==', HOUSE)))).docs.map(d => ({ id: d.id, ...d.data() })))
      .toEqual([{ id: taken.invoiceId, membershipId: `${HOUSE}__${bakr.uid}`, communityId: HOUSE, uid: bakr.uid, level: 2, amountCents: 750, currency: 'eur', paidAtMs: expect.any(Number) }]);
    await refusedByRules(getDoc(doc(bakr.db, 'membershipRail', `standing__${HOUSE}__${bakr.uid}`)));
    await refusedByRules(updateDoc(doc(bakr.db, 'memberships', `${HOUSE}__${bakr.uid}`), { level: 3 }));

    // One standing per being per community; the rail's own page for the rest.
    expect(await refusalOf(start(bakr, 3))).toEqual({ code: 'functions/already-exists', message: 'paid_membership_standing' });
    await ask(bakr, 'managePaidMembership', { communityId: HOUSE });
    expect(standIn.portalSessions.at(-1)).toMatchObject({ customer: taken.customerId, return_url: `${nodeOrigin}/b/${HOUSE_LID}?membership=back` });
    expect((await refusalOf(ask(chen, 'managePaidMembership', { communityId: HOUSE }))).message).toBe('paid_membership_none');
  });

  it('the rail\'s word is proven before it is read, and a word about a page this node never opened writes nothing', async () => {
    const before = { ledger: await ledger(), standing: await standingOf(ana, bakr.uid) };
    const completed = { id: taken.sessionId, subscription: taken.subscriptionId, customer: taken.customerId };
    const payload = standIn.event('checkout.session.completed', completed);
    expect((await tell(payload)).status).toBe(400);                                              // unsigned
    expect((await tell(payload, signed(payload, 'whsec_another0000000000'))).status).toBe(400);  // another's secret
    expect((await tell(payload, signed(standIn.event('checkout.session.completed', { id: 'cs_other' })))).status).toBe(400); // signed over other bytes
    expect((await fetch(`${FUNCTIONS}/stripeWebhook`)).status).toBe(405);

    // Truly the rail's word, but about a page this node never opened — whatever it claims in its own fields.
    const foreign = standIn.pay(await pageOfAnotherHand());
    expect(await hear('checkout.session.completed', {
      id: foreign.sessionId, subscription: foreign.subscriptionId, customer: foreign.customerId,
      metadata: { uid: chen.uid, communityId: HOUSE, level: '3' }, client_reference_id: chen.uid,
    })).toBe(200);
    expect(await hear('invoice.paid', { id: foreign.invoiceId })).toBe(200);
    expect(await standingOf(ana, chen.uid)).toBeNull();
    expect(JSON.stringify(await railNotes())).not.toContain(foreign.subscriptionId);
    expect((await ledger()).map(p => p.id)).not.toContain(foreign.invoiceId);
    // Heard twice: the same record.
    expect(await hear('checkout.session.completed', completed)).toBe(200);
    expect(await ledger()).toEqual(before.ledger);
    const { updatedAtMs: _a, ...once } = before.standing!;
    const { updatedAtMs: _b, ...twice } = (await standingOf(ana, bakr.uid))!;
    expect(twice).toEqual(once);
  });

  it('one who comes back is settled even where the rail\'s word never arrived; a page left open is closed before another opens', async () => {
    // Ana anchors the House, so she is admitted. A door that is not this node's is never returned to.
    const left = sessionIdOf(await startFrom(ana, 1, 'https://evil.example'));
    expect(standIn.sessions.get(left)!.success_url).toBe(`${nodeOrigin}/b/${HOUSE_LID}?membership=paid`);
    // She leaves that page and chooses again: the earlier page is closed at the rail, so two cannot both be paid.
    const url = await startFrom(ana, 3, 'http://localhost:5173');
    expect(standIn.sessions.get(left)!.status).toBe('expired');
    const sessionId = sessionIdOf(url);
    const page = standIn.sessions.get(sessionId)!;
    expect(page.params.line_items[0].price_data.unit_amount).toBe('300');                       // the node's default for level 3
    expect(page.success_url).toBe(`http://localhost:5173/b/${HOUSE_LID}?membership=paid`);      // the emulator's own door, admitted under the emulator alone
    const paid = standIn.pay(sessionId);
    expect(await ask(chen, 'refreshPaidMembership', { communityId: HOUSE })).toEqual({ said: 'nothing_open' }); // another being's return settles nothing of hers
    expect(await standingOf(ana, ana.uid)).toBeNull();
    expect(await ask(ana, 'refreshPaidMembership', { communityId: HOUSE })).toEqual({ said: 'checkout_written' });
    expect(await standingOf(ana, ana.uid)).toMatchObject({ level: 3, status: 'active', amountCents: 300, renews: true });
    expect((await ledger()).map(p => p.id)).toContain(paid.invoiceId);
    expect((await railNotes()).find(n => n.id === `standing__${HOUSE}__${ana.uid}`)).toMatchObject({ subscriptionId: paid.subscriptionId, openSessionId: null });
  });

  it('a year renews, a renewal is ended where the being is no longer admitted, and a refund marks the payment', async () => {
    const firstEnd = (await standingOf(bakr, bakr.uid))!.periodEndMs;
    const upcoming = { parent: { type: 'subscription_details', subscription_details: { subscription: taken.subscriptionId } } };
    // Still offered, still admitted: the renewal is let be.
    expect(await hear('invoice.upcoming', upcoming)).toBe(200);
    expect(standIn.subscriptions.get(taken.subscriptionId)!.cancel_at_period_end).toBe(false);
    const second = standIn.renew(taken.subscriptionId);
    expect(await hear('invoice.paid', { id: second.invoiceId })).toBe(200);
    const renewed = (await standingOf(bakr, bakr.uid))!;
    expect(renewed.periodEndMs).toBeGreaterThan(firstEnd);
    const mine = async () => (await ledger()).filter(p => p.uid === bakr.uid);
    expect((await mine()).map(p => p.id)).toEqual([taken.invoiceId, second.invoiceId]);

    // A refund and a dispute at the rail mark the payment's record; the standing is the rail's subscription, untouched.
    // What was refunded is the rail's own reading of the charge, never the event's figure.
    standIn.charges.get(second.chargeId)!.amount_refunded = 750;
    expect(await hear('charge.refunded', { id: second.chargeId, payment_intent: second.paymentIntentId, amount_refunded: 1 })).toBe(200);
    expect(await hear('charge.dispute.created', { id: 'du_1', charge: taken.chargeId, payment_intent: null })).toBe(200);
    const marked = await mine();
    expect(marked[1].refundedCents).toBe(750);
    expect(typeof marked[0].disputedAtMs).toBe('number');
    expect(marked[0].refundedCents).toBeUndefined();
    expect((await standingOf(bakr, bakr.uid))!.status).toBe('active');
    // The invoice heard again does not wash the mark off.
    expect(await hear('invoice.paid', { id: second.invoiceId })).toBe(200);
    expect((await mine())[1].refundedCents).toBe(750);

    // The community lets the being go: the next year is not charged; the paid one is kept.
    await adminDbA().doc(`links/${bakr.uid}__member__${HOUSE}`).delete();
    expect(await hear('invoice.upcoming', upcoming)).toBe(200);
    expect(standIn.subscriptions.get(taken.subscriptionId)!.cancel_at_period_end).toBe(true);
    expect(await standingOf(bakr, bakr.uid)).toMatchObject({ status: 'active', renews: false });
    // The year ends at the rail: the standing ends, and a level is taken again only by one admitted again.
    standIn.subscriptions.get(taken.subscriptionId)!.status = 'canceled';
    expect(await hear('customer.subscription.deleted', { id: taken.subscriptionId })).toBe(200);
    expect(await standingOf(bakr, bakr.uid)).toMatchObject({ status: 'ended', renews: false, sinceMs: renewed.sinceMs });
    expect((await refusalOf(start(bakr, 1))).message).toBe('paid_membership_door');
    await adminDbA().doc(`links/${bakr.uid}__member__${HOUSE}`).set({ lid: uuidv7(), type: 'link', rel: 'member', from: bakr.uid, to: HOUSE, createdAt: new Date() });
    const again = sessionIdOf((await start(bakr, 1)).url);
    expect(standIn.sessions.get(again)!.customer).toBe(taken.customerId); // the rail's customer is the same being's
    expect(standIn.sessions.get(again)!.params.line_items[0].price_data.unit_amount).toBe('100');
    Object.assign(taken, standIn.pay(again));
    // NO ONE IS SENT TO PAY TWICE: paid at the rail, its word not heard yet, and the being asks again.
    // The node asks the rail about the page it opened, settles it, and opens no second page.
    const pages = standIn.sessions.size;
    // While the rail has not confirmed the payment: refused by name, the page still noted, the old standing as it was.
    standIn.subscriptions.get(taken.subscriptionId)!.status = 'incomplete';
    standIn.invoices.get(taken.invoiceId)!.status = 'open';
    expect(await refusalOf(start(bakr, 2))).toEqual({ code: 'functions/unavailable', message: 'paid_membership_pending' });
    expect(await refusalOf(start(bakr, 2))).toEqual({ code: 'functions/unavailable', message: 'paid_membership_pending' });
    expect(await ask(bakr, 'refreshPaidMembership', { communityId: HOUSE })).toEqual({ said: 'checkout_pending' });
    expect(await standingOf(bakr, bakr.uid)).toMatchObject({ level: 2, status: 'ended' });
    expect((await railNotes()).find(n => n.id === `standing__${HOUSE}__${bakr.uid}`)).toMatchObject({ openSessionId: again });
    // The rail confirms: the same page settles at the next asking.
    standIn.subscriptions.get(taken.subscriptionId)!.status = 'active';
    standIn.invoices.get(taken.invoiceId)!.status = 'paid';
    expect(await refusalOf(start(bakr, 2))).toEqual({ code: 'functions/already-exists', message: 'paid_membership_standing' });
    expect(standIn.sessions.size).toBe(pages);
    expect(await standingOf(bakr, bakr.uid)).toMatchObject({ level: 1, status: 'active', amountCents: 100 });
    expect(await hear('checkout.session.completed', { id: again, subscription: taken.subscriptionId, customer: taken.customerId })).toBe(200);
    expect(await standingOf(bakr, bakr.uid)).toMatchObject({ level: 1, status: 'active', amountCents: 100, renews: true });
  });

  it('a being who leaves is not charged again; the ledger stays, with no one named on it', async () => {
    const before = (await ledger()).filter(p => p.uid === bakr.uid).map(p => p.id);
    expect(before.length).toBe(3);
    expect(standIn.subscriptions.get(taken.subscriptionId)!.status).toBe('active');
    expect(await ask(bakr, 'deleteMyAccount', {})).toMatchObject({ deleted: true });
    expect(standIn.subscriptions.get(taken.subscriptionId)!.status).toBe('canceled');
    expect((await adminDbA().doc(`memberships/${HOUSE}__${bakr.uid}`).get()).exists).toBe(false);
    expect((await railNotes()).filter(n => n.uid === bakr.uid || JSON.stringify(n).includes(bakr.uid))).toEqual([]);
    const after = await ledger();
    expect(after.filter(p => before.includes(p.id))).toMatchObject(before.map(id => ({ id, uid: '', membershipId: '', communityId: HOUSE })));
    expect(JSON.stringify(after)).not.toContain(bakr.uid);
    // Another's standing is untouched by it.
    expect(await standingOf(ana, ana.uid)).toMatchObject({ level: 3, status: 'active' });
  });

  it('one who paid and left before the rail was heard is not charged again either; a page left open is closed', async () => {
    // Chen is admitted, opens a page, pays it; the rail's word never reaches the node and Chen never
    // comes back. No subscription is bound to anyone here, only the page is noted as open.
    await adminDbA().doc(`links/${chen.uid}__member__${HOUSE}`).set({ lid: uuidv7(), type: 'link', rel: 'member', from: chen.uid, to: HOUSE, createdAt: new Date() });
    const page = sessionIdOf((await start(chen, 1)).url);
    const unheard = standIn.pay(page);
    expect(await standingOf(chen, chen.uid)).toBeNull();
    expect((await railNotes()).filter(n => n.kind === 'subscription' && n.uid === chen.uid)).toEqual([]);
    expect(await ask(chen, 'deleteMyAccount', {})).toMatchObject({ deleted: true });
    expect(standIn.subscriptions.get(unheard.subscriptionId)!.status).toBe('canceled');
    expect((await railNotes()).filter(n => JSON.stringify(n).includes(chen.uid))).toEqual([]);
    // The rail's late word about that page finds no one, and writes nothing.
    expect(await hear('checkout.session.completed', { id: page, subscription: unheard.subscriptionId, customer: unheard.customerId })).toBe(200);
    expect((await adminDbA().doc(`memberships/${HOUSE}__${chen.uid}`).get()).exists).toBe(false);
  });
});

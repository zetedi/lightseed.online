import { describe, it, expect } from 'vitest';
import {
  PAID_DEFAULT_CENTS, PAID_DEFAULT_OFFER_KEYS, PAID_INTEGRATION, PAID_LEVELS, PAID_MAX_CENTS, PAID_MIN_CENTS, RAIL_EVENTS,
  invoiceSubscriptionId, isPaidLevel, managePaidMembership, nodePaidPlanOf, paidCentsOf, paidCheckoutParams, paidEurosOf, paidMembershipId,
  paidOffersOf, paidOwnPlanOf, paidPaymentOf, paidPlanDraft, paidPlanOf, paidReceiverOf, paidReturnOrigin, paidSettle, paidStands, paidStartRefusal, paidYearRanOut,
  paidStateOf, paidStatusOf, isRailKey, isRailHookSecret, paidReturnOf, paidReturnQuery, railProductId, railProductName, railStepOf, startPaidMembership, syncPaidSubscription, takeRailEvent,
  treesOfferedToGuard, refreshPaidMembership, endPaidMembershipsOf,
  type PaidFacts, type PaidMembership, type PaidPayment, type RailClient, type RailInvoice, type RailMapping, type RailStanding,
  type RailStore, type RailSubscription,
} from '../src/domain/paidMembership';
import { DOMAIN_KEYS } from '../src/domain/words';
import { readFileSync } from 'node:fs';
import { beingPath, lidFromPath } from '../src/domain/beingLink';
import en from '../src/utils/dictionaries/en';
import ar from '../src/utils/dictionaries/ar';
import zh from '../src/utils/dictionaries/zh';
import { charterProblem, isCharterMoney, type Charter } from '../src/domain/charter';
import { independentCharterProblem } from '../src/domain/independentCharter';
import nodeCharter from '../node.json';
import { seedPaidCommand } from '../src/domain/seedOrgans.mjs';
import { seedRequest } from '../src/domain/seedRequest.mjs';

const ON = { enabled: true };
const HOSTS = ['lightseed.example', 'house.example'];
const FALLBACK = 'https://lightseed.example';

// ── A soil in memory, and a rail that answers from what the test laid in it ───────────────
const soil = (over: Partial<PaidFacts> = {}) => {
  const state = {
    facts: { nodePlan: ON, community: { id: 'c1', lid: 'lid-c1', name: 'The House', plan: ON }, admitted: true, standing: null, customerId: null, openSessionId: null, ...over } as PaidFacts,
    checkouts: new Map<string, RailMapping>(),
    subscriptions: new Map<string, RailMapping>(),
    standings: new Map<string, RailStanding>(),
    payments: new Map<string, PaidPayment>(),
    portal: null as string | null,
    customers: [] as (string | null)[],
  };
  const store: RailStore = {
    facts: async (uid, communityId) => ({ ...state.facts, standing: state.standings.get(paidMembershipId(communityId, uid)) ?? state.facts.standing }),
    noteCheckout: async note => { state.checkouts.set(note.sessionId, { uid: note.uid, communityId: note.communityId, level: note.level, amountCents: note.amountCents }); state.facts.openSessionId = note.sessionId; },
    checkoutOf: async id => state.checkouts.get(id) ?? null,
    subscriptionOf: async id => state.subscriptions.get(id) ?? null,
    bindSubscription: async (id, customerId, mapping) => { state.subscriptions.set(id, mapping); state.customers.push(customerId); if (customerId) state.facts.customerId = customerId; },
    closePage: async sessionId => { if (state.facts.openSessionId === sessionId) state.facts.openSessionId = null; },
    openPagesOf: async () => (state.facts.openSessionId ? [state.facts.openSessionId] : []),
    settle: async (id, judge) => { const next = judge(state.standings.get(id) ?? null); if (next) state.standings.set(id, next); },
    savePayment: async p => { state.payments.set(p.id, { ...state.payments.get(p.id), ...p }); },
    markPayment: async (id, patch) => { const p = state.payments.get(id); if (p) state.payments.set(id, { ...p, ...patch }); },
    portalConfig: async () => state.portal,
    savePortalConfig: async id => { state.portal = id; },
    subscriptionsOf: async uid => [...state.subscriptions].filter(([, m]) => m.uid === uid).map(([id]) => id),
    forget: async uid => {
      for (const [id, m] of state.subscriptions) if (m.uid === uid) state.subscriptions.delete(id);
      for (const [id, st] of state.standings) if (st.membership.uid === uid) state.standings.delete(id);
      for (const [id, p] of state.payments) if (p.uid === uid) state.payments.set(id, { ...p, uid: '' });
      state.facts.customerId = null;
    },
  };
  return { state, store };
};

const missing = () => Object.assign(new Error('No such product'), { code: 'resource_missing', statusCode: 404 });
const railOf = (laid: { products?: string[]; subscriptions?: Record<string, RailSubscription>; invoices?: Record<string, RailInvoice>; charges?: Record<string, string | null>; refunded?: Record<string, number>; invoicePayments?: Record<string, string[]>; sessions?: Record<string, { status: string; subscription?: string; customer?: string }>;
  failing?: Record<string, number>; unknownCustomers?: string[]; unknownSettings?: string[] } = {}) => {
  const calls: { name: string; arg: unknown }[] = [];
  // A call the test told to fail (so many times) fails as the rail does when it cannot be reached.
  const trip = (name: string) => { const left = laid.failing?.[name] ?? 0; if (left > 0) { laid.failing![name] = left - 1; throw Object.assign(new Error('rail unreachable'), { code: 'api_connection_error' }); } };
  const products = new Set(laid.products ?? []);
  let sessions = 0;
  const rail: RailClient = {
    products: {
      retrieve: async id => { calls.push({ name: 'products.retrieve', arg: id }); if (!products.has(id)) throw missing(); return { id }; },
      create: async params => { calls.push({ name: 'products.create', arg: params }); products.add((params as { id: string }).id); return { id: (params as { id: string }).id }; },
    },
    checkout: { sessions: {
      create: async params => { calls.push({ name: 'checkout.create', arg: params }); if (laid.unknownCustomers?.includes((params as { customer?: string }).customer ?? '')) throw missing(); sessions++; return { id: `cs_${sessions}`, url: `https://rail.example/pay/cs_${sessions}` }; },
      retrieve: async id => { calls.push({ name: 'checkout.retrieve', arg: id }); const one = laid.sessions?.[id]; if (!one) throw missing(); return { id, ...one }; },
      expire: async id => { calls.push({ name: 'checkout.expire', arg: id }); trip('checkout.expire'); const one = laid.sessions?.[id]; if (one) one.status = 'expired'; return {}; },
    } },
    billingPortal: {
      configurations: { create: async params => { calls.push({ name: 'portal.configure', arg: params }); return { id: 'bpc_1' }; } },
      sessions: { create: async params => {
        calls.push({ name: 'portal.open', arg: params });
        const asked = params as { customer: string; configuration: string };
        if (laid.unknownCustomers?.includes(asked.customer) || laid.unknownSettings?.includes(asked.configuration)) throw missing();
        return { url: 'https://rail.example/portal' };
      } },
    },
    subscriptions: {
      retrieve: async id => { calls.push({ name: 'subscriptions.retrieve', arg: id }); trip('subscriptions.retrieve'); const s = laid.subscriptions?.[id]; if (!s) throw missing(); return s; },
      update: async (id, params) => { calls.push({ name: 'subscriptions.update', arg: { id, params } }); const s = laid.subscriptions?.[id]; if (s) Object.assign(s, params); return {}; },
      cancel: async id => { calls.push({ name: 'subscriptions.cancel', arg: id }); const s = laid.subscriptions?.[id]; if (!s) throw missing(); s.status = 'canceled'; return {}; },
    },
    invoices: { retrieve: async id => { calls.push({ name: 'invoices.retrieve', arg: id }); const i = laid.invoices?.[id]; if (!i) throw missing(); return i; } },
    invoicePayments: { list: async params => { calls.push({ name: 'invoicePayments.list', arg: params }); const pi = (params as { payment: { payment_intent: string } }).payment.payment_intent; return { data: (laid.invoicePayments?.[pi] ?? []).map((invoice, n) => ({ id: `inpay_${n}`, invoice })), has_more: false }; } },
    charges: { retrieve: async id => { calls.push({ name: 'charges.retrieve', arg: id }); return { id, payment_intent: laid.charges?.[id] ?? null, amount_refunded: laid.refunded?.[id] }; } },
  };
  return { rail, calls, laid };
};

const YEAR_END = 1_800_000_000; // seconds
const sub = (id: string, over: Partial<RailSubscription> = {}): RailSubscription => ({
  id, status: 'active', cancel_at_period_end: false, cancel_at: null, customer: 'cus_1', latest_invoice: 'in_1',
  items: { data: [{ current_period_end: YEAR_END }] }, ...over,
});
const invoice = (id: string, subscription: string, over: Partial<RailInvoice> = {}): RailInvoice => ({
  id, status: 'paid', amount_paid: 200, currency: 'eur', created: 1_700_000_000, status_transitions: { paid_at: 1_700_000_100 },
  parent: { type: 'subscription_details', subscription_details: { subscription } }, ...over,
});
const clock = (start = 1_700_000_000_000) => { let t = start; return () => (t += 1000); };
const door = (asked: unknown = FALLBACK) => ({ asked, hosts: HOSTS, fallback: FALLBACK });
const ask = (over: Partial<Parameters<typeof startPaidMembership>[2]> = {}) => ({ uid: 'u1', communityId: 'c1', level: 2 as unknown, door: door(), receiver: 'A Body Ltd.', nowMs: clock(), ...over });
const standing = (over: Partial<PaidMembership> = {}, subscriptionId = 'sub_1', readAtMs = 1000): RailStanding => ({
  subscriptionId, readAtMs,
  membership: { id: 'c1__u1', communityId: 'c1', uid: 'u1', level: 2, status: 'active', amountCents: 200, currency: 'eur', periodEndMs: 5000, renews: true, sinceMs: 1000, updatedAtMs: 1000, ...over },
});

describe('the plan: the node sets it, a community may write its own', () => {
  it('is born at one, three and seven euros, with nothing switched on', () => {
    const plan = nodePaidPlanOf(undefined);
    expect(plan.enabled).toBe(false);
    expect(PAID_LEVELS.map(l => plan.levels[l].amountCents)).toEqual([100, 300, 700]);
    expect(PAID_DEFAULT_CENTS).toEqual({ 1: 100, 2: 300, 3: 700 });
  });

  it('stands only where the node AND the community said so', () => {
    expect(paidPlanOf(ON, ON).enabled).toBe(true);
    expect(paidPlanOf(ON, undefined).enabled).toBe(false);
    expect(paidPlanOf(ON, { enabled: false }).enabled).toBe(false);
    expect(paidPlanOf({ enabled: false }, ON).enabled).toBe(false);
    expect(paidPlanOf(undefined, ON).enabled).toBe(false);
    expect(paidPlanOf({ enabled: 'yes' }, { enabled: 1 }).enabled).toBe(false); // strictly true, on both
  });

  it("takes the community's amount and list where they are sound, the node's otherwise", () => {
    const node = { enabled: true, levels: { 1: { amountCents: 500, offers: 'a seat\na song' }, 2: { amountCents: 900 } } };
    const own = { enabled: true, levels: { 1: { amountCents: 700 }, 2: { amountCents: 20, offers: '  own list  ' }, 3: { amountCents: '300' } } };
    const plan = paidPlanOf(node, own);
    expect(plan.levels[1]).toEqual({ amountCents: 700, offers: 'a seat\na song' });
    expect(plan.levels[2]).toEqual({ amountCents: 900, offers: 'own list' }); // 20 cents is under the rail's floor: the node's stands
    expect(plan.levels[3]).toEqual({ amountCents: 700, offers: '' });           // a string is not an amount
  });

  it('holds an amount between the floor and the ceiling, whole cents only', () => {
    const at = (amountCents: unknown) => nodePaidPlanOf({ levels: { 1: { amountCents } } }).levels[1].amountCents;
    expect(at(PAID_MIN_CENTS)).toBe(PAID_MIN_CENTS);
    expect(at(PAID_MAX_CENTS)).toBe(PAID_MAX_CENTS);
    for (const bad of [PAID_MIN_CENTS - 1, PAID_MAX_CENTS + 1, 150.5, -100, NaN, Infinity, '100', null]) expect(at(bad)).toBe(100);
  });

  it('stores from a form only what is sound', () => {
    expect(paidPlanDraft({ enabled: true, levels: { 1: { amountCents: 250, offers: ' one\ntwo ' }, 2: { amountCents: 3 }, 3: { amountCents: null, offers: '' } } }))
      .toEqual({ enabled: true, levels: { 1: { amountCents: 250, offers: 'one\ntwo' }, 2: {}, 3: {} } });
  });

  it("shows a form the keeper's own words, never the fallback they resolve to", () => {
    expect(paidOwnPlanOf({ enabled: true, levels: { 1: { amountCents: 700, offers: ' a seat ' }, 2: { amountCents: 3 } } })).toEqual({
      enabled: true, levels: { 1: { amountCents: 700, offers: 'a seat' }, 2: { amountCents: null, offers: '' }, 3: { amountCents: null, offers: '' } },
    });
    expect(paidOwnPlanOf(undefined).enabled).toBe(false);
    // What the form stores reads back as what the form showed.
    const shown = paidOwnPlanOf({ enabled: true, levels: { 3: { amountCents: 900, offers: 'x\ny' } } });
    expect(paidOwnPlanOf(paidPlanDraft(shown))).toEqual(shown);
  });

  it('reads a list a line at a time and euros as a person writes them', () => {
    expect(paidOffersOf(' first \n\n second\r\nthird ')).toEqual(['first', 'second', 'third']);
    expect(paidOffersOf(Array.from({ length: 20 }, (_, n) => `line ${n}`).join('\n'))).toHaveLength(12);
    expect(paidOffersOf('树'.repeat(400))[0]).toHaveLength(160);
    expect(paidOffersOf(undefined)).toEqual([]);
    expect([paidCentsOf('1'), paidCentsOf('2,50'), paidCentsOf('3.5'), paidCentsOf(' 12 '), paidCentsOf(7)]).toEqual([100, 250, 350, 1200, 700]);
    for (const bad of ['', 'abc', '0.4', '1.234', '-1', '1e3', '100000']) expect(paidCentsOf(bad)).toBeNull();
    expect([paidEurosOf(100), paidEurosOf(250), paidEurosOf(1205)]).toEqual(['1', '2.50', '12.05']);
  });

  it('has a default list for each level, in keys every tongue speaks', () => {
    for (const level of PAID_LEVELS) {
      expect(PAID_DEFAULT_OFFER_KEYS[level].length).toBeGreaterThan(0);
      for (const key of PAID_DEFAULT_OFFER_KEYS[level]) {
        expect(DOMAIN_KEYS).toContain(key);
        // These lists stand under an amount in euros: light is never shown beside currency. Held on
        // the WORDS each tongue shows, not on the key's name.
        expect(en[key]).not.toMatch(/\b(light|glow|rays?)\b/i);
        expect((ar as Record<string, string>)[key]).not.toMatch(/نور|ضوء|ضياء|وهج/);
        expect((zh as Record<string, string>)[key]).not.toMatch(/光/);
      }
    }
    for (const key of ['paid_membership_rail', 'paid_membership_off', 'paid_membership_door', 'paid_membership_level', 'paid_membership_standing', 'paid_membership_pending', 'paid_membership_none', 'paid_membership_leaving', 'charter_money'])
      expect(DOMAIN_KEYS).toContain(key);
  });
});

describe("the receiver: the charter names who holds the node's payment account", () => {
  it('reads the name, and reads none where the charter names none', () => {
    expect(paidReceiverOf({ money: { receiver: '  A Body Ltd. ' } })).toBe('A Body Ltd.');
    for (const none of [null, undefined, {}, { money: null }, { money: {} }, { money: { receiver: 7 } }]) expect(paidReceiverOf(none as never)).toBe('');
  });

  it("this node's charter names its receiver, and stays a sound charter", () => {
    expect(charterProblem(nodeCharter as Charter)).toBeNull();
    expect(paidReceiverOf(nodeCharter as Charter)).toBe('Aristoware Ltd.');
  });

  it('a charter may leave the receiver out, and may not carry an unsound one', () => {
    const { money: _money, ...bare } = nodeCharter as Charter;
    expect(charterProblem(bare as Charter)).toBeNull();
    for (const bad of [{}, { receiver: '' }, { receiver: '  ' }, { receiver: 'x'.repeat(121) }, { receiver: 'a\nb' }, { receiver: 'A', iban: 'x' }, null, 'A Body'])
      expect(charterProblem({ ...(nodeCharter as Charter), money: bad as never })).toBe('charter_money');
    expect(isCharterMoney({ receiver: 'A Body Ltd.' })).toBe(true);
  });

  it('an independent charter takes the same one optional key', () => {
    const base = {
      version: 2, nodeLid: (nodeCharter as Charter).nodeLid, name: 'Far', shortName: 'far', tagline: 't', description: 'd',
      domain: 'far.example', aliases: [], repo: 'https://code.example/far', keeper: { email: 'k@far.example' }, mail: { from: 'Far <k@far.example>' },
      push: { subject: 'mailto:k@far.example', publicKey: '' }, theme: { color: '#000000', background: '#ffffff' }, backend: { kind: 'postgres' },
      faces: [{ id: 'app', door: 'far.example', domains: [] }],
    };
    expect(independentCharterProblem(base)).toBeNull();
    expect(independentCharterProblem({ ...base, money: { receiver: 'Far Body' } })).toBeNull();
    expect(independentCharterProblem({ ...base, money: { receiver: '' } })).toBe('money');
    expect(independentCharterProblem({ ...base, money: { receiver: 'Far Body', key: 'sk' } })).toBe('money');
    expect(independentCharterProblem({ ...base, moneys: { receiver: 'Far Body' } })).toBe('shape');
  });
});

describe('who may take a level', () => {
  const base = { railReady: true, receiver: 'A Body Ltd.', plan: paidPlanOf(ON, ON), level: 2 as unknown, admitted: true, standing: null };
  it('refuses in the order a being meets the reasons', () => {
    expect(paidStartRefusal(base)).toBeNull();
    expect(paidStartRefusal({ ...base, railReady: false })).toBe('paid_membership_rail');
    expect(paidStartRefusal({ ...base, receiver: '' })).toBe('paid_membership_rail');
    expect(paidStartRefusal({ ...base, plan: paidPlanOf(ON, undefined) })).toBe('paid_membership_off');
    for (const level of [0, 4, '2', 1.5, null, undefined]) expect(paidStartRefusal({ ...base, level })).toBe('paid_membership_level');
    expect(paidStartRefusal({ ...base, admitted: false })).toBe('paid_membership_door');
    expect(paidStartRefusal({ ...base, standing: { status: 'active' } })).toBe('paid_membership_standing');
    expect(paidStartRefusal({ ...base, standing: { status: 'past_due' } })).toBe('paid_membership_standing');
    expect(paidStartRefusal({ ...base, standing: { status: 'ended' } })).toBeNull();
    expect(paidStartRefusal({ ...base, railReady: false, admitted: false, level: 9 })).toBe('paid_membership_rail');
  });
  it('knows the three levels and nothing else', () => {
    expect([1, 2, 3].every(isPaidLevel)).toBe(true);
    expect([0, 4, '1', 2.0001, null].some(isPaidLevel)).toBe(false);
    expect(paidStands({ status: 'ended' })).toBe(false);
    expect(paidStands(null)).toBe(false);
  });
});

describe("the rail's shapes, read narrowly", () => {
  it("speaks the rail's status in three words, and none while the first payment is open", () => {
    expect(['active', 'trialing', 'past_due', 'incomplete', 'canceled', 'unpaid', 'paused', 'incomplete_expired', 'something_new'].map(paidStatusOf))
      .toEqual(['active', 'active', 'past_due', null, 'ended', 'ended', 'ended', 'ended', 'ended']);
  });
  it('reads the year from the items, and the end of the renewal from either mark', () => {
    expect(paidStateOf(sub('s'))).toEqual({ status: 'active', renews: true, periodEndMs: YEAR_END * 1000 });
    expect(paidStateOf(sub('s', { cancel_at_period_end: true }))?.renews).toBe(false);
    expect(paidStateOf(sub('s', { cancel_at: YEAR_END }))?.renews).toBe(false);
    expect(paidStateOf(sub('s', { status: 'past_due' }))).toEqual({ status: 'past_due', renews: false, periodEndMs: YEAR_END * 1000 });
    expect(paidStateOf(sub('s', { items: { data: [{ current_period_end: 10 }, { current_period_end: 30 }] } }))?.periodEndMs).toBe(30_000);
    expect(paidStateOf(sub('s', { items: null, cancel_at: 77 }))?.periodEndMs).toBe(77_000);
    expect(paidStateOf(sub('s', { items: null }))?.periodEndMs).toBe(0);
    expect(paidStateOf(sub('s', { status: 'incomplete' }))).toBeNull();
  });
  it('finds the subscription an invoice was made for', () => {
    expect(invoiceSubscriptionId(invoice('in', 'sub_9'))).toBe('sub_9');
    expect(invoiceSubscriptionId({ id: 'in', parent: { type: 'subscription_details', subscription_details: { subscription: { id: 'sub_8' } } } })).toBe('sub_8');
    expect(invoiceSubscriptionId({ id: 'in', parent: { type: 'quote_details' } })).toBeNull();
    expect(invoiceSubscriptionId({ id: 'in' })).toBeNull();
  });
  it('records a paid invoice and nothing else', () => {
    const mapping: RailMapping = { uid: 'u1', communityId: 'c1', level: 2, amountCents: 200 };
    expect(paidPaymentOf(invoice('in_1', 'sub_1'), mapping)).toEqual({
      id: 'in_1', membershipId: 'c1__u1', communityId: 'c1', uid: 'u1', level: 2, amountCents: 200, currency: 'eur', paidAtMs: 1_700_000_100_000,
    });
    expect(paidPaymentOf(invoice('in_1', 'sub_1', { status: 'open' }), mapping)).toBeNull();
    expect(paidPaymentOf(invoice('in_1', 'sub_1', { amount_paid: 1.5 }), mapping)).toBeNull();
    expect(paidPaymentOf(invoice('in_1', 'sub_1', { status_transitions: null }), mapping)?.paidAtMs).toBe(1_700_000_000_000);
  });
  it('takes only ids from an event, whatever else it carries', () => {
    const o = (type: string, object: Record<string, unknown>) => railStepOf({ type, data: { object } });
    expect(o('checkout.session.completed', { id: 'cs_1', subscription: 'sub_1', customer: { id: 'cus_1' }, metadata: { uid: 'mallory' }, amount_total: 1 }))
      .toEqual({ kind: 'checkout', sessionId: 'cs_1', subscriptionId: 'sub_1', customerId: 'cus_1' });
    expect(o('checkout.session.async_payment_succeeded', { id: 'cs_1' })).toEqual({ kind: 'checkout', sessionId: 'cs_1', subscriptionId: null, customerId: null });
    expect(o('customer.subscription.deleted', { id: 'sub_1', status: 'active' })).toEqual({ kind: 'subscription', subscriptionId: 'sub_1' });
    expect(o('invoice.paid', { id: 'in_1' })).toEqual({ kind: 'invoice', invoiceId: 'in_1' });
    expect(o('invoice.payment_failed', { id: 'in_2' })).toEqual({ kind: 'invoice', invoiceId: 'in_2' });
    expect(o('invoice.upcoming', { parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_1' } } })).toEqual({ kind: 'upcoming', subscriptionId: 'sub_1' });
    expect(o('invoice.upcoming', { id: 'in_x' })).toEqual({ kind: 'ignore' });
    expect(o('charge.refunded', { id: 'ch_1', payment_intent: 'pi_1', amount_refunded: 200 })).toEqual({ kind: 'risk', what: 'refund', chargeId: 'ch_1', paymentIntentId: 'pi_1' }); // the amount is the rail's to say, not the event's
    expect(o('charge.dispute.created', { id: 'du_1', charge: 'ch_1', payment_intent: null })).toEqual({ kind: 'risk', what: 'dispute', chargeId: 'ch_1', paymentIntentId: null });
    expect(o('radar.early_fraud_warning.created', { id: 'issfr_1', charge: { id: 'ch_2' }, payment_intent: 'pi_2' })).toEqual({ kind: 'risk', what: 'warning', chargeId: 'ch_2', paymentIntentId: 'pi_2' });
    for (const none of [o('customer.created', { id: 'cus_1' }), o('invoice.paid', {}), railStepOf(null), railStepOf({ type: 7 as never }), o('checkout.session.completed', { subscription: 'sub_1' })])
      expect(none).toEqual({ kind: 'ignore' });
    for (const type of RAIL_EVENTS) expect(o(type, { id: 'x_1', parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_1' } } }).kind).not.toBe('ignore');
  });
});

describe('settling a reading', () => {
  it('writes the first reading as it is', () => {
    const read = standing();
    expect(paidSettle(null, read)).toEqual({ write: read });
  });
  it('drops a reading older than the one held, and takes one as old or newer', () => {
    expect(paidSettle(standing({}, 'sub_1', 2000), standing({ status: 'ended' }, 'sub_1', 1500))).toEqual({ skip: 'stale' });
    expect('write' in paidSettle(standing({}, 'sub_1', 2000), standing({ status: 'ended' }, 'sub_1', 2000))).toBe(true);
    expect('write' in paidSettle(standing({}, 'sub_1', 2000), standing({ status: 'ended' }, 'sub_1', 2500))).toBe(true);
  });
  it("never lets another subscription overwrite a standing membership", () => {
    expect(paidSettle(standing({ status: 'active' }, 'sub_1'), standing({ level: 3 }, 'sub_2', 9000))).toEqual({ skip: 'foreign' });
    expect(paidSettle(standing({ status: 'past_due' }, 'sub_1'), standing({}, 'sub_2', 9000))).toEqual({ skip: 'foreign' });
  });
  it('lets a new subscription follow an ended one, keeping the first moment', () => {
    const verdict = paidSettle(standing({ status: 'ended', sinceMs: 111 }, 'sub_1', 9999), standing({ level: 3, sinceMs: 8000 }, 'sub_2', 8000));
    expect(verdict).toEqual({ write: standing({ level: 3, sinceMs: 111 }, 'sub_2', 8000) });
  });
});

describe("the rail's keys", () => {
  it('tells a key from a placeholder', () => {
    for (const key of ['sk_test_51abcDEF123', 'rk_live_51abcDEF123', 'rk_test_abcdefgh']) expect(isRailKey(key)).toBe(true);
    for (const not of ['', 'unset', 'sk_test_', 'pk_test_51abcDEF123', 'whsec_abcdefgh', ' sk_test_51abcDEF123', undefined, null, 7]) expect(isRailKey(not)).toBe(false);
    expect(isRailHookSecret('whsec_abcDEF123+/=')).toBe(true);
    for (const not of ['', 'unset', 'whsec_', 'sk_test_51abcDEF123', undefined]) expect(isRailHookSecret(not)).toBe(false);
  });
});

describe('the way back from the payment page', () => {
  it("returns only to one of this node's own doors", () => {
    expect(paidReturnOrigin('https://house.example', HOSTS, FALLBACK)).toBe('https://house.example');
    expect(paidReturnOrigin('https://HOUSE.example/some/path?x=1', HOSTS, FALLBACK)).toBe('https://house.example');
    for (const foreign of ['https://evil.example', 'http://house.example', 'https://house.example.evil.example', 'javascript:alert(1)', '', null, undefined, 'https://localhost:3000'])
      expect(paidReturnOrigin(foreign, HOSTS, FALLBACK)).toBe(FALLBACK);
    expect(paidReturnOrigin('http://localhost:3000', HOSTS, FALLBACK, true)).toBe('http://localhost:3000');
    expect(paidReturnOrigin('http://127.0.0.1:3111', HOSTS, FALLBACK, true)).toBe('http://127.0.0.1:3111');
    expect(paidReturnOrigin('http://localhost.evil.example', HOSTS, FALLBACK, true)).toBe(FALLBACK);
  });
  it('reads from the address only where the being came from', () => {
    expect(paidReturnOf('?membership=paid')).toBe('paid');
    expect(paidReturnOf('?x=1&membership=left')).toBe('left');
    expect(paidReturnOf('?membership=back')).toBe('back');
    for (const none of ['', '?membership=', '?membership=PAID', '?membership=active', '?paid=1']) expect(paidReturnOf(none)).toBeNull();
    // A door that tidies its own address carries the word across, and nothing else of the query.
    expect(paidReturnQuery('?utm=x&membership=paid&next=https://evil.example')).toBe('?membership=paid');
    expect(paidReturnQuery('?membership=left')).toBe('?membership=left');
    expect(paidReturnQuery('?membership=back')).toBe('?membership=back');
    for (const none of ['', '?x=1', '?membership=anything']) expect(paidReturnQuery(none)).toBe('');
    const params = paidCheckoutParams({ productId: 'p', amountCents: 100, origin: FALLBACK, communityLid: 'l', customerId: null, nowMs: 0 });
    expect(paidReturnOf(new URL(params.success_url).search)).toBe('paid');
    expect(paidReturnOf(new URL(params.cancel_url).search)).toBe('left');
  });

  it('asks the rail for one yearly item at the given amount, and sends nothing about the being', () => {
    const params = paidCheckoutParams({ productId: 'lsm_c1_2', amountCents: 200, origin: 'https://house.example', communityLid: 'lid c/1', customerId: null, nowMs: 1_700_000_000_000 });
    expect(Object.keys(params).sort()).toEqual(['cancel_url', 'expires_at', 'integration_identifier', 'line_items', 'mode', 'success_url']);
    expect(params.mode).toBe('subscription');
    expect(params.line_items).toEqual([{ quantity: 1, price_data: { currency: 'eur', unit_amount: 200, recurring: { interval: 'year' }, product: 'lsm_c1_2' } }]);
    expect(params.success_url).toBe('https://house.example/b/lid%20c%2F1?membership=paid');
    expect(params.cancel_url).toBe('https://house.example/b/lid%20c%2F1?membership=left');
    expect(params.expires_at).toBe(1_700_000_000 + 3600);
    expect(params.integration_identifier).toBe(PAID_INTEGRATION);
    expect(Object.keys(paidCheckoutParams({ productId: 'p', amountCents: 100, origin: FALLBACK, communityLid: 'l', customerId: 'cus_1', nowMs: 0 }))).toContain('customer');
    expect(railProductId('abc/DEF 1', 3)).toBe('lsm_abc-DEF-1_3');
    expect(railProductName(' The House ', 1)).toBe('The House: membership, level 1');
    expect(railProductName('', 2)).toBe('Community: membership, level 2');
  });
});

describe('taking a level', () => {
  it('refuses without a rail, and touches nothing', async () => {
    const { store, state } = soil();
    expect(await startPaidMembership(null, store, ask())).toEqual({ ok: false, refusal: 'paid_membership_rail' });
    expect(state.checkouts.size).toBe(0);
  });

  it('refuses by the law before it asks the rail for anything', async () => {
    const cases: [Partial<PaidFacts>, Partial<ReturnType<typeof ask>>, string][] = [
      [{ nodePlan: { enabled: false } }, {}, 'paid_membership_off'],
      [{ community: { id: 'c1', lid: 'l', name: 'n', plan: undefined } }, {}, 'paid_membership_off'],
      [{ community: null }, {}, 'paid_membership_off'],
      [{ admitted: false }, {}, 'paid_membership_door'],
      [{}, { level: 4 }, 'paid_membership_level'],
      [{}, { receiver: '' }, 'paid_membership_rail'],
    ];
    for (const [facts, over, refusal] of cases) {
      const { store, state } = soil(facts);
      const { rail, calls } = railOf();
      expect(await startPaidMembership(rail, store, ask(over))).toEqual({ ok: false, refusal });
      expect(calls).toEqual([]);
      expect(state.checkouts.size).toBe(0);
    }
  });

  it("opens the rail's page at the amount the plan holds, and notes whose checkout it is", async () => {
    const { store, state } = soil({ community: { id: 'c1', lid: 'lid-c1', name: 'The House', plan: { enabled: true, levels: { 2: { amountCents: 750 } } } } });
    const { rail, calls } = railOf();
    const out = await startPaidMembership(rail, store, ask({ door: door('https://house.example') }));
    expect(out).toEqual({ ok: true, url: 'https://rail.example/pay/cs_1' });
    expect(calls.map(c => c.name)).toEqual(['products.retrieve', 'products.create', 'checkout.create']);
    expect(calls[1].arg).toEqual({ id: 'lsm_c1_2', name: 'The House: membership, level 2' });
    const sent = calls[2].arg as ReturnType<typeof paidCheckoutParams>;
    expect(sent.line_items[0].price_data.unit_amount).toBe(750);
    expect(JSON.stringify(sent)).not.toContain('u1'); // the being's id never leaves
    expect(state.checkouts.get('cs_1')).toEqual({ uid: 'u1', communityId: 'c1', level: 2, amountCents: 750 });
    expect(state.standings.size).toBe(0); // a page opened is not a standing
  });

  it("returns to the door the being stood at when it is the node's or the community's own, to the node's door otherwise", async () => {
    const back = async (asked: unknown, doors?: string[]) => {
      const { store } = soil({ community: { id: 'c1', lid: 'lid-c1', name: 'The House', plan: ON, doors } });
      const { rail, calls } = railOf();
      await startPaidMembership(rail, store, ask({ door: door(asked) }));
      return (calls.find(c => c.name === 'checkout.create')!.arg as { success_url: string }).success_url;
    };
    expect(await back('https://house.example')).toBe('https://house.example/b/lid-c1?membership=paid');
    expect(await back('https://seed.far.example', ['seed.far.example'])).toBe('https://seed.far.example/b/lid-c1?membership=paid');
    expect(await back('https://seed.far.example')).toBe(`${FALLBACK}/b/lid-c1?membership=paid`);
    expect(await back('https://evil.example', ['seed.far.example'])).toBe(`${FALLBACK}/b/lid-c1?membership=paid`);
    expect(await back(undefined)).toBe(`${FALLBACK}/b/lid-c1?membership=paid`);
  });

  it('uses the product that is there, the customer the rail already knows, and closes an earlier open page first', async () => {
    const { store } = soil({ customerId: 'cus_7', openSessionId: 'cs_old' });
    const { rail, calls } = railOf({ products: ['lsm_c1_2'], sessions: { cs_old: { status: 'open' } } });
    await startPaidMembership(rail, store, ask());
    expect(calls.map(c => c.name)).toEqual(['checkout.retrieve', 'checkout.expire', 'products.retrieve', 'checkout.create']);
    expect(calls[1].arg).toBe('cs_old');
    expect((calls[3].arg as { customer?: string }).customer).toBe('cus_7');
  });

  it('survives two hands making the same product at once, and an earlier page that expired or that the rail forgot', async () => {
    for (const sessions of [{ cs_gone: { status: 'expired' } }, {}] as Record<string, { status: string }>[]) {
      const { store } = soil({ openSessionId: 'cs_gone' });
      const { rail, calls } = railOf({ sessions });
      rail.products.create = async () => { throw Object.assign(new Error('exists'), { code: 'resource_already_exists' }); };
      expect((await startPaidMembership(rail, store, ask())).ok).toBe(true);
      expect(calls.map(c => c.name)).not.toContain('checkout.expire'); // nothing open is there to close
    }
  });

  it('no one is sent to pay twice: an earlier page PAID since is settled first, and judged like any standing', async () => {
    const { store, state } = soil();
    const r = railOf({ subscriptions: { sub_1: sub('sub_1') }, invoices: { in_1: invoice('in_1', 'sub_1') }, sessions: { cs_1: { status: 'open' } } });
    expect((await startPaidMembership(r.rail, store, ask())).ok).toBe(true);
    r.laid.sessions!.cs_1 = { status: 'complete', subscription: 'sub_1', customer: 'cus_1' }; // paid at the rail; its word never heard
    const before = r.calls.length;
    expect(await startPaidMembership(r.rail, store, ask({ level: 3 }))).toEqual({ ok: false, refusal: 'paid_membership_standing' });
    expect(r.calls.slice(before).map(c => c.name)).not.toContain('checkout.create');
    expect(r.calls.slice(before).map(c => c.name)).not.toContain('checkout.expire');
    expect(state.standings.get('c1__u1')?.membership).toMatchObject({ level: 2, status: 'active' });
    expect(state.payments.has('in_1')).toBe(true);
    expect(state.facts.openSessionId).toBeNull();
  });

  it('a payment the rail has not confirmed yet opens no second page: it refuses by name until the rail has spoken', async () => {
    const { store, state } = soil();
    const r = railOf({ subscriptions: { sub_1: sub('sub_1', { status: 'incomplete', latest_invoice: null }) }, sessions: { cs_1: { status: 'open' } } });
    await startPaidMembership(r.rail, store, ask());
    r.laid.sessions!.cs_1 = { status: 'complete', subscription: 'sub_1', customer: 'cus_1' };
    const before = r.calls.length;
    expect(await startPaidMembership(r.rail, store, ask())).toEqual({ ok: false, refusal: 'paid_membership_pending' });
    expect(await startPaidMembership(r.rail, store, ask())).toEqual({ ok: false, refusal: 'paid_membership_pending' }); // asked again: the page is still noted
    expect(r.calls.slice(before).map(c => c.name)).not.toContain('checkout.create');
    expect(state.facts.openSessionId).toBe('cs_1');
    expect(state.standings.size).toBe(0);
    expect(await refreshPaidMembership(r.rail, store, { uid: 'u1', communityId: 'c1', nowMs: clock() })).toBe('checkout_pending');
    // The rail confirms: the same page settles, and a level is not taken twice.
    r.laid.subscriptions!.sub_1 = sub('sub_1', { latest_invoice: null });
    expect(await startPaidMembership(r.rail, store, ask())).toEqual({ ok: false, refusal: 'paid_membership_standing' });
    expect(state.facts.openSessionId).toBeNull();
    // The rail gives the payment up instead: nothing stands, and a level may be taken.
    const lost = soil();
    const gone = railOf({ subscriptions: { sub_1: sub('sub_1', { status: 'incomplete', latest_invoice: null }) }, sessions: { cs_1: { status: 'open' } } });
    await startPaidMembership(gone.rail, lost.store, ask());
    gone.laid.sessions!.cs_1 = { status: 'complete', subscription: 'sub_1', customer: 'cus_1' };
    expect((await startPaidMembership(gone.rail, lost.store, ask())).ok).toBe(false);
    gone.laid.subscriptions!.sub_1 = sub('sub_1', { status: 'incomplete_expired', latest_invoice: null });
    expect((await startPaidMembership(gone.rail, lost.store, ask())).ok).toBe(true);
  });

  it('a page completed under the closing hand is looked at once more; a page that will not close stops everything', async () => {
    const { store, state } = soil();
    const r = railOf({ subscriptions: { sub_1: sub('sub_1') }, invoices: { in_1: invoice('in_1', 'sub_1') }, sessions: { cs_1: { status: 'open' } } });
    await startPaidMembership(r.rail, store, ask());
    r.rail.checkout.sessions.expire = async () => { r.laid.sessions!.cs_1 = { status: 'complete', subscription: 'sub_1', customer: 'cus_1' }; throw new Error('not open'); };
    const before = r.calls.length;
    expect(await startPaidMembership(r.rail, store, ask())).toEqual({ ok: false, refusal: 'paid_membership_standing' });
    expect(r.calls.slice(before).map(c => c.name)).not.toContain('checkout.create');
    expect(state.standings.get('c1__u1')?.membership.status).toBe('active');

    const stuck = soil();
    const s = railOf({ sessions: { cs_1: { status: 'open' } } });
    await startPaidMembership(s.rail, stuck.store, ask());
    s.rail.checkout.sessions.expire = async () => { throw new Error('rail down'); };
    const opened = s.calls.filter(c => c.name === 'checkout.create').length;
    await expect(startPaidMembership(s.rail, stuck.store, ask())).rejects.toThrow('rail down');
    expect(s.calls.filter(c => c.name === 'checkout.create').length).toBe(opened);
  });

  it("does not swallow the rail's own failure", async () => {
    const { store, state } = soil();
    const { rail } = railOf();
    rail.products.retrieve = async () => { throw Object.assign(new Error('down'), { code: 'api_connection_error' }); };
    await expect(startPaidMembership(rail, store, ask())).rejects.toThrow('down');
    expect(state.checkouts.size).toBe(0);
  });

  it('asks the rail before believing a standing: one that ended there may be taken again, one that stands is refused', async () => {
    const ended = soil();
    ended.state.standings.set('c1__u1', standing({}, 'sub_1', 1));
    ended.state.subscriptions.set('sub_1', { uid: 'u1', communityId: 'c1', level: 2, amountCents: 200 });
    const gone = railOf({ subscriptions: { sub_1: sub('sub_1', { status: 'canceled' }) } });
    expect((await startPaidMembership(gone.rail, ended.store, ask())).ok).toBe(true);
    expect(ended.state.standings.get('c1__u1')?.membership.status).toBe('ended');

    const held = soil();
    held.state.standings.set('c1__u1', standing({}, 'sub_1', 1));
    held.state.subscriptions.set('sub_1', { uid: 'u1', communityId: 'c1', level: 2, amountCents: 200 });
    const alive = railOf({ subscriptions: { sub_1: sub('sub_1') } });
    expect(await startPaidMembership(alive.rail, held.store, ask())).toEqual({ ok: false, refusal: 'paid_membership_standing' });
    expect(alive.calls.map(c => c.name)).toEqual(['subscriptions.retrieve']);
  });
});

describe('what the rail tells this node', () => {
  const opened = async () => {
    const s = soil();
    const r = railOf({ subscriptions: { sub_1: sub('sub_1') }, invoices: { in_1: invoice('in_1', 'sub_1') }, invoicePayments: { pi_1: ['in_1'] }, charges: { ch_1: 'pi_1' } });
    await startPaidMembership(r.rail, s.store, ask());
    return { ...s, ...r };
  };
  const event = (type: string, object: Record<string, unknown>) => ({ type, data: { object } });
  const completed = event('checkout.session.completed', { id: 'cs_1', subscription: 'sub_1', customer: 'cus_1' });

  it('a completed checkout this node opened becomes a standing, and its first invoice a payment', async () => {
    const { rail, store, state } = await opened();
    expect(await takeRailEvent(rail, store, completed, clock())).toBe('checkout_written');
    expect(state.standings.get('c1__u1')).toMatchObject({ subscriptionId: 'sub_1', membership: { level: 2, status: 'active', amountCents: PAID_DEFAULT_CENTS[2], renews: true, periodEndMs: YEAR_END * 1000, uid: 'u1', communityId: 'c1' } }); // the amount its page asked
    expect(state.payments.get('in_1')).toMatchObject({ membershipId: 'c1__u1', amountCents: 200, level: 2 });
    expect(state.customers).toEqual(['cus_1']);
  });

  it("a checkout this node did not open writes nothing, whatever it claims", async () => {
    const { rail, store, state } = await opened();
    const forged = event('checkout.session.completed', { id: 'cs_other', subscription: 'sub_1', customer: 'cus_x', metadata: { uid: 'u1', communityId: 'c1', level: 3 } });
    expect(await takeRailEvent(rail, store, forged, clock())).toBe('checkout_unknown');
    expect(state.standings.size).toBe(0);
    expect(state.subscriptions.size).toBe(0);
  });

  it('events heard before the checkout are let pass, and the checkout then settles everything', async () => {
    const { rail, store, state } = await opened();
    expect(await takeRailEvent(rail, store, event('invoice.paid', { id: 'in_1' }), clock())).toBe('invoice_unknown');
    expect(await takeRailEvent(rail, store, event('customer.subscription.created', { id: 'sub_1' }), clock())).toBe('subscription_unknown');
    expect(state.standings.size + state.payments.size).toBe(0);
    await takeRailEvent(rail, store, completed, clock());
    expect(state.standings.size).toBe(1);
    expect(state.payments.size).toBe(1);
  });

  it('the same event heard twice changes nothing the second time', async () => {
    const { rail, store, state } = await opened();
    const now = clock();
    await takeRailEvent(rail, store, completed, now);
    const first = structuredClone({ standing: state.standings.get('c1__u1')!.membership, payment: state.payments.get('in_1') });
    await takeRailEvent(rail, store, completed, now);
    const second = state.standings.get('c1__u1')!.membership;
    expect({ ...second, updatedAtMs: 0 }).toEqual({ ...first.standing, updatedAtMs: 0 });
    expect(second.sinceMs).toBe(first.standing.sinceMs);
    expect(state.payments.get('in_1')).toEqual(first.payment);
    expect(state.payments.size).toBe(1);
  });

  it('a year renewed moves the end of the year and adds a payment', async () => {
    const { rail, store, state, laid } = await opened();
    await takeRailEvent(rail, store, completed, clock());
    laid.subscriptions!.sub_1 = sub('sub_1', { latest_invoice: 'in_2', items: { data: [{ current_period_end: YEAR_END + 31_536_000 }] } });
    laid.invoices!.in_2 = invoice('in_2', 'sub_1');
    expect(await takeRailEvent(rail, store, event('invoice.paid', { id: 'in_2' }), clock(1_800_000_000_000))).toBe('invoice_written');
    expect(state.standings.get('c1__u1')?.membership.periodEndMs).toBe((YEAR_END + 31_536_000) * 1000);
    expect([...state.payments.keys()]).toEqual(['in_1', 'in_2']);
  });

  it('a failed renewal shows as past due, an ending as not renewing, a deletion as ended', async () => {
    const { rail, store, state, laid } = await opened();
    await takeRailEvent(rail, store, completed, clock());
    const since = state.standings.get('c1__u1')!.membership.sinceMs;
    laid.invoices!.in_3 = invoice('in_3', 'sub_1', { status: 'open' });
    laid.subscriptions!.sub_1 = sub('sub_1', { status: 'past_due' });
    expect(await takeRailEvent(rail, store, event('invoice.payment_failed', { id: 'in_3' }), clock(1_800_000_000_000))).toBe('invoice_written');
    expect(state.standings.get('c1__u1')?.membership.status).toBe('past_due');
    expect(state.payments.has('in_3')).toBe(false); // an unpaid invoice is no payment
    laid.subscriptions!.sub_1 = sub('sub_1', { cancel_at_period_end: true });
    await takeRailEvent(rail, store, event('customer.subscription.updated', { id: 'sub_1' }), clock(1_800_000_100_000));
    expect(state.standings.get('c1__u1')?.membership).toMatchObject({ status: 'active', renews: false });
    laid.subscriptions!.sub_1 = sub('sub_1', { status: 'canceled' });
    await takeRailEvent(rail, store, event('customer.subscription.deleted', { id: 'sub_1' }), clock(1_800_000_200_000));
    expect(state.standings.get('c1__u1')?.membership).toMatchObject({ status: 'ended', renews: false, sinceMs: since });
  });

  it('a reading older than the one held is dropped', async () => {
    const { rail, store, state, laid } = await opened();
    await takeRailEvent(rail, store, completed, clock(2_000_000_000_000));
    laid.subscriptions!.sub_1 = sub('sub_1', { status: 'canceled' });
    expect(await takeRailEvent(rail, store, event('customer.subscription.updated', { id: 'sub_1' }), clock(1_000_000_000_000))).toBe('subscription_stale');
    expect(state.standings.get('c1__u1')?.membership.status).toBe('active');
  });

  it('a second subscription for a standing membership is named foreign and overwrites nothing', async () => {
    const { rail, store, state, laid } = await opened();
    await takeRailEvent(rail, store, completed, clock());
    state.checkouts.set('cs_2', { uid: 'u1', communityId: 'c1', level: 3, amountCents: 300 });
    laid.subscriptions!.sub_2 = sub('sub_2', { latest_invoice: null });
    expect(await takeRailEvent(rail, store, event('checkout.session.completed', { id: 'cs_2', subscription: 'sub_2', customer: 'cus_1' }), clock(1_900_000_000_000))).toBe('checkout_foreign');
    expect(state.standings.get('c1__u1')).toMatchObject({ subscriptionId: 'sub_1', membership: { level: 2 } });
  });

  it('a first payment still open is not a standing yet', async () => {
    const { rail, store, state, laid } = await opened();
    laid.subscriptions!.sub_1 = sub('sub_1', { status: 'incomplete', latest_invoice: null });
    expect(await takeRailEvent(rail, store, completed, clock())).toBe('checkout_pending');
    expect(state.standings.size).toBe(0);
    expect(state.facts.openSessionId).toBe('cs_1'); // the page stays noted until the rail has spoken
  });

  it('a refund, a dispute and an early warning mark the payment, never the membership', async () => {
    const { rail, store, state, laid } = await opened();
    await takeRailEvent(rail, store, completed, clock());
    const before = structuredClone(state.standings.get('c1__u1'));
    // What was refunded is the rail's own reading of the charge: the event's figure (a forged or an
    // older one) is not what is written.
    laid.refunded = { ch_1: 200 };
    expect(await takeRailEvent(rail, store, event('charge.refunded', { id: 'ch_1', payment_intent: 'pi_1', amount_refunded: 1 }), clock())).toBe('risk_refund_1');
    expect(state.payments.get('in_1')?.refundedCents).toBe(200);
    expect(await takeRailEvent(rail, store, event('charge.dispute.created', { id: 'du_1', charge: 'ch_1', payment_intent: null }), () => 42)).toBe('risk_dispute_1');
    expect(state.payments.get('in_1')?.disputedAtMs).toBe(42);
    expect(await takeRailEvent(rail, store, event('radar.early_fraud_warning.created', { id: 'w_1', charge: 'ch_1', payment_intent: 'pi_1' }), () => 43)).toBe('risk_warning_1');
    expect(state.payments.get('in_1')).toMatchObject({ refundedCents: 200, disputedAtMs: 42, warnedAtMs: 43, amountCents: 200 });
    expect(state.standings.get('c1__u1')).toEqual(before);
  });

  it('a charge that paid no invoice of ours marks nothing', async () => {
    const { rail, store, state, laid } = await opened();
    await takeRailEvent(rail, store, completed, clock());
    laid.charges!.ch_9 = 'pi_other';
    laid.refunded = { ch_9: 5 };
    expect(await takeRailEvent(rail, store, event('charge.refunded', { id: 'ch_9', payment_intent: 'pi_other', amount_refunded: 5 }), clock())).toBe('risk_refund_0');
    expect(await takeRailEvent(rail, store, event('charge.dispute.created', { id: 'du', charge: 'ch_none', payment_intent: null }), clock())).toBe('risk_unresolved');
    // The event names an amount; the rail's charge names none: nothing is written from the event's word.
    expect(await takeRailEvent(rail, store, event('charge.refunded', { id: 'ch_1', payment_intent: 'pi_1', amount_refunded: 200 }), clock())).toBe('risk_unresolved');
    expect(state.payments.get('in_1')?.refundedCents).toBeUndefined();
  });

  it('lets pass what it does not know', async () => {
    const { rail, store } = await opened();
    expect(await takeRailEvent(rail, store, event('customer.created', { id: 'cus_1' }), clock())).toBe('ignored');
    expect(await takeRailEvent(rail, store, event('checkout.session.completed', { id: 'cs_1' }), clock())).toBe('checkout_without_subscription');
    expect((await syncPaidSubscription(rail, store, 'sub_unknown', clock())).outcome).toBe('unknown');
  });
});

describe('a year that should not begin', () => {
  const standingWorld = async (over: Partial<PaidFacts> = {}) => {
    const s = soil();
    const r = railOf({ subscriptions: { sub_1: sub('sub_1') }, invoices: { in_1: invoice('in_1', 'sub_1') } });
    await startPaidMembership(r.rail, s.store, ask());
    await takeRailEvent(r.rail, s.store, { type: 'checkout.session.completed', data: { object: { id: 'cs_1', subscription: 'sub_1', customer: 'cus_1' } } }, clock());
    Object.assign(s.state.facts, over);
    r.calls.length = 0;
    return { ...s, ...r };
  };
  const upcoming = { type: 'invoice.upcoming', data: { object: { parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_1' } } } } };

  it('renews where the membership is still offered and the being still admitted', async () => {
    const { rail, store, calls } = await standingWorld();
    expect(await takeRailEvent(rail, store, upcoming, clock())).toBe('upcoming_renews');
    expect(calls).toEqual([]);
  });

  it('ends the renewal where the community switched it off, the node did, the community is gone, or the being was let go', async () => {
    for (const over of [
      { community: { id: 'c1', lid: 'lid-c1', name: 'The House', plan: { enabled: false } } },
      { nodePlan: { enabled: false } },
      { community: null },
      { admitted: false },
    ] as Partial<PaidFacts>[]) {
      const { rail, store, calls, state } = await standingWorld(over);
      expect(await takeRailEvent(rail, store, upcoming, clock(1_800_000_000_000))).toBe('upcoming_ended');
      expect(calls[0]).toEqual({ name: 'subscriptions.update', arg: { id: 'sub_1', params: { cancel_at_period_end: true } } });
      expect(state.standings.get('c1__u1')?.membership).toMatchObject({ status: 'active', renews: false }); // the paid year is kept
    }
  });

  it('lets pass the coming renewal of a subscription this node does not know', async () => {
    const { rail, store, calls } = await standingWorld();
    const other = { type: 'invoice.upcoming', data: { object: { parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_far' } } } } };
    expect(await takeRailEvent(rail, store, other, clock())).toBe('upcoming_unknown');
    expect(calls).toEqual([]);
  });
});

describe('coming back from the payment page', () => {
  it('settles a page this node opened once the rail says it is complete, with no event heard', async () => {
    const { store, state } = soil();
    const r = railOf({ subscriptions: { sub_1: sub('sub_1') }, invoices: { in_1: invoice('in_1', 'sub_1') }, sessions: { cs_1: { status: 'open' } } });
    await startPaidMembership(r.rail, store, ask());
    expect(await refreshPaidMembership(r.rail, store, { uid: 'u1', communityId: 'c1', nowMs: clock() })).toBe('checkout_open');
    expect(state.standings.size).toBe(0);
    r.laid.sessions!.cs_1 = { status: 'complete', subscription: 'sub_1', customer: 'cus_1' };
    expect(await refreshPaidMembership(r.rail, store, { uid: 'u1', communityId: 'c1', nowMs: clock() })).toBe('checkout_written');
    expect(state.standings.get('c1__u1')?.membership.status).toBe('active');
    expect(state.payments.has('in_1')).toBe(true);
  });

  it('a page that expired unpaid is not waited for: the standing held is read again', async () => {
    const { store, state } = soil({ openSessionId: 'cs_old' });
    state.standings.set('c1__u1', standing({ status: 'ended' }, 'sub_1', 1));
    state.subscriptions.set('sub_1', { uid: 'u1', communityId: 'c1', level: 2, amountCents: 200 });
    const r = railOf({ sessions: { cs_old: { status: 'expired' } }, subscriptions: { sub_1: sub('sub_1', { status: 'canceled' }) } });
    expect(await refreshPaidMembership(r.rail, store, { uid: 'u1', communityId: 'c1', nowMs: clock() })).toBe('standing_written');
    const bare = soil({ openSessionId: 'cs_old' });
    expect(await refreshPaidMembership(r.rail, bare.store, { uid: 'u1', communityId: 'c1', nowMs: clock() })).toBe('nothing_open');
  });

  it('once settled, the page is closed in the notes and the customer is known for the payment page', async () => {
    const { store, state } = soil();
    const r = railOf({ subscriptions: { sub_1: sub('sub_1') }, invoices: { in_1: invoice('in_1', 'sub_1') }, sessions: { cs_1: { status: 'complete', subscription: 'sub_1', customer: 'cus_1' } } });
    await startPaidMembership(r.rail, store, ask());
    expect(state.facts.openSessionId).toBe('cs_1');
    await refreshPaidMembership(r.rail, store, { uid: 'u1', communityId: 'c1', nowMs: clock() });
    expect(state.facts.openSessionId).toBeNull();
    expect((await managePaidMembership(r.rail, store, { uid: 'u1', communityId: 'c1', door: door() })).ok).toBe(true);
  });

  it("asks the rail, not the browser: a return with nothing paid changes nothing", async () => {
    const { store, state } = soil();
    expect(await refreshPaidMembership(railOf().rail, store, { uid: 'u1', communityId: 'c1', nowMs: clock() })).toBe('nothing_open');
    expect(await refreshPaidMembership(null, store, { uid: 'u1', communityId: 'c1', nowMs: clock() })).toBe('no_rail');
    expect(state.standings.size).toBe(0);
  });

  it('reads a standing again when no page is open', async () => {
    const { store, state } = soil();
    state.standings.set('c1__u1', standing({}, 'sub_1', 1));
    state.subscriptions.set('sub_1', { uid: 'u1', communityId: 'c1', level: 2, amountCents: 200 });
    const r = railOf({ subscriptions: { sub_1: sub('sub_1', { cancel_at_period_end: true }) } });
    expect(await refreshPaidMembership(r.rail, store, { uid: 'u1', communityId: 'c1', nowMs: clock() })).toBe('standing_written');
    expect(state.standings.get('c1__u1')?.membership.renews).toBe(false);
  });
});

describe('a being leaves the node', () => {
  const world = () => {
    const s = soil({ customerId: 'cus_1' });
    s.state.subscriptions.set('sub_1', { uid: 'u1', communityId: 'c1', level: 2, amountCents: 200 });
    s.state.subscriptions.set('sub_old', { uid: 'u1', communityId: 'c2', level: 1, amountCents: 100 });
    s.state.subscriptions.set('sub_theirs', { uid: 'u2', communityId: 'c1', level: 1, amountCents: 100 });
    s.state.standings.set('c1__u1', standing());
    s.state.standings.set('c1__u2', standing({ id: 'c1__u2', uid: 'u2' }, 'sub_theirs'));
    s.state.payments.set('in_1', { id: 'in_1', membershipId: 'c1__u1', communityId: 'c1', uid: 'u1', level: 2, amountCents: 200, currency: 'eur', paidAtMs: 1 });
    return s;
  };

  it("ends every subscription of theirs at the rail, then forgets them; another being's stays", async () => {
    const { store, state } = world();
    const r = railOf({ subscriptions: { sub_1: sub('sub_1'), sub_old: sub('sub_old', { status: 'canceled' }), sub_theirs: sub('sub_theirs') } });
    expect(await endPaidMembershipsOf(r.rail, store, 'u1')).toEqual({ ok: true, ended: 1 });
    expect(r.calls.filter(c => c.name === 'subscriptions.cancel').map(c => c.arg)).toEqual(['sub_1']);
    expect([...state.subscriptions.keys()]).toEqual(['sub_theirs']);
    expect([...state.standings.keys()]).toEqual(['c1__u2']);
    expect(state.payments.get('in_1')).toMatchObject({ uid: '', amountCents: 200 }); // the ledger stays, unnamed
  });

  it('ends what the rail could still charge or resume: a paused one too', async () => {
    const { store } = world();
    const r = railOf({ subscriptions: { sub_1: sub('sub_1', { status: 'paused' }), sub_old: sub('sub_old', { status: 'past_due' }) } });
    expect(await endPaidMembershipsOf(r.rail, store, 'u1')).toEqual({ ok: true, ended: 2 });
  });

  it('refuses by name when there is something to end and no rail to end it at, and forgets nothing', async () => {
    const { store, state } = world();
    expect(await endPaidMembershipsOf(null, store, 'u1')).toEqual({ ok: false, refusal: 'paid_membership_leaving' });
    expect(state.subscriptions.size).toBe(3);
    expect(state.standings.size).toBe(2);
    // A page still noted as open is something to end too: it may have been paid since.
    const waiting = soil({ openSessionId: 'cs_open' });
    expect(await endPaidMembershipsOf(null, waiting.store, 'u1')).toEqual({ ok: false, refusal: 'paid_membership_leaving' });
    // One who never took a level leaves freely, rail or no rail.
    expect(await endPaidMembershipsOf(null, soil().store, 'u1')).toEqual({ ok: true, ended: 0 });
  });

  it('a page still noted as open is closed; one paid and not yet heard has its subscription ended', async () => {
    const open = soil({ openSessionId: 'cs_open' });
    const r1 = railOf({ sessions: { cs_open: { status: 'open' } } });
    expect(await endPaidMembershipsOf(r1.rail, open.store, 'u1')).toEqual({ ok: true, ended: 0 });
    expect(r1.calls.filter(c => c.name === 'checkout.expire').map(c => c.arg)).toEqual(['cs_open']);
    expect(r1.laid.sessions!.cs_open.status).toBe('expired');

    // Paid, the rail's word never heard, the being never came back: no subscription is bound here,
    // yet the one the page began is found through the page and ended.
    const paid = soil({ openSessionId: 'cs_paid' });
    const r2 = railOf({ sessions: { cs_paid: { status: 'complete', subscription: 'sub_unheard' } }, subscriptions: { sub_unheard: sub('sub_unheard') } });
    expect(await endPaidMembershipsOf(r2.rail, paid.store, 'u1')).toEqual({ ok: true, ended: 1 });
    expect(r2.calls.filter(c => c.name === 'subscriptions.cancel').map(c => c.arg)).toEqual(['sub_unheard']);

    // A page that will not close because it was paid under this hand: looked at once more, then ended.
    const raced = soil({ openSessionId: 'cs_race' });
    const r3 = railOf({ sessions: { cs_race: { status: 'open' } }, subscriptions: { sub_race: sub('sub_race') } });
    r3.rail.checkout.sessions.expire = async id => { Object.assign(r3.laid.sessions![id], { status: 'complete', subscription: 'sub_race' }); throw new Error('already complete'); };
    expect(await endPaidMembershipsOf(r3.rail, raced.store, 'u1')).toEqual({ ok: true, ended: 1 });

    // A page that will not close and is still open: the rail's failure stops the departure.
    const stuck = soil({ openSessionId: 'cs_stuck' });
    const r4 = railOf({ sessions: { cs_stuck: { status: 'open' } }, failing: { 'checkout.expire': 1 } });
    await expect(endPaidMembershipsOf(r4.rail, stuck.store, 'u1')).rejects.toThrow('rail unreachable');
    expect(stuck.state.facts.openSessionId).toBe('cs_stuck');
  });

  it('a rail that cannot be reached stops the departure, and nothing is forgotten', async () => {
    const { store, state } = world();
    const r = railOf({ subscriptions: { sub_1: sub('sub_1'), sub_old: sub('sub_old') } });
    r.rail.subscriptions.cancel = async () => { throw Object.assign(new Error('down'), { code: 'api_connection_error' }); };
    await expect(endPaidMembershipsOf(r.rail, store, 'u1')).rejects.toThrow('down');
    expect(state.standings.has('c1__u1')).toBe(true);
  });

  it('a subscription the rail no longer knows is let be, and one with nothing to end leaves freely', async () => {
    const { store } = world();
    expect(await endPaidMembershipsOf(railOf().rail, store, 'u1')).toEqual({ ok: true, ended: 0 });
    expect(await endPaidMembershipsOf(null, soil().store, 'nobody')).toEqual({ ok: true, ended: 0 });
  });
});

describe("managing: the rail's own page", () => {
  it('refuses where there is no rail or nothing to manage', async () => {
    const { store } = soil();
    expect(await managePaidMembership(null, store, { uid: 'u1', communityId: 'c1', door: door() })).toEqual({ ok: false, refusal: 'paid_membership_rail' });
    expect(await managePaidMembership(railOf().rail, store, { uid: 'u1', communityId: 'c1', door: door() })).toEqual({ ok: false, refusal: 'paid_membership_none' });
  });
  it('makes the page settings once, and opens the page for the customer the rail knows', async () => {
    const { store, state } = soil({ customerId: 'cus_1', standing: standing() });
    const { rail, calls } = railOf();
    expect(await managePaidMembership(rail, store, { uid: 'u1', communityId: 'c1', door: door('https://house.example') })).toEqual({ ok: true, url: 'https://rail.example/portal' });
    await managePaidMembership(rail, store, { uid: 'u1', communityId: 'c1', door: door('https://house.example') });
    expect(calls.map(c => c.name)).toEqual(['portal.configure', 'portal.open', 'portal.open']);
    expect(state.portal).toBe('bpc_1');
    expect(calls[1].arg).toEqual({ customer: 'cus_1', configuration: 'bpc_1', return_url: 'https://house.example/b/lid-c1?membership=back' });
  });
  it('settings the rail no longer knows are made again; a customer it does not know has nothing to manage', async () => {
    // The key now speaks for another account (or the rail's other mode): what was noted before is unknown there.
    const moved = soil({ customerId: 'cus_1', standing: standing() });
    moved.state.portal = 'bpc_old';
    const r1 = railOf({ unknownSettings: ['bpc_old'] });
    expect(await managePaidMembership(r1.rail, moved.store, { uid: 'u1', communityId: 'c1', door: door() })).toEqual({ ok: true, url: 'https://rail.example/portal' });
    expect(r1.calls.map(c => c.name)).toEqual(['portal.open', 'portal.configure', 'portal.open']);
    expect(moved.state.portal).toBe('bpc_1');
    const stranger = soil({ customerId: 'cus_gone', standing: standing() });
    const r2 = railOf({ unknownCustomers: ['cus_gone'] });
    expect(await managePaidMembership(r2.rail, stranger.store, { uid: 'u1', communityId: 'c1', door: door() })).toEqual({ ok: false, refusal: 'paid_membership_none' });
    // The rail's own failure is never read as "unknown".
    const down = soil({ customerId: 'cus_1', standing: standing() });
    const r3 = railOf();
    r3.rail.billingPortal.sessions.create = async () => { throw Object.assign(new Error('down'), { code: 'api_connection_error' }); };
    await expect(managePaidMembership(r3.rail, down.store, { uid: 'u1', communityId: 'c1', door: door() })).rejects.toThrow('down');
  });
});

describe('the review of 2026-12-13: what a failing or a changed rail must not break', () => {
  const event = (type: string, object: Record<string, unknown>) => ({ type, data: { object } });
  const mapping: RailMapping = { uid: 'u1', communityId: 'c1', level: 2, amountCents: 200 };

  it('a rail that fails while a paid page is settled leaves the page noted: no second page opens beside it', async () => {
    const { store, state } = soil();
    const r = railOf({
      sessions: { cs_1: { status: 'complete', subscription: 'sub_1', customer: 'cus_1' } },
      subscriptions: { sub_1: sub('sub_1') }, invoices: { in_1: invoice('in_1', 'sub_1') }, failing: { 'subscriptions.retrieve': 1 },
    });
    await startPaidMembership(r.rail, store, ask());
    await expect(takeRailEvent(r.rail, store, event('checkout.session.completed', { id: 'cs_1', subscription: 'sub_1', customer: 'cus_1' }), clock())).rejects.toThrow('rail unreachable');
    expect(state.standings.size).toBe(0);
    expect(state.facts.openSessionId).toBe('cs_1'); // paid, not yet settled: still the open page
    // Asked again before the rail tells it again: the paid page is found and settled, nothing new is opened.
    expect(await startPaidMembership(r.rail, store, ask())).toEqual({ ok: false, refusal: 'paid_membership_standing' });
    expect(r.calls.filter(c => c.name === 'checkout.create').length).toBe(1);
    expect(state.standings.get('c1__u1')?.membership.status).toBe('active');
    expect(state.facts.openSessionId).toBeNull();
  });

  it('a late word about an earlier page does not close the page noted since', async () => {
    const { store, state } = soil();
    const r = railOf({ sessions: { cs_1: { status: 'open' } }, subscriptions: { sub_1: sub('sub_1', { status: 'incomplete_expired', latest_invoice: null }) } });
    await startPaidMembership(r.rail, store, ask());
    await startPaidMembership(r.rail, store, ask());
    expect(state.facts.openSessionId).toBe('cs_2');
    expect(await takeRailEvent(r.rail, store, event('checkout.session.completed', { id: 'cs_1', subscription: 'sub_1', customer: 'cus_1' }), clock())).toBe('checkout_never');
    expect(state.facts.openSessionId).toBe('cs_2');
  });

  it('one who never stood is given no ended record', async () => {
    const ended = standing({ status: 'ended', renews: false });
    expect(paidSettle(null, ended)).toEqual({ skip: 'never' });
    expect(paidSettle(null, standing({ status: 'past_due' }))).toHaveProperty('write');
    expect(paidSettle(standing(), { ...ended, readAtMs: 2000 })).toHaveProperty('write'); // one who stood is told it is over
    // A first payment that was never made:
    const { store, state } = soil();
    state.subscriptions.set('sub_1', mapping);
    const r = railOf({ subscriptions: { sub_1: sub('sub_1', { status: 'incomplete_expired' }) } });
    expect((await syncPaidSubscription(r.rail, store, 'sub_1', clock())).outcome).toBe('never');
    expect(state.standings.size).toBe(0);
  });

  it('a subscription the rail no longer knows is read as over, never left standing', async () => {
    const { store, state } = soil();
    state.subscriptions.set('sub_1', mapping);
    state.standings.set('c1__u1', standing());
    expect((await syncPaidSubscription(railOf().rail, store, 'sub_1', clock())).outcome).toBe('written');
    expect(state.standings.get('c1__u1')?.membership).toMatchObject({ status: 'ended', renews: false, sinceMs: 1000 });
    // The rail's own failure is not "unknown": it is thrown, and what stands is left as it was.
    const again = soil();
    again.state.subscriptions.set('sub_1', mapping);
    again.state.standings.set('c1__u1', standing());
    const down = railOf({ subscriptions: { sub_1: sub('sub_1') }, failing: { 'subscriptions.retrieve': 1 } });
    await expect(syncPaidSubscription(down.rail, again.store, 'sub_1', clock())).rejects.toThrow('rail unreachable');
    expect(again.state.standings.get('c1__u1')?.membership.status).toBe('active');
  });

  it('what is over here is asked of the rail before another page opens: resumed there, it stands; held open there, it is ended first', async () => {
    const over = () => { const s = soil({ customerId: 'cus_1' }); s.state.subscriptions.set('sub_1', mapping); s.state.standings.set('c1__u1', standing({ status: 'ended', renews: false })); return s; };
    // Over in this node's record, paid and standing at the rail (its word was missed): no second charge.
    const resumed = over();
    const r1 = railOf({ subscriptions: { sub_1: sub('sub_1') } });
    expect(await startPaidMembership(r1.rail, resumed.store, ask())).toEqual({ ok: false, refusal: 'paid_membership_standing' });
    expect(r1.calls.some(c => c.name === 'subscriptions.cancel' || c.name === 'checkout.create')).toBe(false);
    expect(resumed.state.standings.get('c1__u1')?.membership.status).toBe('active');
    // Unpaid (or paused) at the rail: over in this law's words, yet it could charge again. Ended there, then the page.
    for (const status of ['unpaid', 'paused']) {
      const held = over();
      const r2 = railOf({ subscriptions: { sub_1: sub('sub_1', { status }) } });
      expect((await startPaidMembership(r2.rail, held.store, ask())).ok).toBe(true);
      const names = r2.calls.map(c => c.name);
      expect(names.indexOf('subscriptions.cancel')).toBeGreaterThan(-1);
      expect(names.indexOf('subscriptions.cancel')).toBeLessThan(names.indexOf('checkout.create'));
    }
    // Truly over at the rail, or unknown to it: nothing to end, the page opens.
    for (const laid of [{ subscriptions: { sub_1: sub('sub_1', { status: 'canceled' }) } }, {}]) {
      const gone = over();
      const r3 = railOf(laid);
      expect((await startPaidMembership(r3.rail, gone.store, ask())).ok).toBe(true);
      expect(r3.calls.some(c => c.name === 'subscriptions.cancel')).toBe(false);
    }
    // A rail that cannot end the old one opens no page beside it.
    const stuck = over();
    const r4 = railOf({ subscriptions: { sub_1: sub('sub_1', { status: 'unpaid' }) } });
    r4.rail.subscriptions.cancel = async () => { throw new Error('rail down'); };
    await expect(startPaidMembership(r4.rail, stuck.store, ask())).rejects.toThrow('rail down');
    expect(r4.calls.some(c => c.name === 'checkout.create')).toBe(false);
  });

  it('a customer the rail no longer knows is not asked for again: the page opens for a new one', async () => {
    const { store } = soil({ customerId: 'cus_gone' });
    const r = railOf({ unknownCustomers: ['cus_gone'] });
    expect((await startPaidMembership(r.rail, store, ask())).ok).toBe(true);
    const asked = r.calls.filter(c => c.name === 'checkout.create').map(c => (c.arg as { customer?: string }).customer);
    expect(asked).toEqual(['cus_gone', undefined]);
  });

  it('coming back: a noted page the rail no longer knows is passed over, and what stands is read', async () => {
    const bare = soil({ openSessionId: 'cs_gone' });
    expect(await refreshPaidMembership(railOf().rail, bare.store, { uid: 'u1', communityId: 'c1', nowMs: clock() })).toBe('nothing_open');
    const held = soil({ openSessionId: 'cs_gone' });
    held.state.subscriptions.set('sub_1', mapping);
    held.state.standings.set('c1__u1', standing());
    const r = railOf({ subscriptions: { sub_1: sub('sub_1', { status: 'canceled' }) } });
    expect(await refreshPaidMembership(r.rail, held.store, { uid: 'u1', communityId: 'c1', nowMs: clock() })).toBe('standing_written');
    expect(held.state.standings.get('c1__u1')?.membership.status).toBe('ended');
  });
});

describe('the way back reaches the page that asks the rail', () => {
  it("the door's tidied address still says where the being came from, and whose door it is", () => {
    const params = paidCheckoutParams({ productId: 'p', amountCents: 100, origin: 'https://lightseed.example', communityLid: '019ea86e-aaaa-7bbb-8ccc-0123456789ab', customerId: null, nowMs: 0 });
    for (const [url, said] of [[params.success_url, 'paid'], [params.cancel_url, 'left']] as const) {
      const arrived = new URL(url);
      const lid = lidFromPath(arrived.pathname);
      expect(lid).toBe('019ea86e-aaaa-7bbb-8ccc-0123456789ab');
      const tidied = new URL(beingPath(lid!) + paidReturnQuery(arrived.search), arrived.origin);
      expect(paidReturnOf(tidied.search)).toBe(said);
      expect(lidFromPath(tidied.pathname)).toBe(lid);
    }
  });
  // No suite walks the shell itself, and the review of 2026-12-13 found the door dropping the
  // word before the community's page was drawn (no thanks, no asking of the rail, no standing
  // where the rail's own word is late). Until a shell walk exists, the door's line is held here.
  it('the shell door carries the word across when it tidies /b/<lid>', () => {
    const door = readFileSync(new URL('../src/hooks/useDoorArrivals.ts', import.meta.url), 'utf8');
    expect(door).toContain('beingPath(lid) + paidReturnQuery(window.location.search)');
    expect(door).not.toMatch(/replaceState\([^)]*beingPath\(lid\)\)/);
  });
  it('a year that ran out with no word heard is a reason to ask the rail again; an ended one is not', () => {
    const m = { status: 'active' as const, periodEndMs: 5000 };
    expect(paidYearRanOut(m, 5001)).toBe(true);
    expect(paidYearRanOut(m, 5000)).toBe(false);
    expect(paidYearRanOut({ status: 'past_due', periodEndMs: 5000 }, 9000)).toBe(true);
    expect(paidYearRanOut({ status: 'ended', periodEndMs: 5000 }, 9000)).toBe(false);
    expect(paidYearRanOut({ status: 'active', periodEndMs: 0 }, 9000)).toBe(false);
    expect(paidYearRanOut(null, 9000)).toBe(false);
  });
});

describe('what the level offers in the shell: trees to guard', () => {
  it("offers living lifetrees the open door takes, not one's own, not one already guarded", () => {
    const trees = [
      { id: 'open', anchorUid: 'k', visibility: 'public' },
      { id: 'mine', anchorUid: 'u1', visibility: 'public' },
      { id: 'guarded', anchorUid: 'k', visibility: 'public' },
      { id: 'private', anchorUid: 'k', visibility: 'private' },
      { id: 'secret', anchorUid: 'k', treeType: 'SECRET' },
      { id: 'bed', anchorUid: 'k', treeType: 'BED', visibility: 'public' },
      { id: 'nature', anchorUid: 'k', isNature: true, visibility: 'public' },
      { id: 'gone', anchorUid: 'k', visibility: 'public', dissolvedAt: '2026-12-01T00:00:00.000Z' },
      { id: 'gone-origin', anchorUid: 'k', visibility: 'public', dissolvedAt: { seconds: 1_700_000_000 } },
      { id: 'unreadable', anchorUid: 'k', visibility: 'public', dissolvedAt: true },
      { id: 'living', anchorUid: 'k', visibility: 'public', dissolvedAt: null, treeType: 'LIFETREE' },
    ];
    expect(treesOfferedToGuard(trees, 'u1', new Set(['guarded'])).map(t => t.id)).toEqual(['open', 'living']);
  });
});

describe("the node's door for the paid membership", () => {
  it('admits the five asks with the community\'s id, and at the taking the level; nothing else rides along', () => {
    for (const action of ['manage', 'refresh', 'mine', 'of_community'])
      expect(seedPaidCommand({ action, communityId: 'c1' })).toEqual({ action, communityId: 'c1' });
    expect(seedPaidCommand({ action: 'start', communityId: 'c1', level: 2 })).toEqual({ action: 'start', communityId: 'c1', level: 2 });
    expect(seedPaidCommand({ action: 'start', communityId: 'c1', level: 9 })).toEqual({ action: 'start', communityId: 'c1', level: 9 }); // WHICH level is the law's to refuse by name
    for (const bad of [
      null, 'start', [], {}, { action: 'start', communityId: 'c1' }, { action: 'start', communityId: 'c1', level: '2' }, { action: 'start', communityId: 'c1', level: 1.5 },
      { action: 'start', communityId: 'c1', level: 2, amountCents: 1 },   // no amount is ever the asker's
      { action: 'start', communityId: 'c1', level: 2, uid: 'someone' },    // nor is the being
      { action: 'mine', communityId: 'c1', level: 2 }, { action: 'mine', communityId: 'c1', uid: 'someone' },
      { action: 'mine' }, { action: 'mine', communityId: '' }, { action: 'mine', communityId: 'x/y' }, { action: 'mine', communityId: 'c1__someone' },
      { action: 'mine', communityId: 'x'.repeat(129) }, { action: 'settle', communityId: 'c1' }, { action: 'webhook', communityId: 'c1' },
    ]) expect(seedPaidCommand(bad)).toBeNull();
  });

  it('is asked signed in by POST alone; the rail\'s word comes by POST with no bearer read', () => {
    expect(seedRequest('POST', '/v1/membership/command', 'Bearer x', true)).toEqual({ kind: 'paidCommand' });
    expect(seedRequest('POST', '/v1/membership/command', null, false)).toMatchObject({ status: 401 });
    expect(seedRequest('GET', '/v1/membership/command', 'Bearer x', true)).toMatchObject({ status: 405 });
    expect(seedRequest('POST', '/v1/stripe/webhook', null, false)).toEqual({ kind: 'railWebhook' });
    expect(seedRequest('POST', '/v1/stripe/webhook', 'Bearer x', true)).toEqual({ kind: 'railWebhook' });
    for (const method of ['GET', 'PUT', 'DELETE']) expect(seedRequest(method, '/v1/stripe/webhook', null, false)).toMatchObject({ status: 405 });
    expect(seedRequest('POST', '/v1/stripe/webhook?x=1', null, false)).not.toEqual({ kind: 'railWebhook' });
  });
});

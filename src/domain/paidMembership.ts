import type { DomainKey } from './words';
import { isLivingLifetree, treeTakesOpenGuard } from './guardianship';
import { dissolvedAtMsOf } from './dissolution';

// PAID MEMBERSHIP (ring 2026-12-13, "A membership is paid on its own rail"). A being a community
// has already admitted may stand with it at one of three levels, paid once a year through the
// payment rail (Stripe). Money stays on its own rail: the payment kindles no light, opens no
// door and closes none. What the level brings in the shell is an invitation: trees of the
// community to guard, whose witnessed care kindles light as it always did (domain/light).
//
// Plain contract.
// Guaranteed: the amount charged is the one THIS law reads from the node's plan and the
//   community's override (paidPlanOf), never a number the browser sent; a level is taken only by
//   one the community admitted and only where both the node and the community switched it on
//   (paidStartRefusal); a membership record is written from the rail's own subscription, read
//   fresh at each event, never from the browser's return (takeRailEvent); a later reading never
//   yields to an earlier one, and a standing membership never yields to another subscription
//   (paidSettle); the rail is sent nothing about the person: no name, no address, no id of ours;
//   a year is not renewed where the membership was switched off or the being is no longer
//   admitted, when the rail announces the renewal (the 'upcoming' step); a being who leaves the
//   node is not charged again (endPaidMembershipsOf, called by each soil's departure).
// Not guaranteed: that the rail announces a renewal at all (its own setting: without that word a
//   switched-off membership renews until someone ends it at the rail); that a payment reaches
//   anyone but the rail's account holder (shares are a later ring); that a level's list of offers is kept (it is the community's word); a refund or
//   a dispute changes the payment's record, not the membership; a change of level (the member
//   ends one and takes another); taxes (the account holder's own matter).
// Enforced by tests/paidMembership.test.ts, the origin's rules and the node's migration 083.

export const PAID_LEVELS = [1, 2, 3] as const;
export type PaidLevel = (typeof PAID_LEVELS)[number];
export const PAID_CURRENCY = 'eur';
export const PAID_INTERVAL = 'year';
export const PAID_MIN_CENTS = 50;          // the rail's floor for a charge in euros
export const PAID_MAX_CENTS = 1_000_000;   // ten thousand a year: a ceiling against a slipped digit
export const PAID_DEFAULT_CENTS: Readonly<Record<PaidLevel, number>> = { 1: 100, 2: 300, 3: 700 };
export const PAID_OFFERS_MAX_CHARS = 1200; // the whole list as the keeper wrote it, one offer a line
export const PAID_OFFERS_MAX_LINES = 12;
export const PAID_OFFER_MAX_CHARS = 160;
export const PAID_RECEIVER_MAX = 120;
// A label the rail shows beside its own sessions, so this door can be told from another's.
export const PAID_INTEGRATION = 'lightseed-membership-kqzvhwpn';
export const PAID_CHECKOUT_MINUTES = 60;

export const isPaidLevel = (v: unknown): v is PaidLevel => v === 1 || v === 2 || v === 3;

// What a level offers when its keeper wrote no list of their own: keys, so every tongue says it.
// NO LINE HERE SPEAKS OF LIGHT: these lists stand under an amount in euros, and light is never
// shown beside currency (ring 2026-07-19). Light is spoken of where the trees are offered, with
// no amount in sight.
export const PAID_DEFAULT_OFFER_KEYS: Readonly<Record<PaidLevel, readonly DomainKey[]>> = {
  1: ['paid_offer_guard', 'paid_offer_resources'],
  2: ['paid_offer_all_of_1', 'paid_offer_gift_night'],
  3: ['paid_offer_all_of_2', 'paid_offer_tree', 'paid_offer_founder'],
};

// ── The plan: the node's default, a community's override ──────────────────────────────────
export interface PaidLevelPlan { amountCents: number; offers: string } // offers '' = the default list
export interface PaidPlan { enabled: boolean; levels: Record<PaidLevel, PaidLevelPlan> }

const clip = (text: string, max: number): string => {
  let out = '';
  for (const char of text) { if (out.length + char.length > max) break; out += char; }
  return out;
};
const validCents = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= PAID_MIN_CENTS && v <= PAID_MAX_CENTS;
const offersText = (v: unknown): string => (typeof v === 'string' ? clip(v, PAID_OFFERS_MAX_CHARS).trim() : '');
const levelRaw = (raw: unknown, level: PaidLevel): { amountCents?: unknown; offers?: unknown } => {
  const levels = (raw as { levels?: unknown } | null | undefined)?.levels;
  const one = levels && typeof levels === 'object' ? (levels as Record<string, unknown>)[String(level)] : null;
  return one && typeof one === 'object' ? (one as { amountCents?: unknown; offers?: unknown }) : {};
};

// The node's plan as its keeper set it (config/membership); anything unsound falls to the birth values.
export const nodePaidPlanOf = (raw: unknown): PaidPlan => {
  const levels = {} as Record<PaidLevel, PaidLevelPlan>;
  for (const level of PAID_LEVELS) {
    const one = levelRaw(raw, level);
    levels[level] = { amountCents: validCents(one.amountCents) ? one.amountCents : PAID_DEFAULT_CENTS[level], offers: offersText(one.offers) };
  }
  return { enabled: (raw as { enabled?: unknown } | null | undefined)?.enabled === true, levels };
};

// What stands at ONE community: on only where the node AND the community said so; each amount
// and each list the community's own where it wrote a sound one, the node's otherwise.
export const paidPlanOf = (nodeRaw: unknown, communityRaw: unknown): PaidPlan => {
  const node = nodePaidPlanOf(nodeRaw);
  const levels = {} as Record<PaidLevel, PaidLevelPlan>;
  for (const level of PAID_LEVELS) {
    const own = levelRaw(communityRaw, level);
    levels[level] = {
      amountCents: validCents(own.amountCents) ? own.amountCents : node.levels[level].amountCents,
      offers: offersText(own.offers) || node.levels[level].offers,
    };
  }
  return { enabled: node.enabled && (communityRaw as { enabled?: unknown } | null | undefined)?.enabled === true, levels };
};

// What a keeper's form may store: only sound values, nothing else riding along. An amount left
// out means "the default"; `null` when nothing sound was written at all.
export const paidPlanDraft = (draft: { enabled: boolean; levels: Partial<Record<PaidLevel, { amountCents?: number | null; offers?: string }>> }):
  { enabled: boolean; levels: Record<string, { amountCents?: number; offers?: string }> } => {
  const levels: Record<string, { amountCents?: number; offers?: string }> = {};
  for (const level of PAID_LEVELS) {
    const one = draft.levels[level] ?? {};
    const text = offersText(one.offers);
    levels[String(level)] = { ...(validCents(one.amountCents) ? { amountCents: one.amountCents } : {}), ...(text ? { offers: text } : {}) };
  }
  return { enabled: draft.enabled === true, levels };
};

// A list as lines: one offer a line, empty lines dropped, each clipped by whole characters.
export const paidOffersOf = (text: unknown): string[] =>
  (typeof text === 'string' ? text : '').split(/\r?\n/).map(line => clip(line.trim(), PAID_OFFER_MAX_CHARS)).filter(Boolean).slice(0, PAID_OFFERS_MAX_LINES);

// Euros from a form field ("1", "2,50", "3.5") to whole cents, or null when it is not an amount this law takes.
export const paidCentsOf = (text: unknown): number | null => {
  const m = /^\s*(\d{1,5})(?:[.,](\d{1,2}))?\s*$/.exec(typeof text === 'string' ? text : typeof text === 'number' ? String(text) : '');
  if (!m) return null;
  const cents = Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0') || 0);
  return validCents(cents) ? cents : null;
};
export const paidEurosOf = (cents: number): string => (cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2));

// Who receives: the legal body the node's charter names (charter.money.receiver). No name, no rail.
export const paidReceiverOf = (charter: { money?: { receiver?: unknown } | null } | null | undefined): string => {
  const name = charter?.money?.receiver;
  return typeof name === 'string' ? clip(name.trim(), PAID_RECEIVER_MAX) : '';
};

// ── The standing ──────────────────────────────────────────────────────────────────────────
export type PaidStatus = 'active' | 'past_due' | 'ended';
export interface PaidMembership {
  id: string;            // communityId__uid: one standing per being per community lives in the id
  communityId: string;
  uid: string;
  level: PaidLevel;
  status: PaidStatus;
  amountCents: number;
  currency: string;
  periodEndMs: number;   // when the paid year ends (0 when the rail named none)
  renews: boolean;       // false once the member told the rail to stop at the year's end
  sinceMs: number;       // the first time this standing was written; kept across renewals
  updatedAtMs: number;
}
export interface PaidPayment {
  id: string;            // the rail's invoice id: one record per paid invoice lives in the id
  membershipId: string;
  communityId: string;
  uid: string;
  level: PaidLevel;
  amountCents: number;
  currency: string;
  paidAtMs: number;
  refundedCents?: number;
  disputedAtMs?: number;
  warnedAtMs?: number;
}

export const paidMembershipId = (communityId: string, uid: string): string => `${communityId}__${uid}`;
// Standing = the rail has not ended it. A year that ran out without the rail's word is not ended here:
// the hand that needs to know asks the rail again (startPaidMembership does).
export const paidStands = (m: Pick<PaidMembership, 'status'> | null | undefined): boolean => !!m && m.status !== 'ended';

// A standing whose year ran out with no word of renewal or ending heard since: what the node holds
// may be older than the rail's truth, so the rail is asked again (the shell does, once per visit).
export const paidYearRanOut = (m: Pick<PaidMembership, 'status' | 'periodEndMs'> | null | undefined, nowMs: number): boolean =>
  !!m && paidStands(m) && m.periodEndMs > 0 && m.periodEndMs < nowMs;

export type PaidRefusal =
  | 'paid_membership_rail'      // this node has no rail, or its charter names no receiver
  | 'paid_membership_off'       // the node or the community has not switched it on
  | 'paid_membership_door'      // the community has not admitted this being
  | 'paid_membership_level'     // not one of the three
  | 'paid_membership_standing'  // one stands already
  | 'paid_membership_pending'   // a payment made here is still being confirmed at the rail
  | 'paid_membership_none'      // nothing to manage
  | 'paid_membership_leaving';  // a being cannot leave yet: what they pay for could not be ended at the rail

export const paidStartRefusal = (f: {
  railReady: boolean; receiver: string; plan: PaidPlan; level: unknown; admitted: boolean; standing: Pick<PaidMembership, 'status'> | null;
}): PaidRefusal | null => {
  if (!f.railReady || !f.receiver) return 'paid_membership_rail';
  if (!f.plan.enabled) return 'paid_membership_off';
  if (!isPaidLevel(f.level)) return 'paid_membership_level';
  if (!f.admitted) return 'paid_membership_door';
  if (paidStands(f.standing)) return 'paid_membership_standing';
  return null;
};

// ── The rail's own shapes, read narrowly (the node asks the rail again rather than trust a payload) ──
type Ref = string | { id?: unknown } | null | undefined;
const idOf = (ref: Ref): string | null => (typeof ref === 'string' ? ref || null : ref && typeof ref.id === 'string' && ref.id ? ref.id : null);
const secondsMs = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v * 1000) : 0);

export interface RailSubscription {
  id: string;
  status: string;
  cancel_at_period_end?: boolean | null;
  cancel_at?: number | null;
  customer?: Ref;
  latest_invoice?: Ref;
  items?: { data?: { current_period_end?: number | null }[] | null } | null;
}
export interface RailInvoice {
  id: string;
  status?: string | null;
  amount_paid?: number | null;
  currency?: string | null;
  created?: number | null;
  status_transitions?: { paid_at?: number | null } | null;
  parent?: { type?: string | null; subscription_details?: { subscription?: Ref } | null } | null;
}

// The rail's status in this law's three words; null = not a standing yet (the first payment is still open).
export const paidStatusOf = (status: unknown): PaidStatus | null =>
  status === 'active' || status === 'trialing' ? 'active'
    : status === 'past_due' ? 'past_due'
      : status === 'incomplete' ? null
        : 'ended';

export const paidStateOf = (sub: RailSubscription): { status: PaidStatus; renews: boolean; periodEndMs: number } | null => {
  const status = paidStatusOf(sub.status);
  if (!status) return null;
  const ends = (sub.items?.data ?? []).map(item => secondsMs(item?.current_period_end));
  const periodEndMs = Math.max(0, ...ends) || secondsMs(sub.cancel_at);
  return { status, periodEndMs, renews: status === 'active' && sub.cancel_at_period_end !== true && !sub.cancel_at };
};

export const invoiceSubscriptionId = (invoice: RailInvoice): string | null =>
  invoice.parent?.type === 'subscription_details' ? idOf(invoice.parent.subscription_details?.subscription) : null;

// Whose standing a subscription is: written by this node when it opened the checkout, never read from the rail.
export interface RailMapping { uid: string; communityId: string; level: PaidLevel; amountCents: number }

export const paidPaymentOf = (invoice: RailInvoice, mapping: RailMapping): PaidPayment | null => {
  const amount = invoice.amount_paid;
  if (invoice.status !== 'paid' || typeof amount !== 'number' || !Number.isInteger(amount) || amount < 0) return null;
  return {
    id: invoice.id,
    membershipId: paidMembershipId(mapping.communityId, mapping.uid),
    communityId: mapping.communityId, uid: mapping.uid, level: mapping.level,
    amountCents: amount,
    currency: typeof invoice.currency === 'string' && invoice.currency ? invoice.currency : PAID_CURRENCY,
    paidAtMs: secondsMs(invoice.status_transitions?.paid_at) || secondsMs(invoice.created),
  };
};

// What an event of the rail asks of this node. Only ids are taken from the payload.
export type RailStep =
  | { kind: 'checkout'; sessionId: string; subscriptionId: string | null; customerId: string | null }
  | { kind: 'subscription'; subscriptionId: string }
  | { kind: 'invoice'; invoiceId: string }
  | { kind: 'upcoming'; subscriptionId: string }
  | { kind: 'risk'; what: 'refund' | 'dispute' | 'warning'; chargeId: string | null; paymentIntentId: string | null }
  | { kind: 'ignore' };

export const RAIL_EVENTS = [
  'checkout.session.completed', 'checkout.session.async_payment_succeeded',
  'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted',
  'customer.subscription.paused', 'customer.subscription.resumed',
  'invoice.paid', 'invoice.payment_failed', 'invoice.upcoming',
  'charge.refunded', 'charge.dispute.created', 'radar.early_fraud_warning.created',
] as const;

export const railStepOf = (event: { type?: unknown; data?: { object?: unknown } | null } | null | undefined): RailStep => {
  const type = typeof event?.type === 'string' ? event.type : '';
  const o = (event?.data?.object && typeof event.data.object === 'object' ? event.data.object : {}) as Record<string, unknown>;
  const id = typeof o.id === 'string' ? o.id : '';
  if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded')
    return id ? { kind: 'checkout', sessionId: id, subscriptionId: idOf(o.subscription as Ref), customerId: idOf(o.customer as Ref) } : { kind: 'ignore' };
  if (type.startsWith('customer.subscription.')) return id ? { kind: 'subscription', subscriptionId: id } : { kind: 'ignore' };
  if (type === 'invoice.paid' || type === 'invoice.payment_failed') return id ? { kind: 'invoice', invoiceId: id } : { kind: 'ignore' };
  if (type === 'invoice.upcoming') { // a coming invoice has no id yet: only the subscription it will renew is read
    const subscriptionId = invoiceSubscriptionId(o as unknown as RailInvoice);
    return subscriptionId ? { kind: 'upcoming', subscriptionId } : { kind: 'ignore' };
  }
  if (type === 'charge.refunded') return { kind: 'risk', what: 'refund', chargeId: id || null, paymentIntentId: idOf(o.payment_intent as Ref) };
  if (type === 'charge.dispute.created' || type === 'radar.early_fraud_warning.created')
    return { kind: 'risk', what: type === 'charge.dispute.created' ? 'dispute' : 'warning', chargeId: idOf(o.charge as Ref), paymentIntentId: idOf(o.payment_intent as Ref) };
  return { kind: 'ignore' };
};

// ── Settling a reading into the record ────────────────────────────────────────────────────
// What the node holds beside the readable record: which subscription the standing rests on and
// when the rail was last read for it.
export interface RailStanding { membership: PaidMembership; subscriptionId: string; readAtMs: number }

// One reading of the rail, judged against what is held. A reading older than the one held is
// dropped; a standing membership is never overwritten by ANOTHER subscription (two checkouts
// that both completed: the second is left for a human, named 'foreign'); the first moment is kept.
// One who never stood is given no ended record ('never': a first payment that was never made,
// a subscription the rail no longer knows): nothing began, so nothing is written as over.
export const paidSettle = (held: RailStanding | null, read: RailStanding): { write: RailStanding } | { skip: 'stale' | 'foreign' | 'never' } => {
  if (!held && !paidStands(read.membership)) return { skip: 'never' };
  if (held) {
    if (held.subscriptionId === read.subscriptionId) {
      if (held.readAtMs > read.readAtMs) return { skip: 'stale' };
    } else if (paidStands(held.membership)) return { skip: 'foreign' };
  }
  const sinceMs = held ? Math.min(held.membership.sinceMs, read.membership.sinceMs) : read.membership.sinceMs;
  return { write: { ...read, membership: { ...read.membership, sinceMs } } };
};

// ── The rail's keys, told from a placeholder ───────────────────────────────────────────────
// A soil may be deployed before its keeper holds an account at the rail: whatever stands in the
// key's place then (nothing, or a placeholder) is not a key, and the rail is not ready.
export const isRailKey = (v: unknown): v is string => typeof v === 'string' && /^(sk|rk)_(test|live)_[A-Za-z0-9]{8,}$/.test(v);
export const isRailHookSecret = (v: unknown): v is string => typeof v === 'string' && /^whsec_[A-Za-z0-9+/=_-]{8,}$/.test(v);

// ── The return from the rail's page: only to one of this node's own doors ──────────────────
// Where the being stood when they asked (`asked`, the request's own origin), held against the
// hostnames the charter names and the community's proved doors; anything else is the node's door.
export interface PaidDoor { asked: unknown; hosts: readonly string[]; fallback: string; allowLocal?: boolean }
export const paidReturnOrigin = (asked: unknown, hosts: readonly string[], fallback: string, allowLocal = false): string => {
  try {
    const url = new URL(typeof asked === 'string' ? asked : '');
    const host = url.hostname.toLowerCase();
    if (url.protocol === 'https:' && hosts.map(h => h.toLowerCase()).includes(host)) return url.origin;
    if (allowLocal && (host === 'localhost' || host === '127.0.0.1')) return url.origin;
  } catch { /* not an address */ }
  return fallback;
};

// What the address says when a being comes back from the rail's page (`?membership=paid|left`).
// It says only where they came from: whether anything was paid is asked of the node, which asks the rail.
export const PAID_RETURN_PARAM = 'membership';
export type PaidReturn = 'paid' | 'left' | 'back'; // from the payment page paid, or left unpaid; back from the page where a standing is managed
export const paidReturnOf = (search: string): PaidReturn | null => {
  const said = new URLSearchParams(search).get(PAID_RETURN_PARAM);
  return said === 'paid' || said === 'left' || said === 'back' ? said : null;
};
// THE WORD OF THE WAY BACK, kept: a door that tidies its own address (the shell normalizes
// /b/<lid> before the being's page is drawn) carries this and nothing else of the query across,
// or the page that should ask the rail never learns the being came back.
export const paidReturnQuery = (search: string): string => {
  const said = paidReturnOf(search);
  return said ? `?${PAID_RETURN_PARAM}=${said}` : '';
};

const safeId = (id: string): string => id.replace(/[^A-Za-z0-9_-]/g, '-');
export const railProductId = (communityId: string, level: PaidLevel): string => `lsm_${safeId(communityId)}_${level}`;
export const railProductName = (communityName: string, level: PaidLevel): string =>
  `${clip((communityName || '').trim() || 'Community', 180)}: membership, level ${level}`;

export interface CheckoutAsk {
  productId: string; amountCents: number; origin: string; communityLid: string; customerId: string | null; nowMs: number;
}
// The one request this node makes to open a payment page. No name, address or id of the being is in it.
export const paidCheckoutParams = (a: CheckoutAsk) => ({
  mode: 'subscription' as const,
  line_items: [{ quantity: 1, price_data: { currency: PAID_CURRENCY, unit_amount: a.amountCents, recurring: { interval: PAID_INTERVAL }, product: a.productId } }],
  success_url: `${a.origin}/b/${encodeURIComponent(a.communityLid)}?${PAID_RETURN_PARAM}=paid`,
  cancel_url: `${a.origin}/b/${encodeURIComponent(a.communityLid)}?${PAID_RETURN_PARAM}=left`,
  expires_at: Math.floor(a.nowMs / 1000) + PAID_CHECKOUT_MINUTES * 60,
  integration_identifier: PAID_INTEGRATION,
  ...(a.customerId ? { customer: a.customerId } : {}),
});

export const PAID_PORTAL_FEATURES = {
  subscription_cancel: { enabled: true, mode: 'at_period_end' },
  payment_method_update: { enabled: true },
  invoice_history: { enabled: true },
} as const;

// ── The hands, lent: the rail's client and the soil's store ───────────────────────────────
// Both soils hand this law the same two things — the rail's client (the official SDK, or a
// stand-in under test) and a store over their own soil — so the order of the steps is one law.
export interface RailClient {
  products: { retrieve(id: string): Promise<{ id: string }>; create(params: object): Promise<{ id: string }> };
  checkout: { sessions: {
    create(params: object): Promise<{ id: string; url?: string | null }>;
    retrieve(id: string): Promise<{ id: string; status?: string | null; subscription?: Ref; customer?: Ref }>;
    expire(id: string): Promise<unknown>;
  } };
  billingPortal: {
    configurations: { create(params: object): Promise<{ id: string }> };
    sessions: { create(params: object): Promise<{ url: string }> };
  };
  subscriptions: {
    retrieve(id: string): Promise<RailSubscription>;
    update(id: string, params: object): Promise<unknown>;
    cancel(id: string): Promise<unknown>;
  };
  invoices: { retrieve(id: string): Promise<RailInvoice> };
  invoicePayments: { list(params: object): Promise<{ data: { id?: string; invoice?: Ref }[]; has_more?: boolean }> };
  charges: { retrieve(id: string): Promise<{ id: string; payment_intent?: Ref; amount_refunded?: number | null }> };
}

export interface PaidFacts {
  nodePlan: unknown;                                                   // config/membership as stored
  community: { id: string; lid: string; name: string; plan: unknown; doors?: readonly string[] } | null; // doors: its proved hostnames
  admitted: boolean;                                                   // holds the community's member link, or keeps it
  standing: RailStanding | null;
  customerId: string | null;                                           // the rail's customer for this being, once one exists
  openSessionId: string | null;                                        // a payment page opened and not yet settled
}
export interface RailStore {
  facts(uid: string, communityId: string): Promise<PaidFacts>;
  noteCheckout(note: RailMapping & { sessionId: string; atMs: number }): Promise<void>;
  checkoutOf(sessionId: string): Promise<RailMapping | null>;
  subscriptionOf(subscriptionId: string): Promise<RailMapping | null>;
  // Binds the subscription to its standing and remembers the rail's customer for the being.
  bindSubscription(subscriptionId: string, customerId: string | null, mapping: RailMapping): Promise<void>;
  // The page is settled: it is no longer the open one of its standing (if it still is the one noted).
  closePage(sessionId: string, mapping: RailMapping): Promise<void>;
  openPagesOf(uid: string): Promise<string[]>;       // every page still noted as open for the being
  settle(membershipId: string, judge: (held: RailStanding | null) => RailStanding | null): Promise<void>;
  savePayment(payment: PaidPayment): Promise<void>;
  markPayment(invoiceId: string, patch: Pick<PaidPayment, 'refundedCents' | 'disputedAtMs' | 'warnedAtMs'>): Promise<void>;
  portalConfig(): Promise<string | null>;
  savePortalConfig(id: string): Promise<void>;
  subscriptionsOf(uid: string): Promise<string[]>;   // every subscription this node ever bound for the being
  forget(uid: string): Promise<void>;                // the being's standings and the rail's ids for them; payments stay, unnamed
}

const railCode = (e: unknown): string => String((e as { code?: unknown } | null)?.code ?? '');
const railMissing = (e: unknown): boolean => railCode(e) === 'resource_missing' || (e as { statusCode?: unknown } | null)?.statusCode === 404;
// The rail's two final words for a subscription: it can neither charge nor resume.
const railOver = (status: unknown): boolean => status === 'canceled' || status === 'incomplete_expired';

// Read the rail for one subscription and settle what it says. `null` = a subscription this node did not open.
export const syncPaidSubscription = async (rail: RailClient, store: RailStore, subscriptionId: string, nowMs: () => number):
  Promise<{ outcome: 'written' | 'stale' | 'foreign' | 'never' | 'pending' | 'unknown'; subscription?: RailSubscription; mapping?: RailMapping }> => {
  const mapping = await store.subscriptionOf(subscriptionId);
  if (!mapping) return { outcome: 'unknown' };
  const readAtMs = nowMs();
  // A subscription the rail no longer knows (its key now speaks for another account, or for the
  // rail's other mode) charges no one here: it is read as over, never left standing on a note.
  const subscription: RailSubscription = await rail.subscriptions.retrieve(subscriptionId)
    .catch(e => { if (railMissing(e)) return { id: subscriptionId, status: 'canceled' }; throw e; });
  const state = paidStateOf(subscription);
  if (!state) return { outcome: 'pending', subscription, mapping };
  const id = paidMembershipId(mapping.communityId, mapping.uid);
  const read: RailStanding = {
    subscriptionId, readAtMs,
    membership: {
      id, communityId: mapping.communityId, uid: mapping.uid, level: mapping.level, amountCents: mapping.amountCents,
      currency: PAID_CURRENCY, ...state, sinceMs: readAtMs, updatedAtMs: readAtMs,
    },
  };
  let outcome: 'written' | 'stale' | 'foreign' | 'never' = 'written';
  await store.settle(id, held => {
    const verdict = paidSettle(held, read);
    if ('skip' in verdict) { outcome = verdict.skip; return null; }
    outcome = 'written';
    return verdict.write;
  });
  return { outcome, subscription, mapping };
};

const recordInvoice = async (rail: RailClient, store: RailStore, invoiceId: string): Promise<string | null> => {
  const invoice = await rail.invoices.retrieve(invoiceId);
  const subscriptionId = invoiceSubscriptionId(invoice);
  if (!subscriptionId) return null;
  const mapping = await store.subscriptionOf(subscriptionId);
  if (!mapping) return null;
  const payment = paidPaymentOf(invoice, mapping);
  if (payment) await store.savePayment(payment);
  return subscriptionId;
};

const settleCheckout = async (rail: RailClient, store: RailStore, step: { sessionId: string; subscriptionId: string | null; customerId: string | null }, nowMs: () => number): Promise<string> => {
  if (!step.subscriptionId) return 'checkout_without_subscription';
  const mapping = await store.checkoutOf(step.sessionId);
  if (!mapping) return 'checkout_unknown';
  await store.bindSubscription(step.subscriptionId, step.customerId, mapping);
  const synced = await syncPaidSubscription(rail, store, step.subscriptionId, nowMs);
  // The first invoice is often paid before this event is heard, when the subscription was not yet ours to name.
  const first = idOf(synced.subscription?.latest_invoice);
  if (first) await recordInvoice(rail, store, first);
  // THE PAGE STAYS NOTED UNTIL WHAT IT PAID FOR IS SETTLED, and is closed last: a step above that
  // fails, or a first payment still open at the rail, leaves the note, so the next asking finds
  // this page again and no second page is opened beside it.
  if (synced.outcome !== 'pending') await store.closePage(step.sessionId, mapping);
  return `checkout_${synced.outcome}`;
};

// THE EVENT: what the rail told this node, already proven to be the rail's word (each soil's
// hand verifies the signature before it calls). Returns a word for the operator's log.
export const takeRailEvent = async (rail: RailClient, store: RailStore, event: unknown, nowMs: () => number): Promise<string> => {
  const step = railStepOf(event as { type?: unknown; data?: { object?: unknown } });
  if (step.kind === 'ignore') return 'ignored';
  if (step.kind === 'checkout') return settleCheckout(rail, store, step, nowMs);
  if (step.kind === 'upcoming') {
    const mapping = await store.subscriptionOf(step.subscriptionId);
    if (!mapping) return 'upcoming_unknown';
    const facts = await store.facts(mapping.uid, mapping.communityId);
    const stillOffered = !!facts.community && paidPlanOf(facts.nodePlan, facts.community.plan).enabled && facts.admitted;
    if (stillOffered) return 'upcoming_renews';
    await rail.subscriptions.update(step.subscriptionId, { cancel_at_period_end: true });
    await syncPaidSubscription(rail, store, step.subscriptionId, nowMs);
    return 'upcoming_ended';
  }
  if (step.kind === 'subscription') return `subscription_${(await syncPaidSubscription(rail, store, step.subscriptionId, nowMs)).outcome}`;
  if (step.kind === 'invoice') {
    const subscriptionId = await recordInvoice(rail, store, step.invoiceId);
    if (!subscriptionId) return 'invoice_unknown';
    return `invoice_${(await syncPaidSubscription(rail, store, subscriptionId, nowMs)).outcome}`;
  }
  // Refund, dispute, early warning: find the invoices the charge paid and mark their records.
  // What was refunded is read from the rail's charge as it stands now, never from the event: two
  // refunds heard out of order still leave the last truth on the record.
  let paymentIntentId = step.paymentIntentId;
  let refundedCents: number | null = null;
  if (step.chargeId && (step.what === 'refund' || !paymentIntentId)) {
    const charge = await rail.charges.retrieve(step.chargeId);
    paymentIntentId = idOf(charge.payment_intent) ?? paymentIntentId;
    const refunded = charge.amount_refunded;
    refundedCents = typeof refunded === 'number' && Number.isInteger(refunded) && refunded >= 0 ? refunded : null;
  }
  if (!paymentIntentId) return 'risk_unresolved';
  const patch = step.what === 'refund' ? (refundedCents === null ? null : { refundedCents })
    : step.what === 'dispute' ? { disputedAtMs: nowMs() } : { warnedAtMs: nowMs() };
  if (!patch) return 'risk_unresolved';
  let marked = 0;
  let after: string | undefined;
  for (let page = 0; page < 10; page++) {
    const list = await rail.invoicePayments.list({ payment: { type: 'payment_intent', payment_intent: paymentIntentId }, status: 'paid', limit: 100, ...(after ? { starting_after: after } : {}) });
    for (const row of list.data) {
      const invoiceId = idOf(row.invoice);
      if (invoiceId) { await store.markPayment(invoiceId, patch); marked++; }
    }
    after = list.data[list.data.length - 1]?.id;
    if (!list.has_more || !after) break;
  }
  return `risk_${step.what}_${marked}`;
};

export type PaidOutcome = { ok: true; url: string } | { ok: false; refusal: PaidRefusal };

const doorOrigin = (door: PaidDoor, community: { doors?: readonly string[] }): string =>
  paidReturnOrigin(door.asked, [...door.hosts, ...(community.doors ?? [])], door.fallback, door.allowLocal === true);

// The page this node noted as open for a standing, as the rail holds it now (`null`: the rail no longer knows it).
const earlierPageOf = async (rail: RailClient, sessionId: string) => {
  try { return await rail.checkout.sessions.retrieve(sessionId); } catch (e) { if (railMissing(e)) return null; throw e; }
};

// TAKING A LEVEL: judge, then open the rail's payment page. Nothing is written as a standing here
// but what the rail already holds. NO ONE IS SENT TO PAY TWICE: a page this node opened earlier and
// that was PAID since (its word not heard yet) is settled before anything is judged; one whose
// payment the rail has not confirmed yet refuses by name; one still open is closed before another opens.
export const startPaidMembership = async (rail: RailClient | null, store: RailStore, ask: {
  uid: string; communityId: string; level: unknown; door: PaidDoor; receiver: string; nowMs: () => number;
}, lookedAgain = false): Promise<PaidOutcome> => {
  let facts = await store.facts(ask.uid, ask.communityId);
  const earlier = rail && facts.openSessionId ? await earlierPageOf(rail, facts.openSessionId) : null;
  if (rail && earlier?.status === 'complete') {
    const said = await settleCheckout(rail, store, { sessionId: earlier.id, subscriptionId: idOf(earlier.subscription), customerId: idOf(earlier.customer) }, ask.nowMs);
    if (said === 'checkout_pending') return { ok: false, refusal: 'paid_membership_pending' };
    facts = await store.facts(ask.uid, ask.communityId);
  }
  // What the node holds may be older than the rail's truth, either way (ended here and resumed
  // there, standing here and ended there): the rail is asked before refusing or charging twice.
  let heldAtRail: RailSubscription | undefined;
  if (rail && facts.standing) {
    heldAtRail = (await syncPaidSubscription(rail, store, facts.standing.subscriptionId, ask.nowMs)).subscription;
    facts = await store.facts(ask.uid, ask.communityId);
  }
  const plan = paidPlanOf(facts.nodePlan, facts.community?.plan);
  const refusal = paidStartRefusal({
    railReady: !!rail, receiver: ask.receiver, plan: facts.community ? plan : { ...plan, enabled: false },
    level: ask.level, admitted: facts.admitted, standing: facts.standing?.membership ?? null,
  });
  if (refusal || !rail || !facts.community || !isPaidLevel(ask.level)) return { ok: false, refusal: refusal ?? 'paid_membership_rail' };
  const level = ask.level;
  // One open payment page per standing: an earlier one still open is closed first, so two cannot
  // both complete. A page that will not close was completed under this hand (or the rail failed):
  // everything is looked at once more, and a second refusal to close is the rail's failure, said aloud.
  if (earlier?.status === 'open') {
    try { await rail.checkout.sessions.expire(earlier.id); }
    catch (e) { if (lookedAgain) throw e; return startPaidMembership(rail, store, ask, true); }
  }
  // What stood before and is over in this law's words may still be held open at the rail (unpaid,
  // paused): it is ended there before another begins, so the two can never both charge.
  if (heldAtRail && !railOver(heldAtRail.status)) await rail.subscriptions.cancel(heldAtRail.id);
  const productId = railProductId(facts.community.id, level);
  try { await rail.products.retrieve(productId); } catch (e) {
    if (!railMissing(e)) throw e;
    try { await rail.products.create({ id: productId, name: railProductName(facts.community.name, level) }); }
    catch (again) { if (railCode(again) !== 'resource_already_exists') throw again; }
  }
  const amountCents = plan.levels[level].amountCents;
  const atMs = ask.nowMs();
  const page = (customerId: string | null) => rail.checkout.sessions.create(paidCheckoutParams({
    productId, amountCents, origin: doorOrigin(ask.door, facts.community!), communityLid: facts.community!.lid, customerId, nowMs: atMs,
  }));
  // A customer the rail no longer knows (see syncPaidSubscription) is not asked for again: the rail makes a new one.
  const session = await page(facts.customerId).catch(e => { if (facts.customerId && railMissing(e)) return page(null); throw e; });
  if (!session.url) throw new Error('rail_gave_no_page');
  await store.noteCheckout({ sessionId: session.id, uid: ask.uid, communityId: facts.community.id, level, amountCents, atMs });
  return { ok: true, url: session.url };
};

// MANAGING: the rail's own page, where the member ends the renewal, changes the card, reads invoices.
export const managePaidMembership = async (rail: RailClient | null, store: RailStore, ask: { uid: string; communityId: string; door: PaidDoor }): Promise<PaidOutcome> => {
  if (!rail) return { ok: false, refusal: 'paid_membership_rail' };
  const facts = await store.facts(ask.uid, ask.communityId);
  const { customerId, community } = facts;
  if (!customerId || !facts.standing || !community) return { ok: false, refusal: 'paid_membership_none' };
  const open = (configuration: string) => rail.billingPortal.sessions.create({
    customer: customerId, configuration,
    return_url: `${doorOrigin(ask.door, community)}/b/${encodeURIComponent(community.lid)}?${PAID_RETURN_PARAM}=back`,
  }).catch(e => { if (railMissing(e)) return null; throw e; });
  // The page's settings are made once and kept. Settings the rail no longer knows are made again;
  // if the page still cannot open, it is the customer the rail does not know: nothing to manage there.
  const kept = await store.portalConfig();
  let page = kept ? await open(kept) : null;
  if (!page) {
    const made = (await rail.billingPortal.configurations.create({ features: PAID_PORTAL_FEATURES })).id;
    await store.savePortalConfig(made);
    page = await open(made);
  }
  return page ? { ok: true, url: page.url } : { ok: false, refusal: 'paid_membership_none' };
};

// COMING BACK from the payment page: the browser's return proves nothing, so the node asks the rail
// about the page IT opened, and about the standing it holds. The same settling as the event's, so a
// rail whose events are late (or not wired yet) still leaves the being with what they paid for.
export const refreshPaidMembership = async (rail: RailClient | null, store: RailStore, ask: { uid: string; communityId: string; nowMs: () => number }): Promise<string> => {
  if (!rail) return 'no_rail';
  const facts = await store.facts(ask.uid, ask.communityId);
  if (facts.openSessionId) {
    const session = await earlierPageOf(rail, facts.openSessionId);
    if (session?.status === 'complete')
      return settleCheckout(rail, store, { sessionId: session.id, subscriptionId: idOf(session.subscription), customerId: idOf(session.customer) }, ask.nowMs);
    if (session?.status === 'open') return 'checkout_open';
    // expired, or unknown to the rail: nothing was paid there; what the node holds is read again below
  }
  if (!facts.standing) return 'nothing_open';
  return `standing_${(await syncPaidSubscription(rail, store, facts.standing.subscriptionId, ask.nowMs)).outcome}`;
};

// A BEING LEAVES THE NODE: every subscription this node bound for them is ended at the rail
// BEFORE anything of theirs is removed, so no one is charged for an account that is gone. A PAGE
// STILL NOTED AS OPEN is not forgotten either: open, it is closed so it can no longer be paid;
// already paid, its word not heard yet, its subscription is ended with the rest. A rail that
// cannot be reached refuses the departure by throwing; a node with no rail refuses by name when
// there is something to end (the account holder still charges, whatever this node forgot).
export const endPaidMembershipsOf = async (rail: RailClient | null, store: RailStore, uid: string): Promise<{ ok: true; ended: number } | { ok: false; refusal: 'paid_membership_leaving' }> => {
  const subscriptions = new Set(await store.subscriptionsOf(uid));
  const pages = await store.openPagesOf(uid);
  if (!rail) {
    if (subscriptions.size || pages.length) return { ok: false, refusal: 'paid_membership_leaving' };
    await store.forget(uid);
    return { ok: true, ended: 0 };
  }
  for (const sessionId of pages) {
    let page = await earlierPageOf(rail, sessionId);
    if (page?.status === 'open') {
      // A page that will not close was paid under this hand, or the rail failed: it is looked at once more.
      try { await rail.checkout.sessions.expire(page.id); }
      catch (e) { page = await earlierPageOf(rail, sessionId); if (page?.status === 'open') throw e; }
    }
    const paidFor = page?.status === 'complete' ? idOf(page.subscription) : null;
    if (paidFor) subscriptions.add(paidFor);
  }
  let ended = 0;
  for (const id of subscriptions) {
    try {
      const current = await rail.subscriptions.retrieve(id);
      // Anything the rail could still charge or resume is ended: only its two final words are let be.
      if (!railOver(current.status)) { await rail.subscriptions.cancel(id); ended++; }
    } catch (e) { if (!railMissing(e)) throw e; }
  }
  await store.forget(uid);
  return { ok: true, ended };
};

// ── What the membership offers in the shell: trees of the community to guard ───────────────
// `dissolvedAt` is the stored field as either soil keeps it, read the one way (dissolvedAtMsOf).
export interface GuardableTree { id: string; anchorUid?: string | null; treeType?: string | null; isNature?: boolean | null; visibility?: string | null; dissolvedAt?: unknown }
// The trees a member is offered: living lifetrees the open guardian door takes, not their own,
// not guarded by them already. The door itself stays the law (rules openToGuarding, the node's link command).
export const treesOfferedToGuard = <T extends GuardableTree>(trees: readonly T[], uid: string, guardedIds: ReadonlySet<string>): T[] =>
  trees.filter(tree => {
    const facts = { treeType: tree.treeType ?? undefined, isNature: tree.isNature ?? undefined, visibility: tree.visibility, dissolvedAtMs: dissolvedAtMsOf(tree.dissolvedAt) };
    return isLivingLifetree(facts) && treeTakesOpenGuard(facts) && tree.anchorUid !== uid && !guardedIds.has(tree.id);
  });

// The community's OWN words as its keepers stored them (or the node's, over the node's document):
// what a settings form shows — an amount left out is `null`, never the fallback it would resolve to.
export const paidOwnPlanOf = (raw: unknown): { enabled: boolean; levels: Record<PaidLevel, { amountCents: number | null; offers: string }> } => {
  const levels = {} as Record<PaidLevel, { amountCents: number | null; offers: string }>;
  for (const level of PAID_LEVELS) {
    const one = levelRaw(raw, level);
    levels[level] = { amountCents: validCents(one.amountCents) ? one.amountCents : null, offers: offersText(one.offers) };
  }
  return { enabled: (raw as { enabled?: unknown } | null | undefined)?.enabled === true, levels };
};

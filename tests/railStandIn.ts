import { createServer, type IncomingMessage, type Server } from 'node:http';

// A STAND-IN PAYMENT RAIL (ring 2026-12-13). A small server on this machine that answers the
// handful of the rail's endpoints the paid membership law calls, in the rail's own shapes, so
// the OFFICIAL SDK — the very client both soils use — can be pointed at it and the real hands
// walked with no account and no network. It proves the node's side: which calls are made, in
// which order, with which parameters, and what the node does with each answer. It proves
// NOTHING about the rail itself: that these shapes are the rail's is this file's own claim,
// checked against the rail's reference when it was written and against a real sandbox by hand.
//
// What it keeps is plain maps a test may read and change (a subscription's status, a session's
// state), plus `pay` (a being completes a payment page) and `renew` (a year turns), which lay
// down what the rail would: customer, subscription, paid invoice, charge.

type Json = Record<string, any>;
export const STAND_IN_KEY = 'rk_test_standin0000000000';
export const STAND_IN_HOOK_SECRET = 'whsec_standin0000000000';
const YEAR = 31_536_000;

// a[b][0][c]=1 → { a: { b: [{ c: '1' }] } } — the form encoding the SDK speaks.
const parseForm = (text: string): Json => {
  const out: Json = {};
  for (const [rawKey, value] of new URLSearchParams(text)) {
    const path = rawKey.replace(/\]/g, '').split('[');
    let at: any = out;
    path.forEach((key, i) => {
      if (i === path.length - 1) { at[key] = value; return; }
      if (at[key] === undefined) at[key] = /^\d+$/.test(path[i + 1]) ? [] : {};
      at = at[key];
    });
  }
  return out;
};
const body = (req: IncomingMessage): Promise<string> => new Promise((resolve) => {
  const chunks: Buffer[] = [];
  req.on('data', (c: Buffer) => chunks.push(c));
  req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
});

export interface RailStandIn {
  port: number;
  products: Map<string, Json>;
  sessions: Map<string, Json>;
  subscriptions: Map<string, Json>;
  invoices: Map<string, Json>;
  charges: Map<string, Json>;
  portalSessions: Json[];
  requests: { method: string; path: string; params: Json }[];
  /** A being completes the payment page: what the rail then holds, and the ids of it. */
  pay(sessionId: string, nowSeconds?: number): { sessionId: string; customerId: string; subscriptionId: string; invoiceId: string; chargeId: string; paymentIntentId: string };
  /** A year turns: a new paid invoice, the period moved on. */
  renew(subscriptionId: string): { invoiceId: string; chargeId: string; paymentIntentId: string };
  /** An event as the rail would send it (unsigned: the test signs it with the SDK's own helper). */
  event(type: string, object: Json): string;
  close(): Promise<void>;
}

export const startRailStandIn = (port = 0, key = STAND_IN_KEY): Promise<RailStandIn> => new Promise((resolve, reject) => {
  let n = 0;
  const next = (prefix: string) => `${prefix}_standin${String(++n).padStart(6, '0')}`;
  const state = {
    products: new Map<string, Json>(), sessions: new Map<string, Json>(), subscriptions: new Map<string, Json>(),
    invoices: new Map<string, Json>(), charges: new Map<string, Json>(), invoicePayments: [] as Json[],
    portalSessions: [] as Json[], requests: [] as { method: string; path: string; params: Json }[],
  };
  const missing = (what: string, id: string) => ({ status: 404, json: { error: { type: 'invalid_request_error', code: 'resource_missing', message: `No such ${what}: '${id}'` } } });
  const invalid = (message: string, code = 'parameter_invalid') => ({ status: 400, json: { error: { type: 'invalid_request_error', code, message } } });

  const invoiceFor = (subscription: Json, at: number) => {
    const invoiceId = next('in'), chargeId = next('ch'), paymentIntentId = next('pi');
    state.invoices.set(invoiceId, {
      id: invoiceId, object: 'invoice', status: 'paid', amount_paid: subscription.items.data[0].price.unit_amount, currency: 'eur', created: at,
      status_transitions: { paid_at: at }, parent: { type: 'subscription_details', subscription_details: { subscription: subscription.id } },
    });
    state.charges.set(chargeId, { id: chargeId, object: 'charge', payment_intent: paymentIntentId, amount_refunded: 0 });
    state.invoicePayments.push({ id: next('inpay'), object: 'invoice_payment', invoice: invoiceId, status: 'paid', payment: { type: 'payment_intent', payment_intent: paymentIntentId } });
    subscription.latest_invoice = invoiceId;
    return { invoiceId, chargeId, paymentIntentId };
  };

  const answer = (method: string, path: string, params: Json): { status: number; json: Json } => {
    const seg = path.split('/').filter(Boolean).slice(1); // drop v1
    const [a, b, c] = seg;
    if (a === 'products') {
      if (method === 'POST' && !b) {
        if (!params.id || !params.name) return invalid('Missing required param: name.');
        if (state.products.has(params.id)) return invalid(`Product already exists.`, 'resource_already_exists');
        const product = { id: params.id, object: 'product', name: params.name };
        state.products.set(product.id, product);
        return { status: 200, json: product };
      }
      if (method === 'GET' && b) return state.products.has(b) ? { status: 200, json: state.products.get(b)! } : missing('product', b);
    }
    if (a === 'checkout' && b === 'sessions') {
      const id = c, verb = seg[3];
      if (method === 'POST' && !id) {
        const item = params.line_items?.[0];
        if (params.mode !== 'subscription' || !item?.price_data?.product || !params.success_url || !params.cancel_url) return invalid('Invalid checkout session.');
        if (!state.products.has(item.price_data.product)) return missing('product', item.price_data.product);
        if (params.payment_method_types) return invalid('payment_method_types is not used by this integration.');
        const session = { id: next('cs_test'), object: 'checkout.session', status: 'open', mode: 'subscription', subscription: null, customer: params.customer ?? null,
          url: '', success_url: params.success_url, cancel_url: params.cancel_url, expires_at: Number(params.expires_at), params };
        session.url = `http://127.0.0.1:${server.address() && typeof server.address() === 'object' ? (server.address() as { port: number }).port : 0}/pay/${session.id}`;
        state.sessions.set(session.id, session);
        return { status: 200, json: session };
      }
      const session = id ? state.sessions.get(id) : undefined;
      if (id && !session) return missing('checkout.session', id);
      if (method === 'GET' && session && !verb) return { status: 200, json: session };
      if (method === 'POST' && session && verb === 'expire') {
        if (session.status !== 'open') return invalid('Only Checkout Sessions with a status in ["open"] can be expired.', 'checkout_session_not_open');
        session.status = 'expired';
        return { status: 200, json: session };
      }
    }
    if (a === 'subscriptions' && b) {
      const subscription = state.subscriptions.get(b);
      if (!subscription) return missing('subscription', b);
      if (method === 'GET') return { status: 200, json: subscription };
      if (method === 'POST') {
        if (params.cancel_at_period_end !== undefined) subscription.cancel_at_period_end = params.cancel_at_period_end === 'true';
        return { status: 200, json: subscription };
      }
      if (method === 'DELETE') { subscription.status = 'canceled'; return { status: 200, json: subscription }; }
    }
    if (a === 'invoices' && b && method === 'GET') return state.invoices.has(b) ? { status: 200, json: state.invoices.get(b)! } : missing('invoice', b);
    if (a === 'charges' && b && method === 'GET') return state.charges.has(b) ? { status: 200, json: state.charges.get(b)! } : missing('charge', b);
    if (a === 'invoice_payments' && method === 'GET') {
      const intent = params.payment?.payment_intent;
      const data = state.invoicePayments.filter(p => p.payment.payment_intent === intent && (!params.status || p.status === params.status));
      return { status: 200, json: { object: 'list', data, has_more: false, url: '/v1/invoice_payments' } };
    }
    if (a === 'billing_portal' && b === 'configurations' && method === 'POST') {
      if (!params.features) return invalid('Missing required param: features.');
      return { status: 200, json: { id: next('bpc'), object: 'billing_portal.configuration', features: params.features } };
    }
    if (a === 'billing_portal' && b === 'sessions' && method === 'POST') {
      if (!params.customer) return invalid('Missing required param: customer.');
      const portal = { id: next('bps'), object: 'billing_portal.session', customer: params.customer, configuration: params.configuration, return_url: params.return_url, url: `http://127.0.0.1/portal/${params.customer}` };
      state.portalSessions.push(portal);
      return { status: 200, json: portal };
    }
    return { status: 404, json: { error: { type: 'invalid_request_error', message: `The stand-in rail does not answer ${method} ${path}` } } };
  };

  const server: Server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const text = await body(req);
    const params = req.method === 'GET' || req.method === 'DELETE' ? parseForm(url.search.slice(1)) : parseForm(text);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Request-Id', next('req'));
    if (req.headers.authorization !== `Bearer ${key}`) {
      res.writeHead(401); res.end(JSON.stringify({ error: { type: 'invalid_request_error', message: 'Invalid API Key provided.' } }));
      return;
    }
    state.requests.push({ method: req.method ?? '', path: url.pathname, params });
    const out = answer(req.method ?? '', url.pathname, params);
    res.writeHead(out.status); res.end(JSON.stringify(out.json));
  });
  server.on('error', reject);
  server.listen(port, '127.0.0.1', () => {
    const address = server.address();
    if (!address || typeof address === 'string') { reject(new Error('missing_address')); return; }
    resolve({
      port: address.port,
      products: state.products, sessions: state.sessions, subscriptions: state.subscriptions, invoices: state.invoices, charges: state.charges,
      portalSessions: state.portalSessions, requests: state.requests,
      pay(sessionId, nowSeconds = Math.floor(Date.now() / 1000)) {
        const session = state.sessions.get(sessionId);
        if (!session || session.status !== 'open') throw new Error(`the stand-in has no open page ${sessionId}`);
        const customerId = session.customer ?? next('cus');
        const price = session.params.line_items[0].price_data;
        const subscription: Json = {
          id: next('sub'), object: 'subscription', status: 'active', cancel_at_period_end: false, cancel_at: null, customer: customerId, latest_invoice: null,
          items: { object: 'list', data: [{ id: next('si'), current_period_end: nowSeconds + YEAR, price: { unit_amount: Number(price.unit_amount), currency: price.currency, product: price.product } }] },
        };
        state.subscriptions.set(subscription.id, subscription);
        const paid = invoiceFor(subscription, nowSeconds);
        Object.assign(session, { status: 'complete', subscription: subscription.id, customer: customerId });
        return { sessionId, customerId, subscriptionId: subscription.id, ...paid };
      },
      renew(subscriptionId) {
        const subscription = state.subscriptions.get(subscriptionId);
        if (!subscription) throw new Error(`the stand-in has no subscription ${subscriptionId}`);
        const item = subscription.items.data[0];
        const paid = invoiceFor(subscription, item.current_period_end);
        item.current_period_end += YEAR;
        return paid;
      },
      event(type, object) {
        return JSON.stringify({ id: next('evt'), object: 'event', api_version: '2026-11-18.endive', created: Math.floor(Date.now() / 1000), livemode: false, type, data: { object } });
      },
      close: () => new Promise<void>((done) => { server.closeAllConnections(); server.close(() => done()); }),
    });
  });
});

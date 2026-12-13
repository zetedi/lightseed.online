// paidMembership.ts — THE ORIGIN'S HAND on the paid membership (ring 2026-12-13). The law, the
// order of every step and every refusal are src/domain/paidMembership's; the notes are kept by
// ./paidRailStore. This file owns only what is the origin's alone: where the rail's two secrets
// come from, who is asking, where they stood, and how the rail's own word is proven to be its.
//
// THE SECRETS (set by the node's keeper, never by code): STRIPE_SECRET_KEY — a RESTRICTED key of
// the account the charter names as receiver — and STRIPE_WEBHOOK_SECRET, the signing secret of
// the endpoint that points at `stripeWebhook`. A deploy needs both to EXIST; until the keeper
// holds an account they may hold any placeholder: whatever is not a key leaves the rail not ready
// (isRailKey), and every hand here refuses by name instead of reaching out.
import { onCall, onRequest, HttpsError, type CallableRequest } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import Stripe from "stripe";
import { db } from "./core";
import { charter, NODE_ORIGIN, charterHosts } from "./charter";
import { firestoreRailStore } from "./paidRailStore";
import {
    endPaidMembershipsOf, isRailHookSecret, isRailKey, managePaidMembership as manageLaw, paidReceiverOf, refreshPaidMembership as refreshLaw,
    startPaidMembership as startLaw, takeRailEvent,
    type PaidDoor, type PaidRefusal, type RailClient,
} from "../../src/domain/paidMembership";

export const STRIPE_SECRET_KEY = defineSecret("STRIPE_SECRET_KEY");
const STRIPE_WEBHOOK_SECRET = defineSecret("STRIPE_WEBHOOK_SECRET");

const REFUSAL_CODE: Record<PaidRefusal, "failed-precondition" | "permission-denied" | "invalid-argument" | "already-exists" | "not-found" | "unavailable"> = {
    paid_membership_rail: "failed-precondition", paid_membership_off: "failed-precondition", paid_membership_door: "permission-denied",
    paid_membership_level: "invalid-argument", paid_membership_standing: "already-exists", paid_membership_pending: "unavailable", paid_membership_none: "not-found",
    paid_membership_leaving: "failed-precondition",
};

const IN_EMULATOR = process.env.FUNCTIONS_EMULATOR === "true";
export const paidStore = firestoreRailStore(db);

// The rail's client, made once per instance from the key the secret holds. `null` while no key
// stands there. Under the emulator ALONE the client may be pointed at a stand-in rail on this
// machine (the living suite's), so the real hands are walked with no account and no network.
let client: { key: string; stripe: Stripe } | null = null;
const stripeOf = (): Stripe | null => {
    const key = STRIPE_SECRET_KEY.value();
    if (!isRailKey(key)) return null;
    if (client?.key !== key) {
        const standIn = IN_EMULATOR ? Number(process.env.PAID_RAIL_STAND_IN_PORT || 0) : 0;
        client = { key, stripe: standIn ? new Stripe(key, { host: "127.0.0.1", port: standIn, protocol: "http", maxNetworkRetries: 0 }) : new Stripe(key) };
    }
    return client.stripe;
};
// The official SDK IS the rail the law asks for: this assignment is the compile-time proof that
// every call the law makes exists there with the shapes it reads.
export const paidRail = (): RailClient | null => stripeOf();

const doorOf = (request: CallableRequest): PaidDoor => ({
    asked: request.rawRequest?.headers?.origin, hosts: charterHosts(charter), fallback: NODE_ORIGIN, allowLocal: IN_EMULATOR,
});

// A community's id as a hand may name it: one document's own id, never a path.
const communityIdOf = (raw: unknown): string => {
    const id = typeof raw === "string" ? raw : "";
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(id) || id.includes("__")) throw new HttpsError("invalid-argument", "A community is required.");
    return id;
};

const uidOf = (request: CallableRequest): string => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Sign in first.");
    return request.auth.uid;
};

// TAKING A LEVEL: the being is sent to the rail's own payment page. Nothing stands until the rail says so.
export const startPaidMembership = onCall({ cors: true, secrets: [STRIPE_SECRET_KEY] }, async (request) => {
    const uid = uidOf(request);
    const out = await startLaw(paidRail(), paidStore, {
        uid, communityId: communityIdOf(request.data?.communityId), level: request.data?.level,
        door: doorOf(request), receiver: paidReceiverOf(charter), nowMs: Date.now,
    });
    if (!out.ok) throw new HttpsError(REFUSAL_CODE[out.refusal], out.refusal);
    return { url: out.url };
});

// MANAGING: the rail's own page for the standing's customer (end the renewal, change the card, read invoices).
export const managePaidMembership = onCall({ cors: true, secrets: [STRIPE_SECRET_KEY] }, async (request) => {
    const uid = uidOf(request);
    const out = await manageLaw(paidRail(), paidStore, { uid, communityId: communityIdOf(request.data?.communityId), door: doorOf(request) });
    if (!out.ok) throw new HttpsError(REFUSAL_CODE[out.refusal], out.refusal);
    return { url: out.url };
});

// COMING BACK: the being's own standing in one community, asked of the rail again. The answer is
// a word about what was found; what stands is read from `memberships`, as always.
export const refreshPaidMembership = onCall({ cors: true, secrets: [STRIPE_SECRET_KEY] }, async (request) => {
    const uid = uidOf(request);
    return { said: await refreshLaw(paidRail(), paidStore, { uid, communityId: communityIdOf(request.data?.communityId), nowMs: Date.now }) };
});

// THE RAIL'S WORD. Proven to be the rail's by its signature over the RAW body before a byte of
// it is read; then the law asks the rail again for what the event names. Any failure answers 5xx
// so the rail tells it again; an unproven word answers 400 and is never read.
export const stripeWebhook = onRequest({ secrets: [STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET] }, async (req, res) => {
    if (req.method !== "POST") { res.status(405).send("POST only"); return; }
    const stripe = stripeOf();
    const secret = STRIPE_WEBHOOK_SECRET.value();
    if (!stripe || !isRailHookSecret(secret)) { res.status(503).send("The rail is not ready on this node."); return; }
    let event: Stripe.Event;
    try {
        event = stripe.webhooks.constructEvent(req.rawBody, String(req.headers["stripe-signature"] || ""), secret);
    } catch {
        res.status(400).send("The signature does not prove this word.");
        return;
    }
    try {
        const said = await takeRailEvent(stripe, paidStore, event, Date.now);
        console.log(`[paid] ${event.type} ${event.id}: ${said}`);
        res.status(200).json({ received: true });
    } catch (e) {
        console.error(`[paid] ${event.type} ${event.id} failed:`, e);
        res.status(500).send("Not taken; tell it again.");
    }
});

// A BEING LEAVES THE NODE (./accounts): what they pay for is ended at the rail before anything of
// theirs is removed. Refused by name when there is something to end and no rail to end it at.
export const endPaidMembershipsBeforeLeaving = async (uid: string): Promise<void> => {
    const left = await endPaidMembershipsOf(paidRail(), paidStore, uid);
    if (!left.ok) throw new HttpsError(REFUSAL_CODE[left.refusal], left.refusal);
};

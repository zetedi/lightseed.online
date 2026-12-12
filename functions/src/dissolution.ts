// THE DISSOLUTION'S HANDS (domain/dissolution, 2026-12-11). A tree ends by the yes of every one
// of its keepers, into another tree whose keeper says yes or into the wind. Every step is the
// server's, because every step has a law the rules cannot count or compare:
//   openDissolution     — a keeper names where and why; their own yes is the first. The intent is
//                         written on the tree (`dissolving`), the knock at the receiving tree is a
//                         `dissolve_request` link.
//   consentDissolution  — another keeper of the tree says their own yes.
//   acceptDissolution   — a keeper of the receiving tree says yes.
//   withdrawDissolution — any keeper of either tree stops it: the intent and the knock are
//                         removed whole, and nothing is written on a chain.
//   sealDissolution     — a keeper of the dissolving tree, seventy-two hours after the last yes:
//                         the last block closes its chain, the carrying block is written on the
//                         receiving chain, the `dissolved_into` link is minted for ever.
//   deleteLifetree      — delete, narrowed to a tree that was only an act (treeDeleteRefusal).
// No client hand writes `dissolving`, `dissolvedAt` or `dissolvedAs`, creates or removes either
// link, or deletes a tree (firestore.rules).
//
// Everything is read inside the transaction: both trees, the keepers each has NOW (the anchor and
// every keeper link), and the intent. Nothing is taken from the request but the tree's id, and at
// the opening the receiving tree's id and the reason. The clock is the server's.
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldPath, FieldValue, type Transaction } from "firebase-admin/firestore";
import { db, mintLid, isStaffUid, secretKeeperRef } from "./core";
import { charter } from "./charter";
import { publicNameOf } from "./publicName";
import { stageBlock } from "./blocks";
import { chainHeadOf, heightAfter } from "./birth";
import {
    DISSOLVED_INTO, DISSOLVE_REQUEST, dissolvedAtMsOf, chainHeightOf, readDissolvingIntent, dissolvingIntentOf,
    dissolveOpenRefusal, dissolveConsentRefusal, dissolveAcceptRefusal, dissolveWithdrawRefusal, dissolveSealRefusal,
    dissolveReadyAtMs, dissolveLastBlockOf, dissolveCarryingBlockOf, dissolveProse, treeDeleteRefusal,
    type DissolveReason, type DissolvingIntent,
} from "../../src/domain/dissolution";
import type { DomainKey } from "../../src/domain/words";

type Doc = Record<string, any>;

const REFUSAL_CODE: Partial<Record<DomainKey, "not-found" | "permission-denied" | "failed-precondition" | "already-exists" | "invalid-argument">> = {
    dissolve_keeper_only: "permission-denied",
    dissolve_accept_keeper_only: "permission-denied",
    dissolve_withdraw_not_yours: "permission-denied",
    tree_delete_not_yours: "permission-denied",
    dissolve_not_open: "not-found",
    dissolve_into_gone: "not-found",
    dissolve_already_open: "already-exists",
    dissolve_already_consented: "already-exists",
    dissolve_already_accepted: "already-exists",
    dissolve_reason: "invalid-argument",
    dissolve_given_needs_heir: "invalid-argument",
    dissolve_into_self: "invalid-argument",
};
// EVERY REFUSAL IS A KEY: the message a hand receives is a dictionary key the shell says in its
// own tongue, never an English sentence.
const refuse = (key: DomainKey): never => { throw new HttpsError(REFUSAL_CODE[key] ?? "failed-precondition", key); };

const idOk = (v: unknown): v is string => typeof v === "string" && !!v && !v.includes("/") && !v.includes("__");
const treeIdOf = (data: unknown): string => {
    const treeId = (data as Doc)?.treeId;
    if (!idOk(treeId)) throw new HttpsError("invalid-argument", "dissolve_not_open");
    return treeId;
};

const treeRef = (id: string) => db.doc(`lifetrees/${id}`);
const knockRef = (treeId: string, intoId: string) => db.doc(`links/${treeId}__${DISSOLVE_REQUEST}__${intoId}`);
const linksTo = (treeId: string, rel: string) => db.collection("links").where("to", "==", treeId).where("rel", "==", rel);

// A being's visibility as the law reads it: absent is the legacy 'public'; anything that is not
// a string is unreadable, and the law reads an unknown word as hidden.
const visibilityOf = (tree: Doc): string | null =>
    tree.visibility === undefined || tree.visibility === null ? null : typeof tree.visibility === "string" ? tree.visibility : "unreadable";
const factsOf = (id: string, tree: Doc) => ({
    id, treeType: typeof tree.treeType === "string" ? tree.treeType : null,
    visibility: visibilityOf(tree), dissolvedAtMs: dissolvedAtMsOf(tree.dissolvedAt),
});

// THE KEEPERS A TREE HAS NOW: its anchor and every keeper link. (A secret tree's seats live
// elsewhere and are not read: the law refuses a secret tree by kind before it asks who keeps it.)
const keepersOf = async (t: Transaction, treeId: string, tree: Doc): Promise<string[]> => {
    const links = await t.get(linksTo(treeId, "keeper"));
    return [...new Set([String(tree.anchorUid || ""), ...links.docs.map((d) => String(d.data().from || ""))].filter(Boolean))];
};

const nameOf = async (t: Transaction, uid: string, speaksFor: string): Promise<string> => {
    const snap = await t.get(db.doc(`users/${uid}`));
    return publicNameOf({ displayName: snap.data()?.displayName || snap.data()?.name, anonymous: !!snap.data()?.anonymous, treeName: speaksFor }) || "A being";
};

// What the shell is told after each act: the intent as it now stands and when the seal opens.
const standingOf = (intent: DissolvingIntent, keepers: readonly string[]) =>
    ({ dissolving: intent, readyAtMs: dissolveReadyAtMs(intent, keepers) });

// ── openDissolution: a keeper names where and why ─────────────────────────────────────────────
export const openDissolution = onCall({ cors: true }, async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "dissolve_keeper_only");
    const uid = request.auth.uid;
    const treeId = treeIdOf(request.data);
    const intoRaw = (request.data as Doc)?.into;
    if (intoRaw !== undefined && intoRaw !== null && !idOk(intoRaw)) throw new HttpsError("invalid-argument", "dissolve_into_self");
    const intoId: string | null = idOk(intoRaw) ? intoRaw : null;
    const reason: unknown = (request.data as Doc)?.reason;

    return db.runTransaction(async (t) => {
        const [treeSnap, intoSnap] = await Promise.all([t.get(treeRef(treeId)), intoId ? t.get(treeRef(intoId)) : null]);
        // One answer for "no such tree" and "not yours": the opening is no oracle for which ids exist.
        if (!treeSnap.exists) throw new HttpsError("permission-denied", "dissolve_keeper_only");
        const tree = treeSnap.data() as Doc;
        const keepers = await keepersOf(t, treeId, tree);
        const keeps = keepers.includes(uid);
        if (keeps && intoId && !intoSnap?.exists) refuse("dissolve_into_gone");

        const refusal = dissolveOpenRefusal({
            uid, keeps, tree: factsOf(treeId, tree), standing: readDissolvingIntent(tree.dissolving) !== null, reason,
            into: intoId && intoSnap?.exists ? factsOf(intoId, intoSnap.data() as Doc) : null,
        });
        if (refusal) refuse(refusal);

        const intent = dissolvingIntentOf({ uid, reason: reason as DissolveReason, into: intoId, nowMs: Date.now() });
        t.update(treeRef(treeId), { dissolving: intent });
        if (intoId) {
            t.set(knockRef(treeId, intoId), {
                lid: mintLid(), type: "link", rel: DISSOLVE_REQUEST, from: treeId, to: intoId,
                requestedBy: uid, reason: intent.reason, createdAt: FieldValue.serverTimestamp(),
            });
        }
        return standingOf(intent, keepers);
    });
});

// ── consentDissolution: another keeper says their own yes ─────────────────────────────────────
export const consentDissolution = onCall({ cors: true }, async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "dissolve_keeper_only");
    const uid = request.auth.uid;
    const treeId = treeIdOf(request.data);

    return db.runTransaction(async (t) => {
        const treeSnap = await t.get(treeRef(treeId));
        if (!treeSnap.exists) throw new HttpsError("permission-denied", "dissolve_keeper_only");
        const tree = treeSnap.data() as Doc;
        const keepers = await keepersOf(t, treeId, tree);
        const intent = readDissolvingIntent(tree.dissolving);

        const refusal = dissolveConsentRefusal({ uid, keeps: keepers.includes(uid), tree: factsOf(treeId, tree), intent });
        if (refusal || !intent) return refuse(refusal ?? "dissolve_not_open");

        const now = Date.now();
        // A FieldPath, never a dotted string: a uid is the key, whatever characters it carries.
        t.update(treeRef(treeId), new FieldPath("dissolving", "consents", uid), now);
        return standingOf({ ...intent, consents: { ...intent.consents, [uid]: now } }, keepers);
    });
});

// ── acceptDissolution: a keeper of the receiving tree says yes ────────────────────────────────
export const acceptDissolution = onCall({ cors: true }, async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "dissolve_accept_keeper_only");
    const uid = request.auth.uid;
    const treeId = treeIdOf(request.data);

    return db.runTransaction(async (t) => {
        const treeSnap = await t.get(treeRef(treeId));
        if (!treeSnap.exists) throw new HttpsError("not-found", "dissolve_not_open");
        const tree = treeSnap.data() as Doc;
        const intent = readDissolvingIntent(tree.dissolving);
        if (!intent || !intent.into) return refuse("dissolve_not_open");
        const intoId = intent.into;
        const intoSnap = await t.get(treeRef(intoId));
        if (!intoSnap.exists) return refuse("dissolve_into_gone");
        const into = intoSnap.data() as Doc;
        const [keepers, intoKeepers] = await Promise.all([keepersOf(t, treeId, tree), keepersOf(t, intoId, into)]);

        const refusal = dissolveAcceptRefusal({
            uid, keepsInto: intoKeepers.includes(uid), tree: factsOf(treeId, tree), into: factsOf(intoId, into), intent,
            accepterKeepsNow: !!intent.acceptedBy && intoKeepers.includes(intent.acceptedBy),
        });
        if (refusal) refuse(refusal);

        const now = Date.now();
        t.update(treeRef(treeId), { "dissolving.acceptedBy": uid, "dissolving.acceptedAtMs": now });
        return standingOf({ ...intent, acceptedBy: uid, acceptedAtMs: now }, keepers);
    });
});

// ── withdrawDissolution: any keeper of either tree stops it, whole ────────────────────────────
export const withdrawDissolution = onCall({ cors: true }, async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "dissolve_withdraw_not_yours");
    const uid = request.auth.uid;
    const treeId = treeIdOf(request.data);

    return db.runTransaction(async (t) => {
        const treeSnap = await t.get(treeRef(treeId));
        if (!treeSnap.exists) throw new HttpsError("not-found", "dissolve_not_open");
        const tree = treeSnap.data() as Doc;
        const intent = readDissolvingIntent(tree.dissolving);
        const intoId = intent?.into ?? null;
        const intoSnap = intoId ? await t.get(treeRef(intoId)) : null;
        const [keepers, intoKeepers] = await Promise.all([
            keepersOf(t, treeId, tree),
            intoId && intoSnap?.exists ? keepersOf(t, intoId, intoSnap.data() as Doc) : Promise.resolve([] as string[]),
        ]);

        const refusal = dissolveWithdrawRefusal({
            uid, keeps: keepers.includes(uid), keepsInto: intoKeepers.includes(uid), tree: factsOf(treeId, tree), intent,
        });
        if (refusal) refuse(refusal);

        t.update(treeRef(treeId), { dissolving: FieldValue.delete() });
        if (intoId) t.delete(knockRef(treeId, intoId));
        return { withdrawn: true };
    });
});

// ── sealDissolution: a keeper of the dissolving tree, after the window ────────────────────────
export const sealDissolution = onCall({ cors: true }, async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "dissolve_keeper_only");
    const uid = request.auth.uid;
    const treeId = treeIdOf(request.data);

    return db.runTransaction(async (t) => {
        // ── all reads first ──
        const treeSnap = await t.get(treeRef(treeId));
        if (!treeSnap.exists) throw new HttpsError("permission-denied", "dissolve_keeper_only");
        const tree = treeSnap.data() as Doc;
        const intent = readDissolvingIntent(tree.dissolving);
        const intoId = intent?.into ?? null;
        const intoSnap = intoId ? await t.get(treeRef(intoId)) : null;
        const into = intoSnap?.exists ? (intoSnap.data() as Doc) : null;
        const [keepers, intoKeepers] = await Promise.all([
            keepersOf(t, treeId, tree),
            intoId && into ? keepersOf(t, intoId, into) : Promise.resolve([] as string[]),
        ]);
        const now = Date.now();

        const refusal = dissolveSealRefusal({
            uid, keeps: keepers.includes(uid), tree: factsOf(treeId, tree), intent, keeperUids: keepers,
            into: intoId && into ? { ...factsOf(intoId, into), accepterKeepsNow: !!intent?.acceptedBy && intoKeepers.includes(intent.acceptedBy) } : null,
            nowMs: now,
        });
        if (refusal || !intent) return refuse(refusal ?? "dissolve_not_open");

        const treeName = String(tree.name || "a tree");
        const intoName = into ? String(into.name || "a tree") : null;
        const actorName = await nameOf(t, uid, treeName);
        const prose = dissolveProse({ reason: intent.reason, treeName, intoName, actorName });
        const source = {
            reason: intent.reason,
            tree: { id: treeId, lid: String(tree.lid || ""), visibility: visibilityOf(tree) },
            into: intoId && into ? { id: intoId, lid: String(into.lid || ""), visibility: visibilityOf(into), headHash: chainHeadOf(into) } : null,
            actor: { uid, name: actorName },
        };

        // ── writes ──
        // THE LAST BLOCK, and in the same write the tree's end: the gate every law asks
        // (`dissolvedAt`), the reason, the intent laid down. Its validation goes out with it (and the rules let no client hand light it again) —
        // validation is living, and standing held through this tree ends here (it does not follow
        // into the receiving tree).
        const { authorId: lastAuthor, ...lastContent } = dissolveLastBlockOf(source, prose.last);
        const last = await stageBlock(t, {
            on: "tree", bearerId: treeId, bearer: tree, content: lastContent, authorId: lastAuthor,
            previousHash: chainHeadOf(tree), blockHeight: heightAfter(tree),
            domain: String(tree.domain || charter.domain), mintedAt: now,
            bearerPatch: {
                dissolvedAt: FieldValue.serverTimestamp(), dissolvedAs: intent.reason,
                dissolving: FieldValue.delete(), validated: false,
            },
        });

        let carrierPulseId: string | null = null;
        if (intoId && into && source.into) {
            // THE CARRYING BLOCK, sealed over the last block's hash: the receiving chain holds the whole.
            const { authorId: carryAuthor, ...carryContent } = dissolveCarryingBlockOf(
                { ...source, into: source.into },
                { genesisHash: String(tree.genesisHash || ""), lastHash: last.hash, lastHeight: last.blockHeight },
                prose.carrying,
            );
            const carrier = await stageBlock(t, {
                on: "tree", bearerId: intoId, bearer: into, content: carryContent, authorId: carryAuthor,
                previousHash: chainHeadOf(into), blockHeight: heightAfter(into),
                domain: String(into.domain || charter.domain), mintedAt: now,
            });
            carrierPulseId = carrier.ref.id;
            t.set(db.doc(`links/${treeId}__${DISSOLVED_INTO}__${intoId}`), {
                lid: mintLid(), type: "link", rel: DISSOLVED_INTO, from: treeId, to: intoId,
                reason: intent.reason, sealedBy: uid, acceptedBy: intent.acceptedBy,
                dissolvedPulseIds: { dissolved: last.ref.id, carrier: carrierPulseId },
                createdAt: FieldValue.serverTimestamp(),
            });
            t.delete(knockRef(treeId, intoId));
        }
        return { dissolved: true, into: intoId, dissolvedPulseId: last.ref.id, carrierPulseId };
    });
});

// ── deleteLifetree: delete is for a tree that was only an act ─────────────────────────────────
// A living lifetree or guarded tree is deleted by its keeper only while it is BARE: nothing on
// its chain beyond its birth and nothing leaning on it. A bed and a secret tree keep the delete
// they had (they cannot dissolve yet). Staff's mend may still remove a living tree that is not
// bare. A dissolved tree is removed by no hand.
export const deleteLifetree = onCall({ cors: true }, async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "tree_delete_not_yours");
    const uid = request.auth.uid;
    const treeId = treeIdOf(request.data);
    const staff = await isStaffUid(uid);

    return db.runTransaction(async (t) => {
        const treeSnap = await t.get(treeRef(treeId));
        if (!treeSnap.exists) throw new HttpsError("permission-denied", "tree_delete_not_yours");
        const tree = treeSnap.data() as Doc;
        const [keeperLinks, seat, guardians, stewards, observers, grounds, knocks, dissolveKnocks, lightHouses] = await Promise.all([
            t.get(linksTo(treeId, "keeper")), t.get(secretKeeperRef(uid, treeId)),
            t.get(linksTo(treeId, "guardian")), t.get(linksTo(treeId, "steward")), t.get(linksTo(treeId, "observer")),
            t.get(linksTo(treeId, "grounded_in")), t.get(linksTo(treeId, "ground_request")), t.get(linksTo(treeId, DISSOLVE_REQUEST)),
            t.get(linksTo(treeId, "rooted")),
        ]);
        const anchorUid = String(tree.anchorUid || "");
        const keeperUids = keeperLinks.docs.map((d) => String(d.data().from || "")).filter(Boolean);
        const keeps = anchorUid === uid || keeperUids.includes(uid) || (tree.treeType === "SECRET" && seat.exists);

        const refusal = treeDeleteRefusal({
            uid, keeps, staff, tree: factsOf(treeId, tree),
            bare: {
                blockHeight: chainHeightOf(tree.blockHeight),
                otherKeepers: new Set(keeperUids.filter((k) => k !== anchorUid)).size,
                // The circle beyond its keepers: a guarded tree's planter is its first guardian.
                circle: [guardians, stewards, observers].flatMap((s) => s.docs).filter((d) => ![anchorUid, ...keeperUids].includes(String(d.data().from || ""))).length,
                // A knock waiting at the tree is not its story: no stranger's ask holds a bare tree.
                grounds: grounds.size,
                hasCircleCommunity: typeof tree.communityId === "string" && tree.communityId !== "",
                holdsLightHouse: lightHouses.size > 0,
            },
        });
        if (refusal) refuse(refusal);

        // Its own knock, if it stood asking, and every knock waiting at it go with it. (An intent
        // that named it stays on the asking tree, is answered dissolve_into_gone, and is its
        // keepers' to withdraw.)
        const own = readDissolvingIntent(tree.dissolving);
        if (own?.into) t.delete(knockRef(treeId, own.into));
        for (const knock of [...knocks.docs, ...dissolveKnocks.docs]) t.delete(knock.ref);
        t.delete(treeRef(treeId));
        return { deleted: true };
    });
});

// offeringCalls.ts — split from index.ts (ring 2026-09-16); every function keeps its name, trigger and options.
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue } from "firebase-admin/firestore";
import { judgeOfferingAccept, offeringTwinBlocks, type OfferedToKind } from "./offering";
import { publicNameOf } from "./publicName";
import { db, mintLid, secretKeeperRef } from "./core";
import { sealBlock } from "./blocks";
import { dissolvedAtMsOf } from "../../src/domain/dissolution";

// --- THE OFFERING OF CARE: acceptance -------------------------------------------------------
// acceptOffering — a hand standing for the receiver (a tree's keeper / keeper / steward, a
// vision's author) accepts an OPEN offering made to it, and the agreement is minted as TWIN
// BLOCKS: one on the offerer's tree chain, one on the receiver's own chain (a tree's, or the
// vision's), each naming the offering and the other side — the alignment shape, on server
// ground. Everything is server-read: the caller is the acceptor; the offering, the receiver,
// the offerer's tree and the acceptor's standing come from the documents; the pure law
// (judgeOfferingAccept, mirrored from domain/offering) decides; the seals are the server's
// canonical ones (blocks.sealBlock, ring 2026-09-23), the same hand every chain has. No light moves:
// acceptance seals the agreement; appreciation stays a coming rung.
export const acceptOffering = onCall({ cors: true }, async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to accept an offering.");
    const acceptorUid = request.auth.uid;
    const offeringId = request.data?.offeringId;
    if (!offeringId || typeof offeringId !== "string") throw new HttpsError("invalid-argument", "offeringId is required.");

    return db.runTransaction(async (t) => {
        // ── all reads first ──
        const offeringRef = db.doc(`pulses/${offeringId}`);
        const offeringSnap = await t.get(offeringRef);
        const o = (offeringSnap.data() ?? {}) as Record<string, any>;
        const toKind = o.offeredToKind as OfferedToKind | undefined;
        const toId = typeof o.offeredToId === "string" ? o.offeredToId : "";
        const fromTreeId = typeof o.offeringFromTreeId === "string" ? o.offeringFromTreeId : "";
        const authorId = typeof o.authorId === "string" ? o.authorId : "";

        let receiver: Record<string, any> | null = null;
        let standing = false;
        if (toId && (toKind === "tree" || toKind === "vision")) {
            const receiverSnap = await t.get(db.doc(`${toKind === "tree" ? "lifetrees" : "visions"}/${toId}`));
            receiver = receiverSnap.exists ? (receiverSnap.data() as Record<string, any>) : null;
            if (receiver) {
                if (toKind === "tree") {
                    // The tree's carers: its keeper, and keeper / steward links (rules' isTreeCarer).
                    const links = await Promise.all([...["keeper", "steward"].map((rel) => t.get(db.doc(`links/${acceptorUid}__${rel}__${toId}`))), t.get(secretKeeperRef(acceptorUid, toId))]);
                    standing = receiver.anchorUid === acceptorUid || links.some((l) => l.exists);
                } else {
                    standing = receiver.authorId === acceptorUid;
                }
            }
        }
        const fromTreeSnap = fromTreeId ? await t.get(db.doc(`lifetrees/${fromTreeId}`)) : null;
        const fromTree = fromTreeSnap?.exists ? (fromTreeSnap.data() as Record<string, any>) : null;
        // The OFFERER's standing over the source tree (Lumo's review, 2026-09-07): the twin block
        // lands on that chain and moves its head, so the offerer must be its keeper, keeper or
        // steward — read here, inside the transaction, never trusted from the offering's words.
        let fromStanding = false;
        if (fromTree && authorId) {
            const fromLinks = await Promise.all([...["keeper", "steward"].map((rel) => t.get(db.doc(`links/${authorId}__${rel}__${fromTreeId}`))), t.get(secretKeeperRef(authorId, fromTreeId))]);
            fromStanding = fromTree.anchorUid === authorId || fromLinks.some((l) => l.exists);
        }

        const judgment = judgeOfferingAccept({
            acceptorUid,
            offering: { exists: offeringSnap.exists, type: o.type, status: o.offeringStatus, active: o.offeringActive, authorId, toKind, toId, fromTreeId },
            receiver: {
                exists: !!receiver,
                standing,
                dissolvedAtMs: dissolvedAtMsOf(receiver?.dissolvedAt),
            },
            fromTree: { exists: !!fromTree, standing: fromStanding, dissolvedAtMs: dissolvedAtMsOf(fromTree?.dissolvedAt) },
        });
        if (judgment.outcome === "reject") throw new HttpsError(judgment.code, judgment.message);
        if (!receiver || !fromTree || !toKind) throw new HttpsError("failed-precondition", "The sides of this offering could not be read.");

        const domain = String(o.domain || "");

        // The acceptor's name for the receiver-side block, by the same hand that wrote authorName elsewhere.
        const acceptorSnap = await t.get(db.doc(`users/${acceptorUid}`));
        // Anonymous acceptors are named by the being the offering was made to (the tree in context).
        const acceptorName = publicNameOf({
            displayName: acceptorSnap.data()?.displayName || acceptorSnap.data()?.name,
            anonymous: !!acceptorSnap.data()?.anonymous,
            treeName: toKind === "tree" ? receiver.name : receiver.title,
        }) || "A being";

        const { from, to } = offeringTwinBlocks({
            id: offeringId,
            lid: String(o.lid || ""),
            title: String(o.title || "An offering"),
            authorId,
            authorName: String(o.authorName || "A being"),
            domain,
            visibility: typeof o.visibility === "string" ? o.visibility : "public",
            toKind,
            toId,
            toName: String(o.offeredToName || (toKind === "tree" ? receiver.name : receiver.title) || "a being"),
            fromTreeId,
            fromTreeName: String(o.offeringFromTreeName || fromTree.name || "a tree"),
        }, { uid: acceptorUid, name: acceptorName });

        // The seal is the server's canonical one (blocks.sealBlock, ring 2026-09-23), on every node.
        const mintedAt = Date.now();
        const fromRef = db.collection("pulses").doc();
        const toRef = db.collection("pulses").doc();
        const fromRecord = { ...from, lid: mintLid(), id: fromRef.id, mintedAt, previousHash: String(fromTree.latestHash || fromTree.genesisHash || "0"), loveCount: 0, commentCount: 0 };
        const toRecord = { ...to, lid: mintLid(), id: toRef.id, mintedAt, previousHash: String(receiver.latestHash || receiver.genesisHash || "0"), loveCount: 0, commentCount: 0 };
        const [fromSeal, toSeal] = await Promise.all([sealBlock(fromRecord.previousHash, mintedAt, fromRecord), sealBlock(toRecord.previousHash, mintedAt, toRecord)]);

        // ── writes: both twins, both heads, the offering's answer — one transaction ──
        t.set(fromRef, { ...fromRecord, hashVersion: fromSeal.hashVersion, hash: fromSeal.hash, createdAt: FieldValue.serverTimestamp() });
        t.update(db.doc(`lifetrees/${fromTreeId}`), { latestHash: fromSeal.hash, blockHeight: (Number(fromTree.blockHeight) || 0) + 1 });
        t.set(toRef, { ...toRecord, hashVersion: toSeal.hashVersion, hash: toSeal.hash, createdAt: FieldValue.serverTimestamp() });
        t.update(db.doc(`${toKind === "tree" ? "lifetrees" : "visions"}/${toId}`), { latestHash: toSeal.hash, blockHeight: (Number(receiver.blockHeight) || 0) + 1 });
        t.update(offeringRef, {
            offeringStatus: "accepted",
            offeringAnsweredBy: acceptorUid,
            offeringAnsweredAt: FieldValue.serverTimestamp(),
            offeringAcceptedPulseIds: { from: fromRef.id, to: toRef.id },
            updatedAt: FieldValue.serverTimestamp(),
        });
        return { fromPulseId: fromRef.id, toPulseId: toRef.id };
    });
});

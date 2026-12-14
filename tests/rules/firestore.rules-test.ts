import { describe, it, beforeAll, afterAll, beforeEach, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  initializeTestEnvironment, assertSucceeds, assertFails, type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, doc, setDoc, updateDoc, getDoc, getDocs, deleteDoc, deleteField, query, where, Timestamp, runTransaction, serverTimestamp, writeBatch } from 'firebase/firestore';

// The security fence around the release's hottest rules. Runs under the Firestore emulator:
//   npm run test:rules
// Each test asks one question: can THIS person do THIS thing — and only that thing?

let env: RulesTestEnvironment;

const ALICE = 'alice-uid';   // initiator / community founder
const BOB = 'bob-uid';       // target / tree owner
const MALLORY = 'mallory-uid';
const STAFF = 'staff-uid';
const SIGNING_PUBKEY = 'base64-spki-pubkey';
const SIGNING_FP = 'a'.repeat(64);
const SIGNING_EPOCH = `anchor_${SIGNING_FP}`;

const db = (uid?: string) => (uid ? env.authenticatedContext(uid).firestore() : env.unauthenticatedContext().firestore());

// The production love gesture: read parent + own slot, then move the slot and tally in ONE
// transaction. The rules use getAfter/existsAfter to prove these two writes are inseparable.
const toggleLove = async (uid: string, collectionName: string, id: string) => {
  const store = db(uid);
  const parent = doc(store, collectionName, id);
  const slot = doc(parent, 'loves', uid);
  await runTransaction(store, async (t) => {
    const parentSnap = await t.get(parent);
    if (!parentSnap.exists()) throw new Error('Missing love target');
    const slotSnap = await t.get(slot);
    const data = parentSnap.data();
    const before = collectionName === 'pulses'
      ? (data.loveCount || data.validationScore || 0)
      : (data.loveCount || 0);
    const after = slotSnap.exists() ? Math.max(0, before - 1) : before + 1;
    if (slotSnap.exists()) t.delete(slot);
    else t.set(slot, { uid, createdAt: serverTimestamp() });
    t.update(parent, collectionName === 'pulses'
      ? { loveCount: after, validationScore: after, updatedAt: serverTimestamp() }
      : { loveCount: after, updatedAt: serverTimestamp() });
  });
};

// Seed data written with rules disabled (as the backend would).
const seed = async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'admins', STAFF), { grantedAt: 1 });
    await setDoc(doc(d, 'alignments', 'al1'), {
      initiatorUid: ALICE, targetUid: BOB,
      initiatorTreeId: 'treeA', targetTreeId: 'treeB',
      initiatorPulseId: 'p1', targetPulseId: 'p2',
      status: 'PENDING', messages: [],
    });
    await setDoc(doc(d, 'lifetrees', 'treeB'), { anchorUid: BOB, name: 'Bobs tree', validated: false, validatorId: null, loveCount: 0 });
    await setDoc(doc(d, 'initiates', ALICE), { handle: 'alice', name: 'Alice', lid: 'x', pubkey: 'y', initiatedAt: '2026-07-07' });
    await setDoc(doc(d, 'communities', 'com1'), { anchorUid: ALICE, name: 'Com', domain: 'com.online', loveCount: 0 });
    await setDoc(doc(d, 'lightHouses', 'lh1'), { anchorUid: ALICE, name: 'The Hearth', lid: 'lh1-lid', visibility: 'public', loveCount: 0 });
    await setDoc(doc(d, 'lifetrees', 'bedStay'), { anchorUid: ALICE, name: 'Cedar', treeType: 'BED', lightHouseId: 'lh1', visibility: 'node', validated: false, validatorId: null, loveCount: 0 });
    await setDoc(doc(d, 'visions', 'vision1'), { authorId: ALICE, title: 'A clearing', visibility: 'public', loveCount: 0 });
    await setDoc(doc(d, 'pulses', 'pulseLove'), { authorId: BOB, type: 'standard', title: 'A pulse', visibility: 'public', loveCount: 0, validationScore: 0 });
    await setDoc(doc(d, 'pulses', 'offer1'), { authorId: ALICE, type: 'offering', offeringKind: 'service', title: 'Herbal walk', visibility: 'public', offeringActive: true });
    // The offering of care (ring 2026-09-06): ALICE offers a night of song to BOB's treeB from her own treeA;
    // BOB offers a pull request to ALICE's vision1 from treeB. Both born open.
    await setDoc(doc(d, 'lifetrees', 'treeA'), { anchorUid: ALICE, name: 'Alices oak', validated: false, validatorId: null, loveCount: 0 });
    await setDoc(doc(d, 'pulses', 'offerCare1'), { authorId: ALICE, type: 'offering', offeringKind: 'service', title: 'A night of song', visibility: 'public', offeringActive: true,
      offeredToKind: 'tree', offeredToId: 'treeB', offeredToKeeperUid: BOB, offeringFromTreeId: 'treeA', offeringStatus: 'open' });
    await setDoc(doc(d, 'pulses', 'offerCode1'), { authorId: BOB, type: 'offering', offeringKind: 'code', title: 'Fix the door', offeringUrl: 'https://github.com/x/y/pull/7', visibility: 'public', offeringActive: true,
      offeredToKind: 'vision', offeredToId: 'vision1', offeredToKeeperUid: ALICE, offeringFromTreeId: 'treeB', offeringStatus: 'open' });
    for (const uid of [ALICE, BOB]) {
      await setDoc(doc(d, 'persons', uid), {
        lid: `${uid}-lid`,
        publicKeyPem: SIGNING_PUBKEY,
        signingKeyFingerprint: SIGNING_FP,
        signingEpochId: SIGNING_EPOCH,
        signingState: 'active',
        signingAnchoredAt: Timestamp.fromMillis(1),
      });
      await setDoc(doc(d, 'persons', uid, 'keys', SIGNING_FP), {
        pubkey: SIGNING_PUBKEY,
        publishedAt: Timestamp.fromMillis(1),
      });
      await setDoc(doc(d, 'persons', uid, 'keyEvents', SIGNING_EPOCH), {
        version: 1,
        type: 'anchor',
        uid,
        lid: `${uid}-lid`,
        epochId: SIGNING_EPOCH,
        keyFingerprint: SIGNING_FP,
        recordedAt: Timestamp.fromMillis(1),
      });
    }
  });
};

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'lifeseed-rules-test',
    firestore: { rules: readFileSync(join(__dirname, '..', '..', 'firestore.rules'), 'utf8') },
  });
});
afterAll(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); await seed(); });

describe("alignments — the discussion is open, the settlement is the target's", () => {
  it('either participant may write messages while PENDING', async () => {
    await assertSucceeds(updateDoc(doc(db(ALICE), 'alignments', 'al1'), { messages: [{ by: ALICE, text: 'hi', at: 1 }] }));
    await assertSucceeds(updateDoc(doc(db(BOB), 'alignments', 'al1'), { messages: [{ by: BOB, text: 'hello', at: 2 }] }));
  });

  it('a non-participant may not write messages', async () => {
    await assertFails(updateDoc(doc(db(MALLORY), 'alignments', 'al1'), { messages: [{ by: MALLORY, text: 'let me in', at: 3 }] }));
  });

  it('the INITIATOR cannot self-accept — only the target settles status', async () => {
    await assertFails(updateDoc(doc(db(ALICE), 'alignments', 'al1'), { status: 'ACCEPTED' }));
    await assertSucceeds(updateDoc(doc(db(BOB), 'alignments', 'al1'), { status: 'ACCEPTED' }));
  });

  it('status and messages cannot ride along with other fields', async () => {
    await assertFails(updateDoc(doc(db(BOB), 'alignments', 'al1'), { status: 'ACCEPTED', targetPulseId: 'forged' }));
    await assertFails(updateDoc(doc(db(ALICE), 'alignments', 'al1'), { messages: [], initiatorTreeId: 'forged' }));
  });
});

describe('initiates — git is the source of truth; only staff mirror it', () => {
  it('anyone may read; a non-staff user may not write themselves in', async () => {
    await assertSucceeds(getDoc(doc(db(), 'initiates', ALICE)));
    await assertFails(setDoc(doc(db(MALLORY), 'initiates', MALLORY), { handle: 'mallory' }));
    await assertSucceeds(setDoc(doc(db(STAFF), 'initiates', BOB), { handle: 'bob' }));
  });
});

describe('lifetrees validation — initiates sign in their own name, on only', () => {
  it('an initiate validates a tree (validation fields only, validatorId = self)', async () => {
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lifetrees', 'treeB'), {
      validated: true, validatorId: ALICE, updatedAt: 1,
    }));
  });

  it('a non-initiate without a validated tree cannot validate', async () => {
    await assertFails(updateDoc(doc(db(MALLORY), 'lifetrees', 'treeB'), {
      validated: true, validatorId: MALLORY, updatedAt: 1,
    }));
  });

  it('an initiate cannot name someone else as validator, un-validate, or smuggle other fields', async () => {
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', 'treeB'), { validated: true, validatorId: BOB, updatedAt: 1 }));
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', 'treeB'), { validated: false, validatorId: ALICE, updatedAt: 1 }));
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', 'treeB'), { validated: true, validatorId: ALICE, anchorUid: ALICE, updatedAt: 1 }));
  });
});

describe('communityTreeInvites — anyone invites as themselves; the tree owner settles', () => {
  const invite = { communityId: 'com1', communityName: 'Com', lifetreeId: 'treeB', lifetreeName: 'Bobs tree', invitedUserId: BOB, invitedByUserId: ALICE, status: 'pending' };

  it('creating requires naming yourself as inviter', async () => {
    await assertSucceeds(setDoc(doc(db(ALICE), 'communityTreeInvites', 'inv1'), invite));
    await assertFails(setDoc(doc(db(MALLORY), 'communityTreeInvites', 'inv2'), invite)); // forged inviter
  });

  it('the invitee settles; a stranger cannot', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'communityTreeInvites', 'inv1'), invite));
    await assertSucceeds(updateDoc(doc(db(BOB), 'communityTreeInvites', 'inv1'), { status: 'accepted', respondedAt: 1 }));
    await assertFails(updateDoc(doc(db(MALLORY), 'communityTreeInvites', 'inv1'), { status: 'accepted' }));
  });

  it("accepting mints the participant link — only the tree's owner may", async () => {
    const link = { lid: 'x', type: 'link', rel: 'participant', from: 'treeB', to: 'com1', createdAt: 1 };
    await assertSucceeds(setDoc(doc(db(BOB), 'links', 'treeB__participant__com1'), link));
    await assertFails(setDoc(doc(db(MALLORY), 'links', 'treeB__participant__com1'), link));
  });
});

describe('config/limits — the node planting caps: world-readable, staff-set', () => {
  it('anyone may read the caps; only staff may set them', async () => {
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'config', 'limits'), { maxLifetrees: 12, maxGuardedTrees: 132 }));
    await assertSucceeds(getDoc(doc(db(), 'config', 'limits')));
    await assertFails(setDoc(doc(db(MALLORY), 'config', 'limits'), { maxLifetrees: 9999, maxGuardedTrees: 9999 }));
    await assertSucceeds(setDoc(doc(db(STAFF), 'config', 'limits'), { maxLifetrees: 21, maxGuardedTrees: 123 }));
  });

  it('other config docs stay staff-only (superadmin doc readable, not writable)', async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'config', 'superadmin'), { uid: MALLORY }));
  });
});

describe('config/dataAuthority — public custody, server-owned declaration', () => {
  const authority = {
    version: 1,
    nodeLid: '019f63a2-f8e5-7f80-bea2-54d7cc8ef01a',
  };

  it('is readable without an account so the public crown can tell the truth', async () => {
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'config', 'dataAuthority'), authority));
    await assertSucceeds(getDoc(doc(db(), 'config', 'dataAuthority')));
  });

  it('cannot be declared or changed by any client, including staff', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'config', 'dataAuthority'), authority));
    await assertFails(setDoc(doc(db(STAFF), 'config', 'dataAuthority'), authority));
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'config', 'dataAuthority'), authority));
    await assertFails(updateDoc(doc(db(STAFF), 'config', 'dataAuthority'), {
      nodeLid: '019f63a3-0000-7000-8000-000000000001',
    }));
  });
});

describe('beings/{lid} — the lid index: anyone may read a true name, no one may write one', () => {
  const LID = '019f63a2-f8e5-7f80-bea2-54d7cc8ef01a';
  const entry = { lid: LID, kind: 'tree', collection: 'lifetrees', docId: 'treeB' };
  const written = async () => env.withSecurityRulesDisabled(async (ctx) =>
    setDoc(doc(ctx.firestore(), 'beings', LID), entry));

  it('is readable without an account — the /b/ door opens for a stranger holding the QR', async () => {
    await written();
    await assertSucceeds(getDoc(doc(db(), 'beings', LID)));
  });

  it('but NEVER listable — you may ask about a name you hold, not harvest the names', async () => {
    await written();
    await assertFails(getDocs(collection(db(), 'beings')));
    await assertFails(getDocs(collection(db(MALLORY), 'beings')));
    await assertFails(getDocs(query(collection(db(MALLORY), 'beings'), where('collection', '==', 'pulses'))));
  });

  it('CANNOT be written by anyone, including staff — a forgeable identity record is not one', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'beings', LID), entry));
    await assertFails(setDoc(doc(db(STAFF), 'beings', LID), entry));
    await assertFails(setDoc(doc(db(), 'beings', LID), entry));
  });

  it('cannot be RE-POINTED at another being, which is the whole point of the record', async () => {
    await written();
    // Mallory tries to make Alice's true name resolve to a document of theirs.
    await assertFails(updateDoc(doc(db(MALLORY), 'beings', LID), { docId: 'mallorys-tree' }));
    await assertFails(setDoc(doc(db(STAFF), 'beings', LID), { ...entry, docId: 'staffs-tree' }));
    await assertFails(deleteDoc(doc(db(STAFF), 'beings', LID)));
    let heldDocId: string | undefined;
    await env.withSecurityRulesDisabled(async (ctx) => {
      heldDocId = (await getDoc(doc(ctx.firestore(), 'beings', LID))).data()?.docId;
    });
    expect(heldDocId).toBe('treeB');
  });
});

describe('community joining — anyone knocks as themselves; only the keeper opens', () => {
  const joinReq = (from: string) => ({ lid: 'x', type: 'link', rel: 'join_request', from, to: 'com1', createdAt: 1 });
  const memberLink = { lid: 'x', type: 'link', rel: 'member', from: BOB, to: 'com1', createdAt: 1 };

  it('a signed-in user may ask to join — as themselves only', async () => {
    await assertSucceeds(setDoc(doc(db(BOB), 'links', `${BOB}__join_request__com1`), joinReq(BOB)));
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${BOB}__join_request__com1`), joinReq(BOB))); // forged knocker
  });

  it('the member link is minted by the community owner — never by the requester or a stranger', async () => {
    await assertFails(setDoc(doc(db(BOB), 'links', `${BOB}__member__com1`), memberLink));     // self-admit
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${BOB}__member__com1`), memberLink)); // stranger
    await assertSucceeds(setDoc(doc(db(ALICE), 'links', `${BOB}__member__com1`), memberLink)); // keeper of com1
  });

  it('the keeper may decline a request and remove a member; a stranger may neither', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'links', `${BOB}__join_request__com1`), joinReq(BOB));
      await setDoc(doc(ctx.firestore(), 'links', `${BOB}__member__com1`), memberLink);
    });
    await assertFails(deleteDoc(doc(db(MALLORY), 'links', `${BOB}__join_request__com1`)));
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'links', `${BOB}__join_request__com1`)));
    await assertFails(deleteDoc(doc(db(MALLORY), 'links', `${BOB}__member__com1`)));
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'links', `${BOB}__member__com1`)));
  });

  it('the requester may withdraw their own knock', async () => {
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'links', `${BOB}__join_request__com1`), joinReq(BOB)));
    await assertSucceeds(deleteDoc(doc(db(BOB), 'links', `${BOB}__join_request__com1`)));
  });
});

describe('the letter of a place — a subscription names its place (ring 2026-09-08)', () => {
  const ANA = 'ana-uid';
  const anaDb = () => env.authenticatedContext(ANA, { email: 'ana@x.org' }).firestore();
  it('anyone may subscribe an address at a place; a row without a place or address is refused; no client mints a token', async () => {
    await assertSucceeds(setDoc(doc(db(), 'subscriptions', 'theohouse.org__ana%40x.org'), { email: 'ana@x.org', domain: 'theohouse.org', active: true }));
    await assertFails(setDoc(doc(db(), 'subscriptions', 'nowhere__ana'), { email: 'ana@x.org', active: true }));
    await assertFails(setDoc(doc(db(), 'subscriptions', 'theohouse.org__nobody'), { domain: 'theohouse.org', active: true }));
    await assertFails(setDoc(doc(db(), 'subscriptions', 'theohouse.org__forged'), { email: 'x@x.org', domain: 'theohouse.org', active: true, unsubToken: 'mine' }));
  });
  it('a being reads and rests the rows carrying its own address, never another\'s; the stamps stay', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'subscriptions', 'theohouse.org__ana%40x.org'), { email: 'ana@x.org', domain: 'theohouse.org', active: true, unsubToken: 'tok' });
    });
    await assertSucceeds(getDoc(doc(anaDb(), 'subscriptions', 'theohouse.org__ana%40x.org')));
    await assertFails(getDoc(doc(db(MALLORY), 'subscriptions', 'theohouse.org__ana%40x.org')));
    await assertSucceeds(updateDoc(doc(anaDb(), 'subscriptions', 'theohouse.org__ana%40x.org'), { active: false }));
    await assertFails(updateDoc(doc(anaDb(), 'subscriptions', 'theohouse.org__ana%40x.org'), { domain: 'lightseed.online' }));
    await assertFails(updateDoc(doc(anaDb(), 'subscriptions', 'theohouse.org__ana%40x.org'), { unsubToken: 'forged' }));
    await assertFails(updateDoc(doc(db(MALLORY), 'subscriptions', 'theohouse.org__ana%40x.org'), { active: false }));
    await assertSucceeds(getDocs(query(collection(db(STAFF), 'subscriptions'))));
  });
  it('the letter\'s stamps on a community are the server\'s', async () => {
    await assertFails(updateDoc(doc(db(ALICE), 'communities', 'com1'), { newsletterLastSentAt: Timestamp.now() }));
  });
  it('the doors (domainAliases) are claimed by proof or granted — never typed by a keeper (ring 2026-09-09)', async () => {
    await assertFails(updateDoc(doc(db(ALICE), 'communities', 'com1'), { domainAliases: ['stolen.door.org'] }));
    await assertFails(setDoc(doc(db(MALLORY), 'communities', 'bornWithDoors'), { anchorUid: MALLORY, name: 'Mine', domain: 'm.org', domainAliases: ['x.org'], loveCount: 0 }));
  });
});

describe("the keeper mirror is the server's alone (ring 2026-09-07)", () => {
  it('no client hand writes keeperUids — not at birth, not after, not even staff; the server alone', async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'communities', 'bornWithKeepers'), { anchorUid: MALLORY, name: 'Mine', domain: 'm.org', keeperUids: [MALLORY], loveCount: 0 }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'communities', 'bornPlain'), { anchorUid: MALLORY, name: 'Mine', domain: 'm.org', loveCount: 0 }));
    await assertFails(updateDoc(doc(db(MALLORY), 'communities', 'bornPlain'), { keeperUids: [MALLORY, BOB] }));
    await assertSucceeds(updateDoc(doc(db(MALLORY), 'communities', 'bornPlain'), { name: 'Renamed' }));
    await assertFails(updateDoc(doc(db(STAFF), 'communities', 'bornPlain'), { keeperUids: [BOB] })); // frozen like anchorUid — the Admin SDK's hand only
  });
});

describe('papers — a community\'s chapters are a bounded list (ring 2026-09-21)', () => {
  it('the keeper writes a list of chapters; a string, or too many, is refused', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communities', 'com-papers'), { name: 'Papers', anchorUid: ALICE, domain: 'papers.org' });
    });
    await assertSucceeds(updateDoc(doc(db(ALICE), 'communities', 'com-papers'), { papers: [{ key: 'vision', title: '', html: '<p>a garden</p>' }] }));
    await assertFails(updateDoc(doc(db(ALICE), 'communities', 'com-papers'), { papers: 'a garden' }));
    await assertFails(updateDoc(doc(db(ALICE), 'communities', 'com-papers'), { papers: Array.from({ length: 25 }, (_, i) => ({ key: `k${i}`, title: '', html: '' })) }));
  });
});

describe('community reflection — the keeper alone opens the canopy', () => {
  it('the owner may choose or close reflection; a stranger cannot choose for them', async () => {
    await assertSucceeds(updateDoc(doc(db(ALICE), 'communities', 'com1'), { reflectsPublic: true }));
    await assertFails(updateDoc(doc(db(MALLORY), 'communities', 'com1'), { reflectsPublic: false }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'communities', 'com1'), { reflectsPublic: false }));
  });
});

describe('Interbeing Matrix — communities attest independently, reciprocity is derived', () => {
  const edge = (from: string, rel: string, to: string) => ({
    lid: 'interbeing-lid', type: 'link', rel, from, to, createdAt: serverTimestamp(),
  });

  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'communities', 'com2'), {
        anchorUid: BOB, name: 'Other community', domain: 'other.online', loveCount: 0,
      }));
  });

  it('the source keeper proposes and the target keeper acknowledges with their own reverse edge', async () => {
    await assertSucceeds(setDoc(
      doc(db(ALICE), 'links', 'com1__collaborates_with__com2'),
      edge('com1', 'collaborates_with', 'com2'),
    ));
    await assertFails(setDoc(
      doc(db(MALLORY), 'links', 'com2__collaborates_with__com1'),
      edge('com2', 'collaborates_with', 'com1'),
    ));
    await assertSucceeds(setDoc(
      doc(db(BOB), 'links', 'com2__collaborates_with__com1'),
      edge('com2', 'collaborates_with', 'com1'),
    ));
  });

  it('refuses self-relations, missing communities, unknown relation types and extra claims', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'links', 'com1__recognises__com1'), edge('com1', 'recognises', 'com1')));
    await assertFails(setDoc(doc(db(ALICE), 'links', 'com1__recognises__ghost'), edge('com1', 'recognises', 'ghost')));
    await assertFails(setDoc(doc(db(ALICE), 'links', 'com1__owns__com2'), edge('com1', 'owns', 'com2')));
    await assertFails(setDoc(doc(db(ALICE), 'links', 'com1__recognises__com2'), {
      ...edge('com1', 'recognises', 'com2'), reputation: 100,
    }));
    await assertFails(setDoc(doc(db(ALICE), 'links', 'com1__recognises__com2'), {
      type: 'link', rel: 'recognises', from: 'com1', to: 'com2', createdAt: serverTimestamp(),
    }));
  });

  it('each keeper may withdraw only their own attestation', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'links', 'com1__recognises__com2'), edge('com1', 'recognises', 'com2'));
      await setDoc(doc(d, 'links', 'com2__recognises__com1'), edge('com2', 'recognises', 'com1'));
    });
    await assertFails(deleteDoc(doc(db(BOB), 'links', 'com1__recognises__com2')));
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'links', 'com1__recognises__com2')));
    await assertSucceeds(deleteDoc(doc(db(BOB), 'links', 'com2__recognises__com1')));
  });

  it('a uid that happens to equal a community id still cannot bypass keeper authority', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'communities', MALLORY), { anchorUid: BOB, name: 'Collision', domain: 'collision.online' });
      await setDoc(doc(d, 'links', `${MALLORY}__recognises__com1`), edge(MALLORY, 'recognises', 'com1'));
    });
    await assertFails(deleteDoc(doc(db(MALLORY), 'links', `${MALLORY}__recognises__com1`)));
    await assertSucceeds(deleteDoc(doc(db(BOB), 'links', `${MALLORY}__recognises__com1`)));
  });
});

describe('collabs — staff-curated, world-readable', () => {
  it('anyone reads, only staff write', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'collabs', 'c1'), { name: 'Anthropic', agreement: 'contract' }));
    await assertSucceeds(getDoc(doc(db(), 'collabs', 'c1')));
    await assertFails(setDoc(doc(db(MALLORY), 'collabs', 'c2'), { name: 'EvilCorp', agreement: 'founder' }));
    await assertSucceeds(setDoc(doc(db(STAFF), 'collabs', 'c3'), { name: 'GoodOrg', agreement: 'founder' }));
    await assertFails(deleteDoc(doc(db(MALLORY), 'collabs', 'c1')));
  });
});

describe('the keeper\'s observation — a consecration witnessed, never claimed (ring 2026-08-24)', () => {
  const seedConsecration = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'pulses', 'consecr1'), { authorId: BOB, type: 'observation', care: true, lightHouseId: 'lh1', communityId: 'com1', title: 'Consecration', visibility: 'public', loveCount: 0 });
    await setDoc(doc(d, 'persons', ALICE), { uid: ALICE, lid: 'alice-true-name', displayName: 'Alice' });
  });
  const slot = (w: string) => doc(db(w), 'pulses', 'consecr1', 'witnesses', w);

  it('a keeper who is NOT the consecrator takes their own slot, lid pinned to their person', async () => {
    await seedConsecration();
    await assertSucceeds(setDoc(slot(ALICE), { uid: ALICE, lid: 'alice-true-name', name: 'Alice', witnessedAt: serverTimestamp() }));
  });

  it('a borrowed lid, a foreign slot, and a smuggled field are each refused', async () => {
    await seedConsecration();
    await assertFails(setDoc(slot(ALICE), { uid: ALICE, lid: 'stolen-name', witnessedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'consecr1', 'witnesses', MALLORY), { uid: MALLORY, lid: 'alice-true-name', witnessedAt: serverTimestamp() }));
    await assertFails(setDoc(slot(ALICE), { uid: ALICE, lid: 'alice-true-name', witnessedAt: serverTimestamp(), keeper: true }));
  });

  it('the consecrator cannot observe their own ceremony; a non-keeper cannot observe at all', async () => {
    await seedConsecration();
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'persons', BOB), { uid: BOB, lid: 'bob-true-name' });
      await setDoc(doc(ctx.firestore(), 'persons', MALLORY), { uid: MALLORY, lid: 'mallory-true-name' });
      // BOB becomes a keeper of com1 — and is still refused, because he consecrated.
      await setDoc(doc(ctx.firestore(), 'links', `${BOB}__keeper__com1`), { from: BOB, rel: 'keeper', to: 'com1' });
    });
    await assertFails(setDoc(slot(BOB), { uid: BOB, lid: 'bob-true-name', witnessedAt: serverTimestamp() }));
    await assertFails(setDoc(slot(MALLORY), { uid: MALLORY, lid: 'mallory-true-name', witnessedAt: serverTimestamp() }));
  });

  it('an observation is append-only — not even its own hand may take it back', async () => {
    await seedConsecration();
    await assertSucceeds(setDoc(slot(ALICE), { uid: ALICE, lid: 'alice-true-name', witnessedAt: serverTimestamp() }));
    await assertFails(deleteDoc(slot(ALICE)));
    await assertFails(setDoc(slot(ALICE), { uid: ALICE, lid: 'another-name', witnessedAt: serverTimestamp() }));
  });
});

describe('grows_in — a tree enters a garden through its door (ring 2026-08-24)', () => {
  const seedGarden = (door?: string) => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'communities', 'garden1'), { anchorUid: ALICE, name: 'Garden', domain: 'garden.online', loveCount: 0, ...(door ? { door } : {}) });
    await setDoc(doc(d, 'lifetrees', 'bobsTree'), { anchorUid: BOB, name: 'Bobs Oak', loveCount: 0 });
  });
  const edge = { from: 'bobsTree', rel: 'grows_in', to: 'garden1' };

  it('an OPEN door: the tree\'s owner steps in self-serve; a stranger may not', async () => {
    await seedGarden('open');
    await assertFails(setDoc(doc(db(MALLORY), 'links', 'bobsTree__grows_in__garden1'), edge));
    await assertSucceeds(setDoc(doc(db(BOB), 'links', 'bobsTree__grows_in__garden1'), edge));
  });

  it('a closed or invite door refuses the owner — the KEEPER welcomes instead', async () => {
    await seedGarden(); // absent = invite
    await assertFails(setDoc(doc(db(BOB), 'links', 'bobsTree__grows_in__garden1'), edge));
    await assertSucceeds(setDoc(doc(db(ALICE), 'links', 'bobsTree__grows_in__garden1'), edge));
  });

  it('a tree CARER (keeper/steward), not only the owner, may stand it in an open garden', async () => {
    await seedGarden('open');
    await env.withSecurityRulesDisabled(async (ctx) => {
      // MALLORY is a keeper (carer) of bobsTree — a keeper, not the owner.
      await setDoc(doc(ctx.firestore(), 'links', `${MALLORY}__keeper__bobsTree`), { from: MALLORY, rel: 'keeper', to: 'bobsTree' });
    });
    await assertSucceeds(setDoc(doc(db(MALLORY), 'links', 'bobsTree__grows_in__garden1'), edge));
    await assertSucceeds(deleteDoc(doc(db(MALLORY), 'links', 'bobsTree__grows_in__garden1'))); // the carer withdraws
  });

  it("the node's staff may stand any tree in any garden, closed door or not (2026-09-08) — while the hand is lent", async () => {
    await seedGarden('closed');
    await assertSucceeds(setDoc(doc(db(STAFF), 'links', 'bobsTree__grows_in__garden1'), edge));
    await assertSucceeds(deleteDoc(doc(db(STAFF), 'links', 'bobsTree__grows_in__garden1')));
    // The switch (domain/staffHands, config/staffHands) withdraws the hand without a deploy.
    await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'config', 'staffHands'), { garden_stand: false }); });
    await assertFails(setDoc(doc(db(STAFF), 'links', 'bobsTree__grows_in__garden1'), edge));
    await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'config', 'staffHands'), { garden_stand: true }); });
    await assertSucceeds(setDoc(doc(db(STAFF), 'links', 'bobsTree__grows_in__garden1'), edge));
    // Only the superadmin flips a switch — staff may not lend themselves a hand.
    await assertFails(setDoc(doc(db(STAFF), 'config', 'staffHands'), { garden_stand: true }, { merge: true }));
    await env.withSecurityRulesDisabled(async (ctx) => { await deleteDoc(doc(ctx.firestore(), 'config', 'staffHands')); });
  });

  it('a ghost tree earns no edge, and either side may withdraw — a stranger may not', async () => {
    await seedGarden('open');
    await assertFails(setDoc(doc(db(ALICE), 'links', 'ghostTree__grows_in__garden1'), { from: 'ghostTree', rel: 'grows_in', to: 'garden1' }));
    await assertSucceeds(setDoc(doc(db(BOB), 'links', 'bobsTree__grows_in__garden1'), edge));
    await assertFails(deleteDoc(doc(db(MALLORY), 'links', 'bobsTree__grows_in__garden1')));
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'links', 'bobsTree__grows_in__garden1'))); // the keeper curates
    await assertSucceeds(setDoc(doc(db(BOB), 'links', 'bobsTree__grows_in__garden1'), edge));
    await assertSucceeds(deleteDoc(doc(db(BOB), 'links', 'bobsTree__grows_in__garden1'))); // the owner withdraws
  });
});

describe("descends_from — a gathering's lineage is made, never claimed (ring 2026-09-27)", () => {
  // The edge from a copied event to its original is minted only by functions/duplicateEvent:
  // no client hand, not even staff's link_mint, may write it; and once made it stands.
  it('no client mints the edge — not the author of both events, not staff', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'pulses', 'gatherA'), { authorId: ALICE, type: 'event', title: 'A', previousHash: 'EVENT', hash: 'ea', visibility: 'public' });
      await setDoc(doc(d, 'pulses', 'gatherB'), { authorId: ALICE, type: 'event', title: 'B', previousHash: 'EVENT', hash: 'eb', visibility: 'public' });
    });
    const edge = { lid: 'x', type: 'link', rel: 'descends_from', from: 'gatherB', to: 'gatherA', createdAt: 1 };
    await assertFails(setDoc(doc(db(ALICE), 'links', 'gatherB__descends_from__gatherA'), edge));
    await assertFails(setDoc(doc(db(STAFF), 'links', 'gatherB__descends_from__gatherA'), edge));
  });
  it('once made, the edge stands — only the staff mend removes it', async () => {
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'links', 'gatherB__descends_from__gatherA'), { lid: 'x', type: 'link', rel: 'descends_from', from: 'gatherB', to: 'gatherA', createdAt: 1 }));
    await assertFails(deleteDoc(doc(db(ALICE), 'links', 'gatherB__descends_from__gatherA')));
    await assertSucceeds(getDoc(doc(db(), 'links', 'gatherB__descends_from__gatherA'))); // world-readable, like every edge
    await assertSucceeds(deleteDoc(doc(db(STAFF), 'links', 'gatherB__descends_from__gatherA')));
  });
});

describe('offered_in — an offering stands in gardens, and is read at its level (ring 2026-12-08, the gardens)', () => {
  // ALICE authors the offerings; BOB founded the gardens (their door keeper). The same sentences
  // domain/offeringGardens states and the node is asked (tests/seed/offering-gardens).
  const sealed = <T,>(work: (d: ReturnType<typeof db>) => Promise<T>) => env.withSecurityRulesDisabled(async (ctx) => { await work(ctx.firestore() as unknown as ReturnType<typeof db>); });
  const garden = (id: string, door?: string, anchorUid = BOB) => sealed(d => setDoc(doc(d, 'communities', id), { anchorUid, name: id, domain: `${id}.online`, loveCount: 0, ...(door ? { door } : {}) }));
  const holds = (uid: string, rel: 'member' | 'steward' | 'keeper', gardenId: string) => sealed(d => setDoc(doc(d, 'links', `${uid}__${rel}__${gardenId}`), { from: uid, rel, to: gardenId }));
  const offering = (over: Record<string, unknown> = {}) => ({ authorId: ALICE, type: 'offering', title: 'Sound bath', previousHash: 'OFFERING', hash: 'of', visibility: 'public', ...over });
  const seedOffering = (id: string, over: Record<string, unknown> = {}) => sealed(d => setDoc(doc(d, 'pulses', id), offering(over)));
  const edge = (from: string, to: string) => ({ lid: 'x', type: 'link', rel: 'offered_in', from, to, createdAt: 1 });
  const stand = (uid: string, from: string, to: string) => setDoc(doc(db(uid), 'links', `${from}__offered_in__${to}`), edge(from, to));
  const stood = (from: string, to: string) => sealed(d => setDoc(doc(d, 'links', `${from}__offered_in__${to}`), edge(from, to)));
  const read = (uid: string | undefined, id: string) => getDoc(doc(db(uid), 'pulses', id));

  it('an OPEN door: the author steps in; another hand may not stand it for them', async () => {
    await garden('garden1', 'open'); await seedOffering('bowls');
    await assertFails(stand(MALLORY, 'bowls', 'garden1'));
    await assertSucceeds(stand(ALICE, 'bowls', 'garden1'));
    await assertSucceeds(getDoc(doc(db(), 'links', 'bowls__offered_in__garden1'))); // world-readable, like every edge
  });
  it('a door that is not open: the author steps in only from inside (a member, a steward)', async () => {
    await garden('garden1'); await garden('garden2', 'closed'); await garden('garden3', 'invite');
    await seedOffering('bowls', { visibility: 'private' });
    await assertFails(stand(ALICE, 'bowls', 'garden1'));       // outside an invite door
    await holds(ALICE, 'member', 'garden1');
    await assertSucceeds(stand(ALICE, 'bowls', 'garden1'));    // inside: at any level
    await holds(ALICE, 'member', 'garden2');
    await assertSucceeds(stand(ALICE, 'bowls', 'garden2'));    // a closed door admits no one new; she is already in
    await holds(ALICE, 'steward', 'garden3');
    await assertSucceeds(stand(ALICE, 'bowls', 'garden3'));    // she keeps that door
  });
  it("a door keeper welcomes another's offering only while it is public", async () => {
    await garden('garden1'); await holds(MALLORY, 'member', 'garden1');
    await seedOffering('open');
    await sealed(d => setDoc(doc(d, 'pulses', 'legacy'), { authorId: ALICE, type: 'offering', title: 'Legacy', previousHash: 'OFFERING', hash: 'lg' })); // absent = public
    await seedOffering('signedIn', { visibility: 'node' });
    await seedOffering('members', { visibility: 'community', membersOf: ['garden1'] });
    await seedOffering('quiet', { visibility: 'private' });
    await assertSucceeds(stand(BOB, 'open', 'garden1'));
    await assertSucceeds(stand(BOB, 'legacy', 'garden1'));
    await assertFails(stand(BOB, 'signedIn', 'garden1'));
    await assertFails(stand(BOB, 'members', 'garden1'));
    await assertFails(stand(BOB, 'quiet', 'garden1'));
    await assertFails(stand(MALLORY, 'open', 'garden1'));      // a member keeps no door
    await assertFails(stand(STAFF, 'open', 'garden1'));        // staff's link mint does not reach this edge
  });
  it('only a listing stands in a garden, and only in a garden that exists', async () => {
    await garden('garden1', 'open');
    await seedOffering('care', { offeredToKind: 'tree', offeredToId: 'bobsTree', offeringStatus: 'accepted' });
    await sealed(d => setDoc(doc(d, 'pulses', 'gathering'), { authorId: ALICE, type: 'event', title: 'e', previousHash: 'EVENT', hash: 'ev', visibility: 'public' }));
    await seedOffering('bowls');
    await assertFails(stand(ALICE, 'care', 'garden1'));
    await assertFails(stand(ALICE, 'gathering', 'garden1'));
    await assertFails(stand(ALICE, 'missing', 'garden1'));
    await assertFails(stand(ALICE, 'bowls', 'nowhere'));
  });
  it('the author withdraws it, the door keeper curates it out; no one else, and the edge is never rewritten', async () => {
    await garden('garden1', 'open'); await holds(MALLORY, 'member', 'garden1'); await seedOffering('bowls');
    const link = (uid: string) => doc(db(uid), 'links', 'bowls__offered_in__garden1');
    await stood('bowls', 'garden1');
    await assertFails(deleteDoc(link(MALLORY)));
    await assertFails(updateDoc(link(ALICE), { to: 'garden2' }));
    await assertSucceeds(deleteDoc(link(ALICE)));
    await stood('bowls', 'garden1');
    await assertSucceeds(deleteDoc(link(BOB)));
    // An offering whose id is another being's uid gives that being no hand over its edge.
    await seedOffering(MALLORY); await stood(MALLORY, 'garden1');
    await assertFails(deleteDoc(doc(db(MALLORY), 'links', `${MALLORY}__offered_in__garden1`)));
  });

  it("the members' level: a member reads it only where the author names the garden AND it stands there", async () => {
    // Three gardens named — the bound. CAROL founded the third (the costliest reader to prove).
    await garden('garden1'); await garden('garden2'); await garden('garden3', undefined, 'carol-uid'); await garden('garden4');
    await holds(MALLORY, 'member', 'garden2'); await holds('dora-uid', 'member', 'garden4'); await holds('erin-uid', 'member', 'garden1');
    await seedOffering('bowls', { visibility: 'community', membersOf: ['garden1', 'garden2', 'garden3'] });
    await stood('bowls', 'garden2'); await stood('bowls', 'garden3'); await stood('bowls', 'garden4');
    await assertSucceeds(read(MALLORY, 'bowls'));        // inside garden2: named, and it stands there
    await assertSucceeds(read('carol-uid', 'bowls'));    // the founder of the third garden
    await assertFails(read('erin-uid', 'bowls'));        // inside garden1: named, but it does not stand there
    await assertFails(read('dora-uid', 'bowls'));        // inside garden4: it stands there, but the author did not name it
    await assertFails(read('stranger-uid', 'bowls'));
    await assertFails(read(undefined, 'bowls'));
    await assertSucceeds(read(ALICE, 'bowls'));          // its author
    await assertSucceeds(read(STAFF, 'bowls'));
    // A member may love what they may read; one who may not read it may not.
    await sealed(d => updateDoc(doc(d, 'pulses', 'bowls'), { loveCount: 0 }));
    await assertSucceeds(toggleLove(MALLORY, 'pulses', 'bowls'));
    await assertFails(toggleLove('erin-uid', 'pulses', 'bowls'));
    // The door keeper curates it out of garden2: its members no longer read it.
    await assertSucceeds(deleteDoc(doc(db(BOB), 'links', 'bowls__offered_in__garden2')));
    await assertFails(read(MALLORY, 'bowls'));
  });
  it("a keeper's welcome never widens who may read", async () => {
    await garden('garden1'); await garden('garden2', 'open'); await holds(MALLORY, 'member', 'garden1');
    await seedOffering('bowls');
    await assertSucceeds(stand(BOB, 'bowls', 'garden1'));   // welcomed while public
    await assertSucceeds(stand(ALICE, 'bowls', 'garden2'));
    // The author narrows it to the members of garden2 alone: garden1's members do not read it…
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', 'bowls'), { visibility: 'community', membersOf: ['garden2'] }));
    await assertFails(read(MALLORY, 'bowls'));
    // …until the author names their garden too.
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', 'bowls'), { membersOf: ['garden2', 'garden1'] }));
    await assertSucceeds(read(MALLORY, 'bowls'));
  });
  it('the other levels: node for the signed-in, private for the author', async () => {
    await seedOffering('signedIn', { visibility: 'node' }); await seedOffering('quiet', { visibility: 'private' });
    await assertSucceeds(read(MALLORY, 'signedIn'));
    await assertFails(read(undefined, 'signedIn'));
    await assertSucceeds(read(ALICE, 'quiet'));
    await assertFails(read(MALLORY, 'quiet'));
  });
  it('the statement is in shape at birth, and only an offering carries one', async () => {
    const born = (id: string, data: Record<string, unknown>) => setDoc(doc(db(ALICE), 'pulses', id), data);
    await assertSucceeds(born('o1', offering({ visibility: 'community', membersOf: ['a', 'b', 'c'] })));
    await assertSucceeds(born('o2', offering({ visibility: 'node' })));
    await assertFails(born('o3', offering({ membersOf: ['a', 'b', 'c', 'd'] })));
    await assertFails(born('o4', offering({ membersOf: ['a', 7] })));
    await assertFails(born('o5', offering({ membersOf: ['a', ''] })));
    await assertFails(born('o6', offering({ membersOf: 'a' })));
    await assertFails(born('e1', { authorId: ALICE, type: 'event', title: 'e', previousHash: 'EVENT', hash: 'ev', visibility: 'public', membersOf: ['a'] }));
  });
  it("the statement is the author's to retell, in shape; no reader writes it", async () => {
    await seedOffering('bowls');
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', 'bowls'), { visibility: 'community', membersOf: ['garden1'] }));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'bowls'), { membersOf: ['a', 'b', 'c', 'd'] }));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', 'bowls'), { membersOf: ['mallorys'] }));
    await seedOffering('open');
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', 'open'), { membersOf: ['mallorys'] }));
  });
});

describe('held_for — an event is held for an offering, recorded at its birth (ring 2026-12-08, the link)', () => {
  // The edge from a newborn event to the offering it is held for travels in ONE batch with the
  // event's birth; the hand authors both. The same sentence the node's birth hand speaks
  // (migration 072) and domain/offeringEvent mayRecordHeldFor states.
  const offering = (over: Record<string, unknown> = {}) => ({ authorId: ALICE, type: 'offering', title: 'Sound bath', previousHash: 'OFFERING', hash: 'of', visibility: 'public', ...over });
  const seedOffering = (id: string, over: Record<string, unknown> = {}) => env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'pulses', id), offering(over)));
  const event = (uid: string) => ({ authorId: uid, type: 'event', title: 'Sound bath on Friday', previousHash: 'EVENT', hash: 'ev', visibility: 'public' });
  const edge = (from: string, to: string) => ({ lid: 'x', type: 'link', rel: 'held_for', from, to, createdAt: 1 });
  const born = (uid: string, eventId: string, offeringId: string, by: Record<string, unknown> = event(uid)) => {
    const d = db(uid); const batch = writeBatch(d);
    batch.set(doc(d, 'pulses', eventId), by);
    batch.set(doc(d, 'links', `${eventId}__held_for__${offeringId}`), edge(eventId, offeringId));
    return batch.commit();
  };

  it('the author of both mints it with the birth, in one batch', async () => {
    await seedOffering('bowls');
    await assertSucceeds(born(ALICE, 'gather1', 'bowls'));
    await assertSucceeds(getDoc(doc(db(), 'links', 'gather1__held_for__bowls'))); // world-readable, like every edge
  });
  it('an accepted offering of care may be held; a paused listing may be prepared for', async () => {
    await seedOffering('care', { offeredToKind: 'tree', offeredToId: 'bobsTree', offeringStatus: 'accepted' });
    await seedOffering('resting', { offeringActive: false });
    await assertSucceeds(born(ALICE, 'gather2', 'care'));
    await assertSucceeds(born(ALICE, 'gather3', 'resting'));
  });
  it('never afterwards: an event that already stands cannot be tied, even by the author of both', async () => {
    await seedOffering('bowls');
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'pulses', 'older'), event(ALICE)));
    await assertFails(setDoc(doc(db(ALICE), 'links', 'older__held_for__bowls'), edge('older', 'bowls')));
  });
  it('never without the birth: the edge alone, naming an event that is not born, is refused', async () => {
    await seedOffering('bowls');
    await assertFails(setDoc(doc(db(ALICE), 'links', 'ghost__held_for__bowls'), edge('ghost', 'bowls')));
  });
  it("never to another's offering, and never from another's event", async () => {
    await seedOffering('bowls');
    await assertFails(born(BOB, 'bobsGather', 'bowls')); // Bob's event, Alice's offering
    // Alice cannot write an event in Bob's name to hold her offering either (the pulses' birth law).
    await assertFails(born(ALICE, 'forged', 'bowls', event(BOB)));
  });
  it('never for an offering taken back or declined, nor for what is not an offering', async () => {
    await seedOffering('withdrawn', { offeredToKind: 'tree', offeredToId: 'bobsTree', offeringStatus: 'withdrawn' });
    await seedOffering('declined', { offeredToKind: 'vision', offeredToId: 'v1', offeringStatus: 'declined' });
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'pulses', 'notOffering'), event(ALICE)));
    await assertFails(born(ALICE, 'g1', 'withdrawn'));
    await assertFails(born(ALICE, 'g2', 'declined'));
    await assertFails(born(ALICE, 'g3', 'notOffering'));
    await assertFails(born(ALICE, 'g4', 'missing'));
  });
  it('the newborn must be an event', async () => {
    await seedOffering('bowls');
    await assertFails(born(ALICE, 'second', 'bowls', offering({ hash: 'o2' })));
  });
  it('staff do not mint it by the link hand, and once made it stands', async () => {
    await seedOffering('bowls');
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'pulses', 'older'), event(ALICE)));
    await assertFails(setDoc(doc(db(STAFF), 'links', 'older__held_for__bowls'), edge('older', 'bowls')));
    await assertSucceeds(born(ALICE, 'gather1', 'bowls'));
    await assertFails(deleteDoc(doc(db(ALICE), 'links', 'gather1__held_for__bowls')));
    await assertFails(updateDoc(doc(db(ALICE), 'links', 'gather1__held_for__bowls'), { to: 'other' }));
    await assertSucceeds(deleteDoc(doc(db(STAFF), 'links', 'gather1__held_for__bowls'))); // the mend
  });
  it('an event named after its own author does not make the edge deletable', async () => {
    await seedOffering('bowls');
    await assertSucceeds(born(ALICE, ALICE, 'bowls'));
    await assertFails(deleteDoc(doc(db(ALICE), 'links', `${ALICE}__held_for__bowls`)));
  });
});

describe('welcomed_by — the hand that welcomed is proven, never claimed (ring 2026-08-21)', () => {
  const seedInvite = () => env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'communityInvites', 'inv1'), { communityId: 'com1', createdBy: ALICE, createdAt: Timestamp.fromMillis(1) });
  });

  it('the newcomer marks the REAL inviter — and only the real one', async () => {
    await seedInvite();
    await assertSucceeds(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__welcomed_by__${ALICE}`),
      { from: MALLORY, rel: 'welcomed_by', to: ALICE, inviteId: 'inv1' }));
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__welcomed_by__${BOB}`),
      { from: MALLORY, rel: 'welcomed_by', to: BOB, inviteId: 'inv1' }));
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__welcomed_by__${ALICE}`),
      { from: MALLORY, rel: 'welcomed_by', to: ALICE }));
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__welcomed_by__${ALICE}`),
      { from: MALLORY, rel: 'welcomed_by', to: ALICE, inviteId: 'ghost-invite' }));
  });

  it('no one welcomes themself, and no one marks another\'s arrival', async () => {
    await seedInvite();
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communityInvites', 'invSelf'), { communityId: 'com1', createdBy: MALLORY, createdAt: Timestamp.fromMillis(1) });
    });
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__welcomed_by__${MALLORY}`),
      { from: MALLORY, rel: 'welcomed_by', to: MALLORY, inviteId: 'invSelf' }));
    await assertFails(setDoc(doc(db(BOB), 'links', `${MALLORY}__welcomed_by__${ALICE}`),
      { from: MALLORY, rel: 'welcomed_by', to: ALICE, inviteId: 'inv1' }));
  });

  it('the mark is append-only: even its subject may not erase how they arrived', async () => {
    await seedInvite();
    await assertSucceeds(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__welcomed_by__${ALICE}`),
      { from: MALLORY, rel: 'welcomed_by', to: ALICE, inviteId: 'inv1' }));
    await assertFails(deleteDoc(doc(db(MALLORY), 'links', `${MALLORY}__welcomed_by__${ALICE}`)));
    await assertSucceeds(deleteDoc(doc(db(STAFF), 'links', `${MALLORY}__welcomed_by__${ALICE}`)));
  });
});

describe('bornOn — the birthplace is frozen (ring 2026-08-21)', () => {
  it('a founding carries its portal; no later hand may move it', async () => {
    await assertSucceeds(setDoc(doc(db(MALLORY), 'communities', 'bornCom'),
      { anchorUid: MALLORY, name: 'X', domain: 'x.online', bornOn: 'perauset.web.app', loveCount: 0 }));
    await assertFails(updateDoc(doc(db(MALLORY), 'communities', 'bornCom'), { bornOn: 'lightseed.online' }));
    await assertFails(updateDoc(doc(db(STAFF), 'communities', 'bornCom'), { bornOn: 'lightseed.online' }));
    await assertSucceeds(updateDoc(doc(db(MALLORY), 'communities', 'bornCom'), { vision: 'a clearing' }));
  });
});

describe('the births are bound — every being is born signed by its own hand (ring 2026-08-17)', () => {
  const LID7 = '019f6381-48fd-7fcc-9382-e99d923f38f4'; // known-valid UUIDv7
  const CAROL = 'carol-uid';

  it('a lifetree cannot be planted wearing another uid — staff plant for others', async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'lifetrees', 'forgedTree'), { anchorUid: BOB, name: 'Forged', loveCount: 0 }));
    await assertFails(setDoc(doc(db(MALLORY), 'lifetrees', 'unsignedTree'), { name: 'Unsigned', loveCount: 0 }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'lifetrees', 'ownTree'), { anchorUid: MALLORY, name: 'Mine', loveCount: 0 }));
    await assertSucceeds(setDoc(doc(db(STAFF), 'lifetrees', 'plantedFor'), { anchorUid: BOB, name: 'For Bob', loveCount: 0 }));
  });

  it('a pulse cannot be minted in another name — nor an unsigned one', async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'forgedPulse'), { authorId: BOB, type: 'observation', title: 'x', body: '', visibility: 'public', loveCount: 0 }));
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'unsignedPulse'), { type: 'observation', title: 'x', body: '', visibility: 'public', loveCount: 0 }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'pulses', 'ownPulse'), { authorId: MALLORY, type: 'observation', title: 'x', body: '', visibility: 'public', loveCount: 0 }));
    await assertSucceeds(setDoc(doc(db(STAFF), 'pulses', 'mendPulse'), { authorId: BOB, type: 'observation', title: 'mend', body: '', visibility: 'public', loveCount: 0 }));
  });

  it('a vision wears its own author', async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'visions', 'forgedVision'), { authorId: BOB, title: 'x', visibility: 'public', loveCount: 0 }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'visions', 'ownVision'), { authorId: MALLORY, title: 'x', visibility: 'public', loveCount: 0 }));
  });

  it('a community is founded in the founder\'s own name — the anchor', async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'communities', 'forgedCom'), { anchorUid: BOB, name: 'X', domain: 'x.online', loveCount: 0 }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'communities', 'ownCom'), { anchorUid: MALLORY, name: 'X', domain: 'x.online', loveCount: 0 }));
  });

  it('a lightHouse is consecrated in the consecrator\'s own name', async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'lightHouses', 'forgedLh'), { anchorUid: BOB, name: 'X', visibility: 'public', loveCount: 0 }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'lightHouses', 'ownLh'), { anchorUid: MALLORY, name: 'X', visibility: 'public', loveCount: 0 }));
  });

  it('an alignment is proposed in the proposer\'s own name', async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'alignments', 'forgedAl'), { initiatorUid: BOB, targetUid: ALICE, status: 'PENDING', messages: [] }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'alignments', 'ownAl'), { initiatorUid: MALLORY, targetUid: BOB, status: 'PENDING', messages: [] }));
  });

  it('an intelligence: own name, or a real keeper wiring the community\'s — never arbitrary', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'links', `${BOB}__steward__com1`), { from: BOB, rel: 'steward', to: 'com1' });
    });
    await assertFails(setDoc(doc(db(MALLORY), 'intelligences', 'forgedInt'), { authorId: BOB, name: 'X', enabled: true }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'intelligences', 'ownInt'), { authorId: MALLORY, name: 'X', enabled: true }));
    // BOB is com1's steward: he may wire the community intelligence in the community ANCHOR's name…
    await assertSucceeds(setDoc(doc(db(BOB), 'intelligences', 'comInt'), { authorId: ALICE, name: 'X', enabled: true, credentialScope: 'community', credentialHolderUid: 'com1' }));
    // …but a non-keeper may not, and even a keeper may not pick an arbitrary anchor.
    await assertFails(setDoc(doc(db(MALLORY), 'intelligences', 'comIntForged'), { authorId: ALICE, name: 'X', enabled: true, credentialScope: 'community', credentialHolderUid: 'com1' }));
    await assertFails(setDoc(doc(db(BOB), 'intelligences', 'comIntWrongAnchor'), { authorId: MALLORY, name: 'X', enabled: true, credentialScope: 'community', credentialHolderUid: 'com1' }));
  });

  it('a memory is born signed; a community memory needs that community\'s keeper', async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'memories', 'unsignedMem'), { name: 'x', text: 'x', visibility: 'private' }));
    await assertFails(setDoc(doc(db(MALLORY), 'memories', 'forgedMem'), { authorId: BOB, name: 'x', text: 'x', visibility: 'private' }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'memories', 'ownMem'), { authorId: MALLORY, name: 'x', text: 'x', visibility: 'private' }));
    await assertFails(setDoc(doc(db(MALLORY), 'memories', 'comMemForged'), { authorId: MALLORY, communityId: 'com1', name: 'x', text: 'x', visibility: 'community' }));
    await assertSucceeds(setDoc(doc(db(ALICE), 'memories', 'comMem'), { authorId: ALICE, communityId: 'com1', name: 'x', text: 'x', visibility: 'community' }));
  });

  it('a hold\'s payload cannot dress it in another being\'s name', async () => {
    const soon = Date.now() + 100000;
    await assertSucceeds(setDoc(doc(db(MALLORY), 'lifetrees', 'treeB', 'holds', MALLORY), { holderUid: MALLORY, expiresAt: soon }));
    await assertFails(setDoc(doc(db(MALLORY), 'lifetrees', 'treeB', 'holds', MALLORY), { holderUid: BOB, expiresAt: soon }));
  });

  it('the hinge: a person\'s body uid may never disagree with its path', async () => {
    await assertFails(setDoc(doc(db(CAROL), 'persons', CAROL), { uid: BOB, lid: LID7, displayName: 'Carol' }));
    await assertSucceeds(setDoc(doc(db(CAROL), 'persons', CAROL), { uid: CAROL, lid: LID7, displayName: 'Carol' }));
    await assertFails(updateDoc(doc(db(ALICE), 'persons', ALICE), { uid: BOB }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'persons', ALICE), { uid: ALICE, displayName: 'Alice' }));
  });

  it('a thirsty tree asks once: its own nudge is rewritten, and nothing else about it moves', async () => {
    // ONE STANDING ASK (ring 2026-09-11). ALICE owns treeA; her tree's "water me" nudge is hers
    // to rewrite while it stands — words and the moment it last spoke, never its thread.
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'pulses', 'waterAsk'), {
        type: 'reach', careAlert: 'watering', authorId: ALICE, lifetreeId: 'treeA',
        threadId: 'grp__treeA__guardians__' + ALICE, participantUids: [ALICE, BOB],
        audience: 'guardians', isGroup: true, visibility: 'private',
        body: 'I am thirsty', content: 'I am thirsty', previousHash: 'WATER_ALERT', loveCount: 0, commentCount: 0,
      });
    });
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', 'waterAsk'), { body: '3 days', content: '3 days' }));
    // not another hand's to rewrite, even a guardian in the same thread
    await assertFails(updateDoc(doc(db(BOB), 'pulses', 'waterAsk'), { body: 'hush', content: 'hush' }));
    // and never its thread, its audience or who hears it
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'waterAsk'), { threadId: 'grp__other__guardians__' + ALICE }));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'waterAsk'), { participantUids: [ALICE, BOB, MALLORY] }));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'waterAsk'), { careAlert: 'watering', type: 'observation' }));
  });

  it("the tree's thanks is a nudge, not a block: its circle speaks it, a stranger cannot, and it is never a watering", async () => {
    // WATER_NOTICE (ring 2026-10-21): the watered-me thanks and the taking-back line are the tree's
    // off-chain word into its guardians' thread, like the thirst ask (WATER_ALERT) — born by a hand
    // of the circle (keeper, steward, guardian), private, and never carrying the watering itself.
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'links', `${BOB}__guardian__treeA`), { lid: 'g', type: 'link', rel: 'guardian', from: BOB, to: 'treeA', createdAt: Timestamp.fromMillis(1) });
    });
    const notice = (authorId: string, over: Record<string, unknown> = {}) => ({
      type: 'reach', authorId, lifetreeId: 'treeA', threadId: 'grp__treeA__guardians__' + ALICE,
      participantUids: [ALICE, BOB], audience: 'guardians', isGroup: true, visibility: 'private',
      body: 'Bob watered me — thank you!', content: 'Bob watered me — thank you!',
      previousHash: 'WATER_NOTICE', hash: 'notice-id', loveCount: 0, commentCount: 0, ...over,
    });
    await assertSucceeds(setDoc(doc(db(ALICE), 'pulses', 'thanks1'), notice(ALICE)));   // the keeper
    await assertSucceeds(setDoc(doc(db(BOB), 'pulses', 'thanks2'), notice(BOB)));       // a guardian
    await assertSucceeds(setDoc(doc(db(STAFF), 'pulses', 'thanks6'), notice(STAFF)));   // the staff hand (the lent watering hand, parity with the server)
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'thanks3'), notice(MALLORY, { participantUids: [ALICE, BOB, MALLORY] }))); // a stranger
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'thanks4'), notice(ALICE, { care: 'watering' })));     // never the watering itself
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'thanks5'), notice(ALICE, { visibility: 'public' }))); // addressed → private
    // The thirst ask is raised by the same hands — the keeper's "remind now", never a stranger's.
    await assertSucceeds(setDoc(doc(db(ALICE), 'pulses', 'ask1'), notice(ALICE, { previousHash: 'WATER_ALERT', careAlert: 'watering' })));
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'ask2'), notice(MALLORY, { previousHash: 'WATER_ALERT', careAlert: 'watering', participantUids: [ALICE, BOB, MALLORY] })));
  });

  it('anonymity is the person\'s own switch: they set it on their world-readable person, no one else does', async () => {
    // ANONYMOUS (ring 2026-09-10): persons/{uid}.anonymous + defaultTreeId are the being's own
    // hand (every reader of a name must see the flag); another being cannot flip it.
    await assertSucceeds(setDoc(doc(db(ALICE), 'persons', ALICE), { anonymous: true, defaultTreeId: 'treeA' }, { merge: true }));
    await assertFails(setDoc(doc(db(MALLORY), 'persons', ALICE), { anonymous: false }, { merge: true }));
    await assertSucceeds(getDoc(doc(db(MALLORY), 'persons', ALICE)));
  });

  it('the hinge: a newborn or backfilled lid must be a real UUIDv7', async () => {
    await assertFails(setDoc(doc(db(CAROL), 'persons', CAROL), { uid: CAROL, lid: 'not-a-lid', displayName: 'Carol' }));
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'persons', 'dora-uid'), { uid: 'dora-uid', displayName: 'Dora' });
    });
    await assertFails(updateDoc(doc(db('dora-uid'), 'persons', 'dora-uid'), { lid: 'junk' }));
    await assertSucceeds(updateDoc(doc(db('dora-uid'), 'persons', 'dora-uid'), { lid: LID7 }));
  });
});

describe('the lid is frozen — the true name is load-bearing (QR links stand on it)', () => {
  it('a tree owner may edit their tree but never its lid', async () => {
    await assertSucceeds(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { name: 'Renamed' }));
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { lid: 'forged-lid' }));
  });
  it('a lightHouse keeper and a community keeper hit the same wall', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'lightHouses', 'sanc1'), { anchorUid: ALICE, name: 'S', lid: 'true-name' });
    });
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lightHouses', 'sanc1'), { name: 'S2' }));
    await assertFails(updateDoc(doc(db(ALICE), 'lightHouses', 'sanc1'), { lid: 'forged' }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'communities', 'com1'), { name: 'Com2' }));
    await assertFails(updateDoc(doc(db(ALICE), 'communities', 'com1'), { lid: 'forged' }));
  });
  it('a Light House is released by its anchor or staff — never by a stranger (the mend of 2026-10-02: the clause named a variable that did not exist)', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'lightHouses', 'relA'), { anchorUid: ALICE, name: 'A', lid: 'rel-a', visibility: 'public' });
      await setDoc(doc(d, 'lightHouses', 'relB'), { anchorUid: ALICE, name: 'B', lid: 'rel-b', visibility: 'public' });
    });
    await assertFails(deleteDoc(doc(db(MALLORY), 'lightHouses', 'relA')));
    await assertFails(deleteDoc(doc(db(), 'lightHouses', 'relA')));
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'lightHouses', 'relA')));
    await assertSucceeds(deleteDoc(doc(db(STAFF), 'lightHouses', 'relB')));
  });
});

describe("the lifetree LIST leak — the pulse lesson, heard for trees (Lumo's review, 2026-09-07)", () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'lifetrees', 'treePublic'), { anchorUid: BOB, name: 'Open oak', visibility: 'public', validated: false, validatorId: null, loveCount: 0 });
      await setDoc(doc(d, 'lifetrees', 'treePrivate'), { anchorUid: ALICE, name: 'Hidden fig', visibility: 'private', validated: false, validatorId: null, loveCount: 0 });
    });
  });
  it('an unconstrained or over-wide anonymous list is refused whole', async () => {
    await assertFails(getDocs(query(collection(db(), 'lifetrees'))));
    await assertFails(getDocs(query(collection(db(), 'lifetrees'), where('visibility', 'in', ['public', 'node'])))); // node needs a name
    await assertFails(getDocs(query(collection(db(MALLORY), 'lifetrees'), where('anchorUid', '==', ALICE)))); // another's trees, unpinned
    await assertFails(getDocs(query(collection(db(MALLORY), 'lifetrees'), where('visibility', 'in', ['public', 'private']))));
  });
  it('a pinned list is allowed: public to anyone, node to the signed-in, one\'s own to oneself, all to staff', async () => {
    await assertSucceeds(getDocs(query(collection(db(), 'lifetrees'), where('visibility', '==', 'public'))));
    await assertSucceeds(getDocs(query(collection(db(MALLORY), 'lifetrees'), where('visibility', 'in', ['public', 'node']))));
    await assertSucceeds(getDocs(query(collection(db(ALICE), 'lifetrees'), where('anchorUid', '==', ALICE))));
    await assertSucceeds(getDocs(query(collection(db(STAFF), 'lifetrees'))));
  });
  it('a single GET keeps its own gate — a legacy tree without visibility still reads as public', async () => {
    await assertSucceeds(getDoc(doc(db(), 'lifetrees', 'treeA')));
    await assertFails(getDoc(doc(db(MALLORY), 'lifetrees', 'treePrivate')));
    await assertSucceeds(getDoc(doc(db(ALICE), 'lifetrees', 'treePrivate')));
  });
  it('a SECRET TREE is read by its circle — a keeper, steward, guardian or observer link opens it; nothing else does (ring 2026-10-01)', async () => {
    const mint = (uid: string, rel: string) => env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'links', `${uid}__${rel}__treePrivate`), { type: 'link', rel, from: uid, to: 'treePrivate' }));
    const drop = (uid: string, rel: string) => env.withSecurityRulesDisabled(async (ctx) => deleteDoc(doc(ctx.firestore(), 'links', `${uid}__${rel}__treePrivate`)));
    await mint(BOB, 'keeper');
    await mint(MALLORY, 'member'); // not a circle rel
    await assertSucceeds(getDoc(doc(db(BOB), 'lifetrees', 'treePrivate')));     // the friend, a keeper
    await assertFails(getDoc(doc(db(MALLORY), 'lifetrees', 'treePrivate')));    // a link that is not the circle's
    await assertFails(getDoc(doc(db(), 'lifetrees', 'treePrivate')));           // no one from the street
    for (const rel of ['steward', 'guardian', 'observer']) {
      await mint(MALLORY, rel);
      await assertSucceeds(getDoc(doc(db(MALLORY), 'lifetrees', 'treePrivate')));
      await drop(MALLORY, rel);
    }
    // NO KEY CUT BY THE BURGLAR (ring 2026-10-02): guarding is a self-serve door only on a tree the
    // world may see. On a private tree the guardian seat comes only through an invitation.
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__guardian__treePrivate`), { lid: 'g', type: 'link', rel: 'guardian', from: MALLORY, to: 'treePrivate', createdAt: serverTimestamp() }));
    await assertFails(getDoc(doc(db(MALLORY), 'lifetrees', 'treePrivate')));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__guardian__treePublic`), { lid: 'g', type: 'link', rel: 'guardian', from: MALLORY, to: 'treePublic', createdAt: serverTimestamp() }));
    // Stepping down closes the door again: the link gone, the tree is hidden once more.
    await drop(BOB, 'keeper');
    await assertFails(getDoc(doc(db(BOB), 'lifetrees', 'treePrivate')));
  });
  it('A GUARDIAN IS A KEY ITS KEEPERS CAN TAKE BACK (the mend of 2026-10-02): one who stepped in while the tree was public reads it after it is drawn private — until a keeper releases them', async () => {
    const guardLink = (uid: string) => doc(db(uid), 'links', `${MALLORY}__guardian__treePublic`);
    await assertSucceeds(setDoc(guardLink(MALLORY), { lid: 'g', type: 'link', rel: 'guardian', from: MALLORY, to: 'treePublic', createdAt: serverTimestamp() }));
    await env.withSecurityRulesDisabled(async (ctx) => updateDoc(doc(ctx.firestore(), 'lifetrees', 'treePublic'), { visibility: 'private' }));
    await assertSucceeds(getDoc(doc(db(MALLORY), 'lifetrees', 'treePublic')));   // the old follow is now a key
    await assertFails(deleteDoc(guardLink(ALICE)));                               // not this tree's keeper
    await assertSucceeds(deleteDoc(guardLink(BOB)));                              // its anchor — a keeper — releases her
    await assertFails(getDoc(doc(db(MALLORY), 'lifetrees', 'treePublic')));
    // A keeper by LINK holds the same hand; a keeper's own seat is still no peer's to remove.
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'links', `${ALICE}__keeper__treePublic`), { lid: 'k', type: 'link', rel: 'keeper', from: ALICE, to: 'treePublic', createdAt: 1 });
      await setDoc(doc(d, 'links', `${MALLORY}__guardian__treePublic`), { lid: 'g', type: 'link', rel: 'guardian', from: MALLORY, to: 'treePublic', createdAt: 1 });
    });
    await assertFails(deleteDoc(doc(db(BOB), 'links', `${ALICE}__keeper__treePublic`)));
    await assertSucceeds(deleteDoc(guardLink(ALICE)));
  });
  it('a GUARDIAN reads a private tree, not its growth: `circle` blocks are the carers\' and the observers\' (isTreeCircle)', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'links', `${MALLORY}__guardian__treePrivate`), { lid: 'g', type: 'link', rel: 'guardian', from: MALLORY, to: 'treePrivate', createdAt: 1 });
      await setDoc(doc(d, 'links', `${BOB}__observer__treePrivate`), { lid: 'o', type: 'link', rel: 'observer', from: BOB, to: 'treePrivate', createdAt: 1 });
      await setDoc(doc(d, 'pulses', 'leafPrivate'), { authorId: ALICE, type: 'growth', title: 'Leaf', lifetreeId: 'treePrivate', visibility: 'circle', previousHash: 'abc', hash: 'def' });
    });
    const circleBlocks = (uid: string) => getDocs(query(collection(db(uid), 'pulses'), where('lifetreeId', '==', 'treePrivate'), where('visibility', '==', 'circle')));
    await assertSucceeds(getDoc(doc(db(MALLORY), 'lifetrees', 'treePrivate')));   // the tree itself
    await assertFails(getDoc(doc(db(MALLORY), 'pulses', 'leafPrivate')));         // …not its leaves
    await assertFails(circleBlocks(MALLORY));
    await assertSucceeds(getDoc(doc(db(BOB), 'pulses', 'leafPrivate')));          // an observer sits inside
    await assertSucceeds(circleBlocks(BOB));
  });
});

const CAROL_UID = 'carol-secret-uid';
describe('THE SECRET TREE (ring 2026-10-02): private for its whole life, never another kind, never validated, granting nothing outside itself', () => {
  const seed = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'lifetrees', 'secret1'), { anchorUid: ALICE, name: 'Mycelium', treeType: 'SECRET', visibility: 'private', validated: false, validatorId: null, loveCount: 0 });
    await setDoc(doc(d, 'links', `${BOB}__keeper__secret1`), { lid: 'k', type: 'link', rel: 'keeper', from: BOB, to: 'secret1', createdAt: 1 });
    await setDoc(doc(d, 'communities', 'garden'), { name: 'Garden', anchorUid: MALLORY, domain: 'garden.org', door: 'open' });
    await setDoc(doc(d, 'pulses', 'gathering'), { authorId: MALLORY, type: 'event', title: 'Fire', visibility: 'public' });
  });
  it('is born private, or not at all — no house, no community', async () => {
    await assertSucceeds(setDoc(doc(db(ALICE), 'lifetrees', 'bornSecret'), { anchorUid: ALICE, name: 'Hidden', treeType: 'SECRET', visibility: 'private', loveCount: 0 }));
    await assertFails(setDoc(doc(db(ALICE), 'lifetrees', 'loudSecret'), { anchorUid: ALICE, name: 'Loud', treeType: 'SECRET', visibility: 'public', loveCount: 0 }));
    await assertFails(setDoc(doc(db(ALICE), 'lifetrees', 'bareSecret'), { anchorUid: ALICE, name: 'Bare', treeType: 'SECRET', loveCount: 0 }));
    await assertFails(setDoc(doc(db(ALICE), 'lifetrees', 'placedSecret'), { anchorUid: ALICE, name: 'Placed', treeType: 'SECRET', visibility: 'private', communityId: 'garden', loveCount: 0 }));
    await assertFails(setDoc(doc(db(STAFF), 'lifetrees', 'staffLoud'), { anchorUid: ALICE, name: 'Staff', treeType: 'SECRET', visibility: 'node', loveCount: 0 }));
  });
  it('stays private and secret for its whole life — keeper, staff, validator alike', async () => {
    await seed();
    await assertSucceeds(updateDoc(doc(db(BOB), 'lifetrees', 'secret1'), { name: 'Mycelium, renamed' }));
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', 'secret1'), { visibility: 'public' }));
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', 'secret1'), { visibility: 'node' }));
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', 'secret1'), { treeType: 'LIFETREE' }));
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', 'secret1'), { treeType: 'GUARDED' }));
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', 'secret1'), { validated: true, validatorId: STAFF }));
    // …and no other tree becomes a secret one by edit.
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', 'treeA'), { treeType: 'SECRET', visibility: 'private' }));
  });
  it('its growth is listed to its circle: the keeper lists circle blocks; a stranger is refused; the author lists their own private ones', async () => {
    await seed();
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'pulses', 'sg-circle'), { authorId: ALICE, lifetreeId: 'secret1', type: 'tree_growth', visibility: 'circle', hash: 'c1', previousHash: 'g' });
      await setDoc(doc(d, 'pulses', 'sg-private'), { authorId: ALICE, lifetreeId: 'secret1', type: 'tree_growth', visibility: 'private', hash: 'p1', previousHash: 'g' });
    });
    const circleQ = (uid: string) => getDocs(query(collection(db(uid), 'pulses'), where('lifetreeId', '==', 'secret1'), where('visibility', '==', 'circle')));
    await assertSucceeds(circleQ(BOB));       // a keeper
    await assertSucceeds(circleQ(ALICE));     // the anchor
    await assertFails(circleQ(MALLORY));      // a stranger
    await assertSucceeds(getDocs(query(collection(db(ALICE), 'pulses'), where('lifetreeId', '==', 'secret1'), where('visibility', '==', 'private'), where('authorId', '==', ALICE))));
    await assertFails(getDocs(query(collection(db(BOB), 'pulses'), where('lifetreeId', '==', 'secret1'), where('visibility', '==', 'private'), where('authorId', '==', ALICE))));
  });
  it('THE SECRET CIRCLE (ring 2026-10-02): a seat in secretLinks is a keeper seat — read by the circle alone, written by no client hand', async () => {
    await seed();
    const seatId = `${CAROL_UID}__keeper__secret1`;
    const seat = (uid: string) => ({ lid: 's', type: 'link', rel: 'keeper', from: uid, to: 'secret1', createdAt: 1 });
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'secretLinks', seatId), seat(CAROL_UID));
      await setDoc(doc(d, 'pulses', 'sc-circle'), { authorId: ALICE, lifetreeId: 'secret1', type: 'tree_growth', visibility: 'circle', hash: 'c1', previousHash: 'g' });
    });
    const ledger = (uid: string | undefined, field: 'to' | 'from', value: string) => getDocs(query(collection(db(uid), 'secretLinks'), where(field, '==', value)));
    // It carries every power a keeper link carries: the tree, its growth, its doorway.
    await assertSucceeds(getDoc(doc(db(CAROL_UID), 'lifetrees', 'secret1')));
    await assertSucceeds(updateDoc(doc(db(CAROL_UID), 'lifetrees', 'secret1'), { name: 'Mycelium, kept' }));
    await assertSucceeds(getDocs(query(collection(db(CAROL_UID), 'pulses'), where('lifetreeId', '==', 'secret1'), where('visibility', '==', 'circle'))));
    await assertSucceeds(setDoc(doc(db(CAROL_UID), 'treeKeepingInvites', 'sc-open'), { lifetreeId: 'secret1', lifetreeName: 'Mycelium', invitedByUserId: CAROL_UID, invitedUserId: '', open: true, role: 'keeper', status: 'pending', createdAt: 1, updatedAt: 1 }));
    // The circle reads the ledger: one's own seat, one's own seats, the whole circle of a tree one keeps.
    await assertSucceeds(getDoc(doc(db(CAROL_UID), 'secretLinks', seatId)));
    await assertSucceeds(ledger(CAROL_UID, 'from', CAROL_UID));
    await assertSucceeds(ledger(CAROL_UID, 'to', 'secret1'));
    await assertSucceeds(ledger(ALICE, 'to', 'secret1'));   // the anchor
    await assertSucceeds(ledger(BOB, 'to', 'secret1'));     // a keeper whose seat still stands in the open LIN (mid-move)
    await assertSucceeds(getDoc(doc(db(STAFF), 'secretLinks', seatId)));
    // No one else: not by id, not by tree, not by another's name, not unpinned, not from the street.
    await assertFails(getDoc(doc(db(MALLORY), 'secretLinks', seatId)));
    await assertFails(getDoc(doc(db(), 'secretLinks', seatId)));
    await assertFails(ledger(MALLORY, 'to', 'secret1'));
    await assertFails(ledger(MALLORY, 'from', CAROL_UID));
    await assertFails(ledger(undefined, 'to', 'secret1'));
    await assertFails(getDocs(query(collection(db(CAROL_UID), 'secretLinks'))));
    await assertSucceeds(ledger(MALLORY, 'from', MALLORY)); // one's own seats — none
    // And the stranger still cannot reach the tree, nor does the open LIN name the seat.
    await assertFails(getDoc(doc(db(MALLORY), 'lifetrees', 'secret1')));
    expect((await getDocs(query(collection(db(MALLORY), 'links'), where('to', '==', 'secret1')))).docs.map(d => d.id)).toEqual([`${BOB}__keeper__secret1`]);
    // The ledger speaks only for SECRET trees: a seat there on any other tree opens nothing.
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'lifetrees', 'plainPrivate'), { anchorUid: ALICE, name: 'Plain', treeType: 'LIFETREE', visibility: 'private', validated: false, validatorId: null, loveCount: 0 });
      await setDoc(doc(d, 'secretLinks', `${MALLORY}__keeper__plainPrivate`), { lid: 'x', type: 'link', rel: 'keeper', from: MALLORY, to: 'plainPrivate', createdAt: 1 });
    });
    await assertFails(getDoc(doc(db(MALLORY), 'lifetrees', 'plainPrivate')));
    await assertFails(updateDoc(doc(db(MALLORY), 'lifetrees', 'plainPrivate'), { name: 'Taken' }));
    // No client hand writes the ledger: not the anchor, not the holder, not a stranger, not staff.
    await assertFails(setDoc(doc(db(ALICE), 'secretLinks', `${MALLORY}__keeper__secret1`), seat(MALLORY)));
    await assertFails(setDoc(doc(db(MALLORY), 'secretLinks', `${MALLORY}__keeper__secret1`), seat(MALLORY)));
    await assertFails(setDoc(doc(db(STAFF), 'secretLinks', `${MALLORY}__keeper__secret1`), seat(MALLORY)));
    await assertFails(deleteDoc(doc(db(CAROL_UID), 'secretLinks', seatId)));
    await assertFails(deleteDoc(doc(db(ALICE), 'secretLinks', seatId)));
  });
  it('the forest and garden loader (getMyPrivateTreesAt) runs for anchor and keeper alike, and finds nothing for a stranger', async () => {
    await seed();
    // The anchor's ask: their own private trees.
    await assertSucceeds(getDocs(query(collection(db(ALICE), 'lifetrees'), where('anchorUid', '==', ALICE), where('visibility', '==', 'private'))));
    // Nobody may ask for another's private trees.
    await assertFails(getDocs(query(collection(db(MALLORY), 'lifetrees'), where('anchorUid', '==', ALICE), where('visibility', '==', 'private'))));
    // The keeper's ask: their circle seats, then the tree by get.
    await assertSucceeds(getDocs(query(collection(db(BOB), 'links'), where('from', '==', BOB), where('rel', 'in', ['keeper', 'steward', 'guardian', 'observer']))));
    await assertSucceeds(getDoc(doc(db(BOB), 'lifetrees', 'secret1')));
    await assertFails(getDoc(doc(db(MALLORY), 'lifetrees', 'secret1')));
  });
  it('its only seat is keeping: a keeper invites keepers, addressed or by open link — never a guardian, steward or observer', async () => {
    await seed();
    const inv = (id: string, extra: object) => setDoc(doc(db(ALICE), 'treeKeepingInvites', id), { lifetreeId: 'secret1', lifetreeName: 'Mycelium', invitedByUserId: ALICE, invitedUserId: CAROL_UID, role: 'keeper', status: 'pending', createdAt: 1, updatedAt: 1, ...extra });
    await assertSucceeds(inv('s-keeper', {}));
    await assertSucceeds(inv('s-open-keeper', { invitedUserId: '', open: true }));
    for (const role of ['guardian', 'steward', 'observer']) {
      await assertFails(inv(`s-${role}`, { role }));
      await assertFails(inv(`s-open-${role}`, { role, invitedUserId: '', open: true }));
    }
  });
  it('is read by its circle alone; takes no self-serve guardian; enlists in no event; stands in no garden', async () => {
    await seed();
    await assertSucceeds(getDoc(doc(db(BOB), 'lifetrees', 'secret1')));
    await assertFails(getDoc(doc(db(MALLORY), 'lifetrees', 'secret1')));
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__guardian__secret1`), { lid: 'g', type: 'link', rel: 'guardian', from: MALLORY, to: 'secret1', createdAt: serverTimestamp() }));
    await assertFails(setDoc(doc(db(ALICE), 'links', 'secret1__participant__gathering'), { lid: 'p', type: 'link', rel: 'participant', from: 'secret1', to: 'gathering', createdAt: serverTimestamp() }));
    await assertFails(setDoc(doc(db(ALICE), 'links', 'secret1__grows_in__garden'), { lid: 'w', type: 'link', rel: 'grows_in', from: 'secret1', to: 'garden', createdAt: serverTimestamp() }));
  });
});

describe("a tree is born unvalidated — validation is witnessed, never claimed (Lumo's review, 2026-09-07)", () => {
  it('a client cannot plant a tree already wearing validated:true or a witness', async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'lifetrees', 'selfValidated'), { anchorUid: MALLORY, name: 'Mine', validated: true, validatorId: 'someone', loveCount: 0 }));
    await assertFails(setDoc(doc(db(MALLORY), 'lifetrees', 'selfWitnessed'), { anchorUid: MALLORY, name: 'Mine', validated: false, validatorId: 'someone', loveCount: 0 }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'lifetrees', 'bornPlain'), { anchorUid: MALLORY, name: 'Mine', validated: false, validatorId: null, loveCount: 0 }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'lifetrees', 'bornBare'), { anchorUid: MALLORY, name: 'Mine', loveCount: 0 }));
  });
  it('staff alone may plant a tree that stands validated (the genesis ceremony, nature trees)', async () => {
    await assertSucceeds(setDoc(doc(db(STAFF), 'lifetrees', 'natureTree'), { anchorUid: BOB, name: 'Old yew', validated: true, validatorId: 'SYSTEM', loveCount: 0 }));
  });
  it('BORN WITH AN ANCHOR (ring 2026-10-01): no kept being is born anchorless or wearing the retired ownerId — not even by staff', async () => {
    await assertFails(setDoc(doc(db(STAFF), 'lifetrees', 'anchorless'), { ownerId: STAFF, name: 'Stale bundle', loveCount: 0 }));
    await assertFails(setDoc(doc(db(STAFF), 'lifetrees', 'noSeat'), { name: 'No seat', loveCount: 0 }));
    await assertFails(setDoc(doc(db(MALLORY), 'lifetrees', 'oldWord'), { anchorUid: MALLORY, ownerId: MALLORY, name: 'Both words', loveCount: 0 }));
    await assertFails(setDoc(doc(db(MALLORY), 'lifetrees', 'emptySeat'), { anchorUid: '', name: 'Empty', loveCount: 0 }));
    await assertFails(setDoc(doc(db(STAFF), 'lightHouses', 'anchorlessHouse'), { ownerId: STAFF, name: 'Stale house' }));
    await assertFails(setDoc(doc(db(STAFF), 'communities', 'anchorlessCom'), { ownerId: STAFF, name: 'Stale circle', domain: '', papers: [] }));
    await assertSucceeds(setDoc(doc(db(STAFF), 'lightHouses', 'namedHouse'), { anchorUid: BOB, name: 'A house for Bob' }));
  });
});

describe("an offering is made FROM a tree the offerer holds (Lumo's review, 2026-09-07)", () => {
  const offer = (fromTreeId: string) => ({ authorId: MALLORY, type: 'offering', offeringKind: 'service', title: 'A night of song', visibility: 'public', offeringActive: true,
    offeredToKind: 'tree', offeredToId: 'treeB', offeredToKeeperUid: BOB, offeringFromTreeId: fromTreeId, offeringStatus: 'open' });
  it("naming a stranger's tree as the source is refused — its chain is not the offerer's to move", async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'offerFromStranger'), offer('treeA')));
  });
  it('naming one\'s own tree, or a tree one co-owns, is allowed', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'lifetrees', 'treeM'), { anchorUid: MALLORY, name: 'Mallory pine', validated: false, validatorId: null, loveCount: 0 });
      await setDoc(doc(d, 'links', `${MALLORY}__keeper__treeA`), { type: 'link', rel: 'keeper', from: MALLORY, to: 'treeA' });
    });
    await assertSucceeds(setDoc(doc(db(MALLORY), 'pulses', 'offerFromOwn'), offer('treeM')));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'pulses', 'offerFromCoOwned'), offer('treeA')));
  });
});

describe("an addressed reach is born private (Lumo's review, 2026-09-07)", () => {
  it('a reach with a recipient or a thread cannot wear a public label', async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'loudReach'), { authorId: MALLORY, type: 'reach', recipientUid: BOB, visibility: 'public', body: 'hi', loveCount: 0 }));
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'loudThread'), { authorId: MALLORY, type: 'reach', participantUids: [MALLORY, BOB], visibility: 'node', body: 'hi', loveCount: 0 }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'pulses', 'quietReach'), { authorId: MALLORY, type: 'reach', recipientUid: BOB, participantUids: [MALLORY, BOB], visibility: 'private', body: 'hi', loveCount: 0 }));
    // A reach addressed to no one — a public reflection — may still be public.
    await assertSucceeds(setDoc(doc(db(MALLORY), 'pulses', 'openReach'), { authorId: MALLORY, type: 'reach', visibility: 'public', body: 'a thought', loveCount: 0 }));
  });
  it("the birth laws hold for every standalone record, and a labelled watering is no side door (Lumo's second look; server-held heads)", async () => {
    // Once, a pulse wearing care: 'watering' walked past the birth laws through the watering
    // fork's else-branch. The fork is gone (a watering is born only on the server, ring
    // 2026-09-23) — so the label itself is now refused from every client, and the laws bind
    // every standalone record without a fork to hide behind.
    const standalone = { authorId: MALLORY, body: 'a word', loveCount: 0 };
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'loudReach'), { ...standalone, type: 'reach', recipientUid: BOB, visibility: 'public' }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'pulses', 'quietReach'), { ...standalone, type: 'reach', recipientUid: BOB, participantUids: [MALLORY, BOB], visibility: 'private' }));
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'strangerOffer'), { ...standalone, type: 'offering', offeringKind: 'service', title: 'x', visibility: 'public', offeringActive: true,
      offeredToKind: 'tree', offeredToId: 'treeB', offeringFromTreeId: 'treeA', offeringStatus: 'open' }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'pulses', 'plain'), { ...standalone, type: 'standard', visibility: 'public' }));
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'labelledWatering'), { ...standalone, type: 'standard', care: 'watering', wateringConfirmedBy: 'pending', visibility: 'public' }));
  });
});

describe('the pulse LIST leak — provenance from the query, never per-doc (ring 2026-08-25)', () => {
  const seedFeed = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'pulses', 'evPub'), { type: 'event', visibility: 'public', title: 'Pub', authorId: MALLORY, domain: 'x', lifetreeId: 'oak', communityId: 'com1', threadId: 't1', participantUids: [ALICE] });
    await setDoc(doc(d, 'pulses', 'evNode'), { type: 'event', visibility: 'node', title: 'NodeEv', authorId: MALLORY, domain: 'x', lifetreeId: 'oak', communityId: 'com1' });
    await setDoc(doc(d, 'pulses', 'evPriv'), { type: 'event', visibility: 'private', title: 'PRIVATE', authorId: MALLORY, domain: 'x', lifetreeId: 'oak', communityId: 'com1' });
    await setDoc(doc(d, 'pulses', 'gGrowth'), { type: 'tree_growth', visibility: 'public', lifetreeId: 'oak', authorId: MALLORY });
  });
  beforeEach(seedFeed);

  // THE LEAK, REFUSED — the exact query the other side reported.
  it('anon: type==event with NO visibility filter is refused (was: returned private)', async () => {
    await assertFails(getDocs(query(collection(db(), 'pulses'), where('type', '==', 'event'))));
  });
  it('anon: any unconstrained scan or visibility-only-node query is refused', async () => {
    await assertFails(getDocs(query(collection(db(), 'pulses'))));
    await assertFails(getDocs(query(collection(db(), 'pulses'), where('visibility', 'in', ['public', 'node']))));
    await assertFails(getDocs(query(collection(db(), 'pulses'), where('lifetreeId', '==', 'oak')))); // unpinned timeline
  });

  // THE LEGITIMATE SHAPES — each still green.
  it('anon: the public floor is provable', async () => {
    await assertSucceeds(getDocs(query(collection(db(), 'pulses'), where('type', '==', 'event'), where('visibility', '==', 'public'))));
    await assertSucceeds(getDocs(query(collection(db(), 'pulses'), where('domain', '==', 'x'), where('visibility', 'in', ['public']))));
    await assertSucceeds(getDocs(query(collection(db(), 'pulses'), where('lifetreeId', '==', 'oak'), where('type', 'in', ['tree_growth', 'GROWTH']), where('visibility', '==', 'public'))));
    await assertSucceeds(getDocs(query(collection(db(), 'pulses'), where('lifetreeId', '==', 'oak'), where('visibility', 'in', ['public']))));
  });
  it('signed-in: public+node feeds, own pulses, the inbox, and a threaded fetch', async () => {
    await assertSucceeds(getDocs(query(collection(db(ALICE), 'pulses'), where('visibility', 'in', ['public', 'node']))));
    await assertSucceeds(getDocs(query(collection(db(ALICE), 'pulses'), where('authorId', '==', ALICE))));
    await assertSucceeds(getDocs(query(collection(db(ALICE), 'pulses'), where('participantUids', 'array-contains', ALICE))));
    await assertSucceeds(getDocs(query(collection(db(ALICE), 'pulses'), where('threadId', '==', 't1'), where('participantUids', 'array-contains', ALICE))));
    await assertSucceeds(getDocs(query(collection(db(ALICE), 'pulses'), where('recipientUid', '==', ALICE), where('lifetreeId', '==', 'oak'))));
  });
  it('a community MEMBER may list community-visibility pulses pinned to their community; a stranger may not', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'pulses', 'decCom'), { type: 'decision', visibility: 'community', communityId: 'com1', title: 'Decision', authorId: MALLORY });
      await setDoc(doc(d, 'links', `${ALICE}__member__com1`), { from: ALICE, rel: 'member', to: 'com1' });
    });
    await assertSucceeds(getDocs(query(collection(db(ALICE), 'pulses'), where('communityId', '==', 'com1'), where('visibility', 'in', ['public', 'node', 'community']))));
    await assertFails(getDocs(query(collection(db(BOB), 'pulses'), where('communityId', '==', 'com1'), where('visibility', 'in', ['public', 'node', 'community']))));
  });
  it('a single private event is still gettable by no one but its own hand (the get path holds)', async () => {
    await assertFails(getDoc(doc(db(), 'pulses', 'evPriv')));
    await assertFails(getDoc(doc(db(ALICE), 'pulses', 'evPriv')));
    await assertSucceeds(getDoc(doc(db(MALLORY), 'pulses', 'evPriv'))); // the author
    await assertSucceeds(getDoc(doc(db(), 'pulses', 'evPub')));         // public, anyone
  });
});

describe('pulse overlays — a pulse you cannot see is a pulse you cannot touch', () => {
  // The seam the arrays audit found (ring 2026-08-09): overlay (a) had no read gate and no
  // whose-uid constraint, so any signed-in account could forge or erase read receipts and
  // rewrite the H2H reading on any pulse whose id it knew. seenBy now moves only by
  // append-exactly-your-own-uid — the vetoes arithmetic — behind canReadPulse.
  const DM = 'dm-overlay';
  const seedDm = (seenBy: string[] = []) => env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'pulses', DM), {
      authorId: ALICE, type: 'reach', title: 'hello', body: 'hello',
      participantUids: [ALICE, BOB], seenBy,
    });
  });

  it('a reader marks a pulse seen — their own uid, appended, nothing else moved', async () => {
    await assertSucceeds(updateDoc(doc(db(MALLORY), 'pulses', 'pulseLove'), { seenBy: [MALLORY] }));
  });

  it('a receipt cannot be forged in another being\'s name', async () => {
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', 'pulseLove'), { seenBy: [BOB] }));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', 'pulseLove'), { seenBy: [MALLORY, BOB] }));
  });

  it('nor erased — what was seen stays seen', async () => {
    await env.withSecurityRulesDisabled(async (ctx) =>
      updateDoc(doc(ctx.firestore(), 'pulses', 'pulseLove'), { seenBy: [BOB] }));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', 'pulseLove'), { seenBy: [] }));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', 'pulseLove'), { seenBy: [MALLORY] })); // drops BOB
    await assertSucceeds(updateDoc(doc(db(MALLORY), 'pulses', 'pulseLove'), { seenBy: [BOB, MALLORY] }));
  });

  it('an outsider cannot touch a private reach at all — receipt or reading', async () => {
    await seedDm();
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', DM), { seenBy: [MALLORY] }));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', DM), { aiInterpretation: { happened: 'forged' } }));
  });

  it('a participant marks the reach seen; a reader refreshes the reading', async () => {
    await seedDm();
    await assertSucceeds(updateDoc(doc(db(BOB), 'pulses', DM), { seenBy: [BOB] }));
    // The H2H reading is a shared surface any READER may refresh — design, not leak.
    await assertSucceeds(updateDoc(doc(db(MALLORY), 'pulses', 'pulseLove'), { aiInterpretation: { happened: 'a reading' } }));
  });
});

describe('retraction — the author withdraws the words; the chain keeps the block', () => {
  // Ring 2026-08-10: a tree-sent reach is a block on the sender's chain, so it can never be
  // deleted — the author may only MARK it retracted, and only their own, and nothing may ride
  // along (content is frozen; on locked chains it is hashed).
  const DM='dm-retract';
  const seed = () => env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'pulses', DM), {
      authorId: ALICE, type: 'reach', title: 'r', body: 'oops', content: 'oops',
      participantUids: [ALICE, BOB], seenBy: [],
    });
  });

  it('the author retracts their own message', async () => {
    await seed();
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', DM), { retractedAt: 1, updatedAt: 1 }));
  });

  it('the other participant cannot retract it, nor an outsider', async () => {
    await seed();
    await assertFails(updateDoc(doc(db(BOB), 'pulses', DM), { retractedAt: 1, updatedAt: 1 }));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', DM), { retractedAt: 1, updatedAt: 1 }));
  });

  it('the words can never ride along — retraction marks, it does not rewrite', async () => {
    await seed();
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', DM), { retractedAt: 1, content: 'rewritten', updatedAt: 1 }));
    await assertFails(deleteDoc(doc(db(ALICE), 'pulses', DM))); // a block is never deleted
  });
});

describe("the chain is the server's — no client births a link, moves a head, or deletes a block (ring 2026-09-23)", () => {
  // Server-held heads: a link on a chain is born only by functions/mintBlock and its twins,
  // which read the head inside their transaction and seal the block over its stored bytes.
  // The rules refuse every client-born chain link, every client head move, and every client
  // delete of a chain block — the unmint too now lives on the server (functions/unmintBlock),
  // under the same law the ring of 2026-08-15 wrote (domain/unmint).
  const TREE = 'tree-chain';
  const seedChain = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'lifetrees', TREE), { anchorUid: ALICE, name: 'Chain Oak', genesisHash: 'g0', latestHash: 'h2', blockHeight: 2, validated: false, validatorId: null, loveCount: 0 });
    await setDoc(doc(d, 'links', `${BOB}__keeper__${TREE}`), { lid: 'x', type: 'link', rel: 'keeper', from: BOB, to: TREE, createdAt: 1 });
    await setDoc(doc(d, 'pulses', 'b1'), { authorId: ALICE, type: 'tree_growth', lifetreeId: TREE, hash: 'h1', previousHash: 'g0', title: 'g1' });
    await setDoc(doc(d, 'pulses', 'b2'), { authorId: ALICE, type: 'tree_growth', lifetreeId: TREE, hash: 'h2', previousHash: 'h1', title: 'g2' });
  });
  const link = (over: Record<string, unknown> = {}) => ({
    authorId: ALICE, type: 'tree_growth', lifetreeId: TREE, title: 'g3', body: '', visibility: 'public',
    hash: 'h3', previousHash: 'h2', mintedAt: 3, loveCount: 0, commentCount: 0, ...over,
  });

  it('no client births a chain link — not the owner, not with the head riding along, not staff', async () => {
    await seedChain();
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'b3'), link()));
    const store = db(ALICE);
    const b = writeBatch(store);
    b.set(doc(store, 'pulses', 'b3'), link());
    b.update(doc(store, 'lifetrees', TREE), { latestHash: 'h3', blockHeight: 3 });
    await assertFails(b.commit());
    await assertFails(setDoc(doc(db(STAFF), 'pulses', 'b3s'), link({ authorId: STAFF })));
    // A link forged onto a stale head, or onto a vision, is a link all the same.
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'b3x'), link({ previousHash: 'h1' })));
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'c1'), { authorId: ALICE, type: 'vision_growth', visionId: 'vision1', title: 'c', hash: 'v1', previousHash: 'g0' }));
  });

  it('no client-born pulse names a tree or a vision as its chain — except a person\'s sentinel-rooted reach', async () => {
    await seedChain();
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'own-timeline'), { authorId: ALICE, type: 'tree_growth', lifetreeId: TREE, title: 'no seal', visibility: 'public' }));
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'foreign-timeline'), { authorId: MALLORY, type: 'observation', lifetreeId: TREE, title: 'spam', visibility: 'public' }));
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'own-vision'), { authorId: ALICE, type: 'vision_growth', visionId: 'vision1', title: 'no seal', visibility: 'public' }));
    // The person who has no tree yet still speaks: a reach rooted in its sentinel, moving no head.
    await assertSucceeds(setDoc(doc(db(MALLORY), 'pulses', 'person-reach'), {
      authorId: MALLORY, type: 'reach', lifetreeId: MALLORY, previousHash: 'PERSON_REACH', hash: 'any',
      recipientUid: ALICE, participantUids: [MALLORY, ALICE], visibility: 'private', body: 'hello', loveCount: 0,
    }));
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'person-growth'), {
      authorId: MALLORY, type: 'tree_growth', lifetreeId: TREE, previousHash: 'PERSON_REACH', hash: 'any', title: 'x', visibility: 'public',
    }));
    // Standalone records stay the client's: an event, a decision, an observation with no chain.
    await assertSucceeds(setDoc(doc(db(ALICE), 'pulses', 'standalone-ev'), { authorId: ALICE, type: 'event', title: 'Gathering', previousHash: 'EVENT', hash: 'e1', visibility: 'public', loveCount: 0 }));
    await assertSucceeds(setDoc(doc(db(ALICE), 'pulses', 'standalone-ob'), { authorId: ALICE, type: 'observation', title: 'x', body: '', visibility: 'public', loveCount: 0 }));
  });

  it('no client moves a head — not the owner, not a keeper, not staff; the rest of the tree stays theirs', async () => {
    await seedChain();
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', TREE), { latestHash: 'h3', blockHeight: 3 }));
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', TREE), { blockHeight: 3 }));
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', TREE), { genesisHash: 'forged' }));
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', TREE), { latestHash: 'h3', blockHeight: 3 }));
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', TREE), { latestHash: 'h3', blockHeight: 3 }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lifetrees', TREE), { name: 'Chain Oak, older', updatedAt: 1 }));
    await assertSucceeds(updateDoc(doc(db(STAFF), 'lifetrees', TREE), { name: 'Mended', updatedAt: 1 }));
  });

  it('a tree and a vision are born at their root: head == genesis, height 0', async () => {
    await assertSucceeds(setDoc(doc(db(ALICE), 'lifetrees', 'born-right'), { anchorUid: ALICE, name: 'Seed', genesisHash: 'g', latestHash: 'g', blockHeight: 0, loveCount: 0 }));
    await assertFails(setDoc(doc(db(ALICE), 'lifetrees', 'born-mid'), { anchorUid: ALICE, name: 'Seed', genesisHash: 'g', latestHash: 'h5', blockHeight: 5, loveCount: 0 }));
    await assertFails(setDoc(doc(db(STAFF), 'lifetrees', 'born-mid-staff'), { anchorUid: ALICE, name: 'Seed', genesisHash: 'g', latestHash: 'h5', blockHeight: 5, loveCount: 0 }));
    await assertSucceeds(setDoc(doc(db(ALICE), 'visions', 'v-born-right'), { authorId: ALICE, title: 'V', genesisHash: 'g', latestHash: 'g', blockHeight: 0, loveCount: 0 }));
    await assertFails(setDoc(doc(db(ALICE), 'visions', 'v-born-mid'), { authorId: ALICE, title: 'V', genesisHash: 'g', latestHash: 'h5', blockHeight: 5, loveCount: 0 }));
  });

  it('no client deletes a chain block — the head, a mid-chain link, with or without a rollback, staff included', async () => {
    await seedChain();
    await assertFails(deleteDoc(doc(db(ALICE), 'pulses', 'b2')));
    await assertFails(deleteDoc(doc(db(ALICE), 'pulses', 'b1')));
    const store = db(ALICE);
    const b = writeBatch(store);
    b.delete(doc(store, 'pulses', 'b2'));
    b.update(doc(store, 'lifetrees', TREE), { latestHash: 'h1', blockHeight: 1, updatedAt: 1 });
    await assertFails(b.commit());
    await assertFails(deleteDoc(doc(db(STAFF), 'pulses', 'b2')));
    // A legacy block rooted at '0' (a first-era genesis pulse) is a chain block too.
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'pulses', 'b0'), { authorId: ALICE, type: 'tree_growth', lifetreeId: TREE, title: 'Genesis Pulse', hash: 'g0', previousHash: '0' }));
    await assertFails(deleteDoc(doc(db(ALICE), 'pulses', 'b0')));
    // A vision's contribution is a chain block too — its author cannot erase it (deleteVision lets the chain stand).
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'pulses', 'c1'), { authorId: ALICE, type: 'vision_growth', visionId: 'vision1', title: 'c', hash: 'v1', previousHash: 'g0' }));
    await assertFails(deleteDoc(doc(db(ALICE), 'pulses', 'c1')));
    // A standalone record with no chain still leaves by its author's hand.
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'pulses', 'ob1'), { authorId: ALICE, type: 'observation', title: 'x', previousHash: 'EVENT', hash: 'e' }));
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'pulses', 'ob1')));
  });

  it("the server's hand (admin) still writes the whole birth — block and head — as mintBlock does", async () => {
    await seedChain();
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      const b = writeBatch(d);
      b.set(doc(d, 'pulses', 'b3'), link());
      b.update(doc(d, 'lifetrees', TREE), { latestHash: 'h3', blockHeight: 3 });
      await b.commit();
    });
    expect((await getDoc(doc(db(ALICE), 'lifetrees', TREE))).data()?.latestHash).toBe('h3');
  });
});

describe('the place-of-record mend — only the node\'s stewards move a being between places', () => {
  // Ring 2026-08-11 (clause i3): every event is stamped at birth with the domain it was made
  // on, and the stamp decides which node's surfaces show it. Staff mend a wrong stamp with
  // exactly {domain, updatedAt, rehomedAt}; no author or community-owner overlay carries
  // `domain`, so the hand that made a being cannot move it between places. (While the general
  // staff escape (j) stands, "staff touch ONLY these keys" is not yet provable — retiring (j)
  // into enumerated staff key-sets is the named shelf item this clause begins.)
  const EV = 'ev-rehome';
  const seedEvent = () => env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'pulses', EV), {
      authorId: BOB, type: 'event', title: 'Founding', body: 'the seed event',
      communityId: 'com1', domain: 'localhost', visibility: 'public',
    });
  });

  it('staff mend the stamp — domain, updatedAt and the rehomedAt mark, nothing else', async () => {
    await seedEvent();
    await assertSucceeds(updateDoc(doc(db(STAFF), 'pulses', EV), { domain: 'perauset.web.app', updatedAt: 1, rehomedAt: 1 }));
  });

  it('the author cannot move their own event between places', async () => {
    await seedEvent();
    await assertFails(updateDoc(doc(db(BOB), 'pulses', EV), { domain: 'perauset.web.app', updatedAt: 1 }));
  });

  it('nor the community owner, nor an outsider', async () => {
    await seedEvent();
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', EV), { domain: 'perauset.web.app', updatedAt: 1 }));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', EV), { domain: 'perauset.web.app', updatedAt: 1 }));
  });

  it('the domain can never ride along on a content edit — the author edit stays content-only', async () => {
    await seedEvent();
    await assertSucceeds(updateDoc(doc(db(BOB), 'pulses', EV), { title: 'Founding Day', updatedAt: 1 }));
    await assertFails(updateDoc(doc(db(BOB), 'pulses', EV), { title: 'Founding Day', domain: 'perauset.web.app', updatedAt: 1 }));
  });
});

describe('a keeper adopts a standalone event into their place (ring 2026-09-21)', () => {
  const EV2 = 'ev-standalone';
  const seed = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'communities', 'com-pa'), { name: 'Per Auset', anchorUid: ALICE, domain: 'seed.perauset.org' });
    await setDoc(doc(d, 'communities', 'com-other'), { name: 'Other', anchorUid: BOB, domain: 'other.org' });
    await setDoc(doc(d, 'pulses', EV2), { authorId: MALLORY, type: 'event', title: 'Dance', domain: 'seed.perauset.org', visibility: 'public' });
  });

  it('the keeper of the community rooted at the event\'s domain adopts it and may make it members-only', async () => {
    await seed();
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', EV2), { communityId: 'com-pa', visibility: 'community', updatedAt: 1 }));
  });

  it('the adoption may carry the beds switch (ring 2026-12-13); a keeper of another place still adopts nothing', async () => {
    await seed();
    await assertFails(updateDoc(doc(db(BOB), 'pulses', EV2), { communityId: 'com-other', eventBeds: true, updatedAt: 1 }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', EV2), { communityId: 'com-pa', eventBeds: true, updatedAt: 1 }));
  });

  it('the author cannot adopt it; a keeper of another place cannot; no place it does not stand in', async () => {
    await seed();
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', EV2), { communityId: 'com-pa', updatedAt: 1 }));
    await assertFails(updateDoc(doc(db(BOB), 'pulses', EV2), { communityId: 'com-other', updatedAt: 1 }));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', EV2), { communityId: 'com-other', updatedAt: 1 }));
  });

  it('once adopted, the community is frozen again — even for the keeper', async () => {
    await seed();
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', EV2), { communityId: 'com-pa', updatedAt: 1 }));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', EV2), { communityId: 'com-other', updatedAt: 2 }));
  });
});

describe('a gathering may span days — the end rides beside the beginning (ring 2026-10-18)', () => {
  const EV4 = 'ev-retreat';
  const seed = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'communities', 'com-pa'), { name: 'Per Auset', anchorUid: ALICE, domain: 'seed.perauset.org' });
    await setDoc(doc(d, 'pulses', EV4), { authorId: MALLORY, type: 'event', title: 'Retreat', domain: 'seed.perauset.org', communityId: 'com-pa', visibility: 'public', eventDate: '2026-11-06T18:00' });
  });

  it('the author and the keeper may set or clear the end; a stranger may not', async () => {
    await seed();
    await assertSucceeds(updateDoc(doc(db(MALLORY), 'pulses', EV4), { eventEndDate: '2026-11-08T12:00', updatedAt: 1 }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', EV4), { eventDate: '2026-11-07T18:00', eventEndDate: '', updatedAt: 2 }));
    await assertFails(updateDoc(doc(db(BOB), 'pulses', EV4), { eventEndDate: '2026-11-08T12:00', updatedAt: 3 }));
  });

  // A BED WITH THE SIGNUP (domain/eventStay, ring 2026-12-13): the switch is one of the event's own keys.
  it('the hand that edits the gathering turns the beds switch; a stranger does not', async () => {
    await seed();
    await assertSucceeds(updateDoc(doc(db(MALLORY), 'pulses', EV4), { eventBeds: true, updatedAt: 1 }));    // the author
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', EV4), { eventBeds: false, updatedAt: 2 }));     // the community's keeper
    await assertFails(updateDoc(doc(db(BOB), 'pulses', EV4), { eventBeds: true, updatedAt: 3 }));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', EV4), { eventBeds: true, circleCommunityId: 'x', updatedAt: 4 }));   // nothing rides along
  });
  it('a gathering is born offering beds, standalone or in its community', async () => {
    await seed();
    await assertSucceeds(setDoc(doc(db(BOB), 'pulses', 'ev-born-with-beds'), { authorId: BOB, type: 'event', title: 'Vigil', previousHash: 'EVENT', hash: 'e2', visibility: 'public', eventDate: '2026-11-06T18:00', eventBeds: true }));
    await assertSucceeds(setDoc(doc(db(ALICE), 'pulses', 'ev-born-with-beds-2'), { authorId: ALICE, type: 'event', title: 'Retreat', communityId: 'com-pa', previousHash: 'COMMUNITY_EVENT', hash: 'e3', visibility: 'public', eventDate: '2026-11-06T18:00', eventBeds: true }));
  });

  it('a gathering is born with its span', async () => {
    await assertSucceeds(setDoc(doc(db(ALICE), 'pulses', 'ev-born-spanning'), { authorId: ALICE, type: 'event', title: 'Retreat', previousHash: 'EVENT', hash: 'e1', visibility: 'public', eventDate: '2026-11-06T18:00', eventEndDate: '2026-11-08T12:00' }));
  });
});

describe('the doors a record carries outward — webLinks on events (ring 2026-09-30)', () => {
  const EV3 = 'ev-with-doors';
  const seed = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'communities', 'com-pa'), { name: 'Per Auset', anchorUid: ALICE, domain: 'seed.perauset.org' });
    await setDoc(doc(d, 'pulses', EV3), { authorId: MALLORY, type: 'event', title: 'Dance', domain: 'seed.perauset.org', communityId: 'com-pa', visibility: 'public' });
  });
  const doors = [{ url: 'https://blog.example.org/', label: 'the blog' }, { url: 'https://drive.example.org/x' }];

  it('the author and the community keeper may set the doors; a stranger may not', async () => {
    await seed();
    await assertSucceeds(updateDoc(doc(db(MALLORY), 'pulses', EV3), { webLinks: doors, updatedAt: 1 }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', EV3), { webLinks: [], updatedAt: 2 }));
    await assertFails(updateDoc(doc(db(BOB), 'pulses', EV3), { webLinks: doors, updatedAt: 3 }));
  });

  it('the shape is held — a list of at most twelve, at birth and on edit', async () => {
    await seed();
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', EV3), { webLinks: 'https://example.org', updatedAt: 1 }));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', EV3), { webLinks: Array.from({ length: 13 }, () => doors[0]), updatedAt: 1 }));
    await assertSucceeds(setDoc(doc(db(ALICE), 'pulses', 'ev-born-with-doors'), { authorId: ALICE, type: 'event', title: 'Gathering', previousHash: 'EVENT', hash: 'e1', visibility: 'public', webLinks: doors }));
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'ev-born-badly'), { authorId: ALICE, type: 'event', title: 'Gathering', previousHash: 'EVENT', hash: 'e1', visibility: 'public', webLinks: { url: 'https://example.org' } }));
  });
});

describe('guardian veto — window and tenure live in the rules, not only the client', () => {
  const mintPulse = async (createdAtMs: number, guardianSinceMs?: number) => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'pulses', 'mint1'), {
        type: 'tree_growth', lifetreeId: 'treeB', authorId: BOB,
        title: 'g', body: 'g', createdAt: Timestamp.fromMillis(createdAtMs), vetoes: [],
      });
      if (guardianSinceMs !== undefined) {
        await setDoc(doc(d, 'links', `${ALICE}__guardian__treeB`), {
          rel: 'guardian', from: ALICE, to: 'treeB', type: 'link',
          createdAt: Timestamp.fromMillis(guardianSinceMs),
        });
      }
    });
  };

  it('a tenured guardian vetoes a fresh mint', async () => {
    const now = Date.now();
    await mintPulse(now - 1000, now - 100000); // guardian stood before the mint
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', 'mint1'), { vetoes: [ALICE] }));
  });
  it('a guardian minted AFTER the pulse has no voice (the sock-account door)', async () => {
    const now = Date.now();
    await mintPulse(now - 100000, now - 1000); // guardian arrived after the mint
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'mint1'), { vetoes: [ALICE] }));
  });
  it('after 72 hours the mint is settled history', async () => {
    const now = Date.now();
    await mintPulse(now - 73 * 60 * 60 * 1000, now - 80 * 60 * 60 * 1000); // old mint, older guardian
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'mint1'), { vetoes: [ALICE] }));
  });
  it('a non-guardian cannot veto at all', async () => {
    const now = Date.now();
    await mintPulse(now - 1000); // no guardian link
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', 'mint1'), { vetoes: [MALLORY] }));
  });
});

describe('the keeper circle — peers by link, minted only by the server, never keeperless', () => {
  // Ring 2026-08-12 (domain/keeperCircle): `keeper` links make FULL PEERS of the founding
  // anchorUid — but no client may mint one (only the callables do, after the living-tree
  // proof), the anchor (anchorUid) is frozen against client hands, and a peer cannot remove
  // a peer. Knocks (`keeper_request`) are self-serve and grant nothing.
  const keeperLink = (uid: string) => ({
    lid: 'x', type: 'link', rel: 'keeper', from: uid, to: 'com1',
  });

  it('no client mints a keeper link — not even for themselves, not even the owner', async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__keeper__com1`), keeperLink(MALLORY)));
    await assertFails(setDoc(doc(db(ALICE), 'links', `${BOB}__keeper__com1`), keeperLink(BOB)));
  });

  it('a keeper link holder is a full peer: edits the community, appoints stewards', async () => {
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'links', `${BOB}__keeper__com1`), keeperLink(BOB)));
    await assertSucceeds(updateDoc(doc(db(BOB), 'communities', 'com1'), { vision: 'shared', updatedAt: 1 }));
    await assertSucceeds(setDoc(doc(db(BOB), 'links', `${MALLORY}__steward__com1`),
      { lid: 'x', type: 'link', rel: 'steward', from: MALLORY, to: 'com1' }));
  });

  it('the anchor is frozen against every client hand — even the owner, even a peer', async () => {
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'links', `${BOB}__keeper__com1`), keeperLink(BOB)));
    await assertFails(updateDoc(doc(db(ALICE), 'communities', 'com1'), { anchorUid: BOB, updatedAt: 1 }));
    await assertFails(updateDoc(doc(db(BOB), 'communities', 'com1'), { anchorUid: BOB, updatedAt: 1 }));
  });

  it('a peer cannot remove a peer — a keeper leaves only by their own hand', async () => {
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'links', `${BOB}__keeper__com1`), keeperLink(BOB)));
    await assertFails(deleteDoc(doc(db(ALICE), 'links', `${BOB}__keeper__com1`)));
    await assertSucceeds(deleteDoc(doc(db(BOB), 'links', `${BOB}__keeper__com1`)));
  });

  it('a keepership knock is self-serve at a community or a tree — and only at something real', async () => {
    await assertSucceeds(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__keeper_request__com1`),
      { lid: 'x', type: 'link', rel: 'keeper_request', from: MALLORY, to: 'com1' }));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__keeper_request__treeB`),
      { lid: 'x', type: 'link', rel: 'keeper_request', from: MALLORY, to: 'treeB' }));
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__keeper_request__ghost`),
      { lid: 'x', type: 'link', rel: 'keeper_request', from: MALLORY, to: 'ghost' }));
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${BOB}__keeper_request__com1`),
      { lid: 'x', type: 'link', rel: 'keeper_request', from: BOB, to: 'com1' }));
  });

  it('the knock is declined by the community keeper or the tree owner, never a stranger', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'links', `${MALLORY}__keeper_request__com1`),
        { lid: 'x', type: 'link', rel: 'keeper_request', from: MALLORY, to: 'com1' });
      await setDoc(doc(ctx.firestore(), 'links', `${MALLORY}__keeper_request__treeB`),
        { lid: 'x', type: 'link', rel: 'keeper_request', from: MALLORY, to: 'treeB' });
    });
    await assertFails(deleteDoc(doc(db(BOB), 'links', `${MALLORY}__keeper_request__com1`)));   // BOB keeps no door at com1
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'links', `${MALLORY}__keeper_request__com1`))); // ALICE owns com1
    await assertSucceeds(deleteDoc(doc(db(BOB), 'links', `${MALLORY}__keeper_request__treeB`)));  // BOB owns treeB
  });

  it('a keeper offer is minted only by a sitting keeper, and its identity is frozen', async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'communityKeeperInvites', 'ki-forged'),
      { communityId: 'com1', invitedUserId: MALLORY, invitedByUserId: MALLORY, status: 'pending' }));
    await assertSucceeds(setDoc(doc(db(ALICE), 'communityKeeperInvites', 'ki-real'),
      { communityId: 'com1', invitedUserId: BOB, invitedByUserId: ALICE, status: 'pending' }));
    await assertSucceeds(updateDoc(doc(db(BOB), 'communityKeeperInvites', 'ki-real'), { status: 'declined' }));
    await assertFails(updateDoc(doc(db(BOB), 'communityKeeperInvites', 'ki-real'), { invitedUserId: MALLORY }));
  });
});

describe('the door — open lets beings in, closed closes ALL ways, keepers are delegated', () => {
  const SAM = 'sam-uid'; // steward of com1 — the delegated door-keeper
  const link = (from: string, rel: string, to: string, extra: object = {}) =>
    ({ lid: 'x', type: 'link', rel, from, to, ...extra, createdAt: 1 });

  // Door fixtures beside the seeded com1 (door absent = 'invite').
  const seedDoors = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'communities', 'open1'), { anchorUid: ALICE, name: 'Open', domain: 'o', door: 'open' });
    await setDoc(doc(d, 'communities', 'closed1'), { anchorUid: ALICE, name: 'Closed', domain: 'c', door: 'closed' });
    await setDoc(doc(d, 'links', `${SAM}__steward__com1`), link(SAM, 'steward', 'com1'));
  });

  it('open door: a signed-in being steps in themself; invite and closed doors refuse self-admission', async () => {
    await seedDoors();
    await assertSucceeds(setDoc(doc(db(BOB), 'links', `${BOB}__member__open1`), link(BOB, 'member', 'open1')));
    await assertFails(setDoc(doc(db(BOB), 'links', `${BOB}__member__com1`), link(BOB, 'member', 'com1')));
    await assertFails(setDoc(doc(db(BOB), 'links', `${BOB}__member__closed1`), link(BOB, 'member', 'closed1')));
  });

  it('closed door: even the knock is refused; the invite door still hears it', async () => {
    await seedDoors();
    await assertFails(setDoc(doc(db(BOB), 'links', `${BOB}__join_request__closed1`), link(BOB, 'join_request', 'closed1')));
    await assertSucceeds(setDoc(doc(db(BOB), 'links', `${BOB}__join_request__com1`), link(BOB, 'join_request', 'com1')));
  });

  it('a steward accepts a knock and cares the roster; a mere member cannot', async () => {
    await seedDoors();
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'links', `${BOB}__join_request__com1`), link(BOB, 'join_request', 'com1'));
      await setDoc(doc(d, 'links', `${MALLORY}__member__com1`), link(MALLORY, 'member', 'com1'));
    });
    await assertSucceeds(setDoc(doc(db(SAM), 'links', `${BOB}__member__com1`), link(BOB, 'member', 'com1')));
    await assertSucceeds(deleteDoc(doc(db(SAM), 'links', `${BOB}__join_request__com1`)));
    await assertSucceeds(deleteDoc(doc(db(SAM), 'links', `${MALLORY}__member__com1`)));
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${BOB}__member__com1`), link(BOB, 'member', 'com1')));
  });

  it('only the owner appoints stewards; a steward may step down; the owner may remove them', async () => {
    await seedDoors();
    await assertSucceeds(setDoc(doc(db(ALICE), 'links', `${BOB}__steward__com1`), link(BOB, 'steward', 'com1')));
    await assertFails(setDoc(doc(db(BOB), 'links', `${MALLORY}__steward__com1`), link(MALLORY, 'steward', 'com1')));
    await assertSucceeds(deleteDoc(doc(db(SAM), 'links', `${SAM}__steward__com1`)));   // steps down
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'links', `${BOB}__steward__com1`))); // owner removes
  });
});

describe('community invitations — the shareable key: live opens, revoked/expired/foreign do not', () => {
  const SAM = 'sam-uid';
  const link = (from: string, rel: string, to: string, extra: object = {}) =>
    ({ lid: 'x', type: 'link', rel, from, to, ...extra, createdAt: 1 });

  const seedInvites = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'communities', 'closed1'), { anchorUid: ALICE, name: 'Closed', domain: 'c', door: 'closed' });
    await setDoc(doc(d, 'links', `${SAM}__steward__com1`), link(SAM, 'steward', 'com1'));
    await setDoc(doc(d, 'communityInvites', 'inv-live-0001'), { communityId: 'com1', createdBy: ALICE, createdAt: 1 });
    await setDoc(doc(d, 'communityInvites', 'inv-revoked-1'), { communityId: 'com1', createdBy: ALICE, createdAt: 1, revokedAt: Timestamp.fromMillis(1000) });
    await setDoc(doc(d, 'communityInvites', 'inv-expired-1'), { communityId: 'com1', createdBy: ALICE, createdAt: 1, expiresAt: Timestamp.fromMillis(1000) });
    await setDoc(doc(d, 'communityInvites', 'inv-future-01'), { communityId: 'com1', createdBy: ALICE, createdAt: 1, expiresAt: Timestamp.fromMillis(Date.now() + 86400000) });
    await setDoc(doc(d, 'communityInvites', 'inv-closed-01'), { communityId: 'closed1', createdBy: ALICE, createdAt: 1 });
  });

  it('a live invitation admits its holder — as a member of ITS community, with the edge carrying provenance', async () => {
    await seedInvites();
    await assertSucceeds(setDoc(doc(db(BOB), 'links', `${BOB}__member__com1`),
      link(BOB, 'member', 'com1', { inviteId: 'inv-live-0001' })));
  });

  it('an unexpired deadline admits; revoked and expired do not; a foreign invite opens nothing else', async () => {
    await seedInvites();
    await assertSucceeds(setDoc(doc(db(BOB), 'links', `${BOB}__member__com1`),
      link(BOB, 'member', 'com1', { inviteId: 'inv-future-01' })));
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__member__com1`),
      link(MALLORY, 'member', 'com1', { inviteId: 'inv-revoked-1' })));
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__member__com1`),
      link(MALLORY, 'member', 'com1', { inviteId: 'inv-expired-1' })));
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__member__closed1`),
      link(MALLORY, 'member', 'closed1', { inviteId: 'inv-live-0001' }))); // com1's key, closed1's door
  });

  it('a closed door refuses even its own valid invitation', async () => {
    await seedInvites();
    await assertFails(setDoc(doc(db(BOB), 'links', `${BOB}__member__closed1`),
      link(BOB, 'member', 'closed1', { inviteId: 'inv-closed-01' })));
  });

  it('invited_by is truthful, per-community provenance: only with a real invitation for THAT community', async () => {
    await seedInvites();
    // from = newcomer, to = the community; the inviter is recoverable via the invite's createdBy.
    await assertSucceeds(setDoc(doc(db(BOB), 'links', `${BOB}__invited_by__com1`),
      link(BOB, 'invited_by', 'com1', { inviteId: 'inv-live-0001' })));
    await assertFails(setDoc(doc(db(BOB), 'links', `${BOB}__invited_by__closed1`),
      link(BOB, 'invited_by', 'closed1', { inviteId: 'inv-live-0001' }))); // com1's key, closed1 named
    await assertFails(setDoc(doc(db(BOB), 'links', `${BOB}__invited_by__com1`),
      link(BOB, 'invited_by', 'com1'))); // no invitation at all
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${BOB}__invited_by__com1`),
      link(BOB, 'invited_by', 'com1', { inviteId: 'inv-live-0001' }))); // forged actor
  });

  it('the invited_by mark is append-only — not even its subject may erase how they arrived', async () => {
    await seedInvites();
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'links', `${BOB}__invited_by__com1`), link(BOB, 'invited_by', 'com1', { inviteId: 'inv-live-0001' })));
    await assertFails(deleteDoc(doc(db(BOB), 'links', `${BOB}__invited_by__com1`)));   // the subject cannot erase it
    await assertSucceeds(deleteDoc(doc(db(STAFF), 'links', `${BOB}__invited_by__com1`))); // staff remain the escape hatch
  });

  it('keepers mint and revoke; strangers hold the key but cannot cut new ones, and revocation is one-way', async () => {
    await seedInvites();
    await assertSucceeds(setDoc(doc(db(ALICE), 'communityInvites', 'inv-by-owner1'),
      { communityId: 'com1', createdBy: ALICE, createdAt: 1 }));
    await assertSucceeds(setDoc(doc(db(SAM), 'communityInvites', 'inv-by-stewrd'),
      { communityId: 'com1', createdBy: SAM, createdAt: 1 }));
    await assertFails(setDoc(doc(db(BOB), 'communityInvites', 'inv-by-nonkpr'),
      { communityId: 'com1', createdBy: BOB, createdAt: 1 })); // not a keeper
    await assertFails(setDoc(doc(db(ALICE), 'communityInvites', 'inv-forged-by'),
      { communityId: 'com1', createdBy: BOB, createdAt: 1 })); // keeper, but forged createdBy
    await assertSucceeds(getDoc(doc(db(), 'communityInvites', 'inv-live-0001'))); // link-holder GET, signed out
    await assertSucceeds(updateDoc(doc(db(ALICE), 'communityInvites', 'inv-live-0001'),
      { revokedAt: Timestamp.fromMillis(Date.now()) }));
    await assertFails(updateDoc(doc(db(MALLORY), 'communityInvites', 'inv-future-01'),
      { revokedAt: Timestamp.fromMillis(Date.now()) }));
    await assertFails(updateDoc(doc(db(ALICE), 'communityInvites', 'inv-future-01'),
      { communityId: 'other' })); // revocation is the ONLY mutation
    // Revocation is one-way: a revoked key is never resurrected by clearing revokedAt.
    await assertFails(updateDoc(doc(db(ALICE), 'communityInvites', 'inv-revoked-1'),
      { revokedAt: null }));
    await assertFails(deleteDoc(doc(db(ALICE), 'communityInvites', 'inv-live-0001'))); // never deleted, marked
  });
});

describe('link id-binding — authority resolves by path, so the doc id must equal from__rel__to', () => {
  const link = (from: string, rel: string, to: string, extra: object = {}) =>
    ({ lid: 'x', type: 'link', rel, from, to, ...extra, createdAt: 1 });

  it('a self-serve rel cannot masquerade at a privileged path (no steward/keeper by forgery)', async () => {
    // Mallory tries to land a 'joined' link (self-serve) at the steward path for com1.
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__steward__com1`), link(MALLORY, 'joined', MALLORY)));
    // And cannot forge tree-carer power by placing a self-serve rel at a keeper path.
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__keeper__treeB`), link(MALLORY, 'joined', MALLORY)));
    // The honest self-serve write (id matches data) still succeeds.
    await assertSucceeds(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__joined__vX`), link(MALLORY, 'joined', 'vX')));
  });
});

describe('a person goes to a gathering — attends, by their own hand, only where they may read (ring 2026-12-14)', () => {
  const link = (from: string, rel: string, to: string) => ({ lid: 'x', type: 'link', rel, from, to, createdAt: serverTimestamp() });
  const go = (uid: string, eventId: string, from = uid) => setDoc(doc(db(uid), 'links', `${from}__attends__${eventId}`), link(from, 'attends', eventId));
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'pulses', 'evOpen'), { authorId: ALICE, type: 'event', title: 'Open', visibility: 'public' });
      await setDoc(doc(d, 'pulses', 'evNode'), { authorId: ALICE, type: 'event', title: 'Node', visibility: 'node' });
      await setDoc(doc(d, 'pulses', 'evPrivate'), { authorId: ALICE, type: 'event', title: 'Private', visibility: 'private' });
      await setDoc(doc(d, 'pulses', 'evMembers'), { authorId: ALICE, type: 'event', title: 'Members', visibility: 'community', communityId: 'com1' });
      // A gathering of treeB's circle (BOB keeps treeB): its carers and observers may go.
      await setDoc(doc(d, 'pulses', 'evCircle'), { authorId: ALICE, type: 'event', title: 'Circle', visibility: 'circle', lifetreeId: 'treeB' });
    });
  });

  it('one goes to a gathering they may read', async () => {
    await assertSucceeds(go(BOB, 'evOpen'));
    await assertSucceeds(go(BOB, 'evNode'));
    await assertFails(go(BOB, 'evPrivate'));
    await assertSucceeds(go(ALICE, 'evPrivate'));   // its author
    await assertSucceeds(go(STAFF, 'evPrivate'));   // staff go anywhere
    await assertFails(go(BOB, 'evMembers'));        // not a member of its community
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'links', `${BOB}__member__com1`), link(BOB, 'member', 'com1')));
    await assertSucceeds(go(BOB, 'evMembers'));
  });
  it("a circle's gathering is its tree circle's to go to — a keeper, an observer, never a stranger", async () => {
    await assertSucceeds(go(BOB, 'evCircle'));       // keeps treeB
    await assertFails(go(MALLORY, 'evCircle'));
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'links', `${MALLORY}__observer__treeB`), link(MALLORY, 'observer', 'treeB')));
    await assertSucceeds(go(MALLORY, 'evCircle'));
  });
  it('in the graph shape, at the moment the server keeps — never backdated, never carrying more', async () => {
    const at = (body: object) => setDoc(doc(db(BOB), 'links', `${BOB}__attends__evOpen`), { lid: 'x', type: 'link', rel: 'attends', from: BOB, to: 'evOpen', ...body });
    await assertFails(at({ createdAt: Timestamp.fromMillis(0) }));
    await assertFails(at({ createdAt: serverTimestamp(), weight: 9 }));
    await assertSucceeds(at({ createdAt: serverTimestamp() }));
  });
  it("staff go by their own hand, never lay another's going, nor a tree at a gathering", async () => {
    await assertFails(go(STAFF, 'evOpen', BOB));
    await assertFails(setDoc(doc(db(STAFF), 'links', 'treeB__participant__evOpen'), link('treeB', 'participant', 'evOpen')));
    await assertSucceeds(setDoc(doc(db(STAFF), 'links', 'treeB__participant__vision1'), link('treeB', 'participant', 'vision1')));
  });
  it('never for another, never to a word that is no gathering, never to nothing, never signed out', async () => {
    await assertFails(go(MALLORY, 'evOpen', BOB));
    await assertFails(go(BOB, 'pulseLove'));
    await assertFails(go(BOB, 'offer1'));
    await assertFails(go(BOB, 'missing'));
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'links', `${BOB}__attends__evOpen`), link(BOB, 'attends', 'evOpen')));
  });
  it('is laid down by its own hand, and mended by staff', async () => {
    await assertSucceeds(go(BOB, 'evOpen'));
    await assertFails(deleteDoc(doc(db(MALLORY), 'links', `${BOB}__attends__evOpen`)));
    await assertFails(deleteDoc(doc(db(ALICE), 'links', `${BOB}__attends__evOpen`)));   // not even the host
    await assertSucceeds(deleteDoc(doc(db(BOB), 'links', `${BOB}__attends__evOpen`)));
    await assertSucceeds(go(BOB, 'evOpen'));
    await assertSucceeds(deleteDoc(doc(db(STAFF), 'links', `${BOB}__attends__evOpen`)));
  });
  it('a tree no longer stands at a gathering; it still stands with a vision', async () => {
    await assertFails(setDoc(doc(db(BOB), 'links', 'treeB__participant__evOpen'), link('treeB', 'participant', 'evOpen')));
    await assertSucceeds(setDoc(doc(db(BOB), 'links', 'treeB__participant__vision1'), link('treeB', 'participant', 'vision1')));
  });
});

describe("beds — housed by a keeper or loose at a place; a bed never forges into a house", () => {
  const bed = (over: object = {}) => ({
    anchorUid: ALICE, name: 'Cedar bed', body: 'Welcome, traveller.',
    treeType: 'BED', lightHouseId: 'lh1', visibility: 'node',
    createdAt: 1, genesisHash: 'g0', latestHash: 'g0', blockHeight: 0,
    validated: false, validatorId: null, ...over,
  });
  // A loose bed: no house — a coordinate under open stars.
  const looseBed = (over: object = {}) => {
    const { lightHouseId: _dropped, ...rest } = bed({ latitude: 6.03, longitude: 81.33 }) as Record<string, unknown>;
    return { ...rest, ...over };
  };

  it('the keeper plants a bed in their own house; staff may too', async () => {
    await assertSucceeds(setDoc(doc(db(ALICE), 'lifetrees', 'bed1'), bed()));
    await assertSucceeds(setDoc(doc(db(STAFF), 'lifetrees', 'bed2'), bed({ anchorUid: STAFF })));
  });

  it("a stranger cannot plant a bed in someone else's house — nor the keeper in another's name", async () => {
    await assertFails(setDoc(doc(db(MALLORY), 'lifetrees', 'bedX'), bed({ anchorUid: MALLORY }))); // not lh1's keeper
    await assertFails(setDoc(doc(db(ALICE), 'lifetrees', 'bedY'), bed({ anchorUid: BOB })));       // forged owner
  });

  it('a loose bed at a coordinate is welcome — anyone, in their own name, no house needed', async () => {
    await assertSucceeds(setDoc(doc(db(BOB), 'lifetrees', 'bedL1'), looseBed({ anchorUid: BOB })));
    await assertSucceeds(setDoc(doc(db(BOB), 'lifetrees', 'bedL2'),
      looseBed({ anchorUid: BOB, lightHouseId: '' }))); // an explicit '' is loose too
    await assertFails(setDoc(doc(db(BOB), 'lifetrees', 'bedLf'), looseBed({ anchorUid: ALICE }))); // forged owner
  });

  it('a loose bed at a NON-place is refused: NaN, Infinity, and off-Earth coordinates are nowhere', async () => {
    await assertFails(setDoc(doc(db(BOB), 'lifetrees', 'bedN'), looseBed({ anchorUid: BOB, latitude: NaN, longitude: NaN })));
    await assertFails(setDoc(doc(db(BOB), 'lifetrees', 'bedI'), looseBed({ anchorUid: BOB, latitude: Infinity })));
    await assertFails(setDoc(doc(db(BOB), 'lifetrees', 'bedJ'), looseBed({ anchorUid: BOB, longitude: -Infinity })));
    await assertFails(setDoc(doc(db(BOB), 'lifetrees', 'bedO'), looseBed({ anchorUid: BOB, latitude: 91 })));
    await assertFails(setDoc(doc(db(BOB), 'lifetrees', 'bedP'), looseBed({ anchorUid: BOB, longitude: 181 })));
    await assertFails(setDoc(doc(db(BOB), 'lifetrees', 'bedQ'), looseBed({ anchorUid: BOB, latitude: 999, longitude: -999 })));
    // The edges of the map are still places — the poles and the antimeridian welcome a bed.
    await assertSucceeds(setDoc(doc(db(BOB), 'lifetrees', 'bedR'), looseBed({ anchorUid: BOB, latitude: 90, longitude: -180 })));
    await assertSucceeds(setDoc(doc(db(BOB), 'lifetrees', 'bedT'), looseBed({ anchorUid: BOB, latitude: -90, longitude: 180 })));
    // And zero is a real place (the equator, the meridian).
    await assertSucceeds(setDoc(doc(db(BOB), 'lifetrees', 'bedU'), looseBed({ anchorUid: BOB, latitude: 0, longitude: 0 })));
  });

  it('a bed with NEITHER a house NOR a place is still refused', async () => {
    const { latitude: _lat, longitude: _lng, ...nowhere } = looseBed();
    await assertFails(setDoc(doc(db(ALICE), 'lifetrees', 'bedZ'), nowhere));
    const { longitude: _half, ...halfPlaced } = looseBed();
    await assertFails(setDoc(doc(db(ALICE), 'lifetrees', 'bedH'), halfPlaced));            // half a coordinate
    await assertFails(setDoc(doc(db(ALICE), 'lifetrees', 'bedS'), looseBed({ latitude: '6.03' }))); // a string is no place
    // An ordinary tree still plants freely, house or no house.
    await assertSucceeds(setDoc(doc(db(BOB), 'lifetrees', 'tree2'),
      { anchorUid: BOB, name: 'Oak', treeType: 'LIFETREE', createdAt: 1, validated: false, validatorId: null }));
  });

  it('a bed never carries a domain — housed or loose, at birth (keeper or staff) or by edit', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'lifetrees', 'bedD'), bed({ domain: 'lh.online' })));
    await assertFails(setDoc(doc(db(STAFF), 'lifetrees', 'bedE'), bed({ anchorUid: STAFF, domain: 'lh.online' })));
    await assertFails(setDoc(doc(db(BOB), 'lifetrees', 'bedF'), looseBed({ anchorUid: BOB, domain: 'lh.online' })));
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'lifetrees', 'bed1'), bed());
      await setDoc(doc(ctx.firestore(), 'lifetrees', 'bedL1'), looseBed({ anchorUid: BOB }));
    });
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', 'bed1'), { domain: 'lh.online' }));
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'bedL1'), { domain: 'lh.online' }));
    // An ordinary tree still carries and changes a domain freely — the exclusion is the bed's alone.
    await assertSucceeds(setDoc(doc(db(BOB), 'lifetrees', 'tree3'),
      { anchorUid: BOB, name: 'Elm', treeType: 'LIFETREE', domain: 'com.online', createdAt: 1, validated: false, validatorId: null }));
    await assertSucceeds(updateDoc(doc(db(BOB), 'lifetrees', 'tree3'), { domain: 'other.online' }));
  });

  it('the domain-freeze binds even staff: a staff edit cannot give a bed a domain', async () => {
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'lifetrees', 'bed1'), bed()));
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', 'bed1'), { domain: 'lh.online' }));
    // Staff's broad powers otherwise breathe on — the frozen fields still bend to them.
    await assertSucceeds(updateDoc(doc(db(STAFF), 'lifetrees', 'bed1'),
      { name: 'Willow bed', validated: true, validatorId: STAFF }));
    // And a staff edit on an ordinary tree's domain remains free.
    await assertSucceeds(updateDoc(doc(db(STAFF), 'lifetrees', 'treeB'), { domain: 'staff.online' }));
  });

  it('a bed stays a bed — and a tree never becomes one', async () => {
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'lifetrees', 'bed1'), bed()));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lifetrees', 'bed1'), { name: 'Willow bed' }));
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', 'bed1'), { treeType: 'LIFETREE' }));   // out of bed-hood
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { treeType: 'BED' })); // never becomes one
    await assertSucceeds(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { treeType: 'GUARDED', isNature: true })); // convert still breathes
  });

  // ROOMS AND FURNITURE (ring 2026-12-10, domain/bedUnit): a room and a piece of furniture are
  // marks on the bed, so they are set through the bed's own edit door — its carer's hand.
  it("a bed's room and furniture are its keeper's to mark — at birth and after — and no stranger's", async () => {
    const room = { roomId: 'r-oak', roomName: 'Oak', roomShared: false };
    await assertSucceeds(setDoc(doc(db(ALICE), 'lifetrees', 'bedRoom'), bed(room)));          // born in a room
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'lifetrees', 'bed1'), bed()));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lifetrees', 'bed1'), room));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lifetrees', 'bed1'), { roomShared: true }));  // opened to others
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lifetrees', 'bed1'), { pieceId: 'p1', pieceKind: 'one', pieceShared: false }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lifetrees', 'bed1'), { roomId: '', roomName: '', roomShared: false })); // out of the room
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'bed1'), { roomShared: true }));      // a guest opens no room
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'bed1'), { pieceId: '' }));           // and parts no double
  });

  it("containment is soft: a bed may go loose or come home, but never into a house its writer doesn't keep", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'lifetrees', 'bed1'), bed({ latitude: 6.03, longitude: 81.33 }));
      await setDoc(doc(ctx.firestore(), 'lightHouses', 'lh2'), { anchorUid: BOB, name: "Bob's Light", lid: 'lh2-lid' });
    });
    // The owner may clear the house — the bed goes loose, chain intact.
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lifetrees', 'bed1'), { lightHouseId: '' }));
    // And point it home again — ALICE keeps lh1.
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lifetrees', 'bed1'), { lightHouseId: 'lh1' }));
    // But never into a house the writer does not keep — real (Bob's) or imaginary.
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', 'bed1'), { lightHouseId: 'lh2' }));
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', 'bed1'), { lightHouseId: 'lh-nowhere' }));
  });

  it('a loose bed keeps its REAL place for LIFE — no edit may strand it at a non-place', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'lifetrees', 'bedL1'), looseBed({ anchorUid: BOB }));
      await setDoc(doc(ctx.firestore(), 'lifetrees', 'bed1'), bed()); // housed — carries no coordinate
    });
    // The owner may not push their own loose bed off the map, into NaN, or into nowhere.
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'bedL1'), { latitude: 999 }));
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'bedL1'), { latitude: NaN }));
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'bedL1'), { latitude: deleteField() }));
    // A coordinate-less housed bed cannot be cut loose into placelessness…
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', 'bed1'), { lightHouseId: '' }));
    // …but going loose WITH a real place remains a legitimate soft-home move.
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lifetrees', 'bed1'),
      { lightHouseId: '', latitude: 6.03, longitude: 81.33 }));
    // An overlay that leaves the coordinate untouched still breathes: initiate validation
    // on a real-placed loose bed (the after-state is still a real place).
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lifetrees', 'bedL1'),
      { validated: true, validatorId: ALICE, updatedAt: 1 }));
    // And an ordinary owner edit on the real-placed loose bed passes untroubled.
    await assertSucceeds(updateDoc(doc(db(BOB), 'lifetrees', 'bedL1'), { name: 'Fern bed' }));
  });

  it('bed-hood is immutable for EVERY writer — even staff cannot lift a bed into the forest', async () => {
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'lifetrees', 'bed1'), bed({ validated: true, validatorId: STAFF })));
    // Staff can neither promote a bed out of bed-hood nor press a tree into it.
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', 'bed1'), { treeType: 'LIFETREE' }));
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', 'treeB'), { treeType: 'BED' }));
    // Staff's dimming hand still reaches a bed's validation…
    await assertSucceeds(updateDoc(doc(db(STAFF), 'lifetrees', 'bed1'), { validated: false, validatorId: null }));
    // …and the owner's LIFETREE<->GUARDED conversion still breathes, both ways.
    await assertSucceeds(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { treeType: 'GUARDED' }));
    await assertSucceeds(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { treeType: 'LIFETREE' }));
  });

  it('the place gate binds staff at birth too — no hand may plant a placeless loose bed', async () => {
    const { latitude: _lat, longitude: _lng, ...nowhere } = looseBed({ anchorUid: STAFF });
    await assertFails(setDoc(doc(db(STAFF), 'lifetrees', 'bedSA'), nowhere));                                  // no coordinate
    await assertFails(setDoc(doc(db(STAFF), 'lifetrees', 'bedSB'), looseBed({ anchorUid: STAFF, latitude: NaN }))); // a non-place
    await assertSucceeds(setDoc(doc(db(STAFF), 'lifetrees', 'bedSC'), looseBed({ anchorUid: STAFF })));          // a real place
    await assertSucceeds(setDoc(doc(db(STAFF), 'lifetrees', 'bedSD'), bed({ anchorUid: STAFF })));               // housed — no coordinate needed
  });
});

describe('stays — a request to sleep in a BED; hostUid is the bed keeper, frozen after birth', () => {
  const stay = (over: object = {}) => ({
    bedId: 'bedStay', bedName: 'Cedar', lightHouseId: 'lh1',
    uid: BOB, guestName: 'Bob', guestTreeId: 'gt', guestTreeName: 'Bob\'s Oak', guestTreeGrowthUrl: '',
    hostUid: ALICE, fromDate: '2026-09-01', toDate: '2026-09-04', nights: 3, status: 'requested', ...over,
  });

  it('a guest requests a stay on a bed — hostUid must be that bed\'s keeper', async () => {
    await assertSucceeds(setDoc(doc(db(BOB), 'stays', 's1'), stay()));
    await assertFails(setDoc(doc(db(BOB), 'stays', 's2'), stay({ hostUid: BOB })));        // forged host
    await assertFails(setDoc(doc(db(BOB), 'stays', 's3'), stay({ uid: ALICE })));           // forged guest
    await assertFails(setDoc(doc(db(BOB), 'stays', 's4'), stay({ status: 'accepted' })));   // no self-accept
    await assertFails(setDoc(doc(db(BOB), 'stays', 's5'), stay({ bedId: '' })));            // must name a bed
    await assertFails(setDoc(doc(db(BOB), 'stays', 's6'), stay({ fromDate: '2026-09-05', toDate: '2026-09-04' }))); // reversed range
    await assertFails(setDoc(doc(db(BOB), 'stays', 's7'), stay({ fromDate: '2026-09-04', toDate: '2026-09-04' }))); // zero nights
  });

  it('a stay cannot aim at a non-bed (only a BED carries beds)', async () => {
    // treeB is a LIFETREE owned by BOB — even as its owner, BOB cannot host a stay on it.
    await assertFails(setDoc(doc(db(BOB), 'stays', 'sT'), stay({ bedId: 'treeB', hostUid: BOB })));
  });

  it('only the bed keeper flips status; bedId and the guest face are frozen after birth', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'stays', 's1'), stay()));
    await assertFails(updateDoc(doc(db(BOB), 'stays', 's1'), { status: 'accepted' }));          // guest can't accept
    await assertSucceeds(updateDoc(doc(db(ALICE), 'stays', 's1'), { status: 'accepted' }));     // keeper can
    await assertFails(updateDoc(doc(db(ALICE), 'stays', 's1'), { status: 'accepted', bedId: 'other' })); // bedId frozen
    await assertFails(updateDoc(doc(db(ALICE), 'stays', 's1'), { guestTreeName: 'spoofed' }));  // the face is frozen
  });

  it('a stay may name the unit it asks for — its room or its piece — and nothing else; frozen after birth', async () => {
    await assertSucceeds(setDoc(doc(db(BOB), 'stays', 'u1'), stay({ unit: 'room' })));
    await assertSucceeds(setDoc(doc(db(BOB), 'stays', 'u2'), stay({ unit: 'piece' })));
    await assertFails(setDoc(doc(db(BOB), 'stays', 'u3'), stay({ unit: 'palace' })));
    await assertFails(setDoc(doc(db(BOB), 'stays', 'u4'), stay({ unit: 'bed' })));   // a bed alone says nothing
    await assertFails(setDoc(doc(db(BOB), 'stays', 'u5'), stay({ unit: null })));
    await assertFails(updateDoc(doc(db(ALICE), 'stays', 'u1'), { status: 'accepted', unit: 'piece' })); // the keeper cannot change what was asked
    await assertSucceeds(updateDoc(doc(db(ALICE), 'stays', 'u1'), { status: 'accepted' }));
  });

  // A BED WITH THE SIGNUP (domain/eventStay, ring 2026-12-13): the gathering is the guest's word.
  it('a stay may name the gathering it was asked with — short strings, judged against nothing, frozen after birth', async () => {
    await assertSucceeds(setDoc(doc(db(BOB), 'stays', 'e1'), stay({ eventId: 'ev-retreat', eventTitle: 'Retreat' })));
    await assertSucceeds(setDoc(doc(db(BOB), 'stays', 'e2'), stay({ eventId: 'no-such-gathering' })));   // not judged: it grants nothing
    await assertSucceeds(setDoc(doc(db(BOB), 'stays', 'e3'), stay({ eventId: 'ev-retreat', eventTitle: 'x'.repeat(240) })));
    // The length is counted in characters, not bytes: a title in another script fits as long.
    await assertSucceeds(setDoc(doc(db(BOB), 'stays', 'e10'), stay({ eventId: 'ev-retreat', eventTitle: '聚'.repeat(240) })));
    await assertFails(setDoc(doc(db(BOB), 'stays', 'e4'), stay({ eventId: '' })));
    await assertFails(setDoc(doc(db(BOB), 'stays', 'e5'), stay({ eventId: 7 })));
    await assertFails(setDoc(doc(db(BOB), 'stays', 'e6'), stay({ eventId: null })));
    await assertFails(setDoc(doc(db(BOB), 'stays', 'e7'), stay({ eventId: 'x'.repeat(129) })));
    await assertFails(setDoc(doc(db(BOB), 'stays', 'e8'), stay({ eventId: 'ev-retreat', eventTitle: 'x'.repeat(241) })));
    await assertFails(setDoc(doc(db(BOB), 'stays', 'e9'), stay({ eventId: 'ev-retreat', eventTitle: ['Retreat'] })));
    await assertFails(updateDoc(doc(db(ALICE), 'stays', 'e1'), { status: 'accepted', eventId: 'another' }));   // the keeper cannot rename it
    await assertFails(updateDoc(doc(db(ALICE), 'stays', 'e2'), { status: 'accepted', eventTitle: 'Invented' }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'stays', 'e1'), { status: 'accepted' }));
  });

  it('occupancy is public to read, keeper-only to write — no forged availability', async () => {
    await assertSucceeds(setDoc(doc(db(ALICE), 'lifetrees', 'bedStay', 'occupancy', 's1'), { fromDate: '2026-09-01', toDate: '2026-09-04' }));
    await assertFails(setDoc(doc(db(BOB), 'lifetrees', 'bedStay', 'occupancy', 's2'), { fromDate: '2026-09-10', toDate: '2026-09-12' }));
    await assertSucceeds(getDoc(doc(db(BOB), 'lifetrees', 'bedStay', 'occupancy', 's1'))); // any signed-in guest sees busy/free
    await assertSucceeds(getDoc(doc(db(), 'lifetrees', 'bedStay', 'occupancy', 's1')));    // public: a signed-OUT visitor too
  });

  it("a view-hold is yours alone — you cannot forge or steal another being's", async () => {
    await assertSucceeds(setDoc(doc(db(BOB), 'lifetrees', 'bedStay', 'holds', BOB), { holderUid: BOB, expiresAt: Date.now() + 60000 }));
    await assertFails(setDoc(doc(db(BOB), 'lifetrees', 'bedStay', 'holds', ALICE), { holderUid: ALICE, expiresAt: Date.now() + 60000 })); // not your doc
    await assertFails(setDoc(doc(db(BOB), 'lifetrees', 'bedStay', 'holds', BOB), { holderUid: BOB, expiresAt: 9999999999999 })); // no far-future hostage
    await assertSucceeds(getDoc(doc(db(ALICE), 'lifetrees', 'bedStay', 'holds', BOB))); // readable by anyone signed in
  });
});

describe('networkInvites — consuming cannot rewrite the email, inviter, or the node it carries', () => {
  const seedInvite = () => env.withSecurityRulesDisabled(async (ctx) =>
    setDoc(doc(ctx.firestore(), 'networkInvites', 'ninv1'), {
      email: 'newcomer@x.com', invitedByUserId: ALICE, status: 'pending', createdAt: 1,
      nodeCommunityId: 'com1', nodeDomain: 'perauset.com',
    }));

  it('the invited user consumes it — accepted, stamping themselves, node fields intact', async () => {
    await seedInvite();
    await assertSucceeds(updateDoc(doc(db(BOB), 'networkInvites', 'ninv1'),
      { status: 'accepted', acceptedByUserId: BOB, acceptedAt: 2 }));
  });

  it('cannot re-stamp the node, the inviter, the email, or accept as someone else', async () => {
    await seedInvite();
    await assertFails(updateDoc(doc(db(BOB), 'networkInvites', 'ninv1'),
      { status: 'accepted', acceptedByUserId: BOB, nodeCommunityId: 'other' }));   // forged node
    await assertFails(updateDoc(doc(db(BOB), 'networkInvites', 'ninv1'),
      { status: 'accepted', acceptedByUserId: BOB, nodeDomain: 'evil.com' }));      // forged domain
    await assertFails(updateDoc(doc(db(BOB), 'networkInvites', 'ninv1'),
      { status: 'accepted', acceptedByUserId: BOB, invitedByUserId: BOB }));        // forged inviter
    await assertFails(updateDoc(doc(db(BOB), 'networkInvites', 'ninv1'),
      { status: 'accepted', acceptedByUserId: MALLORY }));                          // accept as another
  });
});

describe("lightHouses — the community's choice is LAW: membership enforced at rest", () => {
  const CAROL = 'carol-uid'; // a keeper who consecrates houses in com1
  // BOB belongs to com1 (ALICE's community); MALLORY does not. Houses at each visibility tier.
  const seedHouses = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'links', `${BOB}__member__com1`), { lid: 'x', type: 'link', rel: 'member', from: BOB, to: 'com1', createdAt: 1 });
    await setDoc(doc(d, 'lightHouses', 'lhPublic'),  { anchorUid: CAROL,   name: 'Beacon',    lid: 'lhp',  communityId: 'com1', visibility: 'public' });
    await setDoc(doc(d, 'lightHouses', 'lhNode'),    { anchorUid: CAROL,   name: 'Nodehouse', lid: 'lhn',  communityId: 'com1', visibility: 'node' });
    await setDoc(doc(d, 'lightHouses', 'lhComm'),    { anchorUid: CAROL,   name: 'Hearth',    lid: 'lhc',  communityId: 'com1', visibility: 'community' });
    await setDoc(doc(d, 'lightHouses', 'lhDefault'), { anchorUid: CAROL,   name: 'Old',       lid: 'lhd',  communityId: 'com1' }); // absent visibility
    await setDoc(doc(d, 'lightHouses', 'lhMallory'), { anchorUid: MALLORY, name: 'Mine',      lid: 'lhm',  communityId: 'com1', visibility: 'community' });
  });

  it('public houses are readable by everyone, signed-in or not', async () => {
    await seedHouses();
    await assertSucceeds(getDoc(doc(db(), 'lightHouses', 'lhPublic')));        // signed-out
    await assertSucceeds(getDoc(doc(db(BOB), 'lightHouses', 'lhPublic')));     // member
    await assertSucceeds(getDoc(doc(db(MALLORY), 'lightHouses', 'lhPublic'))); // non-member
  });

  it('node houses open to any signed-in being, but the signed-out are turned away', async () => {
    await seedHouses();
    await assertSucceeds(getDoc(doc(db(BOB), 'lightHouses', 'lhNode')));
    await assertSucceeds(getDoc(doc(db(MALLORY), 'lightHouses', 'lhNode'))); // signed-in non-member still sees node
    await assertFails(getDoc(doc(db(), 'lightHouses', 'lhNode')));           // signed-out cannot
  });

  it('a community house is law: a member reads it; a signed-in NON-member cannot; nor the signed-out', async () => {
    await seedHouses();
    await assertSucceeds(getDoc(doc(db(BOB), 'lightHouses', 'lhComm')));   // member link
    await assertSucceeds(getDoc(doc(db(ALICE), 'lightHouses', 'lhComm'))); // com1's owner is a member
    await assertFails(getDoc(doc(db(MALLORY), 'lightHouses', 'lhComm')));  // signed-in, but no membership — the veil is now a wall
    await assertFails(getDoc(doc(db(), 'lightHouses', 'lhComm')));         // signed-out
  });

  it('absent visibility behaves as community — the default is private, member-only', async () => {
    await seedHouses();
    await assertSucceeds(getDoc(doc(db(BOB), 'lightHouses', 'lhDefault')));
    await assertFails(getDoc(doc(db(MALLORY), 'lightHouses', 'lhDefault')));
    await assertFails(getDoc(doc(db(), 'lightHouses', 'lhDefault')));
  });

  it('the owner reads their own community house even as a non-member; staff read any', async () => {
    await seedHouses();
    await assertSucceeds(getDoc(doc(db(MALLORY), 'lightHouses', 'lhMallory'))); // owner, though not in com1
    await assertSucceeds(getDoc(doc(db(STAFF), 'lightHouses', 'lhComm')));      // staff sees any
    await assertSucceeds(getDoc(doc(db(STAFF), 'lightHouses', 'lhDefault')));
  });
});

describe('visions — the idea-twin grows its own chain; the genesis is frozen', () => {
  // BOB authors the vision; its head advances by contributions (mintBlock on: 'vision', the
  // server's hand), its root is sealed once — born a chain once, by the backfill, never rewritten.
  const seedVisions = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'visions', 'v1'), {
      authorId: BOB, title: 'V', visibility: 'public', lid: 'v1-lid',
      genesisHash: 'g0', latestHash: 'g0', blockHeight: 0,
    });
    // A legacy vision, minted before the twins grew chains — no genesis yet.
    await setDoc(doc(d, 'visions', 'vLegacy'), { authorId: BOB, title: 'Old', visibility: 'public', lid: 'vL-lid' });
  });

  it("the head is the server's (ring 2026-09-23): not even the author advances it; the words stay the author's", async () => {
    await seedVisions();
    await assertFails(updateDoc(doc(db(BOB), 'visions', 'v1'), { latestHash: 'h1', blockHeight: 1 }));
    await assertFails(updateDoc(doc(db(STAFF), 'visions', 'v1'), { latestHash: 'h1', blockHeight: 1 }));
    await assertSucceeds(updateDoc(doc(db(BOB), 'visions', 'v1'), { body: 'clearer now' }));
  });

  it('the retired tree field is written by no hand: a vision stands in a tree by a ground (ring 2026-11-18)', async () => {
    await seedVisions();
    await assertFails(updateDoc(doc(db(BOB), 'visions', 'v1'), { lifetreeId: 't1' }));
    await assertFails(updateDoc(doc(db(STAFF), 'visions', 'v1'), { lifetreeId: 't1' }));
    await assertFails(setDoc(doc(db(BOB), 'visions', 'vNew'), { authorId: BOB, title: 'N', visibility: 'public', lifetreeId: 't1' }));
    await assertFails(setDoc(doc(db(STAFF), 'visions', 'vStaff'), { authorId: BOB, title: 'N', visibility: 'public', lifetreeId: 't1' }));
    await assertSucceeds(setDoc(doc(db(BOB), 'visions', 'vFree'), { authorId: BOB, title: 'N', visibility: 'public' }));
  });

  it("a stranger cannot grow (advance) someone else's vision", async () => {
    await seedVisions();
    await assertFails(updateDoc(doc(db(MALLORY), 'visions', 'v1'), { latestHash: 'h1', blockHeight: 1 }));
  });

  it('the genesis is frozen — even the author cannot rewrite or forge it, alone or smuggled along', async () => {
    await seedVisions();
    await assertFails(updateDoc(doc(db(BOB), 'visions', 'v1'), { genesisHash: 'forged' }));
    await assertFails(updateDoc(doc(db(BOB), 'visions', 'v1'), { latestHash: 'h1', blockHeight: 1, genesisHash: 'forged' }));
  });

  it('a legacy vision may be BORN a chain once (absent genesis set) — by its author or by staff (the backfill)', async () => {
    await seedVisions();
    await assertSucceeds(updateDoc(doc(db(BOB), 'visions', 'vLegacy'), { genesisHash: 'g0', latestHash: 'g0', blockHeight: 0 }));
    await seedVisions(); // reset the legacy vision back to chainless
    await assertSucceeds(updateDoc(doc(db(STAFF), 'visions', 'vLegacy'), { genesisHash: 'g0', latestHash: 'g0', blockHeight: 0 }));
  });

  it('the lid stays frozen on a vision (the true name is load-bearing)', async () => {
    await seedVisions();
    await assertFails(updateDoc(doc(db(BOB), 'visions', 'v1'), { lid: 'forged' }));
  });

  it('a broad vision list cannot sweep private records into a client', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'visions', 'vNode'), { authorId: ALICE, title: 'Node', visibility: 'node' });
      await setDoc(doc(d, 'visions', 'vPrivate'), { authorId: ALICE, title: 'Private', visibility: 'private' });
      await setDoc(doc(d, 'visions', 'vUnlisted'), { authorId: ALICE, title: 'Old unlisted vision' });
    });

    // The attack the public menu exposed: no visibility constraint. It must fail as a whole.
    await assertFails(getDocs(query(collection(db(), 'visions'))));
    await assertFails(getDocs(query(collection(db(MALLORY), 'visions'))));

    const publicSnap = await assertSucceeds(getDocs(query(
      collection(db(), 'visions'),
      where('visibility', '==', 'public'),
    )));
    expect(publicSnap.docs.every(d => d.data().visibility === 'public')).toBe(true);

    const signedInSnap = await assertSucceeds(getDocs(query(
      collection(db(MALLORY), 'visions'),
      where('visibility', 'in', ['public', 'node']),
    )));
    expect(signedInSnap.docs.every(d => ['public', 'node'].includes(d.data().visibility))).toBe(true);

    // An author may still list all of their own visions, including private and unlisted ones.
    const mine = await assertSucceeds(getDocs(query(
      collection(db(ALICE), 'visions'),
      where('authorId', '==', ALICE),
    )));
    expect(mine.docs.map(d => d.id)).toEqual(expect.arrayContaining(['vPrivate', 'vUnlisted']));
  });
});

describe('covenants — the two-sided mint: proposer names parties, each signs only their own slot', () => {
  const CAROL = 'carol-uid';
  // cov1: ALICE proposes; ALICE + BOB are its two parties (quorum 2). ALICE is both proposer and party.
  const seedCov = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'covenants', 'cov1'), {
      lid: 'cov1-lid', genesisHash: 'g0', latestHash: 'g0', blockHeight: 0,
      kind: 'covenant', title: 'We care together', body: 'Each waters when able.',
      quorum: 2, proposedBy: ALICE, status: 'proposed',
    });
    await setDoc(doc(d, 'links', `${ALICE}__party__cov1`), { lid: 'pa', type: 'link', rel: 'party', from: ALICE, to: 'cov1', role: 'initiator', createdAt: 1 });
    await setDoc(doc(d, 'links', `${BOB}__party__cov1`), { lid: 'pb', type: 'link', rel: 'party', from: BOB, to: 'cov1', createdAt: 1 });
  });
  const covDoc = (over: object = {}) => ({
    lid: 'l', genesisHash: 'g', latestHash: 'g', blockHeight: 0,
    kind: 'covenant', title: 'T', body: 'B', quorum: 1, proposedBy: ALICE, status: 'proposed', ...over,
  });
  const party = (uid: string, extra: object = {}) => ({ lid: 'x', type: 'link', rel: 'party', from: uid, to: 'cov1', ...extra, createdAt: 1 });
  const sig = {
    sig: 'base64-signature',
    pubkey: SIGNING_PUBKEY,
    version: 3,
    keyFingerprint: SIGNING_FP,
    epochId: SIGNING_EPOCH,
    recordedAt: serverTimestamp(),
  };

  it('the proposer creates it naming themselves; a stranger cannot forge the proposer', async () => {
    await assertSucceeds(setDoc(doc(db(ALICE), 'covenants', 'covA'), covDoc()));
    await assertFails(setDoc(doc(db(MALLORY), 'covenants', 'covB'), covDoc()));            // proposedBy != writer
    await assertSucceeds(setDoc(doc(db(MALLORY), 'covenants', 'covC'), covDoc({ proposedBy: MALLORY })));
  });

  it('ONLY the proposer mints party links — a party (non-proposer) or stranger cannot add to the roster', async () => {
    await seedCov();
    await assertSucceeds(setDoc(doc(db(ALICE), 'links', `${CAROL}__party__cov1`), party(CAROL)));   // proposer names a party
    await assertFails(setDoc(doc(db(BOB), 'links', `${MALLORY}__party__cov1`), party(MALLORY)));    // BOB is a party, not the proposer
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__party__cov1`), party(MALLORY))); // a stranger
    // A party link cannot masquerade at a privileged path either (id must equal from__party__to).
    await assertFails(setDoc(doc(db(ALICE), 'links', `${CAROL}__steward__cov1`), party(CAROL)));
  });

  it('a party signs ONLY their own slot; a stranger cannot sign at all', async () => {
    await seedCov();
    await assertSucceeds(setDoc(doc(db(BOB), 'covenants', 'cov1', 'signatures', BOB), sig));          // own slot
    await assertFails(setDoc(doc(db(BOB), 'covenants', 'cov1', 'signatures', ALICE), sig));           // another's slot
    await assertFails(setDoc(doc(db(MALLORY), 'covenants', 'cov1', 'signatures', MALLORY), sig));     // not a party
  });

  it('a signature is immutable once written — even by its own signer', async () => {
    await seedCov();
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'covenants', 'cov1', 'signatures', BOB), sig));
    await assertFails(updateDoc(doc(db(BOB), 'covenants', 'cov1', 'signatures', BOB), { sig: 'forged' }));
  });

  it('FIELD-LOCK: a signature carrying a body `uid` (or any extra field) is REFUSED — the doc id is the only signer', async () => {
    await seedCov();
    // The quorum-inflation write: a party smuggles a body uid claiming another signer's hand.
    await assertFails(setDoc(doc(db(BOB), 'covenants', 'cov1', 'signatures', BOB), { ...sig, uid: ALICE }));
    await assertFails(setDoc(doc(db(BOB), 'covenants', 'cov1', 'signatures', BOB), { ...sig, uid: BOB }));   // even their own
    await assertFails(setDoc(doc(db(BOB), 'covenants', 'cov1', 'signatures', BOB), { ...sig, extra: 'x' }));
    // The legit field set still lands.
    await assertSucceeds(setDoc(doc(db(BOB), 'covenants', 'cov1', 'signatures', BOB), sig));
  });

  it('recordedAt and epoch are server-witnessed — backdating, invented epochs, and frozen keys cannot sign', async () => {
    await seedCov();
    await assertFails(setDoc(doc(db(BOB), 'covenants', 'cov1', 'signatures', BOB), {
      ...sig, recordedAt: Timestamp.fromMillis(1),
    }));
    await assertFails(setDoc(doc(db(BOB), 'covenants', 'cov1', 'signatures', BOB), {
      ...sig, epochId: 'invented-epoch',
    }));
    await env.withSecurityRulesDisabled(async (ctx) =>
      updateDoc(doc(ctx.firestore(), 'persons', BOB), { signingState: 'frozen' }));
    await assertFails(setDoc(doc(db(BOB), 'covenants', 'cov1', 'signatures', BOB), sig));
  });

  it('the identity is FROZEN — only status + chain head advance; title/quorum/proposedBy cannot move', async () => {
    await seedCov();
    // A party seals: status + head only — allowed.
    await assertSucceeds(updateDoc(doc(db(BOB), 'covenants', 'cov1'), { status: 'sealed', latestHash: 'h1', blockHeight: 1, sealedAt: 2 }));
    await seedCov();
    await assertFails(updateDoc(doc(db(BOB), 'covenants', 'cov1'), { title: 'changed' }));
    await assertFails(updateDoc(doc(db(BOB), 'covenants', 'cov1'), { quorum: 1 }));
    await assertFails(updateDoc(doc(db(BOB), 'covenants', 'cov1'), { genesisHash: 'forged' }));
    await assertFails(updateDoc(doc(db(ALICE), 'covenants', 'cov1'), { proposedBy: MALLORY }));
    await assertFails(updateDoc(doc(db(BOB), 'covenants', 'cov1'), { status: 'sealed', quorum: 1 })); // no smuggling alongside
  });

  it('a non-party, non-proposer cannot advance the covenant', async () => {
    await seedCov();
    await assertFails(updateDoc(doc(db(MALLORY), 'covenants', 'cov1'), { status: 'broken' }));
  });

  it('the roster is append-only — a party may not delete their own slot; staff may mend', async () => {
    await seedCov();
    await assertFails(deleteDoc(doc(db(BOB), 'links', `${BOB}__party__cov1`)));
    await assertSucceeds(deleteDoc(doc(db(STAFF), 'links', `${BOB}__party__cov1`)));
  });

  it('the roster is frozen once SEALED — the proposer cannot add a party to repudiate a sealed covenant', async () => {
    await seedCov();
    // While still 'proposed', the proposer may extend the roster (the atomic-mint path).
    await assertSucceeds(setDoc(doc(db(ALICE), 'links', `${CAROL}__party__cov1`), party(CAROL)));
    // Seal it, then the identity (roster included) is frozen: even the proposer cannot add a party,
    // which would otherwise change the signed identity and un-verify every existing signature.
    await env.withSecurityRulesDisabled(async (ctx) =>
      updateDoc(doc(ctx.firestore(), 'covenants', 'cov1'), { status: 'sealed' }));
    await assertFails(setDoc(doc(db(ALICE), 'links', `${MALLORY}__party__cov1`), party(MALLORY)));
  });
});

describe('decision signatures — a decision the community SIGNS: member-gated, own-slot, immutable', () => {
  // A charter decision (a pulse of type 'decision') in ALICE's community com1. BOB is a member of com1;
  // MALLORY is not. Each member signs ONLY their own slot in pulses/{id}/signatures/{uid}.
  const seedDecision = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'pulses', 'dec1'), {
      type: 'decision', lid: 'dec1-lid', communityId: 'com1',
      nature: 'charter', title: 'Adopt the charter', body: 'We care together.',
      proposedBy: ALICE, mode: 'threshold', votes: [ALICE], votesRequired: 7,
      status: 'open', previousHash: 'DECISION', hash: 'h0', createdAt: 1,
    });
    // BOB joins com1 (a member link); ALICE is com1's owner (implicitly a member).
    await setDoc(doc(d, 'links', `${BOB}__member__com1`), { lid: 'x', type: 'link', rel: 'member', from: BOB, to: 'com1', createdAt: 1 });
  });
  const sig = {
    sig: 'base64-signature',
    pubkey: SIGNING_PUBKEY,
    version: 3,
    keyFingerprint: SIGNING_FP,
    epochId: SIGNING_EPOCH,
    recordedAt: serverTimestamp(),
  };

  it('a community member signs their OWN slot; a non-member cannot sign at all', async () => {
    await seedDecision();
    await assertSucceeds(setDoc(doc(db(BOB), 'pulses', 'dec1', 'signatures', BOB), sig));      // member, own slot
    await assertSucceeds(setDoc(doc(db(ALICE), 'pulses', 'dec1', 'signatures', ALICE), sig));  // owner is a member
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'dec1', 'signatures', MALLORY), sig)); // not a member of com1
  });

  it('a member may sign only their OWN slot — never another member\'s', async () => {
    await seedDecision();
    await assertFails(setDoc(doc(db(BOB), 'pulses', 'dec1', 'signatures', ALICE), sig)); // BOB writing ALICE's slot
  });

  it('a signature is immutable once written — even by its own signer', async () => {
    await seedDecision();
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'pulses', 'dec1', 'signatures', BOB), sig));
    await assertFails(updateDoc(doc(db(BOB), 'pulses', 'dec1', 'signatures', BOB), { sig: 'forged' }));
  });

  it('FIELD-LOCK: a signature carrying a body `uid` (or any extra field) is REFUSED; the legit sets still land', async () => {
    await seedDecision();
    // The quorum-inflation write: a member smuggles a body uid claiming another signer's hand.
    await assertFails(setDoc(doc(db(BOB), 'pulses', 'dec1', 'signatures', BOB), { ...sig, uid: ALICE }));
    await assertFails(setDoc(doc(db(BOB), 'pulses', 'dec1', 'signatures', BOB), { ...sig, uid: BOB }));   // even their own
    await assertFails(setDoc(doc(db(BOB), 'pulses', 'dec1', 'signatures', BOB), { ...sig, extra: 'x' }));
    // The legit field sets: threshold (sig/pubkey/signedAt) and consensus (+ position).
    await assertSucceeds(setDoc(doc(db(BOB), 'pulses', 'dec1', 'signatures', BOB), sig));
    await assertSucceeds(setDoc(doc(db(ALICE), 'pulses', 'dec1', 'signatures', ALICE), { ...sig, position: 'unite' }));
  });

  it('signatures attach only to a DECISION pulse, not an ordinary event', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'pulses', 'ev1'), { type: 'event', communityId: 'com1', title: 'Gathering', createdAt: 1 });
      await setDoc(doc(d, 'links', `${BOB}__member__com1`), { lid: 'x', type: 'link', rel: 'member', from: BOB, to: 'com1', createdAt: 1 });
    });
    await assertFails(setDoc(doc(db(BOB), 'pulses', 'ev1', 'signatures', BOB), sig));
  });

  it('the STATUS flag is not the seal — a mere member cannot flip a decision to passed (the enactment gate holds)', async () => {
    await seedDecision();
    // Even a signer cannot self-declare the circle's will: flipping status stays with proposer/owner/staff.
    // (Enactment is authoritative only when the VERIFIED signatures meet the quorum — the crypto, not the
    // flag; a member landing a signature never gains the power to flip the flag on their own.)
    await assertFails(updateDoc(doc(db(BOB), 'pulses', 'dec1'), { status: 'passed', passedAt: 2 }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', 'dec1'), { status: 'passed', passedAt: 2 })); // proposer/owner
  });
});

describe('persons key history — append-only lineage at persons/{uid}/keys/{fingerprint}', () => {
  const FP = 'a'.repeat(64); // a stable fingerprint-shaped doc id
  const keyDoc = { pubkey: 'base64-spki-key-A', publishedAt: 1 };

  it('the owner records their own key; a stranger cannot write into another\'s history', async () => {
    await assertSucceeds(setDoc(doc(db(ALICE), 'persons', ALICE, 'keys', 'new-fp'), {
      pubkey: 'base64-spki-key-B', publishedAt: serverTimestamp(),
    }));
    await assertFails(setDoc(doc(db(MALLORY), 'persons', ALICE, 'keys', 'other-fp'), {
      pubkey: 'base64-spki-key-B', publishedAt: serverTimestamp(),
    }));
  });

  it('exactly { pubkey, publishedAt } — extra fields and an empty pubkey are refused', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'persons', ALICE, 'keys', 'extra-fp'), {
      pubkey: 'key', publishedAt: serverTimestamp(), extra: 'x',
    }));
    await assertFails(setDoc(doc(db(ALICE), 'persons', ALICE, 'keys', 'empty-fp'), {
      pubkey: '', publishedAt: serverTimestamp(),
    }));
  });

  it('publishedAt is the server receipt time — backdated and future lineage claims are refused', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'persons', ALICE, 'keys', 'backdated-fp'), {
      pubkey: 'key', publishedAt: Timestamp.fromMillis(1),
    }));
    await assertFails(setDoc(doc(db(ALICE), 'persons', ALICE, 'keys', 'future-fp'), {
      pubkey: 'key', publishedAt: Timestamp.fromMillis(Date.now() + 86_400_000),
    }));
  });

  it('append-only: the recorded pubkey can never change under its fingerprint; re-publishing the SAME key may merge; no delete, not even staff', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'persons', ALICE, 'keys', FP), keyDoc));
    await assertFails(updateDoc(doc(db(ALICE), 'persons', ALICE, 'keys', FP), { pubkey: 'a-DIFFERENT-key' }));
    await assertSucceeds(setDoc(doc(db(ALICE), 'persons', ALICE, 'keys', FP), keyDoc, { merge: true })); // same-key no-op
    await assertFails(deleteDoc(doc(db(ALICE), 'persons', ALICE, 'keys', FP)));
    await assertFails(deleteDoc(doc(db(STAFF), 'persons', ALICE, 'keys', FP)));
  });

  it('the TIMELINE is as frozen as the key: publishedAt can never be rewritten (verification stands on the lineage)', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'persons', ALICE, 'keys', FP), keyDoc));
    await assertFails(updateDoc(doc(db(ALICE), 'persons', ALICE, 'keys', FP), { publishedAt: 2 }));
    await assertFails(setDoc(doc(db(ALICE), 'persons', ALICE, 'keys', FP), { ...keyDoc, publishedAt: 99 }, { merge: true }));
  });

  it('the history is world-readable — anyone can verify lineage', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'persons', ALICE, 'keys', FP), keyDoc));
    await assertSucceeds(getDoc(doc(db(), 'persons', ALICE, 'keys', FP)));
  });
});

describe('signing epochs — atomic anchor, immutable authority, one-way emergency freeze', () => {
  const FP = 'c'.repeat(64);
  const PUBKEY = 'base64-spki-mallory-key';
  const EPOCH = `anchor_${FP}`;

  // A real UUIDv7: the hinge refuses a junk lid at person birth (ring 2026-08-17).
  const MALLORY_LID = '019f6381-48fd-7fcc-9382-e99d923f38f7';
  const anchorMallory = async () => {
    const store = db(MALLORY);
    const person = doc(store, 'persons', MALLORY);
    const batch = writeBatch(store);
    batch.set(doc(person, 'keys', FP), { pubkey: PUBKEY, publishedAt: serverTimestamp() });
    batch.set(doc(person, 'keyEvents', EPOCH), {
      version: 1,
      type: 'anchor',
      uid: MALLORY,
      lid: MALLORY_LID,
      epochId: EPOCH,
      keyFingerprint: FP,
      recordedAt: serverTimestamp(),
    });
    batch.set(person, {
      lid: MALLORY_LID,
      publicKeyPem: PUBKEY,
      signingKeyFingerprint: FP,
      signingEpochId: EPOCH,
      signingState: 'active',
      signingAnchoredAt: serverTimestamp(),
    }, { merge: true });
    await batch.commit();
  };

  it('ordinary person birth may reserve a null public key without claiming an epoch', async () => {
    await assertSucceeds(setDoc(doc(db(MALLORY), 'persons', MALLORY), {
      uid: MALLORY,
      lid: MALLORY_LID,
      displayName: 'Mallory',
      publicKeyPem: null,
      createdAt: serverTimestamp(),
    }));
    await assertFails(updateDoc(doc(db(MALLORY), 'persons', MALLORY), { lid: 'another-lid' }));
    await assertFails(updateDoc(doc(db(STAFF), 'persons', MALLORY), { lid: 'staff-rewrite' }));
  });

  it('anchors current key + lineage + epoch in one server-timed batch', async () => {
    await assertSucceeds(anchorMallory());
    const person = await getDoc(doc(db(), 'persons', MALLORY));
    expect(person.data()?.signingEpochId).toBe(EPOCH);
    await assertSucceeds(getDoc(doc(db(), 'persons', MALLORY, 'keyEvents', EPOCH)));
  });

  it('an authenticated account and staff cannot directly replace the anchored key', async () => {
    await anchorMallory();
    await assertFails(updateDoc(doc(db(MALLORY), 'persons', MALLORY), {
      publicKeyPem: 'takeover-key',
    }));
    await assertFails(updateDoc(doc(db(STAFF), 'persons', MALLORY), {
      publicKeyPem: 'staff-takeover-key',
    }));
  });

  it('freezes atomically and can never unfreeze or erase the event from a client', async () => {
    await anchorMallory();
    const store = db(MALLORY);
    const person = doc(store, 'persons', MALLORY);
    const freezeId = `freeze_${EPOCH}`;
    const batch = writeBatch(store);
    batch.set(doc(person, 'keyEvents', freezeId), {
      version: 1,
      type: 'freeze',
      uid: MALLORY,
      lid: MALLORY_LID,
      epochId: EPOCH,
      keyFingerprint: FP,
      recordedAt: serverTimestamp(),
    });
    batch.update(person, {
      signingState: 'frozen',
      signingFrozenAt: serverTimestamp(),
      signingFreezeEventId: freezeId,
    });
    await assertSucceeds(batch.commit());
    await assertFails(updateDoc(person, { signingState: 'active' }));
    await assertFails(deleteDoc(doc(person, 'keyEvents', freezeId)));
  });

  it('cannot claim that compromise begins in the future', async () => {
    await anchorMallory();
    const store = db(MALLORY);
    const person = doc(store, 'persons', MALLORY);
    const freezeId = `freeze_${EPOCH}`;
    const batch = writeBatch(store);
    batch.set(doc(person, 'keyEvents', freezeId), {
      version: 1,
      type: 'freeze',
      uid: MALLORY,
      lid: MALLORY_LID,
      epochId: EPOCH,
      keyFingerprint: FP,
      claimedSuspectedSince: Timestamp.fromMillis(Date.now() + 86_400_000),
      recordedAt: serverTimestamp(),
    });
    batch.update(person, {
      signingState: 'frozen',
      signingFrozenAt: serverTimestamp(),
      signingFreezeEventId: freezeId,
    });
    await assertFails(batch.commit());
  });

  it('recovery proposals and witness slots are callable-owned, never client-forgeable', async () => {
    await env.withSecurityRulesDisabled(async ctx => {
      const proposal = doc(ctx.firestore(), 'persons', MALLORY, 'keyRecoveries', 'recovery-1');
      await setDoc(proposal, {
        version: 1,
        uid: MALLORY,
        status: 'open',
        fromFingerprint: FP,
        toFingerprint: 'd'.repeat(64),
        toPubkey: 'candidate-key',
        suspectedSinceMs: 1,
        newSig: 'proof',
        createdAt: Timestamp.fromMillis(1),
      });
    });
    const proposal = doc(db(MALLORY), 'persons', MALLORY, 'keyRecoveries', 'recovery-1');
    await assertSucceeds(getDoc(proposal));
    await assertFails(getDoc(doc(db(), 'persons', MALLORY, 'keyRecoveries', 'recovery-1')));
    await assertFails(setDoc(doc(proposal, 'witnesses', MALLORY), {
      witnessUid: MALLORY,
      version: 3,
      sig: 'forged',
      pubkey: PUBKEY,
      keyFingerprint: FP,
      epochId: EPOCH,
      recordedAt: serverTimestamp(),
    }));
    await assertFails(updateDoc(proposal, { status: 'activated' }));
  });
});

describe('the circle votes in its own name — the governance overlay is member-gated, append-own', () => {
  // votes→signatures convergence (ring 2026-08-09): the seal was already the signatures, but the
  // votes ARRAY was an unbound shared cell — any signed-in account, member or not, could rewrite
  // votes/concerns/positions on any decision whose id it knew. Now the overlay belongs to the
  // circle, and a voice moves only by append-exactly-your-own-uid.
  const DEC = 'dec-overlay';
  const seedDec = (data: object = {}) => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'pulses', DEC), {
      type: 'decision', lid: `${DEC}-lid`, communityId: 'com1', nature: 'charter',
      title: 'T', body: '', proposedBy: ALICE, authorId: ALICE, mode: 'threshold',
      votes: [ALICE], votesRequired: 7, status: 'open',
      previousHash: 'DECISION', hash: 'h0', createdAt: 1, ...data,
    });
    await setDoc(doc(d, 'links', `${BOB}__member__com1`), { lid: 'x', type: 'link', rel: 'member', from: BOB, to: 'com1', createdAt: 1 });
  });

  it('a member adds their own voice; an outsider cannot touch the overlay at all', async () => {
    await seedDec();
    await assertSucceeds(updateDoc(doc(db(BOB), 'pulses', DEC), { votes: [ALICE, BOB] }));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', DEC), { votes: [ALICE, BOB, MALLORY] }));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', DEC), { concerns: [{ by: MALLORY, note: 'noise', at: 1 }] }));
  });

  it('a voice can be neither forged in another\'s name nor erased — even by a member', async () => {
    await seedDec();
    await assertFails(updateDoc(doc(db(BOB), 'pulses', DEC), { votes: [ALICE, MALLORY] })); // forged
    await assertFails(updateDoc(doc(db(BOB), 'pulses', DEC), { votes: [BOB] }));            // erases ALICE
    await assertFails(updateDoc(doc(db(BOB), 'pulses', DEC), { votes: [] }));               // erases all
  });

  it('the keeper stands inside their own circle: listening opens with a concern', async () => {
    await seedDec();
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', DEC), { listening: true, concerns: [{ by: ALICE, note: 'wait', at: 1 }] }));
  });
});

describe('draft vanishes, minted withdraws — the decision delete rule and the chain marks', () => {
  // A decision still in DRAFT substance (not passed, only the proposer's own voice, no positions)
  // may be deleted by its author; anything shared or enacted may only be WITHDRAWN. Signatures live
  // in a subcollection the rules cannot read — that half of the guard is the service's
  // (deleteDecision / domain decisionDeletable); here the doc-visible half is law.
  const seedDec = (id: string, data: object) => env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'pulses', id), {
      type: 'decision', lid: `${id}-lid`, communityId: 'com1', nature: 'charter',
      title: 'T', body: '', proposedBy: ALICE, authorId: ALICE, mode: 'threshold',
      votes: [ALICE], votesRequired: 7, status: 'open',
      previousHash: 'DECISION', hash: 'h0', createdAt: 1, ...data,
    });
    // BOB is a member of com1 — the governance overlay is member-gated now.
    await setDoc(doc(ctx.firestore(), 'links', `${BOB}__member__com1`), { lid: 'x', type: 'link', rel: 'member', from: BOB, to: 'com1', createdAt: 1 });
  });

  it('the author deletes their own unsigned, unshared draft', async () => {
    await seedDec('dr1', {});
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'pulses', 'dr1')));
  });

  it('a PASSED decision can never be deleted by its author/keeper — minted withdraws', async () => {
    await seedDec('dp1', { status: 'passed' });
    await assertFails(deleteDoc(doc(db(ALICE), 'pulses', 'dp1')));
  });

  it('a second voice protects the record: votes beyond the proposer forbid deletion', async () => {
    await seedDec('dv1', { votes: [ALICE, BOB] });
    await assertFails(deleteDoc(doc(db(ALICE), 'pulses', 'dv1')));
    // hasOnly, not size: a malformed/legacy array holding someone ELSE's single voice still protects.
    await seedDec('dv2', { votes: [BOB] });
    await assertFails(deleteDoc(doc(db(ALICE), 'pulses', 'dv2')));
  });

  it('a recorded position protects the record too (the consensus voices)', async () => {
    await seedDec('dpos1', { positions: [{ by: BOB, stance: 'stand_aside', note: '', at: 1 }] });
    await assertFails(deleteDoc(doc(db(ALICE), 'pulses', 'dpos1')));
  });

  it('staff keep the mend-anything escape; an ordinary event\'s deletion is untouched', async () => {
    await seedDec('dp2', { status: 'passed' });
    await assertSucceeds(deleteDoc(doc(db(STAFF), 'pulses', 'dp2')));
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'pulses', 'ev2'), { type: 'event', communityId: 'com1', authorId: ALICE, title: 'Fire', createdAt: 1 }));
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'pulses', 'ev2')));
  });

  it('chain marks move only WITH a status change: a voter cannot scribble enactedHash or withdrawnHash alone', async () => {
    await seedDec('dm1', {});
    await assertFails(updateDoc(doc(db(BOB), 'pulses', 'dm1'), { enactedHash: 'forged' }));
    await assertFails(updateDoc(doc(db(BOB), 'pulses', 'dm1'), { withdrawnHash: 'forged' }));
    // The real withdrawal write — status + mark together, by the proposer — lands.
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', 'dm1'), { status: 'withdrawn', listening: false, withdrawnAt: 2, withdrawnHash: 'wh1' }));
    // And a plain vote append by a member still works (the overlay stays open to voices).
    await seedDec('dm2', {});
    await assertSucceeds(updateDoc(doc(db(BOB), 'pulses', 'dm2'), { votes: [ALICE, BOB] }));
  });
});

describe('spending is a gate — gifts, spends and the marks of moved light are the server\'s (ring 2026-09-30)', () => {
  const gift = { lid: 'g1', offeringId: 'off1', giverUid: ALICE, units: 21, glow: 3, suspended: 18, glowHome: 'com1' };
  const spend = { lid: 's1', decisionId: 'dec1', communityId: 'com1', offeringId: 'off1', units: 108, glow: 15, suspended: 93, glowHome: 'com1', spentBy: ALICE };

  it('no client may write a gift or a spend — not the giver, not staff', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'gifts', 'off1__alice'), gift));
    await assertFails(setDoc(doc(db(STAFF), 'gifts', 'off1__alice'), gift));
    await assertFails(setDoc(doc(db(ALICE), 'spends', 'dec1'), spend));
    await assertFails(setDoc(doc(db(STAFF), 'spends', 'dec1'), spend));
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'gifts', 'off1__alice'), gift);
      await setDoc(doc(ctx.firestore(), 'spends', 'dec1'), spend);
    });
    await assertFails(updateDoc(doc(db(ALICE), 'gifts', 'off1__alice'), { units: 999 }));
    await assertFails(deleteDoc(doc(db(ALICE), 'spends', 'dec1')));
  });

  it('a gift is the giver\'s own to read; a spend is the circle\'s, read by any signed-in being', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'gifts', 'off1__alice'), gift);
      await setDoc(doc(ctx.firestore(), 'spends', 'dec1'), spend);
    });
    await assertSucceeds(getDoc(doc(db(ALICE), 'gifts', 'off1__alice')));
    await assertFails(getDoc(doc(db(BOB), 'gifts', 'off1__alice')));
    await assertSucceeds(getDoc(doc(db(STAFF), 'gifts', 'off1__alice')));
    await assertSucceeds(getDoc(doc(db(BOB), 'spends', 'dec1')));
  });

  it('an offering is never born holding light, and a keeper cannot fill its pot by hand', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'off-lit'), { authorId: ALICE, type: 'offering', title: 'A bed', previousHash: 'OFFERING', hash: 'o1', visibility: 'public', offeringSuspendedLight: 500 }));
    await assertSucceeds(setDoc(doc(db(ALICE), 'pulses', 'off-dark'), { authorId: ALICE, type: 'offering', title: 'A bed', previousHash: 'OFFERING', hash: 'o1', visibility: 'public' }));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'off-dark'), { offeringSuspendedLight: 500, updatedAt: 1 }));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'off-dark'), { offeringAppreciations: 3, updatedAt: 1 }));
  });

  it('a purchase decision names its spend in shape at birth; the spend is frozen after; the marks are the server\'s', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communities', 'com1'), { name: 'Grove', anchorUid: ALICE, domain: 'grove.org' });
    });
    const base = { authorId: ALICE, proposedBy: ALICE, type: 'decision', communityId: 'com1', nature: 'purchase', title: 'A bed', previousHash: 'DECISION', hash: 'd1', visibility: 'community', votesRequired: 2, status: 'open' };
    await assertSucceeds(setDoc(doc(db(ALICE), 'pulses', 'dec-ok'), { ...base, spend: { offeringId: 'off1', units: 108 } }));
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'dec-zero'), { ...base, spend: { offeringId: 'off1', units: 0 } }));
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'dec-frac'), { ...base, spend: { offeringId: 'off1', units: 1.5 } }));
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'dec-noid'), { ...base, spend: { offeringId: '', units: 5 } }));
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'dec-extra'), { ...base, spend: { offeringId: 'off1', units: 5, to: BOB } }));
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'dec-intent'), { ...base, nature: 'intention', spend: { offeringId: 'off1', units: 5 } }));
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'dec-spent'), { ...base, spend: { offeringId: 'off1', units: 5 }, spentAt: 1 }));
    // Frozen: neither the proposer, nor the keeper, nor staff may change what is spent once born.
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'dec-ok'), { spend: { offeringId: 'off1', units: 1080 }, updatedAt: 1 }));
    await assertFails(updateDoc(doc(db(STAFF), 'pulses', 'dec-ok'), { spend: { offeringId: 'off2', units: 108 }, updatedAt: 1 }));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'dec-ok'), { spentAt: 1, spendId: 'x', updatedAt: 1 }));
    // The governance overlay still moves as before.
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', 'dec-ok'), { status: 'passed', passedAt: 1, enactedHash: 'e', updatedAt: 1 }));
  });
});

describe('rays — light is server-minted and privately read (the sun ring, domain/light)', () => {
  const ray = { holderUid: ALICE, role: 'carer', sourceUid: ALICE, treeId: 't1', units: 100, pulseId: 'p1' };

  it('no client may EVER write a ray — light can never be self-minted', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'rays', 'p1__carer'), ray));           // not even your own
    await assertFails(setDoc(doc(db(STAFF), 'rays', 'p1__carer'), ray));           // not even staff
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'rays', 'p1__carer'), ray));
    await assertFails(updateDoc(doc(db(ALICE), 'rays', 'p1__carer'), { units: 999 }));
    await assertFails(deleteDoc(doc(db(ALICE), 'rays', 'p1__carer')));
  });

  it('a being reads only their OWN light; another\'s rays stay private (staff may audit)', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'rays', 'p1__carer'), ray));
    await assertSucceeds(getDoc(doc(db(ALICE), 'rays', 'p1__carer')));   // the holder
    await assertFails(getDoc(doc(db(BOB), 'rays', 'p1__carer')));        // not another being
    await assertSucceeds(getDoc(doc(db(STAFF), 'rays', 'p1__carer')));   // staff audit
  });
});

describe('glow — the commons ledger is server-written, communally read (the last spend)', () => {
  it('no client may write the glow, not even staff; the server alone feeds the commons', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'glow', 'c1'), { units: 999 }));
    await assertFails(setDoc(doc(db(STAFF), 'glow', 'c1'), { units: 999 }));
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'glow', 'c1'), { units: 14 }));
    await assertFails(updateDoc(doc(db(ALICE), 'glow', 'c1'), { units: 999 }));
    await assertFails(deleteDoc(doc(db(ALICE), 'glow', 'c1')));
  });

  it('any signed-in being may read a community\'s warmth; the world outside may not', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'glow', 'c1'), { units: 14 }));
    await assertSucceeds(getDoc(doc(db(ALICE), 'glow', 'c1')));  // communal, not a private balance
    await assertSucceeds(getDoc(doc(db(BOB), 'glow', 'c1')));
    await assertFails(getDoc(doc(db(), 'glow', 'c1')));          // anonymous stays outside
  });
});

describe('loves: the private slot and public tally are one atomic gesture', () => {
  it('loves and un-loves another being with exactly one slot and one count', async () => {
    await assertSucceeds(toggleLove(ALICE, 'lifetrees', 'treeB'));
    expect((await getDoc(doc(db(ALICE), 'lifetrees', 'treeB'))).data()?.loveCount).toBe(1);
    await assertSucceeds(toggleLove(ALICE, 'lifetrees', 'treeB'));
    expect((await getDoc(doc(db(ALICE), 'lifetrees', 'treeB'))).data()?.loveCount).toBe(0);
  });

  it('the same coupled heart works on communities, beds, Light Houses, visions and pulses', async () => {
    await assertSucceeds(toggleLove(BOB, 'communities', 'com1'));
    await assertSucceeds(toggleLove(BOB, 'lifetrees', 'bedStay'));
    await assertSucceeds(toggleLove(BOB, 'lightHouses', 'lh1'));
    await assertSucceeds(toggleLove(BOB, 'visions', 'vision1'));
    await assertSucceeds(toggleLove(ALICE, 'pulses', 'pulseLove'));
    const pulse = (await getDoc(doc(db(ALICE), 'pulses', 'pulseLove'))).data();
    expect(pulse?.loveCount).toBe(1);
    expect(pulse?.validationScore).toBe(1);
  });

  it('refuses a slot without its tally and a tally without its slot', async () => {
    await assertFails(setDoc(
      doc(db(ALICE), 'lifetrees', 'treeB', 'loves', ALICE),
      { uid: ALICE, createdAt: serverTimestamp() },
    ));
    await assertFails(updateDoc(
      doc(db(ALICE), 'lifetrees', 'treeB'),
      { loveCount: 1, updatedAt: serverTimestamp() },
    ));
  });

  it('refuses an arbitrary or negative tally even when a matching slot is written atomically', async () => {
    const forge = (loveCount: number) => {
      const store = db(ALICE);
      const parent = doc(store, 'lifetrees', 'treeB');
      const slot = doc(parent, 'loves', ALICE);
      return runTransaction(store, async (t) => {
        await t.get(parent);
        await t.get(slot);
        t.set(slot, { uid: ALICE, createdAt: serverTimestamp() });
        t.update(parent, { loveCount, updatedAt: serverTimestamp() });
      });
    };
    await assertFails(forge(1_000_000));
    await assertFails(forge(-1));
  });

  it('an owner cannot bypass the heart law or carry another edit beside it', async () => {
    await assertFails(updateDoc(
      doc(db(BOB), 'lifetrees', 'treeB'),
      { name: 'Renamed while forging', loveCount: 999, updatedAt: serverTimestamp() },
    ));
    await assertFails(updateDoc(
      doc(db(ALICE), 'communities', 'com1'),
      { loveCount: 999, updatedAt: serverTimestamp() },
    ));
  });

  it('a known private id is not a side door: only someone allowed to see the being may love it', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const store = ctx.firestore();
      await setDoc(doc(store, 'lifetrees', 'hiddenTree'), { anchorUid: BOB, visibility: 'private', loveCount: 0 });
      await setDoc(doc(store, 'visions', 'hiddenVision'), { authorId: BOB, visibility: 'private', loveCount: 0 });
      await setDoc(doc(store, 'lightHouses', 'hiddenHouse'), {
        anchorUid: BOB, communityId: 'com1', visibility: 'community', loveCount: 0,
      });
      await setDoc(doc(store, 'pulses', 'hiddenPulse'), {
        authorId: BOB, type: 'standard', visibility: 'circle', treeId: 'treeB',
        loveCount: 0, validationScore: 0,
      });
    });

    const forgeKnownLove = (collectionName: string, id: string, pulse = false) => {
      const store = db(MALLORY);
      const parent = doc(store, collectionName, id);
      const batch = writeBatch(store);
      batch.set(doc(parent, 'loves', MALLORY), { uid: MALLORY, createdAt: serverTimestamp() });
      batch.update(parent, pulse
        ? { loveCount: 1, validationScore: 1, updatedAt: serverTimestamp() }
        : { loveCount: 1, updatedAt: serverTimestamp() });
      return batch.commit();
    };

    await assertFails(forgeKnownLove('lifetrees', 'hiddenTree'));
    await assertFails(forgeKnownLove('visions', 'hiddenVision'));
    await assertFails(forgeKnownLove('lightHouses', 'hiddenHouse'));
    await assertFails(forgeKnownLove('pulses', 'hiddenPulse', true));

    // Their owner can see the same private beings, so the ordinary coupled gesture still works.
    await assertSucceeds(toggleLove(BOB, 'lifetrees', 'hiddenTree'));
    await assertSucceeds(toggleLove(BOB, 'visions', 'hiddenVision'));
    await assertSucceeds(toggleLove(BOB, 'lightHouses', 'hiddenHouse'));
    await assertSucceeds(toggleLove(BOB, 'pulses', 'hiddenPulse'));
  });

  it('the slot is path-authoritative, minimal and immutable', async () => {
    const malformed = (payload: Record<string, unknown>) => {
      const store = db(ALICE);
      const parent = doc(store, 'lifetrees', 'treeB');
      const slot = doc(parent, 'loves', ALICE);
      return runTransaction(store, async (t) => {
        await t.get(parent);
        await t.get(slot);
        t.set(slot, payload);
        t.update(parent, { loveCount: 1, updatedAt: serverTimestamp() });
      });
    };
    await assertFails(malformed({ uid: BOB, createdAt: serverTimestamp() }));
    await assertFails(malformed({ uid: ALICE, createdAt: serverTimestamp(), applause: 999 }));
    await assertFails(setDoc(
      doc(db(ALICE), 'lifetrees', 'treeB', 'loves', BOB),
      { uid: BOB, createdAt: serverTimestamp() },
    ));
  });

  it('the anonymous cannot love', async () => {
    await assertFails(setDoc(doc(db(), 'lifetrees', 'treeB', 'loves', 'x'), { uid: 'x', createdAt: 1 }));
    await assertFails(updateDoc(doc(db(), 'lifetrees', 'treeB'), { loveCount: 1, updatedAt: 1 }));
  });

  it('a love slot is private on beings and pulses: you may read your own, never another\'s', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'lifetrees', 'treeB', 'loves', ALICE), { uid: ALICE, createdAt: 1 });
      await setDoc(doc(ctx.firestore(), 'pulses', 'pulseLove', 'loves', ALICE), { uid: ALICE, createdAt: 1 });
    });
    await assertSucceeds(getDoc(doc(db(ALICE), 'lifetrees', 'treeB', 'loves', ALICE)));
    await assertFails(getDoc(doc(db(BOB), 'lifetrees', 'treeB', 'loves', ALICE)));
    await assertFails(getDoc(doc(db(), 'lifetrees', 'treeB', 'loves', ALICE)));
    await assertSucceeds(getDoc(doc(db(ALICE), 'pulses', 'pulseLove', 'loves', ALICE)));
    await assertFails(getDoc(doc(db(BOB), 'pulses', 'pulseLove', 'loves', ALICE)));
  });
});

describe('offerings: only the author flips the lifecycle switch, and only the switch', () => {
  it('the author pauses and rewakes their offering', async () => {
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', 'offer1'), { offeringActive: false, updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', 'offer1'), { offeringActive: true, updatedAt: serverTimestamp() }));
  });

  it('no other hand may flip it, and nothing rides along', async () => {
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', 'offer1'), { offeringActive: false, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db(), 'pulses', 'offer1'), { offeringActive: false, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'offer1'), { offeringActive: false, title: 'Renamed on the side', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'offer1'), { offeringActive: 'yes', updatedAt: serverTimestamp() }));
  });

  it('the switch belongs to offerings alone: a standard pulse refuses it', async () => {
    await assertFails(updateDoc(doc(db(BOB), 'pulses', 'pulseLove'), { offeringActive: false, updatedAt: serverTimestamp() }));
  });
});

describe('push subscriptions — a being\'s own devices', () => {
  const sub = { endpoint: 'https://push.example/abc', keys: { p256dh: 'p', auth: 'a' } };
  it('the owner adds, reads and drops their own; no other hand may', async () => {
    await assertSucceeds(setDoc(doc(db(ALICE), 'users', ALICE, 'pushSubscriptions', 'dev1'), sub));
    await assertSucceeds(getDoc(doc(db(ALICE), 'users', ALICE, 'pushSubscriptions', 'dev1')));
    await assertFails(setDoc(doc(db(MALLORY), 'users', ALICE, 'pushSubscriptions', 'dev2'), sub));
    await assertFails(getDoc(doc(db(MALLORY), 'users', ALICE, 'pushSubscriptions', 'dev1')));
    await assertFails(getDoc(doc(db(), 'users', ALICE, 'pushSubscriptions', 'dev1')));
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'users', ALICE, 'pushSubscriptions', 'dev1')));
  });
});

describe('the offering of care — born open, withdrawn by its author, declined by the receiver, accepted by the server alone', () => {
  const answer = (status: string, extra: Record<string, unknown> = {}) => ({ offeringStatus: status, offeringAnsweredAt: serverTimestamp(), updatedAt: serverTimestamp(), ...extra });

  it('is born open — a client may never plant one already answered', async () => {
    const draft = { authorId: ALICE, type: 'offering', offeringKind: 'service', title: 'Weeding', visibility: 'public', offeringActive: true, offeredToKind: 'tree', offeredToId: 'treeB', offeringFromTreeId: 'treeA' };
    await assertSucceeds(setDoc(doc(db(ALICE), 'pulses', 'offerNew1'), { ...draft, offeringStatus: 'open' }));
    await assertSucceeds(setDoc(doc(db(ALICE), 'pulses', 'offerNew2'), draft));
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'offerNew3'), { ...draft, offeringStatus: 'accepted' }));
    await assertFails(setDoc(doc(db(ALICE), 'pulses', 'offerNew4'), { ...draft, offeringStatus: 'declined' }));
  });

  it('the author withdraws an open offering — one flip, nothing riding, never twice', async () => {
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'offerCare1'), answer('withdrawn', { title: 'renamed' })));
    await assertFails(updateDoc(doc(db(BOB), 'pulses', 'offerCare1'), answer('withdrawn')));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', 'offerCare1'), answer('withdrawn')));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', 'offerCare1'), answer('withdrawn')));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'offerCare1'), answer('open')));       // answered: final
    await assertFails(updateDoc(doc(db(BOB), 'pulses', 'offerCare1'), answer('declined', { offeringAnsweredBy: BOB })));
  });

  it("a hand standing for the receiver declines — the tree's carer, the vision's author; never the offerer, never a stranger", async () => {
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', 'offerCare1'), answer('declined', { offeringAnsweredBy: MALLORY })));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'offerCare1'), answer('declined', { offeringAnsweredBy: ALICE })));
    await assertFails(updateDoc(doc(db(BOB), 'pulses', 'offerCare1'), answer('declined', { offeringAnsweredBy: ALICE })));   // the answer names its own hand
    await assertFails(updateDoc(doc(db(BOB), 'pulses', 'offerCare1'), answer('declined')));                                  // and must name it
    await assertSucceeds(updateDoc(doc(db(BOB), 'pulses', 'offerCare1'), answer('declined', { offeringAnsweredBy: BOB })));
    // the vision's author declines the code offering; its offerer and a stranger cannot
    await assertFails(updateDoc(doc(db(BOB), 'pulses', 'offerCode1'), answer('declined', { offeringAnsweredBy: BOB })));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', 'offerCode1'), answer('declined', { offeringAnsweredBy: MALLORY })));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', 'offerCode1'), answer('declined', { offeringAnsweredBy: ALICE })));
  });

  it("a keeper of the tree stands for it too", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'links', `${MALLORY}__keeper__treeB`), { from: MALLORY, rel: 'keeper', to: 'treeB' });
    });
    await assertSucceeds(updateDoc(doc(db(MALLORY), 'pulses', 'offerCare1'), answer('declined', { offeringAnsweredBy: MALLORY })));
  });

  it('acceptance is never a client write — not by the receiver, not by the author (staff keeps its mending hand, by role)', async () => {
    await assertFails(updateDoc(doc(db(BOB), 'pulses', 'offerCare1'), answer('accepted', { offeringAnsweredBy: BOB })));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'offerCare1'), answer('accepted')));
  });

  it('once accepted, the agreed words stand — the author may no longer retell it', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'pulses', 'offerCare1'), { offeringStatus: 'accepted' });
    });
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'offerCare1'), { title: 'A different song', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db(ALICE), 'pulses', 'offerCare1'), answer('withdrawn')));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'pulses', 'offer1'), { title: 'A longer herbal walk', updatedAt: serverTimestamp() })); // a listing still may
  });
});

describe('watering pulses — the light-mint trust root (server-born since ring 2026-09-23; Lumo review 2026-07-20)', () => {
  // treeB is owned by BOB (a carer). ALICE/MALLORY are not carers of it. A watering is a link
  // on the tree's chain, so its birth is the server's (functions/mintBlock: carer-only, no
  // self-declared witness — domain/chain/birth); from a client, even the carer's own is refused.
  const water = (over: Record<string, any> = {}) => ({
    type: 'tree_growth', care: 'watering', lifetreeId: 'treeB', authorId: BOB,
    title: 'W', body: 'w', wateringConfirmedBy: 'pending', createdAt: 1, ...over,
  });

  it('no client births a watering — not the carer, not a stranger, not in another name, not without a chain', async () => {
    await assertFails(setDoc(doc(db(BOB), 'pulses', 'w1'), water()));
    await assertFails(setDoc(doc(db(MALLORY), 'pulses', 'w2'), water({ authorId: MALLORY })));
    await assertFails(setDoc(doc(db(BOB), 'pulses', 'w3'), water({ authorId: ALICE })));
    await assertFails(setDoc(doc(db(BOB), 'pulses', 'w4'), water({ wateringConfirmedBy: 'guardian' })));
    const { lifetreeId: _tree, ...chainless } = water();
    void _tree;
    await assertFails(setDoc(doc(db(BOB), 'pulses', 'w5'), chainless));
  });

  it('confirmation is SERVER-ONLY: no client — not even a carer — may write wateringConfirmedBy / wateringConfirmation', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'pulses', 'w6'), water()));
    await assertFails(updateDoc(doc(db(BOB), 'pulses', 'w6'), { wateringConfirmedBy: 'guardian', wateringConfirmation: { confirmedByUid: BOB }, updatedAt: 2 }));
    await assertFails(updateDoc(doc(db(MALLORY), 'pulses', 'w6'), { wateringConfirmedBy: 'guardian', updatedAt: 2 }));
  });
});

describe('domain verification — server-observed truth, no client hand', () => {
  it('even the keeper cannot write the verification mark', async () => {
    await assertFails(updateDoc(doc(db(ALICE), 'communities', 'com1'), {
      domainVerification: { domain: 'lightseed.online', method: 'dns_txt' },
    }));
  });

  it('the keeper still edits ordinary fields freely', async () => {
    await assertSucceeds(updateDoc(doc(db(ALICE), 'communities', 'com1'), {
      description: 'still ours to tend',
    }));
  });

  it('challenges are no one\'s to read or forge', async () => {
    await assertFails(getDoc(doc(db(ALICE), 'domainChallenges', 'com1')));
    await assertFails(setDoc(doc(db(ALICE), 'domainChallenges', 'com1'), { token: 'forged' }));
    await assertFails(getDoc(doc(db(), 'domainChallenges', 'com1')));
  });
});

describe('circle graduation — the forming stamp is the server\'s alone', () => {
  it('even the keeper cannot stamp formedAt/formedBy by hand', async () => {
    await assertFails(updateDoc(doc(db(ALICE), 'communities', 'com1'), {
      formedAt: serverTimestamp(), formedBy: ALICE,
    }));
    await assertFails(updateDoc(doc(db(ALICE), 'communities', 'com1'), { bornOn: 'perauset.web.app' }));
  });
});

describe('tree circle invitations — the circle reads its ledger, keepers open every seat, stewards the open layer, marks are one-way', () => {
  const CAROL = 'carol-uid';
  const DAN = 'dan-uid';
  const link = (from: string, rel: string, to: string, extra: object = {}) =>
    ({ lid: 'x', type: 'link', rel, from, to, ...extra, createdAt: 1 });
  const invite = (extra: object) => ({
    lifetreeId: 'treeB', lifetreeName: 'Bobs tree', invitedByUserId: BOB, invitedByName: 'Bob',
    invitedUserId: MALLORY, role: 'guardian', status: 'pending', message: '', createdAt: 1, updatedAt: 1, ...extra,
  });

  // treeB is BOB's (the anchor); ALICE keeps it beside him (a keeper link — an EQUAL, ring
  // 2026-09-29); DAN stewards it (a carer of the open layer only).
  const seedTreeInvites = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'links', `${ALICE}__keeper__treeB`), link(ALICE, 'keeper', 'treeB'));
    await setDoc(doc(d, 'links', `${DAN}__steward__treeB`), link(DAN, 'steward', 'treeB'));
    await setDoc(doc(d, 'treeKeepingInvites', 'tinv-owner-1'), invite({}));
    await setDoc(doc(d, 'treeKeepingInvites', 'tinv-staff-1'), invite({ invitedByUserId: STAFF, invitedByName: 'Staff', invitedUserId: CAROL, role: 'keeper' }));
    await setDoc(doc(d, 'treeKeepingInvites', 'tinv-done-1'), invite({ invitedUserId: 'erin-uid', status: 'accepted' }));
  });
  const byTree = (uid: string) => getDocs(query(collection(db(uid), 'treeKeepingInvites'), where('lifetreeId', '==', 'treeB')));

  it('the ledger (list by tree) belongs to the carers — every keeper and the steward alike, staff-sent invitations included', async () => {
    await seedTreeInvites();
    await assertSucceeds(byTree(BOB));
    await assertSucceeds(byTree(ALICE));
    await assertSucceeds(byTree(DAN));
    await assertSucceeds(byTree(STAFF));
    await assertFails(byTree(MALLORY));   // an invitee is not a carer: no ledger
    await assertFails(byTree(CAROL));
  });

  it('an invitee lists and reads their own; a carer reads a single invitation of the tree; a stranger reads nothing', async () => {
    await seedTreeInvites();
    await assertSucceeds(getDocs(query(collection(db(MALLORY), 'treeKeepingInvites'), where('invitedUserId', '==', MALLORY))));
    await assertSucceeds(getDoc(doc(db(MALLORY), 'treeKeepingInvites', 'tinv-owner-1')));
    await assertSucceeds(getDoc(doc(db(ALICE), 'treeKeepingInvites', 'tinv-staff-1')));   // a keeper, neither inviter nor invitee
    await assertFails(getDoc(doc(db(MALLORY), 'treeKeepingInvites', 'tinv-staff-1')));   // someone else's invitation
    await assertFails(getDoc(doc(db(), 'treeKeepingInvites', 'tinv-owner-1')));           // signed out
  });

  it('EVERY keeper invites any role — keeping included; a steward opens only the open layer; a stranger, a forged inviter or a non-pending birth are refused', async () => {
    await seedTreeInvites();
    await assertSucceeds(setDoc(doc(db(BOB), 'treeKeepingInvites', 'tinv-new-anchor'), invite({ invitedUserId: CAROL, role: 'keeper' })));
    await assertSucceeds(setDoc(doc(db(ALICE), 'treeKeepingInvites', 'tinv-new-keeper'), invite({ invitedByUserId: ALICE, invitedUserId: CAROL, role: 'keeper' })));
    await assertSucceeds(setDoc(doc(db(ALICE), 'treeKeepingInvites', 'tinv-new-stewd'), invite({ invitedByUserId: ALICE, invitedUserId: CAROL, role: 'steward' })));
    await assertSucceeds(setDoc(doc(db(DAN), 'treeKeepingInvites', 'tinv-new-guard'), invite({ invitedByUserId: DAN, invitedUserId: CAROL, role: 'guardian' })));
    await assertSucceeds(setDoc(doc(db(DAN), 'treeKeepingInvites', 'tinv-new-obsrv'), invite({ invitedByUserId: DAN, invitedUserId: CAROL, role: 'observer' })));
    await assertFails(setDoc(doc(db(DAN), 'treeKeepingInvites', 'tinv-dan-keeper'), invite({ invitedByUserId: DAN, invitedUserId: CAROL, role: 'keeper' })));
    await assertFails(setDoc(doc(db(DAN), 'treeKeepingInvites', 'tinv-dan-stewd'), invite({ invitedByUserId: DAN, invitedUserId: CAROL, role: 'steward' })));
    await assertFails(setDoc(doc(db(MALLORY), 'treeKeepingInvites', 'tinv-new-mally'), invite({ invitedByUserId: MALLORY, invitedUserId: CAROL })));
    await assertFails(setDoc(doc(db(BOB), 'treeKeepingInvites', 'tinv-new-forge'), invite({ invitedByUserId: ALICE, invitedUserId: CAROL })));
    await assertFails(setDoc(doc(db(BOB), 'treeKeepingInvites', 'tinv-new-accpt'), invite({ invitedUserId: CAROL, status: 'accepted' })));
  });

  it('the invitee declines (never revokes); the inviter or any keeper withdraws (never declines); only pending moves, and only its marks', async () => {
    await seedTreeInvites();
    const decline = { status: 'declined', declinedAt: serverTimestamp(), updatedAt: serverTimestamp() };
    const revoke = { status: 'revoked', revokedAt: serverTimestamp(), updatedAt: serverTimestamp() };
    await assertFails(updateDoc(doc(db(MALLORY), 'treeKeepingInvites', 'tinv-owner-1'), revoke));    // the invitee cannot revoke
    await assertFails(updateDoc(doc(db(BOB), 'treeKeepingInvites', 'tinv-owner-1'), decline));       // the inviter cannot decline
    await assertFails(updateDoc(doc(db(DAN), 'treeKeepingInvites', 'tinv-owner-1'), revoke));        // a steward who did not invite
    await assertFails(updateDoc(doc(db(BOB), 'treeKeepingInvites', 'tinv-owner-1'), { ...revoke, role: 'keeper' })); // touching more than the marks
    await assertFails(updateDoc(doc(db(BOB), 'treeKeepingInvites', 'tinv-done-1'), revoke));         // accepted: settled, immovable
    await assertSucceeds(updateDoc(doc(db(ALICE), 'treeKeepingInvites', 'tinv-staff-1'), revoke));   // any KEEPER withdraws any invitation on the tree
    await assertSucceeds(updateDoc(doc(db(MALLORY), 'treeKeepingInvites', 'tinv-owner-1'), decline));
    await assertFails(updateDoc(doc(db(BOB), 'treeKeepingInvites', 'tinv-owner-1'), { status: 'pending', updatedAt: serverTimestamp() })); // one-way
  });

  it('THE OPEN DOOR (ring 2026-10-01): an invitation with no invitee is minted by a keeper, read by any holder of its link, claimed ONCE by a signed-in stranger', async () => {
    await seedTreeInvites();
    const openInvite = (extra: object = {}) => invite({ invitedUserId: '', open: true, ...extra });
    // Born open by the anchor (any role) and by a steward (the open layer only); never half-open.
    await assertSucceeds(setDoc(doc(db(BOB), 'treeKeepingInvites', 'open-keeper'), openInvite({ role: 'keeper' })));
    await assertSucceeds(setDoc(doc(db(DAN), 'treeKeepingInvites', 'open-guardian'), openInvite({ invitedByUserId: DAN, role: 'guardian' })));
    await assertFails(setDoc(doc(db(DAN), 'treeKeepingInvites', 'open-steward-by-steward'), openInvite({ invitedByUserId: DAN, role: 'steward' })));
    await assertFails(setDoc(doc(db(BOB), 'treeKeepingInvites', 'open-with-invitee'), openInvite({ invitedUserId: MALLORY })));
    await assertFails(setDoc(doc(db(BOB), 'treeKeepingInvites', 'addressed-to-no-one'), invite({ invitedUserId: '' })));
    await assertFails(setDoc(doc(db(BOB), 'treeKeepingInvites', 'born-claimed'), openInvite({ claimedAt: 1 })));
    // The link is the key: a signed-out holder reads it; an addressed invitation stays private.
    await assertSucceeds(getDoc(doc(db(), 'treeKeepingInvites', 'open-guardian')));
    await assertFails(getDoc(doc(db(), 'treeKeepingInvites', 'tinv-owner-1')));
    // The claim: a stranger takes the seat with exactly the claim keys; the inviter cannot; nothing else rides.
    const claim = (uid: string) => ({ invitedUserId: uid, open: false, claimedAt: serverTimestamp(), updatedAt: serverTimestamp() });
    await assertFails(updateDoc(doc(db(DAN), 'treeKeepingInvites', 'open-guardian'), claim(DAN)));                       // one's own invitation
    await assertFails(updateDoc(doc(db(CAROL), 'treeKeepingInvites', 'open-guardian'), claim(MALLORY)));                 // another's seat
    await assertFails(updateDoc(doc(db(CAROL), 'treeKeepingInvites', 'open-guardian'), { ...claim(CAROL), role: 'keeper' })); // the role rides along
    await assertFails(updateDoc(doc(db(CAROL), 'treeKeepingInvites', 'open-guardian'), { ...claim(CAROL), open: true }));   // still open after claiming
    await assertSucceeds(updateDoc(doc(db(CAROL), 'treeKeepingInvites', 'open-guardian'), claim(CAROL)));
    await assertFails(updateDoc(doc(db(MALLORY), 'treeKeepingInvites', 'open-guardian'), claim(MALLORY)));              // taken: no second claim
    await assertFails(updateDoc(doc(db(CAROL), 'treeKeepingInvites', 'tinv-owner-1'), claim(CAROL)));                     // an addressed invitation is no door
    // Claimed, it is an ordinary invitation: the claimant declines it, a keeper withdraws an open one.
    await assertSucceeds(updateDoc(doc(db(CAROL), 'treeKeepingInvites', 'open-guardian'), { status: 'declined', declinedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'treeKeepingInvites', 'open-keeper'), { status: 'revoked', revokedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    // A REVOKED LINK OPENS NOTHING (the mend of 2026-10-02): `open` stays true on the document, so
    // the door is judged by its status too — no read from the street, no claim; its circle still sees it.
    await assertFails(getDoc(doc(db(), 'treeKeepingInvites', 'open-keeper')));
    await assertFails(getDoc(doc(db(MALLORY), 'treeKeepingInvites', 'open-keeper')));
    await assertFails(updateDoc(doc(db(MALLORY), 'treeKeepingInvites', 'open-keeper'), claim(MALLORY)));
    await assertSucceeds(getDoc(doc(db(BOB), 'treeKeepingInvites', 'open-keeper')));
  });
});

describe('a tree is kept, not owned — every keeper is equal, and the anchor is only the history (ring 2026-09-29)', () => {
  const seedKept = () => env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'lifetrees', 'keptTree'), { anchorUid: BOB, name: 'Kept', validated: true, validatorId: STAFF, visibility: 'public', loveCount: 0 });
    await setDoc(doc(d, 'links', `${ALICE}__keeper__keptTree`), { lid: 'x', type: 'link', rel: 'keeper', from: ALICE, to: 'keptTree', createdAt: 1 });
  });
  it('a keeper by link edits, stands the tree with a vision — the anchor holds no more', async () => {
    await seedKept();
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lifetrees', 'keptTree'), { body: 'kept together', updatedAt: 1 }));
    await assertSucceeds(setDoc(doc(db(ALICE), 'links', 'keptTree__participant__vision1'), { lid: 'x', type: 'link', rel: 'participant', from: 'keptTree', to: 'vision1', createdAt: 1 }));
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'links', 'keptTree__participant__vision1')));
    await assertFails(setDoc(doc(db(MALLORY), 'links', 'keptTree__participant__vision1'), { lid: 'x', type: 'link', rel: 'participant', from: 'keptTree', to: 'vision1', createdAt: 1 }));
    // A keeper's validated tree is a validation credential, whichever keeper signs.
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore(), 'lifetrees', 'newTree'), { anchorUid: MALLORY, name: 'New', validated: false, validatorId: null, visibility: 'public', loveCount: 0 }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'lifetrees', 'newTree'), { validated: true, validatorId: 'keptTree', updatedAt: 1 }));
    // …but no client hand deletes a tree: the delete is the server's (functions/deleteLifetree).
    await assertFails(deleteDoc(doc(db(ALICE), 'lifetrees', 'keptTree')));
    await assertFails(deleteDoc(doc(db(BOB), 'lifetrees', 'keptTree')));
  });
  it('no keeper — not even the anchor — moves the anchor from a client; a keeper link is never self-minted', async () => {
    await seedKept();
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'keptTree'), { anchorUid: ALICE }));
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', 'keptTree'), { anchorUid: ALICE }));
    await assertFails(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__keeper__keptTree`), { lid: 'x', type: 'link', rel: 'keeper', from: MALLORY, to: 'keptTree', createdAt: 1 }));
    // A keeper steps down by their own hand (their link); the anchor has no link to shed.
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'links', `${ALICE}__keeper__keptTree`)));
  });
});

// THE GROUND (domain/grounding, 2026-11-17): the knock and the ground are both the server's to
// make. ALICE authors vision1; BOB anchors treeB; MALLORY is no one to either.
describe('THE GROUND: no client hand makes a knock or a ground; a knock may be withdrawn or declined', () => {
  const ask = (by: string, over: Record<string, unknown> = {}) =>
    ({ lid: 'x', type: 'link', rel: 'ground_request', from: 'vision1', to: 'treeB', requestedBy: by, createdAt: 1, ...over });
  const ground = { lid: 'x', type: 'link', rel: 'grounded_in', from: 'vision1', to: 'treeB', createdAt: 1 };
  const seedLink = (id: string, data: Record<string, unknown>) => env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'links', id), data);
  });

  it('NO client makes a knock: not the author, not the keeper, not a stranger, not staff', async () => {
    for (const uid of [ALICE, BOB, MALLORY, STAFF]) {
      await assertFails(setDoc(doc(db(uid), 'links', 'vision1__ground_request__treeB'), ask(uid)));
    }
    await assertFails(setDoc(doc(db(), 'links', 'vision1__ground_request__treeB'), ask(ALICE)));
  });
  it('NO client makes a ground: not the author, not the keeper, not staff', async () => {
    await seedLink('vision1__ground_request__treeB', ask(ALICE));
    for (const uid of [ALICE, BOB, STAFF]) {
      await assertFails(setDoc(doc(db(uid), 'links', 'vision1__grounded_in__treeB'), ground));
    }
  });
  it('the author withdraws the knock; a carer of the tree declines it; a stranger does neither', async () => {
    await seedLink('vision1__ground_request__treeB', ask(ALICE));
    await assertFails(deleteDoc(doc(db(MALLORY), 'links', 'vision1__ground_request__treeB')));
    await assertSucceeds(deleteDoc(doc(db(ALICE), 'links', 'vision1__ground_request__treeB')));
    await seedLink('vision1__ground_request__treeB', ask(ALICE));
    await assertSucceeds(deleteDoc(doc(db(BOB), 'links', 'vision1__ground_request__treeB')));
  });
  it('a standing ground is let go only through the server: neither side deletes the link, and no one edits it', async () => {
    await seedLink('vision1__grounded_in__treeB', ground);
    for (const uid of [ALICE, BOB, MALLORY]) {
      await assertFails(deleteDoc(doc(db(uid), 'links', 'vision1__grounded_in__treeB')));
    }
    await assertFails(updateDoc(doc(db(BOB), 'links', 'vision1__grounded_in__treeB'), { birth: true }));
  });
  it('a vision named after its own author does not make its ground deletable (the from == uid clause)', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'visions', MALLORY), { authorId: MALLORY, title: 'Mine', visibility: 'public', loveCount: 0 });
      await setDoc(doc(ctx.firestore(), 'links', `${MALLORY}__grounded_in__treeB`), { ...ground, from: MALLORY });
    });
    await assertFails(deleteDoc(doc(db(MALLORY), 'links', `${MALLORY}__grounded_in__treeB`)));
  });
  it('a vision is not handed to another: its author cannot rewrite authorId; staff may mend it', async () => {
    await assertFails(updateDoc(doc(db(ALICE), 'visions', 'vision1'), { authorId: BOB }));
    await assertSucceeds(updateDoc(doc(db(ALICE), 'visions', 'vision1'), { title: 'A wider clearing' }));
    await assertSucceeds(updateDoc(doc(db(STAFF), 'visions', 'vision1'), { authorId: BOB }));
  });
});

// A TREE DISSOLVES (domain/dissolution, 2026-12-11): the intent, the end, the knock and the sealed
// link are all the server's. BOB anchors treeB; ALICE anchors treeA; MALLORY is no one to either.
describe('A TREE DISSOLVES: no client hand writes the intent or the end, deletes a tree, or touches the two links', () => {
  const intent = { into: 'treeA', reason: 'given', openedBy: BOB, openedAtMs: 1, consents: { [BOB]: 1 }, acceptedBy: null, acceptedAtMs: null };
  const seedLink = (id: string, data: Record<string, unknown>) => env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'links', id), data);
  });
  const dissolve = (id: string, over: Record<string, unknown> = {}) => env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), 'lifetrees', id), { dissolvedAt: Timestamp.fromMillis(5), dissolvedAs: 'completed', ...over });
  });
  const knock = { lid: 'x', type: 'link', rel: 'dissolve_request', from: 'treeB', to: 'treeA', requestedBy: BOB, reason: 'given', createdAt: 1 };
  const sealed = { lid: 'x', type: 'link', rel: 'dissolved_into', from: 'treeB', to: 'treeA', reason: 'given', sealedBy: BOB, acceptedBy: ALICE, createdAt: 1 };

  it('the keeper, a stranger and staff are each refused the intent, the end and the reason — on a living tree', async () => {
    for (const uid of [BOB, MALLORY, STAFF]) {
      await assertFails(updateDoc(doc(db(uid), 'lifetrees', 'treeB'), { dissolving: intent }));
      await assertFails(updateDoc(doc(db(uid), 'lifetrees', 'treeB'), { dissolvedAt: Timestamp.fromMillis(1) }));
      await assertFails(updateDoc(doc(db(uid), 'lifetrees', 'treeB'), { dissolvedAs: 'died' }));
    }
    // …and the ordinary edit beside them still passes.
    await assertSucceeds(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { body: 'still growing' }));
  });
  it('a keeper cannot forge a yes into a standing intent, nor lay the intent down', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => { await updateDoc(doc(ctx.firestore(), 'lifetrees', 'treeB'), { dissolving: intent }); });
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { 'dissolving.consents': { [BOB]: 1, [ALICE]: 1 } }));
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { 'dissolving.acceptedBy': BOB, 'dissolving.acceptedAtMs': 1 }));
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { 'dissolving.openedAtMs': 0 }));
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { dissolving: deleteField() }));
    // The tree stays its keeper's to tend while the intent stands.
    await assertSucceeds(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { body: 'tended while asked' }));
  });
  it('no tree is born with an end or an intent', async () => {
    const born = { anchorUid: MALLORY, name: 'Born', validated: false, validatorId: null, visibility: 'public', loveCount: 0 };
    await assertSucceeds(setDoc(doc(db(MALLORY), 'lifetrees', 'bornLiving'), born));
    await assertFails(setDoc(doc(db(MALLORY), 'lifetrees', 'bornEnded'), { ...born, dissolvedAt: Timestamp.fromMillis(1) }));
    await assertFails(setDoc(doc(db(MALLORY), 'lifetrees', 'bornAsked'), { ...born, dissolving: intent }));
    await assertFails(setDoc(doc(db(MALLORY), 'lifetrees', 'bornReasoned'), { ...born, dissolvedAs: 'died' }));
  });
  it('a dissolved tree is no longer its keeper\'s to edit, revive or validate; it is still loved', async () => {
    await dissolve('treeB');
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { body: 'rewritten after the end' }));
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { name: 'Another name' }));
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { visibility: 'private' }));
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { dissolvedAt: deleteField() }));
    await assertFails(updateDoc(doc(db(BOB), 'lifetrees', 'treeB'), { dissolvedAt: null }));
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', 'treeB'), { dissolvedAt: deleteField(), dissolvedAs: deleteField() }));
    // Validation is living: an initiate's and a validated tree's keeper's are both refused.
    await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'initiates', ALICE), { uid: ALICE }); });
    await assertFails(updateDoc(doc(db(ALICE), 'lifetrees', 'treeB'), { validated: true, validatorId: ALICE, updatedAt: 1 }));
    await toggleLove(ALICE, 'lifetrees', 'treeB');
    expect((await getDoc(doc(db(ALICE), 'lifetrees', 'treeB'))).data()?.loveCount).toBe(1);
  });
  it('staff\'s lent hand may still mend a dissolved tree\'s face — never its end, and not once the hand is withdrawn', async () => {
    await dissolve('treeB');
    await assertSucceeds(updateDoc(doc(db(STAFF), 'lifetrees', 'treeB'), { name: 'Mended name' }));
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', 'treeB'), { name: 'Revived', dissolvedAt: deleteField() }));
    await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'config', 'staffHands'), { tree_edit: false }); });
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', 'treeB'), { name: 'Without the hand' }));
    await env.withSecurityRulesDisabled(async (ctx) => { await deleteDoc(doc(ctx.firestore(), 'config', 'staffHands')); });
  });
  it('even the mend leaves a dissolved tree\'s validation unlit and its true name as it stood', async () => {
    await dissolve('treeB', { validated: false, lid: deleteField() });
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', 'treeB'), { validated: true }));
    // A tree that never had a true name may still be given one — once.
    await assertSucceeds(updateDoc(doc(db(STAFF), 'lifetrees', 'treeB'), { lid: '019a0000-0000-7000-8000-000000000001' }));
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', 'treeB'), { lid: '019a0000-0000-7000-8000-000000000002' }));
    await assertFails(updateDoc(doc(db(STAFF), 'lifetrees', 'treeB'), { lid: deleteField() }));
    await assertSucceeds(updateDoc(doc(db(STAFF), 'lifetrees', 'treeB'), { name: 'Still mendable' }));
  });
  it('staff\'s mend of a block never touches a dissolution\'s marks', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'pulses', 'lastBlock'), {
        type: 'standard', lifetreeId: 'treeB', authorId: BOB, title: 'A tree dissolves', body: 'b', hash: 'h1', previousHash: 'h0', visibility: 'public',
        dissolveRole: 'dissolved', dissolveReason: 'completed', dissolveTwinOf: 'treeA', dissolveTwinLid: 'lidA', dissolveTwinHead: 'headA',
      });
    });
    for (const patch of [{ dissolveRole: deleteField() }, { dissolveRole: '' }, { dissolveReason: 'died' }, { dissolveTwinOf: 'elsewhere' }, { dissolveTwinLid: 'x' },
      { dissolveTwinHead: 'x' }, { dissolveTwinGenesis: 'x' }, { dissolveTwinHeight: 9 }])
      await assertFails(updateDoc(doc(db(STAFF), 'pulses', 'lastBlock'), patch));
    // (the control: staff's mend of another field still passes, so the refusals above are the marks')
    await assertSucceeds(updateDoc(doc(db(STAFF), 'pulses', 'lastBlock'), { aiInterpretation: 'a mend' }));
  });
  it('no client hand deletes a tree — living or dissolved, keeper or staff', async () => {
    for (const uid of [BOB, MALLORY, STAFF]) await assertFails(deleteDoc(doc(db(uid), 'lifetrees', 'treeB')));
    await dissolve('treeB');
    for (const uid of [BOB, STAFF]) await assertFails(deleteDoc(doc(db(uid), 'lifetrees', 'treeB')));
  });
  it('no client hand makes the knock or the sealed link — not either keeper, not staff\'s mint', async () => {
    for (const uid of [ALICE, BOB, MALLORY, STAFF]) {
      await assertFails(setDoc(doc(db(uid), 'links', 'treeB__dissolve_request__treeA'), knock));
      await assertFails(setDoc(doc(db(uid), 'links', 'treeB__dissolved_into__treeA'), sealed));
    }
  });
  it('the knock is withdrawn only through the server; the sealed link is removed by no one, staff included; neither is edited', async () => {
    await seedLink('treeB__dissolve_request__treeA', knock);
    await seedLink('treeB__dissolved_into__treeA', sealed);
    for (const uid of [ALICE, BOB, MALLORY]) {
      await assertFails(deleteDoc(doc(db(uid), 'links', 'treeB__dissolve_request__treeA')));
      await assertFails(deleteDoc(doc(db(uid), 'links', 'treeB__dissolved_into__treeA')));
    }
    await assertFails(deleteDoc(doc(db(STAFF), 'links', 'treeB__dissolved_into__treeA')));
    await assertFails(updateDoc(doc(db(BOB), 'links', 'treeB__dissolved_into__treeA'), { to: 'treeC' }));
    await assertFails(updateDoc(doc(db(STAFF), 'links', 'treeB__dissolved_into__treeA'), { reason: 'died' }));
  });
  it('no one makes themself a guardian of a dissolved tree; one already guarding may still lay it down', async () => {
    const guard = (uid: string) => ({ lid: 'g', type: 'link', rel: 'guardian', from: uid, to: 'treeB', createdAt: serverTimestamp() });
    // The open door stands while the tree lives…
    await assertSucceeds(setDoc(doc(db(MALLORY), 'links', `${MALLORY}__guardian__treeB`), guard(MALLORY)));
    await dissolve('treeB');
    // …and is closed once it has dissolved, to a stranger and to its own keeper alike.
    await assertFails(setDoc(doc(db(ALICE), 'links', `${ALICE}__guardian__treeB`), guard(ALICE)));
    await assertFails(setDoc(doc(db(BOB), 'links', `${BOB}__guardian__treeB`), guard(BOB)));
    // The one who guarded it lays the guarding down, and its keeper may still take one back.
    await seedLink(`${ALICE}__guardian__treeB`, { lid: 'g2', type: 'link', rel: 'guardian', from: ALICE, to: 'treeB', createdAt: 1 });
    await assertSucceeds(deleteDoc(doc(db(MALLORY), 'links', `${MALLORY}__guardian__treeB`)));
    await assertSucceeds(deleteDoc(doc(db(BOB), 'links', `${ALICE}__guardian__treeB`)));
  });

  it('a tree named after its own keeper does not make its links deletable (the from == uid clause)', async () => {
    await seedLink(`${MALLORY}__dissolve_request__treeA`, { ...knock, from: MALLORY });
    await seedLink(`${MALLORY}__dissolved_into__treeA`, { ...sealed, from: MALLORY });
    await assertFails(deleteDoc(doc(db(MALLORY), 'links', `${MALLORY}__dissolve_request__treeA`)));
    await assertFails(deleteDoc(doc(db(MALLORY), 'links', `${MALLORY}__dissolved_into__treeA`)));
  });
});

// ONE NAME, ONE BEING (mend 2026-12-12): a link's authority is read by id alone, so a tree and a
// community never share an id. Fixtures: treeB is BOB's tree, com1 is ALICE's community.
describe('ONE NAME, ONE BEING: a tree and a community are never born under the same id', () => {
  const tree = (anchorUid: string) => ({ anchorUid, name: 'Born', validated: false, validatorId: null, visibility: 'public', loveCount: 0 });
  const community = (anchorUid: string) => ({ anchorUid, name: 'Born', domain: 'born.online', loveCount: 0 });

  it('no hand founds a community under a living tree\'s id — not a stranger, not its keeper, not staff', async () => {
    for (const uid of [MALLORY, BOB, STAFF]) await assertFails(setDoc(doc(db(uid), 'communities', 'treeB'), community(uid)));
    // The same birth under a free id passes, so the refusal is the id's and nothing else's.
    await assertSucceeds(setDoc(doc(db(MALLORY), 'communities', 'freeName'), community(MALLORY)));
  });
  it('no hand plants a tree under a community\'s id — not a stranger, not its keeper, not staff', async () => {
    for (const uid of [MALLORY, ALICE, STAFF]) await assertFails(setDoc(doc(db(uid), 'lifetrees', 'com1'), tree(uid)));
    await assertSucceeds(setDoc(doc(db(MALLORY), 'lifetrees', 'freeName'), tree(MALLORY)));
  });
  it('one batch that bears both under one id is refused whole; each alone, under its own id, passes', async () => {
    const d = db(MALLORY);
    const twins = writeBatch(d);
    twins.set(doc(d, 'lifetrees', 'twinName'), tree(MALLORY));
    twins.set(doc(d, 'communities', 'twinName'), community(MALLORY));
    await assertFails(twins.commit());
    const apart = writeBatch(d);
    apart.set(doc(d, 'lifetrees', 'apartTree'), tree(MALLORY));
    apart.set(doc(d, 'communities', 'apartCommunity'), community(MALLORY));
    await assertSucceeds(apart.commit());
  });
  it('the takeover it closes: a keeper seat given in a community under a tree\'s id would keep the tree', async () => {
    // What the old rules allowed, laid down by hand: MALLORY's community under treeB's id, and a
    // keeper link at that id. The link reads as keeping BOB's tree: that is why the birth is refused.
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'communities', 'treeB'), community(MALLORY));
      await setDoc(doc(d, 'links', `${MALLORY}__keeper__treeB`), { lid: 'x', type: 'link', rel: 'keeper', from: MALLORY, to: 'treeB', createdAt: 1 });
    });
    await assertSucceeds(updateDoc(doc(db(MALLORY), 'lifetrees', 'treeB'), { body: 'written by a hand the tree never seated' }));
  });
});

describe("attests_charter — the node's word about its charter (ring 2026-12-08, the mark)", () => {
  // ALICE founded `node`, the community the database names as its governing node; BOB founded
  // `garden`. The same sentences domain/charterMark states and the node is asked
  // (tests/seed/charter-attestation).
  const NODE_LID = '019ea86e-0000-7000-8000-00000000bf17';
  const G = 'a'.repeat(64);
  const L = 'b'.repeat(64);
  const sealed = <T,>(work: (d: ReturnType<typeof db>) => Promise<T>) => env.withSecurityRulesDisabled(async (ctx) => { await work(ctx.firestore() as unknown as ReturnType<typeof db>); });
  const holds = (uid: string, rel: 'keeper' | 'steward' | 'member', communityId: string) => sealed(d => setDoc(doc(d, 'links', `${uid}__${rel}__${communityId}`), { from: uid, rel, to: communityId }));
  const word = (from: string, to: string, over: Record<string, unknown> = {}) => ({ lid: 'x', type: 'link', rel: 'attests_charter', from, to, genesisMd: G, linMd: L, createdAt: serverTimestamp(), ...over });
  const attest = (uid: string, from = 'node', to = 'garden', over: Record<string, unknown> = {}) =>
    setDoc(doc(db(uid), 'links', `${from}__attests_charter__${to}`), word(from, to, over));
  const attested = (from = 'node', to = 'garden') => sealed(d => setDoc(doc(d, 'links', `${from}__attests_charter__${to}`), word(from, to, { createdAt: 1 })));
  const withdraw = (uid: string, from = 'node', to = 'garden') => deleteDoc(doc(db(uid), 'links', `${from}__attests_charter__${to}`));

  beforeEach(async () => {
    await sealed(async d => {
      await setDoc(doc(d, 'config', 'dataAuthority'), { version: 1, nodeLid: NODE_LID });
      // The server's lid index: the node's true name is written at the community that bears it.
      await setDoc(doc(d, 'beings', NODE_LID), { lid: NODE_LID, kind: 'community', collection: 'communities', docId: 'node' });
      await setDoc(doc(d, 'communities', 'node'), { anchorUid: ALICE, name: 'The node', domain: 'node.online', lid: NODE_LID, loveCount: 0 });
      await setDoc(doc(d, 'communities', 'garden'), { anchorUid: BOB, name: 'Garden', domain: 'garden.online', lid: 'garden-lid', loveCount: 0 });
    });
  });

  it("the governing community's keepers attest another community; the edge is read by anyone", async () => {
    await assertSucceeds(attest(ALICE));                                            // the anchor
    await assertSucceeds(getDoc(doc(db(), 'links', 'node__attests_charter__garden')));
    await holds(MALLORY, 'keeper', 'node');
    await assertSucceeds(attest(MALLORY, 'node', 'com1'));                          // a keeper link: a full peer
    // Staff who ALSO keep the node speak as its keeper (the longest path through the rule's lookups).
    await holds(STAFF, 'keeper', 'node');
    await assertSucceeds(withdraw(STAFF, 'node', 'com1'));
    await assertSucceeds(attest(STAFF, 'node', 'com1'));
  });
  it('never a steward, a member, a stranger, the attested community — nor staff', async () => {
    await holds(MALLORY, 'steward', 'node');
    await holds(MALLORY, 'member', 'node');
    await assertFails(attest(MALLORY));
    await assertFails(attest(BOB));      // the garden's own keeper does not attest itself into the charter
    await assertFails(attest(STAFF));    // staff's mint does not reach this relation
    await assertFails(setDoc(doc(db(), 'links', 'node__attests_charter__garden'), word('node', 'garden')));
  });
  it('only the community the database names: another community speaks no charter here', async () => {
    await assertFails(attest(ALICE, 'com1', 'garden'));  // ALICE keeps com1 — it is not the node
    await assertFails(attest(BOB, 'garden', 'com1'));
    await sealed(d => setDoc(doc(d, 'config', 'dataAuthority'), { version: 2, nodeLid: NODE_LID }));
    await assertFails(attest(ALICE));                    // a custody statement this seed does not know
    await sealed(d => deleteDoc(doc(d, 'config', 'dataAuthority')));
    await assertFails(attest(ALICE));                    // a database that names no custodian attests nothing
  });
  it("carrying the node's true name proves nothing: the lid index names the node's community", async () => {
    // A lid is its founder's to write at birth: MALLORY founds a twin that wears the node's name.
    await sealed(d => setDoc(doc(d, 'communities', 'twin'), { anchorUid: MALLORY, name: 'The node', domain: 'twin.online', lid: NODE_LID, loveCount: 0 }));
    await assertFails(attest(MALLORY, 'twin', 'garden'));
    await assertSucceeds(attest(ALICE));                 // the true node is not silenced by its twin
    // An index that names something else, or nothing, attests nothing.
    await sealed(d => setDoc(doc(d, 'beings', NODE_LID), { lid: NODE_LID, kind: 'tree', collection: 'lifetrees', docId: 'node' }));
    await assertFails(attest(ALICE, 'node', 'com1'));
    await sealed(d => deleteDoc(doc(d, 'beings', NODE_LID)));
    await assertFails(attest(ALICE, 'node', 'com1'));
  });
  it('about another community that exists — never itself, never nothing', async () => {
    await assertFails(attest(ALICE, 'node', 'node'));
    await assertFails(attest(ALICE, 'node', 'nowhere'));
  });
  it("carries the charter's two paper hashes, in shape, and nothing else", async () => {
    await assertFails(attest(ALICE, 'node', 'garden', { genesisMd: G.toUpperCase() }));
    await assertFails(attest(ALICE, 'node', 'garden', { linMd: L.slice(1) }));
    await assertFails(attest(ALICE, 'node', 'garden', { linMd: 7 }));
    await assertFails(attest(ALICE, 'node', 'garden', { weight: 9 }));
    await assertFails(attest(ALICE, 'node', 'garden', { lid: '' }));
    await assertFails(attest(ALICE, 'node', 'garden', { createdAt: Timestamp.fromMillis(1) }));
    const { genesisMd: _g, ...withoutGenesis } = word('node', 'garden');
    await assertFails(setDoc(doc(db(ALICE), 'links', 'node__attests_charter__garden'), withoutGenesis));
    await assertFails(setDoc(doc(db(ALICE), 'links', 'node__recognises__garden'), word('node', 'garden', { rel: 'recognises' }))); // the hashes ride on no other relation
    await assertSucceeds(attest(ALICE));
  });
  it('a word that stands is not written over: it is withdrawn and given again', async () => {
    await attested();
    await assertFails(attest(ALICE, 'node', 'garden', { genesisMd: L }));
    await assertFails(updateDoc(doc(db(ALICE), 'links', 'node__attests_charter__garden'), { genesisMd: L }));
    await assertSucceeds(withdraw(ALICE));
    await assertSucceeds(attest(ALICE, 'node', 'garden', { genesisMd: L }));
  });
  it("withdrawn by the issuer's keepers, or staff's mend — never by the attested community", async () => {
    await attested();
    await assertFails(withdraw(BOB));
    await assertFails(withdraw(MALLORY));
    await assertSucceeds(withdraw(STAFF));
    await attested();
    await holds(MALLORY, 'keeper', 'node');
    await assertSucceeds(withdraw(MALLORY));
    // A community whose id is a hand's own uid does not make its word that hand's to erase.
    await sealed(d => setDoc(doc(d, 'communities', MALLORY), { anchorUid: ALICE, name: 'Named after a hand', domain: 'named.online', loveCount: 0 }));
    await sealed(d => deleteDoc(doc(d, 'links', `${MALLORY}__keeper__node`)));
    await attested(MALLORY, 'garden');
    await assertFails(withdraw(MALLORY, MALLORY, 'garden'));
  });
  it("the pattern and the badge are the community's own dials: its keeper turns them, no one else", async () => {
    await assertSucceeds(updateDoc(doc(db(BOB), 'communities', 'garden'), { pattern: 'leaf', showCharterMark: true }));
    await assertFails(updateDoc(doc(db(MALLORY), 'communities', 'garden'), { pattern: 'plain' }));
    await assertFails(updateDoc(doc(db(ALICE), 'communities', 'garden'), { showCharterMark: false })); // the issuer attests; it does not dress the garden
  });
});

describe("the paid membership (ring 2026-12-13): the plan, the standings, the ledger, the rail's notes", () => {
  // ALICE anchors `com1` (the seed). BOB holds a level there. MALLORY anchors `com2`, where ALICE holds one.
  // The same sentences domain/paidMembership states and the node is asked (tests/seed/paid-membership).
  const sealed = <T,>(work: (d: ReturnType<typeof db>) => Promise<T>) => env.withSecurityRulesDisabled(async (ctx) => { await work(ctx.firestore() as unknown as ReturnType<typeof db>); });
  const holds = (uid: string, rel: 'keeper' | 'steward' | 'member', communityId: string) => sealed(d => setDoc(doc(d, 'links', `${uid}__${rel}__${communityId}`), { from: uid, rel, to: communityId }));
  const standing = (communityId: string, uid: string) => ({ communityId, uid, level: 2, status: 'active', amountCents: 200, currency: 'eur', periodEndMs: 2, renews: true, sinceMs: 1, updatedAtMs: 1 });
  const payment = (communityId: string, uid: string) => ({ membershipId: `${communityId}__${uid}`, communityId, uid, level: 2, amountCents: 200, currency: 'eur', paidAtMs: 1 });

  beforeEach(async () => {
    await sealed(async d => {
      await setDoc(doc(d, 'communities', 'com2'), { anchorUid: MALLORY, name: 'Other', domain: 'other.online', loveCount: 0 });
      await setDoc(doc(d, 'memberships', `com1__${BOB}`), standing('com1', BOB));
      await setDoc(doc(d, 'memberships', `com2__${ALICE}`), standing('com2', ALICE));
      await setDoc(doc(d, 'membershipPayments', 'in_1'), payment('com1', BOB));
      await setDoc(doc(d, 'membershipPayments', 'in_2'), payment('com2', ALICE));
      await setDoc(doc(d, 'membershipRail', `standing__com1__${BOB}`), { kind: 'standing', uid: BOB, communityId: 'com1', subscriptionId: 'sub_1', readAtMs: 1 });
      await setDoc(doc(d, 'membershipRail', `customer__${BOB}`), { kind: 'customer', uid: BOB, customerId: 'cus_1' });
      await setDoc(doc(d, 'config', 'membership'), { enabled: true });
    });
  });

  it("the node's plan is read by anyone and written by staff alone", async () => {
    await assertSucceeds(getDoc(doc(db(), 'config', 'membership')));
    await assertSucceeds(getDoc(doc(db(MALLORY), 'config', 'membership')));
    await assertSucceeds(setDoc(doc(db(STAFF), 'config', 'membership'), { enabled: true, levels: { 1: { amountCents: 100 } } }));
    await assertFails(setDoc(doc(db(ALICE), 'config', 'membership'), { enabled: true }));
    await assertFails(updateDoc(doc(db(BOB), 'config', 'membership'), { enabled: false }));
    await assertFails(setDoc(doc(db(), 'config', 'membership'), { enabled: false }));
  });

  it("a community's own plan is its keepers' to write: not a member's, a steward's or a stranger's", async () => {
    const own = { membership: { enabled: true, levels: { 3: { amountCents: 900, offers: 'a seat' } } } };
    await assertSucceeds(updateDoc(doc(db(ALICE), 'communities', 'com1'), own));
    await holds(BOB, 'member', 'com1');
    await assertFails(updateDoc(doc(db(BOB), 'communities', 'com1'), own));
    await holds(BOB, 'steward', 'com1');
    await assertFails(updateDoc(doc(db(BOB), 'communities', 'com1'), own));
    await assertFails(updateDoc(doc(db(MALLORY), 'communities', 'com1'), own));
    // Staff's hand edits a community (its name here), yet not its plan: the second yes is the keepers'.
    await assertSucceeds(updateDoc(doc(db(STAFF), 'communities', 'com1'), { name: 'Renamed by staff' }));
    // (A plan DIFFERENT from the one standing: writing back the same words changes nothing and is no write of the plan.)
    await assertFails(updateDoc(doc(db(STAFF), 'communities', 'com1'), { membership: { enabled: true, levels: { 3: { amountCents: 100 } } } }));
    await assertFails(updateDoc(doc(db(STAFF), 'communities', 'com1'), { membership: { enabled: false } }));
    await assertFails(updateDoc(doc(db(STAFF), 'communities', 'com1'), { name: 'Both at once', membership: { enabled: false } }));
    await holds(BOB, 'keeper', 'com1');
    await assertSucceeds(updateDoc(doc(db(BOB), 'communities', 'com1'), own));
  });

  it("a standing is read by its member, the community's keepers and staff, and by no one else", async () => {
    const at = (uid: string | undefined, id = `com1__${BOB}`) => getDoc(doc(db(uid), 'memberships', id));
    await assertSucceeds(at(BOB));
    await assertSucceeds(at(ALICE));   // the anchor keeps com1
    await assertSucceeds(at(STAFF));
    await assertFails(at(MALLORY));    // keeps another community, not this one
    await assertFails(at(undefined));
    await holds(MALLORY, 'member', 'com1');
    await assertFails(at(MALLORY));    // a fellow member reads no one's level
    await holds(MALLORY, 'steward', 'com1');
    await assertFails(at(MALLORY));    // the door's steward is not the money's
    await holds(MALLORY, 'keeper', 'com1');
    await assertSucceeds(at(MALLORY));
    // Authority resolves by path: one with no standing reads "nothing", and an id is no way around it.
    const none = await assertSucceeds(at(BOB, `com2__${BOB}`));
    expect(none.exists()).toBe(false);
    await assertFails(at(BOB, `com2__${ALICE}`));
    await assertFails(at(BOB, 'plain'));
    await assertFails(at(BOB, `${BOB}__${ALICE}`)); // a "community" named after the reader keeps nothing
  });

  it('a list is held to the reader\'s own, or to one kept community', async () => {
    const list = (uid: string | undefined, field?: 'uid' | 'communityId', value?: string) =>
      getDocs(field ? query(collection(db(uid), 'memberships'), where(field, '==', value)) : collection(db(uid), 'memberships'));
    await assertSucceeds(list(BOB, 'uid', BOB));
    await assertSucceeds(list(ALICE, 'communityId', 'com1'));
    await assertSucceeds(list(STAFF));
    await assertFails(list(BOB, 'communityId', 'com1'));   // their own is in it, and so would another's be
    await assertFails(list(BOB, 'uid', ALICE));
    await assertFails(list(ALICE, 'communityId', 'com2')); // a member there, not its keeper
    await assertFails(list(ALICE));
    await assertFails(list(undefined, 'communityId', 'com1'));
  });

  it("the ledger is the community's: read by its keepers and staff, not by the member it names", async () => {
    await assertFails(getDoc(doc(db(BOB), 'membershipPayments', 'in_1')));
    await assertFails(getDocs(query(collection(db(BOB), 'membershipPayments'), where('uid', '==', BOB))));
    await assertSucceeds(getDoc(doc(db(ALICE), 'membershipPayments', 'in_1')));
    await assertSucceeds(getDoc(doc(db(STAFF), 'membershipPayments', 'in_1')));
    await assertFails(getDoc(doc(db(MALLORY), 'membershipPayments', 'in_1')));
    await assertFails(getDoc(doc(db(), 'membershipPayments', 'in_1')));
    await assertSucceeds(getDocs(query(collection(db(ALICE), 'membershipPayments'), where('communityId', '==', 'com1'))));
    await assertFails(getDocs(query(collection(db(BOB), 'membershipPayments'), where('communityId', '==', 'com1'))));
    await assertFails(getDocs(query(collection(db(ALICE), 'membershipPayments'), where('communityId', '==', 'com2'))));
    await holds(MALLORY, 'steward', 'com1');
    await assertFails(getDocs(query(collection(db(MALLORY), 'membershipPayments'), where('communityId', '==', 'com1'))));
    // A payment left unnamed by a departure is still its community's ledger, and no departed being's.
    await sealed(d => updateDoc(doc(d, 'membershipPayments', 'in_1'), { uid: '', membershipId: '' }));
    await assertSucceeds(getDoc(doc(db(ALICE), 'membershipPayments', 'in_1')));
    await assertFails(getDoc(doc(db(BOB), 'membershipPayments', 'in_1')));
  });

  it('no client writes a standing or a payment: not the member, not a keeper, not staff', async () => {
    for (const uid of [BOB, ALICE, STAFF, MALLORY]) {
      await assertFails(setDoc(doc(db(uid), 'memberships', `com1__${uid}`), standing('com1', uid)));
      await assertFails(updateDoc(doc(db(uid), 'memberships', `com1__${BOB}`), { level: 3 }));
      await assertFails(updateDoc(doc(db(uid), 'memberships', `com1__${BOB}`), { status: 'ended' }));
      await assertFails(deleteDoc(doc(db(uid), 'memberships', `com1__${BOB}`)));
      await assertFails(setDoc(doc(db(uid), 'membershipPayments', 'in_new'), payment('com1', uid)));
      await assertFails(updateDoc(doc(db(uid), 'membershipPayments', 'in_1'), { amountCents: 1 }));
      await assertFails(deleteDoc(doc(db(uid), 'membershipPayments', 'in_1')));
    }
  });

  it("the rail's notes are read and written by no client at all", async () => {
    for (const uid of [BOB, ALICE, STAFF]) {
      await assertFails(getDoc(doc(db(uid), 'membershipRail', `standing__com1__${BOB}`)));
      await assertFails(getDoc(doc(db(uid), 'membershipRail', `customer__${BOB}`)));
      await assertFails(getDocs(query(collection(db(uid), 'membershipRail'), where('uid', '==', BOB))));
      await assertFails(setDoc(doc(db(uid), 'membershipRail', `subscription__sub_x`), { kind: 'subscription', uid, communityId: 'com1', level: 3, amountCents: 1 }));
      await assertFails(setDoc(doc(db(uid), 'membershipRail', `checkout__cs_x`), { kind: 'checkout', uid, communityId: 'com1', level: 3, amountCents: 1 }));
      await assertFails(deleteDoc(doc(db(uid), 'membershipRail', `customer__${BOB}`)));
    }
  });
});

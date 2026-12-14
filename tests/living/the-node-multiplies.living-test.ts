import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { generateSeed, keypairFromSeed, signPayload, verifyPayload } from '../../src/services/signingCrypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, query, where,
  serverTimestamp, runTransaction,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { uuidv7 } from '../../src/utils/id';
import {
  createBlock, sha256, verifyChain, canonicalRecompute, verifyBlockSeal,
  judgeBlockBirth, chainHeadOf, blockSignaturePayload, blockSignaturePayloadOf, BLOCK_SIGNATURE_DOMAIN,
} from '../../src/domain/chain';
import { buildThreadId } from '../../src/utils/reachPermissions';
import { linkId } from '../../src/domain/link';
import { dataAuthorityOf } from '../../src/domain/dataAuthority';
import {
  TRAVEL_PLAN, travelRuleFor, buildCensus, manifestHashOf, verifyBundle, collectionSignature,
  BUNDLE_SEAL_TAG, verifyBundleSeal, type BundleSealAnchor,
  chainClosureIssues, beingsIndexIssues, localUidCensus, expectedBeingsIndex, docContentHash,
  BUNDLE_FORMAT_VERSION, type BundleDoc, type CharterHead, type NodeBundle,
} from '../../src/domain/bundle';
import {
  PROJECT_A, PROJECT_B, bringToLife, releasePersonas, waitFor, wipeProject,
  adminDbA, adminDbB, type Persona,
} from './world';
import { step } from './path';
import { DISSOLVE_WINDOW_MS, DISSOLVED_INTO, DISSOLVE_REQUEST, readDissolvingIntent, dissolvedAtMsOf } from '../../src/domain/dissolution';
import { dissolutionFaceOf } from '../../src/domain/views/dissolution';

// THE GROVE and THE CROSSING (ring 2026-08-15). The Grove: three beings walk the living
// path through the REAL rules, REAL callables and REAL triggers — nothing mocked, nothing
// bypassing the node's skin but the one named admin hand (the backend the node already
// trusts). The Crossing: the world the Grove just lived is exported under the bundle law,
// verified, restored into a second database (a genuinely separate emulator project with no
// functions watching it), and verified again — the node multiplies, and the charter, the
// chains, the graph and the census all survive the water.

const DOMAIN = 'lightseed.online';
const NODE_LID = '019f6381-48fd-7fcc-9382-e99d923f38aa';

let ana: Persona;    // founder; the node's one staff hand
let bakr: Persona;   // guardian and witness
let chen: Persona;   // joins, keeps, stays

const ids = {
  treeAna: '', treeBakr: '', treeChen: '',
  wateringPulse: '', reachThreadId: '', reachMsg: '',
  vision: '', community: '', treeInvite: '', keeperInvite: '',
  lightHouse: '', bed: '', stay: '', event: '', circle: '',
};

// A client-lawful planting — the exact shape plantLifetree writes, minus the browser.
const plant = async (p: Persona, name: string, over: Record<string, unknown> = {}) => {
  const genesisHash = await createBlock('0', { msg: 'Birth' }, Date.now());
  const ref = doc(collection(p.db, 'lifetrees'));
  await setDoc(ref, {
    lid: uuidv7(), anchorUid: p.uid, name, domain: DOMAIN, visibility: 'public',
    treeType: 'LIFETREE', onlyValidatedCanReach: false,
    createdAt: serverTimestamp(), genesisHash, latestHash: genesisHash, blockHeight: 0,
    validated: false, validatorId: null, status: 'HEALTHY', loveCount: 0,
    ...over,
  });
  return ref.id;
};

// A chain mint — the SERVER's hand (functions/mintBlock, ring 2026-09-23), exactly as mintPulse
// and growVision ask for it: the hand says what it may about the block, the server reads the
// head inside its transaction, seals the block canonically and moves the head.
const mint = async (p: Persona, on: 'tree' | 'vision', id: string, block: Record<string, unknown>) => {
  const res = await httpsCallable<{ on: string; id: string; block: Record<string, unknown> }, { pulseId: string; hash: string; blockHeight: number }>(p.fns, 'mintBlock')({ on, id, block });
  return res.data;
};

beforeAll(async () => {
  await wipeProject(PROJECT_A);
  await wipeProject(PROJECT_B);
  [ana, bakr, chen] = await Promise.all([
    bringToLife('Ana', uuidv7()), bringToLife('Bakr', uuidv7()), bringToLife('Chen', uuidv7()),
  ]);
  // The node's one staff grant — written by the backend hand, as on the real node.
  await adminDbA().doc(`admins/${ana.uid}`).set({ grantedAt: new Date() });
});

afterAll(async () => { await releasePersonas(); });

describe('the Grove — the living path, walked in parallel', () => {
  it(step('arrive', 'three beings arrive: users + persons, and the index triggers name them'), async () => {
    await Promise.all([ana, bakr, chen].map(async (p) => {
      await setDoc(doc(p.db, 'users', p.uid), {
        lid: p.lid, email: `${p.name.toLowerCase()}@grove.demo`, displayName: p.name,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(p.db, 'persons', p.uid), {
        lid: p.lid, uid: p.uid, displayName: p.name, publicKeyPem: null, createdAt: serverTimestamp(),
      });
    }));
    // The REAL indexPersonLid trigger writes beings/{lid} — the true names arrive async.
    for (const p of [ana, bakr, chen]) {
      const entry = await waitFor(async () => (await adminDbA().doc(`beings/${p.lid}`).get()).data(), `beings/${p.lid}`);
      expect(entry.collection).toBe('users');
      expect(entry.docId).toBe(p.uid);
    }
  });

  it(step('plant', 'three trees are planted in parallel and indexed by their true names'), async () => {
    const [a, b, c] = await Promise.all([
      plant(ana, "Ana's Olive"), plant(bakr, "Bakr's Sycamore"), plant(chen, "Chen's Willow"),
    ]);
    ids.treeAna = a; ids.treeBakr = b; ids.treeChen = c;
    const anaLid = ((await getDoc(doc(ana.db, 'lifetrees', a))).data() as any).lid;
    const entry = await waitFor(async () => (await adminDbA().doc(`beings/${anaLid}`).get()).data(), 'tree being entry');
    expect(entry.collection).toBe('lifetrees');
  });

  it(step('trust', 'the web of trust: staff validates, then a peer signs with their validated tree'), async () => {
    await updateDoc(doc(ana.db, 'lifetrees', ids.treeBakr), { validated: true, validatorId: ana.uid, updatedAt: serverTimestamp() });
    await updateDoc(doc(bakr.db, 'lifetrees', ids.treeChen), { validated: true, validatorId: ids.treeBakr, updatedAt: serverTimestamp() });
    expect(((await getDoc(doc(chen.db, 'lifetrees', ids.treeChen))).data() as any).validated).toBe(true);
  });

  it(step('guardian', 'guardianship precedes the watering (tenure is law)'), async () => {
    await setDoc(doc(bakr.db, 'links', linkId(bakr.uid, 'guardian', ids.treeAna)), {
      lid: uuidv7(), type: 'link', rel: 'guardian', from: bakr.uid, to: ids.treeAna, createdAt: serverTimestamp(),
    });
  });

  it(step('water', 'Ana waters; Bakr witnesses through the REAL callable; REAL light is minted'), async () => {
    // The chain is the server's: Ana's own hand is refused a leaf on her tree…
    await expect(setDoc(doc(collection(ana.db, 'pulses')), {
      authorId: ana.uid, type: 'tree_growth', care: 'watering', lifetreeId: ids.treeAna, title: 'Watering',
      hash: 'forged', previousHash: '0', visibility: 'public', createdAt: serverTimestamp(),
    })).rejects.toThrow();
    // …and asks the server, which composes the watering's schedule reset with the block.
    ids.wateringPulse = (await mint(ana, 'tree', ids.treeAna, {
      type: 'tree_growth', care: 'watering', title: 'Watering',
      body: 'Watered — awaiting guardian confirmation.',
      wateringConfirmedBy: 'pending', wateringConfirmation: { note: 'grove', confidence: 0 },
    })).pulseId;
    const wateredTree = (await getDoc(doc(ana.db, 'lifetrees', ids.treeAna))).data() as any;
    expect(wateredTree.blockHeight).toBe(1);
    expect(wateredTree.watering?.lastWateredBy).toBe(ana.uid);
    expect(wateredTree.lastCaredAt).toBeTruthy();

    await waitFor(async () => (await getDoc(doc(bakr.db, 'pulses', ids.wateringPulse))).data(), 'watering pulse');
    await httpsCallable(bakr.fns, 'witnessWatering')({ pulseId: ids.wateringPulse });

    const pulse = (await getDoc(doc(ana.db, 'pulses', ids.wateringPulse))).data() as any;
    expect(pulse.wateringConfirmedBy).toBe('guardian');
    // The sun ring: a carer ray for Ana and a witness seventh for Bakr — server-minted only.
    const rays = await adminDbA().collection('rays').get();
    const holders = rays.docs.map(d => (d.data() as any).holderUid).sort();
    expect(holders).toEqual([ana.uid, bakr.uid].sort());
    for (const d of rays.docs) expect(d.id.startsWith(`${ids.treeAna}__`)).toBe(true);
  });

  it(step('reach', 'a reach crosses, a reply answers, a retraction marks without erasing'), async () => {
    ids.reachThreadId = buildThreadId(ana.uid, ids.treeBakr);
    const reachRef = doc(collection(ana.db, 'pulses'));
    const mintedAt = Date.now();
    await setDoc(reachRef, {
      lid: uuidv7(mintedAt), id: reachRef.id, type: 'reach', title: 'Reach', content: 'Salaam, Sycamore.',
      authorId: ana.uid, recipientUid: bakr.uid, participantUids: [ana.uid, bakr.uid],
      threadId: ids.reachThreadId, reachTreeId: ids.treeBakr, domain: DOMAIN, visibility: 'private',
      mintedAt, previousHash: 'PERSON_REACH', hash: await createBlock('PERSON_REACH', { c: 'salaam' }, mintedAt),
      createdAt: serverTimestamp(), loveCount: 0, commentCount: 0, seenBy: [],
    });
    ids.reachMsg = reachRef.id;

    const replyRef = doc(collection(bakr.db, 'pulses'));
    const rAt = Date.now();
    await setDoc(replyRef, {
      lid: uuidv7(rAt), id: replyRef.id, type: 'reach', title: 'Reach', content: 'And with you, Olive.',
      authorId: bakr.uid, recipientUid: ana.uid, participantUids: [ana.uid, bakr.uid],
      threadId: ids.reachThreadId, domain: DOMAIN, visibility: 'private',
      mintedAt: rAt, previousHash: 'PERSON_REACH', hash: await createBlock('PERSON_REACH', { c: 'wa' }, rAt),
      createdAt: serverTimestamp(), loveCount: 0, commentCount: 0, seenBy: [],
    });

    // The author's way out is the MARK, never the erasure (rules overlay h).
    await updateDoc(doc(ana.db, 'pulses', ids.reachMsg), { retractedAt: serverTimestamp(), updatedAt: serverTimestamp() });
    const thread = await getDocs(query(collection(ana.db, 'pulses'),
      where('participantUids', 'array-contains', ana.uid), where('type', '==', 'reach')));
    expect(thread.docs.length).toBe(2);
    expect((thread.docs.find(d => d.id === ids.reachMsg)!.data() as any).retractedAt).toBeTruthy();
  });

  it(step('vision', 'a vision is born with its own chain; a contribution grows it; a being joins it'), async () => {
    const genesisHash = await createBlock('0', { msg: 'Birth' }, Date.now());
    const vRef = doc(collection(ana.db, 'visions'));
    await setDoc(vRef, {
      lid: uuidv7(), authorId: ana.uid, title: 'One forest, many nodes',
      body: 'That the pattern spreads at the speed of care.', domain: DOMAIN, visibility: 'public',
      genesisHash, latestHash: genesisHash, blockHeight: 0, loveCount: 0, createdAt: serverTimestamp(),
    });
    ids.vision = vRef.id;

    await setDoc(doc(chen.db, 'links', linkId(chen.uid, 'joined', ids.vision)), {
      lid: uuidv7(), type: 'link', rel: 'joined', from: chen.uid, to: ids.vision, createdAt: serverTimestamp(),
    });

    // The contribution is the server's to seal (mintBlock on: 'vision'); Chen, who joined but
    // does not author, is refused; Ana's hand grows it.
    await expect(mint(chen, 'vision', ids.vision, { type: 'vision_growth', title: 'Not mine' })).rejects.toThrow(/block_not_carer/);
    const grown = await mint(ana, 'vision', ids.vision, { type: 'vision_growth', title: 'First contribution', body: 'A second node is a promise kept.' });
    const vision = (await getDoc(doc(ana.db, 'visions', ids.vision))).data() as any;
    expect(vision.blockHeight).toBe(1);
    expect(vision.latestHash).toBe(grown.hash);
    const contribution = (await getDoc(doc(ana.db, 'pulses', grown.pulseId))).data() as any;
    expect(contribution.visionTitle).toBe('One forest, many nodes');
    expect(contribution.authorId).toBe(ana.uid);
  });

  it(step('chain', 'the chain verifies end to end under the canonical seal; the newest link may be unsaid, then the chain holds again'), async () => {
    // Two more leaves on Ana's tree, then the whole chain walked: every server-born block
    // recomputes from its stored bytes (verifyBlockSeal), and linkage + height hold from the genesis.
    const a = await mint(ana, 'tree', ids.treeAna, { type: 'tree_growth', title: 'Leaf two', body: 'grew' });
    await mint(ana, 'tree', ids.treeAna, { type: 'standard', title: 'A minted word', body: 'said' });
    const tree = (await getDoc(doc(ana.db, 'lifetrees', ids.treeAna))).data() as any;
    expect(tree.blockHeight).toBe(3);
    type Block = { id: string; hash: string; previousHash: string; mintedAt: number; [k: string]: unknown };
    const blocks = (await getDocs(query(collection(ana.db, 'pulses'), where('lifetreeId', '==', ids.treeAna), where('visibility', 'in', ['public', 'node'])))).docs
      .map(d => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as Block)
      .sort((x, y) => x.mintedAt - y.mintedAt);
    expect(blocks.length).toBe(3);
    for (const b of blocks) expect(await verifyBlockSeal(b)).toBe(true);
    const walk = await verifyChain(blocks, { genesisHash: tree.genesisHash, recomputeHash: canonicalRecompute });
    expect(walk.ok, JSON.stringify(walk.issues)).toBe(true);
    expect(walk.headHash).toBe(tree.latestHash);

    // The accidental newest link, taken back by its author — on the server; a stranger is refused.
    const head = blocks[blocks.length - 1];
    await expect(httpsCallable(bakr.fns, 'unmintBlock')({ pulseId: head.id })).rejects.toThrow(/unmint_not_author/);
    await expect(httpsCallable(ana.fns, 'unmintBlock')({ pulseId: a.pulseId })).rejects.toThrow(/unmint_not_last/);
    const rolled = (await httpsCallable<{ pulseId: string }, { latestHash: string; blockHeight: number; lifted: string[] }>(ana.fns, 'unmintBlock')({ pulseId: head.id })).data;
    expect(rolled).toEqual({ latestHash: a.hash, blockHeight: 2, lifted: [] });
    expect((await adminDbA().doc(`pulses/${head.id}`).get()).exists).toBe(false); // gone — the admin's sight, since a missing doc has no rule to read it by
    const after = (await getDoc(doc(ana.db, 'lifetrees', ids.treeAna))).data() as any;
    expect(after.latestHash).toBe(a.hash);
    const walkAfter = await verifyChain(blocks.slice(0, 2), { genesisHash: tree.genesisHash, recomputeHash: canonicalRecompute });
    expect(walkAfter.ok).toBe(true);
  });

  it(step('signed', 'a being with a published key signs every block; the server verifies with the published key and seals the signature in'), async () => {
    // Bakr publishes a signing key — the anchor the app writes (persons + keys + keyEvents), by the backend's hand.
    const kp = await keypairFromSeed(generateSeed());
    const fingerprint = await sha256(kp.publicKeyB64);
    const epochId = `anchor_${fingerprint}`;
    const now = new Date();
    await adminDbA().doc(`persons/${bakr.uid}`).set({ publicKeyPem: kp.publicKeyB64, signingKeyFingerprint: fingerprint, signingEpochId: epochId, signingState: 'active', signingAnchoredAt: now }, { merge: true });
    await adminDbA().doc(`persons/${bakr.uid}/keys/${fingerprint}`).set({ pubkey: kp.publicKeyB64, publishedAt: now });
    await adminDbA().doc(`persons/${bakr.uid}/keyEvents/${epochId}`).set({ version: 1, type: 'anchor', uid: bakr.uid, lid: bakr.lid, epochId, keyFingerprint: fingerprint, recordedAt: now });

    const block = { type: 'tree_growth', title: 'Signed leaf', body: 'my own hand', visibility: 'public' };
    // The client's half of the law: the same judgment over the bearer it read, signed over the head.
    const signFor = async (previousHash?: string) => {
      const bearer = (await getDoc(doc(bakr.db, 'lifetrees', ids.treeBakr))).data() as Record<string, unknown>;
      const judged = judgeBlockBirth({ on: 'tree', minterUid: bakr.uid, isStaff: true, bearer: { exists: true, carer: true, latestHash: bearer.latestHash, genesisHash: bearer.genesisHash, blockHeight: bearer.blockHeight }, block });
      if (judged.outcome !== 'mint') throw new Error('judge');
      const head = previousHash ?? chainHeadOf(bearer);
      const sig = await signPayload(kp.privateKey, blockSignaturePayload({ on: 'tree', bearerId: ids.treeBakr, previousHash: head, content: judged.content, signerUid: bakr.uid, keyFingerprint: fingerprint, epochId }), BLOCK_SIGNATURE_DOMAIN);
      return { sig, keyFingerprint: fingerprint, epochId, previousHash: head };
    };
    const call = (signature?: Record<string, unknown>) =>
      httpsCallable<Record<string, unknown>, { pulseId: string; hash: string }>(bakr.fns, 'mintBlock')({ on: 'tree', id: ids.treeBakr, block, ...(signature ? { signature } : {}) });

    // Unsigned, stale-headed and forged births are refused; the true signature is accepted.
    await expect(call()).rejects.toThrow(/block_unsigned/);
    await expect(call(await signFor('not-the-head'))).rejects.toThrow(/block_head_moved/);
    const forged = { ...(await signFor()), sig: (await signFor()).sig.replace(/^./, c => (c === 'A' ? 'B' : 'A')) };
    await expect(call(forged)).rejects.toThrow(/block_signature_bad/);
    const born = (await call(await signFor())).data;

    // The stored block carries the signature, the signature verifies from the block alone with the
    // PUBLISHED key, and the seal binds it.
    const stored = (await getDoc(doc(bakr.db, 'pulses', born.pulseId))).data() as Record<string, unknown>;
    const a = stored.authorSignature as { sig: string; pubkey: string; keyFingerprint: string; epochId: string; version: number };
    expect(a.version).toBe(1);
    expect(a.pubkey).toBe(kp.publicKeyB64);
    expect(a.keyFingerprint).toBe(fingerprint);
    const payload = blockSignaturePayloadOf(stored)!;
    expect(await verifyPayload(a.pubkey, a.sig, payload, BLOCK_SIGNATURE_DOMAIN)).toBe(true);
    expect(await verifyBlockSeal({ ...stored, hash: born.hash } as { hash: string; previousHash: string })).toBe(true);
    // Ana, keyless, still mints unsigned — plainly: no authorSignature on her block.
    const anaBorn = (await mint(ana, 'tree', ids.treeAna, { type: 'tree_growth', title: 'Unsigned leaf' })).pulseId;
    expect(((await getDoc(doc(ana.db, 'pulses', anaBorn))).data() as Record<string, unknown>).authorSignature).toBeUndefined();
  });

  it(step('community', 'a community forms; the door is knocked, opened, and stepped through'), async () => {
    const cRef = doc(collection(ana.db, 'communities'));
    await setDoc(cRef, {
      lid: uuidv7(), anchorUid: ana.uid, name: 'Grove Circle', domain: 'grove.demo',
      door: 'invite', visibility: 'public', loveCount: 0, createdAt: serverTimestamp(),
    });
    ids.community = cRef.id;

    // Chen knocks; the keeper opens; the knock dissolves.
    await setDoc(doc(chen.db, 'links', linkId(chen.uid, 'join_request', ids.community)), {
      lid: uuidv7(), type: 'link', rel: 'join_request', from: chen.uid, to: ids.community, createdAt: serverTimestamp(),
    });
    await setDoc(doc(ana.db, 'links', linkId(chen.uid, 'member', ids.community)), {
      lid: uuidv7(), type: 'link', rel: 'member', from: chen.uid, to: ids.community, createdAt: serverTimestamp(),
    });
    await deleteDoc(doc(ana.db, 'links', linkId(chen.uid, 'join_request', ids.community)));

    // The door opens; Bakr steps in by his own hand.
    await updateDoc(doc(ana.db, 'communities', ids.community), { door: 'open', updatedAt: serverTimestamp() });
    await setDoc(doc(bakr.db, 'links', linkId(bakr.uid, 'member', ids.community)), {
      lid: uuidv7(), type: 'link', rel: 'member', from: bakr.uid, to: ids.community, createdAt: serverTimestamp(),
    });
  });

  it(step('treeCircle', 'the tree circle grows through the REAL acceptTreeInvite callable'), async () => {
    const invRef = doc(collection(ana.db, 'treeKeepingInvites'));
    await setDoc(invRef, {
      lifetreeId: ids.treeAna, lifetreeName: "Ana's Olive", invitedByUserId: ana.uid,
      invitedUserId: chen.uid, role: 'keeper', status: 'pending', createdAt: serverTimestamp(),
    });
    ids.treeInvite = invRef.id;
    await httpsCallable(chen.fns, 'acceptTreeInvite')({ inviteId: ids.treeInvite });

    expect((await adminDbA().doc(`links/${chen.uid}__keeper__${ids.treeAna}`).get()).exists).toBe(true);
    const tree = (await getDoc(doc(ana.db, 'lifetrees', ids.treeAna))).data() as any;
    expect(tree.communityId).toBeTruthy(); // the circle community, server-born
  });

  it(step('keeperCircle', 'keeping becomes a circle: offer, knock, both server-minted; the anchor resigns'), async () => {
    // Offer to Chen; Chen consents through the callable (living-tree proof runs server-side).
    const kRef = doc(collection(ana.db, 'communityKeeperInvites'));
    await setDoc(kRef, {
      communityId: ids.community, communityName: 'Grove Circle',
      invitedUserId: chen.uid, invitedByUserId: ana.uid, status: 'pending', createdAt: serverTimestamp(),
    });
    ids.keeperInvite = kRef.id;
    await httpsCallable(chen.fns, 'acceptKeeperInvite')({ inviteId: ids.keeperInvite });
    expect((await adminDbA().doc(`links/${chen.uid}__keeper__${ids.community}`).get()).exists).toBe(true);

    // Bakr knocks; a sitting keeper answers.
    await setDoc(doc(bakr.db, 'links', linkId(bakr.uid, 'keeper_request', ids.community)), {
      lid: uuidv7(), type: 'link', rel: 'keeper_request', from: bakr.uid, to: ids.community, createdAt: serverTimestamp(),
    });
    await httpsCallable(chen.fns, 'acceptKeeperRequest')({ communityId: ids.community, requesterUid: bakr.uid });

    // The anchor resigns; the longest-standing keeper inherits; never keeperless.
    const res = (await httpsCallable(ana.fns, 'resignKeeper')({ communityId: ids.community })).data as any;
    expect(res.successor).toBe(chen.uid);
    expect(((await getDoc(doc(chen.db, 'communities', ids.community))).data() as any).anchorUid).toBe(chen.uid);
    expect((await adminDbA().doc(`links/${bakr.uid}__keeper__${ids.community}`).get()).exists).toBe(true);
  });

  it(step('lightHouse', 'a light house is consecrated, rooted in a mother tree; a bed hosts a REAL stay'), async () => {
    const lhRef = doc(collection(ana.db, 'lightHouses'));
    await setDoc(lhRef, {
      lid: uuidv7(), anchorUid: ana.uid, name: 'The First Hearth', visibility: 'public',
      loveCount: 0, createdAt: serverTimestamp(),
    });
    ids.lightHouse = lhRef.id;
    await setDoc(doc(ana.db, 'links', linkId(ids.lightHouse, 'rooted', ids.treeAna)), {
      lid: uuidv7(), type: 'link', rel: 'rooted', from: ids.lightHouse, to: ids.treeAna, createdAt: serverTimestamp(),
    });

    // A housed bed — born domainless (the structural forest-exclusion invariant).
    const bedRef = doc(collection(ana.db, 'lifetrees'));
    const bedGenesis = await createBlock('0', { msg: 'Birth' }, Date.now());
    await setDoc(bedRef, {
      lid: uuidv7(), anchorUid: ana.uid, name: 'Cedar Bed', domain: '', lightHouseId: ids.lightHouse,
      treeType: 'BED', visibility: 'node', createdAt: serverTimestamp(),
      genesisHash: bedGenesis, latestHash: bedGenesis, blockHeight: 0,
      validated: false, validatorId: null, status: 'HEALTHY', loveCount: 0,
    });
    ids.bed = bedRef.id;

    const stayRef = doc(collection(chen.db, 'stays'));
    await setDoc(stayRef, {
      bedId: ids.bed, uid: chen.uid, hostUid: ana.uid, lightHouseId: ids.lightHouse,
      fromDate: '2026-09-01', toDate: '2026-09-03', status: 'requested', createdAt: serverTimestamp(),
    });
    ids.stay = stayRef.id;
    await updateDoc(doc(ana.db, 'stays', ids.stay), { status: 'accepted', updatedAt: serverTimestamp() });

    // The REAL onStayWritten trigger publishes identity-free occupancy.
    const occ = await waitFor(async () => (await adminDbA().doc(`lifetrees/${ids.bed}/occupancy/${ids.stay}`).get()).data(), 'occupancy');
    // …and names the stay it speaks for (2026-12-10: a room's entry is found again by its stayId), no one's identity.
    expect(occ).toEqual({ fromDate: '2026-09-01', toDate: '2026-09-03', stayId: ids.stay });
  });

  it(step('event', 'an event stands on its own root'), async () => {
    const eRef = doc(collection(bakr.db, 'pulses'));
    const eAt = Date.now();
    await setDoc(eRef, {
      lid: uuidv7(eAt), id: eRef.id, type: 'event', title: 'Grove Gathering',
      body: 'Under the first hearth.', eventDate: '2026-09-20T12:00', eventLocation: 'The Grove',
      authorId: bakr.uid, domain: DOMAIN, visibility: 'public',
      mintedAt: eAt, previousHash: 'EVENT', hash: await createBlock('EVENT', { t: 'gather' }, eAt),
      createdAt: serverTimestamp(), loveCount: 0, commentCount: 0,
    });
    ids.event = eRef.id;
  });

  it(step('eventCircle', "a circle forms from the people who went to the gathering — by the host's hand, once (rings 2026-09-27, 2026-12-14)"), async () => {
    const form = (p: Persona, name = '', eventId = ids.event) =>
      httpsCallable<{ eventId: string; name: string }, { communityId: string; name: string; members: number }>(p.fns, 'formCircleFromEvent')({ eventId, name });
    // No circle from what is no event, and none from an empty gathering — even by the host.
    await expect(form(bakr, '', 'no-such-event')).rejects.toThrow(/event_circle_not_event/);
    await expect(form(bakr)).rejects.toThrow(/event_circle_no_participants/);
    // A tree no longer stands at a gathering (ring 2026-12-14): Chen's tree is refused there.
    await expect(setDoc(doc(chen.db, 'links', linkId(ids.treeChen, 'participant', ids.event)), {
      lid: uuidv7(), type: 'link', rel: 'participant', from: ids.treeChen, to: ids.event, createdAt: serverTimestamp(),
    })).rejects.toThrow();
    // Chen goes to Bakr's event (the attends link, Chen's own hand) — and only Chen's hand lays
    // it: not even the host's (Ana, the node's staff hand, may mend any link, so she is not asked).
    await expect(setDoc(doc(bakr.db, 'links', linkId(chen.uid, 'attends', ids.event)), {
      lid: uuidv7(), type: 'link', rel: 'attends', from: chen.uid, to: ids.event, createdAt: serverTimestamp(),
    })).rejects.toThrow();
    await setDoc(doc(chen.db, 'links', linkId(chen.uid, 'attends', ids.event)), {
      lid: uuidv7(), type: 'link', rel: 'attends', from: chen.uid, to: ids.event, createdAt: serverTimestamp(),
    });
    // Chen went but does not host: refused. Bakr hosts: the circle forms.
    await expect(form(chen)).rejects.toThrow(/event_circle_not_hand/);
    const formed = (await form(bakr, 'The Grove Keepers')).data;
    expect(formed.name).toBe('The Grove Keepers');
    expect(formed.members).toBe(2);
    const circle = (await getDoc(doc(bakr.db, 'communities', formed.communityId))).data() as Record<string, unknown>;
    expect(circle.formation).toBe('event');
    expect(circle.rootEventId).toBe(ids.event);
    expect(circle.anchorUid).toBe(bakr.uid);
    expect(circle.domain).toBe('');
    expect(circle.bornOn).toBe(DOMAIN);
    // Members are links, server-minted; no tree stands in the circle; the event remembers it.
    expect((await getDoc(doc(bakr.db, 'links', linkId(bakr.uid, 'member', formed.communityId)))).exists()).toBe(true);
    expect((await getDoc(doc(chen.db, 'links', linkId(chen.uid, 'member', formed.communityId)))).exists()).toBe(true);
    expect((await getDoc(doc(chen.db, 'links', linkId(ids.treeChen, 'participant', formed.communityId)))).exists()).toBe(false);
    expect(((await getDoc(doc(bakr.db, 'pulses', ids.event))).data() as Record<string, unknown>).circleCommunityId).toBe(formed.communityId);
    // Asked again with no newcomer, the circle simply stands (gathered 0); and no client hand
    // writes the event's memory of it.
    const again = (await form(bakr)).data as unknown as { communityId: string; members: number; gathered: boolean };
    expect(again).toMatchObject({ communityId: formed.communityId, members: 0, gathered: true });
    await expect(updateDoc(doc(bakr.db, 'pulses', ids.event), { circleCommunityId: 'forged' })).rejects.toThrow();
    ids.circle = formed.communityId;
  });

  it(step('heldAgain', "the gathering is held again: a copy descends from the first, and its newcomers gather into the root's circle (ring 2026-09-27)"), async () => {
    // No client hand claims a lineage; the server's duplicate makes one.
    await expect(setDoc(doc(bakr.db, 'links', linkId('someCopy', 'descends_from', ids.event)), {
      lid: uuidv7(), type: 'link', rel: 'descends_from', from: 'someCopy', to: ids.event, createdAt: serverTimestamp(),
    })).rejects.toThrow();
    await expect(httpsCallable(chen.fns, 'duplicateEvent')({ eventId: ids.event })).rejects.toThrow(/event_duplicate_not_hand/);
    await expect(httpsCallable(bakr.fns, 'duplicateEvent')({ eventId: 'no-such-event' })).rejects.toThrow(/event_circle_not_event/);
    const copy = (await httpsCallable<{ eventId: string }, Record<string, unknown>>(bakr.fns, 'duplicateEvent')({ eventId: ids.event })).data;
    expect(copy.title).toBe('Grove Gathering');
    // A copy is born without a day (domain/eventLineage): the first gathering's date stays its own.
    expect(copy.eventLocation).toBe('The Grove');
    expect(copy).not.toHaveProperty('eventDate');
    expect(copy.authorId).toBe(bakr.uid);
    expect(copy).toMatchObject({ descendsFromId: ids.event, lineageRootId: ids.event, generation: 1 });
    expect(copy.circleCommunityId).toBeUndefined();
    const edge = await getDoc(doc(bakr.db, 'links', linkId(String(copy.id), 'descends_from', ids.event)));
    expect(edge.exists()).toBe(true);
    // A second hand from the copy: generation two, the same root.
    const grandchild = (await httpsCallable<{ eventId: string }, Record<string, unknown>>(bakr.fns, 'duplicateEvent')({ eventId: String(copy.id) })).data;
    expect(grandchild).toMatchObject({ descendsFromId: copy.id, lineageRootId: ids.event, generation: 2 });

    // Ana goes to the copy; Bakr's ask from the copy GATHERS her into the root's circle.
    await setDoc(doc(ana.db, 'links', linkId(ana.uid, 'attends', String(copy.id))), {
      lid: uuidv7(), type: 'link', rel: 'attends', from: ana.uid, to: String(copy.id), createdAt: serverTimestamp(),
    });
    const gathered = (await httpsCallable<{ eventId: string; name: string }, { communityId: string; members: number; gathered: boolean }>(bakr.fns, 'formCircleFromEvent')({ eventId: String(copy.id), name: '' })).data;
    expect(gathered).toMatchObject({ communityId: ids.circle, members: 1, gathered: true });
    expect((await getDoc(doc(ana.db, 'links', linkId(ana.uid, 'member', ids.circle)))).exists()).toBe(true);
    expect((await getDoc(doc(ana.db, 'links', linkId(ids.treeAna, 'participant', ids.circle)))).exists()).toBe(false);
    expect(((await getDoc(doc(bakr.db, 'pulses', String(copy.id)))).data() as Record<string, unknown>).circleCommunityId).toBe(ids.circle);
    // One circle for the whole lineage: the community count did not grow.
    expect((await adminDbA().collection('communities').where('rootEventId', '==', ids.event).get()).size).toBe(1);
  });

  const love = (p: Persona, treeId: string) => runTransaction(p.db, async (t) => {
    const parent = doc(p.db, 'lifetrees', treeId);
    const snap = await t.get(parent);
    const before = (snap.data() as any).loveCount || 0;
    t.set(doc(parent, 'loves', p.uid), { uid: p.uid, createdAt: serverTimestamp() });
    t.update(parent, { loveCount: before + 1, updatedAt: serverTimestamp() });
  });

  it(step('love', 'a single love lands: the slot and the tally move as one'), async () => {
    await love(ana, ids.treeBakr);
    expect(((await getDoc(doc(bakr.db, 'lifetrees', ids.treeBakr))).data() as any).loveCount).toBe(1);
  });

  // Two clients racing one document: the EMULATOR surfaces the write conflict as a bare
  // PERMISSION_DENIED instead of letting the losing transaction retry (found here
  // 2026-08-15) — so the parallel case runs on distinct beings. The slot+tally coupling
  // law itself is proven by the rules suite; the same-doc race is an emulator behavior,
  // recorded so the next reader doesn't rediscover it the hard way.
  it(step('parallelLoves', 'parallel loves on distinct beings hold their arithmetic'), async () => {
    await Promise.all([love(chen, ids.treeBakr), love(bakr, ids.treeChen)]);
    expect(((await getDoc(doc(bakr.db, 'lifetrees', ids.treeBakr))).data() as any).loveCount).toBe(2);
    expect(((await getDoc(doc(chen.db, 'lifetrees', ids.treeChen))).data() as any).loveCount).toBe(1);
  });

  it(step('forest', 'the assembled surfaces tell the truth: the forest holds trees, never beds'), async () => {
    const forest = await getDocs(query(collection(ana.db, 'lifetrees'),
      where('domain', '==', DOMAIN), where('visibility', 'in', ['public', 'node'])));
    const names = forest.docs.map(d => (d.data() as any).name).sort();
    expect(names).toContain("Ana's Olive");
    expect(names).toContain("Chen's Willow");
    expect(names).not.toContain('Cedar Bed'); // domainless by construction — structurally invisible
  });
  it(step('treeKeepers', "a tree's keepers are equal, and it is never keeperless: the anchor hands the anchor on (ring 2026-09-29)"), async () => {
    // Chen keeps Ana's tree (the accepted invitation above). A stranger cannot step down from
    // what they do not keep; Ana, the anchor, steps down and Chen — the longest-standing keeper
    // — becomes the anchor, his link folded into it; Chen, now alone, may not leave.
    await expect(httpsCallable(bakr.fns, 'resignTreeKeeper')({ treeId: ids.treeAna })).rejects.toThrow();
    const res = (await httpsCallable<{ treeId: string }, { resigned: string; successor: string | null }>(ana.fns, 'resignTreeKeeper')({ treeId: ids.treeAna })).data;
    expect(res).toEqual({ resigned: ana.uid, successor: chen.uid });
    const tree = (await getDoc(doc(chen.db, 'lifetrees', ids.treeAna))).data() as any;
    expect(tree.anchorUid).toBe(chen.uid);
    expect((await adminDbA().doc(`links/${chen.uid}__keeper__${ids.treeAna}`).get()).exists).toBe(false);
    await expect(httpsCallable(chen.fns, 'resignTreeKeeper')({ treeId: ids.treeAna })).rejects.toThrow(/tree_last_keeper/);
  });

  it(step('dissolve', "a tree dissolves into another by every yes and the window, and into the wind; a bare tree is deleted, a storied one is not (2026-12-11)"), async () => {
    const ask = async <R = any>(p: Persona, name: string, data: Record<string, unknown>): Promise<R> => (await httpsCallable<Record<string, unknown>, R>(p.fns, name)(data)).data;
    const treeDoc = async (id: string) => (await adminDbA().doc(`lifetrees/${id}`).get()).data() as any;
    const blocksOn = async (id: string) => (await adminDbA().collection('pulses').where('lifetreeId', '==', id).get()).docs
      .map(d => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as any).filter(b => typeof b.hash === 'string' && typeof b.mintedAt === 'number')
      .sort((x, y) => x.mintedAt - y.mintedAt || (x.dissolveRole ? 1 : 0) - (y.dissolveRole ? 1 : 0));
    // Every yes on the intent moved back past the window — the backend's hand; no client and no callable can.
    const age = async (id: string) => {
      const intent = (await treeDoc(id)).dissolving, back = DISSOLVE_WINDOW_MS + 60_000;
      await adminDbA().doc(`lifetrees/${id}`).update({ dissolving: { ...intent,
        consents: Object.fromEntries(Object.entries(intent.consents as Record<string, number>).map(([uid, at]) => [uid, at - back])),
        acceptedAtMs: typeof intent.acceptedAtMs === 'number' ? intent.acceptedAtMs - back : null } });
    };
    // Bakr signs his own blocks since the `signed` step, so the trees here are Chen's (dissolving) and
    // Ana's (receiving, and the wind's); Ana is also the node's staff hand, Bakr the stranger.
    const [leaf, root, act, mandala] = await Promise.all([plant(chen, 'Leaf'), plant(ana, 'Root'), plant(chen, 'An act'), plant(ana, 'Mandala')]);

    // DELETE IS FOR A TREE THAT WAS ONLY AN ACT: the rules let no client delete; the server asks the law.
    await expect(deleteDoc(doc(chen.db, 'lifetrees', act))).rejects.toThrow();
    await expect(ask(bakr, 'deleteLifetree', { treeId: act })).rejects.toThrow(/tree_delete_not_yours/);
    // A stranger's knock is not a tree's story: it does not hold a bare tree, and it goes with it.
    await ask(ana, 'openDissolution', { treeId: mandala, into: act, reason: 'given' });
    expect((await adminDbA().doc(`links/${linkId(mandala, DISSOLVE_REQUEST, act)}`).get()).exists).toBe(true);
    expect(await ask(chen, 'deleteLifetree', { treeId: act })).toEqual({ deleted: true });
    expect((await adminDbA().doc(`lifetrees/${act}`).get()).exists).toBe(false);
    expect((await adminDbA().doc(`links/${linkId(mandala, DISSOLVE_REQUEST, act)}`).get()).exists).toBe(false);
    // The intent that named it is answered as gone, and is its keeper's to withdraw.
    await expect(ask(ana, 'sealDissolution', { treeId: mandala })).rejects.toThrow(/dissolve_into_gone/);
    expect(await ask(ana, 'withdrawDissolution', { treeId: mandala })).toEqual({ withdrawn: true });
    await mint(chen, 'tree', leaf, { type: 'standard', title: 'A season', body: 'lived' });
    await expect(ask(chen, 'deleteLifetree', { treeId: leaf })).rejects.toThrow(/tree_delete_has_story/);

    // THE OPENING: only a keeper; the intent and the knock are the server's (no client writes either).
    await expect(updateDoc(doc(chen.db, 'lifetrees', leaf), { dissolvedAt: serverTimestamp() })).rejects.toThrow();
    await expect(updateDoc(doc(chen.db, 'lifetrees', leaf), { dissolving: { into: null, reason: 'died' } })).rejects.toThrow();
    await expect(ask(ana, 'openDissolution', { treeId: leaf, into: root, reason: 'given' })).rejects.toThrow(/dissolve_keeper_only/);
    await expect(ask(chen, 'openDissolution', { treeId: leaf, into: root, reason: 'whim' })).rejects.toThrow(/dissolve_reason/);
    await expect(ask(chen, 'openDissolution', { treeId: leaf, into: 'nowhere', reason: 'given' })).rejects.toThrow(/dissolve_into_gone/);
    const opened = await ask(chen, 'openDissolution', { treeId: leaf, into: root, reason: 'given' });
    expect(opened.readyAtMs).toBeNull();
    expect(opened.dissolving).toMatchObject({ into: root, reason: 'given', openedBy: chen.uid, consents: { [chen.uid]: opened.dissolving.openedAtMs }, acceptedBy: null });
    expect((await treeDoc(leaf)).dissolving).toEqual(opened.dissolving);
    expect((await adminDbA().doc(`links/${linkId(leaf, DISSOLVE_REQUEST, root)}`).get()).data()).toMatchObject({ rel: DISSOLVE_REQUEST, from: leaf, to: root, requestedBy: chen.uid });
    await expect(ask(chen, 'openDissolution', { treeId: leaf, reason: 'died' })).rejects.toThrow(/dissolve_already_open/);
    await expect(ask(chen, 'consentDissolution', { treeId: leaf })).rejects.toThrow(/dissolve_already_consented/);

    // THE RECEIVER'S YES, then the window: seventy-two hours after the last yes.
    await expect(ask(chen, 'sealDissolution', { treeId: leaf })).rejects.toThrow(/dissolve_waiting_heir/);
    await expect(ask(chen, 'acceptDissolution', { treeId: leaf })).rejects.toThrow(/dissolve_accept_keeper_only/);
    const yes = await ask(ana, 'acceptDissolution', { treeId: leaf });
    expect(yes.readyAtMs).toBe(yes.dissolving.acceptedAtMs + DISSOLVE_WINDOW_MS);
    await expect(ask(ana, 'acceptDissolution', { treeId: leaf })).rejects.toThrow(/dissolve_already_accepted/);
    await expect(ask(chen, 'sealDissolution', { treeId: leaf })).rejects.toThrow(/dissolve_window_open/);
    // WHAT A FACE READS OF IT (domain/views/dissolution), as a stranger (Bakr), by the reads the shell
    // uses: the intent on the tree's record and the knock at the receiving tree — and the law's answer over them.
    const seen = (await getDoc(doc(bakr.db, 'lifetrees', leaf))).data() as any;
    expect(readDissolvingIntent(seen.dissolving)).toEqual(yes.dissolving);
    const endsAt = async (to: string, rel: string) => (await getDocs(query(collection(bakr.db, 'links'), where('to', '==', to), where('rel', '==', rel)))).docs.map(d => d.data().from as string);
    expect(await endsAt(root, DISSOLVE_REQUEST)).toEqual([leaf]);
    const faceFor = (uid: string | null) => dissolutionFaceOf({ uid, nowMs: Date.now(), intent: readDissolvingIntent(seen.dissolving)!,
      tree: { id: leaf, treeType: seen.treeType, visibility: seen.visibility, dissolvedAtMs: dissolvedAtMsOf(seen.dissolvedAt) }, keeperUids: [chen.uid],
      into: { id: root, treeType: 'LIFETREE', visibility: 'public', dissolvedAtMs: null }, intoKeeperUids: [ana.uid] });
    expect(faceFor(chen.uid)).toMatchObject({ heirSaidYes: true, waiting: [], readyAtMs: yes.readyAtMs, mayConsent: false, maySeal: false, sealWaitsFor: 'dissolve_window_open', mayWithdraw: true });
    expect(faceFor(ana.uid)).toMatchObject({ mayAccept: false, mayWithdraw: true, maySeal: false });
    expect(faceFor(bakr.uid)).toMatchObject({ mayConsent: false, mayAccept: false, mayWithdraw: false, maySeal: false });
    expect(faceFor(null)).toMatchObject({ mayConsent: false, mayAccept: false, mayWithdraw: false, maySeal: false });
    // Withdrawn by the receiving tree's keeper, it is gone whole; asked and answered again, it stands again.
    expect(await ask(ana, 'withdrawDissolution', { treeId: leaf })).toEqual({ withdrawn: true });
    expect((await treeDoc(leaf)).dissolving).toBeUndefined();
    expect((await adminDbA().doc(`links/${linkId(leaf, DISSOLVE_REQUEST, root)}`).get()).exists).toBe(false);
    await ask(chen, 'openDissolution', { treeId: leaf, into: root, reason: 'given' });
    await ask(ana, 'acceptDissolution', { treeId: leaf });
    await age(leaf);
    // A keeper who joins while it stands is asked too (the backend's hand seats Bakr, as acceptTreeInvite
    // would), and the window counts again from his yes.
    await adminDbA().doc(`links/${linkId(bakr.uid, 'keeper', leaf)}`).set({ lid: uuidv7(), type: 'link', rel: 'keeper', from: bakr.uid, to: leaf, createdAt: new Date() });
    await expect(ask(chen, 'sealDissolution', { treeId: leaf })).rejects.toThrow(/dissolve_waiting_keepers/);
    const both = await ask(bakr, 'consentDissolution', { treeId: leaf });
    expect(Object.keys(both.dissolving.consents).sort()).toEqual([bakr.uid, chen.uid].sort());
    expect((await treeDoc(leaf)).dissolving).toEqual(both.dissolving);
    await expect(ask(chen, 'sealDissolution', { treeId: leaf })).rejects.toThrow(/dissolve_window_open/);
    await age(leaf);

    // THE SEAL: a keeper of the dissolving tree — not the receiver's.
    await expect(ask(ana, 'sealDissolution', { treeId: leaf })).rejects.toThrow(/dissolve_keeper_only/);
    const before = { leaf: await treeDoc(leaf), root: await treeDoc(root) };
    const sealed = await ask(chen, 'sealDissolution', { treeId: leaf });
    expect(sealed).toMatchObject({ dissolved: true, into: root });
    const onLeaf = await blocksOn(leaf), onRoot = await blocksOn(root);
    const last = onLeaf[onLeaf.length - 1], carrier = onRoot[onRoot.length - 1];
    expect(last).toMatchObject({ id: sealed.dissolvedPulseId, type: 'standard', dissolveRole: 'dissolved', dissolveReason: 'given',
      dissolveTwinOf: root, dissolveTwinLid: before.root.lid, dissolveTwinHead: before.root.latestHash, authorId: chen.uid, previousHash: before.leaf.latestHash, visibility: 'public' });
    expect(last.body).toBe('Leaf dissolved into Root, by the yes of all its keepers and of a keeper of Root; Chen sealed it. It was given. Its story stays here.');
    expect(carrier).toMatchObject({ id: sealed.carrierPulseId, type: 'standard', dissolveRole: 'carrier', dissolveReason: 'given',
      dissolveTwinOf: leaf, dissolveTwinLid: before.leaf.lid, dissolveTwinHead: last.hash, dissolveTwinGenesis: before.leaf.genesisHash, dissolveTwinHeight: 2,
      authorId: chen.uid, previousHash: before.root.latestHash });
    for (const b of [last, carrier]) expect(await verifyBlockSeal(b)).toBe(true);
    // The dissolved chain still verifies from its genesis to its last block — the story is whole.
    const walk = await verifyChain(onLeaf, { genesisHash: before.leaf.genesisHash, recomputeHash: canonicalRecompute });
    expect(walk.ok, JSON.stringify(walk.issues)).toBe(true);
    const ended = await treeDoc(leaf);
    expect(walk.headHash).toBe(ended.latestHash);
    expect(ended).toMatchObject({ latestHash: last.hash, blockHeight: 2, dissolvedAs: 'given', validated: false });
    expect(typeof ended.dissolvedAt?.toMillis).toBe('function');
    expect(ended.dissolving).toBeUndefined();
    expect(await treeDoc(root)).toMatchObject({ latestHash: carrier.hash, blockHeight: 1 });
    expect((await adminDbA().doc(`links/${linkId(leaf, DISSOLVE_REQUEST, root)}`).get()).exists).toBe(false);
    expect((await adminDbA().doc(`links/${linkId(leaf, DISSOLVED_INTO, root)}`).get()).data()).toMatchObject({
      rel: DISSOLVED_INTO, from: leaf, to: root, reason: 'given', sealedBy: chen.uid, acceptedBy: ana.uid,
      dissolvedPulseIds: { dissolved: last.id, carrier: carrier.id } });
    // …and what a face reads of the end, as a stranger: the tree's own record, the sealed link at the
    // receiving tree, and no knock left behind.
    const gone = (await getDoc(doc(bakr.db, 'lifetrees', leaf))).data() as any;
    expect(dissolvedAtMsOf(gone.dissolvedAt)).toBe(ended.dissolvedAt.toMillis());
    expect(gone.dissolvedAs).toBe('given');
    expect(gone.dissolving).toBeUndefined();
    expect(await endsAt(root, DISSOLVED_INTO)).toEqual([leaf]);
    expect(await endsAt(root, DISSOLVE_REQUEST)).toEqual([]);

    // AFTER THE SEAL: nothing is added, nothing taken back, by the keeper or by staff (Ana).
    for (const hand of [chen, ana]) {
      await expect(mint(hand, 'tree', leaf, { type: 'standard', title: 'After', body: 'the end' })).rejects.toThrow(/block_bearer_dissolved/);
      await expect(ask(hand, 'unmintBlock', { pulseId: last.id })).rejects.toThrow(/unmint_dissolution/);
      await expect(ask(hand, 'deleteLifetree', { treeId: leaf })).rejects.toThrow(/tree_delete_dissolved/);
    }
    await expect(ask(chen, 'unmintBlock', { pulseId: carrier.id })).rejects.toThrow(/unmint_dissolution/);
    await expect(ask(chen, 'sealDissolution', { treeId: leaf })).rejects.toThrow(/dissolve_already/);
    await expect(ask(chen, 'openDissolution', { treeId: leaf, reason: 'died' })).rejects.toThrow(/dissolve_already/);
    await expect(ask(ana, 'openDissolution', { treeId: root, into: leaf, reason: 'given' })).rejects.toThrow(/dissolve_into_gone/);
    await expect(updateDoc(doc(chen.db, 'lifetrees', leaf), { body: 'rewritten after the end' })).rejects.toThrow();
    // The receiving tree lives on, and grows.
    expect((await mint(ana, 'tree', root, { type: 'standard', title: 'Carrying', body: 'two stories now' })).blockHeight).toBe(2);

    // INTO THE WIND: one keeper, one block, no link.
    const wind = await ask(ana, 'openDissolution', { treeId: mandala, reason: 'completed' });
    expect(wind.readyAtMs).toBe(wind.dissolving.openedAtMs + DISSOLVE_WINDOW_MS);
    await expect(ask(ana, 'sealDissolution', { treeId: mandala })).rejects.toThrow(/dissolve_window_open/);
    await age(mandala);
    expect(await ask(ana, 'sealDissolution', { treeId: mandala })).toMatchObject({ dissolved: true, into: null, carrierPulseId: null });
    const [only] = await blocksOn(mandala);
    expect(only).toMatchObject({ dissolveRole: 'dissolved', dissolveReason: 'completed', authorId: ana.uid });
    for (const key of ['dissolveTwinOf', 'dissolveTwinLid', 'dissolveTwinHead']) expect(only).not.toHaveProperty(key);
    expect(only.body).toBe('Mandala dissolved into the wind, by the yes of all its keepers; Ana sealed it. Its work is complete. Its story stays here.');
    expect(await treeDoc(mandala)).toMatchObject({ dissolvedAs: 'completed', blockHeight: 1, latestHash: only.hash });
  });

});

// ── The Crossing ────────────────────────────────────────────────────────────────────────
const SUBCOLLECTIONS = ['loves', 'occupancy', 'signatures', 'keys', 'keyEvents', 'keyRecoveries', 'witnesses'];

const gatherNode = async (db: FirebaseFirestore.Firestore): Promise<BundleDoc[]> => {
  const docs: BundleDoc[] = [];
  const tops = [...new Set(TRAVEL_PLAN.filter(r => !r.path.includes('*') && r.path.split('/').length === 1 && r.mode !== 'excluded').map(r => r.path))];
  for (const top of tops) {
    for (const d of (await db.collection(top).get()).docs) {
      const rule = travelRuleFor(d.ref.path);
      if (rule && rule.mode !== 'excluded') docs.push({ path: d.ref.path, data: d.data() as Record<string, unknown> });
    }
  }
  for (const sub of SUBCOLLECTIONS) {
    for (const d of (await db.collectionGroup(sub).get()).docs) {
      const rule = travelRuleFor(d.ref.path);
      if (rule && rule.mode !== 'excluded') docs.push({ path: d.ref.path, data: d.data() as Record<string, unknown> });
    }
  }
  return docs;
};

describe('the Crossing — the lived world travels to a second database and survives', () => {
  let bundle: NodeBundle;
  // The custodian's REAL Ed25519 hand (services/signingCrypto — the production rail), and
  // the anchor as node 2 would hold it: resolved from the initiations ledger / its own
  // pinned config, NEVER from inside the bundle.
  let custodian: Awaited<ReturnType<typeof keypairFromSeed>>;
  let anchor: BundleSealAnchor;

  it(step('export', 'the export bundles the Grove under the charter head, and the law verifies it'), async () => {
    const docs = await gatherNode(adminDbA());
    expect(docs.length).toBeGreaterThan(25); // a lived world, not an empty room
    for (const d of docs) expect(travelRuleFor(d.path), `unplanned path ${d.path}`).toBeTruthy();

    const head: CharterHead = {
      formatVersion: BUNDLE_FORMAT_VERSION,
      nodeLid: NODE_LID,
      domain: DOMAIN,
      exportedAtMs: Date.now(),
      exportCommit: 'grove-demo',
      charterHashes: {
        genesisMd: await sha256(readFileSync(join(__dirname, '..', '..', 'root', 'GENESIS.md'), 'utf8')),
        linMd: await sha256(readFileSync(join(__dirname, '..', '..', 'root', 'LIN.md'), 'utf8')),
      },
      genesisTree: null,
      census: await buildCensus(docs),
    };
    bundle = { head, manifestHash: await manifestHashOf(head), docs };

    // THE CEREMONY: the custodian signs the manifest hash — one human hand, ~100 bytes,
    // the only line of the bundle that cannot be recomputed by a stranger.
    custodian = await keypairFromSeed(generateSeed());
    anchor = { fingerprint: await sha256(custodian.publicKeyB64), publicKeyB64: custodian.publicKeyB64 };
    bundle.seal = {
      fingerprint: anchor.fingerprint,
      signature: await signPayload(custodian.privateKey, bundle.manifestHash, BUNDLE_SEAL_TAG),
    };
    expect(await verifyBundleSeal(bundle, anchor, verifyPayload)).toBeNull();

    const verdict = await verifyBundle(bundle);
    expect(verdict.issues).toEqual([]);
    expect(beingsIndexIssues(docs)).toEqual([]);      // the map agrees with the territory
    expect(chainClosureIssues(docs)).toEqual([]);     // no chain severed
    expect(localUidCensus(docs)).toEqual([ana.uid, bakr.uid, chen.uid].sort()); // every mortal name, none extra
  });

  it(step('attacks', 'tampering, filtering, and smuggling are each refused by name'), async () => {
    const tampered: NodeBundle = { ...bundle, docs: bundle.docs.map(d => d.path === `lifetrees/${ids.treeAna}` ? { ...d, data: { ...d.data, name: 'Rewritten Olive' } } : d) };
    expect((await verifyBundle(tampered)).issues.map(i => i.code)).toContain('census_digest');

    // Severing the ROOTS: with every head doc gone, no genesisHash is carried and each
    // chained block points at nothing. (Removing ONE tree is not deterministic here — the
    // Grove planted three trees in the same millisecond and they share a genesis hash:
    // createBlock('0', {msg:'Birth'}, sameMs). True in production too; noted in the law.)
    const filtered = bundle.docs.filter(d => collectionSignature(d.path) === 'pulses');
    expect(chainClosureIssues(filtered).map(i => i.code)).toContain('chain_break');

    const smuggled: NodeBundle = { ...bundle, docs: [...bundle.docs, { path: 'providerCredentials/global_x_anthropic', data: { key: 'sk-leak' } }] };
    expect((await verifyBundle(smuggled)).issues.map(i => i.code)).toContain('plan_violation');
  });

  it(step('seal', 'node 2 refuses the unsealed bundle, and the stranger\'s — however consistent'), async () => {
    // Internally flawless, no seal: consistency is not provenance.
    expect(await verifyBundleSeal({ ...bundle, seal: undefined }, anchor, verifyPayload)).toBe('seal_missing');

    // A stranger with the WHOLE data set mints a perfectly consistent bundle and signs it
    // with their own real key — refused at the anchor, before any cryptography runs.
    const stranger = await keypairFromSeed(generateSeed());
    const strangers: NodeBundle = {
      ...bundle,
      seal: {
        fingerprint: await sha256(stranger.publicKeyB64),
        signature: await signPayload(stranger.privateKey, bundle.manifestHash, BUNDLE_SEAL_TAG),
      },
    };
    expect((await verifyBundle(strangers)).issues).toEqual([]); // flawless inside…
    expect(await verifyBundleSeal(strangers, anchor, verifyPayload)).toBe('seal_key_unanchored'); // …refused outside

    // The stranger claims the custodian's fingerprint over their own signature: the
    // cryptography itself refuses.
    expect(await verifyBundleSeal(
      { ...bundle, seal: { fingerprint: anchor.fingerprint, signature: strangers.seal!.signature } },
      anchor, verifyPayload,
    )).toBe('seal_invalid');

    // A covenant-tagged signature over the same hash can never seal a bundle (domain-tag
    // discipline): sign with the custodian's true key under a FOREIGN tag.
    expect(await verifyBundleSeal(
      { ...bundle, seal: { fingerprint: anchor.fingerprint, signature: await signPayload(custodian.privateKey, bundle.manifestHash, 'lightseed.covenant.v2') } },
      anchor, verifyPayload,
    )).toBe('seal_invalid');
  });

  it(step('restore', 'the restore lands on the far shore; the census, chains, index and custody all hold'), async () => {
    // THE GATE: no seal, no shore. The far side verifies the custodian's hand against its
    // out-of-band anchor before a single document lands.
    expect(await verifyBundleSeal(bundle, anchor, verifyPayload)).toBeNull();
    const dbB = adminDbB();
    // Verbatim docs travel byte-for-byte; the beings index is REBUILT, never imported.
    let batch = dbB.batch(); let n = 0;
    for (const d of bundle.docs) {
      if (travelRuleFor(d.path)!.mode !== 'verbatim') continue;
      batch.set(dbB.doc(d.path), d.data);
      if (++n % 400 === 0) { await batch.commit(); batch = dbB.batch(); }
    }
    for (const e of expectedBeingsIndex(bundle.docs)) {
      batch.set(dbB.doc(`beings/${e.lid}`), { ...e, recordedAt: new Date() });
      if (++n % 400 === 0) { await batch.commit(); batch = dbB.batch(); }
    }
    await batch.commit();

    // Re-read the far shore and hold it against the manifest, verbatim collection by collection.
    const restored = await gatherNode(dbB);
    const restoredCensus = await buildCensus(restored.filter(d => travelRuleFor(d.path)!.mode === 'verbatim'));
    const claimed = new Map(bundle.head.census.map(c => [c.path, c]));
    for (const c of restoredCensus) {
      const want = claimed.get(c.path)!;
      expect(c.count, `count of ${c.path}`).toBe(want.count);
      expect(c.digest, `digest of ${c.path} — a byte changed in the water`).toBe(want.digest);
    }
    expect(chainClosureIssues(restored)).toEqual([]);
    expect(beingsIndexIssues(restored)).toEqual([]);

    // One being, hash-identical on both shores.
    const anaTreeB = restored.find(d => d.path === `lifetrees/${ids.treeAna}`)!;
    const anaTreeA = bundle.docs.find(d => d.path === `lifetrees/${ids.treeAna}`)!;
    expect(await docContentHash(anaTreeB)).toBe(await docContentHash(anaTreeA));

    // Custody is re-SWORN, never copied: the far shore declares with the head's nodeLid.
    await dbB.doc('config/dataAuthority').set({ version: 1, nodeLid: bundle.head.nodeLid, declaredAt: new Date() });
    const authority = dataAuthorityOf((await dbB.doc('config/dataAuthority').get()).data());
    expect(authority?.nodeLid).toBe(NODE_LID);
  });
});

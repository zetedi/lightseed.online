// THE GROVE and THE CROSSING on the independent node (ring 2026-12-08, the walk on both soils).
//
// The same living path the origin walks under the Firebase emulators
// (the-node-multiplies.living-test.ts), walked here against real PostgreSQL through the REAL
// HTTP API as the restricted runtime role, with real bearer tokens — every act made by the
// command the shell's own hand sends (src/services/independent). Nothing bypasses the node's
// skin but the one named owner hand: the installation's own door (the staff grant, the custody
// statement, the export and the restore are the installation's ceremonies on this soil, as the
// admin hand is on the origin).
//
// Guaranteed here: each step of tests/living/path.ts stands on the node — the act succeeds for
// the hand the law names and is refused, by name, for the nearest hand it does not; the blocks
// the node seals verify under the SAME chain law the origin's do (src/domain/chain); the lived
// world leaves under the bundle law with the custodian's seal, lands in a second database of
// the same cluster, and a being who crossed signs in there and grows their chain on.
// NOT proven here, said plainly: the organs that need a world outside the database (mail, AI,
// pictures, DNS proofs, the node's face) — each has its own file in tests/seed; the scheduled
// clock (tests/seed/clock.postgres-test.ts); and a crossing between two SERVERS — both shores
// here are databases of one disposable cluster.
//
// The steps share one world, in order: a step that fails leaves the later ones without their
// ground, exactly as on the origin.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { generateKeyPairSync, sign as signBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Server } from 'node:http';
import { startCluster, type Cluster } from '../seed/harness';
import { authFixture } from '../seed/auth-fixture.mjs';
import { createApi } from '../../seed/api/server.mjs';
import { createAuthenticator } from '../../seed/api/auth.mjs';
import {
  ownerClient, readSnapshot, buildBundle, custodianOf, sealBundle, sealVerifier, cross,
} from '../../seed/api/bundle.mjs';
import { generateSeed, keypairFromSeed, signPreimage, verifyPreimage } from '../../src/services/signingCrypto';
import { uuidv7 } from '../../src/utils/id';
import {
  createBlock, sha256, verifyChain, canonicalRecompute, verifyBlockSeal,
  judgeBlockBirth, blockSignaturePayload, blockSignaturePayloadOf, blockSignaturePreimage,
} from '../../src/domain/chain';
import { buildThreadId } from '../../src/utils/reachPermissions';
import { dataAuthorityOf } from '../../src/domain/dataAuthority';
import {
  travelRuleFor, verifyBundle, verifyBundleSeal, collectionSignature,
  chainClosureIssues, beingsIndexIssues, localUidCensus, docContentHash,
  type BundleDoc, type NodeBundle, type BundleSealAnchor,
} from '../../src/domain/bundle';
import { originIdentities } from '../../src/domain/originBundle';
import { signingPreimage } from '../../src/domain/signing';
import { linkRouteOf } from '../../src/domain/seedLinkRoute';
import { step } from './path';
import { DISSOLVE_WINDOW_MS, DISSOLVED_INTO, DISSOLVE_REQUEST, readDissolvingIntent, dissolvedAtMsOf } from '../../src/domain/dissolution';
import { dissolutionFaceOf } from '../../src/domain/views/dissolution';

type Json = Record<string, any>;
type Answer = { status: number; body: Json };
type Fresh = Awaited<ReturnType<Cluster['fresh']>>;
type Owner = ReturnType<typeof ownerClient>;

// The node's own name: the example charter's (seed/node.example.json), as every seed test wears it.
const DOMAIN = 'node.example';
const NODE_LID = '019f6381-48fd-7fcc-9382-e99d923f38aa';
const NOW = { $op: 'serverTime' };

// ── The world: one cluster, the living node (A), and later the far shore (B) ─────────────
let cluster: Cluster;
const fixture = authFixture();
const NAMES = ['ana', 'bakr', 'chen'] as const;
type Who = typeof NAMES[number];
fixture.config.bindings.push(...NAMES.map(uid => ({ subject: `issuer-${uid}`, uid })));

interface Shore { node: Fresh; owner: Owner; server: Server; base: string }
const shores: Shore[] = [];
const open = async (): Promise<Shore> => {
  const node = await cluster.fresh(4);
  const owner = ownerClient(node.connection);
  await owner.connect();
  const server = createApi(node.db, await createAuthenticator(fixture.config), { nodeDomain: DOMAIN });
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('missing_address');
  const shore = { node, owner, server, base: `http://127.0.0.1:${address.port}` };
  shores.push(shore);
  return shore;
};
let A: Shore;

// Every request carries a fresh bearer (the fixture's tokens live ten minutes).
const bearer = (who: Who) => ({ authorization: 'Bearer ' + fixture.token({ sub: `issuer-${who}` }) });
const postTo = (shore: Shore) => async (who: Who | null, path: string, command: Json): Promise<Answer> => {
  const r = await fetch(shore.base + path, { method: 'POST', body: JSON.stringify(command), headers: { ...(who ? bearer(who) : {}), 'content-type': 'application/json' } });
  return { status: r.status, body: await r.json() as Json };
};
const getFrom = (shore: Shore) => async (who: Who | null, path: string): Promise<Answer> => {
  const r = await fetch(shore.base + path, { headers: who ? bearer(who) : {} });
  return { status: r.status, body: await r.json() as Json };
};
const post = (who: Who | null, path: string, command: Json) => postTo(A)(who, path, command);
const get = (who: Who | null, path: string) => getFrom(A)(who, path);
// The act that must succeed: its answer, or the node's own refusal in the failure's words.
const done = async (asked: Promise<Answer>): Promise<Json> => {
  const answer = await asked;
  if (answer.status !== 200) throw new Error(`expected 200, the node answered ${answer.status} ${JSON.stringify(answer.body)}`);
  return answer.body;
};
// The act that must be refused: by status and by name.
const refused = async (asked: Promise<Answer>, status: number, error: string) => {
  const answer = await asked;
  expect({ status: answer.status, error: answer.body.error }).toEqual({ status, error });
};

const lids: Record<Who, string> = { ana: '', bakr: '', chen: '' };
const ids = {
  treeAna: '', treeBakr: '', treeChen: '',
  wateringPulse: '', reachThreadId: '', reachMsg: '',
  vision: '', community: '', treeInvite: '', keeperInvite: '',
  lightHouse: '', bed: '', stay: '', event: '', circle: '',
};

// The hands, as the shell sends them.
const plant = async (who: Who, name: string) =>
  (await done(post(who, '/v1/trees/command', { action: 'plant', name, body: '', treeType: 'LIFETREE', visibility: 'public' }))).tree as Json;
const mint = async (who: Who, on: 'tree' | 'vision', id: string, block: Json) =>
  await done(post(who, '/v1/blocks/command', { action: 'mint', on, id, block })) as { pulseId: string; hash: string; blockHeight: number };
// A relation, written as the shell's graph port writes it (services/independent/store): the
// consent-bearing ones go to their own door, the rest to the link command (domain/seedLinkRoute).
const link = (who: Who, from: string, rel: string, to: string, toIsCommunity = false) => {
  const route = linkRouteOf({ action: 'link', from, rel, to, me: who, toIsCommunity });
  return post(who, route.door === 'community' ? '/v1/communities/command' : route.door === 'tree' ? '/v1/trees/command' : '/v1/links/command', route.command);
};
const linked = async (from: string, rel: string, to: string, who: Who | null = null) =>
  ((await done(get(who, `/v1/links?from=${encodeURIComponent(from)}&rel=${rel}`))).links as Json[]).some(l => l.to === to);
const treeOf = async (who: Who | null, id: string) => (await done(get(who, `/v1/trees?id=${id}`))).tree as Json;
const pulseOf = async (who: Who | null, id: string) => (await done(get(who, `/v1/pulses?id=${id}`))).pulse as Json;
const communityOf = async (who: Who | null, id: string) => (await done(get(who, `/v1/communities?id=${id}`))).community as Json;
const doc = (who: Who, command: Json) => post(who, '/v1/docs/command', command);

beforeAll(async () => {
  cluster = startCluster(55465);
  A = await open();
}, 120_000);

afterAll(async () => {
  for (const shore of shores.splice(0)) {
    shore.server.closeAllConnections();
    await new Promise<void>(closed => shore.server.close(() => closed()));
    await shore.owner.end().catch(() => {});
    await shore.node.db.close().catch(() => {});
  }
  cluster?.stop();
});

describe('the Grove on the independent node — the living path, walked in parallel', () => {
  it(step('arrive', 'three beings arrive: a profile each, and the node names them by their true names'), async () => {
    await refused(post(null, '/v1/me/profile', { displayName: 'Nobody' }), 401, 'authentication_required');
    await Promise.all(NAMES.map(async who => {
      const name = who[0].toUpperCase() + who.slice(1);
      const { profile } = await done(post(who, '/v1/me/profile', { displayName: name }));
      expect(profile).toMatchObject({ uid: who, displayName: name });
      lids[who] = profile.lid;
    }));
    // The node keeps no separate index to await: the records ARE the index, so a true name
    // answers at once — for anyone, signed in or not.
    for (const who of NAMES) {
      expect(lids[who]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
      expect((await done(get(null, `/v1/beings?lid=${lids[who]}`))).being).toMatchObject({ kind: 'person', id: who, lid: lids[who] });
    }
    // The node's one staff grant — written by the installation's own hand, as on a real node.
    await A.owner.query("INSERT INTO admins VALUES ('ana','{}')");
  });

  it(step('plant', 'three trees are planted in parallel and answer to their true names'), async () => {
    const [a, b, c] = await Promise.all([plant('ana', "Ana's Olive"), plant('bakr', "Bakr's Sycamore"), plant('chen', "Chen's Willow")]);
    ids.treeAna = a.id; ids.treeBakr = b.id; ids.treeChen = c.id;
    // The server writes the root: the hand names the tree, never its chain or its place.
    expect(a).toMatchObject({ anchorUid: 'ana', domain: DOMAIN, blockHeight: 0, validated: false, validatorId: null, status: 'HEALTHY' });
    expect(a.latestHash).toBe(a.genesisHash);
    expect((await done(get(null, `/v1/beings?lid=${a.lid}`))).being).toMatchObject({ kind: 'tree', id: a.id });
  });

  it(step('trust', 'the web of trust: staff validates, then a peer signs with their validated tree'), async () => {
    const validate = (who: Who, tree: string, validatorId: string) =>
      doc(who, { action: 'update', collection: 'lifetrees', id: tree, patch: { validated: true, validatorId, updatedAt: NOW } });
    // Before Bakr's own tree is validated, his word validates no one.
    await refused(validate('bakr', ids.treeChen, ids.treeBakr), 403, 'forbidden');
    await done(validate('ana', ids.treeBakr, 'ana'));
    await done(validate('bakr', ids.treeChen, ids.treeBakr));
    expect((await treeOf('chen', ids.treeChen)).validated).toBe(true);
  });

  it(step('guardian', 'guardianship precedes the watering (tenure is law)'), async () => {
    // No hand stands another being at a tree.
    await refused(link('ana', 'bakr', 'guardian', ids.treeAna), 403, 'forbidden');
    expect(await done(link('bakr', 'bakr', 'guardian', ids.treeAna))).toMatchObject({ linked: true });
    expect(await linked('bakr', 'guardian', ids.treeAna)).toBe(true);
  });

  it(step('water', 'Ana waters; Bakr witnesses through the light organ; real light is minted'), async () => {
    // The chain is the server's: Ana's own hand is refused a leaf on her tree…
    await refused(doc('ana', { action: 'create', collection: 'pulses', data: {
      authorId: 'ana', type: 'tree_growth', care: 'watering', lifetreeId: ids.treeAna, title: 'Watering',
      hash: 'forged', previousHash: '0', visibility: 'public', createdAt: NOW,
    } }), 403, 'forbidden');
    // …nor may the hand write the witness's word into its own watering.
    await refused(post('ana', '/v1/blocks/command', { action: 'mint', on: 'tree', id: ids.treeAna, block: { type: 'tree_growth', care: 'watering', title: 'Watering', wateringConfirmedBy: 'guardian' } }), 409, 'block_witness_forged');
    // …and asks the node, which composes the watering's schedule reset with the block.
    const watered = await mint('ana', 'tree', ids.treeAna, {
      type: 'tree_growth', care: 'watering', title: 'Watering',
      body: 'Watered — awaiting guardian confirmation.',
      wateringConfirmedBy: 'pending', wateringConfirmation: { note: 'grove', confidence: 0 },
    });
    ids.wateringPulse = watered.pulseId;
    const wateredTree = await treeOf('ana', ids.treeAna);
    expect(wateredTree.blockHeight).toBe(1);
    expect(wateredTree.watering?.lastWateredBy).toBe('ana');
    expect(wateredTree.lastCaredAt).toBeTruthy();

    // The carer cannot witness her own care; the guardian who stood there first can, once.
    await refused(post('ana', '/v1/light/command', { action: 'witness', pulseId: ids.wateringPulse }), 409, 'witness_refused');
    expect(await done(post('bakr', '/v1/light/command', { action: 'witness', pulseId: ids.wateringPulse }))).toMatchObject({ kindled: true });
    expect(await done(post('bakr', '/v1/light/command', { action: 'witness', pulseId: ids.wateringPulse }))).toMatchObject({ kindled: false, already: true });
    expect((await pulseOf('ana', ids.wateringPulse)).wateringConfirmedBy).toBe('guardian');

    // The sun ring: a carer ray for Ana and a witness ray for Bakr — minted by the node alone.
    const rays = (await A.owner.query("SELECT id, doc->>'holderUid' AS holder FROM rays ORDER BY 2")).rows;
    expect(rays.map((r: Json) => r.holder)).toEqual(['ana', 'bakr']);
    for (const r of rays) expect(String(r.id).startsWith(`${ids.treeAna}__`)).toBe(true);
    // A ray is its holder's to see, and no hand's to write.
    expect(((await done(get('bakr', '/v1/docs/rays?f.holderUid=bakr'))).items as Json[]).length).toBe(1);
    await refused(doc('chen', { action: 'create', collection: 'rays', data: { holderUid: 'chen', units: 108 } }), 403, 'forbidden');
  });

  it(step('reach', 'a reach crosses, a reply answers, a retraction marks without erasing'), async () => {
    ids.reachThreadId = buildThreadId('ana', ids.treeBakr);
    const reach = async (from: Who, to: Who, content: string, over: Json = {}) => {
      const mintedAt = Date.now();
      return doc(from, { action: 'create', collection: 'pulses', data: {
        lid: uuidv7(mintedAt), type: 'reach', title: 'Reach', content,
        authorId: from, recipientUid: to, participantUids: ['ana', 'bakr'],
        threadId: ids.reachThreadId, domain: DOMAIN, visibility: 'private',
        mintedAt, previousHash: 'PERSON_REACH', hash: await createBlock('PERSON_REACH', { c: content }, mintedAt),
        createdAt: NOW, loveCount: 0, commentCount: 0, seenBy: [], ...over,
      } });
    };
    // A word addressed to a being is never public, and never said in another's name.
    await refused(reach('ana', 'bakr', 'Aloud.', { visibility: 'public' }), 403, 'forbidden');
    await refused(reach('chen', 'bakr', 'As Ana.', { authorId: 'ana' }), 403, 'forbidden');
    ids.reachMsg = (await done(reach('ana', 'bakr', 'Salaam, Sycamore.', { reachTreeId: ids.treeBakr }))).id;
    await done(reach('bakr', 'ana', 'And with you, Olive.'));

    // The author's way out is the MARK, never the erasure — and only the author's.
    const retract = (who: Who) => doc(who, { action: 'update', collection: 'pulses', id: ids.reachMsg, patch: { retractedAt: NOW, updatedAt: NOW } });
    await refused(retract('bakr'), 403, 'forbidden');
    await done(retract('ana'));
    const thread = (await done(get('ana', '/v1/pulses?participant=ana&type=reach'))).pulses as Json[];
    expect(thread.length).toBe(2);
    expect(thread.find(p => p.id === ids.reachMsg)!.retractedAt).toBeTruthy();
    // The thread is its two beings' alone.
    expect(((await done(get('chen', '/v1/pulses?participant=chen&type=reach'))).pulses as Json[]).length).toBe(0);
    expect((await get('chen', `/v1/pulses?id=${ids.reachMsg}`)).status).toBe(404);
  });

  it(step('vision', 'a vision is born with its own chain; a contribution grows it; a being joins it'), async () => {
    const { vision } = await done(post('ana', '/v1/visions/command', {
      action: 'create', title: 'One forest, many nodes', body: 'That the pattern spreads at the speed of care.', visibility: 'public',
    }));
    ids.vision = vision.id;
    expect(vision).toMatchObject({ authorId: 'ana', blockHeight: 0, domain: DOMAIN });
    expect(vision.latestHash).toBe(vision.genesisHash);

    await done(link('chen', 'chen', 'joined', ids.vision));
    expect(await linked('chen', 'joined', ids.vision)).toBe(true);

    // The contribution is the node's to seal; Chen, who joined but does not author, is refused;
    // Ana's hand grows it.
    await refused(post('chen', '/v1/blocks/command', { action: 'mint', on: 'vision', id: ids.vision, block: { type: 'vision_growth', title: 'Not mine' } }), 403, 'block_not_carer');
    const grown = await mint('ana', 'vision', ids.vision, { type: 'vision_growth', title: 'First contribution', body: 'A second node is a promise kept.' });
    const after = (await done(get('ana', `/v1/visions?id=${ids.vision}`))).vision as Json;
    expect(after.blockHeight).toBe(1);
    expect(after.latestHash).toBe(grown.hash);
    const contribution = await pulseOf('ana', grown.pulseId);
    expect(contribution.visionTitle).toBe('One forest, many nodes');
    expect(contribution.authorId).toBe('ana');
  });

  type Block = { id: string; hash: string; previousHash: string; mintedAt: number; [k: string]: unknown };
  const chainOf = async (who: Who, tree: string, from: Shore = A) =>
    ((await done(getFrom(from)(who, `/v1/pulses?tree=${tree}`))).pulses as Block[]).sort((x, y) => x.mintedAt - y.mintedAt);

  it(step('chain', 'the chain verifies end to end under the canonical seal; the newest link may be unsaid, then the chain holds again'), async () => {
    // Two more leaves on Ana's tree, then the whole chain walked by the SAME law that walks the
    // origin's: every node-born block recomputes from its stored bytes, and linkage and height
    // hold from the genesis.
    const a = await mint('ana', 'tree', ids.treeAna, { type: 'tree_growth', title: 'Leaf two', body: 'grew' });
    await mint('ana', 'tree', ids.treeAna, { type: 'standard', title: 'A minted word', body: 'said' });
    const tree = await treeOf('ana', ids.treeAna);
    expect(tree.blockHeight).toBe(3);
    const blocks = await chainOf('ana', ids.treeAna);
    expect(blocks.length).toBe(3);
    for (const b of blocks) expect(await verifyBlockSeal(b)).toBe(true);
    const walk = await verifyChain(blocks, { genesisHash: tree.genesisHash, recomputeHash: canonicalRecompute });
    expect(walk.ok, JSON.stringify(walk.issues)).toBe(true);
    expect(walk.headHash).toBe(tree.latestHash);
    // A block whose words were changed after the seal no longer answers to its hash.
    expect(await verifyBlockSeal({ ...blocks[1], title: 'Rewritten' })).toBe(false);

    // The accidental newest link, taken back by its author — on the node; a stranger is refused.
    const head = blocks[blocks.length - 1];
    const unmint = (who: Who, pulseId: string) => post(who, '/v1/blocks/command', { action: 'unmint', pulseId });
    await refused(unmint('bakr', head.id), 403, 'unmint_not_author');
    await refused(unmint('ana', a.pulseId), 409, 'unmint_not_last');
    expect(await done(unmint('ana', head.id))).toEqual({ latestHash: a.hash, blockHeight: 2, lifted: [] });
    expect((await A.owner.query('SELECT count(*)::int AS n FROM pulses WHERE id=$1', [head.id])).rows[0].n).toBe(0); // gone — by the owner's sight
    expect((await treeOf('ana', ids.treeAna)).latestHash).toBe(a.hash);
    const walkAfter = await verifyChain(blocks.slice(0, 2), { genesisHash: tree.genesisHash, recomputeHash: canonicalRecompute });
    expect(walkAfter.ok).toBe(true);
  });

  it(step('signed', 'a being with a published key signs every block; the node verifies with the published key and seals the signature in'), async () => {
    // Bakr publishes a signing key by his own hand — the anchor the shell's custody writes.
    const kp = await keypairFromSeed(generateSeed());
    const fingerprint = await sha256(kp.publicKeyB64);
    const { identity } = await done(post('bakr', '/v1/signing/command', { action: 'anchor', publicKeyB64: kp.publicKeyB64 }));
    expect(identity).toMatchObject({ uid: 'bakr', lid: lids.bakr, publicKeyB64: kp.publicKeyB64, fingerprint, state: 'active' });
    const epochId = identity.epochId as string;
    // The published key is read by anyone; Ana, who anchored none, has none.
    expect((await done(get(null, '/v1/signing-identity?id=bakr'))).identity).toMatchObject({ fingerprint, state: 'active' });
    expect(((await done(get(null, '/v1/signing-identity?id=ana'))).identity ?? null)).toBeNull();

    const block = { type: 'tree_growth', title: 'Signed leaf', body: 'my own hand', visibility: 'public' };
    // The client's half of the law (services/independent/blockMint): the same judgment over the
    // bearer it read, signed over the head.
    const signFor = async (previousHash?: string) => {
      const bearerTree = await treeOf('bakr', ids.treeBakr);
      const judged = judgeBlockBirth({ on: 'tree', minterUid: 'bakr', isStaff: false, bearer: { ...bearerTree, exists: true, carer: true }, block });
      if (judged.outcome !== 'mint') throw new Error('judge');
      const head = previousHash ?? judged.previousHash;
      const sig = await signPreimage(kp.privateKey, blockSignaturePreimage(blockSignaturePayload({ on: 'tree', bearerId: ids.treeBakr, previousHash: head, content: judged.content, signerUid: 'bakr', keyFingerprint: fingerprint, epochId })));
      return { sig, keyFingerprint: fingerprint, epochId, previousHash: head };
    };
    const call = (signature?: Json) => post('bakr', '/v1/blocks/command', { action: 'mint', on: 'tree', id: ids.treeBakr, block, ...(signature ? { signature } : {}) });

    // Unsigned, stale-headed and forged births are refused; the true signature is accepted.
    await refused(call(), 403, 'block_unsigned');
    await refused(call(await signFor('not-the-head')), 409, 'block_head_moved');
    const good = await signFor();
    await refused(call({ ...good, sig: good.sig.replace(/^./, c => (c === 'A' ? 'B' : 'A')) }), 403, 'block_signature_bad');
    const born = await done(call(good));

    // The stored block carries the signature, the signature verifies from the block alone with
    // the PUBLISHED key, and the seal binds it.
    const stored = await pulseOf('bakr', born.pulseId);
    const a = stored.authorSignature as { sig: string; pubkey: string; keyFingerprint: string; epochId: string; version: number };
    expect(a.version).toBe(1);
    expect(a.pubkey).toBe(kp.publicKeyB64);
    expect(a.keyFingerprint).toBe(fingerprint);
    expect(await verifyPreimage(a.pubkey, a.sig, blockSignaturePreimage(blockSignaturePayloadOf(stored)!))).toBe(true);
    expect(await verifyBlockSeal({ ...stored, hash: born.hash } as { hash: string; previousHash: string })).toBe(true);
    // Ana, keyless, still mints unsigned — plainly: no authorSignature on her block.
    const anaBorn = (await mint('ana', 'tree', ids.treeAna, { type: 'tree_growth', title: 'Unsigned leaf' })).pulseId;
    expect((await pulseOf('ana', anaBorn)).authorSignature).toBeUndefined();
  });

  const community = (who: Who, command: Json) => post(who, '/v1/communities/command', command);

  it(step('community', 'a community forms; the door is knocked, opened, and stepped through'), async () => {
    // Founded through the document door, in the shape the shell's createCommunity writes.
    const found = (who: Who, over: Json = {}) => doc(who, { action: 'create', collection: 'communities', data: {
      lid: uuidv7(), anchorUid: who, name: 'Grove Circle', domain: 'grove.demo', door: 'invite',
      vision: '', imageUrls: [], bornOn: DOMAIN, createdAt: NOW, updatedAt: NOW, ...over,
    } });
    // No hand founds a community in another's name.
    await refused(found('bakr', { anchorUid: 'ana' }), 403, 'forbidden');
    ids.community = (await done(found('ana'))).id;
    expect(await communityOf(null, ids.community)).toMatchObject({ anchorUid: 'ana', name: 'Grove Circle', door: 'invite', bornOn: DOMAIN });

    // The door reads `invite`: no one steps in by their own hand, and no one is let in unasked.
    await refused(link('bakr', 'bakr', 'member', ids.community), 403, 'door_refused');
    await refused(link('ana', 'chen', 'member', ids.community), 409, 'request_missing');
    // Chen knocks; a stranger cannot open; the keeper opens; the knock dissolves.
    await done(link('chen', 'chen', 'join_request', ids.community));
    expect(await linked('chen', 'join_request', ids.community)).toBe(true);
    await refused(link('bakr', 'chen', 'member', ids.community), 403, 'forbidden');
    await done(link('ana', 'chen', 'member', ids.community));
    expect(await linked('chen', 'member', ids.community)).toBe(true);
    expect(await linked('chen', 'join_request', ids.community)).toBe(false);

    // The door opens — the keeper's edit, and no one else's; Bakr steps in by his own hand.
    const openDoor = (who: Who) => doc(who, { action: 'update', collection: 'communities', id: ids.community, patch: { door: 'open', updatedAt: NOW } });
    await refused(openDoor('bakr'), 403, 'forbidden');
    await done(openDoor('ana'));
    await done(link('bakr', 'bakr', 'member', ids.community));
    expect(await linked('bakr', 'member', ids.community)).toBe(true);
  });

  it(step('treeCircle', 'the tree circle grows through the invitation the keeper mints and the invited being accepts'), async () => {
    const invite = (who: Who, command: Json) => post(who, '/v1/tree-invites/command', command);
    // Only a hand that keeps the tree invites to it; only the invited being accepts.
    await refused(invite('bakr', { action: 'mint', treeId: ids.treeAna, member: 'chen', open: false, role: 'keeper' }), 403, 'forbidden');
    ids.treeInvite = (await done(invite('ana', { action: 'mint', treeId: ids.treeAna, member: 'chen', open: false, role: 'keeper' }))).invite.id;
    await refused(invite('bakr', { action: 'accept', id: ids.treeInvite }), 403, 'forbidden');
    expect((await done(invite('chen', { action: 'accept', id: ids.treeInvite }))).invite).toMatchObject({ status: 'accepted' });
    await refused(invite('chen', { action: 'accept', id: ids.treeInvite }), 409, 'invite_closed');

    expect(await linked('chen', 'keeper', ids.treeAna)).toBe(true);
    expect((await treeOf('ana', ids.treeAna)).communityId).toBeTruthy(); // the circle community, node-born
  });

  it(step('keeperCircle', 'keeping becomes a circle: offer, knock, both node-minted; the anchor resigns'), async () => {
    // Offer to Chen; Chen consents (the rooted-tree proof runs on the node); no one consents for him.
    ids.keeperInvite = (await done(community('ana', { action: 'offer_keeper', id: ids.community, member: 'chen' }))).invite.id;
    await refused(community('bakr', { action: 'accept_keeper_offer', id: ids.community, inviteId: ids.keeperInvite }), 403, 'forbidden');
    await done(community('chen', { action: 'accept_keeper_offer', id: ids.community, inviteId: ids.keeperInvite }));
    expect(await linked('chen', 'keeper', ids.community)).toBe(true);

    // Bakr knocks; a sitting keeper answers.
    await done(link('bakr', 'bakr', 'keeper_request', ids.community, true));
    expect(await done(community('chen', { action: 'accept_keeper_request', id: ids.community, member: 'bakr' }))).toMatchObject({ member: 'bakr', keeper: true });

    // The anchor resigns; the longest-standing keeper inherits; never keeperless.
    expect(await done(community('ana', { action: 'resign_keeper', id: ids.community }))).toMatchObject({ resigned: 'ana', successor: 'chen' });
    expect((await communityOf('chen', ids.community)).anchorUid).toBe('chen');
    expect(await linked('bakr', 'keeper', ids.community)).toBe(true);
  });

  it(step('lightHouse', 'a light house is consecrated, rooted in a mother tree; a bed hosts a real stay'), async () => {
    ids.lightHouse = (await done(doc('ana', { action: 'create', collection: 'light_houses', data: {
      lid: uuidv7(), anchorUid: 'ana', name: 'The First Hearth', visibility: 'public', createdAt: NOW,
    } }))).id;
    // Only the house's own anchor roots it.
    await refused(link('bakr', ids.lightHouse, 'rooted', ids.treeBakr), 403, 'forbidden');
    await done(link('ana', ids.lightHouse, 'rooted', ids.treeAna));
    expect(await linked(ids.lightHouse, 'rooted', ids.treeAna)).toBe(true);

    // A housed bed — born domainless (the structural forest-exclusion invariant), and refused a domain.
    const bedGenesis = await createBlock('0', { msg: 'Birth' }, Date.now());
    const bed = (over: Json = {}) => doc('ana', { action: 'create', collection: 'lifetrees', data: {
      lid: uuidv7(), anchorUid: 'ana', name: 'Cedar Bed', domain: '', lightHouseId: ids.lightHouse,
      treeType: 'BED', visibility: 'node', createdAt: NOW,
      genesisHash: bedGenesis, latestHash: bedGenesis, blockHeight: 0,
      validated: false, validatorId: null, status: 'HEALTHY', ...over,
    } });
    await refused(bed({ domain: DOMAIN }), 403, 'forbidden');
    ids.bed = (await done(bed())).id;

    const stay = (who: Who, over: Json = {}) => doc(who, { action: 'create', collection: 'stays', data: {
      bedId: ids.bed, uid: who, hostUid: 'ana', lightHouseId: ids.lightHouse,
      fromDate: '2026-09-01', toDate: '2026-09-03', status: 'requested', createdAt: NOW, ...over,
    } });
    // A stay names the bed's true host, and is asked for, never self-accepted.
    await refused(stay('chen', { hostUid: 'bakr' }), 403, 'forbidden');
    await refused(stay('chen', { status: 'accepted' }), 403, 'forbidden');
    ids.stay = (await done(stay('chen'))).id;
    const accept = (who: Who) => doc(who, { action: 'update', collection: 'stays', id: ids.stay, patch: { status: 'accepted', updatedAt: NOW } });
    await refused(accept('chen'), 403, 'forbidden');
    await done(accept('ana'));

    // The node publishes identity-free occupancy in the same act (no trigger to await).
    const occupancy = (await done(get('bakr', `/v1/docs/lifetree_occupancy?parent=${ids.bed}`))).items as Json[];
    expect(occupancy.map(({ fromDate, toDate }) => ({ fromDate, toDate }))).toEqual([{ fromDate: '2026-09-01', toDate: '2026-09-03' }]);
    expect(JSON.stringify(occupancy)).not.toContain('chen');
  });

  const events = (who: Who, command: Json) => post(who, '/v1/events/command', command);

  it(step('event', 'an event stands on its own root'), async () => {
    // Born through the document door, in the shape the shell's createEvent writes.
    const gathering = async (who: Who, over: Json = {}) => {
      const payload = { title: 'Grove Gathering', body: 'Under the first hearth.', eventDate: '2026-09-20T12:00', eventLocation: 'The Grove', authorId: who, type: 'event', domain: DOMAIN, visibility: 'public', ...over };
      return doc(who, { action: 'create', collection: 'pulses', data: { ...payload, lid: uuidv7(), loveCount: 0, commentCount: 0, previousHash: 'EVENT', hash: await createBlock('EVENT', payload, Date.now()), createdAt: NOW } });
    };
    // No hand hosts a gathering in another's name.
    await refused(gathering('chen', { authorId: 'bakr' }), 403, 'forbidden');
    const born = await done(gathering('bakr'));
    ids.event = born.id;
    expect(born.doc).toMatchObject({ type: 'event', authorId: 'bakr', previousHash: 'EVENT', domain: DOMAIN });
    // Anyone reads a public gathering.
    expect((await pulseOf(null, ids.event)).title).toBe('Grove Gathering');
  });

  it(step('eventCircle', "a circle forms from the people who went to the gathering — by the host's hand, once"), async () => {
    // No circle from what is no event, and none from an empty gathering — even by the host.
    await refused(events('bakr', { action: 'form_circle', id: 'no-such-event' }), 404, 'event_circle_not_event');
    await refused(events('bakr', { action: 'form_circle', id: ids.event }), 409, 'event_circle_no_participants');
    // A tree no longer stands at a gathering (ring 2026-12-14), not even by its keeper's hand.
    await refused(link('chen', ids.treeChen, 'participant', ids.event), 403, 'forbidden');
    // Chen goes to Bakr's event (the attends link) — by Chen's own hand alone.
    await refused(link('bakr', 'chen', 'attends', ids.event), 403, 'forbidden');
    await done(link('chen', 'chen', 'attends', ids.event));
    // Chen went but does not host: refused. Bakr hosts: the circle forms.
    await refused(events('chen', { action: 'form_circle', id: ids.event }), 403, 'event_circle_not_hand');
    const formed = await done(events('bakr', { action: 'form_circle', id: ids.event, name: 'The Grove Keepers' }));
    expect(formed).toMatchObject({ name: 'The Grove Keepers', members: 2 });
    ids.circle = formed.communityId;
    const circle = (await A.owner.query('SELECT doc FROM communities WHERE id=$1', [ids.circle])).rows[0].doc as Json;
    expect(circle).toMatchObject({ formation: 'event', rootEventId: ids.event, anchorUid: 'bakr', domain: '', bornOn: DOMAIN });
    // Members are links, node-minted; no tree stands in the circle; the event remembers it.
    const edges = (await A.owner.query('SELECT from_id, rel FROM links WHERE to_id=$1 ORDER BY 1, 2', [ids.circle])).rows;
    expect(edges).toEqual(expect.arrayContaining([{ from_id: 'bakr', rel: 'member' }, { from_id: 'chen', rel: 'member' }]));
    expect(edges.filter((e: { rel: string }) => e.rel === 'participant')).toEqual([]);
    expect((await pulseOf('bakr', ids.event)).circleCommunityId).toBe(ids.circle);
    // Asked again with no newcomer, the circle simply stands (gathered 0); and no client hand
    // writes the event's memory of it.
    expect(await done(events('bakr', { action: 'form_circle', id: ids.event }))).toMatchObject({ communityId: ids.circle, members: 0, gathered: true });
    await refused(doc('bakr', { action: 'update', collection: 'pulses', id: ids.event, patch: { circleCommunityId: 'forged' } }), 403, 'forbidden');
  });

  it(step('heldAgain', "the gathering is held again: a copy descends from the first, and its newcomers gather into the root's circle"), async () => {
    // No client hand claims a lineage (the link door does not know the relation); the node's duplicate makes one.
    await refused(link('bakr', 'someCopy', 'descends_from', ids.event), 400, 'invalid_command');
    await refused(events('chen', { action: 'duplicate', id: ids.event }), 403, 'event_duplicate_not_hand');
    await refused(events('bakr', { action: 'duplicate', id: 'no-such-event' }), 404, 'event_circle_not_event');
    const copy = (await done(events('bakr', { action: 'duplicate', id: ids.event }))).event as Json;
    expect(copy.title).toBe('Grove Gathering');
    // A copy is born without a day (domain/eventLineage): the first gathering's date stays its own.
    expect(copy.eventLocation).toBe('The Grove');
    expect(copy).not.toHaveProperty('eventDate');
    expect(copy.authorId).toBe('bakr');
    expect(copy).toMatchObject({ descendsFromId: ids.event, lineageRootId: ids.event, generation: 1 });
    expect(copy.circleCommunityId).toBeUndefined();
    expect(await linked(copy.id, 'descends_from', ids.event)).toBe(true);
    // A second hand from the copy: generation two, the same root.
    const grandchild = (await done(events('bakr', { action: 'duplicate', id: copy.id }))).event as Json;
    expect(grandchild).toMatchObject({ descendsFromId: copy.id, lineageRootId: ids.event, generation: 2 });

    // Ana goes to the copy; Bakr's ask from the copy GATHERS her into the root's circle.
    await done(link('ana', 'ana', 'attends', copy.id));
    expect(await done(events('bakr', { action: 'form_circle', id: copy.id }))).toMatchObject({ communityId: ids.circle, members: 1, gathered: true });
    const edges = (await A.owner.query('SELECT from_id, rel FROM links WHERE to_id=$1', [ids.circle])).rows;
    expect(edges).toEqual(expect.arrayContaining([{ from_id: 'ana', rel: 'member' }]));
    expect(edges.filter((e: { rel: string }) => e.rel === 'participant')).toEqual([]);
    expect((await pulseOf('bakr', copy.id)).circleCommunityId).toBe(ids.circle);
    // One circle for the whole lineage: the community count did not grow.
    expect((await A.owner.query("SELECT count(*)::int AS n FROM communities WHERE doc->>'rootEventId'=$1", [ids.event])).rows[0].n).toBe(1);
  });

  const love = (who: Who, tree: string) => doc(who, { action: 'love', kind: 'lifetrees', id: tree });
  const lovesOf = async (tree: string) => (await treeOf('ana', tree)).loveCount ?? 0;

  it(step('love', 'a single love lands: the slot and the tally move as one'), async () => {
    expect(await done(love('ana', ids.treeBakr))).toMatchObject({ loved: true, loveCount: 1 });
    expect(await lovesOf(ids.treeBakr)).toBe(1);
    expect((await A.owner.query("SELECT count(*)::int AS n FROM loves WHERE parent_kind='lifetrees' AND parent_id=$1", [ids.treeBakr])).rows[0].n).toBe(1);
    await refused(love('ana', 'no-such-tree'), 404, 'err_love_target');
  });

  it(step('parallelLoves', 'parallel loves hold their arithmetic — on distinct beings, and on ONE being at once'), async () => {
    await Promise.all([done(love('chen', ids.treeBakr)), done(love('bakr', ids.treeChen))]);
    expect(await lovesOf(ids.treeBakr)).toBe(2);
    expect(await lovesOf(ids.treeChen)).toBe(1);
    // The race the origin's emulator cannot hold (it surfaces a same-document conflict as a
    // bare denial): three hands love ONE tree in the same breath, and the tally is exact.
    await Promise.all(NAMES.map(who => done(love(who, ids.treeAna))));
    expect(await lovesOf(ids.treeAna)).toBe(3);
    expect((await A.owner.query("SELECT count(*)::int AS n FROM loves WHERE parent_kind='lifetrees' AND parent_id=$1", [ids.treeAna])).rows[0].n).toBe(3);
  });

  it(step('forest', 'the assembled surfaces tell the truth: the forest holds trees, never beds'), async () => {
    const names = ((await done(get('ana', `/v1/trees?domain=${DOMAIN}`))).trees as Json[]).map(t => t.name).sort();
    expect(names).toContain("Ana's Olive");
    expect(names).toContain("Chen's Willow");
    expect(names).not.toContain('Cedar Bed'); // domainless by construction — structurally invisible
  });

  it(step('treeKeepers', "a tree's keepers are equal, and it is never keeperless: the anchor hands the anchor on"), async () => {
    // Chen keeps Ana's tree (the accepted invitation above). A stranger cannot step down from
    // what they do not keep; Ana, the anchor, steps down and Chen — the longest-standing keeper
    // — becomes the anchor, his link folded into it; Chen, now alone, may not leave.
    const resign = (who: Who) => post(who, '/v1/trees/command', { action: 'resign_keeper', id: ids.treeAna });
    await refused(resign('bakr'), 403, 'forbidden');
    expect(await done(resign('ana'))).toMatchObject({ resigned: 'ana', successor: 'chen' });
    expect((await treeOf('chen', ids.treeAna)).anchorUid).toBe('chen');
    expect(await linked('chen', 'keeper', ids.treeAna)).toBe(false);
    await refused(resign('chen'), 409, 'tree_last_keeper');
  });

  it(step('dissolve', 'a tree dissolves into another by every yes and the window, and into the wind; a bare tree is deleted, a storied one is not'), async () => {
    const act = (who: Who | null, action: string, treeId: string, more: Json = {}) => post(who, '/v1/dissolution/command', { action, treeId, ...more });
    const row = async (table: string, id: string) => (await A.owner.query(`SELECT doc FROM ${table} WHERE id=$1`, [id])).rows[0]?.doc as Json | undefined;
    const blocksOn = async (id: string) => (await A.owner.query(`SELECT doc FROM pulses WHERE doc->>'lifetreeId'=$1 AND doc ? 'hash' ORDER BY (doc->>'mintedAt')::numeric, (doc ? 'dissolveRole')`, [id])).rows.map((r: Json) => r.doc as Json);
    const linkOf = async (from: string, rel: string, to: string) => (await A.owner.query('SELECT doc FROM links WHERE from_id=$1 AND rel=$2 AND to_id=$3', [from, rel, to])).rows[0]?.doc as Json | undefined;
    // Every yes on the intent moved back past the window — the installation's own hand; no command can.
    const age = (id: string) => A.owner.query(`UPDATE lifetrees SET doc=jsonb_set(jsonb_set(doc,'{dissolving,consents}',
        (SELECT jsonb_object_agg(key,(value#>>'{}')::numeric-$2::numeric) FROM jsonb_each(doc->'dissolving'->'consents'))),'{dissolving,acceptedAtMs}',
        CASE WHEN jsonb_typeof(doc->'dissolving'->'acceptedAtMs')='number' THEN to_jsonb((doc->'dissolving'->>'acceptedAtMs')::numeric-$2::numeric) ELSE 'null'::jsonb END) WHERE id=$1`,
      [id, DISSOLVE_WINDOW_MS + 60_000]);
    // Bakr signs his own blocks since the `signed` step, so the trees here are Chen's (dissolving) and
    // Ana's (receiving, and the wind's); Ana is also the node's staff hand, Bakr the stranger.
    const [leaf, root, bare, mandala] = (await Promise.all([plant('chen', 'Leaf'), plant('ana', 'Root'), plant('chen', 'An act'), plant('ana', 'Mandala')])).map(tree => tree.id as string);

    // DELETE IS FOR A TREE THAT WAS ONLY AN ACT: the document door deletes no tree; the node asks the law.
    await refused(doc('chen', { action: 'delete', collection: 'lifetrees', id: bare }), 403, 'forbidden');
    await refused(act('bakr', 'delete', bare), 403, 'tree_delete_not_yours');
    // A stranger's knock is not a tree's story: it does not hold a bare tree, and it goes with it.
    await done(act('ana', 'open', mandala, { into: bare, reason: 'given' }));
    expect(await linkOf(mandala, DISSOLVE_REQUEST, bare)).toBeDefined();
    expect(await done(act('chen', 'delete', bare))).toEqual({ deleted: true });
    expect(await linkOf(mandala, DISSOLVE_REQUEST, bare)).toBeUndefined();
    // The intent that named it is answered as gone, and is its keeper's to withdraw.
    await refused(act('ana', 'seal', mandala), 404, 'dissolve_into_gone');
    expect(await done(act('ana', 'withdraw', mandala))).toEqual({ withdrawn: true });
    expect(await row('lifetrees', bare)).toBeUndefined();
    await mint('chen', 'tree', leaf, { type: 'standard', title: 'A season', body: 'lived' });
    await refused(act('chen', 'delete', leaf), 409, 'tree_delete_has_story');

    // THE OPENING: only a keeper; the intent and the knock are the node's (no other door writes either).
    await refused(doc('chen', { action: 'update', collection: 'lifetrees', id: leaf, patch: { dissolvedAt: '2026-12-11T00:00:00.000000Z' } }), 403, 'forbidden');
    await refused(doc('chen', { action: 'update', collection: 'lifetrees', id: leaf, patch: { dissolving: { into: null, reason: 'died' } } }), 403, 'forbidden');
    await refused(act('ana', 'open', leaf, { into: root, reason: 'given' }), 403, 'dissolve_keeper_only');
    await refused(act('chen', 'open', leaf, { into: root, reason: 'whim' }), 400, 'dissolve_reason');
    await refused(act('chen', 'open', leaf, { into: 'nowhere', reason: 'given' }), 404, 'dissolve_into_gone');
    const opened = await done(act('chen', 'open', leaf, { into: root, reason: 'given' }));
    expect(opened.readyAtMs).toBeNull();
    expect(opened.dissolving).toMatchObject({ into: root, reason: 'given', openedBy: 'chen', consents: { chen: opened.dissolving.openedAtMs }, acceptedBy: null });
    expect((await row('lifetrees', leaf))?.dissolving).toEqual(opened.dissolving);
    expect(await linkOf(leaf, DISSOLVE_REQUEST, root)).toEqual({ requestedBy: 'chen', reason: 'given' });
    await refused(act('chen', 'open', leaf, { reason: 'died' }), 409, 'dissolve_already_open');
    await refused(act('chen', 'consent', leaf), 409, 'dissolve_already_consented');

    // THE RECEIVER'S YES, then the window: seventy-two hours after the last yes.
    await refused(act('chen', 'seal', leaf), 409, 'dissolve_waiting_heir');
    await refused(act('chen', 'accept', leaf), 403, 'dissolve_accept_keeper_only');
    const yes = await done(act('ana', 'accept', leaf));
    expect(yes.readyAtMs).toBe(yes.dissolving.acceptedAtMs + DISSOLVE_WINDOW_MS);
    await refused(act('ana', 'accept', leaf), 409, 'dissolve_already_accepted');
    await refused(act('chen', 'seal', leaf), 409, 'dissolve_window_open');
    // WHAT A FACE READS OF IT (domain/views/dissolution), signed out, by the routes the shell uses: the
    // intent on the tree's record and the knock at the receiving tree — and the law's answer over them.
    const seen = await treeOf(null, leaf);
    expect(readDissolvingIntent(seen.dissolving)).toEqual(yes.dissolving);
    const endsAt = async (to: string, rel: string) => ((await done(get(null, `/v1/links?to=${to}&rel=${rel}`))).links as Json[]).map(l => l.from);
    expect(await endsAt(root, DISSOLVE_REQUEST)).toEqual([leaf]);
    const faceFor = (uid: string | null) => dissolutionFaceOf({ uid, nowMs: Date.now(), intent: readDissolvingIntent(seen.dissolving)!,
      tree: { id: leaf, treeType: seen.treeType, visibility: seen.visibility, dissolvedAtMs: dissolvedAtMsOf(seen.dissolvedAt) }, keeperUids: ['chen'],
      into: { id: root, treeType: 'LIFETREE', visibility: 'public', dissolvedAtMs: null }, intoKeeperUids: ['ana'] });
    expect(faceFor('chen')).toMatchObject({ heirSaidYes: true, waiting: [], readyAtMs: yes.readyAtMs, mayConsent: false, maySeal: false, sealWaitsFor: 'dissolve_window_open', mayWithdraw: true });
    expect(faceFor('ana')).toMatchObject({ mayAccept: false, mayWithdraw: true, maySeal: false });
    expect(faceFor('bakr')).toMatchObject({ mayConsent: false, mayAccept: false, mayWithdraw: false, maySeal: false });
    expect(faceFor(null)).toMatchObject({ mayConsent: false, mayAccept: false, mayWithdraw: false, maySeal: false });
    // Withdrawn by the receiving tree's keeper, it is gone whole; asked and answered again, it stands again.
    expect(await done(act('ana', 'withdraw', leaf))).toEqual({ withdrawn: true });
    expect((await row('lifetrees', leaf))?.dissolving).toBeUndefined();
    expect(await linkOf(leaf, DISSOLVE_REQUEST, root)).toBeUndefined();
    await done(act('chen', 'open', leaf, { into: root, reason: 'given' }));
    await done(act('ana', 'accept', leaf));
    await age(leaf);
    // A keeper who joins while it stands is asked too (the installation's hand seats Bakr), and the
    // window counts again from his yes.
    await A.owner.query("INSERT INTO links(from_id,rel,to_id,lid) VALUES ('bakr','keeper',$1,$2)", [leaf, uuidv7()]);
    await refused(act('chen', 'seal', leaf), 409, 'dissolve_waiting_keepers');
    const both = await done(act('bakr', 'consent', leaf));
    expect(Object.keys(both.dissolving.consents).sort()).toEqual(['bakr', 'chen']);
    expect((await row('lifetrees', leaf))?.dissolving).toEqual(both.dissolving);
    await refused(act('chen', 'seal', leaf), 409, 'dissolve_window_open');
    await age(leaf);

    // THE SEAL: a keeper of the dissolving tree — not the receiver's.
    await refused(act('ana', 'seal', leaf), 403, 'dissolve_keeper_only');
    const before = { leaf: (await row('lifetrees', leaf))!, root: (await row('lifetrees', root))! };
    const sealed = await done(act('chen', 'seal', leaf));
    expect(sealed).toMatchObject({ dissolved: true, into: root });
    const onLeaf = await blocksOn(leaf), onRoot = await blocksOn(root);
    const last = onLeaf[onLeaf.length - 1], carrier = onRoot[onRoot.length - 1];
    expect(last).toMatchObject({ id: sealed.dissolvedPulseId, type: 'standard', dissolveRole: 'dissolved', dissolveReason: 'given',
      dissolveTwinOf: root, dissolveTwinLid: before.root.lid, dissolveTwinHead: before.root.latestHash, authorId: 'chen', previousHash: before.leaf.latestHash, visibility: 'public' });
    expect(last.body).toBe('Leaf dissolved into Root, by the yes of all its keepers and of a keeper of Root; Chen sealed it. It was given. Its story stays here.');
    expect(carrier).toMatchObject({ id: sealed.carrierPulseId, type: 'standard', dissolveRole: 'carrier', dissolveReason: 'given',
      dissolveTwinOf: leaf, dissolveTwinLid: before.leaf.lid, dissolveTwinHead: last.hash, dissolveTwinGenesis: before.leaf.genesisHash, dissolveTwinHeight: 2,
      authorId: 'chen', previousHash: before.root.latestHash });
    for (const b of [last, carrier]) expect(await verifyBlockSeal(b as never)).toBe(true);
    // The dissolved chain still verifies from its genesis to its last block — the story is whole.
    const walk = await verifyChain(onLeaf as never, { genesisHash: before.leaf.genesisHash, recomputeHash: canonicalRecompute });
    expect(walk.ok, JSON.stringify(walk.issues)).toBe(true);
    const ended = (await row('lifetrees', leaf))!;
    expect(walk.headHash).toBe(ended.latestHash);
    expect(ended).toMatchObject({ latestHash: last.hash, blockHeight: 2, dissolvedAs: 'given', validated: false });
    expect(Number.isFinite(Date.parse(ended.dissolvedAt))).toBe(true);
    expect(ended.dissolving).toBeUndefined();
    expect(await row('lifetrees', root)).toMatchObject({ latestHash: carrier.hash, blockHeight: 1 });
    expect(await linkOf(leaf, DISSOLVE_REQUEST, root)).toBeUndefined();
    expect(await linkOf(leaf, DISSOLVED_INTO, root)).toEqual({ reason: 'given', sealedBy: 'chen', acceptedBy: 'ana',
      dissolvedPulseIds: { dissolved: last.id, carrier: carrier.id } });
    // The LIN shows the dissolution to the world.
    expect(await linked(leaf, DISSOLVED_INTO, root)).toBe(true);
    // …and what a face reads of the end, signed out: the tree's own record, the sealed link at the
    // receiving tree, and no knock left behind.
    const gone = await treeOf(null, leaf);
    expect(dissolvedAtMsOf(gone.dissolvedAt)).toBe(Date.parse(ended.dissolvedAt));
    expect(gone.dissolvedAs).toBe('given');
    expect(gone.dissolving).toBeUndefined();
    expect(await endsAt(root, DISSOLVED_INTO)).toEqual([leaf]);
    expect(await endsAt(root, DISSOLVE_REQUEST)).toEqual([]);

    // AFTER THE SEAL: nothing is added, nothing taken back, by the keeper or by staff (Ana).
    for (const hand of ['chen', 'ana'] as const) {
      await refused(post(hand, '/v1/blocks/command', { action: 'mint', on: 'tree', id: leaf, block: { type: 'standard', title: 'After', body: 'the end' } }), 409, 'block_bearer_dissolved');
      await refused(post(hand, '/v1/blocks/command', { action: 'unmint', pulseId: last.id }), 409, 'unmint_dissolution');
      await refused(act(hand, 'delete', leaf), 409, 'tree_delete_dissolved');
    }
    await refused(post('chen', '/v1/blocks/command', { action: 'unmint', pulseId: carrier.id }), 409, 'unmint_dissolution');
    await refused(act('chen', 'seal', leaf), 409, 'dissolve_already');
    await refused(act('chen', 'open', leaf, { reason: 'died' }), 409, 'dissolve_already');
    await refused(act('ana', 'open', root, { into: leaf, reason: 'given' }), 404, 'dissolve_into_gone');
    await refused(doc('chen', { action: 'update', collection: 'lifetrees', id: leaf, patch: { body: 'rewritten after the end' } }), 403, 'forbidden');
    // The receiving tree lives on, and grows.
    expect((await mint('ana', 'tree', root, { type: 'standard', title: 'Carrying', body: 'two stories now' })).blockHeight).toBe(2);

    // INTO THE WIND: one keeper, one block, no link.
    const wind = await done(act('ana', 'open', mandala, { reason: 'completed' }));
    expect(wind.readyAtMs).toBe(wind.dissolving.openedAtMs + DISSOLVE_WINDOW_MS);
    await refused(act('ana', 'seal', mandala), 409, 'dissolve_window_open');
    await age(mandala);
    expect(await done(act('ana', 'seal', mandala))).toMatchObject({ dissolved: true, into: null, carrierPulseId: null });
    const [only] = await blocksOn(mandala);
    expect(only).toMatchObject({ dissolveRole: 'dissolved', dissolveReason: 'completed', authorId: 'ana' });
    for (const key of ['dissolveTwinOf', 'dissolveTwinLid', 'dissolveTwinHead']) expect(only).not.toHaveProperty(key);
    expect(only.body).toBe('Mandala dissolved into the wind, by the yes of all its keepers; Ana sealed it. Its work is complete. Its story stays here.');
    expect(await row('lifetrees', mandala)).toMatchObject({ dissolvedAs: 'completed', blockHeight: 1, latestHash: only.hash });
  });
});

// ── The Crossing ────────────────────────────────────────────────────────────────────────
describe('the Crossing on the independent node — the lived world travels to a second database and survives', () => {
  let bundle: NodeBundle;
  // The custodian's real Ed25519 hand, and the anchor as node 2 would hold it: obtained
  // outside the bundle, NEVER from inside it.
  let custodian: ReturnType<typeof custodianOf>;
  let anchor: BundleSealAnchor;
  const pem = () => generateKeyPairSync('ed25519').privateKey.export({ format: 'pem', type: 'pkcs8' }) as string;
  const paper = async (name: string) => sha256(readFileSync(resolve('root', name), 'utf8'));
  const charter = { ...JSON.parse(readFileSync(resolve('seed/node.example.json'), 'utf8')), nodeLid: NODE_LID };
  // The node's own export (seed/api/bundle — what `npm run seed:export` runs): the snapshot is
  // read by the installation's hand, in one transaction, and leaves without its local
  // authority (the staff grant is this node's own; it is never inherited by another).
  const exportOf = async (owner: Owner) => await buildBundle({
    snapshot: await readSnapshot(owner), charter, exportCommit: 'a'.repeat(40),
    charterHashes: { genesisMd: await paper('GENESIS.md'), linMd: await paper('LIN.md') }, withoutAuthority: true,
  }) as NodeBundle;

  it(step('export', 'the export bundles the Grove under the charter head, and the law verifies it'), async () => {
    custodian = custodianOf(pem());
    anchor = { fingerprint: custodian.fingerprint, publicKeyB64: custodian.publicKeyB64 };
    bundle = sealBundle(await exportOf(A.owner), custodian) as NodeBundle;
    const docs = bundle.docs;
    expect(docs.length).toBeGreaterThan(25); // a lived world, not an empty room
    for (const d of docs) expect(travelRuleFor(d.path), `unplanned path ${d.path}`).toBeTruthy();
    expect(bundle.head).toMatchObject({ nodeLid: NODE_LID, domain: DOMAIN });
    expect(docs.some(d => d.path.startsWith('admins/'))).toBe(false);

    expect(await verifyBundleSeal(bundle, anchor, sealVerifier)).toBeNull();
    expect((await verifyBundle(bundle)).issues).toEqual([]);
    expect(beingsIndexIssues(docs)).toEqual([]);      // the map agrees with the territory
    expect(chainClosureIssues(docs)).toEqual([]);     // no chain severed
    expect(localUidCensus(docs)).toEqual([...NAMES]); // every mortal name, none extra
  });

  it(step('attacks', 'tampering, filtering, and smuggling are each refused by name'), async () => {
    const tampered: NodeBundle = { ...bundle, docs: bundle.docs.map(d => d.path === `lifetrees/${ids.treeAna}` ? { ...d, data: { ...d.data, name: 'Rewritten Olive' } } : d) };
    expect((await verifyBundle(tampered)).issues.map(i => i.code)).toContain('census_digest');

    // Severing the ROOTS: with every head doc gone, no genesisHash is carried and each chained
    // block points at nothing.
    const filtered = bundle.docs.filter(d => collectionSignature(d.path) === 'pulses');
    expect(chainClosureIssues(filtered).map(i => i.code)).toContain('chain_break');

    const smuggled: NodeBundle = { ...bundle, docs: [...bundle.docs, { path: 'providerCredentials/global_x_anthropic', data: { key: 'sk-leak' } }] };
    expect((await verifyBundle(smuggled)).issues.map(i => i.code)).toContain('plan_violation');
  });

  it(step('seal', "node 2 refuses the unsealed bundle, and the stranger's — however consistent"), async () => {
    // Internally flawless, no seal: consistency is not provenance.
    expect(await verifyBundleSeal({ ...bundle, seal: undefined }, anchor, sealVerifier)).toBe('seal_missing');

    // A stranger with the WHOLE data set seals a perfectly consistent bundle with their own
    // real key — refused at the anchor, before any cryptography runs.
    const stranger = custodianOf(pem());
    const strangers = sealBundle({ ...bundle, seal: undefined }, stranger) as NodeBundle;
    expect((await verifyBundle(strangers)).issues).toEqual([]); // flawless inside…
    expect(await verifyBundleSeal(strangers, anchor, sealVerifier)).toBe('seal_key_unanchored'); // …refused outside

    // The stranger claims the custodian's fingerprint over their own signature: the
    // cryptography itself refuses.
    expect(await verifyBundleSeal({ ...bundle, seal: { fingerprint: anchor.fingerprint, signature: strangers.seal!.signature } }, anchor, sealVerifier)).toBe('seal_invalid');

    // A covenant-tagged signature over the same hash can never seal a bundle (domain-tag
    // discipline): the custodian's true key, under a FOREIGN tag.
    const foreign = signBytes(null, Buffer.from(signingPreimage('lightseed.covenant.v2', bundle.manifestHash), 'utf8'), custodian.privateKey).toString('base64');
    expect(await verifyBundleSeal({ ...bundle, seal: { fingerprint: anchor.fingerprint, signature: foreign } }, anchor, sealVerifier)).toBe('seal_invalid');

    // And the far shore's own door holds the same line: a crossing asked with the stranger's
    // seal lands nothing.
    const B = await open();
    const turnedAway = await cross(B.owner, { incoming: strangers, anchor, identities: originIdentities(bundle.docs).identities, apply: true });
    expect(turnedAway.applied).toBe(false);
    expect(turnedAway.plan.issues.map((i: Json) => i.code)).toEqual(['untrusted_bundle']); // the door's one word for a seal it cannot trust — and it looks no further
    expect((await B.owner.query('SELECT count(*)::int AS n FROM lifetrees')).rows[0].n).toBe(0);
  });

  it(step('restore', 'the restore lands on the far shore; the census, chains, names and custody all hold — and life goes on there'), async () => {
    const B = shores[1];
    const identities = originIdentities(bundle.docs).identities;
    expect(identities.map(i => i.sourceUid)).toEqual([...NAMES]);
    // A being arrives only where the installation bound their login: unbound, nothing lands.
    const early = await cross(B.owner, { incoming: bundle, anchor, identities, apply: true });
    expect(early.applied).toBe(false);
    expect(early.plan.issues.map((i: Json) => i.code)).toContain('identity_conflict');
    await B.node.db.bindExplicit(fixture.config.issuer, fixture.config.bindings.filter((b: Json) => (NAMES as readonly string[]).includes(b.uid)));

    // THE GATE and the landing, in one transaction: seal, plan, additive merge.
    const crossing = await cross(B.owner, { incoming: bundle, anchor, identities, apply: true });
    expect(crossing.plan.issues).toEqual([]);
    expect(crossing.applied).toBe(true);
    expect(crossing.inserted).toBeGreaterThan(25);
    // Asked again, nothing lands twice.
    const again = await cross(B.owner, { incoming: bundle, anchor, identities, apply: true });
    expect(again.inserted).toBe(0);
    expect(again.already).toBeTruthy();

    // Re-read the far shore by its own export and hold it against the manifest, verbatim
    // collection by collection.
    const restored = await exportOf(B.owner);
    const claimed = new Map(bundle.head.census.map(c => [c.path, c]));
    const verbatim = restored.head.census.filter(c => travelRuleFor(restored.docs.find(d => collectionSignature(d.path) === c.path)!.path)!.mode === 'verbatim');
    expect(verbatim.length).toBeGreaterThan(5);
    for (const c of verbatim) {
      const want = claimed.get(c.path)!;
      expect(want, `the far shore holds ${c.path}, which never left`).toBeTruthy();
      expect(c.count, `count of ${c.path}`).toBe(want.count);
      expect(c.digest, `digest of ${c.path} — a byte changed in the water`).toBe(want.digest);
    }
    expect(chainClosureIssues(restored.docs)).toEqual([]);
    expect(beingsIndexIssues(restored.docs)).toEqual([]);   // the names are REBUILT from the records, never imported

    // One being, hash-identical on both shores.
    const at = (docs: BundleDoc[]) => docs.find(d => d.path === `lifetrees/${ids.treeAna}`)!;
    expect(await docContentHash(at(restored.docs))).toBe(await docContentHash(at(bundle.docs)));
    // Local authority never crossed: the far shore has no staff until its own installation names one.
    expect((await B.owner.query('SELECT count(*)::int AS n FROM admins')).rows[0].n).toBe(0);

    // Custody is re-SWORN, never copied: the far shore declares with the head's nodeLid.
    expect((await getFrom(B)(null, '/v1/docs/config?id=dataAuthority')).body.doc ?? null).toBeNull();
    await B.owner.query('INSERT INTO config VALUES ($1, $2)', ['dataAuthority', JSON.stringify({ version: 1, nodeLid: bundle.head.nodeLid })]);
    const authority = dataAuthorityOf((await done(getFrom(B)(null, '/v1/docs/config?id=dataAuthority'))).doc);
    expect(authority?.nodeLid).toBe(NODE_LID);

    // LIFE GOES ON: Chen signs in on the far shore, finds the tree he now anchors, and grows
    // its chain — the one chain, from its genesis on the first shore to its new head on the
    // second, verifies whole under the one law.
    const tree = (await done(getFrom(B)('chen', `/v1/trees?id=${ids.treeAna}`))).tree as Json;
    expect(tree.anchorUid).toBe('chen');
    const grown = await done(postTo(B)('chen', '/v1/blocks/command', { action: 'mint', on: 'tree', id: ids.treeAna, block: { type: 'tree_growth', title: 'First leaf on the far shore' } }));
    expect(grown.blockHeight).toBe(tree.blockHeight + 1);
    const blocks = ((await done(getFrom(B)('chen', `/v1/pulses?tree=${ids.treeAna}`))).pulses as { id: string; hash: string; previousHash: string; mintedAt: number }[]).sort((x, y) => x.mintedAt - y.mintedAt);
    expect(blocks.length).toBe(grown.blockHeight);
    const walk = await verifyChain(blocks, { genesisHash: tree.genesisHash, recomputeHash: canonicalRecompute });
    expect(walk.ok, JSON.stringify(walk.issues)).toBe(true);
    expect(walk.headHash).toBe(grown.hash);
    // The first shore is untouched by what the second lives.
    expect((await treeOf('chen', ids.treeAna)).latestHash).toBe(tree.latestHash);
  });
});

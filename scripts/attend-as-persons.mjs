/**
 * A PERSON GOES TO A GATHERING (ring 2026-12-14) — the participation that stood moves to people.
 *
 *   node scripts/attend-as-persons.mjs            # dry run: what would move, nothing written
 *   node scripts/attend-as-persons.mjs --write    # move it
 *
 * Until this ring a TREE participated in a gathering: a `participant` link from the tree to the
 * event pulse. A person goes now: an `attends` link from their uid to the event. For every
 * `participant` link whose `to` is an event pulse, the tree's anchor (`anchorUid`) goes to that
 * gathering — each person once per gathering, the link born at the earliest moment any of their
 * trees stood there — and the trees' links to the gathering are taken away. A tree with no
 * anchor brings no one; its link is taken away all the same (the rules refuse it from this ring
 * on). Links to visions, communities, or a gathering no longer standing are not touched. The
 * node's twin is seed/schema/084_attendance.sql, which moves its own the same way.
 *
 * A link never recorded whose hand laid it — any keeper could enlist the tree — so the anchor is
 * credited: for a moved link the going is the anchor's by inheritance, not their own word. The
 * dry run names every tree that had other keepers, so the guardian sees where that may differ.
 *
 * Run it after the rules and functions of the ring are deployed. One batch per gathering: the
 * people's links are written and the trees' links removed together. Idempotent: a person who
 * already goes keeps their link as it is.
 */
import { randomBytes } from 'node:crypto';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

const write = process.argv.includes('--write');
initializeApp({ credential: applicationDefault(), projectId: process.env.GOOGLE_CLOUD_PROJECT || 'lifeseed-75dfe' });
const db = getFirestore();

// A UUIDv7 whose moment is the given one (the first 48 bits), the rest random.
const uuidv7At = (ms) => {
  const b = randomBytes(16);
  for (let i = 0; i < 6; i++) b[i] = Number((BigInt(ms) >> BigInt(8 * (5 - i))) & 255n);
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};
const msOf = (t) => (t && typeof t.toMillis === 'function' ? t.toMillis() : 0);

const main = async () => {
  const links = (await db.collection('links').where('rel', '==', 'participant').get()).docs;
  const pulseCache = new Map();
  const isEvent = async (id) => {
    if (!pulseCache.has(id)) {
      const snap = await db.doc(`pulses/${id}`).get();
      pulseCache.set(id, snap.exists && snap.data().type === 'event');
    }
    return pulseCache.get(id);
  };
  const treeCache = new Map();
  const anchorOf = async (treeId) => {
    if (!treeCache.has(treeId)) {
      const snap = await db.doc(`lifetrees/${treeId}`).get();
      const anchor = snap.exists ? snap.data().anchorUid : undefined;
      treeCache.set(treeId, typeof anchor === 'string' && anchor ? anchor : null);
    }
    return treeCache.get(treeId);
  };

  // Keepers by link beside the anchor: any of them could have enlisted the tree.
  const otherKeepers = async (treeId, anchor) => (await db.collection('links')
    .where('to', '==', treeId).where('rel', '==', 'keeper').get()).docs
    .map((k) => k.data().from).filter((uid) => typeof uid === 'string' && uid !== anchor);

  // gathering → { remove: [link refs], people: Map(uid → earliest ms, 0 while none is known), notes }
  const plan = new Map();
  let skipped = 0;
  for (const d of links) {
    const { from, to, createdAt } = d.data();
    if (typeof to !== 'string' || !(await isEvent(to))) { skipped++; continue; }
    const entry = plan.get(to) ?? { remove: [], people: new Map(), notes: [] };
    entry.remove.push(d.ref);
    const anchor = typeof from === 'string' ? await anchorOf(from) : null;
    if (anchor) {
      // A link without a moment knows nothing earlier: it never wins over one that does.
      const ms = msOf(createdAt);
      const before = entry.people.get(anchor) ?? 0;
      entry.people.set(anchor, before && ms ? Math.min(before, ms) : before || ms);
      const others = await otherKeepers(from, anchor);
      if (others.length) entry.notes.push(`tree ${from} had ${others.length} other keeper(s): its anchor ${anchor} is credited, who enlisted it is not recorded`);
    }
    plan.set(to, entry);
  }

  let goes = 0, already = 0, removed = 0;
  for (const [eventId, { remove, people, notes }] of plan) {
    const batch = db.batch();
    const lines = [];
    for (const [uid, ms] of people) {
      const ref = db.doc(`links/${uid}__attends__${eventId}`);
      if ((await ref.get()).exists) { already++; lines.push(`${uid} already goes`); continue; }
      const at = ms || Date.now();
      batch.set(ref, { lid: uuidv7At(at), type: 'link', rel: 'attends', from: uid, to: eventId, createdAt: Timestamp.fromMillis(at) });
      goes++;
      lines.push(`${uid} goes (since ${new Date(at).toISOString().slice(0, 10)})`);
    }
    for (const ref of remove) { batch.delete(ref); removed++; }
    console.log(`  pulses/${eventId}: ${lines.join('; ') || 'no one'} · ${remove.length} tree link(s) taken away`);
    for (const note of notes) console.log(`    note: ${note}`);
    if (write) await batch.commit();
  }
  console.log(`\n${plan.size} gathering(s): ${goes} person link(s) ${write ? 'written' : 'to write'}, ${already} already there, `
    + `${removed} tree link(s) ${write ? 'removed' : 'to remove'}; ${skipped} participant link(s) not to a standing gathering left as they are.`);
  if (!write) console.log('Dry run — nothing written. Run with --write to move it.');
};
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });

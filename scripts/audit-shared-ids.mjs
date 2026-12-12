/**
 * ONE NAME, ONE BEING (the mend of 2026-12-12): a READ-ONLY audit. Writes nothing.
 *
 *   node scripts/audit-shared-ids.mjs
 *
 * A link's authority is read by id alone: `uid__keeper__<id>` keeps the tree under that id AND
 * the community under that id, and `uid__steward__<id>` tends both. Until this mend a hand could
 * found a community under a living tree's id (or plant a tree under a community's), and every
 * seat it gave in the one was a seat in the other. The rules now refuse such a birth; this lists
 * what was born before them:
 *
 *   shared   an id under which BOTH a tree and a community stand today, with every keeper and
 *            steward link at it. Each one needs a keeper's eyes: one of the two has to move to a
 *            name of its own, and the seats at the id have to be read again.
 *
 * It prints `none` when no id is shared.
 */
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

initializeApp({ credential: applicationDefault(), projectId: process.env.GOOGLE_CLOUD_PROJECT || 'lifeseed-75dfe' });
const db = getFirestore();

const main = async () => {
  const [trees, communities] = await Promise.all([
    db.collection('lifetrees').select('name', 'anchorUid', 'treeType').get(),
    db.collection('communities').select('name', 'anchorUid', 'formation').get(),
  ]);
  const communityOf = new Map(communities.docs.map((d) => [d.id, d.data()]));
  const shared = trees.docs.filter((d) => communityOf.has(d.id));
  console.log(`trees: ${trees.size}   communities: ${communities.size}   shared ids: ${shared.length}`);
  if (shared.length === 0) { console.log('none'); return; }
  for (const tree of shared) {
    const community = communityOf.get(tree.id);
    const seats = await db.collection('links').where('to', '==', tree.id).where('rel', 'in', ['keeper', 'steward']).get();
    console.log(`\nshared  ${tree.id}`);
    console.log(`  tree       ${tree.data().name || '(nameless)'}  anchor ${tree.data().anchorUid || '(none)'}  ${tree.data().treeType || ''}`);
    console.log(`  community  ${community.name || '(nameless)'}  anchor ${community.anchorUid || '(none)'}  ${community.formation || ''}`);
    for (const seat of seats.docs) console.log(`  seat       ${seat.id}`);
    if (seats.empty) console.log('  seat       (no keeper or steward link at this id)');
  }
};

main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });

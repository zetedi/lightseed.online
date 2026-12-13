import { createMediaStore } from './media.mjs';
import { seedNodeDomain } from '../../src/domain/seedCommunity.mjs';
import { readFile } from 'node:fs/promises';
import { createAuthenticator } from './auth.mjs';
import { seedAuthConfig } from '../../src/domain/seedAuth.mjs';
import { createDatabase } from './database.mjs';
import { createApi } from './server.mjs';
import { createMailOrgan, smtpTransportOptions } from './mail.mjs';
import { createAiOrgan, createCredentialCipher } from './ai.mjs';
import { createAiRails } from './aiRails.mjs';
import { createClock } from './clock.mjs';
import { createFace } from './face.mjs';
import { CLOCK_DEFAULT_TIME_ZONE, isTimeZone } from '../generated/chain.mjs';
import { join } from 'node:path';
import nodemailer from 'nodemailer';
import { createPaidOrgan, railOf } from './paidMembership.mjs';
import { isRailKey, isRailHookSecret, paidReceiverOf, charterHosts } from '../generated/chain.mjs';
import webpush from 'web-push';

const required = ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD'];
if (required.some(key => !process.env[key])) {
  console.error('Set explicit database connection settings and restricted runtime credentials.');
  process.exit(1);
}
const port = Number(process.env.SEED_API_PORT ?? 8081);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Invalid API port.'); process.exit(1);
}
const database = createDatabase();
let authenticate, trust = null;
if (process.env.SEED_AUTH_CONFIG) {
  try {
    const source = await readFile(process.env.SEED_AUTH_CONFIG);
    if (source.length > 2 * 1024 * 1024) throw new Error('auth_config_too_large');
    trust = JSON.parse(source.toString('utf8'));
    authenticate = await createAuthenticator(trust, database.resolveIdentity, database.recordEmail);
  } catch { console.error('Invalid authentication configuration.'); process.exit(1); }
}
const nodeDomain = seedNodeDomain(process.env.SEED_NODE_ORIGIN);
if (process.env.SEED_NODE_ORIGIN && !nodeDomain) {
  console.error('Invalid HTTPS node origin.'); process.exit(1);
}
try { await database.ready(); } catch {
  console.error('Database is unavailable or the account is unsafe for serving requests.');
  await database.close(); process.exit(1);
}
// THE BINDING CEREMONY (ring 2026-11-03): the reviewed bindings become durable rows at boot (seed.bind_explicit, migration 062);
// a standing row under another uid is never relinked, only reported — that subject's tokens stay refused as before.
// A disabled subject is never bound by a boot (a row it already holds stands: a boot neither re-points nor unmakes a
// name); and the ceremony is a guarantee, not a courtesy — a node whose bindings could not be affirmed does not serve.
if (trust) {
  try {
    const reviewed = seedAuthConfig(trust);
    const disabled = new Set(reviewed.disabledSubjects);
    const bindings = reviewed.bindings.filter(binding => !disabled.has(binding.subject));
    const report = await database.bindExplicit(reviewed.issuer, bindings);
    const leftOut = reviewed.bindings.length - bindings.length;
    console.log('Identity bindings: ' + report.bound + ' bound, ' + report.standing + ' standing, ' + report.conflicts.length + ' in conflict' + (leftOut ? ', ' + leftOut + ' disabled subjects left unbound' : '') + '.');
    for (const conflict of report.conflicts) console.warn('Binding conflict: subject ' + conflict.subject + ' stands bound to ' + conflict.bound + ', the trust file says ' + conflict.uid + '; the durable record wins.');
  } catch (error) {
    console.error('Identity bindings could not be affirmed:', error instanceof Error ? error.message : 'unknown');
    await database.close(); process.exit(1);
  }
}
let media;
if(process.env.SEED_MEDIA_DIR) {
  try {media=await createMediaStore(process.env.SEED_MEDIA_DIR);}
  catch {console.error('Media directory is unavailable.');await database.close();process.exit(1);}
}
// The face doors of this node (SEED_FACE_DOORS, comma-separated hostnames): a keeper's claim on one
// waits for the steward's grant instead of a DNS proof no keeper could give.
const faceDoors = (process.env.SEED_FACE_DOORS ?? '').split(',').map(h => h.trim().toLowerCase()).filter(Boolean);
if (faceDoors.some(h => h.length > 253 || !/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(h))) {
  console.error('Invalid face door hostname.'); await database.close(); process.exit(1);
}
// THE MAIL ORGAN (ring 2026-11-03): grown when the installation names its charter (SEED_CHARTER); the
// SMTP courier (SEED_SMTP_URL, in runtime.env) and the push courier (SEED_VAPID_PRIVATE_KEY beside the
// charter's public key) each join when configured. Without the charter every letter refuses by name.
let mail = null, courier = null;
let charterSource = null;
if (process.env.SEED_CHARTER) {
  try { charterSource = (await readFile(process.env.SEED_CHARTER)).toString('utf8'); }
  catch (error) {
    // An absent charter grows no mail organ (the Compose default mounts an empty directory); anything else is a fault.
    if (error?.code !== 'ENOENT' && error?.code !== 'EISDIR') { console.error('The charter could not be read.'); await database.close(); process.exit(1); }
    console.warn('No charter at SEED_CHARTER: the mail organ is not grown; every letter refuses by name (mail_unavailable).');
  }
}
if (charterSource !== null) {
  try {
    const charter = JSON.parse(charterSource);
    const transport = process.env.SEED_SMTP_URL ? nodemailer.createTransport(smtpTransportOptions(process.env.SEED_SMTP_URL)) : null;
    const privateKey = process.env.SEED_VAPID_PRIVATE_KEY ?? '';
    const push = privateKey && charter.push?.publicKey ? { send: (subscription, notice) => webpush.sendNotification(subscription, JSON.stringify(notice),
      { TTL: 3600, vapidDetails: { subject: charter.push.subject, publicKey: charter.push.publicKey, privateKey } }) } : null;
    mail = createMailOrgan({ charter, nodeOrigin: process.env.SEED_NODE_ORIGIN || null, postal: process.env.SEED_MAIL_POSTAL || null, transport, push });
    courier = mail.createCourier(database.withSession);
  } catch (error) { console.error(error instanceof Error && error.code ? error.message : 'Invalid charter or mail configuration.'); await database.close(); process.exit(1); }
}
// THE AI ORGAN (ring 2026-11-03): grown when the installation holds a node key (SEED_ANTHROPIC_API_KEY,
// SEED_GEMINI_API_KEY) or can keep hands' keys (SEED_CREDENTIAL_KEY) — all three in runtime.env. Without
// any, every model call refuses by name (ai_unavailable); a malformed credential key is a fault.
let ai = null;
{
  const nodeKeys = { anthropic: process.env.SEED_ANTHROPIC_API_KEY || null, google: process.env.SEED_GEMINI_API_KEY || null };
  let cipher = null;
  if (process.env.SEED_CREDENTIAL_KEY) {
    try { cipher = createCredentialCipher(process.env.SEED_CREDENTIAL_KEY); }
    catch (error) { console.error(error instanceof Error ? error.message : 'Invalid credential key.'); await database.close(); process.exit(1); }
  }
  if (cipher || nodeKeys.anthropic || nodeKeys.google) ai = createAiOrgan({ rails: createAiRails(), cipher, nodeKeys });
  else console.warn('No SEED_ANTHROPIC_API_KEY, SEED_GEMINI_API_KEY or SEED_CREDENTIAL_KEY: the AI organ is not grown; every model call refuses by name (ai_unavailable).');
}
// THE CLOCK (ring 2026-11-03): always grown — the morning thirst check and the nightly stay leaves, in
// the installation's zone (SEED_CLOCK_TIMEZONE, the origin's Europe/Brussels by default); the thirst's
// ask reaches the courier only where the mail organ is grown.
const timeZone = process.env.SEED_CLOCK_TIMEZONE || CLOCK_DEFAULT_TIME_ZONE;
if (!isTimeZone(timeZone)) { console.error('Invalid SEED_CLOCK_TIMEZONE (an IANA zone such as Europe/Brussels).'); await database.close(); process.exit(1); }
const clock = createClock({ withSession: database.withSession, timeZone, notify: mail !== null, media: media ?? null });
// THE FACE OF THE NODE (ring 2026-11-03): grown when the node knows its origin (SEED_NODE_ORIGIN) — the being
// card needs the built shell mounted beside the API (SEED_SHELL_DIR, Compose mounts the application's dist),
// the face picture a media directory to keep its previews in; the sitemap and the face feed need neither.
let face = null;
if (nodeDomain) {
  face = createFace({ withSession: database.withSession, mediaGet: database.mediaGet, media: media ?? null, shellDir: process.env.SEED_SHELL_DIR || null,
    cacheDir: process.env.SEED_MEDIA_DIR ? join(process.env.SEED_MEDIA_DIR, 'previews') : null,
    hosts: [...faceDoors, ...(mail?.ownDomains ?? [])], nodeDomain, nodeName: mail?.name ?? nodeDomain });
  if (!process.env.SEED_SHELL_DIR) console.warn('No SEED_SHELL_DIR: the being card answers shell_unavailable and the edge serves the plain shell instead.');
} else console.warn('No SEED_NODE_ORIGIN: the face is not grown; /b/, /face/, /sitemap.xml and /faceEvents refuse by name (face_unavailable).');
// THE PAID MEMBERSHIP (ring 2026-12-13): always grown — the readings answer on every node. The rail joins when the
// installation holds a key of the payment account its charter names as receiver (SEED_STRIPE_KEY, a RESTRICTED key, and
// SEED_STRIPE_WEBHOOK_SECRET, both in runtime.env) and knows its own origin to return a being to. Without them every
// hand that would reach the rail refuses by name (paid_membership_rail). Anything that is not a key is not used as one.
let paid;
{
  let charter = null;
  try { charter = charterSource === null ? null : JSON.parse(charterSource); } catch { charter = null; }
  const key = process.env.SEED_STRIPE_KEY ?? '';
  if (key && !isRailKey(key)) console.warn('SEED_STRIPE_KEY is not a key of the payment rail: the paid membership refuses by name (paid_membership_rail).');
  const hookSecret = process.env.SEED_STRIPE_WEBHOOK_SECRET ?? '';
  if (isRailKey(key) && !isRailHookSecret(hookSecret)) console.warn('No SEED_STRIPE_WEBHOOK_SECRET: the rail\'s own word is refused; a standing is settled only when its member comes back.');
  const origin = nodeDomain ? process.env.SEED_NODE_ORIGIN : null; // proven an https origin with nothing after it (seedNodeDomain)
  let hosts = [...faceDoors, ...(origin ? [nodeDomain, new URL(origin).hostname.toLowerCase()] : [])];
  try { if (charter) hosts = [...new Set([...hosts, ...charterHosts(charter)])]; } catch { /* a charter this law cannot read names no hosts */ }
  paid = createPaidOrgan({ withSession: database.withSession, stripe: railOf(key), hookSecret: isRailHookSecret(hookSecret) ? hookSecret : null,
    receiver: paidReceiverOf(charter), hosts, origin, log: line => console.log(line) });
  if (!paid.ready) console.warn('The paid membership has no rail on this node (SEED_STRIPE_KEY, SEED_NODE_ORIGIN): taking a level refuses by name (paid_membership_rail).');
}
const server = createApi(database, authenticate, { nodeDomain, media, faceDoors, mail, ai, face, paid });
courier?.start(Number(process.env.SEED_COURIER_INTERVAL_MS) || 15000);
clock.start(Number(process.env.SEED_CLOCK_INTERVAL_MS) || 60000);
server.on('error', async () => {
  console.error('API listener failed.'); await database.close(); process.exitCode = 1;
});
server.listen(port, process.env.SEED_API_HOST ?? '127.0.0.1', () => console.log('Independent graph API listening.'));
let stopping = false;
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
  if (stopping) return;
  stopping = true;
  const timeout = setTimeout(() => process.exit(1), 20000);
  timeout.unref();
  courier?.stop();
  clock.stop();
  server.close(async () => { await database.close(); clearTimeout(timeout); });
});

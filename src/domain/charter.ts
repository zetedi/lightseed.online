import type { DomainKey } from './words';
import { isLid } from './dataAuthority';

// THE CHARTER (ring 2026-09-06) — one file that says what a node IS, so a node can be made
// in a day and the code never has to know which node it is running as. Until now the seed
// ran as ONE node by heart: eleven canonical hosts, a bucket, a push key, a keeper's email
// and its own origin were written by hand in a dozen places. node.json at the repo root is
// the charter; everything derived — the hosts a face may answer at, the origin the node
// speaks from, the hosting sites, the public envelope at /.well-known/lightseed.json — is
// derived HERE, once, and mirrored to the server (functions/src/charter.ts), to the
// generated files (scripts/charter-sync.mjs) and to the built shell (vite.config.ts, the
// shell section below), all held true by tests/charter.test.ts.
//
// The bundle law already names the charter as a bundle's HEAD (the nodeLid, the hashed root
// promise, the genesis constants); this file is where that head is authored. Secrets never
// live here: the web config is public by nature (it ships in every bundle), the push key is
// the PUBLIC half, and API keys are functions secrets set by scripts/create-node.mjs.
//
// Plain contract — guaranteed now: charterProblem refuses a charter with the wrong version,
// a nodeLid that is not a true name, no name, a domain that is not one, no faces, a face
// without a sound target / site / door, two faces sharing a target or a site, a project id
// that is not one, no bucket or region, a web config missing its key or app id, a keeper
// without an address, or a push key that is not a raw P-256 point in base64url;
// charterHosts is the complete set of hosts the node answers at (every face's web.app,
// every named domain, the auth domain) — deterministic and sorted; charterOrigin is the
// node's own https origin; charterPublicOf carries only what a stranger may know. Not
// guaranteed: that the project, sites or DNS exist (create-node makes them; the charter
// describes them).

export interface CharterFace {
  target: string;   // the firebase hosting target (a short slug)
  site: string;     // the hosting site id (<site>.web.app)
  door: string;     // the community domain this face wears (its Open Graph card, its cradle)
  domains: string[]; // custom domains served by this site
}

export interface CharterIdentity {
  nodeLid: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  domain: string;       // the node's own address (its origin, its community's domain)
  aliases: string[];    // other domains that are this node itself (not a face of another place)
  repo: string;
  keeper: { email: string };
  mail: { from: string };
  push: { subject: string; publicKey: string };
  theme: { color: string; background: string };
  // THE MONEY'S RECEIVER (ring 2026-12-13): the legal body that holds this node's payment
  // account and receives what its paid memberships bring (domain/paidMembership paidReceiverOf).
  // Optional: a node that names none takes no payment. The account's keys are installation
  // secrets and never stand here.
  money?: { receiver: string };
}

// A receiver's name as a charter may carry it: one line, not empty, no control character.
export const isReceiverName = (v: unknown): v is string =>
  typeof v === 'string' && !!v.trim() && v.length <= 120 && !/[\u0000-\u001f\u007f]/.test(v);
export const isCharterMoney = (v: unknown): v is { receiver: string } =>
  v !== null && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 1 && isReceiverName((v as { receiver?: unknown }).receiver);

// Version 1 remains the existing Firebase deployment contract.
export interface Charter extends CharterIdentity {
  version: 1;
  firebase: {
    projectId: string;
    region: string;
    bucket: string;
    web: { apiKey: string; authDomain: string; messagingSenderId: string; appId: string; measurementId?: string };
  };
  faces: CharterFace[];
  // Face hosts wired to serve as their own auth domain (see charterAuthHosts); optional.
  authHosts?: string[];
}

// Version 2 describes independent deployment intent. Connection strings, passwords,
// signing keys and provider credentials belong to installation secrets, never here.
export interface IndependentCharter extends CharterIdentity {
  version: 2;
  backend: { kind: 'postgres' };
  faces: Array<{ id: string; door: string; domains: string[] }>;
}
export type NodeCharter = Charter | IndependentCharter;

const DOMAIN_RE = /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/;
const SLUG_RE = /^[a-z][a-z0-9-]{1,30}$/;
const SITE_RE = /^[a-z0-9][a-z0-9-]{3,29}$/;
const PROJECT_RE = /^[a-z][a-z0-9-]{4,29}$/;
const VAPID_RE = /^[A-Za-z0-9_-]{87}$/; // an uncompressed P-256 point, 65 bytes, base64url

export const isDomainName = (v: unknown): v is string => typeof v === 'string' && DOMAIN_RE.test(v);

// Why this charter cannot stand yet, or null when it may — in the order a maker meets them.
export const charterProblem = (c: Charter): DomainKey | null => {
  if (c.version !== 1) return 'charter_version';
  if (!isLid(c.nodeLid)) return 'charter_node_lid';
  if (!c.name?.trim() || !c.shortName?.trim()) return 'charter_name';
  if (!isDomainName(c.domain) || !Array.isArray(c.aliases) || !c.aliases.every(isDomainName)) return 'charter_domain';
  if (!Array.isArray(c.faces) || c.faces.length === 0) return 'charter_faces';
  const targets = new Set<string>();
  const sites = new Set<string>();
  for (const f of c.faces) {
    if (!SLUG_RE.test(f.target || '') || !SITE_RE.test(f.site || '') || !isDomainName(f.door)) return 'charter_face';
    if (!Array.isArray(f.domains) || !f.domains.every(isDomainName)) return 'charter_face';
    if (targets.has(f.target) || sites.has(f.site)) return 'charter_face';
    targets.add(f.target);
    sites.add(f.site);
  }
  const fb = c.firebase;
  if (!fb || !PROJECT_RE.test(fb.projectId || '') || !fb.bucket?.trim() || !fb.region?.trim()) return 'charter_project';
  if (!fb.web?.apiKey?.trim() || !fb.web?.appId?.trim() || !isDomainName(fb.web?.authDomain)) return 'charter_project';
  if (!c.keeper?.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.keeper.email)) return 'charter_keeper';
  if (!c.push || !c.push.subject?.trim() || (c.push.publicKey && !VAPID_RE.test(c.push.publicKey))) return 'charter_push_key';
  if (c.money !== undefined && !isCharterMoney(c.money)) return 'charter_money';
  if (c.authHosts !== undefined) {
    const hosts = new Set(charterHosts(c));
    if (!Array.isArray(c.authHosts) || !c.authHosts.every((h) => isDomainName(h) && hosts.has(h.toLowerCase()))) return 'charter_auth_host';
  }
  return null;
};

// Every host this node answers at: each face's web.app door, every named domain, the auth
// domain. A request from any other host is not one of ours (canonicalHost falls back to the
// node's own domain).
export const charterHosts = (c: NodeCharter): string[] => {
  const hosts = new Set<string>([c.domain, ...c.aliases]);
  if (c.version === 1) hosts.add(c.firebase.web.authDomain);
  for (const f of c.faces) {
    if ('site' in f) hosts.add(`${f.site}.web.app`);
    hosts.add(f.door);
    for (const d of f.domains) hosts.add(d);
  }
  return [...hosts].map((h) => h.toLowerCase()).sort();
};

export const charterOrigin = (c: Pick<CharterIdentity, 'domain'>): string => `https://${c.domain}`;

// The domains that are the node ITSELF (its own shell, its own auth domain), as opposed to
// the faces of other places it hosts.
export const charterOwnDomains = (c: Pick<CharterIdentity, 'domain' | 'aliases'>): string[] => [c.domain, ...c.aliases];

// THE HOSTS THAT MAY BE THEIR OWN AUTH DOMAIN (ring 2026-09-16). The Google sign-in screen
// names the auth domain the shell hands it, and the helper pages load from there. The node's
// own domains always may; a face's host may only once its keeper has wired it in the OAuth
// client (JS origin + /__/auth/handler redirect) and in Firebase Auth's authorized domains —
// so the charter DECLARES the wired ones, and the shell never names a host that would fail.
// Every declared host must be one the node answers at (charterHosts). An independent node has
// one issuer at its own host: only its own domains may.
export const charterAuthHosts = (c: NodeCharter): string[] =>
  [...new Set([...charterOwnDomains(c), ...(c.version === 1 ? c.authHosts ?? [] : [])].map((h) => h.toLowerCase()))].sort();

// THE SENDER A MAIL WEARS (ring 2026-09-07). The charter's `mail.from` is the node's own:
// `The Living Web - Lightseed <admin@…>` — one web, and the seat of the place that speaks. A
// mail triggered at a PLACE (a face's community: a keeper's knock on The O House, a message on
// Per Auset) keeps the web and the address but takes the place's name in the seat:
// `The Living Web - The O House <admin@…>`. The address never changes — it is the one account
// the courier authenticates — only the name. A place that IS the node (its own domain or an
// alias of it), or no place at all, speaks as the node.
//
// Plain contract: the display name is `<web> - <place>` where <web> is the charter name's part
// before ` - <node name>` (the whole name when it carries no seat); the place's name is
// preferred, its domain the fallback; the address is the charter's, angle brackets and all.
export const mailFromOf = (c: Pick<Charter, 'name' | 'domain' | 'aliases' | 'mail'>, place?: { name?: string | null; domain?: string | null } | null): string => {
  const m = /^\s*(?:"?([^"<]*?)"?\s*)?<([^>]+)>\s*$/.exec(c.mail.from);
  if (!m) return c.mail.from;
  const [, nodeName = '', address] = m;
  const placeDomain = (place?.domain || '').trim().toLowerCase().replace(/^www\./, '');
  const label = (place?.name || '').trim() || placeDomain;
  if (!label || (placeDomain && [c.domain, ...c.aliases].includes(placeDomain))) return c.mail.from;
  const seat = ` - ${c.name}`;
  const web = nodeName.trim().endsWith(seat) ? nodeName.trim().slice(0, -seat.length).trim() : nodeName.trim();
  return `${web ? `${web} - ${label}` : label} <${address}>`;
};

// The door a face wears, by hosting target — what face-og bakes into that face's card.
export const charterFaceDoor = (c: Charter, target: string): string | null =>
  c.faces.find((f) => f.target === target)?.door ?? null;

// What a stranger may know: the node's public envelope at /.well-known/lightseed.json — the
// first sentence of nodes speaking to nodes.
export const charterPublicOf = (c: NodeCharter) => ({
  version: c.version,
  nodeLid: c.nodeLid,
  name: c.name,
  shortName: c.shortName,
  tagline: c.tagline,
  domain: c.domain,
  aliases: [...c.aliases],
  repo: c.repo,
  faces: c.faces.map((f) => ({ door: f.door, domains: [...f.domains] })),
  push: { publicKey: c.push.publicKey },
});

// The hosting targets file (.firebaserc) a charter implies.
export const firebasercOf = (c: Charter) => ({
  projects: { default: c.firebase.projectId },
  targets: { [c.firebase.projectId]: { hosting: Object.fromEntries(c.faces.map((f) => [f.target, [f.site]])) } },
  etags: {},
});

// The hosting entries of firebase.json: one per face, every face wearing the same shape
// (rewrites, headers, public dir) — the template is the first entry as it stands. Only the
// EVERY FACE KEEPS ITS OWN CARD (ring 2026-09-30). The first face builds (its predeploy) into
// the shared `public` dir; every other face is served from ITS OWN copy of that build,
// `<public>-faces/<target>`, dressed with its community's Open Graph card by its own predeploy
// (scripts/face-og.mjs <target>). Before this, faces were dressed between deploys by hand
// (npm run deploy:faces), and any plain `firebase deploy --only hosting` undressed all of them
// with the app's card — which is exactly what happened, week after week.
export const hostingOf = <T extends Record<string, unknown>>(c: Charter, template: T): Array<Omit<T, 'predeploy' | 'public'> & { target: string; predeploy?: unknown; public: string }> =>
  c.faces.map((f, i) => {
    const { predeploy, public: pub, ...rest } = template as T & { predeploy?: unknown; public?: unknown };
    const base = typeof pub === 'string' && pub ? pub : 'dist';
    return i === 0
      ? { target: f.target, ...(predeploy !== undefined ? { predeploy } : {}), public: base, ...rest }
      : { target: f.target, predeploy: `node scripts/face-og.mjs ${f.target}`, public: `${base}-faces/${f.target}`, ...rest };
  });

// THE SHELL WEARS THE CHARTER (ring 2026-11-03). The built shell — its title and card
// (index.html's %VITE_NODE_*%), its structured data, its web manifest, robots.txt and the
// public envelope at /.well-known/lightseed.json — is derived here from whichever charter the
// build builds AS: the checkout's node.json for the Firebase soil, the installation's own
// version-2 charter (SEED_CHARTER) for the independent one. Until this ring the independent
// build wore the origin's name, domain and push key, because it read the origin's charter.
//
// Plain contract — guaranteed: every value that enters index.html is escaped once for an
// attribute or text (the charter's words never break the markup); the structured data is
// serialised, never templated; shellOriginProblem refuses an application origin that is not
// https, carries a path, or names a host the charter does not answer at — so a shell is only
// ever built for a host its node claims. Not guaranteed: that the charter's words make a good
// card (that is the keeper's); that a crawler reads any of it.

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The %VITE_NODE_*% index.html reads at build time, from the charter and the origin the shell is served from.
export const shellVarsOf = (c: CharterIdentity, origin: string): Record<string, string> => ({
  VITE_NODE_NAME: escapeHtml(c.name),
  VITE_NODE_SHORT: escapeHtml(c.shortName),
  VITE_NODE_TAGLINE: escapeHtml(c.tagline),
  VITE_NODE_DESCRIPTION: escapeHtml(c.description),
  VITE_NODE_ORIGIN: origin,
  VITE_NODE_THEME_COLOR: c.theme.color,
});

// The two structured-data blocks the shell carries: who this site is, and who publishes it.
export const shellStructuredDataOf = (c: CharterIdentity, origin: string): Array<Record<string, unknown>> => [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: c.name,
    alternateName: c.shortName,
    url: `${origin}/`,
    description: c.description,
    keywords: 'regen, ai, blockchain, vision, lifetree, community, nature, consciousness',
    publisher: { '@type': 'Organization', name: c.name, url: `${origin}/`, logo: `${origin}/pwa-512x512.png` },
  },
  { '@context': 'https://schema.org', '@type': 'Organization', name: c.name, url: `${origin}/`, logo: `${origin}/logo.svg` },
];

// The installable application's manifest.
export const webManifestOf = (c: CharterIdentity) => ({
  name: `${c.name} — ${c.tagline}`,
  short_name: c.shortName,
  description: c.description,
  start_url: '/',
  display: 'standalone' as const,
  background_color: c.theme.background,
  theme_color: c.theme.color,
  icons: [
    { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
    { src: '/maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
});

// What a crawler may walk: everything but the unsubscribe door; the living sitemap at the origin.
export const robotsTxtOf = (origin: string): string =>
  `User-agent: *\nAllow: /\nDisallow: /u/\n\nSitemap: ${origin}/sitemap.xml\n`;

// Why the shell may not be built for this application origin, or null when it may: an https
// origin with nothing after the host, at a host the charter answers at (a port is allowed — a
// local walk serves the node at one).
export const shellOriginProblem = (c: NodeCharter, origin: unknown): string | null => {
  if (typeof origin !== 'string' || !origin) return 'no application origin';
  let url: URL;
  try { url = new URL(origin); } catch { return 'not a URL'; }
  if (url.protocol !== 'https:' || url.origin !== origin) return 'not an https origin';
  if (!charterHosts(c).includes(url.hostname.toLowerCase())) return `the charter does not answer at ${url.hostname}`;
  return null;
};

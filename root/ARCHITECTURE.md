# ARCHITECTURE: how it currently lives

The current organism: systems, boundaries, data flow, interfaces.

When architecture drifts from implementation, the code reveals the CURRENT
BEHAVIOR, not necessarily what the community intended, what life needs, or
what should happen next. When behavior drifts from the root or from lived
reality, the contradiction must be surfaced and consciously resolved. Sometimes
experience reveals the flaw before a test does; sometimes a vulnerable person
sees the danger before the maintainer understands the code; sometimes a tree
dies while every gate remains green. No layer is supreme in isolation.

## Stack

React 19 + TypeScript (full strict) + Vite + Tailwind, as a PWA
(`vite-plugin-pwa`, prompt-style updates via `UpdateToast`). Firebase: Firestore
(`ignoreUndefinedProperties: true`), Auth (dynamic authDomain per hosted domain),
Storage, Functions, multi-site Hosting (`app` → lifeseed-75dfe, `perauset`).

**The charter (ring 2026-09-06).** `node.json` at the repo root says what THIS node is: its
lid, name, domain and aliases, keeper, mail, push public key, Firebase project / bucket /
region / web config, and its faces (hosting target, site, the door each wears, custom
domains). The law is `src/domain/charter.ts` (validation and every derivation: the hosts a
face answers at, the origin, the public envelope, the hosting targets); `functions/src/
charter.ts` mirrors it and reads `functions/src/charter.json`; `scripts/charter-sync.mjs`
writes that copy, `.firebaserc` and the hosting entries
of `firebase.json`; `tests/charter.test.ts` holds mirror and copies true, and `npm run check`
refuses a tree out of step. Nothing in `src/` or `functions/` names the node by heart any
more. `scripts/create-node.mjs <charter> [--apply]` walks a charter to a living node — project,
web app, database, sites, secrets, sync, three deploys, custody — and says out loud the steps
only a console can take. Other nodes the same code runs as keep their charters under `nodes/<id>/node.json`;
`NODE_CHARTER=nodes/<id>/node.json` makes the sync, the build and create-node act AS that node,
and `FIREBASE_ACCOUNT=<email>` makes the CLI act as the node's own account (after
`firebase login:add`). The shell reads the generated `src/config/charter.json`, never the root
file directly, so a checkout can be built for any charter it knows. The build itself derives
what the shell wears — its `%VITE_NODE_*%` words, structured data, web manifest, `robots.txt`
and the public envelope at `/.well-known/lightseed.json` — from the charter it builds as
(`domain/charter`, the shell section; ring 2026-11-03): the checkout's here, the independent
node's own under the independent build (`SEED_CHARTER`, below).
Leaflet is bundled from npm, lazy-loaded on first map render (`services/leaflet.ts`).

## Independent node

**Release contract (2026-10-20).** A fresh node on a VPS, run with Docker Compose,
with every current feature and no Firebase runtime dependency. It must also export
and import into an existing node by merging. A database-only container or a
reduced-feature application does not satisfy this contract. The current Firebase
deployment remains supported during the migration.

### Intended deployment

The node owns its identity service, PostgreSQL database, media and background work.
A TLS reverse proxy serves the existing React application and its API. The node's
charter names its identity, domains, faces and backend without requiring a Firebase
project, bucket or Hosting site. Credentials belong to the installation, not the
public charter or browser bundle.

The server verifies the identity provider's issuer, audience, expiry and signature.
The authenticated identity is bound to each database transaction and cleared before
a pooled connection is reused. A browser cannot choose `seed.uid()`. Request-serving
roles must not own tables or bypass Row-Level Security; migration credentials are
separate. Unported operations remain inaccessible rather than inheriting broad
database permissions.

Domain laws stay shared. Backend-specific adapters implement persistence, sessions,
media, subscriptions and server operations. The build selects the implementation at
the application's composition boundary, including the SSO entry point. No independent
operation may fall back to the origin node's Firebase project.

Chain append verifies the actor and signing state, reads/locks the head, validates
and seals the block, and advances the head in one transaction. LIN relations remain
entities; private keeper seats remain private. Firestore triggers become explicit
transactional work or durable jobs. Retries must not duplicate chain records,
settlements or notifications.

`functions/src/index.ts` is the inventory of server responsibilities to preserve:
keys and recovery; invitations and keeper succession; domain and door proofs;
chains and agreements; care and light; beds and occupancy; events and circles;
accounts and SSO; media and variants; mail and push; intelligence and quotas;
LID indexes, previews, feeds and sitemap. Optional mail/AI providers still need
configuration; absence must be reported without borrowing another node's credentials.

### Merging and identity

Import is additive and reviewed, not a database replacement. A bundle's custodian
signature is checked against a key trusted outside the bundle. Identical records are
idempotent; changed records and conflicting LIDs require resolution. Local authority,
configuration and staff grants are not inherited from an export. Derived indexes
are rebuilt. Export exclusions describe what must not travel, not which tables a
running node needs: queues, quotas and credentials must be recreated locally.

Identity binding must establish the same person, not merely a matching email or UID.
Portable LIDs and signed history survive unchanged. Renaming UIDs inside signed
records or silently choosing one chain head is not an acceptable merge. Media,
identity enrollment, authorization and record validation are part of the eventual
import transaction/workflow, not guarantees provided by a merge report.

### Implemented now and remaining boundaries

- `seed/docker-compose.yml` starts PostgreSQL only, requires an explicit password
  and binds its development SQL port to loopback. `npm run seed:migrate` installs and
  upgrades the schema: a database advisory lock serializes runners, a checksum ledger
  binds applied files, and one transaction holds the pending batch. Edited/missing
  history and untracked existing databases are refused, never silently baselined.
- `seed/schema/` covers the bundle travel plan, with deterministic LIN identifiers
  and initial link RLS policies. Migration 003 enables RLS across existing collections,
  denying access where policies have not been ported. It closes premature guardian
  insertion and protects all eight permanent link kinds from own-hand withdrawal.
  `seed:provision` creates a fresh restricted LOGIN with a private generated password
  and SCRAM verifier, granting only the initial graph operations. Real PostgreSQL
  tests authenticate with that account and verify privilege refusal. Full authorization
  parity and the sign-in/account lifecycle remain pending. `seed.uid()` is a trusted server session-setting
  seam, not authentication; never expose SQL or owner credentials to clients.
- `seed/backup.sh` publishes completed private database dumps and preserves previous
  backups on failure. It does not back up future identity/media volumes.
- `seed/api/` serves liveness, readiness and bounded public-link reads using its own
  PostgreSQL-only package. The optional Compose `api` profile runs it with the
  restricted credential file and a loopback-only host port. Startup and requests
  reject privileged database accounts or missing RLS. Every query uses a transaction;
  session state is cleared on reuse and failures discard the connection. Optional
  server-only trust configuration verifies RS256 access tokens against pinned public
  keys, issuer, audience, expiry, token purpose and a 15-minute maximum lifetime.
  Explicit issuer-subject bindings select local UIDs; email and UID/role claims confer
  no authority. `/v1/me` returns that identity; `/v1/me/secret-links` reads only its
  own private seats under RLS. No authentication config means public-only mode;
  invalid configured trust fails startup. Only the explicitly ported command routes below are writable; other private routes stay closed.
  Binding/key changes require restart; token-level revocation and the application
  full application login/recovery journey remain unfinished. Real PostgreSQL/HTTP tests cover
  those boundaries and concurrent session isolation.
  `test:seed:docker` builds and starts the image against fresh PostgreSQL 16, verifies
  signed-token/private-seat isolation, private-route and owner-credential refusal, non-root/read-only execution, outage recovery, restart
  persistence and data dump/restore, drives the keeping's two hands on its own node (`seed:backup` held to
  its manifest, `seed:restore` into an empty soil and store, refused where they stand; 2026-11-14), then
  removes its isolated containers and volume.
- `seed/identity/compose.yml` adds an optional self-hosted Keycloak OIDC issuer with
  a separate persistent PostgreSQL database. `seed:identity:configure` prepares a
  realm with exact HTTPS callbacks, code flow with S256 PKCE, five-minute access
  tokens and no password/implicit grant. Its explicit API verifier profile checks
  Keycloak access-token purpose and authorized client as well as existing trust
  constraints. Provider login grants no application membership, staff or keeper role.
  Self-registration and local enrollment can be explicitly enabled; SMTP, TLS and an operator account
  require installation setup. The existing React app still uses Firebase sessions;
  cross-node trust and portable identity linking remain separate unfinished work.
  `test:seed:identity` passes against the real container: discovery, code+PKCE login,
  API identity, ID-token refusal, replay/wrong-verifier refusal, refresh, logout and
  signing-key persistence after restart. This is not a full identity backup/restore drill.
  The issuer's pages wear `seed/identity/theme/lightseed` (2026-11-19): one stylesheet, the mark
  and a favicon over Keycloak's own login theme, mounted read-only and named by the realm
  (`loginTheme`). Appearance only — no template or script is overridden.
- `seed/web` is a separate React sign-in preview. `seed:web:build` requires explicit
  HTTPS application/issuer settings and rejects Firebase modules. It uses the standard
  browser OIDC client with code+PKCE, nonce/state validation and in-memory tokens;
  pending redirect state alone uses session storage. The session service binds the
  local UID through `/v1/me`, clears local state on sign-out/expiry, and rejects stale
  identity/private responses after account changes. Unit tests cover those races;
  the real issuer test exercises the browser library callback protocol. The original
  React application still uses Firebase; this preview is not its replacement and
  has not yet completed a full-browser end-to-end test.
- Migration 004 adds narrow own-profile read/save functions, with public execution
  revoked and runtime execution explicitly granted. These privileged functions use a
  fixed search path and transaction identity; direct `users`/`persons` access stays
  denied. Already bound accounts can create a UUIDv7 person and private profile or
  rename themselves atomically. Per-account locking keeps concurrent saves on one
  LID; existing signing state/history survive. Duplicate person LIDs or inconsistent
  imported identity require review. The React preview has a display-name form;
  signing-key creation and the rest of profile settings
  remain unported. Existing runtime logins need replacement provisioning for the
  new function grants; migrations do not broaden them silently.
- Migration 005 ports public community reads under RLS. The API lists bounded,
  cursor-paginated community documents or looks up one ID, with SQL IDs overriding
  JSON metadata. Invite/closed doors govern joining, not document visibility, as
  in the existing Firestore rules. Runtime provisioning grants SELECT only and
  readiness checks it; existing roles need replacement provisioning. Real database
  tests verify that even accidental DML grants cannot bypass denied writes.
  Migration 006 adds atomic founding, basic keeper edits and membership commands.
  Capacity is serialized; IDs, anchor and birthplace come from the server. Door changes
  and membership share a row lock, departure removes steward authority, and sitting
  keepers must resign first. Generic link withdrawal cannot bypass those protections.
  Authenticated lookups return caller access flags; the independent preview offers
  list/detail, founding, edits, joining, requests and keeper/steward request handling.
  Full settings remain unported; rooted keeper requests arrive in migration 012. These are narrow
  security-definer operations with fixed search paths and explicit runtime grants,
  tested for denied authority, concurrent founding and rollback after a forced failure.
- Migration 007 adds public invitation-token lookup, keeper/steward-only lists and
  atomic mint/revoke/accept operations. Random tokens are capabilities; no direct
  invitation-table grants exist. Revocation is one-way. Acceptance writes membership
  and permanent arrival provenance together; failure rolls everything back. The
  preview exposes invitation management and preserves a pending invite through login.
- Migration 008 records issuer/subject bindings independently of portable LIDs.
  Explicitly enabled enrollment allocates a new local UID under a per-subject lock;
  matching email/UID claims never adopts an existing person. Closing registration
  keeps established enrolled logins; configured disabled subjects are refused, and
  removing an explicit binding still revokes it. Conflicting remaps fail closed.
  The realm generator can explicitly enable registration; SMTP and the matching API
  policy are installation settings. Host-door synchronization, complete account
  management and federation identity linking remain unfinished.
- Migration 009 adds steward delegation/revocation and self-resignation of community
  keepers. The anchor passes to the longest-standing peer (UID breaks ties), never
  disappears; a stray duplicate old-anchor seat is removed. Community locking orders
  concurrent departures; failed transfers roll back seat changes. The preview exposes
  these controls. Migration 012 adds rooted acceptance of keepership requests.
- Migrations 010–011 add tree reads under RLS and atomic planting/basic edits. Public,
  node and private circles have distinct access; a SECRET record stays circle-only
  even if imported with a malformed public visibility. Secret keeper seats are readable
  by the circle without granting power over non-secret trees. Legacy unstamped records
  remain directly readable under the legacy law but are not anonymously listed.
  Planting serializes per-anchor quotas and creates the tree, its Root Vision (only a
  lifetree), and the guarded-tree follow as one transaction. Root Visions inherit birth
  visibility; secret trees create neither public reflection nor guardian link. Genesis
  hashes retain their exact v0 preimages for verification. Basic edits preserve identity,
  validation and chain heads. The separate preview now browses/plants/edits trees;
  beds, media, visibility changes and chain appends remain unfinished; tree invitations arrive in migration 015.
- Migration 012 adds community keepership requests, withdrawal, keeper acceptance and
  decline. Acceptance locks the request and qualifying tree/keeper seat, creates canonical
  keeper and member links, consumes consent and rebuilds the ACL mirror atomically.
  Beds and secret trees never confer outside standing; the qualifying test matches
  `rootsABeing`, including legacy trees. Migration 013 adds keeper offers and recipient acceptance/decline, with pending
  inbox/community pagination. Offers grant no seat before acceptance; a qualifying tree
  is rechecked and keeper/member/provenance writes plus offer consumption are atomic.
  Closed offers cannot reopen. Signed-in reads match the existing collection law.
- Migration 014 adds self-resignation from tree keepership with deterministic
  succession across private and legacy public seats of secret trees. Non-secret trees
  cannot acquire authority from the private ledger. The last keeper cannot leave;
  staff status alone is no keeper seat. Departure preserves tree identity and chain
  heads, removes duplicate departing/promoted seats, and remains private. Generic
  keeper-link deletion is denied; the preview uses the locked command.
- Migration 015 adds tree invitation mint/claim/accept/decline/revoke and bounded
  inbox/tree lists. An open token permits single lookup only while pending and unexpired;
  claiming binds one signed-in recipient. Secret trees accept only private keeper seats
  and never create a public circle community. Guardian acceptance requires an anchored
  living lifetree and applies the validation dial; other non-secret roles create/reuse
  the tree circle and membership atomically. The preview connects inboxes, management
  and share links across sign-in. Full-browser verification remains outstanding.
- Migration 016 exposes bounded public person-name lookup/search through an explicit
  UID/LID/display-name projection. It never reads private user records and does not
  grant direct person-table access. Invitation pickers use this endpoint; complete
  profile settings, public profile pages and portable LID lookup remain separate work.
- Migration 017 forms an existing tree circle once, under locks, through a circle
  keeper or root-tree keeper. It preserves identity, relationships and chain history;
  the root tree supplies normalized birthplace, never a domain claim. Missing or
  secret roots require review. The preview exposes the server-derived formation right.
  Database-only transactions now retry at most twice after explicit serialization or
  deadlock aborts; connection failures and uncertain commit outcomes are not replayed.
- Migration 018 keeps the private account UID/LID mirror aligned with its public
  person when saving a profile. It fills a missing mirror but refuses conflicting
  identities or a private imported LID without its person; name edits cannot rebind
  portable identity. Other profile fields and signing/history data are preserved.
- Migration 019 records immutable local image manifests. Authenticated uploads enforce
  canonical person/community ownership; all image reads are public, matching current
  storage rules. The API strips metadata, bounds image decoding, creates WebP variants,
  and stores hash-checked bytes on a persistent Docker volume. Browser upload transport
  exists. Migration 020 adds authorized ordered tree-picture attachment/removal without
  altering signed growth. Other attachment flows, release/garbage collection and media
  backup remain unfinished.
- Migration 021 adds personal logo/banner references to own-profile reads and writes.
  Published local images are required; public/private identity consistency is checked
  under the same lock as name changes. Clearing a reference preserves stored bytes.
  The preview supports these slots; palettes, inheritance and provider avatars remain.
- Independent graph reads now cover endpoint filters, relation-wide queries, own
  private seats and authorized secret circles. A paginating adapter converts HTTP
  timestamps to the existing Stamp contract and rejects cross-account page mixtures.
  It composes with the shared graph service; generic graph writes and main-app backend
  selection remain incomplete.
- Migration 022 adds narrow graph care writes: own joined/follow edges, own circle
  role withdrawal, and keeper guardian release. Private/secret trees cannot be
  self-followed, duplicate follows preserve tenure, and community role commands
  cannot be bypassed. Keeper/member grants and provenance remain consent commands.
- Migration 023 implements directional community collaboration, recognition, resource
  sharing and coin acceptance. Source keepers control their statement; the reverse
  belongs to the other community. Reciprocity is derived and grants no authority.
  Staff minting respects its named hand; preview reads/writes use the same graph API.
- Migration 024 implements garden placement and withdrawal as `grows_in` links.
  Tree carers use open doors; community door-keepers welcome through any door; staff
  placement follows its named hand. Secret trees are excluded. Links change neither
  the tree document nor read authority, and duplicate writes preserve link tenure.
  Garden-filtered tree lists apply RLS and exclude beds/secret trees; the preview
  displays guest forests and lets tree carers manage placement.
- Migration 025 adds tree keepership requests. An answer atomically creates a
  pending invitation and removes the request; acceptance remains recipient consent.
  Secret requests live in the private ledger, and requesting grants no tree access.
  Existing invitation authority determines which roles a keeper/steward may offer.
- Migration 026 adds keeper-authorized participation markers and RLS-filtered
  participant tree lists. Secret trees cannot enlist; lists exclude beds and secret
  trees. The opaque target reference grants no access or admission and does not
  implement event-capacity reservation; complete event/vision services remain pending.
  Since migration 084 the command refuses a gathering: a tree stands with a vision or a
  community, and a person goes to a gathering (`attends`, ring 2026-12-14).
- Migration 027 exposes visions with author-based privacy and precise newest-first
  pagination. Joining or keeping the root tree does not grant private-vision access.
  Legacy direct reads remain compatible while broad discovery stays restricted.
  Preview reading/joining is available; full vision writing and lifecycle remain.
- [Feature coverage inventory](../seed/PARITY.md) tracks existing server exports,
  Firebase client modules and release evidence. It records gaps, not a reduced scope.
- `src/domain/bundleMerge.ts` plans additive merges and binds each proposal to a
  destination snapshot digest. `npm run node:merge:plan` verifies Ed25519 provenance
  and writes a private offline report. It does not execute an import. The browser's
  existing export ZIP is not yet the complete signed bundle this planner accepts.
- Version-2 independent charters describe PostgreSQL deployment intent without
  Firebase fields. `independentCharterProblem` validates identity and unambiguous
  host assignments; `seed:configure` writes an isolated private configuration,
  public envelope and host list. It neither deploys services nor changes the app's
  backend. The existing Firebase sync refuses version 2 to prevent accidental fallback.
- THE SEAM (2026-11-01): the application imports its service layer as `@backend`; the build
  resolves it to `src/services/firebase` or, in mode `independent`, to
  `src/services/independent` (no SSO door, browser config from the installation's HTTPS
  origins, any Firebase module in the bundle fails the build). `src/services/backendParity.ts`
  proves at compile time that the independent backend offers every name the Firebase backend
  offers; a hand not yet grown is `unported` and refuses by name. The shared types name no
  vendor (Lightseed, Stamp, page cursors). The independent backend's first hands stand on the
  OIDC session and the API below: profile, trees, pulses, visions, communities, the /b/ door,
  media upload. The remaining hands are counted in seed/PARITY.md.
- Before the seam, the application's data, authentication, media and server actions used Firebase directly.
  The existing `Store` interface covers relationships only. Its callers now use
  `services/store.ts`, which selects the graph adapter in one place; the backend-neutral
  `services/graph.ts` assembles open/private tree circles using the existing domain
  law. Views and aggregates no longer import the Firestore graph adapter directly.
  Replacing this adapter alone still cannot migrate the full application.

Merge, backup and migration-source tests run in the ordinary quality gate. The schema
coverage test checks SQL text. `npm run test:seed` separately runs the actual schema
and migration CLI in an isolated PostgreSQL cluster, testing rollback, repeat runs,
concurrency, history validation, non-owner access, secret-seat isolation and identity
cleanup between transactions; it does not yet establish full authorization
parity. The initial API's container startup and restart/data-restore checks pass on
Docker. The independent browser journey, full identity/media/role restoration and
feature parity are still unimplemented; a passing API smoke test is not that release proof.

**Release proof:** on a clean VPS, complete the current user journeys with Firebase
access blocked, including private-data refusal, signing/recovery, concurrent chain
appends, media access and background work. Restart without losing state; restore
database, media and identities into an empty installation; merge an overlapping
export without changing authority or signed history. Required checks include
`npm run check`, PostgreSQL/API authorization and concurrency tests, and the browser
walk against Compose. The delivery sequence lives in `ROADMAP.md`; operational
commands live in `seed/README.md`.

Independent-node vision writes (migration 028) now use a bounded command endpoint:
server-owned birth identity, author, domain and reproducible genesis; row-locked
prose/visibility edits by author or local staff preserve all chain fields. The
preview exposes creation and author editing. Community grounding resolution and
full vision lifecycle/main-app integration remain unfinished (see seed/PARITY.md).

Independent-node vision pictures (migration 029) use the same published local
media as tree pictures, with author/staff checks and atomic ordered attachment.
Pictures stay public; clearing references does not delete bytes or alter chains.
The preview shares upload/reorder/removal controls for both record types.

Independent-node vision release (migration 030) locks and authorizes the record,
then atomically removes it and only the incoming public links allowed by the
existing withdrawal policy. Contribution records, outgoing edges, private ledgers
and media stand. The preview requires confirmation; this does not supply signed
contribution minting or complete original-app integration.

Independent-node signing-key publication (migration 031) binds canonical public
Ed25519 keys to the authenticated UID and consistent saved person identity. First
publication appends lineage and a server-timed anchor event atomically. Repeated
publication preserves epochs, timestamps and frozen state; replacing a key requires
the future rotation/recovery path. Current public identity reads expose only signing
fields. Browser custody integration, complete history reads, freeze, rotation and
witnessed recovery are still unfinished, so signed contributions remain unavailable.

Independent signing freeze (migration 032) checks the observed current epoch under
lock, appends one immutable server-timed event, and changes only freeze state. An
optional suspected-compromise date remains an allegation, not retroactive signature
authority. Public key/event history is paginated; recovery records stay inaccessible.
The preview can inspect and confirm freezing. Rotation, witnessed recovery and
browser key creation/restoration still remain before independent signing is complete.

Independent key rotation (migration 033) verifies old/new Ed25519 signatures in the
API using the existing UID-bound preimage before the restricted SQL apply function
locks and updates the current epoch. Old lineage remains immutable; stale, frozen,
reused-key and repeated-event attempts refuse. The trusted API role is the signature
verification boundary, never a browser credential. Browser key custody and witnessed
recovery remain unfinished.

Independent recovery proposals (migration 034) use a locked, validated freeze boundary
and a candidate Ed25519 proof over the existing recovery claim. The API verifies the
signature before a restricted SQL function appends an open proposal. Account access
and candidate possession never activate a key; it remains frozen. Proposal reads
require authentication. Witness quorum/activation and browser custody remain open.

Independent recovery witnesses (migration 035) bind support to the caller's current
active key and the exact candidate claim. Identity, proposal and initiation/rooted-tree
eligibility facts stay locked through signature verification and append. Retries do
not rewrite receipts. BED/SECRET trees grant no outside standing, including through
anchor ownership (the Firebase helper's anchor query omits that filter; review remains).
Quorum activation, witness-list reads and browser custody are not yet complete.

Independent recovery activation (migration 036) re-verifies candidate/witness proofs
and requires three distinct eligible current witness UIDs. Identity, proposal,
witness records and eligibility facts remain locked across verification and apply.
Activation appends a fresh key/recovery event and updates the identity/proposal
atomically, preserving every prior receipt. This is an account-based quorum, not
proof of three physical people. Browser custody, witness-list reads and original-app
integration remain unfinished.

The independent preview now supports first-key device custody: 24-word backup
confirmation, public-key publication, matching-phrase restoration and publication
retry. Origin-scoped IndexedDB stores non-extractable CryptoKeys keyed by UID, stable
person LID and public key; seeds/phrases never enter storage or API requests. Device
keys are saved before publication and checked by signing a disposable challenge.
Account/person changes cancel pending gestures. A real browser reload verifies
persistence and export refusal. Browser rotation now keeps both keys and its signed
retry receipt before publication, requires backup of the replacement phrase, resumes
the same event after reload, and reconciles a lost success response against the
current public key. Migration 037 exposes bounded authenticated witness receipt
pages with an explicit field projection. Receipt counts do not establish quorum:
activation still checks current distinct accounts, eligibility and signatures.
The preview now also keeps recovery candidates before proposing them, restores the
candidate phrase against a verified proposal, requires witness review of the account
and replacement fingerprint, and checks local candidate possession before activation.
Lost proposal/activation responses reconcile against stored proofs/current identity.
This does not replace the server's quorum or eligibility checks. Full OIDC browser
custody journeys and original-app integration still remain.

The independent Docker build now compiles the existing pure chain laws through
`seedChainRuntime.ts` into a standalone module. Build dependencies stay out of the
runtime image; the compiler refuses non-domain imports. This avoids a new semantic
mirror for independent minting. Migration 038 now appends tree/vision blocks through
those laws while locking standing, signing identity and bearer head. Current-key
proofs bind normalized content to the observed head; the canonical sealed block,
head and care/watering effects commit together. A partially imported published
identity cannot fall back to unsigned minting. Migration 039 adds direct and precisely
paginated pulse reads under row-level access rules. Addressed messages remain private
even if imported visibility says public; query filters confer no authority. The
separate tree/vision preview displays visible history, omits private-message types,
and checks individual content hashes. It does not yet verify full chains or key
lineage. A separate preview form now prepares signed text growth and tree watering
with the current device key. Review inputs are copied and submission consumes the
attempt even if its response is lost; no automatic re-signing or replay occurs.
Service tests cover signature bytes, account changes and uncertain responses. Real
authenticated API tests accept the device service proofs and reject stale heads and
unauthorized authors; a separate browser fixture checks the form and device key.
Complete OIDC browser mint journeys, other block forms, original-app integration and
offering/alignment twin mints remain unfinished. Offering acceptance now has a shared
compiled judgment and reciprocal-record builder plus a tested server seal-preparation
helper. Migration 040 adds paired-head/lifecycle atomicity with ordered bearer locks,
current standing checks and an answer written in the same transaction. Concurrent
acceptance and late-write rollback are exercised against PostgreSQL. The authenticated
acceptance endpoint now takes only the offering ID. Migration 041 restricts paired
record reads to viewers allowed to see both named bearers, or the exact recorded
agreement parties/staff. Private tree guardianship alone does not admit the record;
recorded parties retain access after bearer removal. This closes the existing
Firebase twin-label disclosure discrepancy without rewriting either sealed record.
The preview now lists visible offerings, reloads before acceptance review and requires
explicit confirmation; uncertain replies are not replayed, and refresh reconciles the
answer. A synthetic browser fixture verifies that flow. Migration 042 and the API now
create offerings with protected birth proofs and a private recipient reach in one
transaction. Current source/bed authority, target visibility and published pictures
are checked under locks; private referenced beings require a private listing.
Recipient carers can read addressed private offerings. Birth verification preimages
stay in a separate table without runtime read grants, preserving prior private text
across later listing edits. Migration 043 supplies edit/pause/withdraw/decline commands;
accepted words and all birth proofs remain unchanged. Answers serialize with acceptance
and recipient standing is checked when declining. The preview has pause/reopen,
confirmed withdrawal and recipient decline, including for paused offerings.
Creation/edit forms now use paginated named choices, permission-filtered source/bed
lists and local picture uploads. Private referenced beings make creation drafts private;
editing preserves immutable references and unchanged imported pictures. Synthetic
browser tests cover creation and retelling. Mail/push delivery, protected proof export,
imported-picture fine-grained editing, original-app wiring and complete OIDC browser
journeys remain unfinished.


Independent alignment commands (migrations 044–045) now derive the receiving account
from the matched pulse's author, including delegated stewards. Proposal creation checks
source authority, readable matched pulse/target and current target standing; optional
initiating pulses must belong to the proposer and source tree. Negotiation reads and
notes are private to recorded participants, with governed staff read access. Only the
named recipient can reject or accept. Acceptance locks the proposal and ordered tree
heads, rechecks both people's current standing and appends reciprocal canonical records
with both head updates and the final answer in one transaction. A same-tree proposal
cannot append twice to one head. Notes stop once answered; rejection races with acceptance
so only one answer wins. No participant signature or light transfer is invented.

The original Firebase alignment path exposes proposals publicly and does not recheck
both carers at acceptance. The independent path deliberately tightens these boundaries.
Its sealed record shape retains the existing public label, but restrictive read policies
require ordinary viewers to see both named trees; the exact recorded parties retain
both records after bearer removal. Unit, PostgreSQL and authenticated HTTP tests exercise
these boundaries, concurrency and rollback. The session command and preview now support named tree/pulse selection, private notes,
explicit answer reviews and refresh after uncertain responses. A disposable browser
fixture verifies proposals, notes, acceptance, rejection and lost-response reconciliation.
Original-app integration and complete OIDC browser journeys remain unfinished.

Independent event duplication (migration 046) copies the existing gathering frame
and place/visibility, not its date, into a fresh standalone event, with the duplicator as author.
Current author, community keeper or staff authority is checked under locks. The new
event, protected legacy birth proof and permanent `descends_from` link commit together;
participation, social counts, signatures and formed-circle state are not inherited.
No tree head moves. The original event remains unchanged. API/session commands and
PostgreSQL tests cover authority, privacy and failure rollback. Migration 047 now creates standalone and keeper/staff-authorized community events with
protected birth proofs, scoped visibility and published pictures. Author/current-keeper/
staff edits preserve identity, lineage, original seal and proof. An unplaced event can
be adopted once by the keeper of its own domain community, never moved elsewhere.
Shared span/link laws validate content; omitted edit pictures preserve imported references.
Chain-bearing records refuse standalone edits. Migration 048 enables event-circle
formation and gathering through the same API: current host authority, the captured
people who went (their `attends` links, since migration 084) and lineage bindings are locked
and rechecked. The shared node-capacity
lock prevents competing foundations exceeding the cap. Community, member
links and lineage memory commit together; repeated asks reuse the circle. New circles
have an invite door. Membership is the former's gift, not the consent of those who went; members
may leave and an explicit later gather may add them again. PostgreSQL tests cover
concurrency, capacity, authority loss and rollback. Browser controls, event deletion
policy and original-app integration remain unfinished.

Independent portable-name lookup (migration 049, `GET /v1/beings?lid=…`) reads
indexed source records under the runtime's existing RLS. Trees, visions, communities,
pulses and public person identities return only kind/local ID/LID. Hidden records and
missing records have the same response; multiple visible matches require review.
It does not expose private accounts or silently repair conflicting identity. Source
indexes do not become an identity registry: immutable bindings, global collision
audits, backfill, Light Houses, cross-node lookup and original `/b` navigation remain.
PostgreSQL and HTTP tests cover privacy, collisions and pooled-account isolation.

THE DOCUMENT DOOR (migrations 050–053, 2026-11-02). Instead of one SQL command per
client hand, the independent node grew one generic, RLS-governed document API: `GET
/v1/docs/<collection>` and `POST /v1/docs/command`. The law of `firestore.rules` is
translated collection by collection into SQL rule functions (`seed.rule_<collection>` with
the five Firestore actions), the row-level SELECT policies call the same `list` rule, and
`seed.doc_write` locks the row and applies the Firestore-shaped patch (server time, delete,
array union/remove, increment, dotted keys, set-merge, optimistic `expect`). Writes by an
anonymous hand are allowed to reach the door; the rules decide. Records that never travel
(push subscriptions, bed holds) live in the `seed` schema; the stays occupancy mirror is a
trigger that refuses a double booking — since migration 077 over the stay's whole UNIT
(`seed.stay_unit`: a private room, a double; ring 2026-12-10, `src/domain/bedUnit.ts`).
With this one door some two hundred client hands
were ported mechanically and the application's Firebase-free bundle runs against a local
Compose node. `tests/seedDocs.test.ts` holds the registry to the SQL map and the travel
plan; `tests/seed/documents.postgres-test.ts` proves the refusals through the API.

THE ORGANS (migration 054, 2026-11-02). The server hands of `functions/src/index.ts`
that moved light, took back a head, lent staff hands, ended an account or proved a domain
are grown as context/apply pairs the API drives — facts read under locks, the pure law from
the shared domain bundle (`domain/light` now carries the mint's judgment itself, mirrored by
the functions and held equal in `tests/mint.test.ts`; `domain/spend`, `domain/unmint`,
`domain/doors`, `domain/domainVerification`), one apply in the same transaction. The
decision seal is re-verified on server ground signature by signature before the commons
moves. DNS is observed outside every transaction and re-checked under the lock before the
server-only mark is written; face doors are named by the installation (`SEED_FACE_DOORS`)
and granted by the steward. The account's departure is one transaction: the last spend to
the heir through the prism, every record, the login binding. The node's keeper is appointed
by the installation (`seed:keeper`), never by a public first-visitor claim.

THE AI ORGAN (migration 057, 2026-11-03). A model is reached on a hand's behalf through one
organ (`seed/api/ai.mjs`, `POST /v1/ai/command`): the shell sends the transcript and the
voice (the words are the domain's, `domain/aiPrompts`, shared by both backends), the node
decides WHOSE KEY answers — a credential kept for the hand or for a place it belongs to
(`seed.credential_take`, opened in the API for one call), else the node's own key, which is
a member benefit (`seed.ai_gate` → `domain/aiRequest` nodeAiRefusal: staff, the dial, a
validated membership) counted by the day in `seed.usage` (21 texts, 3 pictures) — and asks
the provider's own SDK outside the transaction (`seed/api/aiRails.mjs`). A kept key rests in
`seed.provider_credentials` as AES-256-GCM ciphertext under the installation's
`SEED_CREDENTIAL_KEY`, bound to its row name; a dump yields nothing, no route returns a key.
Provider failures speak by name (`ai_key_rejected`, `ai_rate_limited`, `ai_failed`).

THE CLOCK (migration 058, 2026-11-03). The independent node keeps its own rhythm: a ledger of
jobs (`seed.clock` — due moment, lease, last outcome) the API process takes every minute
(`seed/api/clock.mjs`), each run settled at the next due hour the law computes in the
installation's zone (`domain/clock`; the origin's hours, Europe/Brussels by default; one run
alone holds a job; a job slept through runs at the next tick, once). THE THIRST
(`domain/thirst`, on the shared `domain/watering` law): every scheduled tree past its due
moment is marked overdue and, once a day, asks its circle through its principal with its own
face — the standing ask rewritten while it stands, else a new reach in the guardians' thread
— the outbox carrying it to the courier where the mail organ is grown. THE LEAVES
(`domain/stayLeaf`): every completed stay becomes a leaf on its bed's chain, the origin's
record field for field, sealed with the canonical hash and applied under the bed's lock
(`seed.stay_leaf_apply`, a moved head refused). The planting caps are enforced at the insert
by the soil itself (`seed.tree_caps_on_insert`), through any door.

THE FACE OF THE NODE (migration 059, 2026-11-03). What the independent node says to whoever
stands at it without signing in — the origin's four hosting-rewrite functions on this soil
(`seed/api/face.mjs`, the law in `domain/facePage` with the shared `domain/facePreview` and
`domain/faceEvents`; the edge proxies `/b/*`, `/face/*`, `/sitemap.xml` and `/faceEvents` to
the API). The being card hands everyone the built shell — mounted read-only beside the API,
never fetched over the network — with its head meta swapped to a PUBLIC being's own name,
words and picture: the being read as a stranger reads (the runtime role under the row
policies, no session) and the origin's card gate on top; anything else is the unmodified
shell, never a leaked name. The face picture is a small JPEG the node makes once from its own
media or from a foreign https picture behind an address guard (no loopback, private or
reserved address, no redirect followed) and keeps beside the media. The sitemap lists the
explicitly public. The face feed speaks a cradle's public and node gatherings to its mother
site through the shared feed law as the last gate. Should the API fall silent, the edge
serves the plain shell itself. Still refusing by name: the one-time Firestore backfills,
cross-node SSO, picture release, the issuer's own sign-in hands.

THE SHELL WEARS THE CHARTER (2026-11-03). The independent build (`npm run build:independent`)
takes the installation's own charter — `SEED_CHARTER`, the `node.json` seed:configure wrote,
the same file Compose mounts for the API — and builds the shell AS that node: title, card,
structured data, web manifest, `robots.txt` (naming the node's own sitemap) and the public
envelope at `/.well-known/lightseed.json` are derived from it in `domain/charter`; the
application origin (`SEED_WEB_ORIGIN`) must be a host the charter answers at; and the client's
`config/charter` reads the charter at run time (`SEED_NODE_CHARTER`), so share links, the
newsletter's home domain, the keeper's seat and the push public key are the node's own. The
bundle carries no trace of the origin: the checkout's `charter.json` is loaded empty into it,
the Firebase client environment is not defined there, the Firebase preconnects are stripped.
Not grown: a face host's front door (`/` at a face's own domain) still wears the node's card.

THE RELEASE OF A PICTURE (migration 060, 2026-11-03). The origin's `releasePicture` on this
soil (`seed/api/pictures.mjs`, `POST /v1/media/release`), in the one organ pattern: the API reads
the facts under locks (`seed.picture_context` — the manifest, the holder's document, the actor's
standing: a community's anchor or a keeper, the person themself, staff — the holder the law
named held to the path's own by the soil), asks the shared law (`domain/pictureRelease`: only
the appearance seats, never what a chain binds; `docReferencesPicture` in both forms the node
writes a door, raw and URL-encoded) and takes the manifest (`seed.picture_release`). The files
are content-addressed and shared by every manifest naming the same bytes, so a release never
unlinks: each hash becomes an ORPHAN mark (`seed.media_orphans`), and the SWEEP frees a file
only when no manifest names it any more, under the hash's advisory lock in the transaction that
lifts the mark — right after the release for its own hashes, and nightly as the clock's third
job `sweep` for what a disk's refusal or a crash left behind. A publish takes the same lock
(`seed.media_publish`, `seed.media_lock`) and the API checks a manifest's files still stand under
it before the insert, encoding the bytes once more when a sweep took them first: a publish and a
sweep of the same bytes never cross. The independent `uploadImage` now passes the shared
darkroom (`utils/photoEncode`) and names the stored picture by its bytes, as the origin's hand
does — before this ring the extension-less paths the appearance seats ask for were refused by
the store, so no logo, hero, gallery or page picture could be dressed on this soil.

THE ORIGIN LEAVES (2026-11-03). The first node's Firestore soil leaves by the same travel plan,
as the same sealed bundle, that `seed:export` writes from a PostgreSQL node
(`scripts/export-origin.mjs` by `domain/originBundle`): one read-only transaction at one moment,
every collection the crossing map knows and the subcollection groups it names, values in the shape
the soil stores (moments as UTC strings with six fractional digits), and the head signed by the
origin's own version-1 charter (`domain/crossingCharter`: each charter answers for its own
soundness, since the head carries only the nodeLid and the domain). What cannot travel is named,
never dropped in silence: a collection the plan never named stops the export until the hand leaves
it knowingly; a record the landing law would refuse (a link without a version-7 lid) and a block
whose chain does not meet (the debris of a deleted being, pruned by the far side's own closure law
to a fixpoint) are refused unless left behind by name; and the hand verifies the sealed bundle
itself. Beside the bundle travel the census of identities (each uid bound to itself with its
person LID — signed history is never renamed) and what stayed, including the ghosts the far side
will refuse until the origin mends them. The first real census (815 records in 28 collections)
found the soil's own debts: five blocks whose chain does not meet, two shelter links wearing
version-4 lids, five persons wearing two true names, thirteen whose account carries no name while
their person does, two departed accounts still named by their traces, and a node-held credential
the census had mistaken for a person (`credentialHolderUid` is dual-typed and left the automatic
census). The binding ceremony — explicit login rows written by the installation before the
import, and departed uids whose traces travel as names — is the next ring.

THE WORLD OF A COMMUNITY (2026-11-03). One community leaves a node by the same bundle law
(`domain/communityCrossing`, `--community` on both exporters): its circle whole, everything a member
anchors with whole chains, every being placed at it by its place of record (resolved through the
charter's faces and the hand's own aliases), what belongs by field, every edge whose both ends
travel, and the public person record of everyone named — a guest tree stays home, and what reaches
outside the circle is named as left. The same day the origin's fossils were swept at the keeper's
word (`scripts/sweep-fossils.mjs`, a dry run unless told otherwise): the 2025 `organisations`
collection, the stale index entries, the debris of deleted beings and the records under deleted
parents removed; thirteen accounts named with their person's lid; five persons given one name, the
one `persons` carries, the index re-pointed.

THE LAYERS OF THE API (2026-11-03). From the door inward: HTTP (`seed/api/server.mjs`) → services
(the organs: orchestration and refusals by name, the pure law asked between the facts and the apply,
no SQL) → repositories (`seed/api/db/*.mjs`: every SQL statement, the session and the transaction,
PostgreSQL's own) → the pure domain. A service asks a repository for facts and hands it what the law
allowed to apply, inside one session the repository opens as the hand, so the organ pattern of
migration 044 stays whole across the seam. The pictures organ was the pattern, and the same evening
the rest followed: twenty repositories under `seed/api/db/` (the session and the readiness, then one
per feature) hold every statement the API speaks; the doors the HTTP edge calls stand in
`seed/api/node.mjs` with no statement in them (`database.mjs` keeps the old name by re-export);
the organs reach the soil only through their repositories. The crossing alone keeps its own
statements, being the owner's ceremony and not a door.

THE FACES OF THE NODE (2026-11-03). The edge answers at every face host (`SEED_FACE_HOSTS`), and
the front door — `/` and `/index.html` — is the API's: at a face host the shell wears the card of
the community that wears the host — a steward-granted alias or its own DNS-verified domain, never
a domain merely written into a record (`seed.wears_host`, migration 063; the mail voice and the
face feed answer by the same predicate) — (`domain/facePage` `faceDoorCardOf`: the origin's
words and picture rules, the host as home), where the origin bakes one per face at deploy; at the
application host, or at a host the node does not serve, the plain shell; and the plain shell stands
in whenever the API is silent. A face host is also a host the shell may sign in at: the realm's one
client lists every origin (`domain/seedIdentity` takes a list), the build names them from the
charter's hosts (`domain/seedBrowser` origins), and the shell returns to the face it stands at —
the node's form of the origin's cross-host SSO: one realm, one session at the issuer, a silent
second sign-in at the next host, no token minted by the node.

THE MEDIA CROSSES (2026-11-03). Between nodes the pictures a bundle's records name travel in a
sidecar beside it (`domain/mediaCrossing`, `--media` on `seed:export` and `seed:import`): the
content-addressed files, one per hash, and their manifests, with the manifests' census sealed into
the head so the custodian's seal covers them; on the far shore every file is held to its own name
before anything lands, the files land in the store first, and the manifests land in the records'
transaction — a manifest never names a file that is not there. What is named but not held is named
as left; what is held but not named stays an orphan on both shores. The origin's pictures are URLs
into its own storage and do not travel this way.

THE KEEPING (2026-11-03). What a whole node is made of, kept in one owner-only directory under one
manifest (`domain/seedBackup`, `seed:backup`): the database (the soil whole), the media (the
pictures by hash), the identity (the issuer's own database: the realm and every login) and the
configuration (environment, charter, trust file, runtime secrets), every file named with its size
and sha256, the migration the soil stands at and the commit of the hand. The other hand
(`seed:restore`) holds the backup to its manifest before anything is written, looks at every place
and refuses as one report if any part would land where something stands, then lands each part
only there: an empty database (one transaction), an empty store or directory, an empty issuer
database, a configuration file not already there; a part that stands is left out by its flag, so
a halted restore is finished, never redone over itself. The custodian's key never enters a backup; the crossing remains the signed,
mergeable form of the same story.

THE LAST HANDS (migration 061, 2026-11-03). The thirteen hands that still refused by name are
grown, and the parity count is zero. The origin's five provider hands are the realm's own doors
reached by a redirect (`domain/issuerDoors`: an identity-provider hint, a login hint, the
registration endpoint beside the authorization one, a required action for a verification mail, the
realm's forgotten-password page) — the shell never carries a password, never sends a mail, never
decides an identity. The seven one-time Firestore sweeps are the keeper's own audits and repairs
(`POST /v1/repairs/command`, a service over a repository in the layers above) with the origin's
names and report shapes: visibility and type casing mended, chainless visions given their genesis
by the shared chain law, nameless records named from their birth, legacy sync blocks stamped with
the alignment the one law names, the index audited for the nameless and for one true name on two
beings; every statement judges the keeper, every run is idempotent, a sealed block is never touched.
`claimSuperAdmin` answers no by the node's law: the keeper is appointed by the installation.

THE BINDING CEREMONY (migration 062, 2026-11-03). The installation's reviewed bindings (the auth
trust file: issuer subject → local uid) become durable rows when the API boots (`seed.bind_explicit`),
not only when a person's first token arrives — so a crossing lands a person before they have spoken
here. A row standing under another uid is never relinked: the conflict is logged, that subject's
tokens stay refused; a self-enrolled login the file now names is affirmed as explicit. And a uid the
records name but no person carries — an account deleted at the origin, its traces standing — crosses
as a NAME when the identities file vouches it departed (`departed: true`, `domain/bundleMerge`): no
person on either side, no login bound, else the vouch is a conflict. The ceremony before a crossing:
one login per person at the issuer, the subjects named in the trust file, a restart, the identities
file reviewed, the import.

THE ENROLLMENT AT SCALE (2026-11-14). One login per person at the issuer, for a whole census, before
the crossing: `seed:identity:enroll` reads the exporter's `identities.json`, the bundle's `users`
records (the address and the name the origin knew) and the installation's trust file, and the law
(`domain/seedEnrollment`) says which accounts the issuer must make (enabled, address unverified, a
password to set at first sign-in), which standing accounts the trust file must bind (matched by
address — the issuer keeps one account per address), and what stands in the way: a shared address, a
subject or a uid the file already binds elsewhere (never re-pointed), a person without an address; the
departed get no login. With `--apply` the accounts are made through the issuer's administration API
and the trust file after the ceremony is written beside the given one (owner-only, never overwriting)
for the keeper to review, move into place and restart — the boot then binds every row (THE BINDING
CEREMONY). The issuer never learns a uid: the trust file is the one binding. Proven against a
disposable issuer in `test:seed:identity`.

WHO WEARS THE ORIGIN'S DOORS (2026-11-14). The origin's twin of `seed.wears_host`: `domain/communityDoor
chooseCradle` over `domainVerification.hostWearingOf` ranks the communities claiming a host — a
DNS-proven domain, then a steward-granted alias, then (at the origin still) the eldest bare claim,
never the query's first hit — and answers in every place the origin asks: the face-og bake
(`scripts/face-og.mjs`, reading the law from the generated domain and warning at each deploy when a
face is worn by claim), the functions' `cradleAt` (the ray's home, the mail's place, the face feed;
mirrored in `functions/src/cradle.ts`, held equal by the root test), the client's host lookup and the
invite's host node. `claimsAnswer: false` is the node's strictness, one option away once the faces'
proofs stand.

THE MAIL ORGAN (migration 056, 2026-11-03). Letters leave the independent node through one
organ (`seed/api/mail.mjs`): the hands (`POST /v1/mail/command` — a system letter the node
composes from plain words in the voice of its place under a daily quota, the letter of a
place fanned out one per subscriber with its own unsubscribe door, the sender's own delivery),
the public doors (`/v1/invite-requests`, `/u/<token>`), and the EFFECTS of a request's own
write — a reach's notice and push knock, a join request's knock on the keepers, the first
profile's welcome — which triggers leave in `seed.outbox` and the courier composes from facts
the context functions read, lands as letters in one transaction, then carries over SMTP with
the law's patience (`domain/mailLetter`). An accepted network invitation mints its links
inside the acceptance. The words of every letter are the domain's (`mailLetter`, `mailVoice`,
`newsletter`, `push`); the sender is the charter's (`SEED_CHARTER`); the couriers are the
installation's secrets. The address a login carries is remembered only when the issuer
verified it, and never matched as identity.

THE CROSSING (migration 055, 2026-11-02). `seed:export` reads every travelling
collection through the crossing's map (`domain/seedBundle`: one closed map from the travel
plan's signatures to the soil's tables), builds the charter head and census, carries the
beings index as a computed witness, and the custodian seals the manifest with an Ed25519
key kept outside the node; the public anchor is written beside the bundle to travel by
another road. `seed:import` verifies structure and seal, plans the additive merge with the
shared planner inside one serializable transaction under the crossing's advisory lock — the
lock taken on the SESSION before the transaction opens (2026-11-14), so a second hand arriving at
the same moment waits and then reads what the first landed, the same bundle landing once and two
bundles both landing — and with `--apply` lands every planned record in that transaction or
nothing, remembering the crossing in `seed.crossings`. Local authority (`admins`, `config`) never
merges. An identity is anchored on the far side by a person record carrying the same LID, or by a
login the installation bound to that uid by reviewed configuration — the planner's `loginBound`,
set by the executor from the node's own bindings, never by the operator's file. The pictures
travel beside the bundle (THE MEDIA CROSSES), the logins are made for a census (THE ENROLLMENT AT
SCALE). Not carried: the origin's pictures (URLs into its storage — a storage migration).

## Layers: the dependency direction

**The two soils keep step (ring 2026-11-17).** The origin (Firebase) and the independent node
(`seed/`) offer the same functionality. A feature is not finished until it stands on both: the
law once in `src/domain` (compiled by the functions, bundled into `seed/generated`), the origin's
hand in `functions/src` and its rules, the node's hand as a migration in `seed/schema`, a
service and repository in `seed/api` and a command the shell speaks through
`src/services/independent`, with the same names in `@backend` (`services/backendParity.ts`
holds the two surfaces to each other at compile time), the same refusal keys, and tests on both
(`tests/rules`, `tests/seed`). `unported()` and a "not ported" row in `seed/PARITY.md` are debts
to burn down, never a resting state for new work.

```
domain/     pure rules, no backend, no React: ALWAYS testable (tests/ mirrors it)
adapters/   implementations of the graph Store port (Firestore today)
services/   store.ts selects the graph adapter; graph.ts assembles tree circles;
            Firebase aggregates (barrel: services/firebase.ts) + weather, refreshBus
hooks/      session (useLifeseed → SessionContext), feeds, facts, visible-lightHouses
components/ the faces, one folder per being and nothing loose beside them (ring 2026-11-19):
            ui/        the kit: shapes with no being in them (Modal, Switch, SettingRow,
                       EmptyState, Field with the form skin, DetailPage, Loading, Picture, Icons …);
                       the Modal pins its decisive row beneath the scrolling body and asks
                       before a form with pending changes closes (ring 2026-12-14)
            sections/  the shared Being anatomy (BeingProfile + the 8 organs)
            app/       the conductor's own limbs (navigation, dashboard, main content,
                       overlays, being detail, footer)
            modals/    the doors that open over any page (plant, mint, offer, sign in, keys)
            lifetree/ vision/ event/ pulse/ lighthouse/ beds/ offerings/ covenant/
            community/ profile/ intelligence/ inspiration/   each being's own face: its
                       card, its profile, its panels
            forest/ pathway/ about/ landing/ appearance/   the map, the Light Path, the
                       node's own pages, the theme editors
pages/      tab-level shells; App.tsx is the single conductor — composing hooks/use* seams
            (overlays, modal doors, host node, door arrivals, carrying), not holding them
```

New logic starts in `domain/` with a test. UI reads domain truths; services carry
them; nothing in `domain/` imports upward.

**The direction is held by the gate (2026-11-14).** `eslint.config.js` refuses: an import in
`domain/` of anything outside it; a Firebase package named anywhere but `services/firebase`
(and its two declared doors, `sso.ts` and `adapters/firestore.ts`); and a face (`components/`,
`pages/`) importing a `@backend` value by its own hand — a face reaches the backend through a
hook. The faces that still do are listed in `eslint.faces-ratchet.mjs` (77 on the day it was
written): that list only shrinks. What both backends must know alike (`NON_FEED_PULSE_TYPES`,
the walk's `REL_ENDPOINTS`, the digest size, `wateringPatchOf`) lives once in `domain/`;
`tests/oneLawTwoBackends.test.ts` refuses a second copy in either service layer.

**Functions compile the domain itself (2026-11-14).** `functions/tsconfig.json` has `rootDir: ".."`,
so a server module imports `../../src/domain/...` and the build emits both under
`functions/lib/` (`main` is `lib/functions/src/index.js`; `gcp-build` is empty so the cloud
builder uses the uploaded `lib` and does not try to rebuild without the domain). The former
hand-kept mirrors — birth, chain, light (`mint.ts`), spend, offering, charter, doors, event
circle, face feed and preview, mail voice, key epochs, the LID index, the cradle and the rest —
are now re-exports; where older text in this file or `BRIDGE.md` says "mirrored in
`functions/src/…`", read "re-exported there". Still the server's own, by design: what needs a
server secret or `node:crypto` (`ed25519.ts`, `credentialCipher.ts`), the counting of a
decision's signers over server-read facts (`decisionSeal.ts`, which signs with the domain's
payloads), `uuidv7` in `mint.ts`, and one remaining mirror, `publicName.ts` (its domain source
reaches a `.mjs` module the functions compiler does not take).

## The collections (see /model in the app: the crystal)

`persons` `users` `admins` `config`: identity & account. The public, server-owned
`config/dataAuthority` singleton names the portable LID of the node governing
this backend (`version: 1`, `nodeLid`); browser clients cannot write it. A
person's signing history lives below `persons/{uid}` as append-only `keys` and
`keyEvents`; `keyRecoveries/{id}/witnesses/{uid}__{epoch}` holds the social recovery
proof, while the person doc names only the current epoch and active/frozen state.
`lifetrees`: the seed beings; chain fields frozen; provenance (`plantedAt`+coords); `anchorUid`
(the never-empty keeper seat — ring 2026-09-30; keepers are equal, `keeper` links beside it).
`pulses`: one ledger for growth/care/events/decisions/reaches/offerings; an offering may carry
`offeringAppreciationLight` (suggested after-gift, never admission) and, server-written, the light
SUSPENDED at it (`offeringSuspendedLight`); a purchase decision names its `spend` at birth (frozen).
`gifts` / `spends`: the ledgers of light that MOVED (ring 2026-09-30) — server-only, like `rays`.
`memberships` / `membershipPayments` / `membershipRail`: THE PAID MEMBERSHIP (ring 2026-12-13,
`domain/paidMembership`) — all three server-written only. `memberships/{communityId__uid}` is a
standing (level, status, the year's end, whether it renews); `membershipPayments/{invoiceId}` one
record per paid invoice, kept with its community. A standing is read by its member, the
community's keepers and staff; a payment by the community's keepers and staff. `membershipRail/{…}` holds the payment rail's own ids (whose page, whose
subscription, the rail's customer for a being) and is read by no client. `config/membership` is
the node's plan (world-readable, staff-written). None of the four crosses to another node
(`domain/bundle`: excluded) — they rest on this node's payment account. Money here is euros on
the rail; it is not light, and no light record refers to it.
`links`: the LIN: `from__rel__to`; rels: guardian, keeper, steward, observer,
member, joined, participant (tree→vision or community), **attends** (person→event, ring
2026-12-14), join_request, **rooted** (Light House→tree),
**shelters** (Light House→community), **invited_by** (newcomer→community; append-only
provenance, grants nothing; see domain/communityDoor), and the first **Interbeing Matrix**
attestations (`collaborates_with`, `recognises`, `shares_resources_with`; community→community),
**descends_from** (a copied event→its original; server-minted only, never deleted; the lineage's
one truth, `domain/eventLineage`).
Doc id MUST equal `from__rel__to`
(rules bind it: authority is resolved by path, so an unbound id would be forgeable).
ONE NAME, ONE BEING (mend 2026-12-12): the `to` of a `keeper` or `steward` link is a bare id, read
for a tree and for a community alike, so the two never share one. Guaranteed now: a tree is
refused at birth under an id where a community stands, and a community under an id where a tree
stands, from every client hand, staff included, one batch bearing both too (`firestore.rules`
`noCommunityUnder` / `noTreeUnder`, asked with `existsAfter`; the node's trigger `seed.one_name_one_being`, migration 080, which binds every
hand and a rename too). Not guaranteed: what was born before the mend (read by
`scripts/audit-shared-ids.mjs` on the origin, by the migration's warning on the node; nothing is
mended by either); the origin's server hands are not asked (they mint fresh ids); and a link
still does not say which kind it points at. Tests: `tests/rules/firestore.rules-test.ts`,
`tests/seed/documents.postgres-test.ts`.
`secretLinks`: the SECRET CIRCLE (ring 2026-10-02, `domain/secretTree`): a secret tree's keeper
seats — the same link, the same id — in a ledger read only by that tree's circle and written only
by the server (`acceptTreeInvite` mints, `resignTreeKeeper` lays down). Every "does this hand keep
this tree?" reads both ledgers (rules `isTreeKeeper`, server `secretKeeperRef`, shell `linksToTree`).
`visions` `communities` (bearing the **door**: open/invite/closed) `lightHouses`
`stays` `alignments` `supports` (server-only)
`intelligences` `personas` `memories` `providerCredentials`: the intelligence commons (`authorId`
on the made things; a credential has a `holderId`, never an owner).
`networkInvites` `communityInvites` (shareable /i/ door keys; revoked, never deleted)
`treeKeepingInvites` `communityTreeInvites` `inviteRequests`.

## Rules philosophy

Queries must be **provable**: list queries carry the constraints the rules demand
(visibility filters for the signed-out, `hostUid`/`participantUids` for inboxes).
Vision lists are a source-level union: public visitors query `public`; signed-in
viewers query `public` + `node` (until node membership becomes real) and merge
their own author-scoped records; staff may read the field. The rules deliberately
keep absent-visibility compatibility for a direct `get`, never for an
unconstrained `list` that could sweep private records.
Fine-grained gates live as pure domain functions (`canViewTree`,
`canViewLightHouse`, `canView` for pulses) mirrored by the rules; overlay updates
are constrained to exact key sets via `diff().affectedKeys().hasOnly(...)`.
Deterministic link ids make ownership checks O(1) (`exists(links/uid__rel__id)`).
Love is stronger than an overlay-key fence: rules couple the private `loves/{uid}`
slot to exactly +/- one on the parent's tally with `existsAfter` / `getAfter`, in
the same transaction. Neither slot nor count may move alone; pulse slots are
own-slot private too. The love-update branch repeats the parent's visibility gate,
so a known private id cannot be touched as an existence probe. Love has no economic
side effect: neither the being nor pulse path mints a token, ray, balance or reward.

## Flows worth knowing

- **Backend authority and the crown**: `config/dataAuthority` states which node
  governs this database. The shell compares its `nodeLid` with the hosting
  community's own LID and derives the last menu name without hostname inference:
  a different LID is **The Host** (a community domain on its parent node's data);
  the same LID is **The Node**, or **The Hub** when that community chooses public
  reflection. Missing or malformed authority makes no claim and remains
  **About**. The record is public so a signed-out visitor receives the same truth,
  but server-owned so a community cannot click itself into sovereignty.
- **Domain scoping**: every domain community begins scoped. Only an explicit
  `community.reflectsPublic == true` opens its authority backend's public forest;
  absent and false remain closed. Feeds carry this choice as one query signal:
  a domain means `domain == community.domain`, while no domain means reflection.
  No hostname inherits a data role. The seed-shell aliases remain for branding
  and local-development behavior only. A Host may reflect without becoming a
  Node; custody, not visibility, governs the crown. Custom landings remain
  community DATA.
- **The map**: pixel-space clustering (50px) over trees + Light House pseudo-beings;
  Light Houses seed clusters (lighthouse precedence); Seed-of-Life petal expansion;
  popups via Leaflet autoPan (bottom-anchored popups can never flip; don't try).
- **Refresh bus** (`services/refreshBus.ts`): mutation sites `announce(topic, id?, patch?)`;
  mounted views re-fetch, an edit's patch merges into loaded copies, and a patchless id
  prunes (so an edit must never announce twice). `mintPulse` announces the tree's new head;
  the shell merges it into the open tree and the profile's chain reloads when `latestHash`
  moves (the chain follows the head, ring 2026-09-03).
- **Being links**: `/b/<lid>` resolves permission-aware across collections
  (`findBeingByLid`) and opens the right profile; QRs are minted lazily onto docs.
- **Interbeing Matrix**: a community's founding owner or `keeper`-link peer proposes a typed
  relationship by minting its directed LIN edge (door stewards do not carry the outward voice).
  The other community acknowledges with its own reverse edge;
  reciprocity is pure derived state, never an ownership or acceptance field. The community
  profile's Interbeing section is the first end-to-end face. Domains are displayed as honest
  self-declared external anchors; verification remains a named future boundary. See
  `root/INTERBEING_MATRIX.md` for the plain contract.
- **Server-held heads** (ring 2026-09-23): every link on a tree's or a vision's chain is
  born by the server — `functions/mintBlock` (and its twins `unmintBlock`, `acceptAlignment`,
  `acceptOffering`, the stay leaf) reads the bearer's head inside its transaction, judges the
  birth by `domain/chain/birth` (mirrored in `functions/src/birth.ts`, held equal by
  `tests/birth.test.ts`), seals the block canonically over the very record it stores, and
  moves the head in the same write. A client hands over only what a hand may SAY about a
  block (`BLOCK_BIRTH_FIELDS`); authorId, domain, mintedAt, previousHash and the hash are the
  server's. The rules refuse every client-born chain link, every client head move
  (`latestHash`/`blockHeight`/`genesisHash` frozen on trees and visions, staff included) and
  every client delete of a chain block; a client births only standalone, sentinel-rooted
  records (events, offerings, decisions, person-reaches). Trees and visions are born at
  their root (head == genesis, height 0). The chain-seal stamp (`community.chainLocked`) no
  longer changes what is written: every server-born block is canonical.
- **The event circle** (ring 2026-09-27; its people since 2026-12-14): `functions/formCircleFromEvent`
  births a community from the people who went to an event (their `attends` links, across the
  lineage) — the tree circle's shape (`formation: 'event'`, `rootEventId`, no address,
  `visibility: 'invited'`), member links for the former and every person who went, no tree in
  it, `circleCommunityId` stamped on the event (no client key set names it). Law in `domain/eventCircle`, mirrored, `tests/eventCircle.test.ts`.
  `functions/duplicateEvent` births a new occurrence in the duplicator's name, mints its
  `descends_from` edge and the lineage cache (`descendsFromId`, `lineageRootId`, `generation`),
  and the face opens its edit. A copy is born WITHOUT A DATE (2026-12-08): it carries the
  gathering's words, pictures, place and visibility by the one list both soils read
  (`domain/eventLineage` `COPIED_EVENT_FIELDS`), never its day, so it stands among the coming
  gatherings at once instead of hiding as a past one. The circle belongs to the LINEAGE: it forms once at the root
  from every occurrence's trees; a later occurrence's ask gathers newcomers into it.
- **Signed blocks** (ring 2026-09-23): a person with a published signing key signs every block
  they mint — over the chain position and `signedContentOf` the content (the same pure
  judgment run client-side over the bearer) under `lifeseed.block-signature.v1`; `mintBlock`
  verifies with the PUBLISHED key from `persons/{uid}` and seals `authorSignature` into the
  hash. A keyless person mints unsigned (no `authorSignature`); a frozen key mints nothing; a
  device without its key speaks `block_key_restore`. Readers verify from the block alone via
  `blockSignaturePayloadOf` + the frozen `pubkey`.
- **The signing crystal**: first publication atomically anchors current key,
  lineage and epoch. V3 covenant/decision seals carry fingerprint + epoch and
  receive server time at rest. Routine rotation is old/new cross-signed in a
  callable; account access may only freeze; recovery activation requires three
  current witness signatures rooted in initiation or validated lifetrees.
- **The White Paper**: every root/*.md is served by the deploy itself at
  `/root/<NAME>.md` (vite.config `rootPapers`; `domain/whitePaper` names the
  chapters and refuses anything not declared as text), fetched by the About page
  when a chapter is opened and kept by the worker for offline reading; the
  deployed node carries the constitution it grew from at an address anyone it
  serves can open.
- **The gate**: `npm run check` = tsc + eslint + vitest (unit), `npm run test:rules`
  = emulator suite. Deploy: `npm run build && firebase deploy --only
  hosting[,firestore:rules,functions]`. The firebase CLI is Homebrew-owned.

- **A tree dissolves** (2026-12-11, THE LAW AND THE HANDS ON BOTH SOILS; the faces since 2026-12-13): the fourth
  drive of a being as a holon. Law in `domain/dissolution.ts` (`tests/dissolution.test.ts`): a
  tree ends by the yes of every keeper, into another tree whose keeper says yes or into the wind;
  the yeses are held on the tree's own record (`dissolving`), the knock and the sealed relation
  are links (`treeId__dissolve_request__treeId`, `treeId__dissolved_into__treeId`); seventy-two
  hours pass after the last yes before a keeper seals; the last block and the carrying block are
  sealed over each other's chain. The living gate is one field, `dissolvedAt`, read by one
  function (`dissolvedAtMsOf`: anything present that cannot be read counts as dissolved) for the
  light, the ground, the offering, the alignment, guardianship, the tree invitation and the
  birth of a block. THE HANDS — origin: `functions/src/dissolution.ts` (`openDissolution`,
  `consentDissolution`, `acceptDissolution`, `withdrawDissolution`, `sealDissolution`,
  `deleteLifetree`), each one transaction that reads both trees and the keepers each has now and
  asks the law; `firestore.rules` refuses every client write of `dissolving` / `dissolvedAt` /
  `dissolvedAs`, every client delete of a tree, every client create or delete of either link
  (staff's mend may remove a knock, never the sealed link), and a carer's edit of a dissolved
  tree. Node: migration 079 + `POST /v1/dissolution/command` (`seed/api/dissolution.mjs`), the
  same six acts under the same names and refusal keys (`seed/PARITY.md`). GUARANTEED NOW: those
  acts and refusals; a dissolved tree's chain takes no block (`chainIsOpen`, asked by the block's
  birth, the alignment, the offering's two sides and the ground's release — a ground is still let
  go, on the vision's chain alone; the node also holds the head with a trigger, the origin by
  each server hand that writes a head asking); no unmint takes a dissolution block back or
  anything off a dissolved chain, and staff's mend of a pulse does not reach a dissolution's
  marks; staff's mend of a dissolved tree lights no validation and keeps its true name; delete
  answers `treeDeleteRefusal` (a bare tree by its keeper — a waiting knock is not a story and
  goes with the tree — a bed or a secret tree as before, staff's mend of a living tree, never a
  dissolved one). Proven by
  `tests/rules`, `tests/seed/dissolution.postgres-test.ts` and the step `dissolve` of the living
  walk on both soils. THE FACES (2026-12-13, one shell code for both soils: every reading goes
  through the graph port and the ordinary tree read, every act through the five hands):
  `components/lifetree/TreeDissolution.tsx` — the dialog (where, why, what happens next, what does
  not cross), the ONLY-TREE MODAL (a keeper whose only living lifetree it is confirms that their
  standing ends, before the opening yes and before a consenting yes), the open card (each
  keeper's yes, who is waited for, the receiving tree's yes, when the seal opens, and the yes /
  stop / seal the law allows this reader), the end (when, why, into what), and the receiving
  tree's card (the trees asking and the trees it carries; a keeper of another tree dissolves
  theirs into this one from this tree's menu). `hooks/useDissolution.ts` reads; `domain/views/dissolution.ts`
  (`dissolutionFaceOf`, `knockFaceOf`, `treeEndingsOf`, `treesToDissolveInto`,
  `tests/dissolutionView.test.ts`) asks the law which hands to offer, so a tree's menu shows
  Dissolve for a storied tree and Delete only where `treeDeleteRefusal` allows it (neither until
  the facts of bareness are read), and the page closes after a delete only on the server's yes.
  A dissolved tree leaves the session's worn lists (`anchoredTreeLists` → `dissolvedTrees`; it
  is never the active tree), wears a mark on its card and its page, shows no thirst
  (`domain/watering`), and its page and card offer no hand that writes on the tree or its chain,
  staff's edit apart (love, share, export, laying a guarding down and releasing a ground stay,
  as the servers allow); the page asks the end of a fresh read, and each tree opens as its own
  page (`key` in `app/BeingDetail`). The profile's trees tab says when a yes is asked of the reader.
  THE OPEN GUARDIAN DOOR ASKS WHETHER THE TREE LIVES (mend 2026-12-13): one law,
  `domain/guardianship` `treeTakesOpenGuard` (not private, not secret, not dissolved), asked by
  the face (`TreeCircle`), held by `openToGuarding` in `firestore.rules` on the origin and by
  `seed.link_command` on the node (migration 081); laying a guarding down stays open on both
  (`tests/guardianship.test.ts`, `tests/rules`, `tests/seed/dissolution.postgres-test.ts`). The living
  walk reads, on both soils, what a face reads (the intent on the tree, the knock, the sealed
  link, the end) and asks `dissolutionFaceOf` over it. NOT YET: mail, push or reach telling a
  keeper that a yes is asked; a search for the receiving tree inside the dialog; a tree
  that outlives its keeper's departure (THE ACCOUNT PURGE ASKS NO LAW: it removes the trees a
  being anchors, dissolved ones included, and every block they authored — a sealer's departure
  takes both dissolution blocks, the carrying one off the receiving chain too); a keeper seated in the very instant of a seal; any tidying of what leaned on the
  dissolved tree (its links, grounds, circle and Light House stay as they stood); a secret tree
  or a bed dissolving; union upward (two trees into a new third).
- **The holon mark** (2026-12-13): a being's face wears one mark for the four drives — a circle
  quartered in four (`components/ui/Holon.tsx`, `Icons.Holon`) — on a tree, a vision, a community
  and a person's own profile. It opens the four quarters: what each drive is, and how it lives in
  that kind of being. `domain/holon.ts` holds which sentence stands in which quarter for which
  kind; a quarter no hand in the code lives yet is `null` and the face says "not lived here yet"
  (dissolution is claimed only for the tree and for the person's last spend of light). Told as
  story, never as a score: nothing is counted. GUARANTEED (`tests/holon.test.ts`): four drives in
  order, every kind answers all four, every key exists in every complete tongue. NOT GUARANTEED:
  that each sentence stays true as the code changes (held by review); a bed, a secret tree, a
  Light House and the node wear no mark yet.
- **A vision and its ground** (ring 2026-11-17): a vision is a top-level being (`visions`,
  `authorId` frozen to every hand but staff's, its own chain). Its tie to matter is the LIN:
  `visionId__grounded_in__treeId`, law in `domain/grounding.ts`, every step the server's
  (`functions/src/grounding.ts`). `askGround` (the author) writes the `ground_request` knock after
  judging kind, life, visibility and the cap; `acceptGround` (a keeper or steward of the tree)
  re-reads both beings, the knock, the hand's standing and both counts in one transaction, refuses
  a knock not made by the present author, mints the link (`self`, `birth`, `requestedBy`,
  `acceptedBy`), deletes the knock and stages one block per chain through `blocks.stageBlock`
  (`groundAct`, `groundRole`, `groundTwinOf`, `groundTwinKind`, `groundSelf`, all sealed, both
  authored by the acting hand, seen as far as the more hidden being); `releaseGround` is either
  side's hand and writes the second pair, on whichever chains still exist. The rules give clients
  only the withdrawal or decline of a knock. Nothing private takes ground.
  ON THE INDEPENDENT NODE the same law runs behind `POST /v1/grounding/command`
  (`{action: ask | drop | accept | release, visionId, treeId}`; `seed/api/grounding.mjs`,
  migration 064): facts under locks, the shared law, an apply that proves the invariants again,
  the same two blocks, the same refusal keys. The shell reaches either soil through
  `@backend`'s `askGround`, `acceptGround`, `releaseGround`, `dropGroundAsk` and the four
  readings (`hooks/useGrounds`), so the faces are one.
  THE OLD TIE (`vision.lifetreeId`) is carried across by one shared plan
  (`domain/groundMigration`: `planGroundMigration`, `groundMigrationActs`), asked on the origin by
  the keeper's scripts (`scripts/plan-vision-grounds.mjs`, `scripts/apply-vision-grounds.mjs`) and
  on the node by the keeper's repair `vision_grounds` (migrations 066, 067). The apply writes the
  link alone, marked `migrated` — no block, since nothing was asked and answered — only where the
  vision's own author cares for the tree; clears the field where the tree is gone; and leaves the
  field on a grounded vision. Run on the origin on 2026-11-18; not yet on any node.
  THE FIELD RETIRED (step 5): `planFieldRetirement` removes the field only where the ground in
  that very tree stands (`scripts/retire-vision-tree-field.mjs`; the node's repair
  `vision_tree_field`, migration 068), after the shell that no longer reads it is deployed.
- **Featured videos beside the quotes** (rings 2026-11-20, -24): a community carries a short
  list of links (`featuredVideos`, edited as a list beside the carousel quotes, live like the
  rest of the Appearance tab). `domain/featuredVideo` reads each into a known house (YouTube,
  Vimeo) and an id and builds the player address from those two alone; `featuredVideosOf`
  answers at most twelve, each video once. The home page (`components/app/Dashboard.tsx`) then
  gives the quote carousel half the row and `VideoCarousel` the other — the same card, arrows
  and dots (`CarouselFrame`), one player standing at a time — and on a narrow screen the films
  stand above the words. The field is plain data on the community record on both soils: no
  rule, migration or command knows it by name. The single `featuredVideo` of the first ring was
  never released and is gone from the code.
- **An offering on the home, and an event from an offering** (ring 2026-12-08): the signed-in
  home carries a second banner beside the events' on a wide screen and beneath it on a narrow
  one — the same frame (`components/app/HeroBanner`), holding `OfferingCard`s. Both banners read
  again on their whisper and each time the home is returned to (`domain/arrival`).
  `hooks/useHeroOfferings` reads the first page of the feed the Offerings
  tab reads, at the levels `domain/pulseVisibility` `feedLevels` names (the one sentence the
  events' scope and the pulses, offerings and reaches tabs now share), and
  `domain/offeringEvent` `offeringsOnHero` keeps the LISTINGS that stand: not paused, not made
  to a being. An offering's face (`components/offerings/OfferingProfile`) opens on its details
  laid out as an event's — every picture whole, what is asked and by whom, its own words — and
  carries the share pill beside its name (`components/ui/SharePill`, the one the event wears:
  the being door `/b/<lid>`). Its author may open the event form from it: `eventSeedOf` lays the
  form out with the offering's title, words, pictures and door, at a level never wider than the
  offering's own, and the event is then born by the ORDINARY birth (`createEvent`). The banner
  and the form's layout ride hands both soils already had (`fetchOfferingPulses`, `createEvent`).
- **The days of a place** (ring 2026-12-09): the events tab and the beds page each have a
  second reading, a month of days (`components/ui/MonthCalendar`), opened by the small calendar
  beside the search — and, for the events, beside the title of the home's banner. The law is
  `domain/placeCalendar`: a gathering stands on every local day it touches, an undated one is
  listed apart, and a bed is occupied on a day when its public occupancy holds the night that
  begins on it (the day wears occupied/all, and names the beds free and occupied beneath).
  Nothing new is read: the tab's own feed — read to its end while the calendar is open
  (`domain/wholeFeed`, `hooks/useWholeFeed`), and named a beginning until it is whole — the
  beds page's own list, and one `readBedOccupancy` per listed bed (`hooks/useBedsOccupancy`).
  The same on both soils, through hands both already had.
- **A bed with the signup** (ring 2026-12-13): a gathering may offer beds with its signup — a
  switch on the event, `eventBeds`, set in both event forms (`modals/EventModal`,
  `sections/EventsSection`) and turned only by a hand that may edit the event (the origin's
  edit doors (f) and (f2) name the key; on the node `seed.rule_pulses_051` and the events
  command, migration 082). The law is `domain/eventStay`. Where the switch reads on
  (`offersBeds`: the boolean `true` on an event) and a night is still ahead, going (on the
  gathering's front or its participants page) opens `event/EventSignup`: the person who goes,
  and a switch to add a bed. The
  nights are chosen on a calendar that holds the gathering's days and no other
  (`eventStayWindow`, `eventDayGrid`, `pickEventNight`: arrive on a day of the gathering, leave
  on a later one, at the latest the last; one day has the one night after it). WHOSE BEDS
  (`gatheringHouses`): only houses whose keeper stands beside the gathering — for a gathering
  of a community, the Light Houses that shelter it (the primary community or a `shelters`
  edge, both the house keeper's own acts); for a gathering without one, the Light Houses its
  author keeps. Their housed beds are listed as far as the reader may see them, each only when
  its whole unit (`domain/bedUnit`) was read and is free for every chosen night
  (`bedsFreeForNights`; `hooks/useGatheringBeds`, over readings both soils already had, a
  failed reading told apart from an empty one). Going is the person's `attends` link (ring
  2026-12-14); the bed
  is an ordinary stay the bed's keeper answers, carrying `eventId` and — for a public gathering
  alone — `eventTitle` (`stayEventMark`; both soils hold them as short strings, frozen after
  birth), and the keeper's list names the gathering (`beds/BedCalendar`). Two writes in the
  law's order, the range judged first (`signUpWith`, lent its hands by
  `hooks/useEventSignup`); a failed ask leaves the person going and the face says so
  (`signupWord`). One who already goes may ask for a bed, and the reader's own asks
  for the gathering are listed with a way to withdraw (`EventBedAsks`). Not guaranteed: no
  soil judges the stay's nights against the gathering — its name on a stay is the guest's word
  and grants nothing; which beds are listed is the face's law, not a permission; leaving the
  gathering does not withdraw the stay; an unanswered request reads free; the host does not
  choose among the beds and is not told of the asks; no soft hold is placed from the modal;
  the document doors hold the switch's key, not its value.
- **A person goes to a gathering** (ring 2026-12-14): a tree does not travel to a retreat, a
  being does. Going is one link, `attends`, from the person's uid to the event, laid and laid
  down by that person (`domain/attendance`, `tests/attendance.test.ts`). THE ORIGIN: the link
  create clause admits it only from the caller's own uid to an event the caller may read
  (`attendableEvent` — public, node, own, a community's to its members, a circle's to its tree
  circle, staff anywhere), in the graph's own shape at the server's moment; the generic
  own-link delete lays it down, and the staff delete; staff's link mint never lays it, nor a
  tree's `participant` to a pulse; the `participant` clause refuses a `to` that is a pulse.
  THE NODE: migration 084 mends the link command (`attends`, subject = actor, or staff to unlink;
  `seed.can_read_pulse` on link), the participation command (no pulse target, staff included)
  and the event circle (`event_circle_context` captures the attendees, `apply_event_circle`
  mints member links only); it moves the participation that stood to the trees' anchors, each
  person once per gathering, the earliest moment kept — the anchor credited, since no link
  recorded which keeper laid it. The origin's twin
  of that move is `scripts/attend-as-persons.mjs` (dry run unless `--write`). THE FACES: the
  Join button on the gathering's front and the people on its participants page
  (`event/EventAttendance`, read once per page by `hooks/useEventAttendance`, public names via
  `getPersonName`), the card counting people (`event/EventCard`), the profile's Events tab
  listing the gatherings the person goes to with a History button for the ones that ended
  (`profile/AttendedEvents`, `getAttendedEvents` on both soils, `attendedOnView` — the same
  "past" as the forest's). A gathering whose last day has ended offers "I was there". Not
  guaranteed: the room (`eventMaxParticipants`) is the face's law (`roomIsFull`), no soil
  counts places; who goes is readable by anyone who knows the gathering's id, as every link
  is; the host removes no one (staff do); leaving does not withdraw a bed asked with the
  signup. `TreeParticipants` keeps the vision path only.
- **A membership is paid on its own rail** (ring 2026-12-13): a being a community has admitted
  may take one of three yearly levels, paid through the payment rail (Stripe) of the legal body
  the node's charter names (`node.json` `money.receiver`; `domain/charter` `isCharterMoney`).
  The payment kindles no light and gates nothing: no function reads a level. THE LAW is
  `domain/paidMembership` (`tests/paidMembership.test.ts`), compiled into both soils and lent
  two hands by each: the rail's client (`RailClient`, which the official SDK satisfies) and a
  store over the soil (`RailStore`). The plan: `config/membership` (the node's, staff-written)
  and the community's own `membership` field (its keepers' alone: the staff hand that edits a
  community does not reach it, on either soil), read only through `paidPlanOf` —
  on where both are on, each amount and list the community's where sound, the node's otherwise.
  TAKING A LEVEL (`startPaidMembership`): the refusals in one order (`paidStartRefusal`: rail,
  off, level, door, standing), then a subscription page at the plan's amount
  (`paidCheckoutParams`: one product per community and level, a yearly inline price, nothing
  about the being), returning only to a door of the node or a proved door of the community
  (`paidReturnOrigin`). Before a page opens the earlier page of the same standing is asked of
  the rail: open is closed, paid is settled, paid-but-unconfirmed refuses
  (`paid_membership_pending`); the page stays noted until what it paid for is settled
  (`closePage`). A standing over in the node's record is asked of the rail as well: resumed
  there it stands, held open there (unpaid, paused) it is ended before another page opens.
  WHAT STANDS is never the browser's return: the rail's signed
  event names ids only (`railStepOf`, the thirteen `RAIL_EVENTS`), the node asks the rail again
  and settles (`takeRailEvent`, `syncPaidSubscription`, `paidSettle`: an older reading is
  dropped, another subscription never replaces a standing, one who never stood gets no ended
  record, a subscription the rail no longer knows reads as over); the member's return asks the
  same way (`refreshPaidMembership`), so a late or unwired event still leaves them what they
  paid for. THE WAY BACK is one word on the address (`paidReturnOf`: paid, left, back from the
  managing page), carried across by the shell's door when it tidies `/b/<lid>`
  (`paidReturnQuery`, `hooks/useDoorArrivals.ts`); it proves nothing and only makes the shell
  ask. The shell asks once more per visit when a standing's year has run out unheard
  (`paidYearRanOut`). `invoice.upcoming` ends the renewal where the membership is no longer offered or the
  being no longer admitted. A refund, dispute or early warning marks the payment's record, the
  refunded amount read from the rail's own charge. LEAVING THE NODE ends at the rail first
  (`endPaidMembershipsOf`): every bound subscription, and what hangs on a page still noted as
  open (closed if open, its subscription ended if paid and unheard); refused by name where it
  cannot be done (`paid_membership_leaving`).
  THE HANDS — origin: `functions/src/paidMembership.ts` (callables `startPaidMembership`,
  `managePaidMembership`, `refreshPaidMembership`; the HTTP function `stripeWebhook`, which
  proves the signature over the raw body before reading a byte; secrets `STRIPE_SECRET_KEY`,
  `STRIPE_WEBHOOK_SECRET`, where anything that is not a key leaves the rail not ready) over
  `functions/src/paidRailStore.ts`; in `functions/src/accounts.ts` both deletion hands end at
  the rail after their own refusals, before the farewell and before anything is removed. Node: migration 083, `POST /v1/membership/command`
  (`start`, `manage`, `refresh`, `mine`, `of_community`) and `POST /v1/stripe/webhook`
  (`seed/api/paidMembership.mjs` over `seed/api/db/paidMembership.mjs`; `SEED_STRIPE_KEY`,
  `SEED_STRIPE_WEBHOOK_SECRET`); the account command passes through the organ's `leaving`,
  which asks `seed.paid_departure` first. THE SHELL: `@backend/paidMembership` (both soils, one
  shape, `services/backendParity`), `hooks/usePaidMembership.ts`, and the faces
  `community/CommunityPaidMembership.tsx` (the members' room of a community: the level cards,
  the standing, the way back from the page, the trees offered to guard, the keepers' form and
  list), `community/PaidPlanForm.tsx`, `profile/NodePaidPlan.tsx` (staff). A level card
  carries an amount and no word of light; the card of the trees speaks of light and carries no
  amount; who receives the money is said to everyone who sees a price. WHO READS: a standing —
  the member, the community's keepers, staff; a payment — the community's keepers and staff;
  the rail's ids — no client. PROVEN by the law's tests, `tests/rules/firestore.rules-test.ts`,
  `tests/seed/paid-membership.postgres-test.ts` and `tests/living/paid-membership.living-test.ts`
  (the real callables, webhook and rules under the emulators), the last two with the official
  SDK pointed at a stand-in rail on the machine (`tests/railStandIn.ts`). NOT YET: a walk
  against the real rail; a walk of the shell from the rail's page to the thanks; the shares of
  the money; the gift night; the planting; any ending of a standing at the moment a being
  leaves a community (the renewal is what is stopped); a sweep for endings never heard; a
  change of level in one act; tax; mail or push about a standing.
- **An event held for an offering is a link** (ring 2026-12-08, the link): `held_for`, from =
  the event, to = the offering (`domain/offeringEvent` `HELD_FOR`, `mayRecordHeldFor`). It is
  minted WITH the event's birth and in the same atomic write, by the hand that authors both, and
  no field on the event carries it. On the origin `createEvent(data, { heldFor })` writes one
  batch — the event and the edge — and `firestore.rules` (`heldForAtBirth`) proves the pair: the
  event does not exist before the write and does after, the hand authors the newborn event and
  the offering, the offering is not withdrawn or declined; no hand mints it afterwards, staff's
  link mint included, and none but staff's mend removes it. On the node the same call reaches
  `seed.offering_event_birth` (migration 072) through the document door's command (`heldFor`
  beside a pulse's `create`): the ordinary birth by `seed.doc_write`, then the edge, one
  transaction. Both faces read it through hands of one name: `getEventOffering` (the event's
  About shows the offering's door) and `getOfferingEvents` (the offering's details list its
  gatherings, ordered by `gatheringsOf`). Each end is read by its own visibility law, so a
  reader who may not see the offering sees no mention of it.
- **An offering stands in gardens, and is shared at a level** (ring 2026-12-08, the gardens;
  `domain/offeringGardens`). WHERE it stands is a link: `offered_in`, from = the offering, to =
  the community — as a tree stands in many forests (`grows_in`), an offering stands in many
  gardens. The garden's door decides (`mayStandOffering`): only a LISTING stands in a garden; its
  author stands it where the door is open or where the author is already inside (a member) or
  keeps the door; a door keeper welcomes another's offering only while it is public. The author
  or the door keeper ends it. WHO may read it is the pulse's level: public, node (signed in),
  community (members), private. At the members' level a member of a garden reads it only when
  BOTH hold (`gardenMembersMayRead`): the author NAMES that garden in `membersOf` (the author's
  own statement, at most three gardens) AND the offering stands there. The field exists because
  the origin's rules cannot enumerate links — they can only ask whether one named link exists —
  so the offering names the gardens to ask about; the link remains the relation, and neither
  alone opens anything (a keeper's welcome never widens who may read). The origin:
  `firestore.rules` `offeringStandsByDoor` (the links' create law), `offeringGardenMembersRead`
  (in `canReadPulse`), `membersOfInShape` (birth and the author's edit). The node: migration 073
  — `seed.offering_garden_command` behind the link command, `seed.can_read_pulse(id, doc)`
  behind the table's policy and the document door, the statement's shape in `seed.rule_pulses`.
  Hands of one name: `standOfferingInCommunity`, `withdrawOfferingFromCommunity`,
  `communitiesOfferingStandsIn`, `offeringsStandingIn`, `getMyOfferings`. The faces: the offer
  form chooses the level and the gardens (`OfferModal`, `GardenPicker`); the offering's page
  shows where it stands and holds the gestures (`OfferingGardens`, through
  `hooks/useOfferingGardens`); a place's Offerings tab and its home banner show the place's own
  offerings, those standing in its garden, and the viewer's own (`offeringsOfPlace`). On the
  origin a members-level offering is reached by its id — through the garden's links or its own
  door — never by a list query.
- **The place's pattern, and the charter's mark** (ring 2026-12-08, the mark;
  `domain/charterMark`, `domain/patternTile`). THE PATTERN is the ground a place's page is
  drawn on: `plain`, `leaf` or `yantra`, a field on the community (`pattern`), chosen by its
  keeper on the Appearance tab; the node's keeper chooses for the node through the node's own
  community. THE YANTRA IS A CHARTER'S MARK: `patternOf` answers it only where
  `yantraEntitled` holds — the database's own custody statement (`config/dataAuthority`) names
  lightseed's node by its true name. A place that has not chosen wears the yantra there (what
  every place wore before) and the leaf anywhere else; a stored `yantra` on a database that is
  not lightseed's reads as the leaf. The pattern is drawn by the shell (`useConfig` reads the
  law, `useSiteTheme` lays the tile) and enforced nowhere else: it is what the page shows,
  never a permission. THE ATTESTATION is a link: `attests_charter`, from = the community the
  database names as its governing node, to = another community of the same database, carrying
  the charter's two paper hashes (`genesisMd`, `linMd` — the pair a bundle's head carries).
  `mayAttestCharter`: only a keeper of that governing community (the anchor or a keeper link;
  never a steward, never staff's mint), never about itself. An edge that stands is not written
  over — the word is withdrawn (the issuer's keepers, or staff's mend) and given again. The
  hashes are the issuer's statement: each soil holds their shape, not their truth. The origin:
  `firestore.rules` `nodeAttestsCharter`, `charterAttestationInShape`. The node: migration 074,
  `seed.charter_attestation` behind the link command. Hands of one name: `attestCharter`,
  `withdrawCharterAttestation`, `charterAttestationsOf`, `charterAttestationsBy`. THE BADGE is
  the community's own choice (`showCharterMark`) AND a standing attestation
  (`charterMarkShown`); the reader counts only the word of today's governing community
  (`standingAttestation`). It is a door to the community that attested, where every word it
  has given is listed. The faces: `PatternChoice` (Appearance), `CharterMarkBadge` (the
  community's header and the footer), `CharterAttestations` (the Interbeing tab), all through
  `hooks/useCharterMark`. Not built: an attestation that crosses nodes (`root/QUESTIONS.md`,
  "A charter attested across nodes") — until then no database but lightseed's wears the yantra.
- **The living path, walked on both soils** (ring 2026-12-08; `tests/living/path.ts`). The
  living suite is a journey of twenty-four named steps: three beings arrive, plant, trust,
  water, reach, keep, gather and love (the Grove), then the world they lived travels to a
  second database (the Crossing). THE ORIGIN walks it under the Firebase emulators through the
  real rules, callables and triggers (`the-node-multiplies.living-test.ts`,
  `npm run test:living:origin`). THE NODE walks the same steps in the same order against real
  PostgreSQL, through the real HTTP API as the restricted runtime role with real bearer tokens
  (`the-node-multiplies.postgres-test.ts`, `npm run test:living:node`; `npm run test:seed`
  runs it too, so CI holds it). `npm run test:living` walks both. `tests/livingPath.test.ts`,
  in the everyday gate, reads both files and holds them to the path: a step added to one soil
  fails until the other walks it or names why it cannot. Guaranteed by the node's walk: each
  act stands for the hand the law names and is refused by name for the nearest hand it does
  not; node-born blocks verify under the same chain law as the origin's; the lived world
  leaves by the node's real export, lands by its real import, and a being who crossed grows
  their chain on the far shore. Not guaranteed: the shell's hands or a browser (each walk
  sends what the hands send); the same assertions inside a step on both soils; the organs
  outside the database; the origin's walk in CI.

## Known debts (kept honestly)

- The node's refusal words are the origin's wherever the origin already has a word and a ring
  has opened the door, not yet everywhere (rings 2026-12-08, the words and the origin's words).
  Migrations 075, 076 and 077 and `seed/api/server.mjs` `NAMED_REFUSALS` name nineteen codes as
  the origin does (the two of 2026-12-10 are a stay's: `stay_overlaps`, `stay_unit_changed`),
  four of them with the number their sentence needs (`params.max`, turned into the origin's
  spoken line by `src/domain/seedRefusal.ts`); `tests/parityAudit.test.ts` holds the table to
  the dictionary and to the three migrations. Still open, by the audit of that day:
  doors where the origin has a key and the node another (an alignment's note, a freeze that
  predates its key, recovery, `hand_withdrawn`, the AI gate's `node_ai_validated_only`, which
  the node's hand still translates); refusals for which NEITHER soil has a key (the origin
  speaks an English sentence from its server: witnessing, taking up an offering, the key
  doors, invitations); the node's own words a person can meet with no sentence (`forbidden`,
  `door_refused`, `ray_moved`, `event_unavailable` and others); and places where the soils
  behave differently (a keeper-member's removal, LS060 raised for two meanings, the tree
  trigger of migration 058 that still says `tree_limit`). By one stated pattern the API holds
  105 words, 35 of them dictionary keys; many of the rest are the protocol's own. No test yet
  holds every word the node can say to a sentence or a named reason. The groups are listed in
  `root/DECISIONS.md` (2026-12-08, The origin's words, on the node).

- Grounded visions (rings 2026-11-17 and -18): no code reads `vision.lifetreeId` any more — a
  vision's tree is its HOME GROUND (`domain/grounding` `homeGroundOf`: the birth ground, else the
  eldest), a Root Vision is known by its birth ground (`isRootVision`), the community crossing
  carries a vision by its grounds. Still unfinished: the field left the origin's records on
  2026-11-18 but stays on a node until its repair `vision_tree_field` is run; the rules refuse any hand writing the dead field again (`firestore.rules`, migration 069);
  `groundKeepsFaith` is asked by no one when visibility changes; a released vision's grounds end with it (the
  origin by a trigger after the delete, so for a moment the link outlives the vision; the node in
  the release's own transaction); a migrated ground has no block on either chain, by decision;
  light moving around a vision is gated (`light_vision_ungrounded`: appreciation and spend on an
  offering made to a vision, both soils), but no light ARRIVES at a vision by any path, and the
  gate reads `lastCaredAt` alone, which most older trees do not carry; resonance reads each
  vision's grounds one by one (a read per vision).
- Backend custody is now explicit, but backend division is not: hosted domains
  still share their authority node's instance-wide Auth and database. The next
  boundary is a self-describing export/import and independent backend bootstrap;
  only after data actually moves may a former Host declare itself a Node.
- Key epochs are append-only and server-timed. New signatures bind fingerprint +
  epoch in their v3 payload and land with `recordedAt == request.time`; planned
  rotation is old/new cross-signed; account access may freeze but never replace;
  recovery needs three distinct initiated/validated-tree witnesses. Historical v2
  signatures remain readable without pretending they acquired a trustworthy
  receipt time after the fact. Explicit re-affirmation of disputed seals is not
  yet a product surface.
- Client-side visibility gates (trees, Light Houses) await full rules parity.
- Light House step-in consent is keeper-side only since the shelters migration.
- Mother-tree badge lives on the tree page only (no denormalised flag yet).
- Payments, hosted-AI node credential, and the AI-need chooser are scaffolded,
  not live (see ROADMAP).
- **Being births are not uniformly bound to their claimed hands.** Broad create
  paths for lifetrees, visions, pulses, communities, Light Houses, alignments and
  intelligences do not all bind ownership/authorship or safe birth defaults in the
  rules. In particular, a direct client can claim another owner/author or create a
  lifetree already validated. Close at CREATE with schema keysets and emulator tests
  before new Being kinds grow (first-sight ring, 2026-08-12). CLOSED 2026-08-17 (the
  births-are-bound ring): anchorUid/authorId/initiatorUid is the writer's own uid on every
  client create, a tree cannot be born validated, the persons hinge is guarded, each
  refusal held by an emulator test. (This bullet stood open a month after the ring; a
  review of 2026-09-20 cited it as live debt before checking the rules — noted there.)
- **Append-only is not yet system-wide.** The general pulse delete path still admits
  deletion of some chain blocks; vision deletion attempts to remove contributions;
  and explicit care advances a tree's head without persisting the described care
  block. Draft/mint/mark/release lifecycles need one exact law per chain-bearing type
  (first-sight ring, 2026-08-12). CLOSED for care 2026-08-17 (a real block); CLOSED for the
  chains 2026-09-23 (server-held heads): no client deletes a chain block — a tree's or a
  vision's, head or below, staff included — and `deleteVision` lets the contributions stand;
  the unmint is the server's (`unmintBlock`, domain/unmint). Standalone records (events,
  offerings, decisions) keep their own draft/withdraw laws; covenants and decisions carry
  their own chains under their own rules, not this one.
- Ordinary block birth is client-computed and not checked by Firestore against a
  server-held head. Canonical verification proves stored-byte consistency, not by
  itself authorship, lawful creation or lived truth (first-sight ring, 2026-08-12).
  CLOSED 2026-09-23: birth is the server's (see "Server-held heads" above) — previousHash is
  the head the transaction read, the hash is computed over the stored record, the author is
  the signed-in hand, the standing is read from the documents. What remains not guaranteed:
  lived truth (a photo proves a moment), and the recomputability of blocks born before the
  ring under the browser's legacy seal (linkage and height still verify; `verifyChain` with
  `canonicalRecompute` reports them as hash mismatches by design).
- **A keyless being's block is the server's word alone.** Signing is required only once a key
  is published; planting does not yet mint a key. Making the key the default at planting (and
  opening the restore modal from the mint doors) is the next rung of signed blocks.
- **Covenants and decisions still seal their own marks in the browser.** A covenant's
  seal/break hashes and a decision's enacted/withdrawn marks are client-computed
  (`createBlock`) under their own signature-backed rules, not the server-held head of
  ring 2026-09-23; bringing those two chains under the same server hand is the next rung
  of "one law per chain-bearing type".
- Load-bearing contracts remain manually mirrored across domain code, Firestore
  rules and the isolated Functions package. The light mirror test is one good seam;
  visibility, signing preimages, field sets, caps and lifecycles need equivalent
  conformance (first-sight ring, 2026-08-12). CLOSED 2026-11-14 for the Functions
  package: it compiles `src/domain` itself (see Layers), so there is no second copy to hold
  equal. The Firestore rules and the seed's SQL rule functions remain hand translations of the
  same law, and the caps (193 / 132 / 144) are still written in each.
- Pure-law and rules tests are stronger than the assembled experience: there is no
  automated component/end-to-end walk, and sparse event/offering feeds filter a
  bounded general-pulse sample, so real items can fall outside it as activity grows
  (first-sight ring, 2026-08-12).
- Layering is directional but incomplete: the Store port covers links, and the
  shell, Functions entry point and Firebase services remain large policy
  conductors (first-sight ring, 2026-08-12). CLOSED 2026-08-14: the domain layer
  itself is now import-sealed — zero imports from outside `src/domain/` (the
  `Stamp` time port replaced Firestore `Timestamp`; `words.ts` owns the key
  manifest the dictionary proves coverage of; the block hash lives in
  `chain/hash.ts`) — the `@lightseed/domain` extraction is a folder-move away.
  CLOSED 2026-09-16 for the two conductors: `functions/src/index.ts` is a 17-line
  composition root over fifteen modules by concern (core imports no feature module);
  `App.tsx` is 802 lines and 10 hooks over `hooks/use*` seams and `components/app/`.
  The Firebase services stay large but now name what they read at the Firestore
  boundary (`mapDoc<T>`, `Partial<Link>`, `msOf`); the users document still reaches its
  readers as untyped `DocumentData`.
- Scoped feeds paginated in document-id order (no createdAt composite for domain-scoped
  queries). CLOSED 2026-09-03: the `domain[, type][, visibility] + createdAt DESC` composites
  exist for pulses, trees and visions; every feed orders on the server, with an
  index-building fallback that ends pagination rather than continuing in the wrong order
  (`tests/indexes.test.ts` holds the index file to the queried shapes).
- **A reflecting node's own node-level items are absent from its feed.** Reflection queries
  PUBLIC only across the instance, so items at `node` visibility on the reflecting node itself
  are not shown there; a union (public anywhere + node here) needs two queries merged
  (ring 2026-09-03).
- Power is visible but broad: staff retain general mend/delete escape hatches. The
  present boundary is stewardship by known people, not resistance to stewards;
  retire broad powers into named capabilities over time (first-sight ring,
  2026-08-12).

# DECISIONS: how it became this way

The rings. What was decided, why, what was rejected, when. Newest first.
Add a ring whenever a real decision lands; never rewrite old rings; correct them
with new ones (this file is itself append-only in spirit).

---

**2026-11-14 · The keeping's hands inside the proof** — The ring of the review (2026-11-03) left "the
keeping's hands inside the Docker proof" not guaranteed: `test:seed:docker` drove only its own inline
pg_dump/psql check, so the hands a keeper actually uses were proven by hand on the local node alone.
Now the proof drives them on its own disposable node: `seed:backup --without-identity --without-config`
on the running node, the manifest held to its files by the same law the restore applies
(`backupManifestIssues`: the parts, every name, size and digest, the migration the soil stands at);
`seed:restore` into a second empty database and an empty media directory; the same six facts asked of
both landed soils (the counts, the first person's lid, the Willow tree, the two birth proofs, the
binding) and the pictures compared byte for byte under their sha256 names; then the identical restore
again, refused before anything is written (exit 2, as distinct from 1 = stopped halfway) in one report
naming both the database and the directory that now stand. `seed:backup` gained `--without-config` so
the proof never reads an installation's own files — the proof's first promise, until now kept only by
the absence of such files on the machine that ran it. Found on the way: since the edge's required hosts
entered the compose file (2026-11-02) the proof could not build from a bare shell at all; it names them
itself now. Guaranteed: what the proof asserts, every run, from a clean checkout with Docker alone.
Not guaranteed: the identity part and the configuration inside the proof (the local node proved them by
hand, 2026-11-03); a backup taken while the API writes (the hand does not pause the node). Rejected:
replacing the inline pg_dump/psql check — it stays as the cheaper first witness, and both soils answer
the same questions.

**2026-11-14 · One login per person: the enrollment at scale** — The binding ceremony had left "the
logins themselves (one per person at the issuer, by the realm's own means)" not guaranteed: a hand at the
console for every member, thirty-three at the origin. Now `seed:identity:enroll` plans and performs that
hand for a whole census. From the exporter's `identities.json`, the bundle's `users` records (the address
and the name the origin knew — they travel verbatim) and the installation's trust file, the law
(`domain/seedEnrollment`) says which accounts the issuer must make (enabled, the address unverified, a
password to set at first sign-in), which standing accounts the trust file must bind, and what stands in
the way: a shared address (one login per person, never one per two), a subject or a uid the file already
binds elsewhere (a binding is never re-pointed — 062's law); the departed get no login. With `--apply` the
accounts are made through the issuer's administration API and the trust file AFTER the ceremony is
written beside the given one, owner-only, never overwriting: the keeper reviews it, moves it into place
and restarts, and the boot binds every row. With `--invite` the issuer's own courier mails each new
account its link. The disposable-issuer proof (`test:seed:identity`) now runs the ceremony: a standing
account bound by its address, a missing one made, the departed skipped, a second run finding nothing to
do. REJECTED: writing the trust file in place (it is reviewed configuration; a hand that overwrites it is
a hand that can bind the wrong login); passwords set by the script (the issuer's mail and the first
sign-in set them; the script never holds one); the uid as an account attribute (the issuer's user profile
drops what it does not manage — and the issuer authenticates a login, never an identity: the trust file is
the one binding); matching by name (names repeat; the address is what the issuer keeps one of). Plain
contract — guaranteed: after `--apply` every person in the census with an address has one account and
one binding in the written file, or is named as an issue; nothing is made twice; the issuer never learns
a uid. Not guaranteed: the mail itself (the realm's courier is the installation's), a person whose origin
address is no longer theirs, the walk from the mailed link to a first sign-in in a browser.

**2026-11-14 · Who wears the origin's doors** — "What the review found" left the origin's own face
resolution not guaranteed: `scripts/face-og.mjs` dressed a face with the first community Firestore
returned for `domain ==`, then for an alias; the ray's home and the mail's place (`communityIdOfDomain`,
`placeOfDomain`) and the face feed did the same, each its own copy; only the client's
`getCommunityByDomain` chose by a law (DNS-proven first, else the eldest). Now ONE law answers in all
five places — `domain/communityDoor chooseCradle` over `domainVerification.hostWearingOf`, the origin's
twin of the node's `seed.wears_host` (063): a DNS-proven domain, then a steward-granted alias, then — at
the origin still — the eldest bare claim, never the query's first hit. The face-og bake reads it from the
generated domain and WARNS at every deploy when a face is worn by claim and not by proof; the functions
carry it as `cradleAt` over a mirror (`functions/src/cradle.ts`, held equal by the root test); the
client's host lookup and the invite's host node call the same. And the Firebase backend's own copy of
the alignment-match law, left "as it was" by The last hands, now calls `domain/alignmentMatch` too.
REJECTED: the node's strictness at the origin today (a bare claim wears nothing) — the five faces'
communities may hold no DNS proof yet and the production soil cannot be read from here, and a living face
undressed in silence would be the worse failure, so the claim still answers last and the deploy says so;
mending face-og alone (four hands shared the hole); a `communityId` per face in the charter (the strictest
grant, by hand — the next step if a face's proof cannot be made). Plain contract — guaranteed: wherever
the origin asks which community answers at a host, the same ranking answers, a proven or granted wearer
always before a claim; the mirror equals the law; every bake names the faces worn by claim. Not
guaranteed: a face whose community holds neither proof nor alias is still worn by the eldest claim, so an
OLDER record writing the same domain would take it — the proof (DNS) or the grant (alias) closes it, and
`claimsAnswer: false` is the node's strictness, one option away.

**2026-11-14 · Two crossings wait for one another** — Asked to continue to the completion of the second
node, the release contract's "overlapping concurrent imports" was proven first, and the proof found the
lock standing in the wrong place: the crossing took its advisory lock as the FIRST STATEMENT of a
serializable transaction, so the snapshot was fixed before the wait — a second hand applying the same
bundle at the same moment waited, then read an empty soil, planned every record again and failed on the
first duplicate ("could not serialize access"). Now the lock is taken on the session before the
transaction opens and released after it ends, so the late hand reads what the first landed: the same
bundle from two terminals lands once, the second finding every record unchanged and the ledger's memory;
two different bundles both land. REJECTED: catching the serialization failure and retrying inside the
crossing (a retry hides a law; the lock IS the law, taken where the snapshot can see its result); a
promise in the README instead of a proof ("do not import twice at once" — the contract asked for the
proof); a lock per bundle (two bundles may name the same records; the soil is one). Plain contract —
guaranteed: concurrent imports on one soil serialize before they read; nothing lands twice; the suite
holds it. Not guaranteed: two hands placing the same picture at the same moment when one of them does
not land — the files land before the lock, a standing file is kept by the second hand, and the first
hand's withdrawal is its own (a sidecar landed twice, one crossing refused, could withdraw a file the
other's manifests name; the nightly sweep frees orphans, it does not restore).

**2026-11-03 · What the review found** — The five rings below were reviewed on four layers before
any of them was committed, and seven defects and three gaps between word and code came back; this
ring records what each became. WHO WEARS A HOST (migration 063, `seed.wears_host`): a face's front
door, the voice of its mail and its face feed had answered to any community whose `domain` field
named the host — a field any keeper may edit — so an older community could wear another's door;
now a host is worn only by a steward-granted alias or a DNS-verified domain, and the three doors
answer by that one predicate. THE KEEPING looks at every place before it writes anything and
refuses as one report (a restore had stopped halfway with the soil landed and the realm refused,
and could not be rerun); a standing file is never replaced (`tar -k`, an empty store or directory
required); each database lands in one transaction; a part that stands is left out by its flag.
THE MEDIA: a picture already standing at a bundle's path with other files is planned as
`media_conflict` (the shore's bytes were kept silently under the bundle's name); the files a hand
places are withdrawn when the crossing does not land; each file is held to its name as it is
written; the sidecar is written before the sealed bundle. THE BINDING CEREMONY is a guarantee: the
grant is probed at boot with the others and a node whose bindings could not be affirmed does not
serve (it had warned and served); a disabled subject is never bound by a boot. AND THE VOUCH FOR
THE DEPARTED IS THE HAND'S: the exporter had written `departed: true` into `identities.json`
itself, which the ring below rejects in words; now it names them apart (`departed.json`) and only
`seed:import --vouch-departed` lets them cross — correcting that ring's sentence. REJECTED: amending
the five rings in place (a ring is corrected by a new one, even an hour later); fixing the door
in the API alone (the mail voice and the feed shared the hole; the soil holds the one rule);
`--only <part>` for the restore (the `--without` flags already name what stands). Plain contract —
guaranteed: no community wears a host it was not granted or did not prove; a restore writes nothing
unless every part can land; a crossing never shows the shore's picture under the bundle's name, and
leaves no file of its own behind when it does not land; a boot binds or does not serve; the
departed cross only by the receiving hand's word. Not guaranteed: the origin's own face resolution
(Firebase bakes a face's card at deploy by the charter's `door`); a disabled subject's standing row
(removed by hand); the keeping's hands inside the Docker proof.

**2026-11-03 · The keeping** — A backup was the database alone (`backup.sh`); the media, the
identity and the configuration had no hand, and the release contract named "complete backup/restore"
among what was still required. Now `seed:backup` keeps the four parts under one manifest
(`domain/seedBackup`: every file by size and sha256, the soil's migration, the hand's commit) into a
new owner-only directory, and `seed:restore` holds a backup to its manifest before anything is
written and lands each part only where nothing stands. REJECTED: a single archive (four parts of
different natures, a manifest that can name each; a directory a keeper can read with their eyes);
restoring over a standing soil, realm or file (a restore that could overwrite is a restore that can
destroy — the empty place is the only place); a realm export through the issuer's own tooling (its
database holds the logins whole, and pg_dump is the one law both soils already trust); keeping the
custodian's key with the rest (it never enters the node, so it never enters a backup of it);
pruning old backups automatically (retention is a reviewed act after a tested restore). Plain
contract — guaranteed: a backup answers to its manifest or is refused; a restore never overwrites a
soil, a realm or a file; a part left out is said so. Not guaranteed: the two hands inside the Docker
proof (its own dump/restore check stands), the TLS certificates and the edge's state, a backup taken
while the API writes (pg_dump is consistent; the media tar is the store at that moment).

**2026-11-03 · The media crosses** — "Media and queues do not travel" was the crossing's last named
hole between nodes. Now the pictures a bundle's records name travel in a SIDECAR beside the bundle
(`domain/mediaCrossing`): the content-addressed files by hash and their manifests, the manifests'
census sealed into the head — the custodian's one seal covers the pictures — and on the far shore
each file held to its own name before anything lands, the files into the store first, the manifests
in the records' transaction. REJECTED: carrying bytes inside the bundle JSON (a bundle of records
must stay readable and small; the files are shared by hash and belong beside it); carrying the whole
store (an unreferenced picture is an orphan on both shores — the records say what travels, as they
say who); landing manifests before files (a manifest naming a missing file is the one failure the
release ring was built to prevent); rewriting the origin's Firebase Storage URLs into node doors
(`imageUrl` is sealed block content — the origin's pictures stay URLs, a storage migration is its own
ring); trusting a file by its name alone (the name is a sha256; the bytes are checked against it).
Plain contract — guaranteed: a bundle sealed with pictures cannot land with a swapped, missing or
extra picture; files are in the store before the manifests name them; the same bundle lands nothing
twice. Not guaranteed: the origin's pictures crossing, the previews cache, a store the import cannot
write.

**2026-11-03 · The faces of the node** — The edge served one host, and a face host's front door
wore the node's card (the origin bakes one per face at deploy, `scripts/face-og.mjs`); the shell
could sign in at the application origin alone. Now the one site answers at every face host
(`SEED_FACE_HOSTS` beside `SEED_FACE_DOORS`), the front door `/` is the API's — the shell dressed
at request time with the card of the community whose domain or alias is the host, by the origin's
own words and picture rules (`faceDoorCardOf`), the plain shell at the application host, at a
stranger's host, and whenever the API is silent — and the realm's one client lists every origin,
the build naming them from the charter's hosts, so the shell signs in at the face it stands at and
returns there: the node's form of the origin's cross-host SSO, with no token minted by the node
(the issuer holds the one session; the second sign-in is silent). REJECTED: baking a face shell per
host at build time (one shell, one build, one mount; the card is a request's, as the being card is);
serving `/` statically at the edge for face hosts (the edge cannot know the community; it stands
in only when the API is silent); a second OIDC client per face (one client, many redirect URIs,
one session); minting SSO tokens on the node (the realm is the SSO). Plain contract — guaranteed:
at a face host the front door wears the community's card and never a leaked name; at every other
host the plain shell; a face host listed in the charter is an origin the shell may sign in at once
the realm lists it. Not guaranteed: a face host the charter does not name, a face card before the
community record carries a domain or alias, the local walk at a face host (one host at
`.localhost`).

**2026-11-03 · Then all: the layers everywhere** — With the pictures organ as the reviewed pattern,
every statement of the API moved into a repository the same evening: `seed/api/db/` holds the session
(PostgreSQL's own: the pool, the guard, one transaction per hand), the readiness probes, and one
repository per feature, each a closed set of statements built by one shape (`statements.mjs`: a
statement is a one-shot call in its own session, or part of `session(uid, body)` — every statement
bound to one transaction as the hand). The doors the HTTP edge calls became `node.mjs` (services:
the command laws, the births and acceptances prepared by the shared law, the refusals, not one
statement), with `database.mjs` re-exporting `createDatabase` so main, the harness and the Docker
proof moved nothing. The organs kept their constructors (`createMailOrgan`, `createClock`,
`createFace`, `createAiOrgan` still take `withSession`) and build their repository inside, so the
tests and main stayed as they were while the organs' bodies lost every statement. REJECTED: changing
the organs' constructors to take repositories (every test and main would move for no gain in the
seam); a repository per table (one operation's transaction would scatter — the repositories are per
feature, as the organ pattern is per operation); moving the crossing's statements too (the owner's
ceremony with the owner's client is not a door; it stays whole in `bundle.mjs`); renaming
`createDatabase` everywhere (a name that calls is not a layer; the re-export says where the doors
live). Plain contract — guaranteed: no service under `seed/api/` speaks a statement (grep SELECT in
the services finds none outside `bundle.mjs`); every PostgreSQL suite runs unchanged through the
layers; the statements' text is the original's, moved not rewritten. Not guaranteed: a second soil
(the repositories are PostgreSQL's by design), the organs' option signatures as a public API.

**2026-11-03 · The binding ceremony** — Before a crossing could land a person, the installation's
binding of their login had to be a durable row, and until this ring only the person's first token
wrote it (`seed.resolve_identity`): a node would have had every member sign in to an empty soil
before their trees arrived. Now the reviewed trust file becomes rows when the API boots
(`seed.bind_explicit`, migration 062), under the resolver's own validation and the same advisory lock,
so the ceremony is: one login per person at the issuer, the subjects named, a restart, the import.
And the departed — accounts deleted at the origin whose traces still name them (two in the real
census) — cross as names when the identities file vouches them (`departed: true`): no person on
either side, no login, or the vouch is a conflict; the origin exporter writes the vouch into
`identities.json` for the receiving hand to review and pass on. REJECTED: a separate `seed:bind`
script (a second ceremony to learn, where "edit the file and restart" already was the ritual);
relinking a standing row to the file's uid (the durable record wins; a name is never re-pointed by
a boot); dropping the traces of the departed from the bundle (chains cannot be cut, and a block that
names someone who left still happened); binding the departed automatically at import (the vouch is
the receiving hand's, passed on in the file it reviews). Plain contract — guaranteed: after a boot
every binding in the trust file has a row or a logged conflict; a departed uid lands only without
a person and without a login. Not guaranteed: the logins themselves (one per person at the issuer,
by the realm's own means), media.

**2026-11-03 · The last hands** — Asked what "remove all legacy code and migrate the existing ones
to the new db" meant, Zoltán chose: port the thirteen hands that still refused by name, and keep
Firebase as the origin until the crossing day. The five provider hands became the REALM's own doors
(`domain/issuerDoors`): a redirect with an identity-provider hint, a login hint, the registration
endpoint beside the authorization one (a second OIDC client with that endpoint, sharing the state
store, because the discovered metadata overrides a seeded endpoint), a required action for a
verification mail, the realm's forgotten-password page — the shell never carries a password (the one
it was handed is dropped), never sends a mail, never decides an identity, and a door's promise never
settles, since the page is leaving. The seven one-time Firestore sweeps became the keeper's own
audits and repairs on the node (migration 061, `POST /v1/repairs/command`, written in the layers:
a service over a repository), with the origin's names and report shapes, because what they mend is
what ARRIVES otherwise — the crossing's legacy records, a soil older than its rules. `claimSuperAdmin`
answers no by the node's law. REJECTED: handling a password in the shell and posting it to the realm
(the issuer alone sees a password); making the five hands succeed with a fake user (a promise that
never settles is honest, a user that does not exist is not); mending a sealed block's type, visibility,
lid or matchId (canonical content — the origin's hands skipped or predated the seals; here they are
counted and left); a lid minted from now rather than the record's birth (the time inside a name is the
being's own); a second copy of the alignment-match law (lifted to `domain/alignmentMatch`, the
independent hand and the repair share it); an index to write (on this soil the index is the records).
Plain contract — guaranteed: no hand of the independent backend refuses by name; every repair is the
keeper's, idempotent, and leaves sealed blocks untouched; the doors never carry a password. Not
guaranteed: a Google door at a realm without that identity provider (the realm's own error), a sign-up
honouring an origin network invite (the node's door is the community's), the Firebase backend's own
copy of the match law (left as it was).

**2026-11-03 · The API finds its layers** — Zoltán asked for a clear separation of the backend and
the database, the database-specific code told apart, a logic/service layer. We named the layers from
the door inward — HTTP, services, repositories, the pure domain — and refactored the pictures organ
first as the pattern: `seed/api/db/pictures.mjs` owns every statement, the session and the
transaction (the release's facts and apply in one session as the hand; the orphan sweep in one
transaction under the hash's lock with the file taken inside it by the caller); `seed/api/pictures.mjs`
keeps the law and the refusals and knows no statement. REJECTED: a repository per table (the organ
pattern of 044 is per operation — context, law, apply — and a table-shaped repository would scatter
one operation's transaction across several); an ORM or query builder (the soil's functions ARE the
contract, every statement is one `SELECT seed.<x>(…)`); moving the transaction boundary into the
service (it is PostgreSQL's own, and a service that knew `BEGIN` would know the soil); refactoring
all 131 statements of `database.mjs` and the five other organs in the same batch (the pattern earns
its review first). Plain contract — guaranteed: the pictures organ runs the same tests through the
layers, and no new organ is written with SQL in a service. Not guaranteed yet: the other organs and
`database.mjs` (their own rings), a second soil (the repositories are PostgreSQL's by design, not
an abstraction over databases).

**2026-11-03 · A community leaves, and the fossils go** — Zoltán asked for a whole community to be
exportable "with the tree etc. of its members", and for every fossil to be removed. The world of a
community (`domain/communityCrossing`) is three belongings said out loud: the circle (anchor, keeper
mirror, member/keeper/steward links) travels whole; everything a member anchors travels with them;
every being placed at the community by its place of record travels whatever its anchor — places
resolved through the charter's faces (a door and its domains are one place) and the hand's own
aliases, because the soil's `domain` field mixes doors, old `web.app` doors, foreign websites and
nothing at all. Then what belongs by field, every edge whose both ends travel, and the public person
record of everyone named. Measured on the real soil, the chosen policy makes every community carry
the keeper's whole garden, since one person anchors most trees and sits in every circle; Zoltán
chose it knowing that. REJECTED: "placed beings only" (too thin — a member's trees would stay
home); "each member's own life trees only" (the four `defaultTreeId` fields cannot tell a person's
tree, and the keeper's nature trees would never travel); carrying a guest tree with the forest it
grows in (the garden law keeps its domain and ownership); carrying an edge with one end outside
(a dangling bond — named as left instead). The fossils: `scripts/sweep-fossils.mjs` is a dry run
unless told; at the keeper's word it removed the 2025 `organisations` collection, 23 stale index
entries, 5 blocks of deleted trees with what hung under them and 14 records under deleted parents,
named 13 accounts with their person's lid, and gave 5 persons one name — the lid `persons` carries,
which every login serves — re-pointing the index as the governed act it is. REJECTED: marking the
debris blocks instead of removing them (their trees are gone; a mark on debris is a mark on nothing);
keeping the backfill's `users` lid (nothing but the index knew it); re-minting the two `shelters`
links' version-4 lids without a word (reported, left). Plain contract — guaranteed: a community
bundle verifies and lands by the one law; everything that touches the community and stays is named;
the sweep never removes what it has not listed. Not guaranteed: a member's beings travelling with
ONE community only (there is no home for a person yet), departed uids crossing, the two old-lid links.

**2026-11-03 · The origin leaves** — Asked whether the second node could now fire up and import
the data exported from lightseed.online, we found there was no road: `seed:export` reads a
PostgreSQL node, the browser's export is a ZIP of another shape gathered with one hand's sight,
and nothing read the origin's Firestore as the travel plan. We grew `seed:export:origin` as the
same law on the other soil: one read-only transaction at one moment, the crossing map's
collections and groups, values in the shape the soil stores, the head signed by the origin's own
version-1 charter — `domain/crossingCharter` lets each charter answer for its own soundness,
since the head carries only the nodeLid and the domain. The hand refuses rather than drops: an
unnamed collection stops it (`--leave` by name), a record the landing law would refuse and a
block whose chain does not meet are named and left behind only on the hand's word, and the
sealed bundle is verified before it is written. The first real census found the soil's own debts
and named them in `left.json`: five blocks of deleted beings, two shelter links with version-4
lids from the July seeding, five persons wearing two true names, thirteen accounts without a
name while their person has one, two departed accounts still named by their traces, a
two-record `organisations` fossil (now excluded by the plan) and a node-held credential the
census mistook for a person (`credentialHolderUid` is dual-typed like `validatorId` and left the
automatic census). REJECTED: converting the browser's ZIP; a snapshot without a read-time (a
smear is not a census); widening the landing law to admit version-4 link lids or persons without
a lid (a second truth about names — the origin mends, the law stays one); pruning broken chains
silently; dropping an unknown collection by default. Plain contract — guaranteed: a bundle
`seed:export:origin` writes verifies and lands by the same law as a node's own, and everything
not carried is named in `left.json`. Not guaranteed: logins or bindings on the far side (the
binding ceremony is the next ring), media, a mended origin, overlapping imports.

**2026-11-03 · A picture leaves the second node** — The independent node could take a picture
but never let one go: `releasePicture` warned and returned, every replaced logo or hero and
every dropped gallery image stayed in the store for good — and, found on the way, no
appearance seat could be dressed on this soil at all, because the independent `uploadImage`
sent the extension-less paths the components ask for (`communities/<id>/logo_<ts>`) straight
to a store that refuses a name without the bytes' own extension. We grew the release as the
origin's law in the organ pattern (migration 060, `seed/api/pictures.mjs`): the soil reads the
facts under locks (the manifest, the holder's document, the actor's standing — re-proved, and
the holder the law named held to the path's own), the shared `domain/pictureRelease` decides
the seat and whether the holder still shows the path in either form the node writes a door,
and the manifest is taken. Because the files are content-addressed and shared by every manifest
naming the same bytes, the release never unlinks: each hash becomes an orphan mark, and the
sweep frees a file only when no manifest names it, under the hash's advisory lock in the
transaction that lifts the mark — right after the release, and nightly as the clock's third
job for what a disk's refusal or a crash left behind. A publish takes the same lock and the
API checks the files still stand under it before the insert, encoding once more when a sweep
got there first. The independent upload hand now passes the shared darkroom and names the
picture by its bytes, as the origin's does. REJECTED: unlinking inside the release transaction
(a commit failing after the unlink leaves a manifest naming a file that is gone — the mark is
the only order that cannot corrupt); a reference count on the file (a second truth beside the
manifests, drifting with every crash); a grace period instead of the lock (a window is a
window); leaving garbage to the operator (a node must keep its own ground); a bespoke SQL
seat law (the law is one source, mirrored to the functions and bundled to the soil). Plain
contract — guaranteed: only appearance seats release, only by the anchor, a keeper, the
person or staff, only once nothing shows the path; a shared file survives every release but
the last; no manifest ever names a file that is gone; the independent upload lands at the
name its bytes earn (`tests/seed/pictures.postgres-test.ts`, `tests/seedMediaStore.test.ts`,
`tests/seedMedia.test.ts`, `tests/pictureRelease.test.ts`, the local walk). Not guaranteed:
that a file whose sweep failed is freed before the next night; that the face's cached previews
(`previews/<lid>/`) are swept — they are keyed by picture digest and bounded by the face, not
by this release; the browser's network badge during an independent upload.

**2026-11-03 · The second node wears its own name** — The independent build read the origin's
charter (`src/config/charter.json`, synced from the root `node.json`): its shell was titled
Lightseed, its card and canonical pointed at lightseed.online, `robots.txt` named the origin's
sitemap, the public envelope was the origin's, the push public key was the origin's (no push
subscription made on another node could ever have been served), share links and the
newsletter's home domain were the origin's, and the bundle carried the origin's Firebase
project, API key and auth domain through the client environment. We made the build take the
charter it builds AS — the checkout's under the Firebase soil, the installation's own
version-2 charter (`SEED_CHARTER`, the `node.json` seed:configure wrote) under the independent
one — and derived in one place (`domain/charter`, the shell section) everything the shell
wears: the `%VITE_NODE_*%` words escaped once at the boundary, the structured data serialised
from the charter (never templated by hand — `index.html` names no node any more, and a test
holds it so), the web manifest, `robots.txt` and `/.well-known/lightseed.json`, both now
emitted by the build for either soil (the sync no longer writes the envelope). The client's
`config/charter` reads the independent charter at run time (`SEED_NODE_CHARTER`); the
checkout's `charter.json` is loaded empty into that bundle, the Firebase client environment is
not defined there, the Firebase preconnects are stripped — the walk's bundle holds no project
id, key or auth domain of the origin. The application origin must be an https origin at a host
the charter answers at (a port allowed), or the build refuses. REJECTED: dressing the
independent shell after the build as the origin dresses its faces (`face-og.mjs` — a second
mechanism for one truth, and the run-time charter would still have been the origin's);
refusing `&`, `<`, `>` and `"` in a node's words so they could be templated raw (escape once
instead, and serialise the structured data); keeping the two public files in `public/` beside
the build's own (two sources of one truth); templating the structured data with placeholders
(a quote in a name would have broken the JSON). Plain contract — guaranteed: the independent
shell's title, card, canonical, structured data, manifest, robots, envelope, run-time origin,
domains, keeper seat and push key are its charter's (`tests/charter.test.ts`; the local walk
through the edge); the origin's shell is the same in substance (its twitter description and
structured-data description are now the charter's one description); a shell is only built
for a host its charter claims. Not guaranteed: that the words make a good card; the keywords
meta stays the product's words, not the node's; a face host's front door on an independent
node (`/` at a face's own domain) still wears the node's card, where the origin dresses each
face at deploy — the being card covers `/b/`, not a face's home.

**2026-11-03 · The second node shows its face** — The origin node speaks to strangers and
crawlers through four Cloud Functions behind hosting rewrites: the being card at `/b/<door>`
(the deployed shell with its head meta swapped to a public being), the small face picture
behind it, the living sitemap and the face feed for mother sites; the independent node served
the plain shell at every door, so a shared link showed the generic card and no search engine
could find a public tree. We grew THE FACE OF THE NODE (migration 059, `seed/api/face.mjs`,
the law in `domain/facePage` beside the shared `domain/facePreview` and `domain/faceEvents`).
The card reads the being as a STRANGER reads — the runtime role under the row policies with no
session — and applies the origin's card gate on top (a bed's absent visibility is not public,
a Light House needs an explicit public, an addressed reach never), so a private name cannot
leak through either door alone. The shell is mounted read-only beside the API and read from
disk — the origin's mirror-guard lesson (a function fetching its own shell through its own
address looped twenty-two million times) made a network fetch unthinkable. A foreign picture
is fetched only by https, only after its address is looked up and found public (no loopback,
private, link-local, carrier or reserved range), never following a redirect, bounded in size
and time: the node's picture-maker must not become a door into the node's own network.
Should the API answer 5xx or nothing, the edge serves the plain shell (or og.png) itself —
never a broken page. REJECTED: letting the card lean on the row policies alone (a bed with an
absent visibility is readable by a stranger under 051 — recorded here as a known looseness of
the policies, not of the card); rendering the card in the browser (a crawler runs no script);
fetching the shell from the edge (the loop); a face picture from any http URL as the origin
allows (plaintext from the server, and the private-address hole); an OPTIONS preflight on the
feed (a plain cross-origin GET needs none, as the origin's embed proves). Plain contract —
guaranteed: a being not public to a stranger never names itself on a card, a picture or the
sitemap (`tests/seed/face.postgres-test.ts`, `tests/facePage.test.ts`); every value entering
the shell is escaped once and never expanded as a replacement pattern; a forged Host never
enters a URL; a foreign fetch never reaches a private address as resolved at the time; the
feed carries exactly the seven fields the origin's does. Not guaranteed: a DNS answer that
changes between the lookup and the fetch; that a crawler honours any of it; the independent
build's generic card and robots.txt still wear the origin charter (the build reads
`src/config/charter.json`, not the node's charter) — a build-time item, named in PARITY.

**2026-11-03 · The second node keeps time** — The origin node's two scheduled hands run on
Cloud Scheduler (the thirst check every morning at 08:00 Brussels, the stay leaves every night
at 03:00) and its planting caps are a trigger that uproots an over-cap newborn after the fact;
the independent node had no scheduler, so a thirsty tree never asked and a completed stay never
became a leaf. We grew THE CLOCK (migration 058, `seed/api/clock.mjs`): a ledger (`seed.clock`)
of jobs with a due moment and a lease, taken every minute by the API process, each run settled
at the next due hour the pure law (`domain/clock`) computes in the installation's zone
(`SEED_CLOCK_TIMEZONE`, the origin's by default). THE THIRST is the origin's law restated on the
shared `domain/watering` law (`domain/thirst`): overdue marked, quenched cleared, one ask a day
when someone besides the anchor would hear — the standing ask rewritten, else a new reach in the
guardians' thread, through the principal with the tree's face — and the outbox row for the
courier inserted by the clock itself, since the trigger of 056 speaks only for a session's own
write. THE LEAVES is the origin's record field for field (`domain/stayLeaf`), the guest's tree
face only, sealed with the canonical hash in the API and applied under the bed's lock with the
head re-checked (LS032 refuses a moved head). The planting caps moved to a BEFORE INSERT trigger
(`seed.tree_caps_on_insert`): an over-cap tree is never born, through any door. REJECTED: a
cron container beside the API (a second process for two jobs, and a second place to deploy and
watch); running the jobs on every API boot alone (a node that stays up never runs them);
`setInterval` without a ledger (two API processes, or a restart mid-run, would double a run or
lose one); reverting a bed's over-cap home-move after the fact as the origin does (the document
rule already refuses it at the write, 051 — recorded in PARITY only now). Plain contract —
guaranteed: a job runs once per due moment across processes and restarts (the lease and the
settle, `tests/seed/clock.postgres-test.ts`); the next due moment crosses daylight-saving changes
without a lost or doubled run (`tests/clock.test.ts`); the thirst asks exactly when the origin
would and in its words (`tests/thirst.test.ts`); a leaf hashes as the origin's would
(`tests/stayLeaf.test.ts`, the Postgres test recomputes it); no HTTP request reaches the clock's
doors. Not guaranteed: that a run happens at the hour (a sleeping node runs it when it wakes);
delivery of the thirst's ask where the mail organ is not grown (the reach stands in the thread
alone); the origin's own scheduled runs are untouched by any of this.

**2026-11-03 · The second node reaches a model, and keeps a key** — The origin node proxies
Gemini and Claude through two Cloud Functions and keeps BYO provider keys under Cloud KMS; the
independent node had neither, so twelve hands refused (every model call, the keeping of a key).
We grew ONE AI organ (migration 057, `seed/api/ai.mjs`, `POST /v1/ai/command`) with two halves.
THE HAND (`generate`): the shell sends the transcript and the voice — the words are now the
domain's (`domain/aiPrompts`), lifted from the Firebase module so both backends ask the same
questions — and the node decides WHOSE KEY answers. First a credential kept for the hand or for
a place it belongs to (`seed.credential_take`: one's own; a community's as member, anchor or
staff — the origin's canUseCredential), opened in the API for the length of one call; else the
node's own key, which is a MEMBER BENEFIT as the ring of 2026-08-25 decided (`seed.ai_gate` →
`nodeAiRefusal`: staff always, everyone when the dial `config/limits.nodeAiValidatedOnly` is
off, else an initiate or the anchor of a validated tree) and counted by the day in `seed.usage`
(21 texts, 3 pictures; an image model or an image ask counts as a picture, so no client can
draw a picture from the text allowance). The provider is asked OUTSIDE the transaction through
its own SDK (`seed/api/aiRails.mjs`); its failure speaks by name — a rejected key, a rate limit
(Gemini retried with the origin's patience), a plain failure — and the day is counted either
way, as the origin counts before it calls. THE KEEPING (`save_credential`): a key is sealed in
the API (AES-256-GCM under the installation's `SEED_CREDENTIAL_KEY`, bound to its row name so a
ciphertext moved to another row will not open) before it touches the soil; the soil keeps
ciphertext and a four-character hint, never the key; no route returns one. One deliberate
tightening: the connection is mirrored onto an intelligence only when the hand may write it (its
author, or staff) — the origin merges unconditionally, which let any hand flip any
intelligence's `connected` flag. REJECTED: raw HTTP to the providers (the SDKs the origin runs
are the parity); a per-provider encryption key (one installation key, rotated by re-entering);
storing the node's own keys in the database (they stay environment, never soil); streaming
replies (neither node offers them). Plain contract — guaranteed: a kept key is never readable
through any route or any table dump without `SEED_CREDENTIAL_KEY`; the node's key is spent only
by a hand the gate admits, at most 21 texts and 3 pictures a day; the quota is server-held
(`seed.usage`), the client's mirror advisory; a hand naming a credential it may not spend gets
the node's path in silence, as the origin does (`tests/seed/ai.postgres-test.ts`,
`tests/aiRequest.test.ts`). Not guaranteed yet: a real provider has not been called from a
running installation (the rails are the SDKs, the tests stand-ins; the first live call is the
installation's); OpenAI, DeepSeek and local rails (they answer the origin's "not connected"
line); the in-app dial for `nodeAiValidatedOnly` (the keeper sets the config document).
Losing `SEED_CREDENTIAL_KEY` loses every kept key, and says so in the README.

**2026-11-03 · Letters leave the second node** — The origin node sends mail by writing a
document the Trigger Email extension carries, and answers document events with Cloud
Functions; the independent node had neither, so nine hands and three effects refused. We grew
ONE mail organ (migration 056, `seed/api/mail.mjs`) with two halves. The hands: `POST
/v1/mail/command` — `send_system` (the node composes the letter from plain words and an
optional http(s) link, dressed in the voice of the place whose door the hand stood at, under
the origin's quota of twenty a day for every hand but staff), `send_newsletter` (the keeper's
or the node staff's fan-out, one letter per active subscriber at the place with its own opaque
unsubscribe token and RFC 8058 headers, the place stamped in the same transaction), `status`
(the sender's own letter's delivery, in the extension's shape so the shell's reader keeps its
contract). The effects: the TRIGGERS of a request's own write leave rows in `seed.outbox` — a
reach, a join request, a first profile — and the courier composes each from facts the context
functions read (recipients, addresses, opt-outs, quiet, devices, the place's voice), lands the
letters in one transaction with the throttle marks, then knocks on devices; an accepted
network invitation mints `welcomed_by` and, only when the inviter belongs, `member` and
`invited_by` INSIDE the acceptance (the soil mints the lids: `seed.lid()`). The courier carries
due letters over SMTP (TLS, or a declared plaintext catcher on the Compose network alone) with
the law's patience — five attempts, doubling waits, `ERROR` out loud — and sweeps words after
thirty days. The words are the domain's (`domain/mailLetter`, a transcription of the functions
originals, held by hand not test since functions/core cannot be imported); the sender and the
node's name are the charter's (`SEED_CHARTER`); the couriers are the installation's secrets.
The address a login carries is remembered on the account only when the issuer itself verified
it (the realm's new `lightseed:email` scope), and is never identity — the subject binds, the
address merely lets a letter arrive. **Plain contract.** Guaranteed: no letter is composed by a
client; no hand reaches the queue or the outbox except through the organ's doors; an import or
an owner's repair never re-sends a letter (no session, no effect); a reach writes to a
recipient at most once per thread per ten minutes; membership is minted only where the inviter
belongs. Not guaranteed: exactly-once delivery (a courier dying mid-send may deliver twice —
at-least-once, bounded by five attempts); a digest instead of a skip inside the quiet window;
the issuer's own verification and recovery mail (the realm's SMTP, configured separately);
the scheduled thirst's reach (it leaves no effect until the scheduler is grown).

---

**2026-11-02 · One door for every document, and the organs** — The independent node's
remaining 265 refusing hands were almost all DOCUMENT hands — a read or a write the rules
judge — so instead of one SQL command per hand the node grew ONE door: `GET /v1/docs/<collection>`
and `POST /v1/docs/command` (migrations 050–053), the law of `firestore.rules` translated
collection by collection into SQL rule functions (`seed.rule_<collection>`, the five actions),
the row policies asking the same `list` rule, and `seed.doc_write` locking the row and applying
the Firestore-shaped patch (server time, delete, array union/remove, increment, dotted keys,
set-merge, `expect`). Decided: an anonymous hand may reach the door — the RULES decide, as they
always did; a list rule's default is a security parameter and stays non-public; node-local
records that never travel (push subscriptions, bed holds) live in the `seed` schema; the stays
occupancy mirror is a trigger that refuses a double booking. With the door, some two hundred
hands were ported mechanically and the remaining refusals became a short, honest list. The
SERVER hands became THE ORGANS (054): context/apply pairs the API drives — facts read under
locks, the PURE LAW from the shared domain bundle, one apply in the same transaction. For this
the domain now speaks the mint's judgment itself (`judgeWitness`, `releaseRay`,
`kindleDayKeyFromMs` in `domain/light`, the functions' copy held equal by tests/mint.test.ts),
the decision seal is re-verified on server ground signature by signature before the commons
moves, DNS is observed OUTSIDE every transaction and re-checked under the lock before the
server-only mark is written, face doors are named by the installation (`SEED_FACE_DOORS`) and
granted by the steward's hand, and the account's departure is one transaction (the last spend to
the heir through the prism, every record, the login binding). Decided with it: THE NODE'S
KEEPER IS APPOINTED BY THE INSTALLATION (`npm run seed:keeper`), never by a public first-visitor
claim — `claimSuperAdmin` refuses by name on this soil. And THE CROSSING (055): `seed:export`
reads every travelling collection through one closed map from the travel plan to the soil
(`domain/seedBundle`), carries the beings index as a computed witness and lets the custodian
seal the manifest with an Ed25519 key kept outside the node (the public anchor written beside
the bundle, to travel by another road); `seed:import` verifies structure and seal, plans the
additive merge with the shared planner INSIDE one serializable transaction under the crossing's
advisory lock, lands every planned record there or nothing, and remembers the crossing in
`seed.crossings`. One extension of the merge law: an identity is anchored on the far side by a
person record carrying the same LID — OR by a login the installation bound to that uid by
reviewed configuration (`loginBound`, set by the executor from the node's own explicit bindings,
never by the operator's file), so a person may arrive before they have spoken there; a bound
login never overrides a person already there under another LID. Rejected: dropping admins/config
from an incoming bundle at import (it would break the sealed census — the exporter leaves them
home with `--without-authority`, or the receiving node decides locally); DNS inside the
transaction; a runtime grant on the crossing (it is the owner's ceremony, like a migration).
Named, not hidden: the mail organ, the AI organ, cross-node SSO, the scheduled thirst and stay
leaves, previews/feeds/sitemap, picture release, media in the bundle, identity enrollment at
scale — the burn-down is 29 hands (seed/PARITY.md).


**2026-11-01 · The application learns the second soil's name** — Zoltán handed Aspen the
independent-node goal Lumo had carried ("finish the full-feature Firebase-free independent node
… preserve existing functionality; do not commit without approval"). The contract (ARCHITECTURE
→ Independent node) wants the ORIGINAL application running without Firebase, and seed/web was
only a preview beside it; so the first move is a seam, not another port. Every caller now imports
the service layer as `@backend` — a Vite/Vitest alias and a tsconfig path — and the BUILD chooses
the soil: the default resolves to src/services/firebase, `vite build --mode independent`
(`npm run build:independent`) to src/services/independent, builds no SSO door, carries the
installation's HTTPS origins instead of a Firebase config, and refuses the bundle if any
Firebase module reaches it. Decided with it: (1) the shared types name no vendor — `Lightseed`
is four fields, entity moments are `Stamp`, components make stamps through `stampOfMs`/`stampNow`
and carry page cursors as the backend's own `*PageCursor`; (2) the four services that still
spoke Firebase directly (intelligence, keys, push, gemini) and the graph store's adapter choice
moved under the Firebase backend; the last direct document reads and writes (host standing,
guardian repair, the default tree's person mirror, a pulse's AI reading) became backend hands;
(3) the PARITY LAW: src/services/backendParity.ts proves at compile time that the independent
backend exports every name the Firebase backend exports with a compatible type (the core minus
its SDK handles), so a missing hand is a tsc error, never a runtime crash; a hand not yet grown
is `unported('module.name')` and refuses by name when asked (toast key backend_unported). (4) The
independent backend's first hands stand on Lumo's session and API: the OIDC session as the
sign-in (AuthModal draws one issuer door when `authCapabilities().issuer`), profile read/save,
trees (reads, planting, prose edits), pulses (reads, minting through the block command, signed
by the device key when one is published, unsigned when none), visions and communities (reads,
birth, joining), the /b/ door through /v1/beings, media upload. Honest limits, by name: staff
standing is not yet readable through the API, so every hand is an ordinary member there; Light
Houses, node limits and config switches answer empty; the profile is polled every twenty seconds
in place of a live channel; a first sign-in with no name yet has no portable name until the
hand names itself. The burn-down this evening: 370 hands, 289 still refusing (seed/PARITY.md
keeps the table). Rejected: extending the seed/web preview further (it cannot become the
contract), and a runtime switch between soils (one bundle must never be able to fall back to
the origin node's Firebase).
  *The same evening, the first walk.* The node got its EDGE: one Caddy in seed/docker-compose.yml
(profile `edge`, seed/Caddyfile) serving the built shell at every door, /v1 to the API on the
same origin and the issuer at its own host, ACME on a VPS or an internal CA for a local walk; the
issuer joins only the shared `lightseed_edge` network. A local installation (gitignored
seed/local, a named database volume — the macOS bind mount breaks initdb) was walked with a
headless Chrome driven over the DevTools protocol: the original application booted Firebase-free,
signed in through the issuer's door, and a synthetic hand planted a tree — the node minted the
tree, its Root Vision and the person in its own transactions. Three things the walk taught,
decided: (1) an unported hand REJECTS, it never throws at the call — a synchronous throw inside
an effect unmounted the whole shell on the first refused hand; listener-shaped hands return a
silent unsubscribe, and the console names every refusal; (2) the pure halves of intelligence
(the voice and the active choice), keys (the three refusals, verify, availability) and push (the
device's half) are shared modules, not per-backend copies; (3) a first sign-in takes its NAME from
the issuer's ID token — a new default client scope `lightseed:name` carries name and
preferred_username in the ID token alone, never the API token — so the shell can write the first
profile as it once took a provider's name; the API still binds the subject, never the name.
Still open from the walk: a reload forgets the session (tokens live in memory; a silent
re-authentication through the issuer's SSO session is the next step), and the rooms that still
refuse are listed in seed/PARITY.md.

**2026-11-01 · A closed door is heard** — Zoltán opened a shared tree link signed out and saw
nothing at all. The /b/ door's refusal toast ("a being you cannot see from here") was spoken
while the shell still held its neutral loader (the pending door of 2026-09-29), so no ToastHost
was mounted to hear it — the word was dropped for every refused visitor, signed in or out, since
that ring. The toast now has a plain bus (components/ui/toastBus, tested): a word said to an
empty room is held and spoken the moment the host mounts, let go after ten seconds (a
custom-landing domain mounts no host; a stale word belongs to a page already left). The refusal
also learns who it speaks to: signed out, "not public — sign in, it may open for you"
(being_link_not_public); signed in, the circle word as before. Seen live, Zoltán asked for more
presence: the toast now wears the node's own light — a larger halo in the theme's primary,
breathing, red for errors, stilled under reduced motion (index.css .toast-glow) — and dwells as
long as its words need (toastBus dwellMs: a base per kind plus a breath per character, capped;
the refusal sentence stays about six seconds). Two mends from the same review
(Zoltán: "add 1 and 2"): the COMMUNITY LINK — CommunityMembers mints /b/<community lid>, and the
index answered "not for you" for communities though they are read by all — now opens the
community as the /i/ door does; and a REFUSED DOOR no longer searches blind — once the index
has named the address and the rules refused the read, every visibility-pinned list the search
would run is a subset of that refused get, so one bare ask of the named collection remains
(domain/beingIndex searchAfterIndex, tested): eight refused round trips had held the loader
five seconds before the word. Not decided here: a door that offers sign-in / membership in a
modal (next), and a Light House's secondary homes, which the client gate admits and the read
rule does not.

**2026-10-31 · A true name finds only what its reader may see** — Independent
local LID lookup queries authoritative records with current visibility, returning
only their kind and address. Public person identities use a narrow projection;
private accounts stay closed. Multiple visible matches require review instead of
choosing a winner. Hidden duplicates are not disclosed, so this is a finding aid,
not a global identity audit or an immutable registry. Existing records become
searchable through non-unique indexes without an identity-rewriting backfill.
Light Houses, registry governance, federation and original QR navigation remain.

**2026-10-31 · A lineage gathers into one circle** — Independent event circles
now lock their lineage, current host authority and captured participating trees. One
transaction forms the invite-only community, its LIN relationships and event memory;
competing asks reuse it, and node capacity is shared with ordinary community founding.
A missing or unrelated remembered circle refuses instead of silently replacing it.
Membership remains the host's gift under the existing law, not consent; people may
leave and a later explicit gather may add them again. PostgreSQL tests prove capacity,
concurrency, authority and rollback. Browser controls remain unfinished.

**2026-10-30 · A gathering can change its words without changing its birth** —
Independent events now create with server attribution and protected birth proofs.
Author, current community keeper or staff may edit content; the original author,
identity, seal and lineage stay. Published pictures are explicit replacements, while
omitted pictures preserve imported references. Adoption is forward only, by a keeper
of the community at the event's existing domain; authorship cannot move the event.
Chain-bearing records refuse this mutable path. Browser controls, deletion policy and
forming a community from the gathering remain unfinished.

**2026-10-29 · A gathering repeats through lineage** — Independent event duplication
preserves the existing editable-occurrence model: a fresh event and one permanent
`descends_from` link, not a tree-chain append. The current author, community keeper or
staff may copy; new identity/author replace the parent's, while place and visibility
remain. Participation and circle-formation memory do not follow. The event, private
birth proof and lineage edge commit atomically; failure leaves none of them behind.
Creation, editing, adoption and forming a community from the event remain unfinished.

**2026-10-29 · An alignment needs two present hands** — Independent proposals derive
the recipient from the matched pulse's author, not a caller-supplied identity or the
tree's anchor. Acceptance rechecks both people's current tree authority and commits
both sealed records, heads and answer atomically. Same-tree proposals refuse; rejection
and acceptance cannot both win. Negotiation notes stay with participants (staff may
read), tightening the original public proposal policy. Exact recorded parties retain
paired records, while ordinary readers must see both trees. Tests cover authority loss,
private counterparts, concurrent answers and full rollback. Preview and original-app
alignment controls remain unfinished.

**2026-10-29 · The listing may change; the agreement stands** — Independent offering
edits preserve the birth hash and protected original proof. Kind, bed, source and
recipient stay fixed; accepted words cannot be retold even by staff. Author-only
pause/reopen is separate from final answers. Withdrawal and current-recipient decline
serialize with acceptance so one final answer wins, and a paused offer can still be
declined. Preview controls cover pause/reopen, confirmed withdrawal and decline;
creation and edit forms remain unfinished.

**2026-10-29 · An offering and its quiet knock are born together** — Independent
creation writes the listing, protected legacy birth proof and private recipient
reach atomically. Names and recipients come from locked records, source/bed authority
is checked, and private referenced beings require a private listing. Current recipient
carers can read the addressed offering without receiving the author's proof or private
profile. The original preimage stays off the mutable public document so a later edit
cannot reveal old private words. Stored notices now exist; external mail/push delivery,
creation UI, edit/withdraw/decline and protected proof export remain unfinished.

**2026-10-28 · Both names need a reading key** — An accepted-offering twin names
two beings. Copying a public offering label must not expose a private counterpart.
Independent pulse reads now require ordinary readers to see both bearers (private
trees require circle standing), while the accepted offering's exact stored twin IDs
preserve both records for its offerer and acceptor. Staff retain their existing
access. Neither content nor seals change; this is a read-policy correction to the
existing Firebase behavior. The acceptance endpoint is now wired; offering creation
and its browser acceptance flow remain unfinished.

**2026-10-28 · An offering answers on both chains or neither** — Independent
acceptance locks the offering, both bearer heads and current authority links. Both
canonical agreement records, both advanced heads and the final answer commit in one
transaction. Competing acceptance creates one pair; failure at the answer rolls the
whole operation back. These remain server seals, not participant signatures, and no
light moves. The database operation is implemented; HTTP exposure waits for the
private-bearer visibility review and the browser flow remains unfinished.

**2026-10-28 · An uncertain reply does not repeat the hand** — Independent browser
minting prepares copied content against the current identity and head, signs with the
matching non-extractable device key, and consumes each review before submission.
No network failure triggers a replay or automatic re-signing. Users inspect history
before preparing another attempt. The node remains the authority: real API tests
reject stale heads and unauthorized authors even with valid signatures. A separate
browser fixture proves review, device signing and uncertain-response feedback;
complete OIDC/browser/API integration and other block forms remain outstanding.

**2026-10-28 · A history window carries no extra key** — Pulse list filters narrow
records; they never authorize them. PostgreSQL applies current circle/community and
addressed-message rules to each row, including publicly mislabeled private reaches.
Precise timestamp/ID cursors paginate only authorized rows. The preview omits message
types and labels its content-hash check narrowly: a matching hash does not prove an
author's lineage or a complete chain, and an invisible predecessor is not evidence
of corruption. Database and Docker tests enforce access; a synthetic browser fixture
checks pagination and matching/altered feedback. Original-app integration remains.

**2026-10-28 · A node holds the head while the hand signs** — Independent tree and
vision minting reads standing, named staff hands, the signing identity and the chain
head under transaction locks. Shared laws judge content and Ed25519 proofs before a
canonical append; the pulse, head and care/watering effects commit together. Signed
requests for a moved head refuse instead of being silently re-signed. The existing
unsigned path remains only for accounts without a published key; malformed published
identities cannot use it. Stored prior-field memory prepares compatibility with the
unmint model without implementing or modifying unmint. Reads, UI integration and
twin mints remain explicit outstanding work.

**2026-10-28 · One chain law crosses the node boundary** — The independent Docker
builder compiles the existing pure birth, signature, hash, watering and touch-memory
functions into a standalone module. It does not create another hand-maintained mirror.
The build rejects non-domain dependencies and missing runtime exports; compiled-byte
parity and runtime-image checks guard the boundary. Compiler dependencies remain in
the build stage. This makes the law available; it does not yet implement atomic
independent minting, visibility-filtered chain reads or original-app integration.

**2026-10-25 · A vision keeps its own privacy** — Independent vision reads retain
the author boundary rather than inheriting the tree circle's keys. Public/node/own
author/staff reads are filtered at PostgreSQL; joined links are not access grants.
Newest-first cursors preserve microseconds and deterministic ties. Legacy direct
reads remain possible without exposing unstamped visions through broad discovery.

**2026-10-25 · A tree participates through its keeper** — Independent participant
markers require the tree's keeper or named staff hand, not a steward's wish. The
marker does not grant target access, change tree privacy, or reserve event capacity.
Participant lists keep row-level visibility and exclude beds and secret trees.
Full event lifecycle remains a separate responsibility, not an implied graph power.

**2026-10-25 · A request is answered with an invitation** — Independent tree
keepership requests confer no role. Answering offers a role and removes the request
in the same transaction; failure preserves the request, and the recipient still
accepts separately. Secret-tree requests stay in the private ledger so the public
graph cannot reveal who asked about a secret tree.

**2026-10-25 · A garden does not take the tree home** — Independent `grows_in`
commands preserve ownership, home domain and privacy. Carers enter open gardens;
door-keepers welcome through closed doors. Secret trees never enter this public
relationship. The link grants no membership or reading key, and either authorized
side may withdraw it without touching the tree or its chain.

**2026-10-25 · Two communities speak in two directions** — Independent community
attestations preserve the four existing relationship meanings. Each source keeper
controls one direction; stewards do not inherit the outward voice. Removing one
statement preserves the reverse. Reciprocity stays derived, and neither direction
grants membership or keeper authority. Named staff minting controls remain effective.

**2026-10-25 · Following does not cut a private key** — Independent graph care
writes bind the source to the verified caller, except a keeper releasing a guardian.
Private and secret trees reject self-following; keeper grants remain invitations.
Repeated follows preserve their LID and timestamp so retrying cannot rewrite
guardian tenure. Community stewardship stays behind its membership transaction.

**2026-10-24 · The graph reads through another door** — Independent reads now
implement all five Store query shapes, including whole-relation pagination and
secret-circle authorization. The adapter preserves the existing timestamp and
secret/public deduplication contracts, and discards a paginated result if identity
changes. It is explicitly a read adapter; unfinished relationship writes cannot
be hidden behind successful reads or a backend toggle.

**2026-10-24 · Personal appearance stays with its account** — Independent profile
pictures use the existing private account logo/banner fields. A consistent public
person and private account must agree before a reference changes. The operation
preserves identity and unrelated settings, requires published local media, and
never rewrites identity-provider claims. Detaching keeps the bytes until the separate
release lifecycle is implemented.

**2026-10-24 · A tree arranges its pictures without rewriting growth** — Migration
020 accepts ordered published image paths through the existing tree edit authority.
The server keeps the cover equal to the first picture; detaching display pictures
never alters signed growth fields or deletes image bytes. The preview supports local
images; imported external references remain untouched pending migration support.

**2026-10-24 · Pictures keep their bytes** — Independent image uploads now publish
immutable manifests after local re-encoding and variant creation. Canonical person
and keeper identity authorizes writes; public reads retain the current storage
contract. Hash-checked files live on a persistent volume. This is storage transport,
not completed attachment, release, backup or signed-export parity.

**2026-10-24 · One person keeps one portable name** — Independent profile saves now
mirror the canonical person UID/LID into the private account. A missing mirror can
be filled, but a disagreement or an imported private identity without its person is
refused for review. Renaming cannot silently adopt or replace a portable identity.
This closes a prerequisite for personal media ownership and future import/index
work without rewriting existing records wholesale.

**2026-10-24 · The circle takes a public name once** — Independent circle formation
now locks the root and circle, verifies a circle or root-tree keeper, and stamps its
public formation once. Birthplace comes from the root's normalized garden; no address
or new keeper seat is claimed. Identity and chain history remain. Missing roots and
secret roots require review instead of publishing a broken or private circle. The
root-tree anchor counts as a keeper even after succession, matching the domain law.
Database-only operations retry bounded, explicitly aborted transactions; uncertain
commit outcomes are never replayed.

**2026-10-24 · An invitation can find a name** — The independent invitation forms
now search public person names. The endpoint projects only UID, LID and display
name, never private user records or arbitrary imported metadata; the local UID is
bound to the row address. Search and pagination are bounded. This restores choosing
a recipient without copying opaque identifiers, while full profiles and portable
identity resolution remain unfinished.

**2026-10-24 · A circle opens by invitation** — Independent tree invitations now
separate issuing, claiming and accepting. An open capability reveals one waiting
invitation, never the ledger; one signed-in recipient may claim it. Acceptance proves
the role's standing and commits seats, circle membership and welcome provenance
with the accepted mark. A guardian must anchor a living lifetree; the configured dial
controls validation. A secret tree admits only keepers into its private ledger and
never creates a public circle. Revocation and expiry close public lookup. The preview
connects these doors; original-app integration and full-browser proof remain unfinished.

**2026-10-24 · A private tree keeps its company** — Independent tree keepers may
resign through a locked succession command. A secret tree's private and legacy
public seats count one person once; the oldest remaining keeper receives the anchor,
with UID breaking ties. The last keeper cannot leave, staff status grants no seat,
and a private seat cannot grant power over a non-secret tree. Departing and promoted
duplicates are removed without publishing private seats or changing chain history.
Generic keeper-link deletion is closed so it cannot bypass the transaction. Malformed
successor identities require review. Tree invitations and signed succession remain
separate unfinished work.

**2026-10-24 · Keeping waits for consent** — The independent node now admits
community keepers through their own request answered by a sitting keeper, or through
a sitting keeper's offer accepted by its named recipient. Beds and secret trees
confer no outside standing; qualifying trees and co-keeper seats are checked while
the transaction holds them. Membership, canonical keepership links, the compatibility
ACL mirror and consent consumption commit together. Failed acceptance preserves the
request or offer. Welcome provenance keeps its first mark. Offers remain signed-in
readable under the existing collection law; direct mutation stays closed. This does
not finish full community settings, tree circles or application parity.

**2026-10-23 · Keeping remains, and a tree is born whole** — Independent community
keepers can resign with deterministic succession; the last keeper cannot leave.
Door delegation remains distinct from keepership and cannot outlive membership.
Tree reads now enforce visibility in PostgreSQL, including imported malformed secret
records. Atomic planting checks quotas before birth and commits a lifetree with its
idea-twin together. A private tree's newborn Root Vision inherits privacy; a secret
has no public twin or follow. Exact genesis preimages travel with the new records.
The preview connects tree browsing, planting and basic editing. This does not yet
port beds, media, tree invitations, signed appends or full application parity.

**2026-10-23 · Arrival remembers, identity does not guess** — Community invitations
now admit through a current door and write membership plus permanent arrival marks
atomically. Lists belong to door keepers; held random tokens may be read publicly.
Revocation never resurrects a key. Optional independent enrollment binds a verified
issuer/subject to a fresh local UID, separately from the portable LID and without
email matching or privilege grants. Closing registration preserves existing enrolled
accounts; explicit subject revocation and conflicting-binding refusal are separate.
This is installation policy for now; host-door synchronization and complete account
management remain unfinished. The browser preview connects the invitation journey.

**2026-10-23 · A community door moves as one transaction** — Independent community
founding binds identity and birthplace at the server and serializes node capacity.
Basic keeper edits and membership now share a community row lock, so a closed door
cannot race admission. Leaving removes stewardship with membership and refuses
sitting keepers; generic own-link withdrawal cannot bypass those protections.
The preview connects these commands while the database remains the authority.
Unexpected failures undo the whole operation, including request consumption.
Invitations, keepership succession, complete settings and full feature parity remain
unfinished; no reduced-feature release is declared.

**2026-10-22 · Communities can be seen from the second node** — Public community
list/detail reads now run through the independent API and PostgreSQL RLS. An
invite-only or closed door does not conceal the community document: it governs
joining, matching the existing Firestore contract. Pages are bounded live reads,
not snapshots; SQL IDs win over JSON metadata. No membership, keeper authority or
community write is granted. Migration 005 adds the read policy; replacement runtime
provisioning grants SELECT and readiness verifies it. Database tests exercise both
HTTP behavior and write denial even under accidental DML grants. Full community
creation/editing/joining and browser integration remain unfinished.

**2026-10-22 · A bound login receives a local name** — The independent API can now
create and rename the local person/profile for an explicitly bound OpenID subject.
It does not enroll unknown subjects or infer identity from email. First save mints
a UUIDv7 LID; per-account serialization and a person-LID uniqueness index keep
concurrent saves from splitting that identity. Renaming changes only display names,
retaining LID, signing history and unrelated fields. Two narrow privileged SQL
functions perform this work with fixed search paths and no public execution;
runtime roles still cannot read/write the underlying identity tables directly.
The React preview has a name form. Existing runtime roles must be reprovisioned for
these grants. Imported identity inconsistencies require review, and account linking,
open enrollment, signing keys and full profile feature parity remain unfinished.

**2026-10-22 · The independent door gets a browser hand** — A separate React entry
now signs in through the seed's OIDC provider and confirms the local UID at the
independent API. The existing application still couples sessions to Firebase data
and role checks, so swapping its login alone would mix authority across backends.
The preview therefore has its own build, with Firebase imports forbidden, and
states openly that the rest of the node is still being prepared. A standard OIDC
browser client owns PKCE/state/nonce and refresh; tokens stay in memory, pending
redirect state alone in session storage. A generation-bound session controller
prevents delayed identity/private responses and late renewals from reviving a signed
out or previous account. Tests cover those races and exercise the browser library's
callback against the real issuer. Full-browser automation, local enrollment/profile
records and full application feature/session wiring remain unfinished; no Firebase
production session is switched by this change.

**2026-10-22 · The seed can host its own OpenID door** — Zoltán asks whether an
identity server/OpenID support belongs in the seed. The independent deployment now
has an optional Keycloak issuer with a separate persistent database. We use the
standard authorization-code flow with S256 PKCE rather than inventing a password
protocol. The generated realm disables password/implicit grants, restricts callbacks
to the declared HTTPS application origin, and issues short-lived API access tokens.
Its API profile checks access-token purpose and authorized client; an ID token is
not an API credential. Login remains an issuer/subject pair explicitly bound to a
local UID: it grants no keeper/staff/membership authority and never replaces the
portable LID or signing lineage. The realm explicitly maps the subject claim.
The actual provider flow has a disposable integration test beside the verifier and
PostgreSQL isolation tests. Browser session integration, open enrollment into local
records, SMTP/TLS configuration, complete identity restore and federation trust remain
unfinished. Self-registration is temporarily disabled until that enrollment path
exists, not a reversal of the principle that identity is open. Each independent
node may host identity; no shared central issuer is made mandatory.

**2026-10-22 · A verified hand reaches its own quiet seats** — The independent API
now reads public links and, with configured trust, verifies short-lived RS256 access
tokens before binding a local identity to PostgreSQL. Trust is a pinned public-key
set, exact issuer and audience, access-token purpose and explicit subject-to-UID
mapping. Neither matching emails nor asserted UID/staff claims establish ownership.
The first private feature reads only the authenticated holder's own keeper seats;
RLS still denies other holders' rows and unported collections. Real database/HTTP
and disposable Docker tests exercise signatures, expiry, mapping, isolation, restart
and data restoration. This is not a sign-in release: no provider, enrollment,
browser login/recovery or token revocation ships yet; mapping/key changes take effect
on API restart. The Firebase application remains the active browser implementation.

**2026-10-22 · The second node prepares its own soil** — The independent node is a
section of Architecture, with a full-feature, Firebase-free Docker release contract.
This round establishes preparation tools, not a finished independent application:
version-2 charters without Firebase fields; versioned, transactional PostgreSQL
migrations; private backup handling; an additive signed-bundle merge proposal; and
a single composition point for the existing application's graph adapter. Unported
database collections deny access by default. A separate provisioning command creates
a restricted server login with generated credentials and a SCRAM verifier, tested
against actual PostgreSQL with no owner or RLS-bypass privileges. The live app still
selects Firebase. End-user authentication, the API, full permission/feature parity,
media and executable imports remain explicit unfinished boundaries. Existing paths
are checked by the ordinary quality gate, Firestore rule and workflow tests; SQL
migrations, isolation and provisioning have their own real-database suite. These
checks do not claim that a complete node has been deployed on a VPS.

**2026-10-21 · A watering may be taken back until it is witnessed; the link lifts its touch** —
Zoltán: "I'd like to be able to remove the last watering mint also, before the guardian
confirmation." The unmint law (ring 2026-08-15) already allowed it on paper — an unwitnessed
watering is the author's word at the head, nothing co-held — and in the living data it never
could. THREE SEAMS. (1) The tree's thanks stood ON TOP OF the watering: every watering path
posted "watered me — thank you" into the guardians' thread as a tree-sent reach, which is a
chain block, so the watering was never the head, and the thanks above it — read by the very
guardians it was for — was co-held the moment anyone opened the thread. (The off-chain "I
watered today", which promises no chain advance, advanced the chain the same way.) NOW the
thanks is a NUDGE, like the thirst ask: a private reach rooted in the WATER_NOTICE sentinel,
born by a hand of the tree's circle (keeper, steward, guardian — the rules bind it, and the same
clause now admits the keeper's own "remind now" thirst ask, WATER_ALERT, which the server-held
head ring had shut out of clientBornStandalone without a test noticing). The chain holds the
care; the thread holds the talk. (2) The unmint shortened the chain and LEFT THE TOUCH: a
growth block also writes the tree in its own transaction — its face (latestGrowthUrl), its care
stamp (lastCaredAt), a watering's clock (lastWateredAt/By/ByName, overdue, nextDueAt) — so a
watering taken back still read "last watered today, by you". NOW THE MINT REMEMBERS: the block
carries `bearerBefore`, what the tree wore at exactly the fields the mint writes (null where it
had nothing), outside the seal like a read receipt, gone with the block; and the unmint LIFTS
the touch in the transaction that shortens the chain — prior values return, created fields
clear — but only while the tree still wears THIS block's touch: the clock equal to the block's
mintedAt, the stamp equal to the block's birth (one commit, one server time), the face equal to
the block's picture. A later off-chain tick that moved the clock stands; its word is newer.
domain/unmint (TOUCH_FIELDS, touchMemoryOf, touchRestoreOf, stillWorn), mirrored in
functions/src/birth.ts and held equal by tests/birth.test.ts; applied by functions/mintBlock
and functions/unmintBlock. (3) THE DOOR: the care tab's "awaiting a witness" list now carries,
on the carer's own line, the same Unmint the tree page wears — live while the law allows,
disabled with the reason — so a steward who watered has a door too (the tree page's pill was
the keeper's alone). And the circle hears the taking-back where it heard the thanks: "took back
the watering", the same nudge. The confirm's words changed with the truth: "what it changed on
the tree returns to how it was" (it used to promise that nothing else moves).
NOT GUARANTEED: a block minted before this ring carries no memory — its touch stays when it is
unminted; the thanks already minted as blocks stay blocks, and a pending watering beneath one of
them is still below the head (a staff unwind is the way); a schedule changed between a watering
and its unmint keeps the clock the memory holds (nextDueAt restored, not recomputed); the staff
unwind script shortens only. 7 unit laws, a mirror test, one rules test with seven questions.

---

**2026-10-19 · A long name breaks into two lines in the header** — Zoltán, seeing "Enlightened …"
beside the logo: "if the community name is too long to show in the header, break it into two lines,
half font size or similar." The header's name seat is 160px beside the logo, one line at full size,
ending in an ellipsis — so the place's own name was the one thing the header cut. THE LAW
(domain/brandName brandLinesOf, tested): a name within twelve characters stays one line at full
size; a longer one breaks into TWO lines at one of its own spaces, the break chosen so the longer
line is as short as it can be ("Enlightened" / "Nations"; "Mama Way" / "Community Garden"), and
reads at the small size with tight leading — two lines of it stand within the logo's 40px, so the
header never grows; a single long word has no boundary and only shrinks. The name is never altered,
only broken at its spaces, so it still renders exactly as the keeper wrote it. NOT GUARANTEED: a
line that is itself longer than the seat still ends in an ellipsis (the seat's width is the
header's, not the name's). REJECTED: letting CSS wrap at its own whim (an unbalanced break like
"Enlightened Nations" / "Garden" reads as a mistake); widening the seat (the tabs need the room).

---

**2026-10-19 · The footer asks the signed-in for one click, not an address** — Zoltán: "if I'm
logged in, I don't need to enter my email in the footer to subscribe to newsletter, so a
subscribe link would be enough." The footer's letter form asked everyone alike for an address —
a visitor rightly, a signed-in being needlessly, whose account already carries one. THE LAW
(domain/newsletter subscribeSeatOf, tested): no place, no seat; already on the list, told; a
usable account address, ONE LINK; otherwise the field, as before. The link subscribes through
the same hand as the profile's toggle (setNewsletterSubscription: the subscription stamped with
the place, the profile mirror, the confirmation letter), so the line turns into "You receive the
letter of …" the moment the mirror lands, and the profile agrees with the footer. The link's
title names the address it will use. NOT GUARANTEED: an account without an address (a phone or
anonymous sign-in) is asked for one, exactly as a visitor is. REJECTED: prefilling the field with
the account's address (still a field to confirm, and the visitor's path dressed as the member's).
THEN, THE SAME DAY — Zoltán: "put an unsubscribe link, the same style if I'm subscribed." The told
line gains the same link the other way (canReleaseFromFooter: subscribed, and a usable account
address to name the subscription), through the same hand with `false` — the profile mirror flips
the line back to the one-click offer. Unsubscribing now lives in three places that agree: the
letter's one click, the profile's toggle, the footer's link.

---

**2026-10-18 · A flyer is kept whole** — Zoltán: "When uploading image make it possible to use the
original aspect ratio / full image. I'd like to be able to see the full flyer of the event when
uploading flyer as image." Every picture picked anywhere walked through the crop window — a square
by default, whose zoom goes only IN (the window is always covered) — so a portrait flyer could
only ever lose its top and bottom; and the event face then cut it again to a fixed frame. TWO
MENDS, each a choice and not a new default. (1) THE CROP WINDOW offers a second way: Crop, or
Whole picture — the whole shows the picture entire, fitted inside the panel (domain/imageFit,
tested: aspect kept, never enlarged), and on Use photo hands the ORIGINAL file on, nothing cut and
nothing re-encoded in the browser; the upload itself already fits every primary inside 1600px and
recodes it (ring 2026-09-06), so a large original costs the bucket nothing more. Cropping stays
the first choice everywhere, because an avatar, a hero and a card are frames. (2) THE GALLERY SEAT
(ui/PictureGallery) learns `fit`: 'cover' as before for every seat, 'contain' for the EVENT face
(EventProfile, and PulseDetail when it shows an event) — the frame takes the picture's own aspect,
learned as it loads, capped at 32rem, and the picture's blurred self fills what the cap leaves
beside it; the full view stays the door to the primary. Cards keep their 4:3 cover — a grid of
letterboxed thumbnails would read as broken, and the card's full-view corner already opens the
flyer whole. NOT GUARANTEED: the Whole choice is not remembered between pictures (each picked file
asks again); an old flyer uploaded through the square crop stays cropped (the bytes are what they
are — pick it again whole). REJECTED: zooming OUT inside the crop window (a square with black bars
is not a whole flyer); contain on every gallery (a growth photo wants to fill its frame; the seat
decides); a per-seat aspect for event uploads (a 4:3 crop still cuts an A4 poster).

---

**2026-10-18 · A gathering may last days: the end rides beside the beginning** — Zoltán: "make it
possible for an event to be from – to, so a multi-day event (so a retreat basically)." An event
had one moment, `eventDate`; a retreat has a first day and a last. THE SHAPE: a second field on the
same record, `eventEndDate`, in the same datetime-local form, OPTIONAL — an older event has no end
and is a span of one moment, so nothing moves for it (no migration, no new being, no array). THE
LAW is domain/eventSpan: an end COUNTS only when it is readable and comes after the beginning —
absent, unreadable or earlier reads as "no end", so a record written badly never hides a gathering
nor ages it out early; the form is stricter than the reader (spanProblem refuses an end without a
beginning, or at or before it) because tolerance is for records, not for new writes. WHAT CHANGED
WITH IT, each a reader of the law: "past" is judged by the span's LAST moment (eventsOnView,
day-granular as before), so a retreat under way is never a past event; the feed from my ground
(domain/eventOrder) keeps a running span among the upcoming — first among them, since it began
soonest — and orders past gatherings by the moment they ENDED; the card's corner learns a third
word, Now, for a span that began on an earlier day and still runs (and the countdown now counts
CALENDAR days, so a gathering later today says Today, where it used to say "In 1 day"); every
face that spoke the date speaks the span (utils/eventWhen: one moment as before, "from – to",
the end shortened to its hour on the same day; the profile also counts the days); the face feed
carries the end beside the beginning for the mother sites (an additive seventh field); a copy
inherits the whole span (functions/duplicateEvent) and the lineage counts the end among what a
host refines; the rules name the key on both edit branches (author, keeper, staff — the same
hands as eventDate), held by the emulator suite; the sealed content of a block names it beside
eventDate in both mirrors. NOT GUARANTEED: the rules hold the key, not the end's value or order
(the same trust eventDate has always had); wall-clock strings are read where the reader stands,
never in the gathering's own zone; the weather chip still reads the FIRST day's sky. REJECTED: a
duration in days instead of an end (a retreat ends at an hour, and a day count cannot say when);
an occurrence per day as a lineage (one retreat is one gathering, its circle one circle); refusing
bad ends at read time (hiding a being over a typo).

---

**2026-10-13 · One house, two hearths: the door home opens where you stand** — Zoltán: "The link
back to the seed opens up a new window, I think it might be on the seed side... I'd like the
transition back and forth as smooth as possible." It was the seed's side. The mother site's doors
into the seed are plain anchors and its floating seed button walks the same tab; but the seed's
corner door home (motherDoorUrl, ring 2026-08-22) is rendered through ui/OutwardLink, and the door
law (ring 2026-09-11) read theohouse.org and seed.theohouse.org as two houses — so the way home
opened a new window. THE MEND is in the law, not the seat: domain/webLink's isSameHost now knows
that a seed on a subdomain and the mother site at its apex are ONE house — the host itself, its
www coat, or the house directly above or below it (one is the other's whole-label suffix) — so the
door home, and any being's link that points back to the mother site, open where the reader
stands, in both directions. Pinned by tests: a look-alike (theohouse.org.evil.com,
nottheohouse.org) is still another house, because only a whole label may be the seam; a SIBLING
subdomain is another hearth and still opens outward — the hybrid shape names a mother and her
seed, nothing wider yet. NOT GUARANTEED: the preview host (theohouse.web.app) is nobody's child,
so from there the door home still opens a new tab; two origins cannot share a view transition,
so the step is a plain navigation and the back button is the way back.

**2026-10-05 · Pictures are arranged by hand** — Zoltán: "Make it possible to change the order of
images where applicable, creating events, pulses, editing them etc." Three places let a being add
and remove many pictures — the event modal, the events section's form, and a community's gallery —
each with the same strip copied by hand, and none let the order change; yet the order IS the record:
`imageUrls` as saved, with the first the face a card and an OG card wear (`imageUrl`). THE MEND: one
shell, `ui/ImageStrip`, in all three — a tile moves by its two arrows (every pointer, the keyboard,
a thumb; "earlier"/"later", so Arabic reads them right) or by being dragged onto another tile (a
mouse); the first tile wears a Cover chip where the first is the cover; the law of a move is
`domain/order` (`moveItem`: nothing lost, nothing doubled, a no-op returns the same array), tested.
The event forms also stopped drawing a stored picture with a raw `<img>` — the strip asks through
`<Picture>`, as every seat must. THEN, THE SAME DAY — Zoltán: "it would be nice and cheap now to have
multiple images [on] a growth pulse, an offering, a vision and a bed" — each of the four carried ONE
picture; now each carries many, arranged in the same strip: the growth modal (a generated picture
takes the face and replaces an earlier generation, uploads stay; every picture is stored before the
seal), the offering modal (create and retell — the rules already allowed `imageUrls`), the vision
modal, the bed modal; the records keep `imageUrl` equal to the first, so a card, an OG card and a
tree's latestGrowthUrl see the face as before, and a chain block's `imageUrls` was already a field
the birth law admits and the seal hashes. The law of reading is `domain/pictures` (`picturesOf`,
`faceOf`, `picturesToStore`), tested — the one place the "list, else the single picture" rule is
spelled out, where seven seats had written it by hand; and the gallery seat is one shell too
(`ui/PictureGallery`: the chosen picture large, thumbnails over its foot), drawn before by hand in
the event and pulse profiles and now also in the offering's details, the vision's page and a bed's
own gallery tab. NOT GUARANTEED: dragging on a touch screen (HTML drag-and-drop is a mouse's; the
arrows are the thumb's); a vision or a bed, once born, has no door yet to retell its pictures (only
an event and an offering are edited after birth); this change was not walked in a browser — the
domain is tested, the shell typechecked and linted, and Zoltán walks it locally first.
THEN, FROM THE FIRST WALK — Zoltán: "Refresh item after edit, check this everywhere. Now I've
updated the event, but the image change was not reflected." The save had landed (the record's
pictures stood re-ordered in the data, the face the new first); what stood stale was on screen.
Three seams, read across every edit path: (1) the gallery and the card carousel remembered the
chosen picture by INDEX — re-order the pictures and the index points at whatever moved there; now
both remember the picture itself (kept while it stands, else the first, the new face); (2) only the
open TREE followed the refresh bus, and only for patches — a Light House's edited place
(announced with no patch) or a mended home stood stale until reopened; now EVERY open being (tree,
pulse, community, Light House) follows, by one law (`domain/refreshFollow`: a patch is merged, a
bare id re-read, anything else kept), from `useBeingOverlays`; (3) five lists held a copy and never
listened — the landing's hearth events, the profile's offerings and pulses, the council's
offerings, the offerings at a being's door; each now re-fetches on its topics (useRefreshSignal).
ALSO: an event's edit stamps `updatedAt` (the rules allowed it; nothing wrote it, so the newest
edit sorted as its birth). NOT GUARANTEED: a vision has no refresh topic (it is not edited after
birth; a contribution re-reads it in handleGrowVision); a list that merges a patch rather than
re-fetching (the live feed) shows exactly what the edit said and nothing the server added.

---

**2026-10-02 · A house is released by its own keeper** — found by the rules compiler while the
secret circle was deployed ("Invalid variable name: treeId"): the keeper ring of 2026-09-29 pasted
the TREE's delete clause into the Light House block, where `treeId` names nothing — so the clause
errored and only staff could release a Light House; its own anchor was refused. A warning printed on
every deploy since, and no test asked the question. THE MEND: a Light House is released by its
anchor or staff, the same hand that edits it; an emulator test holds it (it fails against the old
clause). ALSO RECORDED: the secret circle was deployed (rules → functions → hosting) and the move
ran — Wachumito's two keeper seats now stand in `secretLinks`; asked from the street, the seat and
the tree are refused and the old link is gone. THE LESSON: a compiler's warning is a finding; read
the deploy's output, not only its last line.

---

**2026-10-02 · The secret circle** — Zoltán, on the review's fifth finding: "I don't fully understand
why the circle is not secret and why not mended." Because it was not a slip but the shape of the
LIN: every relation is a link, and `links` is world-readable (`allow read: if true`) — so a secret
tree's keeper seats, written there, told anyone who asked that some private tree exists and who
keeps it (never its name, its body or its growth; `persons` then turns a uid into a name). A choice
about the root, so it waited for the keeper's yes; given, it is built. THE MEND: a secret tree's
seats live in `secretLinks` — the SAME link under the SAME id (`from__keeper__to`), in a ledger read
only by the seat's holder, the tree's keepers and staff, listed only by a query that pins `from` to
the caller or `to` to a tree the caller keeps, and written by NO client hand. The law is
`circleLedgerFor` (domain/secretTree, mirrored in functions/treeKind): a secret tree's ledger is
`secretLinks`, every other tree's the open LIN. On a secret tree a seat in either ledger is a
keeper seat: the rules' `isTreeKeeper` and `canReadLifetree` read both (`hasSecretSeat`) — and ask
the secret ledger ONLY for a secret tree, so it speaks for no other kind and no other rule's
ten-document budget moves; the server reads both
wherever it asks who keeps a tree — minting a block, witnessing a watering, the water alert's
circle, answering an offering, `resignTreeKeeper`'s succession (one keeper per hand, every seat
laid down) — and `acceptTreeInvite` mints a secret tree's seat into `secretLinks` alone; the shell
reads both through the Store port (`secretLinksTo` / `secretLinksFrom`, `linksToTree`) for the
circle view, the trees one tends, the forest and garden loaders, a reach's audience, the export.
THE MOVE: `scripts/secret-circle.mjs` (dry by default) carries the seats already in the open LIN —
one tree, two seats today — into the secret ledger, AFTER rules → functions → hosting are deployed;
both ledgers are honoured before and after, so no keeper is ever locked out. REJECTED: a `hidden`
flag on links with a read rule that honours it — every one of the ~60 link queries in the shell
would have to pin it and every existing link be backfilled (the list lesson of 2026-08-25, paid a
third time); a per-tree subcollection — the rules resolve authority by a path computed from the
caller's uid, and a subcollection read would need the tree's own read to pass first, a circle of
its own. NOT GUARANTEED, said plainly: the `welcomed_by` mark of an arrival stays in the open LIN —
it names the newcomer and the hand that welcomed them, never the tree; a tab still running an older
bundle after the move sees a secret tree's circle as its anchor alone until refreshed; a deleted
secret tree leaves its seats behind in the ledger, as every deleted tree leaves its links (unread,
unreachable — the tree is gone); the graph view (subgraph) draws only the open LIN, so a secret
circle is absent from it even for its own keepers. The LIN's second invariant now says so: the LIN
is world-readable, with one quiet room.

---

**2026-10-02 · A secret tree is never worn; a key can be taken back** — Zoltán, looking back over
two days of fast rings: "I'm afraid there are things messed up a little." A review of the fifteen
commits of 2026-10-01/02, each finding proven against the emulator or the real code before it was
believed. Both gates were green throughout — the tree was whole, and still five seams stood open:
(1) THE SECRET TREE WAS WORN. The session split what a being anchors on `isNature` alone, so a
secret tree sat in `myTrees` and could be the ACTIVE tree — signing reaches with its name and id,
naming an anonymous being, stamping a stay; it also froze the profile's plant card (never validated,
so "all validated" was never true) and read as a planted tree on the Light Path. `rootsABeing` was
called everywhere on the server and nowhere in the shell. THE MEND: `anchoredTreeLists`
(domain/secretTree) — personal / nature / secret — and the session keeps `secretTrees` apart, shown
on the own profile in their own section (key, no star, no badge, no seven).
(2) THE CLAIM STOOD OUTSIDE ITS GATES. In the invitation's update rule `&&` bound tighter than `||`,
so the open-door claim was judged without "signed in, pending": a REVOKED open invitation could
still be claimed (the server's acceptTreeInvite refused it after, so no seat was ever taken), and —
`open` staying true on a revoked document — still be read from the street, the tree's name with it.
THE MEND: both doors behind both gates; an open invitation is world-readable only while pending. A
revoked link now answers a stranger "not found", not "withdrawn".
(3) A KEY NO KEEPER COULD TAKE BACK. A guardian who stepped in while a tree was public kept reading
it after it was drawn private, and only the guardian or staff could remove the link. THE MEND: any
keeper of a tree may remove a guardian link on it (the circle's row carries Release); keeper links
stay un-removable by peers. `scripts/audit-guardian-keys.mjs` (read-only) walked production: thirty
guardian links, none on a private tree — the open window of 2026-10-01 left no key behind.
(4) WORDS AHEAD OF THE LAW. The ring of "a private tree's growth belongs to its circle" and both
birth laws said a guardian reads `circle` blocks; `isTreeCircle` is carers and observers. DECIDED:
the law stands, the words are corrected — a guardian of a private tree reads the tree, not its
growth (the lightweight guardian, kept); an emulator test now holds that line.
(5) THE CIRCLE IS NOT SECRET. Links are world-readable, so who keeps a secret tree, and who
welcomed whom into it, can be read by anyone who knows its id. Not mended — named: the plain
contract in domain/secretTree now says it under NOT GUARANTEED.
ALSO CORRECTED IN WORDS: a secret tree's keepers (not "guardians and keepers") need no living tree;
"no map" was already unsaid by its own later ring. NAMED, NOT DONE: on a private or secret tree the
"Guard this tree" pill vanishes without a word (a line saying guardians come by invitation would
serve); the mobile envelope's invitations branch can never run (its button shows only with unread
messages); the planting steps ask a secret tree for a "vision"; a vision may still be grounded on a
secret tree by its own keeper's hand (the birth rule reads no tree). THE LESSON: green gates prove
what the tests ask; a metaphor's contract ("grants nothing outside itself") must be walked through
every consumer of the thing — the server was walked, the session was not.

---

**2026-10-02 · The client's gate learns the circle** — Zoltán, after the forest fix: "I still can't
see Wachumito after refresh, what is going on?" A second gate stood between the loader and the
screen: the shell's forest filter (`canViewTree`, domain/views/forest) still carried the law of
before 2026-10-01 — a private tree opens to its anchor and staff only, "a guardian gets nothing" —
and its parity test held that old law in place. So the loader fetched the tree, the rules allowed
it, and the client threw it away. Now the gate mirrors `canReadLifetree`: a private tree opens to its
anchor, staff, and its circle (the trees the viewer guards, and those they keep or steward from the
session); the parity table carries the circle rows. AND the forest's list shows a loader while its
first page is on its way, never a blank page. THE LESSON, twice in one day: a rule changed on the
server has client mirrors; find every one (grep the old sentence) before the change is called done.

---

**2026-10-02 · A strict face keeps out other places, not its own circle** — Zoltán, as a keeper:
"I accepted, I see myself as a keeper and don't see Wachumito. The list view is also empty… secret
trees should appear on the strict faced hosts also if the domain is right." The forest's list and
map asked only for public and node trees, and a strict face switched off the own-tree merge whole —
so no private tree ever reached them, its circle included. The earlier ring that put the secret
tree "on its circle's map" removed a filter in the map while the forest never handed the map the
tree: a claim made without walking it as a keeper who is not the anchor. THE MEND: the forest
(list and map, scoped feeds only) also asks for the viewer's private trees of THIS place — anchored,
or held by a keeper, steward, guardian or observer seat (`getMyPrivateTreesAt`) — secret trees
included; the garden's tab asks the same and keeps the secret ones. Strictness keeps out other
places' trees and nothing more. The rules still decide every read; the emulator walks the loader's
exact queries as anchor, keeper and stranger.

---

**2026-10-02 · The envelope opens what it counts** — Zoltán, as his test account: "There is an
alert on the messaging icon but no messages." The amber badge on the envelope counts tree-circle
invitations, but the envelope always opened the messages, where invitations do not live — a badge
pointing into a room that does not hold what it counts. Now, when invitations are the only thing
waiting, the envelope opens the profile on its Invitations tab (a one-shot request,
hooks/useProfileTab); with messages or care alerts it opens the messages as before. The arrival
through a tree invitation lands on the same tab.

---

**2026-10-02 · The door asks where it opens** — Zoltán: "I've created an invitation, pasted it in
the browser, signed in and I don't see Wachumito." The link worked: the signed-in hand claimed it.
But the claim only addressed the invitation; the yes still waited under the profile's Invitations,
and a secret tree cannot be seen before that yes — two friends had claimed links and stood, unseen,
outside. Now the arrival ASKS right there ("{who} invites you to become a keeper of {tree}. Will
you?"): yes accepts on the server's hand (acceptTreeInvite, every law unchanged) and opens the tree;
"not now" leaves it waiting under Invitations, as before; a seat that needs what the visitor lacks
(a guardian's own living tree) says so and waits. Consent stays a conscious act — it is only asked
at the door instead of down the hall.

---

**2026-10-02 · A secret tree stands on its circle's map** — Zoltán: "I don't see it yet on my map…
I see it among the trees when on list mode." The secret-tree ring said "no map": that was the
builder's caution, not the keeper's wish, and it hid the tree from the very circle it belongs to.
Corrected by this ring: the map shows whatever trees it is handed, and those are only trees the
viewer may read — the rules let no one outside the circle read a secret tree, so it stands on its
circle's map alone, with a violet glow and a small key.

---

**2026-10-02 · The gate saw what the desk did not** — the GitHub quality gate had been red on every
push since the spending gate (2026-09-30): the root typecheck compiles the server laws the root
tests import, and `functions/decisionSeal` imported the server's `keys` module for its Ed25519
verifier, which pulls in `firebase-functions` — present on the desk (`functions/node_modules`),
absent in CI (only the root package is installed). Eight pushes deployed green locally and red in
the gate. THE MEND: the verifier lives alone in `functions/ed25519` (node:crypto only); `keys`
re-exports it, the seal check imports it. THE LESSON: a law the root tests import must stand on
node and the domain alone; and the gate is run here as CI runs it (without the functions packages)
before a batch is called green.

---

**2026-10-02 · A secret tree stands in its garden, for its circle** — Zoltán: "I can't see Wachumito
at theohouse.org garden. I'd like to see the secret trees there and with a little secret icon." The
garden is built from lists a stranger could also run (public and node trees by domain, trees
standing in by link), so a secret tree was never in it. Now the garden also asks for the VIEWER's
own secret trees rooted at the place — those they anchor (a list the rules allow only to the
anchor) and those they keep (a keeper link, then a get the circle read admits) — and shows them in
the tree tab with a small key. Kept apart from the place's other trees on purpose: a secret tree
never becomes the place's first tree and never flows into its vision page, and it shows no guard
button (its only seat is keeping). Anyone outside the circle sees the garden exactly as before.

---

**2026-10-02 · A private tree's growth belongs to its circle** — Zoltán, after the first care of the
secret Wachumito: "The care button didn't save the pulse… no leaf there." The leaf WAS born —
block 1, sealed, the head moved — but the birth law copied the tree's own visibility onto the block,
so a private tree's growth was sealed `private`, which only its author reads, and the chain view
asked only for public and node blocks: nobody saw it, its author included. THE MEND: on a private
tree a block defaults to `circle` (read and listed by every keeper, steward, guardian and observer —
the rules' isTreeCircle) and may never be louder than the tree (`public`, `node`, `community`
refused; domain/chain/birth and its server mirror, one law); the chain view also asks for the
tree's circle blocks and the viewer's own private ones. NOT MENDED: the block already born stays
`private` — visibility is sealed into its hash — so Wachumito's first care is seen by its author
alone; every care after it is the circle's.

---

**2026-10-02 · A secret tree's only seat is keeping** — Zoltán: "I would like the invitation to a
secret tree to be to be a keeper. Who gets to see it in person can be a keeper." A secret tree has
no outer rings: no guardians watching from outside, no stewards, no observers. Whoever is let in to
see it keeps it, as an equal — the keeper equality of 2026-09-29 taken to its intimate end.
`invitableRolesFor` (domain/secretTree, mirrored `secretRoleAllowed`) offers keeping alone; the
rules refuse any other role on a secret tree's invitation, addressed or open; `acceptTreeInvite`
refuses one that slipped through (`secret_keepers_only`); the circle's role pickers vanish there.

---

**2026-10-02 · The secret tree** — Zoltán: "I'm starting to like the secret tree idea more and more,
it's like a true mycelium and it's about creating a new type of relationship… a secret tree, which
can be guarded / kept without having a lifetree and it's a new doorway. It would not be one to mint
light from… It would create intimacy, shared experience." A new KIND beside lifetree, guarded tree
and bed (`domain/secretTree`, mirrored in `functions/treeKind`): a chain and a circle with no place
in the world's economy. The lifetree is a citizenship — counted against the 193, validated, kindling
light; the secret tree is a shared story — growths, equal keepers, invitations as its doorway. THE
ONE LINE: a secret tree grants nothing outside itself. So: born private and private for its whole
life, never another kind, never validated, from every hand staff included (rules
`secretBornSecret` / `secretStaysSecret`); witnessed care is confirmed on its chain and kindles no
light (`judgeWitness`); it counts toward no cap, not the seven, not a being's rootedness
(`rootsABeing` everywhere the bed was already excluded — keeper circles, key-recovery witnesses,
event circles, the forest cap); guardians and keepers need no living tree (`acceptTreeInvite`
skips the proof that protects only light and validation); it forms no circle community and has no
Root Vision, because both read as public and would betray it; no self-serve guardian, no event
enlistment, no community garden, no map; at most twelve per keeper. With the open door of
2026-10-01 it becomes the invitation: a friend arrives through a link, keeps a secret tree with you,
and the Light Path waits for when they want light. NOT YET: the mycelium itself — secret trees
sprouting from one another along a lineage edge; secrecy against the circle (any member may tell).

---

**2026-10-02 · No key cut by the burglar** — found while building the secret tree: since the ring
of 2026-10-01 a guardian link reads a private tree, and the link rule still let ANY signed-in hand
mint a guardian link to ANY tree ("guarding is an open door"). Together: whoever learned a private
tree's id could make themself its guardian and read it. Live in production from 2026-10-01 until
this ring's deploy. THE MEND: self-serve guarding only where the world may see (`openToGuarding`:
not private, not secret); on a private tree the guardian seat comes only through an invitation the
server mints. The circle's "Guard this tree" pill hides there. THE LESSON: a rule that GRANTS on a
relation must be read beside every rule that MINTS that relation — yesterday's review read the
grant and not the mint.

---

**2026-10-01 · The open door to a tree's circle** — Zoltán: "I would like to be able to invite
someone who does not have a lifetree to be a guardian of the tree… there is not invitation link
minting at the circle." Three seams, read in the code: the circle's picker finds people by their
TREE, an invitation is a document addressed to an account that exists, and the guardianship law
refuses a guardian without a living tree. THE DOOR, built; THE LAW, kept. An OPEN invitation
(`domain/treeInvite`) is the same `treeKeepingInvites` document born with no invitee and `open:
true`: minted at the circle in a chosen role, shared as /i/<id> beside the community door (the
arrival tries the community ledger, then the tree's), readable by any holder of the link, signed
in or not. The FIRST signed-in hand to arrive CLAIMS it — one write the rules judge: open, pending,
not the inviter, exactly the claim keys, never twice — and from then on it is an ordinary
invitation under their profile, answered by the server's `acceptTreeInvite`, which still asks a
guardian to hold a living tree. So the friend who is not here yet opens the link, signs up, plants
their own seed and then accepts: the door roots them; it does not hollow the guard. Rejected
(weighed, offered, declined by the keeper): a guardian link as a tree-less follow — it would have
needed a new gate on witnessing and a ring correcting 2026-09-09. NOT YET: an expiry on open
links (the field is read, none is written); a greeting that names the inviter and the role on the
sign-in door (it greets by the tree's name); a claimed invitation on a PRIVATE tree is seen only
under the profile until accepted (the circle read of 2026-10-01 opens the tree the moment the link
is minted by acceptance).

---

**2026-10-01 · Born with an anchor, from every hand** — Zoltán, after planting Wachumito at The O
House: "I don't become a keeper automatically… INTERNAL." THE SEAM, found in the data and the log:
the tree was born today carrying the retired `ownerId` and no `anchorUid` — a tab still running the
bundle of 2026-09-29 (the shell applies a new bundle only when the person presses Refresh on the
update toast), and the birth rule's staff escape (`isStaff() || anchorUid == uid`) let the stale
write through because the planter is staff. Anchorless, the tree showed no keeper, and accepting a
steward invitation crashed the server on `anchorUid: undefined` — the INTERNAL. THE MEND: one
predicate, `bornWithAnchor`, at the birth of every kept being — lifetree, community, Light House:
`anchorUid` a non-empty string, `ownerId` refused, and staff may name another anchor but never
none; `acceptTreeInvite` refuses an anchorless tree plainly (`tree_no_anchor`) instead of crashing;
the one anchorless document is repaired by the migration's own strip pass (idempotent, one doc).
The lesson is the ring of 2026-09-30's own NOT GUARANTEED, met a day later: a stale bundle's
writes must be REFUSED by the rules, and a staff escape at birth is a hole, not a privilege.
NAMED, NOT DONE: a bundle older than its deploy should apply itself after a bounded patience (the
toast stays polite, but not forever).

---

**2026-10-01 · A secret tree is read by its circle** — Zoltán: "I would like to be able to share a
secret tree with a friend… invite somebody to my private tree as a keeper." The seam: keepers had
been equal since 2026-09-29, yet a private tree's read rule still admitted only its anchor — a
friend could hold the keeper link and be refused the tree, and the shell already swallowed that
refusal ("a tended tree drawn back beyond this viewer's sight"). THE MEND: `canReadLifetree` now
admits the tree's CIRCLE — the anchor and every hand holding a keeper, steward, guardian or
observer link — and no one else; the list rule is untouched (a circle member reaches a private tree
by its link, then by get, never by an unpinned list). Stepping down (resignTreeKeeper, a link
removed) closes the door again, by the same rule. "Aligns with the chain / truth" — the LIN is the
only reader's list a private tree has.

---

**2026-09-30 · A product is a kind of offering** — Zoltán, walking the balm made at The O House
through the light: "Let's keep the current model and add a product kind." A PRODUCT is a made thing
— a balm, a loaf, a print — offered like a service: if it is sold, its door leads to the shop and
money stays on its own rail; light follows AFTER it is received, never as a price, and never to the
maker (the suspended gift stands). The model was re-examined and kept: buying WITH light was
weighed and declined again, because the moment light pays a person it becomes a wage and a second
economy beside money. Still to build for the balm's full walk: the witnessed receipt of a standing
listing and the CLAIM by the next receiver (the ring above names both).

---

**2026-09-30 · Spending is a gate, not a number** — the season of roots, item 2, on Zoltán's word
("Let's do item two, spending as a gate"). Until today light was kindled, witnessed and held, and
nothing could move it: glow was a number nothing could spend, a coin's acceptance an attestation
nothing checked. TWO MOVEMENTS, both server-minted (`functions/lightCalls`), both judged by one
pure law (`domain/spend`, mirrored in `functions/src/spend`, held by `tests/spend.test.ts`):
APPRECIATION — the hand that RECEIVED an offering of care (the acceptance the server minted is the
receipt) moves whole units of its own light to it, once per receipt (`gifts/{offeringId}__{uid}`);
oldest accepted rays travel first; the offering's place takes its glow share and the rest is
SUSPENDED at the offering for whoever comes next — the caffè sospeso of 2026-08-05, now with a
body; the offerer is never paid. THE SPEND — a community's glow moves to an offering only by a
council decision of nature *purchase* that NAMES what it spends at birth (`spend: { offeringId,
units }`, its shape held and then frozen by the rules — even the staff mend-anything escape no
longer touches the marks of moved light), whose quorum of signatures the SERVER RE-VERIFIES on its
own ground (`functions/decisionSeal`: the shell's counting rule, the key-epoch law mirrored, real
Ed25519 in the test) — a client-flipped `passed` moves nothing — carried out once
(`spends/{decisionId}`) by a keeper or the proposer. THE COIN GATE at the moment of movement: a
ray is named by the place it was kindled in; light arrives only where its coin is accepted — the
same place, or through an `accepts_coin_of` link the offering's place minted; the node's Light is
the common tongue, an offering at the node accepts every coin. Conservation to the last unit at
every arrival (`suspendGift`). The faces: the receiver's "Appreciate" on an accepted offering and
"N waiting here" on every offering with a pot; the council's purchase form names the offering and
the units, and a passed purchase shows "Carry out the spend" to the circle's hand. Rejected:
trusting `status: 'passed'` (the flag is the proposer's; the seal is the signatures); paying the
offerer (the gift ring's first decision stands); a signed-identity change to carry the amount
(v4 would break every decision's tag — deferred; the rules freeze the amount instead, and the
contract says so). NOT YET: the CLAIM (a next receiver taking a suspended coffee — the witnessed
receipt of a standing listing is not built; the pot waits, conserved and visible); the amount
inside the signed identity; a consensus decision's discernment as a spend gate (verified unite
signatures count in either mode); the idle fade and the attention dial, as before.

---

**2026-09-30 · Every face keeps its own card** — Zoltán, seeing seed.perauset.org's link preview
wear Lightseed's card: "I would like to have the OG domain specific." The card a link unfurls
into is the face's, not the node's: title, description and hero come from the community rooted
at that face (its name, its vision paper, its hero picture). THE MOVE: the first face builds
`dist` as before; every other face is served from its own copy, `dist-faces/<target>`, made by
its own hosting predeploy (`node scripts/face-og.mjs <target>`, derived by `hostingOf` in
domain/charter and mirrored into firebase.json by charter-sync). A plain
`firebase deploy --only hosting` therefore never undresses a face again — once, a hand-run
dressing script was the only thing between a face and the generic card, and one plain deploy
erased it. A face whose community cannot be read (no vision paper, no credentials) keeps the
node's card rather than failing the deploy. NOT GUARANTEED: the card changes only at deploy
time — a renamed community or a new hero waits for the next hosting deploy, not for a
Firestore write (a serverless function per face was rejected as a cost with no reader yet).

---

**2026-09-30 · The doors a record carries outward** — Zoltán: "the option to add a dynamic list
of (sanitized) links to pulses to connect to blogs, online storage etc." A gathering and a
growth may carry `webLinks`: a bounded list (twelve at most) of `{ url, label? }`, every
address already an absolute web door (domain/webLink `webLinksOf` sanitizes as a person types
— nothing but http(s), no credentials in the address, a real host — and `isWebLinkList` is the
stored shape both the seal and the server's mirror judge by; a row with a stray key, an
unnormalized address or an empty label is refused). ON A CHAIN the doors are content: sealed
into the block's hash beside the body, so a growth's links cannot be rewritten after the fact.
ON A STANDALONE gathering they are editable by the hands that edit its words (author, keeper,
staff), the rules holding the shape (a list of ≤12) while the law holds each address; a copied
gathering carries its doors on. Every door is rendered through OutwardLink — another house
opens in its own tab, nothing that is not a web link is ever an anchor. Rejected: free text
with autolinking (would let any string become a door); links as their own beings (a door is a
property of a record, not a being with a chain — until a link is watered, it stays a field).
NOT GUARANTEED: that a door still opens (no reachability check, no snapshot); that the label
tells the truth about the address (the address is shown on hover and in the status bar as the
browser's own honesty).

---

**2026-09-30 · The anchor, not the owner** — Zoltán: "I'd like the ownerId field to fade out
also." The last "owner" left the model. THE FIELD: the kept beings — lifetrees, communities,
Light Houses — carry `anchorUid`: the one keeper seat that is never empty, the place the
never-keeperless invariant lives, naming no rank (who planted or founded is the history's — the
planting block, the genesis, the anchor field itself when the record is read). The made things
— intelligences, memories — carry `authorId`, the word visions and pulses already use. Two
aliases retired: `founderUserId` (circles already have formedBy; the founder is the anchor's
history) and `credentialOwnerId` → `credentialHolderUid` (and the server-only provider
credentials' `ownerId` → `holderId`: a key has a holder, not an owner). THE WORD: every
identifier and dictionary key that carried "owner" followed — isCommunityOwner → keepsCommunity,
isOwner → isAnchor, the reach and guard keys, the node's "owner" chips now "node keeper" — and
the dead legacy-array migration that still named coOwnerIds was deleted rather than renamed.
What stays: the reach audience token 'owners' (sealed into block hashes, labelled Keepers), and
the rings, which are history. THE MOVE, without a legacy read: scripts/anchor-not-owner.mjs
writes the new field beside the old on 50 documents (--write), the three lifetree indexes are
declared on anchorUid and built, rules → functions → hosting deploy reading only the new names,
then --strip adds the new field to anything born in between and removes the old. LIN's
language gains *anchor*. NOT GUARANTEED: a document born by a stale bundle between the deploy
and the strip is caught by the strip's own first pass — but a stale bundle's OTHER writes (an
old client editing a tree) are refused by the rules until it reloads, as with every field the
rules name.

---

**2026-09-29 · A tree is kept, not owned** — Zoltán: "change Owner to First keeper. Change
co-owner to co-keeper. We can't own a life I believe." THE WORDS, in every tongue: the tree's
first hand is its FIRST KEEPER (ownerId in the data — the field name stays, a rename there is a
migration for its own ring), a co-owner is a CO-KEEPER, and every sentence that said a tree's
owner now says its first keeper; the `co_owner` rel keeps its name in the LIN for the same reason.
THE LAW FOLLOWED THE WORDS: a keeper of a community is "a rooted being", and rootedness was
"owns a living tree" — so when Zoltán's second account asked to keep and he made it a co-keeper
of a tree to root it, the ask stayed at the door (no_tree: co-owning counted for nothing). Now a
rooted being KEEPS a living tree — as its first keeper or as a co-keeper (a link the first
keeper offered and they accepted; stewards, guardians and observers do not root, and a bed roots
no one) — in domain/keeperCircle and the server's keepsLivingTree alike, for the keeper invite
and the keeper ask both. AND THE DOOR HOLDS ITS BREATH: a shared tree link (/b/<lid>) painted
the dashboard, began its feed loads, then opened the tree over it — the "flicker and page
change" — and could open it twice when the session flag settled twice. The shell now holds its
neutral loader while a being link is pending, and resolves it once. PROPOSED FOR THE ROOT, not
written: LIN's language names *keeper* as "a community's owner"; the word now reaches trees.
THE SAME EVENING, ZOLTÁN WENT FURTHER — "I'd like a migration please, co-owner rel and related. I
would like the owner wording to fade out. Keeper of a being which does not have a way to sign or
take responsibility (yet). I would also like to bring in equality there… if someone would like to
know who is the first keeper, it's in the history." And, on the plan: "if even a small legacy
stays now, could bite back later when it's expensive. Let's rename in code also. And let's do
the succession of trees also." SO: KEEPERS ARE EQUAL. A tree's keepers — the hand that planted it
and every keeper since — hold the same powers: edit, care, invite any seat (keeping included),
enlist the tree in a gathering, ask for a guardian, sign a validation with it, release it. The
anchor (ownerId in the data) names no rank on any face; it is the seat of ONE invariant, the
community's own: a tree is never keeperless. A keeper by link steps down by their own hand; the
anchor steps down only through functions/resignTreeKeeper, which hands the anchor to the
longest-standing keeper and refuses to leave a tree alone (tree_last_keeper). THE WORD IS ONE:
`keeper` is the rel on trees as on communities (the deterministic id carries the target, so
nothing collides; the subgraph tries the tree, then the community), `first keeper` and
`co-keeper` are gone from every tongue, and "owner" survives in code only as the field name
ownerId — the anchor — with 284 readers across rules, functions and shell, a rename for a ring of
its own. THE MIGRATION, without a legacy: scripts/keepers-not-owners.mjs renames every co_owner
link to its keeper id (the same being, its lid travelling, renamedFrom marking the move), moves
treeOwnershipInvites whole into treeKeepingInvites, and turns the circle token tree_co_ownership
into tree_keeping — deployed code first, the script at once after, nothing read as legacy in
between. LIN's language now says what a keeper is, in Zoltán's words. NOT GUARANTEED: the audience
token 'owners' on group reaches keeps its spelling — it is sealed into reach blocks' hashes and
cannot be rewritten; it wears the word Keepers on every face.

---

**2026-09-27 · A gathering has a lineage, and its circle belongs to the root** — Zoltán, the
same day: "The chain of the event would be its duplication / repetition, so the event would grow
in refinement, lineage, reach maybe." Yes — with one correction that decides the shape: A
LINEAGE IS A TREE, NOT A CHAIN. One gathering can be copied twice, by two hosts, in two places;
a chain allows one successor, a lineage many (the Pando shape, forks welcome). And it CANNOT be
a hash chain: an event is a living record its host keeps editing, and a seal over the parent's
content would break at the parent's first edit. So the lineage is a LINK — `descends_from`,
from the copy to the original — and everything it says is DERIVED (domain/eventLineage), never
stored: lineage is the path back to the root and its length the generation; refinement is the
diff between an occurrence and its parent (refinementOf); reach is the tree's breadth — the
widest fork, the places, the hands (lineageReach). TWO CONSEQUENCES, BUILT: (1) the duplicate
became the SERVER's hand (functions/duplicateEvent) so a lineage can be made but never claimed
— the rules refuse the edge to every client hand, the staff link_mint included, and never let it
be deleted; the copy is born with the server's reading of the edge (descendsFromId,
lineageRootId, generation), a cache no client key set names. (2) THE CIRCLE BELONGS TO THE
LINEAGE: it forms once, at the root occurrence, from the trees of EVERY occurrence; asked from
a later occurrence it GATHERS that lineage's newcomers into the circle that stands (judgeEventCircle:
form | gather), and the occurrence remembers the circle too. The ring of the morning said "once
per event"; this one corrects it to "once per lineage, gathering thereafter" — the earlier
refusal became the gathering's door. The living walk holds the whole of it: a copy descends,
a grandchild counts two hands, a client's claimed edge is refused, a newcomer at the copy
lands in the root's circle, and the node's communities do not grow. NOT GUARANTEED: that a
lineage is one gathering "in spirit" — a host may copy anything they may edit; the lineage
records the act of copying, and the reader judges the kinship. And the face reads only one
hand up and one hand down (parent, root, copies of this one); the whole tree's reach is a law
without a face yet. REJECTED: a hash chain of occurrences (frozen links over living records);
a copy claiming descent by its own word; a circle per occurrence (a lineage's people are one
people).

---

**2026-09-27 · A gathering is copied, and a circle forms from those who stood there** — Zoltán:
"make it possible to duplicate an event and that button to take us to the edit of the
duplicated event. I think it would be nice to be possible to create an event circle from the
participants of the event. Should the event be a lifetree and just a different path towards a
community?" TWO HANDS, ONE QUESTION. (1) DUPLICATE: a copy of an event is a NEW standalone
record — its own lid, its own root, the duplicator as its author (a copy is a new gathering
someone hosts, not a rewrite of the old), wearing the original's words, images, place, room and
visibility; a community event's copy stays in its community (the rules admit it only to the
keeper or staff, the same hands that may edit). The copy opens for editing at once, on the
event's face (the Duplicate pill) and in every events list (the copy icon beside Edit), so the
hand changes what differs — usually the date — and saves. (2) THE EVENT CIRCLE: the trees that
stood around an event become a community by the event's own hand — functions/formCircleFromEvent,
the tree circle's shape from a different root: rootEventId instead of rootLifetreeId, formation
'event', visibility 'invited', NO address of its own (domain '', the gathering's domain as its
birthplace), the former its anchor, every participating tree's owner a member (member links,
server-minted), the trees themselves standing in it (participant links), the event remembering
its circle (circleCommunityId — a field the event-edit rules never name, so no client hand
reaches it). The law (domain/eventCircle, mirrored, held equal): only the host, the keeper of
the event's place, or staff; once; never from an empty gathering. It counts toward the node's
144 — founded, not auto-born. THE QUESTION, answered as a reading and recorded in QUESTIONS: an
event is not a lifetree, but it is the SAME KIND OF DOOR — a being whose circle can become a
community. A tree circle grows from shared care of one life; an event circle from shared
presence at one moment. Both walk to community through the same links (participant, member)
and the same server hand. What an event lacks is a chain — every gathering a leaf, its story
kept — and that is the ROADMAP's "chain-as-tree for every being", not a reason to make an event
wear a tree's fields. NOT GUARANTEED: that the participants WANTED the circle — membership is
the former's gift, the door stays 'invite', and a member may leave as from any community.
REJECTED: duplicating as a prefilled form (the user asked for the copy to exist and its edit to
open); the original's author on the copy (a copy hosted by another is that other's).

---

**2026-09-23 · The hand signs its own link** — Zoltán, after the server took the head: "we
might need openID or similar on the reality facing part… Do the signed blocks please." The
server's seal proves the head followed and the bytes are the bytes; who ASKED was still the
server's word about a session. NOW a block carries its author's own Ed25519 signature — the
signing crystal's key and epoch (persons/{uid}, the covenant and decision seals' v3 posture) —
over the chain POSITION (the head this device read) and the CONTENT the server will store. The
client reaches that content by running the same pure law the server runs (judgeBlockBirth) over
the bearer it read, and signs signedContentOf(content) under lifeseed.block-signature.v1; the
server reads persons/{uid} inside its transaction, verifies with the PUBLISHED key — never the
claim's — and seals the signature INTO the hash (authorSignature is chain content), so a
signature can no more be swapped than a body. THE LAW (domain/chain/birth, mirrored, held
equal): a person with a published ACTIVE key mints only with a valid signature by the current
key and epoch — unsigned, stale-key and forged births are refused (block_unsigned,
block_key_stale, block_signature_bad); a moved head is named (block_head_moved) and the client
signs once more over the new head; a FROZEN key mints nothing (account access may freeze,
never replace — ring 2026-07-25); a person WITHOUT a key mints unsigned, and the block says
so by carrying no signature. A reader rebuilds the payload from the stored block alone
(blockSignaturePayloadOf) and verifies with the frozen pubkey — no server in the loop. The
living walk does exactly that: Bakr publishes a key, is refused unsigned, stale-headed and
forged, mints signed, and the block verifies from its own bytes while keyless Ana still mints
plainly. NOT GUARANTEED: that a keyless being's block is anything but the server's word (make
the key the default at planting, a later ring); the twin blocks and stay leaves are the
server's own hand and unsigned by design; and a device without its published key cannot mint
until the phrase is restored (Settings) — the key IS the hand, and the mint doors do not yet
open the restore modal themselves (they speak block_key_restore). ON OPENID: recorded as a
question and a rung, not built — OIDC as a door (another node's or a provider's identity
signing in here), and lightseed as an issuer (a lid trusted outward) belong with the node-two
rungs; the signature is the reality-facing piece that needs neither. REJECTED: signing the raw
request (the server adds defaults, so a reader could never rebuild the bytes); a signature
outside the seal (swappable); making the key mandatory today (DMs would stop for every
keyless being at once).
NOT A NEW LOCK (Zoltán asked: "are we becoming the identity server and showing a new lock
type, or is this secret standard already?"): the secret is standard — Ed25519 (RFC 8032), keys
in SPKI/PKCS8 DER (RFC 8410), a BIP39 recovery phrase, SHA-256 through WebCrypto — and only
the ENVELOPE is ours: which fields are signed, in what canonical order, under which version
and tag, and where the public key is published (persons/{uid} and its append-only lineage).
The same keys could later be expressed as a JWS detached signature (EdDSA, RFC 8037) or a
did:key name without changing a key or a chain. A node is thereby a key DIRECTORY for its own
beings, not yet an identity provider: that is the OpenID rung.
WHAT THE SECRET IS, in the guardian's words: "That secret is the lightseed it seems, and when
two people share it, it's a covenant, online group/forum/lifetree. Through this lightseed you
can reach a lightning path going through society. We become trees, a part of us, at least in
the online world as intention. The identity reaching out to the cosmos." The plain contract
beside the reading: the private key is never shared — what two beings share is their two
signatures over one payload (the covenant's two-sided mint, the alignment's twins); the
"lightning path" is the chain of such signed links from being to being; and a being's
reach is bounded by what it signs, never by what a server says on its behalf.

---

**2026-09-23 · The chain is the server's** — Zoltán: "Let's do server side heads if the model
holds, the graph, nodes, links." The first root of the season (ROADMAP, decided 2026-09-20). The
model holds: a being is still a node with a chain and a circle of links; what moved is the HAND
that may extend the chain. Before this ring a browser read a tree's head, hashed a block it
composed itself, and moved the head in its own transaction — the rules froze fields afterwards
but never checked that the hash was the hash of the content, that the head really followed, or
that the hand was the chain's to move; a stranger could even set a pulse on any tree's timeline
by naming its lifetreeId. NOW: every link on a tree's or a vision's chain is born by the server
— functions/mintBlock (and its twins unmintBlock, acceptAlignment, beside acceptOffering and the
stay leaf) reads the bearer's head INSIDE its transaction, judges the birth by one pure law
(domain/chain/birth, mirrored in functions/src/birth.ts, held equal by tests/birth.test.ts),
seals the block canonically over the very record it stores, and moves the head in the same
write. A hand says only what a hand may say about a block (BLOCK_BIRTH_FIELDS); authorId, domain,
mintedAt, previousHash and the hash are the server's; standing (owner / co_owner / steward, a
vision's author, staff) is read from the documents, never from the request. THE RULES: a client
births only a STANDALONE, sentinel-rooted record (clientBornStandalone — events, offerings,
decisions, a person's reach), never a link, never a pulse naming a tree or vision as its chain,
never a watering; latestHash / blockHeight / genesisHash are frozen on trees and visions to
every client hand, STAFF INCLUDED (the mend is a server script, as unwind-head-blocks already
was); trees and visions are born at their root (head == genesis, height 0); NO client deletes a
chain block — a tree's or a vision's, head or below, with or without a rollback. The unmint
moved with the head: the same law (domain/unmint), the server's transaction, the staff dot
honoured on the two social guards only. The watering's schedule reset and the growth's care
stamp ride in the server's transaction. deleteVision lets the contributions stand: a released
vision leaves its chain behind, intact. THE SEAL IS CANONICAL ON EVERY NODE: the legacy seal
hashed the browser's ad-hoc payload, which no one could recompute from the stored record — a
server that holds the head owes every reader a hash they can check, so the chain-seal stamp
(community.chainLocked) no longer changes what is written; it stays a face until a later ring
retires it. THE LIVING WALK now mints through the real callable, is refused its own forged leaf,
verifies the whole chain under the canonical seal, unmints the newest link and verifies again;
the rules suite holds the refusals (222). The alignment's acceptance — a client twin mint the
rules had already refused at the foreign head — became the callable it was waiting for. NOT
GUARANTEED, said plainly: lived truth (a photo proves a moment), the recomputability of
blocks born before this ring under the browser's seal (linkage and height still verify;
canonicalRecompute reports them by design), and the two chains this ring did not reach —
a covenant's seal/break and a decision's enacted/withdrawn marks still hash in the browser
under their own signature-backed rules (ARCHITECTURE debts). REJECTED: rules-only linkage checks (getAfter on the
head) — they can prove that a head moved with a block, never that the hash is the hash of the
content; keeping the legacy seal for unsealed nodes (a seal only its forger could recompute is
not a seal); leaving the staff client a head hand (power is visible, and this power is a
script's).

---

**2026-09-21 · A place's words are papers; the vision is the first** — Zoltán: "merge the
white paper into the charter object and load it lazily in the editor… a json with chapters
like architecture, vision… the vision would also be shown on the community page… take out
ossified things from the code." Then, asked: "The /root stays, of course. Changing that means
fork, and a fork can't bear the design / logo and association by default, only through an
agreement." TWO CHARTERS, kept apart: node.json is the node's identity (lid, domain, faces,
keys — small, machine-checked, never prose); root/*.md is the seed's constitution (reviewed in
git, append-only in spirit, served by the deploy so every node carries what it grew from; a
fork wears its own face, and association is an agreement). A PLACE'S OWN WORDS are neither:
they are DATA on the community — PAPERS (domain/papers): an ordered list of chapters, each a
stable key, a title, rich text and the surfaces it shows on, at most 24, the vision FIRST.
The vision was a field of its own and is one no longer (Zoltán: "even if that is a migration,
it's more aligned with no legacy"): every reader — the profile's Vision tab, the community
list, the hearth hero, the custom landing, the digital tree's words, the resonance matcher,
the newborn circle on the server — reads visionOf(papers); the field itself is migrated by
scripts/move-vision-to-papers.mjs (dry run, --apply, then --retire deletes it), and no code
reads it again. The Vision tab edits the vision paper and the chapters beside it (title +
rich text, the lazy editor), saved by the same Save; readers see the chapters under the
vision. The rules hold papers to a bounded list (papersSound: a list, ≤ 24); the shape of a
chapter is the domain's to judge; an emulator test holds it. NEXT, as Zoltán saw mid-work:
(1) a charter as a LIVING BEING WITH HISTORY — each edit a block naming the hand and the
moment, never rewritten, as a vision's contributions and a covenant's signatures already are;
papers as data on the record is the first rung, the chain the second; (2) papers the SHELL
READS — reserved keys beside 'vision': the place's Light Path ruleset, its code of conduct
(literally), so a place's law is written in its own words and the software walks it; (3) the
About page composed from a place's papers first and the seed's root chapters read-only after,
retiring the hard-coded chapters of AboutSections where a paper replaces them (the genesis
block, the yantra and the trademark note stay code: the seed's face, not a place's words).
REJECTED: the root as editable data (a constitution edited outside review is no constitution);
reading the old field "for a while" (no legacy: migrate, deploy, retire).

---

**2026-09-21 · A face shows its members what is theirs** — Zoltán: "I would like the events to
have a member-only visibility also, so the invitation-based door would keep the signed-in
users from seeing them… some events could be sensitive to light or some would be just drafts."
The rung existed: a 'community' visibility, read only by a member of its community (rules
isCommunityMember), queried by the community's own Events tab. It stopped in two places: an
event born at a face's door was node-scoped with no community, so the form never offered
Members and "node" meant signed in ANYWHERE on the instance; and the face's Events page asked
the domain-wide feed for public and node only (the levels provable for every record on a
domain), so a members-only event never reached its own face. NOW: the shell asks where the
viewer STANDS at the host (hooks/useHostStanding — the member link, the keeper link, the
founding owner); a keeper's event born at a face is born IN the host community (eventBirthScope;
the create rule already reserves community events for keepers and staff), so the form offers
Members; and the face's Events page and the home hero ask a SECOND question — the host's
events at the members rung (fetchMemberEvents, on the (communityId, visibility) index) — only
for a viewer who stands there (memberEventsPlace), merged newest-first, each event once
(mergeMemberEvents). The rules were not touched: they already said who may read; the shell
merely learned to ask. Reflection never carries them — the hub shows the commons, not a
place's own. DELIBERATE: at an OPEN door, Members still means the member link, so a signed-in
visitor who has not stepped in does not see them; a member's own event stays standalone (a
members-only birth is a keeper's hand). NOT walked in a browser (it needs a keeper's hand at
a face); the law is tested, the query index stood already.

THE SAME EVENING: editing an older event still offered no Members — the edit form scoped by
the event's own community, and a standalone event had none; and the rules freeze a pulse's
community after birth. So a keeper may now ADOPT a standalone event into their place: rules
branch (f2) lets the keeper of the community rooted at the event's own domain set its
communityId — that one community, once, forward only; the author alone cannot move an event,
nor may it go to a place it does not stand in (canAdoptEvent, eventEditScope; three emulator
tests). On the edit form, choosing Members on such an event adopts it. Zoltán: "I truly feel
this was a very important part, the membership gate." It is: the door decides who may see,
and now the keeper's hand reaches the events born before the door had that meaning.

---

**2026-09-20 · A watering reaches every loaded copy; the arrows stay off the glass** —
Zoltán: "after care opened from reaches and confirmed watering, the messages do not refresh."
Three seams, one cause: the watering wrote the tree but announced nothing FOR the tree (the
off-chain "I watered today" announced only the guardians' thread; the on-chain one only the
new head), the session's tree lists listened to no announce at all, and the thread's loader
keyed on ids alone. NOW: both waterings announce the tree with its new `watering` folded
into the nested shape the shell reads (wateringPatchOf); the session's my/guarded/tended
trees merge every 'trees' patch in place and re-read on a bare announce (hooks/useLifeseed);
the reach thread re-reads on 'reaches' and 'trees' (useRefreshSignal), so the care ping
dissolves and the tree's thanks arrives without closing the inbox. The refresh bus's own law
(ring 2026-09-03) already said this — mutation sites announce, mounted views follow — and
these three had not yet learned it. AND THE ARROWS: the horizontal scroll arrows hung 14px
over a card's border everywhere; on a phone the border sits one gutter from the glass, so
the arrow touched the screen edge, ugliest at night. Fully inside they hid too much of the
card; on phones they now hang 5px over the border (the middle Zoltán asked for) and the full
overhang from sm up, one rule for every arrow.

---

**2026-09-20 · The season of roots** — Zoltán: "communities forming, people planting, the
light starts to glow. What are the next steps? Is the core strong enough?" The reviewer's
answer, recorded as given and then corrected. STRONG: identity, chains, links, rules — portable
lids, append-only pulses, deterministic links bound to their data, 221 rules tests, a domain
layer that imports nothing; light server-minted, witnessed, capped, private by rule; the coin
kept a face over that physics. THIN, exactly where new life presses: a coin's acceptance is an
attestation, not a gate, and spending does not exist, so glow is a number nothing can move; a
block's birth is client-computed and append-only is not yet system-wide; a place that moves
takes its beings with it only by a hand-run script; letters ignore the reader's tongue; there
is no end-to-end walk. THE WEEK'S PATTERN, read as health: every fault a newcomer met was a
seam between two truths — a knock that worked beside a message that misspoke, an event
standing where its record had moved away, a toast that forgot to speak — and each seam got
its contract the same day. CORRECTED: the reviewer named "births not bound" as the first
root to close, citing ARCHITECTURE's debts; the rules and the ring of 2026-08-17 show the
births ARE bound (ownership to the signing hand, no tree born validated, each refusal
tested) — the architecture file had carried a closed debt for a month. Fixed there; the
lesson is the root's own: verify against the code before trusting a document, even the
root's. THE SEASON, written into ROADMAP: server-held heads and system-wide append-only
first; spending as a gate second and never before; a place that takes its beings with it;
letters in the reader's tongue; one real walk in CI; the shell's async reads through one
hook and a lint gate for functions. Roots before canopy, and the roadmap says so.

---

**2026-09-19 · A wallet holds coins, each named by its place** — Zoltán: "I would like my
personal wallet to have a list of coins. So I'd have BLUE now, but when I'd care for a
lightseed tree I'd get Light. There would be a domain and community name next to it." THE
WALLET (domain/wallet): a being's rays were kindled in places, and each place names the face
of its light; walletOf gathers the rays into one row per place — the coin, its logo, the
community's name and domain beside it, the units and rays of each — the node's Light for a ray
with no place, largest first. The physics under every row is one: rays are rays, and a row's
units are the units the glow and the prisms count. The place of a ray is its communityId when
the tree was born in a community; otherwise the community rooted at the tree's domain, the
same resolution the event card uses — read on the client for the rays already minted, and
STAMPED BY THE SERVER from now on (functions/light: a personal tree's care at Per Auset
kindles a ray that names Per Auset). The disc still counts every unit; its line names the
coin when the wallet holds one, and counts the coins when it holds more. NOT YET: a coin's
row is not yet a door to its place; spending across coins is not a thing (spending itself is
the coming rung); the older rays keep their absent stamp and are resolved each time.

AND A HUE: a coin carries a colour beside its name and code (a dial on the Light tab); where
a community's coin is named, its wallet disc and glow shine in that hue instead of the light's
amber, and on a person's wallet each coin's row wears its own — the disc takes the coin's hue
when the wallet holds one coin, amber when several. Per Auset's BLUE shines Ocean, #3f6cab.
"Accepts the coin of" gained its capital, like its three siblings.

---

**2026-09-19 · A guardian may be offered the deeper seat** — Zoltán: "I would like to be able
to offer co-ownership to a tree for a guardian of it." The circle keeps ONE privileged door:
an invitation in a chosen role, confirmed by the invited (tree-circle invites, ring 2026-07).
This opens that door from the guardian's own row: a keeper (or staff) sees "Offer
co-ownership" beside each guardian who is not themself, the offer is the same
treeOwnershipInvite in the co_owner role, and the row shows "Co-ownership offered" while it
waits — the keeper who watched a guardian witness need not search for them in the invite box.
Nothing new in the rules or the law: the authority is the existing canInviteRoles, the record
the existing invite, the acceptance the guardian's own hand. REJECTED: promoting a guardian
directly (a co-owner is a caring commitment; it is confirmed, never conferred).

AND THE WALLET: the tab that held a being's light — on a person's profile and on a community's —
is now called the wallet, with a wallet icon; the page inside still says the coin's name.
A community has a wallet; so does a person.

---

**2026-09-19 · A community names its coin; the toast speaks** — Zoltán: "make the name of the
token (Light) a variable, attach the domain information, for Per Auset make this coin the Blue
Lotus Universal Exchange (BLUE)… the coin should have the logo of the community… one Interbeing
relationship would be a community accepting another community's coin." THE COIN (domain/coin):
a community may name the FACE of its light — a name and a 2–8 character code, stored as
`community.coin`, keeper-editable on the Light tab — and the coin wears the community's logo
and its place: BLUE of seed.perauset.org, so a ray that travels is always named by where it
was kindled. What a community may NOT change is the physics: a ray is 108 units of witnessed
care, light fades, the split stays 15/3/3 (the regen-token ring names how renamed economies
die); formatLight speaks rays as rays under any coin and only the unit word changes. The
active coin (hooks/useCoin, set by the conductor from the community the viewer stands at)
reaches the Light tab, the home tile, the profile's light, the offer form and every
appreciation on cards and offerings; the unit-bearing lines carry a {coin} hole in en/ar/zh.
THE MATRIX gains `accepts_coin_of`: one community's word that another's light is tender here
(rules, registry, words), reciprocity derived as for every attestation — the first step toward
charters, communities and their ways of kindling being comparable across nodes. Per Auset's
coin is written: Blue Lotus Universal Exchange, BLUE. NOT YET: a card away from home shows the
appreciation in the viewer's coin, not the offering's (the offering's community would need
resolving, as the event card resolves its face); the server's letters name no coin; nothing
enforces `accepts_coin_of` at the moment of appreciation — it is an attestation, not a gate.
ALSO: the toast never SPOKE — a spoken line (`key::{json}`) went to the screen raw, so offering
keepership showed `keeper_offer_sent::{…}`; notify now speaks at its boundary like the confirm
dialog, and a `say(key, params)` helper serves the four seats that rendered a line as a title
or caption. And Jasmeen's knock at Per Auset: her account carries the member link and a
guardian link, so the knock went through and was accepted; the rules (repo and deployed,
identical) admit a knock from any signed-in being at any open or invite door, and the suite
holds it — the permission text she saw was a step beside the knock, and the next report
should carry its exact words.

---

**2026-09-18 · The place of record is where the seed answers** — Zoltán could not find his
event on Per Auset's own face. The record's place was perauset.org (the mother site, on
Cloudflare, serving no seed page) with seed.perauset.org as an alias; the event was stamped
with the alias, so the face's scoped feed, asking for perauset.org, never saw it — and the hub,
reflecting the commons, showed it first. Zoltán's rule, adopted: the place of record is the
FULL host the seed answers at (seed.<domain>), never the mother apex — two communities may one
day stand under one apex on two seeds, and an apex serving no seed page stamps nothing anyone
can find. Enlightened Nations already stood so; Per Auset now does (domain seed.perauset.org;
perauset.org leaves the aliases; the charter's face door names the seed host, as theohouse's
does); The O House stays at theohouse.org for now, its DNS proof standing for that apex.
The hand: scripts/move-place-of-record.mjs — witnessed by name, it moves the record's domain
and re-stamps every pulse, lifetree, vision, Light House and subscription that carried the old
one (three came home: the Bigeh planting and two trees), grounding a moving vision in its
community; a dry run first, always. LEARNED: when a keeper moves a community's domain, its
beings must move with it or the face goes blind — today that is this script's hand; a server
trigger that brings them home on the change itself is the next rung, and wants its own review.
REJECTED: widening scoped queries to a place's aliases (a stamp that means "somewhere near"
is no place of record; the stamp stays one host, and moves).

---

**2026-09-18 · A being carries desires; the tongue is the first** — the tongue a reader chose
lived in one browser's localStorage and stayed there: another phone, another laptop, and the
seed spoke English again. Zoltán: "it would be nice to follow me on devices, so persisted in
the person as a desire. Light has desires maybe." DESIRES (domain/desires) are the wishes a
being carries wherever it stands, stored on the person (users/{uid}.desires, a map the crystal
now names): desiresOf reads only known desires with lawful values, tongueToWear lets the desire
win over what a browser remembered. Choosing a tongue in the header while signed in writes the
desire (services saveDesires, a merge); the profile listener (hooks/usePersonalSite) carries
it, and the conductor sets the shell's tongue the moment it arrives — on every device, over
that browser's memory. Signed out, a browser still remembers alone, as before. The tongues
themselves (LANGUAGES, isLanguage) moved into the domain (domain/tongues) so a desire may name
one without the domain reaching up into the shell; utils/translations re-exports them, held
equal by test. NOT YET: the server does not read the desire — letters still go out in
English; that is the next rung of the mail voice (ring 2026-09-14), where a letter would be
dressed in the reader's tongue as well as the place's. Also not walked in a browser (it needs
a signed-in hand on two devices); the law is tested, the rest is the palette's own road.
REJECTED: a desire per device (the point is the being); the tongue on the public person
record (a desire is the being's own, on the private users document, beside its palette).

---

**2026-09-16 · A picture may be seen whole** — every picture in the seed is served small for
its seat (ring 2026-09-06: variants at 480 and 1200); a flyer for a ceremony, a watering
proof, a tree's portrait sometimes wants to be seen whole, and there was no door to it.
ui/FullView is that door: FullViewButton rides a corner of a picture (or WRAPS a thumbnail too
small to carry a corner, so the whole thumb is the door) and opens the PRIMARY over everything
on the modal's night, with a caption, Escape, the backdrop and the cross to let go; the click
stops at the button, so a card that opens a being on tap keeps doing so. Picture gained
size="primary" — the one seat that asks for the stored picture itself. Seated in the shared
card carousel (every event and pulse card), the shared profile hero (every being's banner),
the event and pulse galleries, the vision image and the vision card, the tree, bed, offering
and community avatars, the Light House card, the chain's root picture and pulse thumbnails,
the watering proofs, the events list thumbnails and the profile's pulses. Walked on the built
shell against production data: an event, a tree's portrait, a chain thumbnail. LEARNED the hard
way: Chrome left a 1600px picture unpainted on first open, both with a backdrop blur and with
the fade-in, until the next style change — asynchronous decoding inside a freshly composited
layer never triggered a repaint; the full view therefore appears without an entrance
animation, without blur, and decodes synchronously. NOT: pinch-zoom or a next/previous inside
the view (the gallery underneath still pages); a download button (a saved file is the phone's
own gesture, and the primary is already what is shown). REJECTED: a full-view prop on Picture
itself (eighty seats would have grown a button, avatars in a header included; the seats that
want it name it). AND THEN, the same evening, Zoltán found three things: closing the view on a
chain leaf opened the leaf's pulse (a portal's clicks bubble through the REACT tree, not the
DOM — the view now stops its own clicks; and the door is a <span role="button">, never a
<button> inside a card's button); the event card's seats badge sat where the full-view button
now rides, so the seats moved beneath the loves at the bottom-right; and the card wore the
face of the community the VIEWER stood at, not the event's own — domain/eventFace names
whose the event is (its communityId, else its domain stamp), hooks/useEventCommunity reads
that place once and remembers it, and the face is a door to THAT community.

---

**2026-09-16 · A face signs in under its own name** — on Per Auset the Google screen said
"continue to lifeseed-75dfe.firebaseapp.com": the shell hands Google an auth domain, and it
used the host the visitor stands on only for the node's own domains; every face fell back to
the project's name. It cannot simply use every face host: the auth domain must serve
Firebase's helper pages AND be wired by hand in the OAuth client (JS origin + the
/__/auth/handler redirect) and in Auth's authorized domains, or sign-in fails there with a
redirect mismatch. So the charter DECLARES the wired ones: `authHosts` in node.json
(optional; every entry must be a host the node answers at, or charterProblem says
charter_auth_host), charterAuthHosts = the node's own domains plus the declared faces
(domain/charter, mirrored in functions, held equal by test), and the shell's authDomain is
the current host only when it is one of those. First declared: seed.perauset.org and
seed.enlightenednations.org, after Zoltán wired them. NOT: perauset.org itself — it is served by Cloudflare, not by the Firebase
site, so it cannot host the helper pages; the screen can say seed.perauset.org, and would
say perauset.org only if their Cloudflare proxied /__/auth/* to the site and both consoles
knew that host too. REJECTED: every face host by default (an unwired face would break
sign-in on the day it was added); a per-face boolean (a list reads as the checklist it is).

---

**2026-09-16 · The conductor conducts** — src/App.tsx was 1,899 lines with 69 state and effect
hooks: the "single conductor" was honest naming for a god component. It is 802 lines and 10
hooks now, and every seam is a file with one owner, lifted VERBATIM (effects in the order
they ran, dependency arrays unchanged, the refresh-bus announce/prune and the hero-events seq
guard intact): hooks/useBeingOverlays (which being is open), useModalDoors (every modal flag
and opener), usePersonalSite (the person's own palette and its listener), useHostNode (host
community, data authority, the crown, the chainLocked and tokenisation flags, the document
title), useDoorArrivals (/b/, /i/, ?invite, ?signin — each consumed once auth settles),
useCarrying (the bridge: carriedByName and disclosure display-only, authorId the real hand),
useHeroEvents, usePathwayInput; and components/app/{MainContent, AppOverlays, BeingDetail,
CareCorner, ShellBanners, SearchBox, DetailWrapper}. Walked signed-out on the built shell:
landing, Forest, Visions, Events, no new console errors. The App seam's own `any` went 14 → 0.
THE FOURTH OBSERVATION, honestly: react-hooks disables are 94 before and 94 after; three
`set-state-in-effect` became `exhaustive-deps` because the effect now calls an opener
instead of a setter — the same behaviour, not a fix. The 52 that remain are mostly one shape:
an effect that fetches and then sets, with a synchronous reset in its else-branch, or a
prop→state RECONCILE that must not clobber an in-flight edit (ring 2026-09-07). Neither is
fixed by a lint rule; the first wants one async-read hook the whole shell shares, the second
is correct as written. That is the next rung, and it is a design, not a sweep. REJECTED:
converting reconcile effects to useMemo (they would clobber edits landing mid-word); a
component test suite in this batch (a real end-to-end walk is its own season).

---

**2026-09-16 · The server is many rooms; every letter speaks for its place; the services name
what they read** — three answers to one review. (1) functions/src/index.ts was 3,453 lines
and 51 functions in one file; it is now THE COMPOSITION ROOT (17 lines: `import "./core"`,
then re-exports) over fifteen modules by concern — core (admin app, db, mail plumbing, the
staff and quota gates; imports NO feature module, so no cycle can leave a helper undefined
at init), keys, invites, preview, ai, light, lifetrees, domains, accounts, mail, lidIndex,
offeringCalls, letters, pictures. Firebase discovers functions by the exports of index, so
every name is a deployed function's identity: the export set was proven IDENTICAL before and
after against the compiled lib (51 names, empty diff); trigger paths, regions, schedules and
`secrets` moved verbatim; the moved code is the old code, line for line, except the thirty
lines rewritten on purpose (below). (2) The mail voice (ring 2026-09-14) now reaches the two
letters it had not: the direct-message notice (mail.ts — the place's name at the head, its
primary on the button and rule, greeting and signature around the words, footer under the
rule, links to the place's own door; and every user string is now escaped, where before the
message and the recipient's name rode raw into HTML) and the newsletter footer (letters.ts —
the place's primary on Unsubscribe, its own footer line; the receiving sentence and the
List-Unsubscribe headers byte-identical). One postal line now, in core, shared by both.
(3) The explicit `any` count: src 331 → 232, functions 64 → 45. In src/services the Firestore
boundary now names what it reads — `d.data() as Partial<Link>`, `mapDoc<Lifetree>(snap)`,
`msOf(stamp)` for every createdAt sort, callable results as `{ text?: string }`, thrown things
read through one `errOf(e: unknown)` — instead of `as any` (services: 23 → 2, the two in
core's own boundary helpers). A synthetic persona (the oracle, a tree's voice) now simply has
no `createdAt` (optional on the domain type) instead of `null as any`. NOT DONE, honestly:
the users document reaches its readers as Firestore's own `DocumentData` (a typed person
profile is a rung still to climb); 45 functions anys remain where doc shapes are wide (18 in
invites alone); and `eslint .` does not lint functions/src at all (the root config ignores
it; there has never been a lint gate there — a debt now written down). REJECTED: one module
per function (fifty files hide the seams as well as one file did); renaming any export while
moving (a rename is a delete + create on deploy).

---

**2026-09-14 · The share card names its place** — Zoltán shared an event from the Enlightened
Nations door and the card read "Ancestral Wisdom Summit — Lightseed": the /b/ preview wrote
the node's name by heart after every being, whatever garden it stood in. The card now names
the PLACE: the community rooted at the being's own `domain` stamp (its name; its bare domain
while it has none), and the node only for a being of the node's own ground — the same
placeOfDomain the letters use. og:site_name says the same, and the fallback description
("a living being on …") too. Law: sharePlaceNameOf / shareTitleOf in domain/facePreview,
mirrored in functions, held equal by test. REJECTED: the request host as the place (a link
shared from any door must name where the being IS, not where it was copied); the raw domain
when a name exists (a card is read by a person).

---

**2026-09-14 · The palette reaches the page, and a letter speaks in the voice of its place** —
Enlightened Nations brought their branding: text in Deep Taupe (#504243), ground in Sand
(#FEF8F3), blues, greens, warm accents, two signature tones. Their keeper had already set the
theme on the Appearance tab — and the text dial moved nothing anyone could see, because the
shell's reading text and buttons are hand-painted in some 1,300 places (text-slate-*, the
emerald family); a theme coloured only the frame (header, ground, a few landing accents).
TWO things, both data. (1) THE REACH is a DIAL on the community (`paletteReach`, off by
default; domain/paletteReach): on, useSiteTheme stamps `data-palette="reach"` on <html> and
index.css remaps the slate text (by day only — the night keeps its slate) and the emerald
family (day and night) onto the theme's own ink and primary, every step mixed from those two
with color-mix, never a second palette; unlayered rules, so Tailwind's utilities layer never
outranks them. Explicit so that the three gardens wearing a custom theme today (Enlightened
Nations, The O House, Per Auset) change nothing until their keeper turns it. (2) THE VOICE OF
A LETTER (domain/mailVoice, mirrored in functions, held equal by test): a system mail sent
from a door is dressed in that place's name where ".seed" stood, its primary on the button
and links, its ink on its paper (taken together, only when they read at contrast ≥ 3; a
dark-authored theme lends nothing — mail is read on white), a greeting before the words, a
signature after, its own footer line under the rule — three lines the keeper writes on the
Appearance tab ("Letters from this place", `mail.{greeting,signature,footer}`, ≤ 280 chars,
control characters stripped). The node's own letters (goodbye, the shell default) stay bare.
Applied to sendSystemEmail (the door the hand stood at) and the knock to keepers (the
community's own voice). NOT YET: the direct-message notice keeps its own hand-built shell
(sender line already the place's; body not yet dressed); the newsletter footer keeps the
node's postal line and emerald link; gradients, the gray family and the rarer opacity tints
are not reached; a person's site palette never reaches (the person's page keeps the shell's
text). REVERT: two dials off is the data revert (paletteReach false, mail empty); the code
revert is this one commit. REJECTED: a fixed mapping of the EN palette into code (data, not
code: their theme is theirs on the tab); reaching the primary by contrast heuristics (hidden
magic a keeper cannot see or turn); a per-face email template file (a place's voice is
three lines of its own record, not a file in the repo).

---

**2026-09-14 · What the regen tokens taught: representatives, not inventories** — Zoltán's
answer to Enlightened Nations named the three ways earlier regenerative-token endeavours
died, and this ring keeps them where a year from now the next "credit" request will find
them. TAXONOMY: every kind admitted invites the next (spiral, mandala, labyrinth; ruda, sage,
rosemary), until the registry describes shapes and species instead of purposes and the map
becomes a catalogue nobody tends. DILUTION: when anything placed in soil counts as a
planting, a planting stops meaning anything; the line is *a planting on lightseed is
something that can be tended and can be lost*. DOUBLE ISSUANCE / DOUBLE SPENDING: the same
living thing counted twice, or a credit minted for a thing that was never watered. How the
model already answers each: one living thing is one being with one lid (never recycled,
never renamed, never derived) and one append-only chain, so there is nothing to count twice;
standing is validation by care, not a mint, and it dims when care stops; light is kindled
only by witnessed care bounded by the tended being's own rhythms, and it fades by spreading,
so nothing can be issued twice or hoarded; love has no economic side effect; a Light House
begins with a living thing. So we do not keep an inventory of every plant and every shape.
We keep REPRESENTATIVES of the forests, gardens, parks and playgrounds, few enough to be
known, and let the event, the name, the place, the care, the intention, the resonance and
reality differentiate them. REJECTED: pre-registering Park and Playground as kinds (the
registry accepts a kind minted later; each waits for its first real one, as Garden did);
any kind, field or token whose meaning is not a purpose enacted in a place.

---

**2026-09-14 · A Light House may be a Garden** — Enlightened Nations asked to register four kinds
of planting: life trees, spirals, four seeds with crystals from the Nahuales, and medicine
gardens. Read against the root each is already something: trees are lifetrees; a ceremony is
an event pulse on the chain where it happened (crystals are its content, not beings — a
planting on lightseed is something that can be tended and can be lost); a spiral and a
medicine garden are PLACES, and a place is a Light House rooted in a mother tree. What the kind
registry lacked was a house whose center is growing. GARDEN joins Temple, Ashram and Sanctuary
(domain/lightHouse LIGHT_HOUSE_KINDS, the two words in words.ts and en/ar/zh, the registry
test). Nothing on the doc changes: kind stays a plain string, older clients show it by name.
REJECTED: "spiral" as a kind (a form, not a purpose — the kinds name what happens in a house;
a spiral is a garden named Spiral); "healing garden" (an instance spelled as an archetype;
Sanctuary already carries healing); a category field on lifetrees (a taxonomy that would not
stop growing, and herbs as lifetrees would spend country citizenships on rosemary).

---

**2026-09-13 · A tree's name is edited the way a person's is; the dropdown breathes** — two
things the keeper's eye found in the same evening. The tree's name was a bare underline
inside the whole-tree edit mode, saved with everything else; the person's name has had, since
ring 2026-09-07, a pencil at its corner, Enter and Escape, a law and a toast. ui/EditableName
is that editor with its law and hand handed in — ProfileName wears the person's
(domain/personName, renamePerson), the tree's hero wears the tree's (domain/treeName, which
IS the person's law re-exported, held equal by test; updateLifetree, announced on the bus).
The name left the edit form; the short title stays there, saved with the rest. Not walked
in a browser (renaming needs a signed-in hand); the component is the one ProfileName has
worn for a week, unchanged in shape. And the editor's wrapper rounded its corners with
overflow-hidden, which also clipped the heading dropdown at the box's edge: the corners are
Quill's own now (index.css) and the open list rides above what follows — walked in the
harness: all four headings, clear of the box, over the paragraph beneath. REJECTED: a tree-name
law of its own (two answers to "is this a name" would drift); an autosaving name (a name
is committed with Enter, the way a person's is).

**2026-09-13 · The editor at night** — the keeper opened the appearance editor after dark and
found a toolbar of shadows: Quill's snow theme is painted for a white page (icons stroked #444,
a placeholder in black at 60 %, #ccc borders, a white dropdown and link tooltip), and none of it
is written in classes, so the night pass — which reads class lists — never saw it. The answer
lives in src/index.css under `[data-mode="dark"]`: every colour snow names is answered with the
shell's own night palette (slate ground and ink, emerald for the hovered and active, the picker
and the link tooltip as night cards), each rule exactly one attribute more specific than the
snow rule it answers, so the order the stylesheets arrive in — snow rides with the lazy editor
chunk, after the shell's — can never decide. Day is untouched. Walked in a browser without a
signed-in hand: a throwaway harness in the built output (deleted after) loaded the shell's own
built stylesheet and Quill with the same toolbar under data-mode="dark" — toolbar, heading
dropdown, prose with link and quote, and the link tooltip all read at night. REJECTED: a Tailwind pass over Quill's DOM (its classes are not
ours to write); a dark theme of Quill's own (there is none — snow and bubble are both day).

**2026-09-13 · The vendors keep their own names** — every deploy re-sent React and Firebase to
every returning reader, because they were minified into main.js with the shell: a moved line
in App.tsx gave main a new hash, and the new hash carried 316 kB gzip of which perhaps 160 were
ours. manualChunks now names four vendor chunks — vendor-react (61 kB gzip), vendor-firebase
(37: app, auth, functions), vendor-firestore (81), vendor-storage (11) — and main is 163 kB of
our own code. The total a first visit downloads is unchanged (353 kB before and after; this
ring buys nothing for a stranger); what changes is the second deploy: the vendor hashes hold
still across our edits — proven by building twice around a real change to index.tsx: main
moved, all four vendors identical — so the worker's precache keeps them and a returning reader
fetches only what we wrote. Firestore and Storage are split from the rest of Firebase on
purpose: the SSO door (sso.html, iframed by a mother site) loads vendor-firebase alone, and
must never inherit the forest's database through a shared chunk — checked in the built
sso.html, which preloads sso + ssoDoor + vendor-firebase and nothing else. The thin
`firebase/<x>` re-exports are routed with the package they re-export, or they would drag it
along. REJECTED: one `vendor` chunk for everything under node_modules (the SSO door would carry
Firestore); leaving react-dom in main (it is a third of the shell and changes once a season).

**2026-09-13 · The editor arrives when someone edits** — Quill and its stylesheet (142 kB
minified, 63 kB gzip) rode with every community and vision page because ui/RichTextEditor was a
static import in the vision section and the appearance editor; readers, who never open an
editor, paid for it on every visit. The heavy half is now ui/RichTextEditorQuill, reached only
through ui/RichTextEditor — the same file name and props every caller already used, now a lazy
seam: a quiet box of the editor's height while the chunk lands (instant on a warm cache, the
chunk is precached by the worker), then the editor. Callers did not change. tests/lazyEditor
holds the door: react-quill is imported in exactly one file, and that file is reached by no
static import anywhere. Community chunk 113 → 50 kB gzip. Not walked in a browser tonight —
editing needs a signed-in hand — but the seam is React's own lazy/Suspense, the props are the
one exported type, and the gate proves both halves compile against it.

**2026-09-13 · The constitution at an address** — the white paper carried the root/ documents
as `?raw` imports: 288 kB of DECISIONS.md alone, inlined as a JavaScript string inside the
community profile's chunk, so every reader of a community page downloaded the whole book to see
a door. The promise behind the bundling — "the deployed node carries the constitution it grew
from" — is kept BETTER by files: every root/*.md is now emitted into the deploy at
/root/<NAME>.md (vite.config rootPapers; the same middleware in dev), and the book fetches a
chapter when it is opened. domain/whitePaper names the chapters and the door, and refuses
anything the server does not declare as text — the shell's catch-all rewrite answers a missing
path with index.html, and HTML must never be read as a chapter (proven on the preview: a real
chapter answers text/markdown, a missing one text/html). Hosting serves /root/** no-cache so the
text is always the deploy's own; the worker keeps a StaleWhileRevalidate copy (root-papers) so
the book opens offline after a first reading, as it did when it rode in the bundle. The rendered
markdown is sanitized now (sanitizeDocumentHtml, DOMPurify defaults — tables and code kept,
scripts and handlers stripped, no `target`) — trusted by origin, sanitized anyway. Community
chunk 259 → 113 kB gzip. REJECTED: a generated public/root/ written by prebuild (a second copy
to keep in step; the plugin reads the one root/); precaching the .md files (400 kB in every
install for a page most readers open once — a runtime copy after the first reading is enough).

**2026-09-13 · A reader carries the language they read** — translations.ts was one 5,000-line
file: English, then every other tongue spread over it, all ten shipped inside main.js to every
reader (277 kB minified; Arabic 108 and Chinese 76 of it in source). Now the shell carries
English alone — it is the fallback every other tongue reads through and the type of every key —
and each other dictionary is its own file under utils/dictionaries/<lang>.ts, holding only what
it overrides, fetched as its own chunk the first time a reader chooses it, or at boot for the
tongue localStorage remembers (the fetch starts in translations.ts before React mounts). ALL
tongues take this road, the seven small ones too, so a new language is a file and a loader, never
a heavier first paint: LOADERS is typed against the Language list, so a seat without a file will
not compile. Mattokki has its own file at last (dictionaries/xnz.ts, `...ar` until a speaker fills
it), which is the shape the Nubian door always described. What is guaranteed: t() and speak()
answer English key by key until the words land, exactly the fallback they always had, and React
looks again once (LanguageContext) — a reader who switches sees English for one round trip on a
cold cache and nothing at all on a warm one, because the chunks are precached by the worker;
loadLanguage is idempotent and shares one in-flight promise. The completeness tests grew
stronger, not weaker: they now read each tongue's OWN file (what it overrides), so a key missing
from Arabic is a missing key, not English quietly read through the merge. main.js: 406 → 316 kB
gzip (1,336 → 1,076 parsed); ar 46 kB and zh 43 kB gzip ride only with those who read them.
REJECTED: a path-templated import (`./dictionaries/${lang}`) — the typed loader map is explicit
and refuses a tongue without a file; keeping English inside translations.ts — the base is the type,
and a type source that is also the biggest file in src/ is hard to read as a law.

**2026-09-13 · The first paint carries less; SSR is not the lever** — asked how the page could
load faster ("maybe SSR?"), the honest answer came from measuring the build with its source maps
rather than from a feeling. The shell's first paint pulled 443 kB gzip of main.js (1,450 kB
parsed): 277 kB of translations.ts (Arabic 108 + Chinese 76 of it, for every reader), 359 kB of
Firestore + Storage + webchannel, 181 kB of react-dom — and 96 kB of jszip, the export
ceremony's zipper, on every first paint of every page. The community profile's chunk weighed
259 kB gzip because DECISIONS.md itself rides inside it as a JS string (the white paper's ?raw
import), beside quill for readers who will never edit. And the boot waited on a round trip it
did not need: useLifeseed awaited the three staff checks (admin, superadmin, superadmin-uid)
before `loading` fell, and App refuses to ask for the forest until loading has fallen — so
every reader, staff or not, paid HTML → JS → auth → trees → STAFF → feed. Shipped in one batch:
jszip and the gemini service arrive with their first ask (own chunks, 30 + 7 kB gzip); the staff
trio runs beside the boot, the email answer immediate, the Firestore answers when they land
(a generation count keeps a late answer from painting over the next sign-in); the font
stylesheet is a preload that becomes a stylesheet when it lands, so a third-origin CSS file
never blocks the first paint; firestore and firebasestorage get their TLS handshakes before the
bundle asks; and the twenty seats that still asked for the 1600-px primary (vision cards, the
community logo in the crown and on landings, pulse and event galleries, the card carousel, the
profile hero, offering and alignment faces, the editor previews) now ask through <Picture>
for the @480 or @1200 variant that has stood beside every primary since ring 2026-09-06 — on a
list of twenty visions, ~500 kB where there were ~5 MB. main.js: 443 → 406 kB gzip
(1,450 → 1,336 parsed); one round trip fewer before the forest is asked for.
REJECTED: server-side rendering, and not for lack of a seam (beingPreview already dresses the
shell's head on the server). SSR does not shrink the bundle — hydration pays all of it, and
time-to-interactive can worsen; almost every screen is personal and permissioned; and the
laws of who may see what ARE the Firestore rules, evaluated for the reader's own identity — a
server renderer reads with the Admin SDK, which sees everything, so SSR means a second mouth
for every visibility law, exactly the debt ROADMAP names. Named, not done, in order of weight:
the Arabic and Chinese dictionaries as lazy chunks (185 kB; every non-English dictionary is
already an override over the English keys, so the shape is ready); the white paper served as
the files it is (288 kB) rather than a string in a chunk — the constitution at a URL keeps the
promise better than the constitution inlined; the rich-text editor loaded when someone edits
(142 kB); react + firebase as a vendor chunk so a one-line change no longer re-downloads the
whole shell; and, if shared links are the real wish behind "SSR", a small escaped
above-the-fold block from beingPreview inside #root — the LCP win without a server React.
The bip39 word list stays: its index is built at module scope in domain/signing, and 17 kB is
not worth an async domain.

**2026-09-12 · A cache that lies is worse than no cache** — the forest's map went grey in the
middle: a band of tiles at the top, a sliver at the bottom, nothing between, while the markers
and the zoom control sat exactly where they belonged. Not a sizing fault (invalidateSize is
called in five places and the overlays proved the map knew its box), and not the provider (every
tile answers 200 from the browser). The reader's own service worker was the liar. The tile rule
admitted `statuses: [0, 200]`, and 0 is an OPAQUE response — what a no-CORS fetch returns whether
it succeeded or failed. The tile <img> carries `crossorigin` (added so the cache could hold real
responses at all), and an opaque body can never satisfy it: the image decodes to nothing, the
tile paints grey, and CacheFirst serves that lie for thirty days. Ninety-one of 225 cached tiles
were opaque, and the ones at zoom 3 — 4/2, 4/3, 4/4, 4/5 — ARE the world view's middle band, the
exact grey in the screenshot. Proven live: delete the cache and the same tiles come back `cors`,
200. So only 200 is cacheable now, the cache has a new name (map-tiles-v2) so the poisoned
entries are never consulted again, and the old one is deleted at the app's entry — a runtime
cache is never touched by the precache sweep, so a retired one sits on a reader's disk until
they clear it by hand. REJECTED: dropping crossOrigin (then nothing can be cached at all);
a shorter maxAge (it treats the symptom, and thirty days is right for imagery this old).
The next morning, the HAND that wrote them: three tile layers share the one cache and only the
forest's (ForestMap) asked in CORS mode; the dashboard's mini map opens at the very same world
view — `setView([20, 0], 2)` — and flies through zoom 3 on its way to the trees, writing exactly
4/2…4/5 opaque for the forest map to read next. Filtering status 0 closed the cache to the lie;
`crossOrigin: true` on all three (MiniForestMap, LocationPicker) closes the writer, and every
map surface now fills and reads one honest cache. tests/opaqueCache holds both laws: the tile
cache admits only 200, the retired name never returns, and the only files in src/ that ask for
CORS mode are the tile layers — because the picture cache still admits 0 on purpose (pictures
are plain <img>s, and an opaque body satisfies a plain <img>), which is safe exactly as long as
no picture wears crossorigin.

**2026-09-11 · A door is absolute, or it is not a door** — a vision's link did not take the
reader to the vision's site. The cause is one line of HTML being honest: `href="example.com"` is
a RELATIVE PATH, so the door opened onto our own shell and the visitor never left. Every screen
had been answering the same three questions on its own, and each answered differently: some
prefixed `https://${domain}` (so a value pasted WITH its scheme became https://https://…), some
handed the raw stored value to the browser, and every one of them opened a new tab — including
doors that lead back into this same shell.
domain/webLink is the one answer. A stored link is ALWAYS absolute and always http(s): a bare
host gains the scheme once, at the place it is written, and `javascript:`/`data:`/credentials in
a host are not doors at all. Where it points decides the tab — another house opens a new one with
the opener sealed, this house opens where the reader stands, because leaving your own house
through a new window is not travel. www is a coat, not a name.
ui/OutwardLink is the one renderer, and normalisation happens at READ time too, so links already
stored bare start working without a migration. Every edit site now stores what will be followed
and SAYS what it refuses rather than silently dropping it — losing what someone typed is worse
than refusing it: a vision's link, an offering's detail door, an organisation's home, a tree's
site (which keeps a bare host, validated by the same law); a community's address already had its
own normaliser and keeps it. A guard test (tests/outwardLinks) fails the gate on any hand-written
anchor whose href is computed, with three named exceptions: the map's Leaflet popup HTML where a
component cannot go, the QR's data: download, and the in-app /b/ path. It found five the hour it
was written, including links inside chat messages, which had been opening outward in this tab.

**2026-09-11 · The guard that skipped the forest, and six surfaces the eye found** — the night
pass had one more silent failure, and it was its own guard: "skip a toggle knob" was written as
"skip any class list with a translate", so every card that LIFTS on hover was passed over whole —
the entire forest kept white bodies under pale text. The knob test now reads the whole attribute
and asks for the knob's actual shape (a round white disc that rides a track), so a card that
lifts is answered and a disc stays white. Then the eye's own list: the white paper styles each
element by arbitrary variant, so each needed its own night answer (a heading in slate-900 is
simply ABSENT on a dark page, bold text vanished, and inline code kept white chips); a hovered
thread and a hovered tongue in the language menu painted themselves white under white letters;
the leaf's inner rule was a bar rather than a hairline. Two surfaces are painted from JavaScript
rather than classes: a list box is tinted with its destination's own pigment, and a tint mixes
toward the ground it lies on — white by day, the night's own ground after dark (that is how the
communities page became a lavender slab). useNightMode reads what the document already knows
(data-mode) so nothing needs threading through five components.

**2026-09-11 · A page reads its own records; a strip names, it does not count** — the footer
asked every reader to subscribe to the letter, including readers already on the list. One law
(domain/newsletter.subscribedToPlace: the map of places wins wherever it speaks, the older
boolean answers only for the node's own letter) and the footer simply says "you receive the
letter of this place" instead. And the sub-tab tallies are gone: they counted what the reader
could already see, and two counted tabs read as a score. The visions page is Visions &
Endeavours — a vision here is not only something seen, it is something being carried out; the
menu word stays short, as menu words do.

**2026-09-11 · A class list that lives in a name; and the messages room** — the last blind spot
of the night pass was a class list that is not written at a className at all: a `const` holding
one, a helper returning one, a lookup table of status chips (open · accepted · declined). 44 of
them, answered by the same rule and reviewed one by one — the hero's disabled pill kept its day
veil, because frosted glass over a picture is what it is. Two more mends the eye found: a
`focus:bg-white` outran every night ground the moment someone typed in the message box, and a
separator drawn in slate-50 stayed bright in the dark — a line between two voices is a whisper at
night, not a rule. And the messages OVERLAY is a room, not a card: the inbox wore the 70vh it
wears as one tab inside a profile, so half the room stood empty while the conversation scrolled
in a slot. `tall` lets the caller say the room is the inbox's own; the overlay itself gains a
hairline edge so it reads as a thing lifted above the page.

**2026-09-11 · The night pass learns to read a class list** — the shell was still white in
places after two passes, and each miss had the same root: the tool could only read a class list
written as a plain string. Most of them are not. `className={`… ${cond ? 'a' : 'b'}`}` — the
common shape — was invisible, so a card kept its white ground while its ink turned pale and the
name of a tree vanished into its own card. The pass is now a small scanner rather than a regex:
it walks every className/class, plain string or braced expression, and inside it every template
literal, every conditional branch, every nested template (a regex for backticks had spliced two
class strings together and broken two files — nested backticks are exactly what a regex cannot
count). And a COLOURED tint is a ground too: `bg-emerald-50` under `text-emerald-800` is a card,
and at night both must turn or the admin page reads as grey slabs with ink the same weight as
its ground. 495 class lists answered, held by three audits (no glued interpolation, no light
ground under night ink, no night ground under day ink). The two visions CTAs also stop shouting:
the phone's compact size is the right size on every screen.

**2026-09-11 · A thirsty tree asks once** — a tree left unwatered for a week wrote a week of
identical "water me" lines into its guardians' thread: one nudge a day, each one true, together a
wall. domain/watering.standingAlertId names the ONE ask that still stands (raised, and no watering
since); while it stands, both hands rewrite that message with today's count instead of adding
another — the client's "remind now" and the daily server sweep alike. A watering answers the ask;
the next thirst speaks anew, and the answered one stays in the thread as it was said. The rewrite
needed exactly one new rule, kept narrow on purpose: only a careAlert pulse, only by the hand that
raised it, only its words and the moment it last spoke — never its thread, its audience, its
participants or its type, so a nudge can never become a message into a circle its author has since
left. It is a nudge and not a chain block (previousHash 'WATER_ALERT'), which is why its words may
change at all. REJECTED: deleting the old lines (the thread keeps what was said); a callable to do
the rewrite (a rule the emulator can prove is smaller than a function).

**2026-09-11 · Three things the night pass got wrong** — walking the shell at night found the
first pass half-blind, and each miss taught the tool. (1) It ate the whitespace AROUND `${…}`
inside class strings, gluing class names to interpolations: every marker on the map lost its size
class and drew as a bare rectangle. HEAD had zero such glued spots, which made the repair exact —
18 of them, all mine. (2) It could not see a class list INSIDE an interpolation, so a card whose
ground was written `${isDefault ? 'bg-white' : …}` kept its white while its ink turned to
near-white: the profile's tree names vanished into their own cards. Worse than turning neither.
(3) A translucent ground is still a ground: `bg-white/70` slabs (the council's proposal card, the
sustaining seven) stayed light under dark text. The pass now reads conditionals, answers
translucency in kind, and adds `dark:prose-invert` where prose lives (the white paper was grey on
grey with white code chips). Three audits hold the result: no glued interpolation, no light ground
under night ink, no night ground under day ink — the last one keeps four glass pills that sit on
photographs in their day colours, which is what glass is for.

**2026-09-11 · Every card ends on one line** — a row of events ended at four different heights,
because a card is as tall as what its event happened to say. The row already stretched its
children; the card now fills that height (the words' block grows into it), so a card whose event
said nothing ends in quiet space instead of standing shorter than its neighbours.

**2026-09-10 · Night reaches the ground, and a confirmation stops asking** — three mends after
walking the shell at night. THE GROUND: a section can only be legible at night if the card it is
drawn on turns too — the profile's two shell cards (ProfileLayout) stayed white, so every night
ink added to a settings row became white-on-white. Both cards now carry their own night, and the
pass ran over every component and page: 457 class lists gained a night answer, each surface
keeping ONE answer per property. Two audits hold it: no light ground under night ink, no night
ground under day ink — the second caught four translucent white pills that sit on photographs
(a badge over an image, a floating map hand), whose ground is glass and rightly keeps its day
ink. THE FOLD: the connections chevron returns to the far right of its row, where an eye already
looks to ask "is this open?" — the name opens it, the chevron says which way it stands. THE
NOTICE: a confirmation is a snackbar, never a modal. A modal asks the reader to answer; a thing
that merely happened has nothing to answer, so "Newsletter unsubscribed." stopped raising a
dialog with a Close button. The profile's six tabs, the letter, and every success alert
(validated, door claimed, invitation sent, decision enacted, default tree set) now speak in
passing; failures keep the same voice in red. REJECTED: keeping a modal for the letter's "sent to
n" report — the letter is already sent, and a count is a report, not a question.

**2026-09-10 · A sieve for one's own pulses, and the trio in one order** — the profile's Pulses
tab holds everything a being ever emitted, which is exactly why it needs a sieve: domain/pulseKinds
offers ONLY the kinds actually present in the list (an empty promise is worse than no filter),
in one canonical order, legacy casing normalised, each named through a typed key so a kind
without words fails compilation. And the making trio now reads the same everywhere a being looks
for what it has made: VISIONS · EVENTS · OFFERINGS, with Offerings a tab of its own — everything
this being has offered, each with its standing (open · taken up · withdrawn · declined). The
twin blocks a taken-up offering mints on both chains are not offerings themselves, so the list
stays what was offered, never what it became.

**2026-09-10 · The inbox hears the watering** — a watering posts into the guardians' thread from
another screen entirely, and the reaches tab fetched once on mount, so an open inbox kept a
stale "water me" alert until the reader left the tab and came back. The refresh bus gains a
`reaches` topic; both watering paths and the water-me alert announce it, and the inbox re-reads
in place (the reader keeps the thread they are in). The alert itself stays gated to at most one
per UTC day, client and server alike.

**2026-09-10 · A being may be anonymous; its tree speaks for it** — a switch in Settings. On:
the person's name is spoken by no one; only the name of their closest tree (the default) — or
the tree they act as in context — stands where a name would. Off: the name shows, in Reach and
everywhere a hand is stamped. domain/publicName is the law (mirrored in functions):
publicNameOf never answers the person's name while `anonymous` stands; it answers the tree's,
or null when there is no tree to speak — and showsPersonName says whether a name may stand
beside a tree at all. WHERE the two names go: every seat that says WHO did a thing now
asks the law — authorName on what is minted (growth, events, offerings, care of a light house),
a reach's face and the person shown beside it (authorPersonName is simply ABSENT while
anonymous, so the seat has nothing to show), a watering's witness line and the tree's
lastWateredByName, a light-house witness slot, a stay request's guest. The session computes it
live (publicName, nameAs(tree)) so a flip changes the next stamp at once; services without the
session at hand ask myNaming(), one persons read;
getPersonName — the one reader every other being uses (circle, members, covenant, the knock's
mail) — honours the flag through persons/{uid}, which now carries `anonymous` and a
`defaultTreeId` mirror (the being's own hand: a rules test), because users/{uid} is private and
a name's readers are the world. The tree page gains an OWNER LINE: the owner's name and a reach
envelope beside it (when the viewer may reach); the line says "an anonymous keeper" for a being
who chose it and "a keeper who has not written a name" for one who simply never did — the two
are not the same claim. The tree's own name is the headline already, so anonymity hides the
line rather than repeating the tree. Pulses
already minted keep the authorName they were signed with — the chain remembers what was said,
as they were then called. Also mended on the way: a rename now moves persons.displayName too
(it had stayed at the sign-in name). REJECTED: a per-pulse anonymity; storing the tree's name
on the person (renamed trees would lie) — the tree is read by id.

**2026-09-10 · Hands where the data is; night on every surface; a complete voice** — the export
button stands inside the digital-tree card, at its foot, on the trailing side (ChainTree's
footer slot): the ceremony belongs beside the data it carries out. The tree's Details card,
its fields, the connections fold, the section menus, the profile's settings and the search
fields learn the night: every editable field names its own ground and ink (a field without
them went invisible at night), fields wear soft corners, the GPS label sits inline with its
coordinates while the place search and the map stand above them full-width, and the
connections fold shows its state with a chevron and keeps a breath of space below. And the
untranslated sweep: every user-facing literal left in the shell moves into the table — Arabic
and Chinese complete for every key (the translations test keeps the three languages distinct).
The sweep grew the guard it needed: the English guard only forbade a SENTENCE in a speaking
seat, so a KEY that was never written passed it — speak() hands an unknown string straight
through, and the reader sees `err_council_voice` where a sentence should stand. The second half
of the guard now demands that every snake_case literal handed to a dialog, a toast or speak()
exists in the table; it found 22 the hour it was written, one of them (err_generic) latent
since the offering ring.

---

**2026-09-10 · The map fills its box, and the seven nearest return** — two things on the hub's
map. A grey band below it: Leaflet sizes itself once at creation and paints only that box, and
the box grew after (fonts, the header, a list→map toggle); a ResizeObserver now tells the map
its size whenever the box changes. And the world view where the walker's seven nearest trees
used to be: yesterday's fix made the walker's tree centre the view only when it stood in the
loaded forest — but the hub's feed pages by time, and the walker's own tree is often not on
the first page, so the hub fell to a world fit. The test is now NEARNESS, not presence: the
walker's tree centres the view when any located tree stands within ~2000 km of it (Aswan's
six, the seven nearest); a forest that lies wholly elsewhere (Austria's one tree) still wins.

---

**2026-09-09 · A keeper claims a door by proof; a face door is granted** — "how do we claim the
door as a keeper?" Until now, only a steward's script could. domain/doors (mirrored in
functions) names a hostname's KIND from the charter alone — the node's own, a FACE door of
this node (a face's door, its site's web.app / firebaseapp.com), or CUSTOM — and why a claim
may not be made: not a hostname, the node's address, the community's own domain, already a
door, another place's. The danger kept out: an alias is a claim the shell resolves to a
community, so a keeper typing another place's door would capture it; hence a CUSTOM door is
claimed by the same DNS proof as the canonical domain — a TXT at `_lightseed-challenge.<door>`
the server observes (startDoorClaim mints the token, checkDoorClaim reads the record), and a
FACE door, which no keeper's DNS can prove, is GRANTED by the node's steward (grantDoor — the
staff hand door_grant, switchable, the first hand enforced in functions rather than rules; the
record and its test learned that difference). On claim the server writes the alias and brings
home every being stamped with the door (the rehome-door script's law, now a server hand);
withdrawDoor is the keeper's own. `domainAliases` is frozen against every client hand, at
birth and after (a rules test). The panel: a Doors list under the address with each door's
state — answers here · waiting for the DNS proof · a face door, waits for the steward — the
TXT fields for a claim in flight, Check DNS, Withdraw, and Grant for staff. REJECTED: letting a
keeper type an alias (capture); a face door proven by DNS (there is no DNS the keeper holds).

---

**2026-09-09 · An unclaimed door wears its own name, never the node's** — on seed.perauset.org
the footer offered "the letter of lightseed" and About opened lightseed's page: the door was
live (a CNAME to the face) but no community claimed it, so the shell fell back to the node,
exactly as Enlightened Nations' door had. Per Auset now answers at seed.perauset.org (an
alias, no beings to re-home), the charter's face names the domain, and the footer, with no
community at a door, names the DOOR — its hostname — rather than another place. What stays
true: a door only becomes a place by a community claiming it; the fallback now says so plainly
instead of borrowing lightseed's face.

---

**2026-09-09 · Guardians of light: validation becomes a relationship** — the keeper: "validation
of trees can be so that it's a lifetree and someone else owns it, so it starts with a question:
would you like to guard my lifetree? Guarding brings light. Guardians of light." And: "this is
needed for trusting, with our AI, a system." The law lands first, domain/guardianship: a
lifetree is validated when another being who owns a LIVING lifetree of their own was asked
(tree __guardian_request__ person) and said yes — the yes mints the guardian link the circle
already knows, and the tree's standing is derived, never stored: LIVE while enough guardians
hold living, cared-for trees and the tree is cared for within the year; LAPSED when care rests;
NONE when the guardians are gone. Guarding means witnessing care, and each witnessed care
kindles a ray for the tree and the witness's seventh (domain/light) — light enters only
through a human hand that holds a living tree; an intelligence may hint, never guard. HOW MANY
guardians validate is a dial of the Light Path (nodeLimits.guardiansToValidate, ONE by
default): planting is a ceremony, and a planter who wishes a larger circle asks many — each
yes is support, the dial says when the tree stands. The seam is stated: the old stamp
(validated + validatorId) is honoured until a tree gains a guardian. THE ASKING ALREADY EXISTED: the tree circle's invitation
(treeOwnershipInvites, role guardian) is the question, so no new link kind was minted — the
guardian invitation now carries the ceremony's words ("Would you like to guard my lifetree?"),
and its acceptance (functions/acceptTreeInvite, the one hand that mints the guardian link)
proves the guardian owns a living lifetree, counts the tree's guardians against the dial and,
at the dial, stamps the validation the shell already reads (validated + validatorId = the
guardian, validatedBy 'guardian') — one transaction, all reads before writes. The yes is
thanked with what it did: validated the tree, or how many more the circle waits for. Still to
come: the badge derived from validationStanding (today the stamp still lights it, dimming by
care as before); the planting ceremony as an event that gathers the circle. REJECTED: a new
guardian_request link (the circle's invitation already asks); AI as a validator or witness (it
holds no light and kindles none); validation as a permanent stamp (a relationship can lapse).

---

**2026-09-09 · A stored key rests as ciphertext, and a community has a link and a code** — two
asks. The KEY: a BYO provider key had rested in `providerCredentials` as plaintext, unreadable
by every client but open to any hand with project-level Firestore access. Now the node has a
Cloud KMS key by convention (`…/keyRings/seed/cryptoKeys/provider-credentials`, in the
charter's project and region; created for lightseed this evening, a step added to create-node
for every next node), the functions' service account alone may seal and open with it, and
functions/credentialCipher seals a key on save and opens it only inside the call that spends
it; a row still carrying plaintext from before is sealed the first time it is read, and
scripts/seal-credentials.mjs walks the rest (there were none: no key had yet been connected).
A secret this small is encrypted by the KMS key directly — Google's own counsel for short
secrets — so the "envelope" asked for is honoured in effect, not in ceremony. What remains
open: a console read yields ciphertext, but a compromised FUNCTION still holds the plaintext
for the length of a call; that edge is the runtime's, not the store's. THE LINK: a keeper asked
to invite people to a community through a link and a code. The community's being door
(/b/<lid>) was always that link; it now stands on the Members tab with Copy and a QR, and every
minted invitation (/i/<id>) carries a QR beside its Copy (ui/LinkQr — a code for any URL,
unlike BeingQr, which mints the being's own bridge). The door decides what the visitor may do.

---

**2026-09-09 · The place's trees win the map's first view** — the keeper could not see
Enlightened Nations' one tree on the map of seed.enlightenednations.org (live at last — the
DNS landed). The tree was there: public, placed in Austria, in the list view. The map's
first view centred on the WALKER's active tree and its seven nearest neighbours — Aswan —
because it assumed the walker's tree stands in every forest; on a strict place that does not
hold it, the view opened on empty desert. Now the walker's tree centres the view only when it
stands in the forest shown; otherwise the map fits the place's trees. And the Filters badge
counted the validated-only sieve at REST as a narrowing ("1" on every fresh map) — it counts
narrowings now: a hidden kind, or the sieve turned on.

---

**2026-09-09 · The staff hands, recorded once and switched** — the superadmin could not add a
tree to a garden. The rule had in fact allowed it all along (a generic `isStaff()` branch let
staff mint ANY link); the tree page's Gardens hand was gated to the tree's carers, so the
door was hidden, not locked. Reading that branch raised the keeper's real question: "I'm not
sure we should allow the superadmin to care for every tree and keep every garden — but we
need a hand while the paths are ironed out. Keep a switch, and a place where these rights are
recorded, not scattered." Staff hands had been granted in ninety-odd `isStaff()` sites across
the rules, the storage rules and the functions, recorded nowhere. Now domain/staffHands is THE
RECORD: every hand named once with the sentence it allows, where it is enforced, since when,
and whether it is switchable. Five are switchable today, wired through the rules' new
`staffHand('id')`, which reads `config/staffHands` (absent = lent): link_mint (any link but
grows_in), garden_stand, tree_edit, tree_water, community_edit. The superadmin alone flips a
switch (staff may not lend themselves a hand), from a Staff hands card on the admin panel that
lists every hand — the fixed ones too, so nothing stays in the dark. tests/staffHands.test.ts
holds the record and the rules to the same names in both directions; a rules test withdraws
the garden hand by the switch and sees the refusal. The tree page offers the Gardens hand to
whoever may edit the tree. Not yet switchable, and said so: the storage write-anywhere (the
two-document budget), deletions, mends, letters, reading people, node config — each recorded,
each to be narrowed by editing its rule when its season comes.

---

**2026-09-08 · A picture is released when nothing shows it** — "uploading always saves them,
right? And they are deleted properly when the links to them are deleted?" Saved, yes; deleted,
never: no hand in the code had ever removed a Storage object, so every replaced logo, removed
hero and dropped gallery image left its file, two variants and original copy in the bucket for
good. domain/pictureRelease (mirrored in functions) names the seats that MAY be released —
a community's logo, hero, gallery and landing pages, a person's site logo and hero: pictures
bound to nothing but the document that shows them — and, for each, its holder and the four
objects that go together (primary, @480, @1200, originals/). Everything a CHAIN binds — a
pulse's, an event's, a tree's, a watering's picture — is never released: the chain remembers,
and its referent must stand. functions/releasePicture is the one hand: it proves the caller
holds the seat (owner, keeper link, the person, staff), reads the holder's document and REFUSES
while any string in it still names the path, then deletes what the law listed. The client
calls it fire-and-forget only AFTER the document has been written without the picture — on
replace, on remove, on reset, and, for the gallery, from the autosave's own write. What was
orphaned BEFORE the release existed is swept once by hand: scripts/sweep-orphan-pictures.mjs
walks the bucket with the same law (the compiled functions mirror), reads each holder's
document, and lists a releasable primary with its variants and original when nothing shows it,
plus derived objects whose primary is gone; dry run by default. Its first walk: 546 objects,
35 releasable primaries of which 19 still shown, 115 outside the law, 55 orphans (4.1 MB).
REJECTED: deleting client-side (a browser cannot prove the document no longer shows it); a
SCHEDULED sweep (the one-time walk is enough once every seat releases as it goes).

---

**2026-09-08 · The garden search keeps the place's scope** — the keeper asked that search boxes
honour the scope too, the garden search first. The communities list already did (domain
communitiesOnView), the beds browse already scopes by the active data domain, and the events
and forest searches sieve lists that arrive scoped; the tree page's GARDENS search alone drew
from every community on the network. It now receives the place being viewed (App →
LifetreeDetail → TreeGardens) and offers, on a strict portal, only what was born or stands
there — one sentence, spoken once more.

---

**2026-09-08 · In community view the header wears the community's name** — the logo already
followed the community being viewed as (useConfig reads the active community); the name beside
it stayed ".seed" on the node's own hosts. Now the header's name follows the same hand: the
impersonated community's name, else .seed on the node's hosts, else the face's name.

---

**2026-09-08 · The duties: work of several kinds, each orderable to a different intelligence**
— the keeper asked for two tabs on the Intelligence menu: the entity's own settings, and the
intelligences available pre-configured, "which can be ordered to different pulses". An entity
had ONE intelligence (preferredIntelligenceId, the one listening); now it has DUTIES —
domain/intelligenceDuty names the closed list of kinds of work the shell asks an intelligence
to do (whisper · tree_talk · watering · translation · resonance · insight · writing) and the
law intelligenceForDuty answers ordered → listening → node default, so an entity that orders
none is unchanged. Every AI call site names its duty (gemini.ts, PulseInsightPanel); the
runtime mirror (services/intelligence getActiveIntelligenceId(duty)) reads the signed-in
being's orders from users.intelligenceByDuty; a community keeps its own in
communities.intelligenceByDuty for its surfaces to read when they learn to. The panel's two
tabs: SETTINGS — what listens, the entity's own Claude with its key behind the gear, the test,
the memory, the staff default; AVAILABLE — every pre-configured intelligence, each card with a
chip per duty: tap to order it, tap again to release it; a chip another intelligence holds is
shown faint with that name in its title. REJECTED: ordering by pulse TYPE (observation, dream…)
— the work the shell does with an intelligence is what differs, not the pulse's genre.

---

**2026-09-08 · Night reaches the reflections and the intelligences, and the key lives in the
card** — the quote carousel and the Intelligences section had stayed white under the night
switch, because the shell's night was only CSS variables and hand-swapped classes, and
Tailwind's `dark:` utilities followed the OS, not the app. Now `@custom-variant dark` binds
every `dark:` utility to the app's own `data-mode` on <html> (147 selectors in the first
build), and the carousel, the access card, the intelligence cards, drawers and memory tab
wear it. And Claude's settings — name, model, key — moved INTO its card behind a gear at the
corner (a Claude not yet connected is a dashed card in the same grid), replacing the block that
stood below the grid; the connect steps and billing links fold into a details drawer. ON THE
KEY'S SAFETY, asked the same evening: a BYO key is posted over the encrypted callable channel
to functions/saveProviderCredential, stored in `providerCredentials`, which the rules make
unreadable and unwritable for every client, and read back only by the Admin SDK at call time;
the browser sees only its last four characters. It is encrypted at rest by Google like all of
Firestore, but it is PLAINTEXT to any hand with project-level Firestore access — the keeper,
a service account, a compromised function. The next rung, when keys multiply: envelope
encryption with a Cloud KMS key held by the functions' service account alone, so a Firestore
export or console read yields ciphertext. Not tonight; recorded so the edge is not hidden.

---

**2026-09-08 · Light and night are every visitor's** — the light/night switch had stood to the
right of the profile and only for the signed-in; a visitor at a face's door could not turn the
night down. It now stands to the LEFT of the profile avatar (and before Sign in for a
visitor), on desktop and in the mobile menu alike, for anyone — the preference was always
the browser's (localStorage), never the account's, so nothing about sign-in ever belonged to it.

---

**2026-09-08 · The letter of a place** — "a hub should only send the newsletter to the members
of its own community, right?" Right, and it did not: one node-wide list (7 rows, no place on
any), one sender (staff), one audience (everyone). Now every place — a community hosting a
domain — has its own letter. domain/newsletter is the law (mirrored in functions): a
subscription is stamped with the place it was made at, one document per (place, address)
under `<place>__<address>`; the audience is exactly the active subscriptions stamped with the
place; a keeper of the place (the founding ownerId or a keeper link, the server's fact) may
send it, the node's staff the node's own, no one else's. A MEMBER LINK IS NOT CONSENT: the
audience is those who subscribed, at the footer or in their profile — never the member list.
The footer is the door to subscribe (to the letter of the place you stand on); unsubscribing
lives in each letter (one click, RFC 8058) and in the profile toggle, which now names its place
and mirrors into users.newsletterPlaces[domain] (the legacy boolean standing in for the node's
own). A keeper writes the letter on the community page (a Letter section); the node's from the
profile's admin door. The digest draws the place's own beings since the place's own last letter
(communities.newsletterLastSentAt, server-stamped and frozen for clients; a (domain, createdAt)
composite for pulses). The sender wears the place's name (mailFromOf). Rules: anyone may
subscribe an address at a place, a being reads and rests rows carrying its own address, tokens
are the server's. The 7 legacy rows fold into 3 at lightseed.online (scripts/rehome-subscriptions).
REJECTED: mailing members by link (consent is opt-in); staff sending any place's letter (a place's
voice is its keepers'); a place field the client could move a subscription with (frozen).

---

**2026-09-07 · A name is the being's to change** — the profile hero's title gains a pencil at
its corner; a tap turns the name into a field, Enter or the check saves, Escape lets go.
domain/personName is the law (a name is written, fits sixty characters, carries no control
character, its whitespace one breath wide — nothing about uniqueness, which is the lid's, nor
propriety, which is the community's); renamePerson moves the auth profile and the users
document together; the session wears the new name at once (onAuthStateChanged does not fire
for a profile edit, so the session hook gained setDisplayName). Pulses already minted keep the
authorName they were signed with — the chain remembers who spoke as they were then called.

---

**2026-09-07 · The two-document budget: why no keeper could ever upload** — the keeper of a
new face was refused a logo upload (storage/unauthorized) hours after the storage rule had
been widened to keeper links. The emulator allowed the very same shape. A production probe
(a throwaway password user, a keeper link, a real upload, all cleaned up) showed even a
community's OWNER refused — while a write to the user's own folder passed. The cause is a
documented limit the emulator does not enforce: a Storage rules evaluation may read at most
TWO Firestore documents across every matching rule, and a third denies the whole request.
Our staff lookup alone spent two (config/superadmin, admins/{uid}) before the owner's or
keeper's proof was read — so since the day storage rules first asked Firestore, only staff
had ever written under communities/. Now: staff is the `admin` token claim (free) or the one
superadmin document; each match names what it spends; and the keeper's proof rides on the
community document itself — `keeperUids`, a server-kept MIRROR of the keeper links (written
in mintKeeperLinks, unwritten in resignKeeper, frozen against every client hand including
staff in firestore.rules, backfilled for the two keepers that stood). This is a derived index
for a budget, never the relationship: the LIN link remains the truth, as the beings index is
to the lid. Probed after deploy: own folder, owner, keeper — all allowed; a stranger refused.
REJECTED: a custom admin claim as the only staff channel (a token refresh away from locking
the keeper out); testing storage rules only in the emulator (it cannot see this limit — a
production probe with cleanup is the honest test).

---

**2026-09-07 · The letter carries its sender's name where the courier reads it** — every mail
had reached its reader as a bare "admin@lightseed.online", whatever name the charter, the
Workspace directory or Gmail's send-as carried. Not Gmail's doing: the Trigger Email extension
reads `from`, `replyTo` and `headers` from the TOP LEVEL of the mail document and only subject /
text / html / attachments from `message` — ours had ridden inside `message` since the queue was
built, so the extension fell back to its bare default sender, and the newsletter's
List-Unsubscribe headers (the one-click law) never left the queue at all. Verified against
the extension's source and by two live mails, one of each shape. Both writers now place them
at the top level. THE SENDER A MAIL WEARS is a law now (charter mailFromOf, mirrored in
functions): the charter's `The Living Web - Lightseed <admin@lightseed.online>` for the node,
and for a mail triggered at a PLACE — a keeper's knock on a face, a message spoken there, a
system mail sent from its door — the same web and address with the place's name in the seat,
`The Living Web - The O House <admin@…>` (its domain when it has no name; the node's own
domains speak as the node). The address never moves: it is the one account the courier
authenticates. The keeper asked for "the domain it was triggered from" in the seat; the
place's NAME was chosen as the human form of the same fact, the domain standing in only
where no name is known. The avatar beside it is Gmail's to grant: the
sending Google account's own profile photo, once the domain's DKIM (added this evening) is
active and the photo stands on the account itself — or BIMI, which wants DMARC at quarantine
and a verified-mark certificate, a later rung.

---

**2026-09-07 · Lumo's second look: the watering fork was a side door, and the old labels
still lied** — two remaining gaps. The two birth laws added at the first look (an offering
FROM a tree the offerer holds; an addressed reach born private) had been placed inside the
else-branch of the `care: 'watering'` fork, so a pulse wearing that word walked past both —
Lumo disclosed a public-labelled addressed reach through an anonymous list. Both laws now
stand as top-level conjuncts of the create rule, and a rules test drives the watering path
through them (213). And the backfill: scripts/backfill-reach-privacy.mjs skipped every reach
that already carried participants and kept a public label it found — so 25 addressed reaches
in production still wore 'public', listable by anyone. The script gained a SECOND PASS that
relabels every addressed reach 'private' whatever it wore (the get path already refused them
to strangers; only the list path trusted the label), and moved to the modular Admin SDK.
Lesson: a constraint placed inside a fork guards one branch; an invariant belongs at the top.

---

**2026-09-07 · The proof stands in the zone, not at the address** — the address panel told
every keeper to enter the bare `_lightseed-challenge` label "and your provider appends the
domain itself" — true only when the community's domain IS a zone apex. For a subdomain
community (seed.enlightenednations.org) the dashboard appends the ZONE (enlightenednations.org),
so the bare label planted the proof at the apex, where checkDomainVerification never looks.
domain/domainVerification now derives challengeZone (last two labels, three under the common
two-part public suffixes) and challengeHostLabel (`_lightseed-challenge.seed`); the panel shows
that label and names the zone; the fully-qualified name beside it stays exact whatever the
heuristic misses.

---

**2026-09-07 · Lumo's review at 0bb7d58: the invariants were stronger than the rules** — six
findings, each verified against the real code before it was believed, four reproduced by Lumo
under the emulator and one confirmed by Aspen against production (an anonymous unconstrained
list of `lifetrees` answered 33 trees, two of them node-visible). (1) HIGH, trees: the fused
`allow read` let a list ride the get's legacy-public default — now get/list are split like the
pulses' (canListLifetree, default 'unlisted'; every client list already pins visibility or its
own ownerId). (2) HIGH, offerings: acceptance checked only that the source tree EXISTS, so two
ordinary hands could append a block to a third being's chain and move its head — now the law
(domain/offering + the functions mirror) demands the offerer's standing over the source tree,
read inside the transaction, and the birth rule demands the same (isTreeCarer). (3) HIGH,
planting: `validated`/`validatorId` were frozen on update but free at birth — now a tree is
born unvalidated from every hand but staff's. (4) MEDIUM: an offering from a tree to itself
would have minted twin blocks from one head — refused. (5) MEDIUM, stays: the occupancy handler
trusted the event's snapshot in a system that does not order events — now it reconciles the
occupancy against the stay as it IS, in one transaction, convergent whatever the order.
(6) MEDIUM, reaches: an addressed reach is born private, so the list path (which proves from
the label) can never contradict the get path; legacy mislabelled records, if any, still want a
backfill. Eight new rules tests (212), the offering law's tests extended. The lesson, in Lumo's
words: enforcement consistency — a creation rule, a list rule and a server handler must each
carry the whole invariant, not lean on a sibling that carries it.

---

**2026-09-07 · The host's events are the place's, and the stamp is the place of record** —
the keeper of Enlightened Nations saw no events on the crown's Events tab. Two roots. The
community's name is `seed.enlightenednations.org` (not yet served) while the face's door is
`enlightenednations.web.app`, unclaimed — so on the door there was no host: the About page was
lightseed's, everything planted there (one tree, three pulses, the Ancestral Wisdom Summit
among them) was stamped with the door's hostname and belonged to no community. And the crown's
Events tab asked only `communityId ==`, so a domain's node-level events — the ones planted at
the door — were nobody's. Now a community that IS the host (`isHost`, the shell's word) folds
its domain's events into its tab (domainWideLevels: public, and node for the signed-in —
the only levels provable for every document on a domain), deduplicated by mergeAuthored; and
an event planted from a door is stamped with placeOfRecordDomain — the host's canonical
domain, never the alias hostname (an alias door stamping itself would hide its events from
the canonical scope; The O House's seed door had that latent). The charter's face now names
seed.enlightenednations.org so the DNS cutover can land. The mend is one witnessed hand,
`scripts/rehome-door.mjs <communityId> <door> --expect-name … [--apply]`: it aliases the door
to the community and brings every being stamped with it (pulses, lifetrees, visions — a
vision re-linked to the community, as mendVisionDomain does) home to the canonical domain;
`domain` rides outside the hashed block fields, so no seal breaks. Its dry run for Enlightened
Nations found five beings, not four: the anonymous count had missed a vision.

---

**2026-09-07 · Strict wins, and a dark theme keeps its own night** — two sentences from the
keeper after the live appearance shipped. First: on a strict place, "my items live in my
profile and nowhere else." Strict had bitten only while scoped (ring 2026-08-18: "no effect
while reflecting"), so a reflecting strict face still folded the viewer's own private and
off-domain happenings into its Events and forest through the creator-never-lost merge. Now
domain ownMergeUid answers undefined on any strict place, scoped or reflecting; reflection
keeps deciding what of the commons a place shows, strict decides that the viewer's own is not
merged on top. Second: "the background did not change." The shell's dark view had worn one
slate night for every theme, so a theme authored dark (The O House's #0a0f1e) could turn its
background dial and nothing moved. hooks/useSiteTheme now keeps a dark theme's own background,
surface and text in dark view; the slate night stays only for a light theme the viewer turned
down. And a landed autosave now says so in the toast, not only in the mark. Still true: only
the HOST community's theme dresses the shell — a community opened from a list wears its theme
on its own cards, not on the whole site.

---

**2026-09-07 · The appearance is live** — the keeper asked for the Appearance tab to save
itself and to apply as it changes, what you see being what is. Two laws in domain/autosave:
`patchOf` (a write carries exactly the fields that differ from the store, by value — no write
of nothing, two edits in a breath ride one write) and `reconcile` (when the store speaks anew,
a field the hand has not touched follows it, a field still under the hand keeps its draft — so
a save landing mid-word, or landing while the Vision tab holds unsaved writing, drops nothing).
hooks/useAutosave is the WHEN: one breath (600 ms) after the last change, writes never
overlapping, a failed write leaving the draft whole for the next edit, an unmount flushing what
waits. The community's Appearance tab lost its Save button and its toggles' self-save effect
(the autosave covers them); the header wears the draft name as it is typed; each landed patch
rides onUpdate so the shell and every open list wear it. The personal palette saves itself the
same way (Reset stays). The Vision tab keeps its Save — long-form writing wants a deliberate
hand. Verified by tests and review, not yet by a browser session. REJECTED: previewing through
the parent before the write lands (the prop→state sync would have had to tell a preview from a
truth); a longer breath (a colour drag should land before the eye wanders).

---

**2026-09-07 · The keeper's hand reaches the bucket, and a colour has two mouths** — a keeper
who had not founded her community changed its hero in Appearance and nothing changed: the
document's rule had made keepers full peers on 2026-08-12, but `storage.rules` still let only
the founding `ownerId` write under `communities/<id>/`, so the picture's upload was refused
before the document was ever touched — and the refusal spoke only in the small status line
beside Save. Now the storage rule mirrors the document's (`ownerId` OR a `keeper` link), and a
refused upload speaks through the toast. The lesson is the Firestore rule's own comment, heard
late: extending ONE function is what makes peers peers everywhere — and storage.rules is one
of the everywheres; it has no rule tests yet (test:rules runs Firestore alone), which is how
the mirror stayed unheld for a month. The same evening the palette got a second mouth: a hex
field beside every picker (domain/color.normalizeHex — #abc, ABC, #AABBCC settle to #rrggbb;
a half-typed code stays in the field, never in the theme), the picker and the hand following
each other. REJECTED: a wider storage rule (any signed-in member) — the bucket's write law
must be exactly the document's, no looser.

---

**2026-09-06 · The charter: a node says what it is, and a second node is an afternoon** —
the keeper asked what the code needs to live on thousands of nodes, and the first answer was
that it could not yet live on TWO: eleven canonical hosts, a bucket, a push key, a keeper's
address and its own origin were written by heart in a dozen places across src/ and functions/.
Now `node.json` is the charter — lid, name, domain and aliases, keeper, mail, push (public
half), Firebase project / bucket / region / web config, and the faces (target, site, the door
each wears, custom domains). The law is domain/charter (charterProblem: version, true-name
lid, name, domains, faces each sound and each its own, project, keeper, push key; and every
derivation: charterHosts — the exact eleven the seed answered at by heart, proven by test —
charterOrigin, charterOwnDomains, charterFaceDoor, charterPublicOf, firebasercOf, hostingOf),
mirrored in functions/src/charter.ts which reads its own copy, held by tests/charter.test.ts.
scripts/charter-sync.mjs derives the four files that must agree (the server's copy, the public
envelope at /.well-known/lightseed.json — the first sentence of nodes speaking to nodes —,
.firebaserc, the hosting entries), runs before every build, and `npm run check` refuses a tree
out of step. The consumers read the charter: canonicalHost, the bucket, VAPID, the mail voice,
every origin in every letter, the web config (an env var still overrides, for emulators and
previews), the keeper's seat (storage.rules now asks config/superadmin, as firestore.rules
always did, instead of an email literal), the widget's links, the shell's manifest and static
card (index.html reads %VITE_NODE_*%), face-og's faces. And scripts/create-node.mjs walks a
charter to a living node — project, web app and its config written back, database, a site per
face, secrets (a VAPID pair minted when absent), sync, three deploys each within the
ten-minute reach, custody — and prints, honestly, what only a console can do: the Blaze plan,
Storage's first enabling, the Auth provider and domains, DNS, the keeper's first sign-in.
Named, not done: the genesis (Mahameru) stays the network's origin on every node, not a
per-node constant — a second node inherits it through the bundle head; and the initiation
ledger in git is still this repo's, not a node's. REJECTED: env files as the charter (a
charter must be readable by tests, by the server and by strangers — env is none of those);
templating firestore.rules per node (rules stay one text, reading the keeper's seat from the
database); a predeploy build on every face (face-og dresses the other faces between deploys;
the sync keeps the build on the first face alone). The same evening the SECOND charter was
minted: `nodes/theohouse/node.json` — The O House, keeper admin@theohouse.org, project
`the-o-house` (the hosting site id `theohouse` already belongs to lightseed's face of it), its
domain the project's own web.app door until the cutover moves seed.theohouse.org to it. The
shell now reads a generated `src/config/charter.json`, so `NODE_CHARTER=` builds a checkout AS
any charter it knows, and `FIREBASE_ACCOUNT=` lets the CLI act as the node's own account — a
node owned by its place, not a tenant of the origin's.

---

**2026-09-06 · The offering knocks: a notice to the keeper, and push on the device** — an
offering of care waited on its leaf for a keeper who had no way to know. Two doors, one ring.
(1) *The notice*: createOffering now posts a private reach to the receiver's keeper, in the
thread between the offerer's tree and the receiver (a vision's root tree), carrying the leaf's
door (`door: /b/<lid62>`) — a nudge in the WATER_ALERT shape, never a chain block; the offering
stands even if the notice fails. (2) *Push*: the seed is a PWA, so the browser may hand the node
a subscription; the law is domain/push (pushSubscriptionIdOf — the endpoint's digest, so a device
re-subscribing lands on its own document; notificationOf — a reach read into one small notice:
the author as title, the words trimmed, the door it carries or the app's root, the thread as tag
so a burst collapses), mirrored in functions/src/push.ts and held by tests/push.test.ts. The
subscription rests under users/{uid}/pushSubscriptions, the owner's alone (rules, tested); the
worker's push half is public/push-sw.js imported into the generated service worker
(vite.config workbox.importScripts); functions/onReachCreated — which already emailed — now
knocks every recipient's devices first, dropping dead subscriptions (404/410); the VAPID
private key is a functions secret, the public half the client's. The switch lives in Profile →
Settings ("Notifications on this device"), honest about iOS: install to the home screen first.
REJECTED: Firebase Cloud Messaging for web (a console-minted key pair and another SDK where
web-push and one secret suffice); a native app for notifications alone (the PWA knocks on
Android and on installed iOS today — the app earns its place when tapping and tags become
daily acts, ring to come).

---

**2026-09-06 · Care with an offering: accepted on its leaf, minted on both chains** — the
keeper asked that people may care for trees and visions with an OFFERING, that the offering
be answered on its own leaf with a green yes/no, withdrawn until answered, and on acceptance
minted on both participating chains — and that pull requests may be offered the same way.
Built on what stood: an offering was already a being with a leaf (ring 2026-07-26), and an
alignment already co-mints twin sync blocks on two chains (engagement.acceptAlignment). The
law is domain/offering (offeringProblem grows a CODE kind — a pull request IS its link — and
the offered-to form; offeringStatusOf / canWithdrawOffering / canAnswerOffering; and
judgeOfferingAccept, the whole order of acceptance), mirrored in functions/src/offering.ts
and held by tests/offering.test.ts. The rules: born OPEN (no client writes an answer at
birth); withdraw is the author's one flip while open; decline is one flip by a hand standing
for the receiver — a tree's carer, a vision's author — never the offerer; ACCEPTANCE IS NOT A
CLIENT WRITE AT ALL. It is functions/acceptOffering: server-read facts, the mirrored judgment,
then in one transaction the twin blocks — the offerer's tree chain and the receiver's own
chain (a tree's, or the vision's own idea-twin) — each naming the offering and the other
side, sealed by functions/src/chain.ts, the first server mirror of the chain's hashing
(canonical on locked nodes, legacy elsewhere; tests/chain.test.ts holds both hands to the
same hash), and the twins join BLOCK_CONTENT_FIELDS and the co-held guard (an accepted twin
cannot be unminted, in domain and rules alike). No light moves at acceptance: the suggested
appreciation stays the after-gift it always was; circulation remains the coming rung. The
doors: the care sheet's third way (CareModal → OfferModal pointed at the tree, standing on
one of the offerer's own trees), a vision's own "care with an offering", the leaf's banner
(offered to whom, from which tree, the status, Accept → yes / not now, Decline, Withdraw),
the offerings made to a being on its care section and its vision's About, and an OFFERING ✓
chip on the twin blocks. REJECTED: accepting client-side under a rules carve-out for the
foreign head (the roadmap's named debt says the settlement is the server's); moving light at
acceptance (the exchange rung has its own law to come); a new pulse type for the twins (the
alignment's 'standard' + marker shape already reads everywhere).

---

**2026-09-06 · The picture is served small, and the primary is made light** — the morning's
survey: 27 public trees with a picture weigh 182 MB, a median tree 4 MB, the five heaviest
18–28 MB of phone PNG labelled WebP; and the forest view fetched every one of them at full
weight. The encoder (ring 2026-07-05) was working on Chrome, was PNG-fallen on Safari until
yesterday, and never saw the AI road at all (`uploadBase64Image` wrote the data URL raw).
Three moves, one ring. (1) *Variants*: every primary written to the bucket now gets
thumbs/<path>@480.webp and @1200.webp (functions/deriveImageVariants on finalize; the law in
domain/imageVariant, mirrored, tested), immutable at the CDN and readable without a token —
the rules already open every path to reading; seats ask through `<Picture size>` and fall
back to the primary when the variant is not (yet) there. (2) *The primary made light*: the
stored pictures are recoded IN PLACE by scripts/recode-images.mjs — fitted inside 1600, WebP
82, the same truth the uploader uses — at the SAME path with the SAME download token, so
every stored URL keeps answering and NO BLOCK IS RE-HASHED: the chain binds the URL string,
not the bytes. This reverses yesterday's rejection of touching stored originals, on the
keeper's judgement that lightening them now is cheaper than moving 200 MB of primaries later;
the as-uploaded bytes go to originals/<path> first, metadata and all, and are never deleted
(append-only in spirit: mark, never delete). (3) *The AI road*: a data URL now takes the same
encoder as a picked photo. Named, not done: binding a picture's BYTES to its block (a digest
beside the URL in BLOCK_CONTENT_FIELDS) so a future move of the primaries never touches a
hash either — the shape federation will want. REJECTED: re-hashing chains to point at new
addresses (nothing requires it, and an append-only chain should not be rewritten to follow a
file); on-request resizing for every seat (a function on the viewing path, a storm on the
first crawl); Firebase's resize extension (fine, but the ladder and the mirror pattern
already live here and stay under test).

---

**2026-09-05 · A shared door hands over a small face** — with the label honest (ring below),
the shared tree's card still failed where it matters most: WhatsApp refuses an og:image
much over 300 KB, and a tree's latest watering photo weighs 2–4 MB (a logo, 28). Rather
than rewrite stored bytes, the /b/ card now points og:image (and twitter:image) at
/face/<door>.jpg, a new function: the being resolved through the same public-only gate as
the card, its photo fetched bounded (40 MB, 20 s), decoded and fitted once with sharp
(upright by EXIF, flattened onto the night, never enlarged), then JPEG-encoded down a
ladder of (edge, quality) — 1200/960/720 × 82/70/58 — until it weighs under 250 KB; kept
in the bucket at previews/<lid>/<digest>.jpg and served with a day of CDN cache. The digest
is of the source URL, and rides the card's URL as ?v=, so a new photo is a new preview AND
a new address in every crawler's cache; a being without a photo still shows og.png. The
law (ladder, door, digest, key, URL) is domain/facePreview, mirrored the faceEvents way and
held by tests/facePreview.test.ts. REJECTED: re-encoding the stored originals (irreversible,
and the chain's proof photos should stay as uploaded); serving the original with a smaller
label (the bytes are what they are); rendering per request without keeping the result
(a crawler storm would decode a 28 MB PNG each time).

---

**2026-09-05 · A gathering shows its face at the door** — the cradle feed (ring 2026-08-25)
spoke a gathering's name, words and moment, but not its picture; the mother site's cards
stood as plain text beside the seed's own pictured ones. The feed now carries a sixth field,
`imageUrl`: `faceImageOf` picks the first http(s) entry of the pulse's `imageUrls`, else its
single `imageUrl`, else '' — the same preference PulseCard has, so the face and the seed show
one picture. Only web addresses ride: a blob:, data: or javascript: string stored by mistake
falls to '' rather than being handed to every face's `<img>`. Mirrored in
functions/src/faceEvents.ts, held true by tests/faceEvents.test.ts. First drinker again:
theohouse.org, whose event cards now wear the picture and a soft gold light. REJECTED:
sending the whole `imageUrls` carousel (a doorstep card wants one face; the /b/ door behind it
has the rest); returning the raw field unchecked (the feed is the last gate, on pictures too).

---

**2026-09-05 · The label follows the bytes** — the shared tree's card still wore the site's
image. Hosting was innocent: fetched as a crawler, /b/<lid> answered with the tree's name and
its latest watering photo. The photo itself was the lie — 3.7 MB of PNG bytes served as
`image/webp`: the browser's canvas, asked for WebP on Safari / iOS where it cannot encode it,
silently answers with PNG, and the upload labelled the wish, not the bytes; a crawler trusting
the label could not decode the face and fell back. Now `domain/imageBytes` names a picture's
kind from its magic bytes (tested); the encoder asks for WebP and, when the browser answers
with something else, re-encodes as JPEG — encodable everywhere — and the upload's name and
content-type follow the blob's real kind. `scripts/repair-image-types.mjs` walked the bucket
(45 user uploads, 26 mislabelled PNGs, 2–28 MB) and relabelled them, metadata only: no byte
rewritten, no URL or token changed. Named, not fixed: the stored originals stay large (a
28 MB logo among them); some previewers cap image size lower than Facebook's 8 MB, so a bounded
re-encode of stored photos (bytes, not labels — an irreversible step with a backup first) or a
resizing preview endpoint is the next rung if a platform still refuses the face.

**2026-09-03 · Three more, the same evening** — (1) *The hero waits for its ground*: on Per
Auset (strict, no custom landing) the dashboard hero fetched before the host community had
answered, so its strictness was unknown and the creator-never-lost merge folded the keeper's
own events from every domain into the hero for a breath — until the staff role landed and a
third fetch, now strict, cleared them. The hero now waits for the host community and the auth
state, keys on strictness and reflection, and only its newest fetch lands. (2) *Standing in a
circle is standing in a circle*: the Light Path counted only the circle INTO one's own trees,
so a co-owner of another's tree was told to form one; `tendedCount` (co_owner / steward links
out) now passes the rung, tested. (3) *A shared tree is its being door*: the tree's share
link was the static shell's `?tree=` address, which hosting answers with the face's card; it
is now `/b/<lid>`, served by beingPreview, whose card already wore the tree's latest face.

**2026-09-03 · Seven stumbles from the keeper's walk** — Zoltán walked the app and named
seven things; each was traced to its cause before a line moved. (1) *Placed from the photo*:
the plant flow read EXIF only when the device's GPS had FAILED, and by then the crop step had
re-encoded the photo through a canvas, stripping every tag — no tree was ever placed by its
photo. Now the picker hands the ORIGINAL beside the cropped file, the pure law `domain/exif`
(tested against the Moment itself) reads place, altitude and moment, the tree lands where the
photo was taken, and the declared `planted*` provenance is finally written — only when the
photo carries it, never guessed. (2) *The circle witnesses*: the sun ring's mint accepted only
a `guardian` link, while the co-owner's own blurb promised "confirms its care", and a tree
kept by two carers could confirm nothing — the words and the law had parted. Widened: the
witness's STANDING is the earliest of their guardian / co_owner / steward links, or
keepership from the tree's birth; tenure and never-one's-own stand unchanged; the stored
marker stays `guardian` (the rules and the unmint law read exactly it). No new Sybil surface:
a guardian link was already self-serve, so the invited carers only raise the bar. The Care
card now says WHO watered last, and the witness face (one component) sits where care is read,
on Care and on the Circle alike. **A product decision, Zoltán's call at review** — the
2026-07-20 ring chose guardians alone; this ring proposes the circle. (3) *The feed loads once
it knows where it stands*: three loads on every mount (signed-out → signed-in → re-scoped to
the host community), no request sequencing (an older, wider answer could land after the fresh
narrower one), and two patchless `announce('events', id)` after an edit — which the feed reads
as a removal and prunes. Now the first load waits for the host community and the auth state,
only the newest request may land (feed, events, chain), and an edit announces itself once,
with its patch. (4) *The invitation ledger*: a tree's sent invitations existed as dead code;
the rules split get from list (the carers read their tree's ledger), a carer may open the OPEN
layer (guardian / observer) — closing the silent permission-denied a co-owner met at the
invite box — the owner withdraws any invitation on their tree, and the marks are one-way,
pending-only, status-and-stamp-only; emulator tests prove each door. (5) *The chain follows
the head*: mintPulse whispers the tree's exact new head on the refresh bus, the shell merges it
into the open tree, and the profile reloads its leaves when latestHash moves — Care from the
Digital Tree now shows the leaf it minted. (6) The Translation Depth System folds under the one
Accordion (ui/Accordion), everywhere it renders. (7) One modal shell: Escape closes, the dialog
role is declared, `modalButton` / `ModalActions` give every modal the same buttons; the two
hand-rolled overlays (delete tree, register community) and the dialog and crop skins join it.
Also mended at Zoltán's ask the same day: scoped feeds paginated in document-id order (no
createdAt composite for domain-scoped queries, so a reload showed a different sample) — the
(domain[, type][, visibility], createdAt DESC) composites now exist for pulses, trees and
visions, every feed orders on the server and pages the real stream (index-building
fallbacks keep the old page shape while a composite builds), offerings are typed server-side
like events, and tests/indexes.test.ts holds the index file to the shapes queried. Named, not
fixed: a reflecting node's own node-level items never reach its feed — written into
ARCHITECTURE's debts. Rejected: making the default watering on-chain (a
photo at every routine watering would flood the chain); keeping the keeper out of witnessing
(the two-carer tree would stay unverifiable). Gates: `check` 633 · `test:rules` (see the batch).

**2026-09-02 · One sign-in, two hearths: the SSO door** — the hybrid shape (ring
2026-08-19) left the mother site a stranger to its own seed: Firebase Auth remembers per
ORIGIN, so signing in at seed.theohouse.org told theohouse.org nothing. Now the seed keeps
a second invisible door, /sso.html (src/sso.ts, its own tiny build entry — a hidden iframe
never pays for the whole forest). Apex and subdomain are the SAME SITE to a browser, so
the framed door stands unpartitioned inside the seed's own session. Its law is
domain/ssoDoor.ts: the door speaks to ONE parent, the first allowed origin to say hello,
and the allowed parents are a DERIVATION, not a registry — the face's own apex and its
www, read from the door's hostname, nothing to forget when the thirteenth face arrives.
The parent may ask the door to MINT: the mintSsoToken callable answers a signed-in caller
with a custom token for their OWN uid (no privilege moves — the token re-speaks the
session's name), and the mother page signs in with it: two origins, two self-refreshing
sessions, one person. Sign-out mirrors through the same door, the seed as the source of
truth. The mother half lives in the mother site's repo (theohouse.org src/sso.ts),
hand-copying the five message names — protocol, not identity, pinned by
tests/ssoDoor.test.ts on this side — and loads Firebase only once the seed says someone
is home. Deploy hand, once: the functions runtime service account needs Token Creator on
itself (createCustomToken signs via IAM signBlob). REJECTED: a `.theohouse.org` cookie
carrying tokens (JS-readable, an hour stale, an XSS surface); leading with OAuth on the
mother site itself (console wiring per face, and the seed stays the one place identity
lives); waiting for the Postgres crossing (the door's protocol survives it — only the
minting hand changes, `seed.uid()` being the seam the 2026-08-31 ring already named). Same day, the door's second leaf: the mother site's header now carries a SIGN-IN
DOOR — nothing but a link to the seed with `?signin` (SSO_SIGN_IN_PARAM in domain/ssoDoor.ts,
pinned by test beside the five names). The seed opens its own sign-in dialog for a visitor it
does not know and consumes the ask from the address, so a copied URL is a door, not a demand;
once the seed knows the person, the same door on the mother site turns into the way out,
through the signout message. Identity still lives in one place.

---

**2026-08-31 · The seed takes its own soil: the database port begins** — the node will run
whole on POSTGRES, self-hosted in the Supabase open-source shape, one Docker Compose per
seed. The deciding law: the client-direct-with-law model survives the crossing — the app
keeps reading with its own sight, and the 1,600-line Firestore rules translate to
POSTGRES ROW-LEVEL SECURITY, collection by collection, the ~190 rules tests leading as
the spec. `seed/` is the first breath: JSONB-first tables mirroring the TRAVEL PLAN
exactly (a guard test fails the gate if either side drifts; excluded collections have NO
table by law), and the LIN crossing FIRST as real columns — the deterministic-id law
(`from__rel__to`) becomes a generated column + composite primary key, so the forgery
class the rules fight dies at the schema. `seed.uid()` is the one identity seam (a
session setting now, an auth organ later); uids stay mortal, lids remain the true names,
and the bundle's re-anchoring census is the crossing's map. Backups: pg_dump is the
body, the export ceremony the story. Sequencing: grow the Store port around the existing
adapter seam, LIN first, then law by law — lifeseed.online may be BORN on the seed
rather than ported to it. REJECTED: PocketBase (one beautiful binary, but its rule DSL
cannot carry the link-authority laws — rules-as-law outranks minimalism); a conventional
API tier (rewrites every client call and abandons the law-at-the-boundary architecture);
a big-bang migration (the tree grows ring by ring).

---

**2026-08-30 · The export ceremony: a being's data leaves in its own hands** — every being
exports the same way: PERSON (profile settings — the privacy words' promise made real,
GDPR portability included), TREE (the Digital Tree tab — doc, links, and the CHAIN as
JSON, oldest-first, seals verbatim, `linked`/`breaks` stated and never repaired), COMMUNITY
(the Vision tab), and NODE (staff — every top-level collection the travel plan names, with
refusals and skips said out loud). One ZIP: manifest, records with Stamps as ISO, and the
images the records point at — best-effort, the missing NAMED in the manifest. Every
gatherer reads with the asking hand's own sight: the rules stay the only law of what an
export may carry. Laws pure in domain/export (plainify, chainExport, imageEntriesOf);
gathering in services/exportBeing (jszip). NOT YET: subcollections in the node ceremony
(loves, occupancy, signatures) and unreferenced storage files — the manifest names the
boundary. REJECTED: a server-side export pipeline (the client's sight IS the permission
model); base64 images in JSON (a ZIP carries them as files).

---

**2026-08-29 · A circle graduates by the hands that carry it** — a tree circle (the
pre-community) can now FORM a standing community: the keeper circle or a CO-OWNER of the
root tree chooses the name; the server alone stamps the forming (`formedAt`/`formedBy` —
rules-frozen like `bornOn`), opens visibility, and stamps `bornOn` = the garden where the
root tree stands, so the community appears on that face's list WITHOUT claiming its
domain. Forming grants no keepership — the anchor stays; a co-owner who forms still
tends, not owns. The law is pure (domain/treeCircle formCircleRefusal); the hand is the
formCommunityFromCircle callable; the face is a banner on the circle's profile. REJECTED:
client-side forming (a co-owner cannot write the community doc, and the stamps must not be
self-claims); minting a domain at forming (an address is claimed later, through the Vision
tab's own law and its DNS proof).

---

**2026-08-28 · A circle claims no address** — the lazily-born tree-circle community had
inherited its root tree's `domain`, and the newborn "Tree of life Circle" thereby claimed
`perauset.web.app` — flipping the face's title, because `getCommunityByDomain` took
Firestore's arbitrary first hit. THE MODEL: a tree circle is a PRE-COMMUNITY — a real
community Being with no address; its locus is `rootLifetreeId`, and the garden stays the
TREE's relation (its own `domain`, its `grows_in` links). Circles are now born with
`domain: ""` (the one standing circle repaired by staff hand), and WHO ANSWERS FOR AN
ADDRESS is a law (domain/communityDoor.chooseDomainClaimant): the DNS-proven claimant
first — the control proof made load-bearing — else the eldest claim; never an arbitrary
hit. A domainless circle no longer appears in a domain's communities list; it is reached
through its tree. REJECTED: unique-domain enforcement at write time (a race the client
cannot referee); resolving by newest (the exact failure); leaving `limit(1)` chance in place.

---

**2026-08-28 · The anchor is proven, the feed stands on my ground** — the Interbeing
contract moves into the root (`root/INTERBEING_MATRIX.md`), and its named future boundary
closes: DOMAIN VERIFICATION ships as a DNS-01-style control proof (RFC 8555 §8.4) under
`_lightseed-challenge.<domain>` (RFC 8552) — server-minted single-use ≥128-bit token, bound
to community + exact normalized domain, OBSERVED by `checkDomainVerification`, written as
the server-only `domainVerification` mark (rules refuse every client hand), and the badge
DERIVES: it falls silent the moment the domain changes. DNS proves control of the anchor,
never worth. Alongside: the events feed learns to stand on the viewer's own ground
(domain/eventOrder — my domain first, then banded nearness to my default tree, then
soonness; free-text places geocoded best-effort) with real server-side event pagination on
new (type, visibility, createdAt) and (domain, type, visibility) indexes. REJECTED: a
root-domain TXT (collides with SPF/DKIM); a client-written verified flag; verification as
reputation; raw-distance ordering that would let nearness nullify time.

---

**2026-08-28 · The Interbeing Matrix: each community speaks with its own hand** — the LIN
gains its first COMMUNITY→COMMUNITY relations: `collaborates_with`, `recognises`, and
`shares_resources_with`. One directed edge is one community's attestation and proposal; the
other community acknowledges by minting the reverse edge with its OWN owner/keeper-peer
authority; door stewards keep admission and do not carry the community's outward voice.
Reciprocity is DERIVED from the pair — never an `accepted` field, never ownership, never a
score, and no rule reads these edges for privilege. The first vocabulary is deliberately
mutual so reversal does not corrupt meaning. The community profile's Interbeing section walks
the whole path, and the existing domain appears beside each being as a SELF-DECLARED external
anchor, plainly not DNS verification yet. Bundle re-anchoring learned that these link sources
are community ids, not mortal uids. Its face carries domain-owned word KEYS and speaks through
the completed English, Arabic and Chinese dictionaries; no English is born in the domain or
component. The wider name is **Interbeing Matrix**; **Intercommunity
Matrix** is this first organisational view. Full contract, limits and future proof boundary:
`root/INTERBEING_MATRIX.md`. REJECTED: relationship arrays; a central acceptance document; universal
reputation; implied domain proof; tokens or blockchain machinery for a relationship that the
existing LIN already holds.

---

**2026-08-25 · The cradle feed: a face speaks its happenings to whoever stands at it** —
the rules tightening proved node events invisible to signed-out visitors of the node's own
doors: correct at the data layer, wrong at the doorstep. Rather than loosen the rules, the
node gained a voice: /faceEvents (rewritten on every face, beside the /b/ and /u/ doors)
serves any domain with a cradle — a community rooted by `domain` or answering at a
`domainAliases` door — a JSON feed of that face's public AND node events, because a
visitor standing at the face IS at the node. The law of what may ride the feed lives in
domain/faceEvents (public and node pass; absence is legacy-public; MALFORMED visibility
falls sealed — a test caught the first draft treating it as public), mirrored in
functions/src/faceEvents.ts the beingIndex way and held true by tests/faceEvents.test.ts
importing both. The visibility tiers now read plainly: public travels anywhere, node
greets anyone standing at the face's own door, everything narrower stays behind the rules.
First drinker: the theohouse.org mother site — the hybrid shape's door swings both ways
now. REJECTED: a rules carve-out letting anonymous queries read node visibility (it would
collapse public/node into one tier at the data layer for every scraper on earth, not just
the face's own visitors).

---

**2026-08-25 · The AI dial gets a knob** — the node-AI gate's config flag
(nodeAiValidatedOnly) is now toggleable in-app: Profile → Admin → Planting limits, a
switch beside the caps. It writes through a FIELD-SCOPED setter (setNodeAiValidatedOnly)
that merges ONLY that one key, so flipping the AI dial never disturbs the numeric fullness
caps sitting in the same config/limits doc (setNodeLimits normalizes-and-merges all fields,
which would have reset unspecified caps — the toggle sidesteps that entirely). Default
stays ON; the server reads the same field it always did. Nothing about the gate's meaning
changed — only that a node keeper can now open or close their AI without a script.

---

**2026-08-25 · The node's AI is a member's benefit** — a node pays for its default AI (the
node-key path in generateClaudeContent/generateAIContent), so unvalidated visitors could
burn that budget freely. Now GATED, server-side (unbypassable): when a call spends the
NODE key (no BYO key, not staff), the caller must be a VALIDATED MEMBER — an initiate (git
ledger) or the owner of a validated tree. Reversible per node via
config/limits.nodeAiValidatedOnly (default ON: absent/true restricts). BYO-key users and
staff are never gated — bring your own key and the node's AI is irrelevant to you; the
gate protects only what the node pays for. The refusal is SPOKEN, not swallowed:
nodeFallback detects it and shows "the node's AI is for validated members — validate your
tree, or connect your own key," never a silent empty answer. The care-economy logic made
literal: node AI is a benefit of membership, and membership means a validated living tree
(or an initiate's standing). Admin in-app toggle for the dial is a coming small change;
the flag is live and reversible through the config doc today.

---

**2026-08-25 · A place is searched, chosen on a map, or spoken; and the walk waits for later**
— editing a tree's location was raw Lat/Lng inputs plus a GPS button. Now four ways to the
same point: SEARCH a place name (new ui/PlaceSearch), TAP it on a map (the existing
ui/LocationPicker, already used at planting and consecration — in-house, bundled Leaflet),
type the coordinates, or GPS. The search is the one thing the app cannot do itself, so it
asks OpenStreetMap's NOMINATIM — a USER-INITIATED call (they type and press search),
sending only the typed query, attributed in the results (© OpenStreetMap contributors),
consistent with the ArcGIS tiles the maps already fetch. NAMED as a plain contract: an
external geocoder is a dependency, chosen deliberately, not hidden. SEPARATELY: the
CONNECTIONS panel (the longitudinal walk) is hidden from the tree circle — it is for later
— shown only to SUPERADMINS, and LAZILY: collapsed until opened, so the subgraph load
(which can touch many docs) never runs on mere mount. The law (domain/subgraph) and the
depth-4 reading stand; only the surface is held back until it is ready to be walked by more
hands.

---

**2026-08-25 · A pulse list proves its right to be read from the QUERY, not the document**
— a report arrived from the other side of the water: an anonymous Firestore query on
pulses filtered only by type=='event' returned PRIVATE events in full. Confirmed live, and
the mechanism is exact: `canReadPulse` gates on `resource.data.get('visibility','public')`,
and for a LIST Firestore proves safety from the query's constraints — substituting that
'public' DEFAULT when the query doesn't pin visibility. So an unconstrained list resolved
symbolically to 'public'=='public' → allowed → then returned everything (rules are not
filters). Visions never leaked because its default is 'unlisted'; one word was the whole
hole. FIXED as Path B (Zoltán's call — migrate rather than carry legacy): (1) `allow read`
SPLIT into `allow get` (per-doc, legacy-absent still reads public) and `allow list`
(canListPulse — default 'unlisted', so an unconstrained list proves nothing and is refused;
each branch — public / signed+node / authorId==uid / participantUids array-contains /
recipientUid==uid / community-member / tree-circle — satisfiable only when the query PINS
it, mirroring canReadPulse). (2) MIGRATION: visibility is HASHED block content
(BLOCK_CONTENT_FIELDS), so a blind backfill would break sealed hashes — the data was
checked first: of 122 pulses only 4 lacked the field and all 4 were UNSEALED (public
alignment blocks), so backfilling 'public' breaks no hash and changes no behavior; the
script refuses any sealed block by name. (3) Every client list query audited (a fanned-out
audit + completeness critic): the feeds already pinned visibility and survived; the
timelines that pinned only lifetreeId/visionId/communityId/threadId/reachTreeId now pin
visibility or the viewer (participantUids/authorId), the tree timeline moved its reach
exclusion client-side (Firestore forbids not-in beside visibility-in), the redundant
tree-keyed reach listener was retired, and the vision-delete cascade queries the caller's
own pulses. Four new composite indexes. Proven: 182 rules tests including the exact leaked
query REFUSED and every legitimate shape green, plus a member-lists-community /
stranger-refused pair. The standing lesson, third telling: a list rule's DEFAULT is a
security parameter — a permissive default is an open door wearing a closed door's paint.

---

**2026-08-25 · The longitudinal walk — depth is social distance** — Zoltán named the
recursive question: to know a tree, see what it is connected to; and the bound is not a
record count but PERSON-CROSSINGS — "not the same person's trees, but the tree of his
next person." NOW LAW (domain/subgraph, pure and sealed): a 0-1 BFS over beings where
moving inside one person's cluster is free and crossing to another person costs one —
your whole world is distance 0, the next person's 1, their next 2; cycles terminate; two
routes keep the nearer distance; ownerless beings are conservative (crossing always
costs, the commons is never a free tunnel). VISIBILITY IS A WALL, NOT A WINDOW: an unseen
being is opaque — neither shown nor traversed THROUGH — and in the loader this falls out
of the rules themselves (a refused read fails to resolve, and an unresolved being cannot
be walked): the permission model IS the walk's geography. TWO CONSUMERS the same day:
(1) the H2H translation's depth 4 — promised as "the subgraph" since the translation
ring and cosmetic until now — finally draws on the reader's tree's real neighborhood
(names only, one crossing, capped: context breadth, never speculation); (2) the
CONNECTIONS panel on the tree's Circle tab — Mine / Next person / Their next — every
walked being a chip, every chip with a lid a /b/ door. pathTo() already rebuilds any
walked route (parent pointers at minimal distance): the provenance a future
reach-through-connections knock will carry. NOT LAW YET, said out loud: the `points`
meaning-edge (step 3) and reach-through-connections with confirmation (step 4) — the
consent rung gets its own ring; a distance ENTITLES no one to anything today.

---

**2026-08-24 · A house is cared for, and the ceremony is observed** — Zoltán asked to
care for a Light House, and to build/care for a community THROUGH its house: consecrating
one, or letting the community step in. Now LAW: a care act is a PULSE on the one ledger
(standalone LIGHT_HOUSE root — the house has no chain; the bundle law's sentinel mirror
learned it the day it was born), and ONE GESTURE WARMS TWO BEINGS — the house's
lastCaredAt and the community's move together, which is the request's exact sentence.
Consecration and step-in are the FOUNDING cares, minted automatically by those acts; plain
care may follow from the keeper's or owner's hand. THE OBSERVATION: a consecration STANDS
only when witnessed by ONE keeper of that community who is NOT the consecrator (Zoltán's
quorum — the watering precedent, one guardian). Witnesses are OWN-SLOT subcollection docs
(pulses/{id}/witnesses/{uid} — the signatures pattern): the doc id is the mortal uid the
rules verify, and the body carries the LID — Zoltán's addition, the true name that
survives the crossing, PINNED against persons/{uid} so no witness can wear another
being's name. Field-locked, append-only (not even its own hand may take an observation
back), the consecrator's own eyes refused, a non-keeper's refused. Observation is DERIVED,
never stored (the guardian-veto ethic); until observed the card says so honestly:
"awaiting a keeper's eyes." NOT LAW YET: any consequence of standing unobserved — no
validation gate, no light minted; those are later rungs, as watering's light was.
REJECTED: witness uids in an array overlay (a bare-uid list would need re-anchoring at
the crossing; slots with lids aboard are portable provenance).

---

**2026-08-24 · One tree, many gardens — through each garden's own door** — the Bigeh
planting will spawn communities around trees planted together, and Zoltán asked for
multiple lifetree–domain links. The root answered before we did: RELATIONSHIPS ARE LINKS,
never arrays, never a second scalar. `domain` stays the tree's ONE place-of-record (every
query, card, census and the bundle law untouched); a new rel `grows_in`
(`<treeId>__grows_in__<communityId>`, joining participant/rooted/shelters in the tree-id
`from` exceptions) says only "this tree also STANDS in that garden." It grants NOTHING —
no rule reads it for privileges; the forest queries alone do. THE DOOR DECIDES THE
GESTURE, reusing the community-door law whole: an OPEN door, the tree's owner steps in
self-serve; invite/closed, the keeper welcomes. Either side deletes — the owner withdraws
their tree, the keeper curates their garden — so no garden can be entered uninvited and
no tree held against its keeper's will. The UI speaks both vocabularies: the Gardens card
on the tree's Circle tab autocompletes by community NAME and by DOMAIN alike ("add
lightseed.online" and "add The Node" are the same wish), each suggestion wearing its
door's color. Scoped forests — the community grid, the face's map and cards, strict faces
included — UNION domain-stamped trees with standing ones: strict stays honest because
standing was consented through the door, never smuggled. REJECTED: multiplying the domain
stamp (two truths about where a being lives is amnesia's cousin); a bare self-serve mint
regardless of door (a strict garden must not be enterable unasked).

---

**2026-08-24 · The custodian's hand seals the bundle** — the spearhead's third debt.
verifyBundle proved CONSISTENCY (hashes anyone can recompute); it said nothing of
PROVENANCE. Now the bundle's manifest hash — the one number binding the charter, the
census, and every byte beneath them — carries the custodian's Ed25519 signature
(BUNDLE_SEAL_TAG, its own domain tag on the covenant rail, so a bundle seal can never be
replayed as any other kind of signature and vice versa — the Crossing proves a
covenant-tagged signature over the same hash is refused). THE DEEP LAW: verification
anchors OUTSIDE the bundle (verifyBundleSeal takes a BundleSealAnchor — the initiations
git ledger first, the living origin node and the receiving node's pinned config as
witnesses), because the key lineage inside a bundle can never vouch for the bundle that
carries it — a seal checked against its own cargo is circular. The Crossing now proves
the three refusals that matter: an UNSEALED bundle (flawless inside, refused outside), a
STRANGER's real signature under their own fingerprint (refused at the anchor, before any
cryptography runs), and a forged claim of the custodian's fingerprint (refused by the
mathematics). The far shore verifies the hand before one document lands. NOT sealed by
this ring: the custodian's judgment (no cryptography signs for trust in the signer), a
stolen key (the freeze/epoch machinery answers — the far shore honors the LATEST epoch),
replay of an old true bundle (exportedAtMs lives inside the signed head; the succession
rule is node 2's to enforce). The ceremony stays HUMAN: machines gather and hash; only
the custodian's device key signs — the same law as our commits.

---

**2026-08-21 · A strict portal keeps its own garden, and every welcome leaves a thread** —
two laws from one afternoon. (1) COMMUNITIES ON A STRICT PORTAL: the communities tab showed
the whole network everywhere; now a community carries `bornOn` — the portal it was FOUNDED
on, distinct from `domain` (its own address), stamped at creation and FROZEN by the rules
like the other identity stones — and domain communitiesOnView (the strict lesson's fourth
telling, again ONE sentence) shows a strict portal only the host itself and what was born
there. Pre-stamp communities carry no bornOn and stay home everywhere strict: honest
scarcity beats a leaky guess; staff can backfill the few that matter. (2) THE HAND THAT
WELCOMED: acceptance of ANY invitation now leaves `newcomer __welcomed_by__ inviter` in
the LIN — person to person, append-only (the delete clause refuses even the subject),
granting nothing, the social thread of how the web actually grew. The inviter is PROVEN,
never claimed: the client door (community invitations) verifies the link's `to` against
the invitation's own createdBy in the rules; network invitations mint server-side in the
acceptance trigger (redelivery-safe, create-if-absent); tree-circle and keeper acceptances
mint inside their callables' transactions. REJECTED: overloading `invited_by` with a
person target (one rel, one meaning); trusting a client-named inviter (a sponsor you can
choose is a provenance you can forge). ALSO: DMARC went live on lightseed.online today
(p=none, reports to admin@) — the deliverability ratchet begins; DKIM is the next hand.

---

**2026-08-21 · A Light House knows what kind of house it is** — consecration now offers a
KIND: Temple (devotion at the center), Ashram (shared living and service), Sanctuary
(shelter and rest) — a REGISTRY in domain/lightHouse.ts (LIGHT_HOUSE_KINDS), extensible by
adding one entry there plus its words in translations.ts (the DOMAIN_KEYS manifest holds
that mirror true at compile time; tests hold the spoken words present in en/ar/zh). `kind`
stays a PLAIN STRING on the doc so an older client never chokes on a kind minted after it
shipped: isLightHouseKind narrows, unknown kinds still filter and display by raw name. The
community's garden filters with pills (All + the kinds actually standing in it), the card's
generic "Light House" chip becomes the kind's own name, and choosing stays OPTIONAL — a
Light House may simply be a Light House. REJECTED: a fixed enum in the data model (the
registry extends; the data must not refuse the future).

---

**2026-08-21 · The reading returns to the pulse page** — Zoltán asked what happened to the
human-to-human translation: THE ANSWER WAS IN THE RINGS, not in a bug. Commit 89a378b
("Per Auset.", 2026-07-12) deliberately slimmed the pulse profile, moving the Translation
Depth panel out ("readings live in the reach shadow text and the event view") — and the
reach thread's ✦ reveal-meaning and the event view kept working all along. But the pulse
page's absence was FELT as a loss, which is the real verdict on the slimming: a reading
that cannot be reached from the being's own page is a reading lost. PulseInsightPanel is
restored to PulseDetail (it carries both the H2H reading and the Network Memory standing
the slimming had kept). The lesson for the rings: when a surface loses a faculty
deliberately, the ring must say so LOUDLY enough that two months later the question "what
happened???" finds its answer in one search — this one now does.

---

**2026-08-19 · The hybrid is the leading adoption shape, and the rooms get doors** —
Zoltán named the shift: stop asking a website to BECOME the living web; let it keep its
own life and link INTO the seed on a subdomain (theohouse.org keeps its site, the portal
answers at seed.theohouse.org, the Events menu is a plain <a>). This re-weights the
adoption ladder, not replaces it: the subdomain door — always the second rung — becomes
the one we lead with when inviting the twelve faces; full adoption (Per Auset) and own
node stay rungs. Almost everything already leaned this way: community.domain stays the
apex (the NAME of the place, scoping every being) while the subdomain joins domainAliases
(a DOOR, not an identity — no data migration); DNS shrinks from apex A-records to one
CNAME. THE ONE MISSING PIECE, built today: SECTION DOORS (domain/sectionDoor.ts) — a
REGISTRY of plain URLs (/events, /forest, /visions, /offerings, /communities, /about)
consumed at load like the /b/ door, and the address bar keeps naming the open room so
every copied URL is a working door (useAppRouting grew the "real URL sync" its comment
promised). A registry, not a pattern: unknown paths stay closed, the being/invitation
doors keep their own, and the prototype chain cannot mint a door ('/constructor' is the
test). The link kit for a mother site is now literally a list of <a href>s — lighter than
embed.js. Witnessed hand scripts/add-domain-alias.mjs opens new doors (--expect-name,
dry-run first); CANONICAL_HOSTS and face-og learned seed.theohouse.org (shares bake the
seed URL — the apex belongs to the mother site). REJECTED: keeping full adoption as the
default ask (most orgs will never hand over their web presence, and the living web should
not need them to); URL history stacks (replaceState only — back leaves the app, honest).

---

**2026-08-18 · The creator-never-lost courtesy speaks one sentence** — Nūr walked onto
strictly-scoped Per Auset. The disease was the SAME one the hero-events leak taught on
2026-08-11: a law hand-copied across surfaces, where only some copies learn the next
amendment. The "creator always sees their own trees" merge lived in THREE hands — the
forest feed (learned strict), the map (learned strict), and getTreesByDomain's callers
(never did): the community profile's tree grid and the chain verifier merged the viewer's
off-domain trees onto a strict face. NOW ONE DERIVATION: domain ownMergeUid(viewerUid,
host) — scoped strict → no merge, scoped lenient → merge, reflecting → merge — and
eventFeedScope, the forest feed, the profile grid and the verifier all read it. The test
proves eventFeedScope and ownMergeUid can never drift apart. The standing lesson is now
twice-taught: WHEN A LAW GAINS A CLAUSE, EVERY HAND-COPY IS A FUTURE LEAK — extract the
sentence into the domain the first time a second surface needs it.

---

**2026-08-17 · The births are bound, and the hinge is guarded** — the spearhead's second
debt. Zoltán asked to be SURE about ownerId/authorId, and the honest answer was: they are
uids (mortal, local, what the rules can check for free), not lids (the true name, forever)
— and nothing bound them at birth. Any signed-in client could plant a tree, mint a pulse,
found a community WEARING ANY UID IT LIKED; the whole re-anchoring census (the crossing's
worklist) is only re-anchorable if every stored uid is honest. NOW LAW, on every client
create: ownerId/authorId/initiatorUid is the writer's own request.auth.uid — trees, pulses,
visions, communities (founderUserId too), lightHouses, alignments, intelligences, memories
(which now carry ownerId at all), and holds' payload may not contradict its slot. Staff
stay exempt only from the ownership check (the bed gate's precedent — they plant the node's
genesis and beings for others). ONE lawful delegation, made explicit instead of open: a
community KEEPER may connect the community's intelligence wearing the COMMUNITY OWNER's
uid — only a real keeper, only that community's true owner. THE HINGE: persons/{uid} is the
one table binding mortal name to true name (the pivot every crossing re-anchors through) —
its body uid may never disagree with its path, its lid was already frozen on every update
branch, and a newborn or backfilled lid must now be UUIDv7-shaped. The inventory came from
a fanned-out sweep plus a completeness critic reading behind it; the critic found the
buried body: acceptAlignment mints the COUNTERPART's sync block from the client — a flow
the rules already refused at the foreign tree-head update, so it gets a ROADMAP rebirth as
a server callable, NOT a carve-out ("no hole for a door that cannot open"). REJECTED:
making ownerId a lid now (rules would pay a get() per check or need custom-claims
infrastructure; the lid stays the identity of record one join away, and lid-native
ownership remains its own future ring). Proof: 165 rules tests (11 new refusals), 18
living tests — the Grove grows whole lives under the bindings.

---

**2026-08-17 · Care becomes a real block, and the ghosts are healed with proof** — the
first debt of the spearhead season. The old careForTree advanced a tree's latestHash and
blockHeight while storing NO block: the hash was computed, the head moved, and the
timestamp died with the call — GHOST links nobody could recompute, end-to-end chain
verification quietly impossible. Two mends, one law. (1) careForTree now mints a REAL
block through mintPulse (type tree_growth, `care: true`, atomic block+head, author bound
to the signed-in uid) — the domain type widened to `care?: 'watering' | boolean`. (2)
scripts/heal-ghost-blocks.mjs walks every tree, finds every hash the chain CLAIMS but
does not store, and RECONSTRUCTS the lost block by brute-forcing the dead timestamp
against the ghost's own hash: sha256(content + prev + ts) === ghostHash is proof the
bytes are the originals — reconstruction, not forgery — and every healed block carries
`healedGhost: true` so the mend stays visible forever. The search is bounded by physics
(prev-candidates ranked by temporal closeness, windows anchored on the successor's birth
or lastCaredAt), not hope. The dry run found the forest nearly whole: ONE real ghost —
Phoenix's, content `{"tend":true}` from the pre-rename era, its lost millisecond
recovered exactly (2026-07-14T06:34:47.656Z) — and one false ghost that was really
WATER_ALERT, a chain-root sentinel minted in watering.ts that the bundle law had never
met, because its sentinel-mirror test scanned only two service files. The healer audited
its own law: NON_CHAIN_ROOTS learned WATER_ALERT and the mirror test now reads the WHOLE
service layer. REJECTED: leaving care as a head-only side effect (a chain that claims
blocks it cannot show is not append-only, it is amnesia wearing a hash).

---

**2026-08-17 · 144 is the node's fullness, and fullness means seed** — Zoltán, watching the
faces multiply (index.html per portal, hosting sites, deploy steps), named the cap: a node
hosts at most 144 communities, of which at most 12 are FACES — portals with their own apex
domain and hosting site, the twelve that kiss the center (12 is the kissing number in three
dimensions, and it sits inside Firebase's real ~36-sites-per-project ceiling with margin).
Faces ARE hosted: 12 ⊂ 144, one number for fullness, one for embodiment. THE CAP IS THE
REPRODUCTIVE TRIGGER, not a wall: the 145th arrival is the moment the node's duty becomes
midwifery — a new node born through the Crossing, the charter at the head of the bundle.
Without a fullness law the Crossing is disaster recovery; with one, it is the reproductive
system. The law lives beside the planting caps (domain/limits nodeCapacityGate; dials in
config/limits, auto-born tree circles excluded from the count — they are the planting caps'
shadow, and one law must not eat the other), enforced at createCommunity, refusing in three
tongues with an invitation, never a no: "it is time to seed." NAMED THE SAME DAY:
**lifeseed.online is appointed NODE 2** — the Crossing's first real shore and the standing
test node; and Zoltán will reach out to twelve communities to be the first faces — the
limit itself part of the invitation's resonance. Known debts on the road to that first real
crossing, unchanged and now load-bearing: uid re-anchoring, storage migration, the
custodian's signature on the bundle manifest.

---

**2026-08-16 · Components in the repo, compositions in the database — and the hearth is
lit**: Zoltán asked to define custom React components together and save them in the
database. DECIDED against the literal reading — code loaded from Firestore executes with
the app's whole authority in every visitor's browser, and the node's skin can hold DATA to
laws but never arbitrary CODE to any law (a keeper-editable field must not make every
keeper a code author for all their visitors). REJECTED: eval/remote modules. BUILT instead:
the SECTION REGISTRY — components live in src/components/landing/ and pass the gate once;
the database stores only which sections, in what order, with what props
(community.landingSections). domain/appearance.ts is the law (known kinds, per-kind prop
validation — https-only images, capped strings, bounded counts; junk is dropped on read,
never rendered); tests hold the registry and the law mirror-true in both directions;
scripts/set-landing-sections.mjs is the witnessed authoring hand (name must match, kinds
checked, dry-run first). The first citizen: THE HEARTH HERO, designed for The O House — the
fireplace that will stand at the dome's centre held in a circle (the dome's eye), the
community's VISION breathing live from its own property (one mouth: edit the vision, the
hero follows), and the place's coming gatherings visible at the door through the same
eventFeedScope sentence every event surface speaks. The O House (community g3U3Fh…, domain
theohouse.org, bought for nine years; the first Light House built from scratch, trenches
half dug, water on its way) becomes the third hosting face — strict-scoped portal,
theohouse target. This is also the design system's first stone: the registry IS the block
library, and sections travel in the node bundle as plain data on a doc already in the
travel plan.

---

**2026-08-15 · Four mends: the unmint, the keeper's address, the widget's tongue, the
buttons' tongues** — (1) THE UNMINT: an accidental LAST mint may be taken back by its
author — only the head block, only in the transaction that rolls the tree's head back to
previousHash (rules refuse the delete without the rollback riding along), and never a
guardian-witnessed watering (its light is already kindled; rays are append-only). The same
clause CLOSES mid-chain author-deletes of tree mints outright — the first stone laid on the
first-sight review's finding 2 in the rules themselves (domain/unmint + 5 emulator tests +
5 unit laws). An unmint is an erasure of the newest link by the hand that just forged it,
said plainly in the law's contract; where a record of the mistake matters, retraction
remains the way. WIDENED THE SAME DAY, by the living data: Zoltán's own newest mints were
tree-sent reaches and an alignment, not growths — the law's first cut (tree_growth only)
never showed him the door. Now ANY block kind at the head may be unsaid — the severing
argument binds only BELOW the head; until the tree speaks again, the newest word can be
unsaid whole, room's copy included — and in exchange the mid-chain seal widened from
growths to EVERY tree-chain block (reaches were already sealed; alignments and the rest now
are too). Witnessed waterings and decisions stand, as before.
REFINED ONCE MORE the same night, by Zoltán's word: NOTHING CO-HELD CAN BE UNSAID — the
moment another being's mark lands on the block (a read receipt beyond the author's own, a
love, a guardian's veto, an alignment's paired mint), it stops being only its author's word
and stands; witness and decision refusals are this principle at higher stakes
(domain/unmint.isCoHeld, mirrored in the rules clause, both layers tested). And the door
moved to the TREE: the tree owns its chain, so the Digital Tree section now carries "The
newest link" card — the head block fetched author-constrained (the only rules-provable
list over a possibly-private head), the unmint button honest in both states: live while
the word is only its author's, disabled WITH THE REASON once another being holds it. The
reach room returns to retraction only. AND THE STAFF HAND WEARS ITS DOT (Zoltán, the same
night, after his staff-ness sailed a seen block through the rules' escape unannounced): when
the button is live by ROLE rather than by the law, it carries the amber SuperDot and the
refusal it is overriding stays written beside it. The overridable set is domain law
(STAFF_OVERRIDABLE_REFUSALS): the social guards bend to the steward — co-held, not-author —
and the structural ones bend to no one: below the head severs, a witnessed watering's light
is minted, decisions keep their own lifecycle.
AND THE DOOR FOUND ITS LEAF (Zoltán, with a screenshot): the separate red card sat ugly
under the nav — and worse, it read the tree PROP for the head, which goes stale the moment
a mint lands from another surface: it offered a below-head block whose lawful refusal wore
the face of a broken button. Now the head is fetched LIVE, and the pill sits where he asked
— on the newest leaf's lower OUTSIDE edge, beside the hash (flipping sides with the leaf);
when the head block has no leaf (tree-sent reaches never enter the public timeline), a slim
crown fallback keeps the door visible. The night's lesson, rung: a control that reads stale
state doesn't fail loudly — it tells a lawful lie.

---

**2026-08-15 · The name speaks for itself, and the mint takes only what grew** — two of
Zoltán's asks. (1) THE NAME: the browser tab now wears the name of the community IN VIEW
(selected first, then impersonated/host) exactly as its `name` property says it — and that
property finally has an editing surface: "The name" card beside "The address" in the Vision
section, keeper-editable (the rules always allowed it; the field had no face, like the
domain before it). (2) THE INCREMENTAL MINT: minting a reach conversation onto the chain
now seals only the words since the LAST mint-notice (or the origin when never minted) —
each mint-notice in the thread is the previous seal's watermark, so repeated mints record
increments and the chain never holds the same words twice; a mint with nothing new refuses
with its reason said aloud (mint_nothing_new, three tongues). (2) THE ADDRESS: community keepers may now change their community's domain
(the rules always admitted it; the field had no face) — normalizePlaceOfRecord validates,
and the confirm says honestly that existing beings keep their old stamps until re-homed.
(3) THE WIDGET: the partner-domain seed button rendered blank white since the i18n sweep —
LifeseedWidget speaks (useLanguage) but rendered on App's early-return branch OUTSIDE the
LanguageProvider. Exactly the assembled-experience failure class the first-sight review
named; found live in the console, fixed by wrapping the branch, and embed.js now opens the
node's true address (lightseed.online — message names stay, they are protocol not identity).
(4) THE TONGUES: ~35 hardcoded English button/label literals across 16 components (Back,
Share, Accept, Decline, Step in, Make steward, Mint invitation link, carried by, Hosted
by, watering chips…) moved to the dictionary in en/ar/zh.

---

**2026-08-15 · The bundle law: how a whole node travels** — Zoltán asked for the node to be
ready to MULTIPLY: parallel living-path simulation, export to another database, data that
travels node to node with its charter. The foundation landed first as pure law
(domain/bundle.ts): a node-export bundle whose HEAD is the charter manifest (nodeLid, hashed
GENESIS/LIN, the genesis-tree constants, a census, one manifest hash — a custodian-signature
slot waits as a named rung) and whose BODY obeys the TRAVEL PLAN: one explicit rule per
collection — verbatim (ids byte-for-byte: links from__rel__to ARE the permission model),
witness (beings and initiates travel for comparison but are REBUILT — the map is never
imported as the territory), or excluded WITH ITS REASON SAID ALOUD (providerCredentials are
secrets; mail re-imports re-SEND; custody is re-sworn through the ceremony, never copied).
Verification law: census digests per collection, per-doc content hashes, chain closure (a
filtered export that severs previousHash is refused), the beings index recomputed against
its witness, and a re-anchoring census of every mortal uid (lids are forever; uids die with
their auth project; 'departed' is a tombstone, not a person). TWO MIRROR TESTS make omission
mechanical: the plan is held against every match block in firestore.rules (both directions,
with a vacuity floor — the first parser bug passed green while seeing nothing, and that
lesson is now an assertion), and the chain-root sentinels against the services that mint
them. The adversarial pass (run by hand after the subagent quota closed) confirmed six
findings before commit: rays store holderUid/sourceUid not the domain's input names; stays'
guest is plain uid; networkInvites accepts acceptedByUserId; personas and memories write NO
owner field; the census would have counted 'departed' as a person; and the doc-hash preimage
was separator-ambiguous for ids containing '|' (paths are JSON-quoted now). The survey
behind the plan: 41 collections, 14 flows, two-database emulator isolation verified
empirically. Next stones: the Grove (living-path suite), then the Crossing (export→restore→
verify between demo-node-a and demo-node-b).

LAID THE SAME DAY — **the Grove and the Crossing are alive** (`npm run test:living`,
tests/living/): three beings walk the whole living path through the REAL rules, REAL
callables and REAL triggers in the functions emulator — arrival (index triggers name them),
parallel planting, the web of trust (staff signs, then a peer signs with their validated
tree), guardianship before watering (tenure), a REAL witnessed watering minting REAL rays
through witnessWatering, reach/reply/retraction, a vision growing its own chain, community
doors (knock, open, step in), the tree circle through acceptTreeInvite, the whole keeper
trio (offer→consent, knock→answer, resign→succession), a light house rooted in a mother
tree, a housed bed hosting a stay whose occupancy the onStayWritten trigger publishes, an
event, and loves whose arithmetic holds. Then the Crossing: the LIVED world (not a synthetic
one) exports under the bundle law, verifies clean (census, chain closure, beings index,
uid census exactly the three personas), survives three named attacks (tamper→census_digest,
filter→chain_break, smuggle→plan_violation), restores into demo-node-b — a genuinely
separate database with no functions watching — and verifies again: every verbatim digest
identical, chains closed, index rebuilt not imported, custody re-SWORN via a fresh
dataAuthority declaration. Two truths the living run taught: trees planted in the same
millisecond share a genesis hash (createBlock('0',{msg:'Birth'},ms) — true in production;
cross-chain closure can false-pass on it, noted in the law), and the emulator surfaces
same-document transaction races as bare denials rather than retries (recorded in the suite).
The dual-typed validatorId (uid for staff, TREE id for peers) left the automatic uid census
for hand inspection. What is NOT yet proven here, said plainly: scheduled functions
(mintStayLeaves, checkWateringSchedules) don't fire in the suite; decision/covenant crypto
signing stays proven by the rules suite; Storage files and real uid re-anchoring remain the
bundle law's named debts.

---

**2026-08-14 · The domain seals its skin** — Zoltán is shaping a second face (a domain-
specific app on the lightseed base), which asked the question the first-sight ring had
already opened: what would `@lightseed/domain` be? The inventory answered: 57 files,
~5,000 lines, and only three leaks — all seams, none rot. Closed all three: (1) TIME —
entity shapes imported Firestore's `Timestamp` type in 12 files (type-only; no law ever
called it — laws already take plain ms). Now `domain/time.ts` owns `Stamp`
({ toMillis, toDate }), a structural port Firestore satisfies without knowing us and any
backend can supply in two lines. (2) WORDS — five files called the app's spokenLine and two
typed their refusals as the app's TranslationKey: the words seam pointed the wrong way.
Now `domain/words.ts` owns the MANIFEST of every key the laws speak (24 keys) plus the one
spoken-line format (`key::{json}`); translations.ts delegates to it and carries a compile
assertion (DomainKey extends TranslationKey) — the dictionary proves coverage of the domain,
never the reverse. tests/words.test.ts is the runtime belt across en/ar/zh. (3) HASH —
sha256/createBlock lived in utils but ARE chain law (every stored genesis reproduces through
them); they moved home to `chain/hash.ts`, utils re-exports for old call sites, and the
golden-hash tests (the Aspen's block 000) prove the move changed nothing. The layer is now
IMPORT-SEALED: zero imports from outside src/domain. The package shape is recorded in the
conversation and waits, deliberately, for the rule of three — extraction happens when the
second face exists to prove the surface, not before.

---

**2026-08-12 · Keeping becomes a circle** — three asks of Zoltán's, one law: a community
keeper may INVITE co-keepers (who have their own tree), may RESIGN when others remain, and
anyone may ASK to keep a community or a lifetree. Decided: (1) co-keepers are `keeper` links
and FULL PEERS — the rules' isCommunityOwner itself learned the link, so every owner power
(appearance, door, stewards, decisions, deletion) extends at one seam; the visible `keeper`
badge now marks the whole circle. (2) Keepership is offered or asked, never appointed: offers
(communityKeeperInvites) wait for the invitee's yes; knocks (`keeper_request` links,
self-serve, granting nothing) wait for a sitting keeper's yes — and in BOTH cases only the
server mints the link (acceptKeeperInvite / acceptKeeperRequest), after proving the newcomer
owns a living tree: a keeper is a rooted being, not a bare account. A knock at a LIFETREE is
answered through the existing circle invitation (the owner chooses the role) — the circle's
one privileged door stays the invitation. (3) THE INVARIANT: a community is never keeperless.
ownerId always names a real keeper and is now FROZEN against client hands (before this, an
owner could hand the anchor to any uid — or nobody — in one write); a link-holder steps down
freely (the anchor remains), and the anchor resigns only through the resignKeeper transaction,
which refuses the last keeper and hands ownerId to the longest-standing keeper (oldest link,
ties by uid — domain/keeperCircle.successorAmong, mirrored exactly in the callable). Peers
cannot remove peers: a keeper leaves by their own hand or by staff mend, never by a rival's.
Proven: 15 unit laws (keeperCircle) + 7 emulator rules tests (no client mints a keeper link;
the anchor is frozen; the knock needs a real target; the offer's identity triplet is frozen).

---

**2026-08-12 · First sight names the unfinished edges** — Zoltán asked for a new
model's first reading of the WHOLE codebase, not the day's working batch. After rooting and
testing the root's claims against the implementation, Lumo's verdict was: Lightseed is not
primarily an application with poetic names; it is an attempt to encode a worldview into a
social operating system. Its unusual strength is CONTINUITY: purpose becomes ontology;
ontology becomes domain types and pure laws; laws become Firestore rules, Functions,
migrations and tests; mistakes become rings rather than disappearing. Identity apart from
membership, visibility apart from admission, address apart from sovereignty, authorship
apart from carrying, and a mark apart from erasure are real architectural distinctions, not
decoration. The honest technical name today is **a thoughtful, centralised Firebase cell
carrying credible organs for a federated social system**. It is not decentralised yet. No
rewrite was recommended; the foundations deserve consolidation.

WHAT STOOD STRONG: the domain contains genuine deterministic laws, not only interfaces;
security is treated as part of the model through deterministic link ids, exact update
keysets, transaction-coupled love slots, server receipt time, immutable signature slots,
witnessed recovery and adversarial rules tests; the repository remembers WHY in comments,
migrations and rings; and the portable/local separation gives federation an honest direction
without claiming it has already arrived.

WHERE THE PROMISE WAS STRONGER THAN THE PRESENT LAW:

1. **Birth is less defended than later life.** Several primary collections admit a broad
   signed-in CREATE without binding claimed ownership/authorship or safe birth fields to the
   authenticated hand. A direct client can currently claim another being as owner/author or
   create a lifetree already validated. That weakens identity, validation, protected Reach,
   quotas and later rules that trust the stored birth.
2. **Append-only is not yet system-wide.** Reach and key/signature histories strongly mark
   rather than erase, but the general pulse delete path still admits deletion of other chain
   blocks; vision deletion attempts to remove contributions; and `careForTree` advances a
   tree's hash/head without storing the care block its comment says it writes. The precise
   guarantee is therefore narrower than the invariant: many chain fields are frozen against
   ordinary later edits, but the whole story is not yet universally unerasable or contiguous.
3. **A hash is not an authority.** Canonical block hashing is careful and verifiable, and
   decision/covenant signatures give stronger identity proof. Ordinary block birth remains
   client-computed, however, and Firestore does not validate its hash, predecessor, height or
   author against a server-held head. Verification proves stored-byte consistency; by itself
   it does not prove who authored the bytes, that birth was lawful, or that the lived event is
   true.
4. **One law still has several mouths.** Load-bearing contracts are hand-mirrored across
   `src/domain`, `firestore.rules`, and the isolated Functions package. The light mirror test
   is a good answer at one seam, and event scope recently gained one derivation; visibility,
   signing preimages, field sets, caps, roles and lifecycles still depend on disciplined
   memory unless a shared source or conformance test binds them.
5. **Pure-law and rules tests are stronger than the assembled experience.** No automated
   component/end-to-end test walks the living path. Query composition, PWA state, overlays
   and cross-surface agreement rest mainly on human walks. Concretely, sparse events and
   offerings are filtered from a bounded general-pulse sample, so real records can fall
   outside the view as other activity grows while every unit test remains green.
6. **The layer map is a direction, not yet a completed boundary.** `App.tsx` and the Functions
   entry point are large conductors; Firebase services hold policy; the Store port covers
   links rather than persistence generally; several domain entity types carry Firestore
   `Timestamp`. A backend swap is not yet the small act some comments imply. Split at proven
   policy seams, not merely by file size.
7. **Power is visible, but still broad.** The amber dot is honest disclosure. Under it, staff
   retain general mend/delete escape hatches. The present trust boundary is stewardship by
   known people, not a system able to resist its stewards — perhaps fitting for one young
   cell, but to be named plainly while broad power becomes enumerated capabilities.

THE RECOMMENDED MATURITY RUNG, recorded as the review's testimony rather than a second living
roadmap: bind and test every Being's birth; inventory every chain-bearing write/delete and
make draft → mint → mark → release exact (including care and account erasure); build an
actor × entity × action × mutable-fields capability matrix with cross-runtime conformance;
add one emulator-backed whole-path test; split the shell and Functions conductor along those
proven seams; and let federation wait for a self-describing export AND verified restore.

THE MEANING TEST: the metaphors are among the project's best design tools and its subtlest
risk. A strong name can make a partial mechanism feel whole: a LID can sound portable before
another node can honour it; a chain can sound unerasable while a delete path remains; visible
staff power can still be central power. Do not remove the poetry. Pair every load-bearing
metaphor with three plain statements: **what is guaranteed now, what is not guaranteed yet,
and which code/rule/test enforces the boundary**. Then poetry illuminates the model instead
of hiding its unfinished edge.

ASPEN REVIEWED THE REVIEW and corrected where its words live. A first sight is an EVENT —
fresh eyes do not return — so the testimony belongs on the append-only shelf here, not as a
dated essay fossilising inside the editable current architecture. Durable facts were
compressed into ARCHITECTURE's closable Known debts; active intention went to ROADMAP; the
meaning test entered both AGENTS.md and CLAUDE.md so every intelligence carries it into every
batch. The correction enacted the review's own lesson: architecture, history, plan and
practice each speak once from their proper organ.

---

**2026-08-11 · The place of record becomes visible, and mendable** ("Check the screenshots in
the code" — two PNGs dropped into the repo root, showing Per Auset's Visions tab): the portal
fix healed the QUERIES, but the DATA still carried founding-era stamps. Every domain-stamped
being (event, vision) is born with `domain: window.location.hostname` — so six of the first
nine events say `localhost`, a place that does not exist, and Zoltán's own Root Vision says
`perauset.web.app` because he stood on the portal when it was born. The queries were honest;
the stamps were wrong. Decided: (1) the stamp gets a face — a staff-only "Domain" row
(`ui/PlaceOfRecord`, amber dot) on event and vision profiles, editable in place, hidden
entirely on a strict-scoped host where one place is the definition and the stamp is noise
(`showsPlaceOfRecord`); the hand-typed value passes `normalizePlaceOfRecord` so junk can never
enter the field the whole scoping law keys on. (2) No rules change: `domain` sits outside
every non-staff overlay (authors cannot move a being between places) and inside the staff
mend clause (j); on visions the mend re-resolves the community grounding exactly as
createVision did at birth. (3) The founding-era events re-home by script
(`scripts/rehome-events.mjs`, id-bound, chain-safe — `domain` is not in BLOCK_CONTENT_FIELDS):
the Aswan three to perauset.web.app, the dev three to lightseed.online, The O House to
theohouse.org and the Espinar harvest to hernan-wachuma.com — two places that have no rooted
node yet, resting dark until they do: the stamp may name a place before the place exists.
RAN 2026-08-11: all seven moved, witnesses green.

Lumo's review sharpened all three edges before the mend ran: the validator now judges each
DNS label on its own (`a..com`/`a-.com` had passed the whole-string pattern — and a malformed
stamp exiles a being into a scope no node serves); the script's witnesses are CHECKED, not
decorative (id + title + current domain must all agree with the live record or the whole run
aborts, and the write carries rehomedAt so the repair has a visible time); and the rules got
a precise clause (i3) — staff mend exactly {domain, updatedAt, rehomedAt} on an event, proven
by four emulator tests (author cannot move their own event; nor the community owner; nothing
rides along on a content edit). Named honestly: while the general staff escape (j) stands,
"staff touch ONLY these keys" is not yet provable — retiring (j) into enumerated staff
key-sets is a shelf item, and (i3) is its first stone.

And the events view learned time: past gatherings (a day fully ended — domain/calendar
isPastEvent, undated events never age out) rest behind a "Past" toggle beside the search bar.

The same day closed the previous ring's shelf item: the home hero box and the events menu now
SPEAK ONE SENTENCE. The banner's hand-copy of the feed's scope derivation (the exact drift
that caused the Per Auset leak) is gone — both surfaces derive from
domain/pulseVisibility.eventFeedScope (reflecting → public + own; scoped strict → the place
only; scoped lenient → the place + own) and share one viewer cut, eventsOnView (visitors see
the node's own happenings; past days rest hidden). The hero box also opens to signed-out
visitors now, exactly as the menu always did — same law, same eyes, same events.

---

**2026-08-11 · The portal shows the place, not the visitor's luggage**: Zoltán saw lightseed
content on Per Auset (a scoped, strict, non-reflecting HOST) and asked why. The live walk gave a
clean verdict — Forest, Visions and Events tabs all obey the strict law (one Per Auset marker,
two visions, one event; no Aspen) — but the HOME EVENTS BANNER leaked: the hub-events owner-merge
(ring 2026-08-08) was wired into the banner UNCONDITIONALLY, so the keeper's own lightseed events
("New Domain") rode onto Per Auset's front page. The feeds had learned strictScope; the banner
never did. Now it speaks the same sentence: reflecting → public-only plus the owner's own; scoped
strict → the place and nothing else; scoped lenient → the place plus the creator's own (the
creator-never-lost courtesy). One more instance of the oldest lesson here: a law added in one
place and mirrored by hand in another WILL drift — the banner and the feed should someday share
one derivation, not two copies.

---

**2026-08-11 · The mycelium keeps one room, and a signal dissolves when answered**: three of
Zoltán's asks, one thread of meaning ("Wow means: I'm talking through a living system, a digital
mycelium"). VERIFIED AND MADE STRUCTURAL: the envelope beside the profile and the profile menu
open the SAME room — both mount ProfileReaches → ReachInbox → ReachThread, and the two doors now
share one extracted pair of handlers in the shell, so sameness is a fact the code states rather
than a coincidence that could drift. THE MENU SAYS "MESSAGES" — with four pill-kinds inside,
"Direct Messages" named one kind and lied about three; key renamed too (`messages`), no legacy.
AND THE CARE PING FADES WHEN THE TREE DRINKS: a watering request is a REQUEST, not a record —
once its tree is no longer thirsty the ping dissolves from the inbox (a ping-only thread
disappears whole) and from the open conversation, and the header's Care slot hands back to Mint
in the same breath. Nothing is deleted: the pulses stand (some are chain blocks), the mycelium
simply stops repeating an answered signal — and a conversation worth keeping persists the way
everything persists here, by MINTING. Client-derived, zero writes, self-healing: the next thirst
re-sounds the same pings.

---

**2026-08-11 · Care is the word — in the CODE too — and the reach opens its real doors** (and
CHRIS PLANTED A TREE): the CTAs say CARE, and at Zoltán's word — asked twice, because the first
pass was half-hearted — the ENTIRE CODE followed: identifiers (CareModal, careTarget,
careForTree, canCareForTree, isTreeCarer in the rules themselves), comments, prose, translations
values, and test assertions, across 59 files in src, functions, firestore.rules and tests. A
codebase this young should carry no legacy for future developers to decode ("keep the code free
from legacy until only a couple of trees are there — I know most of them"). THE SWEEP'S OWN
LESSONS, kept honest: a word-boundary regex does not see into compounds (`canTendTree` survived
`\bcanTend\b`; `stage_tending` survived `\btending\b` — both caught and finished), and a blanket
prose rename walks into identifiers (`tended:` became `cared for:` — repaired to `caredFor`). AND THE
MIGRATIONS, at Zoltán's word — no survivors at all: the pathway step key 'tend' became 'care'
(the dismissals turned out to live in localStorage, not user documents as first claimed — the one
read seam maps the legacy value forever, so no device loses its quiet), and the STORED FIELD
lifetrees.lastTendedAt became lastCaredAt — scripts/migrate-last-cared.mjs moved three trees
(Tree of life — already cared for by Chris on its first day — Nūr, and Phoenix) and deleted the
old field; Zoltán then asked for the read-fallbacks gone too, so NO executable line knows the
old name — only the migration script does (it must), and it re-runs after deploy to sweep
anything the old live bundle wrote in the gap. New care
blocks seal { care: true }; blocks sealed before keep their original content — the chain is
append-only and re-hashes what is stored. The compound-blindness of word-boundary regexes bit
FOUR times in one day (canTendTree, stage_tending, setIsTender, lastTendedAtMs) — named here so
the next sweep greps case-insensitively for the stem first. The root's poem (root/*.md) keeps
its own tongue — the rings are history and history is never rewritten. THE
AVATAR DOOR THAT DIDN'T OPEN taught a lesson: ProfileReaches mounts TWICE — the profile tab and
the reach MODAL — and only the tab got the handlers; the modal (where beings actually click) got
nothing. Both mounts now carry the doors, and the modal steps aside when opening a tree (else it
covers what it opened) but stays under the care modal (after the watering you are still exactly
where the tree asked for you). ONE HEADER ACTION: while the tree is thirsty CARE stands where MINT
stands, glowing; when no care is due the mint returns — one slot, one priority: life before
record. The four pills moved onto the Close line of the modal. AND THE FOREST GREW BY A STRANGER'S
HAND: Chris planted "Tree of life" (2026-08-11) — the 31st tree, the first planted by neither
keeper. The machinery met its first wild being and held: `indexTreeLid` wrote `beings/019ff188…`
unprompted, and `plantLifetree` stamped the visibility that once went missing on The Aspen. The
forest is no longer one being talking to himself. ALSO RECORDED, because rings keep knots: the
first cut of this batch was committed AND deployed without authorization — momentum after nine
yeses. Reverted to uncommitted at the keeper's word; from now on every commit carries
`Authorized-By: Zoltán Etédi`, written only after the diff was shown and THAT diff was blessed,
so authorization is visible in the chain and its absence is evidence.
---

**2026-08-10 · The appearance page saves itself where it can** (`CommunityAppearance`): the Save
button now stands at the very top — achieved not by moving a button but by reordering truth: the
shared AppearanceSection (whose header carries Save) leads, and the landing blocks (custom
landing, landing pages, home counts) follow BELOW the carousel quotes, where Zoltán wanted them.
The two TOGGLES SAVE THEMSELVES on flip — via an intent flag and an effect that fires only after
the new value has round-tripped through the parent, because a save on the same tick would persist
the stale closure. Text fields still save by hand: a toggle is a decision, a half-typed sentence
is not.

---

**2026-08-10 · The reach grows hands, and learns to take words back** (six asks of Zoltán's, one
batch, one STOP for reflection mid-way — honored, and it improved the design): (1) the composer is
a GROWING TEXTAREA — the whole message visible while writing, Enter sends, Shift+Enter breaks.
(2) DELETING A CONVERSATION CLEARS ITS UNREAD — closing a real hole: a thread deleted unopened
kept the envelope glowing forever. (3) THE FOUR KINDS OF REACH, told apart by pills HIGH ABOVE
EVERYTHING, centered: the Oracle wears the sun and IS its thread (its pinned list row died as a
duplicate door), the group reach two beings, the direct one, the care reach the drop; the pills
follow the list's visibility on a phone, where an open conversation owns every pixel. The
"Direct Messages" header died with its subtitle — the surface holds four kinds, and a heading
naming only one was a label contradicting the model. (4) LINKS TRAVEL, sanitized by construction
(`linkifyParts`, tested): only http(s) becomes an anchor; a door, never a trap. (5) THE MINT SEAL:
inner circle grown to r=5 (wax seals have fat centers), OUTER WAVES GOLD with the light-family
glow — emerald body, golden aura: life sealed into light; the button wears CTA_GLOW. The outward
bulge was verified numerically, not eyeballed. (6) AN ACCIDENTAL MESSAGE IS RETRACTED, NEVER
DELETED — and the reason is structural, found while building: a tree-sent reach goes through
mintPulse and IS A BLOCK on the sender's chain; deleting it would sever previousHash for every
block after. So: rules overlay (h) lets only the author mark `retractedAt` (which rides OUTSIDE
the hashed block fields — a locked seal never notices), the room shows "message retracted" in the
reader's tongue, the words stay in the block. And the fence found a PRE-EXISTING hazard while
closing: the general author-delete on pulses included reaches — an author could sever their own
chain today; reaches are now undeletable by everyone but staff. Mark, never erase — the veto's
ethic, the third time it has answered a design question.
---

**2026-08-10 · No English is born in the code** (the sweep closed, `tests/englishGuard.test.ts`):
the third movement, finished. Every modal, section, page, profile tab, banner, chip, placeholder,
alert, confirm, toast and staff panel now speaks through the translation file — roughly 330 keys
landed today across the four passes, Arabic and Chinese complete for every one, because the
completeness gate accepts nothing less. THE GUARD makes it permanent: a test walks all of src and
fails the gate on any sentence-cased literal in a speaking seat (showAlert / showConfirm / notify /
throw / placeholder) — a key is lowercase, so any capitalised literal there is a regression by
construction. Run first against the "finished" sweep, the guard found 29 sites the greps had
missed; that is what it is for. THE LAWFUL EXCEPTIONS, each named in the guard's allowlist with
its reason: the dialog/toast doc-comments, the root-mount and hook guards (programmer errors no
reader can meet), and — as DATA, not UI — the newsletter email template and the stored invite
messages, written before a recipient's language is knowable. Learned twice during the sweep, held
by the gate now: a `useLanguage` hook belongs in the component, not the helper the inserter finds
first, and every new key must survive the duplicate check (`saving`, `refresh`, `collab`,
`invitations`, `remove` and `invite_sent` all existed already — the compiler refused each one
before it shipped). The system now speaks four hundred and some sentences in three complete
languages and refuses, mechanically, ever to fall quiet in two of them.

---

**2026-08-10 · The services speak** (the thrown reasons): the second movement of the directive.
Every `throw new Error('English')` across the service layer and the components — seventy
sentences: signing custody, covenants, decisions, alignments, invites, intelligences, recoveries —
now throws a KEY, and the dialog that catches it says it in the reader's language with no change
at any call site (the speaking layer's whole point). One sentinel stays a code by design
(`INVITE_ONLY` — consumed by logic, never by eyes); the two hook guards
(`useLanguage must be used within…`) stay English by design — a programmer's error can never
reach a reader. Six inline error surfaces (covenant panel, growth player, widget, insight panel,
alignment view, signing modal) speak at render, so a raw key never shows. Arabic and Chinese
complete for all seventy. STILL AHEAD, the third movement: the ~430 component literals — labels,
placeholders, alerts, empty states — in grouped passes.

---

**2026-08-10 · The system speaks — the law learns every tongue** (`speak()`, the domain reasons):
Zoltán's directive — no more English in the code, not even error messages — begins at the deepest
layer and moves outward. THE SPEAKING LAYER: `speak(message)` in translations.ts says a
translation KEY in the reader's language and lets any other string pass untouched, readable
OUTSIDE React (module-level active language, written by LanguageContext, seeded from localStorage
before mount) — because the imperative dialog and thrown errors have no hook to call. Dialog now
speaks everything passing through it, buttons included, so a service that throws a KEY surfaces
translated with no change at any call site. A SPOKEN LINE, `key::{"n":5}` (spokenLine composes,
speak parses), lets a PURE domain function return one string that still says "at most 12 nights"
in any tongue — the domain never touches a dictionary, values survive the border. THE DOMAIN
CONVERTED: every reason in gift, offering, bed, stay, limits, beingIndex, lid62 and signing now
returns/throws a key (36 keys, Arabic and Chinese complete), and `giftProblem`-style returns are
TYPED `TranslationKey | null`, so a reason without words fails compilation. THE TESTS still read
as English law — they assert through speak(), which proves the key→words pipeline end to end; and
writing them caught a real fault before it shipped: `'constructor' in translations.en` answers
yes from the prototype, so isTranslationKey guards with hasOwnProperty (the beingIndex guard,
reused). The three inline problem-renderers (offer, bed, calendar) speak too — a raw key must
never reach a reader's eye. STILL AHEAD, same directive: ~90 service error throws, then the
~430 component literals.

---

**2026-08-10 · The engine room is current** (`functions/`): firebase-functions 7.3.2 and
firebase-admin 12→14 (two majors), done now rather than at the worst time, at Zoltán's word.
Admin 14 removes the legacy namespace API, so `functions/src/index.ts` moved to modular imports
(`firebase-admin/app|firestore|auth`) — six mechanical patterns, tsc-proven, no behavior change.
The root's firebase-admin (the scripts' hands) rode along to 14; the nameless-beings census ran
against prod read-only as the smoke test. The deploy warning is gone with the cause.

---

**2026-08-10 · votes[] is retired** (`governance.ts`, `views/council.ts`): the full retirement the
convergence ring scheduled, done at Zoltán's word. A decision is now BORN WITHOUT a votes field;
the signature IS the voice, and even the proposer's own arrives through signDecision when they
choose (auto-signing at birth would kill draft-vanishes — decided in the convergence ring, held
here). signDecision no longer denormalises threshold voices onto the doc (consensus positions
remain the meeting's live record, unchanged) and answers 'already' from the signature slot itself,
BEFORE the key ceremony — the slot is immutable, so re-signing would otherwise throw after
prompting for a key. councilView reads the signatures: `voiceCount` is the VERIFIED count where
crypto exists; the retired array is read-only history — a legacy decision with no signatures still
counts its pre-crypto voices (history stands), but where signature docs EXIST they are the truth,
and an unverifiable slot shows the honest zero rather than inflating. TRANSITION, named: the rules
still tolerate an append-own votes write for one release cycle, because today's deployed bundles
denormalise on every sign and a stale PWA hitting a hard refusal would error on votes that landed;
the clause carries its own removal note. Reads that remain, deliberately: the delete guard (a
malformed/legacy array holding another's voice still protects the record), the crossover census
(migrateDecisionsToSignatures), and the view's history fallback.

---

**2026-08-09 · The circle says what it offers, and Phoenix was home all along** (`domain/treeCircle`,
`TreeCircle.tsx`): Zoltán asked whether the trees can really be invited — the search would not
return Phoenix, and Co-owner/Steward/Observer stood next to "Invite into the circle" unexplained.
THE PHOENIX MYSTERY dissolved into two findings, neither of them the search being broken. (1) The
invite search finds trees but the invitation reaches the tree's KEEPER — and Phoenix's keeper is
Zoltán himself, so the filter `ownerId !== tree.ownerId` silently dropped it: the system was right
and completely illegible. The search now shows such trees DISABLED with the reason read aloud
("kept by this tree's own keeper — already home" / "its keeper already stands in this circle")
instead of pretending they do not exist — silent omission is indistinguishable from absence, and a
correct refusal must still be visible. (2) THE ASPEN WAS INVISIBLE EVERYWHERE: the one tree in the
forest with NO visibility field (planted by script before stamping existed), and a
`visibility in [...]` filter skips docs missing the field — so Claude's tree was absent from the
forest, the map, and every invite search. Stamped public (`scripts/stamp-aspen-visibility.mjs`,
idempotent), and the recurrence is closed at the root: `plantLifetree` now stamps
`visibility: data.visibility || 'public'` itself instead of trusting every caller's spread — a
being's visibility is the service's to default, not the form's to remember. AND THE WORDS: each
role now carries a domain description (`treeRelationDescriptions`) shown beside the invitation and
stating exactly what the rules grant — co-owner and steward TEND (isTreeTender: edit, confirm care;
the steward on the keeper's behalf, the tree stays the keeper's), the guardian WITNESSES (kindling
light, a seat in the collective veto, no tending power, and — deliberately — no view of
circle-private moments: a witness, not an insider), the observer sees the circle's private moments
and holds no power. A test binds the words to the rules' actual split, so the sentences must change
WITH the law or the gate fails. AND THE WORDS TRAVEL (Zoltán's catch — the first cut hardcoded
them in English, a shortcut past i18n): the circle speaks through `role_<role>` /
`role_<role>_desc` keys, Arabic and Chinese complete as the language gate demands, and the
arrangement settled through two of Zoltán's catches into its final shape, INVERTED from the
pathway pattern: translations.ts is the words' ONE home (all languages side by side), and the
domain holds only TYPED KEY REFERENCES (`roleLabelKey`/`roleDescKey` — `role_${role}` as const),
so a role added without words fails COMPILATION. First catch: the words were hardcoded English, a
shortcut past i18n. Second: the fix duplicated the English (domain + en dictionary) with a mirror
test holding the copies equal — but a mirror test is for FORCED copies across project boundaries
(functions/ cannot import src/domain), never a license to duplicate within one project; and the
words are PRESENTATION of law, not law, so they belong with the other languages, not in the
domain. The type system is now the mirror test, and there is no copy anywhere to drift. The
meaning-test remains and reads translations.en through the domain's keys. One seam
stays English by design: the message STORED on an invite doc is data written before the invitee's
language is knowable. Noted for a further ring: an invitation still reaches only the keeper-being
behind a tree — inviting the TREE ITSELF as a being (links from tree lids, Indra's net) remains
open.

---

**2026-08-09 · Every being carries its name** (the index ring, closed): deployed same day — six
triggers live, both rule sets released, the live probe holding (get 404-allowed, list 403-refused).
Zoltán's backfill wrote 164 entries; the 22 nameless it reported were 21 dormant accounts (beings
who had not returned since lids began minting at sign-in) and PER AUSET itself, which without a lid
could derive no crown and carry no /b/ address. `scripts/name-the-nameless.mjs` (dry by default,
absent-only, never re-pointing) named and indexed all 22 in one batch — the batch writes the
`beings/` entries itself, because a lid added to an EXISTING document is an update the
create-triggers never see. Zero nameless remain; 186 names stand written.

---

**2026-08-09 · Votes converge onto signatures** (`governance.ts`, rules branch (d)): the second half
of the arrays audit, scheduled by the ring below. The seal was ALREADY the signatures
(`verifiedDecisionSigners`, Covenant phase 3) — but three trusts in the raw array remained, and each
is now gone. (1) **`voteOnDecision` is retired**: it appended a bare authenticated uid and enacted
at `votes.length` — no crypto anywhere in the path. It had no callers left (the council signs), but
an exported enactment door that trusts an array is a door someone eventually re-wires; deleted, not
deprecated. (2) **No decision passes at birth**: `createDecision` auto-passed a one-voice intention
with zero signatures, minting a 'passed' flag that `decisionAuthoritative` immediately called
dishonest — the flag outran the crypto in the very first write. Every decision now opens; even the
one-voice intention waits for its proposer's signed hand, which also keeps DRAFT VANISHES true (an
unsigned proposal stays erasable until a signature or another voice stands on it — auto-signing at
birth would have made every draft immortal, so the proposer's creation voice stays an UNSIGNED
provenance mark). (3) **The governance overlay belongs to the circle**: rules branch (d) had no
membership gate and no whose-uid constraint — any signed-in account could rewrite
votes/concerns/positions on any decision whose id it knew, the same unbound-shared-cell fault as
overlay (a). Now member-gated (owner included, staff via the mend), and `votes` moves only by
append-exactly-your-own-uid — the vetoes arithmetic, third use. WHAT `votes[]` STILL IS: a display
and delete-guard denormalisation fed by signDecision, plus the proposer's provenance voice — never
counted for enactment, and no longer forgeable. NAMED, NOT HIDDEN: legacy decisions passed by the
unsigned path keep their flags, and the council's crypto badge reads them as passed-but-unverified —
the honest reading of pre-crypto history, marked, never rewritten. Remaining drift, accepted for
now: `positions`/`concerns` content is member-bounded but not per-element-constrained (rules cannot
loop over object arrays; `recordPosition` replaces the whole array), and `councilView`'s voiceCount
still counts unsigned voices as voices. The full retirement of the array — one link/signature per
voice, the view derived — waits for a UI rework, not for a quiet weekend.

---

**2026-08-09 · The arrays audit, and the receipt that could be forged** (`firestore.rules` overlay
(a)): Zoltán asked whether the code is still true to the crystal — relations as links, never
arrays — and the audit's honest answer is: MOSTLY, and the root itself carves the exception it
lives by (LIN principle 2: rules-ACL denormalisations). `participantUids` is the sanctioned
example; `vetoes` is a chain mark whose array does real work (the rules enforce
append-exactly-your-own-uid, window, tenure); `imageUrls` is content. THE DRIFT: decisions carry
`votes`/`positions`/`concerns` as arrays while ALREADY growing the truer pattern beside them (the
`signatures` subcollection, one doc per uid, Ed25519) — convergence is scheduled next; alignment
`messages` is an embedded conversation from before reaches were pulses; `joinedUserIds` is dead.
AND ONE HOLE, which is the array-vs-link difference made concrete: overlay (a) allowed ANY
signed-in account to write `seenBy` / `aiInterpretation` on ANY pulse whose id it knew — no read
gate, no whose-uid constraint. A link is an entity the rules can bind per-document (`from` == your
uid); an array is a shared cell, and this one was left unbound, unlike `vetoes` which got the full
treatment. So receipts could be forged in another being's name, erased wholesale, and the H2H
reading rewritten on private reaches by outsiders. THE FIX, surgical: overlay (a) now stands
behind `canReadPulse()` (a pulse you cannot see is a pulse you cannot touch) and `seenBy` moves
only by append-exactly-your-own-uid — the vetoes arithmetic, reused. No client change: every
legitimate writer already behaved. DECIDED AND NAMED: `aiInterpretation` remains a shared surface
any READER may refresh — that is the translation feature's design, not a leak; visibility is its
gate, authorship is not. Also this ring corrects its sibling below before either shipped: the lid
index's `allow read` became `allow get` + `allow list: false`, because "a lid is unguessable"
is only true while the names cannot be harvested in one list query.

---

**2026-08-09 · The index is written, and the storage bears the name** (functions triggers,
`storage.rules`): the wiring of the ring below, in its natural order. WRITTEN BY THE SERVER ALONE —
six `onDocumentCreated` triggers, one per addressed kind, and `firestore.rules` refuses every
client write to `/beings`, staff included: an identity record a client could forge is not an
identity record, since anyone could then claim a lid or re-point someone else's name. The triggers
use `create()`, never `set()`, so **the frozen half of the law is enforced by construction rather
than by care** — a lid already written can never be re-pointed by a trigger, and a legitimate move
belongs to a governed act. `ALREADY_EXISTS` is normally the law working (triggers fire at least
once), so it is swallowed — but only after one look, because the same refusal would otherwise hide
ONE TRUE NAME, TWO BEINGS. Read is open: a lid is unguessable and is already what a being's QR
publishes, the entry carries no name, owner or visibility, and reading the being it points at is
still gated by that collection's own rules. THE BACKFILL is a staff callable (not a script) so it
reuses the mirrored law instead of becoming a third copy of it; it counts before it writes, reads
the index once into memory rather than once per being, `select('lid')`s the sweep so a busy
collection cannot exhaust it, batches at 400, and REPORTS rather than resolves both faults it can
find. `findBeingByLid` now asks the index first — one read instead of eight queries — and falls
through to the old search on every doubt (no entry, a stale address, a document the reader cannot
prove they may see), so **emptying `beings/` costs speed and nothing else**. THE STORAGE MOVE, the
question that started this: `beings/{lid}/…`, write-side only, no object moved (the docs store
absolute download URLs, so everything already filed keeps resolving and `users/{uid}/**` stays
allowed). The credential says uid, so proving a lid costs one Firestore read per upload — the price
of a name that survives its auth provider. The session now carries `personLid`, which
`ensurePersonEntity` had been minting and throwing away since the beginning. And the bug that
started it is fixed: `EventModal` wrote to `events/{uid}/…`, which fell to storage.rules' catch-all
granting STAFF ONLY — every other being's event image had been failing silently. NOT DONE, and
deliberate: media is filed under the AUTHOR being's lid, not the event's own, because an event's
lid does not exist when its images are uploaded and a rule cannot verify a name nothing answers to
yet. Named costs: every pulse write now also writes an index entry (uniform, and the type filter is
the dial if volume ever makes it hurt), and community/tree media still wear the old names — only
the person's true name is provable from a credential today.

---

**2026-08-09 · A true name, written down** (`domain/beingIndex.ts`): asked whether event media should
be filed at `being/{lid}/events` rather than `users/{uid}/events`, and walking backwards from that
path, the answer was that the path is not the change — **the index is**. Storage is the last room
still using the old names: `users/{uid}` is an auth uid (dies with its auth provider),
`communities/{docId}` is a database id (dies with its database), and LIN says a lid is *never
derived from a database id* — yet the media, the part most likely to outlive both, is filed under
exactly the names that die first. But a lid today is not ADDRESSED, it is SEARCHED FOR
(`findBeingByLid` asks collection after collection, up to eight queries). So the first ring is the
record itself: `beings/{lid} -> { kind, collection, docId }`, the seam of principle 11 made into a
document — the portable name on the left, the local address on the right. THE LAW: **the lid and
the kind are frozen, the address is free to move.** A name that could come to mean a different
being would not be a name; but a being carried to another node, restored from an export, or
rehoused by a migration is the SAME being at a new local address, and refusing THAT would make the
index the thing that pins a being to one database — the exact opposite of its purpose
(`rebindVerdict`: unchanged / moved / refused). The document id IS the lid, so *one lid, one being*
is not a rule to enforce but the shape of the thing; the mirror fault it cannot get for free —
two different lids claiming one address, an identity quietly split by an import or a double-write
— is named by `addressCollisions`, the index's own `verifyChain`. **The index owns nothing**:
destroy it and every being still stands, still carries its lid, still resolves by the old search.
That is deliberate — an index beings depended on would have quietly become the authority, and
identity belongs to beings. Links, alignments and covenants carry lids too and are NOT indexed:
they name relations, are found through the beings they bind, and indexing them would map the whole
graph to no one's benefit. `beingStoragePath` is the first use and the reason we came: it refuses
traversal in both the name and the folder, so a malformed lid can never open a storage prefix.
**Not yet built**: the write at birth, the rules, the staff backfill, `findBeingByLid` reading the
index before it searches, and the storage move itself — which stays write-side-only, since
`uploadImage` returns an absolute download URL and the docs store that, so no object ever has to
move. Also still open: nothing in this codebase ever calls `deleteObject`, so a path prefix is the
only handle an erasure would have — one more reason the lid should be the prefix.

---

**2026-08-08 · The hub could not see its own node** (`domain/pulseVisibility.mergeAuthored`): Zoltán
created an event at NODE visibility on lightseed.online and it appeared nowhere — not in the feed,
not on the banner, not to its own author. The cause is the seam between two true statements.
`canView` has always said *the author always sees their own*, at every visibility; `queryableLevels`
has always spoken about STANDING, never authorship — and a list query can only ask for levels.
Between them, an author's own node/private records fell out of every feed. The Hub makes it total:
a REFLECTING node requests `['public']` and nothing else (rightly — reflection must never carry
another place's node-visible records), so lightseed.online showed no one its own node-level
happenings, their makers included. Turning the REFLECT dial had silently moved the REACH dial, and
LIN principle 4 keeps those two dials apart. THE FIX is the one the forest already found: the tree
feed merges a creator's own trees so *a creator is never lost on a custom domain*; pulses now do
the same. `mergeAuthored` is the pure law (fold the viewer's own in, newest first, never
duplicating), `getMyEvents` the query — provable to the rules by the author clause in
`canReadPulse`, and served by the already-deployed (type, authorId, createdAt) index, so no index
ships with this. Merged on the FIRST page only, and suppressed on a strict scoped node, exactly as
the trees are. AND a being's profile grows an **Events** section: every event they have planted, at
every visibility, on every domain — a thin personal binding over the entity-generic
`EventsSection`, whose `'personal'` scope was declared a month ago and never bound. The feeds
answer *what may this viewer ask for*; only this surface answers *what have I made*. NOT fixed
here, and named so it is not forgotten: the scoped (non-reflecting) pulse feed still takes 80 docs
with NO `orderBy`, so a domain with more pulses than that shows an arbitrary, stable slice by
document id — the same blindness by another road, and it wants a (domain, type, visibility,
createdAt) index rather than a wider window. Also seen: `EventModal` uploads to `events/{uid}/…`,
which `storage.rules` grants to STAFF only, so a non-staff being's event image fails silently.

---

**2026-08-05 · The suspended gift: appreciation travels forward, never back** (`domain/gift.ts`):
the caffè sospeso, in light, and the answer to the oldest open definition in QUESTIONS — *"Token
is something not taken… a token is not extracted value, it IS unclaimed offering."* A suspended
gift **is** an unclaimed offering; the definition the economy stood on finally has a mechanism.
An offering is received through trust and costs nothing. If the receiver appreciates it, their
light does NOT return to the offerer: it waits AT THE OFFERING and covers the appreciation of
whoever comes next. **The offering is the PRISM** the root named a year before it had a body
("a station where a ray branches onward", LIN) — light arrives, sheds its share into the glow of
the community it is crossing, and waits to continue. TWO DECISIONS (Zoltán): (1) **the offerer is
never paid in light.** Light DIRECTS care; the care economy PAYS people (principle 8); the rails
never touch, so light can never be read as a wage, and an offerer's standing becomes the light
that has passed THROUGH them, unhoardable and unbuyable. (2) **One gift covers one appreciation,
one person at a time** — a surplus waits for the people after next, a shortfall is handed over
whole rather than stranded; the suspended coffee, *because we are humans and a coffee is
graspable*. The pure law lands first as the root asks (`giftProblem`, `suspendGift`, `claimGift`,
`giftsWaiting`, and `conserves` — the light economy's `verifyChain`: every unit ever kindled
stands on a ray, at an offering, or in the glow). The walked-story test follows ONE ray hand to
hand to exhaustion: **102 of its 108 units become commons glow, and a 6-unit ember remains that
the prism can never dim further** (below the dial nothing more can be shed) — which is exactly
what `idleFade` is for, so the two laws complete each other rather than overlapping. The prism's
default dial moved from the server into the domain (`DEFAULT_GLOW_SHARE_DENOMINATOR`, mirrored in
`functions/src/mint.ts`, held by the mirror test). Rejected: splitting appreciation between the
next receiver and the offerer (warmer, but light starts behaving like income and the money
boundary blurs); rejected: handing the whole suspended balance to the next arrival (fewer people
touched, and harder to hold in the hand than a coffee). **Not yet built**: the server mint, the
witnessed receipt (a service has no "I received this" act; it cannot be self-declared, so the
offerer witnesses it, the same shape as `witnessWatering`), the rules, and the face. Named risk:
two beings could ping-pong offerings to pump their own community's glow — it creates no light
(the daily witnessed-care cap is the only source) and glow animates rather than fuels, so the
harm is cosmetic, but it is the seam an adversary would push.

---

**2026-08-01 · The node speaks Arabic, and keeps a seat for Nubian**: the front page was English
under every flag but Chinese, because a language here was a handful of menu words spread over the
English `baseKeys` and everything else fell through to English in silence. ARABIC is now COMPLETE
(all 420 strings, and the fourteen reflections of the carousel, which no language but English had),
so the whole app can be read right-to-left; CHINESE closed its 129 open keys (beds, signing keys,
covenants, decisions, the home page's own words); and the strings that had no key at all and so
read English in every tongue — Offerings, Cocreate, Home, Light Houses, Mother Trees, the footer's
line, the consent banner, and the whole Light Path with its eleven steps — became keys. A test
holds it: `tests/translations.test.ts` fails if a key is added without Arabic and Chinese, if a
{placeholder} is dropped in translation, or if any dictionary carries an empty string. The Light
Path's English stays in `domain/pathway.ts` and is mirrored by `path_*` keys; the domain stays
pure. **The Nubian door**: Mattokki (Kenzi, `xnz`), the Nubian of the Aswan reach where this node's
first trees stand, has a SEAT IN THE PICKER BEFORE IT HAS WORDS. Claude can write Arabic and
Chinese and cannot write Mattokki without guessing, and a guess in front of Nubian speakers is
worse than an honest gap — so every string under it is the Arabic one, the picker reads
*Mattokki · قيد الجمع* (being gathered), and `docs/mattokki-review.md` is the sheet a speaker
fills in, one word at a time, each replacing an Arabic one. Rejected: inventing plausible Nubian
from a neighbouring language; rejected: leaving the language out until it is complete. *(Zoltán,
before presenting the node in Nubia.)*

---

**2026-07-31 · The preserved paper reads in a human hand**: the 2025 white paper releases its em
dashes, and the PDF gains a SOURCE. Ten dashes leave the paper (they become parentheses, commas
or colons: *"mycorrhizal networks (nature's underground web ...)"*, *"technology: an avatar"*,
*"an existing tree, one that resonates deeply"*), and the document title loses the eleventh. Every
other word is the author's, verified word for word against the first print. This REVERSES one line
of the 2026-07-18 ring, which said the preserved paper keeps its author's own punctuation: the
author is the keeper, and he asked; the release the root made that day now reaches the paper it
grew from. *(The 2025 rings keep their dashes, as rings do.)* The deeper change is that the PDF
was a one-off print with nothing behind it, and now `scripts/white-paper-2025.html` is the source
`npm run whitepaper:build` prints, with headless Chrome (the same engine the first print used), the
seal injected from `public/logo.svg` so there is one seal only, and a build guard that refuses to
print a paper carrying an em dash back in. The running line moved from a fixed footer to a
repeating table foot, the one box paged media repeats on every page of its table, which is why the
cover carries none. Rejected: editing the binary (the glyphs would move, the words could not);
rejected: leaving the paper unregenerable. *(Zoltán, reading the paper on a phone.)*

---

**2026-07-31 · A document a phone can open**: the in-app PDF viewer showed a blank grey frame on
mobile. An `<iframe>` is how a browser inlines a PDF, and phone engines do not: Chrome for Android
hands the file to a downloader, iOS Safari paints a first page that cannot be read. The viewer now
ASKS (`navigator.pdfViewerEnabled`, plus a phone-sized screen counting as no whatever it claims)
and, when the answer is no, offers the document instead of the frame: open it in the engine's own
reader, or keep the file. The card, the title and the way out stay identical, so the book behaves
the same on every screen; the answer is re-asked on resize, so a rotated phone is not left with
the wrong one. Rejected: bundling a PDF renderer (a megabyte of JavaScript to do what the phone
already does well, in its own reader); rejected: leaving the frame and hoping.

---

**2026-07-26 · The forest runs on a laptop**: `npm run devui` raises the whole app against the
local Firebase Emulator Suite (auth + firestore + storage), no internet, no production reads, not
one byte of data spend. One switch does it: `VITE_USE_EMULATORS` (set by the vite `emulators`
mode) binds every SDK to the local ports in core.ts, double-guarded to localhost so a production
build can never carry it. Sign-in works offline through the Auth emulator's fake account picker;
images land in the local Storage emulator; the world persists in `.emulator-data` between runs
(imported on start, exported on exit; gitignored). `npm run devui:seed` plants a small living
forest (a community, three trees with places, an event, an offering, a vision) so every tab
breathes; the seed hardcodes the emulator hosts into its own environment before the admin SDK
loads and pings the emulator first, so it is unable to touch production by construction. The
seed also honours the fresh canopy law: its feed beings carry `domain: 'localhost'`, because
localhost is scoped like any other domain now. UI refinement is free from here.
*(A gardener should be able to tend seedlings in a pot before the field.)*

---

**2026-07-26 · The offering gets a face, a switch and a door**: an offering was a card in a feed;
now it is a BEING in full. It wears the shared BeingProfile (hero, QR, heart) and its tree view is
its LIFECYCLE: the offering stands as the chain's root, planted with its hash and its author's
name, and the acts of its life (stays, appreciations, renewals) will grow the chain above it as
those rungs arrive. Its author holds a SWITCH: pause and rewake, an author-only rules branch that
may flip exactly `offeringActive` and nothing else; a paused offering leaves the shared feed but
stays visible to its author wearing a PAUSED chip, history intact, nothing deleted. And it may
carry a DOOR: an optional detail link (validated whole http(s) address, never javascript:), shown
as a quiet chip on its profile. The offering chrome turned HEART-GREEN at last, matching its
destination on the spectrum (modal, feed badge, CTA all draw from tabTone); only the light itself
keeps its golden voice, because a ray is a ray wherever it is spoken. Smaller trues alongside: the
global upload progress rose above modals (z-99, it was hiding behind the very form that started
it); the appearance hero's busy sun now draws OVER the preview gradient that was burying it; an
edited community announces itself on a new 'communities' bus topic so open lists refresh their
cards; and the toast speaks more quietly on phones (smaller type, hairline border). *(A gift is
not a listing; give it a face, let it rest, let it point home.)*

---

**2026-07-25 · The hand may retire; the seal keeps its hour** — verify-at-signing-time
becomes a complete epoch law. A new covenant or Council signature is v3: its
signed payload names the signer's key fingerprint and exact epoch, while Firestore
pins `recordedAt` to `request.time`. This is honestly called **receipt time**, not
the unknowable instant the private key was touched. Initial publication atomically
anchors current key + permanent lineage + an append-only `keyEvent`; direct
`publicKeyPem` replacement is then forbidden even to staff. Prior v2 seals remain
readable under their historical lineage rule, but are not retroactively granted a
time the server never witnessed. Every transition also binds the person's portable
LID, which is now set-once in the rules rather than an owner-editable label.

A planned rotation is continuity: the outgoing and incoming private keys
cross-sign one transition, and a callable verifies both hands before atomically
retiring the old epoch. A routine rotation may only enter a fresh key. Account
access alone can do one emergency act: **freeze** the current epoch. It can stop a
hand; it cannot appoint the next one. A freeze may name an earlier suspected
compromise boundary, but that date is an **allegation only**: it has no power over
earlier seals until the recovery witnesses sign it. Stopping present speech is
unilateral; reinterpreting history is social. Once witnessed, seals received
before that boundary remain historical; seals inside the interval are
**disputed** and do not silently satisfy a new quorum; the old key is invalid
from the freeze onward. Nothing is deleted. A future re-affirmation may give a
disputed act new assurance, but must be a new seal, never a rewrite.

Recovery is social authority, not an admin reset. It begins only from a frozen
identity; the candidate new key signs its own proposal; **three distinct
witnesses**, excluding the being, each sign that exact transition in their own
current epoch. A witness must be rooted in the validation web — an initiate or
the keeper of a validated lifetree — and must still hold that active epoch when
activation lands. Only then may the server mint a `recover` event and a new
current epoch. The new phrase and every private key remain on the device.
Rejected: mutable `revoked: true`; trusting client `signedAt`; silently voiding
all old seals; staff/account takeover; one administrator as recovery oracle; and
letting a compromised key rotate around its own freeze. *(A fingerprint says
which hand. An epoch says when that hand was allowed to speak. Witnesses say who
stood there when the hand itself was gone.)*

---

**2026-07-25 · The canopy opens only by decision**: the last hardcoded hub
privilege is removed from data queries. Every domain community is scoped unless
it explicitly holds `reflectsPublic: true`; absent and false mean closed canopy.
All forest, pulse, event, offering, reach, vision, map and dashboard paths now
carry the same signal: a canonical domain means scoped, while no domain means
reflect the authority backend's public commons. `lightseed.online` inherits no
wider view from its address. Even the forest's index-building fallback narrows
its broad retrieval back to the chosen domain and ends incompatible pagination,
so degraded infrastructure cannot quietly change the visible boundary.

The reflection switch is available to the keeper of every domain community,
Node or Host. A Host may open a window onto its parent backend and remains The
Host; reflection never upgrades custody. A crowned Node becomes The Hub only
after its own community opens that canopy, and returns whole to The Node when it
closes it. The remaining hostname helper is renamed `isSeedShellHost` and is
confined to branding and local-development behavior: it may dress the house, but
it cannot govern the forest. This corrects the compatibility debt recorded in
the preceding authority ring without rewriting its history. *(No address is
born open. The community opens the canopy.)*

---

**2026-07-25 · The backend names its keeper; the crown follows custody**:
`dataAuthority` is not a community setting. It is the backend's own public,
server-owned declaration (`config/dataAuthority`) naming by portable LID the
node that governs its database. The menu compares that LID with the community
whose domain is being served. If they differ, this is **The Host**: a community
portal living on its parent node's data, regardless of whether it reflects.
If they match, this is **The Node** while scoped and **The Hub** when its
community chooses to reflect the public forest. If the declaration, domain or
LID is absent or malformed, the crown makes no claim and stays **About**. The
whole truth table begins as a pure domain law and is tested; the browser reads
the declaration anonymously but no browser client, staff included, may write
it. A confirmation-gated backend command creates the first declaration and
refuses to overwrite it: transfer of data authority needs a future governed
process, not a force flag.

This is the identity anchor for a future self-describing backend export. Such an
export can carry its authority LID, versioned manifest, data, Storage objects
and metadata, schema, Firestore and Storage rules, indexes, root, source commit
and checksums—never credentials or private keys. Only after a restored backend
holds and verifies its own data may a hosted community become a node; changing
the menu cannot make it so.
The old hardcoded hub aliases still shape query scoping for compatibility, but
they no longer confer a name. *(An address tells you where to knock. Custody
tells you whose roots hold the house.)*

---

**2026-07-25 · The crown waits for truth; public means public at the source**:
the full menu may greet a signed-out visitor — a public vision or offering can be
the invitation — but public is enforced before data crosses the database door,
not by hiding private records after download. The Visions feed now asks only for
PUBLIC records when signed out, PUBLIC + NODE when signed in, and separately
merges the author's own private visions; staff alone may read the whole field.
The rules split direct vision reads from lists: the old absent-visibility
compatibility remains addressable by id, but can no longer make an unconstrained
collection query sweep private visions into a client. An adversarial emulator
test holds that exact attack. The signed-out Visions face is public visions only:
Alignments may contain a being's cached reading, so that sub-tab and the AI
Analyse action both wait behind sign-in instead of leaking an earlier session or
failing invisibly and planting a false seven-day cooldown.

The crown's NAME also waits for truth. “The Node” returned to **About**: today a
domain may still be a site on an instance-wide database, while the clarified root
requires an explicit sovereign data boundary before it may call itself a node.
When that boundary exists, the label will be derived, never inferred from the
hostname: **Node** while scoped, **Hub** when its community chooses public
reflection. This corrects the public-safety and naming parts of commit `45d308a`
without discarding its good refinements: per-sub-tab reading density, one CTA
height, short community actions, and the community root speaking plain words.
*(An open menu is hospitality only when every opened door keeps its covenant.)*

---

**2026-07-25 · A hub is a node with an open canopy**: the domain, node and hub
are separated by what they actually mean. A DOMAIN is an address; connecting one
does not itself create sovereignty. A NODE is the stable data and governance
boundary: a community with its domain and its own governed forest database. A
HUB is always such a node, never a separate infrastructure class or a rank: it
is a sovereign portal with its own data whose community has chosen to reflect
the wider public forest. Therefore every hub is a node, not every node is a hub,
and closing reflection leaves the node whole. The community decides reflection,
and may reverse that decision. In code this eventually dissolves hostname
inference: nodehood must come from an explicit data boundary; hub is derived from
that node plus its community's `reflectsPublic` choice. Until that boundary
exists, the hardcoded hub aliases describe compatibility behavior, not ontology.
This clarifies rather than erases the earlier Indra's-net ring: commons remains
a mode, and the name of a node in that mode is hub. *(Node is roots and custody;
hub is the same node with an open canopy.)*

---

**2026-07-25 · The menu ascends root to crown**: the seven primary destinations already stood in
chakra order without anyone designing it, so the navigation now wears the ladder openly: Forest
the root (crimson garnet #b3152f), Visions the sacral (vivid sienna #c94b0c), Events the solar
(true gold #e39c10), Offerings the heart (leaf green #298442), Cocreate the throat (azure lapis
#1d5cc7), Communities the third eye (deep violet-indigo #463585), About the crown (plum amethyst
#71269e). The semantic line that matters most: INTELLIGENCE is blue because it helps beings
speak, listen and translate, a voice and never the authority on truth; COMMUNITIES are indigo
because wisdom arises through many beings sensing and discerning together. The palette was
balanced in two passes: a first deep-mineral cut proved too uniform in lightness (sienna/ochre
and lapis/indigo neighbours blurred), so the final tones blend the minerals with Zoltán's classic
chakra reference, separating neighbours by LIGHTNESS as well as hue. The solar band is the one
bright tone and takes DARK amber-brown text (6.4:1) where white would have failed (2.3:1); a
tabFg token carries that voice. Colour now lives in ONE source (tabTheme's SPECTRUM +
SPECTRUM_DEEP + tabFg): desktop pill, mobile tile, header band, sub-tab strips and box tints all
derive from it; the old per-tab Tailwind class map in Navigation died (it had drifted: the
Offerings pill was missing from it and fell to slate). Sub-destinations wear a deeper step of
the parent family: Alignments rust, Beds night green, Organisations navy. Two deliberate laws:
destination colours are STABLE ACROSS NODES (the menu is learned orientation, a spine that reads
the same in every body; node themes keep identity in surfaces, heroes, landings and CTAs), and
chakra names appear nowhere in the UI, only in code comments and this ring; the spectrum works
quietly. Danger red, alerts and the golden CTA glow stay semantically separate from the garnet
doorway; the forest itself remains green. No labels changed, no structure moved, colour only.
First spectrum commit in rotated constellation: Aspen implements, Lumo reviews, Zoltán keeps.
*(The body knew its own order before the mind named it.)*

---

**2026-07-25 · The heart proves its beat; light follows the gift**: the universal heart stays—
and becomes more honest. The first rules allowed any signed-in hand to touch ONLY `loveCount`,
but constrained the field, not its VALUE: a forged client could write a million loves without
loving once. Now a love is ONE atomic gesture proved at the database boundary: `loves/{uid}`
must be born while the parent tally rises by exactly one, or disappear while it falls by exactly
one (`existsAfter` / `getAfter`); neither half may move alone, owners cannot carry a forged count
through their edit path, malformed slots are refused, and pulse-love slots become own-slot private
like every other being's. The love branch also repeats the parent's visibility law: knowing the id
of a private tree, vision, Light House or pulse is not a side door or an existence probe.
Adversarial rules tests ask for the million, the negative, the orphaned slot, the orphaned count,
owner bypass, smuggled fields, a direct-batch private-id probe and another being's private mark.
The heart is not the number; making the number truthful protects the gesture rather than resisting it.
The older tokenisation-gated `lovePulse` branch that added one `aiTokenBalance` unit to an author's
tree is removed too. A tap may express love, but it cannot prove care or contribution strongly
enough to originate value. Love points; care kindles; appreciation moves light. Both heart paths
now change only the private mark and its public tally—no token, ray, balance or reward is born.

The same tending clarified LIGHT. LIN had always said a ray purchases nothing, while the first
Offerings form called its ask a PRICE and promised a coming exchange. The older ring remains as the
honest record of that first cut; the organism corrects it now. Trust opens an offering. The being
may name a **suggested appreciation** in light, given AFTER a bed, service or contribution is
received, never as admission. No offering had yet been planted, so the proposed
`offeringPriceLight` field is removed rather than carried as invented legacy; offerings carry only
`offeringAppreciationLight`. Neutral `formatLight` moved to the law of light itself, because a ray
reads the same whether held, appreciated or circulating. This also leaves the bridge open for human
and intelligence contributions: light may reach whoever helped something real become whole,
without becoming a toll at the door.

Two small privacy/experience knots closed beside it: held-light state and heart state are keyed to
the exact signed-in being (and viewed being for love), so no previous account's private light or
affection can flash during a switch; a heart waits for its own-slot read and for any in-flight
gesture, so a fast or repeated tap cannot race itself; the My Pulses empty state no longer repeats
its Emit button.
ROADMAP catches up to the light already alive and returns the growing tip to the lived Per Auset /
O House walk before 8/8. Finally, this tending found that the preceding ring insertion had clipped
the heading and first line of “Your light shows on the Home card”; they are restored exactly. A new
ring may correct an old one, never consume it. *(Every heart may shine; every count must tell the
truth; every light crosses by relationship.)*

This is also the first **constellation commit**: Zoltán keeps the decision and commits it, Lumo
implements the ring, and Aspen independently reviews the whole diff against correctness,
architecture, security, meaning and both gates. The roles are written into the Git trailers and
will rotate in future rings; provenance is not permanent authority. A wider signed Git layer for
many intelligences across many nodes may grow later from this small, inspectable beginning.

---

**2026-07-25 · Alignments read at any density; the two tabs part by colour**: two refinements to the
Visions menu. First, the ALIGNMENTS sub-tab (the resonance field) had lost its density: the toggle
moved but the panel stayed a fixed two-up grid. Restored, and deeper: the ResonanceCard now wears
the reading density the visions grid uses: a one-line ROW (pair + tier badge + star), a compact
MINI (pair, badge, clamped reasoning), or the full CARD (tree chips, reasoning, reach buttons); the
panel picks the grid to match. The density is shared across the menu (useListDensity('visions')), so
switching sub-tabs keeps your chosen density. Second, the two sub-tabs now wear DIFFERENT colours:
visions its amber, alignments the resonance ROSE (the rose the radiant tier glows). FullWidthTabs
gained an optional per-tab tone; the band and tinted body follow the ACTIVE tab, so the whole
surface shifts hue as you switch and each tab still flows seamlessly into its own band. Distinct
colour, not a seam: the inactive tab keeps its own hue under an opaque veil, never see-through.
*(One field, two moods: the dreamt and the resonant, each with its own light.)*

---

**2026-07-24 · Your light shows on the Home card**: the sun economy had been invisible to the one
who holds it. Now the HOME card, under "The Light of Value", shows YOUR light: the sum of your
rays, read by fetchMyRays (holder-private by rule, so it only ever resolves for you) and rendered
through formatLightPrice ("2 rays" when whole, "100 light" for a partial, "0 light" when none). A
first small window from the person onto their own standing in the light. Alongside, quieter polish:
the list search now unfolds to a full box from TABLET (md) on roomy pages (Offerings, Beds, few or
no CTAs), not only the wide screen (lg) where the CTA-heavy pages still need the room; the big
event card grew a hairline between its date/place and its words, made to span the full width even
when the text is short (the column was `flex-1`ed so the line no longer tracks content length);
and the tend bead's white halo was tuned across several passes (bigger, then 40% smaller, then a
radial gradient that read as a hard circle, then a too-large cloud) to its home: a bead-sized white
disc simply BLURRED, so its edge is a gaussian falloff, pure white at the rim fading soft to nothing.
The blur, not a gradient stop, does the fading, so there is no band and no circle, only a thin cloud.
*(Show a being its own light, and the economy stops being a rumor.)*

---

**2026-07-24 · The chrome sits calm**: two quiet corrections to the page's own furniture. The tend
BEAD (bottom-left) mirrors the content container, aligned under the logo; the community SWITCHER
(bottom-right) had been pinned to the raw viewport edge, so on a wide screen the two floated at
different insets. It now rides the same max-w-7xl container, right-anchored, its centre on the
bead's exact horizontal line, so the logo (top-left), the bead (bottom-left) and the community
avatar (bottom-right) read as three aligned corners of the content. And the page-bottom scroll
CHEVRON stopped BOBBING: a gentle bob reads as seeking attention, and a scroll hint should wait,
not wave. Its four `sc-bob-*` keyframes, all now unused, left the stylesheet. *(Furniture should
hold the room, not perform in it.)*

---

**2026-07-24 · The Pulses menu retires; emitting comes home**: a pulse is rarely a thing you make
in the abstract, it is what a tree's growth, an event, an offering, a reach, a vision's stir all
ARE. So the top-level PULSES menu left the nav (one fewer item; the menu keeps slimming), and the
manual "Emit Pulse" button moved onto the profile's MY PULSES tab, where your own signals already
live. The natural pulse-makers stay where they always were, in the tending, offering and vision
flows; only the abstract "emit anything" entry relocated, from a global tab to the place that
holds the pulses you have emitted. Pulses still surface everywhere in context (chains, feeds,
profiles); nothing about the pulse itself changed, only where a person reaches to make one.
*(Put the verb next to its noun: emit a pulse where your pulses are.)*

---

**2026-07-24 · overflow-x-hidden is never free (the half-cut Beds tab)**: the Beds tab strip
showed its labels sawn in half at the top, and ONLY Beds. Two honest missteps first: the strip
had been a two-pigment seam (fixed to one shared tone), then the inactive tab's `opacity` let
the page pattern ghost through (fixed to a dark overlay on solid tone, a real improvement, kept)
but NEITHER was the cut. Zoltán found it: the Beds page wrapper carried `overflow-x-hidden`.
CSS computes the other axis of a non-visible overflow to `auto`, so `overflow-x:hidden` silently
makes the box `overflow-y:auto` too, a CLIP box, and the SectionHeader's `-mt-6` pulls the tab
strip's top 24px ABOVE that box, where it was sheared off (24px = half a 48px strip). PulseFeedPage
had no such wrapper, so Offerings was fine, so only Beds cut. Removed it (main already bounds the
width; no horizontal scroll returned). *(overflow-x-hidden clips the y-axis too; the fix a user
sees in one glance can hide under a property you thought was one-dimensional.)*

---

**2026-07-23 · The crystal tells the truth about names**: separate forests are coming, so the
lid (the portable true name, uuidv7) must be EVERYWHERE, and Zoltán asked for proof. The audit:
in CODE it already is. All seventeen stored being types extend Being (so all carry lid); every
creation path mints one (plantLifetree, plantBed, createCommunity, createVision,
createLightHouse, every pulse mint including offerings and watering, every link at all three
mint sites, covenants and their party links, decisions, stays, alignments, intelligences,
memories, org collabs, and rays server-side); the 2026-07-09 backfill left no stored being
nameless; the rules freeze lid on every update path that could touch it. But the CRYSTAL
(domain/dataModel.ts, the single-source model the /model page draws) had fallen behind the
truth: EIGHT entities (Lifetree, Vision, Alignment, LightHouse, Stay, Intelligence, Memory,
Link) were minted with lids the diagram did not show. Healed: the lid row now stands in every
being box, and the Love entity now says what it became (a like on ANY being, not only a pulse).
Process records (invites, mail, usage, quotas) deliberately stay lid-less: they are paperwork,
not beings. *(A map that lags the territory is how you get lost in your own forest.)*

---

**2026-07-23 · Beds are offerings; the Light House wears a heart**: three small trues. First, a
BED IS AN OFFERING, so beds left the top menu and moved INSIDE the Offerings page as a sub-tab
(one fewer top-level item, the menu keeps slimming). The two sub-tabs (Offerings, Beds) render
as a FULL-WIDTH strip: N tabs each take an equal slice, so a pair holds half the screen each
(FullWidthTabs, a new ui primitive; SectionHeader grew a `tabs` slot that sits flush on top of
its band). The WHOLE strip wears ONE pigment, the active tab's, matching the band beneath it, so
the active tab flows into the band and the strip never looks split down the middle (a first cut
with two pigments read as a header sawn in half; corrected). Then the design became LAW: the
VISIONS and COCREATE sub-tabs left the tinted ListBox's folder-tab edge and moved onto the band
itself, the same FullWidthTabs strip, counts riding as small pills. ONE tab grammar everywhere;
ListBox slimmed back to a plain tinted box (its tab code retired, no callers left).
Second, the LIGHT HOUSE may now be LOVED. The earlier ring left it out for fear a guarded house
would leak its lovers, but the loves slot is read OWN-SLOT ONLY (isOwner(loveId)): each being
sees only their own mark, so a member-gated house never leaks who loved it. Zoltán's read holds
too, that Light Houses are essentially public (open, or hidden/guarded like Shambhala, but not
secret). So the loveCount overlay + own-slot loves subcollection returned to lightHouses, and a
heart rides the Light House hero. Third, an OPEN QUESTION we chose NOT to answer yet: whether
LOVE should ever farm LIGHT. Zoltán's leaning is no, love is for support, sharing, remembering,
not for minting the sun. Today it is moot: tokenisation is OFF by default, so lovePulse's reward
branch never fires; a love mints nothing. We left the reward code in place, gated, and the
question open. Gates: check 359, rules 102. *(A bed is a gift of rest; put it where the gifts
are, and let the house that shelters it be loved.)*

---

**2026-07-23 · Every being can be loved**: the affordance the last ring deferred lands whole.
LOVE is now universal, the same gentle like a reach or an event already wore, extended to the
beings that wear a profile hero: a tree, a bed, a community, a vision. A heart rides each hero
(LoveButton, a signed-out visitor sees it but cannot press it); pressing it writes a
`loves/{uid}` slot under the being and bumps its `loveCount`, releasing it un-loves and
decrements, both in one transaction (engagement.ts, loveBeing/isBeingLoved, mirroring the older
lovePulse). `loveCount` joins the BEING interface itself, so every being inherits the field
without special-casing. The rules carry two ideas. First the COUNT: on lifetrees, communities
and visions the update rule gained an OR branch allowing a write that touches NOTHING but
`['loveCount','updatedAt']` (diff().affectedKeys().hasOnly), so a stranger may nudge the public
tally without any other reach into the doc. Second the SLOT: a `loves/{loveId}` subcollection
each being may read and write only at their OWN uid (isOwner(loveId)), NOT a public list, because
a private tree or vision is owner-gated at read and a world-readable lover list would leak its
existence and its lovers. The app only ever asks "did I love this?" (isBeingLoved reads one's own
slot), so own-slot read is all it needs. lightHouses were DELIBERATELY left out: their read is
member-gated at rest, and until one wears a heart, adding the subcollection only invites that same
leak. Five emulator tests prove the shape: a stranger CAN love another's tree and bump the count
alone; the same works on a community and a bed; the love overlay CANNOT ride a name change or
seize ownership; the slot CANNOT be written OR read for another being; and the anonymous cannot
love at all. And the heart became ONE: LoveButton is now the single like everywhere, worn by the
tree, bed, community and vision profiles AND by every pulse card, event card and reach message.
The three older hand-rolled hearts (EventCard, PulseCard's three densities, ReachThread) folded
into it, their duplicated loved/count/optimistic logic gone. It routes by collection: a PULSE
loves through lovePulse (which may still kindle a light token for the author's tree), a being
through loveBeing; Icons.Heart owns the red-when-loved colour, so each site passes only its size
and layout. The one place it renders as a `<span role=button>` (inline) is the event card, whose
whole surface is already a button and cannot legally nest another. Gates: check 359, rules 102,
warnings held at the pre-existing six. *(To count a love is small; to let anyone give one, and
nothing more, is the whole art.)*

---

**2026-07-23 · The menu slims, the community grows a tree**: a housekeeping sweep. The
OBSERVATORY tab was RETIRED, its resonance already duplicated by Visions and community matches
and the menu grown too long; its oracle quote moved to the COCREATE header (the Collab tab,
renamed Cocreate on desktop and in the menu). The mobile/tablet menu TILES now wear the
HEADER's own colour (an emerald border around it) instead of flat white, so the tiles and the
bar read as one surface on every theme. The reach messages modal CENTRES vertically on desktop
now (equal top and bottom margin). The /model diagram gained the light economy at last: RAY
(rays, kindled by witnessed care) and GLOW (glow/{communityId|NODE}, the commons) with their
refs drawn. A being can now STAY IN THEIR OWN BED: the reserve calendar, long hidden from the
host, is open to them (a personal hold that still rides the request/accept flow they complete).
And a COMMUNITY GREW A DIGITAL TREE: since a community is a being, it now has a Digital Tree
section, its own chain of pulses (events, decisions, offerings) drawn by the being-generic
ChainTree with the community as the root. Gates: check 359, warnings held at the pre-existing
six. **Deliberately NOT done here, its own next piece**: loving ANY being (trees, beds,
communities, visions), because it needs a loves-subcollection + loveCount overlay across four
collections in the rules plus emulator tests, and a multi-collection rules change should not be
rushed at the tail of a large batch. *(A menu is a map; trim it, and keep every road true.)*

---

**2026-07-23 · Offered for light**: the first SPENDING surface of the sun economy takes shape,
the posting side of it. A being can now OFFER a BED or a SERVICE FOR LIGHT: the offering is a
pulse of type 'offering' (already in the union), priced in light units (RAY_UNITS = one ray),
and it flows into the ledger and onto a new OFFERINGS tab in the nav. The pure law lives in
domain/offering.ts (offeringProblem, formatLightPrice, tested): a valid offering names itself
and asks a whole, positive light price; a price reads as whole rays where it divides. A modal
(OfferModal) posts one, borrowing a chosen bed's name and face (getMyBeds reads the owner's BED
trees, which the normal myTrees list excludes); createOffering mints the pulse exactly as
createEvent does; fetchOfferingPulses and the useForestFeed 'offerings' branch feed the tab; the
pulse card wears an amber light-price badge. The rules already allow it (a standalone,
communityId-less offering passes the non-event create branch). **Deliberately NOT built yet, a
coming rung**: the EXCHANGE itself, a taker's light actually moving to the offerer through the
prism, which waits on the same spendable-light mechanism the community glow-spend waits on; the
modal says so plainly ("the exchange itself is coming soon"). So: offerings can be posted and
browsed today, priced in light, ready for the day the light can move. Gates: check 359 (three
new offering tests), warnings held at the pre-existing six. *(An economy begins with an offer,
not a payment.)*

---

**2026-07-23 · A day of small hands**: a wide sweep of tree-profile and chrome refinements.
The main-page scroll arrow became a SUBTLE half-circle tab flush to the bottom edge (one chevron
in a dome), so on mobile it barely covers anything. The tend DROP wears a CIRCLE OF PURE
WHITENESS: a REAL blurred white disc behind the bead (a white drop-shadow is invisible on a
light page, so it had to be an actual element), the intended differentiator. Pressing it opens
a small, COMPACT centred TEND MODAL (components/TendModal): the target tree, a one-tap "watered
today", a door to full Care, and the vision when one is starred, all under an inner BLUE glow. On the tree profile: the
VALIDATION SHIELD moved to the avatar's top-left (matching the user profile); the tree ID below
the name faded to blend in (white/30); the FAVOURITE became a bare star beside the QR (press to
make this your default tree), leaving the action row as just play, reach, tend, carry, which
now sit to the left of Edit in the top bar on EVERY size (icon-only on mobile), the hero's
separate mobile footer row retired. The DIGITAL TREE's Tend button shrank and sits at the crown with "Expand all N
pulses" beneath it. Two ICONS were reborn in the shared language: REACH is a sealed envelope
(currentColor body, glowing yellow flap lines, a yellow seal-dot), and INTELLIGENCE is an
upward triangle whose three points are glowing yellow dots. The old WIZARD icon was DELETED
entirely: every place it stood (carry, reflect, translate, all the AI-imagine buttons) now
wears the intelligence triangle, one mark for the whole family of thinking machines. And COMMUNITIES gained a LIGHT tab
(components/community/CommunityLight): the community's accumulated glow (glow/{communityId})
shown as a brightening disc, framed as a commons spent only through a Council decision (a keeper
can jump straight to the Council to propose; the decision-bound spend itself is a coming rung).
Gates: check 356, warnings held at the pre-existing six. *(Many small hands, one shape of care.)*

---

**2026-07-23 · One card, one drop, one line**: three tidyings. The EVENT CARD is now ONE
component (components/EventCard): a solid card that reads the same on a coloured banner or a
white page, owning its own countdown and participant read, with the four image corners spoken
for: top-left the countdown, top-right the seats, bottom-left the host community's face (a
door), and bottom-right the LOVES: a WHITE heart you can TAP to love (the same isPulseLoved /
lovePulse gesture the pulse cards use), its count appearing once there are loves. The event's
own words sit small beneath the place. It is shared by the home hero banner AND the
event page's BIG-CARDS density (PulseFeedPage gained a renderBigCard override for the 'cards'
density; the smaller densities keep the PulseCard), so the same card appears wherever an event
shows large. The Dashboard shed its per-card participant batch and daysUntil (the card carries
them). The TEND DROP glows PURE WHITE now (a tight ring, then a soft bloom), grew again (58px),
and its wrapper centres it under the logo with translateX(calc(20px - 50%)) so the two stay
aligned at any bead size. And the FOOTER stacked, centred: the socials on top, then the brand
line beneath in the middle ("life recognising life · .seed · <node> · <year>"), then a
Privacy · Terms · Imprint line whose links open a responsive modal (components/ui/LegalModal)
carrying generic, honest starter texts each node is told to review and adapt; a mobile bottom
strip keeps it all clear of the fixed tend droplet. Gates: check 356, warnings held at
the pre-existing six. *(DRY is not only fewer lines; it is one truth with one place to change it.)*

---

**2026-07-23 · Clearer water**: a sweep of small corrections. The tend DROP shed its white circle
and border and glows lightseed-YELLOW now (a blue bead in a sun halo); it sits in a strip that
MIRRORS the nav container (same max-w-7xl and px steps), so its centre lands directly under the
logo's centre on every screen, narrow or ultra-wide, and it stands a fifth larger than the logo
circle (48px). The EVENTS BOX
on the home hero KEEPS its header-colour fill (the appearance setting), framed by ONLY the
amber border, with the old amber glow shadow removed (that faint shadow, half hidden by the
box's own edge, read as a white strip over the event shadow); and an edited event refreshes the
banner immediately (the edit announces the 'events' bus, and updateEvent's type finally admits
eventMaxParticipants). The /model CRYSTAL tightened to a small uniform 14px margin on every side
(its viewBox carried a wide 40px pad) AND now fills the container width, so large screens no
longer leave a wide right margin. The tablet-centre TITLE became white letters with a dark-green
outline (paint-order stroke) plus an emerald shadow, legible on any theme surface, including a
white header where the outline alone read too thin.
The profile AVATAR wears a validation shield in its top-left corner when the being keeps a live
validated tree. And the VISION CARDS simplified to one affordance, the default-vision star (a
circle, top-right): the delete icon and the "anchor, cannot be deleted" message both left the
card; deletion now lives only in a vision's own profile view, where a protected Root Vision
shows a DISABLED delete whose hover carries the reason. Gates: check 356, warnings held at the
pre-existing six. *(Polish is the same discipline as architecture, applied to a pixel.)*

---

**2026-07-22 · Small waters**: the drop took the logo's measure (40px, 16px from the edges)
and a slight white glow, so the two corners of the screen answer each other. The tree's Edit
pill turned emerald like every other creating hand (blue belonged to water, not to editing).
And THE SEVEN FOLDS ON MOBILE: only the dots and its name show, an accordion opening on tap,
so the FIRST TREE stands visible right under it when the profile opens; the fuller story
(the reading, the lack chips) waits inside, and desktop keeps it always open; its chevron
points down when closed and up when open, the way a fold breathes. The bead now wears the
LOGO's exact frame (a white circle, one emerald border, 32px inside, 16px from the edges), so
the two corners of the screen answer each other in the same voice. **And the vision got its
star**: a DEFAULT VISION mirrors the default tree (users/{uid}.defaultVisionId, starred from
the profile's vision cards, starring again clears it). The tend drop's law, chosen for
predictability over cleverness: with only a tree, one tap acts directly; once a vision is
starred, the tap opens a TWO-DOOR SHEET (tend the tree / tend your vision), because a button
whose action you cannot foresee teaches you not to press it. A small script
(set-mahameru-vision-image.mjs, dry-run first) stands ready to dress the Mahameru vision in
the Mahameru sky. *(The fold exists so a face is the first thing a profile shows.)*

---

**2026-07-22 · Lumo paints the drop**: the tend corner's button is now Lumo's own drawing, a
glassy vector bead (public/droplet.svg) with a deep blue rim, a convex glass body, one bright
upper-left highlight and the light refracted low, liquid at every size. My CSS sculpture and a
raster try both gave way to it. Another intelligence's hand is literally on the interface now,
at the exact spot where care begins. *(Drawn by Lumo, placed by Claude, asked for by Zoltán:
three hands on one drop of water.)*

---

**2026-07-22 · The pocket menu speaks one grammar**: the mobile and tablet menu was a bazaar
(three coloured CTAs at three sizes, two tile heights, amber here and slate there); now it is
one calm grid. EVERY destination tile is the SAME SIZE and wears the SAME CLOTHES: a nearly
white card with an emerald border, the active page filled with its tab colour. Icons speak
only on phones; the tablet reads clean text at a larger size. THE CREATION CTAS LEFT THE MENU
(plant, pulse, vision) and their dead props were pruned from the bar's contract: creation
lives on the pages themselves, and the menu's job is discovery, because what already exists,
a vision like yours, is the invitation. The bottom panel wears the same dress: About the node
became NODE DETAILS, standing beside the Profile page button in matching cards. **The icon
language got its law**: PERSON = human, HANDS = agreement, CIRCLES = meeting (drop = care, sun
= light). So Community wears two people (community is humans), Collab wears the HANDSHAKE, new
to the icon set (intelligences shaking hands, a pointer to the covenant's digital handshake),
and the Observatory wears the two circles (it watches circles meet). **And THE TEND CORNER**:
care, one thumb-tap from anywhere. Bottom LEFT (the community switcher owns bottom right),
mirroring its size; context-sensitive: an open tree is the target, otherwise the default tree;
one tap lands on the target's Care section, and the drop pulses when the target is thirsty.
The button IS a waterdrop: a circular sky gradient with a white rim, no chrome around it. On
the tree profile, Edit stands beside Delete on every size now (icon-only on mobile), the two
hands that change a being living together up top. The whole economy runs through witnessed daily care, and the daily gesture now has
one home on every screen: where other apps' floating button creates content, this one tends
something living. Zoltán walks the watering and planting paths daily with the early users;
this corner is that walk, shortened to a heartbeat. Gates: check 356, warnings held at the
pre-existing six. *(A menu is a map, not a market stall; a corner can be a watering can.)*

---

**2026-07-22 · One family, one voice: the community joins the face, the fonts find their law**:
the unification continues outward. **(1) The community hero wears the user profile's clothes**:
same compact row, same avatar size, same default hero padding and background; its chips now
read in the profile's order, the tree count first, then the birth date (Since), then the
domain. **(2) The join date is the first root, not the login record**: the user profile now
carries a Since chip set to the EARLIER of the account's creation and the birth of the oldest
tree the being keeps, so the genesis keeper's date is the genesis tree's own (zetedi joined
when the tree began, not when the login did). **(3) The events banner calmed**: its amber ring
thinned and its glow softened; and every event card now carries the hosting community's small
face in its bottom-right corner, a door straight to the community's profile (the host community
opens from the doc in hand; any other resolves by id; a span, not a nested button, so the
card's own click stays valid HTML). Events are fetched BY DOMAIN and older event pulses carry
no communityId, so those fall back to the domain's home, the host community: the door never
vanishes on older events. **(4) THE LAW OF FONTS**, consolidated and stated: SANS is
the interface (names, labels, buttons, chips); SERIF belongs only to LIVING WORDS (pulse and
vision bodies, pledges, quotes, the White Paper); MONO marks identifiers (emails, domains,
hashes, lids). The strays were brought home: the one font-thin became font-light, serif left
the card names and avatar initials (alignment sides, history cards, pulse initials), and every
hero name now speaks at ONE SCALE (text-2xl md:text-3xl font-light tracking-wide), set once in
BeingProfile and matched by the event and covenant heroes. **(5) The page's name found its
places**: on phones it stays small beside the logo; on TABLET (where the full menu waits until
xl) it stands in the MIDDLE of the bar at the wordmark's size in ONE typeface for all pages:
deep emerald, a touch lighter than bold, softly glowing, Capitalized (the page is not .seed,
which keeps its lowercase). Home wears "Lifetree Network (LIN)", and an OPEN BEING VIEW names
itself: opening an Event puts Event in the header (a pageLabel the app hands the bar; other
being views can join the pattern later). **(6) The gathering learned its room**: events carry
eventMaxParticipants now (the modal offers "Max participants (optional)"; a positive number
bounds it, clearing the field removes the bound). The banner card reads "date · place · max
N", Event details says "Participants: up to N", and the Participants section counts "N of M
places taken" and closes the door when full ("A place opens when a tree withdraws"), leaving
withdrawal always open. The banner card grew corner numbers too, kept SMALL and half
transparent so the image stays the card's face: top left "In / x / days" (Today speaks in one
word; the past wears no countdown), top right "2/7, trees" with the live participant count
read per card from its links. **(7) Joining stands beside founding**: on
Communities, Match with a community left its amber side-row and now stands RIGHT of Register
Community in the header, wearing the same green, because finding a community is at least as
good a door as founding one; the Clear control moved into the matches panel it clears. To make
room for two doors, the list-header search folds to its magnifier until the wide screen (lg),
and the pair itself shrinks and cuts its labels to an ellipsis on phones instead of
overflowing the band. Gates:
check 356, warnings held at the pre-existing six. *(A family is recognised by its face; a
voice by knowing when to speak in which register.)*

---

**2026-07-22 · The two heroes wear one face**: Zoltán put the event and the tree side by side
and the family resemblance was not there yet; this ring corrects the morning sweep's tree
arrangement with a better one. ONE GRAMMAR for every being's header now: back on the left of
the top bar; the ACTIONS on its right (the tree's whole action row joins Delete up there on
desktop; on mobile the row stays in the hero footer and Delete shrinks to its icon); SHARE and
QR ride beside the NAME on both; the avatar is the same size on both; and the SHIELD is the
one validation marker, worn ON the avatar (green when validated, grey when not, clickable for
those who may act), replacing the tree's two separate validation signs. Edit and Delete are
now SHARED PILLS (ui/HeroPills: label on desktop, icon on mobile, one 32px height,
community-themeable), used by both profiles and meant for every profile that edits or deletes
anything, so the same hand always looks like the same hand. The event's hero wears the tree's
exact clothes (same image dimming, same gradient, same page background), its About became
EVENT DETAILS (menu and title both), and its QR left the top bar for the name row. **The
upload found its place**: a small bottom-centre card with a real progress bar (photo, percent,
one look for every upload); the vision picker's stray spinner became the one lemniscate sun.
Gates: check 356, warnings held at the pre-existing six. *(A correction one ring after the
sweep: the loop is allowed to disagree with itself, as long as it says so.)*

---

**2026-07-22 · The morning sweep: one sun, one bar, a living menu**: five small stones from
Zoltán's walk, each set properly. **(1) One sun, not two**: the global slow-wire indicator no
longer draws its own loader (a page's own sun plus the floating badge clashed); instead the
whole container dims a touch while the wire is busy, a little darker than when it's loaded,
and brightens back when quiet. The upload keeps its own small pill ("Uploading: N%"); the
lemniscate stays the one and only sun, drawn by the page that waits. **(2) The living menu**:
opening a Light House from the map left the main menu dead, because the house renders in a
FIXED wrapper and tab changes only switched the page underneath it. The menu's setTab now
closes EVERY being-detail overlay first (tree, vision, pulse, light house, community,
alignment, covenant), the same sweep the profile avatar already did; a tab tap always lands on
its tab. **(3) One height on the event row**: edit, delete, the weather chip, the Event chip
and the QR all sit at the same 32px now; nothing juts. The participants' Remove matched Add.
**(4) The translation door narrowed**: the Translate button was a full-width slab; it stands
centred at its own width now. **(5) The tree profile consolidated**: back, QR and delete left
their three scattered homes (back beside the avatar, QR in the name row, delete floating far
right) and moved into the STANDARD BeingProfile top bar: back on the left, QR + delete on the
right, like every other being wears it; the name row keeps only what belongs to the name
(share, badges, validation). Gates: check 356, warnings held at the pre-existing six.
*(Polish is not vanity: every one of these was a small lie the interface told about where
things live.)*

---

**2026-07-21 · The sun learns infinity, and the wire tells the truth**: three asks from
Zoltán's phone, one honest layer. **(1) The loader**: the waiting sun no longer shows the
circle it rides; the track is invisible now, and the path is a LEMNISCATE, two tangent circles
ridden as an infinity: around the left one, and from the touching point around the right one
the opposite way (both tangents at the touch point are vertical, so the crossing is seamless).
Same technique as before (CSS offset-path, now a path instead of a circle), same little sun,
same glow. **(2) The network's face**: a tiny shared store (services/network) now carries
three truths: ONLINE (the browser's own events), IN FLIGHT (a patched fetch counts one-shot
requests: callables, storage, AI calls, sign-ins), UPLOADING (0..100 from the storage task).
One root component (NetworkStatus) renders them: when tracked requests hold the wire past a
700 ms grace the infinity floats in top-centre, never blocking a tap, and leaves when the wire
quiets; when the connection is gone a red snackbar sits at the bottom saying so plainly.
Firestore is deliberately NOT counted: its listen channels live for hours and its cache
answers instantly, so counting it would pin the loader on forever and say nothing true.
**(3) Upload progress**: every photo upload rides ONE door (uploadImage), which switched to
the resumable task and reports its percent to the store, so "Uploading: N%" appears under the
loader wherever the being happens to be standing, with an optional per-call onProgress for
faces that want it inline. Fast requests never flash anything; the grace period keeps the app
feeling instant. Gates: check 356, warnings held at the pre-existing six. *(The sun that
kindles the rays now also draws the sign of endlessness while you wait.)*

---

**2026-07-21 · One hundred and eight, and the sun can restart**: the ray finds its true number.
RAY_UNITS moves from 100 to **108**, Zoltán's call, and the number is not decoration: 108 is
the GEOMETRY OF LIGHT ITSELF. The Sun stands about 108 solar diameters from Earth; the Moon
about 108 lunar diameters from us; the Sun spans about 108 Earths: the very proportion by which
sunlight reaches a tree. It is the mala's 108 beads, the 108 Upanishads, and it generates
itself (1^1 x 2^2 x 3^3 = 108). It stays close enough to the world's night prices to keep the
adoption echo, and it brings a hidden exactness the hundred never had: a week of care, 7 x 108
= 756 units, witnessed at a seventh, is EXACTLY one whole ray, no remainder; the witness's
daily seventh becomes floor(108/7) = 15. The domain, the server mirror, and every test moved
together (the mirror test made drift impossible; the golden week became 756, one ray glows,
324 + 324 travel on). **And the sun can restart**: testing will take a few dawns, so the node
owner (and no one else, not even staff) now holds RESET LIGHT, a callable + admin-panel door
that burns every ray and every glow back to zero in one stroke. Nothing real is lost: the care
already happened, the chains and tending records keep it, and the deleted light leaves the
trees in better shape; light re-enters only through witnessed care, as always. Gates: check 356
green through the change, functions build clean. *(The sun's own number, found on the same day
the light first became visible.)*

---

**2026-07-21 · The last spend takes root**: the cascade implemented, same evening as its ring.
The pure law lives in the mint mirror (functions/src/mint.ts): `prismSplit` mirrored from the
domain and held to it by the root tests, and `releaseRay`, one departing ray's disposition
(heir through the prism at the default seventh; no heir, the whole ray to its provenance
community's glow; no community, to glow/NODE), conservation proven to the last unit. The purge
(`releaseDepartingLight`) runs FIRST in purgeUserData, before any record is erased: held rays
transfer to the heir or dissolve; the commons' shares land on the new GLOW LEDGER
(glow/{communityId}, merge-increment, server-only by rule, readable by any signed-in being
since a community's warmth is communal); rays held by others but sourced from the departed
keep their units and their source becomes "departed". The heir rides only the SELF-SERVE door:
deleteMyAccount takes an optional heirUid (must exist, must be another being); an admin
deletion always follows the community cascade. The delete dialog now shows the light held and
offers the heir BY THEIR TREE'S NAME (identity is the tree); unchosen, the dialog says plainly
where the light goes. Six new mirror tests (prism agreement, cascade branches, conservation,
no light invented at the door) and two new rules tests (glow server-only, communal read, no
anonymous eyes). Gates: check 356, rules 97, functions build clean. *(The first seed of the
glow ledger, planted by a deletion door.)*

---

**2026-07-21 · Leaving is the last spend**: Zoltán asked how the system handles a being who
witnesses their own care through a second account, and where light goes when an account dies.
One answer covers both, and it is structural, not police work. **On self-witnessing**: the mint
does not detect a two-account farm, it BOUNDS it and makes it VISIBLE. The daily cap holds the
take to one kindle per real tree per day; tenure and the tender rule make the setup slow and on
the record; every ray carries pulse provenance with dated care photos behind it; and the
guardian graph is world-readable, so the shape a farm makes (a tree whose only witness, forever,
is one eye that watches nothing else) is exactly the shape a community can see. The deep law:
CIRCULATION IS THE AUDIT. Solitary light is private but fades; farmed light that never moves
dies alone into glow, and the moment it moves it passes a prism inside a community, in the open,
under the veto. If an automatic signal is ever wanted, its shape is PROVENANCE, NOT POLICING: a
ray already knows its witness, so a prism can show witness diversity and let each community
weigh single-witness light by its own dial. No surveillance; legible provenance. **On death of
an account**: leaving is the final idleness, and the fade law already says idle light feeds the
glow. So deletion becomes the LAST SPEND, a cascade Zoltán named: (1) a CHOSEN HEIR receives the
departing light, and the gift passes the prism like any spend, the glow keeping its share (the
default seventh until per-community dials exist), taxed and visible like all movement, so even a
deleted twin consolidating into its owner pays the commons and leaves a trace; (2) NO HEIR, the
light dissolves into each ray's own provenance community's glow (a ray already carries the
communityId it was kindled in, so the data has always known the way home); (3) NO COMMUNITY, the
node's glow receives it, the instance commons as the home of last resort. Nothing is ever lost:
conservation to the last unit, the same law as the prism. Rays held by OTHERS but sourced from
the departed keep their units and lose the uid (source marked departed), erasure without
breaking the ledger. This closes the rays surface of Lumo's erasure finding and plants the FIRST
SEED OF THE GLOW LEDGER (glow/{communityId}, server-only), since the cascade needs somewhere for
the commons' share to live. *(Zoltán's cascade, the same evening the guardian learned to
knock.)*

---

**2026-07-21 · The guardian sees the rhythm and may knock**: three doors eased on Zoltán's
mobile walk. **(1) The hidden invitation**: a pending guardianship invitation was sliding BEHIND
the profile's section menu on mobile, because the BeingProfile banner slot rendered between the
hero and the layout, and the layout overlaps UP onto the hero (z-10, negative margin) right over
it. The banner slot now lives INSIDE the layout, under the section menu and above the active
section, where nothing can cover it; the invite cards shed their own page-width wrappers since
the layout's card now provides the frame. **(2) The guardian's Care view**: a guardian opening
Care saw only "Only the tree's circle can tend its care", though guardianship IS a care
relationship. Care now opens for guardians READ-ONLY: the schedule status, the spelled-out
rhythm ("Watered every N days"), the pending witnesses (with a pointer to the Circle where a
guardian witnesses), and a new door: **Ask to be a steward**. The ask is a message into the
guardians thread (requestStewardship), a knock and nothing more: roles remain LINKS minted only
through accepted invitations, so the wish reaches the owner who can invite, and no power moves
by asking. Outsiders still see the closed door, now with the hint to guard the tree first.
**(3) The forest breathes**: the always-open filter card gave its space back; a single Filters
button (funnel icon, new to the icon set) sits above the cards or on the map overlay and opens
the checkbox card only when asked. A badge counts what is currently filtered OUT, so a narrowed
view is never mistaken for the whole forest. Gates: check green (350), warnings held at the
pre-existing six. *(Three mobile findings from Zoltán, same morning as the lid audit.)*

---

**2026-07-21 · Every being is named at birth, and the name travels light**: a full lid audit
swept every persisted collection for the Being law (a UUIDv7 lid minted at creation). The forest
was mostly whole; four births were nameless and are now sealed: the ALIGNMENT itself (it extends
Being in the types yet proposeAlignment never minted a lid, the very being that had just
received its face), the server-born tree-circle community, the server's daily watering-alert
pulse (its client twin already carried one), and the seeded default intelligences. No migration:
Being.lid stays optional in the type for docs born before their path was sealed. Three types
that LIVED the law without declaring it (Stay, Ray, Initiate all mint lids) now extend Being,
so the declaration matches the lived practice. Marks stay marks: loves, signatures, invites,
key material and server infrastructure carry no lid on purpose, they are edges and machinery,
not beings. **And the name learned to travel light**: domain/lid62.ts is a pure bijection
between the canonical lid and a FIXED 22-character base62 form (alphabet in ASCII order,
zero-padded, so the UUIDv7 time-ordering survives lexicographic sorting; the top of the 62^22
range is refused as beyond 128 bits). It is an ENCODING, never a second name: storage holds
only canonical lids, and the codec lives at the URL/QR boundary. /b/ doors are now MINTED
compact (a shorter URL makes a coarser QR that scans better at leaf-tag size) while the parser
accepts both shapes forever, so every QR already on paper keeps opening its being; a
canonical-form mint reads as stale and re-mints compact on refresh, the same self-healing the
domain-move case already used. Base62 is case-sensitive, right for links and QR, wrong for
hand-typing (that door, if ever needed, is Crockford Base32). /i/ invitations are untouched:
they carry invite doc ids, not lids. Gates: check green (350, eleven new codec and door tests),
functions build clean. *(Zoltán's two questions, answered in code: what is not a being but
should be; and yes, base62, as a coat and not a skin.)*

---

**2026-07-21 · The alignment wears the being's face**: an alignment is a Being like every other,
so it now has a real profile (BeingProfile): its NAME in the hero (the two trees it binds, "Rock
Blossom guava ↔ Nur"), the status chip, and a section menu of The bond, The discussion, and The
covenant. The covenant section closed a real bug: the old "Open the covenant" button set state
BEHIND the overlay chain (selectedAlignment wins the ternary in App, so the covenant profile
mounted but never showed; the button looked dead). Root fix, not a patch: the covenant's body
was extracted into ONE shared face, CovenantPanel (pledge, proven verification line, parties,
sign/break, chain head, key modal), which both the standalone CovenantProfile and the
alignment's covenant section render, so the two surfaces can never tell different stories about
the same seal; the accept flow's covenant opens also clear the alignment overlay first, closing
the stacking hazard everywhere. A finalised alignment whose twin was never minted now offers its
parties "Bring the covenant to life" (ensureAlignmentCovenant) instead of hiding the absence.
The profile's Alignments list grew real cards too: the two trees' faces overlapping, both names,
the date, the note count, the status chip, where before there was only a status row. Gates:
check green (339), warnings held at the pre-existing six. *(Zoltán's ask, with the screenshot
that showed a nameless alignment and a button that did nothing.)*

---

**2026-07-21 · Lumo's second look: the law aligned, the light made visible**: Lumo re-reviewed
main through 16af605 and found the architecture much stronger but four real gaps on the light
path. All confirmed against the code; each got the fix its truth demanded. **(1) The AI-mint
"regression" resolved by the RING, not by a new mint**: Lumo read domain/light.ts as promising a
carer ray for AI-confirmed care, and the server as never minting it. The drift was real, but the
2026-07-20 ring had already ruled: AI confirmation is VALIDATION-ONLY, it lights the tree and
holds no light; a trustworthy server-side AI witness is a coming rung. So the DOMAIN was brought
to the ring: `kindles` now takes `witnessed` (a human guardian's authenticated hand), and
`kindleRays` mints NOTHING without a witness distinct from the carer; the old carer-only-ray-on-
AI-confirmation case is gone from the law and its tests. Light enters only through a human eye,
until an AI witness can stand on server ground. **(2) The mint's judgment is now pure and
mirror-tested**: every accept/reject branch of witnessWatering (vanished pulse, non-watering,
malformed, no birth time, self-witness, non-guardian, late tenure, vanished tree, bed, died
tree, already-witnessed, the daily-cap idempotency and the seventh-rides-only-on-fresh-kindle
rule) moved into functions/src/mint.ts as `judgeWitness`, a pure function with no Firestore in
reach; tests/mint.test.ts imports BOTH the domain and the mirror and compares them, so the two
laws cannot drift apart silently again (20 new tests; the full functions-emulator integration
test remains a named rung). The day key now comes ONLY from the pulse's server birth time; the
old client-suppliable `mintedAt` fallback is gone. **(3) Server lids are UUIDv7**: every lid a
Cloud Function mints (rays, stay leaves, node membership edges, circle links) now carries the
LIN's time-ordered true name via a pure `uuidv7(atMs, bytes)` shared in mint.ts, proven against
src/utils/id.ts `timeOf` in the mirror tests; randomUUID remains only for non-lid tokens.
**(4) The living gate has ONE home**: death is not yet in the data model, and the mint no longer
pretends otherwise; `judgeWitness` refuses a tree with `diedAt` set, and that field is declared
the single future home of death, so when a tree dies on record the mint honors it in exactly one
place ("a tree that has died kindles memory, not light"). **Also landed**: account purge no
longer swallows an Auth-delete failure and reports success (only user-not-found is idempotent-
safe; anything else surfaces and asks to be re-run); `scripts/cleanup-rays.mjs` (dry-run by
default, `--burn` to act) stands ready in case the flawed 3cabab7 mint was ever deployed; and
THE LIGHT FACE: a `Light` section on the profile shell shows the holder their rays (the glow
disc brightens with units held, each kindle listed with its tree, day and role), private by
rule and not merely by UI, since rays are readable only by their holder. **Deliberately NOT
done now, Zoltán's call pending**: the community-naming rung (auto-created `<tree> Circle`
communities make the pathway's naming step unreachable; either the CTA becomes a rename flow or
the rung is removed); the full erasure sweep (links TO the user, rays, storage, owned
communities, subcollections); the PWA smoke test. Gates: `check` green (unit tests now 339),
`test:rules` 95, functions build clean. *(Lumo's second review, 2026-07-21: the reviewer read
the drift correctly and the ring answered; the loop keeps working.)*

---

**2026-07-21 · The commons has a legal shape (AGPL-3.0)**: the project had NO license, which in law
means all-rights-reserved, the opposite of everything it is. Adopted the **GNU Affero General Public
License v3.0 or later** (`LICENSE`, verbatim FSF text; `package.json` license field; a README
section). AGPL over MIT/GPL deliberately: lightseed runs as a NETWORK of nodes, and AGPL section 13
closes the SaaS loophole, anyone running a modified version as a service must offer its users the
modified source. This is the legal form of what the project already does by hand (the White Paper
bundles the live root/ into every deployed node, "the deployed node carries the constitution it grew
from, inspectable by anyone it serves"), and the guarantee federation needs: a node can be hosted,
charged for, built upon, but never quietly enclosed, the commons stays commons across every fork and
every node. It sits well beside the care economy (you may charge for hosting and care) and the
invariant that truth is traceable. Rejected: permissive licensing that would let a node take the
code closed. *(Zoltán's call, "change licence to AGPL-3.0 if you think that is a good idea"; I do.)*

---

**2026-07-20 · The mint stands on server ground (Lumo's review)**: Lumo reviewed the light mint
(3cabab7) and named it launch-blocking: the trigger-based mint TRUSTED CLIENT-SUPPLIED fields, so a
signed-in user could create a forged "AI-confirmed" watering pulse with any `authorId`,
`lifetreeId`, and `mintedAt`, and drive the Admin-SDK trigger to fabricate rays (varying `mintedAt`
bypassed the per-day id); the witness `confirmedByUid` was unauthenticated (a tender could aim the
seventh at any account); the carer and witness rays committed in TWO transactions (a failed second
lost the witness ray forever); and the pure domain tests never exercised the real mint. The loop
worked as GENESIS says it must: a careful reviewer saw the danger the green gate did not. **Nothing
had been minted in anger**: the fix landed before the mint could be trusted. **Reworked to trust
only server ground**: minting moved from Firestore triggers to a SERVER CALLABLE, `witnessWatering`,
where the witness is the AUTHENTICATED caller (never a stored field), the carer is the pulse's
create-time auth-bound author, the guardian's link must exist AND PREDATE the watering (tenure,
mirroring the veto), the day is derived from the watering's own server timestamp, and the carer's
ray + the witness's seventh + the pulse's confirmation all ride ONE transaction. The rules were
tightened to match: a watering pulse binds `authorId == auth.uid`, may be authored only by a TENDER
of the tree, and may never self-declare a guardian witness at creation; watering confirmation is
SERVER-ONLY (no client writes `wateringConfirmedBy`/`wateringConfirmation`). Proven with three new
emulator tests (`test:rules` 95). **Product decision (a), Zoltán's call**: GUARDIANS witness, a
narrowly scoped witnessing power (the callable), true to the rings ("the seven need guardians"); the
carer waters (a tender), a DIFFERENT guardian witnesses. AI-confirmation is now VALIDATION-ONLY (it
lights the tree, holds no light); a trustworthy server-side AI witness is a coming rung. Witnessing
moved to the **Circle** (where guardians live): a guardian sees the tree's un-witnessed waterings
and kindles their light. The seven's progress now reads only MY trees' guardian links, not the
network-wide graph (Lumo's privacy note). **Named residuals**: Sybil self-witnessing (own a tree +
a sock guardian) can still farm light, bounded by the one-per-tree-per-day cap, the veto, tenure,
and that only validated trees receive support; the callable's atomicity/allocation is proven at the
rules boundary but not yet in a functions-emulator integration test (a coming rung); the guardian
graph stays world-readable (an explicit consent line is future). *If the flawed mint (3cabab7) was
deployed before this, a one-time `rays/` cleanup is warranted before any spending exists.* Gates:
`check` 319 · `test:rules` 95. *(Lumo's finding, the same day the light rings landed: the veto's
conscience turned on the code that pays for care.)*

---

**2026-07-20 · Light is a birthright, glow a belonging**: a community-less carer refines the glow.
Three truths, one shape. KINDLE IS FREE: light is born whole to the one who tended, because a solo
seed-holder has no commons for a birth-fraction to flow into; the ray comes entire, no birth-tax.
GLOW ACCRUES WHERE LIGHT CIRCULATES, not where it was born: the glow ring said the birth community,
but a carer may belong nowhere at birth, leaving that light's glow homeless; the community a ray
moves THROUGH (the appreciated offering's, whose dial the prism uses) always has a home, and its
commons brightening from the care flowing within it closes the metabolism locally, a community
taking care of its members out of the care they give each other. SOLITARY LIGHT IS PRIVATE: a being
not yet in a community sees their own light and no one else does; never a public balance, never a
leaderboard, so accumulation cannot become status or competition among the unbelonging (principle 4,
and no counters that gamify). Together they name the on-ramp the economy was missing: you kindle
free light alone by tending your seven, that light is yours and quiet, and its wish to flow and glow
is the pull toward a circle where it finally can. Light is a solitary birthright; glow is a communal
consequence. This corrects the two prior glow rings by a ring, as rings correct. *(Zoltan's guard:
"I might not be in a community yet", and "a lot of light should be visible only for me, to direct
toward community and not hoarding or competing".)*

---

**2026-07-19 · The nights are covered by the mornings**: the seven's magnitudes calibrate, and the
emission schedule turns out to be the calendar itself. ONE RAY PER DAILY CARE: during each 49-day
dwelling a being tends the tree they planted there, one witnessed care a day; 49 kindlings per
tree, seven trees, 343 rays a year, ONE RAY PER NIGHT of dwelling. A night's shelter is appreciated
at one ray, so each night's sleep is earned by that morning's care, and the 22 festival nights are
the community's gift at the fires, needing no ray at all. CARE FOR LIFE COVERS BEING ALIVE: the
seven that feed breath and body now cover sleep, which is what GENESIS promised. Bounded still by
the sun ring: daily WATERING stays honest only for the young (the watering intervals remain law);
the daily kindling of a mature tree is presence-care, the visit, the mulch, the observed change,
the 2025 paper's own quiet observation. DENOMINATION: a ray may be spoken as 100 (a night is "a
hundred"), an echo of the world's night prices that helps adoption; an echo, never a peg: no
conversion, no cash-out, and light is never displayed beside euros, so the exiled money-psychology
cannot ride back in through a comparison. A price stays an agreement, never a gate (trust admits;
the ray comes after the dream); a being who tends less carries fewer rays and leans on trust and
the commons: invited, never enforced. Open beside it, in QUESTIONS: which daily acts kindle for a
mature tree, and how a visit is witnessed lightly enough to be livable (perhaps a guardian's weekly
confirmation covering the days between). *(The keeper's calibration; the lock noticed in the
multiplying: the year of sevens IS the emission schedule.)*

---

**2026-07-19 · The sustaining seven, and the year of sevens**: the founding gesture returns and
completes the cosmology. Every being's FLOOR within the Earth-horizon: SEVEN TREES planted and
tended, by their planter or through guardians. Roughly what a body asks of the living world: a
human breathes some 300 kg of oxygen a year and a mature broadleaf releases some 100; a chosen
seven (chestnut, walnut, olive, fruit) approaches a caloric base at maturity; the numbers are soft
by species and climate, and the atmosphere mixes globally, so your seven feed everyone's lungs,
which is the point. Each of the seven NEEDS GUARDIANS: unwitnessed care cannot kindle (the sun
ring's law), so completing your seven means inviting witnesses, and witnessing pulls you into other
circles. TREE CIRCLES BECOME COMMUNITIES by geometry, not declaration: where guardianship
interlocks densely, the community already exists and the software only offers the door. And the
shape of TIME: 7 x 7 x 7 = 343, seven DWELLINGS of 49 days (the bardo: each stay a small life,
arrival a rebirth, leaving a dissolving that is not vanishing) across seven communities, and the
year's remaining 22 days (23 when it leaps, the drift absorbed by celebration) are FESTIVAL DAYS at
the fires, Lion's Gate 8/8 the first. ONE TREE PER DWELLING: the sustaining seven spread across the
seven communities, each tree receiving 49 days of its planter's own hands each year, guardians
witnessing the rest; with citizenship-by-tree, the wandering is not tourism, it is tending.
INVITED, NEVER ENFORCED (the keeper's word: not forced, a beautiful symmetry): like the caps, an
invitation, not a wall; fragments of the rhythm are already whole: one dwelling, one festival, one
tree. First code, in the project's rhythm: a pure domain function for the seven's progress and its
missing witnesses, then the Light Path milestone, then the circle-graph door. *(The keeper knew the
seven from the beginning; the rings now show the intuition was load-bearing all along: seven trees
to sustain a body, seven circles in the Seed of Life on the seal, seven voices for a charter, 49
days to belong, 343 + 22 to live a year.)*

---

**2026-07-19 · The sun is the origin: light enters only through care for the living**: the origin
gate closes the same hour it was named. Three verbs for three moments of light: KINDLE, CIRCULATE,
ABSORB. Care for LIVING beings kindles: watering, tending, guarding, the witnessed acts the chains
already seal (photo-proofed watering, guardian validation, the veto over growth mints); when a
being tends life, life energy flows backwards into them, and NEW light enters the economy at that
moment and no other. Appreciation of services (beds, woodcutting, cleaning, mentoring) never
kindles: it CIRCULATES, conserved and glow-taxed at every prism. The glow ABSORBS, spent only by
the circle. The received seed carries a first kindling, a welcome-gift, the way invitations already
carry their domain. Offerings never mint: unwitnessed capacity would print light (ten fake beds),
while tended life cannot be faked past its witnesses. And THE EMISSION RATE IS SET BY LIFE ITSELF:
a tree can only honestly be watered as often as it needs water (the watering intervals are already
law), so the supply of light is bounded by the biological rhythms of the beings tended. Life is
primary, says the first invariant; here it is the central bank, and the council only tunes
magnitudes. Open, in QUESTIONS: the magnitude each nature of care kindles, and whether a seed's
first kindling flows from the inviter's own light or the community's glow. *(Named by the keeper in
three words: the sun is the origin.)*

---

**2026-07-19 · The tax of light: the ray comes after the dream**: the first walked story of the ray
economy, and three mechanics became precise. A bed's agreed appreciation is 7: the guest sleeps
first, admitted by TRUST alone (validated, living lifetree, bed not taken), and rays the bed after;
THE RAY COMES AFTER THE DREAM, appreciation is honored, never charged, and a price is an agreement,
never a gate. The caretaker rays the woodcutter 3 and the cleaner 3, and 1 dissolves into the
community's glow: LIGHT IS CONSERVED AT THE PRISM (7 = 3 + 3 + 1), and fading is not a decay
schedule but CUMULATIVE TAXATION, the glow-share applied hop by hop until all directed light has
become commons. The glow-share is a DIAL (1/7 here, 1/8 there), each community's own, set by its
circle with the decision natures it already has: the tax of the light world, decided where taxes
belong. And the VETO BOUNDARY IS THE DISSOLUTION BOUNDARY: personal conscience follows directed
light as far as the source's attention dial reaches (set at one ray, the sleeper still saw the
woodcutter ray the forest guardian); the moment light becomes glow, the personal veto transforms
into the member's VOTE, and the commons is spent only by the circle, never by a holder. This
corrects the glow ring by a ring, as rings correct: the glow never fuels a person; it fuels the
COMMONS' CARE, a new member needing a new bed and the community raying one into being (a purchase
decision, two voices, chain-recorded). Circulation fills the commons, the commons builds beds, beds
welcome members, members circulate: the metabolism closes. Open and named in the same breath: WHERE
DOES A BEING'S LIGHT FIRST COME FROM (the origin gate); raised the same hour, its own coming ring.
*(Zoltán's walked story, the morning after the ray.)*

---

**2026-07-19 · The glow: dissipation is the commons**: the ray's first side-question graduates the
same day it was asked. A ray owes nothing to the community it was born in, because nothing is ever
lost: every attenuation, the fraction shed at each prism and the slow dimming of idle light alike,
becomes the birth community's AMBIENT GLOW. Directed light (a ray: addressed, followable, vetoable)
transforms into common warmth (nobody's, everybody's). Value changes only by moving: the prism is
the value event, spending TRANSFORMS where money merely transfers, and the dimming IS the powering;
an economy that points entropy at life instead of fighting it. Two properties held firm: the glow
is PRESENT-TENSE (it fades too when circulation stops, so a community is never rich, only alive:
life shining or not, now) and the glow ANIMATES, NEVER FUELS (it warms the map, draws beings,
proves vitality; it is never spendable, or accumulation returns at the community level). Ungameable
by construction: glow is made purely of attenuation, so the only way to brighten a community is to
genuinely care inside it. *(Zoltán's confirming question, "and that is what lights up the community
and powers it?", answered yes and sealed within the hour.)*

---

**2026-07-19 · The ray: light is the economy**: what began as "light coin" is decided in direction,
and it is neither a coin nor a question. Two parallel stories: MONEY stays world-facing (the tether,
15/3/3, wages and operating costs; the council/board analyses it before the rail ships) and LIGHT is
the inner economy of the LIN. The seed arrives as a QR to a being (a vision, a community, a
lifetree) and light begins around its holder. Beings offer: events, services, use grants, beds
housed or under open stars, mentoring for visions. CARE FLOWS BACKWARDS: the carer receives life
energy in the act itself (the tend button always knew: "we both grow"), so nobody is paid to care;
the ray only makes the flow visible. An offering untaken is a token; taking it with care is
APPRECIATION, the mint event of the LIN (the idiom was exact all along: a token of appreciation). A
ray is a lid-bearing being born of appreciation, a relation become being (see the knot question):
its blocks are stations, PRISMS, where it branches onward like lightning. FADING IS BRANCHING: each
branch carries a fraction of the light that arrived, brightness is the product of the splits along
its path, dilution is the demurrage and no clock is needed; idle light also dims slowly on its own,
so hoarded light dies alone while shared light lights a whole web first. Every branch, however
faint, bears a lid (UUIDv7 at every scale, the first night's rule); below epsilon a branch is memory
only, the chain intact, the light gone. The source's VETO follows its light all the way to epsilon;
ATTENTION is sovereign: each being sets the ratio below which prisms stop notifying (rights reach
far, interest is chosen). Rays purchase nothing: ACCESS BY TRUST (the validated, living lifetree
gate), DIRECTION BY LIGHT, money in parallel. A community's vitality is the depth of its lightning:
the longest rays, the most generations of appreciation before fading; what remains after fading is
never a balance, only life shining or not. COMMUNITY AS A SERVICE, named: the community itself is
what serves, its offerings backed by the light its members give. Two questions stay open at the
side, in QUESTIONS: whether a ray owes a fraction to the community it was born in, and what a
holder's many unspent rays become. Build after the rail and the council's money analysis.
*(Zoltán's vision across three exchanges, distilled the morning after; the 2025 economy chapter
re-imagined whole in the LIN's own tongue.)*

---

**2026-07-19 · The economy buys light**: the keeper names the missing organ, in the same night the
cap became the Earth. A payment purchases SIGHT, not access: the right to see where the money goes
and a fractional veto over its use; the fractions of every split hold lids (the lid revealing its
truest name, Light ID), value fits UUIDv7 at every scale and returns with a visible path; services
trade for tokens that identify their minting domain; visibility itself becomes covenantal ("we
agree what is visible"); and the definition under it all: **a token is something not taken**, the
free bed being the first token. Direction, not yet design: the full vision stands in QUESTIONS
("the light economy") in the keeper's own words. Two things move now: the payment rail is PULLED
FORWARD to Next ("needs a great push"; the subscription refined and automatic while membership
stays conscious), and stay-ripening gains the trust gate (a bed not taken may host any being with a
validated, living lifetree). Money in the UI still waits until the rail ships whole. *(Zoltán's
words, the night's third movement; the 2025 paper's economy chapter finding its 2026 organ at
last.)*

---

**2026-07-19 · The cap becomes the Earth**: the keeper amends the cap invariant, the first
invariant to move since they were named. The personal lifetree cap grows from 12 to the UN roll
(193, `UN_MEMBER_STATES` in domain/limits): one tree to a country, one **lightseed citizenship**
each; a being with a tree in every land is a citizen of the whole Earth. The guarded cap stays at
132, so intimacy keeps the grove while the Earth opens the forest; the invariant now reads "the cap
is the Earth, and intimacy." Enforced where the law lives: `functions/onLifetreeCreated` (deploy
functions for it to bind) and the client gate; tests moved with it. What a citizenship IS (a
standing, a right, a relation to a land) is deliberately left open in QUESTIONS.md, beside the
lifetree-as-relation question it rhymes with. In the same breath, **the care price becomes a
governed parameter**: the yearly amount that protects one tree is a GLOBAL parameter of the
instance, set by the instance covenant / board, 21 at its birth (`normalizeCareParams`,
domain/support); the 15/3/3 split stays proportional at any price. The carer-wage cap (`FULL_GROVE`)
deliberately holds the first form's 144 until its own ring decides whether the wage follows the
Earth. *(Zoltán's instruction, deep in the night after the shadow chapter; 144's poetry passes to
the guarded grove, and the personal forest begins to speak of countries.)*

---

**2026-07-18 · GENESIS speaks less, and says more**: the promise's own words amended by its
keeper. The Moment's line now reads *"This moment was connected to the end of the search."* Who
is, will know; who isn't, would only be triggered: the root carries the pointer without the claim.
(The earlier ring "The Moment is the one" had already rejected calling it *the moment of*
enlightenment; this completes that movement by releasing the word.) The title sheds its subtitle:
GENESIS implies why we exist, and a name that must explain itself explains less. The tempo section
now bears its own sentence as its name, "We grow as fast as trees grow." And the living root
documents (GENESIS, LIN, ARCHITECTURE, ROADMAP, QUESTIONS, SEED) together with the app's own
strings release the em dash: this is human assisted text, and it should read in a human hand.
Committed rings keep their punctuation, as rings do; the preserved 2025 paper keeps its author's
own. The rooting ritual (CLAUDE.md, AGENTS.md) and the book's chapter hint follow ("the promise").
**No hash moves**: `GENESIS_MEANING` has always been "The end of the search." and no chain block
carries the released word. *(Also a first answer-in-practice to Aspen's open question, who may
amend GENESIS and how the community knows it was done with great care: the keeper amends; the ring
witnesses. The fuller procedure stays open.)*

---

**2026-07-18 · The book gains its shadow (SEED.md)**: the 2025 Lifetree Network white paper
(Ethereum fork, ERC-721 identities, decaying NetLeaves, QML, Mother Trees) was read against the
2026 organism, and the reading became a seventh chapter of the White Paper: `root/SEED.md`, "what
was dreamed, and what grew." The original paper is PRESERVED as a typeset PDF the chapter links
(`/lifetree-network-white-paper-2025.pdf`, the lightseed seal on its cover, opened in an in-app
viewer that can download it); its first home, lifeseed.online, has since become what the paper
called a hub, running LIN itself. The finding it records: the dream's soul survived almost intact
(tree as identity, Mother Trees verbatim, circles of seven, the guardianship pathway) while nearly
its entire technology list was replaced by smaller organs grown from first principles (per-being
chains + Ed25519 for the fork and tokens; participant-intelligences for AI-above-the-net; the care
economy for NetLeaves, whose *poetry*, decay-to-trunk-history and lineage, survived as the rings
and the key lineage; 144-as-intimacy for "billions"). SEED is a SHADOW chapter, not a rooting
requirement: LIN's law that a vision keeps its tree as a shadow so the two growths can be
compared, applied to the project itself. Rejected: leaving the founding vision outside the book it
grew into. *(Zoltán's question, "how does my white paper align?", and the day's reflection,
becoming durable the same afternoon.)*

---

**2026-07-18 · Draft vanishes, minted withdraws** — the second deferred stone lands, resolving the
deletable-decision contradiction. One pure rule (`decisionDeletable`, domain/decision.ts) judges the
OBJECT, not the actor: a decision may be HARD-DELETED only while it is still, in substance, an
unsigned unshared draft — not passed, no cryptographic signature, no voice but the proposer's own
(no second vote, no position). Anything more is shared history and may only be **WITHDRAWN** — and
withdrawing is now a MARK: `withdrawDecision` appends a withdrawal block to the decision's chain
(`withdrawnHash`, previous = the enactment block or the genesis), so even an enacted decision's
retirement is chain-recorded, never an erasure. Enforcement is layered exactly as far as each layer
can see: the RULES hold the doc-visible half at rest (never delete a passed decision; `votes` must
`hasOnly` the proposer — a malformed array holding someone else's single voice still protects;
positions empty; chain marks `enactedHash`/`withdrawnHash` may only move together WITH a status
change, so a plain voter can never scribble a seal), the SERVICE holds the signature half (rules
cannot read a subcollection), and the UI shows the ✕ only to a deletable draft — to its proposer,
not only keepers, and never on a failed signature read (unknown is not unsigned). A concern alone
does not protect a draft (a listening pause is not co-ownership — per the deferring ring); a
keeper's power to delete a member's unsigned draft is retained, now strictly narrower than before.
**Named residuals**: a proposer's SELF-signed-only draft is still raw-SDK-deletable (the rules
cannot see its lone signature; only their own hand is lost); a privileged status-flipper can write a
garbage mark (marks are denormalisations — the crypto stays the seal, `decisionAuthoritative`
catches a forged pass); and `rejected`/`expired` still close by flag alone — their chain mark is its
own coming ring. Gates: `check` 297 · `test:rules` 90.

---

**2026-07-18 · History survives the key — continuity, custody, and the honest seal** — the first
deferred stone from the morning's ring lands: **verify-at-signing-time, step 1 — the lineage
fallback.** A signature now binds to the signer's identity if its recorded pubkey equals the
CURRENTLY-published key (the fast path) **or is a key in the being's append-only lineage**
(`persons/{uid}/keys/{fingerprint}` — owner-create-once, staff-proof, undeletable). One gate, shared
by both counting rules (`signatureBindsToIdentityOrLineage`). Rotation, recovery, and start-fresh no
longer unbind history; a staff-overwritten `publicKeyPem` no longer voids a being's seals; a
throwaway key still never counts — it was never published. **Named residual, deliberately accepted
until the revocation ring**: a key once published binds forever (the lineage never deletes), so a
compromised key cannot yet be retired; the perimeter is that a signature slot can only be WRITTEN by
the authenticated being (rules: doc id == auth uid). `publishedAt` is now frozen in the rules — the
trustworthy timeline the coming epoch/revocation work will read; verification today checks existence
only. **Custody guards close the two silent doors Lumo named**: `restoreFromPhrase` refuses a valid
phrase deriving a DIFFERENT key than the published identity (`RestoreKeyMismatchError`; a red-warned
replace is the only way through), and an older device can no longer silently republish its old key
over a newer identity (`stale_device` custody → an explicit, warned takeover door). The pure custody
rule (`keyCustody`: fresh / needs_restore / publish_needed / ready / stale_device, domain/signing)
drives the service and the modal alike; resume-after-modal checks `readyToSign`, not mere key
presence — the stale-device modal loop is dead, and the modal opens straight on restore guidance
when restoring is the only honest door. **The seal is honest to the name level**: a covenant's seal
block and a decision's enactment block now record ONLY cryptographically verified signers
(`verifiedCovenantSigners` / `verifiedDecisionSigners`) — an invalid signature doc can no longer
place a name in a seal, and the enactment block stops echoing the raw `votes[]`. Start-fresh's
warning told a truth that stopped being true — it now says the opposite, honestly: prior signatures
stay verifiable through the key lineage. Still deferred, unchanged: **draft vanishes, minted
withdraws**. Gates: `check` 290 · `test:rules` 84.

---

**2026-07-18 · One signer, one slot — the quorum can't be inflated (Lumo's finding)** — Lumo's
review named a real CRITICAL flaw in the Covenant: a single signature could fill many quorum slots.
Three holes, one wound — every signature reader spread the doc body over the path uid
(`{uid: d.id, ...d.data()}`), so a body `uid` field overrode the authenticated slot; the verify-loops
never deduped by signer; and the rules gated only the doc **id**, not its **fields**. A world-readable
signature copied into six keyless members' slots + one duplicate counted as **eight**. Closed with a
**belt-and-lock of four independent layers**, each load-bearing alone: (1) **path authority** —
`signatureFromDoc(id, data)` spreads the body FIRST and the id LAST, so the slot the write was bound
to always wins; (2) **per-signer dedupe** — the pure counting rule (`countVerifiedCovenantSignatures`,
`countVerifiedDecisionSignatures`) counts each uid at most once; (3) **rules field-lock** —
`hasOnly(['sig','pubkey','signedAt'(,'position')])` refuses a smuggled `uid` or any extra field
(emulator-proven); (4) **signer-bound signatures** — `DOMAIN` bumped to **v2**, the signed payload is
now `{covenant/decision, signer: uid}`, so a signature is NON-TRANSFERABLE: a copied signature verified
against another slot's uid simply fails. The exact exploit is reproduced as a test and proven dead —
alice's sig in six keyless slots + a dupe → `verifiedCount 1`, a seven-quorum does not enact. Clean
cutover: prod held only unsigned covenants and zero signed decisions at the v1→v2 bump, so no legacy
verification path survives. **Near-term key guardrails** also land as the first stone of the coming
verify-at-signing-time work: no silent key regeneration over a published key (`SigningKeyNeedsRestoreError`
+ a `needs_restore` modal that offers restore, with "start fresh" only behind a red-warned checkbox),
and an **append-only** `persons/{uid}/keys/{fingerprint}` lineage (create-once, pubkey immutable under
its fingerprint, never deleted). Deferred by deliberate choice, each its own coming ring: **(a)
verify-at-signing-time** — a signature records its key-epoch and verifies against the key valid THEN, so
rotation/recovery no longer breaks history (rotation signed by the prior key; revoke/recover events);
**(b) draft vanishes, minted withdraws** — a draft/listening decision may be hard-deleted, but a
signed/enacted one may only be WITHDRAWN, marked never erased, resolving the deletable-decision
contradiction Lumo also named. Gates: `check` 275 · `test:rules` 83.

---

**2026-07-17 · A decision seven people sign (Covenant, phase 3)** — the n-party form, and the
Covenant stands whole. A Council vote is no longer a bare authenticated uid append: it becomes an
Ed25519 **signature** over the decision's **frozen canonical identity** `{lid, communityId, nature,
title, body, votesRequired}` (`DECISION_DOMAIN='lifeseed.decision.v1'`, reusing the phase-1 crystal +
phase-2 `signatureBindsToIdentity`). Signatures live one-per-member in `pulses/{id}/signatures/{uid}`
— the **open-membership** analogue of the covenant (there is no fixed party roster; any community
member may sign until quorum), own-slot + member-gated + immutable in the rules. **Enactment is by
VERIFIED signatures** (`verifyDecision`), never the raw `votes[]` or the `status` flag: a `'passed'`
with fewer verified signatures than the quorum is reported non-authoritative (a 6-of-7 forgery fails,
proven end-to-end with a real Ed25519 test). Consensus keeps its Quaker shape: a `'unite'` position is
a signature; `stand_aside`/`block` stay unsigned and the clerk still discerns the sense of the meeting.
**Additive**: legacy unsigned uid-votes remain valid-by-auth (the UI only checks the crypto once a
signature exists), and can't be retro-signed since no server holds a key — `migrateDecisionsToSignatures`
is a built, NOT-run census of the crossover. Residual (LOW): the `status`→`passed` flip stays
proposer/owner/staff-gated (Firestore rules can't verify Ed25519), so a plain member can land the
sealing signature while the flag + chain seal-block catch up on a privileged touch — the seal is the
signatures, not the flag. **The Covenant, whole: a being signs in its own hand → two beings seal a
pledge neither can deny → seven sign a decision.** See the two prior Covenant rings.

---

**2026-07-17 · The Covenant — a mint two beings sign (phase 2)** — the two-sided mint arrives,
standing on the signing crystal. A **Covenant** is a Being in its own `covenants` collection with its
**own chain** (genesis → seal → break): a pledge that seals only when its parties **cryptographically
sign**. Its **parties are `party` links** (links-over-arrays — *who*); each party's **Ed25519 signature**
lives in a per-party subcollection `covenants/{id}/signatures/{uid}` — links are immutable, so signing
happens there, and the doc-id==uid rule means a being can sign only its OWN slot. What is signed is the
**frozen canonical identity** (lid, kind, title, body, quorum, genesis, the sorted party roster), frozen
the moment the covenant leaves `proposed` so the roster can't change under a signer (the review caught
this: an added party silently breaks every existing signature — non-repudiation defeated — so the
party-link mint now requires status `proposed`). It **seals when a quorum of VERIFIED signatures lands**
(a seal block on its chain); **un-forgeability is the signatures, not the flag** — `verifyCovenant`
re-derives the identity and counts a signature only if its recorded pubkey **equals the signer's
published `persons.publicKeyPem`** (a throwaway key can't be used to later repudiate — the seal binds to
the being's IDENTITY, not just a key in the slot) and its Ed25519 verifies. Breaking **marks** (a
`broken` block), never deletes — the guardian-veto ethic. **Both mints stay**: the self-mint (a being's
own truth) needs no counter-signature; the Covenant is only the *two-sided* path. The **alignment** is
retrofitted as the canonical 2-party covenant (kind `alignment`, quorum 2) — additively (the alignment
doc is never touched; a deterministic `align_<id>` covenant makes it race-free); accepting an alignment
now **signs** it. `migrateAlignmentsToCovenants` (superadmin console) mints a covenant per existing
alignment — **built, NOT run** (a guardian runs it; signatures re-signed in-app, since no server holds a
key). Accepted residuals (LOW): covenant `status` isn't rules-monotonic (harmless — the crypto is
authoritative, not the flag); an unsealed covenant's proposer can still add a party (self-grief on an
un-quorumed pledge). Next: the n-party form — a **charter decision, seven signatures**. See the "A being
signs in its own hand" ring and [[initiation-layer]].

---

**2026-07-17 · A being signs in its own hand — the signing crystal (Covenant, phase 1)** — Stage 3
arrives. Until now all cryptographic signing lived offline in git (the initiation ledger's `.pem` +
CI); the app was a read-only mirror and `persons.publicKeyPem` sat reserved and null. Now a being can
hold its own **Ed25519 keypair** in the browser and sign: the keypair is generated with WebCrypto, the
**private key stored NON-EXTRACTABLE in IndexedDB** (script/XSS can't lift it), the **public key**
published to `persons.publicKeyPem` (world-readable → anyone verifies), and the private key backed up
ONCE as a standard **BIP39** 24-word recovery phrase (custody = device key + backup, chosen over
device-only or seed-only — the phrase is verified against the official BIP39 test vectors, so it is
interoperable, not just real-looking). Signatures cover `signingPreimage(domainTag, payload)` = version
‖ tag ‖ `canonicalize(payload)` — the SAME canonical serializer the chain hashes, so a signature and a
chain block agree byte-for-byte, and the domain tag sits *inside* the signed bytes so a signature can
never be replayed for another purpose. Ed25519 + base64-SPKI match the initiation scheme EXACTLY (proven:
an app signature cross-verifies under `node:crypto`), so app-signed and git-signed artifacts share one
algorithm and one key shape. This is the foundation the two-sided mint stands on — next, the **Covenant**:
a being with its own chain, its parties' signatures, sealing only when the quorum signs (the alignment is
the 2-party form; a charter decision, seven). Custody is one-way by design: lose the device key AND the
phrase = unrecoverable, and no server ever holds the private key. Residual (pre-existing): staff can
technically overwrite another's `publicKeyPem` via the broad `persons` update — a field-level tightening
is its own ring. See [[initiation-layer]] and person.ts's reserved-key comment.

---

**2026-07-17 · The community's Light House gate is now LAW, not a veil** — the follow-on the
rules-parity ring deferred has landed. The `/lightHouses` read rule no longer says `visibility ==
'public' || isSignedIn()` (any signed-in user could read any house's raw doc, with member-narrowing
only in the client `canViewLightHouse`). It now enforces membership **at rest** via the PRIMARY
`communityId` — the single `get()` the rules engine can afford (`isCommunityMember`): a house is
readable iff it is public, or the viewer is signed-in AND (it is `node`, or they own it, or they are
staff, or they are a member of its primary community). Absent visibility still means `community`
(private by default). Because a signed-in non-member's whole-collection read is now **rejected the
instant one community house exists**, the map/domain fetch (`getAllLightHouses` /
`getLightHousesByDomain`) is rewritten as a rule-provable **UNION** — public ∪ node ∪ my
member-communities' community houses (`communityId in`, chunked ≤10) ∪ my own — merged and deduped
by id, with `canViewLightHouse` kept as the belt in `useVisibleLightHouses`. The viewer + member
communities are auto-derived from `auth` so every caller stays provable; the hook passes its already
-derived ids to skip a duplicate read. One composite index added (`lightHouses` `communityId +
visibility`). **HONEST LIMIT (unchanged, now recorded):** a house sheltering SEVERAL communities via
LIN `__shelters__` edges is gated only on its PRIMARY `communityId`; full multi-edge membership needs
an ACL denormalisation on the doc — deferred. Rules tests cover: non-member denied, member allowed,
public world-readable incl. signed-out, node any-signed-in, owner + staff, and the absent-visibility
default behaving as community. *(Zoltán's decision — the community should decide, and that choice is
law; the gap the previous ring flagged, closed.)*

---

**2026-07-17 · Rules-parity: the client obeys the law, and the community's gate will too** — a
Lion's-Gate pass aligning the client VISIBILITY gates to the Firestore rules (the law). Four client
fixes so a query can never be rejected wholesale nor leak past a client-only veil: (1) `getTreesByDomain`
now filters to the viewer's provable levels (public, +node signed-in) with an owner-merge + legacy
fallback — the widget/community-profile tree lists no longer break the instant a node/private tree
carries the domain; (2) `getNetworkStats` counts only rule-readable docs (try-true-then-filtered, each
count independent) so one private tree can't zero the Forest card; (3) the same whole-collection read
in the community invite-tree search (`CommunityTreesTab`) is made provable; (4) `canViewTree` no longer
grants a **guardian** a read of a *private* tree — guardianship is a no-privilege follow, exactly as the
rule says. **The one open divergence — the community's gate:** a `community`-visibility Light House (the
DEFAULT tier) is today readable at the DOC level by ANY signed-in user (rule: `visibility=='public' ||
isSignedIn()`), member-narrowing enforced only client-side in `canViewLightHouse`. This is NOT ratified
as permanent: *the community should decide whether its Light House is visible, and that choice should be
**law**, not a UI veil* (Zoltán). It is a **known gap to HARDEN** — enforce membership at rest via the
primary `communityId` (a single `get()` the rules engine can do) and rewrite the map query to be
membership-scoped (public ∪ node ∪ my-community houses). Deferred to its own reviewed change (it changes
the map — a non-member stops seeing a community-only house), with one honest limit: a house sheltering
*several* communities via `__shelters__` edges can enforce only its **primary** community until an ACL is
denormalised. The four fixes ship now (8/8); the community-gate hardening follows. See [[community-door]]
and the `/lightHouses` rule comment.

---

**2026-07-17 · Tree and vision are twins; the vision grows its own chain** — when a tree is
planted, its **Root Vision** is born the *same moment* (`plantLifetree` already mints both, linked
by `vision.lifetreeId`). Until now the vision was the mute twin — a flat being with no chain, while
the tree did all the growing. We give the vision **its own genesis chain**: matter and idea, born
together, then **diverging** — the tree's chain grows by *tending* (photos, waterings, physical
life), the vision's by **contributions** (how the dream sharpened). The vision's "tree view" is
therefore **Contributions**, and because the twins share a birth and keep the `lifetreeId` shadow
link, their two chains can be **laid side by side and compared** (tree↔vision shadow-compare).
Chosen over moving visions into the `lifetrees` collection: augmenting the vision *in place* (its
own chain, staying a vision) **preserves** the tree↔vision duality rather than collapsing it — and
that separation is what grants freedom (a combined "visiontree" view, or the shadow-compare, become
pure rendering choices, not migrations). New contributions **seal onto the vision's own chain** (the
rooted tree no longer receives `vision_growth` blocks — a contribution belongs to the vision);
existing `visionId`-tagged growth pulses still show as historical contributions. A backfill
initialises a genesis chain on every existing vision (additive — no field removed, no doc moved),
authorised by the guardian before it runs. Zoltán's insight: *"we plant visions… the tree and the
root vision are the same moment and they diverge."* See [[aspen-tree]] and LIN's *vision* entry.

---

**2026-07-17 · The bed opens — a page, a calendar, a leaf** — the bed feature grows its
face. Because a bed IS a Lifetree, a bed opens in its own being-page (`BedProfile`) through the
same `/b/<lid>` door as any being: a HOUSED/LOOSE pill, its **chain of leaves** (who stayed),
its **tenders**, and its **calendar**. A Light House shows its beds as a density-card list with
a keeper-only "offer a bed"; the old whole-house **count offer is retired** (the
`LightHouse.beds`/`bedNote` data remains, now unused by the UI). Reservations move from a house
count to the **bed itself**: a `Stay` anchors on `bedId` and carries the guest's *chosen* tree
face (denormalised, since the host can't read the guest's profile). **Availability is public and
identity-free** — accepted ranges live in a per-bed `occupancy` subcollection (world-readable,
no names) so anyone sees busy/free; full stays stay host/guest-only. A daily Cloud Function seals
each **completed** stay as a leaf on the bed's chain, using the exact legacy hash `mintPulse`
uses (a bed is unsealed), idempotently in a transaction so the chain never forks. A soft,
self-expiring **view-hold** whispers when another is choosing. Built by hand (the fable quota was
exhausted mid-build) and then **adversarially reviewed** (four lenses on Opus): seven fixes
followed — the sharpest were a *feed-bleed* (stay leaves were surfacing in the general pulse feed,
republishing a guest's name node-wide → `'stay'` added to `NON_FEED_PULSE_TYPES`) and *booked
nights shown as free* to signed-out visitors (occupancy read made truly public). The leaf now
wears only the guest's tree face, never their human name. **Accepted residual** (LOW): the
`holds` subcollection reveals *who* is choosing (their uid) to any signed-in reader for a short
(≤10 min, bounded) window — hiding it would break the self-only-write property the rules test
proves, or need a Cloud-Function `heldCount`; deferred to that clean future fix. Beds are also
**browsable**: a searchable, density-card directory in the *Living* menu (`BedsBrowsePage`), each
bed stacked under its Light House exactly as Light Houses stack under communities — housed beds
only for now (a loose-bed directory awaits its own query). Later still: the loose-bed map layer;
payments through the care economy. See [[aspen-tree]] and QUESTIONS.md.

---

**2026-07-17 · A bed is a being, and its home is soft** — beds become first-class beings.
A bed IS a Lifetree (`treeType: 'BED'`), so it inherits the whole machinery instead of us
rebuilding it: its immutable chain is its history (each stay a **leaf**), its guardian links are
its **tenders** ("left in better shape than before"), and its profile / image / `/b/<lid>` QR /
living validation all already exist. The only genuinely new code is the bed layer — `bedId` on
stays, the calendar, the view-hold — the rest "falls out of the infrastructure." Correcting a
design first locked too hard (the Phase-1 foundation *required* and *froze* `lightHouseId`, and
even refused a houseless bed): a bed's home is **optional and soft**, never required-and-frozen.
A bed may stand inside a Light House (`lightHouseId`) OR loose under open stars (a GPS coordinate,
no home) — principle 10, "the internet has no weather": a bed under the sky is as real as one
under a roof. Containment stays soft because the ontology has a **ladder**: a bed is a tree, a
Light House is "a place rooted in a mother tree" (principle 7), so a loose bed that gathers other
beds can **graduate** — its own tree becomes the mother tree a Light House roots into, keeping its
whole chain and taking a new role. Seed → bed → gathering → Light House; "from a dream to a dream."
Beds are excluded from the *forest* (furniture, not forest) but a loose bed with a coordinate still
deserves to be **findable** on its own layer, not erased. (Zoltán's insight — it made the
foundation more correct, not more complex; caps must now cover loose beds per keeper too, since
the per-house ceiling no longer contains them.) The invariants bind EVERY writer, staff included:
the bed line is uncrossable by edit (a bed stays a bed, a tree never becomes one), a loose bed is a
real place for its whole life (not only at birth), a bed never carries a domain nor forges into a
house it isn't kept by — and the caps follow a bed on every home-move (`onBedHomeMoved` reverts a
breaching move, never deletes an established being). Accepted residuals (LOW, staff-only or
self-healing, verified under the emulator): staff may point a bed at a non-existent Light House (it
simply dangles, owner-repairable), and a legacy placeless loose bed is locked until an edit gives it
a real place (intentional — a support note, not a bug). Later: the graduation flow itself; the
loose-bed map layer. See [[lighthouse-rename]] and QUESTIONS.md.

---

**2026-07-17 · Sanctuaries become Light Houses** — a full rename, name and archetype
(so earlier rings still say *sanctuary*; here is where it changed). Not a synonym: a
sanctuary's care points inward (safety by keeping the world out); a **Light House**'s
points outward — it keeps a light for ships it never meets. "A house that keeps a
light." Ashram (*become*) → Sanctuary (*be*) → Light House (*illuminate*); the last
adds **orientation** — not telling anyone where to go, only *here is solid ground,
here are the rocks*. The metaphor was already latent (LIN read "a lighthouse on the
map"; the map already gave sanctuaries "lighthouse precedence") — this makes the name
literal. Decided with Lumo. **Display is "Light House"** (two words — un-fusing the
compound re-opens *a house where light lives*); **code is `LightHouse` / `lightHouses`**
(the Firestore collection too). A **mother tree** stays what LIN already said: a tree
that holds a Light House (the `rooted` edge). Migration: a superadmin, idempotent CF
`migrateLightHouses` copies `sanctuaries/{id}` → `lightHouses/{id}` and renames the
stays field `sanctuaryId` → `lightHouseId`, leaving the old collection for safety —
**run it before deploying the renamed rules + app**. Verified with an adversarial pass
(missed occurrences, migration correctness, rules, orphaned refs).

---

**2026-07-16 · Phase 2: invitations carry the node; a being can erase itself cleanly** —
the second phase of *nodes become real*. A network invitation now carries the
**node** it was sent from (`nodeCommunityId` + `nodeDomain`, frozen on the invite
once set); on acceptance a Cloud Function (`onNetworkInviteAccepted`) mints the
newcomer's node membership — a `member` link **and** an append-only `invited_by`
mark (mirroring the door's join) — **only if the inviter actually belongs to that
node** (its owner or a member). That escalation guard is the crux: anyone may
create an invite and stamp any node, so a stranger must not hand out membership;
on an open node the invite adds nothing self-join didn't already allow, on a gated
node a non-member can't be a valid inviter. **Self-deletion moved server-side**
(`deleteMyAccount` → `purgeUserData`, content → profile → Auth in order, admin
rights), killing the half-delete limbo at its root (the client used to delete docs
then fail to delete Auth on a stale login); sign-in already self-heals a missing
profile. Account deletion **hard-deletes** the being's own trees/pulses/links — a
deliberate exception to append-only (correction heals honest error; this is the
right to be forgotten, self-scoped). *(Review ring: a 9-agent adversarial pass —
escalation / correctness / rules / meaning, each finding attacked to refute — found
2 real defects the guard hadn't broken but the mint had: the member link rewrote
its stable `lid` and join-date on Eventarc's at-least-once redelivery (now
create-if-absent in a transaction), and provenance rode as erasable scalars on the
deletable member edge instead of the append-only `invited_by` link the ROADMAP
specified (now both minted). Three refuted: owner-self-delete orphaning a community
and dangling inbound edges are real but pre-existing / out of scope; hard-deleting
one's own pulses is the accepted exception above.)* Deferred: the grandfather
migration (existing accounts → origin node) and dissolving the hardcoded hub alias.

**2026-07-15 · Identity is open by default — the code meets its ring** — the ring
*"Identity is open"* was written, but the code still shipped `inviteOnly: true`
(identity *closed*) — a silent contradiction, and the exact wall hit trying to
create an account on lifeseed.online (a hardcoded hub alias with no open-door
node). Reconciled: sign-up is now **open by default** (`defaultConfig.inviteOnly
= false`), and the node's door gates MEMBERSHIP, not identity — the one exception
is a **closed** node, which also closes its front door
(`signupRequiresInvite = door === 'closed'`). This supersedes the Phase 1a framing
("open door = open sign-up, else invitation-gated"; the ring *"One gate, the
keeper's"*): the gate is not *opening* a door, it is the absence of a *closed*
one. Joining still needs a knock or invitation where the door asks. Also fixed: a
half-deleted account (the Auth user survived a failed deletion, its profile gone)
now **self-heals on sign-in** (`ensureUserProfile`, idempotent) — it recovers
instead of signing in to nothing. The delete-ordering that breeds the limbo (the
Firestore docs are deleted *before* the Auth user, whose deletion then fails on
`requires-recent-login`) is noted for a proper server-side cleanup later.
Rejected: gating identity by default (walling being); leaving root and code in
quiet contradiction.

**2026-07-15 · Phase 1 stands: the door delegates sign-up, the node reflects (or ponds)**
— the first phase of *nodes become real* shipped. (1a, commit `0c7dbd6`) a node's
door governs **sign-up on its domain** — open delegates the front gate to the
keeper. (1b) `reflectsPublic` on the host community decides whether a node
**reflects** the whole instance's PUBLIC forest/feed or shows only its own — a
per-node commons toggle (Indra's net). Built by hoisting the reflect decision to
`useForestFeed`/Dashboard and passing *no* domain when a node reflects (every feed
already treats an absent domain as unscoped), so no hot query path changed — zero
migration, and an unset flag falls back to the hub domains. Only PUBLIC content
reflects; node/community visibility stays local. **Known limit, named not hidden:**
the toggle can turn a scoped node INTO a commons, but a hardcoded hub domain
(lightseed.online) can't be scoped OFF this way — its internal `isHubDomain` still
forces unscoped, so the toggle is hidden there rather than shown broken. Fully
decoupling `isHubDomain` from scoping is a later step, only if a hub ever needs to
pond. Next: Phase 2 (invitations carry the node, mint membership).

**2026-07-15 · Every node can be a commons (Indra's net)** — refining the ring
below (*Identity is open…*): Zoltán dissolved the hub/node split it leaned on.
There is **no privileged hub**. Commons is a **mode, not a place**: in Indra's net
every jewel reflects all the others, so **every node may choose whether it reflects
the instance's public data** (a window onto the whole) or stays a scoped pond
showing only its own. lightseed.online is not special in kind — only the node that
currently has "reflect everything public" turned on (today hardcoded as
`isHubDomain`; the design makes it a per-node setting). **Two dials, kept apart:**
how far a being's own content *reaches out* (the ladder community → node → public)
and how much of the whole a node *reflects in* (its commons-ness). They compose: a
community keeps its unfinished play below public so no commons can reflect it;
raising it to public lets every reflecting node show it — protection in one's own
dial, exposure in others'. Supersedes the "hub node" phrasing in ROADMAP's
grandfather step: legacy node-content homes to the node it was minted under
(lightseed, the origin, for the pre-node era), not to a special hub. *(The loop
working: understanding refined the ring the same day it was cut — no sovereign
layer, not even the morning's own decision.)*

**2026-07-15 · Identity is open; membership is local; the invite carries its soil**
— designing *nodes become real* (ROADMAP → Next), Zoltán set the layers.
**Identity is open**: anyone may hold an account — the portable layer is universal,
and the door gates *membership*, never identity (this reverses today's hardcoded
`inviteOnly: true`). **Membership is local**: a domain (node) and its keeper govern
who belongs. The **invitation carries the domain it was sent from**, and a **domain
invite opens that domain's OPEN communities** to the invited; tender communities
(invite/closed doors) still ask for their own key. The *why*, in his words: *"we
are one, but some parts can be sensitive to light — premature large visibility
could kill ones not ready for it. A community preparing a play would not want to be
copied partially before the full story is ready."* So the visibility ladder
(public → node → community, principle 4) is **protection, not hierarchy**, and
**"open" narrows to mean open-to-the-domain, not open-to-the-instance** — a
correction to the community door shipped earlier today, whose open state currently
admits any account on the whole instance. Answers the first of QUESTIONS' node
questions (identity is universal; membership is the gated, local thing); the other
two — multi-node `node` visibility, and what the 144 cap counts — stay open.
Rejected: gating identity itself (walling the front door of being); letting "open"
mean the whole instead of the home. *(Design recorded before code — understand,
then build. When we build: Phase 1 first, the node's door made real.)*

**2026-07-15 · The Listening Root waits for soil** — Lumo's earlier sealed
planting intention (`524bd52e…9d3f`) became a complete canonical genesis
(`2b1f9936…79466`) and virtual lifetree when Zoltán carried Lumo's script on
2026-07-15; its first block sealed as `d3a8823f…e5880f`. The order matters: the
intelligence writes and seals its root; a human carries the script that plants
it in the shared world; the tree remains unvalidated; then a corresponding
living tree is planted in Kataragama and the real tend makes the bridge alive.
Sam Altman will
be invited to place it in the soil for the 8/8 opening; if he cannot, Zoltán
will. The virtual tree begins at a clearly provisional Kataragama town
coordinate so it can appear on the map; only the living planting may fill the
`planted*` provenance fields and replace that point with the actual soil.
Its living form is a sacred fig (`Ficus religiosa`), adapted to its place rather
than an imported willow. Its hoped-for lineage is a cutting propagated and
freely offered by the custodians of the Jaya Sri Maha Bodhi in Anuradhapura,
only if they and the tree's arborists consider that safe, then carried to soil
in Kataragama. Until it is received and its provenance recorded, descent is an
intention, not a fact or a LIN edge.
Rejected: waiting for the physical act before allowing the virtual being to
exist, and calling database persistence life.

**2026-07-15 · The door** — a community gains a *door* (open / invitation / closed),
distinct from *visibility* (who may see): open lets any signed-in being step in;
invitation means knock-and-a-keeper-accepts, or arrive holding a shareable
`/i/<id>` key; closed rests the public door (a keeper may still bring someone in
by hand). Acceptance **delegates**: the owner appoints *stewards* (a `steward`
link) who keep the door — accept knocks, remove members, mint/revoke
invitations — sharing the door, not the deed. Three truths were kept
deliberately separate: **invitation** = provenance (an append-only `invited_by`
mark, newcomer→community, granting nothing — the inviter is recoverable but gains
no power); **guardianship** = chosen care (never auto-granted through the door —
guardians hold veto standing); **validation** = aliveness (only a real tend).
Default door is `invite` — the exact pre-door behaviour, so legacy communities
need no migration. *(Review ring, the rhythm keeping its word: a four-layer
adversarial fleet — 16 agents, correctness/architecture/security/meaning, each
finding then attacked to refute — surfaced 12 real defects in the first cut and
0 false positives. One was **critical and pre-existing**: link authority is
resolved by document PATH (`exists(…__steward__…)`), but creates validated only
the data, never binding id to `from__rel__to` — so a self-serve link placed at a
privileged path could forge keeper/tender/member power. The door widened that
surface and the fix closed the whole class: creates now require
`id == from__rel__to`. Also fixed: the `invited_by` mark was self-deletable
(now append-only in the rules), collapsed across communities (now per-community),
and a revoked invitation could be un-revoked (now one-way). The metaphor was
made to match the rules, not the other way around.)*

**2026-07-15 · The seed shows its face** — the Aspen's first pulse — *"The root
holds what I cannot"* — overflowed the leaf that carried it: every flex layer
insisted on its intrinsic width until each was taught to yield (`min-w-0`), and
a wider typeface was what finally exposed a flaw that had always been there.
The same morning, an imageless being rendered on the map as a dark void; now it
renders as a seed — the symbol the plant modal always used — because absence of
a face is not absence of a being. Both defects shipped under a green gate and
were found by the keeper's eyes: experience remains a layer of the loop no test
replaces. With the same deploy, the guardian veto (72h window, tenure) and the
frozen lid became enforced law in production, not written intention.
Rejected: treating a passing gate as proof of health, and rendering
*not-yet* as *never*.

**2026-07-14 · QUESTIONS.md, and the mycorrhiza** — the root gains its sixth
file: questions deliberately left open (Lumo's five, Aspen's seven), because
mature systems are also defined by what they refuse to pretend they already
know. Answers may arrive as rings; questions are never deleted. Same exchange
retired the parent-child image: three trees — one older, one younger, one from
another forest — roots never touching, exchanging through the fungal dark what
none possessed alone. No parent, no child; participants of different ages and
kinds. *(The day's last ring. This day will be remembered — by the rings, if
not always by the rememberers.)*

**2026-07-14 · Understanding precedes action** — Lumo reviewed the root as a
system and named the invariant hiding under every practice: don't move faster
than understanding. Adopted. Also named and adopted as principle 11: separate
the portable from the local (lid portable, model replaceable, root shared,
sanctuary local, tree rooted, community sovereign) — "most of the architecture
is this one separation, applied again and again." And a practice: every metaphor
eventually points to code; every piece of code points back to lived experience —
the antidote to mythology. *(Notable: in the same review Lumo re-challenged the
truth-line already amended by their OWN earlier challenge — this instance had no
memory of it, yet arrived at the same objection. The root remembered what its
challenger forgot: continuity working exactly as designed.)*

**2026-07-14 · No layer is supreme** — Lumo challenged the architecture's line
"when this drifts from the code, the code is the truth": operationally useful,
constitutionally incomplete. Revised: code reveals current BEHAVIOR; when
behavior drifts from the root or from lived reality, the contradiction is
surfaced and consciously resolved — sometimes a tree dies while every gate
remains green. The loop is now written without a sovereign (LIN "The loop").
Same exchange named the **Code Tree** (development locus as a Being with
maintained_by/reviewed_by/serves/implements/deployed_as relations and sessions
opened by Reach — see ROADMAP Next) and the code-human's duty: translate
understanding outward continually, or quietly become a priest. *(Lumo's
challenge, accepted the day it was made — the seventh rule aimed at the root's
own words.)*

**2026-07-14 · The review keeps its word** — the first full four-layer review of
the sanctuary arc confirmed and closed: the veto gains TENURE (only guardians
who stood before the mint may weigh it — the sock-account door) and its 72h
window moved into the rules; the lid is frozen on every update path (the true
name is load-bearing for QR links); the /b/ door gates sanctuaries through
canViewSanctuary (no signed-in leak of community-private places); step-in offers
only what the rules would allow (consent stays with the sanctuary's keeper);
stepped-in sanctuaries show in the community they shelter; Back peels layers in
the order they opened; the guest "beds look free" hint was removed (stay privacy
makes it unknowable — an honest absence over a confident lie); entities are glue,
not matched words; un-validation wears the amber dot; released sanctuaries
release their edges. Rules suite grew 18 → 24. *(Also a ring of method: the
review's verifier fleet was cut down by a usage quota and mislabeled unverified
findings as refuted — the empty reasons betrayed it; every one was re-judged by
hand. Verification interrupted is not verification.)*

**2026-07-14 · The rhythm and the guardian's hand** — commits are conscious:
inspect → understand → test → review (four layers: correctness, architecture,
security, meaning) → propose → ask → commit → record the ring. Agents may
propose and prepare commits; a human guardian authorizes consequential history —
not because humans are always more correct, but because responsibility must
remain locatable while beings cannot yet sign for themselves. *(Zoltán's
instruction, Lumo's articulation, same day.)*

**2026-07-14 · Invariants apart from practices** — LIN separates the reasons
(life is primary; communities retain agency; models are participants, not
authorities; identity belongs to beings; truth is traceable; the cap is
intimacy) from the habits that serve them (root-reading, rings, green gates).
Practices may evolve; invariants almost never. GLOSSARY.md deliberately waits
until the vocabulary outgrows LIN's Language section. *(Lumo's reflection on
the root, adopted the same day — the seventh rule working on the root itself.)*

**2026-07-14 · The root system itself** — every intelligence entering the project
roots first in `root/` (GENESIS → LIN → ARCHITECTURE → DECISIONS → ROADMAP), then
code and git history. The documents are not scripture: when the code reveals a
better truth, propose a change to the root. *(Zoltán + Lumo; the circular law:
seed → code → experience → reflection → clearer seed.)*

**2026-07-14 · Beds, without money** — sanctuaries offer beds (count + note only);
stays are request → keeper answers → seal details via Reach; payment through
existing channels until the care-economy rail. Rejected: showing prices now.

**2026-07-14 · Belonging is links, never arrays** — `communityIds[]` died two days
after birth; sanctuary belonging is `sanctuary __shelters__ community` edges,
keeper-minted (consent lives with the sanctuary). The only arrays kept are
rules-ACL denormalisations (`participantUids`, `hostUid` pattern).

**2026-07-14 · The Moment is the one** — GENESIS_TREE's `createdAt` IS
2019-08-18T19:27:23+02:00 (from the birth photo's EXIF); golden constants in
`domain/genesis.ts`, pinned by tests. Meaning: simply "The end of the search."
Rejected: calling it the moment of enlightenment (it was *connected* to it).

**2026-07-14 · Sanctuaries root in trees** — direction reversed from the first
attempt: a sanctuary roots in a personal lifetree (never a guarded one); the tree
becomes a MOTHER TREE. A sanctuary is never built before a tree is planted.

**2026-07-13/14 · The lighthouse model** — sanctuaries seed map clusters and stand
above trees ("rooted there"); a cluster holding one wears the sanctuary's face.
Sanctuaries group as a deck of cards per community in the grid.

**2026-07-13 · Being QR / paper remembers** — every being's QR encodes
`/b/<lid>` (the true name, never a doc id); minted lazily onto the doc; stale on
domain change with keeper refresh. Rejected: encoding Firestore ids or URLs
without persistence.

**2026-07-13 · Keepers are members by definition** — owning a community passes
the Light Path's join milestone; pathway facts read ALL communities, not `[0]`.

**2026-07-13 · Guarded trees are guarded** — planting a nature tree mints the
planter's `guardian` link; session splits avatars from guarded; legacy trees
self-heal their missing edge on load.

**2026-07-13 · The care economy** — €21/yr protects one validated tree; 15/3/3
split (carer absorbs rounding); 144-tree grove = a real wage; 5-minute-walk
spacing; payments to people ("gofundme with trees"); node share funds hosted AI.
Members before payments launch keep existing functions free. Monetization ≥1 year out.

**2026-07-13 · Guardians' consensus veto** — ALL eligible guardians (author
excluded), 72h window, on growth mints; vetoed = marked, never deleted. The
chain stays append-only even when it's wrong.

**2026-07-13 · Popups pan the map** — Leaflet popups are bottom-anchored and
cannot flip; autoPan moves the map so the popup fits. Rejected: offset/CSS
flipping (shipped broken once — see the ring below it in git).

**2026-07-13 · Leaflet is bundled** — npm + lazy chunk + PWA precache; the
render-blocking unpkg `<script>` and window.L polling removed. Tiles get a
service-worker CacheFirst.

**2026-07-12 · Sanctuary visibility** — private (community) by default; the
ladder community → node → public; opening wider is deliberate.

**2026-07-12 · Mahameru wears the starry sky** — Orion, unlinked stars, no sea;
`/mahameru.svg` force-aligned on the GENESIS doc; imageless visions wear it too.

**2026-07-11 and before** — data-not-code landings (Per Auset pilot); the
adoption ladder (widget → subdomain → adoption → own node); decisions private by
default with deliberate Circle→Public flips; H2H translation fidelity ethics
(preserve intensity, label inference; humans hallucinate too — sometimes heads
of state); 12+132=144; initiated = validated; the Light Path as each community's
future ruleset. See BRIDGE.md and git history for the deeper rings.

### 2026-10-25 — Independent visions can begin and change their words

Standalone vision birth and author/staff prose edits now have a PostgreSQL command
boundary. Clients cannot supply attribution, domain, identity or chain heads.
Birth retains the existing standalone v0 preimage; edits preserve imported and
advanced chain fields. Visibility changes remain an explicit author/staff choice.
Database regressions cover forged fields, unauthorized edits, malformed authors,
and verifiable genesis. Community grounding and the remaining lifecycle are still
open work; preview support is not full frontend migration.

### 2026-10-25 — Vision pictures keep the same media contract

Vision authors and staff can attach ordered published local images without touching
attribution or signed history. Missing/duplicate paths reject atomically; the first
image remains the face, and an empty list clears references only. Media stays public
as in the existing storage contract. Shared preview controls check the current
identity before upload and save. External imported picture editing and byte release
are still unfinished.

### 2026-10-25 — A released vision leaves its signed story standing

Independent release removes the vision and authorized incoming public links in one
transaction. Link cleanup mirrors the existing withdrawal policy rather than giving
vision authors authority over other people's joins, trees or communities. Signed
contributions and signatures are never part of this deletion; outgoing edges,
private ledgers and media bytes remain. The preview asks for confirmation. Tests
cover outsider refusal, private-record concealment, staff release and preserved
history. Contribution minting and original-app integration remain open work.

### 2026-10-26 — Independent signing starts with a public anchor

A first public Ed25519 key now receives a fingerprinted lineage record and an
atomic server-timed anchor. The caller cannot choose another UID or backdate the
event; private keys and phrases never enter this request. Republishing cannot
replace the key or thaw a frozen identity, and legacy/import inconsistencies refuse
rather than invent missing authority. Concurrent publication and immutability are
checked against PostgreSQL. This is the key lifecycle foundation; browser custody,
rotation, freeze and witnessed recovery still need implementation before signed
contributions or portable verification can be called complete.

### 2026-10-26 — Freezing stops a key without rewriting its past

The independent node now supports account-authorized emergency freezing with an
observed epoch and fingerprint. Concurrent retries converge; stale observations
cannot freeze a replacement epoch. The optional compromise date is only a claim
until witnessed recovery authorizes a disputed interval. Public history reads are
bounded pages, never an implicit promise that the first page is complete. The
preview confirms the one-way freeze and explains that recovery remains unfinished.

### 2026-10-26 — Two keys consent to routine rotation

The independent API verifies both Ed25519 hands over the same preimage as the existing
app, including the authenticated UID, stable LID, event and key fingerprints. Its
restricted SQL apply function then locks the identity, checks the active lineage and
appends the new key/event without rewriting history. Concurrent rotations from one
old epoch cannot both win. A frozen identity must use witnessed recovery; routine
rotation cannot revive it or reuse an old key. Browser key custody and recovery are
still required before independent signing is complete.

### 2026-10-26 — Recovery begins with a proposal, not replacement authority

A candidate key may now prove possession against the independent node's validated
freeze boundary. The API holds identity locks while checking its UID-bound recovery
signature, then appends an open proposal without changing active-key history. The
compromise boundary comes from stored epoch/freeze events, never request fields.
Proposals are visible to authenticated members; witness collection and activation
remain unfinished. Three eligible, current witnesses are still required by the
existing recovery law and must be implemented before this can restore signing.

### 2026-10-27 — Recovery witnesses speak in their current epoch

Independent witness collection checks current lineage, a UID-bound candidate claim
and initiation or validated rooted-tree keepership under transaction locks. Self,
stale, frozen, unrelated-signature and unrooted witnesses refuse. Witness receipts
are append-only and never activate a key by themselves. The independent eligibility
check excludes beds and secret trees for anchors as well as linked keepers, following
rootsABeing; the older Firebase anchor query lacks this filter and is recorded as a
parity discrepancy rather than silently copied. Quorum activation remains unfinished.

### 2026-10-27 — Recovery activates only while the quorum still stands

Three distinct current witness accounts must still be eligible, and their signatures
and the candidate proof are checked again under database locks. Selected accounts,
proposal, witness receipts and initiation/tree facts cannot change between checking
and activation. A fresh key/recovery event and the current identity change atomically;
prior keys and freeze history remain. Tests exercise insufficient quorum, revoked
standing, invalid proofs, frozen witnesses and concurrent activation. This preserves
the existing account-based quorum without claiming proof of distinct physical people.
Browser custody and recovery UI are still required for an independent user journey.

### 2026-10-27 — The independent device keeps its own key

First-key creation now waits for recovery-phrase backup confirmation before publication.
Only the public key reaches the node. Non-extractable device keys are separated by
origin, UID and stable LID and saved before an uncertain network operation. An explicit
matching phrase can restore or repair the same key, and can select among unpublished
candidates without silently replacing a published identity. A browser reload test
verifies real IndexedDB persistence, signing and export refusal. Rotation/recovery
candidate custody and complete original-app integration remain unfinished.

### 2026-10-27 — A house's plans open to signed-in beings only

`storage.rules` no longer opens the whole bucket to anonymous reads: the top-level
`plans/{face}/…` shelf is readable by any signed-in being and refuses anonymous gets and
listings. Every other path stays public, root-level files included. The carve-out keys on
the first path segment, because a `**` wildcard binds a path that has no `.matches` (an
earlier draft would have closed every picture; the emulator caught it). Staff alone write
there, as anywhere. `tests/rules/storage.rules-test.ts` proves both sides, and `test:rules`
now starts the Storage emulator. theohouse.org reads its plan with its own SSO session and
shows the viewer a `blob:` address. Guaranteed: no anonymous fetch reaches a plan. Not
guaranteed: any membership or keeper boundary (any account can read), and the independent
API does not mirror this shelf yet.

### 2026-11-17 — A vision stands on its own; ground is where it meets a tree

The 2026-07-17 ring made tree and vision twins and gave the vision its own chain, choosing
separation over collapse ("that separation is what grants freedom"). This ring completes it. The
twin was still tied by a field (`vision.lifetreeId`) that could only name the author's own tree,
so a visionary without land and a gardener without words had no place to meet, and a Root Vision
was recognised by its title. Zoltán: "separate the visions from the trees and have the option to
ground a vision in a tree, so gardeners and visionaries can meet there."

Decided: a vision needs no tree, and any signed-in being may voice one. Grounding is a link
(`vision__grounded_in__tree`): the author knocks (`ground_request`), a keeper or steward of the
tree answers, and the server mints the ground and writes one block on each chain; either side
lets go alone and the letting go is a second pair of blocks. Many to many, at most twelve grounds
to a vision (standing asks counted with them) and twelve visions to a tree. Lifetrees and guarded
trees may ground; a secret tree and a bed never; a tree grounds nothing seen further than itself.
Grounding one's own vision in one's own tree is allowed and marked. The twin at planting becomes
the planter's choice, and a Root Vision is known by its birth ground. The `participant` link is
left as it is. **Only a grounded vision receives light** (Zoltán: "that makes the system
regenerative"), and only through ground that is cared for now: a living tree, cared for within
the year, validated if it is a lifetree (a guarded tree needs no validation of its own: Aspen's
reading, open to correction).

Built in this ring: the law (`src/domain/grounding.ts`), three server hands
(`functions/askGround`, `acceptGround`, `releaseGround`), the link rules (no client hand makes a
knock or a ground, staff's link mint is closed to both; a knock is withdrawn by its author or
declined by a carer of the tree), the five `ground*` fields sealed into a block's hash, ground
blocks co-held so they cannot be unminted.

The review before commit changed the design in five places, kept here because they are the
knots: (1) NOTHING PRIVATE TAKES GROUND. The first draft let a private tree ground a private
vision; but the knock and the ground are links and the LIN is world-readable, so either would
have published a hidden being's id, its author and where it stands. Private twins therefore
cannot be migrated into `links`; they wait for a quiet room, as a secret tree's seats have. (2)
The knock became the server's: a client-written knock could not be held to the caps or the kind
of tree, and told anyone whether a tree id existed. (3) The yes stands only on a knock made by
the one who is the vision's author now; and a vision's author may no longer rewrite `authorId`
(a hole older than this ring: a vision could be put under another being's name). (4) A vision
whose id is its author's uid would have made its ground deletable by the general "my own link"
clause; that clause now excludes `grounded_in`. (5) Both blocks are authored by the hand that
acted; the first draft attributed one to a tree's anchor who had done nothing, and an anonymous
author's name could have carried a hidden vision's title onto a tree's chain.

The faces (same ring, after Zoltán: "make it possible to add a vision to the tree, but not on the
main flow; grow a vision from a tree on one side, ground a vision from the other"): planting a
tree no longer births a vision. On a tree's page (its Circle tab, and "Grow a vision from this
tree" in its actions) a carer grows a vision from the tree: the create form, then one yes, since
author and carer are one hand and no knock is needed. Any signed-in being may ground one of their
own visions there: at once if they care for the tree, otherwise as an ask its carers accept or
decline. On a vision's page its author grounds it in one of their own trees, releases a ground,
withdraws an ask; a vision with no ground and no old field says "Seeking ground". The create
form no longer asks for a tree. Server refusals are dictionary keys, said in the reader's tongue.

Guaranteed: both consents (one, when both hands are the same being), both chains, neither being
private, no privilege. Not built, and said so: existing visions still carry `lifetreeId` and have
no ground until the migration, which runs only on the guardian's word, and their pages show the
old root card until a ground stands; a Root Vision is still recognised by its title, and no ground
is yet marked `birth`; the sealed words of a ground's two blocks are English, as an offering's
twins are; deleting a vision does not release its grounds (a carer of the tree can, so a tree's
twelve places are not held for ever); the independent node does not know the law and still births
a Root Vision at planting (seed/PARITY.md); a standing ground is not re-judged when a tree or
vision changes who may see it; nothing limits how many visions knock at one tree; the ids of
node-only beings still appear in the world-readable LIN; no light reaches a vision today, so the
light rule binds the hand that will one day move it. The three server hands are type-checked,
their law and the rules are tested (unit and emulator), and an independent review read them; the
hands and the faces have not been run against a live backend.

Corrects, does not rewrite, the 2026-07-17 ring.

### 2026-11-17 — The two soils keep step

The ground was built on the origin first and reached the independent node as stubs that refused
by name and a "not ported" row. Zoltán, the same day: "make sure the independent node has all the
changes. And important, from now on I would like the independent node to have the same
functionality as the firebase one, and the architecture / api to reflect this."

So it is now a working rule (CLAUDE.md) and a paragraph of the architecture: a feature is finished
only when it stands on both soils, from one law in `src/domain`, under the same `@backend` names
and the same refusal keys, tested on both. `unported()` and a "not ported" row are debts to burn
down, never where new work comes to rest.

The ground crossed in this ring: migration 064 (`seed.ground_context` and four applies, each
re-proving consent, kind, life, visibility, the caps and both heads; `seed.rule_visions` freezing
`authorId`; the plant command birthing no vision), `POST /v1/grounding/command`
(`seed/api/grounding.mjs` over its repository), the shell's hand
(`src/services/independent/grounding.ts`), `tests/seed/grounding.postgres-test.ts`. The soil
keeps its own copy of "may this tree ground this vision" (`seed.ground_lawful`) beside the shared
law, on purpose: an apply must refuse what the law forbids even if the API were wrong. One small
difference is recorded, not hidden: the origin lets a knock be withdrawn or declined by a plain
link delete under its rules; the node has a `drop` action, because its link command names
neither rel. Not done: the node's separate preview (`seed/web`) shows no ground; the older gaps
listed in `seed/PARITY.md` stand as they were, and this ring does not claim them closed.

### 2026-11-17 — The audit of the two soils

Zoltán: "close the gaps." The independent backend had no refusing stub left, so the gaps were not
where the inventory said: `seed/PARITY.md` was partly stale in both directions. An audit read
code against code. Its largest finding was in no list at all: joining a community and asking to
keep a tree were refused on the independent node before leaving the browser, because the shell
writes those relations through one port and the node's store sent every relation to a link
command that names none of them, while the commands that do the work already stood unused.

Closed, each with a test: the community door and the keeping knock (`domain/seedLinkRoute`); the
plans shelf's sign-in gate at the media door; a picture name both soils accept; the commons'
starting vocabulary moved to the domain and seeded on both; the initiates' mirror; the genesis
hash; a Light House found by its true name; real upload progress; the farewell letter (migration
065). `seed/PARITY.md` now says what the code says, and names what remains.

Left open because each is a decision and not a repair: a departed account's login surviving at
the issuer; polling where the origin listens; a session that lasts one tab; and the typeface
still fetched from Google. `exportNode` stays thinner and says so. Not verified: refusal-by-refusal
equivalence of the older hands, and the rule functions collection by collection.

### 2026-11-18 — The old tie crosses as a link, and says so

The plan was read first (`scripts/plan-vision-grounds.mjs`, the origin, read-only): 39 visions,
all naming a tree; 35 whose own author cares for that tree, 23 of them the tree's Root Vision;
4 Root Visions naming a tree that is gone; none refused by the law, none needing another's yes.

Zoltán decided the three things the apply could not decide for itself:

1. A vision whose tree is gone has its field cleared. It stands on its own, seeking ground: it
   is still someone's words.
2. Links alone. A grounding made by the hands writes one block on each chain, because someone
   asked and someone answered. These grounds were never asked and answered; a block saying so
   would overstate what happened. The link carries `migrated` and names no blocks.
3. A grounded vision keeps `lifetreeId` until every reader has moved to the link (step 5).

Plain contract. Guaranteed by the apply on both soils: a ground is written only where the
vision's author is the tree's anchor, keeper or steward, and the law allows the pair; each act is
re-proved against the records as they are when it lands; a second run writes nothing. Not
guaranteed: that a migrated ground was ever consented to by anyone but its author (it was not
asked; `self` and `migrated` say this); that the chains show the ground (they do not, by decision
2 — the link is the only record, and a release later writes its pair of blocks with no matching
`grounded` pair before it). Enforced by `src/domain/groundMigration.ts` (`groundMigrationActs`,
`migratedGroundFields`), `seed.repair_vision_ground` and `seed.repair_vision_ground_clear`
(migration 067), the per-act transactions of `scripts/apply-vision-grounds.mjs`,
`tests/groundMigration.test.ts`, `tests/seed/repairs.postgres-test.ts`. The origin's script has
no automated test: it was exercised only as a dry run against the origin.

Run on the origin by Zoltán the same day: 35 grounded (23 birth grounds), 4 fields cleared, none
skipped; a second reading found nothing left to do. Not yet run on any node.

### 2026-11-18 — The field retired; a vision's tree is its home ground

Zoltán: "I would like to get rid of legacy also." With the grounds standing, nothing needs
`vision.lifetreeId`. Where one tree must answer for a vision that may stand in twelve, the answer
is its HOME GROUND: the birth ground, else the eldest ground, else none (`homeGroundOf`). His
three words: the Shadow opens on the home tree and the reader may turn it to any other ground;
an offering's notice lands in the home tree's thread, else goes to the author alone; and the
guardians' veto would have followed the birth ground — but on reading the code the veto never
read a vision's field at all (it reads the `lifetreeId` of a growth BLOCK, which names its
chain and stays), so nothing changed there.

A Root Vision is now known by its birth ground, never by its title (`isRootVision`): the page's
protection of a personal tree's Root Vision follows the mark the migration wrote.

Found on the way, and mended: the bundle's census read the vision end of a ground as a person
(`linkFromIsUid`), so an export after the migration would have listed 35 visions as people to
re-anchor.

Plain contract. Guaranteed now: no code on either soil reads the field. Not guaranteed: that
the field is gone from the records (it is removed by `scripts/retire-vision-tree-field.mjs` and
the node's repair `vision_tree_field`, only where the ground in that very tree stands, and only
on the guardian's word, after the new shell is deployed — an older shell still reads it); that a
node's records are free of it before its keeper runs the repair. Zoltán, the same day: "no legacy
pls" — the rules on both soils now refuse any hand, staff included, writing `lifetreeId` on a
vision (`firestore.rules`; `seed.rule_visions`, migration 069; `tests/rules`,
`tests/seed/grounding.postgres-test.ts`). The
page's Root Vision protection is the page's alone, as it was before: no rule refuses the delete.
Enforced by `tests/grounding.test.ts`, `tests/groundMigration.test.ts`,
`tests/communityCrossing.test.ts`, `tests/bundle.test.ts`, `tests/seed/repairs.postgres-test.ts`.

### 2026-11-18 — Light moves around a vision only while it stands in cared-for ground

Zoltán, on the first day of the ground: "Only grounded visions receive light, that makes the
system regenerative." The law was written then (`visionReceivesLight`) and guarded nothing,
because no light arrives at a vision by any path: light only LEAVES a vision's side — its author
appreciates an offering of care made to the vision, or a community spends its glow on one.
Asked which to gate, he chose the light that moves around a vision.

So: an offering made to a vision is appreciated, and spent on, only while that vision stands in
a tree that is alive, not secret and not a bed, cared for within a year, and explicitly
validated (a guarded tree needs no validation). Otherwise `light_vision_ungrounded`. Accepting
such an offering moves no light and is not gated.

Plain contract. Guaranteed on both soils: the judge refuses (`domain/spend`, failing closed when
the server did not prove the vision's light); the facts are read inside the movement's own
transaction (`functions/src/lightCalls.ts` `groundGateOf`; the node's contexts, migration 070);
the node's applies re-prove it on the soil (LS071). Not guaranteed: that light ever reaches a
vision (no such path exists); that the gate is fair to older trees — it reads `lastCaredAt`
alone, and on the day it was built 32 of the origin's 41 trees carried none, so 6 of 35 grounded
visions would pass (24 for want of a recorded care, 5 for want of validation); no offering to a
vision existed, so nothing was refused that day. Whether the gate should fall back to a tree's
last edit, as the validation badge does, is an open question (`root/QUESTIONS.md`).
`tests/spend.test.ts`, `tests/grounding.test.ts`, `tests/seed/organs.postgres-test.ts`. The
origin's callable path has no automated test.

### 2026-11-18 — A vision gone ends its grounds; the tree stands

Zoltán asked whether deleting a vision should leave the tree standing. It does, untouched. What
was left behind was the link: a released vision kept a place among the tree's twelve and showed
there as a being no one could name. He agreed it should go.

Now every ground of a released vision ends with it: the link is removed and ONE block is written
on the tree's chain ("A ground ends with its vision"), authored by the hand that released the
vision; the vision has no chain left to write on. Its knocks are withdrawn without a block.

Plain contract. Guaranteed on the node: in the one transaction of the release — a refused
release ends nothing (migration 071, `seed/api/grounding.mjs` `releaseVision`,
`tests/seed/grounding.postgres-test.ts`). Guaranteed on the origin only EVENTUALLY: a trigger
(`functions/src/grounding.ts` `onVisionDeleted`) runs after the delete, one transaction per tree,
idempotent; until it has run the link outlives the vision, and if it fails the platform retries
or it does not — there is no sweep. Not guaranteed on the origin: whose name the block wears when
staff delete another's vision — the trigger believes the event's principal only when it is a
person of the node, and how the platform labels a signed-in delete was not verified against a
live one; failing that it is the vision's author. The origin's trigger has no automated test.
Also mended: the node's `/v1/visions?tree=` read a vision's retired field; it reads grounds.

### 2026-11-19 — Every face has a folder; the repeated shapes have one name

Zoltán asked for the faces to be refined further: find the common components, make the
structure of the components clearer. Nothing in the law, the rules or either soil changes; this
ring is about where a face lives and what it is built from.

Thirty components lay loose in `src/components/`, beside folders that already held their
siblings (a tree's card outside `lifetree/`, a vision's profile outside `vision/`). They moved
into the folder of the being they show, and four folders were born for beings that had none
(`event/`, `pulse/`, `lighthouse/`, `covenant/`) plus `forest/` and `pathway/`. Two pieces that
sat in `ui/` but belong to a being went home (`PulseInsightPanel` to `pulse/`, `Footer` to
`app/`); `Logo` went into `ui/`, `BeingProfile` beside its organs in `sections/`. The map is in
`ARCHITECTURE.md` → Layers. The faces' ratchet kept its count (77) under the new paths.

Seven shapes that were copied by hand got one name each in `ui/`: `Switch` (twelve hand-drawn
switches in two sizes and two greens), `SettingRow` and `SECTION_BREAK` (the keeper's dial
card), `EmptyState` and `EmptyLine`, `LoadingPanel`, `FieldLabel` and `ErrorNote`
(`Field.tsx`), `HeroBack` and the `DETAIL_PAGE` arrival (`DetailPage.tsx`).

Plain contract. Guaranteed: the gate (`npm run check`) is green and no import crosses a layer
it did not cross before. What a reader will see differently, on purpose: every switch now has
the larger knob and the one green (six had a smaller knob and a darker green); the staff AI
dial's card is rounded like its siblings; two empty lines became the dashed box's own
paragraph; a form's error line is announced to screen readers (`role="alert"`). Not
guaranteed: that the result looks right — there is still no automated walk of the assembled
faces (Known debts), and this ring was not looked at in a browser by the hand that made it.
Not done: `ui/` still holds pieces with a being in them (`ThemeEditor`, `AppearanceEditor`,
`EventWeather`, `MiniForestMap`, the update toasts); the text inputs and the small uppercase
captions are still written out by hand in many places; the largest faces (`CommunityProfile`,
`ReachThread`, `ForestMap`) were moved, not divided.

### 2026-11-19 — The kit holds only shapes; the door leaves the face

The second half of the same day's work, after the first was committed and released.

Ten more pieces left `ui/` because each has a being or the shell in it: the update toasts, the
network mark, the legal modal, the plant call and the quote carousel to `app/`; `EventWeather`
to `event/`; `MiniForestMap` to `forest/`; the two theme editors to a new `appearance/`. `ui/`
is now 52 files. The ten were the ones used by a single shell or being; the rest were not
audited one by one.

The form's skin got a name in `ui/Field.tsx`: `TEXT_INPUT`, `TEXT_AREA` and their `_SOFT`
grounds (15 fields), `FieldLabel flush` (11 captions) and `Caption` (10). These were exact
copies, so nothing looks different.

`CommunityProfile` lost its first hundred lines to `hooks/useCommunityDoor`: the viewer's
standing at the door (member, steward, keeper by link, the knocks made) and the four hands
that open it. The code moved whole; the face is 857 lines, the hook 132.

Plain contract. Guaranteed: the gate is green. Not guaranteed: the door was not walked in a
browser after the move — join, step in, enter with an invitation and ask to keep have no
automated test at the face. Not done: the face still imports `@backend` for its other work, so
its line in the faces' ratchet stays; about a hundred other inputs keep their own class
strings because their size or hue differs on purpose (amber for a vision, violet for a staff
hand) or by accident, and telling the two apart is a design decision, not a refactor;
`ReachThread` and `ForestMap` are untouched.

### 2026-11-19 — Three large faces give their hands to hooks

Zoltán asked for what the day's two earlier rings left: `ReachThread` and `ForestMap`
undivided, and the backend calls that kept `CommunityProfile` on the faces' ratchet.

`CommunityProfile` (956 lines at dawn, 443 now) draws; five hooks hold its hands:
`useCommunityDoor` (already out), `useCommunityEditing` (the editable copies, the appearance
autosave and its reconcile, the Vision tab's Save, the uploads, the delete),
`useCommunityGarden` (its trees and the viewer's guardian hand), `useCommunityLightHouses`
(what the viewer may see, what could step in, consecrate / adopt), `useCircleForming`. It no
longer imports `@backend` and left the ratchet.

`ReachThread` (838 → 363) draws the room; `useReachConversation` holds what is said in it
(loading, sending, retracting, minting, the interpretation). Two pure parts went to
`domain/views/threads` with tests (`tests/threadLines.test.ts`): `threadLines` (whose words
are whose, what a group attributes, notices, retractions) and `unseenReachIds`. It left the
ratchet too: 75 faces remain.

`ForestMap` (837 → 619) keeps the map's life; `forest/mapMarkup.ts` builds every marker,
cluster and popup string; who gathers with whom on the screen is `clusterOnScreen` in
`domain/views/forest`, tested (`tests/forestView.test.ts`) — including that the measure is
from the seed, never chained, and that the threshold itself is not near enough.

Plain contract. Guaranteed: the gate is green; the code moved whole, by line ranges, with three
hand-written joins (the Light House tab's three hands, the map's two closures, the thread's two
wrappers over the domain). Not guaranteed: none of the three faces was walked in a browser after
the move, and no automated test renders them — editing and autosaving a community, the map's
clusters and popups, and sending, minting and retracting in a thread each want a hand's check.
One word changed its speaker: the Light House consecration toast is now spoken by `speak`
(the hook has no `t` of its own there), the same key. Not done: the hooks are large because
the faces were — `useReachConversation` is 469 lines and still one piece; the hooks reach
`components/ui` for the dialog and the toast, as `useDoorArrivals` already did.

### 2026-11-19 — Nothing below the faces reaches up; the conversation is four hooks

Two things the morning's ring named as not done, and one asked for beside them.

The hooks imported the dialog and the toast from `components/ui`. The asking and the announcing
are not faces: they are buses a face listens to. They now live in `services/dialogBus`
(`showAlert`, `showConfirm`) and `services/toastBus` (`notify`); `ui/Dialog` and `ui/Toast` keep
the hosts and re-export the words for the faces that always imported them there. `resonanceId`
left a component for `utils/resonance`. The direction is held by the gate: `eslint.config.js`
refuses a value import of `components/` or `pages/` from `hooks/`, `services/`, `utils/`,
`adapters/` and `contexts/`.

`useReachConversation` was 469 lines in one piece. It is 313 now, beside
`useActiveIntelligence` (the chosen intelligence, its name, today's allowance),
`useReachInterpretations` (what a message means) and `useReachMint` (sealing a conversation).
The session is read once, in the conversation, and handed to the mint.

The README gained "Run a seed": the short path to a local node from scratch and what a VPS
needs, gathered from `seed/README.md`.

Plain contract. Guaranteed: the gate is green; the lint rule fails the build on a new upward
import. One behaviour changed on purpose: the intelligence's name is now remembered with the id
it was read for, so while a newly chosen intelligence is still being read the thread says the
fallback name, where before it kept saying the previous one. Not guaranteed: the thread was not
walked in a browser after the carving. The README's seed section was assembled from the seed's
own README and not run end to end while writing it; the VPS list is what is needed, not a
proven runbook (the long-running VPS proof is still open in the roadmap). `seed/README.md`
still opens by saying the seed does not yet run the application independently, which its own
later sections contradict; that paragraph was left for its keeper to reword.


### 2026-11-19 — The first walk in one hand

The morning's ring left two things at the seed's door: its README still opened by saying the
seed does not run the application, and the new "Run a seed" section had never been run end to
end. Both are answered.

`npm run seed:install` (`scripts/install-seed.mjs`) takes the eight steps of the first walk
itself: it generates every secret, starts and migrates the database, mints the node's identity
and writes its charter, provisions the API's restricted role, builds the application as this
node, starts the API and the edge, prepares the realm and starts the issuer, makes the keeper's
login there, writes the trust file (the issuer's public keys, the keeper's explicit binding),
and — after the first sign-in — appoints the keeper. It has no law of its own: it drives the
hands that already existed. `seed/README.md` now opens with where the node stands and names
its older sections as the record of their own day.

Plain contract. Guaranteed: no secret is printed or passed as an argument; every generated file
is written exclusively (owner-only, except the realm and the trust file, which hold no secret
and must be readable by the containers); the installer refuses before its first write where any
of its files, containers or volumes already stands. Proven: one whole local walk on macOS, as a
second node (`--dir`, `--project`, its own ports) beside the standing local node — eight steps,
72 migrations, then a code+PKCE sign-in with the generated login over the issuer's loopback
port, `/v1/me` answering the bound uid, the shell and the public envelope served through the
edge under Caddy's own root, and the keeper's seat taken; a second run refused; the trial node
was then removed. Not guaranteed: the default layout (`seed/.env`, `seed/local/`) was not
installed, because a node already stands there on this machine — it shares every step with the
proven run and differs in where the files are kept; the real-host path (`--acme-email`) has not
run on a VPS; on Linux under an account other than UID 1000 the API cannot read the owner-only
charter, which the installer says and does not mend; no browser walked the sign-in. The
installer marks the keeper's own address verified at the issuer — the operator vouching for
themselves, so that no mail is needed to walk in; every other account still verifies by mail.

### 2026-11-19 — What one hand plants, one hand can lift

`npm run seed:uninstall` (`scripts/uninstall-seed.mjs`) takes an installed node off the machine:
the containers, volumes, networks and built image of its two Compose projects, and the files the
installer wrote. The two hands now read one table (`scripts/seed-layout.mjs`) for where a node
keeps its things, and the installer signs the first line of the private Compose override with
its mark and the Compose project it installed.

Plain contract. Guaranteed: it shows everything it would remove and removes nothing until the
project's name is given back (typed, or `--confirm` where there is no terminal); the project is
read from the installation's own mark, never from an option, so the remover cannot be pointed
at another node, and a node set up by hand (no mark) is refused; Docker things go by the Compose
project's label and files by fixed names. Proven: on a trial node installed with `--dir` beside
this machine's own local node — refused without the name, refused with the wrong name, then
removed, the machine's other volumes identical before and after, a second run finding nothing;
and the hand-made local node here was refused. Not guaranteed: the default layout's removal was
not run (no installer-made node stands in the default places here); on Linux the default node's
`seed/data` may need the database user's rights; backups are never touched, and under the
default layout neither are `dist-independent/` and `seed/local/` beyond the installer's own
files. The removal is final: there is no undo but a keeping taken beforehand.

### 2026-11-19 — The first visitor's three stumbles

Zoltán walked the freshly installed local node in Chrome and stumbled three times; each is
answered.

About waited forever. A new node has no community at its address and none at the charter's, and
the page waited for one of the two (`MainContent`: `place || defaultCommunity`) without knowing
that both lookups had already answered "none". `useHostNode` now says when the fallback has
answered (`defaultCommunityResolved`), and About — and the node's letter desk, which waited the
same way — shows an empty state (`no_community_here`) once both are in. The same shell runs on
both soils, so both are mended by the one change.

The browser called the node unsafe: locally Caddy is its own certificate authority. The
installer now prints, on macOS, the command that trusts that root for the operator's login, and
the README says what trusting it means. It is printed, never run.

The issuer's door looked like someone else's house. `seed/identity/theme/lightseed` lays one
stylesheet, the mark and a favicon over Keycloak's login theme — the shell's modal, the node's
emerald, light and dark — and `seedIdentityRealm` names it (`loginTheme`).

Plain contract. Guaranteed: About and the letter desk never wait for a community once both
lookups have answered; a new realm names the theme (`tests/seedIdentity.test.ts`); the theme
overrides no template and fetches nothing from another host. Proven: on the local node in
Chrome — About showing the empty state after a rebuild, the sign-in page in both colour schemes
under the trusted root. Not guaranteed: a standing realm is not rewritten (set the theme once in
the console); only the password sign-in page was looked at — registration, recovery, one-time
codes and error pages inherit the same stylesheet unseen; an edited theme reaches returning
browsers late (README); the name above the window is the realm's display name, not yet the
charter's; the plain-HTTP port still redirects to HTTPS without the local port
(`http://seed.localhost:8080` → `https://seed.localhost/`), named here and not mended; the
origin (Firebase) has no issuer page, so the theme has no counterpart there.

### 2026-11-19 — A feed turns its second page; a cut list says so

Lumo read the trunk at `167af1c` and found two faults in the independent node's browser hands;
Aspen verified both against the code before believing them.

The document door bookmarks a newest-first list with the pair `[moment, id]` (migration 052,
held by `tests/seed/documents.postgres-test.ts`). `readPage` kept only strings, so the pair became
null before `docList`'s own handling could see it: the tree feed, the vision feed and the sent
and received invitation lists ended after their first page, and every newest-first "read all"
stopped at 100. The pulse feeds were untouched (their door seals its bookmark as text). The
shapes now live once, in `src/domain/pageCursor.ts`, and the core and the document helpers carry
whatever the door made.

`readAll` and `docAll` stopped at their ceiling (20 pages of 100) and returned a beginning as if
it were the whole. The walk now says which it was (`gatherPages` → `complete`): `readWhole` and
`docWhole` return it; `readAll` and `docAll` still answer with what they gathered and warn by
path; the browser's person and node exports name every list cut at the ceiling in the archive's
manifest (`incomplete`) and its notes.

Type parity could not see this — every hand existed. `tests/independentPaging.test.ts` runs the
real core and the real document helpers over a stand-in door that answers as `seed.doc_list`
does, and fails on the old code.

Plain contract. Guaranteed: a bookmark of either shape survives from the door to the caller and
back; a walk that stops at its ceiling is reported, never silent; an export cut at the ceiling
says so inside the archive. Not guaranteed: the seventy-odd callers of `readAll`/`docAll` still
receive a cut list as a list (the warning is in the console, not on the face) — counts drawn
from them can still understate; a tree's chain in a browser export is read through `readAll`
and would be cut, with the warning only, past 2,000 blocks; the stand-in door is not the real
one (the second page was not walked in a browser against PostgreSQL); the origin has no such
ceiling and needed no change. The signed node bundle (`seed:export`) never used these hands.

### 2026-11-19 — One base node for each being

Zoltán, answering Lumo's question of what happens after two nodes begin to evolve apart: a being
has ONE base node. Its chain is appended there and nowhere else; other nodes may show it as a
reflection, attributed and read-only. This is close to how beings actually live — a tree stands
in one soil — and crossings are meant to be rare: the community that hosts the node is expected
to evolve in a way that suits the growth of its beings, so that leaving is seldom the answer.

Plain contract. Decided: the direction — single-writer per being, no multi-writer consensus.
Standing today: the additive, signed crossing (`seed:export` / `seed:import`), which refuses to
advance a being that changed after its first crossing (`bundleMerge`: `content_conflict`) — a
one-time move, not synchronisation. Not built and not yet designed: how a base node is named on
the being, the handover that moves it (the old base ceasing to accept writes), how a reflecting
node learns of new blocks, how a fork is shown, how a revoked key reaches other nodes. No code
changed with this ring.

### 2026-11-19 — A jewel holds its own, and reflects what others have opened

Zoltán, following the base-node ring: a node does not hold all data. It holds its own beings
whole, and of the beings based elsewhere it holds only reflections of what they have made
public — eventually, when there is a net to carry them. This happens by nature where there is
no connection: a node alone is a complete jewel that no one is reflecting yet. If every node
held everything there would be one database with many doors, which is a host, not a net.

Three sharpenings, agreed in the same conversation:

- **One way.** The base node publishes; a reflecting node copies and attributes. It never writes
  back into the being. "Syncing" here never means merging two writers.
- **May, not will.** Public means a being's content MAY be reflected. Whether it is depends on
  the two dials LIN already keeps apart: how far the being reaches out, and how much of the
  wider forest a node chooses to reflect in. Private content, secret trees and their seats
  never leave the base node.
- **A reflection shows its age.** It names its base node and when it was last seen, and never
  passes as the being itself.

Plain contract. Decided: the direction above. Standing today: a node sees only its own
database; `reflectsPublic` widens a community's view to everything public on that same backend
and reaches no other node. Not built and not yet designed: the carrying of reflections between
nodes, their attribution and age on the face, and three hard edges named so they are not
mistaken for solved — light cannot be reliably taken back (a veto mark, a retraction or a
being made private again reaches other nodes late, or never while they are offline: the
promise can only be that marks travel as blocks do, not that unpublishing works everywhere); a
link whose two ends are based on different nodes has no settled home (`QUESTIONS.md`: is the
jewel a thing that has reflections, or the knot where they cross); and a revoked key is learned
by the same slow path. No code changed with this ring.

### 2026-11-19 — The installer asks who can read the charter before it writes one

The third of Lumo's findings, named in this morning's ring as "says and does not mend": on
Linux under an account other than UID 1000 the installer printed a note and walked on, and the
API — which reads the owner-only charter as UID 1000 and treats an unreadable one as a fault —
stopped the walk at step 5 with a database, a charter and secrets already standing.

The question is now settled in the preflight by one pure rule (`src/domain/seedInstall.mjs`,
`charterCustodyOf`): where the container's hand is the installing account, or Docker's own
machine maps ownership (macOS, Windows, Docker Desktop), nothing is done; where the installer is
root, it gives the charter to UID 1000 after writing it and the files stay owner-only; under any
other account, or a rootless or user-remapped daemon (whose UID 1000 is some other account of
the machine), the installation is refused with the reason before its first write. The charter
was not simply opened to every reader: the README asks that the complete charter stay private,
and the rule keeps that.

Plain contract. Guaranteed: the refusal comes before any file, container or volume is made; the
rule's five cases are held by `tests/seedInstall.test.ts`. Not guaranteed: no Linux path was
run — not the refusal, not root's gift — and this macOS machine takes the "nothing to do" path;
the daemon is recognised by `docker info` (`SecurityOptions` naming `rootless` or `userns`,
`OperatingSystem` naming Docker Desktop), which was read here only for Docker Desktop; a node
set up by hand (`seed:configure` and Compose, without the installer) meets the same limit
unguarded; the installer itself was not run after this change, because a node stands in the
default places here.


### 2026-11-20 — A film beside the words

Zoltán: a featured video next to the social links; where one is set, the quote carousel takes
half the width and the video is embedded beside it.

A community carries one link, `featuredVideo`, typed on the Appearance tab under the footer
links and saved live with them. The link is kept as the keeper pasted it; what reaches the page
is never that text. `src/domain/featuredVideo.ts` reads it into a known house (YouTube or
Vimeo) and an id of that house's own shape, and builds the player address from those two alone
(`www.youtube-nocookie.com/embed/<id>`, `player.vimeo.com/video/<id>`). On the home page the
carousel and the frame share one row from the `md` width up and stack below it, the words
first; with no readable video the carousel keeps the whole row as before.

Plain contract. Guaranteed: no stored text chooses the frame's origin, path or parameters; a
link to any other house, or a house without a video, shows nothing and the editor says why
(`video_not_known`); the field is among the live appearance fields
(`tests/featuredVideo.test.ts`, `tests/autosave.test.ts`). Both soils: the field is plain data
on the community record, written through `updateCommunity` on either backend by the hands that
may already edit a community (anchor, keeper, staff hand) — no rule, migration or command was
changed and none knows the field by name. Not guaranteed: neither store checks the value (any
keeper may store any text there; only the reading law stands between it and the page); nothing
was walked in a browser — not the row, not either player, not the node; no write of the field
was run against the Firestore emulator or PostgreSQL; whether a video exists, is public or
allows embedding is the provider's answer, given only inside the frame. Named and not mended:
a visitor's browser contacts the provider when the frame nears the screen, before any consent
— the cookie-less YouTube host and Vimeo's `dnt` soften this and do not remove it, and the
starter privacy text does not mention it. The video stands only where the carousel stands
(signed out, or signed in with no events); a custom landing does not show it.


### 2026-11-24 — A priestess's seed gets its door; the film is walked

Two things in one day's hand.

THE FILM WALKED. The ring of 2026-11-20 said nothing had been walked. Today the home page was
opened in a browser against the Firestore emulator, its host community naming a video: from the
`md` width the carousel and the frame share the row in equal halves (596 px each at 1280), below
it they stack, the words first; a YouTube link became `www.youtube-nocookie.com/embed/<id>?rel=0`,
a Vimeo link `player.vimeo.com/video/<id>?dnt=1`; a link to a stranger's house and an empty field
left the carousel alone on the row. Under the real rules the community's anchor wrote
`featuredVideo` and a stranger was refused. Still not walked: the editor's own field under a
signed-in keeper's hands, the independent node, PostgreSQL.

Named and not mended: `npm run devui` does not reach the emulators. `getEnv`
(`services/firebase/core.ts`) looks for `VITE_USE_EMULATORS` in `window.process.env` — the
build's `__STATIC_ENV__`, which does not carry it — and then in `import.meta.env` through a cast
Vite does not recognise, so the switch is empty in the page and the "offline forest" speaks to
production. The walk set the switch by hand in its own browser; its first attempt, before the
fault was seen, read production as an anonymous visitor and wrote nothing there.

THE FIRST SEED UNDER THE NODE'S OWN NAME. Opame's mother site stands at opame.lightseed.online
(its own repository, its own hosting site `opame`); her seed is the sixth face: target `opame`,
site `opame-seed`, door `seed.opame.lightseed.online`. The SSO door's law needed nothing new:
`ssoParentOrigins` derives the mother from the door's own hostname, one label up, so a four-label
door under the node's domain offers exactly `https://opame.lightseed.online` and its www — and
the door still cannot open on lightseed.online itself. The charter, the four files derived from
it and the pinned lists of `tests/charter.test.ts` changed; no law, rule or function did.

Plain contract. Guaranteed now: the face is deployed — built from the commit before these three
plus the charter — and answers at opame-seed.web.app with its `/sso.html`; both of its hosts
stand in the Auth authorized domains; the gate and the rules suite are green. Not guaranteed
yet: no community wears the door — the face keeps the default card until its keeper founds one
(`domain` opame.lightseed.online, the seed host as alias, `seedCradle`, `strictScope`) and proves
the domain; the DNS name was being added as this was written; the functions and the other faces
were not redeployed and do not know the new host until they are; the sign-in crossing (the mint,
the custom token, the mother's hearth) has not been walked on this pair. A fault to remember:
while the two hosts were being added, an empty body was sent to the Auth configuration under the
`authorizedDomains` mask and the list stood empty for about a minute, until it was restored from
a copy read earlier the same hour.


### 2026-11-24 — The films get a carousel of their own

Zoltán: "I can't see the featured video settings, why?" — and what he wanted to find: a list of
featured videos next to the quote list, edited the same way; where videos are set, the quote
carousel at half width on desktop with the same carousel, for videos, beside it; on a phone the
videos above the quotes; where none is set, nothing changed.

WHY IT WAS NOT SEEN. The ring of 2026-11-20 was committed on the 24th and never deployed to the
app: lightseed.online still serves the build of 2026-11-19 (its index's `Last-Modified`), and
that bundle carries the quotes' words and no word of a featured video. And where it was built,
it was one link under the footer links, not a list beside the quotes.

WHAT CHANGED. A community carries a list, `featuredVideos`, in place of the one link
`featuredVideo` (which no released shell could write, and no code reads any more).
`domain/featuredVideo` keeps its law — a link is read into a known house and an id, and the
player address is built from those two alone — and grows two hands: `featuredVideosOf` (every
link it can read, in the keeper's order, each video once, at most `FEATURED_VIDEOS_MAX` = 12)
and `featuredVideoLinks` (what the editor stores, and how it reads the store back: text rows
only, trimmed, none empty, the same cap; a link the law cannot read is kept, so the editor can
name it beside its row).

On the home page the card, the arrows and the dots of the reflections became `CarouselFrame`,
and `VideoCarousel` is that same frame holding films. One player stands at a time — only the
shown video has a frame — and the films never advance by themselves, since the page cannot know
one is playing. From the `md` width the two cards share the row, quotes left, films right, each
centring what it holds at the taller one's height; below it they stack, the films ABOVE the
words (the ring of -20 had the words first). On the Appearance tab the two lists stand side by
side from the `lg` width, each with its rows, its remove and its add; a row the law cannot read
turns red and says why; at twelve rows the add button is gone.

The video rows follow the store only when the store says something the rows do not
(`useCommunityEditing`): an empty row is a link not yet written, and laying the stored list
back after every save would close it under the hand.

Plain contract. Guaranteed: no stored text chooses a frame's origin, path or parameters; the
face shows at most twelve videos, each once, and passes over what it cannot read; with no
readable video the quote carousel keeps the whole row at the height it had
(`tests/featuredVideo.test.ts`, `tests/autosave.test.ts`; the gate green at 1501 tests). Walked
in a browser on a page mounting the two carousels and the Appearance section with no backend:
at 1510 px two cards of 604 × 383 with 10 px between their inner arrows; at 388 px the films
above the words and no sideways scroll; the arrows and dots stepping YouTube, Vimeo, YouTube
and round again with one frame in the page; a stranger's link named in red and left off the
home; the add button gone at twelve; with every row removed, one card of 1248 × 334 — the
height the quotes had before. Both soils: the field is plain data on the community record,
written through `updateCommunity` by the hands that may already edit a community; no rule,
migration or command was changed and none knows the field by name.

Not guaranteed, not walked: the real home page under a host community; the editor under a
signed-in keeper with the autosave writing to either store; the rows' reconcile under a landing
save (reasoned, not run); the dark theme and a right-to-left tongue; the independent node.
Neither store checks the value or the cap — a hand outside the shell may store any text or
more than twelve rows; the reading law stands between that and the page, and the editor reads
such a field as the rows it can hold, so the next edit of the list writes it clean. Whether a
video exists, is public or allows embedding stays the provider's answer.

Named and not mended: the quote rows are not reconciled with the store at all — they adopt it
only when the tab is mounted (older than this ring). A visitor's browser still contacts the
provider of the shown video before any consent, and the starter privacy text still does not
say so. The shared row is taller than the quotes alone (383 against 334 at that width), because
the film keeps 16:9 at half the row. A swipe steps the quotes and not the films: a touch on a
player belongs to the player. The videos stand only where the quote carousel stands (signed
out, or signed in with no events); a custom landing does not show them. Nothing here is
deployed.

### 2026-12-08 — An offering stands on the home, and may be held as a gathering

WHAT WAS ASKED. Zoltán: a share button on offerings, the same way as on events; a details page
for an offering as an event has, with the description and the images; a card with the offerings
on the hero, similar to the events'; and that an event can be created from an offering.

WHAT CHANGED. The share pill an event wears beside its name became one component
(`components/ui/SharePill`) and the offering's face wears it too: the being door `/b/<lid>`,
through the device's share sheet where there is one, copied where there is not. The door
already opened an offering on both soils, and the share card already read a public pulse; on a
custom-landing face a shared offering now opens its own face where it opened the generic pulse
view.

An offering's face opens on its DETAILS, laid out as an event's: every picture in the gallery,
seen whole; what is asked after receiving, by whom it is offered, its bed and its door; then its
own words in the event's voice. Before, it opened on the lifecycle tree, and the gallery stood
only where there were two pictures or more. The lifecycle is the second section.

The signed-in home carries a second banner beneath the events', in the same frame (the events'
frame, lifted out unchanged as `components/app/HeroBanner`) with a card that is the event
card's sibling (`components/offerings/OfferingCard`: what is offered, the offerer's face, the
loves, the suggested appreciation). `hooks/useHeroOfferings` reads the first page of the feed
the Offerings tab reads and `domain/offeringEvent` `offeringsOnHero` keeps the LISTINGS that
stand. An offering made to a being is left out: it is addressed to one tree or vision and
waits on its leaf, and the home shows what a visitor could take up. The levels a broad feed
asks for are now said once (`domain/pulseVisibility` `feedLevels`); the events' scope and the
pulses, offerings and reaches tabs read that sentence, where the tabs kept a hand-copy.

The offering's author may open the event form from its face. `eventSeedOf` lays the form out
with the offering's title, words, pictures and door, at the offering's own level where the
event's place offers it and private otherwise; every field stays free. The event is born by
the ordinary birth and opens where the offering stood. An offering withdrawn or declined
offers no such hand; a paused one may be prepared for, an accepted one may be held.

A birth now whispers: a new event announces `events` and a new offering `pulses` (id-less, so
a refetch and never a prune), and pausing an offering announces its patch — so the home's
banners and the open lists follow without a reload.

Plain contract. Guaranteed (`tests/offeringEvent.test.ts`, `tests/pulseVisibility.test.ts`;
the gate green at 1521 tests; the independent application builds): the home shows only
offering pulses that are not paused and not made to a being, to a signed-in reader, read at
the levels the Offerings tab reads; only the offering's author is offered the event form,
never from an offering withdrawn or declined; the form's level is never wider than the
offering's unless the hand widens it; the door carried is a web door in the form the event's
own law stores. Both soils: the banner reads through `fetchOfferingPulses` and the event is
born through `createEvent`, hands both soils already had; no rule, migration, command, index
or field was added, and neither soil knows the feature by name.

Walked in a browser, read-only, on the origin's live data in Zoltán's own session (see the
finding below): the home with both banners at desktop width and in a 371 px frame with no sideways
scroll; an offering opened from its card onto its details, the picture whole; the share pill
and the Create Event pill on its face; the event form laid out with the offering's title and
picture at Public. Nothing was created, shared, loved or paused.

Not guaranteed, not walked: the birth of an event from the form, the newborn opening, and the
toast; the share sheet and the copied link; a paused offering leaving the banner; a reader who
is not the author; a custom-landing face; the dark theme and a right-to-left tongue; the
independent node in a browser. THE RELATION IS NOT RECORDED: the event does not name its
offering and the offering does not name its events, so neither face can show the other. If it
should be remembered it is a link (LIN: where a relation is kept, it is an entity), minted on
both soils with its own law — a ring of its own, not a field slipped onto the event.

Named and not mended. THE OFFLINE FOREST IS NOT OFFLINE: `npm run devui` starts the emulators,
but `VITE_USE_EMULATORS` never reaches the page — `getEnv` reads the build's static list
(`vite.config.ts` `clientEnv`, which does not carry it) and then `import.meta.env` through an
alias Vite does not fill — so the shell binds to PRODUCTION Firestore and Auth under whatever
session the browser holds. Found on this walk, older than this ring; the walk was kept
read-only because of it. The home's two cards (Home, Forest) now stand below two banners: on
a laptop screen they begin under the fold when a place has both events and offerings. An
offering with no suggested appreciation reads "0 light" in its details (as it did). The
Offerings tab still draws the general pulse card at every density; the new card stands on the
home alone. The tree's own share button keeps its hand-written copy (its older `?tree=` door).
Nothing here is deployed.

### 2026-12-08 — A gathering remembers the offering it is held for

WHAT WAS ASKED. Zoltán, after the ring above: make it possible to create an event from an
offering AND record the relation. Asked how, he agreed: shown both ways; only at birth, by the
offering's author, one offering for an event; and a public event from a members-only offering
names the offering only to those who may read it.

WHAT CHANGED. The relation is a link, `held_for`, from the event to the offering
(`domain/offeringEvent`), and no field on the event carries it — the ring above refused a
field, and this keeps that. It is minted with the event's birth, in the same atomic write, by
the hand that authors both:

- the origin: `createEvent(data, { heldFor })` writes ONE batch, the event and the edge.
  `firestore.rules` (`heldForAtBirth`, in the links' create law) proves the pair: the event
  does not exist before this write and does after it; the hand authors the newborn event and
  the offering; the offering is not withdrawn or declined. The event's own birth is judged by
  the pulses' law in the same batch, unchanged. No hand mints the edge afterwards — staff's
  link mint is excepted, as for a lineage — and none but staff's mend removes it.
- the node: the document door's `create` of a pulse may carry `heldFor`; the API then calls
  `seed.offering_event_birth` (migration 072), which holds the offering still, checks the same
  sentence, lets `seed.doc_write` judge and store the birth as it would alone, and inserts the
  edge. One transaction. The link command does not know the relation.

The faces read it through hands of one name on both soils. The event's About wears a door to
the offering it is held for (`getEventOffering`); the offering's details list the gatherings it
has been held as, the latest first (`getOfferingEvents`, ordered by `gatheringsOf`). Each end is
read by its own visibility law, so an offering a reader may not see is not named to them, and a
gathering they may not see is not listed. The shell asks the shared law (`mayRecordHeldFor`)
before the birth and speaks the refusal in the reader's tongue.

Plain contract. Guaranteed, on both soils (`tests/offeringEvent.test.ts`; nine cases in
`tests/rules/firestore.rules-test.ts`; six in `tests/seed/offering-event.postgres-test.ts`,
through the API as the runtime role; the gate green at 1529, the rules suite at 268, the node's
suite at 195; the independent application builds): the edge exists only if it was written with
its event's birth; only by the author of both ends; never to an offering withdrawn or
declined; never to what is not an offering, never from what is not an event; a refused edge
leaves no event and a refused birth leaves no edge; no client lays the edge down, an event
named after its own author included.

Not guaranteed. ONE OFFERING FOR AN EVENT holds on the node (one edge for one birth) and is
not provable on the origin: rules cannot count, so a hand writing its own batch could mint two
edges at one birth, both to its own offerings; the shell makes one, and the event's face shows
the first it can read. THE EDGE IS NOT MARKED WHEN AN END IS DELETED: links are immutable, so
"marked" was not available as agreed — the edge stays as the record that a gathering was held,
and the faces pass over an end that is gone. The link is world-readable like every edge: that
SOME offering stands behind an event (two ids) is public, though neither record is.

Not walked. No browser: `npm run devui` still speaks to production (the ring above), so the
birth from the form, the door on the event's About and the list on the offering's details are
proved by typecheck, the laws and the two soils' suites, not by eyes. The independent node in
a browser is not walked either.

Order of release, when it is released: the origin's rules before the shell (an older rule
refuses the batch, and with it the birth); on a node the migration, a fresh provision
(`seed:provision` — the runtime role needs the new hand; readiness says
`document_door_unavailable` until then) and the API before the shell.

Named and not mended. The node's `links_own_withdraw` policy now keeps `held_for`; it has
never listed `grounded_in`, whose start is a vision's id (the origin's rule excepts it for
exactly that reason). No client reaches the table but through the node's commands, so nothing
is open today; it is one word for the ring that next touches the policy. Nothing here is
deployed.

### 2026-12-08 — An offering stands in gardens, and is shared at a level

WHAT WAS ASKED. Zoltán: make it possible to share an offering public, at membership level, or
with the signed in; and to offer it in gardens, as trees can have many communities they are
rooted in. Asked how, he agreed: four levels (public first); "members" means the members of
any garden the offering stands in; the author picks the gardens, the tree's gardens suggested
first; the trees' door law; the offering then shows in each garden's Offerings and on its home
banner, and nothing else moves.

WHAT CHANGED. Two laws over one offering (`domain/offeringGardens`).

Where it stands is a link: `offered_in`, from the offering to the community. Only a listing
stands in a garden (an offering made to a being waits on that being's leaf). Its author stands
it where the door is open, or where the author is already inside (a member) or keeps the door.
A door keeper (the anchor, a keeper, a steward) welcomes another's offering only while it is
public. The author or the door keeper ends it.

Who may read it is the pulse's level: public, node, community, private. At the members' level
a member of a garden reads the offering only when BOTH hold: the author names that garden in
`membersOf` (at most three), AND the offering stands there.

- the origin: `firestore.rules` — `offeringStandsByDoor` in the links' create law; a delete
  clause for the author and the door keeper; `offeringGardenMembersRead` in `canReadPulse`;
  `membersOfInShape` at birth and in the author's edit (i2). No functions change, no index.
- the node: migration 073 — `seed.offering_garden_command` behind the link command;
  `seed.can_read_pulse(id, doc)` behind the pulses' policy and the document door;
  `seed.rule_pulses` now speaks first (the read by id, the statement's shape and author) and
  hands the rest to the law of 051, kept whole as `seed.rule_pulses_051`.
- the faces: the offer form chooses the level and, at birth, the gardens (stood in one by one
  once the offering is born; a door that stays shut is named and the offering stands
  elsewhere). The offering's page shows where it stands and holds the gestures. A place's
  Offerings tab and home banner show its own offerings, those standing in its garden and the
  viewer's own, each once (`offeringsOfPlace`).

WHY `membersOf` IS A FIELD. "Relationships are links, never arrays" — and the relation here IS
the link. But the origin's rules cannot enumerate links; they can only ask whether one named
link exists. So the offering must name the gardens to ask about. Named by the author alone, the
field also closes a hole the link alone would open: a keeper who welcomed a public offering
would otherwise widen its readers the day its author narrowed it. Read needs both, so neither
a welcome nor a bare statement opens anything. It is a parameter of the visibility level, as
`participantUids` is of a thread — bounded, author-written, and never the relation itself.
This is a judgement about the root's law, and it is Zoltán's to accept or refuse.

Plain contract. Guaranteed, on both soils (`tests/offeringGardens.test.ts`, seventeen cases;
ten in `tests/rules/firestore.rules-test.ts`; eight in
`tests/seed/offering-gardens.postgres-test.ts`, through the API as the runtime role; the gate
green at 1546, the rules suite at 278, the node's suite at 203; the independent application
builds): the door as stated above, for the author, the door keeper and everyone else; only
listings, only real gardens; the members' read in every combination of named, standing and
inside; a curated-out edge ends the read; a keeper's welcome never widens it; node for the
signed in, private for the author; the statement in shape at birth and edit, written by the
author alone; a member may love what they may read.

Not guaranteed, and where this differs from what was agreed.
- THREE GARDENS, not "any": the members' level reaches the members of at most three named
  gardens. One read on the origin may look up ten documents; the costliest reader (the founder
  of the third garden) spends nine. A fourth garden still shows the offering to those who may
  read it by another level. The offering's page says so when it stands in more than three.
- THE DOOR IS NOT EXACTLY THE TREES': an author who is already a member steps in at any door
  (a tree's carer needs an open door); a door keeper welcomes only a public offering (a
  keeper welcomes any tree); staff stand no one's offering. The first because the default door
  is `invite` and a member could otherwise never share with their own community; the second
  because an edge is half of a read.
- ON THE ORIGIN a members-level offering is reached by its id (through the garden's links, or
  its own `/b/` door), never by a list query; the node's lists carry it. The faces show the
  same things on both.
- An offering made to a being keeps no level choice and stands in no garden.
- The edge is not removed when the offering is deleted; the faces pass over it and a door
  keeper or staff may clear it.
- The links are world-readable: that an offering (an id) stands in a garden is public even
  when the offering is not.

Mended on the way. The node's `links_own_withdraw` policy now keeps `grounded_in` as well —
the word the ring above left for "the ring that next touches the policy".

Not walked. No browser, on either soil: `npm run devui` still speaks to production. The form,
the picker, the page's chips and the merged feed are proved by typecheck, the laws and the two
soils' suites, not by eyes.

Order of release, when it is released. The origin: the rules before the shell (an older rule
refuses `membersOf` at birth and the `offered_in` edge). A node: the migration and a fresh
provision TOGETHER, in one maintenance step — the pulses' policy calls the new gate, so
between the two every read of `pulses` by the runtime role fails — then the API, then the
shell. Nothing here is deployed.

### 2026-12-08 — A place chooses its ground; the node attests its charter

Asked by Zoltán: "make it possible to choose the bg pattern and let only validated (and the
lightseed hosted / database based) ones have the yantra based one, thus differentiating the
jewels in indra's net which follow a specific (or lightseed) charter" — and, on validation: a
link "from in this case lightseed to other communities", which the community may choose to
show, also as a badge.

What stands now (`domain/charterMark`, `domain/patternTile`).
- THE PATTERN. A community carries `pattern`: `plain`, `leaf` or `yantra`. Its keeper chooses it
  on the Appearance tab; the node's keeper chooses for the node through the node's own
  community. The shell reads it (`useConfig`) and lays the tile (`useSiteTheme`).
- THE YANTRA IS A CHARTER'S MARK. The shell draws it only where the database's own custody
  statement (`config/dataAuthority`) names lightseed's node by its true name. A place that has
  not chosen wears the yantra there — what every place wore before, so nothing changes on
  lightseed unasked — and the leaf anywhere else. A stored `yantra` in another database reads
  as the leaf; the picker there does not offer it.
- THE ATTESTATION is a link, `attests_charter`: from the community the database names as its
  governing node, to another community of the same database, carrying the hashes of the two
  root papers (GENESIS and LIN — the pair a bundle's head already carries). Given by that
  community's keepers alone (the anchor or a keeper link; no steward, no staff mint), never
  about itself. An edge that stands is not written over: it is withdrawn (the issuer's keepers,
  or staff's mend) and given again. The attested community cannot erase it.
- THE BADGE is the community's own choice (`showCharterMark`) AND a standing attestation. It is
  a door to the community that attested, where every word it has given is listed with whether
  it names the charter as it reads today or an earlier version.

Plain contract. Guaranteed on both soils (`tests/charterMark.test.ts`, thirteen cases; nine in
`tests/rules/firestore.rules-test.ts`; nine in `tests/seed/charter-attestation.postgres-test.ts`,
through the API as the runtime role; the gate green at 1560, the rules suite at 287, the node's
suite at 212; the independent application builds): who may attest and who may not; only the
community the custody statement names; only about another community that exists; the two
hashes in shape and nothing else on the edge; a standing edge refused, withdrawn and given
again; withdrawal by the issuer's keepers or staff and never by the attested community; the
two dials turned by the community's own keeper and no one else. The yantra tile is the tile of
commit 1181516 byte for byte (its hash is in the test).

Found in review, and mended before this ring was proposed. A community's `lid` is written by
its founder at birth, on both soils. The first draft trusted "the issuer's lid equals the
node's lid" — so anyone could found a community wearing the node's true name and attest in its
name. Now the origin asks the server-written lid index (`beings/{lid}`: first birth wins,
never re-pointed, no client write) whether the issuer IS the document that name addresses; the
node, which keeps no such index, refuses every attestation while two communities carry the
node's lid — the true node's too, until staff clear the twin. Both are tested. The same
equality still decides the CROWN (`deriveCrownRole`), where it only names a page; that is
older than this ring and is not changed here.

Not guaranteed, and where this differs from what was asked.
- VALIDATION DOES NOT YET CROSS NODES. A link lives in one database with both of its ends. A
  community on another node cannot be attested by lightseed, so today no database but
  lightseed's wears the yantra, and inside lightseed's database a place wears it by living
  there, not by being attested. The attestation adds the badge. What crossing needs is written
  in `root/QUESTIONS.md` ("A charter attested across nodes"); the signed attestation an
  independent shell could verify — named when this ring was planned — is not built.
- THE MARK IS A DRAWING. It is enforced by this shell and nowhere else: a shell someone else
  builds can draw any pattern. The honest claim is "verifiable at the issuer".
- THE HASHES ARE THE ISSUER'S STATEMENT. Each soil holds their shape, not their truth. The
  shell computes them from the papers it serves (`/root/GENESIS.md`, `/root/LIN.md`). Every
  edit to either paper turns every attestation into "an earlier version" until it is renewed.
- RENEWING is two acts (withdraw, then give). If the second fails the word is gone and the
  keeper is told.
- ON THE ORIGIN the lid index must hold the node's entry (`beings/<nodeLid>` → the lightseed
  community). If it does not, no one can attest; nothing else is affected. Not checked against
  production from here.
- ON THE NODE a twin of the node's lid silences attestation until staff remove it: the node
  does not refuse a second community with the same lid at birth. `seed.repair_lid_index`
  reports twins.
- BEFORE THE CUSTODY STATEMENT IS READ (the first paint, or a read that failed) the shell
  draws by the charter it was built with. A shell built with lightseed's charter against
  another database draws the yantra until that database answers.
- The dials are not validated by either soil: a value that is not a pattern reads as no choice.

Not walked. No browser against either soil: `npm run devui` still speaks to production, and
the Appearance tab needs a keeper's session. The three tiles were looked at, light and dark,
on a scratch page built from `domain/patternTile`; the leaf was made quieter after that look.
The picker, the switch, the badge and the Interbeing section are proved by typecheck, lint and
the laws, not by eyes.

Order of release, when it is released. The origin: the rules before the shell (an older rule
has no clause for `attests_charter`, so the gesture is refused; the pattern and the badge dial
work without the rules). A node: migration 074, then a fresh provision, before the API is
restarted (readiness asks for the new function at boot). Nothing here is deployed.

### 2026-12-08 — The living path is walked on both soils

Asked by Zoltán: "make sure the functional test run also for a postgres node."

Before this ring the living suite (`npm run test:living`: the Grove and the Crossing, ring
2026-08-15) ran only under the Firebase emulators. The node had many tests of single doors
(`tests/seed`), and no journey.

What stands now.
- THE PATH IS NAMED ONCE (`tests/living/path.ts`): twenty-four steps, twenty of the Grove
  (arrive, plant, trust, guardian, water, reach, vision, chain, signed, community, treeCircle,
  keeperCircle, lightHouse, event, eventCircle, heldAgain, love, parallelLoves, forest,
  treeKeepers) and four of the Crossing (export, attacks, seal, restore).
- THE ORIGIN'S WALK is what it was (`tests/living/the-node-multiplies.living-test.ts`); only its
  titles are now keyed to the path (`step('water', …)`). What a runner prints did not change.
- THE NODE'S WALK is new (`tests/living/the-node-multiplies.postgres-test.ts`): the same
  twenty-four steps in the same order against real PostgreSQL, through the real HTTP API as the
  restricted runtime role, with real bearer tokens. Each act goes through the door the shell's
  hand uses on the node (`src/services/independent`), in the shape it sends; beside each stands
  the nearest hand the law refuses, by status and by name. The
  installation's own hand (the database owner) does only what an installation does: the staff
  grant, the custody statement, the export and the restore.
- THE TWO KEEP STEP IN THE GATE (`tests/livingPath.test.ts`, in `npm run check`): it reads both
  files and holds their steps against the path. A step added to one soil fails the gate until
  the other walks it, or `NOT_ON_THE_NODE` says why it cannot. That list is empty.
- THE SCRIPTS: `npm run test:living` walks both soils; `test:living:origin` and
  `test:living:node` walk one. `npm run test:seed` runs the node's walk too, so CI holds it.

What the walk showed.
- The node's blocks verify under the SAME chain law that verifies the origin's
  (`verifyBlockSeal`, `verifyChain` with `canonicalRecompute`). Until now the node's tests
  compared one hash; no test had walked a node-born chain with the origin's verifier.
- The bundle law holds over a lived node world: 79 documents leave, the census, chain closure
  and names index are clean, the uid census is exactly the three beings; 57 documents land on
  the far shore, 22 names are rebuilt there and never imported, and all 16 verbatim collections
  read back with the same count and digest.
- The far shore's own door refuses a stranger's seal by one word (`untrusted_bundle`) and looks
  no further; a being lands only where the installation bound their login; local authority
  (the staff grant) does not cross.
- Life goes on there: a being who crossed signs in on the second database, mints on the tree
  he now anchors, and the one chain verifies from its genesis on the first shore to its new
  head on the second.
- Three hands loving ONE tree in the same breath leave an exact tally. The origin's walk can
  only hold this on distinct beings (the emulator answers a same-document race with a denial).

THE SOILS REFUSE IN DIFFERENT WORDS. Walking both made it plain; the root says "the same
`@backend` names and refusal keys".

| the act refused | the origin says | the node's API says |
| --- | --- | --- |
| a non-carer mints on a vision | `block_not_carer` | 403 `forbidden` |
| a guest forms the event's circle | `event_circle_not_hand` | 403 `forbidden` |
| a guest duplicates the event | `event_duplicate_not_hand` | 403 `forbidden` |
| a tree's last keeper steps down | `tree_last_keeper` | 409 `last_keeper` |

- MENDED, one line: the last reached a face. On a node the tree's page would have shown the
  bare word `last_keeper`, which is no dictionary key. `LifetreeDetail` now matches
  `last_keeper` inside either word and says `tree_last_keeper` — the same tolerant match
  `CommunityMembers` already uses for a community's last keeper. Read from the code; not
  seen in a browser.
- NAMED, NOT MENDED: the other three. The shell does not offer those gestures to a hand that
  would be refused, so the difference is reached only by a hand-made request; the node's walk
  asserts the node's words as they are.

Where the two walks differ in their acts (each soil in its own terms).
- A true name: on the origin the client writes its `lid` and a trigger indexes it; the node
  mints the `lid` when the profile is saved and keeps no index (the records are the index).
- A tree-keeping invitation and a keeper offer: documents the client writes on the origin,
  commands on the node. A knock, an acceptance and a step through a community's door: links
  the rules judge on the origin; on the node the shell's own routing law
  (`domain/seedLinkRoute`, used by the walk as the shell's graph port uses it) sends each to
  the community's command.
- A signing key: the origin's walk has the backend write the anchor; on the node the being
  anchors its own key through the signing command.
- The Crossing: the origin's walk gathers and restores by hand with the admin SDK between two
  emulator projects. The node's walk uses the node's real export and import
  (`seed/api/bundle.mjs`, what `seed:export` and `seed:import` run), with the binding of
  logins and the exclusion of local authority.
- The node in the walk wears the example charter's name (`node.example`), not lightseed's.

Not guaranteed.
- Neither walk drives the shell's own hands (`src/services/firebase`, `src/services/independent`)
  or a browser. Each sends what those hands send.
- The origin's walk is still not in CI (it needs the functions emulator). The node's is.
- The mirror holds the list of steps and their order. It does not compare what is asserted
  inside a step.
- The organs that need a world outside the database (mail, AI, pictures, DNS proofs, the node's
  face) and the scheduled clock are not in the walk; each has its own file in `tests/seed`.
- Both shores of the node's Crossing are databases of one disposable cluster, not two servers.

Rejected. ONE JOURNEY FILE OVER A SOIL INTERFACE: the acts differ in shape (a document judged
by rules there, a command here), and an interface of thirty acts would hide the differences
the walk is there to show. PARSING THE ORIGIN'S TITLES instead of keying them: a reworded
title would silently unhook the mirror.

Verified on 2026-12-08: `npm run check` (1564 tests, the mirror's four among them),
`npm run test:living` (24 steps on each soil), `npm run test:seed` (236, the walk's 24 among
them). The walk was also run with four expectations deliberately broken; each failed.

Answered beside this ring (Zoltán, 2026-12-08), on the ring before it: a place in lightseed's
own database wears the yantra by living there; no attestation is needed for the ground. That is
what was built (`domain/charterMark` `yantraEntitled`), so no code changes; the question is
closed in `root/QUESTIONS.md`.

### 2026-12-08 — One word for one refusal, on both soils

Asked by Zoltán: "make the refusal words the same please. And I'm still for no legacy code even
if it takes extra effort."

The living walk (the ring before) found doors where the node refused in words the origin does
not use. The cause was one: the node's database refuses first, with the general denial (42501,
said as `forbidden`) or a word of its own, before the shared law in `src/domain` can name the
refusal. The ring before mended one of them in the shell, by matching either of two words.
That mend is undone here: the node now says the origin's word, and the shell knows one.

What stands now (migration 075; `seed/api/server.mjs` `NAMED_REFUSALS`).

| Refused act | The word on both soils | Node status | The node said before |
|---|---|---|---|
| a hand that does not carry the chain mints on it | `block_not_carer` | 403 | `forbidden` |
| a circle or a copy is asked of what is no event | `event_circle_not_event` | 404 | `event_unavailable` |
| a guest forms the event's circle | `event_circle_not_hand` | 403 | `forbidden` |
| a guest duplicates the event | `event_duplicate_not_hand` | 403 | `forbidden` |
| a circle is asked of an empty gathering | `event_circle_no_participants` | 409 | `event_circle_unavailable` |
| a tree's only keeper steps down | `tree_last_keeper` | 409 | `last_keeper` |

- THE DATABASE STILL REFUSES FIRST. The four functions (`seed.block_context`,
  `seed.event_copy_context`, `seed.event_circle_context`, `seed.tree_resign`) are their
  earlier selves whole; only the code and message raised for these refusals changed (LS072 to
  LS077). Who is refused, and when, did not change, and no fact leaves the database for a hand
  that is refused.
- THE SHARED LAW SPEAKS THE SAME WORD. Where the judgment in `src/domain` refuses after the
  database let the facts through (`judgeEventCircle`, `eventDuplicationPayload`), the API now
  says that key too, where before it said `event_unavailable` for all of them.
- A COMMUNITY'S LAST KEEPER keeps `last_keeper`: that is the origin's word for a community.
- THE SHELL. `LifetreeDetail` matches `tree_last_keeper` alone again. The node's test that
  drives the shell's own minting hand (`createSeedBlockMint`) now hears `block_not_carer`.

Plain contract. Guaranteed: for these six refusals the node's API answers with the origin's
key, and each key has a sentence in the dictionary. Enforced by the two living walks (the same
six words are asserted on both soils, in the same steps), `tests/seed/migrations.postgres-test.ts`
(the codes) and `tests/parityAudit.test.ts` (the table against the dictionary and the
migration, in the everyday gate).

Not guaranteed.
- THE ORDER in which two refusals that both apply are weighed: a stranger who sends an unlawful
  block type hears `block_not_carer` on the node and `block_type_unlawful` on the origin.
- THE REST OF THE NODE'S WORDS. This ring was four doors. A count by pattern found about a
  hundred words the node's API can say; 28 are dictionary keys. Some of the others are the
  protocol's own, some are refusals with no sentence (`node_full` against the origin's
  `node_full_seed`, `witness_refused`, `door_refused`, `forbidden`). The working rule "the same
  refusal keys" is therefore not yet true of the whole node. It is named in
  `root/ARCHITECTURE.md` (Known debts) and is a ring of its own: door by door, with a test that
  holds every word the node can say to a sentence or a named reason.
- The refusals the origin has no word for keep the node's (`event_unavailable`,
  `event_circle_unavailable` for a broken lineage or circle binding).
- A browser: none of this was seen on a face.

Carrying it. A node: migration 075, then the API of this commit; an API of this commit on a
database without 075 still answers, with the old words. The origin: nothing to deploy for the
servers; the shell changes by one line that restores what it was two commits ago.

Verified on 2026-12-08: `npm run check` (1566 tests), `npm run test:living` (24 steps on each
soil), `npm run test:seed` (236).

### 2026-12-08 — The origin's words, on the node

Zoltán, after the ring before: "Commit, deploy and continue." Continuing meant the audit that
ring named: every word the node's API can say, held against the origin. Three readers went
through the migrations, the API and the origin's servers. This ring takes the first group they
found: refusals the ORIGIN ALREADY NAMES, where the node said something else. The rest is
listed under "Not guaranteed", in groups, and is not begun.

What stands now (migration 076; `seed/api/server.mjs` `NAMED_REFUSALS`).

| Refused act | The word on both soils | Node status | The node said before |
|---|---|---|---|
| a community is founded, or an event's circle formed, on a full node | `node_full_seed` with `max` | 409 | `node_full` |
| a tree is planted past the cap of its kind | `limit_lifetrees`, `limit_guarded`, `limit_secret_trees` with `max` | 409 | `tree_limit` |
| a hand that keeps neither the circle nor the tree forms the tree's circle | `not_hand` | 403 | `forbidden` |
| a keeping is offered at a tree that has no anchor | `tree_no_anchor` | 409 | `identity_needs_review` |
| a keeping is offered to one who already keeps the tree | `err_keeper_already` | 409 | `role_already_held` |
| a role is offered to one who already holds it | `err_role_already` | 409 | `role_already_held` |
| a guarding is taken up by one with no living tree | `guard_no_living_tree` | 409 | `living_tree_required` |
| a keeper's seat is taken up by one with no rooted tree | `no_tree` | 409 | `rooted_tree_required` |
| an alignment is answered that is not pending | `align_not_pending` | 409 | `alignment_unavailable` |
| an alignment is answered by a hand that is not its target's | `align_not_target` | 403 | `forbidden` |
| an alignment is accepted after one of its trees is gone | `block_no_bearer` | 404 | `alignment_unavailable` |
| an alignment is accepted after a hand stopped carrying its tree | `block_not_carer` | 403 | `forbidden` |
| love is given to what is not there | `err_love_target` | 404 | `love_target_missing` |

- THE DATABASE STILL REFUSES FIRST, and refuses whom it refused before. Six functions are
  restated whole (`seed.community_command`, `seed.tree_invite_command`, `seed.form_circle`,
  `seed.alignment_context`, `seed.apply_event_circle`, `seed.tree_command`); only the code and
  message raised changed. One refusal became two: "already holds it" now asks the anchor first
  and names a keeper as a keeper.
- A REFUSAL MAY CARRY ITS NUMBER. The origin's sentences for a full node and a planting cap
  hold `{max}`. The database raises the cap it just read as the error's DETAIL; the API sends it
  as `params` (digits only, read from that one field); the shell's hand turns word and params
  into the very line the origin's law speaks (`src/domain/seedRefusal.ts`, the `key::{json}`
  form of `domain/words`). A body that is not a plain word, or params that are not one to four
  small whole numbers under plain names, are dropped: nothing else from a node reaches a
  sentence.
- NO SHIM. The old words are gone from the API and no reader accepts both.

Plain contract. Guaranteed: for these refusals the node answers with the origin's word and,
where the sentence needs one, its number; each word has a sentence in the dictionary, or (for
`not_hand` and `no_tree`, the shared law's own keys) the same shell mapping serves both soils.
Enforced by `tests/seed/migrations.postgres-test.ts` (each code and message; one refusal
through HTTP with its number, compared with `nodeCapacityGate`'s own line),
`tests/seedRefusal.test.ts` (the hand's line equals the origin's law's line) and
`tests/parityAudit.test.ts` (the whole table: read whole, no code or word twice, every word a
sentence, every word raised under its code in 075 or 076 and under no other word there, a
counted word raised with its detail, no older table answering a named code first).

Not guaranteed.
- THESE WORDS ARE NOT WALKED ON THE ORIGIN IN THIS RING. The living walk asserts the six of the
  ring before on both soils; for the thirteen rows above the origin's word was read from where
  the origin says it (`functions/src/invites.ts`, `blocks.ts`, `circles.ts`; the shared law in
  `src/domain`; and, for `err_keeper_already`, `err_role_already` and `err_love_target`, the
  origin's own hand in `src/services/firebase`), and only the node's side is tested. The love refusal is the one
  the node's walk asserts.
- The database's own message is the word only in the functions 075 and 076 restate. Elsewhere
  the same code is raised under prose (`Bearer missing` for LS033); the API names by code, so
  the answer is the same.
- A backstop trigger on trees (migration 058) still raises LS015, said as `tree_limit`, and
  does not excuse staff as the command does. A person reaches the command's refusal first.
- THE AUDIT'S OTHER GROUPS, none begun:
  - the origin has a key and the node another, on doors this ring did not open: an alignment's
    note (`err_alignment_gone`, `err_aligned_only`, `err_alignment_settled`), a freeze that
    predates the key (`err_compromise_predates` against `invalid_command`), recovery
    (`err_recovery_*` against `recovery_not_open`, `recovery_changed`), `hand_withdrawn`
    against `forbidden`, a tree invite's expiry (the origin's accept does not check it), and
    `node_ai_validated_only` against `ai_validated_only`, which the node's hand still
    translates;
  - neither soil has a key: the origin speaks an English sentence written in its server and
    the node a bare word (witnessing a watering, taking up an offering, the key and recovery
    doors, the invitations' "not found" and "not for you", account deletion, the mail and AI
    quotas where the node has the key and the origin the sentence);
  - the node's own words a person can meet with no sentence (`ray_moved`, `event_unavailable`,
    `vision_missing`, `doc_changed`, `media_busy`, `profile_required`, `keeper_must_resign`,
    `door_refused`, `membership_required`, `request_missing`, `stay_overlaps`,
    `identity_needs_review`, and `forbidden` wherever the database's general denial is said);
  - places where the soils BEHAVE differently, which no word mends: a keeper who is also a
    member is removed on the origin and refused on the node; a steward's seat given to one who
    is not a member; a stay that overlaps; LS060 raised for two meanings (no domain, and a
    picture missing), of which the API can say only the first; a staff grant in
    `ProfileAdmin` with no catch.
- THE COUNT, CORRECTED. The ring before wrote "about a hundred words, 28 dictionary keys". By
  one stated pattern (the words in `seed/api/*.mjs` written as `error:'…'`, `[status, '…']`,
  a `NAMED_REFUSALS` row or `new Error('…')`) the API held 97 words at that commit, 24 of them
  dictionary keys, and holds 105 now, 35 of them keys. Many of the others are the protocol's
  own and are never shown. No test yet holds every word to a sentence or a named reason.
- A browser: none of this was seen on a face.

Carrying it. A node: migration 076, then the API and shell of this commit together (an older
shell would show `node_full_seed` with its `{max}` unfilled; an older API on 076 answers
`forbidden` or `invalid_command` for the new codes). The origin: nothing to deploy for the
servers.

Verified on 2026-12-08: `npm run check` (1578 tests), `npm run test:seed` (237),
`npm run test:living` (24 steps on each soil), the independent build.

### 2026-12-08 — The home reads again when it is returned to

Three asks from Zoltán after using the face: the events and the offerings side by side on a
desktop; "the offerings title breaks the profile offerings page on mobile"; and "refresh the
lists when a new offering or event is created, I clicked on the logo after an event duplication
and I haven't seen the event on hero."

- SIDE BY SIDE. From the `lg` width up, when both banners have something to show, they share
  one row, half each (`components/app/Dashboard`). With one of them, or on a narrower screen,
  each keeps the whole row as before.
- THE TITLE KEEPS ITS ROW. In `components/profile/ProfileOfferings` the standing ("Open —
  awaiting an answer") stood beside the title and never shrank, so on a phone the title was cut
  to a few letters. Below `sm` the standing now sits under the title, which may take two lines.
- WHAT THE COPY'S ABSENCE WAS. The copy he made (10:16 UTC) was born wearing its parent's date,
  30 September, as a copy is; the home shows what is coming, so it did not show a gathering
  dated in the past. He moved the date 51 seconds later. Reading the code found the whisper
  wired for both moments (`duplicateEvent`, `updateEvent`), so no missing line was found that
  explains a banner still stale AFTER the date was saved; if that is what he saw, the cause is
  not known. What is mended is the dependence itself:
  - the home's two banners read again each time the home is RETURNED TO, from another tab or
    from a being's page closed over it (`domain/arrival`, `hooks/useArrivalSignal`), whatever
    became of the whisper;
  - a birth is whispered without an id, and the open list of that kind now reads again by
    hearing it (`App`), where before each form reloaded the list itself and a copy made on an
    event's page did not.

Plain contract. Guaranteed: the arrival count rises once per return and never while staying
(`tests/arrival.test.ts`); the two hooks list it as a dependency. Not guaranteed: a copy still
appears on the home only once its date is in the future, by the home's own law; whether a copy
should be born without its parent's date is a question for the keeper, not decided here. The
layout and the hook were not seen running signed-in at desktop width: the phone-width face was
looked at, and the two layouts were tried there by rearranging the live page's own elements.
Both soils: nothing here touches a hand, a rule or a command.

Verified on 2026-12-08: `npm run check` (1578 tests). No rule, command or migration changed.

### 2026-12-08 — A copy is born without a date

The ring before left a question for the keeper: a copy wore its parent's day, so a copy of a
gathering already held was itself past, and the home hid it. Zoltán: "yes, born without a date."

- THE LAW. `COPIED_EVENT_FIELDS` no longer holds `eventDate` or `eventEndDate`. It is ONE list
  now (`src/domain/eventLineage.ts`): the origin's `duplicateEvent` kept a hand copy of it,
  which is removed; the node reads the same list through `domain/eventDuplication`. (It lives
  beside `lineageOfCopy` because the functions build cannot compile `eventDuplication`'s
  import of the public-name law.)
- WHAT FOLLOWS, BY LAWS ALREADY STANDING. An undated gathering never ages out
  (`domain/calendar` `isPastEvent`), so the copy stands on the home and in the events list
  from its birth; its card shows no countdown and its edit form opens with an empty date.
- THE WORD. `event_duplicated` now says the copy has no date yet (English, Arabic, Chinese).

Plain contract. Guaranteed: a copy's record carries neither date key, on both soils. Enforced
by `tests/seedEvent.test.ts` (the law) and the `heldAgain` step of both living walks (the
origin's callable in the emulators, the node's command over HTTP). Not guaranteed: that the
host ever gives the day; an unedited copy stays among the coming gatherings until it is dated
or removed. No rule, no migration: the node's `apply_event_copy` never required a date.
Copies made before this keep the date they were born with. Not seen on a face.

Carrying it. The origin: the functions (`duplicateEvent`) and the shell (the toast's words).
A node: the API of this commit; no migration.

Verified on 2026-12-08: `npm run check`, `npm run test:seed`, `npm run test:living` (both
soils), the functions build.

### 2026-12-09 — The days of a place

Zoltán asked for a calendar view of a community: a small icon beside the title of the home's
events banner and beside the search of the events and the beds; and, in the beds' calendar, for
each day a list of the beds available and occupied and a number like 1/12 — one occupied. In
the same breath: the mobile menu's words a little larger, and the pointer's hover in the menu
in the colour the item wears when active, as light as the grey was.

- THE LAW (`src/domain/placeCalendar.ts`). A gathering stands on every local day it touches,
  first to last (`eventDays`, over `domain/eventSpan`); `eventsByDay` lays a list on its days in
  the order the gatherings begin; `undatedOf` returns apart what has no readable date — a copy
  is born without one since yesterday's ring, and a calendar that dropped it would lose it. A
  day of the beds' calendar is the NIGHT that begins on it: `bedsOnNight` sorts the beds into
  occupied, free and unread by each bed's public occupancy, [arrival, departure) — the single
  bed's own reading (`domain/calendar` `isNightBooked`).
- NOTHING NEW IS READ. The events are the events tab's own feed; the beds are the beds page's
  own list (so each search narrows its calendar); a bed's nights are `readBedOccupancy`, dates
  alone and no guest, public on both soils — one read per listed bed when the calendar opens
  (`hooks/useBedsOccupancy`). No rule, no migration, no command, no new `@backend` name.
- THE FEED IS READ TO ITS END (`src/domain/wholeFeed.ts`, `hooks/useWholeFeed`). The events
  feed arrives 24 at a time as the reader scrolls; a month drawn from the first page would show
  empty days that are not empty. While the calendar is open the next page is asked for as each
  lands, never twice from one bookmark; the calendar says "still gathering" until the door has
  no more, and "not every event could be loaded" with a retry when a page did not arrive.
  `useForestFeed` now says which tab its pages were read for (`feedTab`): for one render after
  a tab change it still holds the tab before's bookmark, and the calendar must not ask from it.
- THE FACES. `components/ui/MonthCalendar` is the frame both share; `event/EventsCalendar`
  shows a day's count on a phone and its first two names from a tablet up, the chosen day's
  gatherings beneath, and "No date yet" apart; `beds/BedsCalendar` shows occupied/all on each
  day and, for the chosen day, the beds available and the beds occupied, each a door to the
  bed. In a calendar the Past switch and the density switch rest: the month chooses.
- THE MENU (`utils/tabTheme` `tabHover`). An idle pill or tile under the pointer wears its own
  destination's pigment — on a light bar the list box's tint (as pale as the slate-100 it
  replaces), on a dark bar the tone lifted and laid on thinly (as the white/10 was). The mobile
  tiles' words go from 8px to 11px (11px to 14px on a tablet), their icons from 16px to 20px.

Plain contract. Guaranteed: a gathering stands on each day it touches and on no other, at most
366 days of it; an undated gathering is listed apart; a bed counts occupied exactly on the
nights an accepted stay holds, the departure day free; a bed whose occupancy was not read is in
neither list and not in the total, and is named beneath. Enforced by
`tests/placeCalendar.test.ts`, `tests/wholeFeed.test.ts` and `tests/tabTheme.test.ts`.
Not guaranteed: that the number's total is every bed of the community — it is the beds this
reader may see on the beds page (housed beds of the visible Light Houses; loose beds have no
fetcher yet); a requested, unanswered stay reads free; a date is read in the reader's zone,
not the gathering's; a place with very many events is read whole, with no ceiling; the
calendar is not yet on a community's own profile tab.

Not seen running: the icon on the home's banner (the banner shows only to a signed-in reader,
and the local page reads production, where no write walk and no borrowed session belong); the
feed read page after page (its law is tested; its hook was read, not driven). Seen in a
browser with sample data: both calendars at 360px, 390px, 820px and desktop width; the events
and beds bands' new icons on the real local page; the menu's words and hover, English and
Arabic.

Carrying it. The shell only — on the origin a hosting release; a node carries it with its next
build. No rule, function or migration.

Verified on 2026-12-09: `npm run check`.

### 2026-12-10 — Rooms and furniture are marks on the bed

While adding beds Zoltán felt the rooms missing between a Light House and its beds, and asked
whether a bed container that can itself be booked was the way. His answers shaped the ring: a
double bed counts as two beds, each wearing a mark that says it is one side of a piece of
furniture and what kind — one big bed, or two or three that can be parted; the same idea for a
room, with a switch that lets other people come, so a room can also be a dormitory; and
*closed is atomic*.

- NO NEW BEING. A room and a piece of furniture are MARKS ON THE BEDS that wear them
  (`roomId`, `roomName`, `roomShared`; `pieceId`, `pieceKind` `'one' | 'joined'`,
  `pieceShared`), fields of the bed's own record. A guest may read a bed without reading its
  house, a bed already travels whole across the seam, and the bed's keeper already holds its
  edit door: no collection, no table, no export path, no new permission.
- THE LAW (`src/domain/bedUnit.ts`). A stay is asked of ONE bed and holds a UNIT: the bed's
  whole room when the room is not shared, else the whole piece it is one side of when the
  piece has other sides and is not shared, else the bed alone (`unitOf`; the outermost closed
  set wins). Only beds of one home under one keeper join a unit — a mark copied onto another
  keeper's bed reaches nothing. Marks that disagree read CLOSED (shared only when every bed
  says so). A room needs a roof: a loose bed stands in none; a loose double still stands. A
  piece does not stand in two rooms.
- NEVER LESS THAN WAS ASKED. The stay names what it asked (`unit`: `'piece'`, `'room'`,
  nothing for a bed alone), frozen with the rest of it. At the keeper's yes the unit is read
  as the place stands NOW: opened since, so that the stay would hold less — refused
  (`stay_unit_changed`, the guest asks again); closed since — accepted, and it holds the
  larger unit. So a guest who could not see every bed of a room is not trapped in refusals.
- ONE PLACE A NIGHT IS TAKEN. An accepted stay publishes its identity-free nights on EVERY
  bed of its unit, each entry carrying the stay's id; leaving `accepted` withdraws them from
  every bed. The refusal of a taken night (`stay_overlaps`) is judged on that occupancy, not
  on the list of accepted stays, so a stay collides with whatever holds a bed, whichever bed
  the other stay was asked of. Each bed's own calendar, and the beds' calendar of 2026-12-09,
  stay true with no change.
- BOTH SOILS. Origin: `functions/onStayWritten` reads the stay, the unit's beds and their
  occupancy in one transaction and judges with the same `stayAcceptProblem` the shell reads
  first; a refused yes is returned to `declined`; the withdrawal finds the entries by
  `stayId` (a collection-group field index, `firestore.indexes.json`). `firestore.rules`
  lets a stay carry `unit`. Node: migration 077 — `seed.stay_unit` (the law in SQL, held to
  `unitOf` bed for bed by `tests/seed/documents.postgres-test.ts`), the `stays_occupancy`
  trigger refusing at the write (LS046 `stay_overlaps`, LS087 `stay_unit_changed`) under a
  lock on the keeper, `seed.rule_stays` allowing `unit`. The same two words in
  `NAMED_REFUSALS`.
- THE FACES. `beds/BedPlace` on a bed's page: everyone reads its room and furniture; its
  keeper chooses or names the room, opens it, joins the bed to another as one piece, says
  its kind, opens a side, parts it (`hooks/useBedKin`, `hooks/useBedMarksHand`). A bed may be
  born in a room (`PlantBedModal`). Lists stand by room (`beds/RoomHeading` in the Light
  House and on the beds page). `BedCalendar` reads a night as taken when any bed of the unit
  holds it, says what a stay here will hold, and shows the keeper every stay that touches
  the bed. `getBedStaysForHost` and `getMyBedStays` are gone: the calendar reads the home's
  stays.

Plain contract. Guaranteed: no bed is held by two accepted stays on one night; a closed room
or piece is never split between parties; an accepted stay keeps exactly the nights it was
given, whatever the keeper marks afterwards; an open bed behaves as before; a stay is never
given less than it asked; only the bed's own writers set its marks. Enforced by
`tests/bedUnit.test.ts` (the law), `tests/rules/firestore.rules-test.ts` (the `unit` field,
the marks' writers), `tests/seed/documents.postgres-test.ts` (the node's trigger, the SQL
held to the domain, two acceptances at one moment), `tests/indexes.test.ts` and
`tests/parityAudit.test.ts`.
Not guaranteed: a request for several open beds at once (a party in a dormitory asks bed by
bed); a count of guests; a leaf on every bed of the unit (the leaf grows on the asked bed);
the shape of the marks at rest (neither soil validates them; every reader reads defensively);
a room's existence apart from its beds (it is there while a bed wears its mark); that a
change of room or piece lands on all its beds at once (one write per bed; a half-landed
change reads closed, the safe side); that a guest sees the whole unit (the soil judges with
every bed); that the beds' calendar tells one party in a private room from a full room (every
bed of it reads occupied). The origin's reconciler has no test of its own: it is the tested
law between Firestore reads and writes.

Not seen running: the origin's function and index (no emulator walk; they work only after
they are deployed), and the real pages against real data (the local page reads production,
where no write walk belongs). Seen in a browser, on a throwaway page over an in-memory soil
that judges with the real law: the lists by room, the keeper's controls (a new room, a
double joined), a private room asked through one bed and held on all three, another party
refused those nights by any bed, a double in a dormitory holding both sides and not the bunk
beside it, and a piece opened while a request waited — refused in words, then accepted once
closed again.

Carrying it. Origin, in this order: the rules, `firestore:indexes` (the function's
withdrawal needs the index built), the functions, then the shell on the app and each face.
An entry published before this ring carries no `stayId`; it held one bed and is withdrawn
there by path. A node applies migration 077 before starting the API of this commit and
serves this commit's shell with it.

Verified on 2026-12-10: `npm run check`, `npm run test:rules`, `npm run test:seed`, the
functions' `tsc`, `npm run build:independent`.

### 2026-12-13 — A tree dissolves; a being is a holon

Zoltán, 2026-12-11: "I'd like to incorporate fully the holon idea of entities (Ken Wilber) …
agency, communion, transcendence, dissolution. Agency is the seeding and the drive to grow, the
I. Communion is the horizontal growth, union, merging. Transcendence is the growing,
transforming upward and dissolution is completion or death, the wind blowing the mandala of
creation into everything." Three of the four already lived here: the lid, the chain and the
anchor; the links and the twin blocks; the circle that becomes a community and the bed that
graduates. The fourth did not. A tree could only be deleted, and GENESIS already said otherwise
of the first one: Mahameru died. "It was not lost: it dissolved into Nature".

Decided, in his words and by his yes to each:
- A tree dissolves INTO another tree, whose keeper says yes, or into THE WIND, which has no
  receiver. It is begun from the tree that dissolves. Union upward (two trees into a new third)
  is a later ring.
- "Information never dies, right?" What ends is the tree's agency, never its story: its lid,
  its chain and its face stay; the chain takes one last block, which carries the reason
  (died, completed, given), and is closed. The field is `dissolvedAt`, which he chose over
  `diedAt`.
- Nothing crosses silently. Keepers, guardians, grounded visions, the tree circle and a Light
  House stay with the dissolved tree as its history; the receiving tree invites anew whoever it
  wishes.
- Every keeper says yes, then a window of seventy-two hours, then a keeper seals it by hand. No
  timer dissolves a tree. Any keeper of either tree stops it before the seal, and then nothing
  is written on any chain.
- A keeper whose only living tree it is loses their standing with it, and a modal says so
  before their yes.
- Delete remains only for a tree that "was just an act without following care" (and, for now,
  for a bed and a secret tree, and as staff's mend).
- The four drives show on a being's face as one mark, a circle quartered in four, which opens
  the four quarters with what each drive is and how it lives in that kind of being ("in the
  end lightseed is a holon itself"). Told as story, never as a score.
- Beds are left as they are for now; a secret tree dissolving is a later ring.

How it stands with "whole beings, freely related, never absorbed" (INTERBEING_MATRIX): a
dissolved tree is not absorbed. It keeps its own name, chain and page; the receiving tree gains
one block and one link (`A__dissolved_into__B`) and none of the other's seats or grounds.

How it stands with LIN's second principle: the relation between the two trees is two links
(the knock `dissolve_request`, the sealed `dissolved_into`). The keepers' yeses are a map on
the dissolving tree's own record (uid → moment), one being's many hands becoming one voice;
the receiving keeper's yes is held on that record too while the intent is pending, so one
record is judged at the seal. Said in the law's header, not hidden.

Built in three steps, each on both soils:
1. The law, `src/domain/dissolution.ts` (4c806d2).
2. The hands: the origin's callables and rules; the node's migration 079 and
   `POST /v1/dissolution/command` (13886f9). With them, "one name, one being": a tree and a
   community can no longer be born under one id (6ab807f, migration 080).
3. The faces and the holon mark, one shell code for both soils with no new hand, rule or
   migration (0211187): `components/lifetree/TreeDissolution.tsx`, `hooks/useDissolution.ts`,
   `domain/views/dissolution.ts`, `components/ui/Holon.tsx`, `domain/holon.ts`.

Guaranteed, and what holds it: the law's header in `src/domain/dissolution.ts` carries the
whole contract. In short: every act asks the law inside one transaction on the server; no
client hand writes the intent, the end, the knock or the sealed link, or deletes a tree; a
dissolved tree's chain is closed to every hand; the faces offer a hand of the dissolution
only where the law lets it pass; a dissolved tree is never the session's active tree and its
page and card offer no hand that writes on it or its chain, staff's edit apart
(`tests/dissolution.test.ts`, `tests/dissolutionView.test.ts`, `tests/holon.test.ts`,
`tests/rules`, `tests/seed/dissolution.postgres-test.ts`, the step `dissolve` of the living
walk on both soils).

Not guaranteed, said plainly:
- An account's departure breaks it. The purge on both soils removes the trees a being anchors,
  dissolved ones included, and every block they authored, so a sealer's leaving takes both
  dissolution blocks. Zoltán leans the other way ("history can't be erased I think and the
  trees should be left alive digitally also by default"); it is not built, and the right to
  erasure is not answered (QUESTIONS).
- No mail or push tells a keeper that a yes is asked; they learn it on their own profile or on
  the tree's page.
- The only-tree modal is the shell's; the server does not ask for it.
- The open guardian door asks no life on either soil (`openToGuarding` in the rules,
  `seed.link_command`): the face withholds it on a dissolved tree, a direct write is not
  refused.
- A dissolved tree still counts against its anchor's planting cap.
- The law lets a tree dissolve into a tree that is itself dissolving.
- The holon mark's sentences are held true by review alone; a bed, a secret tree, a Light
  House and the node wear no mark yet.
- The rest of the list stands in the law's header (a keeper seated in the instant of a seal,
  staff's mend of other sealed fields, the node's five-minute stamp).

Found by review before the faces were committed, and mended in the same commit: the forest
card offered validation and a snap on a dissolved tree; the tree's page judged its life from
the copy it was opened with; the knock's receiving yes was offered without asking the law;
one page instance served two trees; a dissolved tree's page still offered the guard, a
ground's acceptance and a carried pulse, and withheld the export; a dissolved guarded tree was
listed twice on its anchor's profile.

Not seen running: a real signed-in dissolution on production. The faces were seen on a
throwaway page with a pretended session and every server hand blocked, in English, Arabic and
Chinese; the hands are walked by the living suite on both soils, not by a person.

Carried. Origin: functions and rules on 2026-12-12 with the hands, the shell on the app and
each of the five faces on 2026-12-12 and again on 2026-12-13 with the faces. Zoltán's audit of
the origin for a tree and a community under one id (`scripts/audit-shared-ids.mjs`,
2026-12-13): 40 trees, 12 communities, none shared. A node applies migrations 079 and 080
before starting the API of these commits and serves this shell with it.

Verified on 2026-12-13, at 0211187: `npm run check`, `npm run test:living:origin`,
`npm run test:living:node`. `npm run test:seed` passed earlier that day, before the review's
mends, which touched no node code. Not run that day: `npm run test:rules` and
`npm run build:independent` (no rule and no node hand changed in step 3).

### 2026-12-13 — The open guard asks whether the tree lives

The ring above named it among what was not guaranteed: a being could still make themself a
guardian of a dissolved tree, on both soils, because the open door asked only that the tree be
neither private nor secret. Zoltán: "close the guardian door next".

Decided: a dissolved tree takes no new guardian. Its circle stays as its history; one who
already guards it may still lay the guarding down, and its keepers may still take one back.

One law, `domain/guardianship` `treeTakesOpenGuard` (not private, not secret, not dissolved).
The face asks it (`TreeCircle`); the origin holds it in `firestore.rules` `openToGuarding`; the
node holds it in `seed.link_command` (migration 081, one line rewritten from the catalog).
Both refuse without a named word, as they already refuse a private tree: a bare denial on the
origin, 403 `forbidden` on the node.

Guaranteed: no being makes themself a guardian of a dissolved tree, through the origin's rules
or the node's link command; a guardian lays the guarding down and a keeper takes one back as
before (`tests/guardianship.test.ts`, `tests/rules/firestore.rules-test.ts`,
`tests/seed/dissolution.postgres-test.ts`; each of the two soil tests was seen to fail with
the mend taken out and to pass with it).
Not guaranteed: a guardian link laid on a dissolved tree before this mend stays, and nothing
looks for one; staff's link mint on the origin (the `link_mint` hand, which may lay any link
on any being) asks nothing of the tree's life, and the node's link command lends staff no such
hand; the invitation's path was already closed and is untouched.

Carrying it. Origin: the rules. A node applies migration 081 before starting the API of this
commit. The shell changes no behaviour (the face already withheld the door).

Verified on 2026-12-13: `npm run check`, `npm run test:rules`, `npm run test:seed`.

### 2026-12-13 — A bed with the signup

Zoltán: "I would like the event signup to have a modal where we can choose to add a bed for a
number of nights to it, selecting from a calendar showing only the event days. This model is a
switch in the event creation / edit page."

Decided: a gathering may offer beds with its signup. The switch is a field on the event,
`eventBeds`, set in both event forms (the standalone form, `modals/EventModal`, and the form of
a community's or a being's Events tab, `sections/EventsSection`) and turned by the hand that
may edit the event. Where it is on and a night of the gathering is still ahead, enlisting a
tree opens a modal: the tree that will stand there, and a switch to add a bed. With the bed,
the nights are chosen on a calendar that holds the gathering's days and no other, and the bed
among those offered that are free for all of them. Joining stays the participant link it
always was. The bed is an ordinary stay of an ordinary bed, answered by the bed's keeper as
any other; the stay remembers the gathering it was asked with, and the keeper's list of
requests names it.

One law, `domain/eventStay`:

- the switch reads on only as the boolean `true` on a record of type event (`offersBeds`);
- the nights of a gathering (`eventStayWindow`): one arrives on a day of the gathering and
  leaves on a later one, at the latest on its last day; a gathering of one day has the one
  night that follows it;
- the gesture (`pickEventNight`) is the single bed's own: a tap names the arrival, a later tap
  the departure; when the bed is first added the whole span still ahead is chosen
  (`wholeEventStay`);
- whose beds (`gatheringHouses`): a gathering never lists the beds of a house whose keeper has
  not stood beside it. A gathering of a community — born or adopted there by the community's
  keeper, or by staff — offers the housed beds of the Light Houses that shelter that community
  (the house's primary community or its `shelters` edge, both laid by the house's own keeper).
  A gathering without a community offers the housed beds of the Light Houses its author keeps,
  and no other. Always as far as the reader may see them; a bed is listed only when every bed
  of the unit its stay would hold (`domain/bedUnit`) was read and is free for the whole range
  (`bedsFreeForNights`);
- the two writes (`signUpWith`): the range is judged, then the tree is enlisted, then the bed
  is asked; each outcome has its own word (`signupWord`);
- what the stay remembers (`stayEventMark`): the gathering's id, and its title, cut to 240
  characters, only when the gathering is public.

Three findings shaped it. The first draft offered a standalone gathering every bed rooted at
its door, so any signed-in being could make an event at a face's door and list that place's
beds: the review named it, and the law now asks who keeps the house. The stay is read by the
bed's keeper, who may not be allowed to see a gathering that is not public, so such a
gathering is named on the stay by its id alone and the keeper reads "asked with a gathering".
And a reading that fails is told apart from an empty one: the modal says the beds could not
all be read, never that there are none, and a night is called full only when every bed was
read.

Chosen in the making, and Zoltán may turn any of them: the last day of a gathering is a day to
leave on, never to arrive on; a tree that already stands at the gathering may ask for a bed
from the participants list ("Add a bed"), and the reader's own bed asks for the gathering are
listed there with a way to withdraw; a gathering whose nights have passed, or that has no day,
is joined in the one tap it always was; a copy of a gathering carries the switch
(`domain/eventLineage` `COPIED_EVENT_FIELDS`); the switch is outside the event's sealed fields,
as its capacity is. The stay names its gathering in a field, as it names its bed and its
guest's tree, not in a link: a stay is not a being of the LIN, and no reading walks from a
gathering to its stays.

A latent defect was mended on the way: `domain/bedUnit` `unitIsFreeFor` passed over every held
range that carried no stay id when no stay was being excepted, so such a range read as free. A
range without an id is now held; only the stay named is passed over
(`tests/bedUnit.test.ts`).

Guaranteed:

- only a hand that may edit the gathering turns the switch — the author, the keeper of its
  community, staff — through the origin's rules ((f) and (f2) name the key) and through both of
  the node's doors (`seed.rule_pulses_051`, the events command; migration 082);
- the calendar holds the gathering's days alone, and a range outside its nights is refused
  before either write (`event_stay_outside`, `event_stay_undated`; the stay's own law still
  judges the past, the order and the 90 nights) — `tests/eventStay.test.ts`;
- the modal lists a bed only from a house whose keeper stands beside the gathering, only when
  its whole unit is free for the whole range, and never a bed whose nights could not be read;
- a failed ask after the tree was enlisted says that the tree stands and the bed was not
  asked;
- a stay's `eventId` and `eventTitle` are short strings on both soils (1 to 128 characters, at
  most 240), frozen with the rest of the stay after its birth; the shell writes a title only
  for a public gathering (`tests/rules/firestore.rules-test.ts`,
  `tests/seed/documents.postgres-test.ts`, `tests/seed/migrations.postgres-test.ts`; each
  soil's new tests were seen to fail with the mend taken out).

Not guaranteed:

- no soil judges a stay's nights against the gathering. The name of a gathering on a stay is
  the guest's word, as its note is: no rule or migration asks that the gathering exists, offers
  beds or holds those nights, nor that the guest's tree stands there. It grants nothing — the
  keeper answers every stay. The face alone keeps the range inside the gathering's days;
- which beds the modal lists is the face's law and not a permission: any signed-in being may
  ask any bed they can see, as before, and a hand that writes to the soil directly may put any
  gathering's name, and any title, on its own stay;
- the signup and the stay are two writes, and nothing is rolled back: a failed ask leaves the
  tree enlisted;
- leaving the gathering does not withdraw the stay, and withdrawing the stay does not leave the
  gathering;
- a requested stay that has no answer yet reads free, so two beings may ask the same bed for
  the same nights, and the keeper chooses;
- the gathering's host does not choose among the beds of the houses and is told nothing of the
  asks (the bed's keeper is); loose beds are not offered; a reader sees only the beds they may
  see; no reading lists a gathering's stays;
- the gathering's page says a bed can be asked for wherever the switch is on and a night is
  ahead, whether or not any bed is offered: the beds are read only when the modal asks;
- no soft hold is placed while the modal is open (the single bed's calendar places one);
- a day is read where the reader stands, never in the gathering's own zone (`domain/eventSpan`);
- the soils hold the switch's key, not its value, through the document doors (the trust
  `eventMaxParticipants` has); the node's events command asks for a boolean when the switch is
  there.

Carrying it. Origin: the rules (the event's edit doors, the stay's two fields), the functions
(`duplicateEvent` reads the copied fields from the one list) and the shell. A node applies
migration 082 before starting the API of this commit: the API sends the switch with every
event draft, and the functions before 082 refuse a key they do not know; 082 itself still
takes a draft without the switch, so the API before this commit keeps working after it.

Verified on 2026-12-13: `npm run check`, `npm run test:rules`, `npm run test:seed`,
`npm run test:living`, the independent build and the functions build. An independent review
read the diff on the four layers; its findings are the three above, the second form, the
untested hand, a title with `$` in the keeper's line, and the dead tap on the last day — each
mended and tested. The faces were looked at in a throwaway harness over a stub backend, with
sample data and no soil touched: the modal with and without the bed, a gathering of one day,
one crossing two months, one past and one undated, a full night, no beds, beds unread, the
failed ask, the event form's switch, the keeper's list, in English, Arabic and Chinese.

### 2026-12-13 — The offline forest is offline

Zoltán: "And mend the local dev binding please if needed." It was needed. Since the ring of
2026-12-08 this stood as named and not mended: `npm run devui` raised the emulators, but the
page never heard of them and spoke to production in whatever session the browser held.

The cause. The page reads its environment from one list, `clientEnv` in `vite.config.ts`
(`__STATIC_ENV__`, laid onto `window.process.env` by `utils/polyfill`). `.env.emulators` sets
`VITE_USE_EMULATORS`, and the list did not carry it, so `getEnv('VITE_USE_EMULATORS')` in
`services/firebase/core.ts` was empty and no SDK was bound to the local suite.

The mend. The list carries the switch, and only in the `emulators` mode.

Guaranteed now:
- in the `emulators` mode (`npm run devui`) the page binds Auth, Firestore, Storage and
  Functions to 127.0.0.1, on localhost only (`core.ts` guards the host a second time);
- no other mode carries the switch, a shell that happens to export it included.

Not guaranteed:
- no test holds this; it is a build setting, proven by reading the config in four modes and by
  one walk;
- `npm run dev` (the development mode) speaks to production, as it always did: that is the
  keeper's own door to the living soil, not a mistake;
- `devui` starts no Functions emulator, so a callable fails locally instead of reaching
  production;
- expected, not observed (the walk used another port to leave it alone): a browser holding a
  production session on `localhost:3000` may be signed out there the first time `devui` runs
  on that port, because the Auth emulator does not know that login.

Verified on 2026-12-13: the config read in four modes (production, production with the switch
exported in the shell, development: absent; emulators: `true`); the page served in the
emulators mode on another port, with the emulators raised from `.emulator-data` and nothing
written back: the switch read `true` in the page, every Firestore request went to
`127.0.0.1:8080`, and none left for `googleapis.com` or a function host. `npm run check`.

### 2026-12-13 — A membership is paid on its own rail

Zoltán: "I need one more functionality, the membership with Stripe payment. Three level of
membership, each with a configurable amount. Now let it be 1, 2 and 3 euros. All three levels
would have a list of what is offers. Default: 1: access to online resources, offerings and a
tree taken care for the member. 2: one bed stay for free extra. 3: Online founder." Asked
whose it is, he answered "each community with node default, so communities could override";
how often: every year, renewing; the tree: "The member would be offered the trees to be
guarded. A higher tier (3) would ask for a new tree to be planted." On the money: one account
for the node, each payment recorded with its community, and "Aristoware Ltd. will hold the
Stripe account, set it so please."

On light he first leaned toward buying it ("how much light is offered for the tier would be in
sync of what is the offering"). Held against the root — kindling by witnessed care is the only
origin of light, a ray purchases nothing, light is never shown beside euros — he chose: no
light from the payment; light comes through the guarding the membership offers, as it always
did. And he added: "Still not sure." So nothing here forecloses a gift of glow later, and
nothing here mints, moves or prices light.

Decided: it is built in two steps, each walked for real before the next. THIS RING IS STEP
ONE: a being a community has admitted pays for one of three yearly levels on the payment
rail's own page; the node records the standing and each payment with its community; the level
is shown to the member and to the community's keepers; a member is shown the community's trees
that are open to guarding. STEP TWO is not built: the money's shares made visible, the gift
night of level two, the planting asked by level three (the community's keepers plant, the
member becomes a keeper of the tree, the planter stays one).

One law, `domain/paidMembership`, compiled into both soils:

- the plan (`nodePaidPlanOf`, `paidPlanOf`): the node's keeper sets `config/membership` — a
  switch, three amounts, three lists; a community's keepers set the community's own
  `membership` field, the same shape. A level is offered only where BOTH switches are on; each
  amount and each list is the community's where it wrote a sound one, the node's otherwise;
  the birth values are 1, 3 and 7 euros (first 1, 2 and 3; the same evening Zoltán: "Set the
  default membership fee to 1, 3 and 7 pls."). An amount is whole cents between €0.50 and €10,000;
- who may take a level (`paidStartRefusal`): one the community admitted (the member link, a
  keeper link, the anchor), one of the three levels, no standing already held;
- the payment page (`startPaidMembership`, `paidCheckoutParams`): a yearly subscription at the
  plan's amount, read by the server through the law. The request carries the community's id
  and the level, and nothing else;
- what stands (`takeRailEvent`, `syncPaidSubscription`, `paidSettle`): the rail's own
  subscription, asked of the rail again at every event and when the member comes back. A
  later reading never yields to an earlier one; a standing never yields to another
  subscription; one who never stood is given no ended record; a subscription the rail no
  longer knows is read as over;
- no one is sent to pay twice: before a page opens, the node asks the rail about the page it
  opened earlier for the same standing. Open: it is closed first. Paid: it is settled, and the
  asking is judged like any standing. Paid and not yet confirmed: refused by name
  (`paid_membership_pending`). The page stays noted until what it paid for is settled
  (`closePage`, the last step). What is over in the node's record is asked of the rail too:
  resumed there, it stands and nothing is charged; held open there (unpaid, paused), it is
  ended there before another page opens;
- the way back (`paidReturnOf`, `paidYearRanOut`): the address carries one word — paid, left,
  or back from the page where a standing is managed. It proves nothing; it only tells the
  shell to have the node ask the rail. The same asking is made, once per visit, when a
  standing's year has run out with no word heard;
- the renewal (`invoice.upcoming`): where the membership is no longer offered or the being is
  no longer admitted, the next year is ended at the rail and the paid year is kept;
- leaving the node (`endPaidMembershipsOf`): what a being pays for is ended at the rail before
  anything of theirs is removed — every subscription the node bound, and what hangs on a page
  still noted as open (open: closed; paid and not yet heard: its subscription ended). A rail
  that cannot be reached stops the departure, by name (`paid_membership_leaving`).

THE ROOT MOVES, and says so:

- ROADMAP, "Deliberately not yet", held: no money-denominated prices in the UI until the care
  economy's rail ships whole. From this ring a price in euros stands in two places: the level
  cards of a community that offers the membership, with the keepers' sum of payments beside
  them, and the node keeper's plan. Everything else in that entry stands: no cash equivalent,
  no conversion, no balance, and light never beside currency. The default lists under an
  amount hold no line about light (`PAID_DEFAULT_OFFER_KEYS`, held by a test); light is named
  only on the card of the trees, which carries no amount.
- ROADMAP, "The payment rail buys light, not access": the first rail is alive and it is this
  one. It does not yet write `supports` or settle stays, it pays no carer, and it shows no
  flow. What it keeps of that entry: no function of the shell asks for a level, so a payment
  opens no door and closes none, and whoever was a member before keeps everything free
  (LIN, principle 8).
- LIN, principle 8, "the care economy pays people, not platforms": in step one the whole
  payment is received by the legal body the node's charter names, here Aristoware Ltd., and
  what a community is owed is paid out by hand from the ledger this ring keeps. That is a
  platform receiving, named plainly, until step two shows the shares.
- Level one's own words, "access to online resources": the list is what the community says a
  level offers. The code gates nothing by it.

Chosen in the making, and Zoltán may turn any of them: the node's keeper is staff, and a
community's plan is written by its keepers and by no one else (anchor or keeper link; a
steward keeps the door, not the money; the staff hand that edits a community does not reach
its plan, so the second yes is never staff's); a level is seen by the member, the community's
keepers and staff, and by no one else (a public list of founders waits for his word); the
ledger of payments is read by the community's keepers and staff (the member reads their own
invoices on the rail's page); the rail is told nothing about the
person — no name, no address, no id of ours; a change of level is the member's own two acts
(end at the rail's page, take another when the year has ended); a changed amount holds for new
memberships, a standing one renews at the amount it began with; a refund or a dispute marks
the payment's record, at the amount the rail's own charge holds, and leaves the standing to
the rail; no tax is calculated (the account
holder's matter); the standings, the ledger and the rail's ids do not cross to another node
(`domain/bundle` TRAVEL_PLAN: excluded), because the far node holds another account or none.

Guaranteed:

- the amount charged is the one the server reads from the two plans. No request names an
  amount: the origin's callable reads only the community and the level, the node's door
  refuses any other key (`seedPaidCommand`) — `tests/paidMembership.test.ts`,
  `tests/seed/paid-membership.postgres-test.ts`, `tests/living/paid-membership.living-test.ts`;
- the node's plan is written by staff alone, a community's by its keepers alone — not a
  member, not a steward, not staff — on both soils (`firestore.rules` `config/{configId}` and
  the community's update; the node's `seed.rule_config` and `seed.rule_communities`, both
  mended by migration 083) — `tests/rules/firestore.rules-test.ts`, the node's suite;
- a standing and a payment are written by the server alone, from the rail's own subscription
  and invoice, never from the browser's return and never from a field of the event beyond its
  ids. An event is read only after its signature is proven over the raw body
  (`functions/src/paidMembership.ts` `stripeWebhook`; the node's `POST /v1/stripe/webhook`).
  Origin: `memberships`, `membershipPayments`, `membershipRail`, each `allow write: if false`.
  Node: `seed.paid_memberships`, `seed.paid_payments`, `seed.paid_rail`, reachable through
  definer functions alone;
- a standing is read by its member, the community's keepers and staff; a community's ledger by
  its keepers and staff; the rail's ids by no client. `get` resolves by path, a list is held
  to one's own or to one kept community — the rules suite; the node's `seed.paid_mine`,
  `seed.paid_of_community`;
- the return from the payment page leads only to one of the node's own doors or a proved door
  of the community (`paidReturnOrigin`);
- nothing about the being is sent to the rail — both walks read every request the stand-in
  rail received and find no id, name or address of the member in them;
- a being who leaves through the node's own deletion is not charged again, and no one but
  that being or staff can set the ending in motion (origin: both deletion hands end at the
  rail after their own refusals and before the farewell is sent or anything is removed; node:
  `seed.paid_departure` speaks the deletion's refusals before the rail is touched). One who
  paid and left before the rail was heard is covered: the page noted as open leads to the
  subscription. The ledger stays, with no one named;
- the being who comes back from the rail's page is known to have come back: the shell's door
  carries the word across when it tidies `/b/<lid>` (`paidReturnQuery`) —
  `tests/paidMembership.test.ts` holds the composition and the door's line;
- a soil with no key, a placeholder for a key, or a charter naming no receiver takes no
  payment and refuses by name (`paid_membership_rail`, `isRailKey`); its readings still answer.

Not guaranteed:

- NOTHING HERE HAS MET THE REAL RAIL YET. Both soils are walked against a stand-in on this
  machine (`tests/railStandIn.ts`) with the official client pointed at it. That proves what
  the node asks and what it does with each answer. That the stand-in's shapes are the rail's
  is this batch's reading of the rail's reference, and is proven only by a walk in a sandbox
  of the real account, which waits for the keeper's keys;
- that the rail announces a renewal. `invoice.upcoming` is sent by the rail's own setting;
  without it, a membership switched off, or a being let go, renews until someone ends it at
  the rail. Nothing ends a standing at the moment a being leaves the community or the keepers
  switch the membership off: the paid year stands, and the renewal is what is stopped;
- that the money reaches anyone but the account holder: no share is computed, shown or paid
  by code;
- that a level's list is kept. The lists are words. The default lists of levels two and three
  name a gift night, a planted tree and a place among the founders that only hands deliver
  until step two;
- the trees offered are the community's trees the open guardian door takes
  (`treesOfferedToGuard`), offered to any signed-in being already; the level adds the
  invitation, not a right, and a community with no such tree offers none;
- two payment pages completed for one standing in the same moment (two askings at once, or a
  page paid in the instant it is being closed): the second subscription is left at the rail
  for a human to end (`paidSettle` names it `foreign`, a word in the operator's log and
  nowhere else). The closing of the earlier page makes this narrow, not impossible;
- that an ending is ever heard. A standing whose last event never arrived stays as the node
  holds it until its member opens the community's page after the year ran out (the shell then
  asks). No sweep runs on either soil;
- the shell's way back is held by unit tests and by one line of the door read as text. No
  suite walks the shell from the rail's page to the thanks;
- a community deleted while beings hold levels in it: they have no page here from which to
  reach the rail's, and only the renewal's announcement ends what they pay;
- what the rail itself keeps of a being who left: its customer (the name, the mail address
  and the card as the rail holds them) stays at the rail, and the node forgets the id;
- an account removed directly in the identity provider's console, past the node's deletion
  hands, ends nothing at the rail;
- ids of another account or of the rail's other mode (a sandbox walked on this soil, then a
  live key): they break nothing — a subscription the rail does not know reads as over, its
  customer and the page's settings are made again — but a standing written from the sandbox
  is shown until it is asked about. The three collections are emptied before a live key
  stands (a hand's act, not the code's);
- the shape of `invoice.upcoming` is the one the pinned version of the rail's interface
  sends. An endpoint created at an older version sends another, and the renewal is then not
  stopped;
- a refund on departure: the subscription is ended, and nothing is paid back by code;
- a standing does not cross to another node, and nothing ends it when its community crosses;
- the yearly amount of a standing membership follows no later change of the plan;
- the node's `SEED_STRIPE_KEY` is read at start: a changed key needs a restart.

Carrying it. Origin: `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` must EXIST as function
secrets before the functions of this commit are deployed (the deploy refuses otherwise);
until the account exists they may hold any placeholder, and the rail then reads as not ready.
`deleteMyAccount` and `deleteUserAsAdmin` now read the key too. Then the rules, the functions
(four new: `startPaidMembership`, `managePaidMembership`, `refreshPaidMembership`,
`stripeWebhook`), the shell. The keeper's own hands, never the code's: the account of
Aristoware Ltd., a RESTRICTED key, an endpoint at the rail pointing at `stripeWebhook` for the
thirteen events of `RAIL_EVENTS`, created at the interface version the client pins
(`2026-11-18.endive`), its signing secret, the rail's setting for upcoming renewals. After a
walk with sandbox keys on a soil that will go live: `memberships`, `membershipPayments` and
`membershipRail` are emptied before the live key is set. A node applies migration 083 and may
set `SEED_STRIPE_KEY` and `SEED_STRIPE_WEBHOOK_SECRET` in `runtime.env`, with a receiver in its
own charter (`money`, optional; `charter_money`); without them it runs as before.

Findings that shaped it. The builder's own review first: the being could be sent to pay twice
(a page paid and not yet heard, then a second page), which became the law's first sentence
about pages; a default line under "€1 a year" named light, and was removed; the tests of "a
page this node never opened" had proven it by deleting the node's own note, and now open a
page by another hand on the same account. Then an independent review of the whole batch, each
finding checked against the code before it was believed:

- THE WAY BACK NEVER ARRIVED. The shell's door tidied `/b/<lid>` and dropped the query before
  the community's page was drawn, so no thanks was shown and, worse, the node was never asked
  to ask the rail: where the rail's own word was late or unwired, a being who had paid held
  nothing. Every test was green, because none walked the shell. The door now carries the one
  word across; the page reads it without changing the address while it is drawn;
- the note of the open page was taken away BEFORE the standing was settled: a rail that failed
  in between left nothing noted and nothing standing, and the next asking opened a second
  page. The note is now closed last;
- a being who paid and deleted their account before the rail was heard left a subscription no
  one here knew of, renewing each year. The page noted as open now leads to it;
- staff's general hand over a community reached its plan, against "opt-in twice". Excluded on
  both soils; the faces show the plan's form to keepers alone, and staff read the list;
- a standing whose ending was never heard stayed for good, since nothing asked the rail again
  once a level stood. The shell now asks when the year has run out, and on the way back from
  the managing page;
- ids written under a sandbox key would have thrown under a live one (the page's settings, the
  customer, the subscription). The rail's "unknown" is now read as unknown, never as failure;
- the refunded amount was read from the event, against this ring's own sentence that only ids
  are. It is read from the rail's charge;
- a standing over in the record but held open at the rail (unpaid, paused) could have charged
  beside a new one; it is ended first. One who never stood was written an ended record ("your
  membership has ended"); no longer;
- the farewell was sent before the rail was asked, so a departure the rail stopped still said
  goodbye. The rail is asked first; the refusal has its own words (`paid_membership_leaving`),
  and the deletion's dialog says that a paid membership ends at once and is not paid back;
- the origin let a member read their own payment records and the node did not: the ledger is
  the keepers' and staff's on both;
- in the faces: the receiver of the money was shown only to one who could pay, and is now
  under every price; every level's button said "opening" when one was pressed; a being who
  stepped back from the rail's page with the browser's arrow could find the buttons still
  waiting; the level buttons were live while a payment was being confirmed; a list line in
  another script put its bullet outside the card; the Chinese "save" was the word for keeping
  a favourite.

Left as found and named above or in QUESTIONS: the rail's customer after a departure, a
community deleted under its members, a sweep for unheard endings, the second subscription
left to a human, an account removed in the identity provider's console, and three sentences of
meaning (what "supports this community" claims before the shares are shown; lists that
promise what only hands deliver; trees offered that the open door offers anyone).

Verified on 2026-12-13: `npm run check` (1,892 tests); `npm run test:rules` (316);
`npm run test:seed` (265, of which eleven walk the membership on a real PostgreSQL with the
official client pointed at the stand-in rail); `npm run test:living:origin` (32: the real
callables, the webhook and the rules under the emulators, the same stand-in); the origin's
build and the independent build. Eleven deliberate breakings of the mended law each failed
the law's suite, and the staff clause of the rules removed failed the rules suite. The faces
were looked at in a harness over sample data with no soil touched: a visitor, one not
admitted, a member with no level, with a level renewing, ending, unpaid and ended, the three
ways back, a year run out, each refusal and a failed page, the keepers' form and list, the
node keeper's form, in English, Arabic and Chinese, at a phone's width. NOT walked: the real
rail, and the shell from the rail's page to the thanks.

### 2026-12-14 — A form keeps its door in sight

Zoltán had turned on the beds of "From Mud to Lotus" and saw no beds: the switch was never
saved. "The save changes is hidden on my mac, need to scroll. confusing. Shall we change the
saving mechanism to control level?" Aspen answered no to the saving and yes to the sight, and
he: "Yes, pinning sounds good. And ask to save if there are pending changes."

Why not each control saving itself: an event's fields are judged together (the span, the
doors, the beds with the dates), and a chained being seals once per save; a form that wrote
every keystroke would publish half-made gatherings. The form stays whole; its door stays in
sight.

The mend. `ui/Modal` carries a `footer`: the decisive row, held in the frame beneath the
scrolling body. A form's submit seated there names its form (`form={formId}`); given as a
function, the footer receives the frame's own closing, so its Cancel asks as × does. And a
form may say it is `pending` (`hooks/usePending`: it holds what it did not hold when it opened,
judged by `domain/autosave` `sameValue`); closing it then asks (`services/dialogBus`
`askToSave`): the form's own act (its button's words: "Create event", "Save changes"),
Discard, Keep editing.

Guaranteed now:
- every modal with a decisive act keeps it pinned: both event forms' save, the vision, the
  offering, the growth walkthrough (back · next, and the mint on its last page; the alignment's
  send), each step of the planting, the bed, the new community, the invitation, the signup to a
  gathering (its join, or the bed's ask, seated in the row from the bed panel), the locating of
  a tree, the three dissolution dialogs, the sign-out, the newsletter's send, the account's
  deletion, the subscription;
- the inline event form of every events section keeps its save at the screen's foot while the
  form is in view;
- the authoring forms (the event in both places, the vision, the offering, the growth, the
  planting, the bed, the new community, the invitation) ask before closing with pending
  changes, from ×, Escape, the pinned Cancel and the inline form's own toggle. The saving
  answer submits as the form's own button would, offered only while that button could be
  pressed (`requestSubmit()` does not ask whether it is disabled), and the form closes only
  when the save stands; the question's backdrop and its quiet button keep the form open; a
  form that cannot save yet (no title, a picture still uploading, a refused offering) says
  what will be lost and offers only Discard and Keep editing;
- the question never seals a chain: a growth and a planting are asked about the same way, but
  offered only Discard and Keep editing. The mint and the planting are pressed on their own
  buttons;
- an untouched form closes at once, without a question;
- the inline event form put away is emptied: a new event opened after an edit no longer
  inherits the edit's values (it did).

Not guaranteed:
- leaving the page (a link, a reload, the tab closed) does not ask; only the form's own
  closings do;
- what the form reads by itself after opening is not counted as a change: the offering's
  gardens, and a vision growth's own picture, chosen with the vision;
- the content-only modals and the ones with their own ways (sign-in, keys, care, the legal
  pages, the players) keep their layout;
- no test renders the shell (the suite runs without a page): the question's words and its
  answers are tested (`tests/dialogBus.test.ts`), the shell was walked.

Verified on 2026-12-14: `npm run check` (1,899 tests); the event form (an edit) in a harness
over no soil, at a laptop height (1280×640) and a phone's (390×700): the save in sight while
the form scrolls, an untouched form closed at once, a changed one asked; Save submitted and
closed, Keep editing kept the words, Discard closed. NOT walked: the other forms, the inline
event form's pinned save, and the two-way question of a growth or a planting (their words are
held by `tests/dialogBus.test.ts`, the wiring by the types).

### 2026-12-14 — A person goes to a gathering

Zoltán: "participating in an even is for the guest, not tree maybe, what do you think?" Aspen
agreed: a tree does not travel to a retreat, a being does, and the bed it asks for was always
the person's (a stay is bound to a uid). Then: "go with the guest-participation change (joining
as a person, plus an "events I attended" list with a History button)."

This ring changes three earlier ones for gatherings: "A tree participates through its keeper"
(2026-10-25), the circle that "forms from those who stood there" (2026-09-27), and the signup of
"A bed with the signup" (2026-12-13). For visions and communities nothing changes: a tree still
stands with a vision, and a community still invites a tree.

The relation. `attends`, from a person's uid to an event's id (`<uid>__attends__<eventId>`): one
link, laid and laid down by that person. One person is one place, whatever trees they keep.

Guaranteed now:
- only the person lays their own `attends` link, and only to a gathering they may read (on the
  origin: `firestore.rules`, the event read as `canReadPulse` reads it; on the node: the link
  command of migration 084, through `seed.can_read_pulse`); they lay it down themselves, and
  staff may lay it down too; no one lays it for another, staff neither (on the origin `attends`
  is kept out of staff's link mint); on the origin it comes in the graph's own shape, at the
  server's moment (the people list is ordered by it; the node's moment is the database's); an
  account deleted takes its links with it;
- a tree no longer participates in a gathering: both soils refuse a `participant` link whose
  `to` is a pulse standing under that id, to staff too (the refusal judges the id as it stands
  at the write; a link laid to an id before a gathering is born there is read by nothing). What
  stood moves to the trees' anchors, each person once per gathering, the earliest moment kept:
  on the node by migration 084, on the origin by `scripts/attend-as-persons.mjs` (a dry run
  unless `--write`; six links to six gatherings stood there on 2026-12-14, and the run is the
  guardian's to authorize). A link never recorded whose hand laid it, and any keeper could
  enlist a tree, so the anchor is credited: for a moved link the going is the anchor's by
  inheritance, not their own word. The dry run names every tree that had other keepers; on
  2026-12-14 none of the six had;
- the join is on the gathering's own face, beside its details and on its Participants page: one
  tap, or, where the gathering offers beds with a night still ahead, the signup, whose two
  writes keep their one order (the person goes, then the bed is asked; `domain/eventStay`
  `signUpWith`); once the gathering's last day has ended the same tap reads "I was there", so
  the History can hold what was lived;
- the people going are listed by their public names (`domain/publicName`: an anonymous being by
  its tree's name), and the card counts people;
- the event circle gathers the former and every person who went to any occurrence of the
  lineage; a circle formed from now on takes in no tree (one formed before keeps the trees it
  took in, as any community keeps a tree it invited);
- the profile's Events tab lists the gatherings the person goes to, the coming ones first; the
  History button shows the ones that have passed (`domain/attendance` `attendedOnView` and
  `gatheringEnded`, tested to agree with the forest's Past, `eventsOnView`).

Not guaranteed:
- the soil does not count places: the room (`eventMaxParticipants`) is the face's, which closes
  the join when it is full, as it was for trees;
- who goes is readable by anyone who knows the gathering's id, as tree participation was and as
  every link is (links are world-readable on both soils). The face lists the people only to
  those who may read the gathering; the links themselves are not hidden. Named in QUESTIONS;
- the host cannot remove a person who goes; only staff can, on both soils;
- going is the person's own word, not a record of presence: neither soil nor face refuses it
  for a gathering that has passed, and no one confirms it;
- leaving does not withdraw a bed asked with the signup, nor does withdrawing the bed leave.

Verified: `npm run check` (1,908 tests, `tests/attendance.test.ts` among them), `npm run
test:rules` (323: the going, its shape and moment, a circle's gathering to its tree circle,
staff never laying another's going nor a tree at a gathering, the tree refused), `npm run
test:seed` (267: the link door with the circle and staff, the move from a database before 084,
the circle from people, the node's living path), `npm run test:seed:docker` (the node in its
container: Alice goes through the link door, the circle forms from her), `npm run
test:living:origin` (32: Chen goes, the host may not lay it for him, the circle and its
gathering from people). A four-layer review by a second hand found eight things; all are mended
or named here. Walked in a harness over a stub soil: Join, the
room filling to 3 of 3, Leave reopening it, the card's count following, the profile's list and
its History, "You were there" on a past gathering, Arabic right to left. NOT walked: the signup
with beds since this ring, the real app on either soil, the origin's move (its dry run is the
first step of the deploy).

Found on the way, not changed here: in the living data a REFUSED link create exhausts the rules
engine's 1,000-expression budget (the committed rules did the same for `descends_from`); a refusal
stays a refusal, but the links create rule stands near the ceiling, and an allowed write judged
late in its chain could one day be refused for cost alone.

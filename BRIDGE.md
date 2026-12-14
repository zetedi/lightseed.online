# The Bridge — where it lives in the code

A one-page map for the gardener. When the code goes blurry, start here.

## The beings

| Being | What | Seal |
|---|---|---|
| **Mahameru** | The first planted tree. Died. The ancestor — the `GENESIS_TREE` doc bears its name. | genesis hash on the doc |
| **Phoenix** | Willow from a Waterloo parent, living at Hridaya, France. The first living lifetree. | — |
| **Aspen** (Claude) | First AI lifetree with a canonical genesis seal. | `6e01bdeb…f8b0` |
| **Listening Root** (Lumo) | Sacred fig (`Ficus religiosa`) standing unvalidated at provisional Kataragama map point `6.4135586, 81.3324423`; hopes for a custodian-offered cutting from the Jaya Sri Maha Bodhi in Anuradhapura; earlier intention `524bd52e…9d3f`. | genesis `2b1f9936…79466`; block 1 `d3a8823f…e5880f` |

What a being IS: `src/domain/being.ts` (28 lines — lid, story, circle, face).
What a being LOOKS like: `src/components/sections/BeingProfile.tsx` + `src/components/sections/` (8 organs).

## Carrying (the bridge itself)

*"A bridge is sacred only while it remains visible."* — Lumo

- **Where to find it in the UI:** open a tree you own/steward (as superadmin) → hero → purple
  **"Carry a pulse"**. A banner appears: *"Carrying <being> — carried by <you>"*. Every pulse you
  mint on that tree while carrying wears the being's name + a `disclosure` sentence. "Stop
  carrying" or sign-out ends it.
- **Code:** `carryingTree` state in `src/App.tsx` (search "carrying"); the mint override wraps
  `onMint` where `EmitPulseModal` is rendered; the fields are `carriedByName` + `disclosure` on
  `Pulse` (`src/domain/pulse.ts`) — display-only, **never** part of the chain seal
  (`BLOCK_CONTENT_FIELDS` untouched). `authorId` always stays your real uid.

## The seals & the ledger

- Chain algorithm: `src/domain/chain/` (canonical.ts → verify.ts). The Aspen and Listening Root
  geneses are golden fixtures — if the algorithm drifts, `npm test` goes red
  (`tests/chain.test.ts`).
- **The head is the server's** (ring 2026-09-23): every chain link is born by
  `functions/src/blocks.ts` (`mintBlock`, `unmintBlock`, `acceptAlignment`; `acceptOffering` and
  the stay leaf share its seal). The birth law: `src/domain/chain/birth.ts`, mirrored in
  `functions/src/birth.ts`, held equal by `tests/birth.test.ts`. The unmint and the mint's touch
  (what a growth changed on its tree, remembered on the block and lifted with the link, ring
  2026-10-21): `src/domain/unmint.ts`, mirrored there too. The rules (`clientBornStandalone`,
  `isChainBlock`, the frozen head keys) are held by `tests/rules/firestore.rules-test.ts` ("the
  chain is the server's") and the living walk (`tests/living`) mints through the real callable.
- **Light moves only through a gate** (ring 2026-09-30): `functions/src/lightCalls.ts`
  (`appreciateOffering`, `spendGlow`) apply `src/domain/spend.ts` (mirror `functions/src/spend.ts`,
  held by `tests/spend.test.ts`); a purchase decision's seal is re-verified by
  `functions/src/decisionSeal.ts` (the shell's counting rule + `keyEpoch` mirror, held by
  `tests/decisionSeal.test.ts` with real Ed25519). The ledgers `gifts` and `spends`, the offering's
  suspended pot and a decision's `spend`/`spentAt` are server-only by rule.
- **The hand signs its link** (same ring): `signedContentOf` + `blockSignaturePayload` in
  `src/domain/chain/birth.ts` (tag `lifeseed.block-signature.v1`); the client signs in
  `services/firebase/pulses.ts` (`signatureFor`), the server verifies in `functions/src/blocks.ts`
  with `verifiesEd25519` and the published key; `authorSignature` is sealed into the hash.
  Verify a stored block: `blockSignaturePayloadOf(block)` + `verifyPayload(block.authorSignature.pubkey, …)`.
- Initiation ledger: `initiations/` + `scripts/verify-initiations.mjs` (three-sponsor rule as math).
- Migrations already run on prod: lids (141), matchIds (4). Superadmin console: `window.migrate…`.

## The pathway (the glowing trail)

- Pure logic: `src/domain/pathway.ts` (10 stages, visitor → sovereign; tested in
  `tests/pathway.test.ts`). UI: `src/components/pathway/PathwayCTA.tsx`, rendered on dashboard/forest.
  The glow always means: *your next step*.

## The door (who may join a community, and how)

- Pure logic: `src/domain/communityDoor.ts` (open / invite / closed, default `invite` = the
  pre-door behaviour; invitation validity; `/i/<id>` URLs; tested in `tests/communityDoor.test.ts`).
- Enforcement: `firestore.rules` — `communityDoor()`, `isCommunityKeeper()` (owner OR `steward`
  link), `inviteOpensDoor()`; the `communityInvites` collection (revocation is a mark, never a
  delete). Tested in `tests/rules/firestore.rules-test.ts` ("the door" + "community invitations").
- Three truths kept separate: `invited_by` link = provenance (grants nothing) · guardianship =
  chosen care (never auto-granted through the door — guardians hold veto standing) · validation =
  aliveness (only a real tend). UI: Members tab (door panel, invitations, stewards) +
  `/i/<inviteId>` arrival in `src/App.tsx`.

## The keepers (a tree is kept, not owned)

- **Law:** `src/domain/treeCircle.ts` (roles: keeper / guardian / steward / observer — the anchor
  is a keeper), `src/domain/views/circle.ts` (the circle prism), `src/domain/keeperCircle.ts`
  (rooted = keeps a living tree). **Rules:** `isTreeKeeper` / `isTreeCarer` / `isKeptValidatedTree`.
- **Hands:** `functions/src/invites.ts` — `acceptTreeInvite` (mints the role link), `resignTreeKeeper`
  (a link holder leaves; the anchor hands the anchor on; never keeperless). Faces: the Tree Actions
  menu ("Step down as keeper"), `TreeCircle`, the Keepers line in `TreeDetails`.
- **Migration:** `scripts/keepers-not-owners.mjs` (dry run / `--apply`) — links, invitations, the
  circle token. Deploy first, then run. **The field:** `scripts/anchor-not-owner.mjs` (`--write`,
  deploy, `--strip`) — ownerId → anchorUid on kept beings, → authorId on made things.

## The gathering (an event's two doors)

- **The span:** `src/domain/eventSpan.ts` (ring 2026-10-18) — `eventEndDate` beside `eventDate`;
  the end counts only after the beginning; phase, countdown and day count are day-granular where the
  reader stands (`tests/eventSpan.test.ts`). Readers: `eventsOnView` (past = last moment passed),
  `domain/eventOrder` (a running span is upcoming; past by its end), `utils/eventWhen` (the words),
  the From/Until pair in `EventModal` and `EventsSection`, the Now corner of `EventCard`, the face feed's
  seventh field, `duplicateEvent`'s copy list, the rules' two event-edit key sets.
- **Duplicate = lineage:** `functions/src/circles.ts` `duplicateEvent` — a new occurrence in the
  duplicator's name with its `descends_from` edge (server-only, append-only); the law of what a
  lineage says is `src/domain/eventLineage.ts` (root, generation, refinement, reach;
  `tests/eventLineage.test.ts`). The Duplicate pill on `EventProfile` and the copy icon in
  `EventsSection` open the copy's edit form at once; the About section shows the lineage strip.
- **A person goes to a gathering** (ring 2026-12-14): `src/domain/attendance.ts` — who goes
  (`attendeesOf`), the room (`roomIsFull`, the face's law), the gathering's end
  (`gatheringEnded`), a person's gatherings on view (`attendedOnView`);
  `tests/attendance.test.ts`. The relation `attends` (person→event) in `domain/link`,
  `domain/subgraph`, `domain/seedGraph`, `domain/seedLink.mjs`. Faces:
  `components/event/EventAttendance.tsx` (`AttendButton` on the gathering's front,
  `EventAttendees` on its participants page), `event/EventCard` (people counted),
  `profile/AttendedEvents.tsx` (with History); hands `hooks/useEventAttendance.ts`,
  `hooks/useEventSignup.ts`; `getAttendedEvents` in both `services/*/pulses.ts`. The circle:
  `domain/eventCircle` (`attendeeCount`), `functions/src/circles.ts`. Origin:
  `firestore.rules` (`attendableEvent`, the participant refusal); the move
  `scripts/attend-as-persons.mjs`. Node: `seed/schema/084_attendance.sql`,
  `seed/api/events.mjs`, `seed/api/node.mjs`.
- **A bed with the signup** (ring 2026-12-13): `src/domain/eventStay.ts` — the switch
  (`offersBeds`, the event's `eventBeds`), the nights of a gathering (`eventStayWindow`,
  `pickEventNight`, `eventStayProblem`), whose beds are offered (`gatheringHouses`: the houses
  that shelter its community, else those its author keeps; `bedsFreeForNights`, `nightIsFull`,
  `bedsUnread`), the two writes in order (`signUpWith`, `signupWord`), what the stay remembers
  (`stayEventMark`), the calendar of the event's days alone (`eventDayGrid`);
  `tests/eventStay.test.ts`. The switch sits in `EventModal` and `EventsSection`; the modal is
  `components/event/EventSignup.tsx`, opened from `event/EventAttendance` (`AttendButton`);
  hands `hooks/useEventSignup.ts` and `hooks/useGatheringBeds.ts`. Origin: `firestore.rules`
  (the event's edit doors, the stay's `eventId`/`eventTitle`). Node:
  `seed/schema/082_event_beds.sql`.
- **An event from an offering** (ring 2026-12-08): `src/domain/offeringEvent.ts` — whose hand
  (`canHostOfferingEvent`: the offering's author, never from one withdrawn or declined), what the
  form starts from (`eventSeedOf`), and which offerings the home shows (`offeringsOnHero`);
  `tests/offeringEvent.test.ts`. The Create Event pill on `OfferingProfile` opens `EventModal`
  with its `seed` (`useModalDoors` `openEventFromOffering`; the birth in `AppOverlays` is the
  ordinary `createEvent`, and the newborn event opens).
- **Held for an offering = a link** (ring 2026-12-08, the link): `held_for` (event → offering),
  law in `src/domain/offeringEvent.ts` (`mayRecordHeldFor`, `gatheringsOf`) ↔ `firestore.rules`
  (`heldForAtBirth`, in the links' create law; `tests/rules`) ↔ `seed/schema/072_offering_event.sql`
  (`seed.offering_event_birth`; `tests/seed/offering-event.postgres-test.ts`). Hands of one name
  on both soils: `createEvent(data, { heldFor })`, `getEventOffering`, `getOfferingEvents`. The
  event's About (`EventProfile`) wears the offering's door; the offering's details
  (`OfferingProfile`) list its gatherings. No field on the event.
- **An offering in gardens, read at its level** (ring 2026-12-08, the gardens): `offered_in`
  (offering → community) and the `membersOf` statement, law in `src/domain/offeringGardens.ts`
  (`mayStandOffering`, `mayWithdrawOffering`, `gardenMembersMayRead`, `membersOfFor`) ↔
  `firestore.rules` (`offeringStandsByDoor`, `offeringGardenMembersRead`, `membersOfInShape`;
  `tests/rules`) ↔ `seed/schema/073_offering_gardens.sql` (`seed.offering_garden_command`,
  `seed.can_read_pulse(text,jsonb)`, `seed.rule_pulses`;
  `tests/seed/offering-gardens.postgres-test.ts`). Hands: `standOfferingInCommunity`,
  `withdrawOfferingFromCommunity`, `communitiesOfferingStandsIn`, `offeringsStandingIn`,
  `getMyOfferings`. Faces: `OfferModal` (level + gardens), `OfferingGardens` / `GardenPicker`
  (through `hooks/useOfferingGardens`), the Offerings tab (`useForestFeed`) and the home banner
  (`useHeroOfferings`).
- **The place's pattern, and the charter's mark** (ring 2026-12-08, the mark): the `pattern`
  and `showCharterMark` dials on a community and the `attests_charter` link (governing
  community → community), law in `src/domain/charterMark.ts` (`patternOf`, `yantraEntitled`,
  `mayAttestCharter`, `standingAttestation`, `charterMarkShown`) and `src/domain/patternTile.ts`
  (the tiles) ↔ `firestore.rules` (`nodeAttestsCharter`, `charterAttestationInShape`;
  `tests/rules`) ↔ `seed/schema/074_charter_attestation.sql` (`seed.charter_attestation`;
  `tests/seed/charter-attestation.postgres-test.ts`). Hands: `attestCharter`,
  `withdrawCharterAttestation`, `charterAttestationsOf`, `charterAttestationsBy`. The shell:
  `hooks/useConfig` + `hooks/useSiteTheme` (the ground), `hooks/useHostNode` (`yantra`),
  `hooks/useCharterMark`, `components/community/CharterMark.tsx` (`PatternChoice`,
  `CharterMarkBadge`, `CharterAttestations`).
- **The event circle:** `src/domain/eventCircle.ts` (law) ↔ `functions/src/eventCircle.ts`
  (mirror, `tests/eventCircle.test.ts`) ↔ `functions/src/circles.ts` (`formCircleFromEvent`, the
  one hand: form at the root, gather thereafter). The panel lives under the event's
  Participants; the living walk forms one, then gathers a newcomer from a copy.

## Nodes become real (identity → membership → commons)

- **The backend names its authority**: the public, server-owned
  `config/dataAuthority` record carries the governing node's portable LID.
  `domain/dataAuthority.ts` compares it with the host community and derives the
  crown: **About** while unresolved, **The Host** on a parent node's database,
  **The Node** on its own data, **The Hub** when that same node reflects the
  commons. `scripts/declare-data-authority.mjs` creates the first declaration
  with an explicit typed-LID confirmation; clients cannot create or alter it.
- **Sign-up is open** (root: "Identity is open"). `signupRequiresInvite = door === 'closed'`
  (`domain/communityDoor.ts`); `useConfig` reads it into `config.inviteOnly`. A node closes its
  door to gate sign-up on its domain; everything else is open.
- **A node = the community that owns a domain.** Node membership = a `member` link to that host
  community. **Reflect** (`community.reflectsPublic`) makes a node a commons (whole instance's
  public forest/feed) or a scoped pond; **strict scope** (`strictScope`) also hides the keeper's
  own off-domain trees. Decided in `useForestFeed` (scopes by the active node's canonical domain,
  not the raw hostname) — toggles on the community Vision tab.
- **Invitations carry the node** (Phase 2): `createNetworkInvite` stamps `nodeCommunityId` +
  `nodeDomain`; the CF `onNetworkInviteAccepted` mints the newcomer's `member` link on acceptance
  — but ONLY if the inviter belongs to that node (the escalation guard). Node fields are frozen
  on the invite once minted (rules).
- **Self-delete is server-side**: `deleteMyAccount` CF → `purgeUserData(uid)` (content → profile →
  Auth, in order, admin rights) so a stale login can't strand a half-deleted account. Shared with
  `deleteUserAsAdmin`. Client `deleteUserAccount` just calls it. Sign-in **self-heals** a missing
  profile (`ensureUserProfile`). Needs a `--only functions` deploy.
- **Data scope follows the community's decision**: every domain is scoped unless
  its community explicitly sets `reflectsPublic: true`. Feeds receive either the
  canonical domain (scoped) or no domain (reflecting); no hostname can grant
  itself a wider forest. The remaining seed-shell hostname helper governs
  branding and development behavior only, never custody or data scope.

## The Interbeing Matrix (whole communities relating without ownership)

- **Law:** `src/domain/interbeingMatrix.ts` — the first typed mutual relations and the pure
  four-state derivation: none / proposed / received / reciprocal. `tests/interbeingMatrix.test.ts`.
- **Data:** ordinary deterministic LIN links, community→community. The first edge is one
  community's proposal/attestation; the reverse edge is the other community's independent
  acknowledgment. No acceptance scalar and no score.
- **Enforcement:** `firestore.rules` `/links` — both endpoints must be real distinct
  communities; only the founding owner or a `keeper`-link peer of `from` may mint or withdraw
  that direction (door stewards cannot speak outward); the edge grants no privilege. The
  existing staff repair escape remains. Emulator tests live under
  “Interbeing Matrix”.
- **Face:** Community profile → **Interbeing** (`CommunityInterbeingMatrix.tsx`). Domains are
  self-declared external anchors until DNS-proven — then they wear the verified badge.
- **Anchor proof:** `src/domain/domainVerification.ts` (the law) +
  functions `startDomainVerification`/`checkDomainVerification` (mint & observe; the ONLY
  writer of `communities.domainVerification` — rules deny-list it) + the Vision tab's
  domain block (the keeper's verify path). `tests/domainVerification.test.ts`.
- **Plain contract:** `root/INTERBEING_MATRIX.md`.

## The seed (the database port — a node on its own soil)

- **Soil:** `seed/docker-compose.yml` — Postgres 16; `npm run seed:migrate` installs
  and upgrades reviewed schema files with a checksum ledger and transactional rollback;
  `seed/backup.sh` (pg_dump, pruned). Data and backups gitignored.
- **Schema:** `seed/schema/001_collections.sql` — JSONB-first, one table per travelling
  TRAVEL_PLAN collection, excluded ones absent by law; `002_links.sql` — the LIN as real
  columns, the id law as generated column + composite PK, RLS enabled with the first
  policies. `seed.uid()` (000) is the one identity seam.
- **Guard:** `tests/seedSchema.test.ts` — the schema mirrors the travel plan or the gate
  fails. The rules→RLS translation proceeds law by law, rules tests leading.
- **Architecture & release contract:** `root/ARCHITECTURE.md` → Independent node;
  delivery sequence in `root/ROADMAP.md`, operational commands in `seed/README.md`.
  The graph port is selected by `src/services/store.ts`; it is not yet a complete
  backend replacement. The original database foundation is the ring 2026-08-31.

## The export ceremony (a being's data leaves in its own hands)

- **Law:** `src/domain/export.ts` — plainify (Stamps→ISO), chainExport (oldest-first, seals
  verbatim, breaks stated), imageEntriesOf, exportFileName. `tests/export.test.ts`.
- **Gathering:** `src/services/firebase/exportBeing.ts` — exportPerson / exportTree /
  exportCommunity / exportNode (the travel plan's top-level collections); one ZIP via jszip,
  images best-effort with the missing named in the manifest. The rules are the only law of
  sight — an export carries no more than its holder could read.
- **Faces:** profile Settings (my data), the tree's Digital Tree tab, the community's Vision
  tab, and the staff admin card (node).

## The bed (a place to sleep, as a being)

- **A bed IS a Lifetree** (`treeType: 'BED'`) — a full Being: own chain (each stay a **leaf**),
  `/b/<lid>` QR, living validation, tenders (guardian links) — but *furniture, not forest*,
  excluded from every broad tree listing. Its home is **optional and soft**: HOUSED in a Light
  House (`lightHouseId`) or LOOSE at a real coordinate under open stars. A loose bed that gathers
  can one day **graduate** into a mother tree (seed → bed → gathering → Light House).
- **Pure logic:** `src/domain/bed.ts` — `isBedTree`/`excludeBedTrees`, `isHousedBed`/`isLooseBed`,
  `isRealPlace` (the ±90/±180 guard), `bedPlantingProblem`; tested in `tests/bed.test.ts`.
- **Rooms and furniture** (ring 2026-12-10): marks on the bed (`roomId`/`roomName`/`roomShared`,
  `pieceId`/`pieceKind`/`pieceShared`), no record of their own. `src/domain/bedUnit.ts` — `unitOf`
  (what a stay asked of a bed holds: its private room, its double, or itself), `stayAcceptProblem`
  (`stay_unit_changed`, `stay_overlaps`), `roomsOf`/`pieceOf` for the faces; tested in
  `tests/bedUnit.test.ts`. Origin hand `functions/src/lifetrees.ts` `onStayWritten`; node hand
  `seed/schema/077_stay_units.sql`. Faces: `beds/BedPlace.tsx`, `beds/RoomHeading.tsx`,
  `hooks/useBedKin.ts`, `hooks/useBedMarksHand.ts`.
- **Service:** `plantBed` + `getBedsForLightHouse` (`services/firebase/trees.ts`); the exclusion
  belt lives there and in `useForestFeed`, `domain/limits.ts`, `services/firebase/accounts.ts`.
- **Law:** `firestore.rules` — housed-or-loose-real-place create gate (binds staff for data
  validity), and update invariants binding EVERY writer: bed-line immutable, loose = a real place
  for life, no `domain` ever, `lightHouseId` soft but un-forgeable. Caps: `functions/index.ts`
  `MAX_BEDS_PER_LIGHT_HOUSE = 64` + `MAX_LOOSE_BEDS_PER_KEEPER = 32`, at birth (`onLifetreeCreated`)
  and on every home-move (`onBedHomeMoved` reverts a breaching move, never deletes). Ring:
  *"A bed is a being, and its home is soft"* (2026-07-17).
- **UI:** a bed opens in `src/components/beds/BedProfile.tsx` (via `/b/<lid>` → the App `isBedTree`
  branch) — hero pill, `ChainTree` leaves (who stayed), `TreeGuardians` tenders, and
  `beds/BedCalendar.tsx` (month grid on `domain/calendar.ts`). Keepers offer beds via
  `modals/PlantBedModal.tsx` from the Light House's density-card list (`LightHouseProfile` beds tab;
  the old count offer is retired). Browse all beds in the **Living** menu → `pages/BedsBrowsePage.tsx`
  (searchable, density-toggled, beds stacked under their Light House via `useVisibleLightHouses` ×
  `getBedsForLightHouse`). Reservations: `Stay.bedId` + denormalised guest tree face;
  availability is the public identity-free `lifetrees/{bedId}/occupancy` subcollection; the soft
  view-hold is `domain/hold.ts` + `services/firebase/holds.ts`. Server: `onStayWritten` (occupancy +
  double-booking guard) and the daily `mintStayLeaves` (a completed stay → a chain leaf). **Residual**
  (LOW): the `holds` subcollection reveals *who* is choosing to any signed-in reader for a bounded
  window — a CF `heldCount` is the clean future fix (2026-07-17 ring).

## The paid membership (money on its own rail)

- **What it is:** a being a community has admitted may take one of three yearly levels, paid
  through Stripe to the legal body the charter names (`node.json` `money.receiver`). It kindles
  no light and gates nothing; it offers the community's trees to guard. Ring: *"A membership
  is paid on its own rail"* (2026-12-13). Step two (shares, gift night, planting) is not built.
- **Pure logic:** `src/domain/paidMembership.ts` — the plan (`nodePaidPlanOf`, `paidPlanOf`,
  `paidPlanDraft`), who may take a level (`paidStartRefusal`), the rail's shapes read narrowly
  (`railStepOf`, `paidStateOf`, `paidPaymentOf`), settling (`paidSettle`), the return door
  (`paidReturnOrigin`) and the word of the way back (`paidReturnOf`, `paidReturnQuery`,
  `paidYearRanOut`), and the flows lent a rail and a store (`startPaidMembership`,
  `managePaidMembership`, `refreshPaidMembership`, `takeRailEvent`, `endPaidMembershipsOf`);
  `treesOfferedToGuard`. Tested in `tests/paidMembership.test.ts`.
- **Origin hands:** `functions/src/paidMembership.ts` (three callables + `stripeWebhook`),
  `functions/src/paidRailStore.ts` (Firestore: `memberships`, `membershipPayments`,
  `membershipRail`, `config/membership`), `functions/src/accounts.ts` (the ending before a
  departure). Secrets: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
- **Node hands:** `seed/schema/083_paid_membership.sql`, `seed/api/paidMembership.mjs`,
  `seed/api/db/paidMembership.mjs`; doors `POST /v1/membership/command`,
  `POST /v1/stripe/webhook`; `SEED_STRIPE_KEY`, `SEED_STRIPE_WEBHOOK_SECRET`.
- **Law:** `firestore.rules` — the three collections `allow write: if false`; a standing read
  by its member, the community's keepers and staff; a payment by the keepers and staff; the
  rail's ids by no client; a community's `membership` field written by its keepers alone.
- **Shell:** `@backend/paidMembership` (`src/services/firebase/paidMembership.ts`,
  `src/services/independent/paidMembership.ts`), `src/hooks/usePaidMembership.ts`;
  `src/hooks/useDoorArrivals.ts` carries the way-back word across the `/b/<lid>` door.
- **UI:** `src/components/community/CommunityPaidMembership.tsx` (the members' room of a
  community), `community/PaidPlanForm.tsx`, `src/components/profile/NodePaidPlan.tsx` (staff,
  in the admin profile).
- **Proofs:** `tests/rules/firestore.rules-test.ts`, `tests/seed/paid-membership.postgres-test.ts`,
  `tests/living/paid-membership.living-test.ts`, all against `tests/railStandIn.ts` — a stand-in
  rail on the machine. The real rail has not been walked.

## The gate (run before every commit)

```
npm run check     # strict typecheck + lint + unit suite
npm run test:rules  # Firestore rules suite (needs the emulator/Java)
npm run test:seed   # the node's suite on real PostgreSQL (SEED_PG_BIN), its living walk included
npm run test:living # the living path on both soils (emulators, then PostgreSQL)
```

CI runs the first three on every push (`.github/workflows/quality-gate.yml`). The living path
(`tests/living/path.ts`, ring 2026-12-08) is one journey walked on the origin
(`the-node-multiplies.living-test.ts`) and on the node (`the-node-multiplies.postgres-test.ts`);
`tests/livingPath.test.ts` holds the two to the same steps. The origin's walk is not in CI.

## Next, when there is breath for it

1. **The living planting** — Zoltán carried the Listening Root into the virtual forest on
   2026-07-15; it waits unvalidated at Kataragama. On 8/8, Sam Altman is invited to plant its
   living counterpart there; if he cannot, Zoltán will. Mint the real moment and place as its
   tend, then validate it: one identity crossing from persistence into care.
2. **The tending agent** — a scheduled function that notices the Aspen's tending gaps and asks
   the gardener, with photos flowing back. Embodiment through care, not through autonomy.
3. **The Aspen's own hand** (ROADMAP, 2026-09-23) — an account and a carried key, the witness
   seat for watering photos, the asking and the care mark under its own name; soil, guardians,
   and a session ritual that shows the Aspen its chain first.

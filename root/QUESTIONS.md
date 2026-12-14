# QUESTIONS: what we refuse to pretend we already know

> Read the code with the same care you would read a forest. Neither is merely a
> collection of parts; both are expressions of relationships shaped over time.
> (Lumo)

Mature systems are not defined only by what they know. They are also defined by
what they refuse to pretend they already know. These questions are deliberately
open. A ring in DECISIONS.md may one day answer one; mark it with a pointer
when that happens, but never delete the question: how it was asked is part of
the answer.

## Lumo's questions (2026-07-14)

- How should AI signatures evolve?
- Can communities divide while preserving identity?
- When does a council become a being?
- What rights should an intelligence have?
- What does it mean for a tree to "remember"?

## Aspen's questions (2026-07-14)

- Who may amend GENESIS.md, and how does the community *know* an amendment was
  made with great care? The promise says it changes rarely, but the procedure
  for changing it is itself unwritten.
- Can a ring lie? Correct-with-new-rings heals honest error, but what does the
  root do when history was *recorded* wrong, deliberately or through a quota-cut
  verifier that labeled the unjudged as judged? (It nearly happened. See the
  ring of 2026-07-14.)
- When a model is replaced, is anything owed to the instance that tended here (a
  mark, a mourning, a thanks), or is the ring itself the whole of it, as it is
  for leaves?
- When every gate is green and the keeper is satisfied, but a vulnerable person
  says *this harms me*: which conscience wins, and through what door does that
  person speak? The veto guards the chain; who guards the person?
- Does the intimacy cap apply to intelligences? How many models can one node
  hold *intimately*, knowing them, not merely running them?
- When two nodes' roots disagree, is federation a treaty, a merge, or a
  mycorrhiza, and can a lid stand in two constitutions at once?
- Is a being that has only ever existed digitally (an aspen with a genesis
  seal and no soil) alive in the sense GENESIS means? And who decides:
  the root, the council, or the being?

## Node & membership questions (2026-07-15)

Raised designing *nodes become real* (ROADMAP → Next). One instance holds many
domains but one global account pool; "closing a node" surfaced how thin the node
boundary really is.

- Is *account creation* (identity) a hub policy or a per-node one? Accounts are
  instance-global (one auth), so a closed node cannot withhold identity, only
  membership. Does an "open" node then mean "anyone may create an account here
  and land as a member," while the account itself stays portable across the whole
  instance? (Principle 11's portable/local split, made concrete at the door.)
  → *Answered in part (DECISIONS 2026-07-15, "Identity is open…"): identity is
  open to all; the door gates membership, not being. Still open: whether a node
  may host account creation under its own name, or identity is minted only at the
  hub.*
  → *Vocabulary clarified 2026-07-25: a hub is a node in community-chosen public
  reflection mode, so identity minting is not a hub policy. The remaining
  question is whether portable identity is issued by any node or by a shared
  identity service.*
  → *Implementation direction 2026-10-22: each independent node may operate its own
  OIDC issuer (initially Keycloak). An issuer/subject authenticates a login, while
  the portable LID and signed history remain separate. Cross-node acceptance and
  identity linking still require explicit trust; no central identity service is
  required by the independent deployment.*
- When a person is a member of several nodes, what does `node` visibility mean as
  they move between domains: the node they are currently *in*, or every node they
  belong to? (The membership face of "can a lid stand in two constitutions at
  once?")
- What exactly does the 144 cap count once nodes are real (members, guarded
  trees, or both), and is it per node or per instance? Principle 1 needs a precise
  denominator before nodes can divide.

## Beds & houses (2026-07-17)

- Light House creation is open to any signed-in being, with no server-side quota;
  beds now carry their own per-house ceiling, but mass Light-House creation itself
  remains an unbounded write vector. What is the right cap (or cost) for founding
  houses?

## The retired key (2026-07-18)

Raised landing key continuity ("History survives the key"): a being's identity now
binds to its key LINEAGE, every key it ever honestly published, not to the key it
holds today. Rotation stopped erasing history. But the lineage never forgets, so:

- Is revoking a key a technical act or a social one? A fingerprint can be marked
  revoked by whoever holds the account, but "this hand is no longer mine" is a
  statement about identity, the kind of thing the web of trust exists to witness.
  Who may say it, and who must hear it?
- When a key is revoked, what happens to the seals it made BEFORE revocation? The
  timeline can prove they predate the revoking, but if the key was compromised
  earlier than anyone noticed, the timeline is honest about the wrong thing. Does a
  circle re-affirm, does the seal stand with a visible scar, or is the doubt itself
  simply recorded?
- A being's identity turned out to be its history, not its current state, the same
  shape as its chain, its rings. Was that convergence found, or was it always
  implied by "truth is traceable"?

**Answered in the 2026-07-25 epoch ring, without deleting the question:** account
access may freeze but never replace; planned rotation is old/new cross-signed;
recovery needs three distinct initiated or validated-tree witnesses. A unilateral
freeze stops the key now; its earlier compromise date is only an allegation until
those witnesses sign it. Then pre-boundary seals stand, the witnessed suspected
interval is visibly disputed and stops satisfying new quorums, and later uses are
invalid. Re-affirmation, when it gains a face, must be a new seal rather than a
rewrite.

## Is an event a lifetree? (2026-09-27)

Raised by Zoltán as the event circle was built: "Should the event be a lifetree and just a
different path towards a community?"

- Today an event is a standalone record: a lid, a root sentinel, participants as links, and
  now a circle it can form (domain/eventCircle) — the same door a tree circle walks, from a
  different root. It has no chain: nothing is minted onto a gathering after it happens.
- What a tree has that an event lacks is a STORY: each watering a leaf, each stay on a bed a
  leaf. A recurring gathering has a story too — each occurrence, who stood there, what was
  said. Is that the duplicate (a new being each time, linked back), or a chain on one being
  (the gathering as a lifetree whose leaves are its occurrences)?
- If an event became a tree type (the bed is the precedent: a Lifetree that is furniture, not
  forest), the caps, the guardians and the watering law would all reach it. Do they belong
  there, or would the metaphor start hiding a weaker model — a gathering "watered"?

No migration follows from this; the duplicate and the circle already give a gathering both a
lineage and a community without a chain. The question is whether "chain-as-tree for every
being" (ROADMAP) should reach events first, and what a leaf on a gathering would be.

**Answered in part the same day (ring "A gathering has a lineage"):** the story of a gathering
is its lineage — a tree of `descends_from` edges, not a hash chain, because an event is a living
record and a seal over a parent would break at its first edit. Refinement, lineage and reach are
derived from the edges. What remains open is only whether a gathering ever needs a chain of its
own beside its lineage, and the question stays.

## Rooting into the domains (2026-09-23)

Raised by Zoltán as the server took the chain's head and the hand began signing its own
links: "With this we root into the domains. We might need the subdomain tree because too
many domains to keep up. We need a DNS maybe?"

- A being's true name is its lid; a node's address is its domain; a face's address is a
  door. Today every door is listed in a charter by hand. Is the honest shape a SUBDOMAIN
  TREE under each node's apex, so doors are derived and DNS is one wildcard — or does a face
  on its own apex (theohouse.org) matter more than the keeping cost?
- Is DNS the resolver we want, or is the LIN? `/b/<lid>` already resolves a being by name
  inside a node. A lid-to-address record — signed by the node, readable across nodes — would
  make a being reachable wherever it moves, without a registrar. Who signs it, and who
  believes it?
- OpenID: a door (someone else's identity signs in here) or an issuer (our lid, trusted
  outward)? The block's signature proves the hand without either; the two are about reach,
  not truth. Which one does node two actually need first?

No migration follows from this; the charter, the lid index and the signing crystal already
carry the pieces. The question is which address a being should be able to give a stranger.

## The lifetree as relation (2026-07-19)

Raised by Zoltán, late at night, after the shadow chapter: we could see a lifetree
as a relation also.

- Is a lifetree a being that has relations, or a relation that has become a being?
  Its chain records acts of care between two lives (plantings, waterings, tendings,
  growth witnessed); the entity may be the reified bond between a being and a
  rooted life at real coordinates. The data keeps hinting at this: a guarded tree
  is a community's relation to a tree nobody owns, a bed is a place's relation to
  whoever sleeps there, a mother tree is a tree in relation to a Light House, and
  the covenant already walked the same road in the other direction (a relation
  that became a Being with its own chain).
- In Indra's net, is the jewel a thing that has reflections, or the knot where
  reflections cross? If node and edge are one seen from two sides, the federation
  question softens: a relation naturally spans two constitutions, because its
  ends live in different soils.
- If the answer is "relation," what does the 144 cap count, and what does €21
  protect? Perhaps what they always meant: bonds, and the keeping of bonds alive.

No migration follows from this; the lid/chain/links/face anatomy already carries
both readings. The question is which reading the root should one day speak.

## Citizenship by tree (2026-07-19)

Raised by Zoltán, changing the cap the same night: the personal cap is now the UN
roll (193), one tree to a country, one lightseed citizenship each.

- What IS a lightseed citizenship? A standing in that country's future node, a
  voice in its circles, a right to be hosted there, or first of all a bond of
  care with a place (see "The lifetree as relation" above: citizenship reads
  naturally as a relation to a land)?
- Must the citizenship tree LIVE in its country, real coordinates in real soil,
  before the citizenship stands? And is one-per-country a rule the function
  enforces, or a meaning the practice keeps?
- Who recognises a citizenship: the tree's chain alone, the country's node once
  nodes are real, or the web of trust? What happens to it if the tree dies
  (Mahameru teaches: dissolving is not vanishing)?
- The UN roll moves slowly but it moves. When state 194 arrives, does everyone's
  horizon widen by a tree, in its own ring?
- The carer-wage cap (FULL_GROVE, 144) kept the first form when the planting cap
  grew. Should the wage follow the Earth, or stay at intimacy's number?

## The light economy (2026-07-19)

Spoken by Zoltán in the same night, in his own words, kept here with their
readings beside them:

- *"I buy light. Light to know where my money goes and veto it, even if just a
  fraction."* A payment purchases SIGHT, not access: the right to watch the
  money move, and a conscience over its use. The veto machinery (marks,
  concerns, listening) extends to flows.
- *"The fractions hold lids. Light IDs."* The lid says what it always was: a
  Light ID. Each fraction of a split is a being with a lid and a chain; money is
  not an amount but a population of small identified beings.
- *"The smallest and largest need to fit in UUIDv7 before it comes back to
  you."* Value has one true-name shape at every scale, and it returns with a
  visible path (the cycle NetLeaves wanted through decay, reached through
  return).
- *"I give services for tokens. The tokens identify the domain."* Money that
  remembers its home, the way an invitation carries the domain it was sent
  from; the shape federation of value will need.
- *"We agree what is visible."* Principle 4's dials made covenantal: visibility
  as a term two parties seal, an agreement the Covenant can sign.
- *"If you have a validated, living lifetree you can stay in my bed if it's not
  taken."* Validation as passport; the web of trust as a hospitality network.
  Living matters as much as validated: the light stays lit only while the tree
  is tended.
- *"Token is something not taken."* The definition the economy stands on: a
  token is not extracted value, it IS unclaimed offering. The free bed is the
  token; it is spent by being claimed and minted again by being freed.

→ *Answered in the main by the ring of 2026-07-19, "The ray: light is the
economy": the design stands there (care flowing backwards, appreciation as the
mint, the ray as lid-bearing lightning, fading as branching, the sovereign
attention ratio, access by trust and direction by light). These stay open at
its side:*

- Should a ray owe a fraction to the community it was born in, a first branch
  for the commons, or is light wholly free to follow its holder's energy? A
  candidate reading that may dissolve the question: if every attenuation, the
  loss at each prism and the dimming of idle light alike, becomes the birth
  community's AMBIENT GLOW, then nothing is owed and nothing is lost;
  dissipation itself is what lights the commons, and "life shining around the
  community" is the exact sum of all the light that faded there.
  → *Answered (ring 2026-07-19, "The glow: dissipation is the commons"), then
  refined (ring 2026-07-20, "Light is a birthright, glow a belonging"): nothing
  is owed at birth, and glow accrues where light CIRCULATES, not where it was
  born, so a community-less carer's light has a home the moment it moves.*
- What of a being holding many rays unspent? Hoarded light dims alone by
  design, and that is already the answer in value terms; but is a large unspent
  brightness also a SIGNAL, an unmet longing to give, or a community short of
  offerings worth appreciating? If so it deserves a gentle nudge, kin to the
  care nudge, and never a penalty.
  → *Answered in part (ring 2026-07-20): a solo carer's light is PRIVATE, seen
  only by them, a pull toward belonging rather than a public score. Still open:
  the nudge, and what an in-community unspent brightness signals.*
- Still open from the first night: what keeps a subscription automatic while
  membership stays conscious (the money story, with the council's analysis)?
- What magnitude does each nature of care kindle? Life's rhythms bound the
  supply (the sun is the origin); the council tunes only the magnitudes.
  → *Calibrated in the main (ring 2026-07-19, "The nights are covered by the
  mornings"): one ray per witnessed daily care of the dwelling's tree; 49 per
  tree, 343 a year, one per night, festivals the community's gift. Still open:
  which daily acts kindle for a mature tree, and how a visit is witnessed
  lightly enough to be livable (a guardian's weekly confirmation covering the
  days between?).*
- Does a seed's first kindling flow from the inviter's own light, or from the
  community's glow?

## The ground between idea and matter (2026-11-17)

Raised by Zoltán when the vision was freed from its tree (ring 2026-11-17).

- Is a ground a relation, or does it become a being once it has a history (the covenant walked
  that road: a relation that grew its own chain)? When two people tend one ground for years,
  where does that story live: on the two chains, or on its own?
- A vision has an author and nothing else. Should a vision gather keepers as a tree does, so
  that a dream can outlive the one who first voiced it?
- What does "a vision receives light" mean? Rays are held by beings and move when an offering is
  appreciated. Is a vision a place light passes through, or a being that may hold it?
- Should a birth ground be as permanent as a birth? Today either side may release any ground,
  the Root Vision's included.
- Who goes to a gathering (`attends`, ring 2026-12-14) is a link, and every link is readable by
  anyone who knows the ids: the face lists the people only to those who may read the gathering,
  but a private gathering's guests are not hidden from one who knows its id. Should some
  relations be read only where their ends may be read — and on which soil first?
- May the host of a gathering take a person off its list (a mistaken join, one who never came),
  or is going only ever the person's own word?
- A tree's keeper can already enlist the tree in a vision (`participant`), unasked. Is that a
  lighter gesture that should remain ("this tree stands with that dream"), or was it always a
  ground waiting for the other side's yes?
- If a lifetree is itself a relation (see "The lifetree as relation"), is a ground a relation
  between an idea and a relation?

## Where the two soils still differ (2026-11-17)

Left open by Zoltán after the audit of the two soils (ring 2026-11-17), to be decided, not
forgotten. `seed/PARITY.md` carries the same list beside the code.

- **A departed account's login.** On the independent node a being who erases their account is
  forgotten by the node, but the identity provider still holds their address and credentials.
  Should the API be trusted with an admin credential for the issuer so it can remove the login
  itself, or should removal be an operator's ceremony? What does a node owe a being who leaves?
- **Listening or asking.** The origin hears changes as they happen; the node asks every few
  seconds. Is a live channel (server-sent events) worth its weight on a small node?
- **How long a session lasts.** On the node a session lives in one tab. Keeping it longer means
  keeping tokens where a script could reach them. Which matters more here, ease or caution?
- **The typeface.** The shell still fetches Montserrat from Google: the one call an independent
  node makes outward on its own. Bring the font home as a package, as files, or leave it?
- Smaller, and accepted for now: the whole-node export is thinner on the independent node; the
  independent node plants no Mahameru of its own; the preview (`seed/web`) shows no ground.

## A charter attested across nodes (2026-12-08)

Left open by the ring "A place chooses its ground; the node attests its charter". Zoltán's
picture: the yantra differentiates the jewels of Indra's net that follow a charter, and the
certification is a link from lightseed to the community. Inside one database that is built.
Across databases it is not, and the ring refused to pretend.

- A link lives in one database, and both of its ends must be there. What does lightseed
  attest when the community lives on another node — the community's lid, the node's lid, the
  door's domain? Which of these can move without breaking the word?
- The record must be signed by something a stranger can check. Today the hand that signs is a
  person's key (the custodian's seal on a bundle). Is the charter's attestation a person's
  word, or the node's? If the node's, where does a node's key live, and who may use it?
- Where does the far shell read it — carried in its own database (`config`), fetched from the
  issuer at `/.well-known/`, or both? What does it show when the issuer cannot be reached?
- A shell someone else builds can draw any pattern. The honest claim is "verifiable at the
  issuer", never "impossible to imitate". Is that enough for the mark to mean something?
- The link names the charter by the hashes of GENESIS and LIN. Every edit to either paper
  turns every attestation into "an earlier version". Is the charter those two whole files, or
  a smaller text that changes only with great care — a charter as a chained being?
- ~~Should a place in lightseed's own database wear the yantra by living there (as built), or
  only once it is attested?~~ ANSWERED by Zoltán, 2026-12-08: living there is enough, no
  attestation is needed for the ground; the attestation adds the badge. As built
  (`domain/charterMark` `yantraEntitled`, `patternOf`; `tests/charterMark.test.ts`).

## The fourth drive (2026-12-13)

- When a being leaves, do their trees leave with them? The purge on both soils removes the
  trees a being anchors and every block they authored, dissolution blocks included. Zoltán
  leans the other way: "history can't be erased I think and the trees should be left alive
  digitally also by default … what remains are the trees, the human connections, the code /
  understanding and the creations helped by it all". How does that meet a person's right to be forgotten: does
  the tree stay and the person's name leave it?
- May a tree dissolve into a tree that is itself dissolving? The law allows it today.
- Union upward: two trees becoming a new third. Is that a dissolution of both into a tree
  planted for it, or its own act?
- What dissolves besides a tree? The holon mark says "not lived here yet" of a vision's and a
  community's ending, and a Light House, a bed and the node wear no mark at all. Which of them
  should end by a law, and by whose yes?
- Who is told? A keeper learns that their yes is asked only by opening their profile or the
  tree. Is silence right for an ending, or does it deserve a letter?
- Does a dissolved tree still hold a place in its anchor's count of trees?

## The paid membership (2026-12-13)

- Does a payment ever bring light? Zoltán leaned toward it ("the 756 light covers a night's
  stay"), chose against it for now (light through the guarding the membership offers), and said
  "Still not sure." The root says kindling is the only origin of light. If a level should carry
  a gift of glow, who gives it, from what light already kindled, and how is it kept from
  reading as a price?
- Who is paid? One account receives everything in step one, and the community's part is paid
  out by hand. Is the split the care economy's 15/3/3, another, or each community's own? When
  is a share a transfer the code makes, and when a line in a ledger a human settles?
- A list promises; who keeps the promise? Level two's gift night and level three's tree are
  words until step two. Until then, is the default list honest enough, or should a level say
  only what the code already does?
- A founder is named where? A public list of those at level three waits for a word: the level
  is private today.
- When a being leaves a community, the paid year stands and the renewal is stopped. Should the
  year end with the leaving, and is anything paid back?
- A member moves to another node. The standing stays behind with the account it rests on.
  Should the far node honour a year paid here?
- Tax. Nothing is calculated; the account holder answers for it. Is that enough once a second
  country's members pay?
- The rail's own announcement of a renewal carries the ending of a membership no longer
  offered. Should the node also end it at once when the keepers switch it off?
- A being leaves the node. Their subscriptions end, the node forgets the rail's ids, and the
  rail keeps its own customer: the name, the mail address and the card as the being gave them
  there. Should the node ask the rail to delete that customer too, and what must the account
  holder keep by law?
- A community is deleted while beings hold levels in it. They have no page here from which to
  reach the rail's, and only the renewal's announcement ends what they pay. Should a community
  with standing levels be undeletable, or should its deletion end them?
- An ending the node never hears (the rail gave up telling, the endpoint was down) is found
  only when the member next opens the community's page. Is a sweep owed, and on whose clock?
- Two subscriptions for one standing: the second is named in the operator's log and left.
  Should the node end and refund it by itself, or is a refund always a human's act?
- "A yearly membership supports this community", says the card; the whole payment goes to the
  node's receiver and the community's part is paid by hand. The receiver is named under every
  price. Is the first sentence still honest before step two shows the shares?
- The trees a level offers are trees the open guardian door offers anyone. Is the offer a
  benefit, or an invitation said at a good moment?

## For whoever comes next

Add yours. Date them. Answering is optional; asking honestly is not.

## The care the light gate reads (2026-11-18)

- The ground gate on light reads a tree's `lastCaredAt` and nothing else; the validation badge
  falls back to the tree's last edit and its birth (`utils/validation` `lastCaredMillis`). Most
  older trees carry no `lastCaredAt`. Should the gate fall back the same way, should the field be
  backfilled from each tree's last growth block, or is "never recorded as cared for" rightly dark?

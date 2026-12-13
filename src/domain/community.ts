import type { Stamp } from './time';
import type { Being } from './being';
import type { Paper } from './papers';

export interface Community extends Being {
  id: string;
  anchorUid: string;
  name: string;
  domain: string; // The link to Lifetree
  // Hostnames this community also answers (theohouse.web.app while theohouse.org's DNS
  // connects). `domain` stays the ONE place-of-record stamp; aliases only open the door.
  domainAliases?: string[];
  // SERVER-OBSERVED proof of anchor control (domain/domainVerification) — written only by
  // the checkDomainVerification callable; the rules refuse every client hand. Speaks only
  // while `domain` still equals the proven domain (isDomainVerified).
  domainVerification?: { domain: string; method: 'dns_txt'; verifiedAt?: Stamp } | null;
  // PAPERS (domain/papers): the place's own words — the vision first, then its chapters. Data, never code.
  papers?: Paper[];
  // THE PAID MEMBERSHIP (domain/paidMembership): the community's own plan as its keepers wrote
  // it — the switch, and an amount or a list of offers for any of the three levels. Read ONLY
  // through paidPlanOf, which holds it against the node's plan and falls back where it is unsound.
  membership?: unknown;
  imageUrls: string[]; // For carousel
  logoUrl?: string;       // Square brand mark (avatar) — shown in lists and the hero badge
  heroImageUrl?: string;  // Wide banner image shown behind the community page hero
  theme?: {
    primary?: string;
    secondary?: string;
    accent?: string;
    neutral?: string;
    background?: string;
    mode?: 'light' | 'dark';
    surface?: string;
    text?: string;
  };
  // Public links shown in the site footer — set by the community admin / node owner.
  socialLinks?: {
    instagram?: string;
    telegram?: string;
    whatsapp?: string;
    website?: string;
  };
  // FEATURED VIDEOS (domain/featuredVideo): a short list of links, each as a keeper pasted it.
  // Where the law reads one into a known house, the home quotes give a video carousel half the
  // row. Stored text never reaches a frame — only the id the law reads out of it.
  featuredVideos?: string[];
  // Reflections shown in the signed-out home carousel — an editable list curated by the admin.
  carouselQuotes?: string[];
  // Custom landing: the domain greets visitors with the community's own full-screen hero page
  // (sign-in + events only) instead of the seed shell; a corner seed-logo toggles into the app.
  // The doorway for organisations bringing their own webpage onto the seed.
  customLanding?: boolean;
  // The landing's own pages (menu panels): authored rich text — a food menu, an About, an
  // offering list. Data, not code: every organisation shapes its own site from these blocks.
  landingPages?: { id: string; label: string; html: string }[];
  // THE COIN (domain/coin): the face of this community's light — a name and a code (Blue Lotus
  // Universal Exchange, BLUE). Absent, the shell's Light. The physics is never here.
  coin?: { name?: string; code?: string; color?: string };
  // THE PALETTE REACHES THE PAGE (domain/paletteReach): on, the theme's ink and primary colour
  // the reading text and the buttons too, not only the shell's frame. Off by default.
  paletteReach?: boolean;
  // THE PLACE'S PATTERN (domain/charterMark): the ground its page is drawn on — plain, leaf or
  // yantra. Absent = no choice (the yantra where the place may wear it, the leaf elsewhere).
  pattern?: 'plain' | 'leaf' | 'yantra';
  // THE CHARTER'S MARK AS A BADGE (domain/charterMark): shown only while an attestation stands.
  showCharterMark?: boolean;
  // THE VOICE OF THE PLACE'S LETTERS (domain/mailVoice): a greeting before, a signature after,
  // a footer line of its own — data a keeper writes; the server dresses every system mail
  // sent from this place in them.
  mail?: { greeting?: string; signature?: string; footer?: string };
  // Vanity counts (trees/pulses/visions on the home cards) stay hidden unless a node opts in —
  // this is not about numbers. Off by default; toggled from the Appearance tab.
  showStats?: boolean;
  // The "big red stamp": once a node locks, new blocks are sealed with the canonical, verifiable
  // hash (src/domain/chain). Off by default; the shell syncs it into the chain-lock flag on load.
  chainLocked?: boolean;
  // Whether this node runs the AI-token ("Attention-Energy") economy. Off by default; the shell
  // syncs it into the tokenisation flag (src/domain/tokenisation.ts) on load.
  tokenisationEnabled?: boolean;
  createdAt: Stamp;
  updatedAt?: Stamp;

  // Intelligence Commons — which intelligences this community has enabled, which is
  // the default, and which memories they may draw on. Communities remain sovereign.
  defaultIntelligenceId?: string;
  availableIntelligenceIds?: string[];
  // Which intelligence serves which kind of work for this community (domain/intelligenceDuty).
  intelligenceByDuty?: Partial<Record<string, string>>;
  memoryIds?: string[];

  // Tree Circle — communities that emerged from shared care of a Lifetree.
  rootLifetreeId?: string;       // the living anchor this community grew from
  // The PORTAL the community was founded on (ring 2026-08-21) — its birthplace, distinct
  // from `domain` (its own address). Stamped at creation, frozen by the rules; a strict
  // portal's communities tab shows only what was born here (communitiesOnView).
  bornOn?: string;
  // The hybrid shape (ring 2026-08-22): the portal is a seed CRADLE — the living web on a
  // subdomain, the domain itself the community's own site. The portal then wears a corner
  // door back to the mother house (motherDoorUrl).
  seedCradle?: boolean;
  // Membership lives in the `links` collection ('member' rel) — the legacy memberIds array
  // is gone from both the type and the data (dropLegacyArrays cleared the docs).
  formation?: 'tree_keeping' | 'event' | 'project' | 'organization' | 'manual';
  // An EVENT CIRCLE (domain/eventCircle, ring 2026-09-27): the gathering this community grew from.
  rootEventId?: string;
  // A circle's GRADUATION into a standing community (domain/treeCircle formCircleRefusal) —
  // stamped only by the formCommunityFromCircle callable; the rules freeze both fields.
  formedAt?: Stamp;
  formedBy?: string;
  visibility?: 'private' | 'invited' | 'public';
  // The DOOR — who may join, and how (domain/communityDoor.ts). Distinct from `visibility`
  // (who may see). Absent = 'invite': the pre-door behaviour (knock, a keeper accepts).
  door?: import('./communityDoor').CommunityDoor;
  // COMMONS mode: whether this domain community reflects its authority backend's whole PUBLIC
  // forest/feed, or shows only its own domain. Per-community choice (Indra's net). Absent =
  // scoped; opening the canopy must be explicit.
  reflectsPublic?: boolean;
  // STRICT scope: when scoped (not reflecting), also hide the viewer's OWN trees from other
  // domains (suppress the creator-sees-their-own-trees merge) — a clean "this place only" view,
  // whether the place is scoped or reflecting (ring 2026-09-07: strict wins; the viewer's own
  // live in their profile). Absent = the owner-merge stays (today's behaviour).
  strictScope?: boolean;
}

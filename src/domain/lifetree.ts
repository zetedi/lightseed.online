import type { Stamp } from './time';
import type { Being } from './being';
import type { WateringSchedule } from './watering';

// The kind of a tree — the value persisted in `treeType`. All uppercase; absent = 'LIFETREE'.
//   'LIFETREE' — a being's own tree · 'GUARDED' — a real tree in nature, stood for ·
//   'BED' — a place to sleep (see src/domain/bed.ts): a full Being with its own chain, housed
//     in a Light House or loose under open stars, but furniture rather than forest — never
//     listed among the trees. · 'SECRET' — a secret tree (src/domain/secretTree.ts): kept by a
//     circle, private for its whole life, kindling no light and granting nothing outside itself.
export type LifetreeType = "LIFETREE" | "GUARDED" | "BED" | "SECRET";

// The Being / immutable-chain container / Living Identity
export interface Lifetree extends Being {
  // Provenance — the REAL planting moment (from the birth photo's EXIF): when the being
  // was touched and cut from its parent, and where. createdAt stays the doc's own birth.
  plantedAt?: Stamp;
  plantedLatitude?: number;
  plantedLongitude?: number;
  plantedAltitudeM?: number;
  // THE END (domain/dissolution; the server's alone to write). Read it through dissolvedAtMsOf:
  // the origin stores a stamp, the node an ISO text. `dissolvedAs` is the keepers' word for why
  // (a DissolveReason), written with the end. `dissolving` is the intent while it stands — read
  // it through readDissolvingIntent, never by its fields.
  dissolvedAt?: unknown;
  dissolvedAs?: string;
  dissolving?: unknown;
  id: string;
  anchorUid: string; // THE ANCHOR (ring 2026-09-30): the keeper seat that is never empty — load-bearing (rules + queries); a keeper like the others on every face
  name: string;
  shortTitle?: string;
  body: string; // the tree's vision text (canonical)
  imageUrl?: string;
  imageUrls?: string[]; // a bed's many pictures, in its keeper's order (domain/pictures): imageUrl stays the first
  latestGrowthUrl?: string; // URL of the most recent growth pulse image
  
  // Tree Circle roles (guardian / keeper / steward / observer) live in the `links`
  // collection (the LIN) — see src/domain/link.ts. The legacy per-role arrays are gone
  // from both the type and the data (dropLegacyArrays cleared the docs).
  communityId?: string; // The Tree Circle community rooted in this tree, once formed.
  updatedAt?: Stamp;
  aiTokenBalance?: number;
  coherenceScore?: number;

  // Location
  latitude?: number;
  longitude?: number;
  locationName?: string;

  domain?: string; // Associated website domain, e.g. "example.com"
  // The Light House a BED stands in — set only when treeType === 'BED' and the bed is HOUSED;
  // a loose bed (under open stars, at a coordinate) carries none. Soft and mutable, not frozen:
  // a bed may graduate (see src/domain/bed.ts and the 2026-07-17 ring). Single-owner
  // containment, so a denormalised scalar is permitted (like Stay.lightHouseId); shared
  // belonging stays LIN links. A bed carries NO `domain`, so domain-scoped forest queries
  // never surface it.
  lightHouseId?: string;
  // The marks of a BED's room and furniture (domain/bedUnit, ring 2026-12-10): the room a
  // housed bed stands in and whether others may come (a dormitory), and the piece of furniture
  // it is one side of (a double is two beds, one piece). '' and absent both mean none. A room
  // IS the beds that wear its mark — there is no room record besides.
  roomId?: string;
  roomName?: string;
  roomShared?: boolean;
  pieceId?: string;
  pieceKind?: string;
  pieceShared?: boolean;
  createdAt: Stamp;

  // Who can see this tree. 'public' = the whole world (the forest); 'node' = signed-in members
  // of this node; 'private' = only the owner and its circle. Absent = public (legacy default).
  visibility?: 'public' | 'node' | 'private';

  // Contact privacy — mirrored from the owner's users/{uid}.onlyValidatedCanReach so
  // the world-readable tree carries the flag and the reach gate needs no cross-user read.
  onlyValidatedCanReach?: boolean;

  // Validation Logic — validation is LIVING: it stays lit only while the tree is cared for
  // (a growth pulse or an explicit confirm) within a year. Left uncared for, it dims; re-caring re-lights it.
  validated: boolean;
  validatorId?: string | null;
  lastCaredAt?: Stamp;

  // Nature & Guardian Logic — guardianship is a 'guardian' link in the LIN (no array here).
  isNature?: boolean;
  treeType?: LifetreeType;
  status?: 'HEALTHY' | 'DANGER';

  // Watering — scheduled caring of a (usually guarded) tree. Absent = no schedule.
  // The daily sweep flags `watering.overdue`; a confirmed watering clears it and re-lights
  // the tree's living validation. See src/domain/watering.ts.
  watering?: WateringSchedule;

  // Immutable chain Props
  genesisHash: string;
  latestHash: string; 
  blockHeight: number;
}

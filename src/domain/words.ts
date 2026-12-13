// THE WORDS CONTRACT (ring 2026-08-14) — the domain never carries English, only KEYS; the
// words live once, in the dictionary (i18n-no-shortcuts). This module makes that seam point
// the right way for @lightseed/domain: the DOMAIN owns the manifest of every key its laws
// speak, and the app's dictionary proves coverage — a compile assertion in translations.ts
// (DomainKey extends TranslationKey) plus a runtime belt in tests. Domain depends on app:
// never again. A key added here without words there fails COMPILATION.
export const DOMAIN_KEYS = [
  // beingIndex — the lid index's refusals and descriptions
  'being_entry_home', 'rebind_kind_change',
  // lid62 — the printed short name's arithmetic
  'lid62_length', 'lid62_char',
  // limits — the node's planting caps and its fullness (the 144)
  'limit_lifetrees', 'limit_guarded', 'node_faces_full', 'node_full_seed',
  // signing — the crystal's phrase law
  'signing_seed_bytes', 'signing_phrase_words', 'signing_unknown_word',
  // stay — a request to sleep in a bed
  'stay_choose_nights', 'stay_order', 'stay_max_nights', 'stay_past',
  // bedUnit — rooms, furniture and the unit a stay holds (ring 2026-12-10)
  'stay_unit_changed', 'stay_overlaps', 'room_name', 'piece_apart', 'piece_full',
  // eventStay — a bed asked with a gathering's signup (ring 2026-12-13)
  'event_stay_outside', 'event_stay_undated',
  'event_signup_toast', 'event_signup_bed_toast', 'event_signup_bed_failed', 'stay_requested_toast', 'err_participation', 'err_stay_request',
  // domain/paidMembership (ring 2026-12-13): the refusals of the paid levels, and what a level offers by default.
  'paid_membership_rail', 'paid_membership_off', 'paid_membership_door', 'paid_membership_level', 'paid_membership_standing', 'paid_membership_pending', 'paid_membership_none', 'paid_membership_leaving',
  'paid_offer_guard', 'paid_offer_resources', 'paid_offer_all_of_1', 'paid_offer_gift_night', 'paid_offer_all_of_2', 'paid_offer_tree', 'paid_offer_founder',
  // gift — the suspended gift's refusals
  'gift_nothing', 'gift_whole_units', 'gift_needs_both', 'gift_own_offering',
  'gift_resting', 'gift_hold_less',
  // offering — a sound offering draft
  'offering_choose_kind', 'offering_name', 'offering_appreciation_positive',
  'offering_appreciation_whole', 'offering_link_http', 'offering_link_long',
  // the offering of care (ring 2026-09-06)
  'offering_code_link', 'offering_to_being', 'offering_from_tree',
  // charter — what a node is (ring 2026-09-06)
  'charter_version', 'charter_node_lid', 'charter_name', 'charter_domain', 'charter_faces',
  'charter_face', 'charter_project', 'charter_keeper', 'charter_push_key', 'charter_auth_host', 'charter_money',
  // appearance — landing sections composed in the database (domain/appearance)
  'appearance_unknown_kind', 'appearance_bad_props',
  // lightHouse — the kinds a Light House may be consecrated as (domain/lightHouse)
  'lh_kind_temple', 'lh_kind_temple_desc', 'lh_kind_ashram', 'lh_kind_ashram_desc',
  'lh_kind_sanctuary', 'lh_kind_sanctuary_desc', 'lh_kind_garden', 'lh_kind_garden_desc',
  // interbeingMatrix — typed community-to-community attestations
  'interbeing_collaborates_with', 'interbeing_collaborates_with_desc',
  'interbeing_recognises', 'interbeing_recognises_desc',
  'interbeing_shares_resources_with', 'interbeing_shares_resources_with_desc',
  'interbeing_accepts_coin_of', 'interbeing_accepts_coin_of_desc',
  // coin — the face a community gives its light (domain/coin)
  'coin_name_long', 'coin_code_bad',
  // papers — a place's own chapters (domain/papers)
  'paper_key_bad', 'paper_title_long',
  // unmint — taking back an accidental head mint (domain/unmint)
  'unmint_not_author', 'unmint_not_mint', 'unmint_not_last', 'unmint_witnessed', 'unmint_coheld', 'unmint_dissolution',
  // the birth of a block — the server's judgment on a new chain link (domain/chain/birth)
  'block_no_bearer', 'block_field_unknown', 'block_field_bad', 'block_type_unlawful', 'block_not_carer',
  'block_witness_forged', 'block_care_type', 'block_reach_loud', 'block_reach_stranger', 'block_visibility_bad', 'block_seen_forged',
  'block_bearer_dissolved',
  // the author's signature on a block (domain/chain/birth, signed blocks)
  'block_unsigned', 'block_signature_bad', 'block_key_stale', 'block_key_frozen', 'block_head_moved', 'block_key_restore',
  // alignment — the target's hand settles it, on the server (functions/acceptAlignment)
  'align_not_target', 'align_not_pending',
  // the event circle — a community from the trees that stood at a gathering (domain/eventCircle)
  'event_circle_not_event', 'event_circle_not_hand', 'event_circle_no_participants', 'event_duplicate_not_hand',
  // the span of a gathering — what the form refuses (domain/eventSpan, ring 2026-10-18)
  'event_end_before_start', 'event_end_without_start',
  // personName — the name a being wears is theirs to change; the law keeps it a name
  'name_empty', 'name_long', 'name_chars',
  // newsletter — the letter of a place: its keepers send it, to those who subscribed there
  'newsletter_not_keeper', 'newsletter_no_subscribers',
  // intelligenceDuty — the kinds of work an intelligence may be ordered to
  'duty_whisper', 'duty_tree_talk', 'duty_watering', 'duty_translation', 'duty_resonance', 'duty_insight', 'duty_writing',
  // staffHands — the sentence each staff hand allows (domain/staffHands)
  'hand_link_mint', 'hand_garden_stand', 'hand_tree_edit', 'hand_tree_water', 'hand_community_edit', 'hand_community_assets',
  'hand_being_delete', 'hand_pulse_mend', 'hand_letters', 'hand_people_read', 'hand_node_config',
  // guardianship — guardians of light: the asking, the answering, the refusals (domain/guardianship)
  'guard_ask', 'guard_accept', 'guard_decline',
  'guard_not_keeper', 'guard_not_lifetree', 'guard_tree_dissolved', 'guard_self', 'guard_no_living_tree', 'guard_already', 'guard_pending',
  // web doors — a link a being carries outward (domain/webLink)
  'link_not_web', 'link_not_valid', 'links_too_many', 'tree_no_anchor',
  // featured videos — a link the law cannot read, named beside its row (domain/featuredVideo, rings 2026-11-20, -24)
  'video_not_known',
  // The open door to a tree's circle (domain/treeInvite, ring 2026-10-01)
  'limit_secret_trees', 'secret_keepers_only',
  'tree_invite_gone', 'tree_invite_revoked', 'tree_invite_expired', 'tree_invite_settled', 'tree_invite_taken', 'tree_invite_signin', 'tree_invite_own',
  // Spending is a gate (domain/spend, ring 2026-09-30)
  'appreciate_offering_gone', 'appreciate_not_received', 'appreciate_already', 'appreciate_coin_refused', 'light_vision_ungrounded',
  'spend_no_decision', 'spend_not_purchase', 'spend_no_offering', 'spend_nothing', 'spend_no_standing',
  'spend_not_passed', 'spend_listening', 'spend_unsigned', 'spend_already', 'spend_coin_refused', 'spend_glow_short',
  // grounding — a vision asks a tree, a carer answers (domain/grounding, 2026-11-17)
  'ground_secret_tree', 'ground_bed', 'ground_tree_gone', 'ground_tree_hidden', 'ground_vision_hidden', 'ground_ask_author_only',
  'ground_already', 'ground_already_asked', 'ground_vision_full', 'ground_tree_full', 'ground_no_request',
  'ground_accept_carer_only', 'ground_not_standing', 'ground_release_not_yours',
  // the dissolution — a tree ends by its keepers' will, into another tree or the wind (domain/dissolution)
  'dissolve_bed', 'dissolve_secret', 'dissolve_already', 'dissolve_into_self', 'dissolve_into_kind', 'dissolve_into_gone',
  'dissolve_private_heir', 'dissolve_keeper_only', 'dissolve_already_open', 'dissolve_reason', 'dissolve_given_needs_heir',
  'dissolve_not_open', 'dissolve_already_consented', 'dissolve_accept_keeper_only', 'dissolve_already_accepted',
  'dissolve_withdraw_not_yours', 'dissolve_waiting_keepers', 'dissolve_waiting_heir', 'dissolve_window_open',
  'tree_delete_not_yours', 'tree_delete_dissolved', 'tree_delete_has_story',
  // the holon — the four drives of a being, and how each lives in each kind (domain/holon)
  'holon_agency', 'holon_agency_meaning', 'holon_communion', 'holon_communion_meaning',
  'holon_transcendence', 'holon_transcendence_meaning', 'holon_dissolution', 'holon_dissolution_meaning',
  'holon_tree_agency', 'holon_tree_communion', 'holon_tree_transcendence', 'holon_tree_dissolution',
  'holon_vision_agency', 'holon_vision_communion', 'holon_vision_transcendence',
  'holon_community_agency', 'holon_community_communion', 'holon_community_transcendence',
  'holon_person_agency', 'holon_person_communion', 'holon_person_transcendence', 'holon_person_dissolution',
  // doors — a keeper claims a door by proof; a face door is granted (domain/doors)
  'door_not_hostname', 'door_is_node', 'door_is_domain', 'door_already', 'door_taken', 'hand_door_grant',
] as const;

export type DomainKey = (typeof DOMAIN_KEYS)[number];

// The ONE owner of the spoken-line format: `key::{json}` — speak() (the app's voice) parses
// exactly this shape. Both typed doors below and translations.ts's app-side spokenLine call
// through here, so the format can never fork.
export const line = (key: string, params: Record<string, string | number>): string =>
  `${key}::${JSON.stringify(params)}`;

// The domain's typed door — laws speak only manifest keys.
export const spokenLine = (key: DomainKey, params: Record<string, string | number>): string =>
  line(key, params);

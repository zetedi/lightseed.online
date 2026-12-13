// THE ORGANS' COMMANDS (ring 2026-11-02): the shapes a hand may ask of the light mint, the staff
// roster, its own account and the domain proofs. Claims only — identity, standing, the day and the
// amounts are the node's to derive and judge (seed/api/organs.mjs over seed/schema/054).
const identifier = (value, max = 512) => typeof value === 'string' && value.length > 0 && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value);

// /v1/light/command — witness a watering, appreciate a received offering, carry out a purchase, reset.
export function seedLightCommand(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  switch (value.action) {
    case 'witness': return Object.keys(value).every(k => ['action', 'pulseId'].includes(k)) && identifier(value.pulseId) ? { action: 'witness', pulseId: value.pulseId } : null;
    case 'appreciate': return Object.keys(value).every(k => ['action', 'offeringId', 'units'].includes(k)) && identifier(value.offeringId)
      && typeof value.units === 'number' && Number.isFinite(value.units) ? { action: 'appreciate', offeringId: value.offeringId, units: value.units } : null;
    case 'spend': return Object.keys(value).every(k => ['action', 'decisionId'].includes(k)) && identifier(value.decisionId) ? { action: 'spend', decisionId: value.decisionId } : null;
    case 'reset': return Object.keys(value).length === 1 ? { action: 'reset' } : null;
    default: return null;
  }
}
// /v1/staff/command — the superadmin grants or revokes a staff hand.
export function seedStaffCommand(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !['grant_admin', 'revoke_admin'].includes(value.action)
    || Object.keys(value).some(k => !['action', 'uid'].includes(k)) || !identifier(value.uid, 128)) return null;
  return { action: value.action, uid: value.uid };
}
// /v1/grounding/command (ring 2026-11-17) — THE GROUND: a vision's author asks a tree, withdraws
// the ask (or a carer declines it), a carer accepts, either side releases. Two ids and nothing
// else: who the hand is, what it stands over and whether the law allows it are the node's to read.
export function seedGroundCommand(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !['ask', 'drop', 'accept', 'release'].includes(value.action)
    || Object.keys(value).some(k => !['action', 'visionId', 'treeId'].includes(k))) return null;
  for (const key of ['visionId', 'treeId']) if (!identifier(value[key]) || value[key].includes('/') || value[key].includes('__')) return null;
  return { action: value.action, visionId: value.visionId, treeId: value.treeId };
}
// /v1/membership/command (2026-12-13) — THE PAID MEMBERSHIP: take a level (the rail's payment page),
// manage (the rail's own page), refresh (ask the rail again on the way back), and the two readings —
// one's own standing, a kept community's standings and ledger. The community's id, and at the taking
// the level: who the hand is, what the level costs and whether the law allows it are the node's to read.
export function seedPaidCommand(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !['start', 'manage', 'refresh', 'mine', 'of_community'].includes(value.action)) return null;
  const starting = value.action === 'start';
  if (Object.keys(value).some(k => !(starting ? ['action', 'communityId', 'level'] : ['action', 'communityId']).includes(k))) return null;
  if (!identifier(value.communityId, 128) || value.communityId.includes('/') || value.communityId.includes('__')) return null;
  if (starting && !Number.isInteger(value.level)) return null; // WHICH level is the law's to refuse by name
  return { action: value.action, communityId: value.communityId, ...(starting ? { level: value.level } : {}) };
}
// /v1/dissolution/command (2026-12-11) — A TREE DISSOLVES: a keeper opens (where and why), another
// keeper consents, a keeper of the receiving tree accepts, any keeper of either withdraws, a keeper
// seals after the window; and `delete`, for a tree that was only an act. The tree's id, and at the
// opening the receiving tree's id and the reason: everything else is the node's to read.
export function seedDissolutionCommand(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !['open', 'consent', 'accept', 'withdraw', 'seal', 'delete'].includes(value.action)) return null;
  const opening = value.action === 'open';
  if (Object.keys(value).some(k => !(opening ? ['action', 'treeId', 'into', 'reason'] : ['action', 'treeId']).includes(k))) return null;
  const idOk = id => identifier(id) && !id.includes('/') && !id.includes('__');
  if (!idOk(value.treeId)) return null;
  if (!opening) return { action: value.action, treeId: value.treeId };
  if (value.into !== undefined && value.into !== null && !idOk(value.into)) return null;
  if (typeof value.reason !== 'string' || value.reason.length > 32) return null;
  return { action: 'open', treeId: value.treeId, into: value.into ?? null, reason: value.reason };
}
// /v1/repairs/command (ring 2026-11-03) — THE LAST HANDS: the keeper asks the node for one of its own
// audits and repairs, by the origin's names; `apply` matters to the index audit and to the two ground
// crossings (`vision_grounds`, `vision_tree_field`), which write nothing without it.
export const SEED_REPAIR_KINDS = ['pulse_visibility', 'pulse_type_casing', 'tree_visibility', 'vision_chains', 'lids', 'match_ids', 'lid_index', 'vision_grounds', 'vision_tree_field'];
export function seedRepairCommand(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !SEED_REPAIR_KINDS.includes(value.kind)
    || Object.keys(value).some(k => !['kind', 'apply'].includes(k)) || (value.apply !== undefined && typeof value.apply !== 'boolean')) return null;
  return { kind: value.kind, ...(value.apply !== undefined ? { apply: value.apply } : {}) };
}
// /v1/account/command — a being erases itself (naming an heir for its light), or staff erase one.
export function seedAccountCommand(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (value.action === 'delete_mine') {
    if (Object.keys(value).some(k => !['action', 'heirUid'].includes(k)) || (value.heirUid !== undefined && value.heirUid !== null && value.heirUid !== '' && !identifier(value.heirUid, 128))) return null;
    return { action: 'delete_mine', ...(value.heirUid ? { heirUid: value.heirUid } : {}) };
  }
  if (value.action === 'delete_as_staff') {
    if (Object.keys(value).some(k => !['action', 'uid'].includes(k)) || !identifier(value.uid, 128)) return null;
    return { action: 'delete_as_staff', uid: value.uid };
  }
  return null;
}
// /v1/domains/command — the anchor's DNS proof and the doors of a place.
export function seedDomainCommand(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !identifier(value.communityId, 128)) return null;
  const withDoor = ['start_door', 'check_door', 'grant_door', 'withdraw_door'].includes(value.action);
  if (['start_verification', 'check_verification', 'list_doors'].includes(value.action)) {
    return Object.keys(value).every(k => ['action', 'communityId'].includes(k)) ? { action: value.action, communityId: value.communityId } : null;
  }
  if (!withDoor || Object.keys(value).some(k => !['action', 'communityId', 'door'].includes(k)) || !identifier(value.door, 253)) return null;
  return { action: value.action, communityId: value.communityId, door: value.door };
}
// /v1/mail/command — THE MAIL ORGAN (ring 2026-11-03): a system letter (the node composes it), the
// letter of a place, and a look at one's own letter's delivery. Addresses and words are claims the
// organ cleans and bounds (domain/mailLetter systemMailOf); the sender, the voice and the quota are the node's.
const MAIL_KEYS = { send_system: ['action', 'to', 'subject', 'text', 'ctaUrl', 'ctaLabel', 'domain'], send_newsletter: ['action', 'communityId', 'subject', 'html'], status: ['action', 'id'] };
export function seedMailCommand(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !Object.hasOwn(MAIL_KEYS, value.action)
    || Object.keys(value).some(k => !MAIL_KEYS[value.action].includes(k))) return null;
  const optional = (v, max) => v === undefined || v === null || (typeof v === 'string' && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v));
  if (value.action === 'send_system') {
    const to = Array.isArray(value.to) ? value.to : [value.to];
    if (to.length === 0 || to.length > 5 || !to.every(t => identifier(t, 254)) || !optional(value.subject, 200) || !optional(value.text, 4000)
      || !optional(value.ctaUrl, 500) || !optional(value.ctaLabel, 80) || !optional(value.domain, 253)) return null;
    return { action: 'send_system', to, ...(value.subject ? { subject: value.subject } : {}), ...(value.text ? { text: value.text } : {}),
      ...(value.ctaUrl ? { ctaUrl: value.ctaUrl } : {}), ...(value.ctaLabel ? { ctaLabel: value.ctaLabel } : {}), ...(value.domain ? { domain: value.domain } : {}) };
  }
  if (value.action === 'send_newsletter') {
    if (!identifier(value.communityId, 128) || typeof value.subject !== 'string' || !value.subject.trim() || value.subject.length > 200
      || typeof value.html !== 'string' || !value.html.trim() || value.html.length > 400000) return null;
    return { action: 'send_newsletter', communityId: value.communityId, subject: value.subject.trim(), html: value.html.trim() };
  }
  return identifier(value.id, 128) ? { action: 'status', id: value.id } : null;
}
// POST /v1/invite-requests — a stranger asks for an invitation (functions requestInvite): an address and a reason.
export function seedInviteRequest(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(k => !['email', 'reason'].includes(k))
    || typeof value.email !== 'string' || value.email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.email.trim().toLowerCase())
    || (value.reason !== undefined && (typeof value.reason !== 'string' || value.reason.length > 2000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value.reason)))) return null;
  return { email: value.email.trim().toLowerCase(), reason: (value.reason ?? '').trim() };
}
// /v1/ai/command — THE AI ORGAN (ring 2026-11-03): a model asked on the hand's behalf, and a provider
// key kept for a hand or a place. The words and the pictures are claims bounded here; which key is
// spent, whether the node's key is this hand's to spend and the day's count are the node's (seed/api/ai.mjs).
const AI_KEYS = { generate: ['action', 'provider', 'model', 'system', 'messages', 'json', 'image', 'credential'], save_credential: ['action', 'scope', 'holderId', 'provider', 'key', 'intelligenceId'] };
const AI_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export function seedAiCommand(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !Object.hasOwn(AI_KEYS, value.action)
    || Object.keys(value).some(k => !AI_KEYS[value.action].includes(k))) return null;
  const words = (v, max) => v === undefined || v === null || (typeof v === 'string' && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v));
  const flag = v => v === undefined || typeof v === 'boolean';
  if (value.action === 'generate') {
    if (!['google', 'anthropic'].includes(value.provider) || !words(value.system, 20000) || !flag(value.json) || !flag(value.image)
      || (value.model !== undefined && value.model !== null && !(typeof value.model === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$/.test(value.model)))
      || !Array.isArray(value.messages) || value.messages.length === 0 || value.messages.length > 64) return null;
    const messages = [];
    for (const turn of value.messages) {
      if (!turn || typeof turn !== 'object' || Array.isArray(turn) || !['user', 'model'].includes(turn.role)
        || Object.keys(turn).some(k => !['role', 'text', 'image', 'images'].includes(k)) || !words(turn.text, 60000)) return null;
      const pictures = Array.isArray(turn.images) ? turn.images : turn.image ? [turn.image] : [];
      if (pictures.length > 4) return null;
      const images = [];
      for (const picture of pictures) {
        if (!picture || typeof picture !== 'object' || Array.isArray(picture) || !AI_IMAGE_TYPES.includes(picture.mimeType)
          || typeof picture.data !== 'string' || picture.data.length === 0 || picture.data.length > 4000000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(picture.data)) return null;
        images.push({ mimeType: picture.mimeType, data: picture.data });
      }
      if (!turn.text && images.length === 0) return null;
      messages.push({ role: turn.role, ...(turn.text ? { text: turn.text } : {}), ...(images.length ? { images } : {}) });
    }
    let credential = null;
    if (value.credential !== undefined && value.credential !== null) {
      const c = value.credential;
      if (!c || typeof c !== 'object' || Array.isArray(c) || Object.keys(c).some(k => !['scope', 'holderId'].includes(k))
        || !['user', 'community'].includes(c.scope) || !identifier(c.holderId, 128)) return null;
      credential = { scope: c.scope, holderId: c.holderId };
    }
    return { action: 'generate', provider: value.provider, model: value.model || null, system: value.system || '', messages, json: value.json === true, image: value.image === true, credential };
  }
  if (!['user', 'community'].includes(value.scope) || !identifier(value.holderId, 128) || !['anthropic', 'openai', 'deepseek', 'google'].includes(value.provider)
    || typeof value.key !== 'string' || value.key.length > 512 || /[\s\u0000-\u001f\u007f]/.test(value.key)
    || (value.intelligenceId !== undefined && value.intelligenceId !== null && !identifier(value.intelligenceId, 128))) return null;
  return { action: 'save_credential', scope: value.scope, holderId: value.holderId, provider: value.provider, key: value.key, intelligenceId: value.intelligenceId || null };
}

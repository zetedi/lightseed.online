// Privileged memberships and provenance have separate consent-aware commands.
export const SEED_INTERBEING_RELATIONS=['collaborates_with','recognises','shares_resources_with','accepts_coin_of'];
// THE NODE ATTESTS A CHARTER (ring 2026-12-08, the mark; domain/charterMark): the one relation
// whose command carries more than its two ends — the charter's two paper hashes, on a link only.
export const SEED_CHARTER_RELATION='attests_charter';
const HEX64=/^[0-9a-f]{64}$/;
export function seedLinkCommand(value) {
  if(!value || typeof value!=='object' || Array.isArray(value))return null;
  const attesting=value.rel===SEED_CHARTER_RELATION && value.action==='link';
  if(Object.keys(value).some(k=>!['action','from','rel','to',...(attesting?['genesisMd','linMd']:[])].includes(k))
    || !['link','unlink'].includes(value.action)
    || !['joined','attends','guardian','observer','steward','rooted','shelters','party','grows_in','offered_in','participant',SEED_CHARTER_RELATION,...SEED_INTERBEING_RELATIONS].includes(value.rel)
    || (value.action==='link' && !['joined','attends','guardian','rooted','shelters','party','grows_in','offered_in','participant',SEED_CHARTER_RELATION,...SEED_INTERBEING_RELATIONS].includes(value.rel)))return null;
  for(const key of ['from','to'])if(typeof value[key]!=='string' || !value[key] || value[key].length>(key==='from'?128:512)
    || /[\u0000-\u0020\u007f]/.test(value[key]))return null;
  if(SEED_INTERBEING_RELATIONS.includes(value.rel) && (value.from===value.to || value.to.length>128))return null;
  if(value.rel===SEED_CHARTER_RELATION && (value.from===value.to || value.to.length>128
    || (attesting && !(typeof value.genesisMd==='string' && HEX64.test(value.genesisMd) && typeof value.linMd==='string' && HEX64.test(value.linMd)))))return null;
  return {...value};
}

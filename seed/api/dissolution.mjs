// THE DISSOLUTION'S HANDS ON THIS SOIL (2026-12-11): the origin's functions/src/dissolution.ts —
// openDissolution, consentDissolution, acceptDissolution, withdrawDissolution, sealDissolution and
// deleteLifetree — grown on the independent node in the one pattern of seed/schema/044. FACTS are
// read under locks (seed.dissolution_context: both trees, the keepers each has now, the hand's
// profile; seed.tree_delete_context for the delete); the PURE LAW is asked from the shared domain
// bundle — the very source the origin's functions compile; and what the law allowed is applied
// (seed.apply_dissolution_*, seed.apply_tree_delete), where the soil proves the same invariants
// once more. Every refusal leaves by the law's own key, as the origin's does, so one dictionary
// serves both. This is a SERVICE: orchestration and refusals, no SQL (seed/api/db/dissolution.mjs).
import {randomBytes} from 'node:crypto';
import {uuidv7} from '../../src/domain/uuidv7.mjs';
import {dissolvedAtMsOf,chainHeightOf,readDissolvingIntent,dissolvingIntentOf,dissolveOpenRefusal,dissolveConsentRefusal,dissolveAcceptRefusal,
  dissolveWithdrawRefusal,dissolveSealRefusal,dissolveReadyAtMs,dissolveLastBlockOf,dissolveCarryingBlockOf,dissolveProse,treeDeleteRefusal,
  publicNameOf,computeCanonicalHash,BLOCK_HASH_VERSION} from '../generated/chain.mjs';
import {refuse} from './organs.mjs';

/** @typedef {import('./db/dissolution.mjs').DissolutionRepository} DissolutionRepository */

// The weight each refusal carries at the HTTP edge (the origin's REFUSAL_CODE, as statuses).
const STATUS={dissolve_keeper_only:403,dissolve_accept_keeper_only:403,dissolve_withdraw_not_yours:403,tree_delete_not_yours:403,
  dissolve_not_open:404,dissolve_into_gone:404,dissolve_reason:400,dissolve_given_needs_heir:400,dissolve_into_self:400};
const deny=key=>refuse(key,STATUS[key]??409);

const text=value=>typeof value==='string'?value:'';
const docId=()=>randomBytes(20).toString('hex');
const lidAt=ms=>uuidv7(ms,randomBytes(10));
// A being's visibility as the law reads it: absent is the legacy 'public'; a non-string is unreadable.
const visibilityOf=tree=>tree.visibility===undefined||tree.visibility===null?null:typeof tree.visibility==='string'?tree.visibility:'unreadable';
const factsOf=(id,tree)=>({id,treeType:typeof tree.treeType==='string'?tree.treeType:null,visibility:visibilityOf(tree),dissolvedAtMs:dissolvedAtMsOf(tree.dissolvedAt)});
const uidsOf=value=>Array.isArray(value)?value.filter(uid=>typeof uid==='string'&&uid):[];
const headOf=tree=>String(tree.latestHash||tree.genesisHash||'0');
const standingOf=(intent,keepers)=>({dissolving:intent,readyAtMs:dissolveReadyAtMs(intent,keepers)});

// One block of the seal, sealed canonically over the very record that will be stored
// (blockRecordOf's shape: the origin's stageBlock, field for field).
async function sealOn(content,bearer,bearerId,nodeDomain,mintedAt) {
  const previousHash=headOf(bearer),height=(Number(bearer.blockHeight)||0)+1;
  if(!Number.isSafeInteger(height)||height<1)throw Object.assign(new Error('Invalid chain height'),{code:'22023'});
  const {authorId,...said}=content;
  const record={lid:lidAt(mintedAt),...said,lifetreeId:bearerId,authorId,domain:text(bearer.domain)||nodeDomain,id:docId(),
    loveCount:0,commentCount:0,mintedAt,previousHash};
  return {record:{...record,hash:await computeCanonicalHash(previousHash,mintedAt,record),hashVersion:BLOCK_HASH_VERSION,createdAt:new Date(mintedAt).toISOString()},height};
}

/** @param {{repository: DissolutionRepository, uid: string, command: {action: string, treeId: string, into?: string|null, reason?: string}, nodeDomain: string}} options */
export async function dissolutionCommand({repository,uid,command,nodeDomain}) {
  const {action,treeId}=command;
  return repository.session(uid,async s=>{
    if(action==='delete') {
      const context=await s.deleteContext(treeId);
      const tree=context.tree??null;
      // One answer for "no such tree" and "not yours".
      if(!tree)deny('tree_delete_not_yours');
      const refusal=treeDeleteRefusal({uid,keeps:context.keeps===true,staff:context.staff===true,tree:factsOf(treeId,tree),
        bare:{blockHeight:chainHeightOf(tree.blockHeight),otherKeepers:Number(context.otherKeepers),circle:Number(context.circle),grounds:Number(context.grounds),
          hasCircleCommunity:typeof tree.communityId==='string'&&tree.communityId!=='',holdsLightHouse:context.holdsLightHouse===true}});
      if(refusal)deny(refusal);
      return s.applyDelete(treeId);
    }

    const intoHint=action==='open'?command.into??null:null;
    const context=await s.context(treeId,intoHint);
    const tree=context.tree??null,into=context.into??null,intoId=context.intoId??null;
    const keepers=uidsOf(context.keepers),intoKeepers=uidsOf(context.intoKeepers);
    const intent=tree?readDissolvingIntent(tree.dissolving):null;
    const accepterKeepsNow=!!intent?.acceptedBy&&intoKeepers.includes(intent.acceptedBy);
    const now=Date.now();

    if(action==='open') {
      // One answer for "no such tree" and "not yours": the opening is no oracle for which ids exist.
      if(!tree)deny('dissolve_keeper_only');
      const keeps=keepers.includes(uid);
      if(keeps&&intoHint&&!into)deny('dissolve_into_gone');
      const refusal=dissolveOpenRefusal({uid,keeps,tree:factsOf(treeId,tree),standing:intent!==null,reason:command.reason,
        into:intoHint&&into?factsOf(intoHint,into):null});
      if(refusal)deny(refusal);
      const opened=dissolvingIntentOf({uid,reason:command.reason,into:intoHint,nowMs:now});
      await s.applyOpen(treeId,intoHint,opened,lidAt(now));
      return standingOf(opened,keepers);
    }
    if(action==='consent') {
      if(!tree)deny('dissolve_keeper_only');
      const refusal=dissolveConsentRefusal({uid,keeps:keepers.includes(uid),tree:factsOf(treeId,tree),intent});
      if(refusal)deny(refusal);
      await s.applyConsent(treeId,now);
      return standingOf({...intent,consents:{...intent.consents,[uid]:now}},keepers);
    }
    if(action==='accept') {
      if(!tree||!intent||!intent.into)deny('dissolve_not_open');
      if(!into)deny('dissolve_into_gone');
      const refusal=dissolveAcceptRefusal({uid,keepsInto:intoKeepers.includes(uid),tree:factsOf(treeId,tree),into:factsOf(intoId,into),intent,accepterKeepsNow});
      if(refusal)deny(refusal);
      await s.applyAccept(treeId,now);
      return standingOf({...intent,acceptedBy:uid,acceptedAtMs:now},keepers);
    }
    if(action==='withdraw') {
      if(!tree)deny('dissolve_not_open');
      const refusal=dissolveWithdrawRefusal({uid,keeps:keepers.includes(uid),keepsInto:intoKeepers.includes(uid),tree:factsOf(treeId,tree),intent});
      if(refusal)deny(refusal);
      return s.applyWithdraw(treeId);
    }
    // seal — a keeper of the dissolving tree, after the window.
    if(!tree)deny('dissolve_keeper_only');
    const refusal=dissolveSealRefusal({uid,keeps:keepers.includes(uid),tree:factsOf(treeId,tree),intent,keeperUids:keepers,
      into:intoId&&into?{...factsOf(intoId,into),accepterKeepsNow}:null,nowMs:now});
    if(refusal)deny(refusal);
    const treeName=text(tree.name)||'a tree',intoName=into?text(into.name)||'a tree':null;
    const profile=context.profile??null;
    const actorName=publicNameOf({displayName:text(profile?.displayName)||text(profile?.name),anonymous:!!profile?.anonymous,treeName})||'A being';
    const prose=dissolveProse({reason:intent.reason,treeName,intoName,actorName});
    const source={reason:intent.reason,tree:{id:treeId,lid:text(tree.lid),visibility:visibilityOf(tree)},
      into:intoId&&into?{id:intoId,lid:text(into.lid),visibility:visibilityOf(into),headHash:headOf(into)}:null,actor:{uid,name:actorName}};
    const last=await sealOn(dissolveLastBlockOf(source,prose.last),tree,treeId,nodeDomain,now);
    const carrier=source.into?await sealOn(dissolveCarryingBlockOf(source,
      {genesisHash:text(tree.genesisHash),lastHash:last.record.hash,lastHeight:last.height},prose.carrying),into,intoId,nodeDomain,now):null;
    return s.applySeal(treeId,last.record,carrier?.record??null,last.height,carrier?.height??null,lidAt(now));
  });
}

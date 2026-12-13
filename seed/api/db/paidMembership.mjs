// THE PAID MEMBERSHIP REPOSITORY (ring 2026-12-13): every statement the membership's hands speak
// to the soil (seed/schema/083), and nothing else. Two faces:
//   `store` — the law's own store (domain/paidMembership RailStore), each note written as the
//     node's own hand (no session uid): the service calls it for the being its law names;
//   `mine`, `ofCommunity`, `departure` — a being's readings, answered for the session's uid.
// A settling is ONE transaction: the standing read under its lock, the law's judgement, the write.
import {run,perform,repositoryOf} from './statements.mjs';

/** @typedef {(uid: string | null, work: (c: *) => Promise<*>) => Promise<*>} WithSession */
/** @typedef {ReturnType<typeof paidRepository>} PaidRepository */

/** @param {WithSession} withSession */
export const paidRepository=withSession=>{
  const statements=repositoryOf(withSession,{
    facts:(c,uid,communityId)=>run(c,'SELECT seed.paid_facts($1,$2) AS result',[uid,communityId]),
    noteCheckout:(c,n)=>perform(c,'SELECT seed.paid_note_checkout($1,$2,$3,$4,$5,$6)',[n.sessionId,n.uid,n.communityId,n.level,n.amountCents,n.atMs]),
    mapping:(c,note)=>run(c,'SELECT seed.paid_mapping($1) AS result',[note]),
    bind:(c,subscriptionId,customerId,m)=>perform(c,'SELECT seed.paid_bind($1,$2,$3,$4,$5,$6)',[subscriptionId,customerId,m.uid,m.communityId,m.level,m.amountCents]),
    closePage:(c,sessionId,m)=>perform(c,'SELECT seed.paid_close_page($1,$2,$3)',[sessionId,m.uid,m.communityId]),
    openPagesOf:(c,uid)=>run(c,'SELECT seed.paid_open_pages_of($1) AS result',[uid]),
    standing:(c,membershipId,hold)=>run(c,'SELECT seed.paid_standing($1,$2) AS result',[membershipId,hold]),
    standingWrite:(c,standing)=>perform(c,'SELECT seed.paid_standing_write($1::jsonb)',[JSON.stringify(standing)]),
    paymentSave:(c,payment)=>perform(c,'SELECT seed.paid_payment_save($1::jsonb)',[JSON.stringify(payment)]),
    paymentMark:(c,invoiceId,patch)=>perform(c,'SELECT seed.paid_payment_mark($1,$2::jsonb)',[invoiceId,JSON.stringify(patch)]),
    portalConfig:c=>run(c,'SELECT seed.paid_portal_config() AS result'),
    portalConfigSave:(c,id)=>perform(c,'SELECT seed.paid_portal_config_save($1)',[id]),
    subscriptionsOf:(c,uid)=>run(c,'SELECT seed.paid_subscriptions_of($1) AS result',[uid]),
    forget:(c,uid)=>perform(c,'SELECT seed.paid_forget($1)',[uid]),
    mine:(c,communityId)=>run(c,'SELECT seed.paid_mine($1) AS result',[communityId]),
    ofCommunity:(c,communityId)=>run(c,'SELECT seed.paid_of_community($1) AS result',[communityId]),
    departure:(c,target,heir)=>run(c,'SELECT seed.paid_departure($1,$2) AS result',[target,heir]),
  });
  return {
    /** The law's store on this soil (domain/paidMembership RailStore). */
    store:{
      facts:(uid,communityId)=>statements.facts(null,uid,communityId),
      noteCheckout:note=>statements.noteCheckout(null,note),
      checkoutOf:sessionId=>statements.mapping(null,'checkout__'+sessionId),
      subscriptionOf:subscriptionId=>statements.mapping(null,'subscription__'+subscriptionId),
      bindSubscription:(subscriptionId,customerId,mapping)=>statements.bind(null,subscriptionId,customerId,mapping),
      closePage:(sessionId,mapping)=>statements.closePage(null,sessionId,mapping),
      openPagesOf:uid=>statements.openPagesOf(null,uid),
      settle:(membershipId,judge)=>statements.session(null,async s=>{
        const next=judge(await s.standing(membershipId,true));
        if(next)await s.standingWrite(next);
      }),
      savePayment:payment=>statements.paymentSave(null,payment),
      markPayment:(invoiceId,patch)=>statements.paymentMark(null,invoiceId,patch),
      portalConfig:()=>statements.portalConfig(null),
      savePortalConfig:id=>statements.portalConfigSave(null,id),
      subscriptionsOf:uid=>statements.subscriptionsOf(null,uid),
      forget:uid=>statements.forget(null,uid),
    },
    mine:(uid,communityId)=>statements.mine(uid,communityId),
    ofCommunity:(uid,communityId)=>statements.ofCommunity(uid,communityId),
    departure:(uid,target,heir)=>statements.departure(uid,target,heir),
  };
};

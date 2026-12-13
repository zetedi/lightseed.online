// THE PAID MEMBERSHIP ON THIS SOIL (ring 2026-12-13): the origin's functions/src/paidMembership.ts
// — startPaidMembership, managePaidMembership, refreshPaidMembership, the rail's webhook and the
// ending before a being leaves — grown on the independent node. The LAW, the order of every step
// and every refusal are the shared domain bundle's (domain/paidMembership), the very source the
// origin's functions compile; the notes are the repository's (seed/api/db/paidMembership.mjs over
// seed/schema/083). This is a SERVICE: who asks, where they stood, and how the rail's word is
// proven to be its. The rail is reached OUTSIDE every transaction.
//
// THE RAIL is the installation's: the official SDK made from SEED_STRIPE_KEY (seed/api/main.mjs),
// a RESTRICTED key of the account the charter names as receiver, and SEED_STRIPE_WEBHOOK_SECRET,
// the signing secret of the endpoint that points at POST /v1/stripe/webhook. Without a key every
// hand that would reach the rail refuses by name (paid_membership_rail); the readings still answer.
import Stripe from 'stripe';
import {startPaidMembership,managePaidMembership,refreshPaidMembership,takeRailEvent,endPaidMembershipsOf,isRailKey,isRailHookSecret} from '../generated/chain.mjs';
import {refuse} from './organs.mjs';
import {paidRepository} from './db/paidMembership.mjs';

// The rail's client: the official SDK, made from a key, or nothing where no key stands. `options`
// are the SDK's own (the suites point it at a stand-in on this machine: host, port, protocol).
/** @param {unknown} key @param {object} [options] */
export const railOf=(key,options={})=>isRailKey(key)?new Stripe(key,options):null;

// The weight each refusal carries at the HTTP edge (the origin's REFUSAL_CODE, as statuses).
const STATUS={paid_membership_rail:409,paid_membership_off:409,paid_membership_door:403,paid_membership_level:400,paid_membership_standing:409,paid_membership_pending:409,paid_membership_none:404,paid_membership_leaving:409};

/** @param {{withSession: import('./db/paidMembership.mjs').WithSession, stripe?: * | null, hookSecret?: string | null, receiver?: string,
 *   hosts?: string[], origin?: string | null, allowLocal?: boolean, now?: () => number, log?: (line: string) => void}} options */
export function createPaidOrgan({withSession,stripe=null,hookSecret=null,receiver='',hosts=[],origin=null,allowLocal=false,now=Date.now,log=()=>{}}) {
  const repository=paidRepository(withSession);
  const store=repository.store;
  // Where the being stood when they asked: the request's own Origin, held by the law against the
  // hostnames this node answers at and the community's proved doors. With no origin of its own the
  // node has nowhere to return a being to, and no payment page is opened.
  const doorOf=asked=>({asked,hosts,fallback:origin??'',allowLocal});
  const pages=origin?stripe:null; // the rail as a hand that opens pages; reading and ending need no door
  const answer=out=>out.ok?{url:out.url}:refuse(out.refusal,STATUS[out.refusal]??409);
  return {
    ready:pages!==null,
    /** @param {string} uid @param {{action: string, communityId: string, level?: number}} command @param {unknown} asked */
    async command(uid,command,asked) {
      const communityId=command.communityId;
      if(command.action==='start')return answer(await startPaidMembership(pages,store,{uid,communityId,level:command.level,door:doorOf(asked),receiver,nowMs:now}));
      if(command.action==='manage')return answer(await managePaidMembership(pages,store,{uid,communityId,door:doorOf(asked)}));
      if(command.action==='refresh')return {said:await refreshPaidMembership(stripe,store,{uid,communityId,nowMs:now})};
      if(command.action==='mine')return {membership:await repository.mine(uid,communityId)};
      return repository.ofCommunity(uid,communityId);
    },
    // THE RAIL'S WORD: proven to be the rail's by its signature over the RAW body before a byte of
    // it is read; then the law asks the rail again for what the event names. A failure throws (the
    // edge answers 5xx and the rail tells it again); an unproven word answers 400 and is never read.
    /** @param {Buffer} rawBody @param {unknown} signature */
    async webhook(rawBody,signature) {
      if(!stripe || !isRailHookSecret(hookSecret))return {status:503,body:{error:'paid_membership_rail'}};
      let event;
      try {event=stripe.webhooks.constructEvent(rawBody,typeof signature==='string'?signature:'',hookSecret);}
      catch {return {status:400,body:{error:'invalid_signature'}};}
      const said=await takeRailEvent(stripe,store,event,now);
      log(`[paid] ${event.type} ${event.id}: ${said}`);
      return {status:200,body:{received:true}};
    },
    // A BEING LEAVES THE NODE: the node first asks whether this departure is one it will carry out
    // (seed.paid_departure speaks the deletion's own refusals), then ends at the rail what the
    // being pays for, and only then lets the deletion run. Refused by name when there is something
    // to end and no rail to end it at.
    /** @template T @param {string} uid @param {string} target @param {string | null} heir @param {() => Promise<T>} leave @returns {Promise<T>} */
    async leaving(uid,target,heir,leave) {
      await repository.departure(uid,target,heir);
      const left=await endPaidMembershipsOf(stripe,store,target);
      if(!left.ok)refuse(left.refusal,STATUS[left.refusal]);
      return leave();
    },
  };
}

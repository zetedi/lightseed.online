import {seedEventCommand} from '../../src/domain/seedEvent.mjs';
import {seedAlignmentCommand} from '../../src/domain/seedAlignment.mjs';
import {seedOfferingCommand} from '../../src/domain/seedOffering.mjs';
import {seedBlockCommand} from '../../src/domain/seedBlock.mjs';
import {blockRefusalStatus} from './blocks.mjs';
import {seedSigningCommand} from '../../src/domain/seedSigning.mjs';
import {seedVisionCommand} from '../../src/domain/seedVision.mjs';
import { seedMediaUploadPath, seedMediaReleaseInput, seedMediaNeedsSignIn, SEED_MEDIA_MAX_BYTES } from '../../src/domain/seedMedia.mjs';
import { seedLinkCommand } from '../../src/domain/seedLink.mjs';
import { seedTreeInviteCommand } from '../../src/domain/seedTreeInvite.mjs';
import { seedTreeCommand } from '../../src/domain/seedTree.mjs';
import { seedInviteCommand } from '../../src/domain/seedInvite.mjs';
import { seedCommunityCommand } from '../../src/domain/seedCommunity.mjs';
import { seedProfileInput } from '../../src/domain/seedProfile.mjs';
import { createServer } from 'node:http';
import { seedRequest } from '../../src/domain/seedRequest.mjs';
import { seedDocCommand } from '../../src/domain/seedDocs.mjs';
import { seedLightCommand, seedStaffCommand, seedAccountCommand, seedDomainCommand, seedMailCommand, seedInviteRequest, seedAiCommand, seedRepairCommand, seedGroundCommand, seedDissolutionCommand, seedPaidCommand } from '../../src/domain/seedOrgans.mjs';
import { resolveTxt } from 'node:dns/promises';

// The organs' own refusals (seed/schema/054), by weight.
const ORGAN_ERRORS={LS003:[404,'community_missing'],LS050:[409,'not_watering'],LS051:[409,'already_witnessed'],LS052:[409,'appreciate_already'],
  LS053:[409,'ray_moved'],LS054:[409,'spend_already'],LS055:[409,'spend_glow_short'],LS056:[404,'unmint_not_mint'],LS057:[409,'unmint_not_last'],
  LS058:[404,'person_missing'],LS059:[409,'keeper_stands'],LS060:[409,'no_domain'],LS061:[409,'door_taken'],LS062:[409,'door_is_domain'],
  LS063:[409,'door_already'],LS064:[409,'no_challenge'],LS065:[409,'challenge_expired'],LS066:[409,'domain_changed'],LS067:[429,'mail_quota'],LS068:[429,'ai_quota'],
  LS070:[409,'ground_refused'],LS071:[409,'light_vision_ungrounded'], // the ground's last guard (seed/schema/064): the soil refused what the law should already have
  LS089:[409,'dissolve_refused']}; // the dissolution's last guard (seed/schema/079); the closed chain's code is named in NAMED_REFUSALS
// ONE WORD FOR ONE REFUSAL, ON BOTH SOILS (migrations 075, 076, 077): the origin's word for each
// refusal the origin names, whether the database raised its code or the shared law (src/domain)
// judged it. A fourth entry names a param the sentence needs; its value is the error's DETAIL
// (a cap the database just read), sent as params so the shell fills the origin's own sentence.
const NAMED_REFUSALS=[['LS033',404,'block_no_bearer'],['LS072',403,'block_not_carer'],['LS073',404,'event_circle_not_event'],['LS074',403,'event_circle_not_hand'],
  ['LS075',403,'event_duplicate_not_hand'],['LS076',409,'event_circle_no_participants'],['LS077',409,'tree_last_keeper'],
  ['LS078',403,'not_hand'],['LS079',409,'tree_no_anchor'],['LS080',409,'err_keeper_already'],['LS081',409,'err_role_already'],
  ['LS082',409,'align_not_pending'],['LS083',403,'align_not_target'],['LS002',409,'node_full_seed','max'],
  ['LS084',409,'limit_lifetrees','max'],['LS085',409,'limit_guarded','max'],['LS086',409,'limit_secret_trees','max'],
  ['LS046',409,'stay_overlaps'],['LS087',409,'stay_unit_changed'],['LS088',409,'block_bearer_dissolved']];
const LAW_REJECTIONS=['EVENT_REJECTED','ALIGNMENT_REJECTED'];
const escapeHtml=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
/** @param {*} database @param {(authorization: string) => Promise<string | null>} [authenticate]
 * @param {{nodeDomain: string | null, media?: *, faceDoors?: string[], resolveTxt?: (name: string) => Promise<string[][]>, mail?: * | null, ai?: * | null, face?: * | null, paid?: * | null}} [options] */
export function createApi(database, authenticate = async () => null, options = { nodeDomain: null }) {
  const server = createServer({ maxHeaderSize: 8192 }, async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const send = (status, body) => { res.writeHead(status); res.end(JSON.stringify(body)); };
    try {
      const uid = req.headers.authorization ? await authenticate(req.headers.authorization) : null;
      const request = seedRequest(req.method, req.url, req.headers.authorization, uid !== null);
      if (request.error) {
        if (request.status === 401) res.setHeader('WWW-Authenticate', 'Bearer');
        if (request.status === 405) res.setHeader('Allow', req.url?.endsWith('/command') || req.url === '/v1/media/upload' || req.url === '/v1/media/release' || req.url === '/v1/invite-requests' ? 'POST' : req.url === '/v1/me/profile' || req.url?.startsWith('/u/') ? 'GET, POST' : 'GET');
        send(request.status, { error: request.error });
      } else if (request.kind === 'me') send(200, { uid });
      // THE DOCUMENT DOOR (ring 2026-11-02): a write as a claim, judged by the document law.
      else if (request.kind === 'docCommand') {
        if(!/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type']??'')){send(415,{error:'json_required'});return;}
        const body=await readJsonBody(req,262144);
        if(body.error){res.setHeader('Connection','close');send(body.status,{error:body.error});return;}
        const command=seedDocCommand(body.value);
        if(!command){send(400,{error:'invalid_command'});return;}
        send(200,await database.docCommand(uid,command));
      }
      // THE ORGANS (ring 2026-11-02): light, staff, the account's departure, domain proofs and doors.
      else if(['lightCommand','staffCommand','accountCommand','domainCommand','mailCommand','aiCommand','repairCommand','groundCommand','dissolutionCommand','paidCommand'].includes(request.kind)) {
        if(!/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type']??'')){send(415,{error:'json_required'});return;}
        const body=await readJsonBody(req,request.kind==='aiCommand'?4194304:request.kind==='mailCommand'?524288:4096);
        if(body.error){res.setHeader('Connection','close');send(body.status,{error:body.error});return;}
        const command=request.kind==='lightCommand'?seedLightCommand(body.value):request.kind==='staffCommand'?seedStaffCommand(body.value):request.kind==='accountCommand'?seedAccountCommand(body.value):request.kind==='repairCommand'?seedRepairCommand(body.value):request.kind==='paidCommand'?seedPaidCommand(body.value):request.kind==='groundCommand'?seedGroundCommand(body.value):request.kind==='dissolutionCommand'?seedDissolutionCommand(body.value)
          :request.kind==='mailCommand'?seedMailCommand(body.value):request.kind==='aiCommand'?seedAiCommand(body.value):seedDomainCommand(body.value);
        if(!command){send(400,{error:'invalid_command'});return;}
        send(200,request.kind==='lightCommand'?await database.lightCommand(uid,command):request.kind==='staffCommand'?await database.staffCommand(uid,command):request.kind==='repairCommand'?await database.repairCommand(uid,command):request.kind==='groundCommand'?await database.groundCommand(uid,command,options.nodeDomain):request.kind==='dissolutionCommand'?await database.dissolutionCommand(uid,command,options.nodeDomain)
          :request.kind==='accountCommand'?await database.accountCommand(uid,command,options.paid??null)
          :request.kind==='paidCommand'?await database.paidCommand(uid,command,options.paid??null,req.headers.origin)
          :request.kind==='mailCommand'?await database.mailCommand(uid,command,options.mail??null)
          :request.kind==='aiCommand'?await database.aiCommand(uid,command,options.ai??null)
          :await database.domainCommand(uid,command,{nodeDomain:options.nodeDomain,faceDoors:options.faceDoors??[],resolveTxt:options.resolveTxt??resolveTxt}));
      }
      // THE RAIL'S WORD (ring 2026-12-13): the RAW body, as the rail signed it; the organ proves the signature before it reads a byte.
      else if(request.kind==='railWebhook') {
        const body=await readBody(req,1048576,false);
        if(body.error){res.setHeader('Connection','close');send(body.status,{error:body.error});return;}
        const heard=await database.paidWebhook(options.paid??null,body.value,req.headers['stripe-signature']);
        send(heard.status,heard.body);
      }
      // THE MAIL ORGAN'S PUBLIC DOORS (ring 2026-11-03): a stranger's request for an invitation; a subscriber's one-click release by token.
      else if(request.kind==='inviteRequest') {
        if(!/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type']??'')){send(415,{error:'json_required'});return;}
        const body=await readJsonBody(req,4096);
        if(body.error){res.setHeader('Connection','close');send(body.status,{error:body.error});return;}
        const input=seedInviteRequest(body.value);
        if(!input){send(400,{error:'invalid_command'});return;}
        send(200,{status:await database.requestInvite(input)});
      }
      else if(request.kind==='unsubscribe') {
        const released=await database.unsubscribe(request.token,options.mail?.ownDomains??(options.nodeDomain?[options.nodeDomain]:[]));
        if(request.method==='POST'){res.writeHead(200);res.end();return;}
        const name=options.mail?.name??'The seed';
        res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'");
        res.writeHead(released?200:404);
        res.end(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(name)}</title></head>`
          +`<body style="font-family:sans-serif;text-align:center;padding:48px;color:#334155;"><h2 style="color:#059669;font-weight:300;letter-spacing:1px;">${escapeHtml(name)}</h2>`
          +(released?`<p>You have been unsubscribed from this letter.</p><p style="color:#9ca3af;font-size:13px;">You can resubscribe anytime from your profile.</p>`
            :`<p>This unsubscribe link is not known here.</p><p style="color:#9ca3af;font-size:13px;">It may have been used already, or belong to another node.</p>`)+`</body></html>`);
      }
      // THE FACE OF THE NODE (ring 2026-11-03): the being card, its small picture, the living sitemap and the face feed — grown
      // when the node knows its origin; the edge serves the shell itself (or og.png) whenever these answer 5xx.
      else if(['beingCard','facePicture','sitemap','faceEvents','frontDoor'].includes(request.kind)) {
        if(!options.face){send(503,{error:'face_unavailable'});return;}
        await options.face.answer(request,req,res);
      }
      else if (request.kind === 'docs') {
        const result=await database.docs(request,uid);
        send(request.id!==null && result.doc===null?404:200,result);
      }
      else if(['eventCommand','alignmentCommand','linkCommand','visionCommand','signingCommand','blockCommand','offeringCommand'].includes(request.kind)) {
        if(!/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type']??'')){send(415,{error:'json_required'});return;}
        const body=await readJsonBody(req,['eventCommand','visionCommand','blockCommand','offeringCommand'].includes(request.kind)?262144:request.kind==='alignmentCommand'?16384:2048);
        if(body.error){res.setHeader('Connection','close');send(body.status,{error:body.error});return;}
        const command=request.kind==='eventCommand'?seedEventCommand(body.value):request.kind==='alignmentCommand'?seedAlignmentCommand(body.value):request.kind==='offeringCommand'?seedOfferingCommand(body.value):request.kind==='blockCommand'?seedBlockCommand(body.value):request.kind==='signingCommand'?seedSigningCommand(body.value):request.kind==='visionCommand'?seedVisionCommand(body.value):seedLinkCommand(body.value);
        if(!command){send(400,{error:'invalid_command'});return;}
        send(200,request.kind==='eventCommand'?await database.eventCommand(uid,command,options.nodeDomain):request.kind==='alignmentCommand'?await database.alignmentCommand(uid,command,options.nodeDomain):request.kind==='offeringCommand'?(command.action==='create'?await database.createOffering(uid,command,options.nodeDomain):command.action==='accept'?await database.acceptOffering(uid,command.id):await database.offeringLifecycle(uid,command)):request.kind==='blockCommand'?await database.blockCommand(uid,command,options.nodeDomain):request.kind==='signingCommand'?await database.signingCommand(uid,command):request.kind==='visionCommand'?await database.visionCommand(uid,command,options.nodeDomain):await database.linkCommand(uid,command));
      }
      else if(request.kind==='being'){const result=await database.being(request,uid);send(result.being===null?404:200,result);}
      else if(request.kind==='alignments'){const result=await database.alignments(request,uid);send(request.id!==null && result.alignment===null?404:200,result);}
      else if(request.kind==='pulses'){const result=await database.pulses(request,uid);send(request.id!==null && result.pulse===null?404:200,result);}
      else if(request.kind==='recoveryWitnesses')send(200,await database.recoveryWitnesses(uid,request));
      else if(request.kind==='recoveryContext')send(200,await database.recoveryContext(uid));
      else if(request.kind==='recoveryProposal'){const result=await database.recoveryProposal(uid,request.id,request.event);send(result.proposal===null?404:200,result);}
      else if(request.kind==='signingHistory')send(200,await database.signingHistory(request));
      else if(request.kind==='signingIdentity')send(200,await database.signingIdentity(request.id));
      else if (request.kind === 'communities') {
        const result = await database.communities(request, uid);
        send(request.id !== null && result.community === null ? 404 : 200, result);
      }
      else if(request.kind === 'mediaRead') {
        if(!options.media){send(503,{error:'media_unavailable'});return;}
        // The plans shelf is for signed-in beings (domain/seedMedia): refused before anything is read,
        // and never kept by a shared cache.
        const shelved=seedMediaNeedsSignIn(request.path);
        if(shelved && uid===null){send(401,{error:'authentication_required'});return;}
        const manifest=await database.mediaGet(request.path);
        if(!manifest){send(404,{error:'media_missing'});return;}
        const descriptor=manifest[request.variant],bytes=await options.media.read(descriptor);
        res.setHeader('Content-Type',descriptor.type);res.setHeader('Content-Length',bytes.length);
        res.setHeader('Cache-Control',shelved?'private, no-store':'public, max-age=31536000, immutable');res.setHeader('ETag','"'+descriptor.hash+'"');
        res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");res.writeHead(200);res.end(bytes);
      }
      else if(request.kind === 'mediaUpload') {
        res.setHeader('Connection','close');
        if(!options.media){send(503,{error:'media_unavailable'});return;}
        const path=seedMediaUploadPath(req.headers['x-lightseed-media-path']);
        const type=req.headers['content-type'];
        const extension={ 'image/jpeg':/\.jpe?g$/, 'image/png':/\.png$/, 'image/webp':/\.webp$/ }[type];
        if(!path || !extension || !extension.test(path)){send(400,{error:'invalid_media'});return;}
        if(!await database.mediaAllowed(uid,path)){send(403,{error:'forbidden'});return;}
        if(await database.mediaGet(path)){send(409,{error:'media_exists'});return;}
        const body=await readBody(req,SEED_MEDIA_MAX_BYTES,false);
        if(body.error){send(body.status,{error:body.error});return;}
        let manifest=await options.media.encode(body.value,type);
        // Under the hashes' locks the files must still stand (ring 2026-11-03): a sweep that took the
        // same bytes first costs one more encode, which stores them again.
        for(let attempt=0;;attempt++) {
          try {await database.mediaPublish(uid,path,manifest,options.media.present);break;}
          catch(error) {if(error?.code!=='MEDIA_SWEPT' || attempt>=2)throw error;manifest=await options.media.encode(body.value,type);}
        }
        const url='/v1/media?path='+encodeURIComponent(path);
        send(201,{path,url,variants:{small:url+'&variant=small',large:url+'&variant=large'}});
      }
      // THE RELEASE OF A PICTURE (ring 2026-11-03): a hand asks by the picture's door; the organ answers by name.
      else if(request.kind === 'mediaRelease') {
        if(!options.media){send(503,{error:'media_unavailable'});return;}
        if(!/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type']??'')){send(415,{error:'json_required'});return;}
        const body=await readJsonBody(req,4096);
        if(body.error){res.setHeader('Connection','close');send(body.status,{error:body.error});return;}
        const input=seedMediaReleaseInput(body.value);
        if(!input){send(400,{error:'invalid_command'});return;}
        send(200,await database.mediaRelease(uid,input.url,options.media));
      }
      else if(request.kind === 'people') {
        const result=await database.people(request);send(request.id!==null && result.person===null ? 404 : 200,result);
      }
      else if (request.kind === 'treeInvites') {
        const result=await database.treeInvites(request,uid);
        send(request.id !== null && result.invite === null ? 404 : 200,result);
      }
      else if (request.kind === 'keeperInvites') send(200, await database.keeperInvites(request, uid));
      else if (request.kind === 'trees') {
        const result = await database.trees(request, uid);
        send(request.id !== null && result.tree === null ? 404 : 200, result);
      }
      else if(request.kind==='visions') {
        const result=await database.visions(request,uid);send(request.id!==null && result.vision===null?404:200,result);
      }
      else if (request.kind === 'invites') {
        const result = await database.invites(request, uid);
        send(request.id !== null && result.invite === null ? 404 : 200, result);
      }
      else if (request.kind === 'profile') send(200, await database.profile(uid));
      else if (request.kind === 'saveProfile' || ['communityCommand', 'inviteCommand', 'treeCommand', 'treeInviteCommand'].includes(request.kind)) {
        if (!/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type'] ?? '')) {
          send(415, { error: 'json_required' }); return;
        }
        const body = await readJsonBody(req, request.kind === 'treeCommand' ? 262144 : request.kind === 'treeInviteCommand' ? 8192 : 2048);
        if (body.error) { res.setHeader('Connection', 'close'); send(body.status, { error: body.error }); return; }
        const isTreeInvite = request.kind === 'treeInviteCommand';
        const isTree = request.kind === 'treeCommand';
        const isInvite = request.kind === 'inviteCommand';
        const isCommunity = request.kind === 'communityCommand' || isInvite || isTree || isTreeInvite;
        const input = isTreeInvite ? seedTreeInviteCommand(body.value) : isTree ? seedTreeCommand(body.value) : isInvite ? seedInviteCommand(body.value) : isCommunity ? seedCommunityCommand(body.value) : seedProfileInput(body.value);
        if (!input) { send(400, { error: isCommunity ? 'invalid_command' : 'invalid_profile' }); return; }
        try { send(200, isTreeInvite ? await database.treeInviteCommand(uid,input) : isTree ? await database.treeCommand(uid, input, options.nodeDomain) : isInvite ? await database.inviteCommand(uid, input) : isCommunity ? await database.communityCommand(uid, input, options.nodeDomain) : await database.profile(uid, input)); }
        catch (error) {
          if (isCommunity && ['42501', 'LS001', 'LS003', 'LS004', 'LS005', 'LS006', 'LS007', 'LS008', 'LS009', 'LS011', 'LS012', 'LS013', 'LS014', 'LS015', 'LS016', 'LS017', 'LS018', 'LS019', 'LS021', 'LS022', 'LS023', '22023'].includes(error.code)) {
            const errors = { '42501': [403, 'forbidden'], LS001: [409, 'profile_required'],
              LS003: [404, 'community_missing'], LS004: [409, 'keeper_must_resign'], LS005: [403, 'door_refused'],
              LS006: [409, 'request_missing'], LS007: [404, 'invite_missing'], LS008: [409, 'invite_revoked'], LS009: [409, 'invite_expired'], LS011: [409, 'last_keeper'], LS012: [409, 'identity_needs_review'], LS013: [409, 'membership_required'], LS014: [404, 'tree_missing'], LS015: [409, 'tree_limit'], LS016: [409, 'already_keeper'], LS017: [409, 'no_tree'], LS018: [409, 'invite_closed'], LS019: [409, 'secret_keepers_only'], LS021: [409, 'guard_no_living_tree'], LS022: [409, 'not_circle'], LS023: [409, 'already_formed'], '22023': [400, 'invalid_command'] };
            const [status, message] = errors[error.code]; send(status, { error: message });
          } else if (['23514', '23505'].includes(error.code)) send(409, { error: 'identity_needs_review' });
          else if(error.code==='LS001')send(409,{error:'profile_required'});
          else if(error.code==='22023')send(400,{error:'invalid_profile'});
          else throw error;
        }
      }
      else if (request.kind === 'secretLinks') send(200, await database.links({ ...request, direction: 'from', id: uid }, uid));
      else if (request.kind === 'secretCircleLinks') send(200, await database.links({ ...request, kind:'secretLinks' }, uid));
      else if (request.kind === 'health') send(200, { status: 'alive' });
      else if (request.kind === 'ready') {
        await database.ready();
        send(200, { status: 'ready' });
      } else send(200, await database.links(request));
    } catch (error) {
      if(error.code==='OFFERING_REJECTED' && ['not-found','failed-precondition','permission-denied'].includes(error.refusal)) {
        send(error.refusal==='not-found'?404:error.refusal==='permission-denied'?403:409,{error:'offering_unavailable'});return;
      }
      if(error.code==='LID_AMBIGUOUS'){send(409,{error:'identity_needs_review'});return;}
      if(error.code==='LS039'){send(409,{error:'event_circle_unavailable'});return;}
      if(error.code==='LS038'){send(404,{error:'event_unavailable'});return;}
      const named=NAMED_REFUSALS.find(([code,,word])=>code===error.code||(LAW_REJECTIONS.includes(error.code)&&word===error.refusal));
      if(named){
        const [,status,word,param]=named,detail=typeof error.detail==='string'&&/^[0-9]{1,9}$/.test(error.detail)?Number(error.detail):null;
        send(status,param&&detail!==null?{error:word,params:{[param]:detail}}:{error:word});return;
      }
      if(error.code==='EVENT_REJECTED'){send(409,{error:'event_unavailable'});return;}
      if(error.code==='LS036'){send(404,{error:'alignment_unavailable'});return;}
      if(error.code==='LS037'||error.code==='ALIGNMENT_REJECTED'){send(409,{error:'alignment_unavailable'});return;}
      if(error.code==='LS034'){send(404,{error:'offering_unavailable'});return;}
      if(error.code==='LS035'){send(409,{error:'offering_unavailable'});return;}
      if(error.code==='BLOCK_REJECTED' && blockRefusalStatus(error.refusal)){send(blockRefusalStatus(error.refusal),{error:error.refusal});return;}
      if(error.code==='ORGAN_REFUSED'){send(error.status,{error:error.refusal});return;}
      if(Object.hasOwn(ORGAN_ERRORS,error.code)){const [status,message]=ORGAN_ERRORS[error.code];send(status,{error:message});return;}
      if(error.code==='LS040'){send(404,{error:'doc_missing'});return;}
      if(error.code==='LS041'){send(409,{error:'doc_exists'});return;}
      if(error.code==='LS042'){send(409,{error:'doc_changed'});return;}
      if(error.code==='LS043'){send(404,{error:'err_love_target'});return;}
      if(error.code==='28000'){send(401,{error:'authentication_required'});return;}
      if(error.code==='LS032'){send(409,{error:'block_head_moved'});return;}
      if(error.code==='22023'){send(400,{error:'invalid_command'});return;}
      if(error.code==='LS030'){send(409,{error:'recovery_quorum_required'});return;}
      if(error.code==='LS029'){send(409,{error:'recovery_not_open'});return;}
      if(error.code==='LS028'){send(409,{error:'recovery_already_exists'});return;}
      if(error.code==='LS027'){send(409,{error:'rotation_already_exists'});return;}
      if(error.code==='LS026'){send(409,{error:'signing_identity_needs_review'});return;}
      if(error.code==='LS001'){send(409,{error:'profile_required'});return;}
      if(error.code==='LS025'){send(404,{error:'vision_missing'});return;}
      if(error.code==='LS024'){send(409,{error:'media_exists'});return;}
      if(error.code==='INVALID_IMAGE'){send(400,{error:'invalid_image'});return;}
      if(error.code==='MEDIA_BUSY' || error.code==='MEDIA_SWEPT'){send(503,{error:'media_busy'});return;}
      if(error.code==='LS060'){send(404,{error:'picture_missing'});return;}
      if (error.code === '42501') { send(403, { error: 'forbidden' }); return; }
      // Never serialize SQL, connection details, credentials or private record values — to the client. The
      // operator's log names the code and message alone (no parameters), so an unexpected failure is diagnosable.
      console.error('request failed:', error?.code ?? '', error instanceof Error ? error.message : String(error));
      send(503, { error: 'database_unavailable' });
    }
  });
  server.requestTimeout = 15000;
  server.headersTimeout = 10000;
  server.keepAliveTimeout = 5000;
  return server;
}

function readJsonBody(req,limit){return readBody(req,limit,true);}
function readBody(req, limit, json) {
  return new Promise(resolve => {
    let size = 0, finished = false;
    const chunks = [];
    const finish = result => { if (!finished) { finished = true; resolve(result); } };
    req.on('data', chunk => {
      if (finished) return;
      size += chunk.length;
      if (size > limit) { chunks.length = 0; finish({ error: 'body_too_large', status: 413 }); }
      else chunks.push(chunk);
    });
    req.on('end', () => {
      if (finished) return;
      try { finish({ value: json ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : Buffer.concat(chunks) }); }
      catch { finish({ error: 'invalid_json', status: 400 }); }
    });
    req.on('error', () => finish({ error: 'invalid_request', status: 400 }));
    req.on('aborted', () => finish({ error: 'invalid_request', status: 400 }));
  });
}

-- THE ORIGIN'S WORDS, ON THE NODE (ring 2026-12-08, the origin's words; root/DECISIONS.md).
-- An audit of every word this node's API can say found more refusals that the origin already
-- names and this node named differently. Here each takes the origin's word. Two rows of the
-- API's table changed without any SQL (LS017, LS043); the rest are the six functions below,
-- each its earlier self whole with only the raised refusals changed (seed/api/server.mjs
-- NAMED_REFUSALS says the word for each code):
--   LS002 node_full_seed {max}        the node holds its communities: founding (006), an event's circle (048)
--   LS021 guard_no_living_tree        a guardian's seat accepted with no living tree of one's own (015)
--   LS078 not_hand                    a tree circle formed by a hand that keeps neither circle nor tree (017)
--   LS079 tree_no_anchor              a keeping seat accepted on a tree that has no anchor (015)
--   LS080 err_keeper_already          a tree invitation to the tree's own anchor (015)
--   LS081 err_role_already            a tree invitation to one who holds that role (015)
--   LS082 align_not_pending           an alignment that is gone or already answered (044)
--   LS083 align_not_target            an alignment answered by one it was not sent to (044)
--   LS033 block_no_bearer             an alignment whose tree is gone (044; the chain's own word)
--   LS072 block_not_carer             an alignment whose party no longer carries the tree (044)
--   LS084 limit_lifetrees {max}       planting past the cap, by kind (064)
--   LS085 limit_guarded {max}
--   LS086 limit_secret_trees {max}
--
-- {max} travels as the error's DETAIL (the cap the function just read), and only that: the API
-- sends it as params.max so the shell fills the same sentence the origin speaks.
--
-- Guaranteed: who is refused, and when, is unchanged; the database still refuses before any
-- fact leaves it. One refusal is now two: an invitation to the anchor (LS080) is told apart
-- from an invitation to a holder of the role (LS081), as the origin tells them apart; the
-- anchor is asked first. Not guaranteed: the order in which two applicable refusals are
-- weighed (an alignment that is both answered and not yours: align_not_target here,
-- align_not_pending on the origin). The planting door takes three kinds only (LIFETREE,
-- GUARDED, SECRET — checked above the cap), so each cap has its word.

create or replace function seed.community_command(command jsonb, new_id text, birth_domain text) returns jsonb
language plpgsql security definer set search_path = pg_catalog as $$
declare actor text := seed.uid(); action text := command->>'action'; target text := command->>'id';
  community jsonb; person jsonb; subject text; keeps boolean; answers boolean;
  cap numeric := 144; configured text; member_now boolean; requested boolean;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if jsonb_typeof(command) <> 'object' or action is null
    or action not in ('create','edit','join','request','leave','cancel','accept','decline','remove')
    or new_id is null or new_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then raise exception 'Invalid command' using errcode='22023'; end if;
  if exists (select 1 from jsonb_object_keys(command) k where k not in
    ('action','id','name','domain','door','member')) then raise exception 'Invalid command' using errcode='22023'; end if;
  select doc into person from public.persons where id=actor;
  if person is null or person->>'uid' is distinct from actor or coalesce(person->>'lid','') !~
    '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then raise exception 'Profile required' using errcode='LS001'; end if;
  if action in ('create','edit') then
    if jsonb_typeof(command->'name') is distinct from 'string' or length(command->>'name') not between 1 and 120
      or command->>'name' ~ '[[:cntrl:]]' or btrim(command->>'name') = ''
      or jsonb_typeof(command->'domain') is distinct from 'string' or length(command->>'domain') > 253
      or command->>'domain' !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$'
      or coalesce(command->>'door','') not in ('open','invite','closed')
      then raise exception 'Invalid command' using errcode='22023'; end if;
  end if;
  if action = 'create' then
    if birth_domain is null or birth_domain = '' then raise exception 'Node domain required' using errcode='22023'; end if;
    perform pg_advisory_xact_lock(hashtextextended('community:capacity',0));
    select doc->>'maxNodeCommunities' into configured from public.config where id='limits';
    if configured ~ '^[0-9]+(\.[0-9]+)?$' and configured::numeric >= 1 then cap := floor(configured::numeric); end if;
    if (select count(*) from public.communities where doc->>'formation' is distinct from 'tree_keeping') >= cap
      then raise exception 'node_full_seed' using errcode='LS002', detail=cap::text; end if;
    target := new_id;
    community := jsonb_build_object('lid',new_id,'anchorUid',actor,'name',command->>'name',
      'domain',command->>'domain','door',command->>'door','bornOn',birth_domain,
      'formation','manual','imageUrls','[]'::jsonb,'createdAt',now(),'updatedAt',now());
    insert into public.communities(id,doc) values(target,community);
    -- Founding grants the documented invitation allowance, never staff or validation.
    update public.users set doc = doc || jsonb_build_object('invitesRemaining', greatest(144,
      case when doc->>'invitesRemaining' ~ '^[0-9]+$' then (doc->>'invitesRemaining')::numeric else 0 end)) where id=actor;
    return jsonb_build_object('community',community || jsonb_build_object('id',target));
  end if;
  if target is null or length(target) not between 1 and 128 then raise exception 'Invalid command' using errcode='22023'; end if;
  select doc into community from public.communities where id=target for update;
  if not found then raise exception 'Community missing' using errcode='LS003'; end if;
  keeps := community->>'anchorUid'=actor or exists(select 1 from public.links where from_id=actor and rel='keeper' and to_id=target);
  answers := keeps or exists(select 1 from public.links where from_id=actor and rel='steward' and to_id=target);
  if action='edit' then
    if not coalesce(keeps,false) then raise exception 'Forbidden' using errcode='42501'; end if;
    community := community || jsonb_build_object('name',command->>'name','domain',command->>'domain','door',command->>'door','updatedAt',now());
    update public.communities set doc=community where id=target;
    return jsonb_build_object('community',community || jsonb_build_object('id',target));
  end if;
  subject := case when action in ('accept','decline','remove') then command->>'member' else actor end;
  if subject is null or length(subject) not between 1 and 128 then raise exception 'Invalid command' using errcode='22023'; end if;
  if action in ('accept','decline','remove') and not coalesce(answers,false) then raise exception 'Forbidden' using errcode='42501'; end if;
  if action in ('leave','remove') and (community->>'anchorUid'=subject or exists
    (select 1 from public.links where from_id=subject and rel='keeper' and to_id=target))
    then raise exception 'Keeper must resign first' using errcode='LS004'; end if;
  member_now := community->>'anchorUid'=subject or exists(select 1 from public.links where from_id=subject and rel='member' and to_id=target);
  if action='join' and not coalesce(member_now,false) and community->>'door' is distinct from 'open'
    then raise exception 'Door refused' using errcode='LS005'; end if;
  if action='request' and not coalesce(member_now,false) and community->>'door'='closed'
    then raise exception 'Door refused' using errcode='LS005'; end if;
  if action='accept' and not coalesce(member_now,false) and not exists
    (select 1 from public.links where from_id=subject and rel='join_request' and to_id=target)
    then raise exception 'Request missing' using errcode='LS006'; end if;
  if action in ('join','accept') then
    if not coalesce(member_now,false) then
      insert into public.links(from_id,rel,to_id,lid) values(subject,'member',target,new_id) on conflict do nothing;
    end if;
    delete from public.links where from_id=subject and rel='join_request' and to_id=target;
  elsif action='request' and not coalesce(member_now,false) then
    insert into public.links(from_id,rel,to_id,lid) values(subject,'join_request',target,new_id) on conflict do nothing;
  elsif action in ('cancel','decline') then
    delete from public.links where from_id=subject and rel='join_request' and to_id=target;
  elsif action in ('leave','remove') then
    delete from public.links where from_id=subject and rel in ('member','steward','join_request') and to_id=target;
  end if;
  member_now := community->>'anchorUid'=subject or exists(select 1 from public.links where from_id=subject and rel='member' and to_id=target);
  requested := exists(select 1 from public.links where from_id=subject and rel='join_request' and to_id=target);
  return jsonb_build_object('id',target,'member',subject,'joined',coalesce(member_now,false),'requested',requested);
end;
$$;

create or replace function seed.tree_invite_command(command jsonb, token text, ids text[]) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); action text:=command->>'action'; target text:=command->>'treeId'; invite_id text:=command->>'id';
  tree jsonb; invite jsonb; role_name text:=command->>'role'; recipient text:=command->>'member'; keeps boolean; stewards boolean;
  secret boolean; circle_id text; circle jsonb; root_id text; dial numeric:=1; raw_dial text; guardians bigint; validates boolean:=false; needed numeric:=0;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if jsonb_typeof(command) is distinct from 'object' or coalesce(action,'') not in ('mint','claim','accept','decline','revoke')
    or octet_length(command::text)>8192 or exists(select 1 from jsonb_object_keys(command) k where k not in
      ('action','treeId','member','open','role','message','expiresAt','id')) then raise exception 'Invalid command' using errcode='22023'; end if;
  if action='mint' then
    if command ? 'id' or jsonb_typeof(command->'treeId') is distinct from 'string' or length(target) not between 1 and 128
      or target ~ '[[:space:][:cntrl:]]' or coalesce(role_name,'') not in ('keeper','steward','guardian','observer')
      or jsonb_typeof(command->'open') is distinct from 'boolean'
      or (command->'open'='true'::jsonb and command ? 'member')
      or (command->'open'='false'::jsonb and (jsonb_typeof(command->'member') is distinct from 'string' or length(recipient) not between 1 and 128 or recipient ~ '[[:space:][:cntrl:]]'))
      or (command ? 'message' and (jsonb_typeof(command->'message') is distinct from 'string' or length(command->>'message')>1000))
      then raise exception 'Invalid command' using errcode='22023'; end if;
    if command ? 'expiresAt' and command->'expiresAt'<>'null'::jsonb then
      begin
        if (command->>'expiresAt')::timestamptz<=now() then raise exception 'Invalid expiry' using errcode='22023'; end if;
      exception when others then raise exception 'Invalid expiry' using errcode='22023'; end;
    end if;
  else
    if jsonb_typeof(command->'id') is distinct from 'string' or length(invite_id) not between 1 and 128
      or exists(select 1 from jsonb_object_keys(command) k where k not in ('action','id')) then raise exception 'Invalid command' using errcode='22023'; end if;
    select doc->>'lifetreeId' into target from public.tree_keeping_invites where id=invite_id;
    if not found then raise exception 'Invite missing' using errcode='LS007'; end if;
  end if;
  select doc into tree from public.lifetrees where id=target for update;
  if not found then raise exception 'Tree missing' using errcode='LS014'; end if;
  secret:=tree->>'treeType'='SECRET'; keeps:=seed.is_tree_keeper(target,tree);
  stewards:=tree->>'treeType' is distinct from 'SECRET' and exists(select 1 from public.links where from_id=actor and rel='steward' and to_id=target);
  if action='mint' then
    if not keeps and not seed.is_staff() and not (stewards and role_name in ('guardian','observer')) then raise exception 'Forbidden' using errcode='42501'; end if;
    if secret and role_name<>'keeper' then raise exception 'Secret keepers only' using errcode='LS019'; end if;
    if recipient=tree->>'anchorUid' then raise exception 'err_keeper_already' using errcode='LS080'; end if;
    if exists(select 1 from public.links where from_id=recipient and rel=role_name and to_id=target)
      or (secret and exists(select 1 from public.secret_links where from_id=recipient and rel=role_name and to_id=target))
      then raise exception 'err_role_already' using errcode='LS081'; end if;
    if token is null or token !~ '^[a-f0-9]{48}$' then raise exception 'Invalid token' using errcode='22023'; end if;
    if recipient is not null then
      select id,doc into invite_id,invite from public.tree_keeping_invites where doc->>'lifetreeId'=target
        and doc->>'invitedUserId'=recipient and doc->>'role'=role_name and seed.tree_invite_pending(doc) order by id limit 1;
      if found then return jsonb_build_object('invite',invite || jsonb_build_object('id',invite_id)); end if;
    end if;
    invite:=(command-'action'-'treeId'-'member') || jsonb_build_object('lifetreeId',target,'lifetreeName',coalesce(tree->>'name',''),
      'invitedByUserId',actor,'invitedUserId',coalesce(recipient,''),'status','pending','createdAt',now(),'updatedAt',now());
    insert into public.tree_keeping_invites(id,doc) values(token,invite);
    return jsonb_build_object('invite',invite || jsonb_build_object('id',token));
  end if;
  select doc into invite from public.tree_keeping_invites where id=invite_id for update;
  if not found or invite->>'lifetreeId' is distinct from target then raise exception 'Invite missing' using errcode='LS007'; end if;
  -- Authorization precedes lifecycle errors, keeping private invitations opaque.
  if action='claim' then
    if invite->'open' is distinct from 'true'::jsonb or invite->>'invitedUserId' is distinct from '' or invite->>'invitedByUserId'=actor
      then raise exception 'Forbidden' using errcode='42501'; end if;
  elsif action='revoke' then
    if invite->>'invitedByUserId' is distinct from actor and not keeps and not seed.is_staff() then raise exception 'Forbidden' using errcode='42501'; end if;
  elsif invite->>'invitedUserId' is distinct from actor then raise exception 'Forbidden' using errcode='42501'; end if;
  if invite->>'status' is distinct from 'pending' then raise exception 'Invite closed' using errcode='LS018'; end if;
  if action in ('claim','accept') and not seed.tree_invite_pending(invite) then raise exception 'Invite expired' using errcode='LS009'; end if;
  if action='claim' then invite:=invite || jsonb_build_object('open',false,'invitedUserId',actor,'claimedAt',now(),'updatedAt',now());
  elsif action='revoke' then invite:=invite || jsonb_build_object('status','revoked','revokedAt',now(),'updatedAt',now());
  elsif action='decline' then invite:=invite || jsonb_build_object('status','declined','declinedAt',now(),'updatedAt',now());
  else
    role_name:=invite->>'role';
    if coalesce(role_name,'') not in ('keeper','steward','guardian','observer') then raise exception 'Invalid role' using errcode='22023'; end if;
    if secret and role_name<>'keeper' then raise exception 'Secret keepers only' using errcode='LS019'; end if;
    if cardinality(ids) is distinct from 5 or (select count(distinct id) from unnest(ids) id)<>5
      or exists(select 1 from unnest(ids) id where id is null or id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$') then raise exception 'Invalid identities' using errcode='22023'; end if;
    if role_name='guardian' then
      select id into root_id from public.lifetrees where doc->>'anchorUid'=actor and coalesce(doc->>'treeType','') in ('','LIFETREE')
        and doc->'isNature' is distinct from 'true'::jsonb and (not(doc ? 'diedAt') or doc->'diedAt'='null'::jsonb) order by id limit 1 for share;
      if root_id is null then raise exception 'guard_no_living_tree' using errcode='LS021'; end if;
      if coalesce(tree->>'treeType','') in ('','LIFETREE') and tree->'isNature' is distinct from 'true'::jsonb
        and (not(tree ? 'diedAt') or tree->'diedAt'='null'::jsonb) then
        select doc->>'guardiansToValidate' into raw_dial from public.config where id='limits';
        if raw_dial ~ '^[0-9]+(\.[0-9]+)?$' then if raw_dial::numeric>=1 then dial:=floor(raw_dial::numeric); end if; end if;
        select count(*)+1 into guardians from public.links where rel='guardian' and to_id=target and from_id<>actor;
        needed:=greatest(0,dial-guardians);validates:=guardians>=dial and not (tree->'validated'='true'::jsonb and coalesce(tree->>'validatorId','')<>'');
        validates:=coalesce(validates,guardians>=dial);
      end if;
    end if;
    if role_name<>'guardian' and coalesce(tree->>'anchorUid','')='' then raise exception 'tree_no_anchor' using errcode='LS079'; end if;
    circle_id:=nullif(tree->>'communityId','');
    if role_name<>'guardian' and not coalesce(secret,false) then
      if circle_id is null then
        circle_id:=ids[1];
        circle:=jsonb_build_object('lid',circle_id,'name',coalesce(tree->>'name','Lifetree') || ' Circle','rootLifetreeId',target,
          'anchorUid',tree->>'anchorUid','formation','tree_keeping','visibility','invited','domain','','papers','[]'::jsonb,'imageUrls','[]'::jsonb,'createdAt',now(),'updatedAt',now());
        insert into public.communities(id,doc) values(circle_id,circle);
        insert into public.links(from_id,rel,to_id,lid) values(tree->>'anchorUid','member',circle_id,ids[2]) on conflict do nothing;
        tree:=tree || jsonb_build_object('communityId',circle_id);
      else
        select doc into circle from public.communities where id=circle_id for update;
        if not found or circle->>'rootLifetreeId' is distinct from target then raise exception 'Circle identity needs review' using errcode='LS012'; end if;
      end if;
      insert into public.links(from_id,rel,to_id,lid) values(actor,'member',circle_id,ids[3]) on conflict do nothing;
    end if;
    if secret then insert into public.secret_links(from_id,rel,to_id,lid) values(actor,role_name,target,ids[4]) on conflict do nothing;
    else insert into public.links(from_id,rel,to_id,lid) values(actor,role_name,target,ids[4]) on conflict do nothing; end if;
    if coalesce(invite->>'invitedByUserId','')<>'' and invite->>'invitedByUserId'<>actor then
      insert into public.links(from_id,rel,to_id,lid,doc) values(actor,'welcomed_by',invite->>'invitedByUserId',ids[5],jsonb_build_object('inviteId',invite_id)) on conflict do nothing;
    end if;
    if validates then tree:=tree || jsonb_build_object('validated',true,'validatorId',actor,'validatedAt',now(),'validatedBy','guardian'); end if;
    update public.lifetrees set doc=tree || jsonb_build_object('updatedAt',now()) where id=target;
    invite:=invite || jsonb_build_object('status','accepted','acceptedAt',now(),'updatedAt',now());
  end if;
  update public.tree_keeping_invites set doc=invite where id=invite_id;
  return jsonb_build_object('invite',invite || jsonb_build_object('id',invite_id),'validated',validates,'guardiansNeeded',needed);
end;
$$;

create or replace function seed.form_circle(command jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); target text:=command->>'id'; root_id text; tree jsonb; community jsonb;
  chosen_name text:=command->>'name'; birthplace text;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if jsonb_typeof(command) is distinct from 'object' or command->>'action' is distinct from 'form_circle'
    or jsonb_typeof(command->'id') is distinct from 'string' or length(target) not between 1 and 128 or target ~ '[[:space:][:cntrl:]]'
    or exists(select 1 from jsonb_object_keys(command) k where k not in ('action','id','name'))
    or (command ? 'name' and (jsonb_typeof(command->'name') is distinct from 'string' or length(chosen_name)>120 or chosen_name ~ '[[:cntrl:]]'))
    then raise exception 'Invalid command' using errcode='22023'; end if;
  select doc->>'rootLifetreeId' into root_id from public.communities where id=target;
  if not found then raise exception 'Community missing' using errcode='LS003'; end if;
  -- Same tree-before-circle order as invitation admission; recheck the binding after locking.
  select doc into tree from public.lifetrees where id=root_id for share;
  select doc into community from public.communities where id=target for update;
  if not found then raise exception 'Community missing' using errcode='LS003'; end if;
  if community->>'formation' is distinct from 'tree_keeping' then raise exception 'Not a tree circle' using errcode='LS022'; end if;
  if community ? 'formedAt' and community->'formedAt'<>'null'::jsonb then raise exception 'Already formed' using errcode='LS023'; end if;
  if tree is null or tree->>'treeType'='SECRET' or community->>'rootLifetreeId' is distinct from root_id then
    raise exception 'Circle identity needs review' using errcode='LS012'; end if;
  if not coalesce(seed.can_form_circle(target,community),false) then raise exception 'not_hand' using errcode='LS078'; end if;
  birthplace:=regexp_replace(lower(btrim(coalesce(tree->>'domain',''))),'^https?://','');
  birthplace:=regexp_replace(birthplace,'[/?#].*$','');
  birthplace:=regexp_replace(regexp_replace(birthplace,'^www\.',''),':[0-9]+$','');
  chosen_name:=coalesce(nullif(btrim(chosen_name),''),community->>'name');
  community:=community || jsonb_build_object('name',chosen_name,'visibility','public','formedAt',now(),'formedBy',actor,'updatedAt',now());
  if birthplace<>'' then community:=community || jsonb_build_object('bornOn',birthplace); end if;
  update public.communities set doc=community where id=target;
  return jsonb_build_object('communityId',target,'name',chosen_name,'bornOn',nullif(birthplace,''));
end;
$$;

create or replace function seed.alignment_context(alignment_id text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); proposal jsonb; source jsonb; target jsonb;
  source_id text; target_id text; author text; source_carer boolean; target_carer boolean;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select doc into proposal from public.alignments where id=alignment_id for update;
  if proposal is null then raise exception 'align_not_pending' using errcode='LS082'; end if;
  if jsonb_typeof(proposal->'targetUid') is distinct from 'string' or proposal->>'targetUid'<>actor then
    raise exception 'align_not_target' using errcode='LS083'; end if;
  if proposal->>'status' is distinct from 'PENDING' then raise exception 'align_not_pending' using errcode='LS082'; end if;
  if jsonb_typeof(proposal->'initiatorUid') is distinct from 'string' or coalesce(proposal->>'initiatorUid','')=''
    or jsonb_typeof(proposal->'initiatorTreeId') is distinct from 'string' or coalesce(proposal->>'initiatorTreeId','')=''
    or jsonb_typeof(proposal->'targetTreeId') is distinct from 'string' or coalesce(proposal->>'targetTreeId','')='' then
    raise exception 'Invalid alignment' using errcode='22023'; end if;
  source_id:=proposal->>'initiatorTreeId';target_id:=proposal->>'targetTreeId';author:=proposal->>'initiatorUid';
  if source_id=target_id then raise exception 'Alignment needs two trees' using errcode='LS037'; end if;
  perform 1 from public.lifetrees where id in (source_id,target_id) order by id collate "C" for update;
  select doc into source from public.lifetrees where id=source_id;
  select doc into target from public.lifetrees where id=target_id;
  perform 1 from public.links where from_id in (actor,author) and to_id in (source_id,target_id)
    and rel in ('keeper','steward') order by id collate "C" for share;
  perform 1 from public.secret_links where from_id in (actor,author) and to_id in (source_id,target_id)
    and rel='keeper' order by id collate "C" for share;
  source_carer:=coalesce(jsonb_typeof(source->'anchorUid')='string' and source->>'anchorUid'=author,false)
    or exists(select 1 from public.links where from_id=author and to_id=source_id and rel in ('keeper','steward'))
    or (coalesce(source->>'treeType'='SECRET',false) and exists(select 1 from public.secret_links where from_id=author and to_id=source_id and rel='keeper'));
  target_carer:=coalesce(jsonb_typeof(target->'anchorUid')='string' and target->>'anchorUid'=actor,false)
    or exists(select 1 from public.links where from_id=actor and to_id=target_id and rel in ('keeper','steward'))
    or (coalesce(target->>'treeType'='SECRET',false) and exists(select 1 from public.secret_links where from_id=actor and to_id=target_id and rel='keeper'));
  if source is null or target is null then raise exception 'block_no_bearer' using errcode='LS033'; end if;
  if not source_carer or not target_carer then raise exception 'block_not_carer' using errcode='LS072'; end if;
  return jsonb_build_object('proposal',proposal,'source',source,'target',target,'sourceCarer',source_carer,'targetCarer',target_carer);
end;
$$;

create or replace function seed.apply_event_circle(event_id text,prepared jsonb,edges jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare context jsonb; circle_id text; root_id text; community jsonb; forming boolean; members text[]; tree_ids text[];
  edge jsonb; inserted integer; gathered integer:=0; cap numeric:=144; configured text;
begin
  context:=seed.event_circle_context(event_id);root_id:=context->>'rootId';
  forming:=nullif(context->'root'->>'circleCommunityId','') is null;
  members:=array(select distinct uid from (
    select seed.uid() as uid union all select value->>'anchorUid' from jsonb_array_elements(context->'trees') where jsonb_typeof(value->'anchorUid')='string' and value->>'anchorUid'<>''
  ) names);
  tree_ids:=array(select value->>'id' from jsonb_array_elements(context->'trees'));
  circle_id:=prepared->>'communityId';
  if forming then
    community:=prepared->'community';
    if prepared->>'action' is distinct from 'form' or coalesce(circle_id,'') !~ '^[A-Za-z0-9_-]{1,128}$'
      or jsonb_typeof(community) is distinct from 'object' or community->>'id' is distinct from circle_id
      or coalesce(community->>'lid','') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      or community->>'rootEventId' is distinct from root_id or community->>'anchorUid' is distinct from seed.uid()
      or community->>'formation' is distinct from 'event' or community->>'door' is distinct from 'invite'
      or community->>'visibility' is distinct from 'invited' or community->>'domain' is distinct from ''
      or jsonb_typeof(community->'name') is distinct from 'string' or btrim(community->>'name')=''
      or community ?| array['members','participants','latestHash','blockHeight'] then raise exception 'Invalid event circle' using errcode='22023'; end if;
    select doc->>'maxNodeCommunities' into configured from public.config where id='limits' for share;
    if configured ~ '^[0-9]+(\.[0-9]+)?$' and configured::numeric>=1 then cap:=floor(configured::numeric); end if;
    if (select count(*) from public.communities where doc->>'formation' is distinct from 'tree_keeping')>=cap then
      raise exception 'node_full_seed' using errcode='LS002', detail=cap::text; end if;
  else
    if prepared->>'action' is distinct from 'gather' or circle_id is distinct from context->'root'->>'circleCommunityId' then
      raise exception 'Circle binding changed' using errcode='LS039'; end if;
    community:=context->'community';
  end if;
  if jsonb_typeof(edges) is distinct from 'array' then raise exception 'Invalid circle links' using errcode='22023'; end if;
  if jsonb_array_length(edges)<>cardinality(members)+cardinality(tree_ids)
    or (select count(distinct (value->>'from',value->>'rel',value->>'to')) from jsonb_array_elements(edges))<>jsonb_array_length(edges) then
    raise exception 'Incomplete circle links' using errcode='22023'; end if;
  for edge in select value from jsonb_array_elements(edges) loop
    if edge->>'to' is distinct from circle_id or jsonb_typeof(edge->'from') is distinct from 'string'
      or coalesce(edge->>'lid','') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      or not coalesce((edge->>'rel'='member' and edge->>'from'=any(members)) or (edge->>'rel'='participant' and edge->>'from'=any(tree_ids)),false) then
      raise exception 'Invalid circle link' using errcode='22023'; end if;
  end loop;
  if forming then insert into public.communities(id,doc) values(circle_id,community); end if;
  for edge in select value from jsonb_array_elements(edges) loop
    insert into public.links(from_id,rel,to_id,lid,doc) values(edge->>'from',edge->>'rel',circle_id,edge->>'lid','{"type":"link"}') on conflict do nothing;
    get diagnostics inserted=row_count;
    if edge->>'rel'='member' then gathered:=gathered+inserted; end if;
  end loop;
  update public.pulses set doc=doc || jsonb_build_object('circleCommunityId',circle_id,'updatedAt',clock_timestamp()) where id in (root_id,event_id)
    and nullif(doc->>'circleCommunityId','') is null;
  return jsonb_build_object('communityId',circle_id,'name',community->>'name','members',gathered,'gathered',not forming);
end;
$$;

create or replace function seed.tree_command(command jsonb, tree_lid text, vision_lid text, link_lid text, node_domain text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); action text:=command->>'action'; kind text:=command->>'treeType';
  target text:=command->>'id'; tree jsonb; person jsonb; cap numeric; configured text; countable bigint;
  moment bigint:=floor(extract(epoch from clock_timestamp())*1000); preimage text; genesis text; vision_genesis text; view_level text:=command->>'visibility';
  privacy boolean; can_edit boolean;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if jsonb_typeof(command) is distinct from 'object' or coalesce(action,'') not in ('plant','edit')
    or octet_length(command::text)>262144
    or exists(select 1 from jsonb_object_keys(command) k where k not in ('action','id','name','body','treeType','visibility','latitude','longitude','locationName'))
    or jsonb_typeof(command->'name') is distinct from 'string' or length(command->>'name') not between 1 and 120
    or command->>'name' ~ '[[:cntrl:]]' or btrim(command->>'name')=''
    or jsonb_typeof(command->'body') is distinct from 'string' or length(command->>'body')>64000
    then raise exception 'Invalid tree' using errcode='22023'; end if;
  if (command ? 'latitude')<>(command ? 'longitude') then raise exception 'Invalid place' using errcode='22023'; end if;
  if command ? 'latitude' and not (action='edit' and command->'latitude'='null'::jsonb and command->'longitude'='null'::jsonb) then
    if jsonb_typeof(command->'latitude') is distinct from 'number' or jsonb_typeof(command->'longitude') is distinct from 'number'
      then raise exception 'Invalid place' using errcode='22023'; end if;
    if (command->>'latitude')::numeric not between -90 and 90 or (command->>'longitude')::numeric not between -180 and 180
      then raise exception 'Invalid place' using errcode='22023'; end if;
  end if;
  if command ? 'locationName' and (jsonb_typeof(command->'locationName') is distinct from 'string'
    or length(command->>'locationName')>240 or command->>'locationName' ~ '[[:cntrl:]]') then raise exception 'Invalid place' using errcode='22023'; end if;
  if action='edit' then
    if command ? 'treeType' or command ? 'visibility' or target is null then raise exception 'Invalid tree' using errcode='22023'; end if;
    select doc into tree from public.lifetrees where id=target for update;
    -- Hidden and missing targets return the same refusal.
    if not found or not coalesce(seed.can_read_tree(target,tree),false) then raise exception 'Tree missing' using errcode='LS014'; end if;
    can_edit:=seed.can_edit_tree(target,tree);
    if not coalesce(can_edit,false) then raise exception 'Forbidden' using errcode='42501'; end if;
    tree:=tree || (command-'action'-'id') || jsonb_build_object('updatedAt',now());
    if command->'latitude'='null'::jsonb and command->'longitude'='null'::jsonb then
      tree:=tree-'latitude'-'longitude'-'locationName';
    end if;
    update public.lifetrees set doc=tree where id=target;
    return jsonb_build_object('tree',tree || jsonb_build_object('id',target));
  end if;
  if command ? 'id' or coalesce(kind,'') not in ('LIFETREE','GUARDED','SECRET')
    or coalesce(view_level,'') not in ('public','node','private') or (kind='SECRET' and view_level<>'private')
    or tree_lid=vision_lid or tree_lid=link_lid or vision_lid=link_lid
    or node_domain is null or node_domain='' or tree_lid is null or vision_lid is null or link_lid is null
    or exists(select 1 from unnest(array[tree_lid,vision_lid,link_lid]) v where v !~
      '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
    then raise exception 'Invalid tree' using errcode='22023'; end if;
  select doc into person from public.persons where id=actor;
  if person is null or person->>'uid' is distinct from actor or coalesce(person->>'lid','') !~
    '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then raise exception 'Profile required' using errcode='LS001'; end if;
  perform pg_advisory_xact_lock(hashtextextended('tree:plant:' || actor,0));
  cap:=case kind when 'SECRET' then 12 when 'GUARDED' then 132 else 193 end;
  if kind<>'SECRET' then
    select doc->>(case kind when 'GUARDED' then 'maxGuardedTrees' else 'maxLifetrees' end) into configured from public.config where id='limits';
    if configured ~ '^[0-9]+(\.[0-9]+)?$' then if configured::numeric>=1 then cap:=floor(configured::numeric); end if; end if;
  end if;
  select count(*) into countable from public.lifetrees where doc->>'anchorUid'=actor and
    (case when doc->>'treeType' in ('SECRET','BED') then doc->>'treeType'
      when doc->>'treeType'='GUARDED' or (nullif(doc->>'treeType','') is null and doc->>'isNature'='true') then 'GUARDED'
      else 'LIFETREE' end)=kind;
  if not seed.is_staff() and countable>=cap then
    if kind='SECRET' then raise exception 'limit_secret_trees' using errcode='LS086', detail=cap::text;
    elsif kind='GUARDED' then raise exception 'limit_guarded' using errcode='LS085', detail=cap::text;
    else raise exception 'limit_lifetrees' using errcode='LS084', detail=cap::text; end if;
  end if;
  select doc->'onlyValidatedCanReach'='true'::jsonb into privacy from public.users where id=actor;
  -- The established v0 genesis preimage is preserved verbatim, including key order,
  -- so it can be rechecked after JSONB serialization or export/import.
  preimage:='{"msg":"Birth","lid":"' || tree_lid || '"}0' || moment::text;
  genesis:=encode(public.digest(convert_to(preimage,'UTF8'),'sha256'),'hex');
  tree:=(command-'action') || jsonb_build_object('lid',tree_lid,'anchorUid',actor,'domain',node_domain,
    'createdAt',to_timestamp(moment/1000.0),'updatedAt',now(),'genesisHash',genesis,'latestHash',genesis,'blockHeight',0,
    'genesisPreimage',preimage,'genesisAtMs',moment,'validated',false,'validatorId',null,'status','HEALTHY',
    'isNature',kind='GUARDED','onlyValidatedCanReach',coalesce(privacy,false));
  insert into public.lifetrees(id,doc) values(tree_lid,tree);
  if kind='GUARDED' then
    insert into public.links(from_id,rel,to_id,lid) values(actor,'guardian',tree_lid,link_lid);
  end if;
  return jsonb_build_object('tree',tree || jsonb_build_object('id',tree_lid));
end;
$$;

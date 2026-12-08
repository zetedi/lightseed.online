-- ONE WORD FOR ONE REFUSAL, ON BOTH SOILS (ring 2026-12-08, the words; root/DECISIONS.md).
-- The living walk found four doors where this node refused in words the origin does not use:
-- the database raised the general denial (42501, said as `forbidden`) or a word of its own
-- before the shared law in src/domain could name the refusal. Here each of those refusals
-- takes its own code, and the API says the origin's key for it (seed/api/server.mjs):
--   LS072 block_not_carer               a hand that does not carry the chain (038)
--   LS073 event_circle_not_event        no such event, on its circle and its copy (046, 048)
--   LS074 event_circle_not_hand         not the event's host, keeper or staff (048)
--   LS075 event_duplicate_not_hand      the same, at the copy (046)
--   LS076 event_circle_no_participants  no rooted tree stood at the gathering (048)
--   LS077 tree_last_keeper              a tree's only keeper steps down (014)
--
-- Guaranteed: the four functions below are their earlier selves whole, with only the raised
-- code and message of those refusals changed; who is refused, and when, is unchanged, and the
-- database still refuses before any fact leaves it. Not guaranteed: the ORDER in which two
-- refusals that both apply are weighed (a stranger sending an unlawful block type hears
-- block_not_carer here and block_type_unlawful on the origin); and the refusals the origin has
-- no word for keep this node's own (a broken lineage or circle binding: LS038, LS039).

create or replace function seed.block_context(bearer_kind text,bearer_id text,is_watering boolean) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); bearer jsonb; person jsonb; profile jsonb; carer boolean:=false; staff boolean:=false;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if bearer_kind is null or bearer_kind not in ('tree','vision') or bearer_id is null or length(bearer_id) not between 1 and 512
    or bearer_id ~ '[[:cntrl:]]' or is_watering is null then raise exception 'Invalid bearer' using errcode='22023'; end if;
  select doc into profile from public.users where id=actor for share;
  select doc into person from public.persons where id=actor for update;
  if bearer_kind='tree' then select doc into bearer from public.lifetrees where id=bearer_id for update;
  else select doc into bearer from public.visions where id=bearer_id for update; end if;
  if bearer is null then raise exception 'Bearer missing' using errcode='LS033'; end if;
  perform 1 from public.admins where id=actor for share;
  perform 1 from public.config where id in ('superadmin','staffHands') order by id for share;
  if bearer_kind='vision' then carer:=coalesce(jsonb_typeof(bearer->'authorId')='string' and bearer->>'authorId'=actor,false);
  else
    perform 1 from public.links where from_id=actor and to_id=bearer_id and rel in ('keeper','steward') order by rel for share;
    perform 1 from public.secret_links where from_id=actor and to_id=bearer_id and rel='keeper' for share;
    carer:=coalesce(jsonb_typeof(bearer->'anchorUid')='string' and bearer->>'anchorUid'=actor,false)
      or exists(select 1 from public.links where from_id=actor and to_id=bearer_id and rel in ('keeper','steward'))
      or (coalesce(bearer->>'treeType'='SECRET',false) and exists(select 1 from public.secret_links where from_id=actor and to_id=bearer_id and rel='keeper'));
  end if;
  staff:=seed.is_staff() and (carer or not exists(select 1 from public.config where id='staffHands'
    and doc->(case when is_watering then 'tree_water' else 'tree_edit' end)='false'::jsonb));
  if not coalesce(carer,false) and not staff then raise exception 'block_not_carer' using errcode='LS072'; end if;
  return jsonb_build_object('bearer',bearer,'person',person,'profile',profile,'carer',coalesce(carer,false),'isStaff',staff);
end;
$$;

create or replace function seed.event_copy_context(event_id text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); parent jsonb; profile jsonb; community jsonb; community_id text; allowed boolean;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select doc into profile from public.users where id=actor for share;
  perform 1 from public.admins where id=actor for share;
  perform 1 from public.config where id='superadmin' for share;
  select doc into parent from public.pulses where id=event_id for share;
  if parent is null or parent->>'type' is distinct from 'event' then raise exception 'event_circle_not_event' using errcode='LS073'; end if;
  community_id:=case when jsonb_typeof(parent->'communityId')='string' then parent->>'communityId' else null end;
  select doc into community from public.communities where id=community_id for share;
  perform 1 from public.links where from_id=actor and to_id=community_id and rel='keeper' for share;
  allowed:=seed.is_staff() or (jsonb_typeof(parent->'authorId')='string' and parent->>'authorId'=actor)
    or (community is not null and ((jsonb_typeof(community->'anchorUid')='string' and community->>'anchorUid'=actor)
      or exists(select 1 from public.links where from_id=actor and to_id=community_id and rel='keeper')));
  if not coalesce(allowed,false) then raise exception 'event_duplicate_not_hand' using errcode='LS075'; end if;
  return jsonb_build_object('parent',parent,'profile',coalesce(profile,'{}'::jsonb),'isHand',true);
end;
$$;

create or replace function seed.event_circle_context(event_id text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); event jsonb; root jsonb; host jsonb; community jsonb;
  root_id text; circle_id text; occurrences text[]; candidates text[]; trees jsonb; allowed boolean;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if event_id is null or length(event_id) not between 1 and 512 then raise exception 'Invalid event' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('community:capacity',0));
  perform 1 from public.admins where id=actor for share;
  perform 1 from public.config where id='superadmin' for share;
  select doc into event from public.pulses where id=event_id;
  if event is null or event->>'type' is distinct from 'event' then raise exception 'event_circle_not_event' using errcode='LS073'; end if;
  root_id:=case when jsonb_typeof(event->'lineageRootId')='string' and event->>'lineageRootId'<>'' then event->>'lineageRootId' else event_id end;
  perform 1 from public.pulses where id in (event_id,root_id)
    or (doc->>'type'='event' and doc->>'lineageRootId'=root_id) order by id collate "C" for update;
  select doc into event from public.pulses where id=event_id;
  select doc into root from public.pulses where id=root_id;
  if event is null or event->>'type' is distinct from 'event' or root is null or root->>'type' is distinct from 'event'
    or (case when jsonb_typeof(event->'lineageRootId')='string' and event->>'lineageRootId'<>'' then event->>'lineageRootId' else event_id end)<>root_id then
    raise exception 'Event lineage unavailable' using errcode='LS038'; end if;
  select doc into host from public.communities where id=event->>'communityId' for share;
  perform 1 from public.links where from_id=actor and to_id=event->>'communityId' and rel='keeper' for share;
  allowed:=seed.is_staff() or (jsonb_typeof(event->'authorId')='string' and event->>'authorId'=actor)
    or (jsonb_typeof(event->'communityId')='string' and host is not null and ((jsonb_typeof(host->'anchorUid')='string' and host->>'anchorUid'=actor)
      or exists(select 1 from public.links where from_id=actor and to_id=event->>'communityId' and rel='keeper')));
  if not coalesce(allowed,false) then raise exception 'event_circle_not_hand' using errcode='LS074'; end if;
  occurrences:=array(select id from public.pulses where id=root_id or (doc->>'type'='event' and doc->>'lineageRootId'=root_id));
  candidates:=array(select distinct from_id from public.links where rel='participant' and to_id=any(occurrences));
  perform 1 from public.lifetrees where id=any(candidates) order by id collate "C" for share;
  perform 1 from public.links where from_id=any(candidates) and rel='participant' and to_id=any(occurrences) order by id collate "C" for share;
  select coalesce(jsonb_agg(t.doc || jsonb_build_object('id',t.id) order by t.id collate "C"),'[]'::jsonb) into trees
    from public.lifetrees t where t.id=any(candidates) and coalesce(t.doc->>'treeType','') not in ('BED','SECRET')
      and exists(select 1 from public.links where from_id=t.id and rel='participant' and to_id=any(occurrences));
  if jsonb_array_length(trees)=0 then raise exception 'event_circle_no_participants' using errcode='LS076'; end if;
  if root ? 'circleCommunityId' and root->'circleCommunityId'<>'null'::jsonb and jsonb_typeof(root->'circleCommunityId') is distinct from 'string' then
    raise exception 'Invalid circle binding' using errcode='LS039'; end if;
  circle_id:=nullif(root->>'circleCommunityId','');
  if nullif(event->>'circleCommunityId','') is not null and event->>'circleCommunityId' is distinct from circle_id then
    raise exception 'Invalid occurrence binding' using errcode='LS039'; end if;
  if circle_id is not null then
    select doc into community from public.communities where id=circle_id for update;
    if community is null or community->>'formation' is distinct from 'event' or community->>'rootEventId' is distinct from root_id then
      raise exception 'Event circle needs review' using errcode='LS039'; end if;
  end if;
  return jsonb_build_object('event',event,'root',root,'rootId',root_id,'isHand',true,'trees',trees,'community',community);
end;
$$;

create or replace function seed.tree_resign(command jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); target text:=command->>'id'; tree jsonb; successor text; private_circle boolean;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if jsonb_typeof(command) is distinct from 'object' or command->>'action' is distinct from 'resign_keeper'
    or jsonb_typeof(command->'id') is distinct from 'string' or length(target) not between 1 and 512 or target ~ '[[:space:][:cntrl:]]'
    or exists(select 1 from jsonb_object_keys(command) k where k not in ('action','id')) then
    raise exception 'Invalid command' using errcode='22023'; end if;
  select doc into tree from public.lifetrees where id=target for update;
  if not found or not coalesce(seed.can_read_tree(target,tree),false) then raise exception 'Tree missing' using errcode='LS014'; end if;
  if coalesce(tree->>'anchorUid','')='' then raise exception 'Tree identity needs review' using errcode='LS012'; end if;
  if not seed.is_tree_keeper(target,tree) then raise exception 'Forbidden' using errcode='42501'; end if;
  private_circle:=tree->>'treeType'='SECRET';
  if tree->>'anchorUid'=actor then
    select from_id into successor from (
      select from_id,created_at from public.links where rel='keeper' and to_id=target and from_id<>actor
      union all
      select from_id,created_at from public.secret_links where private_circle and rel='keeper' and to_id=target and from_id<>actor
    ) seats group by from_id order by min(created_at),from_id collate "C" limit 1;
    if successor is null then raise exception 'tree_last_keeper' using errcode='LS077'; end if;
    if length(successor) not between 1 and 128 or successor ~ '[[:space:][:cntrl:]]' then
      raise exception 'Tree identity needs review' using errcode='LS012'; end if;
    tree:=tree || jsonb_build_object('anchorUid',successor,'updatedAt',now());
    update public.lifetrees set doc=tree where id=target;
  end if;
  -- A secret tree can contain legacy public seats as well as private ones. Remove
  -- every departing/promoted duplicate, but never turn those seats into public data.
  delete from public.links where rel='keeper' and to_id=target and (from_id=actor or from_id=successor);
  if private_circle then
    delete from public.secret_links where rel='keeper' and to_id=target and (from_id=actor or from_id=successor);
  end if;
  return jsonb_build_object('id',target,'resigned',actor,'successor',successor);
end;
$$;

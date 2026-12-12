-- A TREE DISSOLVES (2026-12-11; src/domain/dissolution.ts). A tree ends by the yes of every one of
-- its keepers, into another tree whose keeper says yes or into the wind; seventy-two hours after
-- the last yes a keeper of the dissolving tree seals it. The origin keeps these hands in
-- functions/src/dissolution.ts; here they follow the one pattern of 044: FACTS under locks
-- (seed.dissolution_context), the PURE LAW asked by the API from the shared domain bundle
-- (seed/api/dissolution.mjs), and what the law allowed APPLIED (seed.apply_dissolution_*,
-- seed.apply_tree_delete), every apply proving once more what the soil must never lose whatever
-- the API believed: the hand keeps the tree it speaks for, the tree lives and is of a kind that
-- dissolves, the receiving tree lives and neither is private, every present keeper said yes, the
-- receiver's yes is a present keeper's, the window has passed (each yes stamped by the API within five minutes of the soil's clock, the
-- seventy-two hours then measured by the soil's own now), both heads
-- are unmoved and both records are in shape.
--
-- The intent lives on the dissolving tree (`dissolving`), the knock is the link
-- `dissolve_request`, the sealed relation is the link `dissolved_into`. No row policy lets the
-- runtime role write either rel, seed.link_command names neither, and the document door refuses
-- `dissolving`, `dissolvedAt` and `dissolvedAs` from every hand (seed.rule_lifetrees below).
--
-- AND THE CHAIN IS CLOSED AT THE SOIL: the trigger below refuses any later change to a dissolved
-- tree's head, height, genesis, true name or end, whichever function tries.
--
-- New refusal codes: LS088 block_bearer_dissolved (the closed chain), LS089 dissolve_refused (the
-- soil refused what the law should already have).

create function seed.tree_dissolved(tree jsonb) returns boolean language sql immutable set search_path=pg_catalog as $$
  select tree is not null and tree ? 'dissolvedAt' and tree->'dissolvedAt'<>'null'::jsonb;
$$;
revoke all on function seed.tree_dissolved(jsonb) from public;

-- One reading of a stored chain height (domain/dissolution chainHeightOf): absent or null is 0,
-- a whole number or a text of digits is itself, anything else is -1 (never the height of a bare
-- tree, never one less than a lawful next height).
create function seed.chain_height(stored jsonb) returns numeric language sql immutable set search_path=pg_catalog as $$
  select case
    when stored is null or stored='null'::jsonb then 0
    when jsonb_typeof(stored)='number' and (stored#>>'{}')::numeric>=0 and (stored#>>'{}')::numeric=trunc((stored#>>'{}')::numeric)
      and (stored#>>'{}')::numeric<=9007199254740991 then (stored#>>'{}')::numeric
    when jsonb_typeof(stored)='string' and (stored#>>'{}') ~ '^[0-9]{1,15}$' then (stored#>>'{}')::numeric
    else -1 end;
$$;
revoke all on function seed.chain_height(jsonb) from public;

-- ── THE SOIL'S BELT ────────────────────────────────────────────────────────────────────────────
-- On a dissolved tree nothing of the chain, the true name or the end changes, no intent is
-- written and its validation is not lit again. A tree's end is written only together with its last block: the head moves by exactly
-- one in the same write, the reason is one of the three, the intent is laid down, and a bed or a
-- secret tree does not end this way.
create function seed.tree_end_holds() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  if seed.tree_dissolved(old.doc) then
    if (new.doc->'dissolvedAt') is distinct from (old.doc->'dissolvedAt') or (new.doc->'dissolvedAs') is distinct from (old.doc->'dissolvedAs')
      or (new.doc->'latestHash') is distinct from (old.doc->'latestHash') or (new.doc->'blockHeight') is distinct from (old.doc->'blockHeight')
      or (new.doc->'genesisHash') is distinct from (old.doc->'genesisHash')
      -- (a legacy tree that never had a true name may still be given one: seed.repair_lid)
      or (old.doc->>'lid' is not null and (new.doc->'lid') is distinct from (old.doc->'lid'))
      or new.doc ? 'dissolving' or new.doc->'validated'='true'::jsonb then
      raise exception 'block_bearer_dissolved' using errcode='LS088';
    end if;
  elsif seed.tree_dissolved(new.doc) then
    if coalesce(new.doc->>'treeType','LIFETREE') in ('BED','SECRET') or new.doc ? 'dissolving' or new.doc->'validated'='true'::jsonb
      or coalesce(new.doc->>'dissolvedAs','') not in ('died','completed','given')
      or (new.doc->'latestHash') is not distinct from (old.doc->'latestHash')
      or jsonb_typeof(new.doc->'blockHeight') is distinct from 'number'
      or seed.chain_height(old.doc->'blockHeight')<0
      or (new.doc->>'blockHeight')::numeric is distinct from seed.chain_height(old.doc->'blockHeight')+1 then
      raise exception 'dissolve_refused' using errcode='LS089';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function seed.tree_end_holds() from public;
create trigger lifetrees_end_holds before update on public.lifetrees for each row execute function seed.tree_end_holds();

-- ── WHO KEEPS A TREE NOW: its anchor and every keeper link ─────────────────────────────────────
-- (A secret tree's seats live in secret_links and are not read: a secret tree does not dissolve.)
create function seed.tree_keeper_uids(tree_id text, tree jsonb) returns jsonb language sql stable security definer set search_path=pg_catalog as $$
  select coalesce(jsonb_agg(distinct u.uid),'[]'::jsonb) from (
    select tree->>'anchorUid' as uid where jsonb_typeof(tree->'anchorUid')='string' and tree->>'anchorUid'<>''
    union select from_id from public.links where to_id=tree_id and rel='keeper') u;
$$;
revoke all on function seed.tree_keeper_uids(text,jsonb) from public;

-- MAY THIS TREE DISSOLVE, AND INTO THAT ONE — the soil's own copy of domain/dissolution
-- dissolveKindRefusal and dissolveIntoRefusal. `into_id` null is the wind.
create function seed.dissolve_lawful(tree_id text, tree jsonb, into_id text, into_tree jsonb) returns boolean language sql immutable set search_path=pg_catalog as $$
  select tree is not null and coalesce(tree->>'treeType','LIFETREE') not in ('BED','SECRET') and not seed.tree_dissolved(tree)
    and (into_id is null or (into_tree is not null and into_id<>tree_id
      and coalesce(into_tree->>'treeType','LIFETREE') not in ('BED','SECRET') and not seed.tree_dissolved(into_tree)
      and seed.ground_reach(tree)>=1 and seed.ground_reach(into_tree)>=1));
$$;
revoke all on function seed.dissolve_lawful(text,jsonb,text,jsonb) from public;

-- A yes is stamped by the API's clock; the soil accepts it only within five minutes of its own,
-- so the window can never be shortened by more than that.
create function seed.dissolve_moment_ok(value jsonb) returns boolean language sql stable set search_path=pg_catalog as $$
  select jsonb_typeof(value)='number' and abs((value#>>'{}')::numeric-floor(extract(epoch from clock_timestamp())*1000))<=300000;
$$;
revoke all on function seed.dissolve_moment_ok(jsonb) from public;

-- ── FACTS, under locks ─────────────────────────────────────────────────────────────────────────
-- The other tree is the one the standing intent names, else the one the opening names
-- (`into_hint`). Both trees are locked in id order — the order every paired operation takes — and
-- the intent is read again under the lock: if it names another tree by then, the hand is told the
-- head moved and asks again.
create function seed.dissolution_context(tree_id text, into_hint text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); tree jsonb; into_tree jsonb; into_id text; profile jsonb;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not seed.ground_id_ok(tree_id) or (into_hint is not null and not seed.ground_id_ok(into_hint)) then raise exception 'Invalid dissolution' using errcode='22023'; end if;
  select doc into profile from public.users where id=actor for share;
  select coalesce(nullif(doc->'dissolving'->>'into',''),into_hint) into into_id from public.lifetrees where id=tree_id;
  if not found then into_id:=into_hint; end if;
  perform 1 from public.lifetrees where id in (tree_id,into_id) order by id collate "C" for update;
  select doc into tree from public.lifetrees where id=tree_id;
  if tree is not null and coalesce(nullif(tree->'dissolving'->>'into',''),into_hint) is distinct from into_id then
    raise exception 'Chain head moved' using errcode='LS032'; end if;
  if into_id is not null then select doc into into_tree from public.lifetrees where id=into_id; end if;
  perform 1 from public.links where to_id in (tree_id,into_id) and rel in ('keeper','dissolve_request') order by id collate "C" for update;
  return jsonb_build_object('tree',tree,'intoId',into_id,'into',into_tree,'profile',profile,
    'keepers',case when tree is null then '[]'::jsonb else seed.tree_keeper_uids(tree_id,tree) end,
    'intoKeepers',case when into_tree is null then '[]'::jsonb else seed.tree_keeper_uids(into_id,into_tree) end);
end;
$$;
revoke all on function seed.dissolution_context(text,text) from public;

-- ── THE OPENING: a keeper names where and why; their own yes is the first ──────────────────────
create function seed.apply_dissolution_open(tree_id text, into_id text, intent jsonb, link_lid text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); context jsonb:=seed.dissolution_context(tree_id,into_id); tree jsonb; into_tree jsonb;
begin
  tree:=nullif(context->'tree','null'::jsonb);into_tree:=nullif(context->'into','null'::jsonb);
  if tree is null or not (context->'keepers' ? actor) or jsonb_typeof(tree->'dissolving') is not distinct from 'object'
    or context->>'intoId' is distinct from into_id or not seed.dissolve_lawful(tree_id,tree,into_id,into_tree)
    or jsonb_typeof(intent) is distinct from 'object'
    or exists(select 1 from jsonb_object_keys(intent) k where k not in ('into','reason','openedBy','openedAtMs','consents','acceptedBy','acceptedAtMs'))
    or coalesce(intent->>'reason','') not in ('died','completed','given') or (intent->>'reason'='given' and into_id is null)
    or intent->>'openedBy' is distinct from actor or (intent->>'into') is distinct from into_id
    or not coalesce(seed.dissolve_moment_ok(intent->'openedAtMs'),false)
    or (intent->'consents') is distinct from jsonb_build_object(actor,intent->'openedAtMs')
    or (intent->'acceptedBy') is distinct from 'null'::jsonb or (intent->'acceptedAtMs') is distinct from 'null'::jsonb then
    raise exception 'dissolve_refused' using errcode='LS089'; end if;
  update public.lifetrees set doc=doc || jsonb_build_object('dissolving',intent) where id=tree_id;
  if into_id is not null then
    delete from public.links where from_id=tree_id and rel='dissolve_request' and to_id=into_id;
    insert into public.links(from_id,rel,to_id,lid,doc) values(tree_id,'dissolve_request',into_id,link_lid,
      jsonb_build_object('requestedBy',actor,'reason',intent->>'reason'));
  end if;
  return jsonb_build_object('dissolving',intent,'keepers',context->'keepers');
end;
$$;
revoke all on function seed.apply_dissolution_open(text,text,jsonb,text) from public;

-- ── A KEEPER'S OWN YES ─────────────────────────────────────────────────────────────────────────
create function seed.apply_dissolution_consent(tree_id text, at_ms bigint) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); context jsonb:=seed.dissolution_context(tree_id,null); tree jsonb; intent jsonb; consents jsonb;
begin
  tree:=nullif(context->'tree','null'::jsonb);intent:=tree->'dissolving';
  if tree is null or not (context->'keepers' ? actor) or seed.tree_dissolved(tree) or jsonb_typeof(intent) is distinct from 'object'
    or jsonb_typeof(intent->'consents'->actor) is not distinct from 'number' or not coalesce(seed.dissolve_moment_ok(to_jsonb(at_ms)),false) then
    raise exception 'dissolve_refused' using errcode='LS089'; end if;
  consents:=case when jsonb_typeof(intent->'consents')='object' then intent->'consents' else '{}'::jsonb end || jsonb_build_object(actor,at_ms);
  intent:=intent || jsonb_build_object('consents',consents);
  update public.lifetrees set doc=doc || jsonb_build_object('dissolving',intent) where id=tree_id;
  return jsonb_build_object('dissolving',intent,'keepers',context->'keepers');
end;
$$;
revoke all on function seed.apply_dissolution_consent(text,bigint) from public;

-- ── THE RECEIVER'S YES: a keeper of the receiving tree (a steward does not carry this) ─────────
-- A yes left by a hand that no longer keeps the receiving tree does not stand; another keeper gives theirs.
create function seed.apply_dissolution_accept(tree_id text, at_ms bigint) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); context jsonb:=seed.dissolution_context(tree_id,null); tree jsonb; into_tree jsonb; intent jsonb; into_id text;
begin
  tree:=nullif(context->'tree','null'::jsonb);into_tree:=nullif(context->'into','null'::jsonb);intent:=tree->'dissolving';into_id:=context->>'intoId';
  if tree is null or jsonb_typeof(intent) is distinct from 'object' or into_id is null or into_tree is null
    or not (context->'intoKeepers' ? actor) or not seed.dissolve_lawful(tree_id,tree,into_id,into_tree)
    or (jsonb_typeof(intent->'acceptedBy')='string' and jsonb_typeof(intent->'acceptedAtMs')='number' and context->'intoKeepers' ? (intent->>'acceptedBy'))
    or not coalesce(seed.dissolve_moment_ok(to_jsonb(at_ms)),false) then
    raise exception 'dissolve_refused' using errcode='LS089'; end if;
  intent:=intent || jsonb_build_object('acceptedBy',actor,'acceptedAtMs',at_ms);
  update public.lifetrees set doc=doc || jsonb_build_object('dissolving',intent) where id=tree_id;
  return jsonb_build_object('dissolving',intent,'keepers',context->'keepers');
end;
$$;
revoke all on function seed.apply_dissolution_accept(text,bigint) from public;

-- ── THE WITHDRAWAL: any keeper of either tree; the intent and the knock go, no chain is touched ─
create function seed.apply_dissolution_withdraw(tree_id text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); context jsonb:=seed.dissolution_context(tree_id,null); tree jsonb;
begin
  tree:=nullif(context->'tree','null'::jsonb);
  if tree is null or seed.tree_dissolved(tree) or jsonb_typeof(tree->'dissolving') is distinct from 'object' then
    raise exception 'dissolve_refused' using errcode='LS089'; end if;
  if not (context->'keepers' ? actor) and not (context->'intoKeepers' ? actor) then raise exception 'Not yours' using errcode='42501'; end if;
  update public.lifetrees set doc=doc-'dissolving' where id=tree_id;
  delete from public.links where from_id=tree_id and rel='dissolve_request';
  return jsonb_build_object('withdrawn',true);
end;
$$;
revoke all on function seed.apply_dissolution_withdraw(text) from public;

-- One block of the seal, checked against the chain it lands on.
create function seed.dissolve_record_check(record jsonb, bearer jsonb, bearer_id text, role text, reason text, height bigint, actor text) returns void
language plpgsql immutable set search_path=pg_catalog as $$
declare stored numeric;
begin
  begin stored:=coalesce((bearer->>'blockHeight')::numeric,0);
  exception when others then raise exception 'Invalid chain height' using errcode='22023'; end;
  if height is null or height<>stored+1 or height not between 1 and 9007199254740991
    or record->>'previousHash' is distinct from coalesce(nullif(bearer->>'latestHash',''),nullif(bearer->>'genesisHash',''),'0') then
    raise exception 'Chain head moved' using errcode='LS032'; end if;
  if jsonb_typeof(record) is distinct from 'object' or record->>'type' is distinct from 'standard'
    or record->>'authorId' is distinct from actor or record->>'dissolveRole' is distinct from role
    or record->>'dissolveReason' is distinct from reason or record->>'lifetreeId' is distinct from bearer_id or record ? 'visionId'
    or coalesce(record->>'visibility','') not in ('public','node','private')
    or coalesce(record->>'id','') !~ '^[A-Za-z0-9_-]{1,128}$'
    or coalesce(record->>'lid','') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or coalesce(record->>'hash','') !~ '^[a-f0-9]{64}$' or record->>'hashVersion' is distinct from 'lifeseed.block.v1' then
    raise exception 'Invalid dissolution record' using errcode='22023'; end if;
end;
$$;
revoke all on function seed.dissolve_record_check(jsonb,jsonb,text,text,text,bigint,text) from public;

-- ── THE SEAL ───────────────────────────────────────────────────────────────────────────────────
-- A keeper of the dissolving tree, after the window. The last block and the tree's end are one
-- write; the carrying block is sealed over the last block's hash; the link is minted for ever.
-- `carrier_record` is null for the wind.
create function seed.apply_dissolution_seal(tree_id text, last_record jsonb, carrier_record jsonb, last_height bigint, carrier_height bigint, link_lid text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); context jsonb:=seed.dissolution_context(tree_id,null); tree jsonb; into_tree jsonb; intent jsonb;
  into_id text; reason text; keepers jsonb; last_yes numeric; now_ms numeric:=floor(extract(epoch from clock_timestamp())*1000);
begin
  tree:=nullif(context->'tree','null'::jsonb);into_tree:=nullif(context->'into','null'::jsonb);intent:=tree->'dissolving';
  into_id:=context->>'intoId';keepers:=context->'keepers';reason:=intent->>'reason';
  if carrier_record='null'::jsonb then carrier_record:=null; end if;
  if tree is null or not (keepers ? actor) or jsonb_typeof(intent) is distinct from 'object'
    or coalesce(reason,'') not in ('died','completed','given') or (reason='given' and into_id is null)
    or not seed.dissolve_lawful(tree_id,tree,into_id,into_tree)
    or exists(select 1 from jsonb_array_elements_text(keepers) k where jsonb_typeof(intent->'consents'->k) is distinct from 'number')
    or (into_id is not null and (jsonb_typeof(intent->'acceptedBy') is distinct from 'string' or jsonb_typeof(intent->'acceptedAtMs') is distinct from 'number'
      or not (context->'intoKeepers' ? (intent->>'acceptedBy')))) then
    raise exception 'dissolve_refused' using errcode='LS089'; end if;
  select max((intent->'consents'->>k)::numeric) into last_yes from jsonb_array_elements_text(keepers) k;
  if into_id is not null then last_yes:=greatest(last_yes,(intent->>'acceptedAtMs')::numeric); end if;
  -- seventy-two hours after the last yes, measured by the soil's own now
  if last_yes is null or now_ms<last_yes+259200000 then raise exception 'dissolve_refused' using errcode='LS089'; end if;

  if (into_id is null)<>(carrier_record is null) then raise exception 'Invalid dissolution record' using errcode='22023'; end if;
  perform seed.dissolve_record_check(last_record,tree,tree_id,'dissolved',reason,last_height,actor);
  if into_id is null then
    if last_record ?| array['dissolveTwinOf','dissolveTwinLid','dissolveTwinHead','dissolveTwinGenesis','dissolveTwinHeight'] then
      raise exception 'Invalid dissolution record' using errcode='22023'; end if;
  else
    perform seed.dissolve_record_check(carrier_record,into_tree,into_id,'carrier',reason,carrier_height,actor);
    if last_record->>'id' is not distinct from carrier_record->>'id' or last_record->>'lid' is not distinct from carrier_record->>'lid'
      or last_record->>'dissolveTwinOf' is distinct from into_id or last_record->>'dissolveTwinLid' is distinct from coalesce(into_tree->>'lid','')
      or last_record->>'dissolveTwinHead' is distinct from coalesce(nullif(into_tree->>'latestHash',''),nullif(into_tree->>'genesisHash',''),'0')
      or last_record ?| array['dissolveTwinGenesis','dissolveTwinHeight']
      or carrier_record->>'dissolveTwinOf' is distinct from tree_id or carrier_record->>'dissolveTwinLid' is distinct from coalesce(tree->>'lid','')
      or carrier_record->>'dissolveTwinHead' is distinct from last_record->>'hash'
      or carrier_record->>'dissolveTwinGenesis' is distinct from coalesce(tree->>'genesisHash','')
      or jsonb_typeof(carrier_record->'dissolveTwinHeight') is distinct from 'number' or (carrier_record->>'dissolveTwinHeight')::numeric<>last_height then
      raise exception 'Invalid dissolution record' using errcode='22023'; end if;
  end if;

  insert into public.pulses(id,doc) values(last_record->>'id',last_record);
  update public.lifetrees set doc=(doc-'dissolving') || jsonb_build_object('latestHash',last_record->>'hash','blockHeight',last_height,
    'dissolvedAt',seed.doc_stamp(clock_timestamp()),'dissolvedAs',reason,'validated',false) where id=tree_id;
  if into_id is not null then
    insert into public.pulses(id,doc) values(carrier_record->>'id',carrier_record);
    update public.lifetrees set doc=doc || jsonb_build_object('latestHash',carrier_record->>'hash','blockHeight',carrier_height) where id=into_id;
    insert into public.links(from_id,rel,to_id,lid,doc) values(tree_id,'dissolved_into',into_id,link_lid,
      jsonb_build_object('reason',reason,'sealedBy',actor,'acceptedBy',intent->>'acceptedBy',
        'dissolvedPulseIds',jsonb_build_object('dissolved',last_record->>'id','carrier',carrier_record->>'id')));
    delete from public.links where from_id=tree_id and rel='dissolve_request';
  end if;
  return jsonb_build_object('dissolved',true,'into',into_id,'dissolvedPulseId',last_record->>'id','carrierPulseId',carrier_record->>'id');
end;
$$;
revoke all on function seed.apply_dissolution_seal(text,jsonb,jsonb,bigint,bigint,text) from public;

-- ── DELETE IS FOR A TREE THAT WAS ONLY AN ACT ──────────────────────────────────────────────────
-- The facts the law asks (domain/dissolution treeDeleteRefusal, treeIsBare), under the tree's lock.
create function seed.tree_delete_context(tree_id text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); tree jsonb; keepers jsonb;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not seed.ground_id_ok(tree_id) then raise exception 'Invalid tree' using errcode='22023'; end if;
  select doc into tree from public.lifetrees where id=tree_id for update;
  if tree is null then return jsonb_build_object('tree',null); end if;
  keepers:=seed.tree_keeper_uids(tree_id,tree);
  return jsonb_build_object('tree',tree,'keeps',seed.is_tree_keeper(tree_id,tree),'staff',seed.is_staff(),
    'otherKeepers',jsonb_array_length(keepers)-(case when keepers ? coalesce(tree->>'anchorUid','') then 1 else 0 end),
    -- the circle beyond its keepers: a guarded tree's planter is its first guardian, and is not counted against it
    'circle',(select count(*) from public.links where to_id=tree_id and rel in ('guardian','steward','observer') and not (keepers ? from_id)),
    -- a knock waiting at the tree (ground_request, dissolve_request) is not its story
    'grounds',(select count(*) from public.links where to_id=tree_id and rel='grounded_in'),
    'holdsLightHouse',exists(select 1 from public.links where to_id=tree_id and rel='rooted'));
end;
$$;
revoke all on function seed.tree_delete_context(text) from public;

create function seed.apply_tree_delete(tree_id text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare context jsonb:=seed.tree_delete_context(tree_id); tree jsonb; staff boolean; bare boolean;
begin
  tree:=nullif(context->'tree','null'::jsonb);
  if tree is null then raise exception 'Not yours' using errcode='42501'; end if;
  staff:=coalesce((context->>'staff')::boolean,false);
  if not coalesce((context->>'keeps')::boolean,false) and not staff then raise exception 'Not yours' using errcode='42501'; end if;
  bare:=seed.chain_height(tree->'blockHeight')=0 and (context->>'otherKeepers')::bigint=0 and (context->>'circle')::bigint=0
    and (context->>'grounds')::bigint=0 and coalesce(tree->>'communityId','')='' and not (context->>'holdsLightHouse')::boolean;
  if seed.tree_dissolved(tree) or (coalesce(tree->>'treeType','LIFETREE') not in ('BED','SECRET') and not bare and not staff) then
    raise exception 'dissolve_refused' using errcode='LS089'; end if;
  -- Its own knock and every knock waiting at it go with it. (An intent that named it stays on the
  -- asking tree, is answered dissolve_into_gone, and is its keepers' to withdraw.)
  delete from public.links where from_id=tree_id and rel='dissolve_request';
  delete from public.links where to_id=tree_id and rel in ('dissolve_request','ground_request');
  delete from public.lifetrees where id=tree_id;
  return jsonb_build_object('deleted',true);
end;
$$;
revoke all on function seed.apply_tree_delete(text) from public;

-- ── WHAT ALREADY STOOD, MENDED IN PLACE ────────────────────────────────────────────────────────
-- Each function below is rewritten from the catalog with one exact replacement (as 078 did), so
-- its owner, its grants and every other line stay what they were. A replacement that does not
-- occur exactly once stops the migration.
do $$
declare mend record; source text; mended text;
begin
  for mend in select * from (values
    -- A ground is still let go from a dissolved tree, and the vision's chain says so; the tree's
    -- chain takes no block after its last.
    ('seed.apply_ground_release(text,text,jsonb,jsonb,bigint,bigint)'::regprocedure,
      E'  if (tree is null)<>(tree_record is null or tree_record=''null''::jsonb)',
      E'  if seed.tree_dissolved(tree) then tree:=null; end if;\n  if (tree is null)<>(tree_record is null or tree_record=''null''::jsonb)'),
    ('seed.apply_vision_grounds_end(text,jsonb)'::regprocedure,
      E'    if found then\n',
      E'    if found and not seed.tree_dissolved(tree) then\n'),
    -- A dissolved tree does not thirst, and asks no one.
    ('seed.thirst_trees()'::regprocedure,
      E'where t.doc->''watering''->>''mode''=''scheduled''',
      E'where t.doc->''watering''->>''mode''=''scheduled'' and not seed.tree_dissolved(t.doc)'),
    -- THE DOCUMENT DOOR. No hand writes the end or the intent through it; a dissolved tree's face
    -- is changed by staff's mend alone; and a tree is not deleted through it at all (the delete is
    -- seed.apply_tree_delete, where the law is asked).
    ('seed.rule_lifetrees(text,text,text,jsonb,jsonb,text[],timestamptz)'::regprocedure,
      E'      bed:=coalesce(old_doc->>''treeType'','''')=''BED'';\n',
      E'      if seed.changed_any(changed,array[''dissolvedAt'',''dissolvedAs'',''dissolving'']) then return false; end if;\n'
      || E'      if seed.tree_dissolved(old_doc) and (not seed.staff_hand(''tree_edit'') or new_doc->''validated''=''true''::jsonb\n'
      || E'        or (old_doc->>''lid'' is not null and (new_doc->''lid'') is distinct from (old_doc->''lid''))) then return false; end if;\n'
      || E'      bed:=coalesce(old_doc->>''treeType'','''')=''BED'';\n'),
    ('seed.rule_lifetrees(text,text,text,jsonb,jsonb,text[],timestamptz)'::regprocedure,
      E'      if actor is null or not seed.born_with_anchor(new_doc) then return false; end if;\n',
      E'      if actor is null or not seed.born_with_anchor(new_doc) then return false; end if;\n'
      || E'      if new_doc ?| array[''dissolvedAt'',''dissolvedAs'',''dissolving''] then return false; end if;\n'),
    ('seed.rule_lifetrees(text,text,text,jsonb,jsonb,text[],timestamptz)'::regprocedure,
      E'    when ''delete'' then return actor is not null and (seed.is_tree_keeper(doc_id,old_doc) or seed.is_staff());',
      E'    when ''delete'' then return false;'),
    -- Staff's mend of a pulse never touches a dissolution's marks: they are inside the block's
    -- seal, and the unmint reads them.
    ('seed.rule_pulses_051(text,text,text,jsonb,jsonb,text[],timestamptz)'::regprocedure,
      E'        or (staff and not seed.changed_any(changed,spend_marks));',
      E'        or (staff and not seed.changed_any(changed,spend_marks) and not seed.changed_any(changed,array[''dissolveRole'',''dissolveReason'',''dissolveTwinOf'',''dissolveTwinLid'',''dissolveTwinHead'',''dissolveTwinGenesis'',''dissolveTwinHeight'']));')
  ) as m(fn,old,new) loop
    source:=pg_catalog.pg_get_functiondef(mend.fn);
    if (length(source)-length(replace(source,mend.old,'')))/length(mend.old)<>1 then
      raise exception 'Migration 079: % does not hold the expected line exactly once', mend.fn; end if;
    mended:=replace(source,mend.old,mend.new);
    execute mended;
  end loop;
end;
$$;

-- A dissolved tree's face is edited by staff's mend alone, through every command that asks this
-- (the tree's edit, its pictures). The rest is 011's.
create or replace function seed.can_edit_tree(tree_id text, tree jsonb) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
  select seed.uid() is not null and coalesce(seed.can_read_tree(tree_id,tree),false) and (
    (not seed.tree_dissolved(tree) and (
      tree->>'anchorUid'=seed.uid() or exists(select 1 from public.links where from_id=seed.uid() and rel in ('keeper','steward') and to_id=tree_id)
      or (tree->>'treeType'='SECRET' and exists(select 1 from public.secret_links where from_id=seed.uid() and rel='keeper' and to_id=tree_id))))
    or (seed.is_staff() and not exists(select 1 from public.config where id='staffHands' and doc->'tree_edit'='false'::jsonb)));
$$;

-- The knock and the sealed link are no one's to lay down by the table's policy, whatever id a
-- tree wears (an imported tree's id was its planter's to choose). The rest is 074's.
drop policy links_own_withdraw on public.links;
create policy links_own_withdraw on public.links for delete using (
  seed.uid() is not null and from_id=seed.uid()
  and rel not in ('keeper','invited_by','welcomed_by','party','collaborates_with',
    'recognises','shares_resources_with','accepts_coin_of','descends_from','held_for','offered_in','grounded_in','attests_charter',
    'dissolve_request','dissolved_into')
  and not (rel in ('member','steward') and exists(select 1 from public.communities c where c.id=to_id))
);

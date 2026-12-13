-- THE PAID MEMBERSHIP (ring 2026-12-13; domain/paidMembership). Three yearly levels a being the
-- community admitted may take, paid through the payment rail of the legal body the node's
-- charter names. The law — the plan, who may take a level, how the rail's word is read and
-- settled — is the shared domain bundle's, the very source the origin's functions compile;
-- this migration is only where the node keeps the law's notes. The origin's twins are
-- firestore.rules (memberships, membershipPayments, membershipRail, config/membership) and
-- functions/src/paidRailStore.ts.
--
--   seed.paid_memberships   the standing: one per being per community, the id says which
--   seed.paid_payments      one record per paid invoice of the rail
--   seed.paid_rail          the rail's own ids: whose payment page, whose subscription, the
--                           rail's customer for a being, the open page, the page's settings
--
-- No row of the three is reachable by a request except through the functions below, each
-- executed as the runtime role. Two kinds of function, told apart by whom they answer:
--   THE NODE'S OWN HAND (seed.paid_facts, paid_note_checkout, paid_mapping, paid_bind,
--     paid_close_page, paid_open_pages_of, paid_standing, paid_standing_write, paid_payment_save, paid_payment_mark,
--     paid_portal_config, paid_portal_config_save, paid_subscriptions_of, paid_forget) reads
--     no session: the API calls them from the membership service alone
--     (seed/api/paidMembership.mjs), for the being its own law names — as the courier's
--     functions are called (056).
--   A BEING'S READING (seed.paid_mine, seed.paid_of_community, seed.paid_departure) answers
--     the session's seed.uid() and refuses anyone else.
--
-- GUARANTEED: a standing is written only by seed.paid_standing_write, and only what the
-- table's own checks admit (a level of the three, a status of the three, an id that IS the
-- community and the being); one settling at a time per standing (the advisory lock in
-- seed.paid_standing), so the law's judgement of "older" and "another subscription" is made
-- over the row it then writes; a being reads their own standing, a community's keepers (its
-- anchor or a keeper link) and staff read that community's standings and payments, no one
-- else reads any; config/membership is read by all and written by staff.
--
-- NOT GUARANTEED: nothing here knows the rail. That a subscription exists, is paid, or
-- belongs to the being is the API's reading of the rail under the shared law, never a check
-- in this file. The plan's shape is the law's to judge (nodePaidPlanOf), not a constraint
-- here. These tables do not cross to another node (domain/bundle TRAVEL_PLAN: excluded).

create table seed.paid_memberships(
  id text primary key,
  community_id text not null check (community_id<>''),
  uid text not null check (uid<>''),
  level integer not null check (level in (1,2,3)),
  status text not null check (status in ('active','past_due','ended')),
  amount_cents integer not null check (amount_cents>=0),
  currency text not null,
  period_end_ms bigint not null,
  renews boolean not null,
  since_ms bigint not null,
  updated_at_ms bigint not null,
  subscription_id text not null check (subscription_id<>''),
  read_at_ms bigint not null,
  check (id=community_id||'__'||uid));
create index paid_memberships_community on seed.paid_memberships(community_id);
create index paid_memberships_uid on seed.paid_memberships(uid);
alter table seed.paid_memberships enable row level security;
revoke all on seed.paid_memberships from public;

create table seed.paid_payments(
  id text primary key check (id<>''),
  membership_id text not null,
  community_id text not null check (community_id<>''),
  uid text not null,
  level integer not null check (level in (1,2,3)),
  amount_cents integer not null check (amount_cents>=0),
  currency text not null,
  paid_at_ms bigint not null,
  refunded_cents integer check (refunded_cents is null or refunded_cents>=0),
  disputed_at_ms bigint,
  warned_at_ms bigint);
create index paid_payments_community on seed.paid_payments(community_id);
create index paid_payments_uid on seed.paid_payments(uid);
alter table seed.paid_payments enable row level security;
revoke all on seed.paid_payments from public;

-- kind: checkout__<session> | subscription__<id> (ref: the rail's customer) | open__<membership>
-- (ref: the open payment page) | customer__<uid> (ref: the rail's customer) | portal (ref: settings).
create table seed.paid_rail(
  id text primary key check (id<>''),
  kind text not null check (kind in ('checkout','subscription','open','customer','portal')),
  uid text,
  community_id text,
  level integer check (level is null or level in (1,2,3)),
  amount_cents integer check (amount_cents is null or amount_cents>=0),
  ref text,
  at_ms bigint);
create index paid_rail_uid on seed.paid_rail(uid);
alter table seed.paid_rail enable row level security;
revoke all on seed.paid_rail from public;

-- ── THE NODE'S OWN HAND ──────────────────────────────────────────────────────────────────────
-- The standing as the law holds it (RailStanding), or null. `hold` takes the one lock a settling
-- holds for its transaction, whether or not a row stands there yet.
create function seed.paid_standing(membership text, hold boolean) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare m seed.paid_memberships;
begin
  if membership is null or membership='' then raise exception 'Invalid standing' using errcode='22023'; end if;
  if hold then perform pg_advisory_xact_lock(hashtextextended('paid:'||membership,0)); end if;
  select * into m from seed.paid_memberships where id=membership;
  if not found then return null; end if;
  return jsonb_build_object('subscriptionId',m.subscription_id,'readAtMs',m.read_at_ms,'membership',jsonb_build_object(
    'id',m.id,'communityId',m.community_id,'uid',m.uid,'level',m.level,'status',m.status,'amountCents',m.amount_cents,'currency',m.currency,
    'periodEndMs',m.period_end_ms,'renews',m.renews,'sinceMs',m.since_ms,'updatedAtMs',m.updated_at_ms));
end;
$$;
revoke all on function seed.paid_standing(text,boolean) from public;

create function seed.paid_standing_write(standing jsonb) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare m jsonb:=standing->'membership';
begin
  if jsonb_typeof(m) is distinct from 'object' or coalesce(standing->>'subscriptionId','')='' or jsonb_typeof(standing->'readAtMs') is distinct from 'number'
    or jsonb_typeof(m->'renews') is distinct from 'boolean'
    or exists(select 1 from unnest(array['level','amountCents','periodEndMs','sinceMs','updatedAtMs']) k where jsonb_typeof(m->k) is distinct from 'number')
    or exists(select 1 from unnest(array['id','communityId','uid','status','currency']) k where jsonb_typeof(m->k) is distinct from 'string') then
    raise exception 'Invalid standing' using errcode='22023'; end if;
  insert into seed.paid_memberships(id,community_id,uid,level,status,amount_cents,currency,period_end_ms,renews,since_ms,updated_at_ms,subscription_id,read_at_ms)
    values(m->>'id',m->>'communityId',m->>'uid',(m->>'level')::integer,m->>'status',(m->>'amountCents')::integer,m->>'currency',(m->>'periodEndMs')::bigint,
      (m->>'renews')::boolean,(m->>'sinceMs')::bigint,(m->>'updatedAtMs')::bigint,standing->>'subscriptionId',(standing->>'readAtMs')::bigint)
    on conflict(id) do update set level=excluded.level,status=excluded.status,amount_cents=excluded.amount_cents,currency=excluded.currency,
      period_end_ms=excluded.period_end_ms,renews=excluded.renews,since_ms=excluded.since_ms,updated_at_ms=excluded.updated_at_ms,
      subscription_id=excluded.subscription_id,read_at_ms=excluded.read_at_ms;
end;
$$;
revoke all on function seed.paid_standing_write(jsonb) from public;

-- THE FACTS one judgement reads (PaidFacts): the node's plan, the community and its own plan and
-- proved doors, whether the being was admitted, what stands, the rail's customer, the open page.
-- A community with no true name has no door to return to: it is not offered (null).
create function seed.paid_facts(being text, place text) returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
  select jsonb_build_object(
    'nodePlan',(select doc from public.config where id='membership'),
    'community',(select case when coalesce(doc->>'lid','')='' then null else jsonb_build_object('id',id,'lid',doc->>'lid','name',coalesce(doc->>'name',''),
        'plan',doc->'membership','doors',case when jsonb_typeof(doc->'domainAliases')='array' then doc->'domainAliases' else '[]'::jsonb end) end
      from public.communities where id=place),
    'admitted',exists(select 1 from public.communities where id=place and jsonb_typeof(doc->'anchorUid')='string' and doc->>'anchorUid'=being)
      or exists(select 1 from public.links where from_id=being and rel in ('member','keeper') and to_id=place),
    'standing',seed.paid_standing(place||'__'||being,false),
    'customerId',coalesce(
      (select nullif(r.ref,'') from seed.paid_memberships m join seed.paid_rail r on r.id='subscription__'||m.subscription_id where m.id=place||'__'||being),
      (select nullif(ref,'') from seed.paid_rail where id='customer__'||being)),
    'openSessionId',(select nullif(ref,'') from seed.paid_rail where id='open__'||place||'__'||being));
$$;
revoke all on function seed.paid_facts(text,text) from public;

-- A payment page this node opened: whose it is, and that it is the open one for that standing.
create function seed.paid_note_checkout(session text, being text, place text, lvl integer, cents integer, at bigint) returns void
language plpgsql security definer set search_path=pg_catalog as $$
begin
  if coalesce(session,'')='' or coalesce(being,'')='' or coalesce(place,'')='' or lvl is null or cents is null then raise exception 'Invalid checkout' using errcode='22023'; end if;
  insert into seed.paid_rail(id,kind,uid,community_id,level,amount_cents,at_ms) values('checkout__'||session,'checkout',being,place,lvl,cents,at)
    on conflict(id) do nothing;
  insert into seed.paid_rail(id,kind,uid,community_id,ref) values('open__'||place||'__'||being,'open',being,place,session)
    on conflict(id) do update set ref=excluded.ref;
end;
$$;
revoke all on function seed.paid_note_checkout(text,text,text,integer,integer,bigint) from public;

-- Whose standing a payment page or a subscription is (RailMapping), by the note's own id, or null.
create function seed.paid_mapping(note text) returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
  select jsonb_build_object('uid',uid,'communityId',community_id,'level',level,'amountCents',amount_cents)
    from seed.paid_rail where id=note and kind in ('checkout','subscription') and uid is not null and community_id is not null and level is not null and amount_cents is not null;
$$;
revoke all on function seed.paid_mapping(text) from public;

-- A subscription bound to its standing; the rail's customer remembered for the being. The note of
-- the open page is NOT touched here: it stays until what the page paid for is settled (paid_close_page).
create function seed.paid_bind(subscription text, customer text, being text, place text, lvl integer, cents integer) returns void
language plpgsql security definer set search_path=pg_catalog as $$
begin
  if coalesce(subscription,'')='' or coalesce(being,'')='' or coalesce(place,'')='' or lvl is null or cents is null then raise exception 'Invalid subscription' using errcode='22023'; end if;
  insert into seed.paid_rail(id,kind,uid,community_id,level,amount_cents,ref) values('subscription__'||subscription,'subscription',being,place,lvl,cents,nullif(customer,''))
    on conflict(id) do update set uid=excluded.uid,community_id=excluded.community_id,level=excluded.level,amount_cents=excluded.amount_cents,ref=coalesce(excluded.ref,seed.paid_rail.ref);
  if coalesce(customer,'')<>'' then
    insert into seed.paid_rail(id,kind,uid,ref) values('customer__'||being,'customer',being,customer) on conflict(id) do update set ref=excluded.ref;
  end if;
end;
$$;
revoke all on function seed.paid_bind(text,text,text,text,integer,integer) from public;

-- The page is settled: it is no longer the open one of its standing. Only the page still noted
-- is closed, so a late word about an earlier page leaves a newer one noted.
create function seed.paid_close_page(session text, being text, place text) returns void
language sql security definer set search_path=pg_catalog as $$
  delete from seed.paid_rail where id='open__'||place||'__'||being and kind='open' and ref=session;
$$;
revoke all on function seed.paid_close_page(text,text,text) from public;

-- Every page still noted as open for the being (a leaving being's are closed or ended at the rail).
create function seed.paid_open_pages_of(being text) returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
  select coalesce(jsonb_agg(ref order by id),'[]'::jsonb) from seed.paid_rail where kind='open' and uid=being and coalesce(ref,'')<>'';
$$;
revoke all on function seed.paid_open_pages_of(text) from public;

-- A paid invoice, recorded once by its id. Heard again, the record is the same and a mark already
-- on it (a refund, a dispute, a warning) stays.
create function seed.paid_payment_save(payment jsonb) returns void
language plpgsql security definer set search_path=pg_catalog as $$
begin
  if exists(select 1 from unnest(array['id','membershipId','communityId','uid','currency']) k where jsonb_typeof(payment->k) is distinct from 'string')
    or exists(select 1 from unnest(array['level','amountCents','paidAtMs']) k where jsonb_typeof(payment->k) is distinct from 'number') then
    raise exception 'Invalid payment' using errcode='22023'; end if;
  insert into seed.paid_payments(id,membership_id,community_id,uid,level,amount_cents,currency,paid_at_ms)
    values(payment->>'id',payment->>'membershipId',payment->>'communityId',payment->>'uid',(payment->>'level')::integer,(payment->>'amountCents')::integer,payment->>'currency',(payment->>'paidAtMs')::bigint)
    on conflict(id) do update set membership_id=excluded.membership_id,community_id=excluded.community_id,uid=excluded.uid,level=excluded.level,
      amount_cents=excluded.amount_cents,currency=excluded.currency,paid_at_ms=excluded.paid_at_ms;
end;
$$;
revoke all on function seed.paid_payment_save(jsonb) from public;

-- A mark on a payment this node recorded; a payment it never recorded is left alone.
create function seed.paid_payment_mark(invoice text, patch jsonb) returns void
language sql security definer set search_path=pg_catalog as $$
  update seed.paid_payments set
    refunded_cents=case when jsonb_typeof(patch->'refundedCents')='number' then (patch->>'refundedCents')::integer else refunded_cents end,
    disputed_at_ms=case when jsonb_typeof(patch->'disputedAtMs')='number' then (patch->>'disputedAtMs')::bigint else disputed_at_ms end,
    warned_at_ms=case when jsonb_typeof(patch->'warnedAtMs')='number' then (patch->>'warnedAtMs')::bigint else warned_at_ms end
    where id=invoice;
$$;
revoke all on function seed.paid_payment_mark(text,jsonb) from public;

create function seed.paid_portal_config() returns text
language sql stable security definer set search_path=pg_catalog as $$
  select nullif(ref,'') from seed.paid_rail where id='portal';
$$;
revoke all on function seed.paid_portal_config() from public;
create function seed.paid_portal_config_save(config text) returns void
language sql security definer set search_path=pg_catalog as $$
  insert into seed.paid_rail(id,kind,ref) values('portal','portal',config) on conflict(id) do update set ref=excluded.ref;
$$;
revoke all on function seed.paid_portal_config_save(text) from public;

-- Every subscription this node ever bound for the being ('subscription__' is fourteen characters).
create function seed.paid_subscriptions_of(being text) returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
  select coalesce(jsonb_agg(substr(id,15) order by id),'[]'::jsonb) from seed.paid_rail where kind='subscription' and uid=being;
$$;
revoke all on function seed.paid_subscriptions_of(text) from public;

-- A being left: their standings and every id of the rail's go; the payments stay as the ledger
-- of what was received, with no being named on them.
create function seed.paid_forget(being text) returns void
language plpgsql security definer set search_path=pg_catalog as $$
begin
  if coalesce(being,'')='' then raise exception 'Invalid account' using errcode='22023'; end if;
  delete from seed.paid_memberships where uid=being;
  delete from seed.paid_rail where uid=being;
  update seed.paid_payments set uid='',membership_id='' where uid=being;
end;
$$;
revoke all on function seed.paid_forget(text) from public;

-- ── A BEING'S READING ────────────────────────────────────────────────────────────────────────
-- One's own standing in a community (PaidMembership), or null.
create function seed.paid_mine(place text) returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
  select case when seed.uid() is null or place is null or place='' then null else seed.paid_standing(place||'__'||seed.uid(),false)->'membership' end;
$$;
revoke all on function seed.paid_mine(text) from public;

-- A community's standings and its ledger: its keepers (anchor or keeper link) and staff.
create function seed.paid_of_community(place text) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  if seed.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if place is null or place='' or not (seed.keeps_community(place) or seed.is_staff()) then raise exception 'Forbidden' using errcode='42501'; end if;
  return jsonb_build_object(
    'memberships',coalesce((select jsonb_agg(jsonb_build_object('id',id,'communityId',community_id,'uid',uid,'level',level,'status',status,'amountCents',amount_cents,
        'currency',currency,'periodEndMs',period_end_ms,'renews',renews,'sinceMs',since_ms,'updatedAtMs',updated_at_ms) order by since_ms,id)
      from seed.paid_memberships where community_id=place),'[]'::jsonb),
    'payments',coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id',id,'membershipId',membership_id,'communityId',community_id,'uid',uid,'level',level,
        'amountCents',amount_cents,'currency',currency,'paidAtMs',paid_at_ms,'refundedCents',refunded_cents,'disputedAtMs',disputed_at_ms,'warnedAtMs',warned_at_ms)) order by paid_at_ms,id)
      from seed.paid_payments where community_id=place),'[]'::jsonb));
end;
$$;
revoke all on function seed.paid_of_community(text) from public;

-- BEFORE A BEING LEAVES: the very refusals seed.delete_account speaks before it removes anything
-- (054: who may delete whom, and the heir), asked first, so that what the being pays for is ended
-- at the rail only for a departure the node will carry out. Answers the subscriptions to end.
create function seed.paid_departure(target text, heir text) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); super boolean;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if target is null or length(target) not between 1 and 128 or target ~ '[[:space:][:cntrl:]]' then raise exception 'Invalid account' using errcode='22023'; end if;
  super:=seed.is_superadmin();
  if target<>actor then
    if not seed.is_staff() then raise exception 'Staff only' using errcode='42501'; end if;
    if exists(select 1 from public.config where id='superadmin' and doc->>'uid'=target) and not super then raise exception 'The node''s keeper cannot be deleted' using errcode='42501'; end if;
    if exists(select 1 from public.admins where id=target) and not super then raise exception 'Only the node''s keeper can delete an admin' using errcode='42501'; end if;
  elsif heir is not null then
    if heir=target or not exists(select 1 from public.persons where id=heir) then raise exception 'Heir missing' using errcode='LS058'; end if;
  end if;
  return seed.paid_subscriptions_of(target);
end;
$$;
revoke all on function seed.paid_departure(text,text) from public;

-- ── THE NODE'S PLAN, AND EACH COMMUNITY'S ────────────────────────────────────────────────────
-- config/membership is read by all and written by staff, as config/limits is. A community's own
-- plan (its document's `membership`) is its keepers' ALONE: the staff hand that edits a community
-- (051) does not reach it. Opt-in twice, and the second word is never staff's (firestore.rules,
-- communities update, says the same). Rewritten from the catalog with exact replacements (as 079,
-- 081 and 082 did); a line that does not occur exactly once stops the migration.
do $$
declare mend record; source text;
begin
  for mend in select * from (values
    ('seed.rule_config(text,text,text,jsonb,jsonb,text[],timestamptz)'::regprocedure,
      E'doc_id in (''superadmin'',''limits'',''dataAuthority'') or seed.is_staff()',
      E'doc_id in (''superadmin'',''limits'',''dataAuthority'',''membership'') or seed.is_staff()'),
    ('seed.rule_config(text,text,text,jsonb,jsonb,text[],timestamptz)'::regprocedure,
      E'(doc_id=''limits'' and seed.is_staff())',
      E'(doc_id in (''limits'',''membership'') and seed.is_staff())'),
    ('seed.rule_communities(text,text,text,jsonb,jsonb,text[],timestamptz)'::regprocedure,
      E'and not seed.changed_any(changed,frozen);',
      E'and not seed.changed_any(changed,frozen)\n      and (not seed.changed_any(changed,array[''membership'']) or seed.keeps_community(doc_id));')
  ) as m(fn,was,mended) loop
    source:=pg_catalog.pg_get_functiondef(mend.fn);
    if (length(source)-length(replace(source,mend.was,'')))/length(mend.was)<>1 then
      raise exception 'Migration 083: % does not hold the expected line exactly once', mend.fn; end if;
    execute replace(source,mend.was,mend.mended);
  end loop;
end;
$$;

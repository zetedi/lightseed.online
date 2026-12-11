-- THE LIVING GATE TAKES ITS TRUE NAME (2026-12-11; src/domain/dissolution.ts treeLives).
-- A tree lives until it has DISSOLVED: by its keepers' will, into another tree or into the wind,
-- whether the living tree in the soil died, completed its work or was given. The field every law
-- asks was declared in July as `diedAt` and has been written by no hand on either soil; it is
-- `dissolvedAt` from here on, in the shared law, in the origin's functions and in this soil.
--
-- Five functions of this soil read the old name. Each is restated EXACTLY as it stands, with the
-- one word changed — taken from the catalog rather than copied by hand, so nothing else in them
-- can drift:
--   seed.ground_lawful                 (064)  a ground is asked of the living
--   seed.repair_vision_grounds_facts   (066)  the migration plan's facts (its own key `died` stays)
--   seed.vision_ground_trees           (070)  the light gate's facts — the key it hands the API is renamed with it
--   seed.vision_carries_light          (070)  only a grounded vision receives light
--   seed.tree_invite_command           (076)  a guardian must own a living lifetree
-- The list is held: should any other function read the old name, this migration stops and says
-- which, and it stops again if any still reads it afterwards. Ownership, grants and settings are
-- kept by `create or replace`.
--
-- This migration renames; it adds no hand. Nothing writes `dissolvedAt` yet.
do $$
declare
  expected constant text[] := array['ground_lawful','repair_vision_grounds_facts','tree_invite_command','vision_carries_light','vision_ground_trees'];
  found text[];
  f record;
begin
  select coalesce(array_agg(p.proname::text order by p.proname::text),'{}') into found
    from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    where n.nspname='seed' and p.prosrc like '%diedAt%';
  if found is distinct from expected then
    raise exception 'the living gate is read by other functions than this migration names: %', found;
  end if;
  for f in select p.oid from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    where n.nspname='seed' and p.prosrc like '%diedAt%' order by p.proname::text loop
    execute pg_catalog.replace(pg_catalog.pg_get_functiondef(f.oid),'diedAt','dissolvedAt');
  end loop;
  if exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    where n.nspname='seed' and p.prosrc like '%diedAt%') then
    raise exception 'a function of the soil still reads the old name';
  end if;
end $$;

-- No tree carries the old field (no hand ever wrote it). Should a mended or imported record
-- carry one, it keeps what it said under the true name; a record that already speaks the true
-- name keeps that.
update public.lifetrees
  set doc=(doc - 'diedAt') || case when doc ? 'dissolvedAt' then '{}'::jsonb else jsonb_build_object('dissolvedAt',doc->'diedAt') end
  where doc ? 'diedAt';

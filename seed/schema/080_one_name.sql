-- ONE NAME, ONE BEING (mend 2026-12-12). A link's authority is read by id alone: a row
-- (from_id, 'keeper', to_id) keeps the tree under to_id AND the community under to_id, and a
-- 'steward' row tends both. Each table holds its own primary key, so nothing stopped a community
-- being founded under a living tree's id, or a tree being planted under a community's, through
-- the document door (the one door where the asking hand names the id; the commands mint their
-- own): every seat given in the one was then a seat in the other. The origin refuses such a birth
-- in firestore.rules (noCommunityUnder, noTreeUnder); here ONE trigger refuses it on both tables,
-- for every hand that writes a row: the document door, the commands, the tree circle's birth, an
-- operator's import.
--
-- GUARANTEED: no row enters public.lifetrees under an id where a community stands, and none
-- enters public.communities under an id where a tree stands; neither row's id is changed into
-- one. Two births of the same id at the same instant wait on one lock, so one of them is refused.
-- The refusal is 42501, which every route answers 403 `forbidden`: the answer the document door
-- already gives a birth its rule refuses, and the node's twin of the origin's bare denial.
--
-- NOT GUARANTEED: nothing is mended here. An id that both tables already hold stays as it is and
-- is only named in a warning when this migration runs; an operator reads it again with
--   select id from public.lifetrees intersect select id from public.communities;
-- A restore carries whatever its backup held (pg_dump lays the rows down before the trigger).
-- A person's uid, a vision's id and a Light House's id are not held apart from these two: no
-- keeper or steward seat is read at them.
create function seed.one_name_one_being() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('being:name:' || new.id,0));
  if (tg_table_name='lifetrees' and exists(select 1 from public.communities where id=new.id))
    or (tg_table_name='communities' and exists(select 1 from public.lifetrees where id=new.id))
    then raise exception 'A tree and a community never share an id' using errcode='42501'; end if;
  return new;
end;
$$;
revoke all on function seed.one_name_one_being() from public;
create trigger lifetrees_one_name before insert or update of id on public.lifetrees
  for each row execute function seed.one_name_one_being();
create trigger communities_one_name before insert or update of id on public.communities
  for each row execute function seed.one_name_one_being();

do $$
declare shared text;
begin
  select string_agg(id, ', ' order by id) into shared from
    (select id from public.lifetrees intersect select id from public.communities) s;
  if shared is not null then
    raise warning 'Migration 080: a tree and a community share an id (%). Every keeper and steward seat at it is read for both; one of the two needs a name of its own.', shared;
  end if;
end;
$$;

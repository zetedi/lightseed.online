-- THE UNIT OF A STAY, ON THE NODE (ring 2026-12-10, rooms and furniture; root/DECISIONS.md).
-- Between a Light House and its beds stand rooms, and between a room and a bed the furniture:
-- both are MARKS ON THE BED (roomId/roomName/roomShared, pieceId/pieceKind/pieceShared — fields
-- of the bed's own document, so no table is added), and both mean one thing: a set of beds
-- that belongs to one party at a time unless it is opened to others. The law is
-- src/domain/bedUnit.ts; this migration is the node's hand for it, the origin's being
-- functions/onStayWritten:
--
--   seed.stay_unit(bed)           the unit a stay asked of this bed holds: its room when the
--                                 room is not shared, else its piece of furniture when it has
--                                 other sides and is not shared, else the bed alone. Only beds
--                                 of the same home under the same anchor join; marks that
--                                 disagree read closed. (domain/bedUnit unitOf, statement for
--                                 statement; tests/seed/documents.postgres-test.ts holds the
--                                 two to the same answers.)
--   seed.stays_occupancy_mirror   an accepted stay publishes its identity-free nights on EVERY
--                                 bed of its unit, and a stay that leaves 'accepted' withdraws
--                                 them from every bed — closed is atomic. Refused at the write:
--     LS046 stay_overlaps         a bed of the unit already holds one of the nights, whichever
--                                 bed that other stay was asked of (the judgement reads the
--                                 occupancy itself, the one place a night is taken)
--     LS087 stay_unit_changed     the place has been opened since the stay was asked (a
--                                 private room made a dormitory, a double opened to another
--                                 party): a stay is never given less than it asked. A place
--                                 that has CLOSED since is accepted as it stands — the stay
--                                 holds the larger unit.
--   seed.rule_stays               a stay may carry `unit` ('piece' or 'room'; nothing for a
--                                 bed alone), frozen after birth with the rest of it.
--
-- Guaranteed: no bed is held by two accepted stays on one night; a closed unit is never split;
-- an open bed behaves as before. Two acceptances among one keeper's beds are judged one after
-- the other (an advisory lock on the keeper, then the unit's beds in id order), so of two that
-- touch a common bed exactly one stands. A stay no session wrote (the crossing's import) is not
-- judged again: its asked bed's nights are published as they stand, and the nights it holds on
-- other beds travel as the occupancy rows themselves.
-- Not guaranteed: the shape of the marks at rest (read defensively: anything but a JSON true
-- is not shared); a leaf on every bed of the unit (the leaf grows on the asked bed).

create function seed.stay_unit(bed_id text, out kind text, out bed_ids text[]) language plpgsql stable security definer set search_path=pg_catalog as $$
declare bed jsonb; house text; anchor text; room text; piece text; shared boolean;
begin
  kind:='bed'; bed_ids:=array[bed_id];
  select doc into bed from public.lifetrees where id=bed_id;
  if bed is null then return; end if;
  house:=coalesce(bed->>'lightHouseId',''); anchor:=coalesce(bed->>'anchorUid','');
  -- A room needs a roof: a loose bed stands in none, whatever mark it still wears.
  room:=case when house<>'' then coalesce(bed->>'roomId','') else '' end;
  piece:=coalesce(bed->>'pieceId','');
  if room<>'' then
    select array_agg(t.id order by t.id collate "C"), bool_and(seed.doc_bool(t.doc->'roomShared',false)) into bed_ids, shared
      from public.lifetrees t
      where (t.id=bed_id or (anchor<>'' and t.doc->>'treeType'='BED' and coalesce(t.doc->>'anchorUid','')=anchor and coalesce(t.doc->>'lightHouseId','')=house))
        and coalesce(t.doc->>'roomId','')=room;
    if not shared then kind:='room'; return; end if;
  end if;
  if piece<>'' then
    -- Kin share the bed's home, so its roof decides whether their room mark is read at all.
    select array_agg(t.id order by t.id collate "C"), bool_and(seed.doc_bool(t.doc->'pieceShared',false)) into bed_ids, shared
      from public.lifetrees t
      where (t.id=bed_id or (anchor<>'' and t.doc->>'treeType'='BED' and coalesce(t.doc->>'anchorUid','')=anchor and coalesce(t.doc->>'lightHouseId','')=house))
        and coalesce(t.doc->>'pieceId','')=piece
        and (case when house<>'' then coalesce(t.doc->>'roomId','') else '' end)=room;
    if cardinality(bed_ids)>1 and not shared then kind:='piece'; return; end if;
  end if;
  kind:='bed'; bed_ids:=array[bed_id];
end;
$$;
revoke all on function seed.stay_unit(text) from public;

create or replace function seed.stays_occupancy_mirror() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare stay jsonb; stay_id text; bed_id text; unit record; asked text;
begin
  stay:=case when tg_op='DELETE' then null else new.doc end;
  stay_id:=coalesce(new.id,old.id); bed_id:=coalesce(stay->>'bedId',old.doc->>'bedId','');
  if bed_id='' then return null; end if;
  if stay is null or stay->>'status' is distinct from 'accepted' then
    -- Freed whole: every bed that holds this stay's nights.
    delete from public.lifetree_occupancy where id=stay_id;
    return null;
  end if;
  -- Already published for this very stay: an accepted stay is judged once.
  if exists(select 1 from public.lifetree_occupancy where lifetree_id=bed_id and id=stay_id) then return null; end if;
  if seed.uid() is null then
    -- No session wrote this (the crossing's import): accepted elsewhere, not judged again here.
    insert into public.lifetree_occupancy(lifetree_id,id,doc)
      values(bed_id,stay_id,jsonb_build_object('fromDate',stay->>'fromDate','toDate',stay->>'toDate','stayId',stay_id))
      on conflict(lifetree_id,id) do nothing;
    return null;
  end if;
  -- One acceptance at a time among a keeper's beds (a unit never crosses keepers), so two
  -- acceptances of one room, asked of different beds, wait for each other instead of locking
  -- the room's beds crosswise. Then the unit's own beds, in id order, against a bed's edit.
  perform pg_advisory_xact_lock(hashtextextended('stay:accept:'||coalesce(
    (select nullif(t.doc->>'anchorUid','') from public.lifetrees t where t.id=bed_id),bed_id),0));
  select * into unit from seed.stay_unit(bed_id);
  perform 1 from public.lifetrees where id=any(unit.bed_ids) order by id collate "C" for update;
  -- Never less than was asked: a bed, the piece around it, the room around that.
  asked:=case when stay->>'unit' in ('piece','room') then stay->>'unit' else 'bed' end;
  if (case unit.kind when 'room' then 2 when 'piece' then 1 else 0 end)<(case asked when 'room' then 2 when 'piece' then 1 else 0 end) then
    raise exception 'stay_unit_changed' using errcode='LS087'; end if;
  if exists(select 1 from public.lifetree_occupancy o where o.lifetree_id=any(unit.bed_ids) and o.id<>stay_id
    and o.doc->>'fromDate'<stay->>'toDate' and stay->>'fromDate'<o.doc->>'toDate') then
    raise exception 'stay_overlaps' using errcode='LS046'; end if;
  insert into public.lifetree_occupancy(lifetree_id,id,doc)
    select b,stay_id,jsonb_build_object('fromDate',stay->>'fromDate','toDate',stay->>'toDate','stayId',stay_id) from unnest(unit.bed_ids) b;
  return null;
end;
$$;

create or replace function seed.rule_stays(action text, doc_id text, parent text, old_doc jsonb, new_doc jsonb, changed text[], moment timestamptz) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
  select seed.uid() is not null and case
    when action in ('get','list','delete') then old_doc->>'uid'=seed.uid() or old_doc->>'hostUid'=seed.uid() or seed.is_staff()
    when action='create' then new_doc->>'uid'=seed.uid() and coalesce(new_doc->>'status','')='requested' and coalesce(new_doc->>'bedId','')<>''
      and jsonb_typeof(new_doc->'fromDate')='string' and jsonb_typeof(new_doc->'toDate')='string' and new_doc->>'fromDate'<new_doc->>'toDate'
      and (not (new_doc ? 'unit') or coalesce(new_doc->>'unit','') in ('piece','room'))
      and exists(select 1 from public.lifetrees b where b.id=new_doc->>'bedId' and b.doc->>'treeType'='BED' and coalesce(new_doc->>'hostUid','')=b.doc->>'anchorUid')
    when action='update' then (old_doc->>'hostUid'=seed.uid() or seed.is_staff())
      and seed.changed_only(changed,array['status','updatedAt']) and coalesce(new_doc->>'status','') in ('requested','accepted','declined')
    else false end;
$$;

-- A stay's nights are withdrawn from every bed by the stay's own id.
create index if not exists lifetree_occupancy_stay on public.lifetree_occupancy(id);

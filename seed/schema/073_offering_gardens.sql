-- AN OFFERING STANDS IN GARDENS, AND IS SHARED AT A LEVEL (ring 2026-12-08, the gardens;
-- src/domain/offeringGardens.ts). The origin's three laws, in the node's own terms:
--   · the garden door (firestore.rules offeringStandsByDoor)        → seed.offering_garden_command
--   · the members' read (canReadPulse, offeringGardenMembersRead)   → seed.can_read_pulse(text,jsonb)
--   · the statement's shape and who writes it (membersOfInShape, i2) → seed.rule_pulses
--
-- Guaranteed: an `offered_in` edge is made only here — a LISTING, by its author where the door
-- is open or the author is inside or keeps the door, or by a door keeper while the offering is
-- public; ended by the author, a door keeper or staff. A members-level offering is read by a
-- member of a garden only when the offering NAMES that garden (membersOf, at most three, the
-- author's own statement) AND stands there. Not guaranteed: that the edge is removed when the
-- offering is deleted (it stays; a door keeper or staff may clear it).

create function seed.offering_garden_command(command jsonb, new_lid text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); action text:=command->>'action'; source text:=command->>'from'; target text:=command->>'to';
  offering jsonb; community jsonb; author boolean; inside boolean; door_keeper boolean;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if jsonb_typeof(command) is distinct from 'object' or coalesce(action,'') not in ('link','unlink')
    or command->>'rel' is distinct from 'offered_in'
    or jsonb_typeof(command->'from') is distinct from 'string' or length(source) not between 1 and 128 or source ~ '[[:space:][:cntrl:]]'
    or jsonb_typeof(command->'to') is distinct from 'string' or length(target) not between 1 and 128 or target ~ '[[:space:][:cntrl:]]'
    or exists(select 1 from jsonb_object_keys(command) k where k not in ('action','from','rel','to'))
    or new_lid is null or new_lid !~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then raise exception 'Invalid command' using errcode='22023'; end if;
  -- The offering and the garden are held still: a change of level, of door or of a keeper's
  -- seat serializes with this act.
  select doc into offering from public.pulses where id=source for share;
  select doc into community from public.communities where id=target for share;
  author:=offering is not null and jsonb_typeof(offering->'authorId')='string' and offering->>'authorId'=actor;
  inside:=community is not null and (community->>'anchorUid'=actor
    or exists(select 1 from public.links where from_id=actor and rel='member' and to_id=target));
  door_keeper:=community is not null and (community->>'anchorUid'=actor
    or exists(select 1 from public.links where from_id=actor and rel in ('keeper','steward') and to_id=target));
  if action='link' then
    if offering is null or community is null or offering->>'type' is distinct from 'offering'
      or coalesce(offering->>'offeredToKind','') in ('tree','vision')
      or not coalesce((author and (coalesce(community->>'door','invite')='open' or inside or door_keeper))
        or (door_keeper and coalesce(offering->>'visibility','public')='public'),false)
      then raise exception 'Forbidden' using errcode='42501'; end if;
    insert into public.links(from_id,rel,to_id,lid,doc) values(source,'offered_in',target,new_lid,'{"type":"link"}') on conflict do nothing;
  else
    if not coalesce(author or door_keeper or seed.is_staff(),false) then raise exception 'Forbidden' using errcode='42501'; end if;
    delete from public.links where from_id=source and rel='offered_in' and to_id=target;
  end if;
  return jsonb_build_object('from',source,'rel','offered_in','to',target,'linked',action='link');
end;
$$;
revoke all on function seed.offering_garden_command(jsonb,text) from public;

-- THE MEMBERS' READ. The pulse names the gardens; each is asked: is the reader inside it, and
-- does the offering stand there? The reading needs the pulse's id (the edge starts at it), so
-- the gate gains a form that takes it; the form that knows only the document stays for the
-- callers that have no id, and answers as before.
create function seed.offering_garden_member(pulse_id text, pulse jsonb) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
  select seed.uid() is not null and pulse_id is not null and pulse->>'type'='offering'
    and jsonb_typeof(pulse->'membersOf')='array' and jsonb_array_length(pulse->'membersOf')<=3
    and exists(select 1 from jsonb_array_elements(pulse->'membersOf') g(garden)
      where jsonb_typeof(g.garden)='string' and seed.pulse_community_member(g.garden #>> '{}')
        and exists(select 1 from public.links l where l.from_id=pulse_id and l.rel='offered_in' and l.to_id=g.garden #>> '{}'));
$$;
revoke all on function seed.offering_garden_member(text,jsonb) from public;

create function seed.can_read_pulse(pulse_id text, pulse jsonb) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
  select coalesce(seed.can_read_pulse(pulse)
    or (not seed.pulse_addressed(pulse) and pulse->>'visibility'='community' and seed.offering_garden_member(pulse_id,pulse)),false);
$$;
revoke all on function seed.can_read_pulse(text,jsonb) from public;

drop policy pulses_visible on public.pulses;
create policy pulses_visible on public.pulses for select using(seed.can_read_pulse(id,doc));

-- THE STATEMENT'S SHAPE, AND WHO WRITES IT. The pulses' law of 051 stands whole under its own
-- name; this one speaks first. A read asks the gate that knows the id. A birth must carry the
-- statement in shape (only an offering names gardens). An edit that touches membersOf is the
-- author's (or staff's) on an offering not yet accepted — the same hand and the same season as
-- the offering's other words (i2) — and the rest of that edit is judged by the law of 051 as if
-- membersOf were not in it.
create function seed.members_of_in_shape(pulse jsonb) returns boolean
language sql immutable set search_path=pg_catalog as $$
  select not (pulse ? 'membersOf') or coalesce(pulse->>'type'='offering' and jsonb_typeof(pulse->'membersOf')='array'
    and jsonb_array_length(pulse->'membersOf')<=3
    and not exists(select 1 from jsonb_array_elements(pulse->'membersOf') g(garden)
      where jsonb_typeof(g.garden) is distinct from 'string' or g.garden #>> '{}'=''),false);
$$;
revoke all on function seed.members_of_in_shape(jsonb) from public;

alter function seed.rule_pulses(text,text,text,jsonb,jsonb,text[],timestamptz) rename to rule_pulses_051;
create function seed.rule_pulses(action text, doc_id text, parent text, old_doc jsonb, new_doc jsonb, changed text[], moment timestamptz) returns boolean
language plpgsql stable security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid();
begin
  case action
    when 'get','list' then return coalesce(seed.can_read_pulse(doc_id,old_doc),false);
    when 'create' then
      return coalesce(seed.members_of_in_shape(new_doc),false)
        and seed.rule_pulses_051(action,doc_id,parent,old_doc,new_doc,changed,moment);
    when 'update' then
      if 'membersOf'=any(changed) then
        return actor is not null and old_doc->>'type'='offering' and (seed.is_staff() or old_doc->>'authorId'=actor)
          and coalesce(old_doc->>'offeringStatus','open')<>'accepted'
          and coalesce(seed.members_of_in_shape(new_doc),false)
          and seed.rule_pulses_051(action,doc_id,parent,old_doc,new_doc,array_remove(changed,'membersOf'),moment);
      end if;
      -- The reading overlays (051's branch a) are gated by sight, and 051 asks the gate that
      -- does not know the id: a garden member's seen-mark is granted here, by the same sentence.
      return seed.rule_pulses_051(action,doc_id,parent,old_doc,new_doc,changed,moment)
        or coalesce(actor is not null and not seed.pulse_addressed(old_doc) and old_doc->>'visibility'='community'
          and seed.offering_garden_member(doc_id,old_doc)
          and seed.changed_only(changed,array['seenBy','aiInterpretation','updatedAt'])
          and (not seed.changed_any(changed,array['seenBy']) or seed.uid_list_append(old_doc->'seenBy',new_doc->'seenBy',actor)),false);
    else return seed.rule_pulses_051(action,doc_id,parent,old_doc,new_doc,changed,moment);
  end case;
end;
$$;
revoke all on function seed.rule_pulses(text,text,text,jsonb,jsonb,text[],timestamptz) from public;

-- One's own hand does not lay the edge down by the table's policy: an offering's id is its
-- author's to choose, and the edge has its own door (the command above).
-- …and `grounded_in` joins the list here (named and not mended in the ring of migration 072): a
-- ground starts at a VISION's id, which is its author's to choose, and the origin's rule has
-- always excepted it for that reason. A ground is released by its own command, never by this policy.
drop policy links_own_withdraw on public.links;
create policy links_own_withdraw on public.links for delete using (
  seed.uid() is not null and from_id=seed.uid()
  and rel not in ('keeper','invited_by','welcomed_by','party','collaborates_with',
    'recognises','shares_resources_with','accepts_coin_of','descends_from','held_for','offered_in','grounded_in')
  and not (rel in ('member','steward') and exists(select 1 from public.communities c where c.id=to_id))
);

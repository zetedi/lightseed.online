-- AN EVENT HELD FOR AN OFFERING (ring 2026-12-08, the link; src/domain/offeringEvent.ts
-- mayRecordHeldFor). The origin proves a batch: the event's birth and its `held_for` edge to the
-- offering in one write, by the hand that authors both (firestore.rules, heldForAtBirth). Here
-- the same pair is one function: the ordinary birth through the document door (seed.doc_write,
-- judged by seed.rule_pulses exactly as any standalone event is), then the edge — one
-- transaction, so either both stand or neither does.
--
-- Guaranteed: the edge is made only here, only with a birth (doc_write's create refuses an id
-- that already stands), only from an EVENT authored by the caller to an OFFERING authored by
-- the caller that is not withdrawn or declined; exactly one edge for one birth. The link command
-- (022/053) does not know the relation, so no hand makes or removes one afterwards. No field on
-- the event names the offering. Not guaranteed: that the edge is marked when an end is deleted —
-- it stays, and the faces pass over it.
create function seed.offering_event_birth(command jsonb, new_id text, link_lid text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); offering_id text:=command->>'heldFor'; offering jsonb; born jsonb;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if jsonb_typeof(command) is distinct from 'object'
    or command->>'action' is distinct from 'create' or command->>'collection' is distinct from 'pulses'
    or jsonb_typeof(command->'heldFor') is distinct from 'string'
    or length(offering_id) not between 1 and 128 or offering_id ~ '[[:space:][:cntrl:]]'
    or jsonb_typeof(command->'data') is distinct from 'object'
    or command->'data'->>'type' is distinct from 'event'
    or link_lid is null or link_lid !~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then raise exception 'Invalid command' using errcode='22023'; end if;
  -- The offering is held still while the gathering is born: a withdrawal or a decline
  -- serializes with this birth.
  select doc into offering from public.pulses where id=offering_id for share;
  if offering is null or offering->>'type' is distinct from 'offering'
    or jsonb_typeof(offering->'authorId') is distinct from 'string' or offering->>'authorId'<>actor
    or command->'data'->>'authorId' is distinct from actor
    or (coalesce(offering->>'offeredToKind','') in ('tree','vision')
      and coalesce(offering->>'offeringStatus','open') in ('withdrawn','declined'))
    then raise exception 'Forbidden' using errcode='42501'; end if;
  born:=seed.doc_write(command - 'heldFor', new_id);
  insert into public.links(from_id,rel,to_id,lid,doc) values(born->>'id','held_for',offering_id,link_lid,'{"type":"link"}');
  return born || jsonb_build_object('heldFor',offering_id);
end;
$$;
revoke all on function seed.offering_event_birth(jsonb,text,text) from public;

-- The record stands: one's own hand never lays it down (an event's id is its author's to
-- choose at birth, so an event named after its author must not open this door).
drop policy links_own_withdraw on public.links;
create policy links_own_withdraw on public.links for delete using (
  seed.uid() is not null and from_id=seed.uid()
  and rel not in ('keeper','invited_by','welcomed_by','party','collaborates_with',
    'recognises','shares_resources_with','accepts_coin_of','descends_from','held_for')
  and not (rel in ('member','steward') and exists(select 1 from public.communities c where c.id=to_id))
);

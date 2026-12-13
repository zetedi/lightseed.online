-- A BED WITH THE SIGNUP (ring 2026-12-13; domain/eventStay). A gathering may offer beds with its
-- signup — a switch on the event, `eventBeds` — and a stay may name the gathering it was asked
-- with (`eventId`, `eventTitle`). The origin's twins are firestore.rules: the event's edit
-- doors (f) and (f2), and the stays' create.
--
--   seed.rule_pulses_051        the document door's event edit names the switch among the
--                               event's own keys (the keeper's adoption carries it too);
--   seed.event_draft_context    the event command takes the switch, a boolean when it is
--                               there (the API of this ring always sends it; a draft without
--                               it — the API before — is still taken, and writes no switch);
--   seed.apply_event_write      the prepared content may carry it, and the record written is
--                               the one commanded;
--   seed.rule_stays             a stay's `eventId` (1 to 128 characters) and `eventTitle` (at
--                               most 240) are strings when they are there.
--
-- GUARANTEED: only a hand that may edit the gathering turns the switch, through either door;
-- a stay's naming of a gathering is two short strings, frozen with the rest of the stay (its
-- update moves the status alone).
--
-- NOT GUARANTEED: the document door holds the switch's KEY, not its value (the trust
-- eventMaxParticipants has there; the law reads it strictly, domain/eventStay offersBeds). No
-- line here asks that the gathering a stay names exists, offers beds or holds those nights, nor
-- that the guest's tree stands there, nor whether the title is the gathering's (the shell
-- writes one only for a public gathering): the name is the guest's word, as the note is, and
-- grants nothing — the bed's keeper answers every stay. Which beds the shell lists for a
-- gathering is the shell's law (domain/eventStay gatheringHouses), not a permission here.
--
-- Each function is rewritten from the catalog with exact replacements (as 079 and 081 did), so
-- its owner, its grants and every other line stay what they were. A replacement that does not
-- occur exactly once stops the migration.
do $$
declare mend record; source text;
begin
  for mend in select * from (values
    ('seed.rule_pulses_051(text,text,text,jsonb,jsonb,text[],timestamptz)'::regprocedure,
      E'''eventLocation'',''eventMaxParticipants'',''webLinks'',''visibility'',''updatedAt''];',
      E'''eventLocation'',''eventMaxParticipants'',''eventBeds'',''webLinks'',''visibility'',''updatedAt''];'),
    ('seed.event_draft_context(jsonb)'::regprocedure,
      E'''eventLocation'',''eventMaxParticipants'',''webLinks'',''visibility'',''communityId'',''paths''] <> ''{}''::jsonb',
      E'''eventLocation'',''eventMaxParticipants'',''eventBeds'',''webLinks'',''visibility'',''communityId'',''paths''] <> ''{}''::jsonb'),
    ('seed.event_draft_context(jsonb)'::regprocedure,
      E'    raise exception ''Invalid event capacity'' using errcode=''22023''; end if;\n',
      E'    raise exception ''Invalid event capacity'' using errcode=''22023''; end if;\n'
      || E'  if command ? ''eventBeds'' and jsonb_typeof(command->''eventBeds'') is distinct from ''boolean'' then\n'
      || E'    raise exception ''Invalid event draft'' using errcode=''22023''; end if;\n'),
    ('seed.apply_event_write(jsonb,jsonb,jsonb,text)'::regprocedure,
      E'''eventLocation'',''eventMaxParticipants'',''webLinks'',''visibility'',''imageUrl'',''imageUrls''] <> ''{}''::jsonb',
      E'''eventLocation'',''eventMaxParticipants'',''eventBeds'',''webLinks'',''visibility'',''imageUrl'',''imageUrls''] <> ''{}''::jsonb'),
    ('seed.apply_event_write(jsonb,jsonb,jsonb,text)'::regprocedure,
      E'or record->''eventMaxParticipants'' is distinct from command->''eventMaxParticipants''\n',
      E'or record->''eventMaxParticipants'' is distinct from command->''eventMaxParticipants''\n'
      || E'    or record->''eventBeds'' is distinct from command->''eventBeds''\n'),
    ('seed.rule_stays(text,text,text,jsonb,jsonb,text[],timestamptz)'::regprocedure,
      E'      and (not (new_doc ? ''unit'') or coalesce(new_doc->>''unit'','''') in (''piece'',''room''))\n',
      E'      and (not (new_doc ? ''unit'') or coalesce(new_doc->>''unit'','''') in (''piece'',''room''))\n'
      || E'      and (not (new_doc ? ''eventId'') or coalesce(jsonb_typeof(new_doc->''eventId'')=''string'' and length(new_doc->>''eventId'') between 1 and 128,false))\n'
      || E'      and (not (new_doc ? ''eventTitle'') or coalesce(jsonb_typeof(new_doc->''eventTitle'')=''string'' and length(new_doc->>''eventTitle'')<=240,false))\n')
  ) as m(fn,was,mended) loop
    source:=pg_catalog.pg_get_functiondef(mend.fn);
    if (length(source)-length(replace(source,mend.was,'')))/length(mend.was)<>1 then
      raise exception 'Migration 082: % does not hold the expected line exactly once', mend.fn; end if;
    execute replace(source,mend.was,mend.mended);
  end loop;
end;
$$;

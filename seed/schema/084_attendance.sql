-- A PERSON GOES TO A GATHERING (ring 2026-12-14; root/DECISIONS.md). Until this ring a TREE
-- participated in a gathering (`participant`, from the tree, 026); a tree does not travel to a
-- retreat, a being does — and the bed a being asks with the signup was always theirs (a stay is
-- bound to a uid). From here:
--   · `attends`, from a person to an event, is that person's own link (the link command learns
--     it): laid only to a gathering they may read (seed.can_read_pulse), laid down by them or by
--     staff, never laid for another;
--   · a tree's `participant` link no longer reaches a pulse (the participation command refuses
--     it while a pulse stands under that id, to staff too); a tree still stands with a vision,
--     and a community still invites a tree;
--   · the event circle gathers the former and the people who went; a circle formed from here
--     takes in no tree (one formed before keeps the trees it took in, as any community does);
--   · the participation that stood here moves to the trees' anchors, each person once per
--     gathering, the earliest moment kept; the trees' links to gatherings are taken away.
-- The origin's twins: firestore.rules (the attends clause, the participant refusal),
-- functions/src/circles.ts, scripts/attend-as-persons.mjs.
--
-- Each function is rewritten from the catalog with exact replacements (as 079, 081 and 082 did),
-- all of one function's at once, so its owner, its grants and every line this ring does not
-- name — 081's living-tree guard on the guardian door among them — stay what they were. A
-- replacement that does not occur exactly once stops the migration.

do $mend$
declare mend record; source text; pending regprocedure;
begin
  for mend in select * from (values
    ('seed.link_command(jsonb,text)'::regprocedure,
      $w$relation text:=command->>'rel'; target text:=command->>'to'; tree jsonb; house jsonb; covenant jsonb; allowed boolean:=false;$w$,
      $m$relation text:=command->>'rel'; target text:=command->>'to'; tree jsonb; house jsonb; covenant jsonb; event jsonb; allowed boolean:=false;$m$),
    ('seed.link_command(jsonb,text)'::regprocedure,
      $w$not in ('joined','guardian','observer','steward','rooted','shelters','party')$w$,
      $m$not in ('joined','attends','guardian','observer','steward','rooted','shelters','party')$m$),
    ('seed.link_command(jsonb,text)'::regprocedure,
      $w$relation not in ('joined','guardian','rooted','shelters','party')$w$,
      $m$relation not in ('joined','attends','guardian','rooted','shelters','party')$m$),
    ('seed.link_command(jsonb,text)'::regprocedure,
      $w$  if relation='joined' then
    allowed:=subject=actor;
$w$,
      $m$  if relation='joined' then
    allowed:=subject=actor;
  elsif relation='attends' then
    -- A PERSON GOES TO A GATHERING (ring 2026-12-14): one's own going, to an event one may read;
    -- laid down by its own hand, or by staff (as the origin's staff delete clause) — never laid
    -- for another, by staff neither.
    allowed:=subject=actor or (action='unlink' and seed.is_staff());
    if action='link' and allowed then
      select doc into event from public.pulses where id=target for share;
      allowed:=event is not null and event->>'type'='event' and seed.can_read_pulse(target,event);
    end if;
$m$),
    ('seed.participation_command(jsonb,text)'::regprocedure,
      $w$    if tree->>'treeType'='SECRET' then raise exception 'Forbidden' using errcode='42501'; end if;$w$,
      $m$    if tree->>'treeType'='SECRET' then raise exception 'Forbidden' using errcode='42501'; end if;
    -- A tree does not go to a gathering (ring 2026-12-14): a person does, through `attends`.
    if exists(select 1 from public.pulses where id=target) then raise exception 'Forbidden' using errcode='42501'; end if;$m$),
    ('seed.event_circle_context(text)'::regprocedure,
      $w$  root_id text; circle_id text; occurrences text[]; candidates text[]; trees jsonb; allowed boolean;$w$,
      $m$  root_id text; circle_id text; occurrences text[]; attendees jsonb; allowed boolean;$m$),
    ('seed.event_circle_context(text)'::regprocedure,
      $w$  candidates:=array(select distinct from_id from public.links where rel='participant' and to_id=any(occurrences));
  perform 1 from public.lifetrees where id=any(candidates) order by id collate "C" for share;
  perform 1 from public.links where from_id=any(candidates) and rel='participant' and to_id=any(occurrences) order by id collate "C" for share;
  select coalesce(jsonb_agg(t.doc || jsonb_build_object('id',t.id) order by t.id collate "C"),'[]'::jsonb) into trees
    from public.lifetrees t where t.id=any(candidates) and coalesce(t.doc->>'treeType','') not in ('BED','SECRET')
      and exists(select 1 from public.links where from_id=t.id and rel='participant' and to_id=any(occurrences));
  if jsonb_array_length(trees)=0 then raise exception 'event_circle_no_participants' using errcode='LS076'; end if;$w$,
      $m$  -- THE PEOPLE WHO WENT (ring 2026-12-14): every attends link to any occurrence, held still.
  perform 1 from public.links where rel='attends' and to_id=any(occurrences) order by id collate "C" for share;
  select coalesce(jsonb_agg(distinct from_id),'[]'::jsonb) into attendees
    from public.links where rel='attends' and to_id=any(occurrences);
  if jsonb_array_length(attendees)=0 then raise exception 'event_circle_no_participants' using errcode='LS076'; end if;$m$),
    ('seed.event_circle_context(text)'::regprocedure,
      $w$'isHand',true,'trees',trees,'community',community);$w$,
      $m$'isHand',true,'attendees',attendees,'community',community);$m$),
    ('seed.apply_event_circle(text,jsonb,jsonb)'::regprocedure,
      $w$declare context jsonb; circle_id text; root_id text; community jsonb; forming boolean; members text[]; tree_ids text[];$w$,
      $m$declare context jsonb; circle_id text; root_id text; community jsonb; forming boolean; members text[];$m$),
    ('seed.apply_event_circle(text,jsonb,jsonb)'::regprocedure,
      $w$    select seed.uid() as uid union all select value->>'anchorUid' from jsonb_array_elements(context->'trees') where jsonb_typeof(value->'anchorUid')='string' and value->>'anchorUid'<>''
  ) names);
  tree_ids:=array(select value->>'id' from jsonb_array_elements(context->'trees'));$w$,
      $m$    select seed.uid() as uid union all select value #>> '{}' from jsonb_array_elements(context->'attendees') where jsonb_typeof(value)='string' and value #>> '{}'<>''
  ) names);$m$),
    ('seed.apply_event_circle(text,jsonb,jsonb)'::regprocedure,
      $w$  if jsonb_array_length(edges)<>cardinality(members)+cardinality(tree_ids)$w$,
      $m$  if jsonb_array_length(edges)<>cardinality(members)$m$),
    ('seed.apply_event_circle(text,jsonb,jsonb)'::regprocedure,
      $w$      or not coalesce((edge->>'rel'='member' and edge->>'from'=any(members)) or (edge->>'rel'='participant' and edge->>'from'=any(tree_ids)),false) then$w$,
      $m$      or not coalesce(edge->>'rel'='member' and edge->>'from'=any(members),false) then$m$)
  ) as m(fn,was,mended) loop
    -- A function's mends land together: its body is checked when it is rewritten, and a
    -- declaration and the lines that read it change in one step.
    if pending is distinct from mend.fn then
      if pending is not null then execute source; end if;
      pending:=mend.fn; source:=pg_catalog.pg_get_functiondef(mend.fn);
    end if;
    if (length(source)-length(replace(source,mend.was,'')))/length(mend.was)<>1 then
      raise exception 'Migration 084: % does not hold the expected line exactly once', mend.fn; end if;
    source:=replace(source,mend.was,mend.mended);
  end loop;
  if pending is not null then execute source; end if;
end;
$mend$;

-- THE PARTICIPATION THAT STOOD: each tree's going becomes its anchor's, once per gathering.
-- A link never recorded whose hand laid it (any keeper could enlist the tree), so the anchor is
-- credited: for a moved link, the going is the anchor's by inheritance, not their own word.
create temporary table attends_moved as
  select distinct on (t.doc->>'anchorUid', l.to_id) t.doc->>'anchorUid' as from_id, l.to_id, l.created_at
    from public.links l join public.lifetrees t on t.id=l.from_id join public.pulses p on p.id=l.to_id
    where l.rel='participant' and p.doc->>'type'='event' and jsonb_typeof(t.doc->'anchorUid')='string' and t.doc->>'anchorUid'<>''
    order by t.doc->>'anchorUid', l.to_id, l.created_at;
delete from public.links l using public.pulses p where l.rel='participant' and l.to_id=p.id and p.doc->>'type'='event';
insert into public.links(from_id,rel,to_id,lid,doc,created_at)
  select from_id,'attends',to_id,seed.lid(),'{"type":"link"}',created_at from attends_moved
  on conflict do nothing;
drop table attends_moved;

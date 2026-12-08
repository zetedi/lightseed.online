-- THE NODE ATTESTS A CHARTER (ring 2026-12-08, the mark; src/domain/charterMark.ts
-- mayAttestCharter). The origin's law (firestore.rules nodeAttestsCharter,
-- charterAttestationInShape), in the node's own terms.
--
-- Guaranteed: an `attests_charter` edge is made only here — by a keeper (the anchor or a
-- keeper link; never a steward, never staff) of the community this database names as its
-- governing node (config/dataAuthority, by true name), about ANOTHER community here, carrying
-- the charter's two paper hashes in shape. An edge that stands is not written over: the word
-- is withdrawn and given again. Withdrawn by the issuer's keepers, or by staff as the mend.
-- WHICH COMMUNITY IS THE NODE'S: the one whose lid the custody statement names — and the only
-- one. A lid is written by a community's founder at birth and this soil enforces no uniqueness
-- of it among communities (seed.repair_lid_index reports twins), so a twin could wear the
-- node's name: while one exists the command refuses EVERY attestation, the true node's too,
-- until staff clear the twin. The origin proves the same thing by its server-written lid index.
-- Not guaranteed: that the hashes are the charter's — they are the issuer's statement, held in
-- shape. The edge grants nothing; the shell reads it to show the charter's mark as a badge.

create function seed.charter_attestation(command jsonb, new_lid text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare actor text:=seed.uid(); action text:=command->>'action'; source text:=command->>'from'; target text:=command->>'to';
  issuer jsonb; authority jsonb; keeps boolean;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if jsonb_typeof(command) is distinct from 'object' or coalesce(action,'') not in ('link','unlink')
    or command->>'rel' is distinct from 'attests_charter'
    or jsonb_typeof(command->'from') is distinct from 'string' or length(source) not between 1 and 128 or source ~ '[[:space:][:cntrl:]]'
    or jsonb_typeof(command->'to') is distinct from 'string' or length(target) not between 1 and 128 or target ~ '[[:space:][:cntrl:]]'
    or source=target
    or (action='link' and (exists(select 1 from jsonb_object_keys(command) k where k not in ('action','from','rel','to','genesisMd','linMd'))
      or jsonb_typeof(command->'genesisMd') is distinct from 'string' or command->>'genesisMd' !~ '^[0-9a-f]{64}$'
      or jsonb_typeof(command->'linMd') is distinct from 'string' or command->>'linMd' !~ '^[0-9a-f]{64}$'))
    or (action='unlink' and exists(select 1 from jsonb_object_keys(command) k where k not in ('action','from','rel','to')))
    or new_lid is null or new_lid !~ '^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then raise exception 'Invalid command' using errcode='22023'; end if;
  -- Both communities are held still, in one order: a keeper's departure serializes with this act.
  perform id from public.communities where id in (source,target) order by id collate "C" for share;
  select doc into issuer from public.communities where id=source;
  keeps:=issuer is not null and (issuer->>'anchorUid'=actor
    or exists(select 1 from public.links where from_id=actor and rel='keeper' and to_id=source));
  if action='link' then
    select doc into authority from public.config where id='dataAuthority';
    if not coalesce(keeps and exists(select 1 from public.communities where id=target)
        and authority->'version'='1'::jsonb and jsonb_typeof(authority->'nodeLid')='string' and authority->>'nodeLid'<>''
        and jsonb_typeof(issuer->'lid')='string' and issuer->>'lid'=authority->>'nodeLid'
        -- A community's lid is its founder's to write at birth, and this soil keeps no index of
        -- true names: while two communities carry the node's lid, neither speaks for the node.
        and not exists(select 1 from public.communities where id<>source and doc->>'lid'=authority->>'nodeLid')
        and not exists(select 1 from public.links where from_id=source and rel='attests_charter' and to_id=target),false)
      then raise exception 'Forbidden' using errcode='42501'; end if;
    insert into public.links(from_id,rel,to_id,lid,doc) values(source,'attests_charter',target,new_lid,
      jsonb_build_object('type','link','genesisMd',command->>'genesisMd','linMd',command->>'linMd'));
  else
    if not coalesce(keeps or seed.is_staff(),false) then raise exception 'Forbidden' using errcode='42501'; end if;
    delete from public.links where from_id=source and rel='attests_charter' and to_id=target;
  end if;
  return jsonb_build_object('from',source,'rel','attests_charter','to',target,'linked',action='link');
end;
$$;
revoke all on function seed.charter_attestation(jsonb,text) from public;

-- One's own hand does not lay the edge down by the table's policy: the word is withdrawn by
-- the command above (the origin's rule excepts it from the own-withdraw clause the same way).
drop policy links_own_withdraw on public.links;
create policy links_own_withdraw on public.links for delete using (
  seed.uid() is not null and from_id=seed.uid()
  and rel not in ('keeper','invited_by','welcomed_by','party','collaborates_with',
    'recognises','shares_resources_with','accepts_coin_of','descends_from','held_for','offered_in','grounded_in','attests_charter')
  and not (rel in ('member','steward') and exists(select 1 from public.communities c where c.id=to_id))
);

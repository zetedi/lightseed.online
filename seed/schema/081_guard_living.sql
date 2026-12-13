-- THE OPEN GUARDIAN DOOR ASKS WHETHER THE TREE LIVES (mend 2026-12-13). Until now a signed-in
-- being could make themself a guardian of a dissolved tree: seed.link_command (053) asked only
-- that the tree be neither private nor secret. A guardian has no power, but a dissolved tree's
-- circle is its history, and every other door that asks whether a tree lives already refused
-- (domain/dissolution). The origin's twin is firestore.rules openToGuarding; the one law both
-- follow is domain/guardianship treeTakesOpenGuard.
--
-- GUARANTEED: the link command lays no new guardian link on a dissolved tree, for any hand that
-- comes through it (403 `forbidden`, the answer a private tree already gives). A guardian of a
-- dissolved tree may still lay their guarding down, and its keepers may still take one back.
--
-- NOT GUARANTEED: a guardian link that already stands on a dissolved tree stays (it is not
-- found or removed here); the invitation's path was already closed by 078 and is not touched; an
-- operator's own statement on public.links is the operator's.
--
-- The function is rewritten from the catalog with one exact replacement (as 078 and 079 did), so
-- its owner, its grants and every other line stay what they were. A replacement that does not
-- occur exactly once stops the migration.
do $$
declare fn regprocedure:='seed.link_command(jsonb,text)'::regprocedure; source text; was text; mended text;
begin
  was:=E'        and coalesce(tree->>''visibility'',''public'')<>''private'';';
  mended:=E'        and coalesce(tree->>''visibility'',''public'')<>''private'' and not seed.tree_dissolved(tree);';
  source:=pg_catalog.pg_get_functiondef(fn);
  if (length(source)-length(replace(source,was,'')))/length(was)<>1 then
    raise exception 'Migration 081: % does not hold the expected line exactly once', fn; end if;
  execute replace(source,was,mended);
end;
$$;

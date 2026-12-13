import React, { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSession } from '../../contexts/SessionContext';
import { Icons } from '../ui/Icons';
import { Lifetree } from '../../types';
import { SectionTitle } from '../ui/SectionTitle';
import { ValidationBadge } from '../lifetree/ValidationBadge';
import { graphStore } from '../../services/store';
import type { TendedTree } from '@backend';
import { roleLabelKey } from '../../domain/treeCircle';
import { wateringSignOf, daysUntilWatering } from '../../domain/watering';
import { sustainingSeven, SUSTAINING_SEVEN, type GuardianEdge } from '../../domain/sustainingSeven';
import { isExplicitlyValidatedTree, daysUntilLapse } from '../../utils/validation';

import { Picture } from '../ui/Picture';
import { EmptyState } from '../ui/EmptyState';
import { dissolvedAtMsOf, chainHeightOf, readDissolvingIntent } from '../../domain/dissolution';
import { DissolutionAsks } from '../lifetree/TreeDissolution';
// THE END'S MARK IN A LIST (domain/dissolution): a dissolved tree says so, and one whose keepers
// have opened a dissolution says that. A living tree with no open intent wears nothing.
const DissolveChip: React.FC<{ tree: Lifetree }> = ({ tree }) => {
  const { t } = useLanguage();
  const dissolved = dissolvedAtMsOf(tree.dissolvedAt) !== null;
  if (!dissolved && readDissolvingIntent(tree.dissolving) === null) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600 [&>svg]:h-3 [&>svg]:w-3 dark:bg-slate-800 dark:text-slate-300">
      <Icons.Wind /> {t(dissolved ? 'dissolved_chip' : 'dissolving_chip')}
    </span>
  );
};
// THE DROPLET (2026-11-17): every tree on a watering schedule carries one in these lists, and it
// always opens that tree's Care. Thirsty, it is the solid theme button it has been; while the next
// watering is still ahead it is a quiet outline that says in how many days. No schedule, no droplet.
const WaterDroplet: React.FC<{ tree: Lifetree; onOpenCare: () => void }> = ({ tree, onOpenCare }) => {
  const { t } = useLanguage();
  const sign = wateringSignOf(tree);
  if (sign === 'none') return null;
  const thirsty = sign === 'thirsty';
  const label = thirsty ? t('needs_water_open_care') : t('water_next').replace('{n}', String(daysUntilWatering(tree)));
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={(e) => { e.stopPropagation(); onOpenCare(); }}
      className={`relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-110 active:scale-95 ${thirsty
        ? 'btn-theme text-white ring-2 ring-white/70 shadow-lg shadow-sky-900/30'
        : 'border border-sky-200 bg-white text-sky-400 hover:text-sky-600 dark:border-sky-900 dark:bg-slate-900 dark:text-sky-500'}`}
    >
      <Icons.Droplet size={18} />
    </button>
  );
};

// The caring/validation state lives in the shell — the hero badge derives from the same
// `caredIds`, so re-caring a tree here must re-light the badge up there immediately.
interface ProfileTreesProps {
  myTrees: Lifetree[];
  // Trees tended through the circle's caring layer (keeper/steward links) — not owned,
  // so they carry none of the owner's affordances (no delete, no default star, no seven).
  tendedTrees: TendedTree[];
  // The SECRET trees this being anchors (domain/secretTree): kept apart from myTrees — never the
  // default tree (no star), never validated (no badge), no part of the seven.
  secretTrees?: Lifetree[];
  // The trees this being anchored that have DISSOLVED (domain/dissolution): kept apart from
  // myTrees, each with its story — no star, no care, no delete.
  dissolvedTrees?: Lifetree[];
  guardedOnly: Lifetree[];
  // Mahameru — shown to everyone, last: The Original Tree.
  originalTree?: Lifetree | null;
  defaultTreeId?: string;
  onSetDefaultTree?: (treeId: string) => void;
  onViewTree: (tree: Lifetree, section?: string) => void;
  onDeleteTree: (treeId: string) => void;
  onPlant: () => void;
  allValidated: boolean;
  treesNeedingCare: Lifetree[];
  lapsedValidated: (tree: Lifetree) => boolean;
  fadingValidated: (tree: Lifetree) => boolean;
  caringId: string | null;
  onCare: (tree: Lifetree) => void;
}

// My Trees tab — planted trees (owned/stewarded) and trees guarded for others.
export const ProfileTrees: React.FC<ProfileTreesProps> = ({
  myTrees,
  tendedTrees,
  secretTrees = [],
  dissolvedTrees = [],
  guardedOnly,
  originalTree,
  defaultTreeId,
  onSetDefaultTree,
  onViewTree,
  onDeleteTree,
  onPlant,
  allValidated,
  treesNeedingCare,
  lapsedValidated,
  fadingValidated,
  caringId,
  onCare,
}) => {
  const { t } = useLanguage();

  // THE SUSTAINING SEVEN (domain/sustainingSeven) — the floor's face: seven planted trees,
  // each witnessed by a guardian besides the planter and cared for in its own rhythm. The
  // guardian edges load like the map's counts do: one links read, keyed on the tree ID SET
  // so unrelated re-renders don't refetch. Invited, never enforced: it measures, gates nothing.
  const { lightseed } = useSession();
  const viewerUid = lightseed?.uid;
  const [guardianEdges, setGuardianEdges] = useState<GuardianEdge[]>([]);
  // The seven's mobile accordion: closed by default so the first tree stays above the fold.
  const [sevenOpen, setSevenOpen] = useState(false);
  const treeIdsKey = useMemo(() => myTrees.map(tr => tr.id).sort().join(','), [myTrees]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clears edges before the async scoped read below
    if (!viewerUid || !treeIdsKey) { setGuardianEdges([]); return; }
    let alive = true;
    // Only the guardian links INTO my own trees — not the whole network-wide graph (Lumo's review,
    // 2026-07-20). One scoped read per tree (few); each is the tree's own incoming guardians.
    Promise.all(treeIdsKey.split(',').map(id =>
      graphStore.linksTo(id, 'guardian').then(links => links.map(l => ({ from: l.from, to: l.to }))).catch(() => [] as GuardianEdge[]),
    )).then(perTree => { if (alive) setGuardianEdges(perTree.flat()); });
    return () => { alive = false; };
  }, [viewerUid, treeIdsKey]);
  const seven = useMemo(
    () => (viewerUid ? sustainingSeven(myTrees, guardianEdges, viewerUid) : null),
    [myTrees, guardianEdges, viewerUid],
  );
  const sevenLacks = seven ? seven.standings.filter(s => !s.sustaining).slice(0, SUSTAINING_SEVEN) : [];

  return (
    <div className="space-y-8">
      {/* The yeses asked of this being (domain/dissolution): a tree they keep is dissolving, or
          another tree asks to dissolve into one of theirs. */}
      <DissolutionAsks onViewTree={onViewTree} />
      {/* Planted — trees you own and steward */}
      <div>
        <SectionTitle title={t('planted_trees')} sub={t('planted_trees_sub')} />

        {seven && (
          <div className="mb-4 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 dark:border-emerald-900 dark:bg-emerald-950/50">
            {/* On MOBILE the seven folds to one line (dots + name), an accordion handle, so the
                first tree stays visible right under it; on sm+ it is always open (the handle
                stops being a button). */}
            <button
              type="button"
              onClick={() => setSevenOpen(o => !o)}
              aria-expanded={sevenOpen}
              className="flex w-full flex-wrap items-center gap-3 text-left sm:pointer-events-none sm:cursor-default"
            >
              <div className="flex items-center gap-1.5" aria-label={t('seven_aria').replace('{n}', String(Math.min(seven.sustaining, seven.target))).replace('{target}', String(seven.target))}>
                {Array.from({ length: seven.target }, (_, i) => (
                  <span
                    key={i}
                    className={`h-3 w-3 rounded-full ${
                      i < seven.sustaining
                        ? 'bg-emerald-500'
                        : i < seven.planted
                          ? 'border-2 border-emerald-300 bg-white dark:bg-slate-900'
                          : 'border border-dashed border-slate-300 bg-transparent dark:border-slate-700'
                    }`}
                  />
                ))}
              </div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {t('seven_title')}
                <span className="ml-2 text-emerald-700 dark:text-emerald-300">{Math.min(seven.sustaining, seven.target)} / {seven.target}</span>
              </p>
              <span className={`ml-auto text-slate-400 transition-transform sm:hidden ${sevenOpen ? '-rotate-90' : 'rotate-90'}`}>
                <Icons.ChevronRight />
              </span>
            </button>
            <div className={`${sevenOpen ? '' : 'hidden'} sm:block`}>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              {seven.complete ? t('path_plantSeven_done') : t('path_plantSeven_desc')}
            </p>
            {!seven.complete && sevenLacks.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {sevenLacks.map(s => {
                  const lackTree = myTrees.find(tr => tr.id === s.treeId);
                  return (
                    <button
                      key={s.treeId}
                      type="button"
                      onClick={() => lackTree && onViewTree(lackTree, s.witnessed ? 'care' : 'circle')}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:bg-emerald-100 dark:bg-slate-900 dark:text-slate-300 dark:border-emerald-900"
                    >
                      <span className="max-w-[9rem] truncate font-bold">{s.name}</span>
                      <span className="text-slate-400">
                        {!s.witnessed && !s.caredFor ? t('seven_lack_both') : !s.witnessed ? t('seven_lack_witness') : t('seven_lack_water')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            </div>
          </div>
        )}
        {treesNeedingCare.length > 0 && (
          <div className="mb-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40">
            <span className="mt-0.5 text-amber-500"><Icons.Eye /></span>
            <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-200">{t('care_nudge')}</p>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {allValidated && (
            <div onClick={onPlant} className="border-2 border-dashed border-slate-300 rounded-lg p-4 flex flex-col items-center justify-center cursor-pointer hover:border-emerald-500 hover:bg-slate-50 min-h-[100px] text-slate-400 hover:text-emerald-600 transition-all group dark:border-slate-700">
              <div className="bg-slate-100 p-3 rounded-full group-hover:bg-emerald-100 transition-colors dark:bg-slate-800">
                <Icons.Tree />
              </div>
              <span className="font-bold mt-2 text-sm">{t('plant_new_tree')}</span>
            </div>
          )}

          {myTrees.length === 0 ? (
            !allValidated && <p className="text-slate-400 text-center py-10 col-span-full">{t('no_trees_yet')}</p>
          ) : (
            [...myTrees].sort((a: Lifetree, b: Lifetree) => (b.id === defaultTreeId ? 1 : 0) - (a.id === defaultTreeId ? 1 : 0)).map((tree: Lifetree) => (
              <div key={tree.id} onClick={() => onViewTree(tree)} className={`border rounded-lg p-4 hover:shadow-md cursor-pointer transition-all flex items-center justify-between group bg-white dark:bg-slate-900 ${defaultTreeId === tree.id ? 'border-amber-300 ring-1 ring-amber-100' : 'border-emerald-100 dark:border-emerald-900'}`}>
                <div className="flex items-center space-x-4">
                  <Picture size={480} src={tree.latestGrowthUrl || tree.imageUrl || '/seed.webp'} className="w-16 h-16 rounded object-cover bg-slate-100 dark:bg-slate-800" />
                  <div>
                    <h3 className="font-bold text-slate-800 flex items-center gap-1.5 dark:text-slate-100">
                      {tree.name}
                      {defaultTreeId === tree.id && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"><Icons.Star filled size={10} /> {t('default_chip')}</span>}
                    </h3>
                    <p className="flex items-center gap-2 text-xs text-slate-500">{t('chain_block_height')}: {tree.blockHeight} <DissolveChip tree={tree} /></p>
                    {isExplicitlyValidatedTree(tree) ? (
                      <div className="mt-1 flex items-center gap-2">
                        <ValidationBadge compact lapsed={lapsedValidated(tree)} />
                        <WaterDroplet tree={tree} onOpenCare={() => onViewTree(tree, 'care')} />
                        {(lapsedValidated(tree) || fadingValidated(tree)) && (
                          <button onClick={(e) => { e.stopPropagation(); onCare(tree); }} disabled={caringId === tree.id} className="rounded-full btn-theme px-3 py-1 text-[10px] font-bold text-white disabled:opacity-50">
                            {caringId === tree.id ? '…' : t('care')}
                          </button>
                        )}
                        {fadingValidated(tree) && !lapsedValidated(tree) && (
                          <span className="text-[10px] font-bold text-amber-600 dark:text-amber-300">{daysUntilLapse(tree)}d</span>
                        )}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-2"><span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full dark:bg-slate-800">{t('pending')}</span><WaterDroplet tree={tree} onOpenCare={() => onViewTree(tree, 'care')} /></span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {onSetDefaultTree && (
                    <button
                      onClick={(e) => { e.stopPropagation(); if (defaultTreeId !== tree.id) onSetDefaultTree(tree.id); }}
                      disabled={defaultTreeId === tree.id}
                      className={`p-2 rounded-full transition-colors ${defaultTreeId === tree.id ? 'text-amber-500 cursor-default' : 'text-slate-300 hover:text-amber-500 hover:bg-amber-50 opacity-0 group-hover:opacity-100'}`}
                      title={defaultTreeId === tree.id ? t('default_tree_title') : t('set_default_tree')}
                    >
                      <Icons.Star filled={defaultTreeId === tree.id} />
                    </button>
                  )}
                  {/* Delete is for a tree that was only an act (domain/dissolution): one with a
                      block beyond its birth dissolves, from its own page. The server judges the rest. */}
                  {chainHeightOf(tree.blockHeight) === 0 && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteTree(tree.id); }}
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                    title={t('delete_tree_title')}
                  >
                    <Icons.Trash />
                  </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Secret — the trees this being anchors for a few (domain/secretTree). Seen only by their
          circle; they root no one, so no star, no validation and no seven stand here. */}
      {secretTrees.length > 0 && (
        <div>
          <SectionTitle title={t('secret_trees')} sub={t('secret_trees_sub')} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {secretTrees.map((tree: Lifetree) => (
              <div key={tree.id} onClick={() => onViewTree(tree)} className="border border-violet-100 rounded-lg p-4 hover:shadow-md cursor-pointer transition-all flex items-center justify-between group bg-violet-50/30 dark:border-violet-900 dark:bg-violet-950/30">
                <div className="flex items-center space-x-4">
                  <Picture size={480} src={tree.latestGrowthUrl || tree.imageUrl || '/seed.webp'} className="w-16 h-16 rounded object-cover bg-slate-100 dark:bg-slate-800" />
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-slate-100">{tree.name}</h3>
                    <p className="text-xs text-slate-500">{t('chain_block_height')}: {tree.blockHeight}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span title={t('secret_tree_visibility')} className="inline-flex items-center gap-1 text-[10px] bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-bold [&>svg]:h-3.5 [&>svg]:w-3.5 dark:bg-violet-950/40 dark:text-violet-300"><Icons.Key /> {t('type_secret')}</span>
                      <WaterDroplet tree={tree} onOpenCare={() => onViewTree(tree, 'care')} />
                    </div>
                  </div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); onDeleteTree(tree.id); }}
                  className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                  title={t('delete_tree_title')}
                >
                  <Icons.Trash />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tended — the circle's caring layer: trees you co-own or steward without owning.
          The tree stays its keeper's, so no delete, star, or seven stands here. */}
      {tendedTrees.length > 0 && (
        <div>
          <SectionTitle title={t('tended_trees')} sub={t('tended_trees_sub')} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tendedTrees.map(({ tree, role }) => (
              <div key={tree.id} onClick={() => onViewTree(tree)} className="border border-emerald-100 rounded-lg p-4 hover:shadow-md cursor-pointer transition-all flex items-center justify-between group bg-emerald-50/30 dark:border-emerald-900 dark:bg-emerald-950/30">
                <div className="flex items-center space-x-4">
                  <Picture size={480} src={tree.latestGrowthUrl || tree.imageUrl || '/seed.webp'} className="w-16 h-16 rounded object-cover bg-slate-100 dark:bg-slate-800" />
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-slate-100">{tree.name}</h3>
                    <p className="text-xs text-slate-500">{t('chain_block_height')}: {tree.blockHeight}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold [&>svg]:h-3.5 [&>svg]:w-3.5 dark:bg-emerald-950/40 dark:text-emerald-300"><Icons.Venn /> {t(roleLabelKey(role))}</span>
                      <DissolveChip tree={tree} />
                      <WaterDroplet tree={tree} onOpenCare={() => onViewTree(tree, 'care')} />
                    </div>
                  </div>
                </div>
                {tree.status === 'DANGER' && (
                  <span className="bg-red-500 text-white px-2 py-0.5 rounded-full text-[9px] font-bold">{t('danger_badge')}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Guarded — trees you protect as a guardian (you don't own these) */}
      <div>
        <SectionTitle title={t('guarded_trees')} sub={t('guarded_trees_sub')} />
        {guardedOnly.length === 0 ? (
          <EmptyState icon={<Icons.Shield />} tone="sky" size="md" hint={t('guard_hint')}>{t('not_guarding')}</EmptyState>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {guardedOnly.map((tree: Lifetree) => (
              <div key={tree.id} onClick={() => onViewTree(tree)} className="border border-sky-100 rounded-lg p-4 hover:shadow-md cursor-pointer transition-all flex items-center justify-between group bg-sky-50/40 dark:border-sky-900 dark:bg-sky-950/40">
                <div className="flex items-center space-x-4">
                  <Picture size={480} src={tree.latestGrowthUrl || tree.imageUrl || '/seed.webp'} className="w-16 h-16 rounded object-cover bg-slate-100 dark:bg-slate-800" />
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-slate-100">{tree.name}</h3>
                    <p className="text-xs text-slate-500">{t('chain_block_height')}: {tree.blockHeight}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full font-bold dark:bg-sky-950/40 dark:text-sky-300"><Icons.Shield /> {t('role_guardian')}</span>
                      <DissolveChip tree={tree} />
                      <WaterDroplet tree={tree} onOpenCare={() => onViewTree(tree, 'care')} />
                    </div>
                  </div>
                </div>
                {tree.status === 'DANGER' && (
                  <span className="bg-red-500 text-white px-2 py-0.5 rounded-full text-[9px] font-bold">{t('danger_badge')}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dissolved — the trees this being anchored that have ended (domain/dissolution). Their
          faces and stories stay; nothing is worn, cared or deleted here. */}
      {dissolvedTrees.length > 0 && (
        <div>
          <SectionTitle title={t('dissolved_trees')} sub={t('dissolved_trees_sub')} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {dissolvedTrees.map((tree: Lifetree) => (
              <div key={tree.id} onClick={() => onViewTree(tree)} className="flex cursor-pointer items-center space-x-4 rounded-lg border border-slate-200 bg-slate-50 p-4 transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900/60">
                <Picture size={480} src={tree.latestGrowthUrl || tree.imageUrl || '/seed.webp'} className="h-16 w-16 rounded bg-slate-100 object-cover opacity-80 dark:bg-slate-800" />
                <div>
                  <h3 className="font-bold text-slate-700 dark:text-slate-200">{tree.name}</h3>
                  <p className="text-xs text-slate-500">{new Date(dissolvedAtMsOf(tree.dissolvedAt) ?? 0).toLocaleDateString(undefined, { dateStyle: 'long' })}</p>
                  <div className="mt-1"><DissolveChip tree={tree} /></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* The Original Tree — Mahameru, for everyone, last. */}
      {originalTree && (
        <div>
          <SectionTitle
            title={t('original_tree_title')}
            sub={t('original_tree_sub')}
          />
          <div
            onClick={() => onViewTree(originalTree)}
            role="button"
            aria-label={t('original_tree_open')}
            className="group flex cursor-pointer items-center gap-4 overflow-hidden rounded-2xl border border-amber-200/60 bg-[#04070f] p-4 shadow-lg transition-shadow hover:shadow-xl"
          >
            <Picture size={480} src={originalTree.latestGrowthUrl || originalTree.imageUrl || '/mahameru.svg'} alt="Mahameru"
                 className="h-16 w-16 shrink-0 rounded-full border-2 border-amber-300/70 object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-lg font-light tracking-wide text-amber-100">{originalTree.name || 'Mahameru'}</h3>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{t('sea_of_creation')}</p>
            </div>
            <Icons.ArrowRight size={18} className="shrink-0 text-amber-300/70" />
          </div>
        </div>
      )}
    </div>
  );
};

import { useEffect, useState } from 'react';
import type { Community } from '../../types';
import {
  PATTERNS, patternOf, patternsOffered, charterMarkShown, attestationVersion,
  type PatternId, type CharterHashes,
} from '../../domain/charterMark';
import { patternTile } from '../../domain/patternTile';
import { beingUrl } from '../../domain/beingLink';
import { useCharterStanding, useCharterAttesting, servedCharter } from '../../hooks/useCharterMark';
import { useSession } from '../../contexts/SessionContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { OutwardLink } from '../ui/OutwardLink';
import { SectionTitle } from '../ui/SectionTitle';
import { Switch } from '../ui/Switch';
import { showAlert } from '../ui/Dialog';

// THE PLACE'S PATTERN AND THE CHARTER'S MARK, AS FACES (ring 2026-12-08, the mark;
// domain/charterMark is the law, hooks/useCharterMark the hands). Three faces:
//   · PatternChoice — the Appearance tab: the ground's pattern, and whether to show the badge;
//   · CharterMarkBadge — the badge itself, a door to the community that attested;
//   · CharterAttestations — the Interbeing tab: the word received, and for the governing
//     node's community the words it has given and the hand that gives them.
// Nothing here grants: the picker offers only what the place may wear, and each soil's door
// decides every attestation.

// The seed of life — seven circles — as the mark's own small glyph.
export const YantraGlyph = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    {[0, 60, 120, 180, 240, 300].map(a => (
      <circle key={a} cx={12 + 4 * Math.cos((a * Math.PI) / 180)} cy={12 + 4 * Math.sin((a * Math.PI) / 180)} r="4" />
    ))}
  </svg>
);

const named = (text: string, name: string) => text.replace('{name}', name);

export const PatternChoice = ({ community, theme, pattern, onPatternChange, showMark, onShowMarkChange }: {
  community: Community;
  theme: { background?: string; mode?: string };
  // null = the keeper has not chosen; the picker shows what the place wears meanwhile.
  pattern: PatternId | null;
  onPatternChange: (value: PatternId) => void;
  showMark: boolean;
  onShowMarkChange: (value: boolean) => void;
}) => {
  const { t } = useLanguage();
  const { entitled, attestation, issuer, resolved } = useCharterStanding(community);
  const worn = patternOf({ pattern }, entitled);
  const ground = theme.background || '#ffffff';
  const dark = theme.mode === 'dark';
  const label: Record<PatternId, string> = { plain: t('pattern_plain'), leaf: t('pattern_leaf'), yantra: t('pattern_yantra') };
  const offered = patternsOffered(entitled);

  return (
    <div className="space-y-4 rounded-2xl border border-slate-100 bg-white p-4 dark:bg-slate-900 dark:border-slate-800">
      <div>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{t('pattern_title')}</p>
        <p className="text-xs text-slate-500">{t('pattern_note')}</p>
      </div>
      <div className="flex flex-wrap gap-3" role="radiogroup" aria-label={t('pattern_title')}>
        {PATTERNS.filter(p => offered.includes(p)).map(p => {
          const tile = patternTile(p, ground, dark);
          const chosen = resolved && worn === p;
          return (
            <button key={p} type="button" role="radio" aria-checked={chosen} disabled={!resolved} onClick={() => onPatternChange(p)}
              className={`w-28 overflow-hidden rounded-xl border-2 text-left transition-colors disabled:opacity-60 ${chosen ? 'border-emerald-500' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'}`}>
              <span className="block h-16 w-full" style={tile
                ? { backgroundColor: ground, backgroundImage: `url("${tile.image}")`, backgroundSize: tile.size, backgroundPosition: 'center' }
                : { backgroundColor: ground }} />
              <span className="block px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">{label[p]}</span>
            </button>
          );
        })}
      </div>
      {resolved && !entitled && <p className="text-xs text-slate-500">{t('pattern_yantra_note')}</p>}
      {/* The badge is offered only while an attestation stands; the choice to wear it is the community's. */}
      {attestation && issuer && (
        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{t('charter_mark_show')}</p>
            <p className="text-xs text-slate-500">{named(t('charter_mark_show_note'), issuer.name)}</p>
          </div>
          <Switch on={showMark} onChange={onShowMarkChange} />
        </div>
      )}
    </div>
  );
};

// The badge: shown only when the community chose it AND an attestation stands. A door to the
// community that attested — where every word it has given can be read.
export const CharterMarkBadge = ({ community, className }: { community: Community | null | undefined; className?: string }) => {
  const { t } = useLanguage();
  const wanted = community?.showCharterMark === true;
  const { attestation, issuer } = useCharterStanding(community, wanted);
  if (!community || !issuer || !charterMarkShown(community, attestation)) return null;
  const door = issuer.lid && issuer.domain ? beingUrl(issuer.lid, `https://${issuer.domain}`) : issuer.domain;
  const face = (
    <><YantraGlyph /> <span dir="auto">{named(t('charter_mark_badge'), issuer.name)}</span></>
  );
  const dress = className || 'inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-0.5 text-xs font-bold text-amber-200 hover:bg-amber-300/20';
  return door
    ? <OutwardLink href={door} title={named(t('charter_mark_badge_title'), issuer.name)} className={dress}>{face}</OutwardLink>
    : <span className={dress}>{face}</span>;
};

const versionTone = {
  current: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200',
  earlier: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200',
} as const;

export const CharterAttestations = ({ community, canManage }: { community: Community; canManage: boolean }) => {
  const { t } = useLanguage();
  const { lightseed } = useSession();
  const uid = lightseed?.uid;
  const standing = useCharterStanding(community);
  const attesting = useCharterAttesting(community, standing.isNode, uid, canManage);
  const [targetId, setTargetId] = useState('');
  // The charter as this shell serves it — to say whether the word received names today's text.
  const [served, setServed] = useState<CharterHashes | null>(null);
  const received = standing.attestation;
  useEffect(() => {
    if (!received) return;
    let alive = true;
    servedCharter().then(c => { if (alive) setServed(c); });
    return () => { alive = false; };
  }, [received]);

  if (!standing.isNode && !(received && standing.issuer)) return null;
  // The hand that may give: a keeper of the governing node's community (the hook offers only
  // the communities the law would accept; the soil's door decides).
  const mayGive = standing.isNode && !!uid && canManage;
  const versionChip = (version: 'current' | 'earlier' | 'unknown') => version === 'unknown' ? null : (
    <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${versionTone[version]}`}>
      {version === 'current' ? t('charter_version_current') : t('charter_version_earlier')}
    </span>
  );
  const said = (outcome: 'ok' | 'papers' | 'refused') => {
    if (outcome === 'papers') showAlert('err_charter_papers');
    if (outcome === 'refused') showAlert('err_charter_attest');
  };

  return (
    <div className="mt-10">
      <SectionTitle title={t('charter_title')} sub={t('charter_sub')} />
      {received && standing.issuer && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="flex min-w-0 items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <span className="shrink-0 text-amber-500"><YantraGlyph size={18} /></span>
            <span dir="auto">{named(t('charter_attested_by'), standing.issuer.name)}</span>
          </p>
          {versionChip(attestationVersion(received, served))}
        </div>
      )}
      {standing.isNode && (
        <div className="space-y-3">
          {mayGive && attesting.candidates.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <select value={targetId} onChange={e => setTargetId(e.target.value)} aria-label={t('charter_attest_choose')}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                <option value="">{t('charter_attest_choose')}</option>
                {attesting.candidates.map(c => <option key={c.id} value={c.id}>{c.name}{c.domain ? ` · ${c.domain}` : ''}</option>)}
              </select>
              <button type="button" disabled={!targetId || !!attesting.busy} className="btn-theme rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-50"
                onClick={async () => { said(await attesting.attest(targetId)); setTargetId(''); }}>
                {t('charter_attest_action')}
              </button>
            </div>
          )}
          {attesting.loaded && attesting.given.length === 0 && <p className="text-sm text-slate-500">{t('charter_attest_none')}</p>}
          {attesting.given.map(({ attestation, community: subject, version }) => (
            <div key={attestation.communityId} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="min-w-0 text-sm">
                <span dir="auto" className="font-bold text-slate-800 dark:text-slate-100">{subject?.name || attestation.communityId}</span>
                {subject?.domain && <span className="ml-2 font-mono text-[11px] text-slate-400">{subject.domain}</span>}
              </p>
              <span className="flex flex-wrap items-center gap-2">
                {versionChip(version)}
                {mayGive && version === 'earlier' && (
                  <button type="button" disabled={!!attesting.busy} onClick={async () => said(await attesting.renew(attestation.communityId))}
                    className="rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-slate-600 hover:border-emerald-400 hover:text-emerald-700 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300">
                    {t('charter_attest_renew')}
                  </button>
                )}
                {mayGive && (
                  <button type="button" disabled={!!attesting.busy}
                    onClick={async () => { if (!(await attesting.withdraw(attestation.communityId))) showAlert('err_charter_withdraw'); }}
                    className="rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-slate-600 hover:border-red-300 hover:text-red-600 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300">
                    {t('charter_attest_withdraw')}
                  </button>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

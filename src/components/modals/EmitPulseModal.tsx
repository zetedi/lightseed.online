
import React, { useId, useState, useEffect, useRef, FormEvent } from 'react';
import { showAlert } from "../ui/Dialog";
import { webLinksOf, type WebLink } from '../../domain/webLink';
import { WebLinksEditor, type WebLinkRow } from '../ui/WebLinksEditor';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSession } from '../../contexts/SessionContext';
import { speak } from '../../utils/translations';
import { Icons } from '../ui/Icons';
import { Modal, modalButton } from '../ui/Modal';
import { usePending } from '../../hooks/usePending';
import { ImageStrip } from '../ui/ImageStrip';
import { picturesToStore } from '../../domain/pictures';
import { Picture } from '../ui/Picture';
import { Pulse, Lightseed, Lifetree, Vision } from '../../types';
import { getMyVisions } from '@backend';
import { generateVisionImage } from '@backend/gemini';
import { ErrorNote } from '../ui/Field';

interface EmitPulseModalProps {
  lightseed: Lightseed | null;
  activeTree: Lifetree | null;
  matchCandidate: Pulse | null;
  // When set, grow THIS specific tree (e.g. opened from a tree's page) rather than the
  // user's active tree, and skip the tree/vision choice — it's a focused tree growth.
  targetTree?: Lifetree | null;
  // When set, grow THIS specific vision (opened from a vision's page) — skips the choice and
  // vision picker, going straight to the vision-growth details.
  targetVision?: Vision | null;
  onClose: () => void;
  onMint: (data: any) => Promise<void>;
  // Grow a vision — seals a CONTRIBUTION onto the VISION'S OWN chain (not the rooted tree).
  // The tree grows by caring (onMint → the tree's chain); the vision by contributions.
  onGrowVision?: (vision: Vision, data: { title?: string; body?: string; imageUrl?: string; imageUrls?: string[]; growthCategory?: string; webLinks?: WebLink[] }) => Promise<void>;
  onProposeAlignment: (data: any) => Promise<void>;
  // Fired after a tree growth mints, so the caller can refresh the tree's latest image.
  onGrown?: (treeId: string, imageUrl?: string) => void;
  uploading: boolean;
  handleImageUpload: (file: File, path: string) => Promise<string>;
  uploadBase64Image: (base64: string, path: string) => Promise<string>;
}

type GrowthKind = 'tree' | 'vision';

// A large, image-backed choice card (mirrors the plant-tree modal's first step).
const GrowthCard = ({ onClick, disabled, image, icon, title, desc, note, gradient }: {
  onClick: () => void; disabled?: boolean; image?: string; icon: React.ReactNode;
  title: string; desc: string; note?: string; gradient: string;
}) => (
  <button
    type="button"
    onClick={disabled ? undefined : onClick}
    disabled={disabled}
    className={`group relative min-h-[150px] overflow-hidden rounded-2xl border border-white/10 text-left shadow-lg transition-transform ${disabled ? 'cursor-not-allowed opacity-60' : 'hover:scale-[1.02]'}`}
  >
    {image
      ? <Picture src={image} alt={title} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
      : <div className={`absolute inset-0 bg-gradient-to-br ${gradient}`} />}
    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/10" />
    <div className="relative flex h-full flex-col justify-end p-4 text-white">
      <span className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 backdrop-blur dark:bg-slate-900/15">{icon}</span>
      <div className="text-sm font-bold uppercase tracking-widest">{title}</div>
      <div className="mt-1 text-xs opacity-80">{desc}</div>
      {note && <div className="mt-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-300">{note}</div>}
    </div>
  </button>
);

// One snap-page of the walkthrough.
const Page: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="w-full shrink-0 snap-center px-0.5">{children}</div>
);

export const EmitPulseModal: React.FC<EmitPulseModalProps> = ({
  lightseed,
  activeTree,
  matchCandidate,
  targetTree = null,
  targetVision,
  onClose,
  onMint,
  onGrowVision,
  onProposeAlignment,
  onGrown,
  uploading,
  handleImageUpload,
  uploadBase64Image
}) => {
  const { t } = useLanguage();
  const { nameAs } = useSession();
  // The tree being grown: the explicit target (from its page) or the active tree.
  const growthTree = targetTree || activeTree;
  // A focused target (tree OR vision) jumps straight to its growth; otherwise ask what's growing.
  const [growthKind, setGrowthKind] = useState<GrowthKind | null>(targetTree ? 'tree' : targetVision ? 'vision' : null);
  const [myVisions, setMyVisions] = useState<Vision[]>([]);
  const [selectedVision, setSelectedVision] = useState<Vision | null>(targetVision ?? null);
  const [growthCategory, setGrowthCategory] = useState<string>('');
  const [pulseTitle, setPulseTitle] = useState('');
  const [pulseBody, setPulseBody] = useState('');
  const [linkRows, setLinkRows] = useState<WebLinkRow[]>([]);
  // The growth's pictures, in the author's order (domain/pictures): the first is the face — the
  // one a card wears and the one that becomes the tree's latestGrowthUrl.
  const [pulseImages, setPulseImages] = useState<string[]>(targetVision?.imageUrl ? [targetVision.imageUrl] : []);
  const pulseImageUrl = pulseImages[0] || '';
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  // The alignment form's id (its send sits in the modal's pinned row), and what the hand has
  // written: the words, the doors, the category, and a tree growth's photographs (a vision's own
  // picture, chosen with it, is no change the hand made).
  const alignFormId = useId();
  const pending = usePending({ pulseTitle, pulseBody, linkRows, growthCategory, photos: growthKind === 'tree' ? pulseImages : [] });

  // The walkthrough is a horizontal scroll-snap track. A focused target (tree or vision) skips the
  // "what's growing?" choice, so its pages are [subject, details]; otherwise [choice, subject, details].
  const pageKeys: Array<'choice' | 'subject' | 'details'> = (targetTree || targetVision)
    ? ['subject', 'details'] : ['choice', 'subject', 'details'];
  const trackRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const goToStep = (n: number) => {
    const el = trackRef.current; if (!el) return;
    el.scrollTo({ left: Math.max(0, Math.min(n, pageKeys.length - 1)) * el.clientWidth, behavior: 'smooth' });
  };
  const onTrackScroll = () => {
    const el = trackRef.current; if (!el) return;
    setStep(Math.round(el.scrollLeft / el.clientWidth));
  };

  useEffect(() => {
    if (lightseed?.uid) getMyVisions(lightseed.uid).then(setMyVisions).catch(() => {});
  }, [lightseed?.uid]);

  const treeImage = growthTree?.latestGrowthUrl || growthTree?.imageUrl || '';

  const chooseTree = () => { setGrowthKind('tree'); setPulseImages([]); goToStep(1); };
  const chooseVision = () => {
    setGrowthKind('vision');
    if (myVisions.length === 1) pickVision(myVisions[0]);
    goToStep(1);
  };
  const pickVision = (v: Vision) => { setSelectedVision(v); setPulseImages(v.imageUrl ? [v.imageUrl] : []); };

  const handleGenerate = async () => {
    if (!selectedVision || generating) return;
    setGenError(null);
    setGenerating(true);
    try {
      const prompt = `${selectedVision.title}. ${pulseBody}`.trim();
      const img = await generateVisionImage(prompt);
      // A generated picture takes the face and replaces an earlier generation; uploads stay.
      if (img) setPulseImages(prev => [img, ...prev.filter(u => !u.startsWith('data:'))]);
      else setGenError('err_image_gen');
    } catch (e: any) {
      // Inline (the old showAlert appeared *behind* the modal).
      setGenError(e?.message || 'err_image_gen');
    } finally {
      setGenerating(false);
    }
  };

  const inviteTree = () => showAlert('grow_invite_soon');

  const handleMint = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!lightseed || isSubmitting) return;

    // A tree growth seals onto the tree's chain; a vision growth is a CONTRIBUTION sealed onto
    // the VISION'S OWN chain — the twins diverge, each keeping its own ledger.
    if (growthKind === 'vision' && !selectedVision) { showAlert('pick_vision_first'); return; }
    if (growthKind === 'tree' && !growthTree?.id) { showAlert('plant_before_growth'); return; }

    setIsSubmitting(true);
    try {
      // The doors a growth carries outward — the same law on either chain.
      const doors = webLinksOf(linkRows);
      if (doors.problem) { showAlert(speak(doors.problem)); setIsSubmitting(false); return; }
      const webLinks = doors.links.length ? { webLinks: doors.links } : {};
      // A generated picture is still bytes in the page: store each before the seal.
      const stored = picturesToStore(await Promise.all(pulseImages.map((u, i) =>
        u.startsWith('data:') ? uploadBase64Image(u, `users/${lightseed.uid}/pulses/ai/${Date.now()}-${i}`) : Promise.resolve(u))));
      const finalImageUrl = stored.imageUrl;
      const manyImages = stored.imageUrls.length > 1 ? { imageUrls: stored.imageUrls } : {};

      if (growthKind === 'vision' && selectedVision) {
        // Seal the contribution onto the vision's own chain (growVision), not the rooted tree.
        if (!onGrowVision) throw new Error('err_grow_unavailable');
        await onGrowVision(selectedVision, {
          title: pulseTitle.trim() || undefined,
          body: pulseBody,
          imageUrl: finalImageUrl || undefined,
          ...manyImages,
          growthCategory: growthCategory || undefined,
          ...webLinks,
        });
        onClose();
        return;
      }

      // Tree growth — sealed onto the tree's chain via onMint (unchanged).
      const lifetreeId = growthTree?.id || '';
      await onMint({
        lifetreeId,
        type: 'tree_growth',
        title: pulseTitle.trim() || t('growth_of').replace('{name}', growthTree?.name || t('the_tree')),
        body: pulseBody,
        imageUrl: finalImageUrl,
        ...manyImages,
        ...webLinks,
        authorId: lightseed.uid,
        authorName: nameAs(growthTree?.name) || t('someone'),
        authorPhoto: lightseed.photoURL || undefined,
      });
      // Let the caller refresh the tree's latest image / chain after a tree growth.
      onGrown?.(lifetreeId, finalImageUrl || undefined);
      onClose();
    } catch (e: any) {
      showAlert(e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAlignment = async (e: FormEvent) => {
    e.preventDefault();
    if (!lightseed || !activeTree || !matchCandidate || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onProposeAlignment({
        initiatorPulseId: "PENDING_CREATION",
        initiatorTreeId: activeTree.id,
        initiatorUid: lightseed.uid,
        targetPulseId: matchCandidate.id,
        targetTreeId: matchCandidate.lifetreeId,
        targetUid: matchCandidate.authorId
      });
      showAlert('alignment_proposed');
      onClose();
    } catch (e: any) {
      showAlert(e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Can the current page advance? (choice needs a kind; subject needs its subject ready.)
  const currentKey = pageKeys[step];
  const canAdvance = currentKey === 'choice' ? growthKind !== null
    : currentKey === 'subject' ? (growthKind === 'tree' ? !!(pulseImageUrl || treeImage) : !!selectedVision)
    : true;
  const isLast = step === pageKeys.length - 1;

  // THE PINNED ROW (ui/Modal footer): the walkthrough's back · dots · next, and the mint on its
  // last page; the alignment's send names its form.
  const footer = matchCandidate ? (
    <button type="submit" form={alignFormId} disabled={isSubmitting} className={modalButton('primary', { extra: 'uppercase tracking-wider' })}>
      {isSubmitting ? t('minting') : t('send_request')}
    </button>
  ) : (
    <div className="flex flex-col gap-3">
      {isLast && (
        <button
          type="button"
          onClick={() => handleMint()}
          disabled={uploading || isSubmitting || (growthKind === 'tree' && !pulseImageUrl && !treeImage) || (growthKind === 'vision' && !selectedVision)}
          className={modalButton('primary', { extra: 'uppercase tracking-wider' })}
        >
          <Icons.Stamp />
          <span>{isSubmitting ? t('minting') : t('mint')}</span>
        </button>
      )}
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={() => goToStep(step - 1)} disabled={step === 0}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 transition-colors hover:text-slate-800 disabled:opacity-30">
          <Icons.ArrowLeft /> <span>{t('back')}</span>
        </button>
        <div className="flex items-center gap-1.5">
          {pageKeys.map((_, n) => (
            <span key={n} className={`h-1.5 rounded-full transition-all ${n === step ? 'w-5 bg-emerald-600' : 'w-1.5 bg-slate-200 dark:bg-slate-800'}`} />
          ))}
        </div>
        {isLast ? (
          <span className="w-12" />
        ) : (
          <button type="button" onClick={() => goToStep(step + 1)} disabled={!canAdvance}
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 transition-colors hover:text-emerald-900 disabled:opacity-30 dark:text-emerald-300">
            <span>{t('next')}</span> <Icons.ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );

  const uploadImage = (file: File) => handleImageUpload(file, `users/${lightseed?.uid}/pulses/${Date.now()}`).then(url => setPulseImages(prev => [...prev, url]));

  return (
    <Modal title={matchCandidate ? t('propose_alignment') : (targetTree ? t('grow_name').replace('{name}', (targetTree as Lifetree).name) : (targetVision ? t('grow_name').replace('{name}', targetVision.title) : t('emit_pulse')))} onClose={onClose}
      // The unsaved-changes question never mints: a seal is pressed on its own button, so the
      // question offers only Discard and Keep editing.
      footer={footer} pending={pending}>
      {matchCandidate ? (
        <form id={alignFormId} onSubmit={handleAlignment} className="flex flex-col gap-4">
          <div className="bg-sky-50 p-4 rounded text-sky-800 dark:bg-sky-950/40 dark:text-sky-200">
            {t('alignment_with')} <strong>{matchCandidate.title}</strong>.
            <br /><span className="text-xs">{t('alignment_request_desc')}</span>
          </div>
        </form>
      ) : (
        <div>
          {/* The scrollable, page-by-page walkthrough. Swipe or use the buttons below. */}
          <div ref={trackRef} onScroll={onTrackScroll} className="flex snap-x snap-mandatory overflow-x-auto scroll-hide-bar">
            {pageKeys.map(key => {
              if (key === 'choice') return (
                <Page key="choice">
                  <p className="mb-3 text-center text-sm text-slate-500">{t('pulse_what_growing')}</p>
                  <div className="grid grid-cols-1 gap-3">
                    {/* Vision growth on top. */}
                    <GrowthCard
                      onClick={chooseVision}
                      disabled={myVisions.length === 0}
                      image={myVisions[0]?.imageUrl}
                      gradient="from-amber-500 to-purple-700"
                      icon={<Icons.Intelligence />}
                      title={t('vision_growth')}
                      desc={t('vision_growth_desc')}
                      note={myVisions.length === 0 ? t('create_vision_first') : undefined}
                    />
                    <GrowthCard
                      onClick={chooseTree}
                      disabled={!activeTree}
                      image={treeImage}
                      gradient="from-emerald-500 to-emerald-800"
                      icon={<Icons.Tree />}
                      title={t('tree_growth')}
                      desc={t('tree_growth_desc')}
                      note={!activeTree ? t('plant_lifetree_first') : undefined}
                    />
                  </div>
                </Page>
              );

              if (key === 'subject') return (
                <Page key="subject">
                  {growthKind === 'tree' || (!growthKind && targetTree) ? (
                    <div className="space-y-3">
                      <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-emerald-200 bg-slate-100 dark:bg-slate-800 dark:border-emerald-900">
                        {(pulseImageUrl || treeImage)
                          ? <Picture src={pulseImageUrl || treeImage} alt={growthTree?.name} className="h-full w-full object-cover" />
                          : <div className="flex h-full items-center justify-center text-slate-300"><Icons.Tree /></div>}
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3"><p className="truncate text-sm font-bold text-white drop-shadow">{growthTree?.name}</p></div>
                      </div>
                      {/* The growth's pictures, arranged by hand — the first is its face (ui/ImageStrip). */}
                      <ImageStrip images={pulseImages} onChange={setPulseImages} onAdd={uploadImage} uploading={uploading} cover />
                      <p className="text-xs leading-relaxed text-emerald-800/80">{t('growth_photo_note')}</p>
                    </div>
                  ) : growthKind === 'vision' ? (
                    <div className="space-y-3">
                      {/* Large selected vision, above the filmstrip. */}
                      <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:bg-slate-800 dark:border-slate-700">
                        {pulseImageUrl
                          ? <Picture src={pulseImageUrl} alt={selectedVision?.title} className="h-full w-full object-cover" />
                          : <div className="flex h-full flex-col items-center justify-center gap-1.5 text-slate-400"><Icons.Eye /><span className="text-xs">{selectedVision ? t('no_image_generate_upload') : t('pick_vision_below')}</span></div>}
                        {selectedVision && <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3"><p className="truncate text-sm font-bold text-white drop-shadow">{selectedVision.title}</p></div>}
                      </div>

                      {/* Generate (Gemini) or upload the growth image — two equal-sized buttons. */}
                      {selectedVision && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <button type="button" onClick={handleGenerate} disabled={generating} className="inline-flex items-center justify-center gap-1.5 rounded-full bg-slate-900 px-3 py-2.5 text-xs font-bold text-amber-300 transition-colors hover:bg-slate-800 disabled:opacity-50">
                              {generating ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-amber-300/40 border-t-amber-300" /> : <Icons.Intelligence size={16} />}
                              <span>{generating ? t('generating') : (pulseImageUrl ? t('regenerate') : t('generate'))}</span>
                            </button>
                            <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700">
                              <Icons.Image size={16} /> <span>{uploading ? t('uploading') : t('upload')}</span>
                              <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={e => { const f = e.target.files?.[0]; if (f) uploadImage(f); }} />
                            </label>
                          </div>
                          {genError && <ErrorNote>{speak(genError)}</ErrorNote>}
                          {/* Several pictures: arrange them, the first is the face (ui/ImageStrip). */}
                          {pulseImages.length > 0 && <ImageStrip images={pulseImages} onChange={setPulseImages} cover />}
                        </div>
                      )}

                      {/* Filmstrip of visions. */}
                      <div>
                        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">{t('your_visions')}</p>
                        <div className="flex gap-2 overflow-x-auto pb-1 scroll-hide-bar">
                          {myVisions.map(v => (
                            <button key={v.id} type="button" onClick={() => pickVision(v)} title={v.title}
                              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${selectedVision?.id === v.id ? 'border-emerald-500 ring-2 ring-emerald-200' : 'border-transparent opacity-80 hover:opacity-100'}`}>
                              {v.imageUrl
                                ? <Picture src={v.imageUrl} alt={v.title} className="h-full w-full object-cover" />
                                : <span className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-300 dark:bg-slate-800"><Icons.Eye /></span>}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Growth category + invite a tree (future smart contract). */}
                      <div className="flex flex-wrap gap-2">
                        {/* The stored category stays the English word (a data value); only its face speaks. */}
                        {([['Inspiration', 'inspiration'], ['Funding', 'funding'], ['Collaboration', 'collaboration'], ['Other', 'other']] as const).map(([c, label]) => (
                          <button key={c} type="button" onClick={() => setGrowthCategory(c)} className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${growthCategory === c ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'}`}>{t(label)}</button>
                        ))}
                      </div>
                      <button type="button" onClick={inviteTree} className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-emerald-300 px-3 py-2 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50 dark:text-emerald-300">
                        <Icons.Tree /> <span>{t('grow_invite_tree')}</span>
                      </button>
                    </div>
                  ) : (
                    <p className="py-12 text-center text-sm text-slate-400">{t('choose_growing_first')}</p>
                  )}
                </Page>
              );

              return (
                <Page key="details">
                  <div className="space-y-3">
                    <input dir="auto" className="block w-full rounded border p-2" placeholder={growthKind === 'tree' ? t('caption_optional') : t('title')} value={pulseTitle} onChange={e => setPulseTitle(e.target.value)} />
                    <textarea
                      dir="auto"
                      className="block min-h-24 w-full rounded border p-2"
                      placeholder={growthKind === 'vision' ? t('vision_growth_body_ph') : t('body_optional')}
                      value={pulseBody}
                      onChange={e => setPulseBody(e.target.value)}
                    />
                    <WebLinksEditor rows={linkRows} onChange={setLinkRows} fieldClassName="h-10 w-full rounded border p-2 text-sm" />
                  </div>
                </Page>
              );
            })}
          </div>

        </div>
      )}
    </Modal>
  );
};

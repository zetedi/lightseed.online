
import React, { useId, useState, FormEvent } from 'react';
import { showAlert } from "../ui/Dialog";
import { normalizeWebLink, webLinkProblem } from '../../domain/webLink';
import { useLanguage } from '../../contexts/LanguageContext';
import { Icons } from '../ui/Icons';
import { Modal, modalButton, submitForm } from '../ui/Modal';
import { usePending } from '../../hooks/usePending';
import { ImageStrip } from '../ui/ImageStrip';
import { picturesToStore } from '../../domain/pictures';
import { AutocompleteInput } from '../ui/AutocompleteInput';
import { Lightseed, Lifetree } from '../../types';
import { generateVisionImage } from '@backend/gemini';
import { checkAndIncrementAiUsage, acceptGround } from '@backend';
import { speak } from '../../utils/translations';
import { ErrorNote } from '../ui/Field';

interface CreateVisionModalProps {
  lightseed: Lightseed | null;
  // GROWN FROM A TREE (ring 2026-11-17): when the form was opened from a tree's page by one of
  // its carers, the newborn vision is grounded there in the same breath. Opened anywhere else, a
  // vision is born with no tree, seeking ground.
  groundIn?: Lifetree | null;
  onClose: () => void;
  // Returns the newborn vision's id, so it can be grounded.
  onCreate: (data: any) => Promise<string>;
  uploading: boolean;
  handleImageUpload: (file: File, path: string) => Promise<string>;
  uploadBase64Image: (base64: string, path: string) => Promise<string>;
}

export const CreateVisionModal: React.FC<CreateVisionModalProps> = ({
  lightseed,
  groundIn = null,
  onClose,
  onCreate,
  uploading,
  handleImageUpload,
  uploadBase64Image
}) => {
  const { t } = useLanguage();
  const [visionTitle, setVisionTitle] = useState('');
  const [visionBody, setVisionBody] = useState('');
  const [visionLink, setVisionLink] = useState('');
  // The vision's pictures, in the author's order (domain/pictures): the first is its face.
  const [visionImages, setVisionImages] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<'public' | 'node' | 'private'>('public');
  // The community/site domain this vision links to. (Its tree, if any, is a ground: a link the
  // server mints — domain/grounding — never a field on the vision.)
  const [visionDomain, setVisionDomain] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localUploading, setLocalUploading] = useState(false);
  // Inline (a showAlert here appears BEHIND the modal, so the reason was invisible).
  const [genError, setGenError] = useState<string | null>(null);
  // The form's id (its submit sits in the modal's pinned row), and what it held when it opened.
  const formId = useId();
  const pending = usePending({ visionTitle, visionBody, visionLink, visionImages, visibility, visionDomain });

  const handleGenerateImage = async () => {
    setGenError(null);
    if (!visionBody) { setGenError('vision_desc_first'); return; }
    setLocalUploading(true);
    try {
        const allowed = await checkAndIncrementAiUsage('image');
        if (!allowed) { setGenError(t('ai_login_required')); return; }

        const url = await generateVisionImage(visionBody);
        // A generated picture takes the face and replaces an earlier generation; uploads stay.
        if (url) setVisionImages(prev => [url, ...prev.filter(u => !u.startsWith('data:'))]);
        else setGenError('err_ai_no_image');
    } catch (e: any) {
         setGenError(e?.message || t('daily_limit_image'));
    } finally { setLocalUploading(false); }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!lightseed || isSubmitting) return;
    setIsSubmitting(true);

    try {
        // A generated picture is still bytes in the page: store each before the vision is born.
        const stored = picturesToStore(await Promise.all(visionImages.map((u, i) =>
            u.startsWith('data:') ? uploadBase64Image(u, `users/${lightseed.uid}/visions/ai/${Date.now()}-${i}`) : Promise.resolve(u))));

        // What is stored is what will be followed (domain/webLink): a bare host gains its
        // scheme here, once, rather than every screen guessing later.
        const linkProblem = webLinkProblem(visionLink);
        if (linkProblem) { showAlert(linkProblem); setIsSubmitting(false); return; }
        const visionId = await onCreate({
            authorId: lightseed.uid,
            title: visionTitle,
            body: visionBody,
            link: normalizeWebLink(visionLink) || '',
            imageUrl: stored.imageUrl,
            ...(stored.imageUrls.length > 1 ? { imageUrls: stored.imageUrls } : {}),
            visibility,
            domain: visionDomain.trim() || undefined,
        });
        // Grown from a tree: the author is a carer of it, so one yes grounds the newborn vision.
        // Should the ground be refused (the tree turned private meanwhile, a cap), the vision
        // still stands — seeking ground — and the reason is said.
        if (groundIn && visionId) {
            try { await acceptGround(visionId, groundIn.id); }
            catch (e) { showAlert((e instanceof Error && e.message) || 'err_action'); }
        }
        onClose();
    } catch(e:any) { 
        showAlert(e.message); 
    } finally { setIsSubmitting(false); }
  }

  return (
    <Modal title={t('create_vision')} onClose={onClose}
      pending={pending}
      onSave={uploading || localUploading || isSubmitting ? undefined : () => submitForm(formId)}
      saveLabel="create_vision"
      footer={
        <button
            type="submit"
            form={formId}
            disabled={uploading || localUploading || isSubmitting}
            className={modalButton('primary', { hue: 'amber' })}
        >
            {isSubmitting ? t('creating') : t('create_vision')}
        </button>
      }>
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* The vision's pictures, arranged by hand — the first is its face (ui/ImageStrip). */}
        <ImageStrip
            images={visionImages}
            onChange={setVisionImages}
            onAdd={(file) => handleImageUpload(file, `users/${lightseed?.uid}/visions/${Date.now()}`).then(url => setVisionImages(prev => [...prev, url]))}
            uploading={uploading || localUploading}
            cover
        />
        
        <div className="flex justify-end">
             <button 
                type="button" 
                onClick={handleGenerateImage}
                disabled={uploading || localUploading || !visionBody}
                className="text-xs bg-amber-100 text-amber-700 px-3 py-1 rounded-full font-bold hover:bg-amber-200 disabled:opacity-50 flex items-center gap-1 dark:bg-amber-950/40 dark:text-amber-300"
             >
                 <Icons.Intelligence />
                 <span>{t('generate_image')}</span>
             </button>
        </div>
        {genError && <ErrorNote>{speak(genError)}</ErrorNote>}

        <input 
            dir="auto" 
            className="block w-full border border-slate-300 p-2 rounded-lg dark:border-slate-700" 
            placeholder={t('title')} 
            value={visionTitle} 
            onChange={e=>setVisionTitle(e.target.value)} 
            required 
        />
        
        <textarea 
            dir="auto" 
            rows={3}
            className="block w-full resize-none overflow-hidden border border-slate-300 p-2 rounded-lg min-h-[76px] dark:border-slate-700" 
            placeholder={t('body')} 
            value={visionBody} 
            onChange={e=>setVisionBody(e.target.value)}
            onInput={(e) => {
                const target = e.currentTarget;
                target.style.height = '0px';
                target.style.height = `${target.scrollHeight}px`;
            }}
            required 
        />

        <input 
            dir="ltr" 
            className="block w-full border border-slate-300 p-2 rounded-lg dark:border-slate-700" 
            placeholder={t('webpage')} 
            value={visionLink} 
            onChange={e=>setVisionLink(e.target.value)}
        />

        {/* Ground the vision — the tree it's rooted in + the community/site it links to. */}
        <div className="space-y-2 rounded-xl border border-emerald-100 bg-emerald-50/40 p-3 dark:border-emerald-900 dark:bg-emerald-950/40">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300"><Icons.Tree /> {t('ground_vision')}</p>
            <p className="text-xs leading-relaxed text-slate-500">{groundIn ? t('ground_grows_from').replace('{name}', groundIn.name) : t('ground_seeking_sub')}</p>
            <AutocompleteInput
                value={visionDomain}
                onChange={setVisionDomain}
                placeholder={t('vision_domain_ph')}
                hint={t('vision_domain_hint')}
                className="block w-full rounded-lg border border-slate-300 bg-white p-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-slate-900 dark:border-slate-700"
            />
        </div>

        {/* Protect fragile, early visions: choose who can see this. */}
        <label className="block">
            <span className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400"><Icons.Eye /> {t('visibility')}</span>
            <select
                value={visibility}
                onChange={e => setVisibility(e.target.value as 'public' | 'node' | 'private')}
                className="block w-full rounded-lg border border-slate-300 bg-white p-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-slate-900 dark:border-slate-700"
            >
                <option value="public">{t('vis_public')}</option>
                <option value="node">{t('vis_node')}</option>
                <option value="private">{t('vis_private')}</option>
            </select>
        </label>
      </form>
    </Modal>
  );
};

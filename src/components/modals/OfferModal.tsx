import { useEffect, useId, useState } from 'react';
import { Modal, modalButton, submitForm } from '../ui/Modal';
import { usePending } from '../../hooks/usePending';
import { Icons } from '../ui/Icons';
import { showAlert } from '../ui/Dialog';
import { ImageStrip } from '../ui/ImageStrip';
import { picturesOf, picturesToStore } from '../../domain/pictures';
import { useSession } from '../../contexts/SessionContext';
import { createOffering, updateOffering, uploadImage, getMyBeds } from '@backend';
import { offeringProblem, type OfferingKind, type OfferedTo } from '../../domain/offering';
import { normalizeWebLink, webLinkProblem } from '../../domain/webLink';
import { formatLight, RAY_UNITS } from '../../domain/light';
import { useCoin } from '../../hooks/useCoin';
import { tabTone } from '../../utils/tabTheme';
import type { Community, Lifetree, Pulse } from '../../types';
import type { PulseVisibility } from '../../domain/pulse';
import { OFFERING_VISIBILITIES, membersOfFor, gardenSuggestions } from '../../domain/offeringGardens';
import { GardenPicker } from '../offerings/OfferingGardens';
import { useGardenKnowledge, useOfferingStandsIn, standOfferingInGardens } from '../../hooks/useOfferingGardens';
import { speak, spokenLine, say } from '../../utils/translations';
import { useLanguage } from '../../contexts/LanguageContext';
import { FieldLabel } from '../ui/Field';

// MAKE AN OFFERING — post a BED or SERVICE through trust, with light named only as the hoped-for
// appreciation AFTER someone receives it (domain/offering). It creates an offering pulse on the
// one ledger, born ACTIVE (the author may pause it later from its profile). The form wears the
// heart's green (the offerings destination tone); only the light itself stays golden.
// `offering` puts the form in EDIT mode: the same words, face, appreciation and door, retold.
// The kind (and any bed it stands for) is frozen there, in the form and in the rules alike.
// A LISTING also chooses its LEVEL and its GARDENS (ring 2026-12-08, the gardens; domain/
// offeringGardens): who may read it (public first), and which gardens show it. At birth the
// gardens are a draft, stood in one by one once the offering is born; on an offering that
// already stands they are tended on its own page, and this form retells only the level.
// `host` is the place being viewed — suggested among the gardens, never chosen for the hand.
export const OfferModal = ({ onClose, onCreated, offering, onSaved, to, host }: {
    onClose: () => void;
    onCreated?: () => void;
    offering?: Pulse | null;
    onSaved?: (updates: Partial<Pulse>) => void;
    // THE OFFERING OF CARE (ring 2026-09-06): when set, the offering is made TO this being —
    // answered on its own leaf, and on acceptance minted on both chains. It stands on one of
    // the offerer's own trees (fromTreeId), chosen below.
    to?: OfferedTo;
    host?: Community | null;
}) => {
    const { lightseed, myTrees, activeTree, publicName } = useSession();
    const standing = (myTrees || []).filter(tr => !(to?.kind === 'tree' && tr.id === to.id));
    const [fromTreeId, setFromTreeId] = useState(() => (activeTree && standing.some(tr => tr.id === activeTree.id) ? activeTree.id : standing[0]?.id) || '');
    const { t } = useLanguage();
    const coin = useCoin();
    const editing = !!offering;
    const [kind, setKind] = useState<OfferingKind>(offering?.offeringKind || 'service');
    const [title, setTitle] = useState(offering?.title || '');
    const [description, setDescription] = useState(offering?.content || offering?.body || '');
    const [appreciation, setAppreciation] = useState(String(offering?.offeringAppreciationLight ?? RAY_UNITS));
    const [url, setUrl] = useState(offering?.offeringUrl || '');
    // The offering's pictures, in the author's order (domain/pictures): the first is its face.
    const [images, setImages] = useState<string[]>(offering ? picturesOf(offering) : []);
    const [uploading, setUploading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [beds, setBeds] = useState<Lifetree[]>([]);
    const [bedId, setBedId] = useState('');
    // The level and the gardens belong to a listing; an offering made to a being is read by
    // that being's hands and waits on its leaf.
    const listing = !to && !(offering && offering.offeredToKind);
    const [visibility, setVisibility] = useState<PulseVisibility>((offering?.visibility as PulseVisibility) || 'public');
    // A draft's gardens are the form's own; an offering that already stands reads its links.
    const [gardenIds, setGardenIds] = useOfferingStandsIn(listing ? offering?.id : undefined);
    const known = useGardenKnowledge(listing ? lightseed?.uid : undefined, listing && !editing ? activeTree?.id : undefined);
    // The members' level speaks to the members of its gardens: without a garden there is no one.
    const needsGarden = listing && visibility === 'community' && gardenIds.length === 0;

    const HEART = tabTone('offerings');
    // The form's id (its submit sits in the modal's pinned row), and what it held when it opened.
    // The gardens are left out: a standing offering's are read after the form opens, so they
    // would read as a change no hand made.
    const formId = useId();
    const pending = usePending({ fromTreeId, kind, title, description, appreciation, url, images, bedId, visibility });

    useEffect(() => {
        if (kind === 'bed' && lightseed) getMyBeds(lightseed.uid).then(setBeds).catch(() => {});
    }, [kind, lightseed]);

    // Choosing a real bed borrows its name/image so the offering wears the bed's face (done in the
    // handler, not an effect, so no synchronous setState-in-effect).
    const chooseBed = (id: string) => {
        setBedId(id);
        const bed = beds.find(b => b.id === id);
        if (bed) {
            if (!title.trim()) setTitle(bed.name);
            if (!images.length && (bed.latestGrowthUrl || bed.imageUrl)) setImages([bed.latestGrowthUrl || bed.imageUrl || '']);
        }
    };

    // Preserve fractions/invalid input for the domain validator; parseInt would silently turn
    // "10.5" into 10 and bypass the whole-light rule.
    const suggestedAppreciationLight = Number(appreciation);
    const problem = offeringProblem({
        kind,
        title,
        description,
        suggestedAppreciationLight: Number.isFinite(suggestedAppreciationLight) ? suggestedAppreciationLight : NaN,
        url,
        ...(to ? { to, fromTreeId } : {}),
    });

    const pickImage = async (file: File) => {
        if (!lightseed) return;
        setUploading(true);
        try { const url = await uploadImage(file, `users/${lightseed.uid}/offerings/${Date.now()}`); setImages(prev => [...prev, url]); }
        catch { showAlert('err_image_upload'); }
        setUploading(false);
    };

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!lightseed || problem || needsGarden || saving) return;
        const urlProblem = webLinkProblem(url);
        if (urlProblem) { showAlert(urlProblem); return; }
        setSaving(true);
        // Stored the way it will be followed (domain/webLink), so a bare host is a door and not a path.
        const detailUrl = normalizeWebLink(url) || '';
        if (editing && offering) {
            // Retell it: only the fields the rules allow, and offeringUrl cleared honestly when emptied.
            const updates = {
                title: title.trim(),
                body: description.trim(),
                content: description.trim(),
                ...picturesToStore(images),
                offeringAppreciationLight: suggestedAppreciationLight,
                offeringUrl: detailUrl,
                // The level, and the gardens whose members it names (those it stands in).
                ...(listing ? { visibility, membersOf: membersOfFor(visibility, gardenIds) } : {}),
            };
            try {
                await updateOffering(offering.id, updates);
                onSaved?.(updates);
                onClose();
            } catch (err: any) { showAlert(err?.message || 'err_offering_save'); setSaving(false); }
            return;
        }
        try {
            const bed = beds.find(b => b.id === bedId);
            const membersOf = listing ? membersOfFor(visibility, gardenIds) : [];
            const born = await createOffering({
                title: title.trim(),
                body: description.trim(),
                content: description.trim(),
                ...picturesToStore(images),
                offeringKind: kind,
                offeringAppreciationLight: suggestedAppreciationLight,
                offeringActive: true,
                ...(listing ? { visibility, ...(membersOf.length ? { membersOf } : {}) } : {}),
                ...(detailUrl ? { offeringUrl: detailUrl } : {}),
                ...(kind === 'bed' && bed ? { offeringBedId: bed.id, offeringBedName: bed.name } : {}),
                // The offering of care: whom it is made to, and the tree it stands on. Born open.
                ...(to ? {
                    offeredToKind: to.kind, offeredToId: to.id,
                    ...(to.lid ? { offeredToLid: to.lid } : {}),
                    ...(to.name ? { offeredToName: to.name } : {}),
                    ...(to.keeperUid ? { offeredToKeeperUid: to.keeperUid } : {}),
                    ...(to.rootTreeId ? { offeredToRootTreeId: to.rootTreeId } : {}),
                    offeringFromTreeId: fromTreeId,
                    ...(standing.find(tr => tr.id === fromTreeId)?.name ? { offeringFromTreeName: standing.find(tr => tr.id === fromTreeId)!.name } : {}),
                    offeringStatus: 'open' as const,
                } : {}),
                authorId: lightseed.uid,
                authorName: publicName || t('someone'),
                authorPhoto: lightseed.photoURL || undefined,
            });
            // The gardens, one by one, now that the offering stands: each door answers for itself,
            // and a door that stays shut leaves the offering standing everywhere else.
            const shut = await standOfferingInGardens(born.id, listing ? gardenIds : []);
            if (shut.length) showAlert(say('offer_gardens_partly', { names: shut.map(id => known.all.find(c => c.id === id)?.name || id).join(', ') }));
            onCreated?.();
            onClose();
        } catch (err: any) { showAlert(err?.message || 'err_offering_create'); setSaving(false); }
    };

    const field = 'w-full rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-900';

    return (
        <Modal title={editing ? t('offer_retell') : to ? `${t('offer_to')} ${to.name || ''}`.trim() : t('offer_make')} onClose={onClose} wide
            pending={pending}
            onSave={problem || needsGarden || saving || uploading ? undefined : () => submitForm(formId)}
            saveLabel={editing ? 'offer_save' : 'offer_post'}
            footer={
                <div className="flex flex-col gap-2">
                    {problem && <p className="text-xs font-medium text-rose-600 dark:text-rose-300">{speak(problem)}</p>}
                    <button type="submit" form={formId} disabled={!!problem || needsGarden || saving || uploading}
                        className={modalButton('primary', { extra: 'hover:brightness-110' })}
                        style={{ backgroundColor: HEART, boxShadow: '0 10px 15px -3px rgba(41,132,66,0.25)' }}>
                        {saving ? t('saving') : editing ? t('offer_save') : t('offer_post')}
                    </button>
                    <p className="text-center text-[11px] text-slate-400">{to ? t('offer_care_note') : say('offer_trust_note', { coin: coin.name })}</p>
                </div>
            }>
            <form id={formId} onSubmit={submit} className="flex flex-col gap-4">
                {/* What is offered: a service, a bed — or code, a pull request offered to a being. */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(['service', 'bed', 'product', 'code'] as OfferingKind[]).map(k => (
                        <button key={k} type="button" onClick={() => !editing && setKind(k)} disabled={editing}
                            className={`flex flex-col items-center gap-1.5 rounded-xl border-2 px-3 py-3 text-center transition-all ${kind === k ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200 dark:border-slate-800 dark:bg-slate-900'}`}>
                            <span className="[&>svg]:h-5 [&>svg]:w-5">{k === 'service' ? <Icons.Drop /> : k === 'bed' ? <Icons.Moon /> : k === 'product' ? <Icons.Leaf /> : <Icons.Globe />}</span>
                            <span className="text-xs font-bold uppercase tracking-wide">{k === 'service' ? t('offer_service') : k === 'bed' ? t('offer_bed') : k === 'product' ? t('offer_product') : t('offer_code')}</span>
                        </button>
                    ))}
                </div>

                {/* The tree this offering stands on — its chain carries the twin block on acceptance. */}
                {to && !editing && (
                    <label className="block">
                        <FieldLabel>{t('offer_from_tree')}</FieldLabel>
                        <select value={fromTreeId} onChange={e => setFromTreeId(e.target.value)} className={`${field} h-11 px-3`}>
                            {standing.map(tr => <option key={tr.id} value={tr.id}>{tr.name}</option>)}
                        </select>
                    </label>
                )}

                {!editing && kind === 'bed' && beds.length > 0 && (
                    <select value={bedId} onChange={e => chooseBed(e.target.value)} className={`${field} h-11 px-3`}>
                        <option value="">{t('offer_bed_pick')}</option>
                        {beds.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                )}

                <input dir="auto" value={title} onChange={e => setTitle(e.target.value)} required
                    placeholder={kind === 'bed' ? t('offer_title_bed_ph') : kind === 'code' ? t('offer_title_code_ph') : kind === 'product' ? t('offer_title_product_ph') : t('offer_title_service_ph')}
                    className={`${field} h-11 px-3 font-medium`} />

                <textarea dir="auto" value={description} onChange={e => setDescription(e.target.value)}
                    placeholder={t('offer_desc_ph')}
                    className={`${field} min-h-24 p-3`} />

                {/* An optional door to more detail: a booking page, a menu, the offerer's site. */}
                <label className="block">
                    <FieldLabel>{kind === 'code' ? t('offer_code_link_label') : t('offer_detail_link')}</FieldLabel>
                    <input dir="ltr" type="url" inputMode="url" value={url} onChange={e => setUrl(e.target.value)}
                        placeholder="https://…"
                        className={`${field} h-11 px-3`} />
                </label>

                {/* Who may read it, and the gardens that show it (a listing's; ring 2026-12-08). */}
                {listing && (
                    <label className="block">
                        <FieldLabel>{t('visibility')}</FieldLabel>
                        <select value={visibility} onChange={e => setVisibility(e.target.value as PulseVisibility)} className={`${field} h-11 px-3`}>
                            {OFFERING_VISIBILITIES.map(v => <option key={v} value={v}>{t(`vis_${v}` as 'vis_public')}</option>)}
                        </select>
                    </label>
                )}
                {listing && !editing && (
                    <GardenPicker
                        known={known}
                        chosenIds={gardenIds}
                        suggested={gardenSuggestions(known.all, { treeGardens: known.treeGardens, memberOf: known.memberOf, hostId: host?.id }, gardenIds)}
                        canAdd
                        canRemove={() => true}
                        onAdd={c => setGardenIds(gardenIds.includes(c.id) ? gardenIds : [...gardenIds, c.id])}
                        onRemove={c => setGardenIds(gardenIds.filter(id => id !== c.id))}
                        hint={t('offering_gardens_hint')}
                    />
                )}
                {needsGarden && <p className="text-xs font-medium text-amber-700 dark:text-amber-300">{t(editing ? 'offer_members_need_garden_edit' : 'offer_members_need_garden')}</p>}

                {/* Suggested appreciation: trust admits first; light may follow afterward.
                    The light itself keeps its golden voice inside the green form. */}
                <label className="block">
                    <span className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
                        <span>{t('offer_suggested')}</span>
                        <span className="text-amber-500">{formatLight(Number.isFinite(suggestedAppreciationLight) ? suggestedAppreciationLight : 0, coin)}</span>
                    </span>
                    <div className="flex items-center gap-2">
                        <span className="text-amber-500 [&>svg]:h-4 [&>svg]:w-4"><Icons.Sun /></span>
                        <input type="number" min="1" inputMode="numeric" value={appreciation} onChange={e => setAppreciation(e.target.value)}
                            className={`${field} h-11 px-3`} />
                    </div>
                    <span className="mt-1 block text-[10px] text-slate-400">{speak(spokenLine('offer_light_note', { units: RAY_UNITS, coin: coin.name }))}</span>
                </label>

                {/* The offering's pictures, arranged by hand — the first is its face (ui/ImageStrip). */}
                <ImageStrip images={images} onChange={setImages} onAdd={pickImage} uploading={uploading} cover />
            </form>
        </Modal>
    );
};

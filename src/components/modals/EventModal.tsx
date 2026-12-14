import React, { useId, useState } from 'react';
import { Modal, modalButton, submitForm } from '../ui/Modal';
import { ImageStrip } from '../ui/ImageStrip';
import { showAlert } from '../ui/Dialog';
import { useLanguage } from '../../contexts/LanguageContext';
import { visibilitiesForScope, type PulseScope } from '../../domain/pulseVisibility';
import { beingStoragePath } from '../../domain/beingIndex';
import { useSession } from '../../contexts/SessionContext';
import type { Pulse, PulseVisibility } from '../../domain/pulse';
import { webLinksOf } from '../../domain/webLink';
import { spanProblem } from '../../domain/eventSpan';
import type { EventSeed } from '../../domain/offeringEvent';
import { WebLinksEditor, rowsOf } from '../ui/WebLinksEditor';
import { speak } from '../../utils/translations';
import { FieldLabel, TEXT_INPUT_SOFT, TEXT_AREA_SOFT } from '../ui/Field';
import { SettingRow } from '../ui/SettingRow';
import { Switch } from '../ui/Switch';
import { Icons } from '../ui/Icons';
import { usePending } from '../../hooks/usePending';

/**
 * Plant a standalone event — anyone can, no community required. A community can later form
 * around it. On submit it becomes a pulse of type 'event' on the chain. Pass `event` to edit
 * an existing one (prefilled; authorship is preserved). `scope` drives the visibility options.
 * Pass `seed` to lay a NEW event's form out with words and pictures it starts from (an event made
 * from an offering, domain/offeringEvent): still a birth, every field free to change; the caller
 * has already fitted the seed's visibility to this scope.
 */
export const EventModal = ({
  lightseed,
  onClose,
  onCreate,
  uploading,
  handleImageUpload,
  event = null,
  seed = null,
  scope = 'node',
}: {
  lightseed: any;
  onClose: () => void;
  onCreate: (data: any) => Promise<void>;
  uploading?: boolean;
  handleImageUpload: (file: File, path: string) => Promise<string>;
  event?: Pulse | null;
  seed?: EventSeed | null;
  scope?: PulseScope;
}) => {
  const { t } = useLanguage();
  const { personLid, publicName } = useSession();
  const isEdit = !!event;
  const [title, setTitle] = useState(event?.title || seed?.title || '');
  const [date, setDate] = useState(event?.eventDate || '');
  // THE SPAN (domain/eventSpan): a gathering that lasts days names its end beside its beginning.
  const [endDate, setEndDate] = useState(event?.eventEndDate || '');
  const [location, setLocation] = useState(event?.eventLocation || '');
  // The gathering's room, kept as text while typing; parsed (or cleared) on save.
  const [maxParticipants, setMaxParticipants] = useState(event?.eventMaxParticipants ? String(event.eventMaxParticipants) : '');
  // A BED WITH THE SIGNUP (domain/eventStay, ring 2026-12-13): the gathering offers beds with
  // its signup — on only as the boolean true.
  const [offersBeds, setOffersBeds] = useState(event?.eventBeds === true);
  const [body, setBody] = useState(event?.content || event?.body || seed?.body || '');
  const [visibility, setVisibility] = useState<PulseVisibility>((event?.visibility as PulseVisibility) || seed?.visibility || 'public');
  const [imageUrls, setImageUrls] = useState<string[]>(event?.imageUrls?.length ? event.imageUrls : (event?.imageUrl ? [event.imageUrl] : (seed?.imageUrls || [])));
  const [linkRows, setLinkRows] = useState(rowsOf(event?.webLinks ?? seed?.webLinks));
  const [saving, setSaving] = useState(false);
  // The form's id (its submit sits in the modal's pinned row), and what it held when it opened.
  const formId = useId();
  const pending = usePending({ title, date, endDate, location, maxParticipants, offersBeds, body, visibility, imageUrls, linkRows });

  // Filed under the being who plants it. The old `events/{uid}/…` fell to storage.rules'
  // catch-all, which grants writes to STAFF ONLY — so every other being's event image failed
  // silently. It moves to the TRUE NAME (beings/{lid}); until the lid resolves (or for an older
  // account still being backfilled) the uid folder is the fallback, which the rules still allow.
  const addImage = async (file: File) => {
    const folder = beingStoragePath(personLid || '', 'events') || `users/${lightseed?.uid || 'anon'}/events`;
    try {
      const url = await handleImageUpload(file, `${folder}/${Date.now()}`);
      if (url) setImageUrls(prev => [...prev, url]);
    } catch (e: any) {
      showAlert(e?.message || 'err_image_upload');
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving || !lightseed) return;
    const doors = webLinksOf(linkRows);
    if (doors.problem) { showAlert(speak(doors.problem)); return; }
    const span = spanProblem(date, endDate);
    if (span) { showAlert(speak(span)); return; }
    setSaving(true);
    try {
      const base = {
        title: title.trim(),
        body: body.trim(),
        content: body.trim(),
        imageUrl: imageUrls[0] || '',
        imageUrls,
        eventDate: date || '',
        eventEndDate: endDate || '',
        eventLocation: location.trim(),
        // A positive number bounds the gathering; anything else clears the bound (null, not
        // undefined, so an edit can REMOVE a previously set limit).
        eventMaxParticipants: Number.parseInt(maxParticipants, 10) > 0 ? Number.parseInt(maxParticipants, 10) : null,
        // Always a boolean, so an edit can turn the beds off again.
        eventBeds: offersBeds,
        webLinks: doors.links,
        visibility,
      };
      // On edit, never overwrite authorship (an admin editing another's event keeps the author).
      await onCreate(isEdit ? base : {
        ...base,
        authorId: lightseed.uid,
        authorName: publicName || t('someone'),
        authorPhoto: lightseed.photoURL || undefined,
      });
      onClose();
    } catch (err: any) {
      showAlert(err?.message || 'err_event_save');
    }
    setSaving(false);
  };

  return (
    <Modal title={isEdit ? t('edit_event') : t('create_event')} onClose={onClose}
      pending={pending}
      onSave={saving || uploading || !title.trim() ? undefined : () => submitForm(formId)}
      saveLabel={isEdit ? 'save_changes' : 'create_event'}
      footer={
        <button type="submit" form={formId} disabled={saving || uploading || !title.trim()} className={modalButton('primary', { hue: 'sky' })}>
          {saving ? t('creating') : (isEdit ? t('save_changes') : t('create_event'))}
        </button>
      }>
      <form id={formId} onSubmit={submit} className="space-y-3">
        <input dir="auto" value={title} onChange={e => setTitle(e.target.value)} required placeholder={t('event_title_ph')} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-slate-900 dark:border-slate-700" />
        {/* The span: from, and (for a retreat) until — the end is optional, and must follow the beginning. */}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <FieldLabel>{t('event_from')}</FieldLabel>
            <input type="datetime-local" value={date} onChange={e => setDate(e.target.value)} className={TEXT_INPUT_SOFT} />
          </label>
          <label className="block">
            <FieldLabel>{t('event_until')}</FieldLabel>
            <input type="datetime-local" value={endDate} min={date || undefined} onChange={e => setEndDate(e.target.value)} className={TEXT_INPUT_SOFT} />
          </label>
        </div>
        <input dir="auto" value={location} onChange={e => setLocation(e.target.value)} placeholder={t('location')} className={TEXT_INPUT_SOFT} />
        <input
          type="number"
          min="1"
          inputMode="numeric"
          value={maxParticipants}
          onChange={e => setMaxParticipants(e.target.value)}
          placeholder={t('max_participants_ph')}
          className={TEXT_INPUT_SOFT}
        />
        {/* The signup may offer a bed on the gathering's nights (domain/eventStay). */}
        <SettingRow
          icon={<Icons.Moon />}
          title={t('event_beds_switch')}
          note={t('event_beds_switch_note')}
          control={<Switch on={offersBeds} onChange={setOffersBeds} title={t('event_beds_switch')} />}
        />
        <textarea dir="auto" value={body} onChange={e => setBody(e.target.value)} placeholder={t('event_details_ph')} className={`min-h-24 ${TEXT_AREA_SOFT}`} />
        <WebLinksEditor rows={linkRows} onChange={setLinkRows} />
        <label className="block">
          <FieldLabel>{t('visibility')}</FieldLabel>
          <select value={visibility} onChange={e => setVisibility(e.target.value as PulseVisibility)} className={TEXT_INPUT_SOFT}>
            {visibilitiesForScope(scope).map(v => <option key={v} value={v}>{t(`vis_${v}` as any)}</option>)}
          </select>
        </label>
        {/* The pictures, in the order they are kept — the first is the event's face (ui/ImageStrip). */}
        <ImageStrip images={imageUrls} onChange={setImageUrls} onAdd={addImage} uploading={uploading} cover />
      </form>
    </Modal>
  );
};

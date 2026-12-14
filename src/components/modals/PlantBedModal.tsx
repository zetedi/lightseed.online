import React, { useState } from 'react';
import { notify } from '../ui/Toast';
import { useLanguage } from '../../contexts/LanguageContext';
import { Icons } from '../ui/Icons';
import { Modal, modalButton } from '../ui/Modal';
import { usePending } from '../../hooks/usePending';
import { ImageStrip } from '../ui/ImageStrip';
import { picturesToStore } from '../../domain/pictures';
import { useImageUpload } from '../../hooks/useImageUpload';
import { generateImage } from '@backend/gemini';
import { checkAndIncrementAiUsage, uploadBase64Image, plantBed } from '@backend';
import { announce } from '../../services/refreshBus';
import { bedPlantingProblem } from '../../domain/bed';
import { roomsOf, roomMarks, roomNameProblem, ROOM_NAME_MAX, type RoomMarks } from '../../domain/bedUnit';
import { useBedKin } from '../../hooks/useBedKin';
import { uuidv7 } from '../../utils/id';
import type { LightHouse } from '../../types';
import { speak } from '../../utils/translations';
import { ErrorNote, Caption } from '../ui/Field';

// Offer a bed inside a Light House — the keeper-only door. A bed is a being (plantBed seals its
// genesis chain), so this is deliberately light: a name, a word of welcome, a face. The house
// gives it a home; the rules give it its law. (Loose beds — under open stars — come later.)
// The select's own word for "a new room" — no room's id (ids are uuids).
const NEW_ROOM = '__new__';

export const PlantBedModal: React.FC<{ lightHouse: LightHouse; onClose: () => void; onPlanted?: () => void }> = ({ lightHouse, onClose, onPlanted }) => {
  const { t } = useLanguage();
  const { uploading, handleImageUpload } = useImageUpload();
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  // The bed's pictures, in the keeper's order (domain/pictures): the first is its face.
  const [images, setImages] = useState<string[]>([]);
  const [imagining, setImagining] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // The room the bed is born in (domain/bedUnit): one of the house's rooms, a new one named
  // here (private until its keeper opens it), or none.
  const rooms = roomsOf(useBedKin({ id: '', lightHouseId: lightHouse.id, anchorUid: lightHouse.anchorUid || '' })).rooms;
  const [roomChoice, setRoomChoice] = useState('');
  const [roomName, setRoomName] = useState('');
  // What the form held when it opened (ui/Modal pending).
  const pending = usePending({ name, body, images, roomChoice, roomName });

  const imagine = async () => {
    if (imagining || uploading) return;
    setErr(null);
    const seed = [name, body].map(s => s.trim()).filter(Boolean).join('. ');
    if (!seed) { setErr('bed_face_seed_first'); return; }
    setImagining(true);
    try {
      await checkAndIncrementAiUsage('image');
      const prompt = `A luminous, inviting portrait of a place to sleep called "${name || 'a bed'}": ${seed}. Rest, warmth, sacred hospitality, a bed that welcomes a traveller. Painterly, natural, glowing. Do not include any text, words, or letters.`;
      const dataUrl = await generateImage(prompt);
      if (dataUrl && dataUrl.startsWith('data:')) {
        // A generated picture takes the face; what was uploaded stays behind it.
        const url = await uploadBase64Image(dataUrl, `lightHouses/${lightHouse.id}/beds/ai/${Date.now()}`);
        setImages(prev => [url, ...prev]);
      } else {
        setErr('err_vision_no_form');
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'err_imagine');
    }
    setImagining(false);
  };

  const submit = async () => {
    const problem = bedPlantingProblem({ name, lightHouseId: lightHouse.id }) || (roomChoice === NEW_ROOM ? roomNameProblem(roomName) : null);
    if (problem) { setErr(problem); return; }
    const chosen = rooms.find(r => r.id === roomChoice);
    const room: RoomMarks | undefined = roomChoice === NEW_ROOM ? roomMarks({ id: uuidv7(), name: roomName, shared: false })
      : chosen ? roomMarks(chosen) : undefined;
    setSubmitting(true);
    try {
      const stored = picturesToStore(images);
      await plantBed({ name: name.trim(), lightHouseId: lightHouse.id, imageUrl: stored.imageUrl || undefined, imageUrls: stored.imageUrls.length > 1 ? stored.imageUrls : undefined, body: body.trim() || undefined, room });
      notify(`🛏️ ${speak('bed_offered_toast')}`);
      announce('beds', lightHouse.id);
      onPlanted?.();
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'err_bed_offer');
      setSubmitting(false);
    }
  };

  return (
    <Modal title={`${t('offer_a_bed')} · ${lightHouse.name}`} onClose={onClose}
      pending={pending}
      onSave={name.trim() && !submitting ? () => void submit() : undefined}
      saveLabel="offer_a_bed"
      footer={
        <div className="flex flex-col gap-2">
          {err && <ErrorNote>{speak(err)}</ErrorNote>}
          <button type="button" onClick={submit} disabled={submitting || !name.trim()}
            className={modalButton('primary')}>
            {submitting ? t('planting') : t('offer_a_bed')}
          </button>
        </div>
      }>
      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-400">{t('title')}</label>
          <input value={name} onChange={e => setName(e.target.value)} autoFocus
            placeholder={t('bed_name_ph')}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:text-slate-50" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-400">{t('room')}</label>
          <div className="flex flex-wrap items-center gap-2">
            <select value={roomChoice} onChange={e => setRoomChoice(e.target.value)} aria-label={t('room')}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50">
              <option value="">{t('room_none')}</option>
              {rooms.map(r => <option key={r.id} value={r.id}>{r.name || t('room')} · {t(r.shared ? 'room_dorm' : 'room_private')}</option>)}
              <option value={NEW_ROOM}>{t('room_new')}</option>
            </select>
            {roomChoice === NEW_ROOM && (
              <input value={roomName} onChange={e => setRoomName(e.target.value)} maxLength={ROOM_NAME_MAX} dir="auto"
                placeholder={t('room_name_ph')}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:text-slate-50" />
            )}
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-400">{t('body')}</label>
          <textarea value={body} onChange={e => setBody(e.target.value)} rows={3}
            placeholder={t('bed_welcome_ph')}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:text-slate-50" />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <Caption>{t('upload_photo')}</Caption>
            <button type="button" onClick={imagine} disabled={imagining || uploading}
              className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-[11px] font-bold text-violet-700 hover:bg-violet-200 disabled:opacity-50 dark:bg-violet-950/40 dark:text-violet-300">
              <span className="[&>svg]:h-3 [&>svg]:w-3"><Icons.Intelligence /></span>{imagining ? '…' : t('generate_image')}
            </button>
          </div>
          {/* The bed's pictures, arranged by hand — the first is its face (ui/ImageStrip). */}
          <ImageStrip
            images={images}
            onChange={setImages}
            onAdd={(file) => handleImageUpload(file, `lightHouses/${lightHouse.id}/beds/${Date.now()}`).then(url => setImages(prev => [...prev, url]))}
            uploading={uploading}
            cover />
        </div>
      </div>
    </Modal>
  );
};

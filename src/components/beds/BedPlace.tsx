import { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSession } from '../../contexts/SessionContext';
import { notify } from '../ui/Toast';
import { Switch } from '../ui/Switch';
import { Caption } from '../ui/Field';
import { useBedKin } from '../../hooks/useBedKin';
import { useBedMarksHand, type BedMarkWrite } from '../../hooks/useBedMarksHand';
import { isHousedBed } from '../../domain/bed';
import {
  roomsOf, roomMates, pieceMates, pieceOf, roomIdOf, roomMarks, pieceMarks, roomNameProblem, pieceJoinProblem,
  NO_ROOM, NO_PIECE, PIECE_KINDS, ROOM_NAME_MAX, type PieceKind,
} from '../../domain/bedUnit';
import { uuidv7 } from '../../utils/id';
import { speak } from '../../utils/translations';
import type { Lifetree } from '../../types';

// THE BED'S ROOM AND FURNITURE (domain/bedUnit, ring 2026-12-10) — where this bed stands between
// its Light House and itself. Everyone reads it: the room and whether it is private (taken
// whole) or a dormitory (others may come), and the piece of furniture the bed is one side of.
// Its keeper sets it: choose or name the room, open it to others, join the bed to another as
// one piece, say what kind of piece it is and whether another party may take the other side.
//
// A room and a piece are marks on the beds that wear them, so each change here writes every bed
// it concerns (hooks/useBedMarksHand): renaming or opening a room writes all its beds; a bed
// that changes room takes the other sides of its piece with it (a piece cannot stand in two
// rooms).
const FIELD = 'rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200';
// The select's own word for "a new room" — no room's id (ids are uuids).
const NEW_ROOM = '__new__';

export const BedPlace = ({ bed, canEdit, onUpdate }: {
  bed: Lifetree;
  canEdit: boolean;
  onUpdate?: (u: Partial<Lifetree>) => void;
}) => {
  const { t } = useLanguage();
  const { lightseed } = useSession();
  const kin = useBedKin(bed, lightseed?.uid);
  const write = useBedMarksHand();
  const [busy, setBusy] = useState(false);
  const [naming, setNaming] = useState<string | null>(null);   // the name being typed for a new room
  const [rename, setRename] = useState<string | null>(null);   // the name being typed for this room

  // The bed as the last reading holds it (the marks may have moved since the profile opened).
  const me = kin.find(b => b.id === bed.id) ?? bed;
  const housed = isHousedBed(me);
  const { rooms } = roomsOf(kin.some(b => b.id === me.id) ? kin : [...kin, me]);
  const room = rooms.find(r => r.id === roomIdOf(me));
  const sides = pieceMates(me, kin);
  const piece = pieceOf(me, kin);
  const joinable = kin.filter(b => b.id !== me.id && pieceJoinProblem(me, b, kin) === null && !sides.some(s => s.id === b.id));

  const save = async (writes: BedMarkWrite[]) => {
    setBusy(true);
    try {
      await write(writes);
      const mine = writes.find(w => w.id === me.id);
      if (mine) onUpdate?.(mine.marks);
    } catch {
      notify(speak('err_bed_marks'), 'error');
    }
    setBusy(false);
  };

  // A bed changes room with the other sides of its piece.
  const moveTo = (marks: ReturnType<typeof roomMarks>) => save(sides.map(b => ({ id: b.id, marks })));
  const chooseRoom = (value: string) => {
    setRename(null);
    if (value === NEW_ROOM) { setNaming(''); return; }
    setNaming(null);
    const target = rooms.find(r => r.id === value);
    void moveTo(target ? roomMarks(target) : NO_ROOM);
  };
  const createRoom = () => {
    if (naming === null || roomNameProblem(naming)) { notify(speak('room_name'), 'error'); return; }
    // A new room is private until its keeper opens it.
    void moveTo(roomMarks({ id: uuidv7(), name: naming, shared: false })).then(() => setNaming(null));
  };
  // The room's own facts are every bed's of the room.
  const setRoom = (next: { name?: string; shared?: boolean }) => {
    if (!room) return;
    const marks = roomMarks({ id: room.id, name: next.name ?? room.name, shared: next.shared ?? room.shared });
    return save(roomMates(me, kin).map(b => ({ id: b.id, marks })));
  };
  const saveRename = () => {
    if (rename === null || roomNameProblem(rename)) { notify(speak('room_name'), 'error'); return; }
    void setRoom({ name: rename })?.then(() => setRename(null));
  };

  const setPiece = (next: { kind?: PieceKind; shared?: boolean }) => {
    if (!piece) return;
    const marks = pieceMarks({ id: piece.id, kind: next.kind ?? piece.kind, shared: next.shared ?? piece.shared });
    void save(sides.map(b => ({ id: b.id, marks })));
  };
  const join = (otherId: string) => {
    const other = kin.find(b => b.id === otherId);
    if (!other) return;
    const problem = pieceJoinProblem(me, other, kin);
    if (problem) { notify(speak(problem), 'error'); return; }
    // Join the other bed's piece where it has one; else the two become a new piece — one big
    // bed, taken together, until the keeper says otherwise.
    const theirs = pieceOf(other, kin);
    const marks = pieceMarks(theirs ?? { id: uuidv7(), kind: 'one', shared: false });
    const joined = new Map([...sides, ...pieceMates(other, kin)].map(b => [b.id, b]));
    void save([...joined.keys()].map(id => ({ id, marks })));
  };
  const separate = () => {
    // The side leaves; a piece left with one side is a bed on its own again.
    const left = sides.filter(b => b.id !== me.id);
    void save([{ id: me.id, marks: NO_PIECE }, ...(left.length === 1 ? [{ id: left[0].id, marks: NO_PIECE }] : [])]);
  };

  const others = sides.filter(b => b.id !== me.id).map(b => b.name).join(', ');
  if (!canEdit && !room && !piece) return null;

  return (
    <div className="space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
      {/* The room — only under a roof. */}
      {housed && (canEdit || room) && (
        <div>
          <Caption>{t('room')}</Caption>
          {canEdit ? (
            <div className="mt-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <select value={naming !== null ? NEW_ROOM : room?.id ?? ''} disabled={busy} onChange={e => chooseRoom(e.target.value)} className={FIELD} aria-label={t('room')}>
                  <option value="">{t('room_none')}</option>
                  {rooms.map(r => <option key={r.id} value={r.id}>{r.name || t('room')}</option>)}
                  <option value={NEW_ROOM}>{t('room_new')}</option>
                </select>
                {naming !== null && (
                  <>
                    <input value={naming} onChange={e => setNaming(e.target.value)} maxLength={ROOM_NAME_MAX} autoFocus dir="auto"
                      placeholder={t('room_name_ph')} className={`${FIELD} min-w-0 flex-1`} />
                    <button type="button" onClick={createRoom} disabled={busy || !naming.trim()}
                      className="rounded-full btn-theme px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">{t('save')}</button>
                  </>
                )}
              </div>
              {room && naming === null && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <input value={rename ?? room.name} onChange={e => setRename(e.target.value)} maxLength={ROOM_NAME_MAX} dir="auto"
                      aria-label={t('room_name_ph')} className={`${FIELD} min-w-0 flex-1`} />
                    {rename !== null && rename.trim() !== room.name && (
                      <button type="button" onClick={saveRename} disabled={busy}
                        className="rounded-full btn-theme px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">{t('save')}</button>
                    )}
                  </div>
                  <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200">
                    <Switch on={room.shared} disabled={busy} onChange={shared => { void setRoom({ shared }); }} title={t('room_shared_toggle')} />
                    <span>{t('room_shared_toggle')}</span>
                  </label>
                  <p className="text-xs text-slate-400">
                    {t(room.shared ? 'room_dorm_note' : 'room_private_note')} · {t('beds_count').replace('{n}', String(room.beds.length))}
                  </p>
                </>
              )}
            </div>
          ) : room && (
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
              <span dir="auto">{room.name || t('room')}</span> · {t(room.shared ? 'room_dorm' : 'room_private')}
              <span className="block text-xs text-slate-400">{t(room.shared ? 'room_dorm_note' : 'room_private_note')}</span>
            </p>
          )}
        </div>
      )}

      {/* The furniture — a double is two beds, one piece. */}
      {(canEdit || piece) && (
        <div>
          <Caption>{t('piece')}</Caption>
          {piece ? (
            <div className="mt-1 space-y-2">
              <p className="text-sm text-slate-700 dark:text-slate-200">
                {t(piece.kind === 'one' ? 'piece_kind_one' : 'piece_kind_joined')}
                {others && <> · <span dir="auto">{t('piece_with').replace('{names}', others)}</span></>}
              </p>
              {canEdit ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <select value={piece.kind} disabled={busy} onChange={e => setPiece({ kind: e.target.value as PieceKind })} className={FIELD} aria-label={t('piece')}>
                      {PIECE_KINDS.map(k => <option key={k} value={k}>{t(k === 'one' ? 'piece_kind_one' : 'piece_kind_joined')}</option>)}
                    </select>
                    <button type="button" onClick={separate} disabled={busy}
                      className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-300">{t('piece_separate')}</button>
                  </div>
                  <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200">
                    <Switch on={piece.shared} disabled={busy} onChange={shared => setPiece({ shared })} title={t('piece_shared_toggle')} />
                    <span>{t('piece_shared_toggle')}</span>
                  </label>
                </>
              ) : null}
              <p className="text-xs text-slate-400">{t(piece.shared ? 'piece_shared_note' : 'piece_closed_note')}</p>
            </div>
          ) : (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="text-sm text-slate-500">{t('piece_alone')}</span>
              {joinable.length > 0 && (
                <select value="" disabled={busy} onChange={e => { if (e.target.value) join(e.target.value); }} className={FIELD} aria-label={t('piece_join')}>
                  <option value="">{t('piece_join')}</option>
                  {joinable.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

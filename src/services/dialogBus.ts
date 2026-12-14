import { speak } from '../utils/translations';

// The dialog's BUS — the plain half of the app's alert and confirm, with no React in reach (the
// host in components/ui/Dialog.tsx is the face). It lives in services/ so a hook can ask a
// question without reaching up into the faces (ring 2026-11-19).

// What the reader answered: the decisive button, the quiet one (or the backdrop), or — where a
// question offers it — the third way between them (askToSave's "Discard").
export type DialogAnswer = 'confirm' | 'cancel' | 'alt';

export type DialogReq = {
    id: number;
    message: string;
    title?: string;
    confirmText: string;
    cancelText: string | null; // null → alert (single OK button)
    altText?: string;          // a third way, shown between the two
    danger?: boolean;
    resolve: (v: DialogAnswer) => void;
};

type DialogListener = (d: DialogReq | null) => void;
let listeners: DialogListener[] = [];
let counter = 0;
const emit = (d: DialogReq) => listeners.forEach(l => l(d));

// Every string entering a dialog goes through speak(): a translation KEY says itself in the
// reader's language (this is how thrown key-errors surface translated), any other string passes
// through untouched. The default buttons are keys, so OK/Confirm/Cancel speak too.
export const showConfirm = (
    message: string,
    opts: { title?: string; confirmText?: string; cancelText?: string; danger?: boolean } = {},
): Promise<boolean> =>
    new Promise(resolve => emit({
        id: ++counter,
        message: speak(message),
        title: opts.title ? speak(opts.title) : undefined,
        confirmText: speak(opts.confirmText || 'confirm'),
        cancelText: speak(opts.cancelText || 'cancel'),
        danger: opts.danger,
        resolve: v => resolve(v === 'confirm'),
    }));

// A FORM CLOSED WITH CHANGES NOT YET SAVED (ui/Modal `pending`, ring 2026-12-14): save them,
// let them go, or stay with the form. The backdrop and the quiet button keep the form open — a
// stray tap never throws a draft away. Without a way to save (`canSave` false) only the
// letting go and the staying are offered. The saving button wears the form's own words
// (`saveLabel`, a key): "Create event" where the form creates, never a vaguer "save".
export type SaveAnswer = 'save' | 'discard' | 'stay';
export const saveAnswerOf = (v: DialogAnswer, canSave: boolean): SaveAnswer =>
    v === 'alt' ? 'discard' : v === 'confirm' ? (canSave ? 'save' : 'discard') : 'stay';
export const askToSave = (canSave = true, saveLabel = 'save_changes'): Promise<SaveAnswer> =>
    new Promise(resolve => emit({
        id: ++counter,
        title: speak('unsaved_title'),
        message: speak(canSave ? 'unsaved_note' : 'unsaved_note_lost'),
        confirmText: speak(canSave ? saveLabel : 'discard'),
        cancelText: speak('keep_editing'),
        altText: canSave ? speak('discard') : undefined,
        danger: !canSave,
        resolve: v => resolve(saveAnswerOf(v, canSave)),
    }));

export const showAlert = (message: string, title?: string): Promise<void> =>
    new Promise(resolve => emit({
        id: ++counter,
        message: speak(message),
        title: title ? speak(title) : undefined,
        confirmText: speak('ok'),
        cancelText: null,
        resolve: () => resolve(),
    }));

// The host arrives, and leaves.
export const attachDialogHost = (l: DialogListener): (() => void) => {
    listeners.push(l);
    return () => { listeners = listeners.filter(x => x !== l); };
};

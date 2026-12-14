import { ReactNode, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { speak } from '../../utils/translations';
import { askToSave } from '../../services/dialogBus';

// THE ONE MODAL SHELL (ring 2026-09-03) — every dialog in the app wears this skin: the same
// backdrop, panel, header and close, and the same buttons (modalButton / ModalActions below),
// so a modal reads as a modal wherever it opens. The global Dialog (alert / confirm) and the
// crop editor render their own panels because they must STACK above an open Modal, but they
// dress from these very classes; nothing else hand-rolls an overlay.
export const MODAL_BACKDROP = 'fixed inset-0 flex items-center justify-center bg-slate-900/90 backdrop-blur-md';
export const MODAL_PANEL = 'w-full rounded-2xl bg-white shadow-2xl animate-in fade-in zoom-in-95 dark:bg-slate-900';
export const MODAL_TITLE = 'font-semibold text-slate-800 dark:text-slate-100';
export const MODAL_CLOSE = 'p-1 rounded-full transition-colors text-slate-400 hover:bg-slate-100 hover:text-slate-600';

// The modal's buttons: one shape (rounded-xl, the same padding and weight), a hue per meaning.
// `primary` defaults to the app's emerald; a hue may name the action's own colour (sky for
// water and events, amber for a vision, red for danger). Secondary is the quiet cancel.
export type ModalButtonKind = 'primary' | 'secondary' | 'secondary-dark' | 'danger' | 'danger-quiet' | 'ghost';
export type ModalButtonHue = 'emerald' | 'sky' | 'amber' | 'indigo' | 'violet' | 'red' | 'slate';
const HUES: Record<ModalButtonHue, string> = {
    // emerald and sky both wear the theme now (index.css .btn-theme, ring 2026-09-27): the
    // node's one action colour, whatever the action's old hue said.
    emerald: 'btn-theme shadow-md',
    sky: 'btn-theme shadow-md',
    amber: 'bg-amber-500 text-white shadow-md hover:bg-amber-600',
    indigo: 'bg-indigo-600 text-white shadow-md hover:bg-indigo-500',
    violet: 'bg-violet-600 text-white shadow-md hover:bg-violet-500',
    red: 'bg-red-600 text-white shadow-md hover:bg-red-700',
    slate: 'bg-slate-800 text-white shadow-md hover:bg-slate-700',
};
export const modalButton = (
    kind: ModalButtonKind = 'primary',
    opts: { hue?: ModalButtonHue; full?: boolean; extra?: string } = {},
): string => {
    const base = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100';
    const look = kind === 'primary' ? HUES[opts.hue || 'emerald']
        : kind === 'danger' ? HUES.red
        : kind === 'secondary' ? 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
        : kind === 'secondary-dark' ? 'border border-white/20 bg-white/10 text-white hover:bg-white/20 dark:bg-slate-900/10'
        // A letting-go that is not the question's main act (askToSave's "Discard"): red, but quiet.
        : kind === 'danger-quiet' ? 'border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:bg-slate-900 dark:text-rose-300'
        : 'text-slate-500 hover:bg-slate-100';
    return [base, look, opts.full === false ? '' : 'w-full', opts.extra || ''].filter(Boolean).join(' ');
};

// "Save" from the unsaved-changes question: the form submits as if its own button were pressed
// (the browser's own checks first, then the form's handler, which closes the modal on success).
export const submitForm = (formId: string): void => {
    (document.getElementById(formId) as HTMLFormElement | null)?.requestSubmit();
};

// A row of modal buttons — the quiet one beside the decisive one, each taking its share.
export const ModalActions = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
    <div className={`flex gap-3 ${className}`}>{children}</div>
);

interface ModalProps {
    children?: ReactNode;
    onClose: () => void;
    title: string;
    backgroundImage?: string;
    fullScreenOnMobile?: boolean;
    innerGlow?: boolean;
    wide?: boolean;
    // THE PINNED ROW (ring 2026-12-14): the modal's decisive buttons, held in the frame beneath
    // the scrolling body so they are in sight however long the form grows. A form's submit
    // seated here names its form (`<button type="submit" form={formId}>`). Given as a function it
    // receives the frame's own closing, so a Cancel there asks about pending changes as × does.
    footer?: ReactNode | ((close: () => void) => ReactNode);
    // A FORM'S PENDING CHANGES: asked only when the reader closes (Escape, ×, a pinned Cancel),
    // never while typing — true when the form holds what it did not hold when it opened
    // (hooks/usePending).
    pending?: () => boolean;
    // How the form saves when the reader answers "Save" (usually its form's requestSubmit());
    // the form's own submit closes it on success, and keeps it open on a refusal. Given only
    // while the form's own button could be pressed: requestSubmit() does not ask whether that
    // button is disabled. Absent, the question offers only Discard and Keep editing — as it does
    // where the act seals a chain (a growth, a planting): that is pressed on its own button.
    onSave?: () => void;
    // The saving answer's words: the form's own button's key ("create_event"); "Save changes"
    // by default.
    saveLabel?: string;
}

export const Modal = ({ children, onClose, title, backgroundImage, fullScreenOnMobile, innerGlow, wide, footer, pending, onSave, saveLabel }: ModalProps) => {
    const desktopWidth = wide ? 'sm:max-w-2xl' : 'sm:max-w-md';
    const titleId = useId();
    // One question at a time: a second Escape while it is asked asks nothing more.
    const asking = useRef(false);
    // Closing: at once when nothing is pending; otherwise the reader chooses (dialogBus askToSave).
    const requestClose = async () => {
        if (asking.current) return;
        if (!pending?.()) { onClose(); return; }
        asking.current = true;
        try {
            const answer = await askToSave(!!onSave, saveLabel);
            if (answer === 'save') onSave?.();
            else if (answer === 'discard') onClose();
        } finally {
            asking.current = false;
        }
    };
    // Escape closes, like every dialog a reader has met. (The backdrop does NOT: a tap beside a
    // half-filled form must never throw the form away.) Re-bound each render, so it always asks
    // with this render's form.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') void requestClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });
    // Portaled to <body>: a Modal is often rendered inside a stacking context (the sticky z-30
    // nav, a transformed card) where its own z-index is capped below root overlays like the
    // body-portaled mobile menu (z-95) — so it would paint UNDER the menu no matter its z-index,
    // and a confirm inside it would need a second tap. At the body it is truly on top.
    // z-[98]: above the mobile menu (95), below dialogs (100) so a confirm/alert still layers up.
    return createPortal(
    <div className={`${MODAL_BACKDROP} z-[98] ${fullScreenOnMobile ? 'p-0 sm:p-4' : 'p-4'}`}>
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={`shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 ${backgroundImage ? 'text-white' : 'bg-white dark:bg-slate-900'} ${
                fullScreenOnMobile
                    ? `w-full h-full max-h-full rounded-none sm:h-auto sm:max-h-[90vh] sm:w-full ${desktopWidth} sm:rounded-2xl`
                    : `w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] rounded-2xl`
            }`}
            style={backgroundImage ? { backgroundImage: `url("${backgroundImage}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
        >
            <div className={`shrink-0 px-4 py-3 border-b flex justify-between items-center ${backgroundImage ? 'bg-slate-900/90 border-white/10 backdrop-blur-md' : 'bg-slate-50 border-slate-100 dark:bg-slate-900 dark:border-slate-800'}`}>
                <h3 id={titleId} className={backgroundImage ? 'font-semibold text-emerald-100 drop-shadow-md' : MODAL_TITLE}>{title}</h3>
                <button type="button" onClick={() => void requestClose()} aria-label={speak('close')} className={backgroundImage ? 'p-1 rounded-full transition-colors text-white/80 hover:bg-white/20 hover:text-white' : MODAL_CLOSE}>&times;</button>
            </div>
            <div className={`flex-1 overflow-y-auto p-4 ${backgroundImage ? 'bg-slate-900/90 backdrop-blur-md' : ''} ${innerGlow ? 'shadow-[inset_0_0_70px_rgba(16,185,129,0.35)]' : ''}`}>
                {children}
            </div>
            {footer && (
                <div className={`shrink-0 border-t px-4 py-3 ${backgroundImage ? 'bg-slate-900/90 border-white/10 backdrop-blur-md' : 'bg-white border-slate-100 dark:bg-slate-900 dark:border-slate-800'}`}>
                    {typeof footer === 'function' ? footer(() => void requestClose()) : footer}
                </div>
            )}
        </div>
    </div>,
    document.body,
    );
};

import { describe, it, expect, afterEach } from 'vitest';
import { askToSave, saveAnswerOf, showConfirm, attachDialogHost, type DialogReq } from '../src/services/dialogBus';
import en from '../src/utils/dictionaries/en';

// THE UNSAVED-CHANGES QUESTION (ring 2026-12-14): a form closed with changes not yet saved asks
// — save, let go, or stay. A stray tap (the backdrop, the quiet button) never throws a draft away.

let detach: (() => void) | null = null;
afterEach(() => { detach?.(); detach = null; });

// The host the face would be: it keeps the last question asked.
const host = () => {
  const seen: DialogReq[] = [];
  detach = attachDialogHost(d => { if (d) seen.push(d); });
  return seen;
};

describe('saveAnswerOf', () => {
  it('with a way to save: the decisive button saves, the third lets go, the quiet one stays', () => {
    expect(saveAnswerOf('confirm', true)).toBe('save');
    expect(saveAnswerOf('alt', true)).toBe('discard');
    expect(saveAnswerOf('cancel', true)).toBe('stay');
  });
  it('without one: the decisive button is the letting go, and nothing ever reads as a save', () => {
    expect(saveAnswerOf('confirm', false)).toBe('discard');
    expect(saveAnswerOf('alt', false)).toBe('discard');
    expect(saveAnswerOf('cancel', false)).toBe('stay');
  });
});

describe('askToSave', () => {
  it('offers save · discard · keep editing, in the reader\'s words', async () => {
    const seen = host();
    const answer = askToSave(true);
    const q = seen[0];
    expect(q.title).toBe(en.unsaved_title);
    expect(q.message).toBe(en.unsaved_note);
    expect(q.confirmText).toBe(en.save_changes);
    expect(q.altText).toBe(en.discard);
    expect(q.cancelText).toBe(en.keep_editing);
    expect(q.danger).toBeFalsy();
    q.resolve('confirm');
    await expect(answer).resolves.toBe('save');
  });

  it('the saving answer wears the form\'s own words', async () => {
    const seen = host();
    const answer = askToSave(true, 'create_event');
    expect(seen[0].confirmText).toBe(en.create_event);
    seen[0].resolve('confirm');
    await expect(answer).resolves.toBe('save');
  });

  it('the backdrop (cancel) keeps the form open', async () => {
    const seen = host();
    const answer = askToSave(true);
    seen[0].resolve('cancel');
    await expect(answer).resolves.toBe('stay');
  });

  it('a form that cannot save yet says what will be lost, and offers only the letting go and the staying', async () => {
    const seen = host();
    const answer = askToSave(false);
    const q = seen[0];
    expect(q.message).toBe(en.unsaved_note_lost);
    expect(q.confirmText).toBe(en.discard);
    expect(q.altText).toBeUndefined();
    expect(q.danger).toBe(true);
    q.resolve('confirm');
    await expect(answer).resolves.toBe('discard');
  });
});

describe('showConfirm keeps its two answers', () => {
  it('only the decisive button is a yes', async () => {
    const seen = host();
    const yes = showConfirm('delete_event_confirm');
    seen[0].resolve('confirm');
    await expect(yes).resolves.toBe(true);
    const no = showConfirm('delete_event_confirm');
    seen[1].resolve('alt');
    await expect(no).resolves.toBe(false);
  });
});

import { useState } from 'react';
import { sameValue } from '../domain/autosave';

// A FORM'S PENDING CHANGES (ui/Modal `pending`, ring 2026-12-14): what the form held when it
// opened, against what it holds now — by value (domain/autosave sameValue: canonical JSON, key
// order and a missing field against undefined are one). It answers only when asked, at the
// moment of closing, so a long draft (a generated picture's data address) is never compared
// on every keystroke.
export const usePending = (now: unknown): (() => boolean) => {
  const [opened] = useState(() => now);
  return () => !sameValue(opened, now);
};

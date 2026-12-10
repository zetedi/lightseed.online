import { useCallback } from 'react';
import { updateLifetree } from '@backend';
import { announce } from '../services/refreshBus';
import type { PieceMarks, RoomMarks } from '../domain/bedUnit';

// THE KEEPER'S HAND FOR ROOMS AND FURNITURE (domain/bedUnit, ring 2026-12-10). A room and a
// piece of furniture are marks on the beds that wear them, so naming a room, opening it to
// others or joining two beds is one write per bed, through the bed's own edit door (the same
// law that guards every other edit of a bed).
//
// Not guaranteed: that the writes land together — they are separate documents. If one fails
// the marks disagree for a moment, and marks that disagree read CLOSED (domain/bedUnit): a
// half-written change can make a set more private, never less. The hand throws, the face says
// so, and saving again mends it.
export type BedMarkWrite = { id: string; marks: Partial<RoomMarks & PieceMarks> };

export function useBedMarksHand(): (writes: BedMarkWrite[]) => Promise<void> {
  return useCallback(async (writes: BedMarkWrite[]) => {
    try {
      await Promise.all(writes.map(w => updateLifetree(w.id, w.marks)));
    } finally {
      // Whatever landed is announced, so every open list and calendar reads the beds again.
      announce('beds');
    }
  }, []);
}

import { describe, it, expect } from 'vitest';
import { arrivalOf, firstPresence } from '../src/domain/arrival';

// A view reads again each time it is returned to (domain/arrival; the home's banners).
describe('arrival: a view counts its returns', () => {
  const walk = (first: boolean, steps: boolean[]) => steps.reduce(arrivalOf, firstPresence(first)).arrivals;

  it('the first presence is not an arrival', () => {
    expect(firstPresence(true)).toEqual({ here: true, arrivals: 0 });
    expect(walk(true, [true, true])).toBe(0);
  });

  it('each return counts once; staying and leaving count nothing', () => {
    expect(walk(true, [false])).toBe(0);
    expect(walk(true, [false, true])).toBe(1);
    expect(walk(true, [false, true, true, true])).toBe(1);
    expect(walk(true, [false, true, false, true])).toBe(2);
  });

  it('a view born away arrives when it is first come to', () => {
    expect(walk(false, [false])).toBe(0);
    expect(walk(false, [true])).toBe(1);
  });

  it('an unchanged presence returns the same object, so a render does not loop', () => {
    const seen = firstPresence(true);
    expect(arrivalOf(seen, true)).toBe(seen);
    const left = arrivalOf(seen, false);
    expect(arrivalOf(left, false)).toBe(left);
  });
});

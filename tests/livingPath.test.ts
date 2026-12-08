import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LIVING_PATH, NOT_ON_THE_NODE } from './living/path';

// THE TWO WALKS KEEP STEP (ring 2026-12-08, the walk on both soils; tests/living/path.ts).
// The living suite runs only under its own soil (emulators there, PostgreSQL here), so this
// mirror runs in the everyday gate instead: it READS both files and holds their steps against
// the one named path. A step added to one soil fails here until the other walks it or
// NOT_ON_THE_NODE says why it cannot.

const read = (name: string) => readFileSync(join(__dirname, 'living', name), 'utf8');
const stepsOf = (source: string) => [...source.matchAll(/\bit\(step\('([A-Za-z]+)'/g)].map(m => m[1]);
const testsIn = (source: string) => [...source.matchAll(/^\s*(?:it|test)(?:\.\w+)?\(/gm)].length;

const origin = read('the-node-multiplies.living-test.ts');
const node = read('the-node-multiplies.postgres-test.ts');

describe('the living path is one, walked on both soils', () => {
  it('the path names each step once', () => {
    expect(new Set(LIVING_PATH).size).toBe(LIVING_PATH.length);
    // The vacuity floor: a parser that sees nothing would pass every comparison below.
    expect(LIVING_PATH.length).toBeGreaterThanOrEqual(24);
    expect(stepsOf(origin).length).toBeGreaterThanOrEqual(24);
  });

  it('the origin walks every step, in order, and nothing unnamed', () => {
    expect(stepsOf(origin)).toEqual([...LIVING_PATH]);
    expect(testsIn(origin)).toBe(LIVING_PATH.length);
  });

  it('the node walks every step, in order — except the ones it names with a reason', () => {
    const excused = Object.keys(NOT_ON_THE_NODE);
    for (const key of excused) {
      expect(LIVING_PATH as readonly string[]).toContain(key);
      expect((NOT_ON_THE_NODE as Record<string, string>)[key].trim().length, `a reason for ${key}`).toBeGreaterThan(20);
    }
    const walked = LIVING_PATH.filter(key => !excused.includes(key));
    expect(stepsOf(node)).toEqual(walked);
    expect(testsIn(node)).toBe(walked.length);
  });

  it('no step is skipped or singled out on either soil', () => {
    for (const source of [origin, node]) expect(source).not.toMatch(/\b(?:it|describe)\.(?:skip|only|todo)\b|\bx(?:it|describe)\(/);
  });
});

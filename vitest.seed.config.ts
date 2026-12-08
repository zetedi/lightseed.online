import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // …and the living walk on the node (tests/living/*.postgres-test.ts, ring 2026-12-08): the
    // same path the origin walks under the emulators, held wherever this suite runs.
    environment: 'node', include: ['tests/seed/*.postgres-test.ts', 'tests/living/*.postgres-test.ts'],
    testTimeout: 30_000, hookTimeout: 30_000,
  },
});

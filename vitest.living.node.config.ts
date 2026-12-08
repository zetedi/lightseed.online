import { defineConfig } from 'vitest/config';

// The living walk on the independent node (ring 2026-12-08): the same path as
// vitest.living.config.ts, against real PostgreSQL through the real API — no emulator.
//   npm run test:living:node        (PostgreSQL's bin on PATH or in SEED_PG_BIN)
// `npm run test:seed` runs this file too (vitest.seed.config.ts), so the node's walk is held
// wherever the node's own suite is — CI included.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/living/**/*.postgres-test.ts'],
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 120_000,
  },
});

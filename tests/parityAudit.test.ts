import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { uploadFileName } from '../src/domain/imageBytes';
import { seedMediaNeedsSignIn, seedMediaPath } from '../src/domain/seedMedia.mjs';
import { seedDocsQuery } from '../src/domain/seedDocs.mjs';
import { defaultPersonas, defaultIntelligences } from '../src/domain/intelligenceCommons';
import en from '../src/utils/dictionaries/en';

// THE PARITY AUDIT (ring 2026-11-17): the small places where the independent node did less than
// the origin, each closed and held here.
const read = (path: string) => readFileSync(resolve(__dirname, '..', path), 'utf8');

describe('a picture\'s name is one both soils accept', () => {
  it('spaces, accents and symbols become a path the node\'s media door takes', () => {
    for (const name of ['My House (final) №2.JPG', 'ház képe.png', '家.webp', '  ..hidden  ', '']) {
      const filed = `communities/c1/lightHouses/${uploadFileName(name, 1700000000000)}`;
      expect(seedMediaPath(filed), name).toBe(filed);
    }
    expect(uploadFileName('a b.png', 5)).toBe('5-a_b.png');
    expect(uploadFileName('', 5)).toBe('5-picture');
  });
  it('the same name twice is two names', () => {
    expect(uploadFileName('roof.png', 1)).not.toBe(uploadFileName('roof.png', 2));
  });
});

describe('the plans shelf is carved out by its first segment, as in storage.rules', () => {
  it('plans/… needs a signed-in being; everything else is the world\'s', () => {
    expect(seedMediaNeedsSignIn('plans/house/draft.png')).toBe(true);
    expect(seedMediaNeedsSignIn('users/u1/plans/draft.png')).toBe(false);
    expect(seedMediaNeedsSignIn('plansfolder/x.png')).toBe(false);
    expect(seedMediaNeedsSignIn(undefined)).toBe(false);
  });
});

describe('a Light House is asked for by its true name', () => {
  it('the document door takes f.lid on light_houses', () => {
    const query = seedDocsQuery('light_houses', new URLSearchParams({ 'f.lid': '019a0000-0000-7000-8000-000000000001', limit: '1' }));
    expect(query).not.toBeNull();
    expect(read('src/services/independent/beings.ts')).toMatch(/where: \{ lid \}/);
  });
});

describe('the commons\' starting vocabulary is one list for both soils', () => {
  it('names the default voice and its persona', () => {
    expect(defaultPersonas().map(p => p.id)).toContain('persona-oracle');
    const voices = defaultIntelligences('some-model');
    expect(voices.map(v => v.id)).toContain('osiris');
    expect(voices.find(v => v.id === 'gemini-oracle')?.model).toBe('some-model');
  });
  it('both backends seed from it, and neither keeps its own copy', () => {
    for (const backend of ['firebase', 'independent']) {
      const source = read(`src/services/${backend}/intelligence.ts`);
      expect(source, backend).toMatch(/from '\.\.\/\.\.\/domain\/intelligenceCommons'/);
      expect(source, backend).not.toMatch(/id: 'persona-oracle'/);
    }
  });
});

describe('the boot-time hands do their work on the node', () => {
  it('the initiates mirror, the genesis hash and the commons are no longer empty functions', () => {
    const trees = read('src/services/independent/trees.ts');
    expect(trees).not.toMatch(/syncInitiatesMirror: typeof F\.syncInitiatesMirror = async \(\) => \{\};/);
    expect(trees).not.toMatch(/getGenesisHash: typeof F\.getGenesisHash = async \(\) => null;/);
    expect(read('src/services/independent/intelligence.ts')).not.toMatch(/ensureIntelligenceCommons: typeof F\.ensureIntelligenceCommons = async \(\) => \{\};/);
  });
});

// ONE WORD FOR ONE REFUSAL (ring 2026-12-08, the words). The living walks prove the words are
// the same on both soils for the refusals they walk; this holds the node's table to the shell's
// dictionary in the everyday gate, so a word the node says here always has a sentence.
describe('the node names these refusals by the origin\'s keys', () => {
  const server = read('seed/api/server.mjs');
  const table = server.match(/const NAMED_REFUSALS=\[([\s\S]*?)\];/)?.[1] ?? '';
  const named = [...table.matchAll(/\['(LS\d{3})',(\d{3}),'([a-z_]+)'\]/g)].map(m => ({ code: m[1], word: m[3] }));
  const tree = server.match(/(LS\d{3}): \[409, 'tree_last_keeper'\]/)?.[1];
  it('every named word is a key the shell can speak, and the database raises its code', () => {
    expect(named.map(n => n.word).sort()).toEqual(['block_not_carer', 'event_circle_no_participants',
      'event_circle_not_event', 'event_circle_not_hand', 'event_duplicate_not_hand']);
    expect(tree).toBeDefined();
    const migration = read('seed/schema/075_refusal_words.sql');
    for (const { code, word } of [...named, { code: String(tree), word: 'tree_last_keeper' }]) {
      expect(Object.hasOwn(en, word), word).toBe(true);
      expect(migration, word).toContain(`raise exception '${word}' using errcode='${code}'`);
    }
  });
  it('the shell matches the one word, not either of two', () => {
    expect(read('src/components/lifetree/LifetreeDetail.tsx')).toMatch(/m\.includes\('tree_last_keeper'\)/);
  });
});

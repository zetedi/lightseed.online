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

// ONE WORD FOR ONE REFUSAL (rings 2026-12-08, the words and the origin's words). The living
// walks prove the words are the same on both soils for the refusals they walk; this holds the
// node's whole table to the shell's dictionary and to the database in the everyday gate: a word
// the node says here always has a sentence, and the database raises it under the table's code.
describe('the node names these refusals by the origin\'s keys', () => {
  const server = read('seed/api/server.mjs');
  const table = server.match(/const NAMED_REFUSALS=\[([\s\S]*?)\];/)?.[1] ?? '';
  const named = [...table.matchAll(/\['(LS\d{3})',(\d{3}),'([a-z_]+)'(?:,'([a-z]+)')?\]/g)]
    .map(m => ({ code: m[1], status: Number(m[2]), word: m[3], param: m[4] as string | undefined }));
  const dictionary = en as unknown as Record<string, string>;
  // The migrations that restate the refusals (each `create or replace`s whole functions).
  const migrations = ['075_refusal_words.sql', '076_origin_words.sql', '077_stay_units.sql', '079_dissolution.sql'].map(name => read(`seed/schema/${name}`)).join('\n');
  const raised = [...migrations.matchAll(/raise exception '([a-z_]+)' using errcode='(LS\d{3})'(, detail=)?/g)]
    .map(m => ({ word: m[1], code: m[2], detail: !!m[3] }));
  // A word of the shared law that is NOT a dictionary key: the shell turns it into its sentence
  // where the refusal is heard, on both soils alike (the origin's callable says the same word).
  const SPOKEN_BY_THE_SHELL: Record<string, { file: string; key: string }> = {
    not_hand: { file: 'src/hooks/useCircleForming.ts', key: 'circle_form_not_hand' },
  };

  it('the table is read whole, and no code or word stands twice', () => {
    expect(named.length).toBeGreaterThanOrEqual(17); // the vacuity floor
    expect(named.length).toBe(table.split("['LS").length - 1);
    expect(new Set(named.map(n => n.code)).size).toBe(named.length);
    expect(new Set(named.map(n => n.word)).size).toBe(named.length);
  });

  it('every named word has a sentence in the shell', () => {
    for (const { word } of named) {
      const mapped = SPOKEN_BY_THE_SHELL[word];
      if (!mapped) { expect(Object.hasOwn(dictionary, word), word).toBe(true); continue; }
      expect(Object.hasOwn(dictionary, word), `${word} became a key: drop its shell mapping`).toBe(false);
      expect(read(mapped.file), word).toContain(`m.includes('${word}') ? '${mapped.key}'`);
      expect(Object.hasOwn(dictionary, mapped.key), mapped.key).toBe(true);
    }
  });

  it('the database raises each word under its code, and that code under no other word', () => {
    for (const { code, word } of named) {
      expect(raised.some(r => r.code === code && r.word === word), `${code} ${word}`).toBe(true);
      expect(raised.filter(r => r.code === code).map(r => r.word).filter(w => w !== word), code).toEqual([]);
    }
  });

  it('a refusal that carries a number carries it from the database to the sentence', () => {
    const counted = named.filter(n => n.param);
    expect(counted.map(n => n.word).sort()).toEqual(['limit_guarded', 'limit_lifetrees', 'limit_secret_trees', 'node_full_seed']);
    for (const { code, word, param } of counted) {
      expect(dictionary[word], word).toContain(`{${param}}`);
      const sites = raised.filter(r => r.code === code);
      expect(sites.length, word).toBeGreaterThan(0);
      expect(sites.every(r => r.detail), `${word} raises its ${param} as the detail`).toBe(true);
    }
    // …and a word that takes no number is raised without one the table would ignore.
    for (const { code, word } of named.filter(n => !n.param)) expect(raised.filter(r => r.code === code).some(r => r.detail), word).toBe(false);
  });

  it('no older table answers a named code first', () => {
    const elsewhere = server.replace(/const NAMED_REFUSALS=\[[\s\S]*?\];/, '');
    for (const { code } of named) expect(elsewhere, code).not.toMatch(new RegExp(`\\b${code}\\b`));
  });

  it('the shell matches the one word, not either of two', () => {
    expect(read('src/components/lifetree/LifetreeDetail.tsx')).toMatch(/m\.includes\('tree_last_keeper'\)/);
  });
});

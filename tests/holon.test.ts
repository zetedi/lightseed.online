import { describe, it, expect, beforeAll } from 'vitest';
import { HOLON_DRIVES, HOLON_KINDS, HOLON_LIVES, HOLON_DRIVE_WORDS, holonQuartersOf } from '../src/domain/holon';
import { DOMAIN_KEYS } from '../src/domain/words';
import { dictionaryOf, loadLanguage } from '../src/utils/translations';

// THE HOLON (domain/holon): four drives, told for each kind of being — and a quarter said to be
// lived only where a hand in the code lives it.

beforeAll(async () => { await Promise.all([loadLanguage('ar'), loadLanguage('zh')]); });

describe('the four drives', () => {
  it('are four, in the order they were named', () => {
    expect([...HOLON_DRIVES]).toEqual(['agency', 'communion', 'transcendence', 'dissolution']);
  });

  it('every kind of being answers all four, in that order', () => {
    for (const kind of HOLON_KINDS) {
      const quarters = holonQuartersOf(kind);
      expect(quarters.map(q => q.drive)).toEqual([...HOLON_DRIVES]);
      for (const q of quarters) {
        expect(q.name).toBe(HOLON_DRIVE_WORDS[q.drive].name);
        expect(q.meaning).toBe(HOLON_DRIVE_WORDS[q.drive].meaning);
        expect(q.lives).toBe(HOLON_LIVES[kind][q.drive]);
      }
    }
  });

  it('dissolution is claimed only where it is lived: the tree, and the person\'s last spend', () => {
    expect(HOLON_KINDS.filter(kind => HOLON_LIVES[kind].dissolution !== null)).toEqual(['tree', 'person']);
  });

  it('agency, communion and transcendence are told for every kind', () => {
    for (const kind of HOLON_KINDS) for (const drive of ['agency', 'communion', 'transcendence'] as const) {
      expect(HOLON_LIVES[kind][drive], `${kind}.${drive}`).not.toBeNull();
    }
  });

  it('no two quarters share a sentence', () => {
    const keys = HOLON_KINDS.flatMap(kind => HOLON_DRIVES.map(drive => HOLON_LIVES[kind][drive])).filter(Boolean);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('every word the holon speaks is in the domain\'s manifest and in every complete tongue', () => {
    const manifest = new Set<string>(DOMAIN_KEYS);
    const keys = [
      ...HOLON_DRIVES.flatMap(drive => [HOLON_DRIVE_WORDS[drive].name, HOLON_DRIVE_WORDS[drive].meaning]),
      ...HOLON_KINDS.flatMap(kind => HOLON_DRIVES.map(drive => HOLON_LIVES[kind][drive])).filter((k): k is NonNullable<typeof k> => k !== null),
    ];
    for (const key of keys) {
      expect(manifest.has(key), `manifest is missing '${key}'`).toBe(true);
      for (const lang of ['en', 'ar', 'zh'] as const) expect(dictionaryOf(lang)[key], `${lang} is missing '${key}'`).toBeTruthy();
    }
  });
});

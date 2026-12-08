import { describe, it, expect } from 'vitest';
import { seedRefusal } from '../src/domain/seedRefusal';
import { nodeCapacityGate, treePlantingGate, DEFAULT_NODE_LIMITS } from '../src/domain/limits';
import { speak } from '../src/utils/translations';

describe('the node\'s refusal, as the shell hears it', () => {
  it('a bare word passes as it is', () => {
    expect(seedRefusal({ error: 'no_tree' })).toBe('no_tree');
    expect(seedRefusal({ error: 'forbidden', params: null })).toBe('forbidden');
  });
  it('a body that names nothing usable is api_unavailable', () => {
    for (const said of [null, undefined, 'no_tree', [], {}, { error: 5 }, { error: '' }, { error: 'Not A Word' }, { error: 'x'.repeat(65) }, { error: 'a::{"b":1}' }]) {
      expect(seedRefusal(said)).toBe('api_unavailable');
    }
  });
  it('a word with its number is the origin\'s own spoken line', () => {
    const full = nodeCapacityGate({ hostedCount: 144, faceCount: 0 }, 'community', DEFAULT_NODE_LIMITS);
    expect(seedRefusal({ error: 'node_full_seed', params: { max: DEFAULT_NODE_LIMITS.maxNodeCommunities } })).toBe(full);
    const planted = Array.from({ length: DEFAULT_NODE_LIMITS.maxLifetrees }, () => ({ treeType: 'LIFETREE' }));
    const capped = treePlantingGate(planted, 'LIFETREE', DEFAULT_NODE_LIMITS);
    expect(seedRefusal({ error: 'limit_lifetrees', params: { max: DEFAULT_NODE_LIMITS.maxLifetrees } })).toBe(capped);
    // …and it speaks: the number lands in the sentence, no hole left.
    const sentence = speak(String(capped));
    expect(sentence).toContain(String(DEFAULT_NODE_LIMITS.maxLifetrees));
    expect(sentence).not.toContain('{max}');
  });
  it('params that are not small plain numbers are dropped whole; the word still speaks', () => {
    for (const params of [{ max: '12' }, { max: -1 }, { max: 1.5 }, { max: Number.MAX_SAFE_INTEGER + 1 }, { 'm-x': 1 }, { Max: 1 }, {}, [1],
      { a: 1, b: 2, c: 3, d: 4, e: 5 }, { max: 12, html: '<b>' }]) {
      expect(seedRefusal({ error: 'limit_guarded', params })).toBe('limit_guarded');
    }
  });
});

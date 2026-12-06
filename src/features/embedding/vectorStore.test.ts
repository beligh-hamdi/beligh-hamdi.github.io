import { describe, expect, it } from 'vitest';
import { createMemoryVectorCache, createVectorCache, hashText } from './vectorStore';

describe('hashText', () => {
  it('is stable and sensitive to changes', () => {
    expect(hashText('hello')).toBe(hashText('hello'));
    expect(hashText('hello')).not.toBe(hashText('hellp'));
    expect(hashText('')).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe('vector cache', () => {
  it('returns stored vectors in key order and undefined for misses', async () => {
    const cache = createMemoryVectorCache();
    await cache.putMany([
      ['a', Float32Array.from([1, 2])],
      ['b', Float32Array.from([3, 4])],
    ]);
    const [b, missing, a] = await cache.getMany(['b', 'zzz', 'a']);
    expect(Array.from(b!)).toEqual([3, 4]);
    expect(missing).toBeUndefined();
    expect(Array.from(a!)).toEqual([1, 2]);
  });

  it('clears everything', async () => {
    const cache = createMemoryVectorCache();
    await cache.putMany([['a', Float32Array.from([1])]]);
    await cache.clear();
    expect((await cache.getMany(['a']))[0]).toBeUndefined();
  });

  it('falls back to memory when IndexedDB is not available', async () => {
    const cache = createVectorCache('test-db-without-idb');
    await cache.putMany([['k', Float32Array.from([0.5])]]);
    expect(Array.from((await cache.getMany(['k']))[0]!)).toEqual([0.5]);
  });
});

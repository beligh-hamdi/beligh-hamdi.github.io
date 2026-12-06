import { describe, expect, it } from 'vitest';
import { cosine, rankBySimilarity, reciprocalRankFusion } from './rank';
import { combineResults, type Passage } from './search';
import type { SiteChunk } from '../../data/search/siteIndex';

const chunk = (id: string, url: string): SiteChunk => ({ id, kind: 'post', title: id, url, text: id, extra: '' });
const passage = (id: string, url: string, vector: number[]): Passage => ({ chunk: chunk(id, url), vector: Float32Array.from(vector) });

describe('rank', () => {
  it('computes cosine similarity', () => {
    expect(cosine(Float32Array.from([1, 0]), Float32Array.from([1, 0]))).toBeCloseTo(1);
    expect(cosine(Float32Array.from([1, 0]), Float32Array.from([0, 1]))).toBeCloseTo(0);
    expect(cosine(Float32Array.from([0, 0]), Float32Array.from([1, 1]))).toBe(0);
  });

  it('sorts by similarity, best first', () => {
    const ranked = rankBySimilarity(Float32Array.from([1, 0]), [Float32Array.from([0, 1]), Float32Array.from([1, 0.1])], ['far', 'near']);
    expect(ranked.map((r) => r.id)).toEqual(['near', 'far']);
  });

  it('fuses rankings so an id found by both lists wins', () => {
    const fused = reciprocalRankFusion([['a', 'b', 'c'], ['c', 'd']], 60);
    expect(fused[0].id).toBe('c');
    expect(fused.map((f) => f.id).sort()).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('combineResults', () => {
  const passages = [
    passage('p1', '/blog/a', [1, 0]),
    passage('p2', '/blog/a', [0.9, 0.1]),
    passage('p3', '/blog/a', [0.8, 0.2]),
    passage('p4', '/blog/b', [0, 1]),
  ];
  const base = { queryVector: Float32Array.from([1, 0]), keywordIds: ['p4'], limit: 10, perUrl: 2, rrfK: 60, minScore: 0.2 };

  it('semantic mode ranks by cosine, drops weak matches and caps one page', () => {
    const hits = combineResults(passages, { ...base, mode: 'semantic' });
    expect(hits.map((h) => h.chunk.id)).toEqual(['p1', 'p2']);
    expect(hits[0].semantic).toBeCloseTo(1);
  });

  it('keyword mode keeps the word order and has no similarity', () => {
    const hits = combineResults(passages, { ...base, mode: 'keyword', queryVector: null });
    expect(hits.map((h) => h.chunk.id)).toEqual(['p4']);
    expect(hits[0].semantic).toBeNull();
  });

  it('hybrid mode merges both lists', () => {
    const hits = combineResults(passages, { ...base, mode: 'hybrid' });
    expect(hits.map((h) => h.chunk.id)).toEqual(expect.arrayContaining(['p1', 'p4']));
  });

  it('ignores keyword ids that are not indexed and respects the limit', () => {
    const hits = combineResults(passages, { ...base, mode: 'hybrid', keywordIds: ['gone', 'p4'], limit: 1 });
    expect(hits).toHaveLength(1);
  });
});

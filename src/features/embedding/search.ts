import type { SiteChunk } from '../../data/search/siteIndex';
import { rankBySimilarity, reciprocalRankFusion } from './rank';

export type SearchMode = 'hybrid' | 'semantic' | 'keyword';

export interface Passage {
  chunk: SiteChunk;
  vector: Float32Array;
}

export interface Hit {
  chunk: SiteChunk;
  /** Cosine similarity to the query (null when the mode ignores meaning). */
  semantic: number | null;
}

export interface CombineOptions {
  mode: SearchMode;
  /** The embedded query; required unless the mode is 'keyword'. */
  queryVector: Float32Array | null;
  /** Chunk ids matched by words (MiniSearch), best first. */
  keywordIds: string[];
  limit: number;
  /** Most passages shown from one page. */
  perUrl: number;
  rrfK: number;
  /** Passages less similar than this are not "semantic" matches. */
  minScore: number;
}

/** Ranks passages by meaning, by words, or both (reciprocal rank fusion), one page at most `perUrl` times. */
export function combineResults(passages: Passage[], options: CombineOptions): Hit[] {
  const { mode, queryVector, limit, perUrl, rrfK, minScore } = options;
  const byId = new Map(passages.map((passage) => [passage.chunk.id, passage]));
  const similarity = new Map<string, number>();
  let semanticIds: string[] = [];
  if (mode !== 'keyword' && queryVector) {
    const ranked = rankBySimilarity(queryVector, passages.map((p) => p.vector), passages.map((p) => p.chunk.id));
    for (const { id, score } of ranked) similarity.set(id, score);
    semanticIds = ranked.filter((entry) => entry.score >= minScore).map((entry) => entry.id);
  }
  const keywordIds = mode === 'semantic' ? [] : options.keywordIds.filter((id) => byId.has(id));
  const order =
    mode === 'hybrid'
      ? reciprocalRankFusion([semanticIds, keywordIds], rrfK).map((entry) => entry.id)
      : mode === 'semantic'
        ? semanticIds
        : keywordIds;

  const used = new Map<string, number>();
  const hits: Hit[] = [];
  for (const id of order) {
    const passage = byId.get(id);
    if (!passage) continue;
    const count = used.get(passage.chunk.url) ?? 0;
    if (count >= perUrl) continue;
    used.set(passage.chunk.url, count + 1);
    hits.push({ chunk: passage.chunk, semantic: similarity.get(id) ?? null });
    if (hits.length >= limit) break;
  }
  return hits;
}

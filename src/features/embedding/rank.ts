export function cosine(a: Float32Array, b: Float32Array): number {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return normA && normB ? dot / Math.sqrt(normA * normB) : 0;
}

export interface Scored {
  id: string;
  score: number;
}

/** Ids sorted by cosine similarity to the query, best first. */
export function rankBySimilarity(query: Float32Array, vectors: Float32Array[], ids: string[]): Scored[] {
  return vectors
    .map((vector, i) => ({ id: ids[i], score: cosine(query, vector) }))
    .sort((a, b) => b.score - a.score);
}

/** Reciprocal rank fusion: merges several ranked id lists; each id scores the sum of 1 / (k + rank). */
export function reciprocalRankFusion(lists: string[][], k: number): Scored[] {
  const scores = new Map<string, number>();
  for (const list of lists) {
    list.forEach((id, rank) => scores.set(id, (scores.get(id) ?? 0) + 1 / (k + rank + 1)));
  }
  return [...scores].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score);
}

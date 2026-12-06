import type { EmbeddingEngineLike } from './engine';

/** A deterministic stand-in for EmbeddingGemma: hashes words into a normalized bag-of-words vector. */
export function createFakeEmbeddingEngine(dimensions = 64): EmbeddingEngineLike & { calls: number; loaded: string | null } {
  const embedText = (text: string) => {
    const vector = new Float32Array(dimensions);
    for (const word of text.toLowerCase().match(/[a-zàâçéèêëîïôûùüÿ0-9]+/g) ?? []) {
      let hash = 5381;
      for (let i = 0; i < word.length; i += 1) hash = (Math.imul(hash, 33) + word.charCodeAt(i)) >>> 0;
      vector[hash % dimensions] += 1;
    }
    const norm = Math.hypot(...vector) || 1;
    return vector.map((value) => value / norm);
  };
  const fake = {
    calls: 0,
    loaded: null as string | null,
    async load(_model: Blob | null, variant: { id: string }) {
      fake.loaded = variant.id;
    },
    async embed(inputs: (string | Blob)[]) {
      fake.calls += 1;
      return inputs.map((input) => (typeof input === 'string' ? embedText(input) : embedText(String(input.size))));
    },
    async dispose() {
      fake.loaded = null;
    },
  };
  return fake;
}

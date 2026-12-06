import { hashText, type VectorCache } from './vectorStore';

export interface IndexInput {
  id: string;
  /** The exact text that gets embedded (prefix included). */
  text: string;
}

export interface IndexDeps {
  embed: (texts: string[]) => Promise<Float32Array[]>;
  cache: VectorCache;
  /** Identifies the model and vector size, so a different model never reuses vectors. */
  keyPrefix: string;
  batchSize: number;
  onProgress?: (done: number, total: number) => void;
  signal?: AbortSignal;
}

/** Embeds every passage, reusing cached vectors and storing new ones. Returns vectors in input order. */
export async function embedPassages(inputs: IndexInput[], deps: IndexDeps): Promise<Float32Array[]> {
  const keys = inputs.map((input) => `${deps.keyPrefix}:${hashText(input.text)}`);
  const cached = await deps.cache.getMany(keys);
  const vectors = cached.slice();
  const missing = vectors.flatMap((vector, i) => (vector ? [] : [i]));
  let done = inputs.length - missing.length;
  deps.onProgress?.(done, inputs.length);

  for (let start = 0; start < missing.length; start += deps.batchSize) {
    if (deps.signal?.aborted) throw new DOMException('Indexing was cancelled.', 'AbortError');
    const batch = missing.slice(start, start + deps.batchSize);
    const embedded = await deps.embed(batch.map((i) => inputs[i].text));
    batch.forEach((inputIndex, j) => {
      vectors[inputIndex] = embedded[j];
    });
    await deps.cache.putMany(batch.map((inputIndex, j) => [keys[inputIndex], embedded[j]] as [string, Float32Array]));
    done += batch.length;
    deps.onProgress?.(done, inputs.length);
  }
  return vectors as Float32Array[];
}

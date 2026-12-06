import { EMBEDDING_SETTINGS } from '../../data/search/embedding';

export interface EmbeddingVariant {
  id: string;
  /** True when the variant can embed images. */
  vision: boolean;
}

/** The part of EmbeddingGemma 2 the page depends on (a mock replaces it in tests). */
export interface EmbeddingEngineLike {
  /** Loads the model; `model` is null when the implementation needs no model file (tests). */
  load(model: Blob | null, variant: EmbeddingVariant): Promise<void>;
  /** Embeds texts or images into normalized vectors of the configured size. */
  embed(inputs: (string | Blob)[]): Promise<Float32Array[]>;
  dispose(): Promise<void>;
}

declare global {
  interface Window {
    /** Test seam: when set, the semantic search page uses this engine and skips the model download. */
    __EMBEDDING_ENGINE__?: EmbeddingEngineLike;
  }
}

export const getInjectedEmbeddingEngine = (): EmbeddingEngineLike | null =>
  typeof window === 'undefined' ? null : (window.__EMBEDDING_ENGINE__ ?? null);

/** EmbeddingGemma 2 in the browser through LiteRT-LM (imported lazily, only after the visitor opts in). */
export function createLiteRtEmbeddingEngine(): EmbeddingEngineLike {
  type LiteRt = typeof import('@litert-lm/core');
  let engine: Awaited<ReturnType<LiteRt['EmbeddingEngine']['create']>> | null = null;

  return {
    async load(model, variant) {
      if (!model) throw new Error('A model file is required.');
      const lib = await import('@litert-lm/core');
      engine = await lib.EmbeddingEngine.create({
        model,
        maxInputLength: EMBEDDING_SETTINGS.maxInputLength,
        ...(variant.vision ? { visionBackend: lib.Backend.GPU } : {}),
      });
    },

    async embed(inputs) {
      if (!engine) throw new Error('The model is not loaded.');
      const options = { normalize: true, outputSize: EMBEDDING_SETTINGS.outputSize };
      const results =
        inputs.length > 1 && inputs.every((input) => typeof input === 'string')
          ? await engine.computeEmbeddingBatch(inputs, options)
          : await Promise.all(inputs.map((input) => engine!.computeEmbedding(input, options)));
      return results.map((result) => Float32Array.from(result.embedding));
    },

    async dispose() {
      await engine?.delete();
      engine = null;
    },
  };
}

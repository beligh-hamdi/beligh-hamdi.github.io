import embeddingData from './embedding.json';
import type { ModelCatalogEntry } from '../../features/agent/modelStore';

export interface EmbeddingModelOption extends ModelCatalogEntry {
  /** True when the variant can embed images (cross-modal search). */
  vision: boolean;
  /** Approximate download size in megabytes. */
  sizeMb: number;
}

interface EmbeddingJson {
  store: { cacheName: string; recordKey: string; dbName: string };
  models: EmbeddingModelOption[];
  embedding: { maxInputLength: number; outputSize: number; batchSize: number };
  prefixes: { query: string; document: string };
  search: { limit: number; perUrl: number; rrfK: number; minScore: number };
}

const data = embeddingData as EmbeddingJson;

export const EMBEDDING_STORE = data.store;
export const EMBEDDING_MODELS = data.models;
export const DEFAULT_EMBEDDING_MODEL = data.models.find((model) => model.default) ?? data.models[0];
export const EMBEDDING_SETTINGS = data.embedding;
export const EMBEDDING_PREFIXES = data.prefixes;
export const EMBEDDING_SEARCH = data.search;

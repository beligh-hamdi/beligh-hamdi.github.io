import { MODEL_CACHE_NAMES } from '../../core/pwa/modelCaches';
import { store, type RootState } from '../../core/store/store';
import { ASSISTANT_MODEL, ASSISTANT_MODELS } from '../../data/tools/assistant';
import { EMBEDDING_MODELS, EMBEDDING_STORE } from '../../data/search/embedding';
import { LAYA } from '../../data/tools/laya';
import { removeAssistantModel, unloadAssistant } from '../agent/controller';
import { removeEmbeddingModel, unloadEmbedding } from '../embedding/controller';
import { removeLayaModel, unloadLaya } from '../laya/controller';
import { unloadMedGemma } from '../medgemma/controller';

/** Which models are loaded in memory (or being downloaded or loaded) right now. */
export function activeModels(state: RootState) {
  return {
    assistant: ['downloading', 'loading', 'ready', 'generating'].includes(state.agent.status),
    embedding: ['downloading', 'loading', 'indexing', 'ready'].includes(state.embedding.status),
    laya: ['downloading', 'loading', 'ready'].includes(state.laya.status),
    medgemma: ['loading', 'ready', 'generating'].includes(state.medgemma.status),
  };
}

export const countLoadedModels = (state: RootState): number =>
  Object.values(activeModels(state)).filter(Boolean).length;

/** A tool the browser cannot run (or still checking) has nothing to unload or delete through its controller. */
const usable = (status: string) => status !== 'checking' && status !== 'unsupported';

/** Frees the memory and GPU of every loaded model. Downloaded files stay, so the next start is fast. */
export async function unloadAllModels(): Promise<void> {
  const active = activeModels(store.getState());
  await Promise.allSettled([
    active.assistant ? unloadAssistant() : undefined,
    active.embedding ? unloadEmbedding() : undefined,
    active.laya ? unloadLaya() : undefined,
    active.medgemma ? unloadMedGemma() : undefined,
  ]);
}

/**
 * Unloads every model and deletes every downloaded one, with the parts of unfinished downloads and the ONNX
 * runtime cache, as if the site had never downloaded a model. Settings (theme, language) are kept.
 */
export async function removeAllModels(): Promise<void> {
  await unloadAllModels();
  const state = store.getState();
  await Promise.allSettled([
    usable(state.agent.status) ? removeAssistantModel() : undefined,
    usable(state.embedding.status) ? removeEmbeddingModel() : undefined,
    usable(state.laya.status) ? removeLayaModel() : undefined,
  ]);
  // Whatever the controllers did not reach: every model cache and record.
  if (typeof caches !== 'undefined') {
    await Promise.allSettled(MODEL_CACHE_NAMES.map((name) => caches.delete(name)));
  }
  try {
    for (const key of [ASSISTANT_MODEL.recordKey, ASSISTANT_MODEL.loadingKey, EMBEDDING_STORE.recordKey, LAYA.recordKey]) {
      localStorage.removeItem(key);
    }
  } catch {
    /* storage unavailable */
  }
}

export type StoredModelKind = 'assistant' | 'embedding' | 'laya' | 'runtime';

/** What the browser holds for one tool, read without opening the model files (reading them would pin their space). */
export interface StoredModel {
  kind: StoredModelKind;
  /** The Cache Storage cache that holds the files. */
  cacheName: string;
  stored: boolean;
  /** Entries in the cache: the parts of large files, plus small manifests. */
  entries: number;
  /** The downloaded model's id, from its record (assistant: e2b / e4b, embedding: text-270m …, laya: its variant). */
  modelId: string | null;
  /** Bytes, as recorded when the download finished. */
  size: number | null;
  /** Where the files were downloaded from. */
  sourceUrl: string | null;
}

const hfPage = (uri: string | undefined) => (uri ? uri.replace(/^hf:\/\//, 'https://huggingface.co/') : null);

function readJson(key: string): { id?: unknown; size?: unknown } | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as { id?: unknown; size?: unknown }) : null;
  } catch {
    return null;
  }
}

/** Every model cache of the site, with the model it holds, its size and its source. */
export async function describeStoredModels(): Promise<StoredModel[]> {
  const sources: { kind: StoredModelKind; cacheName: string; recordKey: string | null; source: (id: string | null) => string | null }[] = [
    {
      kind: 'assistant',
      cacheName: ASSISTANT_MODEL.cacheName,
      recordKey: ASSISTANT_MODEL.recordKey,
      source: (id) => hfPage((ASSISTANT_MODELS.find((model) => model.id === id) ?? ASSISTANT_MODELS[0]).uri),
    },
    {
      kind: 'embedding',
      cacheName: EMBEDDING_STORE.cacheName,
      recordKey: EMBEDDING_STORE.recordKey,
      source: (id) => hfPage((EMBEDDING_MODELS.find((model) => model.id === id) ?? EMBEDDING_MODELS[0]).uri),
    },
    { kind: 'laya', cacheName: LAYA.cacheName, recordKey: LAYA.recordKey, source: () => LAYA.portUrl },
    { kind: 'runtime', cacheName: 'ort-wasm', recordKey: null, source: () => null },
  ];
  const supported = typeof caches !== 'undefined';
  return Promise.all(
    sources.map(async ({ kind, cacheName, recordKey, source }) => {
      // keys() lists the entries without reading their bodies.
      const entries = supported && (await caches.has(cacheName)) ? (await (await caches.open(cacheName)).keys()).length : 0;
      const record = recordKey ? readJson(recordKey) : null;
      const modelId = typeof record?.id === 'string' ? record.id : null;
      const size = typeof record?.size === 'number' && record.size > 0 ? record.size : null;
      return {
        kind,
        cacheName,
        stored: entries > 0,
        entries,
        modelId,
        size: entries > 0 ? size : null,
        sourceUrl: kind === 'runtime' ? null : source(modelId),
      };
    }),
  );
}

/**
 * Above this, the site still stores more than its offline copy, fonts and search index. Right after a delete that
 * means the browser has not given the space back yet: once a model has been read in this session, Chrome keeps the
 * deleted files until it collects the page's memory, which in practice is often the next browser restart.
 */
export const APP_ONLY_STORAGE_BYTES = 150e6;

/** Whether any model cache (MODEL_CACHE_NAMES) holds files, from cache keys only; null without Cache Storage. */
export async function hasStoredModels(): Promise<boolean | null> {
  if (typeof caches === 'undefined') return null;
  try {
    const counts = await Promise.all(
      MODEL_CACHE_NAMES.map(async (name) => ((await caches.has(name)) ? (await (await caches.open(name)).keys()).length : 0)),
    );
    return counts.some((count) => count > 0);
  } catch {
    return null;
  }
}

/** Bytes this site stores (all storage, models included), when the browser can tell. */
export async function storageUsed(): Promise<number | null> {
  try {
    const estimate = await navigator.storage?.estimate?.();
    return typeof estimate?.usage === 'number' ? estimate.usage : null;
  } catch {
    return null;
  }
}

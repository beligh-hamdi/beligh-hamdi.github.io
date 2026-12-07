import { ASSISTANT_MODEL, ASSISTANT_MODELS } from '../../data/tools/assistant';
import { holdReload } from '../../core/pwa/reloadGuard';

export type AssistantErrorCode = 'downloadFailed' | 'loadFailed' | 'generateFailed' | 'storageFull';

export class AssistantError extends Error {
  constructor(
    public readonly code: AssistantErrorCode,
    cause?: unknown,
  ) {
    super(code, { cause });
  }
}

export interface ModelRecord {
  id: string;
  url: string;
  size: number;
}

export interface ModelCatalogEntry {
  id: string;
  /** hf:// URI of the model repository. */
  uri: string;
  default?: boolean;
}

/** Where a family of models is stored: Cache Storage name, localStorage record key, and the choices. */
export interface ModelCatalog {
  cacheName: string;
  recordKey: string;
  models: ModelCatalogEntry[];
}

export const isCacheSupported = () => typeof caches !== 'undefined';

/**
 * A downloader for one family of models (the chat model, the embedding model). The file lives in
 * Cache Storage; a small record in localStorage says which model it is.
 */
export function createModelStore(catalog: ModelCatalog) {
  const defaultModel = catalog.models.find((model) => model.default) ?? catalog.models[0];

  function readRecord(): ModelRecord | null {
    try {
      const raw = localStorage.getItem(catalog.recordKey);
      const parsed = raw ? (JSON.parse(raw) as Partial<ModelRecord>) : null;
      return parsed && typeof parsed.url === 'string'
        ? { id: typeof parsed.id === 'string' ? parsed.id : defaultModel.id, url: parsed.url, size: Number(parsed.size) || 0 }
        : null;
    } catch {
      return null;
    }
  }

  /** True when the (given, or any) model is stored in this browser. */
  async function isCached(modelId?: string): Promise<boolean> {
    const record = readRecord();
    if (!record || !isCacheSupported() || (modelId && record.id !== modelId)) return false;
    const cache = await caches.open(catalog.cacheName);
    return Boolean(await cache.match(record.url));
  }

  /** Resolves a model's hf:// URI to a download URL pinned to the repo's current commit. */
  async function resolveDownload(modelId: string, signal?: AbortSignal): Promise<{ id: string; url: string; size: number }> {
    const option = catalog.models.find((model) => model.id === modelId) ?? defaultModel;
    const { resolveModel } = await import('@litert-lm/core');
    const resolved = await resolveModel(option.uri, { signal });
    const model = resolved.model;
    if (typeof model === 'string') return { id: option.id, url: model, size: 0 };
    if (model instanceof Blob || model instanceof ReadableStream) throw new AssistantError('downloadFailed');
    return { id: option.id, url: model.url, size: model.size ?? 0 };
  }

  /** Downloads the model once into Cache Storage, reporting progress. Aborting stores nothing. */
  async function download(
    target: { id: string; url: string; size: number },
    onProgress: (loaded: number, total: number) => void,
    signal: AbortSignal,
  ): Promise<void> {
    const release = holdReload();
    try {
      const response = await fetch(target.url, { signal });
      if (!response.ok || !response.body) throw new AssistantError('downloadFailed');
      const total = Number(response.headers.get('content-length')) || target.size || 0;
      let loaded = 0;
      const counted = response.body.pipeThrough(
        new TransformStream<Uint8Array, Uint8Array>({
          transform(chunk, controller) {
            loaded += chunk.byteLength;
            onProgress(loaded, total);
            controller.enqueue(chunk);
          },
        }),
      );
      const cache = await caches.open(catalog.cacheName);
      const previous = readRecord();
      await cache.put(
        target.url,
        new Response(counted, {
          headers: { 'Content-Type': 'application/octet-stream', ...(total ? { 'Content-Length': String(total) } : {}) },
        }),
      );
      if (previous && previous.url !== target.url) await cache.delete(previous.url);
      localStorage.setItem(catalog.recordKey, JSON.stringify({ id: target.id, url: target.url, size: total || loaded }));
    } catch (error) {
      if (signal.aborted) throw error;
      if (error instanceof AssistantError) throw error;
      const quota = error instanceof DOMException && error.name === 'QuotaExceededError';
      throw new AssistantError(quota ? 'storageFull' : 'downloadFailed', error);
    } finally {
      release();
    }
  }

  async function openCached(): Promise<Blob> {
    const record = readRecord();
    if (!record) throw new AssistantError('loadFailed');
    const cache = await caches.open(catalog.cacheName);
    const response = await cache.match(record.url);
    if (!response) throw new AssistantError('loadFailed');
    return response.blob();
  }

  async function remove(): Promise<void> {
    const record = readRecord();
    localStorage.removeItem(catalog.recordKey);
    if (record && isCacheSupported()) {
      const cache = await caches.open(catalog.cacheName);
      await cache.delete(record.url);
    }
  }

  return { defaultModel, readRecord, isCached, resolveDownload, download, openCached, remove };
}

const assistantStore = createModelStore({
  cacheName: ASSISTANT_MODEL.cacheName,
  recordKey: ASSISTANT_MODEL.recordKey,
  models: ASSISTANT_MODELS,
});

export const readModelRecord = assistantStore.readRecord;
export const isModelCached = assistantStore.isCached;
export const resolveModelDownload = assistantStore.resolveDownload;
export const downloadModel = assistantStore.download;
export const openCachedModel = assistantStore.openCached;
export const deleteModel = assistantStore.remove;

import { ASSISTANT_MODEL, ASSISTANT_MODELS } from '../../data/tools/assistant';
import { holdReload } from '../../core/pwa/reloadGuard';
import { keepScreenAwake } from '../../shared/lib/wakeLock';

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
  /** Number of parts the file is stored in (absent: one entry, as stored by earlier versions). */
  parts?: number;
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
  /** Size of one stored part (tests use a small one). */
  partBytes?: number;
  /** Waits before each automatic retry of a failed download (tests use short ones). */
  retryDelaysMs?: number[];
}

export const isCacheSupported = () => typeof caches !== 'undefined';

/**
 * Phones refuse to store one Cache Storage entry of several GB, so the file is saved in parts of this size
 * (the Laya tool does the same). Parts also let a broken download resume where it stopped.
 */
const PART_BYTES = 32 * 1024 * 1024;
/** A dropped connection is retried by itself this many times, resuming from the last stored part. */
const RETRY_DELAYS_MS = [2000, 5000, 10000];

// Cache Storage ignores the fragment of a URL, so parts are told apart by a query string.
const partUrl = (url: string, index: number) => {
  const parsed = new URL(url);
  parsed.searchParams.set('part', String(index));
  return parsed.toString();
};

const binary = (body: BodyInit) => new Response(body, { headers: { 'Content-Type': 'application/octet-stream' } });

const isQuotaError = (error: unknown) => error instanceof DOMException && error.name === 'QuotaExceededError';

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });

/** Start and total size from a 206 response's Content-Range ("bytes 100-1233/1234"). */
const contentRange = (response: Response) => {
  const match = /bytes (\d+)-\d+\/(\d+|\*)/.exec(response.headers.get('content-range') ?? '');
  return { start: match ? Number(match[1]) : Number.NaN, total: match ? Number(match[2]) || 0 : 0 };
};

/** Abort reason of a download stopped because the visitor left the page: its parts are kept to resume later. */
export const KEEP_PARTIAL_DOWNLOAD = 'keep-partial-download';

/**
 * A downloader for one family of models (the chat model, the embedding model). The file lives in
 * Cache Storage in parts; a small record in localStorage says which model it is and how many parts it has.
 */
export function createModelStore(catalog: ModelCatalog) {
  const defaultModel = catalog.models.find((model) => model.default) ?? catalog.models[0];
  const partBytes = catalog.partBytes ?? PART_BYTES;
  const retryDelays = catalog.retryDelaysMs ?? RETRY_DELAYS_MS;

  function readRecord(): ModelRecord | null {
    try {
      const raw = localStorage.getItem(catalog.recordKey);
      const parsed = raw ? (JSON.parse(raw) as Partial<ModelRecord>) : null;
      return parsed && typeof parsed.url === 'string'
        ? {
            id: typeof parsed.id === 'string' ? parsed.id : defaultModel.id,
            url: parsed.url,
            size: Number(parsed.size) || 0,
            ...(typeof parsed.parts === 'number' ? { parts: parsed.parts } : {}),
          }
        : null;
    } catch {
      return null;
    }
  }

  /** The stored entries of a model file: its parts, or the single entry of earlier versions. */
  const entryUrls = (record: ModelRecord) =>
    record.parts === undefined ? [record.url] : Array.from({ length: record.parts }, (_, index) => partUrl(record.url, index));

  /** True when the (given, or any) model is stored in this browser. */
  async function isCached(modelId?: string): Promise<boolean> {
    const record = readRecord();
    if (!record || !isCacheSupported() || (modelId && record.id !== modelId)) return false;
    const cache = await caches.open(catalog.cacheName);
    const found = await Promise.all(entryUrls(record).map((url) => cache.match(url)));
    return found.length > 0 && found.every(Boolean);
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

  const belongsTo = (url: string) => {
    const prefix = partUrl(url, 0).replace(/0$/, '');
    return (entry: string) => entry === url || entry.startsWith(prefix);
  };

  /** Removes every stored entry of a file (its parts and any single entry). */
  async function removeEntries(cache: Cache, url: string): Promise<void> {
    const matches = belongsTo(url);
    const keys = await cache.keys();
    await Promise.all(keys.filter((request) => matches(request.url)).map((request) => cache.delete(request)));
  }

  /** Removes everything but this file: an older model, or the parts of another model's unfinished download. */
  async function removeOthers(cache: Cache, url: string): Promise<void> {
    const matches = belongsTo(url);
    const keys = await cache.keys();
    await Promise.all(keys.filter((request) => !matches(request.url)).map((request) => cache.delete(request)));
  }

  /** Number of parts already stored, counted from the first; parts are only written whole. */
  async function storedParts(cache: Cache, url: string): Promise<number> {
    let count = 0;
    while (await cache.match(partUrl(url, count))) count += 1;
    return count;
  }

  /**
   * Streams the file from part `fromPart` on (an HTTP Range request when resuming) and stores it part by part.
   * Resolves with the number of parts and the file size once the whole file is stored.
   */
  async function streamParts(
    cache: Cache,
    target: { url: string; size: number },
    fromPart: number,
    onProgress: (loaded: number, total: number) => void,
    signal: AbortSignal,
  ): Promise<{ parts: number; size: number }> {
    let part = fromPart;
    let loaded = part * partBytes;
    if (target.size && loaded >= target.size) return { parts: part, size: target.size }; // stored, not recorded yet
    const response = await fetch(target.url, { signal, ...(loaded ? { headers: { Range: `bytes=${loaded}-` } } : {}) });
    // Nothing left after the stored parts: the file was stored but not recorded.
    if (loaded && response.status === 416) {
      const last = await cache.match(partUrl(target.url, part - 1));
      return { parts: part, size: (part - 1) * partBytes + (last ? (await last.blob()).size : partBytes) };
    }
    if (!response.ok || !response.body) {
      throw new AssistantError('downloadFailed', new Error(`HTTP ${response.status} ${response.statusText}`.trim()));
    }
    const range = response.status === 206 ? contentRange(response) : null;
    if (loaded && range?.start !== loaded) {
      // The server sent the whole file, or another range, instead of the rest: store it again from the start.
      if (range) {
        await response.body.cancel().catch(() => undefined);
        await removeEntries(cache, target.url);
        return streamParts(cache, target, 0, onProgress, signal);
      }
      await removeEntries(cache, target.url);
      part = 0;
      loaded = 0;
    }
    const total =
      target.size || (range ? range.total : Number(response.headers.get('content-length')) || 0);
    onProgress(loaded, total);
    const reader = response.body.getReader();
    let pending: Uint8Array[] = [];
    let pendingBytes = 0;
    const flush = async () => {
      if (!pendingBytes) return;
      await cache.put(partUrl(target.url, part), binary(new Blob(pending as BlobPart[])));
      part += 1;
      pending = [];
      pendingBytes = 0;
    };
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      // A part is exactly partBytes long, so a resumed download lines up with the stored parts.
      let chunk = value;
      while (chunk.byteLength) {
        const take = Math.min(chunk.byteLength, partBytes - pendingBytes);
        pending.push(chunk.subarray(0, take));
        pendingBytes += take;
        loaded += take;
        chunk = chunk.subarray(take);
        if (pendingBytes === partBytes) await flush();
      }
      onProgress(loaded, total);
    }
    await flush();
    return { parts: part, size: total || loaded };
  }

  /**
   * Downloads the model into Cache Storage in parts, reporting progress. A dropped connection is retried by
   * itself, resuming from the last stored part; a failed download keeps its parts, so Try again resumes too.
   * Aborting stores nothing, unless the reason is KEEP_PARTIAL_DOWNLOAD (leaving the page). The screen is kept on meanwhile, since a phone that sleeps drops the download.
   */
  async function download(
    target: { id: string; url: string; size: number },
    onProgress: (loaded: number, total: number) => void,
    signal: AbortSignal,
  ): Promise<void> {
    const release = holdReload();
    const releaseScreen = keepScreenAwake();
    try {
      const cache = await caches.open(catalog.cacheName);
      let stored: { parts: number; size: number } | null = null;
      for (let attempt = 0; !stored; attempt += 1) {
        try {
          stored = await streamParts(cache, target, await storedParts(cache, target.url), onProgress, signal);
        } catch (error) {
          if (signal.aborted || isQuotaError(error) || attempt >= retryDelays.length) throw error;
          await wait(retryDelays[attempt], signal);
        }
      }
      await removeOthers(cache, target.url);
      localStorage.setItem(
        catalog.recordKey,
        JSON.stringify({ id: target.id, url: target.url, size: stored.size, parts: stored.parts } satisfies ModelRecord),
      );
    } catch (error) {
      if (signal.aborted) {
        // Cancel stores nothing; leaving the page keeps the parts, so the next start resumes.
        if (signal.reason !== KEEP_PARTIAL_DOWNLOAD && isCacheSupported()) {
          await removeEntries(await caches.open(catalog.cacheName), target.url).catch(() => undefined);
        }
        throw error;
      }
      if (error instanceof AssistantError) throw error;
      throw new AssistantError(isQuotaError(error) ? 'storageFull' : 'downloadFailed', error);
    } finally {
      releaseScreen();
      release();
    }
  }

  /** The stored file as one Blob; the parts are joined without reading them into memory. */
  async function openCached(): Promise<Blob> {
    const record = readRecord();
    if (!record) throw new AssistantError('loadFailed');
    const cache = await caches.open(catalog.cacheName);
    const blobs: Blob[] = [];
    for (const url of entryUrls(record)) {
      const response = await cache.match(url);
      if (!response) throw new AssistantError('loadFailed');
      blobs.push(await response.blob());
    }
    return blobs.length === 1 ? blobs[0] : new Blob(blobs);
  }

  async function remove(): Promise<void> {
    localStorage.removeItem(catalog.recordKey);
    // The cache holds only this family's model, including the parts of an unfinished download.
    if (isCacheSupported()) await caches.delete(catalog.cacheName);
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

import { LAYA } from '../../data/tools/laya';
import { AssistantError, isCacheSupported } from '../agent/modelStore';

/**
 * The model files live in Cache Storage. A file is saved as parts of PART_BYTES each plus a small manifest under
 * the file's own URL, because browsers refuse one entry of several hundred megabytes.
 */
const PART_BYTES = 32 * 1024 * 1024;

const urlOf = (name: string) => `${LAYA.baseUrl}${name}`;
// Cache Storage ignores the fragment of a URL, so parts are told apart by a query string.
const partUrl = (name: string, index: number) => `${urlOf(name)}?part=${index}`;

interface Manifest {
  parts: number;
  size: number;
}

async function readManifest(cache: Cache, name: string): Promise<Manifest | null> {
  const response = await cache.match(urlOf(name));
  if (!response) return null;
  try {
    const manifest = (await response.json()) as Partial<Manifest>;
    return typeof manifest.parts === 'number' && typeof manifest.size === 'number' ? (manifest as Manifest) : null;
  } catch {
    return null;
  }
}

/** True when every model file is stored in this browser. */
export async function isLayaCached(): Promise<boolean> {
  if (!isCacheSupported() || !localStorage.getItem(LAYA.recordKey)) return false;
  const cache = await caches.open(LAYA.cacheName);
  const manifests = await Promise.all(LAYA.files.map((file) => readManifest(cache, file.name)));
  return manifests.every(Boolean);
}

const binary = (body: BodyInit) => new Response(body, { headers: { 'Content-Type': 'application/octet-stream' } });

/** Streams one file into the cache in parts, reporting the bytes read. Writes its manifest last, so a partial file never counts. */
async function storeFile(cache: Cache, name: string, onBytes: (bytes: number) => void, signal: AbortSignal): Promise<void> {
  const response = await fetch(urlOf(name), { signal });
  if (!response.ok || !response.body) throw new AssistantError('downloadFailed');
  const reader = response.body.getReader();
  let pending: Uint8Array[] = [];
  let pendingBytes = 0;
  let parts = 0;
  let size = 0;
  const flush = async () => {
    if (!pendingBytes) return;
    await cache.put(partUrl(name, parts), binary(new Blob(pending as BlobPart[])));
    parts += 1;
    pending = [];
    pendingBytes = 0;
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    pending.push(value);
    pendingBytes += value.byteLength;
    size += value.byteLength;
    onBytes(value.byteLength);
    if (pendingBytes >= PART_BYTES) await flush();
  }
  await flush();
  await cache.put(urlOf(name), binary(JSON.stringify({ parts, size } satisfies Manifest)));
}

/** Downloads the model files one after the other into Cache Storage, reporting overall progress. Aborting keeps nothing. */
export async function downloadLaya(onProgress: (loaded: number, total: number) => void, signal: AbortSignal): Promise<void> {
  const total = LAYA.files.reduce((sum, file) => sum + file.size, 0);
  let loaded = 0;
  const cache = await caches.open(LAYA.cacheName);
  try {
    for (const file of LAYA.files) {
      const existing = await readManifest(cache, file.name);
      if (existing) {
        loaded += file.size;
        onProgress(loaded, total);
        continue;
      }
      let fileBytes = 0;
      await storeFile(
        cache,
        file.name,
        (bytes) => {
          fileBytes += bytes;
          onProgress(loaded + fileBytes, total);
        },
        signal,
      );
      loaded += file.size;
    }
    localStorage.setItem(LAYA.recordKey, JSON.stringify({ id: LAYA.modelId, size: total }));
  } catch (error) {
    if (signal.aborted) {
      await removeLaya();
      throw error;
    }
    if (error instanceof AssistantError) throw error;
    const quota = error instanceof DOMException && error.name === 'QuotaExceededError';
    throw new AssistantError(quota ? 'storageFull' : 'downloadFailed', error);
  }
}

/** The stored model files by name, each rejoined from its parts. */
export async function openLayaFiles(): Promise<Record<string, ArrayBuffer>> {
  const cache = await caches.open(LAYA.cacheName);
  const entries: (readonly [string, ArrayBuffer])[] = [];
  // One file at a time keeps the peak memory lower.
  for (const file of LAYA.files) {
    const manifest = await readManifest(cache, file.name);
    if (!manifest) throw new AssistantError('loadFailed');
    const blobs: Blob[] = [];
    for (let index = 0; index < manifest.parts; index += 1) {
      const part = await cache.match(partUrl(file.name, index));
      if (!part) throw new AssistantError('loadFailed');
      blobs.push(await part.blob());
    }
    entries.push([file.name, await new Blob(blobs).arrayBuffer()] as const);
  }
  return Object.fromEntries(entries);
}

export async function removeLaya(): Promise<void> {
  localStorage.removeItem(LAYA.recordKey);
  if (isCacheSupported()) await caches.delete(LAYA.cacheName);
}

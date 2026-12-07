// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AssistantError, createModelStore, KEEP_PARTIAL_DOWNLOAD } from './modelStore';

/** Cache Storage in memory. */
class MemoryCache {
  entries = new Map<string, ArrayBuffer>();
  async put(url: string, response: Response) {
    this.entries.set(String(url), await response.arrayBuffer());
  }
  async match(url: string) {
    const body = this.entries.get(String(url));
    return body ? new Response(body.slice(0)) : undefined;
  }
  async keys() {
    return [...this.entries.keys()].map((url) => new Request(url));
  }
  async delete(request: Request | string) {
    return this.entries.delete(typeof request === 'string' ? request : request.url);
  }
}

const URL_ = 'https://models.example/model.bin';
const SOURCE = Uint8Array.from({ length: 10 }, (_, index) => index + 1);
let cacheStore: Map<string, MemoryCache>;
let fetchCalls: { range: string | null }[];
/** Per call: the byte offset (in the response) where the connection drops, or null; and whether Range is ignored. */
let failAt: (number | null)[];
let ignoreRange: boolean;
/** When set, a 206 answers from this byte instead of the one asked for. */
let wrongStart: number | null;

/** Sends 3 bytes per read; the connection drops (the stream errors) at `dropAt`. */
const streamOf = (bytes: Uint8Array, dropAt: number | null) => {
  let offset = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (dropAt !== null && offset >= dropAt) {
        controller.error(new TypeError('Load failed'));
        return;
      }
      if (offset >= bytes.length) {
        controller.close();
        return;
      }
      controller.enqueue(bytes.slice(offset, offset + 3));
      offset += 3;
    },
  });
};

beforeEach(() => {
  cacheStore = new Map();
  fetchCalls = [];
  failAt = [];
  ignoreRange = false;
  wrongStart = null;
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
    clear: () => storage.clear(),
  });
  vi.stubGlobal('caches', {
    open: async (name: string) => {
      if (!cacheStore.has(name)) cacheStore.set(name, new MemoryCache());
      return cacheStore.get(name);
    },
    delete: async (name: string) => cacheStore.delete(name),
  });
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    const range = (init?.headers as Record<string, string> | undefined)?.Range ?? null;
    fetchCalls.push({ range });
    const dropAt = failAt[fetchCalls.length - 1] ?? null;
    const asked = range && !ignoreRange ? Number(/bytes=(\d+)-/.exec(range)?.[1]) : 0;
    if (asked >= SOURCE.length) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${SOURCE.length}` } });
    const start = asked && wrongStart !== null ? wrongStart : asked;
    const body = SOURCE.slice(start);
    return new Response(streamOf(body, dropAt), {
      status: start ? 206 : 200,
      headers: start
        ? { 'Content-Range': `bytes ${start}-${SOURCE.length - 1}/${SOURCE.length}` }
        : { 'Content-Length': String(SOURCE.length) },
    });
  });
});

const makeStore = () =>
  createModelStore({
    cacheName: 'test-models',
    recordKey: 'test-model',
    models: [{ id: 'm', uri: 'hf://x/y', default: true }],
    partBytes: 4,
    retryDelaysMs: [0, 0],
  });

const target = { id: 'm', url: URL_, size: SOURCE.length };
const bytesOf = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());

describe('createModelStore', () => {
  it('stores the file in parts and joins them back', async () => {
    const store = makeStore();
    const progress = vi.fn();
    await store.download(target, progress, new AbortController().signal);
    expect(store.readRecord()).toMatchObject({ id: 'm', url: URL_, size: 10, parts: 3 });
    expect(await store.isCached('m')).toBe(true);
    expect(await bytesOf(await store.openCached())).toEqual(SOURCE);
    expect(progress).toHaveBeenLastCalledWith(10, 10);
  });

  it('resumes from the last stored part when the connection drops', async () => {
    failAt = [6];
    const store = makeStore();
    await store.download(target, () => undefined, new AbortController().signal);
    expect(fetchCalls.map((call) => call.range)).toEqual([null, 'bytes=4-']);
    expect(await bytesOf(await store.openCached())).toEqual(SOURCE);
  });

  it('starts over when the server ignores the Range request', async () => {
    failAt = [6];
    ignoreRange = true;
    const store = makeStore();
    await store.download(target, () => undefined, new AbortController().signal);
    expect(await bytesOf(await store.openCached())).toEqual(SOURCE);
  });

  it('keeps the stored parts after it gives up, so Try again resumes', async () => {
    failAt = [6, 0, 0];
    const store = makeStore();
    const failed = store.download(target, () => undefined, new AbortController().signal);
    await expect(failed).rejects.toBeInstanceOf(AssistantError);
    await expect(failed).rejects.toMatchObject({ code: 'downloadFailed' });
    expect(await store.isCached()).toBe(false);
    fetchCalls = [];
    failAt = [];
    await store.download(target, () => undefined, new AbortController().signal);
    expect(fetchCalls[0].range).toBe('bytes=4-');
    expect(await bytesOf(await store.openCached())).toEqual(SOURCE);
  });

  it('stores nothing when cancelled', async () => {
    failAt = [6, 6, 6];
    const store = makeStore();
    const controller = new AbortController();
    const download = store.download(target, () => undefined, controller.signal);
    controller.abort();
    await expect(download).rejects.toBeDefined();
    expect([...(cacheStore.get('test-models')?.entries.keys() ?? [])]).toEqual([]);
    expect(store.readRecord()).toBeNull();
  });

  it('still opens a file stored in one entry by an earlier version', async () => {
    const cache = (await caches.open('test-models')) as unknown as MemoryCache;
    await cache.put(URL_, new Response(SOURCE));
    localStorage.setItem('test-model', JSON.stringify({ id: 'm', url: URL_, size: 10 }));
    const store = makeStore();
    expect(await store.isCached('m')).toBe(true);
    expect(await bytesOf(await store.openCached())).toEqual(SOURCE);
  });

  it('starts over when a resumed answer begins at another byte', async () => {
    failAt = [6];
    wrongStart = 2;
    const store = makeStore();
    await store.download(target, () => undefined, new AbortController().signal);
    expect(fetchCalls.map((call) => call.range)).toEqual([null, 'bytes=4-', null]);
    expect(await bytesOf(await store.openCached())).toEqual(SOURCE);
  });

  it('finishes a file that was stored but not recorded, even without a known size', async () => {
    const store = makeStore();
    await store.download({ ...target, size: 0 }, () => undefined, new AbortController().signal);
    localStorage.removeItem('test-model');
    fetchCalls = [];
    await store.download({ ...target, size: 0 }, () => undefined, new AbortController().signal);
    expect(fetchCalls.map((call) => call.range)).toEqual(['bytes=12-']);
    expect(store.readRecord()).toMatchObject({ size: 10, parts: 3 });
    expect(await bytesOf(await store.openCached())).toEqual(SOURCE);
  });

  it('removes other models and leftover parts once a download succeeds', async () => {
    const cache = (await caches.open('test-models')) as unknown as MemoryCache;
    await cache.put('https://models.example/old.bin', new Response(SOURCE));
    await cache.put('https://models.example/other.bin?part=0', new Response(SOURCE));
    const store = makeStore();
    await store.download(target, () => undefined, new AbortController().signal);
    expect([...cache.entries.keys()].every((url) => url.startsWith(`${URL_}?part=`))).toBe(true);
  });

  it('keeps the parts when the visitor leaves the page during the download', async () => {
    failAt = [6];
    const realFetch = fetch;
    // After the first part, the connection hangs until the download is aborted.
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) =>
      fetchCalls.length === 0
        ? realFetch(url, init)
        : new Promise((_, reject) => init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))),
    );
    const store = makeStore();
    const controller = new AbortController();
    const download = store.download(target, () => undefined, controller.signal);
    await vi.waitFor(async () => expect(await (await caches.open('test-models')).match(`${URL_}?part=0`)).toBeDefined());
    controller.abort(KEEP_PARTIAL_DOWNLOAD);
    await expect(download).rejects.toBeDefined();
    expect(cacheStore.get('test-models')?.entries.has(`${URL_}?part=0`)).toBe(true);
  });
});

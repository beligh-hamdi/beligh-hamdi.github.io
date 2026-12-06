/** A cache of embedding vectors, in IndexedDB when available and in memory otherwise. */
export interface VectorCache {
  getMany(keys: string[]): Promise<(Float32Array | undefined)[]>;
  putMany(entries: [string, Float32Array][]): Promise<void>;
  clear(): Promise<void>;
}

const STORE = 'vectors';

/** FNV-1a 32-bit hash as hex; enough to tell whether a passage's text changed. */
export function hashText(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

const request = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

export function createMemoryVectorCache(): VectorCache {
  const map = new Map<string, Float32Array>();
  return {
    getMany: async (keys) => keys.map((key) => map.get(key)),
    putMany: async (entries) => entries.forEach(([key, vector]) => map.set(key, vector)),
    clear: async () => map.clear(),
  };
}

export function createVectorCache(dbName: string): VectorCache {
  if (typeof indexedDB === 'undefined') return createMemoryVectorCache();
  const memory = createMemoryVectorCache();
  let dbPromise: Promise<IDBDatabase> | null = null;
  const open = () => {
    dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(dbName, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  };

  return {
    async getMany(keys) {
      try {
        const store = (await open()).transaction(STORE, 'readonly').objectStore(STORE);
        return await Promise.all(keys.map(async (key) => (await request(store.get(key))) as Float32Array | undefined));
      } catch {
        return memory.getMany(keys);
      }
    },
    async putMany(entries) {
      try {
        const tx = (await open()).transaction(STORE, 'readwrite');
        for (const [key, vector] of entries) tx.objectStore(STORE).put(vector, key);
        await new Promise<void>((resolve, reject) => {
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
      } catch {
        await memory.putMany(entries);
      }
    },
    async clear() {
      try {
        await request((await open()).transaction(STORE, 'readwrite').objectStore(STORE).clear());
      } catch {
        await memory.clear();
      }
    },
  };
}

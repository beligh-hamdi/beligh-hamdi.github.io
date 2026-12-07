import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { store } from '../../core/store/store';
import { setLayaModelCached, setLayaStatus } from '../../core/store/slices/layaSlice';
import type { LayaEngineLike } from './engine';

const mocks = vi.hoisted(() => ({
  engine: null as unknown as LayaEngineLike,
  download: vi.fn<(onProgress: (loaded: number, total: number) => void, signal: AbortSignal) => Promise<void>>(),
  cached: vi.fn(async () => false),
  open: vi.fn(async () => ({}) as Record<string, ArrayBuffer>),
  remove: vi.fn(async () => undefined),
}));

vi.mock('./engine', () => ({
  getInjectedLayaEngine: () => null,
  createOrtLayaEngine: () => mocks.engine,
}));

vi.mock('./modelStore', () => ({
  downloadLaya: mocks.download,
  isLayaCached: mocks.cached,
  openLayaFiles: mocks.open,
  removeLaya: mocks.remove,
}));

const { judgeText, removeLayaModel, startLaya, unloadLaya } = await import('./controller');

/** A download that only ends when it is aborted, as a real one does (it keeps nothing). */
function hangingDownload() {
  let signal: AbortSignal | null = null;
  mocks.download.mockImplementation(
    (_onProgress, received) =>
      new Promise((_resolve, reject) => {
        signal = received;
        received.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      }),
  );
  return { signal: () => signal };
}

/** An engine whose load waits until the test lets it finish. */
function slowEngine() {
  let finish: () => void = () => {};
  const engine = {
    load: vi.fn(() => new Promise<void>((resolve) => (finish = resolve))),
    judge: vi.fn(async () => []),
    dispose: vi.fn(async () => undefined),
  };
  mocks.engine = engine;
  return { engine, finish: () => finish() };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.cached.mockResolvedValue(false);
  slowEngine();
  store.dispatch(setLayaStatus('idle'));
  store.dispatch(setLayaModelCached(false));
});

afterEach(async () => {
  await removeLayaModel();
});

describe('laya controller: unloading a run in flight', () => {
  it('cancels a download, so the model never becomes ready', async () => {
    const download = hangingDownload();
    const run = startLaya();
    await flush();
    expect(store.getState().laya.status).toBe('downloading');

    await unloadLaya();
    expect(download.signal()?.aborted).toBe(true);
    expect(store.getState().laya).toMatchObject({ status: 'idle', progress: null });

    await run;
    expect(mocks.engine.load).not.toHaveBeenCalled();
    expect(store.getState().laya.status).toBe('idle');
    expect(store.getState().laya.modelCached).toBe(false);
  });

  it('frees a model that was still loading once its load ends', async () => {
    mocks.cached.mockResolvedValue(true);
    const { engine, finish } = slowEngine();
    const run = startLaya();
    await flush();
    expect(engine.load).toHaveBeenCalled();
    expect(store.getState().laya.status).toBe('loading');

    await unloadLaya();
    expect(store.getState().laya.status).toBe('idle');

    finish();
    await run;
    expect(engine.dispose).toHaveBeenCalled();
    expect(store.getState().laya.status).toBe('idle');
    await expect(judgeText('state', [])).rejects.toThrow(/not loaded/);
  });

  it('deletes the model without waiting for a download to finish', async () => {
    const download = hangingDownload();
    const run = startLaya();
    await flush();
    expect(store.getState().laya.status).toBe('downloading');

    await removeLayaModel();
    expect(download.signal()?.aborted).toBe(true);
    expect(mocks.remove).toHaveBeenCalled();
    expect(store.getState().laya).toMatchObject({ status: 'idle', modelCached: false, progress: null });
    await run;
    expect(store.getState().laya.status).toBe('idle');
  });

  it('can start again after an unload and become ready', async () => {
    mocks.cached.mockResolvedValue(true);
    const { finish } = slowEngine();
    const first = startLaya();
    await flush();
    await unloadLaya();
    finish();
    await first;

    const next = slowEngine();
    const second = startLaya();
    await flush();
    next.finish();
    await second;
    expect(store.getState().laya.status).toBe('ready');
  });
});

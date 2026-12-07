import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { store } from '../../core/store/store';
import { setLanguage } from '../../core/store/slices/preferencesSlice';
import { getSiteChunks } from '../../data/search/siteIndex';
import { embedImages, ensureLanguage, initEmbedding, passagesNearVector, removeEmbeddingModel, searchEmbedding, startEmbedding } from './controller';
import { createFakeEmbeddingEngine } from './testing';

let fake: ReturnType<typeof createFakeEmbeddingEngine>;

beforeEach(() => {
  fake = createFakeEmbeddingEngine();
  window.__EMBEDDING_ENGINE__ = fake;
});

afterEach(async () => {
  await removeEmbeddingModel();
  delete window.__EMBEDDING_ENGINE__;
  store.dispatch(setLanguage('en'));
});

describe('embedding controller (fake engine)', () => {
  it('is idle without a download when an engine is injected', async () => {
    await initEmbedding();
    expect(store.getState().embedding.status).toBe('idle');
  });

  it('loads the chosen variant and indexes every passage of the site', async () => {
    await startEmbedding('text-vision-440m');
    const { embedding } = store.getState();
    expect(fake.loaded).toBe('text-vision-440m');
    expect(embedding).toMatchObject({ status: 'ready', modelId: 'text-vision-440m', vision: true });
    expect(embedding.indexInfo?.passages).toBe(getSiteChunks('en').length);
  });

  it('finds an article by meaning and by words', async () => {
    await startEmbedding('text-270m');
    const hybrid = await searchEmbedding('Model Context Protocol tools', 'hybrid', 'en');
    expect(hybrid.hits.length).toBeGreaterThan(0);
    expect(hybrid.hits.some((hit) => hit.chunk.url.includes('mcp'))).toBe(true);
    const words = await searchEmbedding('Model Context Protocol', 'keyword', 'en');
    expect(words.hits.every((hit) => hit.semantic === null)).toBe(true);
  });

  it('re-indexes when the language changes', async () => {
    await startEmbedding('text-270m');
    store.dispatch(setLanguage('fr'));
    await searchEmbedding('contact', 'semantic', 'fr');
    expect(store.getState().embedding.indexInfo?.passages).toBe(getSiteChunks('fr').length);
    expect(store.getState().embedding.status).toBe('ready');
  });

  it('does not reset the status when initEmbedding runs again after a start', async () => {
    await startEmbedding('text-270m');
    await initEmbedding();
    expect(store.getState().embedding.status).toBe('ready');
    const pending = startEmbedding('text-270m');
    await initEmbedding();
    expect(store.getState().embedding.status).not.toBe('idle');
    await pending;
    expect(store.getState().embedding.status).toBe('ready');
  });

  it('re-indexes for a new language with ensureLanguage', async () => {
    await startEmbedding('text-270m');
    expect(store.getState().embedding.indexInfo?.passages).toBe(getSiteChunks('en').length);
    const calls = fake.calls;
    await ensureLanguage('fr');
    expect(fake.calls).toBeGreaterThan(calls);
    expect(store.getState().embedding.indexInfo?.passages).toBe(getSiteChunks('fr').length);
    expect(store.getState().embedding.status).toBe('ready');
    const after = fake.calls;
    await ensureLanguage('fr');
    expect(fake.calls).toBe(after);
  });

  it('embeds images only with a vision variant', async () => {
    await startEmbedding('text-270m');
    await expect(embedImages([new Blob(['x'])])).rejects.toMatchObject({ code: 'generateFailed' });
    await removeEmbeddingModel();
    window.__EMBEDDING_ENGINE__ = fake = createFakeEmbeddingEngine();
    await startEmbedding('full-740m');
    const [vector] = await embedImages([new Blob(['abc'])]);
    expect(vector).toHaveLength(64);
    expect(passagesNearVector(vector, 3)).toHaveLength(3);
  });

  it('forgets the model when it is deleted', async () => {
    await startEmbedding('text-270m');
    await removeEmbeddingModel();
    expect(store.getState().embedding).toMatchObject({ status: 'idle', modelId: null, indexInfo: null });
    await expect(searchEmbedding('x', 'hybrid', 'en')).rejects.toMatchObject({ code: 'loadFailed' });
  });

  it('waits for a cancelled start before deleting, so nothing loads afterwards', async () => {
    let finish: () => void = () => {};
    const load = fake.load;
    fake.load = (model, variant) => new Promise<void>((resolve) => (finish = () => void load(model, variant).then(resolve)));
    const start = startEmbedding('text-270m');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(store.getState().embedding.status).toBe('loading');
    let removed = false;
    const removal = removeEmbeddingModel().then(() => (removed = true));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(removed).toBe(false);
    finish();
    await Promise.all([start, removal]);
    expect(store.getState().embedding).toMatchObject({ status: 'idle', modelId: null });
    expect(fake.loaded).toBeNull();
  });
});

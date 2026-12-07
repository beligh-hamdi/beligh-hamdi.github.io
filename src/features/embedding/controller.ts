import { store } from '../../core/store/store';
import {
  setEmbeddingDownloadProgress,
  setEmbeddingError,
  setEmbeddingModel,
  setEmbeddingModelCached,
  setEmbeddingModelSize,
  setEmbeddingStatus,
  setIndexInfo,
  setIndexProgress,
} from '../../core/store/slices/embeddingSlice';
import type { AssistantErrorKey } from '../../core/store/slices/agentSlice';
import {
  DEFAULT_EMBEDDING_MODEL,
  EMBEDDING_MODELS,
  EMBEDDING_PREFIXES,
  EMBEDDING_SEARCH,
  EMBEDDING_SETTINGS,
  EMBEDDING_STORE,
} from '../../data/search/embedding';
import { formatMessage, type LanguageCode } from '../../data/i18n';
import { getSiteChunks, rankSiteChunks, type SiteChunk } from '../../data/search/siteIndex';
import { isWebGpuAvailable } from '../agent/engine';
import { AssistantError, createModelStore, isCacheSupported } from '../agent/modelStore';
import {
  createLiteRtEmbeddingEngine,
  getInjectedEmbeddingEngine,
  type EmbeddingEngineLike,
} from './engine';
import { embedPassages } from './indexer';
import { combineResults, type Hit, type Passage, type SearchMode } from './search';
import { createVectorCache, type VectorCache } from './vectorStore';

const modelStore = createModelStore({
  cacheName: EMBEDDING_STORE.cacheName,
  recordKey: EMBEDDING_STORE.recordKey,
  models: EMBEDDING_MODELS,
});

let engine: EmbeddingEngineLike | null = null;
let currentRun: AbortController | null = null;
/** The start in flight, so a delete can wait for a cancelled download to end before removing its file. */
let starting: Promise<void> | null = null;
let lastModelId: string | null = null;
let loadedVariant: { id: string; vision: boolean } | null = null;
let passages: Passage[] = [];
let passageLanguage: LanguageCode | null = null;
let cache: VectorCache | null = null;

const getCache = () => (cache ??= createVectorCache(EMBEDDING_STORE.dbName));
const errorKey = (error: unknown): AssistantErrorKey => (error instanceof AssistantError ? error.code : 'loadFailed');

/** The text embedded for a passage: its page title and its words, in the format the model was trained on. */
export const passageText = (chunk: SiteChunk) =>
  formatMessage(EMBEDDING_PREFIXES.document, { title: chunk.title, text: chunk.text });
export const queryText = (query: string) => formatMessage(EMBEDDING_PREFIXES.query, { text: query.trim() });

/** Id of the model file stored in this browser, if any. */
export const getCachedModelId = (): string | null => modelStore.readRecord()?.id ?? null;

/** Decides the first state of the page: unsupported, or idle (maybe with a model already stored). */
export async function initEmbedding(): Promise<void> {
  const { dispatch } = store;
  // A run may be in flight when the visitor comes back to the page; do not reset its state.
  const { status } = store.getState().embedding;
  if (engine || currentRun || (status !== 'checking' && status !== 'idle')) return;
  if (getInjectedEmbeddingEngine()) {
    dispatch(setEmbeddingStatus('idle'));
    return;
  }
  if (!isWebGpuAvailable() || !isCacheSupported()) {
    dispatch(setEmbeddingStatus('unsupported'));
    return;
  }
  const record = modelStore.readRecord();
  if (record?.size) dispatch(setEmbeddingModelSize(record.size));
  dispatch(setEmbeddingModelCached(await modelStore.isCached()));
  dispatch(setEmbeddingStatus('idle'));
}

/** Embeds every passage of the site in a language (cached vectors are reused) and keeps them for searching. */
async function buildIndex(language: LanguageCode, signal: AbortSignal): Promise<void> {
  const { dispatch } = store;
  if (!engine || !loadedVariant) throw new AssistantError('loadFailed');
  const active = engine;
  const chunks = getSiteChunks(language);
  const started = performance.now();
  dispatch(setEmbeddingStatus('indexing'));
  dispatch(setIndexProgress({ done: 0, total: chunks.length }));
  const vectors = await embedPassages(
    chunks.map((chunk) => ({ id: chunk.id, text: passageText(chunk) })),
    {
      embed: (texts) => active.embed(texts),
      cache: getCache(),
      keyPrefix: `${loadedVariant.id}:${EMBEDDING_SETTINGS.outputSize}`,
      batchSize: EMBEDDING_SETTINGS.batchSize,
      onProgress: (done, total) => dispatch(setIndexProgress({ done, total })),
      signal,
    },
  );
  passages = chunks.map((chunk, i) => ({ chunk, vector: vectors[i] }));
  passageLanguage = language;
  dispatch(setIndexProgress(null));
  dispatch(setIndexInfo({ passages: chunks.length, seconds: (performance.now() - started) / 1000 }));
}

async function releaseEngine(): Promise<void> {
  await engine?.dispose().catch(() => undefined);
  engine = null;
  loadedVariant = null;
  passages = [];
  passageLanguage = null;
}

/**
 * Downloads the chosen model if needed, loads it, and embeds the site's passages.
 * Without an id it uses the model already stored, or the default one.
 */
export async function startEmbedding(modelId?: string): Promise<void> {
  const { dispatch } = store;
  if (engine) {
    dispatch(setEmbeddingStatus('ready'));
    return;
  }
  if (currentRun) return;
  currentRun = new AbortController();
  const work = runStart(currentRun.signal, modelId);
  starting = work;
  try {
    await work;
  } finally {
    if (starting === work) starting = null;
  }
}

async function runStart(signal: AbortSignal, modelId?: string): Promise<void> {
  const { dispatch, getState } = store;
  const wanted = modelId ?? lastModelId ?? modelStore.readRecord()?.id ?? DEFAULT_EMBEDDING_MODEL.id;
  const variant = EMBEDDING_MODELS.find((model) => model.id === wanted) ?? DEFAULT_EMBEDDING_MODEL;
  lastModelId = variant.id;
  try {
    const injected = getInjectedEmbeddingEngine();
    let model: Blob | null = null;
    if (!injected) {
      if (!(await modelStore.isCached(variant.id))) {
        dispatch(setEmbeddingStatus('downloading'));
        dispatch(setEmbeddingDownloadProgress({ loaded: 0, total: 0 }));
        const target = await modelStore.resolveDownload(variant.id, signal);
        if (target.size) dispatch(setEmbeddingModelSize(target.size));
        await modelStore.download(
          target,
          (loaded, total) => {
            dispatch(setEmbeddingDownloadProgress({ loaded, total }));
            if (total) dispatch(setEmbeddingModelSize(total));
          },
          signal,
        );
        dispatch(setEmbeddingModelCached(true));
      }
      dispatch(setEmbeddingDownloadProgress(null));
      dispatch(setEmbeddingStatus('loading'));
      model = await modelStore.openCached();
    } else {
      dispatch(setEmbeddingStatus('loading'));
    }
    const candidate = injected ?? createLiteRtEmbeddingEngine();
    try {
      await candidate.load(model, { id: variant.id, vision: variant.vision });
    } catch (error) {
      throw new AssistantError('loadFailed', error);
    }
    engine = candidate;
    loadedVariant = { id: variant.id, vision: variant.vision };
    dispatch(setEmbeddingModel(loadedVariant));
    await buildIndex(getState().preferences.language, signal);
    dispatch(setEmbeddingStatus('ready'));
  } catch (error) {
    dispatch(setEmbeddingDownloadProgress(null));
    dispatch(setIndexProgress(null));
    await releaseEngine();
    dispatch(setEmbeddingModel({ id: null, vision: false }));
    if (signal.aborted) {
      dispatch(setEmbeddingModelSize(modelStore.readRecord()?.size || null));
      dispatch(setEmbeddingStatus('idle'));
    } else {
      dispatch(setEmbeddingError(errorKey(error)));
    }
  } finally {
    currentRun = null;
  }
}

export interface SearchOutcome {
  hits: Hit[];
  /** The embedded query, so images can be ranked against the same text. */
  queryVector: Float32Array;
  seconds: number;
}

/** Re-embeds the passages when the site language changed since the index was built. */
export async function ensureLanguage(language: LanguageCode): Promise<void> {
  if (passageLanguage === language) return;
  currentRun = new AbortController();
  try {
    await buildIndex(language, currentRun.signal);
    store.dispatch(setEmbeddingStatus('ready'));
  } catch (error) {
    store.dispatch(setIndexProgress(null));
    store.dispatch(setEmbeddingStatus('ready'));
    throw error;
  } finally {
    currentRun = null;
  }
}

/** Searches the site's passages by meaning, by words, or both. */
export async function searchEmbedding(query: string, mode: SearchMode, language: LanguageCode): Promise<SearchOutcome> {
  if (!engine) throw new AssistantError('loadFailed');
  const started = performance.now();
  try {
    await ensureLanguage(language);
    const [queryVector] = await engine.embed([queryText(query)]);
    const hits = combineResults(passages, {
      mode,
      queryVector: mode === 'keyword' ? null : queryVector,
      keywordIds: mode === 'semantic' ? [] : rankSiteChunks(query, language).map((chunk) => chunk.id),
      ...EMBEDDING_SEARCH,
    });
    return { hits, queryVector, seconds: (performance.now() - started) / 1000 };
  } catch (error) {
    store.dispatch(setIndexProgress(null));
    store.dispatch(setEmbeddingStatus('ready'));
    // A cancelled re-index is not a failure; the caller ignores it.
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new AssistantError('generateFailed', error);
  }
}

/** The passages closest in meaning to a vector (for example an image's). */
export function passagesNearVector(vector: Float32Array, count: number): Hit[] {
  return combineResults(passages, {
    mode: 'semantic',
    queryVector: vector,
    keywordIds: [],
    ...EMBEDDING_SEARCH,
    limit: count,
    minScore: -1,
  });
}

/** Embeds images on the device (only with a vision variant). The files are never uploaded. */
export async function embedImages(files: Blob[]): Promise<Float32Array[]> {
  if (!engine || !loadedVariant?.vision) throw new AssistantError('generateFailed');
  try {
    return await engine.embed(files);
  } catch (error) {
    throw new AssistantError('generateFailed', error);
  }
}

/** Cancels a download or indexing in progress. */
export function stopEmbedding(): void {
  currentRun?.abort();
}

/** Frees the model's memory; the downloaded file stays, so the next start skips the download. */
export async function unloadEmbedding(): Promise<void> {
  const pending = starting;
  stopEmbedding();
  if (pending) await pending; // a cancelled start winds down before the panel says idle
  await releaseEngine();
  const { status } = store.getState().embedding;
  if (status !== 'checking' && status !== 'unsupported') store.dispatch(setEmbeddingStatus('idle'));
}

export async function removeEmbeddingModel(): Promise<void> {
  const { dispatch } = store;
  const pending = starting;
  stopEmbedding();
  if (pending) await pending; // a cancelled download must not write its file after the delete
  await releaseEngine();
  await modelStore.remove();
  await getCache().clear();
  lastModelId = null;
  dispatch(setEmbeddingModel({ id: null, vision: false }));
  dispatch(setEmbeddingModelCached(false));
  dispatch(setEmbeddingModelSize(null));
  dispatch(setIndexInfo(null));
  dispatch(setEmbeddingStatus('idle'));
}

/** After an error: go back to searching if a model is loaded, otherwise start again. */
export async function retryEmbedding(): Promise<void> {
  if (engine) {
    store.dispatch(setEmbeddingStatus('ready'));
    return;
  }
  await startEmbedding();
}

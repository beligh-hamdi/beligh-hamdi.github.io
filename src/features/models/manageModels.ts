import { MODEL_CACHE_NAMES } from '../../core/pwa/modelCaches';
import { store, type RootState } from '../../core/store/store';
import { ASSISTANT_MODEL } from '../../data/tools/assistant';
import { EMBEDDING_STORE } from '../../data/search/embedding';
import { LAYA } from '../../data/tools/laya';
import { removeAssistantModel, unloadAssistant } from '../agent/controller';
import { removeEmbeddingModel, unloadEmbedding } from '../embedding/controller';
import { removeLayaModel, unloadLaya } from '../laya/controller';
import { unloadMedGemma } from '../medgemma/controller';

/** Which models are loaded in memory (or being downloaded or loaded) right now. */
function activeModels(state: RootState) {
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

/**
 * Above this, the site still stores more than its offline copy, fonts and search index. Right after a delete that
 * means the browser has not given the space back yet: once a model has been read in this session, Chrome keeps the
 * deleted files until it collects the page's memory, which in practice is often the next browser restart.
 */
export const APP_ONLY_STORAGE_BYTES = 150e6;

/** Bytes this site stores (all storage, models included), when the browser can tell. */
export async function storageUsed(): Promise<number | null> {
  try {
    const estimate = await navigator.storage?.estimate?.();
    return typeof estimate?.usage === 'number' ? estimate.usage : null;
  } catch {
    return null;
  }
}

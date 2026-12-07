import { ASSISTANT_MODEL } from '../../data/tools/assistant';
import { EMBEDDING_STORE } from '../../data/search/embedding';
import { LAYA } from '../../data/tools/laya';

/** Cache Storage of the downloaded AI models (several GB) and the ONNX runtime they use (declared in vite.config.ts). */
export const MODEL_CACHE_NAMES: readonly string[] = [
  ASSISTANT_MODEL.cacheName,
  EMBEDDING_STORE.cacheName,
  LAYA.cacheName,
  'ort-wasm',
];

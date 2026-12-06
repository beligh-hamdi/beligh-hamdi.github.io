import { describe, expect, it } from 'vitest';
import reducer, {
  setEmbeddingError,
  setEmbeddingModel,
  setEmbeddingStatus,
  setIndexInfo,
  setIndexProgress,
} from './embeddingSlice';

const initial = reducer(undefined, { type: 'init' });

describe('embeddingSlice', () => {
  it('starts by checking support', () => {
    expect(initial).toMatchObject({ status: 'checking', modelId: null, vision: false });
  });

  it('records an error and clears it with the next status', () => {
    let state = reducer(initial, setEmbeddingError('storageFull'));
    expect(state).toMatchObject({ status: 'error', error: 'storageFull' });
    state = reducer(state, setEmbeddingStatus('idle'));
    expect(state.error).toBeNull();
  });

  it('tracks the loaded model and the index', () => {
    let state = reducer(initial, setEmbeddingModel({ id: 'text-vision-440m', vision: true }));
    state = reducer(state, setIndexProgress({ done: 3, total: 10 }));
    state = reducer(state, setIndexInfo({ passages: 10, seconds: 2.5 }));
    expect(state).toMatchObject({ modelId: 'text-vision-440m', vision: true, indexProgress: { done: 3, total: 10 }, indexInfo: { passages: 10 } });
  });
});

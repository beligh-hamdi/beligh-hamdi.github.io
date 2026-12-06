import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AssistantErrorKey } from './agentSlice';

export type EmbeddingStatus =
  | 'checking'
  | 'unsupported'
  | 'idle'
  | 'downloading'
  | 'loading'
  | 'indexing'
  | 'ready'
  | 'error';

export interface EmbeddingState {
  status: EmbeddingStatus;
  modelCached: boolean;
  modelSize: number | null;
  /** The loaded variant, or null before the model is ready. */
  modelId: string | null;
  /** True when the loaded variant can embed images. */
  vision: boolean;
  progress: { loaded: number; total: number } | null;
  indexProgress: { done: number; total: number } | null;
  /** Size and build time of the passage index, once built. */
  indexInfo: { passages: number; seconds: number } | null;
  error: AssistantErrorKey | null;
}

const initialState: EmbeddingState = {
  status: 'checking',
  modelCached: false,
  modelSize: null,
  modelId: null,
  vision: false,
  progress: null,
  indexProgress: null,
  indexInfo: null,
  error: null,
};

const embeddingSlice = createSlice({
  name: 'embedding',
  initialState,
  reducers: {
    setEmbeddingStatus(state, action: PayloadAction<EmbeddingStatus>) {
      state.status = action.payload;
      if (action.payload !== 'error') state.error = null;
    },
    setEmbeddingError(state, action: PayloadAction<AssistantErrorKey>) {
      state.status = 'error';
      state.error = action.payload;
    },
    setEmbeddingModelCached(state, action: PayloadAction<boolean>) {
      state.modelCached = action.payload;
    },
    setEmbeddingModelSize(state, action: PayloadAction<number | null>) {
      state.modelSize = action.payload;
    },
    setEmbeddingModel(state, action: PayloadAction<{ id: string | null; vision: boolean }>) {
      state.modelId = action.payload.id;
      state.vision = action.payload.vision;
    },
    setEmbeddingDownloadProgress(state, action: PayloadAction<{ loaded: number; total: number } | null>) {
      state.progress = action.payload;
    },
    setIndexProgress(state, action: PayloadAction<{ done: number; total: number } | null>) {
      state.indexProgress = action.payload;
    },
    setIndexInfo(state, action: PayloadAction<{ passages: number; seconds: number } | null>) {
      state.indexInfo = action.payload;
    },
  },
});

export const {
  setEmbeddingStatus,
  setEmbeddingError,
  setEmbeddingModelCached,
  setEmbeddingModelSize,
  setEmbeddingModel,
  setEmbeddingDownloadProgress,
  setIndexProgress,
  setIndexInfo,
} = embeddingSlice.actions;

export default embeddingSlice.reducer;

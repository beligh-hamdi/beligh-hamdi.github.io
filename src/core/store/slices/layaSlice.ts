import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AssistantErrorKey } from './agentSlice';

export type LayaStatus = 'checking' | 'unsupported' | 'idle' | 'downloading' | 'loading' | 'ready' | 'error';

export interface LayaState {
  status: LayaStatus;
  modelCached: boolean;
  progress: { loaded: number; total: number } | null;
  error: AssistantErrorKey | null;
}

const initialState: LayaState = { status: 'checking', modelCached: false, progress: null, error: null };

const layaSlice = createSlice({
  name: 'laya',
  initialState,
  reducers: {
    setLayaStatus(state, action: PayloadAction<LayaStatus>) {
      state.status = action.payload;
      if (action.payload !== 'error') state.error = null;
    },
    setLayaError(state, action: PayloadAction<AssistantErrorKey>) {
      state.status = 'error';
      state.error = action.payload;
    },
    setLayaModelCached(state, action: PayloadAction<boolean>) {
      state.modelCached = action.payload;
    },
    setLayaProgress(state, action: PayloadAction<{ loaded: number; total: number } | null>) {
      state.progress = action.payload;
    },
  },
});

export const { setLayaStatus, setLayaError, setLayaModelCached, setLayaProgress } = layaSlice.actions;
export default layaSlice.reducer;

import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AssistantStats } from './agentSlice';

export type MedStatus = 'checking' | 'unsupported' | 'idle' | 'loading' | 'ready' | 'generating' | 'error';
export type MedErrorKey = 'wrongFile' | 'loadFailed' | 'generateFailed';

export interface MedMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  /** Object URLs of the pictures sent with a question (they never leave the device). */
  images: string[];
  stats?: AssistantStats;
}

export interface MedGemmaState {
  status: MedStatus;
  /** Name of the model file the visitor loaded. */
  fileName: string | null;
  messages: MedMessage[];
  error: MedErrorKey | null;
  nextId: number;
}

const initialState: MedGemmaState = { status: 'checking', fileName: null, messages: [], error: null, nextId: 1 };

const medgemmaSlice = createSlice({
  name: 'medgemma',
  initialState,
  reducers: {
    setMedStatus(state, action: PayloadAction<MedStatus>) {
      state.status = action.payload;
      if (action.payload !== 'error') state.error = null;
    },
    setMedError(state, action: PayloadAction<MedErrorKey>) {
      state.status = 'error';
      state.error = action.payload;
    },
    setMedFile(state, action: PayloadAction<string | null>) {
      state.fileName = action.payload;
    },
    startMedExchange(state, action: PayloadAction<{ question: string; images: string[] }>) {
      state.messages.push({ id: state.nextId, role: 'user', text: action.payload.question, images: action.payload.images });
      state.messages.push({ id: state.nextId + 1, role: 'assistant', text: '', images: [] });
      state.nextId += 2;
    },
    appendMedAnswer(state, action: PayloadAction<string>) {
      const last = state.messages[state.messages.length - 1];
      if (last?.role === 'assistant') last.text += action.payload;
    },
    setMedStats(state, action: PayloadAction<AssistantStats>) {
      const last = state.messages[state.messages.length - 1];
      if (last?.role === 'assistant') last.stats = action.payload;
    },
    clearMedChat(state) {
      state.messages = [];
    },
  },
});

export const { setMedStatus, setMedError, setMedFile, startMedExchange, appendMedAnswer, setMedStats, clearMedChat } =
  medgemmaSlice.actions;
export default medgemmaSlice.reducer;

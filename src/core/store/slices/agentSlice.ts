import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type AssistantStatus =
  | 'checking'
  | 'unsupported'
  | 'idle'
  | 'downloading'
  | 'loading'
  | 'ready'
  | 'generating'
  | 'error';

export type AssistantErrorKey = 'downloadFailed' | 'loadFailed' | 'generateFailed' | 'storageFull';
/** The chat assistant's errors: the shared ones, plus a page that died while the model was loading. */
export type AgentErrorKey = AssistantErrorKey | 'outOfMemory';

export interface AssistantSource {
  title: string;
  url: string;
}

export interface AssistantStats {
  decodeTokensPerSecond: number;
  decodeTokens: number;
  prefillTokensPerSecond: number;
  prefillTokens: number;
  firstTokenSeconds: number;
}

export interface AssistantMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  sources: AssistantSource[];
  /** Speed of this answer, when the model reported it. */
  stats?: AssistantStats;
}

export interface AgentState {
  open: boolean;
  status: AssistantStatus;
  /** True when the model file is already stored in the browser. */
  modelCached: boolean;
  /** Download progress in bytes (total is 0 when the server does not report it). */
  progress: { loaded: number; total: number } | null;
  /** Size of the model file in bytes, when known. */
  modelSize: number | null;
  messages: AssistantMessage[];
  /** The question being typed, kept when the drawer closes or the full page opens. */
  draft: string;
  error: AgentErrorKey | null;
  /** The browser's own words for the error, shown small under the message to help find the cause. */
  errorDetail: string | null;
  nextId: number;
}

const initialState: AgentState = {
  open: false,
  status: 'checking',
  modelCached: false,
  progress: null,
  modelSize: null,
  messages: [],
  draft: '',
  error: null,
  errorDetail: null,
  nextId: 1,
};

const agentSlice = createSlice({
  name: 'agent',
  initialState,
  reducers: {
    setAssistantOpen(state, action: PayloadAction<boolean>) {
      state.open = action.payload;
    },
    setAssistantStatus(state, action: PayloadAction<AssistantStatus>) {
      state.status = action.payload;
      if (action.payload !== 'error') {
        state.error = null;
        state.errorDetail = null;
      }
    },
    setAssistantDraft(state, action: PayloadAction<string>) {
      state.draft = action.payload;
    },
    setAssistantError(state, action: PayloadAction<AgentErrorKey | { key: AgentErrorKey; detail: string | null }>) {
      const { key, detail } = typeof action.payload === 'string' ? { key: action.payload, detail: null } : action.payload;
      state.status = 'error';
      state.error = key;
      state.errorDetail = detail;
    },
    setModelCached(state, action: PayloadAction<boolean>) {
      state.modelCached = action.payload;
    },
    setModelSize(state, action: PayloadAction<number | null>) {
      state.modelSize = action.payload;
    },
    setDownloadProgress(state, action: PayloadAction<{ loaded: number; total: number } | null>) {
      state.progress = action.payload;
    },
    /** Adds the visitor's question and an empty answer that streams in. */
    startExchange(state, action: PayloadAction<{ question: string; sources: AssistantSource[] }>) {
      state.messages.push(
        { id: state.nextId, role: 'user', text: action.payload.question, sources: [] },
        { id: state.nextId + 1, role: 'assistant', text: '', sources: action.payload.sources },
      );
      state.nextId += 2;
    },
    appendAnswer(state, action: PayloadAction<string>) {
      const last = state.messages[state.messages.length - 1];
      if (last?.role === 'assistant') last.text += action.payload;
    },
    setAnswerStats(state, action: PayloadAction<AssistantStats>) {
      const last = state.messages[state.messages.length - 1];
      if (last?.role === 'assistant') last.stats = action.payload;
    },
    clearChat(state) {
      state.messages = [];
    },
  },
});

export const {
  setAssistantOpen,
  setAssistantStatus,
  setAssistantError,
  setModelCached,
  setModelSize,
  setDownloadProgress,
  startExchange,
  appendAnswer,
  setAnswerStats,
  clearChat,
  setAssistantDraft,
} = agentSlice.actions;

export default agentSlice.reducer;

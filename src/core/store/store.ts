import { configureStore } from '@reduxjs/toolkit';
import preferencesReducer from './slices/preferencesSlice';
import blogReducer from './slices/blogSlice';
import uiReducer from './slices/uiSlice';
import agentReducer from './slices/agentSlice';
import embeddingReducer from './slices/embeddingSlice';
import medgemmaReducer from './slices/medgemmaSlice';
import layaReducer from './slices/layaSlice';
import { persistenceMiddleware } from './middleware/persistenceMiddleware';

export const store = configureStore({
  reducer: {
    preferences: preferencesReducer,
    blog: blogReducer,
    ui: uiReducer,
    agent: agentReducer,
    embedding: embeddingReducer,
    medgemma: medgemmaReducer,
    laya: layaReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().prepend(persistenceMiddleware.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

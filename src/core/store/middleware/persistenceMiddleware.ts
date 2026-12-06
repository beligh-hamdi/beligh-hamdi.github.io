import { createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import {
  STORAGE_KEYS,
  setLanguage,
  setPalette,
  setThemeMode,
  toggleLanguage,
  toggleRailExpanded,
  toggleThemeMode,
} from '../slices/preferencesSlice';
import {
  BLOG_STORAGE_KEYS,
  markArticleRead,
  toggleBookmark,
} from '../slices/blogSlice';
import type { RootState } from '../store';

/**
 * Redux Toolkit Listener Middleware
 * Keeps reducers 100% pure while persisting user changes to localStorage
 * and synchronizing DOM theme/palette/language attributes.
 */
export const persistenceMiddleware = createListenerMiddleware();

const startAppListening = persistenceMiddleware.startListening.withTypes<RootState>();

startAppListening({
  matcher: isAnyOf(toggleThemeMode, setThemeMode),
  effect: (_action, listenerApi) => {
    const mode = listenerApi.getState().preferences.themeMode;
    document.documentElement.classList.toggle('dark', mode === 'dark');
    try {
      localStorage.setItem(STORAGE_KEYS.theme, mode);
    } catch {
      // Ignore storage errors
    }
  },
});

startAppListening({
  actionCreator: setPalette,
  effect: (_action, listenerApi) => {
    const palette = listenerApi.getState().preferences.palette;
    document.documentElement.setAttribute('data-palette', palette);
    try {
      localStorage.setItem(STORAGE_KEYS.palette, palette);
    } catch {
      // Ignore storage errors
    }
  },
});

startAppListening({
  matcher: isAnyOf(setLanguage, toggleLanguage),
  effect: (_action, listenerApi) => {
    const language = listenerApi.getState().preferences.language;
    document.documentElement.setAttribute('lang', language);
    try {
      localStorage.setItem(STORAGE_KEYS.language, language);
    } catch {
      // Ignore storage errors
    }
  },
});

startAppListening({
  actionCreator: toggleRailExpanded,
  effect: (_action, listenerApi) => {
    const expanded = listenerApi.getState().preferences.railExpanded;
    try {
      localStorage.setItem(STORAGE_KEYS.railExpanded, String(expanded));
    } catch {
      // Ignore storage errors
    }
  },
});

startAppListening({
  actionCreator: toggleBookmark,
  effect: (_action, listenerApi) => {
    const bookmarks = listenerApi.getState().blog.bookmarkedSlugs;
    try {
      localStorage.setItem(BLOG_STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch {
      // Ignore storage errors
    }
  },
});

startAppListening({
  actionCreator: markArticleRead,
  effect: (_action, listenerApi) => {
    const readSlugs = listenerApi.getState().blog.readSlugs;
    try {
      localStorage.setItem(BLOG_STORAGE_KEYS.readSlugs, JSON.stringify(readSlugs));
    } catch {
      // Ignore storage errors
    }
  },
});

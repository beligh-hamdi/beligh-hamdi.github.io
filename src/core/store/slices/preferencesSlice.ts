import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { PALETTE_OPTIONS, type PaletteId } from '../../../data/core/palettes';
import type { LanguageCode } from '../../../data/i18n';

export type ThemeMode = 'light' | 'dark';

export const STORAGE_KEYS = {
  theme: 'beligh-theme',
  palette: 'beligh-palette',
  language: 'beligh-lang',
  railExpanded: 'beligh-rail-expanded',
} as const;

export interface PreferencesState {
  themeMode: ThemeMode;
  palette: PaletteId;
  language: LanguageCode;
  railExpanded: boolean;
}

function loadThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.theme);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

function loadPalette(): PaletteId {
  if (typeof window === 'undefined') return 'indigo';
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.palette) as PaletteId | null;
    if (stored && PALETTE_OPTIONS.some((p) => p.id === stored)) return stored;
  } catch {
    // Ignore storage access errors
  }
  return 'indigo';
}

function loadLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'en';
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.language);
    if (stored === 'fr' || stored === 'en') return stored;
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

function loadRailExpanded(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(STORAGE_KEYS.railExpanded) === 'true';
  } catch {
    return false;
  }
}

const initialState: PreferencesState = {
  themeMode: loadThemeMode(),
  palette: loadPalette(),
  language: loadLanguage(),
  railExpanded: loadRailExpanded(),
};

const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    toggleThemeMode(state) {
      state.themeMode = state.themeMode === 'dark' ? 'light' : 'dark';
    },
    setThemeMode(state, action: PayloadAction<ThemeMode>) {
      state.themeMode = action.payload;
    },
    setPalette(state, action: PayloadAction<PaletteId>) {
      state.palette = action.payload;
    },
    setLanguage(state, action: PayloadAction<LanguageCode>) {
      state.language = action.payload;
    },
    toggleLanguage(state) {
      state.language = state.language === 'en' ? 'fr' : 'en';
    },
    toggleRailExpanded(state) {
      state.railExpanded = !state.railExpanded;
    },
  },
});

export const {
  toggleThemeMode,
  setThemeMode,
  setPalette,
  setLanguage,
  toggleLanguage,
  toggleRailExpanded,
} = preferencesSlice.actions;

export default preferencesSlice.reducer;

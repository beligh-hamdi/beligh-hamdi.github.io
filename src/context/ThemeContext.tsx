import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type ThemeMode = 'light' | 'dark';
export type PaletteId = 'indigo' | 'emerald' | 'terracotta' | 'ocean';

export interface PaletteOption {
  id: PaletteId;
  name: string;
  swatch: string;
  secondarySwatch: string;
}

export const PALETTE_OPTIONS: PaletteOption[] = [
  { id: 'indigo', name: 'Indigo', swatch: '#4f46e5', secondarySwatch: '#a62679' },
  { id: 'emerald', name: 'Emerald', swatch: '#006c4c', secondarySwatch: '#9a4522' },
  { id: 'terracotta', name: 'Terracotta', swatch: '#b23b18', secondarySwatch: '#006874' },
  { id: 'ocean', name: 'Ocean', swatch: '#005ac1', secondarySwatch: '#7b4997' },
];

const THEME_STORAGE_KEY = 'beligh-theme';
const PALETTE_STORAGE_KEY = 'beligh-palette';

interface ThemeContextValue {
  mode: ThemeMode;
  toggleMode: () => void;
  palette: PaletteId;
  setPalette: (palette: PaletteId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getInitialMode(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch {
    // Ignore storage access failures
  }
  return 'light';
}

function getInitialPalette(): PaletteId {
  if (typeof window === 'undefined') return 'indigo';
  try {
    const stored = localStorage.getItem(PALETTE_STORAGE_KEY) as PaletteId | null;
    if (stored && PALETTE_OPTIONS.some((p) => p.id === stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access failures
  }
  return 'indigo';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(getInitialMode);
  const [palette, setPaletteState] = useState<PaletteId>(getInitialPalette);

  useEffect(() => {
    const root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [mode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-palette', palette);
  }, [palette]);

  const toggleMode = useCallback(() => {
    setMode((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const setPalette = useCallback((next: PaletteId) => {
    setPaletteState(next);
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value = useMemo(
    () => ({ mode, toggleMode, palette, setPalette }),
    [mode, toggleMode, palette, setPalette],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}

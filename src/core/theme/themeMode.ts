import type { ThemeMode } from '../../data/core/navigation';

const DARK_QUERY = '(prefers-color-scheme: dark)';

const systemPrefersDark = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches;

/** Whether the page should be dark: `system` follows the device setting. */
export const isDarkTheme = (mode: ThemeMode) => mode === 'dark' || (mode === 'system' && systemPrefersDark());

/** Puts the `dark` class on <html> for the chosen mode. */
export function applyThemeMode(mode: ThemeMode) {
  document.documentElement.classList.toggle('dark', isDarkTheme(mode));
}

/** Calls `onChange` when the device switches between light and dark. Returns the unsubscribe function. */
export function watchSystemTheme(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

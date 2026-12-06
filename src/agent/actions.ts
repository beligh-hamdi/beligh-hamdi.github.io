import { store } from '../store/store';
import { setLanguage, setThemeMode, type ThemeMode } from '../store/slices/preferencesSlice';
import { getPostBySlug } from '../data/posts';
import type { LanguageCode } from '../data/i18n';

const asString = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** Opens a page or an article. Shared by the WebMCP tool and the on-device assistant. */
export function navigateToAction(input: Record<string, unknown>, navigate: (to: string) => void) {
  const slug = asString(input.slug);
  let path: string;
  if (slug) {
    if (!getPostBySlug(slug)) throw new Error('No blog article matches that slug.');
    path = `/blog/${slug}`;
  } else {
    const page = asString(input.page) || 'home';
    const routes: Record<string, string> = { home: '/', blog: '/blog', tools: '/tools', assistant: '/tools/assistant', 'semantic-search': '/tools/semantic-search', medgemma: '/tools/medgemma', contact: '/contact' };
    if (!(page in routes)) throw new Error('page must be one of: home, blog, tools, assistant, semantic-search, medgemma, contact.');
    path = routes[page];
  }
  navigate(path);
  return { navigatedTo: `${window.location.origin}${path}` };
}

/** Sets the theme and/or language. Shared by the WebMCP tool and the on-device assistant. */
export function setPreferencesAction(input: Record<string, unknown>) {
  const rawTheme = asString(input.theme);
  const rawLang = asString(input.language);
  if (rawTheme && rawTheme !== 'light' && rawTheme !== 'dark') throw new Error('theme must be "light" or "dark".');
  if (rawLang && rawLang !== 'en' && rawLang !== 'fr') throw new Error('language must be "en" or "fr".');
  if (rawTheme) store.dispatch(setThemeMode(rawTheme as ThemeMode));
  if (rawLang) store.dispatch(setLanguage(rawLang as LanguageCode));
  const { themeMode, language } = store.getState().preferences;
  return { theme: themeMode, language };
}

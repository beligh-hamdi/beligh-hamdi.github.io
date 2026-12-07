import navigationData from './navigation.json';
import type { LanguageCode } from '../i18n';

export type NavItemId = 'home' | 'about' | 'blog' | 'tools' | 'contact';

export interface NavItem {
  id: NavItemId;
  to: string;
  icon: string;
  end: boolean;
}

/** `system` follows the device's light or dark setting. The default is `light`. */
export type ThemeMode = 'system' | 'light' | 'dark';

export interface ThemeOption {
  id: ThemeMode;
  /** Material Symbol shown next to the label in the theme menu. */
  icon: string;
}

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  name: string;
}

interface NavigationJson {
  navItems: NavItem[];
  languages: LanguageOption[];
  themes: ThemeOption[];
}

const data = navigationData as NavigationJson;

export const NAV_ITEMS = data.navItems;
export const LANGUAGE_OPTIONS = data.languages;
export const THEME_OPTIONS = data.themes;
export const isThemeMode = (value: unknown): value is ThemeMode => THEME_OPTIONS.some((option) => option.id === value);

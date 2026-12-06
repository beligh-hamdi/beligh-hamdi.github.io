import navigationData from './navigation.json';
import type { LanguageCode } from './i18n';

export type NavItemId = 'home' | 'blog' | 'contact';
export type ContactTopicId = 'project' | 'engineering' | 'speaking' | 'hello';

export interface NavItem {
  id: NavItemId;
  to: string;
  icon: string;
  end: boolean;
}

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  name: string;
}

interface NavigationJson {
  navItems: NavItem[];
  contactTopicIds: ContactTopicId[];
  languages: LanguageOption[];
}

const data = navigationData as NavigationJson;

export const NAV_ITEMS = data.navItems;
export const CONTACT_TOPIC_IDS = data.contactTopicIds;
export const LANGUAGE_OPTIONS = data.languages;

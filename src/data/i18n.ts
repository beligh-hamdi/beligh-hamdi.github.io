import en from './i18n/en.json';
import fr from './i18n/fr.json';

export type LanguageCode = 'en' | 'fr';
export type Messages = typeof en;

const dictionaries: Record<LanguageCode, Messages> = { en, fr };

export function getMessages(language: LanguageCode): Messages {
  return dictionaries[language] ?? dictionaries.en;
}

export function formatMessage(
  template: string,
  params: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in params ? String(params[key]) : `{${key}}`,
  );
}

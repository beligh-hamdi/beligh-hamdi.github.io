import { describe, expect, it } from 'vitest';
import en from './i18n/en.json';
import fr from './i18n/fr.json';
import { formatMessage, getMessages } from './i18n';

const keyPaths = (value: unknown, prefix = ''): string[] =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? Object.entries(value).flatMap(([key, child]) => keyPaths(child, `${prefix}${key}.`))
    : [prefix.slice(0, -1)];

describe('i18n dictionaries', () => {
  it('EN and FR have exactly the same keys', () => {
    expect(keyPaths(fr).sort()).toEqual(keyPaths(en).sort());
  });

  it('has no empty strings', () => {
    for (const dictionary of [en, fr]) {
      const empty = JSON.stringify(dictionary).includes('""');
      expect(empty).toBe(false);
    }
  });

  it('falls back to English for an unknown language', () => {
    expect(getMessages('xx' as 'en')).toBe(getMessages('en'));
  });
});

describe('formatMessage', () => {
  it('replaces known placeholders and keeps unknown ones', () => {
    expect(formatMessage('Hi {name}, {missing}', { name: 'Beligh' })).toBe('Hi Beligh, {missing}');
  });
});

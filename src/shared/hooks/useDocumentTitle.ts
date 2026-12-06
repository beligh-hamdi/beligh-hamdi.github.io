import { useEffect } from 'react';
import { useI18n } from './useI18n';

/**
 * Sets a unique, descriptive, localized `document.title` per route (WCAG 2.4.2 Page Titled).
 * Pass `undefined` for the home page title.
 */
export function useDocumentTitle(page?: string) {
  const { t, format, profile } = useI18n();

  useEffect(() => {
    document.title = page
      ? format(t.meta.pageTitle, { page, name: profile.fullName })
      : format(t.meta.homeTitle, { name: profile.fullName });
  }, [page, t, format, profile.fullName]);
}

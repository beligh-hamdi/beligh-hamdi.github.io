import { useMemo } from 'react';
import { useAppSelector } from '../store/hooks';
import { formatMessage, getMessages } from '../data/i18n';
import { getProfile } from '../data/profile';

export function useI18n() {
  const language = useAppSelector((state) => state.preferences.language);

  return useMemo(
    () => ({
      language,
      t: getMessages(language),
      format: formatMessage,
      profile: getProfile(language),
    }),
    [language],
  );
}

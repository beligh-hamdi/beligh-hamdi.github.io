import linkedinData from './linkedin.json';
// Markdown copies of the LinkedIn profile (one per language), kept in public/data so they are also served as files.
// Update them by hand when the profile changes; they are the text the search and the assistant read.
import englishMarkdown from '../../../public/data/linkedin-profile-beligh-en.md?raw';
import frenchMarkdown from '../../../public/data/linkedin-profile-beligh-fr.md?raw';
import type { LanguageCode } from '../i18n';
import { parseResumeSections, type ResumeSection } from '../core/resume';

export const LINKEDIN = linkedinData as {
  profileUrl: string;
  en: { markdownUrl: string };
  fr: { markdownUrl: string };
  extraTerms: string;
};

const MARKDOWN: Record<LanguageCode, string> = { en: englishMarkdown, fr: frenchMarkdown };

/** The sections of the LinkedIn profile in a language (text before the first ## heading is not indexed). */
export function getLinkedInSections(language: LanguageCode): ResumeSection[] {
  return parseResumeSections(MARKDOWN[language]);
}

export const LINKEDIN_MARKDOWN = MARKDOWN;

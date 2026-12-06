import { formatMessage, type LanguageCode } from '../../data/i18n';
import { getAssistantPrompts } from '../../data/tools/assistant';
import type { SiteChunk } from '../../data/search/siteIndex';

export interface PageContext {
  kind: 'home' | 'blog' | 'post' | 'contact' | 'other';
  /** Site path the visitor is on (without a trailing slash, except for "/"). */
  url: string;
}

export interface SourceLink {
  title: string;
  url: string;
}

/** Which kind of page the visitor is on, from the router path. */
export function getPageContext(pathname: string): PageContext {
  const url = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (url === '/') return { kind: 'home', url };
  if (url === '/blog') return { kind: 'blog', url };
  if (url.startsWith('/blog/')) return { kind: 'post', url };
  if (url === '/contact') return { kind: 'contact', url };
  return { kind: 'other', url };
}

export function buildSystemPrompt(language: LanguageCode, name: string): string {
  return formatMessage(getAssistantPrompts(language).system, { name });
}

/** The user turn: retrieved site content, the current page, then the question. */
export function buildUserMessage(
  language: LanguageCode,
  question: string,
  chunks: SiteChunk[],
  page: PageContext,
): string {
  const prompts = getAssistantPrompts(language);
  const context = chunks.length
    ? chunks.map((chunk, i) => `[${i + 1}] ${chunk.title} (${chunk.url})\n${chunk.text}`).join('\n\n')
    : prompts.noContext;
  return [
    prompts.contextHeader,
    context,
    formatMessage(prompts.pageHint, { url: page.url }),
    `${prompts.questionLabel} ${question.trim()}`,
  ].join('\n\n');
}

/** Unique pages the answer was grounded in (shown as source links). */
export function sourcesFor(chunks: SiteChunk[]): SourceLink[] {
  const seen = new Set<string>();
  return chunks.flatMap((chunk) => {
    if (seen.has(chunk.url)) return [];
    seen.add(chunk.url);
    return [{ title: chunk.title, url: chunk.url }];
  });
}

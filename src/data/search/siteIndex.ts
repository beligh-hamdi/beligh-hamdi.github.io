import MiniSearch from 'minisearch';
import { BLOG_POSTS } from '../posts/posts';
import { blocksToText, normalizeTerm } from './search';
import { getProfile } from '../core/profile';
import { getMessages, type LanguageCode } from '../i18n';
import { ASSISTANT_RETRIEVAL, getStopWords } from '../tools/assistant';
import { RESUME, RESUME_SECTIONS } from '../core/resume';
import { LINKEDIN, getLinkedInSections } from './linkedin';
import { getAbout } from '../core/about';

/** A passage of site content (an article, the home page or the contact page) the assistant can quote. */
export interface SiteChunk {
  id: string;
  kind: 'post' | 'home' | 'contact' | 'about' | 'resume' | 'linkedin';
  title: string;
  /** Site path such as /contact or /blog/<slug>, or the file path of the resume PDF. */
  url: string;
  text: string;
  /** Extra searchable words (tags). */
  extra: string;
  /** Always included with other results from the same page (short, high-value facts such as the email). */
  pinned?: boolean;
}

export interface SearchSiteOptions {
  limit?: number;
  /** Path of the page the visitor is on; its chunks are listed first. */
  preferUrl?: string;
}

/** Splits text into pieces of at most `max` characters, breaking at sentence ends where possible. */
export function splitText(text: string, max: number): string[] {
  const sentences = text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/);
  const pieces: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if (current && current.length + sentence.length + 1 > max) {
      pieces.push(current);
      current = '';
    }
    current = current ? `${current} ${sentence}` : sentence;
    while (current.length > max) {
      pieces.push(current.slice(0, max));
      current = current.slice(max);
    }
  }
  if (current) pieces.push(current);
  return pieces;
}

function pageChunks(language: LanguageCode): SiteChunk[] {
  const p = getProfile(language);
  const t = getMessages(language);
  const home = (suffix: string, text: string): SiteChunk => ({
    id: `home#${suffix}`, kind: 'home', title: t.nav.home, url: '/', text, extra: '',
  });
  const contact = (suffix: string, text: string): SiteChunk => ({
    id: `contact#${suffix}`, kind: 'contact', title: t.nav.contact, url: '/contact', text, extra: '',
  });
  return [
    { ...home('intro', `${p.fullName}, ${p.role}. ${p.headline} ${p.subheadline} ${p.availability}. ${p.location}.`), pinned: true },
    home('stats', p.stats.map((s) => `${s.label}: ${s.value}`).join('. ')),
    ...p.pillars.map((pillar) => home(`pillar-${pillar.id}`, `${pillar.title}: ${pillar.description}`)),
    ...p.skills.map((group, i) => home(`skills-${i}`, `${group.group}: ${group.items.join(', ')}`)),
    ...p.projects.map((project) =>
      home(
        `project-${project.id}`,
        `${project.title} (${project.year}), ${project.tagline}. ${project.description} ${project.tags.join(', ')}${project.url ? ` ${project.url}` : ''}`,
      ),
    ),
    contact('intro', `${t.contact.title} ${t.contact.subtitle}`),
    { ...contact('email', `${t.contact.directEmail}: ${p.email}`), pinned: true },
    contact('location', `${p.location}. ${t.contact.remoteAvailability}. ${p.availability}`),
    ...p.socials.map((social) =>
      contact(`social-${social.id}`, `${social.label} (${social.handle}): ${social.description} ${social.url}`),
    ),
  ];
}

function postChunks(): SiteChunk[] {
  return BLOG_POSTS.flatMap((post) =>
    splitText(`${post.excerpt} ${blocksToText(post.blocks)}`, ASSISTANT_RETRIEVAL.maxChunkChars).map((text, i) => ({
      id: `${post.slug}#${i}`,
      kind: 'post' as const,
      title: post.title,
      url: `/blog/${post.slug}`,
      text,
      extra: post.tags.join(' '),
    })),
  );
}

/** The resume (Markdown copy of the PDF), one chunk per section; every chunk links to the PDF. */
function resumeChunks(language: LanguageCode): SiteChunk[] {
  const t = getMessages(language);
  return RESUME_SECTIONS.flatMap((section, s) =>
    splitText(section.text, ASSISTANT_RETRIEVAL.maxChunkChars).map((text, i) => ({
      id: `resume#${s}-${i}`,
      kind: 'resume' as const,
      title: `${t.resume.title}: ${section.heading}`,
      url: RESUME.pdfUrl,
      text,
      extra: RESUME.extraTerms,
    })),
  );
}

/** The LinkedIn profile in the visitor's language, one chunk per section; every chunk links to the profile. */
function linkedinChunks(language: LanguageCode): SiteChunk[] {
  const t = getMessages(language);
  return getLinkedInSections(language).flatMap((section, s) =>
    splitText(section.text, ASSISTANT_RETRIEVAL.maxChunkChars).map((text, i) => ({
      id: `linkedin#${s}-${i}`,
      kind: 'linkedin' as const,
      title: `${t.linkedin.title}: ${section.heading}`,
      url: LINKEDIN.profileUrl,
      text,
      extra: LINKEDIN.extraTerms,
    })),
  );
}

/** The About page (resume as cards and a timeline): summary, competencies, every job, earlier roles, education and languages. */
function aboutChunks(language: LanguageCode): SiteChunk[] {
  const t = getMessages(language);
  const about = getAbout(language);
  const month = (value: string) => new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' }).format(new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, 15));
  const chunk = (id: string, text: string, title = t.nav.about): SiteChunk => ({
    id: `about#${id}`, kind: 'about', title, url: '/about', text, extra: about.keywords,
  });
  // Long passages (a job with its bullets and stack) are cut like articles, so none exceeds the chunk size.
  const split = (chunks: SiteChunk[]): SiteChunk[] =>
    chunks.flatMap((c) => splitText(c.text, ASSISTANT_RETRIEVAL.maxChunkChars).map((text, i) => ({ ...c, id: `${c.id}-${i}`, text })));
  return split([
    { ...chunk('intro', `${t.about.title} ${about.summary} ${about.highlights.map((h) => `${h.value} ${h.label}`).join('. ')}.`), pinned: true },
    ...about.competencies.map((c) => chunk(`competency-${c.id}`, `${c.title}: ${c.skills.join(', ')}`)),
    ...about.jobs.map((job) =>
      chunk(
        `job-${job.id}`,
        `${job.role}, ${job.company}, ${job.location} (${month(job.start)} - ${job.end ? month(job.end) : t.about.present}). ${job.bullets.join(' ')} ${t.about.stackLabel}: ${job.stack.join(', ')}`,
        `${t.nav.about}: ${job.company}`,
      ),
    ),
    ...about.earlier.map((role) =>
      chunk(`earlier-${role.id}`, `${role.role}, ${role.company}, ${role.location} (${month(role.start)} - ${month(role.end)}). ${role.summary}`, `${t.nav.about}: ${role.company}`),
    ),
    ...about.education.map((item) => chunk(`education-${item.id}`, `${item.title}, ${item.school}, ${item.location} (${month(item.end)})`, `${t.nav.about}: ${t.about.educationTitle}`)),
    chunk('languages', `${t.about.languagesTitle}: ${about.languages.map((l) => `${l.name} (${l.levelLabel})`).join(', ')}`, `${t.nav.about}: ${t.about.languagesTitle}`),
  ]);
}

interface LanguageIndex {
  search: MiniSearch<SiteChunk>;
  chunks: SiteChunk[];
}

const indexes = new Map<LanguageCode, LanguageIndex>();

function getIndex(language: LanguageCode): LanguageIndex {
  const cached = indexes.get(language);
  if (cached) return cached;
  const stop = getStopWords(language);
  const processTerm = (term: string) => {
    const normalized = normalizeTerm(term);
    return stop.has(normalized) || stop.has(term.toLowerCase()) ? null : normalized;
  };
  const chunks = [...pageChunks(language), ...aboutChunks(language), ...postChunks(), ...resumeChunks(language), ...linkedinChunks(language)];
  const search = new MiniSearch<SiteChunk>({
    idField: 'id',
    fields: ['title', 'text', 'extra'],
    storeFields: ['kind', 'title', 'url', 'text', 'extra', 'pinned'],
    processTerm,
    searchOptions: {
      boost: { title: 2, extra: 1.5, text: 1 },
      prefix: true,
      fuzzy: 0.2,
      combineWith: 'OR',
      processTerm,
    },
  });
  search.addAll(chunks);
  const created = { search, chunks };
  indexes.set(language, created);
  return created;
}

/** Every passage of the site in a language (articles, home page, contact page). */
export function getSiteChunks(language: LanguageCode): SiteChunk[] {
  return getIndex(language).chunks;
}

/** Every chunk that matches the words of a query (MiniSearch), best first. */
export function rankSiteChunks(query: string, language: LanguageCode): SiteChunk[] {
  const { search, chunks } = getIndex(language);
  if (!query.trim()) return [];
  const byId = new Map(chunks.map((chunk) => [chunk.id, chunk]));
  return search.search(query.trim()).flatMap((result) => byId.get(result.id as string) ?? []);
}

/** The chunks that best answer a natural-language question, most relevant first. */
export function searchSite(query: string, language: LanguageCode, options: SearchSiteOptions = {}): SiteChunk[] {
  const { limit = ASSISTANT_RETRIEVAL.limit, preferUrl } = options;
  const { chunks } = getIndex(language);
  const perUrl = new Map<string, number>();
  const ranked: SiteChunk[] = [];
  for (const chunk of rankSiteChunks(query, language)) {
    const used = perUrl.get(chunk.url) ?? 0;
    // The resume is one long document: let it contribute more passages than a single page.
    if (used >= (chunk.kind === 'resume' || chunk.kind === 'linkedin' ? ASSISTANT_RETRIEVAL.resumePerUrl : ASSISTANT_RETRIEVAL.perUrl)) continue;
    perUrl.set(chunk.url, used + 1);
    ranked.push(chunk);
  }
  let results = ranked.slice(0, limit);
  if (preferUrl) {
    const preferred = ranked.filter((chunk) => chunk.url === preferUrl);
    const fallback = preferred.length ? [] : chunks.filter((chunk) => chunk.url === preferUrl).slice(0, 2);
    const rest = ranked.filter((chunk) => chunk.url !== preferUrl);
    results = [...preferred, ...fallback, ...rest].slice(0, limit);
  }
  return withPinned(results, chunks);
}

/** Adds each touched page's pinned chunks (after that page's results) when they are missing. */
function withPinned(results: SiteChunk[], all: SiteChunk[]): SiteChunk[] {
  const out = [...results];
  for (const pinned of all.filter((chunk) => chunk.pinned)) {
    if (out.some((chunk) => chunk.id === pinned.id)) continue;
    const lastSamePage = out.map((chunk) => chunk.url).lastIndexOf(pinned.url);
    if (lastSamePage >= 0) out.splice(lastSamePage + 1, 0, pinned);
  }
  return out;
}

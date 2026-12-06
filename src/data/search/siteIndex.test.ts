import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { SiteChunk } from './siteIndex';
import { getLinkedInSections, LINKEDIN_MARKDOWN } from './linkedin';

let searchSite: (query: string, language: 'en' | 'fr', options?: { limit?: number; preferUrl?: string }) => SiteChunk[];
let splitText: (text: string, max: number) => string[];
let rankSiteChunks: (query: string, language: 'en' | 'fr') => SiteChunk[];

beforeAll(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2030-01-01T12:00:00'));
  vi.resetModules();
  ({ searchSite, splitText, rankSiteChunks } = await import('./siteIndex'));
  vi.useRealTimers();
});

describe('splitText', () => {
  it('keeps pieces within the limit and loses no words', () => {
    const text = 'One sentence here. Another sentence follows. ' + 'word '.repeat(300);
    const pieces = splitText(text, 200);
    expect(pieces.every((piece) => piece.length <= 200)).toBe(true);
    expect(pieces.join(' ').replace(/\s+/g, ' ')).toContain('Another sentence follows.');
  });
});

describe('searchSite', () => {
  it('answers a contact question from the contact page', () => {
    const chunks = searchSite('How can I contact you by email?', 'en');
    expect(chunks.some((chunk) => chunk.url === '/contact' && chunk.text.includes('@'))).toBe(true);
  });

  it('always includes the email with other contact results', () => {
    const chunks = searchSite('How can I contact Beligh?', 'en');
    expect(chunks.some((chunk) => chunk.id === 'contact#email')).toBe(true);
  });

  it('finds blog articles for a topic question', () => {
    const chunks = searchSite('Is there an article about Kubernetes?', 'en');
    expect(chunks.some((chunk) => chunk.url.startsWith('/blog/') && /kubernetes/i.test(chunk.title))).toBe(true);
  });

  it('finds profile content on the home page', () => {
    // On the home page the assistant prefers home content over the resume's similar skills table.
    const chunks = searchSite('Which skills do you have in cloud and DevOps?', 'en', { preferUrl: '/' });
    expect(chunks.some((chunk) => chunk.kind === 'home')).toBe(true);
  });

  it('searches French page content in French', () => {
    const chunks = searchSite('Comment contacter Beligh ?', 'fr');
    expect(chunks.some((chunk) => chunk.url === '/contact')).toBe(true);
  });

  it('lists the current page first when asked to prefer it', () => {
    const chunks = searchSite('hello', 'en', { preferUrl: '/contact' });
    expect(chunks[0].url).toBe('/contact');
  });

  it('respects the limit and returns nothing for an empty query', () => {
    expect(searchSite('java', 'en', { limit: 3 }).length).toBeLessThanOrEqual(3);
    expect(searchSite('   ', 'en')).toEqual([]);
  });
});

describe('linkedin chunks', () => {
  it('indexes the about page in both languages, with its keywords', () => {
    const en = rankSiteChunks('Intact tech lead timeline', 'en').find((chunk) => chunk.kind === 'about');
    expect(en?.url).toBe('/about');
    const fr = rankSiteChunks('parcours chronologie diplôme ESPRIT', 'fr').find((chunk) => chunk.kind === 'about');
    expect(fr?.url).toBe('/about');
    expect(rankSiteChunks('ITIZEN SFR SNCF', 'en').some((chunk) => chunk.kind === 'about' && /ITIZEN/.test(chunk.text))).toBe(true);
  });

  it('has a badge label for every kind in both languages', async () => {
    const { getMessages } = await import('../i18n');
    for (const language of ['en', 'fr'] as const) {
      for (const kind of ['post', 'home', 'contact', 'about', 'resume', 'linkedin']) {
        expect((getMessages(language).semantic.kinds as Record<string, string>)[kind]).toBeTruthy();
      }
    }
  });

  it('are found in each language and link to the profile', () => {
    const en = rankSiteChunks('Intact principal developer', 'en').find((chunk) => chunk.kind === 'linkedin');
    expect(en?.title).toMatch(/^LinkedIn: /);
    expect(en?.url).toBe('https://www.linkedin.com/in/beligh/');
    const fr = rankSiteChunks('Développeur logiciels principal Intact', 'fr').find((chunk) => chunk.kind === 'linkedin');
    expect(fr?.text).toMatch(/Modernisation|modernisation/);
  });

  it('only index the profile in the visitor language', () => {
    expect(rankSiteChunks('Certifications Kubernetes essentials', 'en').some((c) => c.kind === 'linkedin' && /L'essentiel/.test(c.text))).toBe(false);
  });

  it('keep the phone number out of the Markdown and the index', () => {
    const phone = /\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/;
    for (const language of ['en', 'fr'] as const) {
      expect(getLinkedInSections(language).some((s) => phone.test(s.text) || phone.test(s.heading))).toBe(false);
      expect(LINKEDIN_MARKDOWN[language]).not.toMatch(phone);
    }
  });
});

describe('resume chunks', () => {
  it('are found by their words and link to the PDF', () => {
    const hits = searchSite('Kafka OpenShift ArchUnit Intact', 'en', { limit: 8 });
    const resume = hits.find((chunk) => chunk.kind === 'resume');
    expect(resume?.url).toBe('/data/Beligh-HAMDI-Senior-Java-Spring-Back-End-Engineer-Resume.pdf');
    expect(resume?.title).toMatch(/^Resume: /);
  });

  it('contribute several passages to one answer, more than a normal page', () => {
    const hits = searchSite('What did Beligh do at Intact with Java, Kafka and OpenShift?', 'en');
    expect(hits.filter((chunk) => chunk.kind === 'resume').length).toBeGreaterThanOrEqual(3);
  });

  it('are found by French resume words', () => {
    // The About page carries the same career content as the resume, so either may answer.
    expect(searchSite('Quelle est son expérience professionnelle ?', 'fr').some((chunk) => chunk.kind === 'resume' || chunk.kind === 'about')).toBe(true);
    expect(rankSiteChunks('Quelle est son expérience professionnelle ?', 'fr').some((chunk) => chunk.kind === 'resume')).toBe(true);
  });

  it('still cite the resume in a limited answer when the About page matches too', () => {
    for (const [query, language] of [['What did Beligh do at Intact with Java, Kafka and OpenShift?', 'en'], ['Quelle est son expérience professionnelle ?', 'fr']] as const) {
      expect(searchSite(query, language).some((chunk) => chunk.kind === 'resume')).toBe(true);
    }
  });

  it('are titled in French in the French index', () => {
    expect(rankSiteChunks('ITIZEN', 'fr').find((chunk) => chunk.kind === 'resume')?.title).toMatch(/^CV: /);
  });

  it('do not expose the phone number', () => {
    const anyPhone = /\d{3}[-\s.]\d{3}[-\s.]\d{4}/;
    expect(rankSiteChunks('phone telephone number call', 'en').some((chunk) => chunk.kind === 'resume' && anyPhone.test(chunk.text))).toBe(false);
  });
});

describe('rankSiteChunks', () => {
  it('returns every word match without per-page limits, and nothing for an empty query', () => {
    expect(rankSiteChunks('   ', 'en')).toEqual([]);
    const ranked = rankSiteChunks('contact email', 'en');
    expect(ranked.length).toBeGreaterThan(searchSite('contact email', 'en', { limit: 3 }).length);
  });
});

describe('scheduled posts', () => {
  it('are not searchable before their date', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-20T12:00:00'));
    vi.resetModules();
    const early = await import('./siteIndex');
    vi.useRealTimers();
    const urls = early.searchSite('Bedrock safety processing retention', 'en').map((chunk) => chunk.url);
    expect(urls).not.toContain('/blog/amazon-bedrock-late-2026-safety-retention-open-models');
  });
});

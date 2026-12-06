import aboutData from './about.json';
import type { LanguageCode } from '../i18n';

export type AboutTone = 'primary' | 'secondary' | 'tertiary';
export type AboutShape = 'squircle' | 'clover' | 'arch' | 'pill';

interface Look {
  icon: string;
  tone: AboutTone;
  shape: AboutShape;
}

export interface Highlight {
  icon: string;
  value: string;
  label: string;
}

export interface Competency extends Look {
  id: string;
  title: string;
  skills: string[];
}

export interface Job extends Look {
  id: string;
  /** Month the job started (YYYY-MM). */
  start: string;
  /** Month it ended (YYYY-MM), or null while it is the current job. */
  end: string | null;
  role: string;
  company: string;
  location: string;
  bullets: string[];
  stack: string[];
}

export interface EarlierRole extends Look {
  id: string;
  start: string;
  end: string;
  role: string;
  company: string;
  location: string;
  summary: string;
}

export interface Education extends Look {
  id: string;
  /** Month of the diploma (YYYY-MM). */
  end: string;
  title: string;
  school: string;
  location: string;
}

export interface SpokenLanguage extends Look {
  id: string;
  name: string;
  levelLabel: string;
}

export interface About {
  summary: string;
  /** Extra words the search index adds to every passage of the page. */
  keywords: string;
  highlights: Highlight[];
  competencies: Competency[];
  jobs: Job[];
  earlier: EarlierRole[];
  education: Education[];
  languages: SpokenLanguage[];
}

type Localized<T> = Record<LanguageCode, T>;
interface Raw extends Look {
  id: string;
}

const data = aboutData as unknown as {
  localized: Localized<{ summary: string; keywords: string; highlights: Highlight[] }>;
  competencies: (Raw & { localized: Localized<{ title: string }>; skills: string[] })[];
  jobs: (Raw & { start: string; end: string | null; stack: string[]; localized: Localized<{ role: string; company: string; location: string; bullets: string[] }> })[];
  earlier: (Raw & { start: string; end: string; localized: Localized<{ role: string; company: string; location: string; summary: string }> })[];
  education: (Raw & { end: string; localized: Localized<{ title: string; school: string; location: string }> })[];
  languages: (Raw & { localized: Localized<{ name: string; level: string }> })[];
};

/** Everything on the About page, in the visitor's language. */
export function getAbout(language: LanguageCode): About {
  const look = ({ icon, tone, shape }: Look): Look => ({ icon, tone, shape });
  return {
    summary: data.localized[language].summary,
    keywords: data.localized[language].keywords,
    highlights: data.localized[language].highlights,
    competencies: data.competencies.map((c) => ({ ...look(c), id: c.id, title: c.localized[language].title, skills: c.skills })),
    jobs: data.jobs.map((j) => ({ ...look(j), id: j.id, start: j.start, end: j.end, stack: j.stack, ...j.localized[language] })),
    earlier: data.earlier.map((e) => ({ ...look(e), id: e.id, start: e.start, end: e.end, ...e.localized[language] })),
    education: data.education.map((e) => ({ ...look(e), id: e.id, end: e.end, ...e.localized[language] })),
    languages: data.languages.map((l) => ({ ...look(l), id: l.id, name: l.localized[language].name, levelLabel: l.localized[language].level })),
  };
}

/** Whole months between two YYYY-MM values (both months count, so Apr 2021 to Dec 2022 is 21). */
export function monthsBetween(start: string, end: string): number {
  const [sy, sm] = start.split('-').map(Number);
  const [ey, em] = end.split('-').map(Number);
  return (ey - sy) * 12 + (em - sm) + 1;
}

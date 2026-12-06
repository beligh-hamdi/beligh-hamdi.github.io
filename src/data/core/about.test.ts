import { describe, expect, it } from 'vitest';
import { getAbout, monthsBetween } from './about';
import { getMessages } from '../i18n';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';

describe('about page data', () => {
  const english = getAbout('en');
  const french = getAbout('fr');

  it('has the same entries and bullets in English and French', () => {
    expect(french.jobs.map((j) => j.id)).toEqual(english.jobs.map((j) => j.id));
    expect(french.earlier.map((j) => j.id)).toEqual(english.earlier.map((j) => j.id));
    expect(french.competencies).toHaveLength(english.competencies.length);
    expect(french.education).toHaveLength(english.education.length);
    expect(french.languages).toHaveLength(english.languages.length);
    english.jobs.forEach((job, index) => expect(french.jobs[index].bullets).toHaveLength(job.bullets.length));
  });

  it('lists jobs newest first with valid months and a single current job', () => {
    const starts = english.jobs.map((job) => job.start);
    expect([...starts].sort().reverse()).toEqual(starts);
    for (const job of english.jobs) {
      expect(job.start).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
      if (job.end) expect(job.end >= job.start).toBe(true);
    }
    expect(english.jobs.filter((job) => job.end === null)).toHaveLength(1);
  });

  it('counts months with both ends included', () => {
    expect(monthsBetween('2021-04', '2022-12')).toBe(21);
    expect(monthsBetween('2015-09', '2018-08')).toBe(36);
  });

  it('keeps the phone number and postal address out of the page', () => {
    const text = JSON.stringify([english, french]);
    expect(text).not.toMatch(/\+?\d[\d\s().-]{8,}\d/);
  });

  it('has the same about keys in both languages', () => {
    expect(Object.keys(fr.about).sort()).toEqual(Object.keys(en.about).sort());
    expect(getMessages('fr').nav.about).toBeTruthy();
  });
});

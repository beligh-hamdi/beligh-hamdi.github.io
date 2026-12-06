import { describe, expect, it } from 'vitest';
import resumeMarkdown from '../../../public/data/Beligh-HAMDI-Senior-Java-Spring-Back-End-Engineer-Resume.md?raw';
import { markdownToText, parseResumeSections, RESUME, RESUME_SECTIONS } from './resume';

describe('markdownToText', () => {
  it('turns tables into label lines and drops emphasis, bullets and links', () => {
    const text = markdownToText('| Area | Skills |\n| --- | --- |\n| **Back-End** | Java, Spring |\n\n- **Bold** [site](https://x.y) `code`');
    expect(text).toBe('Back-End: Java, Spring Bold site code');
  });
});

describe('parseResumeSections', () => {
  it('leaves out whatever precedes the first heading (the contact line)', () => {
    const sections = parseResumeSections('# Name\n\n+1 555-0100 • a@b.c\n\n## Summary\n\nHello **world**.\n\n### Job\n\n- did things');
    expect(sections).toEqual([
      { heading: 'Summary', text: 'Hello world.' },
      { heading: 'Job', text: 'did things' },
    ]);
  });

  it('drops headings that only group other headings', () => {
    expect(parseResumeSections('## Group\n\n### Child\n\ntext').map((s) => s.heading)).toEqual(['Child']);
  });
});

describe('the real resume', () => {
  it('has the main sections and every job', () => {
    const headings = RESUME_SECTIONS.map((section) => section.heading).join(' | ');
    for (const expected of ['Intact', 'TEKsystems', 'ITIZEN', 'Influans', 'EDUCATION', 'LANGUAGES']) expect(headings).toContain(expected);
  });

  it('keeps the phone number and street-level details out of the Markdown file', () => {
    expect(resumeMarkdown).not.toMatch(/\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/);
    expect(resumeMarkdown).not.toMatch(/\b[A-Z]\d[A-Z]\s?\d[A-Z]\d\b/);
  });

  it('never indexes the phone number', () => {
    const everything = RESUME_SECTIONS.map((section) => section.text).join(' ');
    expect(everything).not.toMatch(/\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/);
  });

  it('points at the PDF and the Markdown copy under /data', () => {
    expect(RESUME.pdfUrl).toMatch(/^\/data\/.+\.pdf$/);
    expect(RESUME.markdownUrl).toMatch(/^\/data\/.+\.md$/);
  });
});

import resumeData from './resume.json';
// The Markdown file is the searchable copy of the PDF (the PDF has no text layer). It lives in public/data so it is also served as a file.
import resumeMarkdown from '../../../public/data/Beligh-HAMDI-Senior-Java-Spring-Back-End-Engineer-Resume.md?raw';

export const RESUME = resumeData as { pdfUrl: string; markdownUrl: string; extraTerms: string };

export interface ResumeSection {
  heading: string;
  text: string;
}

/** Plain text of a Markdown block: tables become "Label: values" lines, and emphasis, bullets and links are dropped. */
export function markdownToText(markdown: string): string {
  return markdown
    .split('\n')
    .flatMap((line) => {
      if (/^\s*\|?\s*:?-{3,}/.test(line)) return [];
      if (line.trim().startsWith('|')) {
        const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
        return cells.length === 2 && cells[0] !== 'Area' ? [`${cells[0]}: ${cells[1]}`] : [];
      }
      return [line];
    })
    .join('\n')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/(\*\*|__|\*|`)/g, '')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Splits the resume into its sections (## and ### headings). Whatever comes before the first heading is
 * the contact line (phone, email) and is deliberately left out of the index.
 */
export function parseResumeSections(markdown: string): ResumeSection[] {
  const sections: ResumeSection[] = [];
  let current: { heading: string; lines: string[] } | null = null;
  for (const line of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    const heading = /^#{2,3}\s+(.*)$/.exec(line);
    if (heading) {
      if (current) sections.push({ heading: current.heading, text: markdownToText(current.lines.join('\n')) });
      current = { heading: heading[1].trim(), lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) sections.push({ heading: current.heading, text: markdownToText(current.lines.join('\n')) });
  return sections.filter((section) => section.text);
}

export const RESUME_SECTIONS = parseResumeSections(resumeMarkdown);

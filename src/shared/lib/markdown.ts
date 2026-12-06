/** A tiny, safe Markdown subset for model answers: paragraphs, headings, lists, **bold**, *italic*, `code`. */
export type Inline = { type: 'text' | 'bold' | 'italic' | 'code'; text: string };

export type Block =
  | { type: 'p'; inline: Inline[] }
  | { type: 'h'; level: 1 | 2 | 3; inline: Inline[] }
  | { type: 'ul' | 'ol'; items: Inline[][] };

const INLINE = /(\*\*[^*\n]+?\*\*|(?<!\w)__[^_\n]+?__(?!\w)|`[^`\n]+`|(?<![\w*])\*[^*\s][^*\n]*?\*(?![\w*])|(?<!\w)_[^_\s][^_\n]*?_(?!\w))/g;

/** Splits a line into text, bold, italic and code runs. Unclosed markers stay as plain text (streaming-safe). */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const token = match[0];
    if (match.index > last) out.push({ type: 'text', text: text.slice(last, match.index) });
    if (token.startsWith('**') || token.startsWith('__')) out.push({ type: 'bold', text: token.slice(2, -2) });
    else if (token.startsWith('`')) out.push({ type: 'code', text: token.slice(1, -1) });
    else out.push({ type: 'italic', text: token.slice(1, -1) });
    last = match.index + token.length;
  }
  if (last < text.length) out.push({ type: 'text', text: text.slice(last) });
  return out;
}

const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const HEADING = /^(#{1,3})\s+(.*)$/;

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ type: 'p', inline: parseInline(paragraph.join(' ')) });
    paragraph = [];
  };
  for (const line of source.replace(/\r\n?/g, '\n').split('\n')) {
    const heading = HEADING.exec(line);
    const bullet = BULLET.exec(line);
    const numbered = NUMBERED.exec(line);
    if (!line.trim()) {
      flush();
    } else if (heading) {
      flush();
      blocks.push({ type: 'h', level: heading[1].length as 1 | 2 | 3, inline: parseInline(heading[2]) });
    } else if (bullet || numbered) {
      flush();
      const type = bullet ? 'ul' : 'ol';
      const item = parseInline((bullet ?? numbered)![1]);
      const previous = blocks[blocks.length - 1];
      if (previous && previous.type === type) previous.items.push(item);
      else blocks.push({ type, items: [item] });
    } else {
      paragraph.push(line.trim());
    }
  }
  flush();
  return blocks;
}

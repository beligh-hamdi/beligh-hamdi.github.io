import { describe, expect, it } from 'vitest';
import { parseInline, parseMarkdown } from './markdown';

describe('parseInline', () => {
  it('finds bold, italic and code', () => {
    expect(parseInline('a **b** c *d* `e`')).toEqual([
      { type: 'text', text: 'a ' },
      { type: 'bold', text: 'b' },
      { type: 'text', text: ' c ' },
      { type: 'italic', text: 'd' },
      { type: 'text', text: ' ' },
      { type: 'code', text: 'e' },
    ]);
  });

  it('does not italicize inside identifiers or arithmetic', () => {
    expect(parseInline('use snake_case_name and 5*3*2')).toEqual([{ type: 'text', text: 'use snake_case_name and 5*3*2' }]);
  });

  it('keeps an unclosed marker as text while the answer is still streaming', () => {
    expect(parseInline('Feeling **very')).toEqual([{ type: 'text', text: 'Feeling **very' }]);
  });
});

describe('parseMarkdown', () => {
  it('turns the MedGemma sample into an intro and one bullet list', () => {
    const blocks = parseMarkdown(
      'Common signs of dehydration can include:\n\n*   **Increased thirst:** Feeling very thirsty.\n*   **Dry mouth:** Your mouth may feel dry.\n*   **Headache:** A dull headache.',
    );
    expect(blocks).toHaveLength(2);
    expect(blocks[0]).toMatchObject({ type: 'p' });
    expect(blocks[1]).toMatchObject({ type: 'ul' });
    const list = blocks[1] as { items: { type: string; text: string }[][] };
    expect(list.items).toHaveLength(3);
    expect(list.items[0][0]).toEqual({ type: 'bold', text: 'Increased thirst:' });
  });

  it('handles headings, numbered lists and joins wrapped lines', () => {
    const blocks = parseMarkdown('## Steps\n1. First\n2. Second\nline one\nline two');
    expect(blocks.map((b) => b.type)).toEqual(['h', 'ol', 'p']);
    expect((blocks[1] as { items: unknown[] }).items).toHaveLength(2);
  });

  it('does not treat angle brackets as HTML (they stay plain text)', () => {
    expect(parseMarkdown('<script>alert(1)</script>')).toEqual([
      { type: 'p', inline: [{ type: 'text', text: '<script>alert(1)</script>' }] },
    ]);
  });
});

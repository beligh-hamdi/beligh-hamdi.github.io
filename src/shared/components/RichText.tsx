import { Fragment, useMemo } from 'react';
import { parseMarkdown, type Inline } from '../lib/markdown';

function InlineRun({ inline }: { inline: Inline[] }) {
  return (
    <>
      {inline.map((run, i) => {
        switch (run.type) {
          case 'bold':
            return <strong key={i}>{run.text}</strong>;
          case 'italic':
            return <em key={i}>{run.text}</em>;
          case 'code':
            return (
              <code key={i} className="rounded-md bg-[var(--md-sys-color-surface-container-highest)] px-1.5 py-0.5 text-[0.92em]">
                {run.text}
              </code>
            );
          default:
            return <Fragment key={i}>{run.text}</Fragment>;
        }
      })}
    </>
  );
}

/** Renders a model answer's Markdown as formatted text (React elements only, no HTML injection). */
export function RichText({ text }: { text: string }) {
  const blocks = useMemo(() => parseMarkdown(text), [text]);
  return (
    <div className="flex flex-col gap-3 m3-body-large">
      {blocks.map((block, i) => {
        if (block.type === 'h') {
          return (
            <p key={i} className="m3-title-medium font-bold">
              <InlineRun inline={block.inline} />
            </p>
          );
        }
        if (block.type === 'p') {
          return (
            <p key={i}>
              <InlineRun inline={block.inline} />
            </p>
          );
        }
        const List = block.type === 'ul' ? 'ul' : 'ol';
        return (
          <List key={i} className={`flex flex-col gap-1.5 pl-6 ${block.type === 'ul' ? 'list-disc' : 'list-decimal'} marker:text-[var(--md-sys-color-primary)]`}>
            {block.items.map((item, j) => (
              <li key={j}>
                <InlineRun inline={item} />
              </li>
            ))}
          </List>
        );
      })}
    </div>
  );
}

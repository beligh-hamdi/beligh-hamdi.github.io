import MiniSearch from 'minisearch';
import { BLOG_POSTS, type ArticleBlock } from '../posts/posts';

interface SearchDoc {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags: string;
  body: string;
}

/** Plain text of an article body (code blocks are skipped). */
export function blocksToText(blocks: ArticleBlock[]): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case 'paragraph':
        case 'heading':
          return block.text;
        case 'callout':
          return `${block.title} ${block.text}`;
        case 'list':
          return block.items.join(' ');
        case 'sources':
          return block.items.map((item) => item.label).join(' ');
        default:
          return '';
      }
    })
    .join(' ');
}

/** Lower-case and strip accents so "securite" matches "sécurité". */
export const normalizeTerm = (term: string) =>
  term
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

let index: MiniSearch<SearchDoc> | null = null;

/** The index is built once, on the first search (BLOG_POSTS already excludes unpublished articles). */
function getIndex(): MiniSearch<SearchDoc> {
  if (index) return index;
  const miniSearch = new MiniSearch<SearchDoc>({
    idField: 'slug',
    fields: ['title', 'tags', 'category', 'excerpt', 'body'],
    processTerm: normalizeTerm,
    searchOptions: {
      boost: { title: 3, tags: 2, category: 1.5, excerpt: 1.5, body: 1 },
      prefix: true,
      fuzzy: 0.2,
      combineWith: 'AND',
      processTerm: normalizeTerm,
    },
  });
  miniSearch.addAll(
    BLOG_POSTS.map((post) => ({
      slug: post.slug,
      title: post.title,
      excerpt: post.excerpt,
      category: post.category,
      tags: post.tags.join(' '),
      body: blocksToText(post.blocks),
    })),
  );
  index = miniSearch;
  return miniSearch;
}

/** Article slugs matching the query, most relevant first. */
export function searchPostSlugs(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  return getIndex()
    .search(trimmed)
    .map((result) => result.id as string);
}

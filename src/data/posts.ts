import postsIndex from './posts/index.json';

export type BlogCategory =
  | 'AI'
  | 'Web & Dev'
  | 'Java & Spring'
  | 'Cloud & DevOps'
  | 'Data'
  | 'Security'
  | 'Engineering';

export type ArticleBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'callout'; title: string; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'list'; items: string[] }
  | { type: 'sources'; items: { label: string; url: string }[] };

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: BlogCategory;
  date: string;
  readTime: string;
  tags: string[];
  featured?: boolean;
  coverTone: 'primary' | 'secondary' | 'tertiary';
  coverShape: 'cookie' | 'clover' | 'arch' | 'burst';
  icon: string;
  blocks: ArticleBlock[];
}

interface PostsIndex {
  contentLanguage: string;
  /** Articles revealed per "Load more" step on the blog list (data lives in posts/index.json). */
  pageSize: number;
  categories: ('All' | BlogCategory)[];
}

const index = postsIndex as PostsIndex;

/** One article per file: src/data/posts/YYYY/MM/YYYY-MM-DD.json (posts/index.json is excluded by the pattern). */
const postModules = import.meta.glob<BlogPost>('./posts/*/*/????-??-??.json', {
  eager: true,
  import: 'default',
});

/** BCP 47 language of article content (used for `lang` on post text — WCAG 3.1.2). */
export const POSTS_CONTENT_LANGUAGE = index.contentLanguage;
export const BLOG_CATEGORIES = index.categories;
export const BLOG_PAGE_SIZE = index.pageSize;

/** Newest first: sort by the ISO date in the file name, newest on top. */
const fileDate = (path: string) => path.slice(path.lastIndexOf('/') + 1);
/** Today as YYYY-MM-DD in the visitor's local time zone. */
const todayIso = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** Articles dated after today stay hidden until their publication date (the date is the file name). */
const isPublished = (path: string, today: string) => fileDate(path).slice(0, 10) <= today;

const TODAY = todayIso();
export const BLOG_POSTS: BlogPost[] = Object.keys(postModules)
  .filter((path) => isPublished(path, TODAY))
  .sort((a, b) => fileDate(b).localeCompare(fileDate(a)))
  .map((path) => postModules[path]);

export function getPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}

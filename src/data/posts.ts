import postsData from './posts.json';

export type BlogCategory = 'AI' | 'Web & Dev' | 'Security' | 'Engineering';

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

interface PostsJson {
  categories: ('All' | BlogCategory)[];
  posts: BlogPost[];
}

const data = postsData as PostsJson;

export const BLOG_CATEGORIES = data.categories;
export const BLOG_POSTS = data.posts;

export function getPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}

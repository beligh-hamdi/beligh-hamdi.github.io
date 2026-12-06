import { afterEach, describe, expect, it, vi } from 'vitest';

const files = import.meta.glob<Record<string, unknown>>('./posts/*/*/????-??-??.json', {
  eager: true,
  import: 'default',
});
const entries = Object.entries(files).map(([path, post]) => ({
  path,
  isoDate: /(\d{4}-\d{2}-\d{2})\.json$/.exec(path)![1],
  post: post as {
    slug: string;
    title: string;
    excerpt: string;
    category: string;
    date: string;
    tags: string[];
    blocks: { type: string }[];
  },
}));

const loadPostsAt = async (isoDateTime: string) => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(isoDateTime));
  vi.resetModules();
  return import('./posts');
};

afterEach(() => {
  vi.useRealTimers();
});

describe('post data files', () => {
  it('has unique slugs', () => {
    const slugs = entries.map((entry) => entry.post.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('uses a known category and the required fields', async () => {
    const { BLOG_CATEGORIES } = await import('./posts');
    for (const { path, post } of entries) {
      expect(BLOG_CATEGORIES, path).toContain(post.category);
      expect(post.title, path).toBeTruthy();
      expect(post.excerpt, path).toBeTruthy();
      expect(post.tags.length, path).toBeGreaterThan(0);
      expect(post.blocks.length, path).toBeGreaterThan(0);
    }
  });

  it('has a display date that matches the file name date', () => {
    for (const { path, isoDate, post } of entries) {
      const expected = new Date(`${isoDate}T12:00:00Z`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      });
      expect(post.date, path).toBe(expected);
    }
  });
});

describe('scheduled posts', () => {
  it('hides posts dated after the current date', async () => {
    const { BLOG_POSTS } = await loadPostsAt('2026-11-24T12:00:00');
    const expected = entries.filter((entry) => entry.isoDate <= '2026-11-24').map((entry) => entry.post.slug);
    expect(BLOG_POSTS.map((post) => post.slug).sort()).toEqual(expected.sort());
  });

  it('shows a post on its own date', async () => {
    const target = entries.find((entry) => entry.isoDate === '2026-11-24')!;
    const { getPostBySlug } = await loadPostsAt('2026-11-24T00:30:00');
    expect(getPostBySlug(target.post.slug)).toBeDefined();
  });

  it('keeps a post hidden the day before', async () => {
    const target = entries.find((entry) => entry.isoDate === '2026-11-24')!;
    const { getPostBySlug } = await loadPostsAt('2026-11-23T23:30:00');
    expect(getPostBySlug(target.post.slug)).toBeUndefined();
  });

  it('lists the newest published post first', async () => {
    const { BLOG_POSTS } = await loadPostsAt('2026-12-31T12:00:00');
    const newest = entries.map((entry) => entry.isoDate).sort().at(-1)!;
    expect(BLOG_POSTS[0].slug).toBe(entries.find((entry) => entry.isoDate === newest)!.post.slug);
  });
});

import { describe, expect, it } from 'vitest';
import { BLOG_PAGE_SIZE } from '../../../data/posts/posts';
import reducer, {
  loadMorePosts,
  markArticleRead,
  resetBlogFilters,
  setSearchQuery,
  setSelectedCategory,
  toggleBookmark,
  toggleBookmarkedOnly,
} from './blogSlice';

const initial = reducer(undefined, { type: 'init' });

describe('blogSlice', () => {
  it('starts with no filters', () => {
    expect(initial).toMatchObject({
      selectedCategory: 'All',
      searchQuery: '',
      showBookmarkedOnly: false,
      visibleCount: BLOG_PAGE_SIZE,
    });
  });

  it('loads more posts in page-size steps', () => {
    expect(reducer(initial, loadMorePosts()).visibleCount).toBe(BLOG_PAGE_SIZE * 2);
  });

  it('resets the visible count when the search, category or bookmark filter changes', () => {
    const expanded = reducer(initial, loadMorePosts());
    expect(reducer(expanded, setSearchQuery('java')).visibleCount).toBe(BLOG_PAGE_SIZE);
    expect(reducer(expanded, setSelectedCategory('Data')).visibleCount).toBe(BLOG_PAGE_SIZE);
    expect(reducer(expanded, toggleBookmarkedOnly()).visibleCount).toBe(BLOG_PAGE_SIZE);
  });

  it('toggles bookmarks', () => {
    const added = reducer(initial, toggleBookmark('a'));
    expect(added.bookmarkedSlugs).toEqual(['a']);
    expect(reducer(added, toggleBookmark('a')).bookmarkedSlugs).toEqual([]);
  });

  it('records an article as read only once', () => {
    const once = reducer(initial, markArticleRead('a'));
    expect(reducer(once, markArticleRead('a')).readSlugs).toEqual(['a']);
  });

  it('resets every filter', () => {
    let state = reducer(initial, setSearchQuery('java'));
    state = reducer(state, setSelectedCategory('Security'));
    state = reducer(state, toggleBookmarkedOnly());
    state = reducer(state, resetBlogFilters());
    expect(state).toMatchObject({
      selectedCategory: 'All',
      searchQuery: '',
      showBookmarkedOnly: false,
      visibleCount: BLOG_PAGE_SIZE,
    });
  });
});

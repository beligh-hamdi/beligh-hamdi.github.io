import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { BLOG_PAGE_SIZE, type BlogCategory } from '../../../data/posts/posts';

export const BLOG_STORAGE_KEYS = {
  bookmarks: 'beligh-blog-bookmarks',
  readSlugs: 'beligh-blog-read',
} as const;

export interface BlogState {
  selectedCategory: 'All' | BlogCategory;
  searchQuery: string;
  showBookmarkedOnly: boolean;
  /** How many grid articles are currently revealed (grows by BLOG_PAGE_SIZE on "Load more"). */
  visibleCount: number;
  bookmarkedSlugs: string[];
  readSlugs: string[];
}

function loadStringArray(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

const initialState: BlogState = {
  selectedCategory: 'All',
  searchQuery: '',
  showBookmarkedOnly: false,
  visibleCount: BLOG_PAGE_SIZE,
  bookmarkedSlugs: loadStringArray(BLOG_STORAGE_KEYS.bookmarks),
  readSlugs: loadStringArray(BLOG_STORAGE_KEYS.readSlugs),
};

const blogSlice = createSlice({
  name: 'blog',
  initialState,
  reducers: {
    setSelectedCategory(state, action: PayloadAction<'All' | BlogCategory>) {
      state.selectedCategory = action.payload;
      state.visibleCount = BLOG_PAGE_SIZE;
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
      state.visibleCount = BLOG_PAGE_SIZE;
    },
    toggleBookmarkedOnly(state) {
      state.showBookmarkedOnly = !state.showBookmarkedOnly;
      state.visibleCount = BLOG_PAGE_SIZE;
    },
    loadMorePosts(state) {
      state.visibleCount += BLOG_PAGE_SIZE;
    },
    toggleBookmark(state, action: PayloadAction<string>) {
      const slug = action.payload;
      const idx = state.bookmarkedSlugs.indexOf(slug);
      if (idx >= 0) {
        state.bookmarkedSlugs.splice(idx, 1);
      } else {
        state.bookmarkedSlugs.push(slug);
      }
    },
    markArticleRead(state, action: PayloadAction<string>) {
      const slug = action.payload;
      if (!state.readSlugs.includes(slug)) {
        state.readSlugs.push(slug);
      }
    },
    resetBlogFilters(state) {
      state.selectedCategory = 'All';
      state.searchQuery = '';
      state.showBookmarkedOnly = false;
      state.visibleCount = BLOG_PAGE_SIZE;
    },
  },
});

export const {
  setSelectedCategory,
  setSearchQuery,
  toggleBookmarkedOnly,
  loadMorePosts,
  toggleBookmark,
  markArticleRead,
  resetBlogFilters,
} = blogSlice.actions;

export default blogSlice.reducer;

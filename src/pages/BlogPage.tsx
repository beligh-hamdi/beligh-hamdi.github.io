import { useEffect, useMemo, useRef, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { searchPostSlugs } from '../data/search/search';
import { BLOG_CATEGORIES, BLOG_PAGE_SIZE, BLOG_POSTS, type BlogPost } from '../data/posts/posts';
import { useAppDispatch, useAppSelector } from '../core/store/hooks';
import {
  loadMorePosts,
  resetBlogFilters,
  setSearchQuery,
  setSelectedCategory,
  toggleBookmark,
  toggleBookmarkedOnly,
} from '../core/store/slices/blogSlice';
import { showSnackbar } from '../core/store/slices/uiSlice';
import { useI18n } from '../shared/hooks/useI18n';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { CoverArtShape, SoftBurstShape } from '../shared/components/ExpressiveShapes';
import { MaterialSymbol } from '../shared/components/MaterialSymbol';

function getCoverToneClasses(tone: BlogPost['coverTone']) {
  switch (tone) {
    case 'primary':
      return 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]';
    case 'tertiary':
      return 'bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]';
    case 'secondary':
      return 'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]';
  }
}

export function BlogPage() {
  const dispatch = useAppDispatch();
  const {
    selectedCategory,
    searchQuery,
    showBookmarkedOnly,
    visibleCount,
    bookmarkedSlugs,
    readSlugs,
  } = useAppSelector((state) => state.blog);
  const { t, format } = useI18n();
  useDocumentTitle(t.nav.blog);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPosts = useMemo(() => {
    // With a query, MiniSearch decides which articles match and in what (relevance) order.
    const rankedSlugs = normalizedQuery ? searchPostSlugs(normalizedQuery) : null;
    const rank = rankedSlugs ? new Map(rankedSlugs.map((slug, i) => [slug, i])) : null;
    const matches = BLOG_POSTS.filter((post) => {
      if (showBookmarkedOnly && !bookmarkedSlugs.includes(post.slug)) {
        return false;
      }
      const matchesCategory =
        selectedCategory === 'All' || post.category === selectedCategory;
      if (!matchesCategory) return false;
      return rank ? rank.has(post.slug) : true;
    });
    return rank ? matches.sort((a, b) => rank.get(a.slug)! - rank.get(b.slug)!) : matches;
  }, [selectedCategory, normalizedQuery, showBookmarkedOnly, bookmarkedSlugs]);

  const showFeaturedBanner =
    selectedCategory === 'All' &&
    normalizedQuery === '' &&
    !showBookmarkedOnly &&
    filteredPosts.length > 0;
  const featuredPost = showFeaturedBanner
    ? filteredPosts.find((p) => p.featured) ?? filteredPosts[0]
    : null;
  const gridPosts = featuredPost
    ? filteredPosts.filter((p) => p.slug !== featuredPost.slug)
    : filteredPosts;

  // The featured article counts toward the first batch, so a batch is exactly BLOG_PAGE_SIZE articles.
  const gridLimit = visibleCount - (featuredPost ? 1 : 0);
  const visiblePosts = gridPosts.slice(0, gridLimit);
  const hasMore = gridPosts.length > gridLimit;
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Lazy reveal: load the next batch when the "Load more" control nears the viewport.
  // The button below stays as the keyboard / no-IntersectionObserver fallback.
  useEffect(() => {
    const node = loadMoreRef.current;
    if (!hasMore || !node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) dispatch(loadMorePosts());
      },
      { rootMargin: '240px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, visibleCount, dispatch]);

  const handleBookmarkClick = (event: MouseEvent<HTMLButtonElement>, slug: string) => {
    event.preventDefault();
    event.stopPropagation();
    const wasBookmarked = bookmarkedSlugs.includes(slug);
    dispatch(toggleBookmark(slug));
    dispatch(
      showSnackbar(
        wasBookmarked ? t.blog.unsavedSnackbar : t.blog.savedSnackbar,
        wasBookmarked ? 'bookmark_remove' : 'bookmark_added',
      ),
    );
  };

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      {/* 1. Editorial Blog Header + Full-Pill Search + Morphing Chips */}
      <section className="m3-surface-hero relative overflow-hidden p-6 sm:p-10 m3-stagger-enter">
        <SoftBurstShape className="m3-float pointer-events-none absolute -right-20 -top-24 h-64 w-64 text-[var(--md-sys-color-secondary-container)] opacity-60" />

        <div className="relative z-10 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] px-3.5 py-1 m3-label-medium font-bold">
                <MaterialSymbol name="edit_note" filled size={16} />
                <span>{t.blog.badge}</span>
              </span>
              <h1 className="m3-display-medium mt-3 text-[var(--md-sys-color-on-surface)]">
                {t.blog.title}
              </h1>
              <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)] mt-2.5">
                {t.blog.subtitle}
              </p>
            </div>

            <div className="shrink-0 rounded-[20px] bg-[var(--md-sys-color-surface-container-lowest)] border border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_55%,transparent)] px-4 py-3 text-center">
              <div className="m3-headline-small text-[var(--md-sys-color-primary)] font-bold">
                {filteredPosts.length}
              </div>
              <div className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                {filteredPosts.length === 1 ? t.blog.articleSingular : t.blog.articlePlural}
              </div>
            </div>
          </div>

          <div className="relative max-w-xl">
            <MaterialSymbol
              name="search"
              size={22}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--md-sys-color-on-surface-variant)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => dispatch(setSearchQuery(e.target.value))}
              placeholder={t.blog.searchPlaceholder}
              aria-label={t.blog.searchAriaLabel}
              className="m3-input !rounded-full focus:!rounded-[16px] !pl-12 !pr-12 !bg-[var(--md-sys-color-surface-container-high)] focus:!bg-[var(--md-sys-color-surface-container-lowest)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => dispatch(setSearchQuery(''))}
                aria-label={t.blog.clearSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-sys-color-on-surface-variant)] hover:bg-[color-mix(in_srgb,var(--md-sys-color-primary)_10%,transparent)] cursor-pointer"
              >
                <MaterialSymbol name="close" size={20} />
              </button>
            )}
          </div>

          {/* Shape-Morphing Category & Bookmarks Filter Chips (Redux-backed) */}
          <div
            role="group"
            aria-label={t.blog.filterAriaLabel}
            className="flex flex-wrap items-center gap-2"
          >
            {BLOG_CATEGORIES.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => dispatch(setSelectedCategory(category))}
                  className={`m3-chip ${isSelected ? 'is-active' : ''}`}
                >
                  {isSelected && <MaterialSymbol name="check" filled size={17} />}
                  <span>{t.blog.categories[category]}</span>
                </button>
              );
            })}

            <button
              type="button"
              aria-pressed={showBookmarkedOnly}
              onClick={() => dispatch(toggleBookmarkedOnly())}
              className={`m3-chip ${showBookmarkedOnly ? 'is-active' : ''}`}
            >
              <MaterialSymbol name="bookmark" filled={showBookmarkedOnly} size={17} />
              <span>{format(t.blog.bookmarkedOnly, { count: bookmarkedSlugs.length })}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Featured Article Card */}
      {featuredPost && (
        <Link
          to={`/blog/${featuredPost.slug}`}
          className="group m3-card m3-card-interactive m3-stagger-enter overflow-hidden grid grid-cols-1 lg:grid-cols-12"
        >
          <div
            className={`relative lg:col-span-5 min-h-[220px] lg:min-h-[300px] p-8 flex flex-col justify-between overflow-hidden ${getCoverToneClasses(featuredPost.coverTone)}`}
          >
            <CoverArtShape
              shape={featuredPost.coverShape}
              className="pointer-events-none absolute -right-12 -bottom-14 h-64 w-64 opacity-20 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12"
            />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-primary)] px-3.5 py-1 m3-label-medium font-bold shadow-xs">
                  <MaterialSymbol name="star" filled size={15} />
                  {t.blog.featuredEssay}
                </span>
                <span className="rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/80 text-[var(--md-sys-color-on-surface)] px-3 py-1 m3-label-medium">
                  {t.blog.categories[featuredPost.category]}
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => handleBookmarkClick(e, featuredPost.slug)}
                aria-label={
                  bookmarkedSlugs.includes(featuredPost.slug)
                    ? t.blog.removeBookmark
                    : t.blog.saveBookmark
                }
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-primary)] transition-transform hover:scale-110 cursor-pointer"
              >
                <MaterialSymbol
                  name="bookmark"
                  filled={bookmarkedSlugs.includes(featuredPost.slug)}
                  size={20}
                />
              </button>
            </div>

            <div className="relative z-10 mt-8 inline-flex h-16 w-16 items-center justify-center rounded-[22px] bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-on-surface)] shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
              <MaterialSymbol name={featuredPost.icon} filled size={32} />
            </div>
          </div>

          <div className="lg:col-span-7 p-7 sm:p-9 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5 m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                <span>{featuredPost.date}</span>
                <span>•</span>
                <span>{featuredPost.readTime}</span>
                {readSlugs.includes(featuredPost.slug) && (
                  <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] px-2.5 py-0.5 text-[11px] font-bold">
                    {t.blog.readBadge}
                  </span>
                )}
              </div>
              <h2 className="m3-headline-large text-[var(--md-sys-color-on-surface)] group-hover:text-[var(--md-sys-color-primary)] transition-colors">
                {featuredPost.title}
              </h2>
              <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)]">
                {featuredPost.excerpt}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_45%,transparent)]">
              <div className="flex flex-wrap gap-2">
                {featuredPost.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[8px] bg-[var(--md-sys-color-surface-container-low)] px-2.5 py-1 m3-label-medium text-[var(--md-sys-color-on-surface-variant)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
              <span className="inline-flex items-center gap-1.5 m3-label-large text-[var(--md-sys-color-primary)]">
                <span>{t.blog.readFullArticle}</span>
                <MaterialSymbol name="arrow_forward" size={18} className="m3-arrow-glide" />
              </span>
            </div>
          </div>
        </Link>
      )}

      {/* 3. Articles Grid or Empty State */}
      {filteredPosts.length === 0 ? (
        <div className="m3-card p-10 sm:p-14 text-center flex flex-col items-center gap-4">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-[22px] bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]">
            <MaterialSymbol name="search_off" filled size={30} />
          </div>
          <h2 className="m3-headline-small text-[var(--md-sys-color-on-surface)]">
            {t.blog.emptyTitle}
          </h2>
          <p className="m3-body-medium max-w-md text-[var(--md-sys-color-on-surface-variant)]">
            {t.blog.emptySubtitle}
          </p>
          <button
            type="button"
            onClick={() => dispatch(resetBlogFilters())}
            className="m3-btn-tonal mt-2"
          >
            <MaterialSymbol name="restart_alt" size={19} />
            <span>{t.blog.resetFilters}</span>
          </button>
        </div>
      ) : (
        <section aria-label={t.blog.articlePlural} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visiblePosts.map((post, index) => {
            const isBookmarked = bookmarkedSlugs.includes(post.slug);
            const isRead = readSlugs.includes(post.slug);
            return (
              <Link
                key={post.slug}
                to={`/blog/${post.slug}`}
                style={{ animationDelay: `${Math.min((index % BLOG_PAGE_SIZE) * 55, 300)}ms` }}
                className="group m3-card m3-card-interactive m3-stagger-enter overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`relative h-36 px-6 flex items-center justify-between overflow-hidden ${getCoverToneClasses(post.coverTone)}`}
                  >
                    <CoverArtShape
                      shape={post.coverShape}
                      className="pointer-events-none absolute -right-8 -bottom-10 h-44 w-44 opacity-20 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12"
                    />
                    <span className="relative z-10 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/85 text-[var(--md-sys-color-on-surface)] px-3 py-1 m3-label-medium">
                      {t.blog.categories[post.category]}
                    </span>
                    <div className="relative z-10 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => handleBookmarkClick(e, post.slug)}
                        aria-label={isBookmarked ? t.blog.removeBookmark : t.blog.saveBookmark}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-primary)] transition-transform hover:scale-110 cursor-pointer"
                      >
                        <MaterialSymbol name="bookmark" filled={isBookmarked} size={19} />
                      </button>
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--md-sys-color-surface-container-lowest)]/85 text-[var(--md-sys-color-on-surface)] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                        <MaterialSymbol name={post.icon} filled size={22} />
                      </span>
                    </div>
                  </div>

                  <div className="p-6 flex flex-col gap-2.5">
                    <div className="flex items-center gap-2 m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                      <span>{post.date}</span>
                      <span>•</span>
                      <span>{post.readTime}</span>
                      {isRead && (
                        <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] px-2 py-0.5 text-[11px] font-bold">
                          {t.blog.readBadge}
                        </span>
                      )}
                    </div>
                    <h2 className="m3-title-large text-[var(--md-sys-color-on-surface)] group-hover:text-[var(--md-sys-color-primary)] transition-colors">
                      {post.title}
                    </h2>
                    <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                      {post.excerpt}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2 flex flex-col gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {post.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-[8px] bg-[var(--md-sys-color-surface-container-low)] px-2.5 py-0.5 m3-label-medium text-[var(--md-sys-color-on-surface-variant)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_45%,transparent)] text-[var(--md-sys-color-primary)] m3-label-large">
                    <span>{t.blog.readArticle}</span>
                    <MaterialSymbol name="arrow_forward" size={18} className="m3-arrow-glide" />
                  </div>
                </div>
              </Link>
            );
          })}
        </section>
      )}

      {/* 4. Lazy "Load more" */}
      {filteredPosts.length > 0 && (
        <div className="flex flex-col items-center gap-3">
          <p
            role="status"
            aria-live="polite"
            className="m3-label-large text-[var(--md-sys-color-on-surface-variant)]"
          >
            {format(t.blog.showingCount, {
              shown: visiblePosts.length + (featuredPost ? 1 : 0),
              total: filteredPosts.length,
            })}
          </p>
          {hasMore && (
            <div ref={loadMoreRef}>
              <button
                type="button"
                onClick={() => dispatch(loadMorePosts())}
                className="m3-btn-tonal"
              >
                <MaterialSymbol name="expand_more" size={19} />
                <span>{t.blog.loadMore}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

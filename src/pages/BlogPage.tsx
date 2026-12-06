import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BLOG_CATEGORIES, BLOG_POSTS, type BlogCategory, type BlogPost } from '../data/posts';
import { CoverArtShape, SoftBurstShape } from '../components/ExpressiveShapes';
import { MaterialSymbol } from '../components/MaterialSymbol';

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
  const [selectedCategory, setSelectedCategory] = useState<'All' | BlogCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPosts = useMemo(() => {
    return BLOG_POSTS.filter((post) => {
      const matchesCategory =
        selectedCategory === 'All' || post.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;
      return (
        post.title.toLowerCase().includes(normalizedQuery) ||
        post.excerpt.toLowerCase().includes(normalizedQuery) ||
        post.category.toLowerCase().includes(normalizedQuery) ||
        post.tags.some((t) => t.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [selectedCategory, normalizedQuery]);

  const showFeaturedBanner =
    selectedCategory === 'All' && normalizedQuery === '' && filteredPosts.length > 0;
  const featuredPost = showFeaturedBanner
    ? filteredPosts.find((p) => p.featured) ?? filteredPosts[0]
    : null;
  const gridPosts = featuredPost
    ? filteredPosts.filter((p) => p.slug !== featuredPost.slug)
    : filteredPosts;

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      {/* ================================================================
          1. Editorial Blog Header + Full-Pill Search + Morphing Chips
          ================================================================ */}
      <section className="m3-surface-hero relative overflow-hidden p-6 sm:p-10 m3-stagger-enter">
        <SoftBurstShape className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 text-[var(--md-sys-color-secondary-container)] opacity-60" />

        <div className="relative z-10 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] px-3.5 py-1 m3-label-medium font-bold">
                <MaterialSymbol name="edit_note" filled size={16} />
                <span>Beligh&apos;s Journal</span>
              </span>
              <h1 className="m3-display-medium mt-3 text-[var(--md-sys-color-on-surface)]">
                Writing on AI, web frameworks, and modern engineering.
              </h1>
              <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)] mt-2.5">
                Essays and field notes on Model Context Protocol (MCP), autonomous AI agents,
                full-stack web architecture, and developer tooling.
              </p>
            </div>

            <div className="shrink-0 rounded-[20px] bg-[var(--md-sys-color-surface-container-lowest)] border border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_55%,transparent)] px-4 py-3 text-center">
              <div className="m3-headline-small text-[var(--md-sys-color-primary)] font-bold">
                {filteredPosts.length}
              </div>
              <div className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                {filteredPosts.length === 1 ? 'Article' : 'Articles'}
              </div>
            </div>
          </div>

          {/* M3 Full-Pill Search Bar */}
          <div className="relative max-w-xl">
            <MaterialSymbol
              name="search"
              size={22}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--md-sys-color-on-surface-variant)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles, topics, or tags (e.g. MCP, AI, agents, Astro)..."
              aria-label="Search blog articles"
              className="m3-input !rounded-full focus:!rounded-[16px] !pl-12 !pr-12 !bg-[var(--md-sys-color-surface-container-high)] focus:!bg-[var(--md-sys-color-surface-container-lowest)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-sys-color-on-surface-variant)] hover:bg-[color-mix(in_srgb,var(--md-sys-color-primary)_10%,transparent)] cursor-pointer"
              >
                <MaterialSymbol name="close" size={20} />
              </button>
            )}
          </div>

          {/* Shape-Morphing Filter Chips (Pill -> 12px Rounded Square on selection) */}
          <div
            role="group"
            aria-label="Filter articles by category"
            className="flex flex-wrap items-center gap-2"
          >
            {BLOG_CATEGORIES.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedCategory(category)}
                  className={`m3-chip ${isSelected ? 'is-active' : ''}`}
                >
                  {isSelected && <MaterialSymbol name="check" filled size={17} />}
                  <span>{category}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================
          2. Featured Article Card
          ================================================================ */}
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
            <div className="relative z-10 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-primary)] px-3.5 py-1 m3-label-medium font-bold shadow-xs">
                <MaterialSymbol name="star" filled size={15} />
                Featured Essay
              </span>
              <span className="rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/80 text-[var(--md-sys-color-on-surface)] px-3 py-1 m3-label-medium">
                {featuredPost.category}
              </span>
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
                <span>Read full article</span>
                <MaterialSymbol name="arrow_forward" size={18} className="m3-arrow-glide" />
              </span>
            </div>
          </div>
        </Link>
      )}

      {/* ================================================================
          3. Articles Grid or Empty State
          ================================================================ */}
      {filteredPosts.length === 0 ? (
        <div className="m3-card p-10 sm:p-14 text-center flex flex-col items-center gap-4">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-[22px] bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]">
            <MaterialSymbol name="search_off" filled size={30} />
          </div>
          <h2 className="m3-headline-small text-[var(--md-sys-color-on-surface)]">
            No matching articles found
          </h2>
          <p className="m3-body-medium max-w-md text-[var(--md-sys-color-on-surface-variant)]">
            Try clearing your search terms or switching back to all categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="m3-btn-tonal mt-2"
          >
            <MaterialSymbol name="restart_alt" size={19} />
            <span>Reset filters</span>
          </button>
        </div>
      ) : (
        <section aria-label="Blog articles" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {gridPosts.map((post, index) => (
            <Link
              key={post.slug}
              to={`/blog/${post.slug}`}
              style={{ animationDelay: `${Math.min(index * 55, 300)}ms` }}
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
                    {post.category}
                  </span>
                  <span className="relative z-10 inline-flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--md-sys-color-surface-container-lowest)]/85 text-[var(--md-sys-color-on-surface)] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                    <MaterialSymbol name={post.icon} filled size={22} />
                  </span>
                </div>

                <div className="p-6 flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                    <span>{post.date}</span>
                    <span>•</span>
                    <span>{post.readTime}</span>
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
                  <span>Read article</span>
                  <MaterialSymbol name="arrow_forward" size={18} className="m3-arrow-glide" />
                </div>
              </div>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}

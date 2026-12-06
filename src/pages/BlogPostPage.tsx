import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BLOG_POSTS, getPostBySlug, type BlogPost } from '../data/posts/posts';
import { useAppDispatch, useAppSelector } from '../core/store/hooks';
import { markArticleRead, toggleBookmark } from '../core/store/slices/blogSlice';
import { showSnackbar } from '../core/store/slices/uiSlice';
import { useI18n } from '../shared/hooks/useI18n';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { CookieShape, CoverArtShape } from '../shared/components/ExpressiveShapes';
import { MaterialSymbol } from '../shared/components/MaterialSymbol';

function getToneClasses(tone: BlogPost['coverTone']) {
  switch (tone) {
    case 'primary':
      return 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]';
    case 'tertiary':
      return 'bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]';
    case 'secondary':
      return 'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]';
  }
}

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const dispatch = useAppDispatch();
  const bookmarkedSlugs = useAppSelector((state) => state.blog.bookmarkedSlugs);
  const { t, profile } = useI18n();
  const [readProgress, setReadProgress] = useState(0);

  const post = slug ? getPostBySlug(slug) : undefined;
  useDocumentTitle(post?.title ?? t.nav.blog);
  const currentIndex = post ? BLOG_POSTS.findIndex((p) => p.slug === post.slug) : -1;
  const prevPost = currentIndex > 0 ? BLOG_POSTS[currentIndex - 1] : null;
  const nextPost =
    currentIndex >= 0 && currentIndex < BLOG_POSTS.length - 1
      ? BLOG_POSTS[currentIndex + 1]
      : null;

  useEffect(() => {
    if (post) {
      dispatch(markArticleRead(post.slug));
    }
  }, [post, dispatch]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [slug]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      dispatch(showSnackbar(t.blog.linkCopied, 'link'));
    } catch {
      dispatch(showSnackbar(t.blog.linkCopyFallback, 'info'));
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      dispatch(showSnackbar(t.blog.codeCopied, 'content_copy'));
    } catch {
      dispatch(showSnackbar(t.blog.codeCopyFallback, 'info'));
    }
  };

  const handleToggleBookmark = () => {
    if (!post) return;
    const wasBookmarked = bookmarkedSlugs.includes(post.slug);
    dispatch(toggleBookmark(post.slug));
    dispatch(
      showSnackbar(
        wasBookmarked ? t.blog.unsavedSnackbar : t.blog.savedSnackbar,
        wasBookmarked ? 'bookmark_remove' : 'bookmark_added',
      ),
    );
  };

  if (!post) {
    return (
      <div className="m3-card p-10 sm:p-16 text-center flex flex-col items-center gap-4">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-[22px] bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]">
          <MaterialSymbol name="article" filled size={30} />
        </div>
        <h1 className="m3-headline-medium text-[var(--md-sys-color-on-surface)]">
          {t.blog.notFoundTitle}
        </h1>
        <p className="m3-body-medium max-w-md text-[var(--md-sys-color-on-surface-variant)]">
          {t.blog.notFoundSubtitle}
        </p>
        <Link to="/blog" className="m3-btn-filled mt-2">
          <MaterialSymbol name="arrow_back" size={19} />
          <span>{t.blog.backToBlog}</span>
        </Link>
      </div>
    );
  }

  const isBookmarked = bookmarkedSlugs.includes(post.slug);

  return (
    <article className="mx-auto max-w-3xl flex flex-col gap-8">
      <div
        aria-hidden="true"
        className="fixed top-[72px] left-0 right-0 z-20 h-1 bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-[var(--md-sys-color-primary)] transition-[width] duration-100 ease-out"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/blog" className="m3-btn-tonal !min-h-[44px] !px-4">
          <MaterialSymbol name="arrow_back" size={18} />
          <span>{t.blog.allArticlesBack}</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleBookmark}
            aria-label={isBookmarked ? t.blog.removeBookmark : t.blog.saveBookmark}
            className={`m3-icon-btn ${isBookmarked ? 'is-toggled' : ''}`}
          >
            <MaterialSymbol name="bookmark" filled={isBookmarked} size={20} />
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="m3-btn-outlined !min-h-[44px] !px-4"
          >
            <MaterialSymbol name="share" size={18} />
            <span>{t.blog.copyLink}</span>
          </button>
        </div>
      </div>

      <header
        className={`relative overflow-hidden rounded-[32px] p-7 sm:p-10 m3-stagger-enter ${getToneClasses(post.coverTone)}`}
      >
        <CoverArtShape
          shape={post.coverShape}
          className="pointer-events-none absolute -right-14 -bottom-16 h-64 w-64 opacity-20"
        />
        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] px-3.5 py-1 m3-label-medium font-bold">
              <MaterialSymbol name={post.icon} filled size={16} />
              {t.blog.categories[post.category]}
            </span>
            <span className="m3-label-medium opacity-90">{post.date}</span>
            <span className="opacity-60">•</span>
            <span className="m3-label-medium opacity-90">{post.readTime}</span>
          </div>

          <h1 className="m3-display-small">{post.title}</h1>
          <p className="m3-body-large opacity-90 max-w-2xl">{post.excerpt}</p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center gap-2.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/85 text-[var(--md-sys-color-on-surface)] pl-1.5 pr-4 py-1.5">
              <span className="relative flex h-7 w-7 items-center justify-center text-[var(--md-sys-color-primary)]">
                <CookieShape className="absolute inset-0 h-full w-full" />
                <span className="relative text-[11px] font-extrabold text-[var(--md-sys-color-on-primary)]">
                  {profile.monogram}
                </span>
              </span>
              <span className="m3-label-large">{profile.fullName}</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/55 text-[var(--md-sys-color-on-surface)] px-3 py-1 m3-label-medium"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className="m3-card p-7 sm:p-10 flex flex-col gap-6">
        {post.blocks.map((block, index) => {
          switch (block.type) {
            case 'heading':
              return (
                <h2
                  key={index}
                  className="m3-headline-small text-[var(--md-sys-color-on-surface)] pt-2"
                >
                  {block.text}
                </h2>
              );
            case 'paragraph':
              return (
                <p
                  key={index}
                  className="m3-body-large text-[var(--md-sys-color-on-surface-variant)]"
                >
                  {block.text}
                </p>
              );
            case 'callout':
              return (
                <div
                  key={index}
                  className="rounded-[20px] bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] p-5 sm:p-6 flex gap-3.5 items-start"
                >
                  <MaterialSymbol
                    name="tips_and_updates"
                    filled
                    size={22}
                    className="shrink-0 mt-0.5"
                  />
                  <div className="flex flex-col gap-1">
                    <span className="m3-title-medium font-bold">{block.title}</span>
                    <p className="m3-body-medium opacity-95">{block.text}</p>
                  </div>
                </div>
              );
            case 'code':
              return (
                <div
                  key={index}
                  className="overflow-hidden rounded-[20px] border border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_60%,transparent)] bg-[var(--md-sys-color-surface-container-high)]"
                >
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_50%,transparent)]">
                    <span className="m3-label-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
                      {block.language}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(block.code)}
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1 m3-label-medium text-[var(--md-sys-color-primary)] hover:bg-[color-mix(in_srgb,var(--md-sys-color-primary)_10%,transparent)] cursor-pointer"
                    >
                      <MaterialSymbol name="content_copy" size={15} />
                      <span>{t.blog.copy}</span>
                    </button>
                  </div>
                  <pre className="overflow-x-auto p-4 sm:p-5 text-sm leading-relaxed text-[var(--md-sys-color-on-surface)]">
                    <code>{block.code}</code>
                  </pre>
                </div>
              );
            case 'list':
              return (
                <ul key={index} className="flex flex-col gap-3 pl-1">
                  {block.items.map((item, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 m3-body-large text-[var(--md-sys-color-on-surface-variant)]"
                    >
                      <span className="mt-2 inline-flex h-2 w-2 shrink-0 rounded-full bg-[var(--md-sys-color-primary)]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              );
            case 'sources':
              return (
                <div
                  key={index}
                  className="mt-2 rounded-[20px] bg-[var(--md-sys-color-surface-container-low)] border border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_50%,transparent)] p-5 flex flex-col gap-2.5"
                >
                  <span className="m3-label-large text-[var(--md-sys-color-on-surface)] flex items-center gap-2">
                    <MaterialSymbol
                      name="link"
                      size={18}
                      className="text-[var(--md-sys-color-primary)]"
                    />
                    {t.blog.sourcesTitle}
                  </span>
                  <ul className="flex flex-col gap-2">
                    {block.items.map((src, i) => (
                      <li key={i}>
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 m3-body-medium text-[var(--md-sys-color-primary)] hover:underline"
                        >
                          <span>{src.label}</span>
                          <MaterialSymbol name="north_east" size={15} />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              );
          }
        })}
      </div>

      <nav aria-label={t.blog.articlePlural} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        {prevPost ? (
          <Link
            to={`/blog/${prevPost.slug}`}
            className="group m3-card m3-card-interactive p-5 flex flex-col gap-1.5"
          >
            <span className="inline-flex items-center gap-1 m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
              <MaterialSymbol name="arrow_back" size={16} />
              {t.blog.previousArticle}
            </span>
            <span className="m3-title-medium text-[var(--md-sys-color-on-surface)] group-hover:text-[var(--md-sys-color-primary)] transition-colors">
              {prevPost.title}
            </span>
          </Link>
        ) : (
          <div />
        )}

        {nextPost && (
          <Link
            to={`/blog/${nextPost.slug}`}
            className="group m3-card m3-card-interactive p-5 flex flex-col gap-1.5 sm:text-right sm:items-end"
          >
            <span className="inline-flex items-center gap-1 m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
              {t.blog.nextArticle}
              <MaterialSymbol name="arrow_forward" size={16} className="m3-arrow-glide" />
            </span>
            <span className="m3-title-medium text-[var(--md-sys-color-on-surface)] group-hover:text-[var(--md-sys-color-primary)] transition-colors">
              {nextPost.title}
            </span>
          </Link>
        )}
      </nav>
    </article>
  );
}

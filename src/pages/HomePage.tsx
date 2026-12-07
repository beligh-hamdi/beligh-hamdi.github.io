import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { CraftPillar } from '../data/core/profile';
import { BLOG_POSTS } from '../data/posts/posts';
import { useI18n } from '../shared/hooks/useI18n';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import {
  CloverShape,
  CookieShape,
  CoverArtShape,
  SoftBurstShape,
} from '../shared/components/ExpressiveShapes';
import { MaterialSymbol } from '../shared/components/MaterialSymbol';
import { BrandIcon } from '../shared/components/BrandIcon';
import { TONES } from '../shared/components/tones';

/** Rotating looks for cards whose data carries no tone or shape (design only). */
const CYCLE_TONES = ['primary', 'tertiary', 'secondary'] as const;
const CYCLE_SHAPES = ['squircle', 'clover', 'arch', 'pill'] as const;

function getToneClasses(tone: CraftPillar['tone']) {
  switch (tone) {
    case 'primary':
      return 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]';
    case 'tertiary':
      return 'bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]';
    case 'secondary':
      return 'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]';
  }
}

export function HomePage() {
  const { t, format, profile } = useI18n();
  useDocumentTitle();
  const latestPosts = BLOG_POSTS.slice(0, 3);
  const [avatarFailed, setAvatarFailed] = useState(false);

  return (
    <div className="flex flex-col gap-12 sm:gap-16">
      {/* 1. Expressive Hero Surface */}
      <section className="m3-surface-hero relative overflow-hidden p-6 sm:p-10 lg:p-14 m3-stagger-enter">
        <SoftBurstShape className="m3-float pointer-events-none absolute -top-24 -right-24 h-72 w-72 text-[var(--md-sys-color-primary-container)] opacity-60" />
        <CloverShape className="m3-float pointer-events-none absolute -bottom-24 -left-16 h-60 w-60 text-[var(--md-sys-color-tertiary-container)] opacity-45 [animation-delay:-5s]" />
        <CookieShape className="m3-spin-slow pointer-events-none absolute left-[46%] top-6 hidden h-20 w-20 text-[var(--md-sys-color-secondary-container)] opacity-80 lg:block" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="inline-flex w-fit items-center gap-2.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)] border border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_60%,transparent)] px-4 py-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--md-sys-color-primary)] opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--md-sys-color-primary)]" />
              </span>
              <span className="m3-label-medium text-[var(--md-sys-color-on-surface)]">
                {profile.availability}
              </span>
            </div>

            <div className="flex flex-col gap-4">
              <p className="m3-title-medium text-[var(--md-sys-color-primary)]">
                {format(t.home.greeting, { name: profile.fullName, role: profile.role })}
              </p>
              <h1 className="m3-display-large text-[var(--md-sys-color-on-surface)]">
                {profile.headline}
              </h1>
              <p className="m3-body-large max-w-xl text-[var(--md-sys-color-on-surface-variant)]">
                {profile.subheadline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/blog" className="m3-btn-filled group">
                <span>{t.home.readBlog}</span>
                <MaterialSymbol name="arrow_forward" size={19} className="m3-arrow-glide" />
              </Link>
              <Link to="/contact" className="m3-btn-tonal group">
                <MaterialSymbol name="mail" filled size={19} />
                <span>{t.home.getInTouch}</span>
              </Link>
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="m3-btn-outlined group"
              >
                <BrandIcon brand="linkedin" size={18} />
                <span>LinkedIn</span>
                <MaterialSymbol name="north_east" size={18} className="m3-arrow-glide" />
              </a>
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="m3-btn-text group"
              >
                <BrandIcon brand="github" size={18} />
                <span>GitHub</span>
                <MaterialSymbol name="north_east" size={18} className="m3-arrow-glide" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center justify-center gap-6">
            <div className="relative flex items-center justify-center">
              <div className="relative h-56 w-56 sm:h-64 sm:w-64 flex items-center justify-center">
                <CookieShape className="absolute inset-0 h-full w-full text-[var(--md-sys-color-primary-container)]" />
                {profile.avatarUrl && !avatarFailed ? (
                  <div className="relative h-40 w-40 sm:h-44 sm:w-44 overflow-hidden rounded-[36px] border-4 border-[var(--md-sys-color-surface-container-lowest)] shadow-lg transition-transform duration-500 hover:scale-105 hover:rotate-3">
                    <img
                      src={profile.avatarUrl}
                      alt={profile.fullName}
                      onError={() => setAvatarFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="relative flex h-40 w-40 sm:h-44 sm:w-44 flex-col items-center justify-center rounded-[36px] bg-gradient-to-br from-[var(--md-sys-color-primary)] to-[var(--md-sys-color-tertiary)] text-[var(--md-sys-color-on-primary)] shadow-lg transition-transform duration-500 hover:scale-105 hover:rotate-3">
                    <span className="font-extrabold text-5xl sm:text-6xl tracking-tight leading-none">
                      {profile.monogram}
                    </span>
                    <span className="mt-2 m3-label-medium uppercase tracking-widest opacity-90">
                      {profile.firstName}
                    </span>
                  </div>
                )}

                <div className="absolute -top-2 -right-3 flex items-center gap-1.5 rounded-[16px] bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)] px-3.5 py-2 shadow-sm">
                  <MaterialSymbol name="auto_awesome" filled size={16} />
                  <span className="m3-label-medium font-bold">{t.home.badgeRole}</span>
                </div>

                <div className="absolute -bottom-2 -left-4 flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] border border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_60%,transparent)] px-3.5 py-2 shadow-sm">
                  <MaterialSymbol
                    name="location_on"
                    filled
                    size={16}
                    className="text-[var(--md-sys-color-primary)]"
                  />
                  <span className="m3-label-medium">{profile.location}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 w-full max-w-md pt-2">
              {profile.stats.map((stat, index) => (
                <div
                  key={stat.label}
                  style={{ animationDelay: `${index * 80}ms` }}
                  className={`m3-pop-in m3-tool-card flex flex-col items-center text-center px-3 py-3.5 ${TONES[CYCLE_TONES[index % 3]].card} ${index === 1 ? 'rounded-[28px]' : 'rounded-[20px]'}`}
                >
                  <MaterialSymbol
                    name={stat.icon}
                    filled
                    size={22}
                    className="m3-icon-bounce mb-1"
                  />
                  <span className="m3-title-small font-semibold">
                    {stat.value}
                  </span>
                  <span className="m3-label-medium opacity-80 mt-0.5">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Core Craft Pillars */}
      <section aria-labelledby="pillars-heading" className="flex flex-col gap-6 m3-reveal">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="m3-label-medium inline-flex items-center gap-1.5 uppercase tracking-widest text-[var(--md-sys-color-primary)]">
              <MaterialSymbol name="diamond" filled size={16} className="m3-icon-bounce" />
              {t.home.pillarsEyebrow}
            </span>
            <h2 id="pillars-heading" className="m3-headline-large mt-1">
              {t.home.pillarsTitle}
            </h2>
          </div>
          <p className="m3-body-medium max-w-md text-[var(--md-sys-color-on-surface-variant)]">
            {t.home.pillarsSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {profile.pillars.map((pillar, index) => (
            <article
              key={pillar.id}
              style={{ animationDelay: `${index * 55}ms` }}
              className={`group m3-tool-card m3-stagger-enter p-6 flex flex-col gap-4 rounded-[var(--m3-shape-xl)] ${getToneClasses(pillar.tone)}`}
            >
              <div
                className={`m3-medallion m3-medallion-${pillar.medallionShape} !h-14 !w-14 shadow-sm ${TONES[pillar.tone].medallion}`}
              >
                <MaterialSymbol name={pillar.icon} filled size={28} className="m3-icon-bounce" />
              </div>
              <div className="flex flex-col gap-2">
                <h3 className="m3-title-large font-semibold">
                  {pillar.title}
                </h3>
                <p className="m3-body-medium opacity-85">
                  {pillar.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3. Core Skills & Technologies */}
      <section aria-labelledby="skills-heading" className="flex flex-col gap-6 m3-reveal">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="m3-label-medium inline-flex items-center gap-1.5 uppercase tracking-widest text-[var(--md-sys-color-secondary)]">
              <MaterialSymbol name="psychology" filled size={16} className="m3-icon-bounce" />
              {t.home.skillsEyebrow}
            </span>
            <h2 id="skills-heading" className="m3-headline-large mt-1">
              {t.home.skillsTitle}
            </h2>
          </div>
          <a
            href={profile.linkedinUrl}
            target="_blank"
            rel="noreferrer"
            className="m3-btn-text group w-fit"
          >
            <BrandIcon brand="linkedin" size={18} />
            <span>{t.home.fullLinkedIn}</span>
            <MaterialSymbol name="north_east" size={18} className="m3-arrow-glide" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {profile.skills.map((group, index) => (
            <div
              key={group.group}
              style={{ animationDelay: `${index * 55}ms` }}
              className="m3-card m3-stagger-enter p-6 flex flex-col gap-4"
            >
              <div className="flex items-center gap-3">
                <span className={`m3-medallion m3-medallion-${CYCLE_SHAPES[index % 4]} !h-12 !w-12 shrink-0 shadow-sm ${TONES[CYCLE_TONES[index % 3]].medallion}`}>
                  <MaterialSymbol name={group.icon} filled size={24} />
                </span>
                <h3 className="m3-title-large text-[var(--md-sys-color-on-surface)]">
                  {group.group}
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {group.items.map((skill) => (
                  <span
                    key={skill}
                    className={`rounded-full px-3 py-1.5 m3-label-medium transition-transform duration-300 hover:-translate-y-0.5 ${TONES[CYCLE_TONES[index % 3]].card}`}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Featured Work Highlights */}
      <section aria-labelledby="projects-heading" className="flex flex-col gap-6 m3-reveal">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="m3-label-medium inline-flex items-center gap-1.5 uppercase tracking-widest text-[var(--md-sys-color-tertiary)]">
              <MaterialSymbol name="rocket_launch" filled size={16} className="m3-icon-bounce" />
              {t.home.projectsEyebrow}
            </span>
            <h2 id="projects-heading" className="m3-headline-large mt-1">
              {t.home.projectsTitle}
            </h2>
          </div>
          <a
            href={profile.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="m3-btn-text group w-fit"
          >
            <BrandIcon brand="github" size={18} />
            <span>{t.home.exploreGitHub}</span>
            <MaterialSymbol name="arrow_forward" size={18} className="m3-arrow-glide" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {profile.projects.map((project, index) => (
            <article
              key={project.id}
              style={{ animationDelay: `${index * 60}ms` }}
              className="group m3-card m3-card-interactive m3-stagger-enter p-6 flex flex-col justify-between gap-5"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`m3-medallion m3-medallion-${CYCLE_SHAPES[(index + 1) % 4]} !h-12 !w-12 shadow-sm ${TONES[project.accent].medallion} transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6`}
                  >
                    <MaterialSymbol name={project.icon} filled size={24} />
                  </div>
                  <span className="rounded-full bg-[var(--md-sys-color-surface-container)] px-3 py-1 m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                    {project.year}
                  </span>
                </div>

                <div>
                  <h3 className="m3-title-large text-[var(--md-sys-color-on-surface)]">
                    {project.title}
                  </h3>
                  <p className="m3-label-large text-[var(--md-sys-color-primary)] mt-1">
                    {project.tagline}
                  </p>
                  <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)] mt-2.5">
                    {project.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-4 pt-3 border-t border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_45%,transparent)]">
                <div className="flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-[8px] bg-[var(--md-sys-color-surface-container-low)] px-2.5 py-1 m3-label-medium text-[var(--md-sys-color-on-surface-variant)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 m3-label-medium text-[var(--md-sys-color-on-surface)]">
                    <MaterialSymbol
                      name="bolt"
                      filled
                      size={16}
                      className="text-[var(--md-sys-color-tertiary)]"
                    />
                    {project.highlight}
                  </span>
                  {project.url && (
                    <a
                      href={project.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 m3-label-large text-[var(--md-sys-color-primary)] hover:underline"
                    >
                      <span>{t.home.viewProject}</span>
                      <MaterialSymbol name="north_east" size={16} className="m3-arrow-glide" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 5. Latest from the Blog Preview */}
      <section aria-labelledby="latest-blog-heading" className="flex flex-col gap-6 m3-reveal">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="m3-label-medium uppercase tracking-widest text-[var(--md-sys-color-primary)]">
              {t.home.blogEyebrow}
            </span>
            <h2 id="latest-blog-heading" className="m3-headline-large mt-1">
              {t.home.blogTitle}
            </h2>
          </div>
          <Link to="/blog" className="m3-btn-tonal group w-fit !min-h-[44px]">
            <span>{format(t.home.allArticles, { count: BLOG_POSTS.length })}</span>
            <MaterialSymbol name="arrow_forward" size={18} className="m3-arrow-glide" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {latestPosts.map((post, index) => (
            <Link
              key={post.slug}
              to={`/blog/${post.slug}`}
              style={{ animationDelay: `${index * 60}ms` }}
              className="group m3-card m3-card-interactive m3-stagger-enter overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div
                  className={`relative h-36 overflow-hidden flex items-center justify-between px-6 ${getToneClasses(post.coverTone)}`}
                >
                  <CoverArtShape
                    shape={post.coverShape}
                    className="pointer-events-none absolute -right-8 -bottom-10 h-44 w-44 opacity-20 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12"
                  />
                  <span className="relative z-10 inline-flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/85 text-[var(--md-sys-color-on-surface)] px-3 py-1 m3-label-medium">
                    {t.blog.categories[post.category]}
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
                  <h3 className="m3-title-large text-[var(--md-sys-color-on-surface)] group-hover:text-[var(--md-sys-color-primary)] transition-colors">
                    {post.title}
                  </h3>
                  <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)] line-clamp-3">
                    {post.excerpt}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-1 flex items-center justify-between text-[var(--md-sys-color-primary)] m3-label-large">
                <span>{t.home.readArticle}</span>
                <MaterialSymbol name="arrow_forward" size={18} className="m3-arrow-glide" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 6. Expressive Contact Callout Banner */}
      <section className="m3-reveal relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[var(--md-sys-color-primary-container)] via-[var(--md-sys-color-secondary-container)] to-[var(--md-sys-color-tertiary-container)] p-8 sm:p-12">
        <CloverShape className="m3-float pointer-events-none absolute -right-12 -top-12 h-56 w-56 text-[var(--md-sys-color-on-primary-container)] opacity-10" />
        <CookieShape className="m3-spin-slow pointer-events-none absolute -bottom-10 right-[22%] hidden h-28 w-28 text-[var(--md-sys-color-on-primary-container)] opacity-10 sm:block" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <span className="m3-label-medium inline-flex items-center gap-1.5 uppercase tracking-widest text-[var(--md-sys-color-on-primary-container)] opacity-85">
              <MaterialSymbol name="waving_hand" filled size={16} className="m3-icon-bounce" />
              {t.home.ctaEyebrow}
            </span>
            <h2 className="m3-display-small text-[var(--md-sys-color-on-primary-container)] mt-2">
              {t.home.ctaTitle}
            </h2>
            <p className="m3-body-large text-[var(--md-sys-color-on-primary-container)] opacity-90 mt-2.5">
              {t.home.ctaSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/contact" className="m3-btn-filled group !min-h-[56px] !px-8">
              <MaterialSymbol name="mail" filled size={20} />
              <span>{t.home.ctaButton}</span>
              <MaterialSymbol name="arrow_forward" size={19} className="m3-arrow-glide" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

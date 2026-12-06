import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TOOLS, TOOL_HIGHLIGHTS, TOOL_TAGS, toolsWithTag, type ToolEntry, type ToolTagId } from '../data/tools';
import { useI18n } from '../hooks/useI18n';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { MaterialSymbol } from '../components/MaterialSymbol';
import { ArchShape, CloverShape, CookieShape, SoftBurstShape } from '../components/ExpressiveShapes';

const SHAPES = { cookie: CookieShape, clover: CloverShape, burst: SoftBurstShape, arch: ArchShape };

/** Card colors per tone: container surface, solid medallion, and the ink drawn on the container. */
const TONES: Record<ToolEntry['tone'], { card: string; medallion: string; ink: string }> = {
  primary: {
    card: 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]',
    medallion: 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]',
    ink: 'text-[var(--md-sys-color-primary)]',
  },
  secondary: {
    card: 'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]',
    medallion: 'bg-[var(--md-sys-color-secondary)] text-[var(--md-sys-color-on-secondary)]',
    ink: 'text-[var(--md-sys-color-secondary)]',
  },
  tertiary: {
    card: 'bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]',
    medallion: 'bg-[var(--md-sys-color-tertiary)] text-[var(--md-sys-color-on-tertiary)]',
    ink: 'text-[var(--md-sys-color-tertiary)]',
  },
};

/** Hub for the site's small browser tools (see src/data/tools.json). */
export function ToolsPage() {
  const { t, format } = useI18n();
  useDocumentTitle(t.nav.tools);
  const [activeTag, setActiveTag] = useState<ToolTagId | null>(null);
  const visibleTools = toolsWithTag(activeTag);
  const tagIcon = (id: ToolTagId) => TOOL_TAGS.find((tag) => tag.id === id)?.icon ?? 'label';

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <section className="m3-surface-hero relative overflow-hidden p-6 sm:p-10 lg:p-14 m3-stagger-enter">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[color-mix(in_srgb,var(--md-sys-color-tertiary-container)_55%,transparent)] via-transparent to-[color-mix(in_srgb,var(--md-sys-color-primary-container)_60%,transparent)]" />
        <SoftBurstShape className="m3-float pointer-events-none absolute -right-20 -top-24 h-72 w-72 text-[var(--md-sys-color-primary-container)] opacity-70" />
        <CloverShape className="m3-float pointer-events-none absolute -bottom-24 -left-14 h-60 w-60 text-[var(--md-sys-color-tertiary-container)] opacity-60 [animation-delay:-4s]" />
        <CookieShape className="m3-spin-slow pointer-events-none absolute right-[18%] bottom-6 hidden h-24 w-24 text-[var(--md-sys-color-secondary-container)] opacity-80 sm:block" />

        <div className="relative z-10 flex flex-col gap-5 max-w-3xl">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--md-sys-color-tertiary)] px-3.5 py-1 m3-label-medium font-bold text-[var(--md-sys-color-on-tertiary)]">
            <MaterialSymbol name="build" filled size={16} className="m3-icon-bounce" />
            <span>{t.tools.badge}</span>
            <span aria-hidden="true">·</span>
            <span>{format(TOOLS.length === 1 ? t.tools.countOne : t.tools.countMany, { count: TOOLS.length })}</span>
          </span>
          <h1 className="m3-display-large text-[var(--md-sys-color-on-surface)]">{t.tools.title}</h1>
          <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)]">{t.tools.subtitle}</p>
          <ul className="flex flex-wrap gap-2">
            {TOOL_HIGHLIGHTS.map((highlight, index) => (
              <li
                key={highlight.id}
                style={{ animationDelay: `${200 + index * 90}ms` }}
                className="m3-pop-in inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_70%,transparent)] bg-[color-mix(in_srgb,var(--md-sys-color-surface-container-lowest)_80%,transparent)] px-3.5 py-2 m3-label-large text-[var(--md-sys-color-on-surface)] backdrop-blur"
              >
                <MaterialSymbol name={highlight.icon} filled size={18} className="text-[var(--md-sys-color-primary)]" />
                <span>{t.tools.highlights[highlight.id]}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div role="group" aria-label={t.tools.filterLabel} className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={activeTag === null}
          onClick={() => setActiveTag(null)}
          className={`m3-chip ${activeTag === null ? 'is-active' : ''}`}
        >
          {activeTag === null && <MaterialSymbol name="check" filled size={17} />}
          <span>{t.tools.allTags}</span>
        </button>
        {TOOL_TAGS.map((tag) => (
          <button
            key={tag.id}
            type="button"
            aria-pressed={activeTag === tag.id}
            onClick={() => setActiveTag(tag.id)}
            className={`m3-chip ${activeTag === tag.id ? 'is-active' : ''}`}
          >
            <MaterialSymbol name={activeTag === tag.id ? 'check' : tag.icon} filled size={17} />
            <span>{t.tools.tags[tag.id]}</span>
          </button>
        ))}
      </div>

      <ul className="grid gap-5 md:grid-cols-2">
        {visibleTools.map((tool, index) => {
          const copy = t.tools.items[tool.id];
          const tone = TONES[tool.tone];
          const Shape = SHAPES[tool.shape];
          return (
            <li key={tool.id} style={{ animationDelay: `${index * 80 + 120}ms` }} className="m3-stagger-enter">
              <Link
                to={tool.to}
                aria-label={format(t.tools.open, { name: copy.title })}
                className={`group m3-tool-card relative flex h-full min-h-[260px] flex-col gap-4 overflow-hidden p-7 sm:p-8 ${tone.card}`}
              >
                <div className="m3-float pointer-events-none absolute -right-12 -top-12 h-52 w-52 opacity-30">
                  <Shape className="m3-tool-shape h-full w-full" />
                </div>
                <div className={`m3-medallion m3-medallion-${tool.medallionShape} !h-16 !w-16 shadow-md ${tone.medallion}`}>
                  <MaterialSymbol name={tool.icon} filled size={30} />
                </div>
                <div className="relative flex flex-1 flex-col gap-2">
                  <h2 className="m3-headline-medium">{copy.title}</h2>
                  <p className="m3-body-large opacity-85">{copy.description}</p>
                </div>
                <ul className="relative flex flex-wrap gap-2" aria-label={t.tools.filterLabel}>
                  {tool.tags.map((tag) => (
                    <li
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,currentColor_14%,transparent)] px-2.5 py-1 m3-label-medium font-bold"
                    >
                      <MaterialSymbol name={tagIcon(tag)} filled size={15} />
                      <span>{t.tools.tags[tag]}</span>
                    </li>
                  ))}
                </ul>
                <span className="relative inline-flex items-center gap-2 m3-label-large font-bold">
                  <span>{t.tools.openLabel}</span>
                  <MaterialSymbol name="arrow_forward" size={20} className="m3-arrow-glide" />
                </span>
              </Link>
            </li>
          );
        })}

        {activeTag === null && (
        <li
          style={{ animationDelay: `${TOOLS.length * 80 + 120}ms` }}
          className="m3-stagger-enter relative flex min-h-[260px] flex-col items-start justify-end gap-3 overflow-hidden rounded-[var(--m3-shape-2xl)] border-2 border-dashed border-[color-mix(in_srgb,var(--md-sys-color-outline)_55%,transparent)] bg-[var(--md-sys-color-surface-container-low)] p-7 sm:p-8"
        >
          <CookieShape className="m3-spin-slow pointer-events-none absolute -right-8 -top-8 h-40 w-40 text-[var(--md-sys-color-secondary-container)] opacity-70" />
          <div className="m3-medallion m3-medallion-pill bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]">
            <MaterialSymbol name="add" size={28} />
          </div>
          <h2 className="m3-title-large relative text-[var(--md-sys-color-on-surface)]">{t.tools.moreTitle}</h2>
          <p className="m3-body-medium relative text-[var(--md-sys-color-on-surface-variant)]">{t.tools.more}</p>
        </li>
        )}
      </ul>
    </div>
  );
}

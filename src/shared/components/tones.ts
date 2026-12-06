import type { ToolEntry } from '../../data/tools/tools';

/** Card colors per tone: container surface, solid medallion, and the ink drawn on the container. */
export const TONES: Record<ToolEntry['tone'], { card: string; medallion: string; ink: string }> = {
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

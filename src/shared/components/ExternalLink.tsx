import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { useI18n } from '../hooks/useI18n';

interface ExternalLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'target' | 'rel'> {
  href: string;
  children: ReactNode;
}

/**
 * Accessible external link (WCAG 3.2.5 / G201):
 * opens in a new tab with `rel="noopener noreferrer"` and appends a
 * visually hidden, localized "(opens in a new tab)" hint for screen readers.
 */
export function ExternalLink({ href, children, ...rest }: ExternalLinkProps) {
  const { t } = useI18n();
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
      <span className="sr-only"> {t.a11y.opensInNewTab}</span>
    </a>
  );
}

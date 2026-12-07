/*
 * Brand logos from Font Awesome Free (https://fontawesome.com), icons licensed CC BY 4.0
 * (https://fontawesome.com/license/free). Material Symbols has no third-party logos.
 * Each icon is imported on its own, so only these four end up in the bundle.
 */
import { faGithub } from '@fortawesome/free-brands-svg-icons/faGithub';
import { faLinkedin } from '@fortawesome/free-brands-svg-icons/faLinkedin';
import { faMedium } from '@fortawesome/free-brands-svg-icons/faMedium';
import { faXTwitter } from '@fortawesome/free-brands-svg-icons/faXTwitter';

const BRANDS = { github: faGithub, linkedin: faLinkedin, medium: faMedium, x: faXTwitter } as const;

export type BrandId = keyof typeof BRANDS;

export const isBrandId = (value: string | undefined): value is BrandId => value !== undefined && value in BRANDS;

/** A brand logo as an inline SVG in the current text color; decorative (the link or button carries the name). */
export function BrandIcon({ brand, size = 20, className = '' }: { brand: BrandId; size?: number; className?: string }) {
  const [width, height, , , path] = BRANDS[brand].icon;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${width} ${height}`}
      width={size}
      height={size}
      fill="currentColor"
      className={`shrink-0 ${className}`}
    >
      {(Array.isArray(path) ? path : [path]).map((d, i) => (
        // The path list never changes, so its position is a stable key.
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

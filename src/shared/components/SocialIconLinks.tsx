import { useI18n } from '../hooks/useI18n';
import { BrandIcon, isBrandId } from './BrandIcon';
import { ExternalLink } from './ExternalLink';

/** Icon-only links (brand logos) to the social accounts marked `showInLinks` in profile.json: LinkedIn and GitHub. */
export function SocialIconLinks({ className = '' }: { className?: string }) {
  const { t, profile } = useI18n();
  const links = profile.socials.filter((social) => social.showInLinks && isBrandId(social.brand));
  return (
    <ul aria-label={t.nav.socialLabel} className={`flex items-center gap-1 ${className}`}>
      {links.map((social) => (
        <li key={social.id}>
          <ExternalLink href={social.url} title={social.label} className="m3-icon-btn">
            {isBrandId(social.brand) && <BrandIcon brand={social.brand} size={20} />}
            <span className="sr-only">{social.label}</span>
          </ExternalLink>
        </li>
      ))}
    </ul>
  );
}

import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch } from '../core/store/hooks';
import { showSnackbar } from '../core/store/slices/uiSlice';
import { useI18n } from '../shared/hooks/useI18n';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { CloverShape, CookieShape, SoftBurstShape } from '../shared/components/ExpressiveShapes';
import { TONES } from '../shared/components/tones';
import { MaterialSymbol } from '../shared/components/MaterialSymbol';

/** Rotating look of the social cards (design only; the content comes from the profile data). */
const SOCIAL_TONES = ['primary', 'tertiary', 'secondary'] as const;
const SOCIAL_SHAPES = ['squircle', 'clover', 'arch', 'pill'] as const;

export function ContactPage() {
  const dispatch = useAppDispatch();
  const { t, format, profile } = useI18n();
  useDocumentTitle(t.nav.contact);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      dispatch(showSnackbar(format(t.contact.emailCopied, { email: profile.email }), 'content_copy'));
    } catch {
      dispatch(showSnackbar(profile.email, 'mail'));
    }
  };

  const gmailWebUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(profile.email)}`;

  // On mobile, try the installed Gmail app first; fall back to Gmail on the web.
  const handleGmail = (event: MouseEvent<HTMLAnchorElement>) => {
    const ua = navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    if (isAndroid) {
      event.preventDefault();
      window.location.href = `intent://${profile.email}#Intent;scheme=mailto;package=com.google.android.gm;S.browser_fallback_url=${encodeURIComponent(gmailWebUrl)};end`;
    } else if (isIos) {
      event.preventDefault();
      const timer = window.setTimeout(() => {
        if (!document.hidden) window.location.href = gmailWebUrl;
      }, 1200);
      document.addEventListener('visibilitychange', () => window.clearTimeout(timer), { once: true });
      window.location.href = `googlegmail:///co?to=${encodeURIComponent(profile.email)}`;
    }
  };

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <section className="m3-surface-hero relative overflow-hidden p-6 sm:p-10 lg:p-14 m3-stagger-enter">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[color-mix(in_srgb,var(--md-sys-color-tertiary-container)_55%,transparent)] via-transparent to-[color-mix(in_srgb,var(--md-sys-color-primary-container)_60%,transparent)]" />
        <SoftBurstShape className="m3-float pointer-events-none absolute -right-16 -top-20 h-64 w-64 text-[var(--md-sys-color-primary-container)] opacity-70" />
        <CloverShape className="m3-float pointer-events-none absolute -bottom-24 -left-12 h-56 w-56 text-[var(--md-sys-color-tertiary-container)] opacity-60 [animation-delay:-4s]" />
        <CookieShape className="m3-spin-slow pointer-events-none absolute right-[16%] bottom-6 hidden h-20 w-20 text-[var(--md-sys-color-secondary-container)] opacity-80 sm:block" />
        <div className="relative z-10 flex max-w-3xl flex-col gap-4">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--md-sys-color-tertiary)] px-3.5 py-1 m3-label-medium font-bold text-[var(--md-sys-color-on-tertiary)]">
            <MaterialSymbol name="waving_hand" filled size={16} className="m3-icon-bounce" />
            <span>{format(t.contact.badge, { firstName: profile.firstName })}</span>
          </span>
          <h1 className="m3-display-large text-[var(--md-sys-color-on-surface)]">{t.contact.title}</h1>
          <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)]">{t.contact.subtitle}</p>
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <div className="m3-stagger-enter flex flex-col gap-5 rounded-[var(--m3-shape-xl)] bg-[var(--md-sys-color-primary-container)] p-6 text-[var(--md-sys-color-on-primary-container)] sm:p-8">
            <div className="flex items-center gap-4">
              <span className="m3-medallion m3-medallion-clover !h-16 !w-16 shrink-0 bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] shadow-md">
                <MaterialSymbol name="mail" filled size={30} className="m3-icon-bounce" />
              </span>
              <div className="min-w-0">
                <span className="m3-label-large flex items-center gap-1.5 opacity-80">
                  <MaterialSymbol name="alternate_email" size={16} />
                  {t.contact.directEmail}
                </span>
                <p className="m3-title-large truncate font-semibold">{profile.email}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={handleCopyEmail} className="m3-btn-filled flex-1 !min-h-[48px]">
                <MaterialSymbol name="content_copy" size={18} />
                <span>{t.contact.copyEmail}</span>
              </button>
              <a href={`mailto:${profile.email}`} className="m3-btn-tonal flex-1 !min-h-[48px]">
                <MaterialSymbol name="open_in_new" size={18} />
                <span>{t.contact.emailApp}</span>
              </a>
              <a
                href={gmailWebUrl}
                onClick={handleGmail}
                target="_blank"
                rel="noreferrer"
                className="m3-btn-outlined flex-1 !min-h-[48px]"
              >
                <MaterialSymbol name="mail" size={18} />
                <span>{t.contact.gmail}</span>
              </a>
            </div>
          </div>

          <div
            style={{ animationDelay: '90ms' }}
            className="m3-pop-in flex items-center gap-4 rounded-[var(--m3-shape-xl)] bg-[var(--md-sys-color-tertiary-container)] p-5 text-[var(--md-sys-color-on-tertiary-container)] sm:p-6"
          >
            <span className="m3-medallion m3-medallion-arch !h-14 !w-14 shrink-0 bg-[var(--md-sys-color-tertiary)] text-[var(--md-sys-color-on-tertiary)] shadow-md">
              <MaterialSymbol name="public" filled size={26} className="m3-icon-bounce" />
            </span>
            <div className="min-w-0">
              <p className="m3-title-medium font-semibold">{profile.location}</p>
              <p className="m3-body-medium flex items-center gap-1.5 opacity-85">
                <MaterialSymbol name="home_work" size={16} />
                {t.contact.remoteAvailability}
              </p>
            </div>
          </div>
        </div>

        <section aria-labelledby="contact-elsewhere" className="m3-card flex flex-col gap-4 p-5 sm:p-6">
          <h2 id="contact-elsewhere" className="m3-title-large flex items-center gap-2 text-[var(--md-sys-color-on-surface)]">
            <MaterialSymbol name="explore" filled size={24} className="text-[var(--md-sys-color-primary)]" />
            {t.contact.elsewhere}
          </h2>
          <ul className="flex flex-col gap-3">
            {profile.socials.map((social, index) => {
              const isInternal = social.url.startsWith('/');
              const tone = SOCIAL_TONES[index % SOCIAL_TONES.length];
              const palette = TONES[tone];
              const shape = SOCIAL_SHAPES[index % SOCIAL_SHAPES.length];
              const cardClass = `m3-tool-card group flex items-center gap-3.5 rounded-[var(--m3-shape-lg)] p-3.5 ${palette.card}`;
              const content = (
                <>
                  <span className={`m3-medallion m3-medallion-${shape} !h-12 !w-12 shrink-0 shadow-sm ${palette.medallion}`}>
                    <MaterialSymbol name={social.icon} filled size={22} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="m3-title-small font-semibold">{social.label}</span>
                      <span className="m3-label-medium truncate opacity-75">{social.handle}</span>
                    </span>
                    <span className="m3-body-medium block text-xs opacity-85">{social.description}</span>
                  </span>
                  <MaterialSymbol
                    name={isInternal ? 'arrow_forward' : 'north_east'}
                    size={20}
                    className="m3-arrow-glide shrink-0"
                  />
                </>
              );
              return (
                <li key={social.id} style={{ animationDelay: `${index * 60}ms` }} className="m3-pop-in">
                  {isInternal ? (
                    <Link to={social.url} className={cardClass}>
                      {content}
                    </Link>
                  ) : (
                    <a href={social.url} target="_blank" rel="noreferrer" className={cardClass}>
                      {content}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

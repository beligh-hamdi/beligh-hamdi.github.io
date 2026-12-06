import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch } from '../store/hooks';
import { showSnackbar } from '../store/slices/uiSlice';
import { useI18n } from '../hooks/useI18n';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { CloverShape } from '../components/ExpressiveShapes';
import { MaterialSymbol } from '../components/MaterialSymbol';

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
      <section className="m3-surface-hero relative overflow-hidden p-6 sm:p-10 m3-stagger-enter">
        <CloverShape className="pointer-events-none absolute -right-20 -bottom-24 h-64 w-64 text-[var(--md-sys-color-tertiary-container)] opacity-55" />
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)] px-3.5 py-1 m3-label-medium font-bold">
            <MaterialSymbol name="waving_hand" filled size={16} />
            <span>{format(t.contact.badge, { firstName: profile.firstName })}</span>
          </span>
          <h1 className="m3-display-medium mt-3 text-[var(--md-sys-color-on-surface)]">
            {t.contact.title}
          </h1>
          <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)] mt-2.5">
            {t.contact.subtitle}
          </p>
        </div>
      </section>

      <div className="flex flex-col gap-6">
        <aside className="flex flex-col gap-4">
          <div className="m3-card p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <div className="m3-medallion m3-medallion-squircle bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
                <MaterialSymbol name="mail" filled size={25} />
              </div>
              <div className="min-w-0">
                <span className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                  {t.contact.directEmail}
                </span>
                <p className="m3-title-medium text-[var(--md-sys-color-on-surface)] truncate">
                  {profile.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="m3-btn-tonal flex-1 !min-h-[44px]"
              >
                <MaterialSymbol name="content_copy" size={18} />
                <span>{t.contact.copyEmail}</span>
              </button>
              <a
                href={`mailto:${profile.email}`}
                className="m3-btn-outlined flex-1 !min-h-[44px]"
              >
                <MaterialSymbol name="open_in_new" size={18} />
                <span>{t.contact.emailApp}</span>
              </a>
              <a
                href={gmailWebUrl}
                onClick={handleGmail}
                target="_blank"
                rel="noreferrer"
                className="m3-btn-outlined flex-1 !min-h-[44px]"
              >
                <MaterialSymbol name="mail" size={18} />
                <span>{t.contact.gmail}</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div className="m3-card-tonal p-5 flex items-center gap-3.5">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-tertiary)]">
                <MaterialSymbol name="public" filled size={22} />
              </span>
              <div>
                <p className="m3-title-small text-[var(--md-sys-color-on-surface)]">
                  {profile.location}
                </p>
                <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)] text-xs">
                  {t.contact.remoteAvailability}
                </p>
              </div>
            </div>
          </div>

          <div className="m3-card p-6 flex flex-col gap-3">
            <h2 className="m3-title-medium text-[var(--md-sys-color-on-surface)]">
              {t.contact.elsewhere}
            </h2>
            <div className="flex flex-col gap-2">
              {profile.socials.map((social) => {
                const isInternal = social.url.startsWith('/');
                const content = (
                  <>
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-primary)] transition-transform duration-300 group-hover:scale-110">
                      <MaterialSymbol name={social.icon} filled size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="m3-title-small text-[var(--md-sys-color-on-surface)]">
                          {social.label}
                        </span>
                        <span className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)] truncate">
                          {social.handle}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--md-sys-color-on-surface-variant)] truncate">
                        {social.description}
                      </p>
                    </div>
                    <MaterialSymbol
                      name={isInternal ? 'arrow_forward' : 'north_east'}
                      size={18}
                      className="text-[var(--md-sys-color-on-surface-variant)] m3-arrow-glide"
                    />
                  </>
                );

                return isInternal ? (
                  <Link
                    key={social.id}
                    to={social.url}
                    className="group flex items-center gap-3.5 rounded-[16px] p-2.5 transition-colors hover:bg-[var(--md-sys-color-surface-container-low)]"
                  >
                    {content}
                  </Link>
                ) : (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center gap-3.5 rounded-[16px] p-2.5 transition-colors hover:bg-[var(--md-sys-color-surface-container-low)]"
                  >
                    {content}
                  </a>
                );
              })}
            </div>
          </div>
        </aside>

      </div>
    </div>
  );
}

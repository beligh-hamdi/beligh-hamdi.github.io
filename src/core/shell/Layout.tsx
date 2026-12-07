import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { NAV_ITEMS } from '../../data/core/navigation';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { toggleRailExpanded } from '../store/slices/preferencesSlice';
import { useI18n } from '../../shared/hooks/useI18n';
import { CookieShape } from '../../shared/components/ExpressiveShapes';
import { ExternalLink } from '../../shared/components/ExternalLink';
import { MaterialSymbol } from '../../shared/components/MaterialSymbol';
import { ThemeControls } from './ThemeControls';
import { PwaManager } from './PwaManager';
import { InstallAppButton } from './InstallAppButton';
import { RefreshAppButton } from './RefreshAppButton';
import { FullscreenToggle } from '../../shared/components/FullscreenToggle';
import { RouteLoadingIndicator } from './RouteLoadingIndicator';

/** How long the loading indicator plays before the next page slides in. */
const ROUTE_LOADER_MS = 420;
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const dispatch = useAppDispatch();
  const railExpanded = useAppSelector((state) => state.preferences.railExpanded);
  const { t, format, profile } = useI18n();
  const [bouncingPath, setBouncingPath] = useState<string | null>(null);
  const [routeAnnouncement, setRouteAnnouncement] = useState('');
  const mainRef = useRef<HTMLElement>(null);
  const isFirstRender = useRef(true);
  const [routeLoading, setRouteLoading] = useState(false);

  // SPA route change: reset scroll, move focus to <main>, and announce the new
  // page title (WCAG 2.4.3 Focus Order, 4.1.3 Status Messages).
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
    const timer = window.setTimeout(() => {
      setRouteAnnouncement(format(t.a11y.pageLoaded, { title: document.title }));
    }, 150);
    // Play the loading indicator, then let the new page slide in (skipped when motion is reduced).
    let loaderTimer: number | undefined;
    if (!prefersReducedMotion()) {
      setRouteLoading(true);
      loaderTimer = window.setTimeout(() => setRouteLoading(false), ROUTE_LOADER_MS);
    } else {
      setRouteLoading(false);
    }
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(loaderTimer);
    };
  }, [location.pathname]);

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, path: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    setBouncingPath(path);
    window.setTimeout(() => {
      setBouncingPath((current) => (current === path ? null : current));
    }, 480);
  };

  const breadcrumbLabel =
    location.pathname === '/'
      ? t.nav.home
      : location.pathname.startsWith('/about')
        ? t.nav.about
        : location.pathname.startsWith('/blog')
        ? t.nav.blog
        : location.pathname.startsWith('/tools')
          ? t.nav.tools
          : location.pathname.startsWith('/contact')
            ? t.nav.contact
            : t.nav.profile;

  return (
    <div className="min-h-screen flex bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 m3-btn-filled"
      >
        {t.nav.skipToContent}
      </a>

      {/* Route change announcer for screen readers */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {routeAnnouncement}
      </div>

      {/* Desktop Adaptive Navigation Rail */}
      <aside
        aria-label={t.nav.sidebarLabel}
        className={`hidden lg:flex flex-col justify-between sticky top-0 h-screen shrink-0 border-r border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_50%,transparent)] bg-[var(--md-sys-color-surface-container-low)] py-5 transition-[width] duration-300 ease-out ${
          railExpanded ? 'w-[244px] px-4' : 'w-[92px] px-3 items-center'
        }`}
      >
        <div className={`flex flex-col gap-6 ${railExpanded ? 'w-full' : 'items-center'}`}>
          <div
            className={`flex items-center ${
              railExpanded ? 'justify-between w-full px-1' : 'flex-col gap-4'
            }`}
          >
            <Link
              to="/"
              className="group flex items-center gap-3 rounded-2xl"
            >
              <span className="relative flex h-12 w-12 items-center justify-center text-[var(--md-sys-color-primary)] transition-transform duration-300 group-hover:scale-105 group-hover:rotate-6">
                <CookieShape className="absolute inset-0 h-full w-full" />
                <span
                  aria-hidden="true"
                  className="relative font-extrabold text-base tracking-tight text-[var(--md-sys-color-on-primary)]"
                >
                  {profile.monogram}
                </span>
              </span>
              {railExpanded && (
                <span className="flex flex-col leading-tight">
                  <span className="m3-title-medium text-[var(--md-sys-color-on-surface)]">
                    {profile.firstName}
                  </span>
                  <span className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                    {profile.lastName}
                  </span>
                </span>
              )}
              {/* WCAG 2.5.3: the accessible name starts with the visible text. */}
              <span className="sr-only">
                {railExpanded ? ` — ${t.nav.home}` : `${profile.fullName} — ${t.nav.home}`}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => dispatch(toggleRailExpanded())}
              aria-label={railExpanded ? t.nav.collapseRail : t.nav.expandRail}
              aria-expanded={railExpanded}
              className={`m3-icon-btn ${railExpanded ? 'is-toggled' : ''}`}
              title={railExpanded ? t.nav.collapseRail : t.nav.expandRail}
            >
              <MaterialSymbol
                name={railExpanded ? 'menu_open' : 'menu'}
                size={22}
                className={railExpanded ? 'rotate-180' : ''}
              />
            </button>
          </div>

          <nav
            aria-label={t.nav.primaryNavLabel}
            className={`flex flex-col gap-2 ${railExpanded ? 'w-full' : 'items-center w-full'}`}
          >
            {NAV_ITEMS.map((item) => {
              const label = t.nav[item.id];
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={(e) => handleNavClick(e, item.to)}
                  className={({ isActive }) =>
                    `group flex items-center transition-all ${
                      railExpanded
                        ? `w-full min-h-[52px] gap-3.5 px-4 rounded-full ${
                            isActive
                              ? 'is-active bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] font-bold'
                              : 'text-[var(--md-sys-color-on-surface-variant)] hover:bg-[color-mix(in_srgb,var(--md-sys-color-primary)_8%,transparent)] hover:text-[var(--md-sys-color-on-surface)] font-medium'
                          }`
                        : `flex-col justify-center gap-1 min-h-[56px] py-1.5 w-full rounded-2xl ${
                            isActive
                              ? 'is-active text-[var(--md-sys-color-on-surface)] font-bold'
                              : 'text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)] font-medium'
                          }`
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`inline-flex items-center justify-center transition-all duration-300 ${
                          railExpanded
                            ? ''
                            : `h-9 w-14 rounded-full ${
                                isActive
                                  ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]'
                                  : 'group-hover:bg-[color-mix(in_srgb,var(--md-sys-color-primary)_10%,transparent)]'
                              }`
                        }`}
                      >
                        <MaterialSymbol
                          name={item.icon}
                          filled={isActive}
                          size={22}
                          className={bouncingPath === item.to ? 'm3-icon-bounce' : ''}
                        />
                      </span>
                      <span className={railExpanded ? 'm3-label-large' : 'm3-label-medium'}>
                        {label}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 backdrop-blur-md bg-[color-mix(in_srgb,var(--md-sys-color-surface)_92%,transparent)] border-b border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_42%,transparent)]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-y-2 px-4 sm:px-6 lg:px-10 min-h-[72px] py-2">
            <div className="flex items-center gap-3">
              <Link
                to="/"
                className="flex lg:hidden items-center gap-2.5 rounded-2xl"
              >
                <span className="relative flex h-11 w-11 items-center justify-center text-[var(--md-sys-color-primary)]">
                  <CookieShape className="absolute inset-0 h-full w-full" />
                  <span
                    aria-hidden="true"
                    className="relative font-extrabold text-sm text-[var(--md-sys-color-on-primary)]"
                  >
                    {profile.monogram}
                  </span>
                </span>
                <span className="m3-title-large text-[var(--md-sys-color-on-surface)]">
                  {profile.firstName}
                </span>
                <span className="sr-only">
                  {` ${profile.lastName} — ${t.nav.home}`}
                </span>
              </Link>

              <div className="hidden lg:flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-2.5 w-2.5 rounded-full bg-[var(--md-sys-color-primary)]"
                />
                <span className="m3-title-medium text-[var(--md-sys-color-on-surface)]">
                  {profile.fullName}
                </span>
                <span aria-hidden="true" className="text-[var(--md-sys-color-outline)]">
                  /
                </span>
                <span className="m3-label-large text-[var(--md-sys-color-on-surface-variant)]">
                  {breadcrumbLabel}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <ExternalLink
                href={profile.linkedinUrl}
                className="hidden md:inline-flex m3-btn-text !min-h-[44px]"
              >
                <MaterialSymbol name="work" size={18} />
                <span>LinkedIn</span>
              </ExternalLink>
              <ExternalLink
                href={profile.githubUrl}
                className="hidden md:inline-flex m3-btn-text !min-h-[44px]"
              >
                <MaterialSymbol name="code" size={18} />
                <span>GitHub</span>
              </ExternalLink>
              <InstallAppButton />
              <RefreshAppButton />
              <FullscreenToggle />
              <ThemeControls />
            </div>
          </div>
        </header>

        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          aria-busy={routeLoading}
          className="relative flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-10 pt-6 sm:pt-8 pb-28 lg:pb-14"
        >
          <PwaManager />
          {routeLoading && <RouteLoadingIndicator />}
          {/* The page is mounted at once (title, focus), and shown with its entrance once the indicator ends. */}
          <div key={location.pathname} className={routeLoading ? 'invisible' : 'm3-page-enter'}>
            {children}
          </div>
        </main>

        <footer className="border-t border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_45%,transparent)] bg-[var(--md-sys-color-surface-container-low)] pb-28 lg:pb-10 pt-8">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="relative flex h-10 w-10 items-center justify-center text-[var(--md-sys-color-primary)]"
              >
                <CookieShape className="absolute inset-0 h-full w-full" />
                <span className="relative font-extrabold text-sm text-[var(--md-sys-color-on-primary)]">
                  {profile.monogram}
                </span>
              </span>
              <div>
                <p className="m3-title-small text-[var(--md-sys-color-on-surface)]">
                  {profile.fullName}
                </p>
              </div>
            </div>

            <nav aria-label={t.nav.footerNavLabel} className="flex flex-wrap items-center gap-2">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="m3-btn-text !min-h-[44px] !px-3.5 text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-primary)]"
                >
                  {t.nav[item.id]}
                </Link>
              ))}
              <ExternalLink href={profile.linkedinUrl} className="m3-btn-text !min-h-[44px] !px-3.5">
                LinkedIn
                <MaterialSymbol name="north_east" size={16} />
              </ExternalLink>
              <ExternalLink href={profile.githubUrl} className="m3-btn-text !min-h-[44px] !px-3.5">
                GitHub
                <MaterialSymbol name="north_east" size={16} />
              </ExternalLink>
            </nav>
          </div>
        </footer>
      </div>

      {/* Compact / Medium Floating Expressive Bottom Navigation Pill */}
      <nav
        aria-label={t.nav.mobileNavLabel}
        className="lg:hidden fixed bottom-4 inset-x-0 z-40 flex justify-center px-4 pointer-events-none"
      >
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_60%,transparent)] bg-[color-mix(in_srgb,var(--md-sys-color-surface-container-high)_96%,transparent)] backdrop-blur-lg p-1.5 shadow-xl">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={(e) => handleNavClick(e, item.to)}
              className={({ isActive }) =>
                `flex items-center justify-center gap-2 min-h-[48px] min-w-[48px] rounded-full transition-all duration-300 ${
                  isActive ? 'px-5' : 'px-3.5 sm:px-5'
                } ${
                  isActive
                    ? 'is-active bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] font-bold'
                    : 'text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)] font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <MaterialSymbol
                    name={item.icon}
                    filled={isActive}
                    size={21}
                    className={bouncingPath === item.to ? 'm3-icon-bounce' : ''}
                  />
                  {/* Small screens: only the current page shows its label; the others keep it for screen readers. */}
                  <span className={`m3-label-large ${isActive ? '' : 'sr-only sm:not-sr-only'}`}>{t.nav[item.id]}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

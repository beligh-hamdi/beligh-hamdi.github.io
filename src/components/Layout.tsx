import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { PROFILE } from '../data/profile';
import { CookieShape } from './ExpressiveShapes';
import { MaterialSymbol } from './MaterialSymbol';
import { ThemeControls } from './ThemeControls';

interface NavDestination {
  to: string;
  label: string;
  icon: string;
  end?: boolean;
}

const NAV_ITEMS: NavDestination[] = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/blog', label: 'Blog', icon: 'article' },
  { to: '/contact', label: 'Contact', icon: 'mail' },
];

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [railExpanded, setRailExpanded] = useState(false);
  const [bouncingPath, setBouncingPath] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, path: string) => {
    // M3 guardrail: ignore non-primary clicks or modifier keys (open-in-new-tab)
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    setBouncingPath(path);
    window.setTimeout(() => {
      setBouncingPath((current) => (current === path ? null : current));
    }, 480);
  };

  return (
    <div className="min-h-screen flex bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)]">
      {/* Skip link for keyboard accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 m3-btn-filled"
      >
        Skip to content
      </a>

      {/* Desktop Adaptive Navigation Rail (Expanded >= 1024px) */}
      <aside
        aria-label="Primary navigation"
        className={`hidden lg:flex flex-col justify-between sticky top-0 h-screen shrink-0 border-r border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_50%,transparent)] bg-[var(--md-sys-color-surface-container-low)] py-5 transition-[width] duration-300 ease-out ${
          railExpanded ? 'w-[244px] px-4' : 'w-[92px] px-3 items-center'
        }`}
      >
        <div className={`flex flex-col gap-6 ${railExpanded ? 'w-full' : 'items-center'}`}>
          {/* Top Rail Header: Toggle + Brand Monogram */}
          <div
            className={`flex items-center ${
              railExpanded ? 'justify-between w-full px-1' : 'flex-col gap-4'
            }`}
          >
            <Link
              to="/"
              className="group flex items-center gap-3 focus-visible:rounded-2xl"
              aria-label={`${PROFILE.fullName} home`}
            >
              <span className="relative flex h-12 w-12 items-center justify-center text-[var(--md-sys-color-primary)] transition-transform duration-300 group-hover:scale-105 group-hover:rotate-6">
                <CookieShape className="absolute inset-0 h-full w-full" />
                <span className="relative font-extrabold text-base tracking-tight text-[var(--md-sys-color-on-primary)]">
                  {PROFILE.monogram}
                </span>
              </span>
              {railExpanded && (
                <div className="flex flex-col leading-tight">
                  <span className="m3-title-medium text-[var(--md-sys-color-on-surface)]">
                    {PROFILE.firstName}
                  </span>
                  <span className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                    {PROFILE.lastName}
                  </span>
                </div>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setRailExpanded((prev) => !prev)}
              aria-label={railExpanded ? 'Collapse navigation rail' : 'Expand navigation rail'}
              aria-expanded={railExpanded}
              className={`m3-icon-btn ${railExpanded ? 'is-toggled' : ''}`}
              title={railExpanded ? 'Collapse navigation' : 'Expand navigation'}
            >
              <MaterialSymbol
                name={railExpanded ? 'menu_open' : 'menu'}
                size={22}
                className={railExpanded ? 'rotate-180' : ''}
              />
            </button>
          </div>

          {/* Rail Destinations */}
          <nav className={`flex flex-col gap-2 ${railExpanded ? 'w-full' : 'items-center w-full'}`}>
            {NAV_ITEMS.map((item) => (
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
                      : `flex-col justify-center gap-1 py-1.5 w-full ${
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
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom Rail Expressive CTA */}
        <div className={`flex flex-col gap-3 ${railExpanded ? 'w-full' : 'items-center'}`}>
          <Link
            to="/contact"
            className={`m3-btn-filled ${
              railExpanded ? 'w-full justify-center' : '!w-14 !h-14 !px-0 !rounded-[20px]'
            }`}
            title="Start a conversation"
            aria-label="Start a conversation"
          >
            <MaterialSymbol name="chat_bubble" filled size={20} />
            {railExpanded && <span>Say Hello</span>}
          </Link>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Flexible Top App Bar */}
        <header className="sticky top-0 z-30 backdrop-blur-md bg-[color-mix(in_srgb,var(--md-sys-color-surface)_84%,transparent)] border-b border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_42%,transparent)]">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-10 h-[72px]">
            {/* Mobile Brand / Desktop Breadcrumb */}
            <div className="flex items-center gap-3">
              <Link
                to="/"
                className="flex lg:hidden items-center gap-2.5"
                aria-label={`${PROFILE.fullName} home`}
              >
                <span className="relative flex h-10 w-10 items-center justify-center text-[var(--md-sys-color-primary)]">
                  <CookieShape className="absolute inset-0 h-full w-full" />
                  <span className="relative font-extrabold text-sm text-[var(--md-sys-color-on-primary)]">
                    {PROFILE.monogram}
                  </span>
                </span>
                <span className="m3-title-large text-[var(--md-sys-color-on-surface)]">
                  {PROFILE.firstName}
                </span>
              </Link>

              <div className="hidden lg:flex items-center gap-2.5">
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[var(--md-sys-color-primary)]" />
                <span className="m3-title-medium text-[var(--md-sys-color-on-surface)]">
                  {PROFILE.fullName}
                </span>
                <span className="text-[var(--md-sys-color-outline)]">/</span>
                <span className="m3-label-large text-[var(--md-sys-color-on-surface-variant)] capitalize">
                  {location.pathname === '/'
                    ? 'Home'
                    : location.pathname.startsWith('/blog')
                      ? 'Blog'
                      : location.pathname.startsWith('/contact')
                        ? 'Contact'
                        : 'Profile'}
                </span>
              </div>
            </div>

            {/* Right Controls: Quick Links (desktop) + Dynamic Theme & Palette */}
            <div className="flex items-center gap-2 sm:gap-3">
              <a
                href={PROFILE.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex m3-btn-text !min-h-[44px]"
              >
                <MaterialSymbol name="work" size={18} />
                <span>LinkedIn</span>
              </a>
              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex m3-btn-text !min-h-[44px]"
              >
                <MaterialSymbol name="code" size={18} />
                <span>GitHub</span>
              </a>
              <ThemeControls />
            </div>
          </div>
        </header>

        {/* Main Page Content */}
        <main
          id="main-content"
          className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-10 pt-6 sm:pt-8 pb-28 lg:pb-14"
        >
          {children}
        </main>

        {/* Editorial Footer */}
        <footer className="border-t border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_45%,transparent)] bg-[var(--md-sys-color-surface-container-low)] pb-28 lg:pb-10 pt-8">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <span className="relative flex h-10 w-10 items-center justify-center text-[var(--md-sys-color-primary)]">
                <CookieShape className="absolute inset-0 h-full w-full" />
                <span className="relative font-extrabold text-sm text-[var(--md-sys-color-on-primary)]">
                  {PROFILE.monogram}
                </span>
              </span>
              <div>
                <p className="m3-title-small text-[var(--md-sys-color-on-surface)]">
                  {PROFILE.fullName}
                </p>
                <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)] text-xs">
                  {PROFILE.location} · Crafted with React, TypeScript &amp; M3 Expressive.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="m3-btn-text !min-h-[40px] !px-3.5 text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-primary)]"
                >
                  {item.label}
                </Link>
              ))}
              <a
                href={PROFILE.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="m3-btn-text !min-h-[40px] !px-3.5"
              >
                LinkedIn
                <MaterialSymbol name="north_east" size={16} />
              </a>
              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="m3-btn-text !min-h-[40px] !px-3.5"
              >
                GitHub
                <MaterialSymbol name="north_east" size={16} />
              </a>
            </div>
          </div>
        </footer>
      </div>

      {/* Compact / Medium Floating Expressive Bottom Navigation Pill (< 1024px) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-4 inset-x-0 z-40 flex justify-center px-4 pointer-events-none"
      >
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_60%,transparent)] bg-[color-mix(in_srgb,var(--md-sys-color-surface-container-high)_92%,transparent)] backdrop-blur-lg p-1.5 shadow-xl">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={(e) => handleNavClick(e, item.to)}
              className={({ isActive }) =>
                `flex items-center gap-2 min-h-[48px] px-5 rounded-full transition-all duration-300 ${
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
                  <span className="m3-label-large">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

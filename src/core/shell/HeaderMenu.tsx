import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { PALETTE_OPTIONS } from '../../data/core/palettes';
import { LANGUAGE_OPTIONS, THEME_OPTIONS } from '../../data/core/navigation';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setLanguage, setPalette, setThemeMode } from '../store/slices/preferencesSlice';
import { setPwaInstalled, showSnackbar } from '../store/slices/uiSlice';
import { useI18n } from '../../shared/hooks/useI18n';
import { promptInstall, usePwaInstall } from '../../shared/hooks/usePwaInstall';
import { MaterialSymbol } from '../../shared/components/MaterialSymbol';
import { forceRefresh } from '../pwa/forceRefresh';

/** M3 switch drawn inside a menu item; the item itself carries the checked state for assistive tech. */
function SwitchMark({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" className={`m3-menu-switch ${on ? 'is-on' : ''}`}>
      <span className="m3-menu-switch-handle">{on && <MaterialSymbol name="check" size={14} />}</span>
    </span>
  );
}

/**
 * The header's options in one menu, on every screen size: language, full screen, reload the latest version,
 * install (when the browser offers it), theme (System / Dark / Light) and color palette. WAI-ARIA menu pattern.
 */
export function HeaderMenu() {
  const dispatch = useAppDispatch();
  const { themeMode, palette, language } = useAppSelector((state) => state.preferences);
  const { t, format } = useI18n();
  const { canPrompt, needsManualInstall } = usePwaInstall();
  const [open, setOpen] = useState(false);
  /** Which item gets focus when the menu opens: ArrowUp on the button opens it on the last one. */
  const openAt = useRef<'first' | 'last'>('first');
  const [refreshing, setRefreshing] = useState(false);
  const fullscreenSupported = typeof document !== 'undefined' && document.fullscreenEnabled === true;
  const [isFullscreen, setIsFullscreen] = useState(() => typeof document !== 'undefined' && document.fullscreenElement !== null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const items = () => Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);
  const close = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  useEffect(() => {
    const sync = () => setIsFullscreen(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const list = items();
    (openAt.current === 'last' ? list[list.length - 1] : list[0])?.focus();
    openAt.current = 'first';
    const onOutside = (event: MouseEvent) => {
      // A click elsewhere closes the menu; the browser moves focus to what was clicked.
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    let next: number | null = null;
    switch (event.key) {
      case 'ArrowDown':
        next = (index + 1) % list.length;
        break;
      case 'ArrowUp':
        next = (index - 1 + list.length) % list.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = list.length - 1;
        break;
      case 'Escape':
        event.preventDefault();
        close(true);
        return;
      case 'Tab':
        // Focus goes back to the button first, so Tab then moves on from there.
        close(true);
        return;
      default:
        return;
    }
    event.preventDefault();
    list[next]?.focus();
  };

  const current = LANGUAGE_OPTIONS.find((option) => option.code === language) ?? LANGUAGE_OPTIONS[0];
  const nextLanguage = LANGUAGE_OPTIONS.find((option) => option.code !== language) ?? LANGUAGE_OPTIONS[0];
  const switchLanguage = () => {
    dispatch(setLanguage(nextLanguage.code));
    dispatch(showSnackbar(format(t.controls.languageSwitched, { name: nextLanguage.name }), 'translate'));
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      dispatch(showSnackbar(t.controls.fullscreenFailed, 'error'));
    }
  };

  const install = async () => {
    close(true);
    if (needsManualInstall) {
      dispatch(showSnackbar(t.pwa.iosInstallHint, 'ios_share'));
      return;
    }
    if ((await promptInstall()) === 'accepted') dispatch(setPwaInstalled(true));
  };

  const groupTitle = 'px-3 pt-1 m3-label-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]';
  const row = 'm3-menu-item flex min-h-[48px] w-full items-center gap-3 rounded-full px-3 text-left m3-label-large';
  const item = (props: {
    icon: string;
    label: ReactNode;
    name?: string;
    role?: 'menuitem' | 'menuitemcheckbox';
    checked?: boolean;
    trailing?: ReactNode;
    onSelect: () => void;
    iconClass?: string;
  }) => (
    <button
      type="button"
      role={props.role ?? 'menuitem'}
      aria-checked={props.role === 'menuitemcheckbox' ? props.checked : undefined}
      aria-label={props.name}
      tabIndex={-1}
      onClick={props.onSelect}
      className={row}
    >
      <MaterialSymbol name={props.icon} size={20} className={`text-[var(--md-sys-color-primary)] ${props.iconClass ?? ''}`} />
      <span className="flex-1">{props.label}</span>
      {props.trailing}
    </button>
  );

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            openAt.current = event.key === 'ArrowUp' ? 'last' : 'first';
            setOpen(true);
          }
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="header-options-menu"
        aria-label={t.controls.options}
        title={t.controls.options}
        className={`m3-icon-btn ${open ? 'is-toggled' : ''}`}
      >
        <MaterialSymbol key={open ? 'open' : 'closed'} name={open ? 'close' : 'tune'} size={22} className="m3-icon-swap" />
      </button>

      {open && (
        <div
          ref={menuRef}
          id="header-options-menu"
          role="menu"
          aria-label={t.controls.options}
          onKeyDown={onMenuKeyDown}
          className="m3-menu-in absolute right-0 top-full z-50 mt-2.5 flex max-h-[calc(100dvh-6rem)] w-[min(20rem,calc(100vw-2rem))] flex-col gap-1 overflow-y-auto rounded-[24px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-high)] p-2 shadow-xl"
        >
          {item({
            icon: 'translate',
            label: t.controls.language,
            // Label in name: the visible word first, then what the item does.
            name: `${t.controls.language} ${current.label}, ${format(t.controls.switchLanguageTo, { name: nextLanguage.name })}`,
            trailing: (
              <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] px-2.5 py-0.5 m3-label-medium text-[var(--md-sys-color-on-secondary-container)]">
                {current.label}
              </span>
            ),
            onSelect: switchLanguage,
          })}
          {fullscreenSupported &&
            item({
              icon: isFullscreen ? 'fullscreen_exit' : 'fullscreen',
              label: t.controls.fullscreen,
              role: 'menuitemcheckbox',
              checked: isFullscreen,
              trailing: <SwitchMark on={isFullscreen} />,
              onSelect: () => void toggleFullscreen(),
            })}
          {item({
            icon: 'refresh',
            label: t.controls.refreshApp,
            iconClass: refreshing ? 'motion-safe:animate-spin' : '',
            onSelect: () => {
              setRefreshing(true);
              void forceRefresh();
            },
          })}
          {(canPrompt || needsManualInstall) &&
            item({ icon: 'install_mobile', label: t.pwa.installButton, onSelect: () => void install() })}

          <div role="separator" className="mx-3 my-1.5 h-px bg-[var(--md-sys-color-outline-variant)]" />
          <div id="header-theme-title" className={groupTitle}>
            {t.controls.theme}
          </div>
          <div role="group" aria-labelledby="header-theme-title" className="flex flex-col gap-1">
            {THEME_OPTIONS.map((option) => {
              const selected = themeMode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  tabIndex={-1}
                  onClick={() => dispatch(setThemeMode(option.id))}
                  className={`${row} ${selected ? 'is-selected' : ''}`}
                >
                  <MaterialSymbol name={option.icon} filled={selected} size={20} className="text-[var(--md-sys-color-primary)]" />
                  <span className="flex-1">{t.controls.themeOptions[option.id]}</span>
                  {selected && <MaterialSymbol name="check" filled size={18} />}
                </button>
              );
            })}
          </div>

          <div role="separator" className="mx-3 my-1.5 h-px bg-[var(--md-sys-color-outline-variant)]" />
          <div id="header-palette-title" className={groupTitle}>
            {t.controls.paletteTitle}
          </div>
          <div role="group" aria-labelledby="header-palette-title" className="flex flex-col gap-1">
            {PALETTE_OPTIONS.map((option) => {
              const selected = palette === option.id;
              const label = option.labels[language];
              return (
                <button
                  key={option.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  tabIndex={-1}
                  onClick={() => {
                    dispatch(setPalette(option.id));
                    dispatch(showSnackbar(format(t.controls.paletteSwitched, { name: label }), 'palette'));
                  }}
                  className={`${row} ${selected ? 'is-selected' : ''}`}
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex h-5 w-5 shrink-0 overflow-hidden rounded-full border border-[var(--md-sys-color-outline)]"
                    style={{ background: `linear-gradient(135deg, ${option.swatch} 50%, ${option.secondarySwatch} 50%)` }}
                  />
                  <span className="flex-1">{label}</span>
                  {selected && <MaterialSymbol name="check" filled size={18} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

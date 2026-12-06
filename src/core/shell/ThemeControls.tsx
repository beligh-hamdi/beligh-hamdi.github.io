import { useState, useRef, useEffect, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { PALETTE_OPTIONS, type PaletteId } from '../../data/core/palettes';
import { LANGUAGE_OPTIONS } from '../../data/core/navigation';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  setLanguage,
  setPalette,
  toggleThemeMode,
} from '../store/slices/preferencesSlice';
import { showSnackbar } from '../store/slices/uiSlice';
import { useI18n } from '../../shared/hooks/useI18n';
import { MaterialSymbol } from '../../shared/components/MaterialSymbol';

export function ThemeControls() {
  const dispatch = useAppDispatch();
  const { themeMode, palette, language } = useAppSelector((state) => state.preferences);
  const { t, format } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const closeMenu = (restoreFocus: boolean) => {
    setMenuOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  // WAI-ARIA menu pattern: focus the checked item when the menu opens.
  useEffect(() => {
    if (!menuOpen) return;
    const selectedIndex = Math.max(
      0,
      PALETTE_OPTIONS.findIndex((option) => option.id === palette),
    );
    itemRefs.current[selectedIndex]?.focus();

    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
    // Only run when the menu opens/closes; `palette` is read once to focus the checked item.
  }, [menuOpen]);

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = itemRefs.current.filter((el): el is HTMLButtonElement => Boolean(el));
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    let nextIndex: number | null = null;

    switch (event.key) {
      case 'ArrowDown':
        nextIndex = (currentIndex + 1) % items.length;
        break;
      case 'ArrowUp':
        nextIndex = (currentIndex - 1 + items.length) % items.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = items.length - 1;
        break;
      case 'Escape':
        event.preventDefault();
        closeMenu(true);
        return;
      case 'Tab':
        setMenuOpen(false);
        return;
      default:
        return;
    }
    event.preventDefault();
    items[nextIndex]?.focus();
  };

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setMenuOpen(true);
    }
  };

  const handleSelectPalette = (id: PaletteId, label: string) => {
    dispatch(setPalette(id));
    closeMenu(true);
    dispatch(showSnackbar(format(t.controls.paletteSwitched, { name: label }), 'palette'));
  };

  const currentLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ?? LANGUAGE_OPTIONS[0];
  const nextLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code !== language) ?? LANGUAGE_OPTIONS[0];

  const handleToggleLanguage = () => {
    dispatch(setLanguage(nextLangOption.code));
    dispatch(
      showSnackbar(format(t.controls.languageSwitched, { name: nextLangOption.name }), 'translate'),
    );
  };

  // WCAG 2.5.3 Label in Name: accessible name starts with the visible "EN"/"FR" text.
  const languageButtonLabel = `${currentLangOption.label} — ${format(t.controls.switchLanguageTo, {
    name: nextLangOption.name,
  })}`;

  return (
    <div className="flex items-center gap-2" ref={containerRef}>
      {/* EN / FR Language Switcher */}
      <button
        type="button"
        onClick={handleToggleLanguage}
        aria-label={languageButtonLabel}
        title={languageButtonLabel}
        className="inline-flex h-[46px] min-w-[64px] items-center justify-center gap-1.5 rounded-full bg-[var(--md-sys-color-surface-container-high)] px-3.5 text-[var(--md-sys-color-on-surface)] m3-label-large transition-all hover:bg-[color-mix(in_srgb,var(--md-sys-color-surface-container-high)_88%,var(--md-sys-color-primary))] active:scale-95 active:rounded-[14px] cursor-pointer"
      >
        <MaterialSymbol name="translate" size={18} className="text-[var(--md-sys-color-primary)]" />
        <span>{currentLangOption.label}</span>
      </button>

      {/* Dynamic Color Palette Switcher */}
      <div className="relative">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          onKeyDown={handleTriggerKeyDown}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          aria-controls="palette-menu"
          aria-label={t.controls.choosePalette}
          className={`m3-icon-btn ${menuOpen ? 'is-toggled' : ''}`}
          title={t.controls.paletteTitle}
        >
          <MaterialSymbol
            name="palette"
            filled={menuOpen}
            size={22}
            className={menuOpen ? 'rotate-12' : ''}
          />
        </button>

        {menuOpen && (
          <div
            id="palette-menu"
            role="menu"
            aria-labelledby="palette-menu-title"
            onKeyDown={handleMenuKeyDown}
            className="absolute right-0 mt-2.5 w-56 rounded-[24px] border border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface-container-high)] p-2.5 shadow-xl z-50 m3-menu-in"
          >
            <div
              id="palette-menu-title"
              className="px-2.5 py-1.5 m3-label-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]"
            >
              {t.controls.paletteTitle}
            </div>
            <div className="mt-1 flex flex-col gap-1">
              {PALETTE_OPTIONS.map((option, index) => {
                const isSelected = palette === option.id;
                const label = option.labels[language];
                return (
                  <button
                    key={option.id}
                    ref={(el) => {
                      itemRefs.current[index] = el;
                    }}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    tabIndex={-1}
                    onClick={() => handleSelectPalette(option.id, label)}
                    className={`flex min-h-[44px] w-full items-center justify-between px-3 py-2 text-left transition-all cursor-pointer focus-visible:!outline-offset-[-3px] ${
                      isSelected
                        ? 'rounded-[12px] bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] font-bold'
                        : 'rounded-full text-[var(--md-sys-color-on-surface)] hover:bg-[color-mix(in_srgb,var(--md-sys-color-primary)_8%,transparent)] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 m3-label-large">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[var(--md-sys-color-outline)] overflow-hidden"
                        style={{
                          background: `linear-gradient(135deg, ${option.swatch} 50%, ${option.secondarySwatch} 50%)`,
                        }}
                      />
                      {label}
                    </span>
                    {isSelected && <MaterialSymbol name="check" filled size={18} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Light / Dark Mode Toggle */}
      <button
        type="button"
        onClick={() => dispatch(toggleThemeMode())}
        aria-label={themeMode === 'dark' ? t.controls.switchToLight : t.controls.switchToDark}
        title={themeMode === 'dark' ? t.controls.switchToLight : t.controls.switchToDark}
        className="m3-icon-btn"
      >
        <MaterialSymbol
          key={themeMode}
          name={themeMode === 'dark' ? 'light_mode' : 'dark_mode'}
          filled
          size={22}
          className="m3-icon-swap"
        />
      </button>
    </div>
  );
}

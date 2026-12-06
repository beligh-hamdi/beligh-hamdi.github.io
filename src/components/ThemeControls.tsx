import { useState, useRef, useEffect } from 'react';
import { PALETTE_OPTIONS, type PaletteId } from '../data/palettes';
import { LANGUAGE_OPTIONS } from '../data/navigation';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  setLanguage,
  setPalette,
  toggleThemeMode,
} from '../store/slices/preferencesSlice';
import { showSnackbar } from '../store/slices/uiSlice';
import { useI18n } from '../hooks/useI18n';
import { MaterialSymbol } from './MaterialSymbol';

export function ThemeControls() {
  const dispatch = useAppDispatch();
  const { themeMode, palette, language } = useAppSelector((state) => state.preferences);
  const { t, format } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleSelectPalette = (id: PaletteId, label: string) => {
    dispatch(setPalette(id));
    setMenuOpen(false);
    dispatch(showSnackbar(format(t.controls.paletteSwitched, { name: label }), 'palette'));
  };

  const handleToggleLanguage = () => {
    const nextOption =
      LANGUAGE_OPTIONS.find((opt) => opt.code !== language) ?? LANGUAGE_OPTIONS[0];
    dispatch(setLanguage(nextOption.code));
    dispatch(
      showSnackbar(format(t.controls.languageSwitched, { name: nextOption.name }), 'translate'),
    );
  };

  const currentLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ?? LANGUAGE_OPTIONS[0];

  return (
    <div className="flex items-center gap-2" ref={menuRef}>
      {/* EN / FR Language Switcher */}
      <button
        type="button"
        onClick={handleToggleLanguage}
        aria-label={t.controls.switchLanguage}
        title={t.controls.switchLanguage}
        className="inline-flex h-[46px] min-w-[64px] items-center justify-center gap-1.5 rounded-full bg-[var(--md-sys-color-surface-container-high)] px-3.5 text-[var(--md-sys-color-on-surface)] m3-label-large transition-all hover:bg-[color-mix(in_srgb,var(--md-sys-color-surface-container-high)_88%,var(--md-sys-color-primary))] active:scale-95 active:rounded-[14px] cursor-pointer"
      >
        <MaterialSymbol name="translate" size={18} className="text-[var(--md-sys-color-primary)]" />
        <span>{currentLangOption.label}</span>
      </button>

      {/* Dynamic Color Palette Switcher */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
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
            role="menu"
            aria-label={t.controls.paletteTitle}
            className="absolute right-0 mt-2.5 w-56 rounded-[24px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-high)] p-2.5 shadow-xl z-50 m3-stagger-enter"
          >
            <div className="px-2.5 py-1.5 m3-label-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
              {t.controls.paletteTitle}
            </div>
            <div className="mt-1 flex flex-col gap-1">
              {PALETTE_OPTIONS.map((option) => {
                const isSelected = palette === option.id;
                const label = option.labels[language];
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectPalette(option.id, label)}
                    className={`flex min-h-[44px] w-full items-center justify-between px-3 py-2 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'rounded-[12px] bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] font-bold'
                        : 'rounded-full text-[var(--md-sys-color-on-surface)] hover:bg-[color-mix(in_srgb,var(--md-sys-color-primary)_8%,transparent)] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 m3-label-large">
                      <span
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-black/10 overflow-hidden"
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
          name={themeMode === 'dark' ? 'light_mode' : 'dark_mode'}
          filled
          size={22}
          className="transition-transform"
        />
      </button>
    </div>
  );
}

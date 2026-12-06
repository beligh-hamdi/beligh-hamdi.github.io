import { useState, useRef, useEffect } from 'react';
import { PALETTE_OPTIONS, useTheme, type PaletteId } from '../context/ThemeContext';
import { useSnackbar } from '../context/SnackbarContext';
import { MaterialSymbol } from './MaterialSymbol';

export function ThemeControls({ compact = false }: { compact?: boolean }) {
  const { mode, toggleMode, palette, setPalette } = useTheme();
  const { showSnackbar } = useSnackbar();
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

  const handleSelectPalette = (id: PaletteId, name: string) => {
    setPalette(id);
    setMenuOpen(false);
    showSnackbar(`Switched to ${name} dynamic palette`, 'palette');
  };

  return (
    <div className="flex items-center gap-2" ref={menuRef}>
      {/* Dynamic Color Palette Switcher */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          aria-label="Choose dynamic color palette"
          className={`m3-icon-btn ${menuOpen ? 'is-toggled' : ''}`}
          title="Dynamic M3 Color Palette"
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
            aria-label="Dynamic color palettes"
            className="absolute right-0 mt-2.5 w-56 rounded-[24px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-high)] p-2.5 shadow-xl z-50 m3-stagger-enter"
          >
            <div className="px-2.5 py-1.5 m3-label-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
              Dynamic M3 Palette
            </div>
            <div className="mt-1 flex flex-col gap-1">
              {PALETTE_OPTIONS.map((option) => {
                const isSelected = palette === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectPalette(option.id, option.name)}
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
                      {option.name}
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
        onClick={toggleMode}
        aria-label={mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        title={mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        className={`m3-icon-btn ${compact ? '' : ''}`}
      >
        <MaterialSymbol
          name={mode === 'dark' ? 'light_mode' : 'dark_mode'}
          filled
          size={22}
          className="transition-transform"
        />
      </button>
    </div>
  );
}

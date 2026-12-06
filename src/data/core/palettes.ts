import palettesData from './palettes.json';
import type { LanguageCode } from '../i18n';

export type PaletteId = 'indigo' | 'emerald' | 'terracotta' | 'ocean';

export interface PaletteOption {
  id: PaletteId;
  swatch: string;
  secondarySwatch: string;
  labels: Record<LanguageCode, string>;
}

export const PALETTE_OPTIONS = palettesData as PaletteOption[];

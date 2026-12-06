import layaData from './laya.json';
import type { LanguageCode } from '../i18n';
import type { LayaQuestion, QuestionType } from '../../features/laya/sequence';
import type { Temperatures } from '../../features/laya/postprocess';

interface Localized {
  en: string;
  fr: string;
}

interface PresetQuestion {
  id: string;
  type: QuestionType;
  instructions: Localized;
  options?: { key: Localized }[];
}

export interface LayaPreset {
  id: string;
  state: Localized;
  questions: PresetQuestion[];
}

interface LayaJson {
  repoUrl: string;
  portUrl: string;
  baseUrl: string;
  cacheName: string;
  recordKey: string;
  modelId: string;
  files: { name: string; size: number }[];
  limits: { maxLen: number; headMaxLen: number; optionMaxTokens: number; maxStateChars: number; maxQuestions: number };
  temperatures: { byType: number[]; bySize: Record<string, number> };
  thresholds: { default: number; min: number; max: number; step: number };
  presets: LayaPreset[];
}

const data = layaData as LayaJson;

export const LAYA = data;
export const LAYA_PRESETS = data.presets;
export const LAYA_TEMPERATURES: Temperatures = data.temperatures;
export const LAYA_TOTAL_BYTES = data.files.reduce((sum, file) => sum + file.size, 0);

/** A preset's state and questions in the visitor's language. */
export function localizePreset(preset: LayaPreset, language: LanguageCode): { state: string; questions: LayaQuestion[] } {
  return {
    state: preset.state[language],
    questions: preset.questions.map((question) => ({
      id: question.id,
      type: question.type,
      instructions: question.instructions[language],
      ...(question.options ? { options: question.options.map((option) => ({ key: option.key[language] })) } : {}),
    })),
  };
}

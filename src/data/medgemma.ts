import medgemmaData from './medgemma.json';
import type { LanguageCode } from './i18n';

interface MedGemmaJson {
  model: { fileName: string; repoUrl: string; maxNumTokens: number; maxNumImages: number; historyTurns: number };
  prompts: Record<LanguageCode, string>;
}

const data = medgemmaData as MedGemmaJson;

export const MEDGEMMA_MODEL = data.model;
export const getMedGemmaPrompt = (language: LanguageCode) => data.prompts[language] ?? data.prompts.en;

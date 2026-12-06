import medgemmaData from './medgemma.json';
import type { LanguageCode } from '../i18n';

export interface HealthTopic {
  /** Material Symbols name. */
  icon: string;
  tone: 'primary' | 'secondary' | 'tertiary';
  shape: 'squircle' | 'clover' | 'arch' | 'pill';
}

interface MedGemmaJson {
  model: { fileName: string; repoUrl: string; maxNumTokens: number; maxNumImages: number; historyTurns: number };
  prompts: Record<LanguageCode, string>;
  /** Look of each example question, in the order of `medgemma.suggestions` in the i18n files. */
  topics: HealthTopic[];
}

const data = medgemmaData as MedGemmaJson;

export const MEDGEMMA_MODEL = data.model;
export const MEDGEMMA_TOPICS = data.topics;
export const getMedGemmaPrompt = (language: LanguageCode) => data.prompts[language] ?? data.prompts.en;

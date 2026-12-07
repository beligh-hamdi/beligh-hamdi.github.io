import assistantData from './assistant.json';
import type { LanguageCode } from '../i18n';

export interface AssistantPrompts {
  system: string;
  contextHeader: string;
  questionLabel: string;
  noContext: string;
  pageHint: string;
}

export interface AssistantModelOption {
  id: string;
  /** hf:// URI of the model repository. */
  uri: string;
  default?: boolean;
}

/** Presentation of a card: icon, color role and medallion shape (not text). */
export interface ExpressiveLook {
  icon: string;
  tone: 'primary' | 'secondary' | 'tertiary';
  shape: 'squircle' | 'clover' | 'arch' | 'pill';
}

export type SuggestionKind = 'home' | 'blog' | 'post' | 'contact' | 'other';

interface AssistantJson {
  looks: { models: Record<string, ExpressiveLook>; suggestions: Record<SuggestionKind, ExpressiveLook[]> };
  pagePath: string;
  model: {
    maxNumTokens: number;
    cacheName: string;
    recordKey: string;
    loadingKey: string;
    choiceTimeoutSeconds: number;
    /** iPhone and iPad give a page far less memory: a smaller context and only the models listed here. */
    appleMobile: { maxNumTokens: number; modelIds: string[] };
  };
  models: AssistantModelOption[];
  retrieval: { limit: number; perUrl: number; resumePerUrl: number; maxChunkChars: number; historyTurns: number };
  tools: string[];
  prompts: Record<LanguageCode, AssistantPrompts>;
  stopWords: Record<LanguageCode, string[]>;
}

const data = assistantData as AssistantJson;

export const ASSISTANT_MODEL = data.model;
/** Route of the full-page assistant (a tool on /tools). */
export const ASSISTANT_PAGE_PATH = data.pagePath;
export const ASSISTANT_MODELS = data.models;
export const DEFAULT_ASSISTANT_MODEL = data.models.find((model) => model.default) ?? data.models[0];
export const ASSISTANT_RETRIEVAL = data.retrieval;
export const ASSISTANT_LOOKS = data.looks;
export const ASSISTANT_TOOL_NAMES = data.tools;
export const getAssistantPrompts = (language: LanguageCode) => data.prompts[language] ?? data.prompts.en;
export const getStopWords = (language: LanguageCode) => new Set(data.stopWords[language] ?? data.stopWords.en);

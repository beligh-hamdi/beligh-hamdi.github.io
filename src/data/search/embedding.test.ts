import { describe, expect, it } from 'vitest';
import { DEFAULT_EMBEDDING_MODEL, EMBEDDING_MODELS, EMBEDDING_PREFIXES, EMBEDDING_SETTINGS } from './embedding';
import { getMessages } from '../i18n';

describe('embedding catalog', () => {
  it('has unique ids, one default and Hugging Face LiteRT-LM repositories', () => {
    expect(new Set(EMBEDDING_MODELS.map((m) => m.id)).size).toBe(EMBEDDING_MODELS.length);
    expect(EMBEDDING_MODELS.filter((m) => m.default)).toHaveLength(1);
    expect(DEFAULT_EMBEDDING_MODEL.vision).toBe(false);
    for (const model of EMBEDDING_MODELS) expect(model.uri).toMatch(/^hf:\/\/litert-community\/embeddinggemma-2-.+-litert-lm$/);
  });

  it('offers a vision variant', () => {
    expect(EMBEDDING_MODELS.some((m) => m.vision)).toBe(true);
  });

  it('describes every model in both languages', () => {
    for (const language of ['en', 'fr'] as const) {
      const copy = getMessages(language).semantic.models as Record<string, { name: string; description: string; modalities: string }>;
      for (const model of EMBEDDING_MODELS) expect(copy[model.id]?.name).toBeTruthy();
    }
  });

  it('uses the prompt templates of the model and a Matryoshka size', () => {
    expect(EMBEDDING_PREFIXES.query).toContain('{text}');
    expect(EMBEDDING_PREFIXES.document).toContain('{title}');
    expect([128, 256, 512, 768]).toContain(EMBEDDING_SETTINGS.outputSize);
  });
});

import { describe, expect, it } from 'vitest';
import { ASSISTANT_MODEL, ASSISTANT_MODELS, DEFAULT_ASSISTANT_MODEL } from './assistant';
import en from './i18n/en.json';

describe('assistant model options', () => {
  it('has exactly one default and unique ids', () => {
    expect(ASSISTANT_MODELS.filter((model) => model.default)).toHaveLength(1);
    expect(new Set(ASSISTANT_MODELS.map((model) => model.id)).size).toBe(ASSISTANT_MODELS.length);
    expect(ASSISTANT_MODELS).toContain(DEFAULT_ASSISTANT_MODEL);
  });

  it('uses Hugging Face repositories and a positive choice timeout', () => {
    for (const model of ASSISTANT_MODELS) expect(model.uri).toMatch(/^hf:\/\/[^/]+\/[^/]+$/);
    expect(ASSISTANT_MODEL.choiceTimeoutSeconds).toBeGreaterThan(0);
  });

  it('has a translated name and description for every model', () => {
    for (const model of ASSISTANT_MODELS) {
      const label = (en.assistant.models as Record<string, { name: string; description: string }>)[model.id];
      expect(label?.name).toBeTruthy();
      expect(label?.description).toBeTruthy();
    }
  });
});

import { describe, expect, it } from 'vitest';
import { ASSISTANT_LOOKS, ASSISTANT_MODEL, ASSISTANT_MODELS, DEFAULT_ASSISTANT_MODEL } from './assistant';
import en from '../i18n/en.json';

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

describe('assistant card looks', () => {
  it('gives every model and every suggestion an icon, a tone and a shape', () => {
    for (const model of ASSISTANT_MODELS) expect(ASSISTANT_LOOKS.models[model.id]?.icon).toBeTruthy();
    const suggestions = en.assistant.suggestions as Record<string, string[]>;
    for (const [kind, questions] of Object.entries(suggestions)) {
      const looks = ASSISTANT_LOOKS.suggestions[kind as keyof typeof ASSISTANT_LOOKS.suggestions];
      expect(looks.length).toBeGreaterThanOrEqual(questions.length);
      expect(questions.length).toBeLessThanOrEqual(10);
      for (const look of looks) {
        expect(look.icon).toMatch(/^[a-z_0-9]+$/);
        expect(['primary', 'secondary', 'tertiary']).toContain(look.tone);
        expect(['squircle', 'clover', 'arch', 'pill']).toContain(look.shape);
      }
    }
  });
});

import { describe, expect, it } from 'vitest';
import { getMedGemmaPrompt, MEDGEMMA_MODEL, MEDGEMMA_TOPICS } from './medgemma';
import { getMessages } from '../i18n';

describe('medgemma data', () => {
  it('points at the gated LiteRT-LM repository and a .litertlm file', () => {
    expect(MEDGEMMA_MODEL.repoUrl).toBe('https://huggingface.co/litert-community/medgemma-2-e4b-it-litert-lm');
    expect(MEDGEMMA_MODEL.fileName).toMatch(/\.litertlm$/);
    expect(MEDGEMMA_MODEL.maxNumImages).toBeGreaterThan(0);
  });

  it('has a safety-first prompt in both languages', () => {
    for (const language of ['en', 'fr'] as const) {
      const prompt = getMedGemmaPrompt(language);
      expect(prompt.length).toBeGreaterThan(200);
    }
    expect(getMedGemmaPrompt('en')).toMatch(/never give a diagnosis/i);
    expect(getMedGemmaPrompt('en')).toMatch(/emergency/i);
    expect(getMedGemmaPrompt('fr')).toMatch(/jamais de diagnostic/i);
  });

  it('shows a not-medical-advice warning in both languages', () => {
    for (const language of ['en', 'fr'] as const) {
      const m = getMessages(language).medgemma;
      expect(m.warningTitle).toBeTruthy();
      expect(m.warning).toBeTruthy();
    }
  });
});

describe('health question examples', () => {
  it('offers many examples, the same number in both languages', async () => {
    const { getMessages } = await import('../i18n');
    const en = getMessages('en').medgemma.suggestions;
    const fr = getMessages('fr').medgemma.suggestions;
    expect(en.length).toBeGreaterThanOrEqual(12);
    expect(fr).toHaveLength(en.length);
    expect(new Set(en).size).toBe(en.length);
  });

  it('gives every example an icon, a tone, a shape and a short topic label', async () => {
    const { getMessages } = await import('../i18n');
    for (const language of ['en', 'fr'] as const) {
      const { suggestions, topics } = getMessages(language).medgemma;
      expect(topics).toHaveLength(suggestions.length);
      expect(MEDGEMMA_TOPICS).toHaveLength(suggestions.length);
    }
    for (const topic of MEDGEMMA_TOPICS) {
      expect(topic.icon).toMatch(/^[a-z_0-9]+$/);
      expect(['primary', 'secondary', 'tertiary']).toContain(topic.tone);
      expect(['squircle', 'clover', 'arch', 'pill']).toContain(topic.shape);
    }
  });

  it('covers headache, tooth, heart, sleep, weight and COVID', async () => {
    const { getMessages } = await import('../i18n');
    const text = getMessages('en').medgemma.suggestions.join(' ').toLowerCase();
    for (const topic of ['headache', 'tooth', 'heart', 'sleep', 'weight', 'covid']) expect(text).toContain(topic);
  });
});

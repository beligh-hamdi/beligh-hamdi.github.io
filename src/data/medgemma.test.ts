import { describe, expect, it } from 'vitest';
import { getMedGemmaPrompt, MEDGEMMA_MODEL } from './medgemma';
import { getMessages } from './i18n';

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

import { describe, expect, it } from 'vitest';
import { LAYA, LAYA_PRESETS, localizePreset } from './laya';
import { getMessages } from '../i18n';

describe('laya presets', () => {
  it('has unique presets, each named in both languages', () => {
    expect(new Set(LAYA_PRESETS.map((preset) => preset.id)).size).toBe(LAYA_PRESETS.length);
    for (const language of ['en', 'fr'] as const) {
      const names = getMessages(language).judge.presets as Record<string, string>;
      for (const preset of LAYA_PRESETS) expect(names[preset.id]).toBeTruthy();
    }
  });

  it('keeps the three question types well formed in both languages', () => {
    const types = new Set<string>();
    for (const preset of LAYA_PRESETS) {
      for (const language of ['en', 'fr'] as const) {
        const { state, questions } = localizePreset(preset, language);
        expect(state.length).toBeGreaterThan(10);
        expect(state.length).toBeLessThan(LAYA.limits.maxStateChars);
        expect(questions.length).toBeGreaterThan(0);
        expect(questions.length).toBeLessThanOrEqual(LAYA.limits.maxQuestions);
        for (const question of questions) {
          types.add(question.type);
          expect(question.instructions).toBeTruthy();
          if (question.type === 'choice') expect(question.options?.length).toBeGreaterThanOrEqual(2);
          if (question.type === 'score') expect(question.options?.length).toBeGreaterThanOrEqual(3);
          if (question.type === 'noul') expect(question.options).toBeUndefined();
        }
      }
    }
    expect([...types].sort()).toEqual(['choice', 'noul', 'score']);
  });

  it('explains the three formats in both languages', () => {
    for (const language of ['en', 'fr'] as const) {
      const { primitives } = getMessages(language).judge;
      for (const type of ['choice', 'score', 'noul'] as const) expect(primitives[type].body.length).toBeGreaterThan(20);
    }
  });
});

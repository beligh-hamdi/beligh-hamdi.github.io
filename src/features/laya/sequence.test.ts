import { describe, expect, it } from 'vitest';
import { buildSequence, renderOptions, type SpecialTokens } from './sequence';
import { interpret, softmax, temperatureFor } from './postprocess';

const special: SpecialTokens = { cls: 1, sep: 2, mask: 3, pad: 0 };
// One token per character, offset past the special ids.
const encode = (text: string) => Array.from(text).map((c) => 100 + c.charCodeAt(0));
const limits = { maxLen: 64, headMaxLen: 40, optionMaxTokens: 6 };

describe('renderOptions', () => {
  it('describes choices, levels and yes/no', () => {
    expect(renderOptions({ id: 'a', type: 'choice', instructions: '', options: [{ key: 'bug', description: 'a defect' }, { key: 'sales' }] })).toEqual(['bug: a defect', 'sales']);
    expect(renderOptions({ id: 'a', type: 'score', instructions: '', options: [{ key: 'Low' }, { key: 'High', description: 'now' }] })).toEqual(['level 0: Low', 'level 1: now']);
    expect(renderOptions({ id: 'a', type: 'noul', instructions: '' })).toHaveLength(2);
  });
});

describe('buildSequence', () => {
  const question = { id: 'q', type: 'choice' as const, instructions: 'team?', options: [{ key: 'bug' }, { key: 'sales' }] };

  it('lays out [CLS] head [SEP] markers [SEP] state [SEP] and points at each mask', () => {
    const built = buildSequence(question, 'hello', encode, special, limits);
    expect(built.ids[0]).toBe(special.cls);
    expect(built.ids.at(-1)).toBe(special.sep);
    expect(built.markerPositions).toHaveLength(2);
    for (const position of built.markerPositions) expect(built.ids[position]).toBe(special.mask);
    expect(built.ids.filter((id) => id === special.mask)).toHaveLength(2);
  });

  it('cuts the state, never the options, and stays within maxLen', () => {
    const built = buildSequence(question, 'x'.repeat(500), encode, special, limits);
    expect(built.ids.length).toBeLessThanOrEqual(limits.maxLen);
    expect(built.markerPositions).toHaveLength(2);
    expect(built.ids.at(-1)).toBe(special.sep);
  });

  it('turns a literal [MASK] in the visitor text into a space', () => {
    const built = buildSequence(question, 'a[MASK]b', encode, special, limits);
    expect(built.ids.filter((id) => id === special.mask)).toHaveLength(2);
  });
});

describe('interpret', () => {
  const temperatures = { byType: [1, 1, 1], bySize: {} };

  it('softmax sums to 1', () => {
    expect(softmax([1, 2, 3], 1).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });

  it('picks the most likely choice and reports confidence', () => {
    const answer = interpret({ id: 'q', type: 'choice', instructions: '' }, [4, 0, 0], temperatures);
    expect(answer.choiceIndex).toBe(0);
    expect(answer.confidence).toBeGreaterThan(0.5);
    const unsure = interpret({ id: 'q', type: 'choice', instructions: '' }, [0, 0, 0], temperatures);
    expect(unsure.confidence).toBe(0);
  });

  it('scores as the expected level and reads yes/no from the second option', () => {
    expect(interpret({ id: 'q', type: 'score', instructions: '' }, [0, 0, 0, 0], temperatures).score).toBeCloseTo(1.5);
    const yes = interpret({ id: 'q', type: 'noul', instructions: '' }, [-2, 2], temperatures);
    expect(yes.yes).toBeGreaterThan(0.9);
    expect(yes.confidence).toBeGreaterThan(0.9);
  });

  it('clamps temperatures and prefers the size-specific value', () => {
    expect(temperatureFor('choice', 12, { byType: [1, 1, 1], bySize: { 'choice:11+': 0.1 } })).toBe(0.5);
    expect(temperatureFor('choice', 2, { byType: [1.5, 1, 1], bySize: { 'choice:2': 2 } })).toBe(2);
    expect(temperatureFor('score', 4, { byType: [1.5, 1.2, 1], bySize: {} })).toBe(1.2);
  });
});

import type { LayaQuestion, QuestionType } from './sequence';

export interface LayaAnswer {
  id: string;
  type: QuestionType;
  /** Probability of each option, in option order, summing to 1. */
  probabilities: number[];
  /** choice: index of the most likely option. */
  choiceIndex?: number;
  /** score: the expected level (0 = lowest). */
  score?: number;
  /** noul: probability that the statement holds. */
  yes?: number;
  /** 0 (undecided) to 1 (certain). */
  confidence: number;
}

export interface Temperatures {
  /** One per question type: choice, score, noul. */
  byType: number[];
  /** Overrides keyed "type:size", size being 2, 3-5, 6-10 or 11+. */
  bySize: Record<string, number>;
}

const MIN_TEMPERATURE = 0.5;
const MAX_TEMPERATURE = 5;

const sizeBucket = (count: number) => (count <= 2 ? '2' : count <= 5 ? '3-5' : count <= 10 ? '6-10' : '11+');

export function temperatureFor(type: QuestionType, optionCount: number, temperatures: Temperatures): number {
  const typeIndex = type === 'choice' ? 0 : type === 'score' ? 1 : 2;
  const value = temperatures.bySize[`${type}:${sizeBucket(optionCount)}`] ?? temperatures.byType[typeIndex] ?? 1;
  return Math.min(MAX_TEMPERATURE, Math.max(MIN_TEMPERATURE, value));
}

export function softmax(logits: number[], temperature: number): number[] {
  const scaled = logits.map((logit) => logit / temperature);
  const max = Math.max(...scaled);
  const exps = scaled.map((value) => Math.exp(value - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((value) => value / sum);
}

const round = (value: number) => Math.round(value * 10000) / 10000;

/** Turns the logits read at an option's markers into probabilities, a verdict and a confidence. */
export function interpret(question: LayaQuestion, logits: number[], temperatures: Temperatures): LayaAnswer {
  const k = logits.length;
  const p = softmax(logits, temperatureFor(question.type, k, temperatures));
  const answer: LayaAnswer = { id: question.id, type: question.type, probabilities: p.map(round), confidence: 1 };
  if (question.type === 'noul') {
    answer.yes = round(p[1] ?? 0);
    answer.confidence = round(Math.max(p[1] ?? 0, 1 - (p[1] ?? 0)));
    return answer;
  }
  const entropy = -p.reduce((sum, value) => sum + (value > 0 ? value * Math.log(value) : 0), 0);
  answer.confidence = k < 2 ? 1 : round(Math.min(1, Math.max(0, 1 - entropy / Math.log(k))));
  if (question.type === 'choice') answer.choiceIndex = p.indexOf(Math.max(...p));
  else answer.score = round(p.reduce((sum, value, i) => sum + i * value, 0));
  return answer;
}

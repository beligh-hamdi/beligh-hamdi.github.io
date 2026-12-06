/** The three kinds of question Laya answers in one pass. */
export type QuestionType = 'choice' | 'score' | 'noul';

export const QUESTION_TYPE_CODES: Record<QuestionType, number> = { choice: 0, score: 1, noul: 2 };

/** One answer option: a key and an optional description the model reads. */
export interface LayaOption {
  key: string;
  description?: string;
}

export interface LayaQuestion {
  id: string;
  type: QuestionType;
  /** What is being asked, in the visitor's words. */
  instructions: string;
  /** choice: the labels. score: the levels, lowest first. noul: ignored (always false / true). */
  options?: LayaOption[];
}

export interface SpecialTokens {
  cls: number;
  sep: number;
  mask: number;
  pad: number;
}

export interface SequenceLimits {
  maxLen: number;
  headMaxLen: number;
  optionMaxTokens: number;
}

export interface BuiltSequence {
  ids: number[];
  /** Position of each option's mask token: the model reads one logit there per option. */
  markerPositions: number[];
  /** The text of each option, in order. */
  optionTexts: string[];
}

const NOUL_FALSE = 'no, the statement does not hold';
const NOUL_TRUE = 'yes, the statement holds';

/** The option lines the model reads: "key: description", "level i: description", or "false: ..." and "true: ...". */
export function renderOptions(question: LayaQuestion): string[] {
  if (question.type === 'noul') return [`false: ${NOUL_FALSE}`, `true: ${NOUL_TRUE}`];
  const options = question.options ?? [];
  if (question.type === 'score') {
    return options.map((option, i) => `level ${i}: ${option.description || option.key}`);
  }
  return options.map((option) => (option.description ? `${option.key}: ${option.description}` : option.key));
}

/** The model's own mask token must never come from user text. */
const clean = (text: string) => text.replace(/\[MASK\]|<mask>/g, ' ');

/**
 * Lays out one question: [CLS] "type question: ..." [SEP] ([MASK] option)* [SEP] state [SEP].
 * The state is cut from its end when the sequence is too long; the question and options never are.
 */
export function buildSequence(
  question: LayaQuestion,
  state: string,
  encode: (text: string) => number[],
  special: SpecialTokens,
  limits: SequenceLimits,
): BuiltSequence {
  const optionTexts = renderOptions(question);
  const optionIds = optionTexts.map((text) => encode(` ${clean(text)}`).slice(0, limits.optionMaxTokens));
  const optionTokens = optionIds.reduce((sum, ids) => sum + ids.length + 1, 0);
  const headBudget = Math.max(8, limits.headMaxLen - optionTokens);
  const head = encode(`${question.type} question: ${clean(question.instructions)}`).slice(0, headBudget);

  const ids: number[] = [special.cls, ...head, special.sep];
  const markerPositions: number[] = [];
  for (const option of optionIds) {
    markerPositions.push(ids.length);
    ids.push(special.mask, ...option);
  }
  ids.push(special.sep);
  const room = Math.max(0, limits.maxLen - ids.length - 1);
  ids.push(...encode(clean(state)).slice(0, room), special.sep);
  return { ids: ids.slice(0, limits.maxLen), markerPositions, optionTexts };
}

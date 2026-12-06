import { describe, expect, it } from 'vitest';
import reducer, {
  appendMedAnswer,
  clearMedChat,
  setMedError,
  setMedStats,
  setMedStatus,
  startMedExchange,
} from './medgemmaSlice';

const initial = reducer(undefined, { type: 'init' });

describe('medgemmaSlice', () => {
  it('starts by checking support with an empty chat', () => {
    expect(initial).toMatchObject({ status: 'checking', messages: [], fileName: null });
  });

  it('adds a question with its pictures and streams the answer into the last message', () => {
    let state = reducer(initial, startMedExchange({ question: 'What is LDL?', images: ['blob:a'] }));
    state = reducer(state, appendMedAnswer('A type of '));
    state = reducer(state, appendMedAnswer('cholesterol.'));
    state = reducer(state, setMedStats({ decodeTokensPerSecond: 9, decodeTokens: 4, prefillTokensPerSecond: 50, prefillTokens: 20, firstTokenSeconds: 1 }));
    expect(state.messages[0]).toMatchObject({ role: 'user', text: 'What is LDL?', images: ['blob:a'] });
    expect(state.messages[1]).toMatchObject({ role: 'assistant', text: 'A type of cholesterol.' });
    expect(state.messages[1].stats?.decodeTokens).toBe(4);
  });

  it('records an error and clears it with the next status', () => {
    let state = reducer(initial, setMedError('wrongFile'));
    expect(state).toMatchObject({ status: 'error', error: 'wrongFile' });
    state = reducer(state, setMedStatus('idle'));
    expect(state.error).toBeNull();
  });

  it('clears the chat', () => {
    const state = reducer(reducer(initial, startMedExchange({ question: 'q', images: [] })), clearMedChat());
    expect(state.messages).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import reducer, {
  appendAnswer,
  clearChat,
  setAnswerStats,
  setAssistantDraft,
  setAssistantError,
  setAssistantOpen,
  setAssistantStatus,
  startExchange,
} from './agentSlice';

const initial = reducer(undefined, { type: 'init' });

describe('agentSlice', () => {
  it('starts closed and checking support', () => {
    expect(initial).toMatchObject({ open: false, status: 'checking', messages: [] });
  });

  it('keeps the draft question', () => {
    expect(reducer(initial, setAssistantDraft('hel')).draft).toBe('hel');
  });

  it('opens and closes', () => {
    expect(reducer(initial, setAssistantOpen(true)).open).toBe(true);
  });

  it('adds a question and streams the answer into the last message', () => {
    let state = reducer(initial, startExchange({ question: 'Hi', sources: [{ title: 'Contact', url: '/contact' }] }));
    state = reducer(state, appendAnswer('Hello'));
    state = reducer(state, appendAnswer(' there'));
    expect(state.messages).toHaveLength(2);
    expect(state.messages[0]).toMatchObject({ role: 'user', text: 'Hi' });
    expect(state.messages[1]).toMatchObject({ role: 'assistant', text: 'Hello there' });
    expect(state.messages[1].sources).toEqual([{ title: 'Contact', url: '/contact' }]);
    expect(state.messages[0].id).not.toBe(state.messages[1].id);
  });

  it('keeps message ids unique across exchanges', () => {
    let state = reducer(initial, startExchange({ question: 'a', sources: [] }));
    state = reducer(state, startExchange({ question: 'b', sources: [] }));
    expect(new Set(state.messages.map((m) => m.id)).size).toBe(4);
  });

  it('records an error and clears it on the next status', () => {
    let state = reducer(initial, setAssistantError('loadFailed'));
    expect(state).toMatchObject({ status: 'error', error: 'loadFailed' });
    state = reducer(state, setAssistantStatus('idle'));
    expect(state.error).toBeNull();
  });

  it('attaches speed stats to the latest answer', () => {
    const stats = { decodeTokensPerSecond: 20, decodeTokens: 10, prefillTokensPerSecond: 100, prefillTokens: 50, firstTokenSeconds: 1 };
    let state = reducer(initial, startExchange({ question: 'a', sources: [] }));
    state = reducer(state, setAnswerStats(stats));
    expect(state.messages[1].stats).toEqual(stats);
    expect(state.messages[0].stats).toBeUndefined();
  });

  it('clears the chat', () => {
    const state = reducer(reducer(initial, startExchange({ question: 'a', sources: [] })), clearChat());
    expect(state.messages).toEqual([]);
  });
});

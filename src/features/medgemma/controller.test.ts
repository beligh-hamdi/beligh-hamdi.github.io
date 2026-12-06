import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { store } from '../../core/store/store';
import { askMedGemma, clearMedGemmaChat, initMedGemma, loadMedGemma, unloadMedGemma } from './controller';
import type { MedAskArgs, MedEngine } from './engine';

let last: MedAskArgs | null = null;
const fake: MedEngine = {
  async load() {},
  async ask(args) {
    last = args;
    args.onText('Hello ');
    args.onText('there.');
    return null;
  },
  async dispose() {},
};

beforeEach(() => {
  last = null;
  window.__MEDGEMMA_ENGINE__ = fake;
});

afterEach(async () => {
  await unloadMedGemma();
  delete window.__MEDGEMMA_ENGINE__;
});

describe('medgemma controller (fake engine)', () => {
  it('waits for the visitor before loading anything', () => {
    initMedGemma();
    expect(store.getState().medgemma.status).toBe('idle');
  });

  it('loads, answers with the safety prompt, and passes pictures along', async () => {
    await loadMedGemma(null);
    expect(store.getState().medgemma.status).toBe('ready');
    const blob = new Blob(['x'], { type: 'image/png' });
    await askMedGemma('What is this?', [{ blob, url: 'blob:test' }]);
    expect(last?.system).toMatch(/never give a diagnosis/i);
    expect(last?.images).toEqual([blob]);
    const { messages, status } = store.getState().medgemma;
    expect(status).toBe('ready');
    expect(messages[1].text).toBe('Hello there.');
    expect(messages[0].images).toEqual(['blob:test']);
  });

  it('keeps earlier turns as history, then forgets them when cleared', async () => {
    await loadMedGemma(null);
    await askMedGemma('first', []);
    await askMedGemma('second', []);
    expect(last?.history.map((turn) => turn.content)).toEqual(['first', 'Hello there.']);
    clearMedGemmaChat();
    await askMedGemma('third', []);
    expect(last?.history).toEqual([]);
  });

  it('rejects a file that is not a .litertlm model when no engine is injected', async () => {
    delete window.__MEDGEMMA_ENGINE__;
    await loadMedGemma(new File(['x'], 'notes.txt'));
    expect(store.getState().medgemma).toMatchObject({ status: 'error', error: 'wrongFile' });
  });

  it('stays on the file step when unloaded while an answer is still generating', async () => {
    let release: () => void = () => {};
    window.__MEDGEMMA_ENGINE__ = {
      async load() {},
      ask: ({ signal }) =>
        new Promise((resolve) => {
          release = () => resolve(null);
          signal.addEventListener('abort', () => setTimeout(release, 20));
        }),
      async dispose() {},
    };
    await loadMedGemma(null);
    const answer = askMedGemma('slow question', []);
    await Promise.resolve();
    expect(store.getState().medgemma.status).toBe('generating');
    await unloadMedGemma();
    await answer;
    expect(store.getState().medgemma).toMatchObject({ status: 'idle', messages: [] });
  });

  it('leaves an unanswered question out of the next prompt history', async () => {
    window.__MEDGEMMA_ENGINE__ = {
      async load() {},
      async ask(args) {
        if (args.text === 'bad') throw new Error('boom');
        last = args;
        return null;
      },
      async dispose() {},
    };
    await loadMedGemma(null);
    await askMedGemma('bad', []);
    expect(store.getState().medgemma.status).toBe('error');
    store.dispatch({ type: 'medgemma/setMedStatus', payload: 'ready' });
    await askMedGemma('good', []);
    expect(last?.history).toEqual([]);
  });

  it('returns to the file step when unloaded', async () => {
    await loadMedGemma(null);
    await unloadMedGemma();
    expect(store.getState().medgemma).toMatchObject({ status: 'idle', fileName: null, messages: [] });
  });
});

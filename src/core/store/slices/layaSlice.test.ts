import { describe, expect, it } from 'vitest';
import reducer, { setLayaError, setLayaModelCached, setLayaProgress, setLayaStatus } from './layaSlice';

describe('layaSlice', () => {
  it('starts by checking support', () => {
    expect(reducer(undefined, { type: 'init' }).status).toBe('checking');
  });

  it('keeps the error only while in the error state', () => {
    const failed = reducer(undefined, setLayaError('downloadFailed'));
    expect(failed).toMatchObject({ status: 'error', error: 'downloadFailed' });
    expect(reducer(failed, setLayaStatus('idle')).error).toBeNull();
  });

  it('tracks the download and the stored model', () => {
    let state = reducer(undefined, setLayaProgress({ loaded: 5, total: 10 }));
    expect(state.progress).toEqual({ loaded: 5, total: 10 });
    state = reducer(state, setLayaModelCached(true));
    expect(state.modelCached).toBe(true);
  });
});

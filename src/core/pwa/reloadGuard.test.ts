import { afterEach, describe, expect, it, vi } from 'vitest';
import { holdReload, reloadIfPending, whenReloadAllowed } from './reloadGuard';

const setVisibility = (state: DocumentVisibilityState) => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  document.dispatchEvent(new Event('visibilitychange'));
};

describe('reloadGuard', () => {
  afterEach(() => vi.restoreAllMocks());

  it('reloads at once when nothing holds it', () => {
    const reload = vi.fn();
    whenReloadAllowed(reload);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('waits for every hold to be released and for the page to be hidden, then reloads once', () => {
    setVisibility('visible');
    const reload = vi.fn();
    const first = holdReload();
    const second = holdReload();
    whenReloadAllowed(reload);
    first();
    first(); // a second release of the same hold is ignored
    expect(reload).not.toHaveBeenCalled();
    second();
    expect(reload).not.toHaveBeenCalled(); // still visible: the visitor may be reading the answer
    setVisibility('hidden');
    expect(reload).toHaveBeenCalledTimes(1);
    setVisibility('visible');
    setVisibility('hidden');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('does not reload a hidden page while new work holds it', () => {
    setVisibility('visible');
    const reload = vi.fn();
    const first = holdReload();
    whenReloadAllowed(reload);
    first();
    const second = holdReload();
    setVisibility('hidden');
    expect(reload).not.toHaveBeenCalled();
    second();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloadIfPending runs a held reload at once', () => {
    const reload = vi.fn();
    const release = holdReload();
    expect(reloadIfPending()).toBe(false);
    whenReloadAllowed(reload);
    expect(reloadIfPending()).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
    release();
    expect(reload).toHaveBeenCalledTimes(1);
  });
});

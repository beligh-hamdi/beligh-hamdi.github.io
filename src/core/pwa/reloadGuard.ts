/**
 * Work that a page reload would destroy (a multi-GB model download, a model loading into the GPU, an answer
 * being written) holds the update reload. An update found meanwhile reloads the page once every hold is
 * released and the visitor has left the tab, so the reload never wipes an answer they are reading.
 */
let holds = 0;
let pending: (() => void) | null = null;

const isVisible = () => typeof document !== 'undefined' && document.visibilityState === 'visible';

/** Runs the pending reload when the page is hidden and nothing holds it. */
function runWhenFree(): void {
  if (!pending || holds > 0) return;
  if (!isVisible()) {
    const run = pending;
    pending = null;
    run();
    return;
  }
  const onChange = () => {
    if (isVisible()) return;
    document.removeEventListener('visibilitychange', onChange);
    runWhenFree(); // checks the holds again: new work may have started meanwhile
  };
  document.addEventListener('visibilitychange', onChange);
}

/** Holds update reloads until the returned function is called (calling it again does nothing). */
export function holdReload(): () => void {
  holds += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds -= 1;
    runWhenFree();
  };
}

/** Runs `reload` now, or once no work holds reloads and the page is hidden. */
export function whenReloadAllowed(reload: () => void): void {
  if (holds === 0) {
    reload();
    return;
  }
  pending = reload;
}

/**
 * Runs a waiting update reload at once, whatever holds it. For work that failed because the page still runs
 * the previous build (its files are gone from the server): the reload is the fix. Returns whether it reloaded.
 */
export function reloadIfPending(): boolean {
  if (!pending) return false;
  const run = pending;
  pending = null;
  run();
  return true;
}

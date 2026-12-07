import { store } from '../../core/store/store';
import { setLayaError, setLayaModelCached, setLayaProgress, setLayaStatus } from '../../core/store/slices/layaSlice';
import type { AssistantErrorKey } from '../../core/store/slices/agentSlice';
import { AssistantError, isCacheSupported } from '../agent/modelStore';
import { LAYA } from '../../data/tools/laya';
import { createOrtLayaEngine, getInjectedLayaEngine, type LayaEngineLike } from './engine';
import { downloadLaya, isLayaCached, openLayaFiles, removeLaya } from './modelStore';
import type { LayaAnswer } from './postprocess';
import type { LayaQuestion } from './sequence';

let engine: LayaEngineLike | null = null;
let currentRun: AbortController | null = null;
/** The last run's cleanup: a new run or a delete waits for it, so an aborted download cannot remove the next one's files. */
let settling: Promise<void> = Promise.resolve();

const errorKey = (error: unknown): AssistantErrorKey => (error instanceof AssistantError ? error.code : 'loadFailed');
const supported = () => typeof WebAssembly !== 'undefined' && isCacheSupported();

/** Decides the first state of the page: unsupported, or idle (maybe with the model already stored). */
export async function initLaya(): Promise<void> {
  const { dispatch } = store;
  // A run may be in flight when the visitor comes back to the page; do not reset its state.
  const { status } = store.getState().laya;
  if (engine || currentRun || (status !== 'checking' && status !== 'idle')) return;
  if (getInjectedLayaEngine()) {
    dispatch(setLayaStatus('idle'));
    return;
  }
  if (!supported()) {
    dispatch(setLayaStatus('unsupported'));
    return;
  }
  dispatch(setLayaModelCached(await isLayaCached()));
  dispatch(setLayaStatus('idle'));
}

/** Downloads the model once (if needed), loads it, and makes the page ready. */
export async function startLaya(): Promise<void> {
  if (currentRun || engine) return;
  const run = new AbortController();
  currentRun = run;
  const work = runStart(run);
  settling = work.catch(() => undefined);
  await work;
}

async function runStart(run: AbortController): Promise<void> {
  const { dispatch } = store;
  const previous = settling;
  let candidate: LayaEngineLike | null = null;
  try {
    // Show progress at once, even when this run has to wait for an aborted one to finish.
    dispatch(setLayaStatus('loading'));
    await previous;
    if (run.signal.aborted) return;
    const injected = getInjectedLayaEngine();
    candidate = injected ?? createOrtLayaEngine();
    let files: Record<string, ArrayBuffer> | null = null;
    if (!injected) {
      if (!(await isLayaCached())) {
        dispatch(setLayaStatus('downloading'));
        dispatch(setLayaProgress({ loaded: 0, total: LAYA.files.reduce((sum, file) => sum + file.size, 0) }));
        await downloadLaya((loaded, total) => dispatch(setLayaProgress({ loaded, total })), run.signal);
        dispatch(setLayaModelCached(true));
      }
      files = await openLayaFiles();
    }
    if (run.signal.aborted) return;
    dispatch(setLayaProgress(null));
    dispatch(setLayaStatus('loading'));
    await candidate.load(files);
    if (run.signal.aborted) {
      await candidate.dispose();
      return;
    }
    engine = candidate;
    candidate = null;
    dispatch(setLayaStatus('ready'));
  } catch (error) {
    // A half-loaded model (the encoder alone is about 500 MB) must not stay in memory.
    await candidate?.dispose().catch(() => undefined);
    candidate = null;
    if (run.signal.aborted) return;
    dispatch(setLayaProgress(null));
    dispatch(setLayaError(errorKey(error)));
  } finally {
    if (candidate && run.signal.aborted) await candidate.dispose().catch(() => undefined);
    if (currentRun === run) currentRun = null;
  }
}

/** Aborts the run in flight: its download keeps nothing, and the model it was loading is freed when the load ends. */
function abortRun(): void {
  currentRun?.abort();
  currentRun = null;
  store.dispatch(setLayaProgress(null));
}

/** Cancels a download or a load; a download keeps nothing. */
export function stopLaya(): void {
  abortRun();
  store.dispatch(setLayaStatus('idle'));
}

export const retryLaya = () => startLaya();

export interface JudgeOutcome {
  answers: LayaAnswer[];
  seconds: number;
}

/** Answers every question about a text, on the device. */
export async function judgeText(state: string, questions: LayaQuestion[]): Promise<JudgeOutcome> {
  if (!engine) throw new Error('The model is not loaded.');
  const started = performance.now();
  const answers = await engine.judge(state, questions);
  return { answers, seconds: (performance.now() - started) / 1000 };
}

/**
 * Frees the model's memory and returns to the start screen (the stored files stay). A download or a load in
 * progress is cancelled first, so the model cannot become ready again once the run ends.
 */
export async function unloadLaya(): Promise<void> {
  abortRun();
  const current = engine;
  engine = null;
  await current?.dispose();
  store.dispatch(setLayaStatus('idle'));
}

/** Deletes the stored model files. */
export async function removeLayaModel(): Promise<void> {
  // Cancel first: waiting for the run alone would wait for its whole download.
  await unloadLaya();
  // A cancelled run cleans up after itself; wait for it so it cannot write after the delete.
  await settling;
  await removeLaya();
  store.dispatch(setLayaModelCached(false));
}

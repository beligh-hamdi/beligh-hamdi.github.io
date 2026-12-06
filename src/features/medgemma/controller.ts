import { store } from '../../core/store/store';
import {
  appendMedAnswer,
  clearMedChat,
  setMedError,
  setMedFile,
  setMedStats,
  setMedStatus,
  startMedExchange,
} from '../../core/store/slices/medgemmaSlice';
import { getMedGemmaPrompt, MEDGEMMA_MODEL } from '../../data/tools/medgemma';
import { isWebGpuAvailable } from '../agent/engine';
import { createLiteRtMedEngine, getInjectedMedEngine, type MedEngine } from './engine';

let engine: MedEngine | null = null;
let currentRun: AbortController | null = null;
/** The answer being generated, so unloading can wait for it to stop before freeing the engine. */
let pending: Promise<void> | null = null;

/** Decides the first state: unsupported, or idle (waiting for the visitor's model file). */
export function initMedGemma(): void {
  const { dispatch, getState } = store;
  const { status } = getState().medgemma;
  if (engine || currentRun || (status !== 'checking' && status !== 'idle')) return;
  dispatch(setMedStatus(getInjectedMedEngine() || isWebGpuAvailable() ? 'idle' : 'unsupported'));
}

/** Loads the model from a .litertlm file the visitor downloaded (the Hugging Face repo needs a login). */
export async function loadMedGemma(file: File | null): Promise<void> {
  const { dispatch } = store;
  if (engine || currentRun) return;
  const injected = getInjectedMedEngine();
  if (!injected && !file?.name.toLowerCase().endsWith('.litertlm')) {
    dispatch(setMedError('wrongFile'));
    return;
  }
  const loadRun = new AbortController();
  currentRun = loadRun;
  dispatch(setMedStatus('loading'));
  try {
    const candidate = injected ?? createLiteRtMedEngine();
    await candidate.load(file);
    engine = candidate;
    dispatch(setMedFile(file?.name ?? MEDGEMMA_MODEL.fileName));
    dispatch(setMedStatus('ready'));
  } catch {
    dispatch(setMedError('loadFailed'));
  } finally {
    if (currentRun === loadRun) currentRun = null;
  }
}

/** Answers a question, optionally about pictures, and streams the text into the store. */
export async function askMedGemma(question: string, images: { blob: Blob; url: string }[]): Promise<void> {
  const { getState } = store;
  if (!engine || !question.trim() || getState().medgemma.status === 'generating') return;
  pending = generate(engine, question.trim(), images);
  await pending;
}

/** Earlier question/answer pairs that were answered, as text (a failed or stopped turn is left out). */
function answeredHistory() {
  const { messages } = store.getState().medgemma;
  const turns: { role: 'user' | 'assistant'; content: string }[] = [];
  for (let i = 0; i + 1 < messages.length; i += 2) {
    if (messages[i + 1].text) {
      turns.push({ role: 'user', content: messages[i].text }, { role: 'assistant', content: messages[i + 1].text });
    }
  }
  return turns.slice(-MEDGEMMA_MODEL.historyTurns * 2);
}

async function generate(active: MedEngine, text: string, images: { blob: Blob; url: string }[]): Promise<void> {
  const { dispatch, getState } = store;
  const { language } = getState().preferences;
  const history = answeredHistory();
  const run = new AbortController();
  currentRun = run;
  dispatch(startMedExchange({ question: text, images: images.map((image) => image.url) }));
  dispatch(setMedStatus('generating'));
  try {
    const stats = await active.ask({
      system: getMedGemmaPrompt(language),
      history,
      text,
      images: images.map((image) => image.blob).slice(0, MEDGEMMA_MODEL.maxNumImages),
      onText: (chunk) => dispatch(appendMedAnswer(chunk)),
      signal: run.signal,
    });
    // The model may have been unloaded while this answer was stopping; do not revive the chat.
    if (engine !== active) return;
    if (stats) dispatch(setMedStats(stats));
    dispatch(setMedStatus('ready'));
  } catch {
    if (engine === active) dispatch(setMedError('generateFailed'));
  } finally {
    if (currentRun === run) currentRun = null;
  }
}

export function stopMedGemma(): void {
  currentRun?.abort();
}

/** Back to chat after an answer failed, or to the file step after a load failed. */
export function recoverMedGemma(): void {
  store.dispatch(setMedStatus(engine ? 'ready' : 'idle'));
}

export function clearMedGemmaChat(): void {
  store.dispatch(clearMedChat());
}

/** Frees the model's memory and returns to the file step. */
export async function unloadMedGemma(): Promise<void> {
  const { dispatch } = store;
  stopMedGemma();
  const active = engine;
  engine = null; // from here on a stopping answer no longer updates the page
  await pending?.catch(() => undefined);
  await active?.dispose().catch(() => undefined);
  dispatch(clearMedChat());
  dispatch(setMedFile(null));
  dispatch(setMedStatus('idle'));
}

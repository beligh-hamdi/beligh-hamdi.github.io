import { store } from '../../core/store/store';
import {
  appendAnswer,
  clearChat,
  setAnswerStats,
  setAssistantError,
  setAssistantStatus,
  setDownloadProgress,
  setModelCached,
  setModelSize,
  startExchange,
  type AssistantErrorKey,
} from '../../core/store/slices/agentSlice';
import { holdReload, reloadIfPending } from '../../core/pwa/reloadGuard';
import { ASSISTANT_MODEL, ASSISTANT_RETRIEVAL, ASSISTANT_TOOL_NAMES, DEFAULT_ASSISTANT_MODEL } from '../../data/tools/assistant';
import { searchSite } from '../../data/search/siteIndex';
import { getProfile } from '../../data/core/profile';
import { WEBMCP_TOOLS } from '../../data/core/webmcp';
import { navigateToAction, setPreferencesAction } from './actions';
import { deviceModelId } from './deviceModels';
import {
  createLiteRtEngine,
  getInjectedEngine,
  isWebGpuAvailable,
  type AssistantEngine,
  type AssistantTool,
  type HistoryTurn,
} from './engine';
import {
  AssistantError,
  deleteModel,
  downloadModel,
  isCacheSupported,
  isModelCached,
  KEEP_PARTIAL_DOWNLOAD,
  openCachedModel,
  readModelRecord,
  resolveModelDownload,
} from './modelStore';
import { buildSystemPrompt, buildUserMessage, getPageContext, sourcesFor } from './prompt';

let engine: AssistantEngine | null = null;
/** A start (download and load) in progress, and the promise that settles when it has fully wound down. */
let startRun: { controller: AbortController; done: Promise<void> } | null = null;
/** An answer in progress. */
let askRun: { controller: AbortController; done: Promise<void> } | null = null;
/** The previous model being released; a new start waits for it so two models never share the GPU. */
let disposing: Promise<void> | null = null;
/** The model the visitor last asked to start, so Retry repeats that choice. */
let lastModelId: string | null = null;

const errorKey = (error: unknown): AssistantErrorKey =>
  error instanceof AssistantError ? error.code : 'loadFailed';

/** The underlying cause in the browser's words ("TypeError: Load failed", "HTTP 403"), if there is one. */
const errorDetail = (error: unknown): string | null => {
  const cause = error instanceof AssistantError ? error.cause : error;
  if (cause instanceof Error) return cause.name === 'Error' ? cause.message : `${cause.name}: ${cause.message}`;
  return cause === undefined || cause === null ? null : String(cause);
};

/**
 * A marker kept in localStorage while the model loads. Loading needs GBs of memory; on a phone the browser can
 * kill the page and reload it. A marker still there at the next start means that happened, so the model is not
 * started again by itself (it would crash the page in a loop) and the visitor is told why.
 */
const loadMarker = {
  /** True while this page is loading the model. */
  active: false,
  set() {
    loadMarker.active = true;
    try {
      localStorage.setItem(ASSISTANT_MODEL.loadingKey, String(Date.now()));
    } catch {
      /* storage unavailable: no crash detection */
    }
  },
  clear() {
    loadMarker.active = false;
    try {
      localStorage.removeItem(ASSISTANT_MODEL.loadingKey);
    } catch {
      /* storage unavailable */
    }
  },
  /** Reads and removes the marker. */
  take(): boolean {
    try {
      const found = localStorage.getItem(ASSISTANT_MODEL.loadingKey) !== null;
      if (found) localStorage.removeItem(ASSISTANT_MODEL.loadingKey);
      return found;
    } catch {
      return false;
    }
  },
};
/** Read once when the app starts (React may run the init effect twice in development). */
let crashedAtBoot = loadMarker.take();
if (typeof window !== 'undefined') {
  // Closing or leaving the page while the model loads is not a crash.
  window.addEventListener('pagehide', (event) => {
    if (!loadMarker.active) return;
    try {
      localStorage.removeItem(ASSISTANT_MODEL.loadingKey);
    } catch {
      /* storage unavailable */
    }
    if (!event.persisted) loadMarker.active = false;
  });
  // Back from the back/forward cache with the load still running: watch it again.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && loadMarker.active) loadMarker.set();
  });
}

/** Decides the first state of the panel: unsupported, needs a download, or ready to start. */
export async function initAssistant(): Promise<void> {
  const { dispatch } = store;
  const crashed = crashedAtBoot;
  if (getInjectedEngine()) {
    if (crashed) {
      dispatch(setModelCached(true));
      dispatch(setAssistantError('outOfMemory'));
      return;
    }
    dispatch(setAssistantStatus('idle'));
    return;
  }
  if (!isWebGpuAvailable() || !isCacheSupported()) {
    dispatch(setAssistantStatus('unsupported'));
    return;
  }
  const record = readModelRecord();
  if (record?.size) dispatch(setModelSize(record.size));
  const cached = await isModelCached();
  dispatch(setModelCached(cached));
  if (cached && crashed) {
    dispatch(setAssistantError('outOfMemory'));
    return;
  }
  dispatch(setAssistantStatus('idle'));
}

/**
 * Downloads the chosen model if it is not stored yet, then loads it. Without an id it uses the model
 * already stored, or the default one. Resolves when the assistant is ready.
 */
export async function startAssistant(modelId?: string): Promise<void> {
  if (startRun && !startRun.controller.signal.aborted) return; // a start is already in progress
  if (startRun) await startRun.done; // a cancelled start is still winding down
  if (disposing) await disposing;
  if (engine) {
    store.dispatch(setAssistantStatus('ready'));
    return;
  }
  if (startRun) return; // another caller started while this one waited
  const controller = new AbortController();
  const done = runStart(modelId, controller.signal);
  startRun = { controller, done };
  try {
    await done;
  } finally {
    if (startRun?.done === done) startRun = null;
  }
}

async function runStart(modelId: string | undefined, signal: AbortSignal): Promise<void> {
  const { dispatch } = store;
  // On iPhone and iPad a model too large for the device (even one downloaded earlier) is replaced by the small one.
  const wanted = deviceModelId(modelId ?? lastModelId ?? readModelRecord()?.id ?? DEFAULT_ASSISTANT_MODEL.id);
  lastModelId = wanted;
  const release = holdReload();
  try {
    const injected = getInjectedEngine();
    let model: Blob | null = null;
    if (!injected) {
      if (!(await isModelCached(wanted))) {
        dispatch(setAssistantStatus('downloading'));
        dispatch(setDownloadProgress({ loaded: 0, total: 0 }));
        const target = await resolveModelDownload(wanted, signal);
        if (target.size) dispatch(setModelSize(target.size));
        await downloadModel(
          target,
          (loaded, total) => {
            dispatch(setDownloadProgress({ loaded, total }));
            if (total) dispatch(setModelSize(total));
          },
          signal,
        );
        dispatch(setModelCached(true));
      }
      dispatch(setDownloadProgress(null));
      dispatch(setAssistantStatus('loading'));
      loadMarker.set(); // reading the file out of the cache needs memory too
      model = await openCachedModel();
      if (signal.aborted) {
        dispatch(setAssistantStatus('idle'));
        return;
      }
    } else {
      dispatch(setAssistantStatus('loading'));
    }
    const candidate = injected ?? createLiteRtEngine();
    loadMarker.set();
    try {
      await candidate.load(model, wanted);
    } catch (error) {
      throw new AssistantError('loadFailed', error);
    } finally {
      loadMarker.clear();
    }
    if (signal.aborted) {
      // The visitor left the page while the model was loading: release it right away.
      await candidate.dispose().catch(() => undefined);
      dispatch(setAssistantStatus('idle'));
      return;
    }
    engine = candidate;
    crashedAtBoot = false;
    dispatch(setModelCached(true));
    dispatch(setAssistantStatus('ready'));
  } catch (error) {
    dispatch(setDownloadProgress(null));
    if (signal.aborted) {
      dispatch(setModelSize(readModelRecord()?.size || null));
      dispatch(setAssistantStatus('idle'));
      return;
    }
    // A deploy happened while this page kept the old build: its runtime files may be gone. Reload instead.
    if (reloadIfPending()) return;
    dispatch(setAssistantError({ key: errorKey(error), detail: errorDetail(error) }));
  } finally {
    loadMarker.clear();
    release();
  }
}

function buildTools(navigate: (to: string) => void): AssistantTool[] {
  return WEBMCP_TOOLS.filter((tool) => ASSISTANT_TOOL_NAMES.includes(tool.name)).map((tool) => ({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema as Record<string, unknown>,
    execute: (input) =>
      tool.name === 'navigate_to' ? navigateToAction(input, navigate) : setPreferencesAction(input),
  }));
}

/** Answers a question from the site's content, streaming the text into the store. */
export async function askAssistant(question: string, pathname: string, navigate: (to: string) => void): Promise<void> {
  const { dispatch, getState } = store;
  const trimmed = question.trim();
  if (!engine || !trimmed || getState().agent.status === 'generating') return;

  const { language } = getState().preferences;
  const page = getPageContext(pathname);
  const chunks = searchSite(trimmed, language, {
    limit: ASSISTANT_RETRIEVAL.limit,
    preferUrl: page.kind === 'other' || page.kind === 'blog' ? undefined : page.url,
  });
  const history: HistoryTurn[] = getState()
    .agent.messages.filter((message) => message.text)
    .slice(-ASSISTANT_RETRIEVAL.historyTurns * 2)
    .map((message) => ({ role: message.role, content: message.text }));

  dispatch(startExchange({ question: trimmed, sources: sourcesFor(chunks) }));
  dispatch(setAssistantStatus('generating'));
  const current = engine;
  const controller = new AbortController();
  const done = runAsk(current, controller.signal, { language, trimmed, chunks, page, history, navigate });
  askRun = { controller, done };
  try {
    await done;
  } finally {
    if (askRun?.done === done) askRun = null;
  }
}

async function runAsk(
  current: AssistantEngine,
  signal: AbortSignal,
  input: {
    language: ReturnType<typeof store.getState>['preferences']['language'];
    trimmed: string;
    chunks: ReturnType<typeof searchSite>;
    page: ReturnType<typeof getPageContext>;
    history: HistoryTurn[];
    navigate: (to: string) => void;
  },
): Promise<void> {
  const { dispatch } = store;
  const { language, trimmed, chunks, page, history, navigate } = input;
  const release = holdReload();
  try {
    const stats = await current.ask({
      system: buildSystemPrompt(language, getProfile(language).fullName),
      history,
      userMessage: buildUserMessage(language, trimmed, chunks, page),
      tools: buildTools(navigate),
      onText: (text) => dispatch(appendAnswer(text)),
      signal,
    });
    // The model was unloaded while it answered (the visitor left the page): unloadAssistant sets the status.
    if (engine !== current) return;
    if (stats) dispatch(setAnswerStats(stats));
    dispatch(setAssistantStatus('ready'));
  } catch {
    if (engine !== current) return;
    dispatch(setAssistantError('generateFailed'));
  } finally {
    release();
  }
}

/** After an error: go back to chat if the model is loaded, otherwise start again. */
export async function retryAssistant(): Promise<void> {
  if (engine) {
    store.dispatch(setAssistantStatus('ready'));
    return;
  }
  await startAssistant();
}

/** Cancels a download or a running answer. */
export function stopAssistant(): void {
  startRun?.controller.abort();
  askRun?.controller.abort();
}

/**
 * Frees the memory and GPU the loaded model uses, but keeps the downloaded file, so the next start skips the
 * download. Called when the visitor leaves the assistant page. A download in progress is cancelled.
 */
export async function unloadAssistant(): Promise<void> {
  const { dispatch, getState } = store;
  // A start in progress is cancelled (a download keeps its parts to resume); its own abort path returns the panel
  // to idle once it has wound down.
  startRun?.controller.abort(KEEP_PARTIAL_DOWNLOAD);
  const loaded = engine;
  engine = null;
  // An answer in progress is allowed to finish (the assistant's navigate_to tool opens a page mid-answer).
  const answering = askRun?.done;
  const settle = () => {
    const { status } = getState().agent;
    if (status === 'ready' || status === 'generating') dispatch(setAssistantStatus('idle'));
  };
  if (!answering) settle(); // before the dispose, so nothing can use the panel while the model is released
  const previous = disposing;
  const release = (async () => {
    if (previous) await previous; // an earlier unload still releasing its model
    if (answering) await answering;
    if (loaded) await loaded.dispose().catch(() => undefined);
  })();
  disposing = release;
  try {
    await release;
  } finally {
    if (disposing === release) disposing = null;
  }
  if (answering && disposing === null) settle();
}

export async function removeAssistantModel(): Promise<void> {
  const { dispatch } = store;
  const starting = startRun?.done;
  stopAssistant();
  await unloadAssistant();
  if (starting) await starting; // a cancelled download must not write its file after the delete
  await deleteModel();
  lastModelId = null;
  crashedAtBoot = false;
  dispatch(setModelCached(false));
  dispatch(setModelSize(null));
  dispatch(clearChat());
  dispatch(setAssistantStatus('idle'));
}

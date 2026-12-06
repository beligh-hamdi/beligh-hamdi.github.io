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
import { ASSISTANT_RETRIEVAL, ASSISTANT_TOOL_NAMES, DEFAULT_ASSISTANT_MODEL } from '../../data/tools/assistant';
import { searchSite } from '../../data/search/siteIndex';
import { getProfile } from '../../data/core/profile';
import { WEBMCP_TOOLS } from '../../data/core/webmcp';
import { navigateToAction, setPreferencesAction } from './actions';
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
  openCachedModel,
  readModelRecord,
  resolveModelDownload,
} from './modelStore';
import { buildSystemPrompt, buildUserMessage, getPageContext, sourcesFor } from './prompt';

let engine: AssistantEngine | null = null;
let currentRun: AbortController | null = null;
/** The model the visitor last asked to start, so Retry repeats that choice. */
let lastModelId: string | null = null;

const errorKey = (error: unknown): AssistantErrorKey =>
  error instanceof AssistantError ? error.code : 'loadFailed';

/** Decides the first state of the panel: unsupported, needs a download, or ready to start. */
export async function initAssistant(): Promise<void> {
  const { dispatch } = store;
  if (getInjectedEngine()) {
    dispatch(setAssistantStatus('idle'));
    return;
  }
  if (!isWebGpuAvailable() || !isCacheSupported()) {
    dispatch(setAssistantStatus('unsupported'));
    return;
  }
  const record = readModelRecord();
  if (record?.size) dispatch(setModelSize(record.size));
  dispatch(setModelCached(await isModelCached()));
  dispatch(setAssistantStatus('idle'));
}

/**
 * Downloads the chosen model if it is not stored yet, then loads it. Without an id it uses the model
 * already stored, or the default one. Resolves when the assistant is ready.
 */
export async function startAssistant(modelId?: string): Promise<void> {
  const { dispatch } = store;
  if (engine) {
    dispatch(setAssistantStatus('ready'));
    return;
  }
  if (currentRun) return; // a start is already in progress
  currentRun = new AbortController();
  const { signal } = currentRun;
  const wanted = modelId ?? lastModelId ?? readModelRecord()?.id ?? DEFAULT_ASSISTANT_MODEL.id;
  lastModelId = wanted;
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
      model = await openCachedModel();
    } else {
      dispatch(setAssistantStatus('loading'));
    }
    const candidate = injected ?? createLiteRtEngine();
    try {
      await candidate.load(model, wanted);
    } catch (error) {
      throw new AssistantError('loadFailed', error);
    }
    engine = candidate;
    dispatch(setAssistantStatus('ready'));
  } catch (error) {
    dispatch(setDownloadProgress(null));
    if (signal.aborted) {
      dispatch(setModelSize(readModelRecord()?.size || null));
      dispatch(setAssistantStatus('idle'));
      return;
    }
    dispatch(setAssistantError(errorKey(error)));
  } finally {
    currentRun = null;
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
  currentRun = new AbortController();
  try {
    const stats = await engine.ask({
      system: buildSystemPrompt(language, getProfile(language).fullName),
      history,
      userMessage: buildUserMessage(language, trimmed, chunks, page),
      tools: buildTools(navigate),
      onText: (text) => dispatch(appendAnswer(text)),
      signal: currentRun.signal,
    });
    if (stats) dispatch(setAnswerStats(stats));
    dispatch(setAssistantStatus('ready'));
  } catch {
    dispatch(setAssistantError('generateFailed'));
  } finally {
    currentRun = null;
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
  currentRun?.abort();
}

export async function removeAssistantModel(): Promise<void> {
  const { dispatch } = store;
  stopAssistant();
  await engine?.dispose().catch(() => undefined);
  engine = null;
  await deleteModel();
  lastModelId = null;
  dispatch(setModelCached(false));
  dispatch(setModelSize(null));
  dispatch(clearChat());
  dispatch(setAssistantStatus('idle'));
}

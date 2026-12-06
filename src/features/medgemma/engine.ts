import { MEDGEMMA_MODEL } from '../../data/tools/medgemma';
import type { AnswerStats, HistoryTurn } from '../agent/engine';

export interface MedAskArgs {
  system: string;
  history: HistoryTurn[];
  text: string;
  images: Blob[];
  onText: (text: string) => void;
  signal: AbortSignal;
}

/** The part of MedGemma 2 the page depends on (a mock replaces it in tests). */
export interface MedEngine {
  /** Loads the model from a file the visitor chose; `model` is null when no file is needed (tests). */
  load(model: Blob | null): Promise<void>;
  ask(args: MedAskArgs): Promise<AnswerStats | null>;
  dispose(): Promise<void>;
}

declare global {
  interface Window {
    /** Test seam: when set, the MedGemma page uses this engine and skips the model file. */
    __MEDGEMMA_ENGINE__?: MedEngine;
  }
}

export const getInjectedMedEngine = (): MedEngine | null =>
  typeof window === 'undefined' ? null : (window.__MEDGEMMA_ENGINE__ ?? null);

/** MedGemma 2 E4B in the browser through LiteRT-LM (imported lazily, only after the visitor loads a file). */
export function createLiteRtMedEngine(): MedEngine {
  type LiteRt = typeof import('@litert-lm/core');
  let lib: LiteRt | null = null;
  let engine: Awaited<ReturnType<LiteRt['Engine']['create']>> | null = null;

  return {
    async load(model) {
      if (!model) throw new Error('A model file is required.');
      lib = await import('@litert-lm/core');
      engine = await lib.Engine.create({
        model,
        visionBackend: lib.Backend.GPU,
        mainExecutorSettings: {
          maxNumTokens: MEDGEMMA_MODEL.maxNumTokens,
          maxNumImages: MEDGEMMA_MODEL.maxNumImages,
        },
      });
    },

    async ask({ system, history, text, images, onText, signal }) {
      if (!lib || !engine) throw new Error('The model is not loaded.');
      // A fresh conversation per question keeps the context small and survives cancellation.
      const chat = new lib.AutoToolChat({
        engine,
        config: { preface: { messages: [{ role: 'system', content: system }, ...history] } },
        tools: [],
      });
      const onAbort = () => chat.cancel();
      signal.addEventListener('abort', onAbort);
      let stats: AnswerStats | null = null;
      try {
        const message = images.length
          ? {
              role: 'user' as const,
              content: [{ type: 'text' as const, text }, ...images.map((data) => ({ type: 'image' as const, data }))],
            }
          : text;
        const reader = chat.sendMessageStreaming(message).getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          const parts = Array.isArray(value?.content) ? value.content : [];
          for (const part of parts) {
            if (part.type === 'text' && typeof part.text === 'string') onText(part.text);
          }
        }
        if (!signal.aborted) {
          const info = await chat.getBenchmarkInfo().catch(() => null);
          if (info && info.lastDecodeTokenCount > 0) {
            stats = {
              decodeTokensPerSecond: info.lastDecodeTokensPerSecond,
              decodeTokens: info.lastDecodeTokenCount,
              prefillTokensPerSecond: info.lastPrefillTokensPerSecond,
              prefillTokens: info.lastPrefillTokenCount,
              firstTokenSeconds: info.timeToFirstTokenInSecond,
            };
          }
        }
      } catch (error) {
        if (!signal.aborted) throw error;
      } finally {
        signal.removeEventListener('abort', onAbort);
        await chat.delete().catch(() => undefined);
      }
      return stats;
    },

    async dispose() {
      await engine?.delete();
      engine = null;
    },
  };
}

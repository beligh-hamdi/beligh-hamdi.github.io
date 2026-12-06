import type { JsonValue } from '@litert-lm/core';
import { ASSISTANT_MODEL } from '../../data/tools/assistant';

export interface AssistantTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (input: Record<string, unknown>) => unknown;
}

export interface HistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

/** Speed numbers the model measured for one answer. */
export interface AnswerStats {
  decodeTokensPerSecond: number;
  decodeTokens: number;
  prefillTokensPerSecond: number;
  prefillTokens: number;
  firstTokenSeconds: number;
}

export interface AskArgs {
  system: string;
  history: HistoryTurn[];
  userMessage: string;
  tools: AssistantTool[];
  onText: (text: string) => void;
  signal: AbortSignal;
}

/** The part of the on-device model the UI depends on (a mock replaces it in tests). */
export interface AssistantEngine {
  /** Loads the model; `model` is null when the implementation needs no model file (tests). */
  load(model: Blob | null, modelId: string): Promise<void>;
  /** Streams the answer through `onText`; resolves with speed numbers when the model reports them. */
  ask(args: AskArgs): Promise<AnswerStats | null>;
  dispose(): Promise<void>;
}

declare global {
  interface Window {
    /** Test seam: when set, the assistant uses this engine and skips the model download. */
    __ASSISTANT_ENGINE__?: AssistantEngine;
  }
}

export const getInjectedEngine = (): AssistantEngine | null =>
  typeof window === 'undefined' ? null : (window.__ASSISTANT_ENGINE__ ?? null);

export const isWebGpuAvailable = () =>
  typeof navigator !== 'undefined' && Boolean((navigator as Navigator & { gpu?: unknown }).gpu);

/** LiteRT-LM (Gemma 4) in the browser. The library is imported lazily, only after the visitor opts in. */
export function createLiteRtEngine(): AssistantEngine {
  type LiteRt = typeof import('@litert-lm/core');
  let lib: LiteRt | null = null;
  let engine: Awaited<ReturnType<LiteRt['Engine']['create']>> | null = null;

  return {
    async load(model) {
      if (!model) throw new Error('A model file is required.');
      lib = await import('@litert-lm/core');
      engine = await lib.Engine.create({
        model,
        mainExecutorSettings: { maxNumTokens: ASSISTANT_MODEL.maxNumTokens },
      });
    },

    async ask({ system, history, userMessage, tools, onText, signal }) {
      if (!lib || !engine) throw new Error('The model is not loaded.');
      // A fresh conversation per question keeps the context small and survives cancellation.
      const chat = new lib.AutoToolChat({
        engine,
        config: {
          preface: {
            messages: [{ role: 'system', content: system }, ...history],
          },
        },
        tools: tools.map((tool) => ({
          name: tool.name,
          description: tool.description,
          inputSchema: tool.inputSchema as never,
          execute: async (args) => (await tool.execute(args)) as JsonValue,
        })),
      });
      const onAbort = () => chat.cancel();
      signal.addEventListener('abort', onAbort);
      let stats: AnswerStats | null = null;
      try {
        const reader = chat.sendMessageStreaming(userMessage).getReader();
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

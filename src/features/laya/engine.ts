import { LAYA, LAYA_TEMPERATURES } from '../../data/tools/laya';
import { interpret, type LayaAnswer, type Temperatures } from './postprocess';
import { buildSequence, QUESTION_TYPE_CODES, type LayaQuestion, type SequenceLimits, type SpecialTokens } from './sequence';

/** The part of Laya the page depends on (a mock replaces it in tests). */
export interface LayaEngineLike {
  /** Loads the model from its stored files (null for engines that need none). */
  load(files: Record<string, ArrayBuffer> | null): Promise<void>;
  /** Answers every question about one text, each in a single forward pass. */
  judge(state: string, questions: LayaQuestion[]): Promise<LayaAnswer[]>;
  dispose(): Promise<void>;
}

declare global {
  interface Window {
    /** Test seam: when set, the judge page uses this engine and skips the model download. */
    __LAYA_ENGINE__?: LayaEngineLike;
  }
}

export const getInjectedLayaEngine = (): LayaEngineLike | null =>
  typeof window === 'undefined' ? null : (window.__LAYA_ENGINE__ ?? null);

interface LayaConfig {
  max_len?: number;
  head_max_len?: number;
  temperature?: number[];
  temperature_by_options?: Record<string, number>;
}

/** Laya (mmBERT encoder + decision head, int8) through ONNX Runtime Web on WebAssembly. Imported only after the visitor opts in. */
export function createOrtLayaEngine(): LayaEngineLike {
  type Ort = typeof import('onnxruntime-web/wasm');
  type Session = Awaited<ReturnType<Ort['InferenceSession']['create']>>;
  type Tokenizer = import('@huggingface/tokenizers').Tokenizer;
  let ort: Ort | null = null;
  let encoder: Session | null = null;
  let head: Session | null = null;
  let tokenizer: Tokenizer | null = null;
  let special: SpecialTokens | null = null;
  let limits: SequenceLimits = { ...LAYA.limits };
  let temperatures: Temperatures = LAYA_TEMPERATURES;

  const text = (buffer: ArrayBuffer) => new TextDecoder().decode(buffer);

  return {
    async load(files) {
      if (!files) throw new Error('The model files are required.');
      const [runtime, { Tokenizer }, wasm] = await Promise.all([
        import('onnxruntime-web/wasm'),
        import('@huggingface/tokenizers'),
        import('onnxruntime-web/ort-wasm-simd-threaded.wasm?url'),
      ]);
      ort = runtime;
      ort.env.wasm.wasmPaths = { wasm: wasm.default };
      // Threads need cross-origin isolation (SharedArrayBuffer); without it one thread is the safe choice.
      ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;

      tokenizer = new Tokenizer(JSON.parse(text(files['tokenizer.json'])), JSON.parse(text(files['tokenizer_config.json'])));
      const id = (token: string) => tokenizer!.token_to_id(token);
      const ids = { cls: id('<bos>'), sep: id('<eos>'), mask: id('<mask>'), pad: id('<pad>') };
      if (Object.values(ids).some((value) => value === undefined)) throw new Error('The tokenizer lacks a special token.');
      special = ids as SpecialTokens;

      const config = JSON.parse(text(files['rl_agent_config.json'])) as LayaConfig;
      limits = { ...LAYA.limits, maxLen: config.max_len ?? LAYA.limits.maxLen, headMaxLen: config.head_max_len ?? LAYA.limits.headMaxLen };
      temperatures = {
        byType: config.temperature ?? LAYA_TEMPERATURES.byType,
        bySize: config.temperature_by_options ?? LAYA_TEMPERATURES.bySize,
      };

      const create = (name: string) =>
        runtime.InferenceSession.create(new Uint8Array(files[`${name}.onnx`]), {
          executionProviders: ['wasm'],
          externalData: [{ path: `${name}.onnx.data`, data: new Uint8Array(files[`${name}.onnx.data`]) }],
        });
      encoder = await create('encoder_q8');
      head = await create('head_q8');
    },

    async judge(state, questions) {
      if (!ort || !encoder || !head || !tokenizer || !special) throw new Error('The model is not loaded.');
      const encode = (value: string) => Array.from(tokenizer!.encode(value, { add_special_tokens: false }).ids);
      const big = (values: number[]) => BigInt64Array.from(values, (value) => BigInt(value));
      const answers: LayaAnswer[] = [];
      for (const question of questions) {
        const built = buildSequence(question, state, encode, special, limits);
        const length = built.ids.length;
        const count = built.markerPositions.length;
        const attention = new ort.Tensor('int64', big(built.ids.map(() => 1)), [1, length]);
        const { hidden } = await encoder.run({ input_ids: new ort.Tensor('int64', big(built.ids), [1, length]), attention_mask: attention });
        const output = await head.run({
          hidden,
          attention_mask: attention,
          marker_pos: new ort.Tensor('int64', big(built.markerPositions), [1, count]),
          marker_mask: new ort.Tensor('bool', new Uint8Array(count).fill(1), [1, count]),
          qtype: new ort.Tensor('int64', big([QUESTION_TYPE_CODES[question.type]]), [1]),
        });
        answers.push(interpret(question, Array.from(output.logits.data as Float32Array).slice(0, count), temperatures));
      }
      return answers;
    },

    async dispose() {
      await Promise.all([encoder?.release(), head?.release()]);
      encoder = head = null;
      tokenizer = null;
    },
  };
}

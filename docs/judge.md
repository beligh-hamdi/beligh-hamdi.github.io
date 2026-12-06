# Judge and decisions (Laya)

`/tools/judge` runs [Laya](https://huggingface.co/convaiinnovations/laya) in the browser. Laya is a non-generative decision model: given a text and typed questions, it answers each one in a single forward pass with calibrated probabilities. It never writes text. Nothing is uploaded.

## Three decision formats

| Format | Question | Answer |
| --- | --- | --- |
| `choice` | Pick one option from a fixed list (route a ticket to Billing, Support or Sales). | A probability per option and the top pick. |
| `score` | A rating on an ordered scale (urgency 1 to 5). | A probability per step and a continuous score (the expected level). |
| `noul` | A yes/no (true/false) question. | The probability that the statement is true. |

Every answer also has a confidence (1 minus the normalized entropy; for yes/no, the larger of p and 1-p). The page has a threshold slider: above it the answer is marked "Act automatically", below it "Send to a person".

## How it runs

- **Model:** the ONNX port `alfred361/laya-web`, folder `multilingual-tuned-q8/v1` (mmBERT base encoder plus a 2-layer head, int8, about 570 MB, Apache-2.0). Files and sizes are listed in `src/data/tools/laya.json`.
- **Runtime:** `onnxruntime-web` (WebAssembly, one thread unless the page is cross-origin isolated) and `@huggingface/tokenizers`. Both load lazily, only after the visitor presses "Download and start" (chunks `ort` and `tokenizers`; the 14 MB `.wasm` is not precached, a runtime cache keeps it for offline use).
- **Storage:** `src/features/laya/modelStore.ts` saves each file in Cache Storage (`laya-model-v1`) in 32 MiB parts plus a manifest, because browsers refuse one entry of several hundred MB. Parts are told apart by a query string (Cache Storage ignores URL fragments).
- **Input layout** (`src/features/laya/sequence.ts`): `[CLS] "<type> question: <instructions>" [SEP] ([MASK] option)* [SEP] text [SEP]`, with `<bos>`, `<eos>`, `<mask>` as the special tokens. The text is cut from its end; the question and options never are. Tensors: encoder `input_ids`, `attention_mask` give `hidden`; the head takes `hidden`, `attention_mask`, `marker_pos`, `marker_mask`, `qtype` (choice 0, score 1, noul 2) and gives `logits` read at each option's mask.
- **Output** (`src/features/laya/postprocess.ts`): logits divided by a temperature (from the model's `rl_agent_config.json`, clamped to 0.5 to 5), then softmax.
- **State:** `src/core/store/slices/layaSlice.ts`; orchestration in `src/features/laya/controller.ts`; the page is `src/pages/JudgePage.tsx`.

## Examples

`src/data/tools/laya.json` holds the presets (support ticket, agent guardrail, sales lead, delivery exception, product review, billing, phishing, incident severity, code review risk, moderation, candidate screening, email triage), each with EN and FR text. Add one there and a name under `judge.presets` in both i18n files.

## Limits

Laya is a fast decision aid, not a source of truth. It is often over-confident, and its yes/no answers can follow their own wording, so keep a person in the loop for anything that matters. The page says so.

## Tests

- Unit: `src/features/laya/sequence.test.ts` (layout, scoring), `src/data/tools/laya.test.ts`, `src/core/store/slices/layaSlice.test.ts`.
- E2E: `e2e/judge.spec.ts` uses a scripted engine through `window.__LAYA_ENGINE__`, so it never downloads the model.
- The real model was also checked once by hand in Chromium and in Node (onnxruntime-node) with the same inputs; both gave the same kind of answers (a crash ticket routes to "bug", 94%).

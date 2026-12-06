# MedGemma 2 (health education tool)

`/tools/health-education-assistant` (formerly `/tools/medgemma`, which redirects) runs [MedGemma 2](https://huggingface.co/google/medgemma-2-E4B-it) E4B (Google's clinical and healthcare model, Gemma 4 based, text and medical images) on the visitor's device through LiteRT-LM and WebGPU.

## Safety

- It is an **educational demo, not medical advice**. A permanent warning banner sits above the tool, and the system prompt (`src/data/tools/medgemma.json`, EN and FR) forbids diagnoses, medicine or dose changes and "ruled out" statements, and sends possible emergencies to the local emergency number.
- The visitor must tick an acknowledgement before the model file can be chosen.
- The model is under Google's Health AI Developer Foundations terms; the page links to the model page where they are shown.

## Why the file is chosen by hand

`litert-community/medgemma-2-e4b-it-litert-lm` is **gated** on Hugging Face (login and accepted terms), so a static site cannot download it anonymously, and this site never handles Hugging Face tokens. The visitor downloads `medgemma-2-e4b-it.litertlm` once and picks it with a file input. The file is read from disk, passed to `Engine.create`, and never uploaded or copied into Cache Storage. It must be chosen again on each visit.

## Files

| File | Role |
| --- | --- |
| `src/features/medgemma/engine.ts` | LiteRT-LM wrapper (vision backend on GPU, up to 4 images) and the `window.__MEDGEMMA_ENGINE__` test seam |
| `src/features/medgemma/controller.ts` | load, ask, stop, unload; one fresh conversation per question with the last 3 turns as text history |
| `src/core/store/slices/medgemmaSlice.ts` | status, messages, error |
| `src/pages/MedGemmaPage.tsx` | UI |
| `src/data/tools/medgemma.json` | model file name, repo URL, limits, prompts |

## Tests

Unit tests use a fake engine; `e2e/medgemma.spec.ts` injects a scripted engine, so no model is needed in CI.

## Not verified

Loading the real model with `Engine.create` (vision backend and `maxNumImages` settings) has not been tried in a browser.

# Semantic search (EmbeddingGemma 2)

`/tools/semantic-search` searches the blog, home and contact content **by meaning**, with
[EmbeddingGemma 2](https://huggingface.co/google/embeddinggemma-2) running in the browser through
LiteRT-LM (`@litert-lm/core`). It lives under the **Tools** hub (`/tools`, `src/data/tools/tools.json`).

## Adding another tool

1. Add `{ id, to: "/tools/<name>", icon }` to `src/data/tools/tools.json` and the id to `ToolId` in `src/data/tools/tools.ts`.
2. Add `tools.items.<id>` (title, description) to `en.json` and `fr.json`.
3. Add the page and its `<Route>` in `src/App.tsx`, a pre-rendered page in `scripts/prerender.ts`, and `sitemap.xml` / `llms.txt` entries.

## Flow

1. **Choose a model** (nothing downloads before a click): Text 270M (default, about 157 MB), Text + image 440M (about 370 MB) or Full 740M (about 462 MB). Catalog and sizes: `src/data/search/embedding.json`.
2. The file downloads once into Cache Storage (same store as the assistant, `createModelStore` in `src/features/agent/modelStore.ts`).
3. **Indexing**: every passage from `getSiteChunks(language)` is embedded as `title: {title} | text: {text}` (256 dimensions, Matryoshka). Vectors are saved in IndexedDB (`src/features/embedding/vectorStore.ts`), keyed by model, size and a hash of the text, so later visits skip the work. A language change re-indexes (cache hits make it cheap).
4. **Search**: the query is embedded as `task: search result | query: {text}`. Modes: *Meaning* (cosine similarity), *Words* (MiniSearch) and *Hybrid* (reciprocal rank fusion of both), at most 2 passages per page (`src/features/embedding/search.ts`).
5. **Images** (vision variants only): pictures picked from the device are embedded locally and never uploaded. A text query also ranks them, and each picture can find related passages.

## Files

| File | Role |
| --- | --- |
| `src/features/embedding/engine.ts` | LiteRT-LM `EmbeddingEngine` wrapper and the `window.__EMBEDDING_ENGINE__` test seam |
| `src/features/embedding/controller.ts` | download, load, index, search (module state, Redux `embedding` slice for the UI) |
| `src/features/embedding/indexer.ts`, `rank.ts`, `search.ts`, `vectorStore.ts` | pure logic, unit tested |
| `src/pages/ToolsPage.tsx`, `SemanticSearchPage.tsx` | UI |
| `src/core/store/slices/embeddingSlice.ts` | status, progress, index info |

## Notes

- Needs WebGPU and Cache Storage; otherwise the page says so.
- The runtime is the same lazy `litert` chunk as the assistant and is not precached.
- EmbeddingGemma 2 needs bfloat16 or float32; float16 can return NaN, so do not switch precision.
- Tests use a bag-of-words fake engine (`src/features/embedding/testing.ts`, `e2e/semantic-search.spec.ts`); the real model is never downloaded in CI.

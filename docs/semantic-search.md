# Semantic search (EmbeddingGemma 2)

`/tools/semantic-search` searches the blog, home and contact content **by meaning**, with
[EmbeddingGemma 2](https://huggingface.co/google/embeddinggemma-2) running in the browser through
LiteRT-LM (`@litert-lm/core`). It lives under the **Tools** hub (`/tools`, `src/data/tools/tools.json`).

## Adding another tool

1. Add `{ id, to: "/tools/<name>", icon }` to `src/data/tools/tools.json` and the id to `ToolId` in `src/data/tools/tools.ts`.
2. Add `tools.items.<id>` (title, description) to `en.json` and `fr.json`.
3. Add the page and its `<Route>` in `src/App.tsx`, a pre-rendered page in `scripts/prerender.ts`, and `sitemap.xml` / `llms.txt` entries.

## Downloaded models card

The Tools page ends with a **Downloaded models** card (`src/features/models/ModelManager.tsx`, logic in `manageModels.ts`, text in `tools.models` of the i18n files):

- It shows how many models are loaded in memory (assistant, semantic search, Laya, MedGemma; counted from their Redux status) and the site's storage use (`navigator.storage.estimate()`).
- **Unload all models** frees the memory and GPU of every loaded model (`unloadAssistant`, `unloadEmbedding`, `unloadLaya`, `unloadMedGemma`); the downloads stay. It is disabled when nothing is loaded.
- **Show storage details** (`StorageDetails.tsx`, toggle with `aria-expanded`) explains that the files live in this site's Cache Storage, not in a folder on disk (DevTools → Application → Cache storage), and lists per tool: the model, stored or not, recorded size, cache name and entry count, loaded in memory, and its Hugging Face source. It reads cache keys and the localStorage records only, never the file bodies, so opening it does not pin their disk space. MedGemma is listed as not stored (it loads a file the visitor picks). Read again after an unload or a delete.
- **Delete all downloaded models** asks for a confirmation (an inline `alertdialog`; Escape or Cancel closes it), then unloads everything, runs each tool's remove, deletes every model cache (`MODEL_CACHE_NAMES` in `src/core/pwa/modelCaches.ts`: assistant, embedding, Laya and the `ort-wasm` runtime) and the model records in localStorage. The app cache and settings (theme, language) are kept. A snackbar reports the space freed. Once a model has been read in this session, Chrome keeps the deleted files on disk until it collects the page's memory (in practice often the next browser restart; a page cannot force it). When the site still uses more than `APP_ONLY_STORAGE_BYTES` (150 MB) after the delete, the snackbar and a line in the card say the space comes back after a browser restart (the card line also shows on a later visit, whenever no model cache has entries but usage is still above 150 MB). When no model cache has entries (`hasStoredModels`, cache keys only) and usage is at most 150 MB, the card says no model is stored and the rest is the website's own offline copy (precache, fonts), which the delete keeps on purpose, so the number does not go to 0.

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

# On-device assistant

A floating **Site assistant** (an icon-only button at the bottom right; it is a switch: a click opens the panel, a second click closes it, and the icon turns into a close mark with `aria-expanded`) answers questions about the blog, the home page and the contact page. It runs a Gemma 4 model in the visitor's browser through [LiteRT-LM Web](https://developers.google.com/edge/litert-lm/js) (`@litert-lm/core`, an early-preview API). Nothing the visitor types is sent to a server.

## How it works

1. **Opt-in.** The button appears only where WebGPU and Cache Storage exist. Nothing downloads until the visitor clicks "Download and start".
2. **Download once.** `src/features/agent/modelStore.ts` resolves `hf://litert-community/gemma-4-E2B-it-litert-lm` to a commit-pinned URL, streams it into Cache Storage (`assistant-model-v1`) with progress, and records it in localStorage (`beligh-assistant-model`). The file is stored in **32 MB parts** (`?part=N` entries; phones refuse one multi-GB entry), joined back into one Blob without reading them into memory. A dropped connection is retried by itself up to 3 times, resuming with an HTTP `Range` request from the last stored part; after that the error keeps the parts, so **Try again** resumes too. The screen is kept on during the download (Screen Wake Lock, `src/shared/lib/wakeLock.ts`), since a sleeping phone drops it. Cancelling stores nothing; leaving the page during the download keeps the parts, so the next start resumes. A successful download removes every other entry of the cache (an older model, or parts of another model's unfinished download). Files stored in one entry by earlier versions still load. The error panel shows the browser's own error text ("Details: …") under the message. The same store (`createModelStore`) serves the semantic-search model.
3. **Load.** `src/features/agent/engine.ts` lazily imports `@litert-lm/core` (a separate `litert` chunk, excluded from the PWA precache) and creates the engine from the cached file. The runtime WASM files load from the library's default CDN (jsDelivr).
4. **Ask.** `src/features/agent/controller.ts` retrieves the best site passages for the question, builds the prompt and streams the answer into Redux (`agentSlice`). A fresh conversation is created per question, with the last two exchanges as history, so context stays small and Stop is safe.
5. **Tools.** The library's `AutoToolChat` runs `navigate_to` and `set_preferences` (the same handlers as WebMCP, in `src/features/agent/actions.ts`) when the visitor asks to open a page, switch language or change the theme.

## Knowledge

`src/data/search/siteIndex.ts` builds a MiniSearch index per language from (the About page, `src/data/core/about.json`, is indexed with its own keywords; one passage per job, competency, education entry and the language list):

- published blog articles (split into passages; posts dated in the future are excluded),
- the home page (profile, stats, pillars, skills, projects) from `profile.json`,
- the contact page (email, location, socials).

Queries use OR matching with stop words (`assistant.json`), at most 3 passages per page, and the email / profile intro passages are pinned to their page's results. On an article or contact page, that page's passages are listed first. Answers show the source pages as links.

## Configuration

| File | Content |
| --- | --- |
| `src/data/tools/assistant.json` | model URI and token budget, retrieval limits, enabled tools, system prompts and stop words (EN/FR) |
| `src/data/i18n/{en,fr}.json` → `assistant` | every visible string, suggested questions per page |

## Tests

- Unit: `siteIndex`, `prompt`, `actions`, `agentSlice`.
- e2e (`e2e/assistant.spec.ts`): runs against a scripted engine injected through `window.__ASSISTANT_ENGINE__` (a test seam; when set, the model download is skipped), so CI never downloads the model.
- **Not covered by automated tests:** the real model. Before a release, check manually in desktop Chrome: open the assistant, download, ask a contact question and a blog question, press Stop, reload and confirm the cached model starts without downloading, and use "Delete downloaded model".

## Known limits

- Early-preview library: the version is pinned by `package.json`; update it deliberately.
- GitHub Pages cannot send COOP/COEP headers. If a future runtime needs cross-origin isolation, a service-worker workaround or another host is required.
- The model file is several GB; the browser may refuse the storage (the panel shows a message).
- **Phones may not have enough memory to load it** (Gemma 4 E2B is about 2.3 GB, loaded into the GPU). The browser then kills the page and reloads it. The controller keeps a marker in localStorage (`model.loadingKey` in `assistant.json`) from reading the cached file until the engine is created, and clears it when loading ends or the page is left (`pagehide`; a page restored from the back/forward cache with the load still running sets it again). A marker found at the next start means the page died while loading: the model is not started again by itself (that would crash in a loop) and the panel shows the `outOfMemory` error with **Try again** and **Delete downloaded model**.
- **iPhone and iPad** (every browser there, Chrome included, runs on Safari's engine, which gives a page much less memory than Chrome on Android): `src/features/agent/deviceModels.ts` offers only the models in `model.appleMobile.modelIds` (E2B) and uses `model.appleMobile.maxNumTokens` (1024 instead of 4096) for a smaller KV cache. A model downloaded before (E4B) is replaced by E2B. The chooser explains why (`assistant.appleMobileNote`). Detection: `src/shared/lib/platform.ts` (iPadOS reports itself as a Mac with a touch screen).
- Downloading, loading and answering hold the service worker's update reload (`src/core/pwa/reloadGuard.ts`), so a deploy found meanwhile reloads the page only once that work has finished and the tab is hidden (see [PWA](pwa.md)). A crash during the first answer (GPU memory allocated then) is not detected by the marker.
- A small model can still answer wrongly. Answers are grounded in retrieved passages and linked to their sources, and the panel says so.

## LinkedIn profile in the index

`public/data/linkedin-profile-beligh-en.md` and `-fr.md` are Markdown copies of the LinkedIn profile, read by `src/data/search/linkedin.ts` (same section parser as the resume, `kind: 'linkedin'`). Only the copy that matches the visitor's language is indexed. Results are titled "LinkedIn: …" and link to the profile (`src/data/search/linkedin.json`), opened in a new tab. Contact details (phone, address) are not copied into the Markdown.

**To update:** edit the two `.md` files by hand when the profile changes (keep `##` / `###` headings; text before the first heading is not indexed). The English copy is a translation of the French export. Only the Markdown copies are kept in the repo; the LinkedIn PDF exports (which show a phone number) are not stored.

## Resume in the index

The resume is indexed from its Markdown copy (`public/data/*Resume.md`, the PDF has no text layer) by `src/data/core/resume.ts`: one chunk per `##` / `###` section, `kind: 'resume'`, linking to the PDF (`src/data/core/resume.json`). Text before the first heading (the phone number) is never indexed. The assistant and semantic search both see these chunks; results link to the PDF in a new tab. **When the PDF changes, update the Markdown copy too.**

The assistant may use up to `retrieval.resumePerUrl` (4) resume passages per answer, against `perUrl` (3) for a normal page, because the resume is one long document. Its system prompt (`src/data/tools/assistant.json`) lists the resume among the topics, and the sources row links the PDF in a new tab. The PDF itself is not read by the browser: the Markdown copy is the text the model sees.

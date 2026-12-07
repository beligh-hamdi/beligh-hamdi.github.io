# Testing

| Layer | Tool | Location | Command |
|---|---|---|---|
| Unit and component | Vitest + React Testing Library (jsdom) | `src/**/*.test.ts(x)` | `npm test` (`npm run test:watch` while developing) |
| End to end | Playwright (Chromium: desktop and Pixel 7) | `e2e/*.spec.ts` | `npm run test:e2e` |

`npm run test:all` runs both.

## Unit tests

- `src/data/i18n/i18n.test.ts`: EN and FR have identical keys, no empty strings.
- `src/data/posts/posts.test.ts`: unique slugs, known categories, the display date matches the file name, and posts dated after today stay hidden (the clock is faked).
- `src/data/search/search.test.ts`: MiniSearch ranking, prefix, typo tolerance, accents, full-text hits.
- `src/core/store/slices/blogSlice.test.ts`: pure reducer behavior.
- `src/pages/ContactPage.test.tsx`: no message form, mailto link, no Gmail link.

## End-to-end tests

Playwright builds the site and runs it with `vite preview` on port 4173, so tests see the same static files GitHub Pages serves. The service worker is blocked, so tests never read a stale cache. Scheduled-post tests use `page.clock` to fix the date.

First run on a machine: `npx playwright install chromium`.

## Conventions

- Import `describe`, `it` and `expect` from `vitest` (no globals).
- Prefer role-based locators (`getByRole`) in e2e, the same way assistive tech finds elements.
- Tests that depend on post data pick slugs or titles that already exist. If you rename an article, update the tests that mention it.

## On-device models

The assistant (`__ASSISTANT_ENGINE__`) and semantic search (`__EMBEDDING_ENGINE__`) both expose a `window` test seam. Tests inject a scripted or bag-of-words fake, so no model is downloaded in unit or e2e runs. See [assistant](assistant.md) and [semantic search](semantic-search.md).

# AGENTS.md — Coding Agent Guidelines

Instructions for AI coding agents working on **beligh-hamdi.github.io**.

## Non-Negotiable Rules

1. **All Data Lives in JSON (`src/data/*.json`)**:
   - Never hardcode content, profile details, navigation items, color palettes, blog posts, or UI text strings inside `.ts` or `.tsx` files.
   - Store structured data in `src/data/core/profile.json`, `src/data/posts/` (`posts.ts` loader, `index.json` plus one `YYYY/MM/YYYY-MM-DD.json` per article), `src/data/core/navigation.json`, `src/data/core/palettes.json`, and `src/data/i18n/{en,fr}.json`.
   - Keep `.ts` files under `src/data/` strictly as typed thin loaders/helpers.

2. **Material Design 3 & M3 Expressive**:
   - Separate **Spatial** spring transitions (`transform`, `border-radius`, shape morphing — bounce allowed) from **Effects** transitions (`color`, `background-color`, `opacity`, `box-shadow`, `font-variation-settings` — strictly zero bounce).
   - Wrap all custom `.m3-*` CSS classes inside `@layer components` in `src/index.css` so Tailwind CSS v4 utilities override cleanly.
   - Preserve `@media (prefers-reduced-motion: reduce)`, `>= 44–48px` touch targets, and `:focus-visible` halos.

3. **Redux Toolkit Recommendations**:
   - Use typed hooks `useAppDispatch` and `useAppSelector` from `src/core/store/hooks.ts` (never raw `useDispatch` / `useSelector`).
   - Keep slice reducers 100% pure; place `localStorage` and DOM side effects in `src/core/store/middleware/persistenceMiddleware.ts` (`createListenerMiddleware`).
   - Default theme is `light`; default language is `en`. Persist to `localStorage` only when changed by user actions.

4. **i18n (`EN` & `FR`)**:
   - Every visible UI string must exist in both `src/data/i18n/en.json` and `src/data/i18n/fr.json` with matching keys.
   - Localized profile fields live under `localized.en` and `localized.fr` in `src/data/core/profile.json`.

5. **PWA, SEO & Static Routes**:
   - Keep `public/robots.txt`, `public/llms.txt`, and `public/sitemap.xml` up to date when adding new routes or blog articles.
   - `vite.config.ts` automatically generates static `index.html` files for `/blog`, `/contact`, and every `/blog/<slug>` from the `src/data/posts/` folder.

6. **Documentation**:
   - Keep `README.md` minimal and place detailed documentation inside `/docs/`.

## Verification Commands

```bash
npm run typecheck   # Strict TypeScript check
npm run build       # tsc -b && vite build (validates PWA manifest, SW, and static SPA routes)
npm test            # Vitest unit and component tests
npm run test:e2e    # Playwright end-to-end tests (builds and previews the site)
npm run preview     # Local production preview
```

## Documentation Index

- [Architecture](docs/architecture.md)
- [Testing (Vitest + Playwright)](docs/testing.md)
- [Design System (M3 Expressive)](docs/design-system.md)
- [Redux State Management](docs/redux.md)
- [PWA & Offline Support](docs/pwa.md)
- [WebMCP (agent tools)](docs/webmcp.md)
- [On-device assistant (Gemma 4 + LiteRT-LM)](docs/assistant.md)
- [Tools hub and semantic search (EmbeddingGemma 2)](docs/semantic-search.md)
- [MedGemma 2 health-education tool](docs/medgemma.md)
- [Judge and decisions (Laya)](docs/judge.md)
- [Internationalization (EN / FR)](docs/i18n.md)
- [SEO & AI Bots](docs/seo-and-bots.md)
- [GitHub Pages Deployment](docs/deployment.md)

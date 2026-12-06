# Architecture & JSON Data Model

## Stack

- **UI**: React 19 + TypeScript + React Router 7
- **State**: Redux Toolkit (`@reduxjs/toolkit`, `react-redux`) with `createListenerMiddleware`
- **Styling**: Tailwind CSS v4 + Material Design 3 Expressive tokens (`src/index.css`)
- **Build & PWA**: Vite 6 + `vite-plugin-pwa` (Workbox)

## Directory Structure

```text
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD
├── docs/                          # Project documentation
├── public/
│   ├── icons/                     # PWA PNG icons (180, 192, 512, maskable)
│   ├── 404.html                   # SPA fallback redirect
│   ├── favicon.svg                # Expressive Cookie SVG favicon
│   ├── llms.txt                   # AI / LLM discovery file
│   ├── robots.txt                 # Crawler directives
│   └── sitemap.xml                # Search engine sitemap
└── src/
    ├── components/                # Layout, ThemeControls, PwaManager, InstallAppButton, FullscreenToggle, SnackbarHost, Shapes
    ├── data/                      # All website data in JSON + thin typed loaders
    │   ├── i18n/en.json           # English UI strings
    │   ├── i18n/fr.json           # French UI strings
    │   ├── navigation.json        # Routes, supported languages
    │   ├── palettes.json          # Dynamic M3 color palettes
    │   ├── posts/                 # index.json (categories, language, page size) + YYYY/MM/YYYY-MM-DD.json per article
    │   └── profile.json           # Profile bio, skills, pillars, projects, socials (EN/FR)
    ├── hooks/useI18n.ts           # Reads Redux language and resolves JSON data
    ├── pages/                     # HomePage, BlogPage, BlogPostPage, ContactPage
    └── store/                     # Redux store, slices, listener middleware, typed hooks
```

## JSON-Only Data Rule

All content, configuration lists, palettes, navigation metadata, and UI strings are stored exclusively in JSON under `src/data/`. TypeScript modules in `src/data/*.ts` only declare interfaces and export typed accessors.

## Static SPA Route Generation

During `npm run build`, the `githubPagesSpaRoutes` plugin in `vite.config.ts` reads every article slug from `src/data/posts/YYYY/MM/` and emits static `index.html` entrypoints at:

- `dist/blog/index.html`
- `dist/contact/index.html`
- `dist/blog/<slug>/index.html`

This ensures direct visits and refreshes on GitHub Pages return **HTTP 200** immediately without a 404 redirect flash.

## Tools and on-device AI

- `/tools` lists small browser tools from `src/data/tools.json`; `/tools/semantic-search` is the first ([docs](semantic-search.md)).
- `src/agent/` and `src/embedding/` hold the assistant and the semantic search logic. Both load `@litert-lm/core` lazily, only after the visitor opts in.

# Redux Toolkit Architecture & Recommendations

Global client state is managed with **Redux Toolkit** (`@reduxjs/toolkit` + `react-redux`) in `src/core/store/`.

## Store Slices

| Slice | File | Responsibility |
| :--- | :--- | :--- |
| `preferences` | `src/core/store/slices/preferencesSlice.ts` | Theme mode (`light` default), dynamic M3 palette (`indigo` default), language (`en` default), navigation rail expanded state |
| `blog` | `src/core/store/slices/blogSlice.ts` | Selected category, search query, bookmarked-only toggle, `visibleCount` for the lazy "Load more" list (page size from `src/data/posts/index.json`, reset whenever a filter changes), persisted `bookmarkedSlugs`, persisted `readSlugs` |
| `ui` | `src/core/store/slices/uiSlice.ts` | Active M3 Snackbar payload (`message`, `icon`, `id`), PWA install banner dismissed/installed state |

## Recommended Patterns Followed

1. **Typed Hooks Only**: Always import `useAppDispatch` and `useAppSelector` from `src/core/store/hooks.ts` (built with `.withTypes<AppDispatch>()` and `.withTypes<RootState>()`).
2. **Pure Reducers + Listener Middleware**: Reducers never write to `localStorage` or mutate the DOM. Side effects live in `src/core/store/middleware/persistenceMiddleware.ts` via `createListenerMiddleware()`.
3. **Write-on-Change Persistence**: User preferences (`beligh-theme`, `beligh-palette`, `beligh-lang`, `beligh-rail-expanded`, `beligh-blog-bookmarks`, `beligh-blog-read`) are only written to `localStorage` when an action updates them—defaults (`light`, `indigo`, `en`) never pollute storage on first visit.
4. **Minimal Global State**: Transient UI inputs stay local in React component state rather than bloating Redux.
5. **Action `prepare` Callbacks**: `showSnackbar` uses a `prepare` callback to generate unique timestamps cleanly outside reducers.

## agent and embedding slices

`agent` (assistant chat, model status) and `embedding` (model status, download and index progress) are plain UI state. Module state that must not be serialized (engines, vectors) lives in `src/features/agent/controller.ts` and `src/features/embedding/controller.ts`.

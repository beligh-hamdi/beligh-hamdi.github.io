# Progressive Web App (PWA) & Offline Support

PWA capabilities are configured with `vite-plugin-pwa` (Workbox) in `vite.config.ts` and handled in the UI by `src/core/shell/PwaManager.tsx`.

## Manifest & Icons

- Manifest generated automatically at `/manifest.webmanifest` during `npm run build` (`display: standalone`, `start_url: /`, `theme_color: #4f46e5`, `background_color: #fbf8ff`).
- App shortcuts for **Home**, **Blog**, and **Contact**.
- PNG icons stored in `public/icons/`:
  - `apple-touch-icon.png` (`180×180`)
  - `pwa-192x192.png` (`192×192`, purpose `any`)
  - `pwa-512x512.png` (`512×512`, purpose `any`)
  - `pwa-maskable-512x512.png` (`512×512`, purpose `maskable`)

## Install Prompt & Offline Notifications

`src/core/shell/PwaManager.tsx`:
- Captures the browser `beforeinstallprompt` event and displays an M3 Expressive install banner with **Install** and **Later** actions (tracked in Redux `ui` slice).
- Reads the shared install state from `src/shared/hooks/usePwaInstall.ts`, which captures `beforeinstallprompt` once at module load (so the event is never missed) and exposes `canPrompt`, `needsManualInstall` (iOS Safari) and `installed`.
- The header **Options** menu (`src/core/shell/HeaderMenu.tsx`, a `tune` icon button at the top right on every screen size) holds: switch language, full screen (switch, Fullscreen API kept in sync with `fullscreenchange`; hidden where `document.fullscreenEnabled` is false), **Reload the latest version**, **Install App** (when the browser offers it; on iOS Safari an "Add to Home Screen" hint snackbar) a **Theme** group (System / Dark / Light, each with an icon and a label) and the color palettes. WAI-ARIA menu: arrow keys, Home/End, Escape returns focus to the button.
- Shows an M3 Snackbar when the app is installed (`appinstalled`) or when connectivity toggles (`offline` / `online`).

## Updates after a deploy

`src/core/pwa/registerServiceWorker.ts` registers the worker (`injectRegister: false`, `registerType: 'autoUpdate'`). A new build gets a new precache manifest, so the browser installs the new worker, which takes over at once (`skipWaiting`, `clientsClaim`) and deletes the old build's caches (`cleanupOutdatedCaches`); the page then reloads once so it runs the new code. An open tab or installed app checks for a new version on load, when it becomes visible again, when the connection returns and every 15 minutes. The reload waits while the site assistant downloads, loads or answers, and while the semantic-search model downloads (`src/core/pwa/reloadGuard.ts`: `holdReload()` / `whenReloadAllowed()`). It then runs once that work has finished and the visitor has left the tab, so it never wipes an answer being read. If the assistant fails to start while a reload waits (the old build's files can be gone from the server), the page reloads at once (`reloadIfPending()`). The Laya and MedGemma tools do not hold the reload.

The header Options menu also has **Reload the latest version** (`src/core/shell/HeaderMenu.tsx`, `src/core/pwa/forceRefresh.ts`). It unregisters the service worker, deletes the app caches (keeping the downloaded AI models) and reloads from the network. It is the manual fallback if the automatic update does not happen on a device. It only exists in builds that include it: a device still running an older build (served by an older worker) has no button, so clear the site data once by hand (iOS: Settings > Safari > Advanced > Website Data; Android Chrome: site settings > Clear & reset), after which the button and the automatic update are available.

## Caching Strategy

- **Precache**: App shell assets (`js`, `css`, `html`, `svg`, `png`, `json`, `txt`, `xml`) via Workbox `autoUpdate`.
- **Runtime Cache**:
  - Google Fonts stylesheets (`StaleWhileRevalidate`). The `<link>`s in `index.html` use `crossorigin="anonymous"` and only status 200 is cached: Chrome counts an opaque (no-cors) cache entry as about 7 MB of storage whatever its size, which had made a fresh visit use 29 MB instead of about 10 MB.
  - Google Fonts webfonts (`CacheFirst`, 1 year, status 200 only)
  - GitHub avatar image (`StaleWhileRevalidate`, 7 days)
- `robots.txt`, `llms.txt`, and `sitemap.xml` are excluded from `navigateFallback` so bots always receive raw text/XML files.

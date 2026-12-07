import { registerSW } from 'virtual:pwa-register';
import { whenReloadAllowed } from './reloadGuard';

/** How often an open tab asks the server whether a new version was deployed. */
const UPDATE_CHECK_MS = 15 * 60 * 1000;

/**
 * Registers the service worker and keeps it fresh. When a new version is deployed the new worker installs,
 * takes over (skipWaiting + clientsClaim) and the page reloads once, so visitors never keep running old code
 * from the cache (vite-plugin-pwa "autoUpdate" reloads the page when the new worker activates).
 */
export function registerServiceWorker(): void {
  // No worker in `vite dev`: it would fight the dev server's module reloading.
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return;

  // Reload once when a new worker takes control of a page that was already controlled (an update, not the first visit).
  let reloading = false;
  const reload = () => {
    if (reloading) return;
    reloading = true;
    // A model download or load in progress would be lost: reload once it has finished.
    whenReloadAllowed(() => window.location.reload());
  };
  // The first change of controller on a page that had none is the new worker claiming it (first visit): not an update.
  let claimed = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!claimed) {
      claimed = true;
      return;
    }
    reload();
  });

  // Registered after the page has loaded, so precaching the app shell never competes with the first paint.
  registerSW({
    immediate: false,
    onNeedReload: reload,
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const check = () => {
        if (navigator.onLine) void registration.update().catch(() => undefined);
      };
      window.setInterval(check, UPDATE_CHECK_MS);
      // Coming back to the tab or the installed app is the moment people expect the newest version.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
      window.addEventListener('online', check);
    },
  });
}

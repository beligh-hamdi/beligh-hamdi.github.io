import { MODEL_CACHE_NAMES } from './modelCaches';

/** Downloaded AI models (several GB): kept, so a refresh never forces a new download. */
const MODEL_CACHES = new Set(MODEL_CACHE_NAMES);

/**
 * Loads the newest deployed version for sure: removes the service worker and the cached app files
 * (not the downloaded models), then reloads from the network. The app registers a fresh worker on load.
 */
export async function forceRefresh(): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => registration.unregister()));
    }
    if (typeof caches !== 'undefined') {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => !MODEL_CACHES.has(name)).map((name) => caches.delete(name)));
    }
  } catch (error) {
    console.warn('Force refresh could not clear the app cache; reloading anyway.', error);
  } finally {
    window.location.reload();
  }
}

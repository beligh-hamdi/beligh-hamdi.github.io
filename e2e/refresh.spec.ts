import { expect, test, type Page } from '@playwright/test';
import assistant from '../src/data/tools/assistant.json' with { type: 'json' };
import embedding from '../src/data/search/embedding.json' with { type: 'json' };
import laya from '../src/data/tools/laya.json' with { type: 'json' };

/** Clicks the header button and waits for the page to come back with a fresh window. */
async function reloadWithButton(page: Page): Promise<void> {
  const loaded = page.waitForEvent('load');
  await page.getByRole('button', { name: 'Options' }).click();
  await page.getByRole('menuitem', { name: 'Reload the latest version' }).click();
  await loaded;
  await page.waitForLoadState('domcontentloaded');
  expect(await page.evaluate(() => (window as unknown as { __marker?: boolean }).__marker ?? false)).toBe(false);
}

const MODEL_CACHES = [assistant.model.cacheName, embedding.store.cacheName, laya.cacheName];

test('the header button reloads the page and keeps downloaded models', async ({ page }) => {
  await page.goto('/about');
  await page.evaluate(async (models) => {
    for (const name of models) await (await caches.open(name)).put('/model-probe', new Response('model'));
    await (await caches.open('workbox-precache-v2-test')).put('/app-probe', new Response('app'));
  }, MODEL_CACHES);
  await page.evaluate(() => ((window as unknown as { __marker: boolean }).__marker = true));
  await reloadWithButton(page);
  await expect(page).toHaveURL(/\/about$/);
  const names = await page.evaluate(() => caches.keys());
  for (const name of MODEL_CACHES) expect(names).toContain(name);
  expect(names).not.toContain('workbox-precache-v2-test');
});

test.describe('with a service worker', () => {
  test.use({ serviceWorkers: 'allow' });

  test('the header button unregisters the old worker before reloading', async ({ page }) => {
    await page.goto('/about');
    await page.evaluate(() => navigator.serviceWorker.ready);
    // Record each finished unregister in sessionStorage, which survives the reload.
    await page.evaluate(() => {
      const unregister = ServiceWorkerRegistration.prototype.unregister;
      ServiceWorkerRegistration.prototype.unregister = async function (this: ServiceWorkerRegistration) {
        const done = await unregister.call(this);
        sessionStorage.setItem('unregistered', String(done));
        return done;
      };
    });
    await page.evaluate(() => ((window as unknown as { __marker: boolean }).__marker = true));
    await reloadWithButton(page);
    expect(await page.evaluate(() => sessionStorage.getItem('unregistered'))).toBe('true');
    // The fresh page registers a new worker; the page works with it.
    await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(1);
    await page.getByRole('button', { name: 'Options' }).click();
    await expect(page.getByRole('menuitem', { name: 'Reload the latest version' })).toBeVisible();
  });
});

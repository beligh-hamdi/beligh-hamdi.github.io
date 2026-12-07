import { expect, test } from '@playwright/test';

test.describe('downloaded models on /tools', () => {
  test('unloads a loaded model', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __ASSISTANT_ENGINE__: unknown }).__ASSISTANT_ENGINE__ = {
        async load() {},
        async ask() {
          return null;
        },
        async dispose() {
          const w = window as unknown as { __disposed: number };
          w.__disposed = (w.__disposed ?? 0) + 1;
        },
      };
    });
    await page.goto('/tools');
    const card = page.getByRole('region', { name: 'Downloaded models' });
    await expect(card).toContainText('No model is loaded in memory.');
    await expect(card.getByRole('button', { name: 'Unload all models' })).toBeDisabled();

    await page.getByRole('button', { name: 'Ask the assistant' }).click();
    const panel = page.getByRole('dialog', { name: 'Site assistant' });
    await panel.getByRole('button', { name: 'Download and start' }).click();
    await panel.getByRole('button', { name: /Use Gemma 4 E2B/ }).click();
    await expect(panel.getByRole('textbox', { name: 'Your question' })).toBeVisible();
    await page.keyboard.press('Escape');

    await expect(card).toContainText('1 model is loaded in memory.');
    await card.getByRole('button', { name: 'Unload all models' }).click();
    await expect(card).toContainText('No model is loaded in memory.');
    expect(await page.evaluate(() => (window as unknown as { __disposed?: number }).__disposed)).toBe(1);
  });

  test('deletes every downloaded model after a confirmation, and keeps the app cache', async ({ page }) => {
    await page.goto('/tools');
    await page.evaluate(async () => {
      for (const name of ['assistant-model-v1', 'embedding-model-v1', 'laya-model-v1', 'ort-wasm', 'workbox-precache-v2-test']) {
        await (await caches.open(name)).put('/probe', new Response('x'));
      }
      localStorage.setItem('beligh-assistant-model', JSON.stringify({ id: 'e2b', url: 'https://x/model', size: 1 }));
      localStorage.setItem('beligh-theme-probe', 'kept');
    });
    const card = page.getByRole('region', { name: 'Downloaded models' });
    await card.getByRole('button', { name: 'Delete all downloaded models' }).click();
    const confirm = card.getByRole('alertdialog');
    await expect(confirm).toContainText('Delete every downloaded model');
    await expect(confirm.getByRole('button', { name: 'Delete' })).toBeFocused();

    // Cancel keeps everything.
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    expect(await page.evaluate(() => caches.has('assistant-model-v1'))).toBe(true);

    await card.getByRole('button', { name: 'Delete all downloaded models' }).click();
    await card.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'All downloaded models were deleted' })).toBeAttached();
    const names = await page.evaluate(() => caches.keys());
    for (const name of ['assistant-model-v1', 'embedding-model-v1', 'laya-model-v1', 'ort-wasm']) expect(names).not.toContain(name);
    expect(names).toContain('workbox-precache-v2-test');
    expect(await page.evaluate(() => localStorage.getItem('beligh-assistant-model'))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem('beligh-theme-probe'))).toBe('kept');
  });

  test('says when the browser has not given the space back yet', async ({ page }) => {
    await page.goto('/tools');
    await page.evaluate(async () => {
      const cache = await caches.open('assistant-model-v1');
      await cache.put('/model?part=0', new Response(new Uint8Array(200e6)));
      // Reading the file, as loading the model does, makes Chrome keep it on disk after the delete.
      (window as unknown as { __held: Blob }).__held = await (await cache.match('/model?part=0'))!.blob();
    });
    const card = page.getByRole('region', { name: 'Downloaded models' });
    await card.getByRole('button', { name: 'Delete all downloaded models' }).click();
    await card.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'gives the space back after it restarts' })).toBeAttached();
    await expect(card).toContainText('still counted until you restart the browser');
    expect(await page.evaluate(() => caches.has('assistant-model-v1'))).toBe(false);
  });
});

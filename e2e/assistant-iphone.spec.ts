import { expect, test } from '@playwright/test';

// Chrome on iPhone runs on Safari's engine and gets far less memory per page than Chrome on Android.
test.use({
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0 Mobile/15E148 Safari/604.1',
});

test('on iPhone the assistant offers only the small model and says why', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __ASSISTANT_ENGINE__: unknown }).__ASSISTANT_ENGINE__ = {
      async load() {},
      async ask() {
        return null;
      },
      async dispose() {},
    };
  });
  await page.goto('/tools');
  await page.getByRole('button', { name: 'Ask the assistant' }).click();
  const panel = page.getByRole('dialog', { name: 'Site assistant' });
  await panel.getByRole('button', { name: 'Download and start' }).click();
  await expect(panel.getByText('On iPhone and iPad, only the smaller model is offered')).toBeVisible();
  await expect(panel.getByRole('button', { name: /Use Gemma 4 E2B/ })).toBeVisible();
  await expect(panel.getByRole('button', { name: /Use Gemma 4 E4B/ })).toHaveCount(0);
});

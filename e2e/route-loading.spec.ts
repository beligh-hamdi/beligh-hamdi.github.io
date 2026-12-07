import { expect, test } from '@playwright/test';

test('changing page plays the loading indicator, then shows the page', async ({ page }) => {
  await page.goto('/');
  const loader = page.getByRole('progressbar', { name: 'Loading page' });
  await expect(loader).toHaveCount(0); // not on the first load
  await page.goto('/about');
  await page.locator('a[href="/contact"]:visible').first().click();
  await expect(loader).toBeVisible();
  await expect(page.locator('#main-content')).toHaveAttribute('aria-busy', 'true');
  await page.screenshot({ path: test.info().outputPath('route-loading.png') });
  await expect(loader).toHaveCount(0);
  await expect(page.locator('#main-content')).toHaveAttribute('aria-busy', 'false');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('opens the page at once, without the indicator', async ({ page }) => {
    await page.goto('/about');
    await page.locator('a[href="/contact"]:visible').first().click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Loading page' })).toHaveCount(0);
  });
});

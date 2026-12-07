import { expect, test } from '@playwright/test';

test.describe('site', () => {
  test('home page renders and links to the blog', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('link', { name: /blog/i }).first().click();
    await expect(page).toHaveURL(/\/blog\/?$/);
  });

  test('contact page has email actions and no message form', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.locator('form')).toHaveCount(0);
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Default Mail App/ })).toHaveAttribute('href', /^mailto:/);
    await expect(page.getByRole('link', { name: /Gmail/ })).toHaveCount(0);
  });

  test('language switch updates the page language', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.getByRole('button', { name: 'Options' }).click();
    await page.getByRole('menuitem', { name: /Switch language to/ }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  });

  test('pre-rendered article pages are served as static files', async ({ request }) => {
    const response = await request.get('/blog/rest-soap-graphql-grpc-choosing-an-api-style/');
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain('application/ld+json');
  });
});

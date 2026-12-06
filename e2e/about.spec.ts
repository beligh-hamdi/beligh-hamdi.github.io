import { expect, test } from '@playwright/test';

test.describe('about page', () => {
  test('shows the resume as cards and a timeline', async ({ page }) => {
    await page.goto('/about');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('More than ten years');
    await expect(page.getByRole('heading', { name: 'Experience timeline' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Senior Lead Developer / Tech Lead' })).toBeVisible();
    await expect(page.getByText('Current role')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Education' })).toBeVisible();
  });

  test('is reachable from the navigation and follows the language', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'About', exact: true }).first().click();
    await expect(page).toHaveURL(/\/about$/);
    await page.evaluate(() => localStorage.setItem('beligh-lang', 'fr'));
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Frise chronologique' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Développeur principal / Tech Lead' })).toBeVisible();
  });
});

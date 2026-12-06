import { expect, test } from '@playwright/test';

test.describe('blog', () => {
  test('search finds an article by words in its text', async ({ page }) => {
    await page.goto('/blog');
    await page.getByRole('searchbox').fill('reciprocal rank fusion');
    await expect(page.getByRole('link', { name: /RAG explained/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Amazon S3 in 2026/ })).toHaveCount(0);
  });

  test('search tolerates typos and shows an empty state', async ({ page }) => {
    await page.goto('/blog');
    const search = page.getByRole('searchbox');
    await search.fill('kubernets');
    await expect(page.getByRole('link', { name: /Kubernetes/ }).first()).toBeVisible();
    await search.fill('zzzzqqqq');
    await expect(page.getByRole('link', { name: /Kubernetes/ })).toHaveCount(0);
  });

  test('category chips filter the list', async ({ page }) => {
    await page.goto('/blog');
    const data = page.getByRole('button', { name: 'Data & Databases' });
    await data.click();
    await expect(data).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('link', { name: /PostgreSQL 19/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Amazon S3 in 2026/ })).toHaveCount(0);
  });

  test('category and search combine', async ({ page }) => {
    await page.goto('/blog');
    await page.getByRole('button', { name: 'Cloud & DevOps' }).click();
    await page.getByRole('searchbox').fill('fargate');
    await expect(page.getByRole('link', { name: /Fargate/ }).first()).toBeVisible();
    await page.getByRole('searchbox').fill('postgresql');
    await expect(page.getByRole('link', { name: /PostgreSQL 19/ })).toHaveCount(0);
  });

  test('an article opens from the list', async ({ page }) => {
    await page.goto('/blog');
    await page.getByRole('searchbox').fill('universal commerce protocol');
    await page.getByRole('link', { name: /Universal Commerce Protocol/ }).first().click();
    await expect(page).toHaveURL(/\/blog\/universal-commerce-protocol-ucp-agentic-commerce/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Universal Commerce Protocol');
  });
});

test.describe('scheduled posts', () => {
  const TITLE = /Amazon Bedrock late 2026/;

  test('stay hidden before their date', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-06T12:00:00') });
    await page.goto('/blog');
    await page.getByRole('searchbox').fill('private safety processing');
    await expect(page.getByRole('link', { name: TITLE })).toHaveCount(0);
    await page.goto('/blog/amazon-bedrock-late-2026-safety-retention-open-models');
    await expect(page.getByRole('heading', { level: 1, name: TITLE })).toHaveCount(0);
  });

  test('appear on their date', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-07T12:00:00') });
    await page.goto('/blog');
    await page.getByRole('searchbox').fill('private safety processing');
    await expect(page.getByRole('link', { name: TITLE }).first()).toBeVisible();
  });
});

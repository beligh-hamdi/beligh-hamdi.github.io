import { expect, test, type Page } from '@playwright/test';

/** A bag-of-words engine, so tests never download EmbeddingGemma 2. */
const installMockEngine = (page: Page) =>
  page.addInitScript(() => {
    const dimensions = 64;
    const embedText = (text: string) => {
      const vector = new Float32Array(dimensions);
      for (const word of text.toLowerCase().match(/[a-z0-9àâçéèêëîïôûùüÿ]+/g) ?? []) {
        let hash = 5381;
        for (let i = 0; i < word.length; i += 1) hash = (Math.imul(hash, 33) + word.charCodeAt(i)) >>> 0;
        vector[hash % dimensions] += 1;
      }
      const norm = Math.hypot(...vector) || 1;
      return vector.map((value) => value / norm);
    };
    (window as unknown as { __EMBEDDING_ENGINE__: unknown }).__EMBEDDING_ENGINE__ = {
      async load(_model: unknown, variant: { id: string }) {
        (window as unknown as { __loadedEmbeddingModel: string }).__loadedEmbeddingModel = variant.id;
        await new Promise((resolve) => setTimeout(resolve, 50));
      },
      async embed(inputs: (string | Blob)[]) {
        return inputs.map((input) => embedText(typeof input === 'string' ? input : String(input.size)));
      },
      async dispose() {},
    };
  });

test.describe('semantic search', () => {
  test('is reachable from the Tools page', async ({ page, isMobile }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: isMobile ? 'Mobile navigation' : 'Primary navigation' });
    await nav.getByRole('link', { name: 'Tools', exact: true }).click();
    await expect(page).toHaveURL(/\/tools$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Tools' })).toBeVisible();
    await page.getByRole('link', { name: 'Open Semantic search' }).click();
    await expect(page).toHaveURL(/\/tools\/semantic-search$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Semantic search' })).toBeVisible();
    await page.getByRole('link', { name: 'All tools' }).click();
    await expect(page).toHaveURL(/\/tools$/);
  });

  test('tools carry type tags and the filter narrows the list', async ({ page }) => {
    await page.goto('/tools');
    await expect(page.getByRole('link', { name: 'Open Health education assistant' }).getByText('Medical', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open Semantic search' }).getByText('Search', { exact: true })).toBeVisible();

    const filter = page.getByRole('group', { name: 'Filter tools by type' });
    await filter.getByRole('button', { name: 'Medical' }).click();
    await expect(filter.getByRole('button', { name: 'Medical' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('link', { name: 'Open Health education assistant' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open Semantic search' })).toHaveCount(0);

    await filter.getByRole('button', { name: 'All' }).click();
    await expect(page.getByRole('link', { name: 'Open Semantic search' })).toBeVisible();
  });

  test('says so when the browser has no WebGPU', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'gpu', { value: undefined, configurable: true });
    });
    await page.goto('/tools/semantic-search');
    await expect(page.getByText('Semantic search needs a browser with WebGPU')).toBeVisible();
    await expect(page.getByRole('button', { name: /Use Text/ })).toHaveCount(0);
  });

  test('waits for a model choice, then indexes the site and answers by meaning', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/semantic-search');
    await expect(page.getByRole('heading', { name: 'Choose an EmbeddingGemma 2 model' })).toBeVisible();
    await expect(page.getByText('Recommended', { exact: true })).toBeVisible();
    // Nothing starts without a click, even after the old 5 s auto-start window.
    await page.waitForTimeout(500);
    await expect(page.getByRole('searchbox')).toHaveCount(0);

    await page.getByRole('button', { name: 'Use Text 270M' }).click();
    const box = page.getByRole('searchbox', { name: 'Search the site' });
    await expect(box).toBeVisible();
    await expect(page.getByText(/passages indexed with Text 270M/)).toBeVisible();

    await box.fill('Model Context Protocol tools');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    const results = page.getByRole('region', { name: 'Results' });
    await expect(results).toBeVisible();
    await expect(results.getByRole('link').first()).toHaveAttribute('href', /\/blog\//);

    await page.getByRole('button', { name: 'Words' }).click();
    await expect(page.getByRole('button', { name: 'Words' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(results.getByText('Word match').first()).toBeVisible();
  });

  test('finds the resume and links to the PDF in a new tab', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/semantic-search');
    await page.getByRole('button', { name: 'Use Text 270M' }).click();
    await page.getByRole('searchbox', { name: 'Search the site' }).fill('ITIZEN');
    await page.getByRole('button', { name: 'Words' }).click();
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    const link = page.getByRole('region', { name: 'Results' }).getByRole('link', { name: /Resume: / }).first();
    await expect(link).toHaveAttribute('href', /\/data\/.+Resume\.pdf$/);
    await expect(link).toHaveAttribute('target', '_blank');
  });

  test('a suggestion runs a search', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/semantic-search');
    await page.getByRole('button', { name: 'Use Text 270M' }).click();
    await page.getByRole('button', { name: 'how do AI agents use external tools' }).click();
    await expect(page.getByRole('region', { name: 'Results' })).toBeVisible();
  });

  test('text-only models explain that images need a vision model', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/semantic-search');
    await page.getByRole('button', { name: 'Use Text 270M' }).click();
    await expect(page.getByText(/Image search needs a model with vision/)).toBeVisible();
    await expect(page.getByText('Add images')).toHaveCount(0);
  });

  test('a vision model embeds your pictures on the device and finds related articles', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/semantic-search');
    await page.getByRole('button', { name: 'Use Text + image 440M' }).click();
    await expect(page.getByRole('searchbox', { name: 'Search the site' })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __loadedEmbeddingModel: string }).__loadedEmbeddingModel)).toBe('text-vision-440m');

    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    await page.locator('input[type="file"]').setInputFiles({ name: 'pixel.png', mimeType: 'image/png', buffer: png });
    await expect(page.getByText('1 images embedded')).toBeVisible();
    await page.getByRole('button', { name: 'Find related articles' }).click();
    await expect(page.getByRole('heading', { name: 'Closest to pixel.png' })).toBeVisible();
    await expect(page.getByRole('region', { name: /Closest to pixel.png/ }).getByRole('link').first()).toBeVisible();

    await page.getByRole('button', { name: 'Remove images' }).click();
    await expect(page.getByText('1 images embedded')).toHaveCount(0);
  });

  test('deleting the model returns to the choice', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/semantic-search');
    await page.getByRole('button', { name: 'Use Text 270M' }).click();
    await page.getByRole('button', { name: 'Delete the model and saved vectors' }).click();
    await expect(page.getByRole('heading', { name: 'Choose an EmbeddingGemma 2 model' })).toBeVisible();
  });

  test('is available in French', async ({ page }) => {
    await installMockEngine(page);
    await page.addInitScript(() => localStorage.setItem('beligh-lang', 'fr'));
    await page.goto('/tools/semantic-search');
    await expect(page.getByRole('heading', { level: 1, name: 'Recherche sémantique' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Utiliser Texte 270M' })).toBeVisible();
  });
});

import { expect, test, type Page } from '@playwright/test';

/** A scripted engine, so tests never need the multi-GB gated model. */
const installMockEngine = (page: Page) =>
  page.addInitScript(() => {
    (window as unknown as { __MEDGEMMA_ENGINE__: unknown }).__MEDGEMMA_ENGINE__ = {
      async load() {
        await new Promise((resolve) => setTimeout(resolve, 50));
      },
      async ask({ images, onText, signal }: { images: Blob[]; onText: (t: string) => void; signal: AbortSignal }) {
        for (const word of `**ANSWER** images=${images.length}\n\n* **Rest:** Please see a doctor.`.split(/(?<= )/)) {
          if (signal.aborted) return null;
          onText(word);
          await new Promise((resolve) => setTimeout(resolve, 30));
        }
        return null;
      },
      async dispose() {},
    };
  });

test.describe('medgemma', () => {
  test('is listed on the Tools page and links to the tool', async ({ page }) => {
    await page.goto('/tools');
    await page.getByRole('link', { name: 'Open Health education assistant' }).click();
    await expect(page).toHaveURL(/\/tools\/health-education-assistant$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Health education assistant' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Not medical advice' })).toBeVisible();
  });

  test('the old /tools/medgemma address redirects to the health education assistant', async ({ page }) => {
    await page.goto('/tools/medgemma');
    await expect(page).toHaveURL(/\/tools\/health-education-assistant$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Health education assistant' })).toBeVisible();
  });

  test('says so when the browser has no WebGPU', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'gpu', { value: undefined, configurable: true });
    });
    await page.goto('/tools/health-education-assistant');
    await expect(page.getByText('MedGemma needs a browser with WebGPU')).toBeVisible();
  });

  test('requires the acknowledgement before the model file can be chosen', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/health-education-assistant');
    await expect(page.locator('input[type="file"][accept=".litertlm"]')).toBeDisabled();
    await page.getByRole('checkbox').check();
    await expect(page.locator('input[type="file"][accept=".litertlm"]')).toBeEnabled();
    await expect(page.getByRole('link', { name: /Open the model page/ })).toHaveAttribute(
      'href',
      'https://huggingface.co/litert-community/medgemma-2-e4b-it-litert-lm',
    );
  });

  test('loads a model file, answers a question and sends attached pictures', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/health-education-assistant');
    await page.getByRole('checkbox').check();
    await page.locator('input[type="file"][accept=".litertlm"]').setInputFiles({
      name: 'medgemma-2-e4b-it.litertlm',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from('fake'),
    });
    const input = page.getByRole('textbox', { name: 'Your health question' });
    await expect(input).toBeVisible();

    await page.getByRole('button', { name: 'What are common signs of dehydration?' }).click();
    const log = page.getByRole('log');
    await expect(log).toContainText('ANSWER images=0');
    // Markdown is rendered: bold becomes <strong>, bullets become list items, no raw asterisks.
    await expect(log.locator('strong', { hasText: 'ANSWER' })).toBeVisible();
    await expect(log.getByRole('listitem')).toContainText('Please see a doctor.');
    await expect(log).not.toContainText('**');

    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    await page.locator('input[type="file"][accept="image/*"]').setInputFiles({ name: 'scan.png', mimeType: 'image/png', buffer: png });
    await expect(page.getByText('1 images attached')).toBeVisible();
    await input.fill('Describe this image');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(log).toContainText('ANSWER images=1');

    await page.getByRole('button', { name: 'Unload the model' }).click();
    await expect(page.getByRole('heading', { name: 'Load the model' })).toBeVisible();
  });

  test('rejects a file that is not a model', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'gpu', { value: {}, configurable: true });
    });
    await page.goto('/tools/health-education-assistant');
    await page.getByRole('checkbox').check();
    await page.locator('input[type="file"][accept=".litertlm"]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
    await expect(page.getByRole('alert')).toContainText('not a .litertlm model file');
  });

  test('is available in French', async ({ page }) => {
    await installMockEngine(page);
    await page.addInitScript(() => localStorage.setItem('beligh-lang', 'fr'));
    await page.goto('/tools/health-education-assistant');
    await expect(page.getByRole('heading', { name: 'Pas un avis médical' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Charger le modèle' })).toBeVisible();
  });
});

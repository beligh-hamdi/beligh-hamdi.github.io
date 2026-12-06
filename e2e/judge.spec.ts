import { expect, test, type Page } from '@playwright/test';

/** A scripted engine, so tests never download Laya. */
const installMockEngine = (page: Page) =>
  page.addInitScript(() => {
    type Question = { id: string; type: 'choice' | 'score' | 'noul'; options?: { key: string }[] };
    (window as unknown as { __LAYA_ENGINE__: unknown }).__LAYA_ENGINE__ = {
      async load() {
        await new Promise((resolve) => setTimeout(resolve, 50));
      },
      async judge(_state: string, questions: Question[]) {
        return questions.map((question) => {
          if (question.type === 'noul') return { id: question.id, type: 'noul', probabilities: [0.2, 0.8], yes: 0.8, confidence: 0.8 };
          const count = question.options?.length ?? 2;
          const probabilities = Array.from({ length: count }, (_, i) => (i === count - 1 ? 0.5 : 0.5 / (count - 1)));
          return question.type === 'choice'
            ? { id: question.id, type: 'choice', probabilities, choiceIndex: count - 1, confidence: 0.4 }
            : { id: question.id, type: 'score', probabilities, score: count - 1.5, confidence: 0.4 };
        });
      },
      async dispose() {},
    };
  });

test.describe('judge and decisions (Laya)', () => {
  test('is listed on the Tools page and opens', async ({ page }) => {
    await page.goto('/tools');
    const filter = page.getByRole('group', { name: 'Filter tools by type' });
    await filter.getByRole('button', { name: 'Decisions' }).click();
    await expect(page.getByRole('link', { name: 'Open Semantic search' })).toHaveCount(0);
    await page.getByRole('link', { name: /Open Judge and decisions/ }).click();
    await expect(page).toHaveURL(/\/tools\/judge$/);
    await expect(page.getByRole('heading', { level: 1, name: /Laya/ })).toBeVisible();
  });

  test('judges an example with confidence and a human-review gate', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/judge');
    await page.getByRole('button', { name: 'Download and start' }).click();
    await expect(page.getByLabel('Text to judge')).toBeVisible();
    await expect(page.getByLabel('Text to judge')).toHaveValue(/App crashes on launch/);

    await page.getByRole('button', { name: 'Judge', exact: true }).click();
    const results = page.getByRole('region', { name: 'Decisions' });
    await expect(results.getByTestId('verdict')).toHaveCount(3);
    await expect(results.getByTestId('verdict').first()).toHaveText('sales');
    await expect(results.getByText('Confidence 80%')).toBeVisible();
    // 80% is above the default 70% gate, 40% is below it.
    await expect(results.getByText('Act automatically')).toBeVisible();
    await expect(results.getByText('Send to a person').first()).toBeVisible();

    await page.getByLabel(/Act automatically above/).fill('0.9');
    await expect(results.getByText('Act automatically')).toHaveCount(0);
  });

  test('adds and removes questions, and switches examples', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/judge');
    await page.getByRole('button', { name: 'Download and start' }).click();
    await page.getByLabel('Add a yes or no question').fill('Is the customer a VIP?');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByText('Is the customer a VIP?')).toBeVisible();
    await page.getByRole('button', { name: 'Remove the question: Is the customer a VIP?' }).click();
    await expect(page.getByText('Is the customer a VIP?')).toHaveCount(0);

    await page.getByRole('group', { name: 'Example' }).getByRole('button', { name: 'Product review' }).click();
    await expect(page.getByLabel('Text to judge')).toHaveValue(/battery/);
  });

  test('explains the three decision formats and offers many examples', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/judge');
    await expect(page.getByRole('heading', { name: 'Three kinds of decision' })).toBeVisible();
    for (const name of ['Choice', 'Score', 'Yes or no']) await expect(page.getByRole('heading', { level: 3, name })).toBeVisible();
    await page.getByRole('button', { name: 'Download and start' }).click();
    await expect(page.getByRole('group', { name: 'Example' }).getByRole('button')).toHaveCount(12);
    await page.getByRole('group', { name: 'Example' }).getByRole('button', { name: 'Phishing check' }).click();
    await expect(page.getByLabel('Text to judge')).toHaveValue(/verify your password/);
  });

  test('is available in French', async ({ page }) => {
    await installMockEngine(page);
    await page.addInitScript(() => localStorage.setItem('beligh-lang', 'fr'));
    await page.goto('/tools/judge');
    await expect(page.getByRole('heading', { level: 1, name: /Laya/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Télécharger et démarrer' })).toBeVisible();
  });
});

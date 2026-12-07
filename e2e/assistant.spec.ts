import { expect, test, type Page } from '@playwright/test';

/** A scripted engine, so tests never download the multi-GB model. */
const installMockEngine = (page: Page) =>
  page.addInitScript(() => {
    (window as unknown as { __ASSISTANT_ENGINE__: unknown }).__ASSISTANT_ENGINE__ = {
      async load(_model: unknown, modelId: string) {
        (window as unknown as { __loadedModel: string }).__loadedModel = modelId;
        const delay = (window as unknown as { __loadDelay?: number }).__loadDelay ?? 50;
        await new Promise((resolve) => setTimeout(resolve, delay));
      },
      async ask({ userMessage, onText, signal }: { userMessage: string; onText: (t: string) => void; signal: AbortSignal }) {
        const hasEmail = userMessage.includes('@gmail.com');
        const hasResume = userMessage.includes('Resume: ');
        const words = ((hasEmail ? 'CONTEXT_HAS_EMAIL You can write by email.' : 'NO_EMAIL context.') + (hasResume ? ' CONTEXT_HAS_RESUME' : '')).split(' ');
        for (const word of words) {
          if (signal.aborted) return;
          onText(word + ' ');
          await new Promise((resolve) => setTimeout(resolve, 150));
        }
        return signal.aborted
          ? null
          : { decodeTokensPerSecond: 21.5, decodeTokens: 42, prefillTokensPerSecond: 150, prefillTokens: 300, firstTokenSeconds: 1.2 };
      },
      async dispose() {
        const w = window as unknown as { __disposed: number };
        w.__disposed = (w.__disposed ?? 0) + 1;
      },
    };
  });

test.describe('assistant', () => {
  test('is hidden when the browser has no WebGPU', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'gpu', { value: undefined, configurable: true });
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ask the assistant' })).toHaveCount(0);
  });

  test('asks to download first, then answers from the current page', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/contact');
    await page.getByRole('button', { name: 'Ask the assistant' }).click();
    const panel = page.getByRole('dialog', { name: 'Site assistant' });
    await expect(panel).toBeVisible();
    await expect(panel.getByText('Run the assistant on your device')).toBeVisible();

    await panel.getByRole('button', { name: 'Download and start' }).click();
    await panel.getByRole('button', { name: /Use Gemma 4 E2B/ }).click();
    const input = panel.getByRole('textbox', { name: 'Your question' });
    await expect(input).toBeVisible();

    await panel.getByRole('button', { name: 'How can I contact Beligh?' }).click();
    await expect(panel.getByRole('log')).toContainText('CONTEXT_HAS_EMAIL');
    await expect(panel.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact');
  });

  test('starts the recommended model automatically after 5 seconds', async ({ page }) => {
    await installMockEngine(page);
    await page.clock.install();
    await page.goto('/');
    await page.getByRole('button', { name: 'Ask the assistant' }).click();
    const panel = page.getByRole('dialog', { name: 'Site assistant' });
    await panel.getByRole('button', { name: 'Download and start' }).click();
    await expect(panel.getByRole('button', { name: /Use Gemma 4 E4B/ })).toBeVisible();
    await expect(panel.getByText('Recommended', { exact: true })).toBeVisible();
    await page.clock.runFor(4000);
    await expect(panel.getByRole('button', { name: /Use Gemma 4 E2B/ })).toBeVisible();
    await page.clock.runFor(1500);
    await expect(panel.getByRole('textbox', { name: 'Your question' })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __loadedModel: string }).__loadedModel)).toBe('e2b');
  });

  test('starts the chosen model immediately', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Ask the assistant' }).click();
    const panel = page.getByRole('dialog', { name: 'Site assistant' });
    await panel.getByRole('button', { name: 'Download and start' }).click();
    await panel.getByRole('button', { name: /Use Gemma 4 E4B/ }).click();
    await expect(panel.getByRole('textbox', { name: 'Your question' })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __loadedModel: string }).__loadedModel)).toBe('e4b');
  });

  test('cancelling the choice stops the countdown', async ({ page }) => {
    await installMockEngine(page);
    await page.clock.install();
    await page.goto('/');
    await page.getByRole('button', { name: 'Ask the assistant' }).click();
    const panel = page.getByRole('dialog', { name: 'Site assistant' });
    await panel.getByRole('button', { name: 'Download and start' }).click();
    await panel.getByRole('button', { name: 'Cancel' }).click();
    await page.clock.runFor(8000);
    await expect(panel.getByRole('button', { name: 'Download and start' })).toBeVisible();
    await expect(panel.getByRole('textbox', { name: 'Your question' })).toHaveCount(0);
  });

  test('shows tokens per second and device details', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/contact');
    await page.getByRole('button', { name: 'Ask the assistant' }).click();
    const panel = page.getByRole('dialog', { name: 'Site assistant' });
    await panel.getByRole('button', { name: 'Download and start' }).click();
    await panel.getByRole('button', { name: /Use Gemma 4 E2B/ }).click();
    await panel.getByRole('button', { name: 'How can I contact Beligh?' }).click();
    await expect(panel.getByText('21.5 tok/s · 42 tokens · first token in 1.2 s')).toBeVisible();

    await panel.getByRole('button', { name: 'Performance' }).click();
    const stats = panel.getByRole('region', { name: 'Performance' });
    await expect(stats.getByText('21.5 tok/s', { exact: true })).toBeVisible();
    await expect(stats.getByText('150 tok/s', { exact: true })).toBeVisible();
    await expect(stats.getByText(/logical cores/)).toBeVisible();
    await expect(stats.getByText(/do not expose live CPU or GPU load/)).toBeVisible();
    await panel.getByRole('button', { name: 'Performance' }).click();
    await expect(stats).toHaveCount(0);
  });

  test('can stop an answer and clear the chat', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Ask the assistant' }).click();
    const panel = page.getByRole('dialog', { name: 'Site assistant' });
    await panel.getByRole('button', { name: 'Download and start' }).click();
    await panel.getByRole('button', { name: /Use Gemma 4 E2B/ }).click();
    await panel.getByRole('textbox', { name: 'Your question' }).fill('What does Beligh specialize in?');
    await panel.getByRole('button', { name: 'Send' }).click();
    await panel.getByRole('button', { name: 'Stop' }).click();
    await expect(panel.getByRole('button', { name: 'Send' })).toBeVisible();
    await panel.getByRole('button', { name: 'Clear chat' }).click();
    await expect(panel.getByText('Try asking')).toBeVisible();
  });

  test('the button is an icon that opens and closes the assistant', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/blog');
    const button = page.getByRole('button', { name: 'Ask the assistant' });
    await expect(button).toHaveText(/^\s*smart_toy\s*$/); // icon only: no visible label
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await button.click();
    await expect(page.getByRole('dialog', { name: 'Site assistant' })).toBeVisible();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await button.click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  test('closes with Escape and returns focus to the button', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/blog');
    const button = page.getByRole('button', { name: 'Ask the assistant' });
    await button.click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(button).toBeFocused();
  });

  test('speaks French when the site language is French', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Options' }).click();
    await page.getByRole('menuitem', { name: /Switch language to/ }).click();
    await page.getByRole('button', { name: "Demander à l'assistant" }).click();
    await expect(page.getByRole('dialog', { name: 'Assistant du site' })).toBeVisible();
  });
});

test.describe('assistant full page', () => {
  test('is a tool on /tools and has no floating button', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools');
    await page.getByRole('link', { name: 'Open Site assistant' }).click();
    await expect(page).toHaveURL(/\/tools\/assistant$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Site assistant' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ask the assistant' })).toHaveCount(0);
  });

  test('also hides the drawer button on the canonical trailing-slash URL', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/assistant/');
    await expect(page.getByRole('heading', { level: 1, name: 'Site assistant' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ask the assistant' })).toHaveCount(0);
  });

  test('keeps an unsent draft when the drawer opens the full page', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Ask the assistant' }).click();
    const panel = page.getByRole('dialog', { name: 'Site assistant' });
    await panel.getByRole('button', { name: 'Download and start' }).click();
    await panel.getByRole('button', { name: /Use Gemma 4 E2B/ }).click();
    await panel.getByRole('textbox', { name: 'Your question' }).fill('half a quest');
    await panel.getByRole('button', { name: 'Open in full page' }).click();
    await expect(page.getByRole('textbox', { name: 'Your question' })).toHaveValue('half a quest');
  });

  test('answers resume questions from the resume and links its PDF', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/assistant');
    await page.getByRole('button', { name: 'Download and start' }).click();
    await page.getByRole('button', { name: /Use Gemma 4 E2B/ }).click();
    await page.getByRole('textbox', { name: 'Your question' }).fill('What did Beligh do at Intact with Kafka and OpenShift?');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByRole('log')).toContainText('CONTEXT_HAS_RESUME');
    const source = page.getByRole('log').getByRole('link', { name: /Resume: / });
    await expect(source).toHaveAttribute('href', /\/data\/.+Resume\.pdf$/);
    await expect(source).toHaveAttribute('target', '_blank');
  });

  test('downloads, answers in formatted text and keeps the chat when the drawer opens', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/assistant');
    await page.getByRole('button', { name: 'Download and start' }).click();
    await page.getByRole('button', { name: /Use Gemma 4 E2B/ }).click();
    await page.getByRole('button', { name: 'What is on this site?' }).click();
    await expect(page.getByRole('log')).toContainText('NO_EMAIL');

    await page.getByRole('link', { name: 'All tools' }).click();
    const fab = page.getByRole('button', { name: 'Ask the assistant' });
    await expect(fab).toBeVisible();
    await fab.click();
    await expect(page.getByRole('dialog', { name: 'Site assistant' }).getByRole('log')).toContainText('NO_EMAIL');
  });

  test('starts without asking once the model is downloaded, and frees it when you leave the page', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/assistant');
    await page.getByRole('button', { name: 'Download and start' }).click();
    await page.getByRole('button', { name: /Use Gemma 4 E2B/ }).click();
    await expect(page.getByRole('textbox', { name: 'Your question' })).toBeVisible();

    // Leaving the page unloads the model but keeps it downloaded.
    await page.getByRole('link', { name: 'All tools' }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __disposed?: number }).__disposed ?? 0)).toBe(1);

    // Coming back starts it again with no question and no model choice.
    await page.getByRole('link', { name: /Open Site assistant|Site assistant/ }).first().click();
    await expect(page).toHaveURL(/\/tools\/assistant$/);
    await expect(page.getByRole('textbox', { name: 'Your question' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Download and start' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Use Gemma 4 E2B/ })).toHaveCount(0);
  });

  test('leaving the page during an answer lets it finish, then the drawer restarts the model', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/tools/assistant');
    await page.getByRole('button', { name: 'Download and start' }).click();
    await page.getByRole('button', { name: /Use Gemma 4 E2B/ }).click();
    await page.getByRole('button', { name: 'What is on this site?' }).click();
    await page.getByRole('link', { name: 'All tools' }).click();

    await page.getByRole('button', { name: 'Ask the assistant' }).click();
    const panel = page.getByRole('dialog', { name: 'Site assistant' });
    await expect(panel.getByRole('log')).toContainText('NO_EMAIL context.');
    const input = panel.getByRole('textbox', { name: 'Your question' });
    await input.fill('How can I contact Beligh?');
    await panel.getByRole('button', { name: 'Send' }).click();
    await expect(panel.getByRole('log')).toContainText('CONTEXT_HAS_EMAIL');
  });

  test('leaving while the model loads and coming back still starts it', async ({ page }) => {
    await installMockEngine(page);
    // Read by the mock engine at load time (init scripts run in no guaranteed order). Long enough that the
    // "Starting the model…" state is still there after the page-change loading indicator (420 ms) on slow CI.
    await page.addInitScript(() => {
      (window as unknown as { __loadDelay: number }).__loadDelay = 2500;
    });
    await page.goto('/tools/assistant');
    await page.getByRole('button', { name: 'Download and start' }).click();
    await page.getByRole('button', { name: /Use Gemma 4 E2B/ }).click();
    const input = page.getByRole('textbox', { name: 'Your question' });
    await expect(input).toBeVisible();

    // Leave, come back: the stored model restarts by itself; leave again while it is still loading.
    await page.getByRole('link', { name: 'All tools' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Site assistant' })).toHaveCount(0);
    await page.goBack();
    await expect(page.getByText('Starting the model…')).toBeVisible();
    await page.goForward();
    await expect(page.getByRole('heading', { level: 1, name: 'Site assistant' })).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/tools\/assistant$/);
    await expect(input).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /Use Gemma 4 E2B/ })).toHaveCount(0);
  });

  test('a page that died while the model loaded does not start it again by itself', async ({ page }) => {
    await installMockEngine(page);
    // The marker left by a load that never finished (the browser killed the page); set on the first load only.
    await page.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('beligh-assistant-loading', '1');
    });
    await page.goto('/tools/assistant');
    await expect(page.getByRole('alert')).toContainText('does not have enough memory');
    await expect(page.getByRole('alert').getByRole('button', { name: "Delete downloaded model" })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __loadedModel?: string }).__loadedModel)).toBeUndefined();

    await page.getByRole('alert').getByRole('button', { name: "Try again" }).click();
    await expect(page.getByRole('textbox', { name: 'Your question' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('beligh-assistant-loading'))).toBeNull();

    // A normal reload after a successful start shows no warning.
    await page.reload();
    await expect(page.getByRole('button', { name: 'Download and start' })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('the drawer can open the full page and closes itself', async ({ page }) => {
    await installMockEngine(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Ask the assistant' }).click();
    await page.getByRole('button', { name: 'Open in full page' }).click();
    await expect(page).toHaveURL(/\/tools\/assistant$/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1, name: 'Site assistant' })).toBeVisible();
  });
});

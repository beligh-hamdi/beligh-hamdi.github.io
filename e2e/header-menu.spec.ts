import { expect, test } from '@playwright/test';

test.describe('header options menu', () => {
  test('holds the language, theme, palette and reload options', async ({ page }) => {
    await page.goto('/');
    const trigger = page.getByRole('button', { name: 'Options' });
    await expect(trigger).toBeVisible();
    await trigger.click();
    const menu = page.getByRole('menu', { name: 'Options' });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Reload the latest version' })).toBeVisible();
    await expect(menu.getByRole('menuitem').first()).toBeFocused();

    const theme = menu.getByRole('group', { name: 'Theme', exact: true });
    const choices = theme.getByRole('menuitemradio');
    for (const [index, name] of ['System', 'Dark', 'Light'].entries()) {
      await expect(choices.nth(index)).toHaveAccessibleName(name);
    }
    await expect(theme.getByRole('menuitemradio', { name: 'Light' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    const dark = theme.getByRole('menuitemradio', { name: 'Dark' });
    await dark.click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(dark).toHaveAttribute('aria-checked', 'true');

    const radios = menu.getByRole('group', { name: 'Theme color' }).getByRole('menuitemradio');
    await radios.last().click();
    await expect(radios.last()).toHaveAttribute('aria-checked', 'true');

    await menu.getByRole('menuitem', { name: /Switch language to/ }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('System theme follows the device, also after a reload', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    const html = page.locator('html');
    await expect(html).not.toHaveClass(/dark/); // light is the default, whatever the device says

    await page.getByRole('button', { name: 'Options' }).click();
    await page.getByRole('menuitemradio', { name: 'System' }).click();
    await expect(html).toHaveClass(/dark/);
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).not.toHaveClass(/dark/);
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveClass(/dark/);

    await page.reload();
    await expect(html).toHaveClass(/dark/);
    expect(await page.evaluate(() => localStorage.getItem('beligh-theme'))).toBe('system');
  });

  test('opens with the keyboard and moves with the arrow keys', async ({ page }) => {
    await page.goto('/about');
    const trigger = page.getByRole('button', { name: 'Options' });
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    const items = page.getByRole('menu').locator('[role^="menuitem"]');
    await expect(items.first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(items.nth(1)).toBeFocused();
    await page.keyboard.press('End');
    await expect(items.last()).toBeFocused();
    await page.mouse.click(5, 400);
    await expect(page.getByRole('menu')).toHaveCount(0);

    // ArrowUp opens on the last item; Tab closes and moves on from the button.
    await trigger.focus();
    await page.keyboard.press('ArrowUp');
    await expect(items.last()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(trigger).not.toBeFocused();
    expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
  });
});

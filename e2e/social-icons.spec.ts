import { expect, test } from '@playwright/test';

const SOCIALS = [
  { name: 'LinkedIn', href: 'https://www.linkedin.com/in/beligh/' },
  { name: 'GitHub', href: 'https://github.com/beligh-hamdi' },
  { name: 'Medium', href: 'https://medium.com/@beligh.hamdi' },
  { name: 'X / Twitter', href: 'https://twitter.com/belighpro' },
];

test('the footer links to LinkedIn and GitHub only, with their logos', async ({ page }) => {
  await page.goto('/');
  const footer = page.getByRole('contentinfo').getByRole('list', { name: 'Social profiles' });
  await expect(footer.getByRole('link')).toHaveCount(2);
  for (const social of SOCIALS.slice(0, 2)) {
    const link = footer.getByRole('link', { name: new RegExp(`^${social.name.replace('/', '\\/')}`) });
    await expect(link).toHaveAttribute('href', social.href);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link.locator('svg')).toHaveCount(1);
  }
});

test('the contact page shows the brand logos', async ({ page }) => {
  await page.goto('/contact');
  for (const social of SOCIALS) {
    await expect(page.getByRole('link', { name: new RegExp(social.name.replace('/', '\\/')) }).locator('svg').first()).toBeVisible();
  }
});

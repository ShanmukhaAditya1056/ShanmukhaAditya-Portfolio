import { expect, openHome, test } from './fixtures.js';

// Everything that loads code or assets on demand, under the production CSP: no errors, no missing files.
const ROUTES = ['/recruiter', '/hr', '/playground', '/projects/mulegraph-ai', '/projects/devtrack', '/projects/cyberguard-ai', '/projects/multi-college-library', '/projects/hybrid-crypto-framework', '/projects/bookflix'];

test('preview sends the production security headers', async ({ request }) => {
  const headers = (await request.get('/')).headers();
  expect(headers['content-security-policy']).toContain("default-src 'self'");
  expect(headers['x-content-type-options']).toBe('nosniff');
});

for (const path of [...ROUTES, '/gallery']) {
  test(`${path} loads cleanly on a direct visit`, async ({ page, problems }) => {
    await page.goto(path);
    await page.keyboard.press('Escape'); // any intro
    await expect(page.locator('h1').first()).toBeVisible();
    await page.waitForTimeout(1500);
    expect(problems).toEqual([]);
  });
}

test('the home page scrolls end to end without errors', async ({ page, problems }) => {
  test.slow();
  await openHome(page);
  for (const id of ['about', 'skills', 'experience', 'projects', 'contact']) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
  }
  expect(problems).toEqual([]);
});

test('an unknown address shows the 404 page', async ({ page }) => {
  await page.goto('/nope');
  await expect(page.locator('h1').first()).toBeVisible();
});

import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';

const projects = JSON.parse(readFileSync(new URL('../../shared/projects.json', import.meta.url)));
const json = (body, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });

/**
 * Every test runs with the API and GitHub mocked, so no test can send a real email or depend on a
 * third party. `problems` collects page errors, console errors and failed same-origin requests.
 */
export const test = base.extend({
  problems: [
    async ({ page, baseURL }, use) => {
      const problems = [];
      page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
      // Firefox logs a font fetch that a reload or navigation cancelled; fonts come from Google, not this site
      page.on('console', (m) => m.type() === 'error' && !m.text().includes('downloadable font') && problems.push(`console: ${m.text()}`));
      page.on('response', (r) => r.status() >= 400 && r.url().startsWith(baseURL) && problems.push(`http ${r.status()}: ${r.url()}`));
      await page.route('**/api/contact', (r) => r.fulfill(json({ success: true, message: 'Message received.' }, 201)));
      await page.route('**/api/health', (r) => r.fulfill(json({ success: true, status: 'ok' })));
      await page.route('**/api/projects', (r) => r.fulfill(json({ success: true, data: projects })));
      await page.route('**/api/github-projects', (r) => r.fulfill(json({ success: true, data: [] })));
      await page.route('https://api.github.com/**', (r) => r.fulfill(json([])));
      await use(problems);
    },
    { auto: true },
  ],
});

/** Skip the intro (and the "who's viewing?" question) and wait until every home section has mounted. */
export async function openHome(page, path = '/') {
  await page.addInitScript(() => {
    localStorage.setItem('sa-audience', 'visitor');
  });
  await page.goto(path);
  const intro = page.locator('.intro');
  if (await intro.isVisible()) await page.keyboard.press('Escape');
  await expect(intro).toHaveCount(0);
  await expect(page.locator('#main')).toHaveCSS('opacity', '1'); // the intro must hand the page back visible
  await expect(page.locator('#contact')).toBeAttached({ timeout: 20_000 });
}

/** Client-side navigation, the same way the site's own links do it (src/lib/router.jsx). */
export const go = (page, to) =>
  page.evaluate((url) => {
    window.history.pushState(null, '', url);
    window.dispatchEvent(new Event('portfolio:navigate'));
  }, to);

export { expect };

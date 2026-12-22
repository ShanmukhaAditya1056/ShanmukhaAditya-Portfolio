import { expect, go, openHome, test } from './fixtures.js';

const PAGES = [
  ['/recruiter', /Shanmukha Aditya/],
  ['/hr', /Shanmukha Aditya/],
  ['/playground', /Creative frontend experiments/],
  ['/gallery', /3D Project Gallery/],
  ['/projects/mulegraph-ai', /MuleGraph/],
];

test('leaving the home page does not blank the site', async ({ page, problems }) => {
  test.slow(); // five page loads, with 3D, in one test
  for (const [path, heading] of PAGES) {
    await openHome(page);
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await go(page, path);
    await expect(page.locator('h1').first()).toContainText(heading);
  }
  expect(problems).toEqual([]);
});

test('survives rapid navigation', async ({ page, problems }) => {
  test.slow(); // thirty navigations, with 3D, in one test
  await openHome(page);
  for (let round = 0; round < 3; round += 1) {
    for (const [path] of PAGES) {
      await go(page, path);
      await page.waitForTimeout(60);
      await go(page, '/');
      await page.waitForTimeout(60);
    }
  }
  await go(page, '/recruiter');
  await expect(page.locator('h1').first()).toContainText('Shanmukha Aditya');
  expect(problems).toEqual([]);
});

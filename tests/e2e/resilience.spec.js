import { expect, go, openHome, test } from './fixtures.js';

/** Make every canvas refuse a WebGL context, as on a machine with 3D switched off. */
const disableWebGL = (page) =>
  page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContext(type, ...rest) {
      return /webgl/i.test(type) ? null : real.call(this, type, ...rest);
    };
  });

test.describe('without WebGL', () => {
  test.beforeEach(({ page }) => disableWebGL(page));

  test('the network sculpture shows a still drawing', async ({ page, problems }) => {
    await page.goto('/playground');
    await page.getByRole('button', { name: /Launch Network sculpture/ }).click();
    await expect(page.locator('[data-webgl="unavailable"]')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(problems).toEqual([]);
  });

  test('the gallery still lists its stations', async ({ page, problems }) => {
    await page.goto('/gallery');
    await expect(page.getByText('3D is unavailable in this browser')).toBeVisible();
    await page.getByRole('button', { name: 'DevTrack' }).click();
    await expect(page.getByRole('heading', { level: 2 })).toContainText('DevTrack');
    expect(problems).toEqual([]);
  });
});

test('a page chunk that fails to load shows recovery, not a blank screen', async ({ page }) => {
  await page.route(/\/assets\/Brief-.*\.js$/, (r) => r.abort());
  await openHome(page);
  await go(page, '/recruiter');
  await expect(page.getByRole('alert').filter({ hasText: 'did not load' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to the home page' })).toBeVisible();
  await expect(page.locator('footer')).toBeAttached();
  // leaving the broken page clears the error
  await go(page, '/playground');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Creative frontend experiments');
});

test('every playground experiment launches and closes, one at a time', async ({ page, problems }) => {
  await page.goto('/playground');
  await page.getByRole('button', { name: /Launch Network sculpture/ }).click();
  // a browser without WebGL (Firefox on a CI runner) gets the still drawing, which is the behaviour being promised
  await expect(page.locator('#exp-card-network canvas, #exp-card-network svg[role="img"]').first()).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: /Launch Desktop sculpture/ }).click();
  await expect(page.locator('#exp-card-network canvas')).toHaveCount(0);
  await expect(page.locator('#exp-card-sculpture [data-engine]')).toBeVisible();
  await page.getByRole('button', { name: 'Close demo' }).click();
  await expect(page.locator('[data-engine]')).toHaveCount(0);
  expect(problems).toEqual([]);
});

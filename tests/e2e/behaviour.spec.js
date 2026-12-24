import { expect, go, openHome, test } from './fixtures.js';

test.describe('intro', () => {
  test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('sa-audience', 'visitor')));

  test('plays once per session, can be skipped from the keyboard and replayed', async ({ page, problems }) => {
    await page.goto('/', { waitUntil: 'commit' }); // on a slow machine the intro can end before the page's load event
    await expect(page.locator('.intro')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator('.intro')).toHaveCount(0);
    await expect(page.locator('#main')).toHaveCSS('opacity', '1');
    await page.reload();
    await expect(page.locator('.intro')).toHaveCount(0);
    await expect(page.locator('h1')).toBeVisible();
    await page.getByRole('button', { name: /replay/i }).first().click();
    await expect(page.locator('.intro')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.intro')).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test('ends by itself', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.intro')).toHaveCount(0, { timeout: 12_000 });
  });

  for (const path of ['/recruiter', '/hr', '/projects/devtrack']) {
    test(`does not play on a direct visit to ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('.intro')).toHaveCount(0);
    });
  }
});

test('the receipt follows the last key pressed, however fast', async ({ page }) => {
  await openHome(page);
  const keys = page.getByRole('group', { name: 'What to print' });
  await keys.scrollIntoViewIfNeeded();
  for (const name of ['Work', 'Certs', 'Edu', 'All', 'Certs']) await keys.getByRole('button', { name }).click();
  await expect(keys.getByRole('button', { name: 'Certs' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.rc__head')).toContainText('CERTS ONLY');
  await expect(page.locator('.rc__k').filter({ hasText: 'Internships' })).toHaveCount(0);
});

test('a certificate without a file says so and requests nothing', async ({ page, problems }) => {
  const asked = [];
  page.on('request', (r) => r.url().includes('full-stack-web-development') && asked.push(r.url()));
  await page.goto('/recruiter');
  await expect(page.getByText('Certificate file not available yet')).toBeVisible();
  expect(asked).toEqual([]);
  expect(problems).toEqual([]);
});

test('each project can be opened directly', async ({ page }) => {
  await openHome(page);
  const direct = page.getByRole('navigation', { name: 'Open a project directly' });
  await direct.scrollIntoViewIfNeeded();
  await direct.getByRole('link', { name: 'DevTrack' }).click();
  await expect(page).toHaveURL(/\/projects\/devtrack/);
});

test('the keyboard legend fits without sideways scrolling and ignores typing', async ({ page }) => {
  await openHome(page);
  await page.keyboard.press('l');
  const sheet = page.locator('.kb__sheet');
  await expect(sheet).toBeVisible();
  expect(await sheet.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  const name = page.locator('#name');
  await name.scrollIntoViewIfNeeded();
  await name.fill('');
  await name.pressSequentially('pearl');
  await expect(name).toHaveValue('pearl');
  await expect(sheet).toHaveCount(0);
});

test('Back returns to where the reader was', async ({ page }) => {
  await openHome(page);
  await page.locator('#projects').scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const before = await page.evaluate(() => window.scrollY);
  await go(page, '/playground');
  await page.evaluate(() => window.scrollTo(0, 0));
  await go(page, '/recruiter');
  await page.goBack();
  await page.goBack();
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 8000 }).toBeGreaterThan(before - 120);
});

test('menu: focus moves in, Escape closes, focus returns', async ({ page }) => {
  await openHome(page);
  const button = page.getByRole('button', { name: 'Open menu' });
  await button.click();
  const menu = page.getByRole('dialog', { name: 'Site menu' });
  await expect(menu.locator('.menu__link:focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(button).toBeFocused();
});

for (const [width, height] of [[320, 640], [375, 812], [768, 1024], [900, 700], [1024, 768], [1200, 800], [1280, 720], [1366, 768], [1440, 900], [1920, 1080]]) {
  test(`hero labels keep clear of the text at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openHome(page);
    await page.waitForTimeout(3200); // labels pop in last
    const hits = await page.evaluate(() => {
      const boxes = (s) => [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect());
      const text = boxes('.hr__name, .hr__tagline, .hr__intro, .hr__ctas > *');
      return boxes('.hr__sticker').filter(
        (a) => a.left < 0 || a.right > window.innerWidth || text.some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
      ).length;
    });
    expect(hits).toBe(0);
  });
}

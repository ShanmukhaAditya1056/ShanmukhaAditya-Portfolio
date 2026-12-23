import { readFileSync } from 'node:fs';
import { expect, openHome, test } from './fixtures.js';

const URL_ = 'https://shanmukhaaditya-portfolio.vercel.app/';

test.describe('share on a computer', () => {
  test.skip(({ isMobile }) => isMobile, 'phones get the system share sheet');

  test('the nav button opens the share card with QR, link and targets', async ({ page, problems }) => {
    await openHome(page);
    const button = page.getByRole('button', { name: 'Share this portfolio' }).first();
    await button.click();
    const card = page.getByRole('dialog', { name: 'Share this portfolio' });
    await expect(card).toBeVisible();
    await expect(card.getByRole('img', { name: `QR code for ${URL_}` })).toBeVisible();
    await expect(card.getByRole('textbox', { name: 'Portfolio link' })).toHaveValue(URL_);
    await expect(card.getByRole('link', { name: /LinkedIn/ })).toHaveAttribute('href', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(URL_)}`);
    await expect(card.getByRole('link', { name: /WhatsApp/ })).toHaveCount(0);
    await expect(card.getByRole('link', { name: 'Email' })).toHaveAttribute('href', /^mailto:\?subject=/);
    await page.keyboard.press('Escape');
    await expect(card).toHaveCount(0);
    await expect(button).toBeFocused();
    expect(problems).toEqual([]);
  });

  test('Copy link puts the URL on the clipboard', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only in Playwright');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await openHome(page);
    await page.getByRole('button', { name: 'Share this portfolio' }).first().click();
    await page.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByText('Link copied to clipboard')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(URL_);
  });

  test('the footer and the command palette open it too', async ({ page }) => {
    await openHome(page);
    await page.locator('footer').getByRole('button', { name: 'Share this portfolio' }).click();
    await expect(page.getByRole('dialog', { name: 'Share this portfolio' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Share this portfolio' })).toHaveCount(0);
    await page.keyboard.press('Control+k');
    const search = page.getByRole('combobox', { name: 'Search commands' });
    await expect(search).toBeFocused();
    await search.fill('share this');
    await search.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Share this portfolio' })).toBeVisible();
  });
});

test('phones share through the system share sheet', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch devices only');
  await page.addInitScript(() => {
    window.__shared = [];
    navigator.share = async (data) => void window.__shared.push(data);
  });
  await openHome(page);
  await page.getByRole('button', { name: 'Share this portfolio' }).first().click();
  await expect.poll(() => page.evaluate(() => window.__shared)).toEqual([expect.objectContaining({ url: URL_ })]);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('the hero says I am open to work', async ({ page }) => {
  await openHome(page);
  await expect(page.locator('.hr__open')).toContainText('Open to work');
  await expect(page.locator('.hr__open')).toContainText('Graduating May 2027');
});

test('the Contact rolodex saves a contact card', async ({ page, isMobile }) => {
  test.skip(isMobile, 'downloads are checked on desktop');
  await openHome(page);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Contact card' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Save to contacts/ }).click()]);
  expect(download.suggestedFilename()).toBe('Shanmukha-Aditya.vcf');
  const text = readFileSync(await download.path(), 'utf8');
  expect(text).toContain('FN:Shanmukha Aditya');
  expect(text).toContain(`URL;TYPE=Portfolio:${URL_}`);
});

test('the install manifest and service worker are served', async ({ page, request }) => {
  for (const path of ['/manifest.webmanifest', '/sw.js', '/share-qr.svg', '/logo-192.png', '/logo-maskable-512.png']) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
  await page.goto('/');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');
});

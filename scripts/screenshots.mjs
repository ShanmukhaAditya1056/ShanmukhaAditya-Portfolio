// Full-page screenshots of the key pages, for before/after comparison and the responsive sweep.
//   node scripts/screenshots.mjs <baseURL> <outDir> [widths] [themes]
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [base, out, widthArg = '390,1366', themeArg = 'day'] = process.argv.slice(2);
if (!base || !out) throw new Error('usage: node scripts/screenshots.mjs <baseURL> <outDir> [widths] [themes]');
const PAGES = ['/', '/recruiter', '/hr', '/playground', '/gallery', '/projects/mulegraph-ai', '/projects/devtrack'];
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
for (const width of widthArg.split(',').map(Number)) {
  for (const theme of themeArg.split(',')) {
    const context = await browser.newContext({ viewport: { width, height: width < 700 ? 844 : 800 }, reducedMotion: 'reduce', hasTouch: width < 700 });
    await context.addInitScript((t) => {
      localStorage.setItem('sa-audience', 'visitor');
      localStorage.setItem('sa-pet-hidden', '1');
      if (t === 'night') localStorage.setItem('sa-theme', 'paper');
    }, theme);
    await context.route('**/api/**', (r) => r.fulfill({ status: 404, body: '' }));
    const page = await context.newPage();
    for (const path of PAGES) {
      await page.goto(base + path);
      if (await page.locator('.intro').isVisible()) await page.keyboard.press('Escape');
      await page.locator('.intro').waitFor({ state: 'detached' });
      if (path === '/') await page.locator('#contact').waitFor({ state: 'attached' });
      await page.waitForTimeout(800);
      const name = `${path.replaceAll('/', '_').replace(/^_$/, '_home').slice(1)}-${width}-${theme}.jpg`;
      await page.screenshot({ path: `${out}/${name}`, fullPage: true, quality: 70, type: 'jpeg' });
    }
    await context.close();
  }
}
await browser.close();

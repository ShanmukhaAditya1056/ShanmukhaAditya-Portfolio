import AxeBuilder from '@axe-core/playwright';
import { expect, openHome, test } from './fixtures.js';

const PAGES = ['/', '/recruiter', '/hr', '/playground', '/gallery', '/projects/mulegraph-ai', '/projects/bookflix'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** One line per violation, so a failure names the rule, the element and the measured values. */
const summary = (violations) =>
  violations.flatMap((v) => v.nodes.slice(0, 6).map((n) => `${v.id} [${v.impact}] ${n.target.join(' ')} :: ${n.failureSummary?.split('\n').slice(1).join(' ')}`));

for (const theme of ['day', 'night']) {
  for (const path of PAGES) {
    test(`has no WCAG A/AA violations: ${path} (${theme})`, async ({ page }) => {
      test.slow(); // the 3D pages are software-rendered in CI and on a busy laptop
      // Reduced motion: everything is in its final place, so nothing is measured half faded in.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      if (theme === 'night') await page.addInitScript(() => localStorage.setItem('sa-theme', 'paper'));
      if (path === '/') {
        await openHome(page);
        // sections mount and reveal as they are reached
        for (const id of ['about', 'skills', 'experience', 'projects', 'contact']) {
          await page.locator(`#${id}`).scrollIntoViewIfNeeded();
          await page.waitForTimeout(400);
        }
      } else {
        await page.goto(path);
        await expect(page.locator('h1').first()).toBeVisible();
      }
      await page.waitForTimeout(800);
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(summary(violations)).toEqual([]);
    });
  }
}

import { expect, openHome, test } from './fixtures.js';

const fire = (page, name, detail) => page.evaluate(([n, d]) => window.dispatchEvent(new CustomEvent(n, { detail: d })), [name, detail]);
const button = (page, name) => page.getByRole('button', { name }).first();

/** [name, the control that has focus when it opens, how it opens] */
const DIALOGS = [
  ['command palette', (p) => p.locator('#contact-name, #contact input').first(), (p) => p.keyboard.press('Control+k')],
  ['shortcut list', (p) => button(p, /menu/i), (p) => fire(p, 'portfolio:open-shortcuts')],
  ['résumé', (p) => button(p, /menu/i), (p) => fire(p, 'portfolio:open-resume')],
  ['site menu', (p) => button(p, /menu/i), (p) => p.keyboard.press('Enter')],
  ['certificate', (p) => p.getByRole('link', { name: /^view .* certificate$/i }).first(), (p) => p.keyboard.press('Enter')],
  ['ID card', (p) => button(p, /clearance card/i), (p) => p.keyboard.press('Enter')],
];

for (const [width, height] of [[320, 640], [1366, 768]]) {
  for (const [name, trigger, open] of DIALOGS) {
    test(`${name} dialog fits, holds focus and hands it back at ${width}px`, async ({ page, problems }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openHome(page);
      const from = trigger(page);
      await from.scrollIntoViewIfNeeded();
      await from.focus();
      await open(page);

      const dialog = page.locator('[role="dialog"]:visible').last();
      await expect(dialog).toBeVisible();
      await page.waitForTimeout(700);
      const box = await dialog.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(-1);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 1);

      for (let i = 0; i < 12; i += 1) {
        await page.keyboard.press('Tab');
        const inside = await page.evaluate(() => {
          const open = [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.checkVisibility());
          return open.some((d) => d.contains(document.activeElement));
        });
        expect(inside, `focus left the dialog after ${i + 1} tabs`).toBe(true);
      }

      await page.keyboard.press('Escape');
      await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
      await expect(from).toBeFocused();
      expect(problems).toEqual([]);
    });
  }
}

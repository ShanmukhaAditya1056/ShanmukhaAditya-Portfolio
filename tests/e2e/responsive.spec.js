import { expect, openHome, test } from './fixtures.js';

const SIZES = [
  [320, 640], [360, 740], [375, 812], [390, 844], [414, 896], [768, 1024],
  [1024, 768], [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440],
  [844, 390], // a phone on its side
];
const PAGES = ['/', '/recruiter', '/hr', '/playground', '/gallery', '/projects/mulegraph-ai', '/projects/bookflix'];

/**
 * Buttons, links and fields that stick out past either side of the screen with no way to scroll to them.
 * Anything inside a horizontal scroller, or hidden, is left out.
 */
const unreachable = () => {
  const out = [];
  const width = document.documentElement.clientWidth;
  for (const el of document.querySelectorAll('a[href], button, input, textarea, select')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || (r.left >= -1 && r.right <= width + 1)) continue;
    if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    if (r.right <= 0 || r.left >= width) continue; // parked fully off screen (skip links, closed drawers)
    // the mascot tucks itself into the corner off what it covers (mid-slide when measured); a finger-sized part must stay showing
    if (el.closest('.pet') && Math.min(r.right, width) - Math.max(r.left, 0) >= 24) continue;
    let p = el.parentElement;
    while (p && !(/(auto|scroll)/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1)) p = p.parentElement;
    if (p) continue;
    out.push(`${el.tagName.toLowerCase()}.${el.className?.toString().split(' ')[0]} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}" ${Math.round(r.left)}..${Math.round(r.right)} of ${width}`);
  }
  return out;
};

for (const [width, height] of SIZES) {
  test(`fits a ${width}×${height} screen`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const found = [];
    for (const path of PAGES) {
      if (path === '/') await openHome(page);
      else {
        await page.goto(path);
        await expect(page.locator('h1').first(), `${path} shows its heading`).toBeVisible();
      }
      for (const id of path === '/' ? ['about', 'skills', 'experience', 'projects', 'contact'] : [null]) {
        if (id) await page.locator(`#${id}`).scrollIntoViewIfNeeded();
        await page.waitForTimeout(250);
      }
      const extra = await page.evaluate(() => document.scrollingElement.scrollWidth - document.documentElement.clientWidth);
      if (extra > 0) found.push(`${path}: page scrolls sideways by ${extra}px`);
      found.push(...(await page.evaluate(unreachable)).map((s) => `${path}: ${s}`));
    }
    expect(found).toEqual([]);
  });
}

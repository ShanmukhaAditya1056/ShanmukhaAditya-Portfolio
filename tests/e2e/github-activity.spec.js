import { expect, githubActivity, openHome, test } from './fixtures.js';

const box = (page) => page.locator('section.gh');

test('the GitHub box shows the profile numbers, calendar and profile link', async ({ page, problems }) => {
  await openHome(page);
  await box(page).scrollIntoViewIfNeeded();
  await expect(box(page).getByRole('heading', { name: '@ShanmukhaAditya1056' })).toBeVisible();
  const stats = box(page).locator('.gh__stat');
  await expect(stats.filter({ hasText: 'Repositories' })).toContainText('36');
  await expect(stats.filter({ hasText: 'Contributions' })).toContainText(String(githubActivity.contributions));
  await expect(stats.filter({ hasText: 'Stars' })).toContainText('2');
  await expect(stats.filter({ hasText: 'Followers' })).toContainText('1');
  await expect(box(page).locator('rect.gh__day')).toHaveCount(githubActivity.days.length);
  await expect(box(page).getByRole('img', { name: /contributions from/ })).toBeVisible();
  const link = box(page).getByRole('link', { name: /View GitHub profile/ });
  await expect(link).toHaveAttribute('href', githubActivity.profileUrl);
  await expect(link).toHaveAttribute('target', '_blank');
  expect(problems).toEqual([]);
});

test('a day shows its count and date on hover or tap', async ({ page, isMobile }) => {
  await openHome(page);
  await box(page).scrollIntoViewIfNeeded();
  const day = box(page).locator('rect.gh__day').nth(5); // 2025-12-26: 5 contributions
  if (isMobile) await day.tap();
  else await day.hover();
  await expect(box(page).locator('.gh__tip')).toHaveText('5 contributions on Fri, Dec 26, 2025');
});

test('the box does not widen the page on small screens', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await openHome(page);
  await box(page).scrollIntoViewIfNeeded();
  await expect(box(page).locator('rect.gh__day').first()).toBeAttached();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('a failed load shows an error with a working retry', async ({ page }) => {
  let fail = true;
  await page.route('https://api.github.com/**', (r) => (fail ? r.abort() : r.fallback()));
  await page.route('**/api/github-activity', (r) =>
    fail ? r.abort() : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: githubActivity }) })
  );
  await openHome(page);
  await box(page).scrollIntoViewIfNeeded();
  await expect(box(page).getByRole('alert')).toContainText('could not be loaded');
  fail = false;
  await box(page).getByRole('button', { name: 'Retry' }).click();
  await expect(box(page).locator('.gh__stat').first()).toContainText('36');
});

test('the numbers stay when only the calendar is missing', async ({ page }) => {
  await page.route('**/api/github-activity', (r) =>
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { ...githubActivity, days: null, contributions: null } }) })
  );
  await openHome(page);
  await box(page).scrollIntoViewIfNeeded();
  await expect(box(page).getByText('Contribution graph unavailable right now.')).toBeVisible();
  await expect(box(page).locator('.gh__stat').first()).toContainText('36');
});

test('when the API is rate-limited, the browser fetches the numbers from GitHub itself', async ({ page }) => {
  const { days, contributions, login, profileUrl } = githubActivity;
  await page.route('**/api/github-activity', (r) =>
    r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: { login, profileUrl, avatarUrl: null, repos: null, followers: null, stars: null, contributions, days, partial: true } }),
    })
  );
  const ok = (body) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('https://api.github.com/users/*/repos*', (r) => r.fulfill(ok([{ stargazers_count: 4 }, { stargazers_count: 3 }])));
  await page.route(/api\.github\.com\/users\/[^/]+$/, (r) =>
    r.fulfill(ok({ login, name: 'Aditya', avatar_url: '/logo-mark.svg', html_url: profileUrl, public_repos: 41, followers: 9 }))
  );
  await openHome(page);
  await box(page).scrollIntoViewIfNeeded();
  const stats = box(page).locator('.gh__stat');
  await expect(stats.filter({ hasText: 'Repositories' })).toContainText('41');
  await expect(stats.filter({ hasText: 'Stars' })).toContainText('7');
  await expect(stats.filter({ hasText: 'Followers' })).toContainText('9');
  await expect(box(page).locator('rect.gh__day')).toHaveCount(days.length);
});

test('while the API wakes up, the numbers show first and the graph follows', async ({ page }) => {
  const ok = (body) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('**/api/github-activity', async (r) => {
    await new Promise((resolve) => setTimeout(resolve, 25_000)); // a sleeping Render instance
    await r.fulfill(ok({ success: true, data: githubActivity }));
  });
  await page.route('https://api.github.com/users/*/repos*', (r) => r.fulfill(ok([{ stargazers_count: 2 }])));
  await page.route(/api\.github\.com\/users\/[^/]+$/, (r) =>
    r.fulfill(ok({ login: githubActivity.login, name: 'Aditya', avatar_url: '/logo-mark.svg', html_url: githubActivity.profileUrl, public_repos: 36, followers: 1 }))
  );
  await openHome(page);
  await box(page).scrollIntoViewIfNeeded();
  const stats = box(page).locator('.gh__stat');
  await expect(stats.filter({ hasText: 'Repositories' })).toContainText('36', { timeout: 15_000 });
  await expect(box(page).locator('rect.gh__day')).toHaveCount(0);
  await expect(box(page).getByText('Contribution graph unavailable')).toHaveCount(0);
  await expect(box(page).locator('rect.gh__day')).toHaveCount(githubActivity.days.length, { timeout: 30_000 });
  await expect(stats.filter({ hasText: 'Contributions' })).toContainText(String(githubActivity.contributions));
});

test('no GitHub data is kept in browser storage', async ({ page }) => {
  await openHome(page);
  await box(page).scrollIntoViewIfNeeded();
  await expect(box(page).locator('rect.gh__day').first()).toBeAttached();
  const keys = await page.evaluate(() => [...Object.keys(sessionStorage), ...Object.keys(localStorage)]);
  expect(keys.filter((k) => k.startsWith('portfolio:github'))).toEqual([]);
});

import { expect, openHome, test } from './fixtures.js';

const json = (status, body) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });

async function fill(page) {
  const form = page.getByRole('form', { name: 'Contact form' });
  await form.scrollIntoViewIfNeeded();
  await form.locator('#name').fill('Asha Rao');
  await form.locator('#email').fill('asha@example.com');
  await form.locator('#subject').fill('Internship');
  await form.locator('#message').fill('We would like to talk to you.');
  return form;
}
const send = (form) => form.locator('button.cy__return');

test.beforeEach(async ({ page }) => {
  await openHome(page);
  await page.waitForTimeout(2600); // the form ignores anything filled faster than a person can
});

test('empty submit shows field errors and focuses the first', async ({ page }) => {
  const form = page.getByRole('form', { name: 'Contact form' });
  await send(form).click();
  await expect(form.locator('#name')).toBeFocused();
  await expect(form.locator('#name')).toHaveAttribute('aria-invalid', 'true');
  await expect(form.locator('#message-error')).toBeVisible();
});

test('a successful send shows the reference and starts the cooldown', async ({ page, problems }) => {
  let posts = 0;
  page.on('request', (r) => r.url().endsWith('/api/contact') && r.method() === 'POST' && (posts += 1));
  const form = await fill(page);
  await send(form).dblclick();
  await expect(form.getByText(/Request REQ-\d{4}-[0-9A-F]{4} received/)).toBeVisible();
  await expect(send(form)).toBeDisabled();
  expect(posts).toBe(1);
  expect(problems).toEqual([]);
});

test('a failed send keeps the message and can be retried', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/contact', (r) => {
    calls += 1;
    return calls === 1 ? r.fulfill(json(500, { success: false, error: 'Something went wrong.' })) : r.fulfill(json(201, { success: true }));
  });
  const form = await fill(page);
  await send(form).click();
  await expect(form.getByRole('alert')).toContainText('could not be sent');
  await expect(form.locator('#message')).toHaveValue('We would like to talk to you.');
  await form.getByRole('button', { name: 'Try again' }).click();
  await expect(form.getByText(/received/)).toBeVisible();
});

test('a sleeping mail server is waited for and explained', async ({ page }) => {
  test.slow();
  await page.route('**/api/contact', async (r) => {
    await new Promise((done) => setTimeout(done, 14_000)); // longer than the old 10 s client timeout
    await r.fulfill(json(201, { success: true }));
  });
  const form = await fill(page);
  await send(form).click();
  await expect(form.getByText(/waking up/)).toBeVisible({ timeout: 10_000 });
  await expect(form.getByText(/received/)).toBeVisible({ timeout: 20_000 });
});

import express from 'express';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// No real mail or DNS in any test.
const mail = vi.hoisted(() => ({ mailConfigured: vi.fn(() => true), sendOwnerNotification: vi.fn(), sendVisitorAck: vi.fn() }));
vi.mock('../../server/utils/mailer.js', () => mail);
vi.mock('../../server/models/ContactMessage.js', () => ({ default: { create: vi.fn() } }));
vi.mock('../../server/utils/emailVerification.js', () => ({ verifyEmail: vi.fn(async () => ({ ok: true, verified: false })) }));

let server;
let url;

async function start() {
  vi.resetModules(); // fresh rate limiter and duplicate memory
  const { default: router } = await import('../../server/routes/contact.js');
  const app = express();
  app.use(express.json());
  app.use('/api/contact', router);
  app.use((_err, _req, res, _next) => res.status(500).json({ success: false }));
  server = app.listen(0);
  url = `http://127.0.0.1:${server.address().port}/api/contact`;
}

const body = { name: 'Asha Rao', email: 'asha@example.com', subject: 'Internship', message: 'We would like to talk to you.' };
const post = (patch = {}) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, ...patch }) });

describe('POST /api/contact', () => {
  beforeAll(start);
  afterAll(() => server.close());
  beforeEach(async () => {
    server.close();
    await start();
    mail.sendOwnerNotification.mockReset().mockResolvedValue({ messageId: '1' });
    mail.sendVisitorAck.mockReset().mockResolvedValue(null);
  });

  it('delivers a valid message once', async () => {
    expect((await post()).status).toBe(201);
    expect(mail.sendOwnerNotification).toHaveBeenCalledTimes(1);
  });
  it('does not send the same message twice when a visitor retries', async () => {
    await post();
    expect((await post()).status).toBe(201);
    expect(mail.sendOwnerNotification).toHaveBeenCalledTimes(1);
  });
  it('can be retried after a delivery failure', async () => {
    mail.sendOwnerNotification.mockRejectedValueOnce(new Error('provider down'));
    expect((await post()).status).toBe(500);
    expect((await post()).status).toBe(201);
    expect(mail.sendOwnerNotification).toHaveBeenCalledTimes(2);
  });
  it('swallows honeypot submissions without sending', async () => {
    expect((await post({ company_website: 'http://spam.test' })).status).toBe(201);
    expect(mail.sendOwnerNotification).not.toHaveBeenCalled();
  });
  it('returns field errors for bad input', async () => {
    const res = await post({ email: 'nope' });
    expect(res.status).toBe(400);
    expect((await res.json()).errors).toHaveProperty('email');
  });
  it('rate limits the fourth attempt', async () => {
    for (let i = 0; i < 3; i += 1) await post({ subject: `Subject ${i}` });
    expect((await post({ subject: 'Subject 4' })).status).toBe(429);
  });
});

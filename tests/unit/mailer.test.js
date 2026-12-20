import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const load = async () => {
  vi.resetModules();
  return import('../../server/utils/mailer.js');
};

describe('mailer', () => {
  it('parses a named sender address', async () => {
    const { parseAddress } = await load();
    expect(parseAddress('"Site" <a@b.co>')).toEqual({ name: 'Site', email: 'a@b.co' });
  });

  it('builds mail through nodemailer in console mode', async () => {
    vi.stubEnv('SMTP_HOST', 'console');
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const { sendOwnerNotification } = await load();
    const info = await sendOwnerNotification({ name: 'Asha', email: 'asha@example.com', subject: 'Hi there', message: 'A message body.' });
    expect(JSON.parse(info.message).subject).toBe('[Portfolio] Hi there');
  });

  it('never quotes visitor-written text back in the auto-reply', async () => {
    vi.stubEnv('BREVO_API_KEY', 'test-key');
    const fetchMock = vi.fn(async () => new Response('{"messageId":"1"}', { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    const { sendVisitorAck } = await load();
    await sendVisitorAck({ name: 'Asha', email: 'victim@example.com', subject: 'BUY NOW http://spam.test', message: 'Visit http://spam.test today' });
    const sent = fetchMock.mock.calls[0][1].body;
    expect(sent).not.toContain('spam.test');
    expect(sent).not.toContain('BUY NOW');
  });

  it('keeps only the letters of a name in the greeting', async () => {
    vi.stubEnv('BREVO_API_KEY', 'test-key');
    const fetchMock = vi.fn(async () => new Response('{"messageId":"1"}', { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    const { sendVisitorAck } = await load();
    await sendVisitorAck({ name: 'spam.test/buy now', email: 'victim@example.com' });
    expect(fetchMock.mock.calls[0][1].body).not.toContain('spam.test');
  });
});

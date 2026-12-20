import { describe, expect, it } from 'vitest';
import { contactSchema, fieldErrors } from '../../server/utils/contactSchema.js';

const valid = { name: 'Asha Rao', email: 'Asha@Example.com', subject: 'Internship', message: 'We would like to talk to you.' };
const errorsFor = (patch) => {
  const r = contactSchema.safeParse({ ...valid, ...patch });
  return r.success ? {} : fieldErrors(r.error);
};

describe('contact schema', () => {
  it('accepts a normal message and lower-cases the address', () => {
    expect(contactSchema.parse(valid).email).toBe('asha@example.com');
  });
  it('names the missing field', () => {
    expect(errorsFor({ name: undefined })).toEqual({ name: 'Please enter your name.' });
    expect(errorsFor({ email: undefined })).toEqual({ email: 'Please enter your email.' });
    expect(errorsFor({ message: undefined })).toEqual({ message: 'Please enter a message.' });
  });
  it.each([
    ['name', 'A'],
    ['name', '<b>Asha</b>'],
    ['email', 'not-an-address'],
    ['email', 'a..b@example.com'],
    ['subject', 'x'],
    ['subject', 'x'.repeat(121)],
    ['message', 'short'],
    ['message', 'x'.repeat(2001)],
  ])('rejects %s = %j', (field, value) => {
    expect(errorsFor({ [field]: value })).toHaveProperty(field);
  });
  it('strips line breaks that could inject mail headers', () => {
    expect(contactSchema.parse({ ...valid, subject: 'Hi\r\nBcc: x@y.com' }).subject).toBe('Hi Bcc: x@y.com');
  });
  it('removes markup from the message', () => {
    expect(contactSchema.parse({ ...valid, message: 'Hello there <script>alert(1)</script> friend' }).message).not.toContain('<');
  });
});

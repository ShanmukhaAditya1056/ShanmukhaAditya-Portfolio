import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHARE_URL, shareTargets } from '../../client/src/lib/share.js';
import { VCARD_FILE, buildVCard } from '../../client/src/lib/vcard.js';
import { assembleEmail } from '../../client/src/lib/contactEmail.js';

describe('share links', () => {
  const targets = Object.fromEntries(shareTargets().map((t) => [t.k, new URL(t.href)]));

  it('points every target at the canonical site', () => {
    expect(SHARE_URL).toBe('https://shanmukhaaditya-portfolio.vercel.app/');
    expect(targets.linkedin.searchParams.get('url')).toBe(SHARE_URL);
    expect(Object.keys(targets)).toEqual(['linkedin', 'email']);
    expect(targets.email.protocol).toBe('mailto:');
    expect(decodeURIComponent(targets.email.search)).toContain(SHARE_URL);
  });
  it('matches the canonical URL in index.html', () => {
    const html = readFileSync(new URL('../../client/index.html', import.meta.url), 'utf8');
    expect(html).toContain(`<link rel="canonical" href="${SHARE_URL}" />`);
  });
});

describe('contact card', () => {
  const card = buildVCard();

  it('is a vCard 3.0 with CRLF line endings', () => {
    expect(card.startsWith('BEGIN:VCARD\r\nVERSION:3.0\r\n')).toBe(true);
    expect(card.endsWith('END:VCARD\r\n')).toBe(true);
    expect(card.replace(/\r\n/g, '')).not.toMatch(/\n/);
  });
  it('carries the name, email, site and profiles', () => {
    expect(card).toContain('FN:Shanmukha Aditya\r\n');
    expect(card).toContain('N:Aditya;Shanmukha;;;\r\n');
    expect(card).toContain(`EMAIL;TYPE=INTERNET:${assembleEmail()}\r\n`);
    expect(card).toContain(`URL;TYPE=Portfolio:${SHARE_URL}\r\n`);
    expect(card).toMatch(/X-SOCIALPROFILE;TYPE=github:https:\/\/github\.com\//);
    expect(card).toMatch(/X-SOCIALPROFILE;TYPE=linkedin:https:\/\/www\.linkedin\.com\//);
  });
  it('escapes commas, semicolons and newlines', () => {
    expect(card).toMatch(/^TITLE:[^\r]*\\,/m); // roles are joined with ", "
    expect(card).toMatch(/^NOTE:GitHub: [^\r]*\\nLinkedIn: /m);
  });
  it('leaves the email out when there is none', () => {
    expect(buildVCard('')).not.toContain('EMAIL');
  });
  it('downloads under the owner name', () => {
    expect(VCARD_FILE).toBe('Shanmukha-Aditya.vcf');
  });
});

describe('install manifest', () => {
  const manifest = JSON.parse(readFileSync(new URL('../../client/public/manifest.webmanifest', import.meta.url), 'utf8'));
  it('lists icons that exist, including 192, 512 and maskable', () => {
    for (const icon of manifest.icons) {
      expect(() => readFileSync(new URL(`../../client/public${icon.src}`, import.meta.url)), icon.src).not.toThrow();
    }
    const sizes = manifest.icons.map((i) => `${i.sizes}/${i.purpose}`);
    expect(sizes).toEqual(expect.arrayContaining(['192x192/any', '512x512/any', '512x512/maskable']));
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
  });
});

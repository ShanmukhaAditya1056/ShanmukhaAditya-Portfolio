import { profile } from '../data/profile.js';
import { assembleEmail } from './contactEmail.js';
import { SHARE_URL } from './share.js';

/** vCard 3.0 text escaping: backslash, comma, semicolon and newlines. */
const esc = (v) => String(v).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');

/**
 * A contact card a phone can add in one tap. Built at click time so the email (joined at runtime,
 * lib/contactEmail.js) never sits in the page source. Lines end in CRLF, as the format requires.
 */
export function buildVCard(email = assembleEmail()) {
  const [given, ...rest] = profile.name.split(' ');
  const family = rest.join(' ');
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${esc(family)};${esc(given)};;;`,
    `FN:${esc(profile.name)}`,
    `TITLE:${esc(profile.roles.join(', '))}`,
    email && `EMAIL;TYPE=INTERNET:${esc(email)}`,
    `URL;TYPE=Portfolio:${SHARE_URL}`,
    `X-SOCIALPROFILE;TYPE=github:${profile.github}`,
    `X-SOCIALPROFILE;TYPE=linkedin:${profile.linkedin}`,
    `NOTE:${esc(`GitHub: ${profile.github}\nLinkedIn: ${profile.linkedin}`)}`,
    'END:VCARD',
  ];
  return `${lines.filter(Boolean).join('\r\n')}\r\n`;
}

export const VCARD_FILE = `${profile.name.replace(/\s+/g, '-')}.vcf`;

/** Downloads the card as <Name>.vcf. */
export function saveContact() {
  const url = URL.createObjectURL(new Blob([buildVCard()], { type: 'text/vcard;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: VCARD_FILE });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

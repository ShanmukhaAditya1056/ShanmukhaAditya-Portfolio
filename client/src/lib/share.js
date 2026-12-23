import { profile } from '../data/profile.js';

/** Sharing the portfolio: the nav button, the footer, the command palette (components/share/ShareCard.jsx). */
export const SHARE_URL = 'https://shanmukhaaditya-portfolio.vercel.app/';
export const SHARE_TITLE = `${profile.name} | Portfolio`;
export const SHARE_TEXT = `${profile.name}: full-stack developer and cybersecurity engineer.`;
export const OPEN_SHARE_EVENT = 'portfolio:open-share';

const enc = encodeURIComponent;

/** Where each "share to" link in the card goes. */
export const shareTargets = (url = SHARE_URL, text = SHARE_TEXT) => [
  { k: 'linkedin', label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}` },
  { k: 'email', label: 'Email', href: `mailto:?subject=${enc(SHARE_TITLE)}&body=${enc(`${text}\n\n${url}`)}` },
];

export const canNativeShare = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';
const touch = () => window.matchMedia('(hover: none) and (pointer: coarse)').matches;

/** The system share sheet. Resolves false if the visitor closed it or it failed. */
export async function nativeShare() {
  try {
    await navigator.share({ title: SHARE_TITLE, text: SHARE_TEXT, url: SHARE_URL });
    return true;
  } catch {
    return false; // AbortError when dismissed
  }
}

/** Phones and tablets get their own share sheet; everything else opens the share card. */
export function sharePortfolio() {
  if (canNativeShare() && touch()) nativeShare();
  else window.dispatchEvent(new Event(OPEN_SHARE_EVENT));
}

/**
 * Night mode: `html.paper` swaps the palette variables in index.css (yellow ground and ink trade places). Day is the default;
 * the choice is saved per browser and restored before first paint by public/theme-init.js.
 */
const KEY = 'sa-theme';
/** Fired on window after the mode changes (the nav toggle listens, so the P shortcut keeps it in sync). */
export const PAPER_CHANGE_EVENT = 'portfolio:paper-change';
const root = () => document.documentElement;
export const isPaper = () => root().classList.contains('paper');

function apply(on) {
  root().classList.toggle('paper', on);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? '#1E1712' : '#F7D55F');
  try {
    localStorage.setItem(KEY, on ? 'paper' : 'blueprint');
  } catch {
    /* storage blocked: the switch still works for this visit */
  }
  window.dispatchEvent(new Event(PAPER_CHANGE_EVENT));
}

let rolling = false;

/**
 * Switch modes. A view transition wipes between snapshots of the two looks: going to night the sheet unrolls
 * down the screen behind a roll, going back to day it rolls up again (keyframes in index.css). The roll is an element
 * with its own view-transition-name that exists only in the paper-side snapshot. Without view transitions, or
 * with reduced motion, the switch is instant. Returns false while a roll is running.
 */
export function setPaper(on) {
  if (rolling) return false;
  if (on === isPaper()) return true;
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    apply(on);
    return true;
  }
  rolling = true;
  const html = root();
  const roll = document.createElement('div');
  roll.className = 'paper-roll';
  roll.setAttribute('aria-hidden', 'true');
  html.classList.add(on ? 'vt-unroll' : 'vt-rollup');
  if (!on) document.body.append(roll); // leaving paper: the roll belongs to the old picture
  const vt = document.startViewTransition(() => {
    apply(on);
    if (on) document.body.append(roll);
    else roll.remove();
  });
  vt.finished.finally(() => {
    roll.remove();
    html.classList.remove('vt-unroll', 'vt-rollup');
    rolling = false;
  });
  return true;
}

import { useEffect, useState } from 'react';
import { PAPER_CHANGE_EVENT } from './paperMode.js';

/**
 * The palette for code that paints without CSS (canvas, WebGL, Pixi, three, Babylon). Reads the --rgb-* variables
 * from index.css, so it follows day/night. Names: ground, ground-2, cream, ink, red, red-text, shadow.
 * Values are cached and re-read after each theme change.
 */
let cache = {};
if (typeof window !== 'undefined') window.addEventListener(PAPER_CHANGE_EVENT, () => (cache = {}));

/** [r, g, b] in 0–255. Pass `el` to read the value in force on that element (a scoped override), uncached. */
export function rgb(name, el) {
  if (el) return getComputedStyle(el).getPropertyValue(`--rgb-${name}`).trim().split(/\s+/).map(Number);
  if (!cache[name]) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(`--rgb-${name}`);
    cache[name] = v.trim().split(/\s+/).map(Number);
  }
  return cache[name];
}
/** CSS colour string, e.g. css('ink', 0.5) → "rgb(30 23 18 / 0.5)". */
export const css = (name, alpha = 1) => `rgb(${rgb(name).join(' ')} / ${alpha})`;
/** "#rrggbb". */
export const hex = (name) => `#${rgb(name).map((c) => c.toString(16).padStart(2, '0')).join('')}`;
/** 0xrrggbb, for Pixi. */
export const num = (name) => parseInt(hex(name).slice(1), 16);

/** A value that changes on every day/night switch: add it to an effect's deps (or a key) to rebuild a drawing. */
export function useThemeVersion() {
  const [v, setV] = useState(0);
  useEffect(() => {
    const bump = () => setV((n) => n + 1);
    window.addEventListener(PAPER_CHANGE_EVENT, bump);
    return () => window.removeEventListener(PAPER_CHANGE_EVENT, bump);
  }, []);
  return v;
}

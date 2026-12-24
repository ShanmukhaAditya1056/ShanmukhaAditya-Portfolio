/**
 * Design-unit helpers. The Canva page is a 1366×768 canvas scaled to the
 * viewport; `--u` (set in index.css) is one canvas pixel.
 */
export const u = (n) => `calc(var(--u) * ${n})`;

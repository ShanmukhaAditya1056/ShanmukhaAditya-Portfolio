/**
 * Fails when a built page points at a local file or route that does not exist.
 * Reads client/dist after `npm run build`: every href/src that starts with "/" must be a file there
 * or a route that vercel.json rewrites.
 *
 *   node scripts/check-links.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../client/dist/', import.meta.url));
const { rewrites } = JSON.parse(fs.readFileSync(new URL('../client/vercel.json', import.meta.url), 'utf8'));
const routes = new Set(['/', ...rewrites.map((r) => r.source)]);

const pages = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name.endsWith('.html')) pages.push(file);
  }
})(dist);

const broken = [];
for (const page of pages) {
  const html = fs.readFileSync(page, 'utf8');
  for (const [, , url] of html.matchAll(/\s(href|src|content)="(\/[^"#?]*)/g)) {
    if (url.startsWith('//') || routes.has(url.replace(/\/$/, '') || '/')) continue;
    if (!fs.existsSync(path.join(dist, url))) broken.push(`${path.relative(dist, page)}: ${url}`);
  }
}
if (broken.length) {
  console.error(`Broken local links:\n${[...new Set(broken)].join('\n')}`);
  process.exit(1);
}
console.log(`Checked ${pages.length} pages, no broken local links.`);

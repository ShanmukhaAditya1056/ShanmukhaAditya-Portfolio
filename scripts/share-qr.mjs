/**
 * Draws the static share assets from the site URL in client/src/lib/share.js, so nothing is generated in the browser:
 *   client/public/share-qr.svg          QR code shown in the share card
 *   client/public/logo-192.png          install icon (manifest.webmanifest)
 *   client/public/logo-maskable-512.png install icon with safe-zone padding, for Android's shaped icons
 * Run after changing SHARE_URL or the logo:
 *
 *   node scripts/share-qr.mjs
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import qrcode from 'qrcode-generator';
import { SHARE_URL } from '../client/src/lib/share.js';

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

// ---- QR: one <path> of dark modules on paper, 4-module quiet zone, error correction M ----
const qr = qrcode(0, 'M');
qr.addData(SHARE_URL);
qr.make();
const n = qr.getModuleCount();
const QUIET = 4;
const size = n + QUIET * 2;
let d = '';
for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + QUIET} ${r + QUIET}h1v1h-1z`;
fs.writeFileSync(
  at('client/public/share-qr.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fffaf0"/><path fill="#1e1712" d="${d}"/></svg>\n`
);
console.log(`share-qr.svg: ${n}×${n} modules for ${SHARE_URL}`);

// ---- install icons, rendered from the logo ----
const logo = `data:image/svg+xml;base64,${fs.readFileSync(at('client/public/logo-mark.svg')).toString('base64')}`;
const browser = await chromium.launch();
const page = await browser.newPage();
const icon = async (file, px, inset) => {
  await page.setViewportSize({ width: px, height: px });
  await page.setContent(
    `<body style="margin:0;width:${px}px;height:${px}px;display:grid;place-items:center;background:${inset ? '#F7D55F' : 'transparent'}">` +
      `<img src="${logo}" style="width:${px * (1 - inset * 2)}px;height:${px * (1 - inset * 2)}px"></body>`
  );
  await page.screenshot({ path: at(`client/public/${file}`), omitBackground: !inset });
  console.log(`${file}: ${px}×${px}`);
};
await icon('logo-192.png', 192, 0);
await icon('logo-maskable-512.png', 512, 0.12); // the logo inside the central 76%, within the 80% safe zone
await browser.close();

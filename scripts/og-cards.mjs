/**
 * Draws the case-study share cards (client/public/og/<slug>.png, 1200×630) from the case-study data, so a card
 * can never claim something the page no longer says. Run after changing a title, tagline, stack or stage.
 *
 *   node scripts/og-cards.mjs
 */
/* global document */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { CASE_STUDIES } from '../client/src/data/caseStudies.js';
import { projectArchitecture } from '../client/src/data/projectArchitectureData.js';
import { profile } from '../client/src/data/profile.js';

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const projects = JSON.parse(fs.readFileSync(at('shared/projects.json'), 'utf8'));
const logo = `data:image/svg+xml;base64,${fs.readFileSync(at('client/public/logo-mark.svg')).toString('base64')}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const card = (slug, study, index) => {
  const { stack } = projects.find((p) => p.id === study.projectId);
  const { tagline, nodes } = projectArchitecture[study.projectId];
  const sheet = `PRJ-${String(index + 1).padStart(2, '0')}`;
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;900&family=JetBrains+Mono:wght@500;700&display=swap">
<style>
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; position: relative; overflow: hidden; color: #f2f2f2; font-family: Montserrat, sans-serif;
    background: linear-gradient(rgb(255 255 255 / .08) 1px, transparent 1px) 0 0 / 40px 40px,
      linear-gradient(90deg, rgb(255 255 255 / .08) 1px, transparent 1px) 0 0 / 40px 40px, #0000f2; }
  .frame { position: absolute; inset: 28px; border: 1px solid rgb(255 255 255 / .35); }
  .mono { font-family: 'JetBrains Mono', monospace; text-transform: uppercase; letter-spacing: .14em; }
  .left { position: absolute; left: 64px; top: 58px; width: 710px; }
  .top { display: flex; align-items: center; gap: 18px; font-size: 14px; color: rgb(242 242 242 / .8); }
  .top img { width: 52px; height: 52px; }
  h1 { margin-top: 62px; font-weight: 900; font-size: 76px; line-height: 1; text-transform: uppercase; }
  .tag { margin-top: 24px; font-size: 21px; font-weight: 600; line-height: 1.4; color: rgb(242 242 242 / .85); }
  .chips { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; font-size: 13px; }
  .chips span { padding: 8px 11px; border: 1px dashed rgb(242 242 242 / .6); }
  .block { position: absolute; left: 28px; bottom: 28px; width: 772px; height: 73px; display: grid;
    grid-template-columns: 361px 217px 194px; border-top: 1px solid rgb(255 255 255 / .35); }
  .block div { padding: 15px 36px; border-right: 1px solid rgb(255 255 255 / .35); font-size: 16px; font-weight: 700; }
  .block small { display: block; margin-bottom: 6px; font-size: 11px; opacity: .65; }
  .flow { position: absolute; left: 800px; top: 28px; right: 28px; bottom: 28px; background: rgb(0 0 80 / .28);
    border-left: 1px solid rgb(255 255 255 / .35); }
  .flow h2 { margin-top: 22px; text-align: center; font-size: 14px; }
  ol { position: absolute; left: 34px; right: 34px; top: 76px; bottom: 74px; padding: 0; list-style: none;
    display: flex; flex-direction: column; justify-content: space-between; }
  ol::before { content: ''; position: absolute; left: 50%; top: 0; bottom: 0; border-left: 1px dashed rgb(255 255 255 / .6); }
  li { position: relative; display: flex; align-items: center; gap: 12px; min-height: 46px; padding: 8px 12px;
    border: 1px solid rgb(255 255 255 / .55); background: #000091; font-size: 14px; font-weight: 600; line-height: 1.3; }
  li b { font: 500 11px 'JetBrains Mono', monospace; opacity: .65; }
  .url { position: absolute; left: 0; right: 0; bottom: 0; padding: 15px 20px; background: #000091;
    border-top: 1px solid rgb(255 255 255 / .35); font-size: 13px; text-transform: none; letter-spacing: .06em; }
</style></head><body>
  <div class="frame"></div>
  <div class="left">
    <div class="top mono"><img src="${logo}" alt="">// Case study · Drawing no. ${sheet}</div>
    <h1>${esc(study.name)}</h1>
    <p class="tag">${esc(tagline)}</p>
    <div class="chips mono">${stack.slice(0, 4).map((s) => `<span>${esc(s)}</span>`).join('')}</div>
  </div>
  <div class="block mono">
    <div><small>Drawn by</small>${esc(profile.name)}</div><div><small>Type</small>Case study</div><div><small>Sheet</small>${sheet}</div>
  </div>
  <div class="flow">
    <h2 class="mono">System flow · ${nodes.length} stages</h2>
    <ol>${nodes.map((n, i) => `<li><b>0${i + 1}</b>${esc(n.label)}</li>`).join('')}</ol>
    <p class="url mono">/projects/${slug}</p>
  </div>
</body></html>`;
};

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [index, [slug, study]] of Object.entries(CASE_STUDIES).entries()) {
    await page.setContent(card(slug, study, index), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: at(`client/public/og/${slug}.png`) });
    console.log(`client/public/og/${slug}.png`);
  }
} finally {
  await browser.close();
}

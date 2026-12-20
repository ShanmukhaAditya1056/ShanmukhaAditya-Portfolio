/**
 * Builds client/public/resume.pdf from the same data as the on-site résumé, so the two cannot drift.
 * Single column, real text (ATS-readable), no phone number or address.
 *
 *   node scripts/resume-pdf.mjs
 */
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { profile } from '../client/src/data/profile.js';
import { resume } from '../client/src/data/resume.js';

const OUT = fileURLToPath(new URL('../client/public/resume.pdf', import.meta.url));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const bare = (url) => url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '');
const email = `${profile.emailParts.user}@${profile.emailParts.domain}.${profile.emailParts.tld}`;

const entry = (title, right, sub, subRight, bullets) => `
  <div class="entry">
    <div class="row"><h3>${esc(title)}</h3><span>${esc(right)}</span></div>
    ${sub ? `<div class="row sub"><span>${esc(sub)}</span><span>${esc(subRight)}</span></div>` : ''}
    <ul>${bullets.map((b) => `<li>${esc(b.text)}</li>`).join('')}</ul>
  </div>`;

const section = (title, body) => `<section><h2>${title}</h2>${body}</section>`;

const { education: edu } = resume;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(resume.name)} | Résumé</title><style>
  body { margin: 0; color: #111; font: 10pt/1.38 Calibri, Carlito, Arial, sans-serif; }
  h1 { margin: 0; text-align: center; font-size: 19pt; letter-spacing: 0.04em; text-transform: uppercase; }
  .contact { margin: 3px 0 0; text-align: center; }
  a { color: inherit; text-decoration: none; }
  h2 { margin: 11px 0 5px; border-bottom: 1px solid #555; font-size: 11pt; text-transform: uppercase; letter-spacing: 0.05em; break-after: avoid; }
  h3 { margin: 0; font-size: 10.5pt; }
  p { margin: 0; }
  .row { display: flex; justify-content: space-between; gap: 12px; }
  .row span { white-space: nowrap; }
  .sub { font-style: italic; }
  .entry { margin-bottom: 7px; break-inside: avoid; }
  ul { margin: 3px 0 0; padding-left: 17px; }
  li { margin-bottom: 1px; }
</style></head><body>
  <h1>${esc(resume.name)}</h1>
  <p class="contact">${[email, bare(profile.linkedin), bare(profile.github)]
    .map((t, i) => `<a href="${i ? `https://${t}` : `mailto:${t}`}">${esc(t)}</a>`)
    .join(' &nbsp;|&nbsp; ')}</p>
  ${section('Professional Summary', `<p>${esc(resume.summary)}</p>`)}
  ${section('Core Skills', resume.skills.map((g) => `<p><b>${esc(g.group)}:</b> ${esc(g.items.map((i) => i.label).join(', '))}</p>`).join(''))}
  ${section('Professional Experience', resume.experience.map((j) => entry(j.org, j.place, j.role, j.dates, j.bullets)).join(''))}
  ${section('Technical Projects', resume.projects.map((p) => entry(p.name, p.dates ?? '', `Tech stack: ${p.stack}`, '', p.bullets)).join(''))}
  ${section('Education', `<div class="entry"><div class="row"><h3>${esc(edu.school)}</h3><span>${esc(edu.place)}</span></div><div class="row sub"><span>${esc(edu.degree)}</span><span>${esc(edu.dates)}</span></div></div>`)}
  ${section('Certifications', `<ul>${resume.certifications.map((c) => `<li>${esc(c.text)}</li>`).join('')}</ul>`)}
  ${section('Languages', `<p>${esc(resume.languages)}</p>`)}
</body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.pdf({ path: OUT, format: 'A4', margin: { top: '12mm', bottom: '12mm', left: '14mm', right: '14mm' } });
  console.log(`wrote ${OUT}`);
} finally {
  await browser.close();
}

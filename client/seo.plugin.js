/**
 * Build-time SEO for the SPA (zero dependencies, no headless browser):
 *  - JSON-LD (Person + WebSite + ItemList of projects) injected into <head>
 *  - a static, semantic copy of the page injected into #root, so crawlers that don't run
 *    JavaScript still read the name, bio, skills, experience and projects.
 *  - after the build, one HTML file per case study (dist/projects/<slug>.html) with its own title,
 *    description, canonical URL, share card (public/og/<slug>.png) and static copy, plus dist/sitemap.xml.
 *    Link previews (LinkedIn, WhatsApp, X) never run JavaScript, so they only see these.
 *    The same is done for /recruiter, /hr, /playground and /gallery.
 *    vercel.json must rewrite each of these routes to its file; the build fails if one is missing.
 * React's createRoot() replaces #root on mount. For JS visitors the static copy is visually
 * hidden (screen-reader-only styles); with JS disabled a <noscript> style shows it.
 * Data comes from the same files the React app renders, so nothing drifts.
 * The email address is never included (see profile.emailParts / lib/contactEmail.js).
 */
import fs from 'node:fs';
import path from 'node:path';
import { profile, skillGroups } from './src/data/profile.js';
import { workExperience, education } from './src/data/experienceData.js';
import { CASE_STUDIES } from './src/data/caseStudies.js';
import { projectArchitecture } from './src/data/projectArchitectureData.js';

export const SITE_URL = 'https://shanmukhaaditya-portfolio.vercel.app';
const JOB_TITLE = 'Full-Stack MERN Developer & Cybersecurity Engineer';

const projects = JSON.parse(fs.readFileSync(new URL('../shared/projects.json', import.meta.url), 'utf8'));
const abs = (path) => new URL(path, `${SITE_URL}/`).href;
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const allSkills = [...new Set([...skillGroups.flatMap((g) => g.skills), ...profile.focusAreas])];

function jsonLd() {
  const personId = `${SITE_URL}/#person`;
  const graph = [
    {
      '@type': 'Person',
      '@id': personId,
      name: profile.name,
      jobTitle: JOB_TITLE,
      description: profile.bio,
      url: SITE_URL,
      image: abs(profile.portrait),
      sameAs: [profile.github, profile.linkedin].filter(Boolean),
      knowsAbout: allSkills,
      ...(profile.location && { address: { '@type': 'PostalAddress', addressLocality: profile.location } }),
      alumniOf: education.map((e) => ({ '@type': 'CollegeOrUniversity', name: e.institution })),
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: `${profile.name} | Portfolio`,
      description: profile.intro,
      inLanguage: 'en',
      author: { '@id': personId },
    },
    {
      '@type': 'ItemList',
      '@id': `${SITE_URL}/#projects`,
      name: `Projects by ${profile.name}`,
      itemListElement: projects.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'SoftwareSourceCode',
          name: p.title,
          description: p.outcome,
          keywords: p.stack.join(', '),
          author: { '@id': personId },
          ...(p.repoUrl && { codeRepository: p.repoUrl }),
          ...(p.demoUrl && { url: p.demoUrl }),
        },
      })),
    },
  ];
  // "<" escaped so no string in the data can close the script element.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c');
}

const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;

function staticPage() {
  const skills = skillGroups
    .map((g) => `<h3>${esc(g.title)}</h3><p>${esc(g.blurb)}</p><ul>${g.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`)
    .join('');
  const jobs = workExperience
    .map(
      (j) =>
        `<article><h3>${esc(j.role)} at ${esc(j.company)}</h3><p>${esc(j.location)} · ${esc(j.start)} to ${esc(j.end)}</p><ul>${j.highlights
          .map((h) => `<li>${esc(h)}</li>`)
          .join('')}</ul></article>`
    )
    .join('');
  const schools = education
    .map((e) => `<article><h3>${esc(e.degree)}</h3><p>${esc(e.specialization)}, ${esc(e.institution)} (${esc(e.timeline)})</p></article>`)
    .join('');
  const work = projects
    .map((p) => {
      const links = [p.repoUrl && link(p.repoUrl, `${p.title} source code on GitHub`), p.demoUrl && link(p.demoUrl, `${p.title} live demo`)].filter(Boolean);
      return `<article><h3>${esc(p.title)}</h3><p>${esc(p.outcome)}</p><p>Tech stack: ${esc(p.stack.join(', '))}</p>${
        links.length ? `<p>${links.join(' · ')}</p>` : ''
      }</article>`;
    })
    .join('');

  return `<div class="seo-static">
      <header><h1>${esc(profile.name)}</h1><p>${esc(JOB_TITLE)}</p><p>${esc(profile.intro)}</p></header>
      <main>
        <section id="about-static"><h2>About</h2><p>${esc(profile.bio)}</p><p>Focus areas: ${esc(profile.focusAreas.join(', '))}</p></section>
        <section id="skills-static"><h2>Skills</h2>${skills}</section>
        <section id="experience-static"><h2>Experience</h2>${jobs}${schools}</section>
        <section id="projects-static"><h2>Projects</h2>${work}</section>
        <section id="contact-static"><h2>Contact</h2><ul><li>${link(profile.github, 'GitHub')}</li><li>${link(profile.linkedin, 'LinkedIn')}</li></ul></section>
      </main>
      <footer><p>© ${new Date().getFullYear()} ${esc(profile.name)}. Enable JavaScript for the interactive portfolio.</p></footer>
    </div>`;
}

// Visually hidden while JavaScript runs (React replaces it within moments); readable without JavaScript.
const STYLES = `<style>.seo-static{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}</style>
    <noscript><style>.seo-static{position:static;width:auto;height:auto;margin:0 auto;max-width:860px;padding:96px 24px;overflow:visible;clip:auto;white-space:normal;color:#fff;font-family:Montserrat,system-ui,sans-serif;line-height:1.6}.seo-static a{color:#f3efea}</style></noscript>`;

/** Case study pages: route, head values and static copy, from the same data the React page renders. */
function caseStudyPages() {
  return Object.entries(CASE_STUDIES).map(([slug, s]) => {
    const p = projects.find((x) => x.id === s.projectId);
    const arch = projectArchitecture[p.id];
    const links = [p.repoUrl && link(p.repoUrl, 'Source code on GitHub'), p.demoUrl && link(p.demoUrl, 'Live demo'), '<a href="/">Portfolio home</a>'].filter(Boolean);
    const body = `<div class="seo-static">
      <header><p>Case study · ${esc(profile.name)}</p><h1>${esc(s.name)}</h1><p>${esc(arch.tagline)} ${esc(p.outcome)}</p></header>
      <main>
        <section><h2>Problem</h2>${s.problem.map((t) => `<p>${esc(t)}</p>`).join('')}</section>
        <section><h2>My contribution</h2><ul>${s.contribution.map((t) => `<li>${esc(t)}</li>`).join('')}</ul><p>Tech stack: ${esc(p.stack.join(', '))}</p></section>
        <section><h2>Technical decision: ${esc(s.decisionTitle)}</h2><p>${esc(arch.decisions[s.decisionIndex])}</p></section>
        <section><h2>Architecture</h2><ol>${arch.nodes.map((n) => `<li>${esc(n.label)}: ${esc(n.detail)}</li>`).join('')}</ol></section>
        <section><h2>Links</h2><ul>${links.map((l) => `<li>${l}</li>`).join('')}</ul></section>
      </main>
      <footer><p>© ${new Date().getFullYear()} ${esc(profile.name)}. Enable JavaScript for the interactive case study.</p></footer>
    </div>`;
    return {
      path: `/projects/${slug}`,
      title: `${s.name} case study | ${profile.name}`,
      description: p.outcome,
      image: `/og/${slug}.png`,
      imageAlt: `${s.name} case study by ${profile.name}: blueprint-style card with the project's architecture`,
      body,
    };
  });
}

/** The other routes worth their own title, description and share card. */
const OTHER_PAGES = [
  ['/recruiter', 'Recruiter summary', 'Skills, experience, featured projects, education, certifications and résumé on one page.', '0.6'],
  ['/hr', 'HR fact sheet', 'Candidate details, internships, education and certifications on one page.', '0.6'],
  ['/playground', 'Playground', 'Creative frontend experiments: 3D, canvas and motion, one at a time.', '0.5'],
  ['/gallery', '3D Gallery', 'The projects as stations in a Babylon.js gallery.', '0.5'],
];

function otherPages() {
  return OTHER_PAGES.map(([path, name, about, priority]) => {
    const description = `${profile.name}: ${about}`;
    return {
      path,
      priority,
      type: 'website',
      title: `${name} | ${profile.name}`,
      description,
      image: '/og-image.png',
      imageAlt: `${profile.name}: portfolio card in blueprint style`,
      body: `<div class="seo-static"><header><h1>${esc(name)} | ${esc(profile.name)}</h1><p>${esc(about)}</p></header><main><p><a href="/">Portfolio home</a></p></main></div>`,
    };
  });
}

/** Swap one head tag's value; every tag must be found exactly once, so a template change fails the build. */
function setTag(html, pattern, value, label) {
  const re = new RegExp(pattern);
  if (!re.test(html)) throw new Error(`[seo] ${label} not found in index.html`);
  return html.replace(re, (m, pre, _old, post) => `${pre}${value}${post}`);
}

function pageHtml(base, page) {
  const url = abs(page.path);
  const meta = (attr, name) => `(<meta\\s+${attr}="${name}"\\s+content=")([^"]*)("\\s*/>)`;
  let html = base;
  html = setTag(html, '(<title>)([^<]*)(</title>)', esc(page.title), 'title');
  html = setTag(html, meta('name', 'description'), esc(page.description), 'description');
  html = setTag(html, '(<link rel="canonical" href=")([^"]*)(")', url, 'canonical');
  html = setTag(html, meta('property', 'og:type'), page.type ?? 'article', 'og:type');
  html = setTag(html, meta('property', 'og:url'), url, 'og:url');
  for (const [attr, prefix] of [['property', 'og'], ['name', 'twitter']]) {
    html = setTag(html, meta(attr, `${prefix}:title`), esc(page.title), `${prefix}:title`);
    html = setTag(html, meta(attr, `${prefix}:description`), esc(page.description), `${prefix}:description`);
    html = setTag(html, meta(attr, `${prefix}:image`), abs(page.image), `${prefix}:image`);
    html = setTag(html, meta(attr, `${prefix}:image:alt`), esc(page.imageAlt), `${prefix}:image:alt`);
  }
  const home = staticPage();
  if (!html.includes(home)) throw new Error('[seo] static copy not found in index.html');
  // the hero figure is preloaded for the home page only
  return html.replace(home, page.body).replace(/\s*<link rel="preload" as="image"[^>]*>/, '');
}

function sitemap(paths) {
  const day = new Date().toISOString().slice(0, 10);
  const urls = paths.map(([p, priority]) => `  <url>\n    <loc>${abs(p)}</loc>\n    <lastmod>${day}</lastmod>\n    <priority>${priority}</priority>\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

/** Every page file needs its rewrite in vercel.json (client/ and repo root, whichever exist). */
function checkRewrites(pages) {
  for (const file of ['vercel.json', '../vercel.json']) {
    const url = new URL(file, import.meta.url);
    if (!fs.existsSync(url)) continue;
    const { rewrites = [] } = JSON.parse(fs.readFileSync(url, 'utf8'));
    for (const page of pages) {
      if (!rewrites.some((r) => r.source === page.path && r.destination === `${page.path}.html`))
        throw new Error(`[seo] ${file} is missing the rewrite ${page.path} -> ${page.path}.html`);
    }
  }
}

export default function seoPlugin() {
  let outDir = 'dist';
  return {
    name: 'portfolio-seo',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const indexFile = path.join(outDir, 'index.html');
      if (!fs.existsSync(indexFile)) return; // dev server / SSR builds
      const cases = caseStudyPages();
      const others = otherPages();
      const pages = [...cases, ...others];
      checkRewrites(pages);
      const base = fs.readFileSync(indexFile, 'utf8');
      for (const page of pages) {
        const file = path.join(outDir, `${page.path}.html`);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, pageHtml(base, page));
      }
      const paths = [['/', '1.0'], ...cases.map((p) => [p.path, '0.8']), ...others.map((p) => [p.path, p.priority])];
      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap(paths));
    },
    transformIndexHtml(html) {
      if (!html.includes('<div id="root"></div>')) throw new Error('[seo] #root not found in index.html');
      return html
        .replace('</head>', `    <script type="application/ld+json">\n${jsonLd()}\n    </script>\n    ${STYLES}\n  </head>`)
        .replace('<div id="root"></div>', `<div id="root">\n    ${staticPage()}\n    </div>`);
    },
  };
}

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import SiteNav from './components/SiteNav.jsx';
import CommandPalette, { OPEN_INTRO_EVENT } from './components/CommandPalette.jsx';
import Shortcuts from './components/Shortcuts.jsx';
import SitePet from './components/pet/SitePet.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Footer from './components/footer/FooterKerb.jsx';
import { CASE_STUDIES } from './data/caseStudies.js';
import { profile } from './data/profile.js';
import { markIntroSeen, shouldPlayIntro } from './lib/intro.js';
import { registerPreload, useLocation, useScrollRestore } from './lib/router.jsx';
import { OPEN_RESUME_EVENT } from './lib/resume.js';
import { OPEN_SHARE_EVENT, SHARE_URL } from './lib/share.js';
import { Analytics } from '@vercel/analytics/react';
import Hero from './sections/Hero.jsx';
import TapeBreak from './components/TapeBreak.jsx';

// Everything beyond the hero loads on demand (own chunks).
import IntroLoader from './components/IntroLoader.jsx'; // static: it must cover the page on first paint
const HomeRest = lazy(() => import('./sections/HomeRest.jsx')); // About → Contact, mounted in stages
const CaseStudy = lazy(() => import('./pages/CaseStudy.jsx'));
const loadPlayground = () => import('./pages/Playground.jsx');
const loadGallery = () => import('./pages/Gallery.jsx'); // Babylon.js, about 250 KB gzipped
const Playground = lazy(loadPlayground);
const Gallery = lazy(loadGallery);
registerPreload({ '/playground': loadPlayground, '/gallery': loadGallery });
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const loadBrief = () => import('./pages/Brief.jsx'); // recruiter / HR one-sheet summaries
const Brief = lazy(loadBrief);
registerPreload({ '/recruiter': loadBrief, '/hr': loadBrief });
const loadResume = () => import('./components/resume/ResumeViewer.jsx');
const ResumeViewer = lazy(loadResume);
const ShareCard = lazy(() => import('./components/share/ShareCard.jsx'));
// Vercel Web Analytics (cookieless) only on the production domain: its script exists only there.
const onVercel = window.location.hostname === new URL(SHARE_URL).hostname;

/** Layer 1: one fixed blueprint grid behind every page (styles in index.css → .site-bg). */
function SiteBackground() {
  return <div aria-hidden="true" className="site-bg" />;
}

const TITLES = {
  '/': `${profile.name} | Full-Stack MERN Developer & Cybersecurity Engineer`,
  '/playground': `Playground | ${profile.name}`,
  '/gallery': `3D Gallery | ${profile.name}`,
};

function resolve(path) {
  if (path === '/') return { name: 'home' };
  const m = path.match(/^\/projects\/([\w-]+)$/);
  if (m && CASE_STUDIES[m[1]]) return { name: 'case', slug: m[1], title: `${CASE_STUDIES[m[1]].name} case study | ${profile.name}` };
  if (path === '/playground') return { name: 'playground' };
  if (path === '/gallery') return { name: 'gallery' };
  if (path === '/recruiter') return { name: 'brief', kind: 'recruiter', title: `Recruiter summary | ${profile.name}` };
  if (path === '/hr') return { name: 'brief', kind: 'hr', title: `HR fact sheet | ${profile.name}` };
  return { name: 'notfound', title: `Page not found | ${profile.name}` };
}

/** The intro hides the page and locks scrolling; if it breaks, give both back. */
function unlockPage() {
  document.documentElement.style.overflow = '';
  for (const el of document.querySelectorAll('#main, .site-chrome, footer')) el.style.opacity = '';
}

function Home() {
  return (
    <>
      <Hero />
      <TapeBreak />
      <Suspense fallback={<div className="min-h-screen" aria-hidden="true" />}>
        <HomeRest />
      </Suspense>
    </>
  );
}

function RouteFallback() {
  return (
    <div className="grid min-h-[100svh] place-items-center" role="status">
      <span className="font-mono text-[12px] uppercase tracking-[0.2em] text-ivory/60">Loading…</span>
    </div>
  );
}

/**
 * Layering, lowest first:
 *  z-0  fixed blueprint grid  (SiteBackground / index.css .site-bg)
 *  z-20 content
 *  z-40 section rail · z-70 full-screen menu (z-75 its button) · z-80 dialogs · z-90 command palette
 *  z-[9999] intro: once per browser session (lib/intro.js), and again from Replay intro (footer / command palette)
 */
export default function App() {
  const { path, hash } = useLocation();
  const route = resolve(path);
  const [intro, setIntro] = useState(() => ({ run: shouldPlayIntro(route.name) ? 1 : 0, replay: false }));
  const replayIntro = () => setIntro((i) => ({ run: i.run + 1, replay: true }));
  useEffect(() => {
    if (intro.run) markIntroSeen();
  }, [intro.run]);
  const restore = useScrollRestore();
  const [resumeOpen, setResumeOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const first = useRef(true);

  // Share card: opened from the nav, the footer or the command palette on computers (lib/share.js).
  useEffect(() => {
    const open = () => setShareOpen(true);
    window.addEventListener(OPEN_SHARE_EVENT, open);
    return () => window.removeEventListener(OPEN_SHARE_EVENT, open);
  }, []);

  // Résumé viewer: opened from any résumé link (lib/resume.js); its chunk is fetched once the browser is idle.
  useEffect(() => {
    const open = () => setResumeOpen(true);
    window.addEventListener(OPEN_RESUME_EVENT, open);
    const idle = window.requestIdleCallback ?? ((cb) => setTimeout(cb, 3000));
    const id = idle(() => loadResume().catch(() => {}), { timeout: 8000 });
    return () => {
      window.removeEventListener(OPEN_RESUME_EVENT, open);
      (window.cancelIdleCallback ?? clearTimeout)(id);
    };
  }, []);

  useEffect(() => {
    const open = () => setIntro((i) => ({ run: i.run + 1, replay: true }));
    window.addEventListener(OPEN_INTRO_EVENT, open);
    return () => window.removeEventListener(OPEN_INTRO_EVENT, open);
  }, []);

  // Title, scroll position and focus on every route change. Deep links (/#projects) jump again once
  // fonts are in, since flow sections' heights depend on text wrapping.
  useEffect(() => {
    document.title = route.title ?? TITLES[path] ?? TITLES['/'];
    const isFirst = first.current;
    first.current = false;
    const id = hash.slice(1);
    const y = restore(); // set when Back / Forward returns to a page that had been scrolled
    if (y !== null) {
      const jump = () => window.scrollTo({ top: y, behavior: 'instant' });
      jump();
      const timers = [setTimeout(jump, 150), setTimeout(jump, 600)]; // after lazy pages and sections render
      return () => timers.forEach(clearTimeout);
    }
    if (id) {
      const jump = () => document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' });
      jump();
      document.fonts?.ready.then(jump);
      const t = setTimeout(jump, 150); // after lazy routes render
      return () => clearTimeout(t);
    }
    if (!isFirst) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      const t = setTimeout(() => document.querySelector('#main h1')?.focus({ preventScroll: true }), 200);
      return () => clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, hash]);

  let page;
  if (route.name === 'home') page = <Home />;
  else if (route.name === 'case') page = <CaseStudy slug={route.slug} />;
  else if (route.name === 'playground') page = <Playground />;
  else if (route.name === 'gallery') page = <Gallery />;
  else if (route.name === 'brief') page = <Brief key={route.kind} kind={route.kind} />;
  else page = <NotFound />;

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-linen focus:px-4 focus:py-2 focus:font-semibold focus:text-navy"
      >
        Skip to content
      </a>
      {intro.run > 0 && (
        <ErrorBoundary key={intro.run} fallback={null} onError={unlockPage}>
          <IntroLoader force={intro.replay} />
        </ErrorBoundary>
      )}
      <SiteBackground />
      <ErrorBoundary fallback={null}>
        <SiteNav route={route.name} />
      </ErrorBoundary>
      <ErrorBoundary resetKey={path} fallback={null}>
        <CommandPalette />
        <Shortcuts />
      </ErrorBoundary>
      <main id="main">
        <ErrorBoundary resetKey={path} name="page" title="This page did not load.">
          <Suspense fallback={<RouteFallback />}>{page}</Suspense>
        </ErrorBoundary>
      </main>
      {route.name !== 'gallery' && (
        <ErrorBoundary resetKey={path} fallback={null}>
          <Footer onReplayIntro={replayIntro} />
        </ErrorBoundary>
      )}
      {route.name !== 'gallery' && (
        <ErrorBoundary resetKey={path} fallback={null}>
          <SitePet />
        </ErrorBoundary>
      )}
      <div className="print-block" aria-hidden="true">
        <span>{profile.name}</span>
        <span>Portfolio · drawing set</span>
        <span>{window.location.host}</span>
      </div>
      {resumeOpen && (
        <ErrorBoundary fallback={null} onError={() => (setResumeOpen(false), window.open(profile.resume, '_blank', 'noopener'))}>
          <Suspense fallback={null}>
            <ResumeViewer onClose={() => setResumeOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      )}
      {shareOpen && (
        <ErrorBoundary fallback={null} onError={() => setShareOpen(false)}>
          <Suspense fallback={null}>
            <ShareCard onClose={() => setShareOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      )}
      {onVercel && <Analytics />}
      <Toaster
        position="bottom-center"
        toastOptions={{
          duration: 4500,
          style: {
            background: 'rgb(var(--rgb-cream)/0.92)',
            color: 'rgb(var(--rgb-ink))',
            border: '1px solid rgb(var(--rgb-ink)/0.15)',
            backdropFilter: 'blur(12px)',
            fontFamily: 'Montserrat, sans-serif',
            fontSize: '15px',
          },
          success: { iconTheme: { primary: 'rgb(var(--rgb-ink))', secondary: 'rgb(var(--rgb-cream))' } },
        }}
      />
    </MotionConfig>
  );
}

import { useEffect, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import ErrorBoundary from '../components/ErrorBoundary.jsx';
import { INTRO_DONE_EVENT } from '../components/IntroLoader.jsx';
import { HERO_LANDED_EVENT } from '../lib/heroFigure.js';
import { SECTIONS_READY_EVENT } from '../hooks/useScrollSpy.js';
import About from './About.jsx';
import Skills from './Skills.jsx';
import ExperienceSection from './ExperienceSection.jsx';
import Projects from './Projects.jsx';
import Contact from './Contact.jsx';

const SECTIONS = [About, Skills, ExperienceSection, Projects, Contact];
const idle = (cb) => (window.requestIdleCallback ? window.requestIdleCallback(cb, { timeout: 400 }) : setTimeout(cb, 16));
const cancelIdle = (id) => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : clearTimeout(id));
// The intro keeps #main at opacity 0 until it signals INTRO_DONE_EVENT, so this can't miss a signal sent before mount.
const introPlaying = () => document.getElementById('main')?.style.opacity === '0';

let staged = false; // only the first home render is staged; coming back from another page mounts all at once

/**
 * Everything on the home page below the hero, in its own chunk (App.jsx). On first load the chunk downloads while
 * the intro plays, and the sections mount once it has landed on the page, one per idle slot, so neither the intro nor the
 * hero entrance stalls on one long task. When the last one is in: positions are re-measured, the scroll spy
 * picks the sections up, and a /#section deep link is honoured.
 */
export default function HomeRest() {
  const [count, setCount] = useState(staged ? SECTIONS.length : 0);
  const [go, setGo] = useState(() => staged || !introPlaying()); // the intro plays uncontended; sections follow

  useEffect(() => {
    if (go) return undefined;
    let wait = 0;
    const start = () => setGo(true);
    // mounting the sections stalls the page for a moment: not while the intro is still zooming into it
    const onDone = (e) => {
      if (!e.detail?.heroLanding) return start();
      window.addEventListener(HERO_LANDED_EVENT, start, { once: true });
      wait = setTimeout(start, 2500); // in case it never lands
      return undefined;
    };
    window.addEventListener(INTRO_DONE_EVENT, onDone, { once: true });
    return () => {
      clearTimeout(wait);
      window.removeEventListener(INTRO_DONE_EVENT, onDone);
      window.removeEventListener(HERO_LANDED_EVENT, start);
    };
  }, [go]);

  useEffect(() => {
    if (!go) return undefined;
    if (count < SECTIONS.length) {
      const id = idle(() => setCount((n) => n + 1));
      return () => cancelIdle(id);
    }
    if (staged) return undefined;
    staged = true;
    ScrollTrigger.refresh();
    window.dispatchEvent(new Event(SECTIONS_READY_EVENT));
    const target = window.location.hash.slice(1);
    if (target) document.getElementById(target)?.scrollIntoView({ behavior: 'instant', block: 'start' });
    return undefined;
  }, [go, count]);

  return SECTIONS.slice(0, count).map((Section, i) => (
    <ErrorBoundary key={i} name="section" title="This section did not load.">
      <Section />
    </ErrorBoundary>
  ));
}

/* Guided tour: Compass walks the visitor through the home sections, outlining the part worth a look. */
import { goToSection } from '../../lib/router.jsx';
import { markSeen } from './features.js';
import { TOUR, TOUR_END } from './lines.js';

const STOPS = [
  ['home', () => document.querySelector('#home .bp__name')],
  ['about', () => document.querySelector('#about .ab__panel--id')],
  ['skills', () => {
    const circuit = document.querySelector('#skills .sk__core')?.ownerSVGElement;
    return circuit?.getBoundingClientRect().width ? circuit : document.querySelector('#skills .ab__panel'); // phones list the parts instead
  }],
  ['experience', () => document.querySelector('#experience .ex__dial')],
  ['projects', () => document.querySelector('#projects .pj__sheet.is-on')],
  ['contact', () => document.querySelector('#contact .ct__form')],
];
const PAD = 10;

export function createTour(api) {
  let step = -1;
  let target = null;
  let box = null;
  let raf = 0;
  let poll = 0;

  // the outline follows its target while the page scrolls
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (!target?.isConnected) return box.classList.remove('is-on');
    const r = target.getBoundingClientRect();
    const top = Math.max(r.top - PAD, 8);
    const bottom = Math.min(r.bottom + PAD, window.innerHeight - 8);
    if (bottom - top < 40) return box.classList.remove('is-on');
    box.classList.add('is-on');
    Object.assign(box.style, { left: `${r.left - PAD}px`, top: `${top}px`, width: `${r.width + PAD * 2}px`, height: `${bottom - top}px` });
  };

  const go = (n) => {
    step = n;
    const [id, find] = STOPS[n];
    markSeen(id);
    target = null;
    box.dataset.label = `Stop ${n + 1} / ${STOPS.length} · ${id}`;
    api.open({ kind: 'tour', step: n, total: STOPS.length, text: TOUR[id], last: n === STOPS.length - 1 });
    // From another page this navigates home first. Sections below the hero mount in stages, so scroll once the
    // section exists, then wait for the part to outline.
    let scrolled = false;
    if (window.location.pathname !== '/') goToSection(id);
    clearInterval(poll);
    const t0 = Date.now();
    const look = () => {
      if (!scrolled && document.getElementById(id)) {
        scrolled = true;
        goToSection(id);
      }
      const el = scrolled && find();
      if (el || Date.now() - t0 > 5000) {
        clearInterval(poll);
        target = el || null;
        // on phones the sections stack tall: if the section's top leaves the part below the screen, go to the part
        const sec = document.getElementById(id);
        const r = el?.getBoundingClientRect();
        if (r && r.top - sec.getBoundingClientRect().top + Math.min(r.height, 200) > window.innerHeight)
          el.scrollIntoView({ behavior: api.reduced ? 'instant' : 'smooth', block: 'center' });
      }
    };
    poll = setInterval(look, 100);
    look();
  };

  const stop = () => {
    step = -1;
    target = null;
    clearInterval(poll);
    cancelAnimationFrame(raf);
    box?.remove();
    box = null;
  };

  const tour = {
    active: () => step >= 0,
    start() {
      if (step >= 0) return;
      box = document.createElement('div');
      box.className = 'pet-spot';
      box.setAttribute('aria-hidden', 'true');
      document.body.append(box);
      raf = requestAnimationFrame(frame);
      go(0);
    },
    next() {
      if (step < 0) return;
      if (step + 1 < STOPS.length) return go(step + 1);
      stop();
      api.close();
      api.react('wave', 1800);
      api.later(() => api.say(TOUR_END, 4200, true), 50);
    },
    end() {
      if (step < 0) return;
      stop();
      api.close();
    },
    destroy: stop,
  };
  api.on('path', (path) => path !== '/' && tour.active() && tour.end()); // navigated away mid-tour
  return tour;
}

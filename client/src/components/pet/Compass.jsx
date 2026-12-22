import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { goToSection, navigate, useLocation } from '../../lib/router.jsx';
import { openResume } from '../../lib/resume.js';
import { assembleEmail } from '../../lib/contactEmail.js';
import { PET_TOUR_EVENT } from '../../lib/pet.js';
import { chooseAudience, doneAsking, takeAskTurn } from '../../lib/audience.js';
import { createEngine, markGreeted } from './engine.js';
import { createTour } from './tour.js';
import { coversContent } from '../../lib/petShy.js';
import { installClock, installEasterEggs, installHoverLines, installMeasure, installSectionLines } from './features.js';
import { BEST_PROJECT, COPY_FAIL, COPY_LINE, MENU } from './lines.js';
import Cloud from './Cloud.jsx';
import Figure from './Figure.jsx';
import './Compass.css';

const AskStage = lazy(() => import('./AskStage.jsx'));

/**
 * Compass, the site's drafting-compass pet. It walks, follows the cursor with its eyes, can be dragged, and
 * talks in a cloud: a hello once per visit, a line the first time each section scrolls in, reactions to the
 * site (form sent, 404, résumé, copy buttons, links), a click menu and a guided tour. Shift + drag measures
 * anything; a reading ruler shows along the bottom edge while scrolling. Left mid-page, it walks back to a
 * bottom corner after 30s. On a first visit to the home page it first steps up full screen to ask who's viewing
 * (recruiter, HR, visitor; pet/AskStage.jsx, lib/audience.js), then says hello. Behaviour: pet/engine.js; words: pet/lines.js.
 */
export default function Compass({ onHide, startTour }) {
  const rootRef = useRef(null);
  const bodyRef = useRef(null);
  const eyesRef = useRef(null);
  const rulerRef = useRef(null);
  const markRef = useRef(null);
  const api = useRef(null);
  const tour = useRef(null);
  const [cloud, setCloud] = useState(null);
  const [asking, setAsking] = useState(false);
  const { path } = useLocation();

  useEffect(() => {
    const el = rootRef.current;
    const a = createEngine({ el, body: bodyRef.current, eyes: eyesRef.current, ruler: rulerRef.current, rulerMark: markRef.current, setCloud });
    const t = createTour(a);
    api.current = a;
    tour.current = t;
    const offs = [installSectionLines(a), installHoverLines(a), installEasterEggs(a), installClock(a, el), installMeasure(a)];
    const onTour = () => t.start();
    window.addEventListener(PET_TOUR_EVENT, onTour);
    if (startTour) t.start();
    else if (document.getElementById('nf-title')) a.react('confused'); // loaded straight onto the 404 page
    else if (takeAskTurn(window.location.pathname.replace(/\/+$/, '') || '/')) {
      // asked once per visit, answered or not; the stage waits until the intro's curtain has fully rolled away
      const ask = () => {
        if (document.querySelector('.intro')) return a.later(ask, 150);
        doneAsking();
        setAsking(true);
      };
      a.later(ask, 400);
    } else a.greet();
    return () => {
      window.removeEventListener(PET_TOUR_EVENT, onTour);
      offs.forEach((off) => off());
      t.destroy();
      a.destroy();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- startTour only matters on mount

  useEffect(() => api.current?.emit('path', path), [path]);

  // Step aside when text or a control is underneath; hovering or focusing brings it back (Compass.css .is-shy).
  useEffect(() => {
    const el = rootRef.current;
    let frame = 0;
    const check = () => {
      frame = 0;
      // offset* ignore CSS transforms, so the answer doesn't change once it has moved aside
      const rect = { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
      rect.right = rect.left + rect.width;
      rect.bottom = rect.top + rect.height;
      const ignore = '.pet, .pet-ruler, .site-bg';
      el.classList.toggle('is-shy', coversContent(rect, ignore));
      // a passing remark is dropped rather than shown over something (menus and tour stops were asked for)
      const say = el.querySelector('.cloud--say');
      if (say) say.classList.toggle('is-covering', coversContent(say.getBoundingClientRect(), ignore));
    };
    // The check forces layout (about 50 ms on a long page), so it waits until scrolling stops, never runs in a
    // hidden tab, and otherwise only checks every few seconds.
    let wait = 0;
    const queue = () => {
      clearTimeout(wait);
      wait = setTimeout(() => {
        wait = 0;
        if (!document.hidden) frame ||= requestAnimationFrame(check);
      }, 250);
    };
    const poll = setInterval(() => !wait && queue(), 4000); // content also moves without a scroll (printer, drawers, pages)
    queue();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      clearInterval(poll);
      clearTimeout(wait);
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, []);

  // While the stage asks, the corner Compass is away (the stage's big one lands on its spot afterwards).
  // classList, not className: the engine keeps its own classes on this element.
  useEffect(() => {
    rootRef.current.classList.toggle('is-away', asking);
  }, [asking]);

  // menu and tour: focus their first control, Esc closes, focus comes back to Compass afterwards
  const interactive = !!cloud && cloud.kind !== 'say';
  useEffect(() => {
    if (!interactive) return;
    rootRef.current.querySelector(cloud.kind === 'tour' ? '.cloud__next' : '.cloud button')?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (tour.current.active()) tour.current.end();
      else api.current.close();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (!document.activeElement || document.activeElement === document.body) bodyRef.current?.focus({ preventScroll: true });
    };
  }, [interactive, cloud?.kind, cloud?.step]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = (id) => {
    const a = api.current;
    a.close();
    if (id === 'tour') tour.current.start();
    else if (id === 'best') navigate(BEST_PROJECT);
    else if (id === 'resume') openResume();
    else if (id === 'contact') goToSection('contact');
    else if (id === 'tip') a.tip();
    else if (id === 'hide') onHide();
    else if (id === 'email')
      Promise.resolve()
        .then(() => navigator.clipboard.writeText(assembleEmail()))
        .then(
          () => a.say(COPY_LINE, 2600, true),
          () => a.say(COPY_FAIL, 3800, true)
        );
  };

  // A pick was greeted on the stage already; a skip gets the usual small hello.
  const answered = (id) => {
    setAsking(false);
    if (id) {
      chooseAudience(id);
      markGreeted();
    } else api.current.greet();
  };

  let content = null;
  if (cloud?.kind === 'say') content = <p className="cloud__text">{cloud.text}</p>;
  else if (cloud?.kind === 'menu')
    content = (
      <>
        <p className="cloud__k">Compass · what next?</p>
        <ul className="cloud__menu">
          {MENU.map(([id, label]) => (
            <li key={id}>
              <button type="button" onClick={() => run(id)}>
                {label}
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  else if (cloud?.kind === 'tour')
    content = (
      <>
        <p className="cloud__k">
          Tour · stop {cloud.step + 1} of {cloud.total}
        </p>
        <p className="cloud__text" aria-live="polite">
          {cloud.text}
        </p>
        <div className="cloud__acts">
          <button type="button" className="cloud__skip" onClick={() => tour.current.end()}>
            Skip tour
          </button>
          <button type="button" className="cloud__next" onClick={() => tour.current.next()}>
            {cloud.last ? 'Finish' : 'Next'}
          </button>
        </div>
      </>
    );

  return (
    <>
      <div ref={rootRef} className="pet">
        {cloud && (
          <Cloud key={cloud.kind === 'say' ? cloud.key : cloud.kind} kind={cloud.kind} label={cloud.kind === 'menu' ? 'Compass menu' : 'Site tour'}>
            {content}
          </Cloud>
        )}
        <button ref={bodyRef} type="button" className="pet__body" aria-label="Compass: open the menu" aria-haspopup="dialog" aria-expanded={cloud?.kind === 'menu'}>
          <Figure eyesRef={eyesRef} />
        </button>
        <button type="button" className="pet__hide" onClick={onHide} aria-label="Hide the compass pet">
          <X aria-hidden="true" />
        </button>
      </div>
      <div ref={rulerRef} className="pet-ruler" aria-hidden="true">
        <span ref={markRef} className="pet-ruler__mark" />
      </div>
      {asking && (
        <Suspense fallback={null}>
          <AskStage home={() => bodyRef.current?.querySelector('.pet__fig')} onDone={answered} />
        </Suspense>
      )}
    </>
  );
}

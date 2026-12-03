import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { goToSection, navigate, useLocation } from '../../lib/router.jsx';
import { openResume } from '../../lib/resume.js';
import { assembleEmail } from '../../lib/contactEmail.js';
import { PET_TOUR_EVENT } from '../../lib/pet.js';
import { createEngine, H, W } from './engine.js';
import { createTour } from './tour.js';
import { installClock, installEasterEggs, installHoverLines, installMeasure, installSectionLines } from './features.js';
import { BEST_PROJECT, COPY_FAIL, COPY_LINE, MENU } from './lines.js';
import Cloud from './Cloud.jsx';
import './Compass.css';

/**
 * Compass, the site's drafting-compass pet. It walks, follows the cursor with its eyes, can be dragged, and
 * talks in a cloud: a hello once per visit, a line the first time each section scrolls in, reactions to the
 * site (form sent, 404, résumé, copy buttons, links), a click menu and a guided tour. Shift + drag measures
 * anything; a reading ruler shows along the bottom edge while scrolling. Left mid-page, it walks back to a
 * bottom corner after 30s. Behaviour: pet/engine.js; words: pet/lines.js.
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
    else a.greet();
    return () => {
      window.removeEventListener(PET_TOUR_EVENT, onTour);
      offs.forEach((off) => off());
      t.destroy();
      a.destroy();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- startTour only matters on mount

  useEffect(() => api.current?.emit('path', path), [path]);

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
          <svg className="pet__fig" viewBox="-30 0 180 156" width={W} height={H} aria-hidden="true">
            <path className="pet__arc" d="M85 148 A47 7 0 1 1 -9 148 A47 7 0 1 1 85 148" pathLength="1" />
            <g className="pet__spin">
              <g className="pet__leg pet__leg--l">
                <line x1="60" y1="44" x2="38" y2="138" className="pet__ink" strokeWidth="7" strokeLinecap="round" />
                <line x1="57" y1="58" x2="41" y2="130" className="pet__inlay" strokeWidth="2" strokeLinecap="round" />
                <line x1="38" y1="138" x2="38" y2="149" className="pet__ink" strokeWidth="2" />
              </g>
              <g className="pet__leg pet__leg--r">
                <line x1="60" y1="44" x2="80" y2="122" className="pet__ink" strokeWidth="7" strokeLinecap="round" />
                <line x1="63" y1="58" x2="77" y2="114" className="pet__inlay" strokeWidth="2" strokeLinecap="round" />
                <g transform="rotate(-12 82 132)">
                  <rect x="77" y="118" width="10" height="22" rx="1.5" className="pet__holder" strokeWidth="2" />
                  <path d="M77 140 L87 140 L82 148Z" className="pet__fill" />
                </g>
              </g>
              <circle cx="60" cy="44" r="26" className="pet__ring" strokeWidth="1" strokeDasharray="3 4" />
              <rect x="55" y="4" width="10" height="22" rx="3" className="pet__fill" />
              <circle cx="60" cy="44" r="20" className="pet__hinge" strokeWidth="2.5" />
              <g ref={eyesRef} className="pet__eyes">
                <circle cx="52" cy="42" r="3.4" className="pet__fill" />
                <circle cx="68" cy="42" r="3.4" className="pet__fill" />
              </g>
              <g className="pet__shut" strokeWidth="2" strokeLinecap="round">
                <path d="M48 43 Q52 46 56 43" />
                <path d="M64 43 Q68 46 72 43" />
              </g>
              <g className="pet__dizzy" strokeWidth="1.6" strokeLinecap="round">
                <path d="M51 42 a1 1 0 0 1 2 0 a2 2 0 0 1 -4 0 a3 3 0 0 1 6 0" />
                <path d="M67 42 a1 1 0 0 1 2 0 a2 2 0 0 1 -4 0 a3 3 0 0 1 6 0" />
              </g>
              <path d="M55 52 Q60 56 65 52" className="pet__line pet__mouth" strokeWidth="2" strokeLinecap="round" />
              <ellipse cx="60" cy="54" rx="3.6" ry="4.6" className="pet__yawn" strokeWidth="1.6" />
              <g className="pet__cap" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M40 34 L80 34 L100 6 Z" className="pet__capcloth" />
                <rect x="37" y="31" width="46" height="7" rx="3.5" className="pet__fill" />
                <circle cx="100" cy="6" r="4.5" className="pet__fill" />
              </g>
              <g className="pet__party" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M46 28 L74 28 L60 -4 Z" className="pet__capcloth" />
                <path d="M51 18 L69 18 M55 9 L65 9" className="pet__line" />
                <circle cx="60" cy="-5" r="3.5" className="pet__fill" />
              </g>
            </g>
            <text className="pet__z" x="88" y="22">
              z
            </text>
            <text className="pet__z pet__z--2" x="98" y="10">
              z
            </text>
            <text className="pet__q" x="88" y="22">
              ?
            </text>
            <path className="pet__spark" d="M28 30 L19 24 M92 30 L101 24 M34 12 L29 3 M86 12 L91 3" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <button type="button" className="pet__hide" onClick={onHide} aria-label="Hide the compass pet">
          <X aria-hidden="true" />
        </button>
      </div>
      <div ref={rulerRef} className="pet-ruler" aria-hidden="true">
        <span ref={markRef} className="pet-ruler__mark" />
      </div>
    </>
  );
}

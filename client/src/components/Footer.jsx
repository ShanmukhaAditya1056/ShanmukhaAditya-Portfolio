import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { profile } from '../data/profile.js';
import { onResumeLinkClick } from '../lib/resume.js';
import { useContactEmail } from '../lib/contactEmail.js';
import { Link, goToSection } from '../lib/router.jsx';
import { OPEN_SHORTCUTS_EVENT } from './CommandPalette.jsx';
import { LogoMark } from './Logo.jsx';
import '../sections/About.css'; // shared blueprint sheet styles (grid, cursor lens)
import './Footer.css';

const SHEETS = [
  ['home', 'Home'],
  ['about', 'About'],
  ['skills', 'Skills'],
  ['experience', 'Experience'],
  ['projects', 'Projects'],
  ['contact', 'Contact'],
];
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Which home-page sheet is on screen (null on other routes). */
function useActiveSheet() {
  const [active, setActive] = useState(null);
  useEffect(() => {
    const els = SHEETS.map(([id]) => document.getElementById(id)).filter(Boolean);
    if (!els.length) return undefined;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

/** IST clock for the title block. */
function useIst() {
  const [t, setT] = useState('');
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setT(new Date(d.getTime() + (d.getTimezoneOffset() + 330) * 60000).toTimeString().slice(0, 5));
    };
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  return t;
}

/** Site footer, drawn as the title block of the drawing set. `onReplayIntro` plays the signature intro on demand. */
export default function Footer({ onReplayIntro }) {
  const root = useRef(null);
  const ring = useRef(null);
  const [seen, setSeen] = useState(false);
  const email = useContactEmail();
  const active = useActiveSheet();
  const ist = useIst();

  // signature inks in once the footer is on screen; cursor lens like the other sheets
  useEffect(() => {
    const el = root.current;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.25 });
    io.observe(el);
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', e.clientX - r.left);
      el.style.setProperty('--my', e.clientY - r.top);
    };
    el.addEventListener('pointermove', onMove);
    return () => {
      io.disconnect();
      el.removeEventListener('pointermove', onMove);
    };
  }, []);

  // back-to-top ring fills with page scroll progress
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const k = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      ring.current?.style.setProperty('--k', k.toFixed(3));
    };
    const onScroll = () => (raf ||= requestAnimationFrame(update));
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const toSheet = (id) => (e) => {
    e.preventDefault();
    goToSection(id);
  };
  const toTop = () => window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });

  return (
    <footer ref={root} className={`ab ft ${seen ? 'is-in' : ''}`}>
      <div className="ab__wrap ft__wrap">
        <div className="ft__sign">
          <img src="/signature.png" alt={`Signed, ${profile.name}`} width="800" height="206" loading="lazy" className="ft__sig" />
          <div className="ft__cta">
            <p className="ab__k">END OF SET · APPROVED FOR RELEASE</p>
            <p className="ft__line">Thanks for reading the drawings.</p>
            <a href="/#contact" onClick={toSheet('contact')} className="ft__btn ft__btn--solid">
              File a request <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="ft__block">
          <div className="ft__cell ft__cell--id">
            <span className="ft__k">DRAWN BY</span>
            <div className="ft__id">
              <LogoMark size={40} />
              <div>
                <b>{profile.name}</b>
                <span>Full-stack · Security</span>
              </div>
            </div>
          </div>

          <nav className="ft__cell" aria-label="Sheet index">
            <span className="ft__k">SHEET INDEX</span>
            <ul className="ft__index">
              {SHEETS.map(([id, label], i) => (
                <li key={id}>
                  <a href={`/#${id}`} onClick={toSheet(id)} className={active === id ? 'is-on' : ''} aria-current={active === id ? 'location' : undefined}>
                    <em>{String(i + 1).padStart(2, '0')}</em>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ft__cell">
            <span className="ft__k">ELSEWHERE</span>
            <ul className="ft__links">
              <li>
                <a href={profile.github} target="_blank" rel="noopener noreferrer">
                  GitHub <ArrowUpRight aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
              <li>
                <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">
                  LinkedIn <ArrowUpRight aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
              <li>
                <a href={email ? `mailto:${email}` : undefined}>
                  Email <ArrowUpRight aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href={profile.resume} onClick={onResumeLinkClick}>
                  Résumé <ArrowUpRight aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          <div className="ft__cell">
            <span className="ft__k">EXTRAS</span>
            <ul className="ft__links">
              <li>
                <Link to="/playground">Playground</Link>
              </li>
              <li>
                <button type="button" onClick={onReplayIntro}>
                  Replay intro
                </button>
              </li>
              <li className="ft__kbd">
                <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_SHORTCUTS_EVENT))}>
                  Keyboard shortcuts
                </button>
              </li>
            </ul>
          </div>

          <div className="ft__row">
            <span>
              © {new Date().getFullYear()} {profile.name.toUpperCase()}
            </span>
            <span>REV {new Date().getFullYear()}</span>
            <span>SCALE 1:1</span>
            <span>IST {ist}</span>
            <span>SHEET 06 / 06</span>
            <button ref={ring} type="button" className="ft__top" onClick={toTop} aria-label="Back to top">
              <svg viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r="16" className="ft__top-track" />
                <circle cx="18" cy="18" r="16" className="ft__top-fill" pathLength="100" />
              </svg>
              <ArrowUp aria-hidden="true" />
              <span className="ft__top-label">TOP</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

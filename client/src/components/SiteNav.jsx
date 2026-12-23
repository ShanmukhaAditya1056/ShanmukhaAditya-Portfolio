import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Box, Command, Download, FileText, Share2, Sparkles } from 'lucide-react';
import { navItems, profile } from '../data/profile.js';
import useScrollSpy from '../hooks/useScrollSpy.js';
import { goToSection, Link, useLocation } from '../lib/router.jsx';
import { AUDIENCES, chooseAudience } from '../lib/audience.js';
import { isPaper, PAPER_CHANGE_EVENT, setPaper } from '../lib/paperMode.js';
import { onResumeLinkClick } from '../lib/resume.js';
import { sharePortfolio } from '../lib/share.js';
import { LogoMark } from './Logo.jsx';
import { GitHubIcon, LinkedInIcon } from './BrandIcons.jsx';
import { MOD_KEY, openCommandPalette } from './CommandPalette.jsx';
import './SiteNav.css';

const SECTION_IDS = navItems.map((item) => item.id);
const num = (i) => String(i + 1).padStart(2, '0');
const FOCUSABLE = 'a[href], button:not([disabled])';

/** Section links: instant jump on the home page (menu covers it), "/#id" route elsewhere. */
const goTo = (id, { immediate = false } = {}) => {
  if (immediate && (window.location.pathname.replace(/\/+$/, '') || '/') === '/') {
    document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' });
    if (window.history.replaceState) window.history.replaceState(null, '', `#${id}`);
  } else goToSection(id);
};

/** Right-edge rail: one tick per section, the active one long; labels slide out on hover/focus. */
function SectionRail({ active }) {
  return (
    <nav aria-label="Sections" className="rail">
      <ol>
        {navItems.map((item, i) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={active === item.id ? 'location' : undefined}
              className="rail__link"
              onClick={(e) => {
                e.preventDefault();
                goTo(item.id);
              }}
            >
              <span className="rail__label">
                <span className="rail__num">{num(i)}</span>
                {item.label}
              </span>
              <span className="rail__tick" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Sheet register: the title and a one-line note for each home-page sheet (matches each section's outline title). */
const SHEET = {
  home: ['THE BLUEPRINT', 'The hero, drawn as a working blueprint.'],
  about: ['THE ENGINEER', 'Clearance ID, profile and the path so far.'],
  skills: ['THE TOOLKIT', 'Skill instruments and the creative-dev toolkit.'],
  experience: ['THE LOGBOOK', 'Mission dial through internships and credentials.'],
  projects: ['THE DRAWING SET', 'The plan chest: projects, previews, architecture.'],
  contact: ['CONTACT FORM', 'Request sheet. Fill, sign, file.'],
};

/** Line drawing of each sheet for the preview plate (viewBox 200 × 140; every path draws itself in). */
const FIGS = {
  home: (
    <>
      <rect x="40" y="34" width="120" height="78" />
      <path d="M40 34 L160 112 M160 34 L40 112" className="is-thin" />
      <circle cx="100" cy="73" r="16" />
      <path d="M40 22 H160 M40 17 V27 M160 17 V27" className="is-thin" />
      <path d="M172 34 V112 M167 34 H177 M167 112 H177" className="is-thin" />
    </>
  ),
  about: (
    <>
      <rect x="44" y="30" width="112" height="80" rx="6" />
      <circle cx="78" cy="62" r="13" />
      <path d="M58 96 Q78 76 98 96" />
      <path d="M110 56 H144 M110 68 H138 M110 80 H130" className="is-thin" />
      <path d="M86 30 V22 H114 V30" className="is-thin" />
    </>
  ),
  skills: (
    <>
      <rect x="80" y="50" width="40" height="40" />
      <path d="M90 50 V30 H60 M110 50 V24 M120 62 H150 V40 M120 78 H160 M110 90 V116 H140 M90 90 V110 M80 70 H40" className="is-thin" />
      <circle cx="60" cy="30" r="3" /><circle cx="110" cy="24" r="3" /><circle cx="150" cy="40" r="3" />
      <circle cx="160" cy="78" r="3" /><circle cx="140" cy="116" r="3" /><circle cx="40" cy="70" r="3" />
    </>
  ),
  experience: (
    <>
      <circle cx="100" cy="72" r="46" />
      <circle cx="100" cy="72" r="30" className="is-thin" />
      <path d="M100 26 V34 M146 72 H138 M100 118 V110 M54 72 H62 M133 39 L127 45 M67 105 L73 99" className="is-thin" />
      <path d="M100 72 L126 50" />
      <circle cx="100" cy="72" r="4" />
    </>
  ),
  projects: (
    <>
      <rect x="62" y="44" width="96" height="66" className="is-thin" />
      <rect x="52" y="36" width="96" height="66" className="is-thin" />
      <rect x="42" y="28" width="96" height="66" />
      <path d="M54 80 L76 58 L92 72 L108 50 L126 80 Z" className="is-thin" />
    </>
  ),
  contact: (
    <>
      <rect x="44" y="34" width="112" height="74" />
      <path d="M44 34 L100 76 L156 34" />
      <path d="M44 108 L84 70 M156 108 L116 70" className="is-thin" />
      <path d="M118 120 Q130 108 140 120 T162 118" className="is-thin" />
    </>
  ),
};

/** Full-screen menu, drawn as the drawing register: a sheet index with live previews, a crosshair and a title block. */
function MenuOverlay({ active, origin, onRequestClose, closingRef, panelRef }) {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [peek, setPeek] = useState(active ?? navItems[0].id);
  const cross = useRef(null);
  const readout = useRef(null);
  const peekIndex = navItems.findIndex((n) => n.id === peek);

  const pick = (id) => {
    goTo(id, { immediate: true }); // jump under the overlay, then reveal it
    onRequestClose();
  };

  // Open: circular wipe from the menu button, rows slide up, the plate and title block follow.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const at = `${origin.x}px ${origin.y}px`;
    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.from(panel, { opacity: 0, duration: 0.2 });
        return;
      }
      gsap
        .timeline()
        .fromTo(panel, { clipPath: `circle(0px at ${at})` }, { clipPath: `circle(150% at ${at})`, duration: 0.8, ease: 'power3.inOut' })
        .from('.menu__rule', { scaleX: 0, transformOrigin: '0 50%', duration: 0.9, ease: 'power3.inOut' }, 0.2)
        .from('.menu__line-inner', { yPercent: 110, duration: 0.7, stagger: 0.06, ease: 'power4.out' }, 0.25)
        .from('.menu__head > *, .menu__plate, .menu__block > *', { y: 18, autoAlpha: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out' }, 0.4);
    }, panel);
    // start on the sheet you're reading, so the highlight and "you are here" agree
    (panel.querySelector('.menu__link[aria-current]') ?? panel.querySelector('.menu__link'))?.focus({ preventScroll: true });

    // Close animation, run by the parent before unmounting.
    closingRef.current = (done) => {
      if (reduced) return gsap.to(panel, { opacity: 0, duration: 0.2, onComplete: done });
      return gsap
        .timeline({ onComplete: done })
        .to(panel.querySelectorAll('.menu__line-inner'), { yPercent: -110, duration: 0.4, stagger: 0.03, ease: 'power3.in' })
        .to(panel, { clipPath: `circle(0px at ${at})`, duration: 0.6, ease: 'power3.inOut' }, 0.15);
    };
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Crosshair + grid lens follow the pointer (fine pointers only); keys 1–6 jump straight to a sheet.
  useEffect(() => {
    const panel = panelRef.current;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const onMove = (e) => {
      panel.style.setProperty('--mx', `${e.clientX}px`);
      panel.style.setProperty('--my', `${e.clientY}px`);
      if (readout.current) readout.current.textContent = `X ${String(Math.round(e.clientX)).padStart(4, '0')} · Y ${String(Math.round(e.clientY)).padStart(4, '0')}`;
    };
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= navItems.length) {
        e.preventDefault();
        pick(navItems[n - 1].id);
      }
    };
    if (fine && !reduced) {
      panel.addEventListener('pointermove', onMove);
      cross.current?.classList.add('is-on');
    }
    document.addEventListener('keydown', onKey);
    return () => {
      panel.removeEventListener('pointermove', onMove);
      document.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Arrow keys move through the sheet index.
  const onNavKey = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const links = [...e.currentTarget.querySelectorAll('.menu__link')];
    const i = links.indexOf(document.activeElement);
    const next = links[(i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length];
    e.preventDefault();
    next.focus();
  };

  const [sheetTitle, sheetNote] = SHEET[peek] ?? ['', ''];
  return (
    <div ref={panelRef} id="site-menu" role="dialog" aria-modal="true" aria-label="Site menu" className="menu">
      <div ref={cross} className="menu__cross" aria-hidden="true">
        <i className="menu__cross-x" />
        <i className="menu__cross-y" />
        <span ref={readout} className="menu__cross-read" />
      </div>

      <div className="menu__main">
        <header className="menu__head">
          <span>// DRAWING REGISTER</span>
          <span>{navItems.length} SHEETS</span>
          <span className="menu__head-hint">↑ ↓ TO BROWSE · 1–{navItems.length} TO JUMP · ESC TO CLOSE</span>
        </header>
        <div className="menu__rule" aria-hidden="true" />
        <nav aria-label="Primary" className="menu__nav" onKeyDown={onNavKey} onPointerLeave={() => setPeek(active ?? navItems[0].id)}>
          <ol>
            {navItems.map((item, i) => (
              <li key={item.id} className="menu__line">
                <span className="menu__line-inner">
                  <a
                    href={`/#${item.id}`}
                    aria-current={active === item.id ? 'location' : undefined}
                    aria-keyshortcuts={String(i + 1)}
                    className={`menu__link ${peek === item.id ? 'is-peek' : ''}`}
                    onPointerEnter={() => setPeek(item.id)}
                    onFocus={() => setPeek(item.id)}
                    onClick={(e) => {
                      e.preventDefault();
                      pick(item.id);
                    }}
                  >
                    <span className="menu__num">{num(i)}</span>
                    <span className="menu__text">{item.label}</span>
                    <span className="menu__sheet" aria-hidden="true">
                      {SHEET[item.id]?.[0]}
                    </span>
                    {active === item.id && <span className="menu__here">YOU ARE HERE</span>}
                  </a>
                </span>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <aside className="menu__side" aria-label="Sheet preview and quick links">
        <figure className="menu__plate" aria-hidden="true">
          <i className="menu__corner menu__corner--tl" />
          <i className="menu__corner menu__corner--tr" />
          <i className="menu__corner menu__corner--bl" />
          <i className="menu__corner menu__corner--br" />
          <div className="menu__plate-bar">
            <span>FIG. {num(peekIndex)}</span>
            <span>SHEET {num(peekIndex)} / {num(navItems.length - 1)}</span>
          </div>
          <svg key={peek} viewBox="0 0 200 140" className="menu__fig">
            {FIGS[peek]}
          </svg>
          <figcaption>
            <b key={`t-${peek}`}>{sheetTitle}</b>
            <span>{sheetNote}</span>
          </figcaption>
        </figure>

        <div className="menu__block">
          <div className="menu__id">
            <LogoMark size={36} />
            <div>
              <b>{profile.name}</b>
              <span>{profile.roles.join(' · ')}</span>
            </div>
          </div>
          <div className="menu__cv">
            <a
              href={profile.resume}
              className="menu__btn menu__btn--solid"
              onClick={(e) => {
                onResumeLinkClick(e);
                if (e.defaultPrevented) onRequestClose();
              }}
            >
              <FileText size={15} aria-hidden="true" />
              View résumé
            </a>
            <a href={profile.resume} download={profile.resumeFileName} className="menu__btn" aria-label="Download résumé" title="Download résumé">
              <Download size={15} aria-hidden="true" />
            </a>
          </div>
          <ul className="menu__socials">
            <li>
              <Link to="/playground" className="menu__social" onClick={() => onRequestClose()}>
                <Sparkles size={15} aria-hidden="true" />
                Playground
              </Link>
            </li>
            <li>
              <Link to="/gallery" className="menu__social" onClick={() => onRequestClose()}>
                <Box size={15} aria-hidden="true" />
                3D Gallery
              </Link>
            </li>
            <li>
              <a href={profile.github} target="_blank" rel="noopener noreferrer" className="menu__social">
                <GitHubIcon width={16} height={16} />
                GitHub
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
            <li>
              <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="menu__social">
                <LinkedInIcon width={16} height={16} />
                LinkedIn
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
            <li>
              <button
                type="button"
                className="menu__social"
                onClick={() => {
                  onRequestClose();
                  setTimeout(openCommandPalette, 450);
                }}
              >
                <Command size={15} aria-hidden="true" />
                Command palette <kbd className="menu__kbd">{MOD_KEY} K</kbd>
              </button>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

/**
 * "View as": recruiter summary, HR fact sheet or the full portfolio (lib/audience.js). Shows which one is open;
 * the same choice Compass asks about after the intro. Hidden while the menu is open.
 */
function AudienceSwitch() {
  const { path } = useLocation();
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const current = Object.keys(AUDIENCES).find((id) => AUDIENCES[id].path === path);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !wrap.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      wrap.current?.querySelector('.view-btn')?.focus();
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const label = current && current !== 'visitor' ? AUDIENCES[current].label : 'View as';
  return (
    <div ref={wrap} className="view-switch">
      <button type="button" className="menu-btn view-btn" aria-expanded={open} aria-controls="view-as" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="10" cy="7" r="3.25" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3.5 17c.9-3.2 3.4-5 6.5-5s5.6 1.8 6.5 5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        <span className="view-btn__label">
          {current && current !== 'visitor' && <span className="sr-only">Viewing as </span>}
          {label}
        </span>
      </button>
      {open && (
        <ul id="view-as" className="view-menu" aria-label="View the portfolio as">
          {Object.entries(AUDIENCES).map(([id, a]) => (
            <li key={id}>
              <button
                type="button"
                aria-current={id === current ? 'page' : undefined}
                onClick={() => {
                  setOpen(false);
                  chooseAudience(id);
                }}
              >
                <b>{a.label}</b>
                <span>{a.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Replaces the old top navbar: a section rail on the right edge and a floating Menu button. */
/** Day / night switch (see lib/paperMode.js). Hidden while the menu is open. */
function PaperToggle() {
  const [paper, setPaperState] = useState(isPaper);
  useEffect(() => {
    const sync = () => setPaperState(isPaper());
    window.addEventListener(PAPER_CHANGE_EVENT, sync);
    return () => window.removeEventListener(PAPER_CHANGE_EVENT, sync);
  }, []);
  const toggle = () => setPaper(!paper);
  return (
    <button
      type="button"
      className="paper-btn"
      aria-pressed={paper}
      aria-label="Night mode"
      title={paper ? 'Back to day' : 'Switch to night'}
      onClick={toggle}
    >
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <rect x="2.75" y="2.75" width="14.5" height="14.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M2.75 17.25 17.25 2.75v14.5z" fill="currentColor" />
      </svg>
    </button>
  );
}

export default function SiteNav({ route = 'home' }) {
  const active = useScrollSpy(SECTION_IDS);
  const [open, setOpen] = useState(false); // overlay mounted
  const [closing, setClosing] = useState(false);
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const [tucked, setTucked] = useState(false); // phones: the corner slides away while scrolling down
  const button = useRef(null);
  const panel = useRef(null);
  const closingAnim = useRef(null);

  const openMenu = () => {
    const r = button.current.getBoundingClientRect();
    setOrigin({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    setClosing(false);
    setOpen(true);
  };
  const closeMenu = () => {
    if (!open || closing) return;
    setClosing(true);
    const done = () => {
      setOpen(false);
      setClosing(false);
    };
    if (closingAnim.current) closingAnim.current(done);
    else done();
  };

  const closeRef = useRef(closeMenu);
  closeRef.current = closeMenu;

  // Scrolling down tucks the logo and corner buttons away, any scroll up (or the top of the page) brings them
  // back. The CSS only acts on this below 900px.
  useEffect(() => {
    setTucked(false);
    if (open) return undefined;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setTucked(y > last && y > 64);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [open]);

  // Scroll lock, Escape, and a focus trap spanning the overlay + the toggle button.
  useEffect(() => {
    if (!open) return undefined;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panel.current) return;
      const items = [button.current, ...panel.current.querySelectorAll(FOCUSABLE)];
      const i = items.indexOf(document.activeElement);
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i === items.length - 1 ? 0 : i + 1);
      e.preventDefault();
      items[next].focus();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      html.style.overflow = prev;
      button.current?.focus({ preventScroll: true });
    };
  }, [open]);

  const expanded = open && !closing;
  return (
    <div className={`site-chrome${tucked ? ' is-tucked' : ''}`}>
      <Link to="/" className="brand-home" aria-label={`${profile.name}, home`}>
        <LogoMark size={46} />
      </Link>
      {route === 'home' && <SectionRail active={active} />}
      <div className="corner">
        {!open && <AudienceSwitch />}
        {!open && (
          <button type="button" className="paper-btn share-btn" aria-label="Share this portfolio" title="Share this portfolio" onClick={sharePortfolio}>
            <Share2 aria-hidden="true" />
          </button>
        )}
        {!open && <PaperToggle />}
        <button
          ref={button}
          type="button"
          className={`menu-btn ${expanded ? 'is-open' : ''}`}
          aria-expanded={expanded}
          aria-controls="site-menu"
          aria-label={expanded ? 'Close menu' : 'Open menu'}
          onClick={() => (expanded ? closeMenu() : openMenu())}
        >
          <span className="menu-btn__label" aria-hidden="true">
            {expanded ? 'Close' : 'Menu'}
          </span>
          <span className="menu-btn__icon" aria-hidden="true">
            <span />
            <span />
          </span>
        </button>
      </div>
      {open && <MenuOverlay active={route === 'home' ? active : null} origin={origin} onRequestClose={closeMenu} closingRef={closingAnim} panelRef={panel} />}
    </div>
  );
}

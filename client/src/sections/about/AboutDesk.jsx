import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import HoloID from '../../components/about/HoloID.jsx';
import { LogoMark } from '../../components/Logo.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../components/ui/dialog.jsx';
import { Link } from '../../lib/router.jsx';
import { APPROACH, CASE_STUDIES, EDU, EVIDENCE, EXTRA, PATH, PORTRAIT, certifications, internshipCertificates, prefersReducedMotion, profile } from './aboutData.js';
import './AboutDesk.css';

/*
 * About, version "desk": his desk seen from above, drawn in HTML/CSS. Every object is a button: it lifts on hover,
 * and a click shows what it holds in the note beside the desk (the ID card opens in a dialog). Phones get the
 * objects in a two-column pile with the note under it.
 */

const short = (title) => title.replace(/ Web Development/, '').replace(/ Intern$/, ' intern').replace(/ in Computer Science and Engineering/, ' CSE');

/** What each object tells you when picked up */
const NOTES = {
  laptop: {
    title: 'about.md',
    body: (
      <>
        <p>{profile.bio}</p>
        <p>{EXTRA}</p>
        <p className="ad__links">
          {CASE_STUDIES.map((c) => (
            <Link key={c.to} to={c.to}>
              {c.label} <ArrowUpRight aria-hidden="true" />
            </Link>
          ))}
        </p>
      </>
    ),
  },
  notebook: {
    title: 'How I work',
    body: (
      <ol className="ad__list">
        {APPROACH.map(([t, d]) => (
          <li key={t}>
            <b>{t}</b>
            <span>{d}</span>
          </li>
        ))}
      </ol>
    ),
  },
  certs: {
    title: 'Certificates',
    body: (
      <>
        <ul className="ad__list">
          {certifications.map((c) => (
            <li key={c.id}>
              <b>{c.title}</b>
              <span>
                {c.issuer}
                {c.issued ? ` · ${c.issued}` : ''}
              </span>
            </li>
          ))}
          {internshipCertificates.map((c) => (
            <li key={c.id}>
              <b>{c.title}</b>
              <span>Internship completion certificate · {c.label}</span>
            </li>
          ))}
        </ul>
        <p className="ad__links">
          <a href="#experience">
            View them <ArrowUpRight aria-hidden="true" />
          </a>
        </p>
      </>
    ),
  },
  notes: {
    title: 'The path so far',
    body: (
      <ol className="ad__list">
        {PATH.map((p) => (
          <li key={p.title}>
            <span className="ad__k">{p.when}</span>
            <b>{p.title}</b>
            <span>{p.where}</span>
          </li>
        ))}
      </ol>
    ),
  },
  photo: {
    title: profile.name,
    body: (
      <>
        <p>
          {profile.roles.join(' · ')}. {EDU.degree}, {EDU.specialization.toLowerCase()}.
        </p>
        <ul className="ad__tags" aria-label="Focus areas">
          {profile.focusAreas.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </>
    ),
  },
};

const STICKIES = PATH.map((p) => ({ when: p.when.replace('Expected Graduation', 'Grad'), what: short(p.title) }));

// the phone buzzes once per page load (coming back from the chat shouldn't ring again)
let buzzed = false;

export default function AboutDesk({ onChat }) {
  const root = useRef(null);
  const note = useRef(null);
  const [active, setActive] = useState(null);
  const [idOpen, setIdOpen] = useState(false);
  const [typed, setTyped] = useState(() => (prefersReducedMotion() ? profile.bio.length : 0));
  const [buzz, setBuzz] = useState(false);

  // an incoming message: when the phone comes into view it shakes, and a real phone vibrates like a notification.
  // Browsers only allow vibration after the visitor has tapped the page once, and iPhones don't vibrate for web pages.
  useEffect(() => {
    if (buzzed) return undefined;
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        buzzed = true;
        timer = setTimeout(() => {
          if (!prefersReducedMotion()) setBuzz(true);
          const touch = window.matchMedia('(hover: none)').matches;
          if (touch && navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate([90, 70, 90]);
          timer = setTimeout(() => setBuzz(false), 1200);
        }, 400);
      },
      { threshold: 0.6 }
    );
    io.observe(root.current.querySelector('.ad__obj--phone'));
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);

  // the laptop types the bio once the desk scrolls into view
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        let n = 0;
        timer = setInterval(() => {
          n = Math.min(n + 2, profile.bio.length);
          setTyped(n);
          if (n === profile.bio.length) clearInterval(timer);
        }, 28);
      },
      { threshold: 0.3 }
    );
    io.observe(root.current.querySelector('.ad__desk'));
    return () => {
      io.disconnect();
      clearInterval(timer);
    };
  }, []);

  const pick = (id) => {
    if (id === 'id') return setIdOpen(true);
    if (id === 'phone') return onChat();
    setActive(id);
    // phones: the note is under the pile, bring it into view
    if (window.matchMedia('(max-width: 899px)').matches) requestAnimationFrame(() => note.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
    return undefined;
  };

  const obj = (id, label, children, extra = '') => (
    <button type="button" className={`ad__obj ad__obj--${id}${active === id ? ' is-on' : ''} ${extra}`} onClick={() => pick(id)} aria-pressed={id === 'id' || id === 'phone' ? undefined : active === id}>
      {children}
      {/* named from its content, so what is written on the object is part of its name (WCAG 2.5.3).
          Last, so the :nth-child rules on the things inside still count from the first. */}
      <span className="sr-only">. {label}</span>
    </button>
  );

  const shown = active && NOTES[active];

  return (
    <section id="about" aria-labelledby="about-title" className="ad" ref={root}>
      <div className="ad__wrap">
        <header className="ad__head">
          <p className="ad__eyebrow">About</p>
          <h2 id="about-title" className="ad__title">
            Have a look around my desk.
          </h2>
          <p className="ad__lead">Pick anything up: everything on it is something I've done.</p>
        </header>

        <div className="ad__room">
          <div className="ad__desk" data-tour="about">
            {obj(
              'laptop',
              'Laptop: about me',
              <>
                <span className="ad__screen">
                  <span className="ad__file">about.md</span>
                  <span className="ad__doc">
                    {profile.bio.slice(0, typed)}
                    <i className="ad__caret" aria-hidden="true" />
                  </span>
                </span>
                <span className="ad__keys" aria-hidden="true">
                  <span className="ad__pad" />
                </span>
              </>
            )}

            {obj(
              'notebook',
              'Notebook: how I work',
              <span className="ad__pages">
                <span className="ad__page">
                  <span className="ad__hand">how I work</span>
                  {APPROACH.map(([t]) => (
                    <span key={t} className="ad__hand ad__hand--item">
                      — {t.toLowerCase()}
                    </span>
                  ))}
                </span>
                <span className="ad__page ad__page--right" aria-hidden="true" />
              </span>
            )}

            {obj(
              'id',
              'ID card: open my clearance card',
              <>
                <span className="ad__strap" aria-hidden="true" />
                <span className="ad__badge">
                  <span className="ad__badge-mark">SA</span>
                  <span className="ad__badge-name">{profile.name}</span>
                  <span className="ad__badge-bar" aria-hidden="true" />
                </span>
              </>
            )}

            {obj(
              'certs',
              'Certificates',
              certifications.map((c, i) => (
                <span key={c.id} className="ad__cert" style={{ '--i': i }}>
                  <span className="ad__cert-title">{c.title}</span>
                  <span className="ad__seal" aria-hidden="true" />
                </span>
              ))
            )}

            {obj(
              'notes',
              'Sticky notes: my path',
              STICKIES.map((s, i) => (
                <span key={s.what} className="ad__sticky" style={{ '--i': i }}>
                  <b>{s.when}</b>
                  {s.what}
                </span>
              ))
            )}

            {obj(
              'photo',
              `Photo of ${profile.name}`,
              <span className="ad__polaroid">
                <img src={PORTRAIT.src} alt="" loading="lazy" draggable="false" />
                <span className="ad__hand">me!</span>
              </span>
            )}

            {obj(
              'phone',
              'Phone: 1 new message. Opens an automated assistant that answers questions about Aditya',
              <span className={`ad__phone${buzz ? ' is-buzzing' : ''}`}>
                <span className="ad__unread" aria-hidden="true">
                  1
                </span>
                {EVIDENCE.map((e) => (
                  <span key={e.label} className="ad__notif">
                    <b>{String(e.value).padStart(2, '0')}</b> {e.label.replace('Documented ', '')}
                  </span>
                ))}
              </span>
            )}

            <span className="ad__mug" aria-hidden="true">
              <span className="ad__coffee">
                <LogoMark size={28} tile={false} />
              </span>
            </span>
          </div>

          <aside ref={note} className={`ad__note${shown ? ' is-on' : ''}`} aria-live="polite">
            {shown ? (
              <>
                <p className="ad__k">On the desk</p>
                <h3 className="ad__note-title">{shown.title}</h3>
                <div className="ad__note-body">{shown.body}</div>
              </>
            ) : (
              <>
                <p className="ad__k">Tip</p>
                <p className="ad__note-empty">Tap the laptop, the notebook, the ID card, the certificates, the sticky notes, the photo or the phone.</p>
              </>
            )}
          </aside>
        </div>
      </div>

      <Dialog open={idOpen} onOpenChange={setIdOpen}>
        {/* opened from state, not a DialogTrigger, so the card on the desk is refocused by hand */}
        <DialogContent
          size="md"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            root.current?.querySelector('.ad__obj--id')?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>Clearance card</DialogTitle>
            <DialogDescription>Tilt it, drag it, or tap it to flip.</DialogDescription>
          </DialogHeader>
          <div className="ad__id-dialog">
            <HoloID reduced={prefersReducedMotion()} />
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { animate, createTimeline, stagger } from 'animejs';
import CertificateActions from '../../components/certificates/CertificateActions.jsx';
import SpotlightCard from '../../components/reactbits/SpotlightCard.jsx';
import { profile } from '../../data/profile.js';
import ExpHead from './ExpHead.jsx';
import { CERTS, degree, education, short, workExperience } from './expData.js';
import './ExpReceipt.css';

/*
 * Experience: a thermal printer prints his career as a receipt (anime.js feeds the paper out line by line).
 *   - the keys on the printer pick what to print (all, internships, certificates, education); the old receipt
 *     tears off and the new one prints
 *   - each internship on the receipt opens to its highlights
 *   - a certificate line points at its slip, stapled beside the receipt (React Bits spotlight on each slip)
 *   - the barcode scans on hover and leads on to Projects
 * The receipt is ordinary text: with motion off it is simply printed, and every control is a button.
 */
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const yymm = (s) => s.replace(/^(\w{3}) \d{2}(\d{2})$/, '$1 $2').toUpperCase();
const MODES = [
  { id: 'all', label: 'All' },
  { id: 'work', label: 'Work' },
  { id: 'certs', label: 'Certs' },
  { id: 'edu', label: 'Edu' },
];
const certOf = (job) => CERTS.find((c) => c.job === job.id);

function Item({ job, open, onToggle, onCert }) {
  const cert = certOf(job);
  const id = `rc-${job.id}`;
  return (
    <li className={`rc__item${open ? ' is-open' : ''}`}>
      <button type="button" className="rc__ln rc__row rc__toggle" onClick={onToggle} aria-expanded={open} aria-controls={id}>
        <b>{short(job.company)}</b>
        <span>
          {yymm(job.start)}–{yymm(job.end)} <i aria-hidden="true">{open ? '−' : '+'}</i>
        </span>
      </button>
      <p className="rc__ln rc__sub">{job.role}</p>
      <div id={id} className="rc__more">
        <div>
          <p className="rc__ln rc__sub">{job.location}</p>
          <ul className="rc__notes">
            {job.highlights.map((h) => (
              <li key={h} className="rc__ln">
                {h}
              </li>
            ))}
          </ul>
          <p className="rc__ln rc__tags">{job.stack.map((s) => `#${s.replace(/\s+/g, '')}`).join(' ')}</p>
        </div>
      </div>
      {cert && (
        <button type="button" className="rc__ln rc__sub rc__certln" onClick={() => onCert(cert.id)}>
          + CERTIFICATE · {cert.award.toUpperCase()}
        </button>
      )}
    </li>
  );
}

export default function ExpReceipt() {
  const feed = useRef(null);
  const tl = useRef(null);
  const tear = useRef(null); // the old receipt leaving, while it is leaving
  const slips = useRef({});
  const [mode, setMode] = useState('all');
  const [open, setOpen] = useState(() => new Set([workExperience[0].id]));
  const [printing, setPrinting] = useState(false);
  const [flash, setFlash] = useState(null);
  const printed = useRef(false);

  const print = useCallback(() => {
    const el = feed.current;
    if (!el || reduced()) return;
    tl.current?.revert();
    const lines = el.querySelectorAll('.rc__ln');
    const per = 55;
    const full = el.scrollHeight;
    setPrinting(true);
    tl.current = createTimeline({
      onComplete: () => {
        el.style.height = '';
        setPrinting(false);
      },
    })
      .add(el, { height: [0, full], duration: lines.length * per + 300, ease: 'linear' }, 0)
      .add(lines, { opacity: [0, 1], duration: 120, delay: stagger(per) }, 0);
  }, []);

  // prints itself the first time it comes into view
  useEffect(() => {
    if (reduced()) return undefined;
    const el = feed.current;
    el.style.height = '0px';
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        printed.current = true;
        print();
      },
      { threshold: 0.01, rootMargin: '0px 0px -30% 0px' }
    );
    io.observe(el.parentElement);
    return () => {
      io.disconnect();
      tl.current?.revert();
      tear.current?.revert();
    };
  }, [print]);

  // a new mode prints a new receipt
  useEffect(() => {
    if (printed.current) print();
  }, [mode, print]);

  /** A key on the printer: tear the current receipt off, then print the chosen one. A newer key interrupts. */
  const choose = (m) => {
    const el = feed.current;
    const tearing = !!tear.current;
    if (m === mode && !tearing) return;
    if (reduced() || !printed.current) return setMode(m);
    tear.current?.revert();
    tear.current = null;
    tl.current?.revert();
    el.style.transform = '';
    el.style.opacity = '';
    if (tearing || printing) {
      // no second tear: feed the new choice straight out
      if (m === mode) return print();
      el.style.height = '0px';
      return setMode(m);
    }
    setPrinting(true);
    tear.current = animate(el, {
      translateY: [0, 60],
      rotate: [0, 5],
      opacity: [1, 0],
      duration: 320,
      ease: 'inQuad',
      onComplete: () => {
        tear.current = null;
        el.style.transform = '';
        el.style.opacity = '';
        el.style.height = '0px';
        setMode(m);
      },
    });
  };

  const toggle = (id) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  /** Point at a certificate's stapled slip: bring it into view and give it a shake. */
  const showCert = (id) => {
    const slip = slips.current[id];
    if (!slip) return;
    const r = slip.getBoundingClientRect();
    if (r.top < 80 || r.bottom > innerHeight) slip.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
    setFlash(null);
    requestAnimationFrame(() => setFlash(id));
    slip.querySelector('.ex__act')?.focus({ preventScroll: true });
  };

  const show = (part) => mode === 'all' || mode === part;
  const total = (label, value) => (
    <p className="rc__ln rc__row">
      <span>{label}</span>
      <span>{value}</span>
    </p>
  );

  return (
    <section id="experience" aria-labelledby="experience-title" className="xs rc">
      <div className="xs__wrap">
        <ExpHead
          title="The receipt."
          lead="Everything I've done so far, itemised. Use the keys on the printer to print just one part, open a line for its details; the certificates are stapled alongside."
        />

        <div className="rc__room">
          <div className="rc__machine" data-tour="experience">
            <div className={`rc__printer${printing ? ' is-printing' : ''}`}>
              <div className="rc__panel">
                <span className="rc__led" aria-hidden="true" />
                <span className="rc__brand" aria-hidden="true">
                  Career printer
                </span>
                <button type="button" className="rc__print" onClick={print} disabled={printing} aria-label="Print the receipt again">
                  Print
                </button>
              </div>
              <div className="rc__keys" role="group" aria-label="What to print">
                {MODES.map((m) => (
                  <button key={m.id} type="button" className={`rc__key${mode === m.id ? ' is-on' : ''}`} onClick={() => choose(m.id)} aria-pressed={mode === m.id}>
                    {m.label}
                  </button>
                ))}
              </div>
              <span className="rc__slot" aria-hidden="true" />
            </div>

            <div className="rc__feed" ref={feed}>
              <div className="rc__paper">
                <header className="rc__head">
                  <p className="rc__ln rc__big">{profile.name.toUpperCase()}</p>
                  <p className="rc__ln">CAREER · RECEIPT{mode !== 'all' && ` · ${MODES.find((m) => m.id === mode).label.toUpperCase()} ONLY`}</p>
                  <p className="rc__ln">
                    {education.length} DEGREE · {workExperience.length} INTERNSHIPS · {CERTS.length} CERTS
                  </p>
                </header>

                {show('work') && (
                  <>
                    <p className="rc__ln rc__rule" aria-hidden="true" />
                    <p className="rc__ln rc__k">
                      Internships <span>tap a line</span>
                    </p>
                    <ol className="rc__items">
                      {workExperience.map((job) => (
                        <Item key={job.id} job={job} open={open.has(job.id)} onToggle={() => toggle(job.id)} onCert={showCert} />
                      ))}
                    </ol>
                  </>
                )}

                {show('certs') && (
                  <>
                    <p className="rc__ln rc__rule" aria-hidden="true" />
                    <p className="rc__ln rc__k">Certificates</p>
                    <ol className="rc__items rc__items--tight">
                      {CERTS.map((c) => (
                        <li key={c.id}>
                          <button type="button" className="rc__ln rc__row rc__certrow" onClick={() => showCert(c.id)}>
                            <span>{c.issuer}</span>
                            <span>{c.when ? yymm(c.when) : 'UNDATED'}</span>
                          </button>
                          <p className="rc__ln rc__sub">{c.title}</p>
                        </li>
                      ))}
                    </ol>
                  </>
                )}

                {show('edu') && (
                  <>
                    <p className="rc__ln rc__rule" aria-hidden="true" />
                    <p className="rc__ln rc__k">Education</p>
                    <p className="rc__ln rc__row">
                      <b>B.E. CSE</b>
                      <span>{degree.timeline.match(/\d{4}/)?.[0]}</span>
                    </p>
                    <p className="rc__ln rc__sub">{degree.specialization}</p>
                    <p className="rc__ln rc__sub">{degree.institution}</p>
                    <p className="rc__ln rc__sub">{degree.timeline}</p>
                    <p className="rc__ln rc__tags">{degree.focusAreas.map((s) => `#${s.replace(/\s+/g, '')}`).join(' ')}</p>
                  </>
                )}

                <p className="rc__ln rc__rule" aria-hidden="true" />
                {show('work') && total('INTERNSHIPS', workExperience.length)}
                {show('certs') && total('CERTIFICATES', CERTS.length)}
                {show('edu') && total('DEGREE', `${education.length} · IN PROGRESS`)}
                <p className="rc__ln rc__rule rc__rule--double" aria-hidden="true" />
                <a href="#projects" className="rc__ln rc__scan">
                  <span className="rc__barcode" aria-hidden="true" />
                  <span className="rc__laser" aria-hidden="true" />
                  <span className="rc__scan-k">Scan for what I built ↓</span>
                </a>
                <p className="rc__ln rc__thanks">THANK YOU · KEEP THIS RECEIPT</p>
              </div>
            </div>
          </div>

          <ul className="rc__certs" aria-label="Certificates">
            {CERTS.map((c, i) => (
              <SpotlightCard
                as="li"
                key={c.id}
                className={`rc__cert${flash === c.id ? ' is-flash' : ''}`}
                spotlightColor="rgb(247 213 95 / 0.55)"
                style={{ '--r': `${[2, -1.5, 1, -2][i % 4]}deg` }}
                onAnimationEnd={() => setFlash(null)}
              >
                <div className="rc__cert-in" ref={(el) => (slips.current[c.id] = el)}>
                  <span className="rc__staple" aria-hidden="true" />
                  {c.image && (
                    <span className="rc__thumb" aria-hidden="true">
                      <img src={c.image} alt="" loading="lazy" />
                    </span>
                  )}
                  <p className="rc__cert-k">{c.issuer}</p>
                  <h3 className="rc__cert-h">{c.title}</h3>
                  <p className="rc__cert-d">{c.when ?? 'Undated'}</p>
                  {c.award && <p className="rc__award">{c.award}</p>}
                  <p className="rc__cert-s">{c.summary}</p>
                  <CertificateActions cert={c} />
                </div>
              </SpotlightCard>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

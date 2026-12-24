import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { Download, Printer, X } from 'lucide-react';
import { profile } from '../../data/profile.js';
import { resume, SECURITY_CHIPS, SKILL_CHIPS } from '../../data/resume.js';
import { assembleEmail } from '../../lib/contactEmail.js';
import { createCrumple } from '../../lib/crumple.js';
import './ResumeViewer.css';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
const CREASES = 0.55; // how strongly the paper remembers being crumpled

const bare = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

/** A bullet's text with its `bold` phrase emphasised, as in the PDF. */
function withBold({ text, bold }) {
  if (!bold) return text;
  const [before, after] = text.split(bold);
  return (
    <>
      {before}
      <b>{bold}</b>
      {after}
    </>
  );
}

/** The visible part of the sheet, in viewport pixels: where the crumpled paper lands flat. */
function sheetRect(sheet, scroller) {
  const r = sheet.getBoundingClientRect();
  const top = Math.max(r.top, scroller.getBoundingClientRect().top);
  const bottom = Math.min(r.bottom, window.innerHeight);
  return { x: r.left, y: top, w: r.width, h: Math.max(80, bottom - top) };
}

/**
 * Résumé viewer. Opening: a crumpled ball of waste paper is tossed in, bounces, and uncrumples into the sheet
 * (lib/crumple.js; click or any key skips; reduced motion shows it at once). Closing crumples it back up and
 * tosses it away. In between, the résumé on paper, with a skill filter (lines that evidence the skill light
 * up, the rest fade) and a Full-stack / Security view that reorders what leads.
 */
export default function ResumeViewer({ onClose }) {
  const rootRef = useRef(null);
  const tlRef = useRef(null);
  const closing = useRef(false);
  const [skill, setSkill] = useState(null);
  const [view, setView] = useState('fs');
  const [ready, setReady] = useState(false);
  const email = useMemo(assembleEmail, []);

  const chips = view === 'sec' ? [...SECURITY_CHIPS, ...SKILL_CHIPS.filter((c) => !SECURITY_CHIPS.includes(c))] : SKILL_CHIPS;
  const lead = (list) => (view === 'sec' ? [...list.filter((x) => x.track === 'sec'), ...list.filter((x) => x.track !== 'sec')] : list);
  const mark = (tags) => (skill ? (tags?.includes(skill) ? 'is-hit' : 'is-dim') : '');
  const matches = useMemo(() => {
    if (!skill) return 0;
    const lines = [
      ...resume.experience.flatMap((e) => e.bullets),
      ...resume.projects.flatMap((p) => p.bullets),
      ...resume.certifications,
      ...resume.skills.flatMap((g) => g.items.map((i) => ({ tags: [i.tag] }))),
    ];
    return lines.filter((l) => l.tags?.includes(skill)).length;
  }, [skill]);

  // Opening sequence, scroll lock, focus.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const html = document.documentElement;
    const opener = document.activeElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
    html.classList.add('rs-open');
    const q = (s) => root.querySelector(s);
    const canvas = q('.rs__crumple');
    const sheet = q('.rs__sheet');
    const chips = q('.rs__chips');
    const bar = q('.rs__bar');
    const W = window.innerWidth;
    const H = window.innerHeight;
    const paper = createCrumple(canvas, sheetRect(sheet, q('.rs__scroll')));
    const pose = { x: W * 0.3, y: -H * 0.7, rot: -4 }; // ball starts off the top-right corner
    const st = { p: 0 };
    const finish = () => {
      gsap.set(canvas, { autoAlpha: 0 });
      gsap.set([sheet, chips, bar], { opacity: 1, y: 0 });
      setReady(true);
      q('.rs__close')?.focus({ preventScroll: true });
    };

    gsap.set([sheet, chips, bar], { opacity: 0 });
    const tl = gsap.timeline({ onUpdate: () => paper.render(st.p, pose, CREASES), onComplete: finish });
    tl.fromTo(q('.rs__backdrop'), { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power1.out' })
      // the toss: drops in, bounces, spins to rest
      .to(pose, { y: 0, duration: 0.8, ease: 'bounce.out' }, 0.1)
      .to(pose, { x: 0, duration: 0.8, ease: 'power1.out' }, 0.1)
      .to(pose, { rot: 0, duration: 1.6, ease: 'power2.out' }, 0.1)
      // uncrumple into the sheet, centre first
      .to(st, { p: 1, duration: 1.3, ease: 'power1.inOut' }, 0.9)
      // the real sheet sits under the flat paper; the paper fades and the ink comes through
      .set(sheet, { opacity: 1 }, 2.2)
      .to(canvas, { opacity: 0, duration: 0.9, ease: 'power1.inOut' }, 2.2)
      .fromTo(chips, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 2.2)
      .fromTo(bar, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }, 2.2);
    tlRef.current = tl;
    paper.render(0, pose, CREASES);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) tl.progress(1);

    return () => {
      tl.kill();
      html.style.overflow = prevOverflow;
      html.classList.remove('rs-open');
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, []);

  const skip = () => {
    const tl = tlRef.current;
    if (tl && tl.isActive()) tl.progress(1);
  };

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    const tl = tlRef.current;
    if (!tl || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return onClose();
    tl.progress(1).kill(); // closing mid-opening: settle first, then crumple
    const q = (s) => rootRef.current.querySelector(s);
    const canvas = q('.rs__crumple');
    const sheet = q('.rs__sheet');
    const paper = createCrumple(canvas, sheetRect(sheet, q('.rs__scroll')));
    const pose = { x: 0, y: 0, rot: 0 };
    const st = { p: 1 };
    paper.render(1, pose, CREASES);
    gsap
      .timeline({ onUpdate: () => paper.render(st.p, pose, CREASES), onComplete: onClose })
      .to([q('.rs__bar'), q('.rs__chips')], { opacity: 0, duration: 0.2 }, 0)
      .fromTo(canvas, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15 }, 0) // blank paper covers the text
      .set(sheet, { opacity: 0 }, 0.15)
      .to(st, { p: 0, duration: 0.6, ease: 'power2.in' }, 0.15)
      .to(pose, { rot: 3, duration: 1, ease: 'power1.in' }, 0.4)
      .to(pose, { x: window.innerWidth * 0.25, y: window.innerHeight * 0.8, duration: 0.45, ease: 'power2.in' }, 0.75)
      .to(q('.rs__backdrop'), { opacity: 0, duration: 0.3 }, 0.95);
  };

  // Keyboard: Esc closes, any key skips the opening, Tab stays inside.
  useEffect(() => {
    const onKey = (e) => {
      const root = rootRef.current;
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }
      if (tlRef.current?.isActive()) {
        e.preventDefault();
        skip();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...root.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const i = items.indexOf(document.activeElement);
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : i === items.length - 1 ? 0 : i + 1;
      e.preventDefault();
      items[next].focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pickSkill = (c) => setSkill((s) => (s === c ? null : c));

  return createPortal(
    <div ref={rootRef} className={`rs ${ready ? 'is-ready' : ''}`} role="dialog" aria-modal="true" aria-label="Résumé" onPointerDown={skip}>
      <div className="rs__backdrop" aria-hidden="true" />

      <header className="rs__bar">
        <span className="rs__title">
          RÉSUMÉ <b>· {resume.name}</b>
        </span>
        <div className="rs__view" role="group" aria-label="Résumé emphasis">
          {[
            ['fs', 'Full-stack'],
            ['sec', 'Security'],
          ].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="rs__acts">
          <a href={profile.resume} download={profile.resumeFileName} className="rs__act" title="Download PDF">
            <Download aria-hidden="true" /> <span>PDF</span>
          </a>
          <button type="button" className="rs__act" onClick={() => window.print()} title="Print">
            <Printer aria-hidden="true" /> <span>Print</span>
          </button>
          <button type="button" className="rs__act rs__close" onClick={close} aria-label="Close résumé">
            <X aria-hidden="true" /> <span>Close</span>
          </button>
        </div>
      </header>

      <div className="rs__scroll">
        <div className="rs__chips" role="group" aria-label="Highlight a skill">
          <span className="rs__chips-k">TRACE A SKILL</span>
          {chips.map((c) => (
            <button key={c} type="button" className="rs__chip" aria-pressed={skill === c} onClick={() => pickSkill(c)}>
              {c}
            </button>
          ))}
          <span className="rs__count" aria-live="polite">
            {skill ? (
              <>
                {matches} {matches === 1 ? 'MATCH' : 'MATCHES'} ·{' '}
                <button type="button" onClick={() => setSkill(null)}>
                  CLEAR
                </button>
              </>
            ) : (
              'TAP A SKILL TO SEE WHERE IT WAS USED'
            )}
          </span>
        </div>

        <article className={`rs__sheet ${skill ? 'is-tracing' : ''}`}>
          <i className="rs__tick rs__tick--tl" aria-hidden="true" />
          <i className="rs__tick rs__tick--br" aria-hidden="true" />
          <header className="rs__head">
            <h2>{resume.name}</h2>
            <p className="rs__contact">
              <span>
                Phone: <a href={`tel:${resume.phone.replace(/\s/g, '')}`}>{resume.phone}</a>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Email: <a href={`mailto:${email}`}>{email}</a>
              </span>
              <span aria-hidden="true">·</span>
              <span>{resume.location}</span>
            </p>
            <p className="rs__contact">
              {[resume.portfolio, profile.linkedin, profile.github].map((url) => (
                <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                  {bare(url)}
                </a>
              ))}
            </p>
          </header>

          <section className="rs__sec">
            <h3>
              <span>01</span> Professional Summary
            </h3>
            <p className="rs__summary">{resume.summary}</p>
          </section>

          <section className="rs__sec">
            <h3>
              <span>02</span> Skills
            </h3>
            <dl className="rs__skills">
              {lead(resume.skills).map((g) => (
                <div key={g.group}>
                  <dt>{g.group}</dt>
                  <dd>
                    {g.items.map((it) => (
                      <span key={it.label} className={`rs__skill ${it.tag ? mark([it.tag]) : skill ? 'is-dim' : ''}`}>
                        {it.label}
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rs__sec">
            <h3>
              <span>03</span> Professional Experience
            </h3>
            {lead(resume.experience).map((job) => (
              <div key={job.org} className="rs__entry">
                <div className="rs__entry-h">
                  <div>
                    <b>{job.org}</b>
                    <i>{job.role}</i>
                  </div>
                  <div className="rs__meta">
                    <span>{job.place}</span>
                    <span>{job.dates}</span>
                  </div>
                </div>
                <ul>
                  {job.bullets.map((b) => (
                    <li key={b.text} className={mark(b.tags)}>
                      {withBold(b)}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          <section className="rs__sec">
            <h3>
              <span>04</span> Projects
            </h3>
            {resume.projects.map((p) => (
              <div key={p.name} className="rs__entry">
                <div className="rs__entry-h">
                  <div>
                    <b>{p.name}</b>{' '}
                    {p.link && (
                      <a className="rs__link" href={p.link.href} target="_blank" rel="noopener noreferrer">
                        {p.link.label}
                      </a>
                    )}
                    <i>{p.stack}</i>
                  </div>
                  <div className="rs__meta">
                    <span>{p.dates}</span>
                  </div>
                </div>
                <ul>
                  {p.bullets.map((b) => (
                    <li key={b.text} className={mark(b.tags)}>
                      {withBold(b)}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          <section className="rs__sec">
            <h3>
              <span>05</span> Education
            </h3>
            <div className={`rs__entry ${skill ? 'is-dim' : ''}`}>
              <div className="rs__entry-h">
                <div>
                  <b>{resume.education.school}</b>
                  <i>{resume.education.degree}</i>
                </div>
                <div className="rs__meta">
                  <span>{resume.education.place}</span>
                  <span>{resume.education.dates}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="rs__sec">
            <h3>
              <span>06</span> Certifications
            </h3>
            <ul className="rs__plain">
              {resume.certifications.map((c) => (
                <li key={c.text} className={mark(c.tags)}>
                  {c.text}
                </li>
              ))}
            </ul>
          </section>

          <section className="rs__sec">
            <h3>
              <span>07</span> Languages
            </h3>
            <p className={`rs__summary ${skill ? 'is-dim' : ''}`}>{resume.languages}</p>
          </section>
        </article>
      </div>

      <canvas className="rs__crumple" aria-hidden="true" />
    </div>,
    document.body
  );
}

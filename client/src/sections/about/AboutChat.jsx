import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, PhoneOff, Send } from 'lucide-react';
import HoloID from '../../components/about/HoloID.jsx';
import { Link } from '../../lib/router.jsx';
import { APPROACH, CASE_STUDIES, EDU, EVIDENCE, EXTRA, PATH, PORTRAIT, certifications, internshipCertificates, prefersReducedMotion, profile, workExperience } from './aboutData.js';
import './AboutChat.css';

/*
 * About's easter egg (opened from the phone on the desk): a message thread with Aditya. Visitors tap a question; he "types" and answers from the
 * site's data (aboutData.js) with bubbles and small cards. Each question goes once; the last chip leads to Contact.
 */

const Face = ({ size = 40 }) => (
  <span className="ac__face" style={{ width: size, height: size }} aria-hidden="true">
    <img src={PORTRAIT.src} alt="" draggable="false" />
  </span>
);

const internships = PATH.slice(0, workExperience.length); // PATH: internships, then the degree

/** Each answer: what you ask, then his replies (text or a card) */
const QUESTIONS = [
  {
    id: 'built',
    ask: 'What have you built?',
    reply: [
      { text: EXTRA },
      {
        card: (
          <div className="ac__card">
            <ul className="ac__counts">
              {EVIDENCE.map((e) => (
                <li key={e.label}>
                  <b>{String(e.value).padStart(2, '0')}</b>
                  <span>{e.label}</span>
                </li>
              ))}
            </ul>
            <div className="ac__links">
              {CASE_STUDIES.map((c) => (
                <Link key={c.to} to={c.to} className="ac__link">
                  {c.label} <ArrowUpRight aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'worked',
    ask: 'Where have you worked?',
    reply: [
      { text: `${internships.length} internships so far:` },
      {
        card: (
          <div className="ac__card">
            <ol className="ac__steps">
              {internships.map((p) => (
                <li key={p.title}>
                  <span className="ac__k">{p.when}</span>
                  <b>{p.title}</b>
                  <span>{p.where}</span>
                </li>
              ))}
            </ol>
            <a href="#experience" className="ac__link">
              Full timeline <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        ),
      },
    ],
  },
  {
    id: 'study',
    ask: 'What are you studying?',
    reply: [
      {
        card: (
          <div className="ac__card">
            <span className="ac__k">{EDU.timeline}</span>
            <b className="ac__h">{EDU.degree}</b>
            <span>
              {EDU.specialization} · {EDU.institution}
            </span>
            <ul className="ac__tags" aria-label="Coursework focus">
              {EDU.focusAreas.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        ),
      },
    ],
  },
  {
    id: 'how',
    ask: 'How do you work?',
    reply: APPROACH.map(([t, d]) => ({ text: `${t}: ${d.charAt(0).toLowerCase()}${d.slice(1)}` })),
  },
  {
    id: 'certs',
    ask: 'Any certificates?',
    reply: [
      {
        card: (
          <div className="ac__card">
            <ul className="ac__certs">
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
            <a href="#experience" className="ac__link">
              View them <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        ),
      },
    ],
  },
  {
    id: 'id',
    ask: 'Show me your ID',
    reply: [
      { text: 'Here you go. Drag it, tilt it, or tap it to flip.' },
      {
        card: (
          <div className="ac__card ac__card--id">
            <HoloID reduced={prefersReducedMotion()} />
          </div>
        ),
      },
    ],
  },
];

const OPENING = [{ text: "Hi, I'm Aditya." }, { text: profile.bio }, { text: 'Ask me anything below.' }];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function AboutChat({ onClose }) {
  const root = useRef(null);
  const thread = useRef(null);
  const busy = useRef(false);
  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState(false);
  const [asked, setAsked] = useState([]);
  const [started, setStarted] = useState(false);
  const alive = useRef(true);

  // set on every mount: StrictMode mounts twice in dev, and a stale `false` would cut every reply off after the dots
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // he answers: a typing pause sized to the message, then the bubble
  const say = async (replies) => {
    busy.current = true;
    const fast = prefersReducedMotion();
    for (const r of replies) {
      if (!fast) {
        setTyping(true);
        await wait(r.text ? Math.min(1400, 450 + r.text.length * 9) : 700);
        if (!alive.current) return;
        setTyping(false);
      }
      setMessages((m) => [...m, { from: 'him', ...r }]);
      if (!fast) await wait(220);
    }
    busy.current = false;
  };

  // the conversation starts when the window scrolls into view
  useEffect(() => {
    const el = root.current;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setStarted(true);
        say(OPENING);
      },
      { threshold: 0.35 }
    );
    io.observe(el.querySelector('.ac__window'));
    return () => io.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- runs once

  // keep the newest message in view (inside the thread only, the page doesn't move)
  useEffect(() => {
    const t = thread.current;
    if (!t) return;
    // down to the newest messages, but never past the last question: a tall answer is read from its top
    const asked = t.querySelectorAll('.ac__msg--you');
    const q = asked[asked.length - 1];
    const start = q ? t.scrollTop + q.getBoundingClientRect().top - t.getBoundingClientRect().top - 12 : t.scrollHeight;
    t.scrollTo({ top: Math.min(start, t.scrollHeight), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [messages, typing]);

  const ask = (q) => {
    if (busy.current) return;
    setAsked((a) => [...a, q.id]);
    setMessages((m) => [...m, { from: 'you', text: q.ask }]);
    say(q.reply);
  };

  const left = QUESTIONS.filter((q) => !asked.includes(q.id));

  return (
    <section id="about" aria-labelledby="about-title" className="ac" ref={root}>
      <div className="ac__wrap">
        <header className="ac__head">
          <p className="ac__eyebrow">About</p>
          <h2 id="about-title" className="ac__title">
            Ask me
            <br />
            anything.
          </h2>
          <p className="ac__lead">This is an automated portfolio assistant, not a live chat. Pick a question and it answers from my work; for a real reply, use Contact.</p>
        </header>

        <div className="ac__window" data-tour="about">
          <div className="ac__top">
            <Face size={44} />
            <div>
              <b>{profile.name}</b>
              <span className="ac__status">
                <i aria-hidden="true" /> automated assistant · answers are pre-written
              </span>
            </div>
            {onClose && (
              <button type="button" className="ac__hangup" onClick={onClose} aria-label="Back to the desk" title="Back to the desk">
                <PhoneOff aria-hidden="true" />
                <span>Back to the desk</span>
              </button>
            )}
          </div>

          <div className="ac__thread" ref={thread} role="log" aria-live="polite" aria-label="Conversation with the portfolio assistant" data-lenis-prevent>
            {messages.map((m, i) => (
              <div key={i} className={`ac__msg ac__msg--${m.from}`}>
                {m.from === 'him' && (i === 0 || messages[i - 1].from !== 'him') ? <Face size={30} /> : <span className="ac__gap" aria-hidden="true" />}
                {m.card ?? <p className="ac__bubble">{m.text}</p>}
              </div>
            ))}
            {typing && (
              <div className="ac__msg ac__msg--him">
                <span className="ac__gap" aria-hidden="true" />
                <p className="ac__bubble ac__typing" aria-label="The assistant is preparing an answer">
                  <i />
                  <i />
                  <i />
                </p>
              </div>
            )}
          </div>

          <div className="ac__chips" aria-label="Questions you can ask">
            {started &&
              left.map((q) => (
                <button key={q.id} type="button" className="ac__chip" onClick={() => ask(q)} disabled={typing}>
                  {q.ask}
                </button>
              ))}
            {started && left.length < QUESTIONS.length && (
              <a href="#contact" className="ac__chip ac__chip--go">
                Say hello for real <Send aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

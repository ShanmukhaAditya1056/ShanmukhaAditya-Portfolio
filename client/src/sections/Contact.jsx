import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Download, FileText } from 'lucide-react';
import CopyButton from '../components/CopyButton.jsx';
import ContactForm from '../components/ContactForm.jsx';
import { profile } from '../data/profile.js';
import { onResumeLinkClick } from '../lib/resume.js';
import { useContactEmail } from '../lib/contactEmail.js';
import './About.css'; // shared blueprint sheet styles (panels, heading)
import './Contact.css';
import HalftoneFigure from '../components/HalftoneFigure.jsx';

gsap.registerPlugin(ScrollTrigger);

const stripProtocol = (url) => url.replace(/^https?:\/\/(www\.)?/, '');

/** My local time (IST) and whether it's a sensible hour to expect a reply. */
function useIstClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);
  const ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
  const h = ist.getHours();
  return { time: ist.toTimeString().slice(0, 5), awake: h >= 9 && h < 22 };
}

/** Routing slip: direct lines, résumé and my local time. */
function RoutingSlip() {
  // Assembled client-side after mount — the raw page source never contains the full address.
  const email = useContactEmail();
  const clock = useIstClock();
  const lines = [
    { k: 'EMAIL', value: email, href: email ? `mailto:${email}` : undefined, copy: email, label: 'Email' },
    { k: 'GITHUB', value: stripProtocol(profile.github), href: profile.github, copy: profile.github, label: 'GitHub', external: true },
    { k: 'LINKEDIN', value: stripProtocol(profile.linkedin), href: profile.linkedin, copy: profile.linkedin, label: 'LinkedIn', external: true },
    { k: 'LOCATION', value: profile.location, copy: profile.location, label: 'Location' },
  ].filter((c) => c.k === 'EMAIL' || c.value); // email renders (blank until mounted); others only when set
  return (
    <div className="ct__slip">
      <span className="ab__k">ROUTING SLIP · DIRECT LINES</span>
      <ul>
        {lines.map((c) => (
          <li key={c.k}>
            <span className="ct__slip-k">{c.k}</span>
            {c.href ? (
              <a href={c.href} {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="ct__slip-v">
                {c.value}
              </a>
            ) : (
              <span className="ct__slip-v">{c.value}</span>
            )}
            <CopyButton value={c.copy} label={c.label} className="ct__copy" />
          </li>
        ))}
      </ul>
      <div className="ct__cv">
        <span className="ct__slip-k">RÉSUMÉ</span>
        <div className="ct__cv-acts">
          <a href={profile.resume} className="ct__btn" onClick={onResumeLinkClick}>
            <FileText aria-hidden="true" /> View
            <span className="sr-only"> résumé</span>
          </a>
          <a href={profile.resume} download={profile.resumeFileName} className="ct__btn">
            <Download aria-hidden="true" /> Download
          </a>
        </div>
      </div>
      <p className="ct__clock">
        <span>
          MY TIME · <b>{clock.time}</b> IST
        </span>
        <span className={clock.awake ? 'is-on' : ''}>{clock.awake ? '● ONLINE HOURS' : '○ OFF HOURS · REPLY TOMORROW'}</span>
      </p>
      <p className="ab__k ct__turn">TURNAROUND · 1–2 WORKING DAYS</p>
    </div>
  );
}

export default function Contact() {
  const root = useRef(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const q = gsap.utils.selector(el);
    const setX = gsap.quickTo(el, '--mx', { duration: 0.5, ease: 'power3' });
    const setY = gsap.quickTo(el, '--my', { duration: 0.5, ease: 'power3' });
    const onPointer = (e) => {
      const r = el.getBoundingClientRect();
      setX(e.clientX - r.left);
      setY(e.clientY - r.top);
    };
    el.addEventListener('pointermove', onPointer);
    const ctx = gsap.context(() => {
      gsap
        .timeline({ scrollTrigger: { trigger: q('.ab__head')[0], start: 'top 80%', toggleActions: 'play none none none' } })
        .from(q('.ab__char'), { yPercent: 110, duration: 0.9, ease: 'expo.out', stagger: 0.05 })
        .fromTo(q('.ab__outline text'), { strokeDashoffset: 1000, fillOpacity: 0 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, 0.2)
        .to(q('.ab__outline text'), { fillOpacity: 0.12, duration: 0.5 }, 1.6)
        .from(q('.ab__meta > *, .ct__lead'), { autoAlpha: 0, x: -12, duration: 0.6, stagger: 0.08 }, 0.1)
        .from(q('.ab__rule'), { scaleX: 0, transformOrigin: '0 50%', duration: 1.2, ease: 'power3.inOut' }, 0.2);
      // the form sheet is drawn in, then its boxes stamp in one by one
      gsap
        .timeline({ scrollTrigger: { trigger: q('.ct__panel')[0], start: 'top 80%', toggleActions: 'play none none none' } })
        .fromTo(q('.ct__panel'), { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power3.inOut', clearProps: 'clipPath' })
        .from(q('.ct__box'), { autoAlpha: 0, y: 14, duration: 0.45, ease: 'power2.out', stagger: 0.09 }, 0.5)
        .from(q('.ct__checks li, .ct__slip li'), { autoAlpha: 0, x: 12, duration: 0.4, stagger: 0.05 }, 0.7);
    }, el);
    return () => {
      el.removeEventListener('pointermove', onPointer);
      ctx.revert();
    };
  }, []);

  return (
    <section id="contact" aria-labelledby="contact-title" className="ab ct" ref={root}>
      <HalftoneFigure kind="globe" />
      <div className="ab__wrap">
        <header className="ab__head">
          <div className="ab__meta">
            <span>// 06 — CONTACT</span>
            <span>SHEET 06 / 06</span>
            <span>REPLY WITHIN 1–2 WORKING DAYS</span>
          </div>
          <h2 id="contact-title" className="ab__title">
            <span className="ab__line" aria-hidden="true">
              {[...'CONTACT'].map((c, i) => (
                <span key={i} className="ab__char">
                  {c}
                </span>
              ))}
            </span>
            <svg className="ab__outline" viewBox="0 0 256 96" aria-hidden="true">
              <text x="3" y="84" textLength="246" lengthAdjust="spacingAndGlyphs">
                FORM
              </text>
            </svg>
            <span className="sr-only">Contact</span>
          </h2>
          <div className="ab__rule" aria-hidden="true" />
          <p className="ct__lead">
            Looking for an engineer who takes craft and security seriously? <b>Let&apos;s talk.</b>
          </p>
        </header>

        <section className="ab__panel ct__panel" aria-label="Request for contact form">
          <i className="ab__corner ab__corner--tl" aria-hidden="true" />
          <i className="ab__corner ab__corner--tr" aria-hidden="true" />
          <i className="ab__corner ab__corner--bl" aria-hidden="true" />
          <i className="ab__corner ab__corner--br" aria-hidden="true" />
          <header className="ab__bar">
            <span>REQUEST FOR CONTACT</span>
            <span className="ab__bar-meta">FILL · SIGN · FILE</span>
          </header>
          <ContactForm>
            <RoutingSlip />
          </ContactForm>
        </section>
      </div>
    </section>
  );
}

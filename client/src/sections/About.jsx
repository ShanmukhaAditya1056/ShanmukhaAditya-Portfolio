import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { animate as anime, stagger as aStagger } from 'animejs';
import { motion } from 'framer-motion';
import { ArrowUpRight, Award, Briefcase, FolderGit2, GraduationCap } from 'lucide-react';
import HoloID from '../components/about/HoloID.jsx';
import SpotlightCard from '../components/reactbits/SpotlightCard.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs.jsx';
import { profile } from '../data/profile.js';
import { certifications, education, workExperience } from '../data/experienceData.js';
import projects from '../../../shared/projects.json';
import { Link } from '../lib/router.jsx';
import './About.css';
import HalftoneFigure from '../components/HalftoneFigure.jsx';

gsap.registerPlugin(ScrollTrigger);


/** Every number below is counted from the repository's data files, not typed in. */
const EVIDENCE = [
  {
    Icon: Briefcase,
    value: workExperience.length,
    label: 'Internships',
    detail: workExperience.map((j) => `${j.role}, ${j.company}`).join(' · '),
    href: '#experience',
    cta: 'See the timeline',
  },
  {
    Icon: FolderGit2,
    value: projects.length,
    label: 'Documented projects',
    detail: 'Each with its architecture: system flow, security decisions and a production snippet.',
    href: '#projects',
    cta: 'Browse projects',
  },
  {
    Icon: Award,
    value: certifications.length,
    label: 'Certifications',
    detail: certifications.map((c) => c.title.replace(/ Professional Certificate$/, '')).join(' · '),
    href: '#experience',
    cta: 'View credentials',
  },
];

/** Principles, taken from the bio */
const APPROACH = [
  ['Clean APIs', 'Predictable REST contracts, validated payloads, clear errors.'],
  ['Usable interfaces', 'Fast, accessible components that explain themselves.'],
  ['Reliable deployments', 'Small releases that are easy to verify and roll back.'],
  ['Iterate on feedback', 'Ship a small step, measure, refine.'],
];

const [edu] = education;
// Oldest first: internships end-dated earlier come first, then the degree.
const PATH = [
  ...[...workExperience].reverse().map((j) => ({ when: `${j.start} — ${j.end}`, title: j.role, where: j.company, Icon: Briefcase })),
  { when: edu.timeline, title: edu.degree, where: edu.specialization, Icon: GraduationCap },
];

const EXTRA =
  'My strongest work sits where product engineering meets security: a fraud-investigation dashboard with immutable audit logging, and an SDLC platform whose traceability matrix links requirements to sprint tasks and QA test runs.';

/** A drawing frame: corner registration marks + a label bar. React Bits spotlight follows the cursor. */
function Panel({ code, title, meta, className = '', children }) {
  return (
    <SpotlightCard as="section" className={`ab__panel ${className}`} aria-label={title}>
      <i className="ab__corner ab__corner--tl" aria-hidden="true" />
      <i className="ab__corner ab__corner--tr" aria-hidden="true" />
      <i className="ab__corner ab__corner--bl" aria-hidden="true" />
      <i className="ab__corner ab__corner--br" aria-hidden="true" />
      <header className="ab__bar">
        <span>
          {code} — {title}
        </span>
        {meta && <span className="ab__bar-meta">{meta}</span>}
      </header>
      <div className="ab__panel-body">{children}</div>
    </SpotlightCard>
  );
}

/** Words for the scroll-reveal paragraph */
const Words = ({ text }) =>
  text.split(' ').map((w, i) => (
    <span key={i} className="ab__word">
      {w}{' '}
    </span>
  ));

export default function About() {
  const root = useRef(null);
  const [hover, setHover] = useState(null);
  const [reduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useLayoutEffect(() => {
    const el = root.current;
    const q = gsap.utils.selector(el);

    const counters = q('[data-count]');
    const showCounts = () => counters.forEach((c) => (c.textContent = String(c.dataset.count).padStart(2, '0')));
    if (reduced) {
      showCounts();
      return undefined;
    }
    window.addEventListener('beforeprint', showCounts); // printed before the table scrolled in: real numbers, not 00

    // Grid spotlight follows the cursor (CSS vars, set without re-rendering)
    const setX = gsap.quickTo(el, '--mx', { duration: 0.5, ease: 'power3' });
    const setY = gsap.quickTo(el, '--my', { duration: 0.5, ease: 'power3' });
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      setX(e.clientX - r.left);
      setY(e.clientY - r.top);
    };
    el.addEventListener('pointermove', onMove);

    const ctx = gsap.context(() => {
      // Heading: letters rise, outline word draws
      gsap
        .timeline({ scrollTrigger: { trigger: q('.ab__head')[0], start: 'top 80%', toggleActions: 'play none none none' } })
        .from(q('.ab__char'), { yPercent: 110, duration: 0.9, ease: 'expo.out', stagger: 0.05 })
        .fromTo(q('.ab__outline text'), { strokeDashoffset: 1000, fillOpacity: 0 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, 0.2)
        .to(q('.ab__outline text'), { fillOpacity: 0.12, duration: 0.5 }, 1.6)
        .from(q('.ab__meta > *'), { autoAlpha: 0, x: -12, duration: 0.6, stagger: 0.08 }, 0.1)
        .from(q('.ab__rule'), { scaleX: 0, transformOrigin: '0 50%', duration: 1.2, ease: 'power3.inOut' }, 0.2);

      // Panels: drawn in from the top as each enters, corners snap in
      q('.ab__panel').forEach((p) => {
        gsap
          .timeline({ scrollTrigger: { trigger: p, start: 'top 85%', toggleActions: 'play none none none' } })
          .fromTo(p, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power3.inOut', clearProps: 'clipPath' })
          .from(p.querySelectorAll('.ab__corner'), { scale: 2.4, autoAlpha: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.05 }, 0.5);
      });

      // React Bits "scroll reveal": bio words light up as you scroll through them
      // (only when the Profile tab is mounted; another tab may be open when this effect re-runs)
      const reveal = q('.ab__reveal')[0];
      if (reveal) {
        gsap.fromTo(
          q('.ab__word'),
          { opacity: 0.22 },
          { opacity: 1, ease: 'none', stagger: 0.05, scrollTrigger: { trigger: reveal, start: 'top 80%', end: 'bottom 45%', scrub: true } }
        );
      }

      // Evidence: Anime.js counters + staggered rows
      ScrollTrigger.create({
        trigger: q('.ab__table')[0],
        start: 'top 80%',
        onEnter: (st) => {
          if (st.vars.fired) return; // run once without `once`, which self-kills mid-refresh and crashes GSAP
          st.vars.fired = true;
          anime(q('.ab__row'), { opacity: [0, 1], translateX: [-16, 0], duration: 700, delay: aStagger(120), ease: 'outExpo' });
          counters.forEach((c) => {
            const n = { v: 0 };
            anime(n, { v: Number(c.dataset.count), duration: 1600, ease: 'outExpo', onUpdate: () => (c.textContent = String(Math.round(n.v)).padStart(2, '0')) });
          });
        },
      });

      // Aceternity-style tracing beam: the line fills with scroll and lights each node it passes
      const nodes = q('.ab__step');
      gsap.fromTo(
        q('.ab__beam-fill'),
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: q('.ab__path')[0],
            start: 'top 80%',
            end: 'bottom 80%',
            scrub: 0.6,
            onUpdate: (st) => nodes.forEach((n, i) => n.classList.toggle('is-lit', st.progress >= (i + 0.35) / nodes.length)),
          },
        }
      );
    }, el);

    return () => {
      el.removeEventListener('pointermove', onMove);
      window.removeEventListener('beforeprint', showCounts);
      ctx.revert();
    };
  }, [reduced]);

  return (
    <section id="about" aria-labelledby="about-title" className="ab" ref={root}>
      <HalftoneFigure kind="fingerprint" />
      <div className="ab__wrap">
        <header className="ab__head">
          <div className="ab__meta">
            <span>// 02 — ABOUT</span>
            <span>SHEET 02 / 06</span>
            <span>SCALE 1 : 1</span>
          </div>
          <h2 id="about-title" className="ab__title">
            <span className="ab__line" aria-hidden="true">
              {[...'ABOUT'].map((c, i) => (
                <span key={i} className="ab__char">
                  {c}
                </span>
              ))}
            </span>
            <svg className="ab__outline" viewBox="0 0 640 96" aria-hidden="true">
              <text x="3" y="84" textLength="630" lengthAdjust="spacingAndGlyphs">
                THE ENGINEER
              </text>
            </svg>
            <span className="sr-only">About me</span>
          </h2>
          <div className="ab__rule" aria-hidden="true" />
        </header>

        <div className="ab__grid">
          {/* A — profile (shadcn/ui tabs) */}
          <Panel code="DETAIL A" title="Profile" meta="REV 2026" className="ab__panel--profile">
            <Tabs defaultValue="profile">
              <TabsList className="ab__tabs" aria-label="About me">
                <TabsTrigger value="profile" className="ab__tab">
                  Profile
                </TabsTrigger>
                <TabsTrigger value="education" className="ab__tab">
                  Education
                </TabsTrigger>
                <TabsTrigger value="approach" className="ab__tab">
                  Approach
                </TabsTrigger>
              </TabsList>

              <TabsContent value="profile" forceMount className="ab__tabpanel data-[state=inactive]:hidden">
                <p className="ab__reveal ab__lead">
                  <Words text={profile.bio} />
                </p>
                <p className="ab__body">{EXTRA}</p>
                <div className="ab__links">
                  <Link to="/projects/mulegraph-ai" className="ab__btn ab__btn--solid">
                    MuleGraph AI case study <ArrowUpRight aria-hidden="true" />
                  </Link>
                  <Link to="/projects/devtrack" className="ab__btn">
                    DevTrack case study <ArrowUpRight aria-hidden="true" />
                  </Link>
                </div>
              </TabsContent>

              <TabsContent value="education" className="ab__tabpanel">
                <p className="ab__k">{edu.timeline}</p>
                <h3 className="ab__h3">{edu.degree}</h3>
                <p className="ab__body">
                  {edu.specialization} · {edu.institution}
                </p>
                <ul className="ab__tags" aria-label="Coursework focus">
                  {edu.focusAreas.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </TabsContent>

              <TabsContent value="approach" className="ab__tabpanel">
                <ol className="ab__approach">
                  {APPROACH.map(([t, d], i) => (
                    <li key={t}>
                      <span className="ab__k">{String(i + 1).padStart(2, '0')}</span>
                      <b>{t}</b>
                      <span>{d}</span>
                    </li>
                  ))}
                </ol>
              </TabsContent>
            </Tabs>

            <ul className="ab__tags ab__tags--focus" aria-label="Focus areas">
              {profile.focusAreas.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </Panel>

          {/* B — holographic security ID (Motion springs + GSAP scan) */}
          <Panel code="FIG B" title="Clearance" meta="TILT · DRAG · FLIP · SCAN" className="ab__panel--id">
            <HoloID reduced={reduced} />
          </Panel>

          {/* C — evidence (Anime.js counters, Motion shared-layout hover) */}
          <Panel code="TABLE C" title="Evidence" meta="FROM REPO DATA" className="ab__panel--table">
            <ul className="ab__table" aria-label="Evidence from my work" onPointerLeave={() => setHover(null)}>
              {EVIDENCE.map(({ Icon, value, label, detail, href, cta }, i) => (
                <li key={label} className="ab__row" onPointerEnter={() => setHover(i)}>
                  {hover === i && <motion.span layoutId="ab-hover" className="ab__row-hl" transition={{ type: 'spring', stiffness: 420, damping: 34 }} aria-hidden="true" />}
                  <span className="ab__idx">C.{i + 1}</span>
                  <span className="ab__num" data-count={value} aria-hidden="true">
                    00
                  </span>
                  <span className="sr-only">{value}</span>
                  <span className="ab__row-main">
                    <b>
                      <Icon aria-hidden="true" /> {label}
                    </b>
                    <span>{detail}</span>
                  </span>
                  <a href={href} className="ab__row-link">
                    {cta} <ArrowUpRight aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </Panel>

          {/* D — path (tracing beam) */}
          <Panel code="SECTION D" title="Path" meta="CHRONOLOGICAL" className="ab__panel--path">
            <div className="ab__path">
              <span className="ab__beam" aria-hidden="true">
                <span className="ab__beam-fill" />
              </span>
              <ol className="ab__steps">
              {PATH.map(({ when, title, where, Icon }) => (
                <li key={title} className="ab__step">
                  <span className="ab__node" aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="ab__k">{when}</span>
                  <b>{title}</b>
                  <span>{where}</span>
                </li>
              ))}
              </ol>
            </div>
          </Panel>
        </div>
      </div>
    </section>
  );
}

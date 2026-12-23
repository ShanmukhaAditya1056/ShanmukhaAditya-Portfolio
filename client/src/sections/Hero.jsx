import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowRight, Send, FileText } from 'lucide-react';
import { INTRO_DONE_EVENT } from '../components/IntroLoader.jsx';
import { profile } from '../data/profile.js';
import { candidate } from '../data/brief.js';
import { onResumeLinkClick } from '../lib/resume.js';
import { HERO_CUT, HERO_GAZE, HERO_HELLO, HERO_IRISES, HERO_LANDED_EVENT, HERO_REST, HERO_VIEW, HERO_WHITES } from '../lib/heroFigure.js';
import './Hero.css';

/** Stack stickers around the hero card (desktop); a wrapped row under it on phones. */
const STICKERS = [
  { k: 'Frontend', v: 'React · Tailwind · JS' },
  { k: 'Backend', v: 'Node · Express · REST' },
  { k: 'Security', v: 'JWT · RBAC · Wireshark' },
  { k: 'Data', v: 'MongoDB · SQL' },
];

/** A box (video px) inside the card, which shows the video's region HERO_VIEW. */
const place = (b) => ({
  left: `${((b.x - HERO_VIEW.x) / HERO_VIEW.w) * 100}%`,
  top: `${((b.y - HERO_VIEW.y) / HERO_VIEW.h) * 100}%`,
  width: `${(b.w / HERO_VIEW.w) * 100}%`,
  height: `${(b.h / HERO_VIEW.h) * 100}%`,
});
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Hero: Aditya, waist-up, in a tilted sticker card (from his Intro video, lib/heroFigure.js). He says hi with a
 * namaskara and a speech bubble; then his eyes follow the cursor, or your finger on touch screens. The stack as
 * stickers.
 * Entrance waits for the intro. When the intro's hero is on his way (IntroLoader → intro/actor.js), the card
 * waits empty (.is-empty) until he lands in it (HERO_LANDED_EVENT); then he says hi. A click says hi again.
 * prefers-reduced-motion: everything is shown in its final state.
 */
export default function Hero() {
  const root = useRef(null);
  const card = useRef(null);
  const video = useRef(null);
  const whites = useRef(null);
  const irises = useRef([]);
  const greeted = useRef(false);
  const [greeting, setGreeting] = useState(0); // bumps on every hi, replaying the bubble's pop
  const [reduced] = useState(reducedMotion);

  // hi: the bubble pops and he does a namaskara (the clip covers the rest still and ends on its first frame)
  const hi = () => {
    setGreeting((n) => n + 1);
    const c = card.current;
    const v = video.current;
    if (!c || !v || reducedMotion()) return;
    v.currentTime = greeted.current ? HERO_HELLO.replayFrom : 0;
    greeted.current = true;
    c.classList.add('is-hello');
    v.play().catch(() => c.classList.remove('is-hello'));
  };
  const helloDone = () => card.current?.classList.remove('is-hello');
  useEffect(() => {
    window.addEventListener(HERO_LANDED_EVENT, hi);
    return () => window.removeEventListener(HERO_LANDED_EVENT, hi);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- hi only touches refs and a state setter

  // his eyes follow the cursor; on touch screens they follow your finger (taps, drags and scrolls), drift back to
  // you when you let go, and glance around now and then while nothing is touched
  useEffect(() => {
    const eyes = whites.current;
    if (!eyes || reduced) return undefined;
    const irisEls = [...irises.current]; // React empties the refs before cleanup runs
    const moves = irisEls.map((el) => ({
      x: gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' }),
      y: gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' }),
    }));
    // ux, uy: direction and strength, each -1 … 1
    const touchy = window.matchMedia('(hover: none)').matches;
    const reach = touchy ? 1.4 : 1; // a bigger look on touch screens, where the card is small
    const look = (ux, uy) => {
      const px = (eyes.offsetWidth / HERO_WHITES.w) * reach; // screen px per video px
      moves.forEach((m) => (m.x(ux * HERO_GAZE.x * px), m.y(uy * HERO_GAZE.y * px)));
    };
    const lookAt = (x, y) => {
      const r = eyes.getBoundingClientRect();
      const dx = x - (r.left + r.width / 2);
      const dy = y - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 260) / d; // full gaze from 260px away
      look(dx * k, dy * k);
    };

    // touch screens: idle glances, and back to you after a touch
    const GLANCES = [
      [0, 0],
      [-1, 0],
      [1, 0],
      [-0.7, -0.7],
      [0.7, -0.7],
      [0, 1],
      [0, 0],
    ];
    let idle = 0;
    const glance = () => {
      if (!document.hidden) look(...GLANCES[Math.floor(Math.random() * GLANCES.length)]);
      idle = setTimeout(glance, 1400 + Math.random() * 1600);
    };
    const rest = (delay) => {
      clearTimeout(idle);
      idle = setTimeout(() => {
        look(0, 0);
        idle = setTimeout(glance, 2200);
      }, delay);
    };
    if (touchy) rest(2500);

    const onPointer = (e) => e.pointerType !== 'touch' && lookAt(e.clientX, e.clientY);
    const onTouch = (e) => {
      const t = e.touches[0];
      if (!t) return;
      lookAt(t.clientX, t.clientY);
      rest(1200);
    };
    const onLeave = () => look(0, 0);
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('touchstart', onTouch);
      window.removeEventListener('touchmove', onTouch);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      clearTimeout(idle);
      gsap.killTweensOf(irisEls);
    };
  }, [reduced]);

  useLayoutEffect(() => {
    const el = root.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const q = gsap.utils.selector(el);

    let started = false;
    let landing = false; // the intro's hero jumps in and says hi himself
    let empty = 0;
    const ctx = gsap.context(() => {
      // hidden until the entrance plays (set before first paint by useLayoutEffect)
      gsap.set(q('.hr__line > span'), { yPercent: 110 });
      gsap.set(q('.hr__squiggle path'), { strokeDashoffset: 1 });
      gsap.set(q('.hr__open, .hr__tagline, .hr__intro, .hr__ctas'), { autoAlpha: 0, y: 16 });
      gsap.set(q('.hr__card'), { autoAlpha: 0, scale: 0.86, rotation: -6 }); // on top of the CSS tilt (rotate)
      gsap.set(q('.hr__sticker, .hr__hint'), { autoAlpha: 0, scale: 0.6 });
    }, el);

    const play = () => {
      if (started) return;
      started = true;
      ctx.add(() => {
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .to(q('.hr__line > span'), { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0.1)
          .to(q('.hr__squiggle path'), { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut' }, 0.6)
          .to(q('.hr__open, .hr__tagline, .hr__intro, .hr__ctas'), { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.1 }, 0.5)
          .to(q('.hr__card'), { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.8, ease: 'back.out(1.6)' }, landing ? 0.2 : 0.7)
          .call(() => landing || hi(), null, 0.85)
          .to(q('.hr__sticker'), { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(2.2)', stagger: 0.12 }, 1.6)
          .to(q('.hr__hint'), { autoAlpha: 1, scale: 1, duration: 0.4 }, 2.4)
          .set(q('.hr__sticker, .hr__hint, .hr__card'), { clearProps: 'transform,opacity,visibility' }, 2.9);
      });
    };

    // The intro dispatches its event from inside its own GSAP context; start on the next frame so these tweens
    // aren't recorded into (and reverted with) the intro's context when it unmounts.
    let frame = 0;
    const onDone = (e) => {
      landing = !!e.detail?.heroLanding;
      if (landing) empty = setTimeout(() => card.current?.classList.remove('is-empty'), 6000); // never leave the box empty
      frame = requestAnimationFrame(play);
    };
    if (document.querySelector('.intro')) window.addEventListener(INTRO_DONE_EVENT, onDone, { once: true });
    else play();
    const fallback = setTimeout(play, 9000); // never leave the hero hidden if the event is missed

    return () => {
      window.removeEventListener(INTRO_DONE_EVENT, onDone);
      cancelAnimationFrame(frame);
      clearTimeout(fallback);
      clearTimeout(empty);
      ctx.revert();
    };
  }, []);

  return (
    <section id="home" aria-label="Home" className="hr" ref={root}>
      <div className="hr__inner">
        <div className="hr__copy">
          {candidate.availability.open && (
            <p className="hr__open">
              <span className="hr__open-dot" aria-hidden="true" />
              <b>Open to work</b>
              <span className="hr__open-sep">·</span>
              <span className="hr__open-what">
                {candidate.seeking} · <span className="hr__open-nb">Graduating {candidate.availability.graduating}</span>
              </span>
            </p>
          )}
          <h1 tabIndex={-1} className="hr__name">
            <span className="hr__line">
              <span>Shanmukha</span>
            </span>{' '}
            <span className="hr__line">
              <span className="hr__last">
                Aditya
                <svg className="hr__squiggle" viewBox="0 0 200 16" preserveAspectRatio="none" aria-hidden="true">
                  <path pathLength="1" d="M3 10 Q 20 2 37 10 T 71 10 T 105 10 T 139 10 T 173 10 T 197 8" />
                </svg>
              </span>
            </span>
          </h1>
          <p className="hr__tagline">Full-stack developer who likes things fast, secure and good-looking.</p>
          <p className="hr__intro">{profile.intro}</p>
          <div className="hr__ctas">
            <a href="#projects" className="hr__btn hr__btn--red">
              View projects <ArrowRight aria-hidden="true" />
            </a>
            <a href="#contact" className="hr__btn">
              Say hello <Send aria-hidden="true" />
            </a>
            <a href={profile.resume} className="hr__link" onClick={onResumeLinkClick}>
              <FileText aria-hidden="true" /> Résumé
            </a>
          </div>
        </div>

        <div className="hr__stage">
          <button ref={card} type="button" className={`hr__card${reduced ? '' : ' is-hello'}`} onClick={hi} aria-label="Say hi to Aditya">
            <span className="hr__media">
              <img ref={whites} className="hr__eye" src={HERO_WHITES.src} alt="" style={place(HERO_WHITES)} draggable="false" />
              {HERO_IRISES.map((iris, i) => (
                <img
                  key={iris.src}
                  ref={(el) => {
                    irises.current[i] = el;
                  }}
                  className="hr__eye"
                  src={iris.src}
                  alt=""
                  style={place(iris)}
                  draggable="false"
                />
              ))}
              <img className="hr__rest" src={HERO_REST} alt="" fetchpriority="high" draggable="false" />
              <video
                ref={video}
                className="hr__hello"
                src={HERO_HELLO.src}
                poster={HERO_HELLO.poster}
                muted
                playsInline
                preload="auto"
                disablePictureInPicture
                tabIndex={-1}
                onEnded={helloDone}
              />
            </span>
            {/* where the intro's hero lands (intro/actor.js measures it): his whole cut-out, legs below the card */}
            <span className="hr__figure" style={place(HERO_CUT)} />
          </button>
          <p key={greeting} className={`hr__bubble${greeting ? ' is-on' : ''}`} aria-hidden="true">
            Hi, I'm Aditya!
            <span>welcome to my portfolio</span>
          </p>
          <ul className="hr__stickers" aria-label="Focus areas">
            {STICKERS.map((s) => (
              <li key={s.k} className="hr__sticker">
                <b>{s.k}</b> {s.v}
              </li>
            ))}
          </ul>
          <p className="hr__hint" aria-hidden="true">
            <svg viewBox="0 0 26 20">
              <path d="M24 17 C 14 17 6 12 4 3 M4 3 L1 9 M4 3 L9 7" />
            </svg>
            <span className="hr__hint-fine">click me to say hi</span>
            <span className="hr__hint-touch">tap me to say hi</span>
          </p>
        </div>
      </div>
    </section>
  );
}

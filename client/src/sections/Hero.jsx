import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowRight, Send, FileText } from 'lucide-react';
import { INTRO_DONE_EVENT } from '../components/IntroLoader.jsx';
import { profile, skillGroups } from '../data/profile.js';
import { onResumeLinkClick } from '../lib/resume.js';
import './Hero.css';

gsap.registerPlugin(ScrollTrigger);

const FIRST = 'SHANMUKHA';
const ROLES = profile.roles;
const TICKER = skillGroups.flatMap((g) => g.skills);

/** Spec callouts around the portrait. `at` = anchor in the figure's 100×124 drawing space, `chip` = label box in % of the figure. */
const CALLOUTS = [
  { k: 'FRONTEND', v: 'React · Tailwind · JS', path: 'M55 8 L66 4 H76', chip: { left: '76%', top: '1%' } },
  { k: 'SECURITY', v: 'JWT · RBAC · Wireshark', path: 'M61 45 L71 30 H79', chip: { left: '79%', top: '21%' } },
  { k: 'BACKEND', v: 'Node · Express · REST', path: 'M68 62 L73 57 H79', chip: { left: '79%', top: '43%' } },
  { k: 'DATA', v: 'MongoDB · SQL', path: 'M33 92 L24 70 H18', chip: { right: '82%', top: '53%' } },
];

const TERMINAL = [
  '$ whoami',
  `> ${profile.name.toLowerCase().replace(' ', '-')} · full-stack developer`,
  '$ ls ./stack',
  '> react  node  express  mongodb  tailwind  linux',
  '$ sudo nmap -sV portfolio.local',
  '> 443/tcp  open  https  (secure · fast · accessible)',
  '$ cat mission.txt',
  '> fast, secure, beautiful web experiences.',
];

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>#$%&*+=';

/** Decode effect (Magic UI "hyper text" style): random glyphs settle into `text` left to right. */
function decode(el, text, duration = 0.7) {
  const o = { p: 0 };
  return gsap.to(o, {
    p: 1,
    duration,
    ease: 'none',
    onUpdate: () => {
      const n = Math.floor(o.p * text.length);
      el.textContent = [...text].map((ch, i) => (i < n || ch === ' ' ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
    },
    onComplete: () => {
      el.textContent = text;
    },
  });
}

/** Types the terminal script line by line, keeps the last 5 lines, then loops. Returns a cancel function. */
function runTerminal(el) {
  let timer;
  let lines = [];
  let li = 0;
  let ci = 0;
  const render = (partial) => {
    const all = [...lines, partial].filter((l) => l != null).slice(-5);
    el.replaceChildren(
      ...all.map((l) => {
        const row = document.createElement('div');
        row.className = l.startsWith('$') ? 'bp__cmd' : 'bp__out';
        row.textContent = l;
        return row;
      })
    );
  };
  const tick = () => {
    if (li >= TERMINAL.length) {
      timer = setTimeout(() => {
        lines = [];
        li = 0;
        tick();
      }, 3200);
      return;
    }
    const line = TERMINAL[li];
    if (line.startsWith('>')) {
      lines.push(line); // output appears at once
      render(null);
      li++;
      timer = setTimeout(tick, 650);
      return;
    }
    ci++;
    render(line.slice(0, ci));
    if (ci >= line.length) {
      lines.push(line);
      li++;
      ci = 0;
      timer = setTimeout(tick, 320);
    } else timer = setTimeout(tick, 45 + Math.random() * 50);
  };
  tick();
  return () => clearTimeout(timer);
}

/** Magnetic wrapper (Motion springs): the button leans toward a mouse cursor. */
function Magnetic({ children }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const spring = { stiffness: 260, damping: 18, mass: 0.4 };
  const sx = useSpring(x, spring);
  const sy = useSpring(y, spring);
  return (
    <motion.span
      className="bp__mag"
      style={{ x: sx, y: sy }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.3);
        y.set((e.clientY - r.top - r.height / 2) * 0.4);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}

/**
 * Blueprint hero. Layers: OGL grid (z0) → portrait figure with drafting overlay (z1) → copy (z2) → crosshair (z3).
 * Entrance (GSAP timeline and counters) waits for the intro curtain to roll away.
 * prefers-reduced-motion: everything is shown in its final state, nothing loops.
 */
export default function Hero() {
  const root = useRef(null);

  useLayoutEffect(() => {
    const el = root.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const q = gsap.utils.selector(el);
    const cleanups = [];

    // The WebGL grid (and its OGL library) loads in its own chunk so it never delays first paint; the CSS grid
    // shows until it's ready. If the entrance already played, it draws itself in on arrival.
    let grid = null;
    let gone = false;
    let revealOnLoad = false;
    import('../lib/blueprintGrid.js').then(({ createBlueprintGrid }) => {
      if (gone) return;
      grid = createBlueprintGrid(el, { reducedMotion: reduced });
      if (!grid) return;
      el.classList.add('has-gl');
      if (revealOnLoad) gsap.to(grid.uniforms.uReveal, { value: 1, duration: 1.8, ease: 'power2.out' });
    });

    // Live local time in the title block
    const clock = q('[data-clock]')[0];
    const setTime = () => {
      if (clock) clock.textContent = new Date().toLocaleTimeString('en-GB');
    };
    setTime();
    const clockId = setInterval(setTime, 1000);
    cleanups.push(() => clearInterval(clockId));

    // Real figure size → dimension labels
    const fig = q('.bp__figure')[0];
    const dims = () => ({ w: Math.round(fig.offsetWidth), h: Math.round(fig.offsetHeight) });
    const pad = (n) => String(n).padStart(4, '0');

    if (reduced) {
      const { w, h } = dims();
      q('[data-dim="w"]')[0].textContent = `W ${pad(w)} PX`;
      q('[data-dim="h"]')[0].textContent = `H ${pad(h)} PX`;
      q('.bp__term-body')[0].replaceChildren(
        ...TERMINAL.slice(-4).map((l) => Object.assign(document.createElement('div'), { className: l.startsWith('$') ? 'bp__cmd' : 'bp__out', textContent: l }))
      );
      return () => {
        gone = true;
        cleanups.forEach((f) => f());
        grid?.destroy();
      };
    }

    let started = false;
    const ctx = gsap.context(() => {
      // Hidden until the entrance plays (set before first paint by useLayoutEffect)
      gsap.set(q('.bp__char'), { yPercent: 110 });
      gsap.set(q('.bp__outline text'), { strokeDashoffset: 1000, fillOpacity: 0 });
      gsap.set(q('.bp__tag, .bp__roles, .bp__term, .bp__ctas, .bp__chips-m, .bp__titleblock, .bp__scroll, .bp__ticker, .bp__status, .bp__dim-label'), { autoAlpha: 0 });
      gsap.set(q('.bp__scan'), { clipPath: 'inset(0% 0% 100% 0%)' });
      gsap.set(q('.bp__ln'), { strokeDashoffset: 1 });
      gsap.set(q('.bp__chip'), { autoAlpha: 0, scale: 0.85, transformOrigin: '0% 50%' });
      gsap.set(q('.bp__reticle'), { autoAlpha: 0, scale: 1.6, transformOrigin: '50% 50%' });
    }, el);

    const play = () => {
      if (started) return;
      started = true;
      ctx.add(() => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        if (grid) tl.to(grid.uniforms.uReveal, { value: 1, duration: 1.8, ease: 'power2.out' }, 0);
        else revealOnLoad = true;
        tl.set(q('.bp__tag'), { autoAlpha: 1 }, 0.1)
          .add(decode(q('.bp__tag')[0], q('.bp__tag')[0].dataset.text, 0.9), 0.1)
          .to(q('.bp__char'), { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.045 }, 0.2)
          .to(q('.bp__outline text'), { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' }, 0.45)
          .to(q('.bp__outline text'), { fillOpacity: 0.12, duration: 0.6 }, 1.9)
          // security scan reveals the portrait, the laser rides the edge
          .to(q('.bp__scan'), { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'power2.inOut' }, 0.5)
          .fromTo(q('.bp__laser'), { top: '0%', autoAlpha: 1 }, { top: '100%', duration: 1.5, ease: 'power2.inOut' }, 0.5)
          .to(q('.bp__laser'), { autoAlpha: 0, duration: 0.3 }, 2)
          .to(q('.bp__ln'), { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', stagger: 0.08 }, 0.9)
          .to(q('.bp__reticle'), { autoAlpha: 1, scale: 1, duration: 0.9, ease: 'back.out(1.6)' }, 1.3)
          .set(q('.bp__dim-label'), { autoAlpha: 1 }, 1.3)
          .call(() => {
            const { w, h } = dims();
            const n = { w: 0, h: 0 };
            // counters for the dimension labels
            gsap.to(n, {
              w,
              h,
              duration: 1.4,
              ease: 'expo.out',
              onUpdate: () => {
                q('[data-dim="w"]')[0].textContent = `W ${pad(Math.round(n.w))} PX`;
                q('[data-dim="h"]')[0].textContent = `H ${pad(Math.round(n.h))} PX`;
              },
            });
          }, null, 1.3)
          .to(q('.bp__chip'), { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'back.out(2)', stagger: 0.16 }, 1.7)
          .to(q('.bp__roles, .bp__term'), { autoAlpha: 1, duration: 0.7, stagger: 0.12 }, 1.0)
          .fromTo(q('.bp__ctas, .bp__chips-m'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.1 }, 1.25)
          .to(q('.bp__titleblock, .bp__scroll, .bp__ticker'), { autoAlpha: 1, duration: 0.8, stagger: 0.1 }, 1.6)
          .set(q('.bp__status'), { autoAlpha: 1 }, 2)
          .add(decode(q('.bp__status-v')[0], 'IDENTITY VERIFIED', 0.8), 2)
          .call(() => cleanups.push(runTerminal(q('.bp__term-body')[0])), null, 1.2);

        // Pulsing anchor pins
        gsap.fromTo(
          q('.bp__pin-ring'),
          { scale: 1, opacity: 0.9 },
          { scale: 2.6, opacity: 0, duration: 1.8, ease: 'power1.out', transformOrigin: '50% 50%', stagger: { each: 0.26, repeat: -1 } }
        );

        // Roles: decode to the next one every few seconds
        const roleEl = q('.bp__role')[0];
        let ri = 0;
        const roleId = setInterval(() => {
          ri = (ri + 1) % ROLES.length;
          decode(roleEl, ROLES[ri], 0.6);
        }, 2800);
        cleanups.push(() => clearInterval(roleId));

        // Periodic re-scan of the portrait
        gsap.timeline({ repeat: -1, repeatDelay: 6, delay: 5 })
          .fromTo(q('.bp__laser'), { top: '0%', autoAlpha: 0 }, { top: '100%', autoAlpha: 1, duration: 1.6, ease: 'sine.inOut' })
          .to(q('.bp__laser'), { autoAlpha: 0, duration: 0.3 });

        // Scroll: layers drift apart as the hero leaves
        gsap.to(q('.bp__figure'), { yPercent: 12, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to(q('.bp__copy'), { yPercent: -10, autoAlpha: 0.15, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } });
      });
    };

    // The intro dispatches its event from inside its own GSAP context; start on the next frame so the
    // hero's tweens are not recorded into (and reverted with) the intro's context when it unmounts.
    let frame = 0;
    const onDone = () => (frame = requestAnimationFrame(play));
    if (document.querySelector('.intro')) window.addEventListener(INTRO_DONE_EVENT, onDone, { once: true });
    else play();
    // Safety net: never leave the hero hidden if the event is missed
    const fallback = setTimeout(play, 9000);

    // Mouse parallax + crosshair (fine pointers only)
    if (finePointer) {
      const fx = gsap.quickTo(q('.bp__figure-in'), 'x', { duration: 0.8, ease: 'power3' });
      const fy = gsap.quickTo(q('.bp__figure-in'), 'y', { duration: 0.8, ease: 'power3' });
      const cx = gsap.quickTo(q('.bp__copy-in'), 'x', { duration: 1, ease: 'power3' });
      const xh = gsap.quickSetter(q('.bp__xh'), 'y', 'px');
      const yh = gsap.quickSetter(q('.bp__yh'), 'x', 'px');
      const cxs = gsap.quickSetter(q('.bp__coord'), 'x', 'px');
      const cys = gsap.quickSetter(q('.bp__coord'), 'y', 'px');
      const coord = q('.bp__coord')[0];
      const onMove = (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        const nx = x / r.width - 0.5;
        const ny = y / r.height - 0.5;
        fx(nx * -18);
        fy(ny * -10);
        cx(nx * 8);
        xh(y);
        yh(x);
        cxs(x + 14);
        cys(y + 14);
        coord.textContent = `X ${pad(Math.round(x))}  Y ${pad(Math.round(y))}`;
        el.classList.add('is-pointing');
      };
      const onLeave = () => el.classList.remove('is-pointing');
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onLeave);
      cleanups.push(() => {
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onLeave);
      });
    }

    return () => {
      window.removeEventListener(INTRO_DONE_EVENT, onDone);
      cancelAnimationFrame(frame);
      clearTimeout(fallback);
      gone = true;
      cleanups.forEach((f) => f());
      ctx.revert();
      grid?.destroy();
    };
  }, []);

  const tag = '// PORTFOLIO — v2026 · DRAWING NO. SA-01';

  return (
    <section id="home" aria-label="Home" className="bp" ref={root}>
      <div className="bp__inner">
        <div className="bp__copy">
          <div className="bp__copy-in">
            <p className="bp__tag" data-text={tag}>
              {tag}
            </p>
            <h1 tabIndex={-1} className="bp__name">
              <span className="bp__line" aria-hidden="true">
                {[...FIRST].map((ch, i) => (
                  <span key={i} className="bp__char">
                    {ch}
                  </span>
                ))}
              </span>
              <svg className="bp__outline" viewBox="0 0 476 96" aria-hidden="true">
                <text x="3" y="84" textLength="468" lengthAdjust="spacingAndGlyphs">
                  ADITYA
                </text>
              </svg>
              <span className="sr-only">{profile.name}</span>
            </h1>
            <p className="bp__roles">
              <span className="bp__roles-k">ROLE //</span> <span className="bp__role">{ROLES[0]}</span>
            </p>
            <p className="sr-only">{profile.intro}</p>

            <div className="bp__term" aria-label="Terminal">
              <div className="bp__term-bar" aria-hidden="true">
                <i />
                <i />
                <i />
                <span>zsh — aditya@portfolio</span>
              </div>
              <div className="bp__term-body" aria-live="off" />
              <span className="bp__cur" aria-hidden="true" />
            </div>

            <div className="bp__ctas">
              <Magnetic>
                <a href="#projects" className="bp__btn bp__btn--solid">
                  View projects <ArrowRight aria-hidden="true" />
                </a>
              </Magnetic>
              <Magnetic>
                <a href="#contact" className="bp__btn bp__btn--ghost">
                  Contact <Send aria-hidden="true" />
                </a>
              </Magnetic>
              <a href={profile.resume} className="bp__link" onClick={onResumeLinkClick}>
                <FileText aria-hidden="true" /> View résumé
              </a>
            </div>
          </div>
        </div>

        <figure className="bp__figure">
          <div className="bp__figure-in">
            <div className="bp__scan">
              <img
                src={profile.portrait}
                srcSet="/portrait-640.webp 640w, /portrait.webp 1127w"
                sizes="(max-width: 899px) min(74vw, 340px), min(68vh, 727px)"
                alt={`Portrait of ${profile.name}`}
                width="1127"
                height="1396"
                fetchpriority="high"
              />
            </div>
            <div className="bp__laser" aria-hidden="true" />

            <svg className="bp__draft" viewBox="0 0 100 124" aria-hidden="true">
              {/* dimension lines */}
              <path className="bp__ln" pathLength="1" d="M0 -5 H100 M0 -7.5 V-2.5 M100 -7.5 V-2.5" />
              <path className="bp__ln" pathLength="1" d="M105 4 V124 M102.5 4 H107.5" />
              {/* reticle on the face */}
              <g className="bp__reticle">
                <circle className="bp__ret-ring" cx="40" cy="40" r="15" />
                <circle className="bp__ret-ticks" cx="40" cy="40" r="18.5" />
                <path className="bp__ret-cross" d="M40 20 V30 M40 50 V60 M20 40 H30 M50 40 H60" />
              </g>
              {/* callout leaders */}
              {CALLOUTS.map((c) => (
                <path key={c.k} className="bp__ln bp__leader" pathLength="1" d={c.path} />
              ))}
              {CALLOUTS.map((c) => {
                const [, x, y] = c.path.match(/^M([\d.]+) ([\d.]+)/);
                return (
                  <g key={c.k} className="bp__pin">
                    <circle className="bp__pin-ring" cx={x} cy={y} r="1.4" />
                    <circle className="bp__pin-dot" cx={x} cy={y} r="0.9" />
                  </g>
                );
              })}
            </svg>

            <span className="bp__dim-label bp__dim-label--w" data-dim="w">
              W 0000 PX
            </span>
            <span className="bp__dim-label bp__dim-label--h" data-dim="h">
              H 0000 PX
            </span>

            {CALLOUTS.map((c) => (
              <span key={c.k} className={`bp__chip ${c.chip.right ? 'bp__chip--l' : ''}`} style={c.chip}>
                <b>{c.k}</b>
                {c.v}
              </span>
            ))}
          </div>
          <figcaption className="bp__status">
            SCAN // <span className="bp__status-v">IDENTITY VERIFIED</span>
          </figcaption>
        </figure>

        <ul className="bp__chips-m" aria-label="Focus areas">
          {CALLOUTS.map((c) => (
            <li key={c.k}>
              <b>{c.k}</b> {c.v}
            </li>
          ))}
        </ul>
      </div>

      <dl className="bp__titleblock" aria-hidden="true">
        <div>
          <dt>Project</dt>
          <dd>Portfolio</dd>
        </div>
        <div>
          <dt>Drawn by</dt>
          <dd>S. Aditya</dd>
        </div>
        <div>
          <dt>Sheet</dt>
          <dd>01 / 06</dd>
        </div>
        <div>
          <dt>Local time</dt>
          <dd data-clock>--:--:--</dd>
        </div>
      </dl>

      <a href="#about" className="bp__scroll">
        <span>Scroll</span>
        <i aria-hidden="true" />
      </a>

      <div className="bp__ticker" aria-hidden="true">
        {[0, 1].map((n) => (
          <div key={n} className="bp__ticker-track">
            {TICKER.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        ))}
      </div>

      <div className="bp__xh" aria-hidden="true" />
      <div className="bp__yh" aria-hidden="true" />
      <div className="bp__coord" aria-hidden="true" />
    </section>
  );
}

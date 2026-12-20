import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { gsap } from 'gsap';
import { ArrowRight, Briefcase, ClipboardList, Eye } from 'lucide-react';
import Figure from './Figure.jsx';
import { ASK, dayPart } from './lines.js';
import './AskStage.css';

const ICONS = { recruiter: Briefcase, hr: ClipboardList, visitor: Eye };
const BIG = 240; // drawing width on the stage (phones: AskStage.css scales it down)
const HELLO_S = 3.6; // how long the hello stays up before Compass heads to its corner

/** Big type, one word at a time (the entrance staggers the .ask__w spans). */
const Words = ({ text }) =>
  text.split(' ').map((w, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="ask__w">{w}</span>
    </Fragment>
  ));

/**
 * "Who's viewing?" on a full screen: Compass steps up big in the middle and asks. A pick gets a big hello on
 * the same stage; then (or straight away for a skip) Compass shrinks back into its corner, where the small
 * Compass takes over. `home()` returns the small Compass's drawing to fly to; `onDone(id)` gets 'recruiter',
 * 'hr', 'visitor' or null for a skip.
 */
export default function AskStage({ home, onDone }) {
  const rootRef = useRef(null);
  const petRef = useRef(null);
  const eyesRef = useRef(null);
  const leaving = useRef(false);
  const entrance = useRef(null);
  const flying = useRef(false);
  const hold = useRef(null);
  const flights = useRef([]); // exit timelines, so none fires onDone after the stage is gone
  const helloFor = useRef(null); // the pick being greeted; any click or key moves on
  const petBefore = useRef(null); // where Compass stood before the stage closed up around the hello
  const [picked, setPicked] = useState(null);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Entrance; the page underneath doesn't scroll while the stage is up.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const html = document.documentElement;
    html.classList.add('is-asking'); // a class, not style.overflow, so it can't trade values with other locks
    root.focus({ preventScroll: true }); // the dialog, not a sheet, so none looks picked already
    const ctx = gsap.context(() => {
      const wave = () => petRef.current?.classList.add('is-wave');
      if (reduced) return wave();
      entrance.current = gsap
        .timeline()
        .from('.ask__bg', { opacity: 0, duration: 0.45, ease: 'power1.out' })
        .from('.ask__pet', { y: 90, scale: 0.35, opacity: 0, duration: 0.75, ease: 'back.out(1.7)' }, 0.15)
        .call(wave)
        .from('.ask__k', { opacity: 0, y: 10, duration: 0.3 }, 0.5)
        .from('.ask__w', { opacity: 0, y: 28, duration: 0.5, stagger: 0.07, ease: 'power3.out' }, 0.55)
        .from('.ask__sub', { opacity: 0, duration: 0.4 }, '-=0.2')
        .from('.ask__opt', { opacity: 0, y: 40, duration: 0.55, stagger: 0.1, ease: 'power3.out' }, '-=0.25')
        .from('.ask__skip', { opacity: 0, duration: 0.3 });
    }, root);
    return () => {
      ctx.revert();
      hold.current?.kill();
      flights.current.forEach((t) => t.kill());
      html.classList.remove('is-asking');
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Back to the corner: everything fades, Compass shrinks onto its spot.
  const flyHome = (id) => {
    if (flying.current) return;
    flying.current = true;
    hold.current?.kill();
    const done = () => onDone(id);
    if (reduced) return done();
    entrance.current?.progress(1); // skipped mid-entrance: land everything first
    const q = gsap.utils.selector(rootRef.current);
    const tl = gsap.timeline({ onComplete: done });
    flights.current.push(tl);
    tl.to(q('.ask__copy, .ask__opts, .ask__skip, .ask__hello'), { opacity: 0, y: -14, duration: 0.3, ease: 'power1.in' });
    const to = home()?.getBoundingClientRect();
    const from = petRef.current.querySelector('svg').getBoundingClientRect();
    if (to?.width) {
      tl.to(
        petRef.current,
        {
          x: `+=${to.left + to.width / 2 - (from.left + from.width / 2)}`,
          y: `+=${to.top + to.height / 2 - (from.top + from.height / 2)}`,
          scale: to.width / from.width,
          duration: 0.75,
          ease: 'power3.inOut',
        },
        '-=0.1'
      );
    }
    tl.to(q('.ask__bg'), { opacity: 0, duration: 0.5, ease: 'power1.in' }, '<0.25');
  };

  // A pick: the picked sheet stays a beat while the rest fades, then the hello. A skip: straight home.
  const finish = (id) => {
    if (leaving.current) return;
    leaving.current = true;
    if (!id) return flyHome(null);
    const greet = () => {
      petBefore.current = petRef.current.getBoundingClientRect();
      helloFor.current = id;
      setPicked(id);
    };
    if (reduced) return greet();
    entrance.current?.progress(1); // answered mid-entrance: land everything first
    const root = rootRef.current;
    const q = gsap.utils.selector(root);
    const card = root.querySelector(`[data-id="${id}"]`);
    card.classList.add('is-picked');
    const out = gsap.timeline({ onComplete: greet });
    flights.current.push(out);
    out
      .to(q('.ask__opt:not(.is-picked)'), { opacity: 0, y: 14, duration: 0.25 })
      .to(card, { scale: 1.03, duration: 0.18, yoyo: true, repeat: 1 })
      .to(q('.ask__copy, .ask__opts, .ask__skip'), { opacity: 0, y: -14, duration: 0.3, ease: 'power1.in' });
  };

  // The hello: Compass hops and waves, the words come in like the question did, then it heads home.
  useLayoutEffect(() => {
    if (!picked) return;
    const root = rootRef.current;
    root.focus({ preventScroll: true }); // the sheets are hidden now
    hold.current = gsap.delayedCall(HELLO_S, () => flyHome(picked));
    if (reduced) return;
    const pet = petRef.current;
    pet.classList.remove('is-wave');
    void pet.offsetWidth; // restart the wave
    pet.classList.add('is-wave');
    const now = pet.getBoundingClientRect();
    const q = gsap.utils.selector(root.querySelector('.ask__hello'));
    const tl = gsap
      .timeline()
      .from(pet, { x: petBefore.current.left - now.left, y: petBefore.current.top - now.top, duration: 0.45, ease: 'power3.inOut' })
      .to(pet, { y: -22, duration: 0.22, ease: 'power2.out', yoyo: true, repeat: 1 })
      .from(q('.ask__k'), { opacity: 0, y: 10, duration: 0.3 }, 0.3)
      .from(q('.ask__w'), { opacity: 0, y: 28, duration: 0.5, stagger: 0.08, ease: 'power3.out' }, 0.35)
      .from(q('.ask__sub'), { opacity: 0, y: 10, duration: 0.4 }, '-=0.15');
    return () => tl.kill();
  }, [picked]); // eslint-disable-line react-hooks/exhaustive-deps

  // Esc skips; Tab stays inside.
  useEffect(() => {
    const onKey = (e) => {
      if (helloFor.current) {
        e.preventDefault();
        flyHome(helloFor.current);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        finish(null);
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...rootRef.current.querySelectorAll('button')];
      const i = items.indexOf(document.activeElement);
      e.preventDefault();
      items[e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i + 1) % items.length].focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The eyes follow the pointer, or the option that has keyboard focus.
  const look = (x, y) => {
    const eyes = eyesRef.current;
    if (!eyes || flying.current) return;
    const r = eyes.getBoundingClientRect();
    const vx = x - (r.left + r.width / 2);
    const vy = y - (r.top + r.height / 2);
    const d = Math.hypot(vx, vy) || 1;
    const m = Math.min(1, d / 200) * 3;
    eyes.style.transform = `translate(${(vx / d) * m}px, ${(vy / d) * m}px)`;
  };
  const lookAt = (e) => {
    const r = e.target.closest('.ask__opt')?.getBoundingClientRect();
    if (r) look(r.left + r.width / 2, r.top + r.height / 2);
  };

  return createPortal(
    <div ref={rootRef} className={`ask${picked ? ' is-hello' : ''}`} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="ask-title" aria-describedby="ask-sub" onPointerMove={(e) => look(e.clientX, e.clientY)} onFocus={lookAt} onClick={(e) => helloFor.current && !e.target.closest('button') && flyHome(helloFor.current)}>
      <div className="ask__bg" aria-hidden="true" />
      <div className="ask__inner">
        <div ref={petRef} className="ask__pet">
          <Figure eyesRef={eyesRef} width={BIG} height={Math.round((BIG * 146) / 168)} />
        </div>
        <div className="ask__copy">
          <p className="ask__k">{ASK.title}</p>
          <h2 id="ask-title" className="ask__q">
            <Words text={ASK.question} />
          </h2>
          <p id="ask-sub" className="ask__sub">
            {ASK.sub}
          </p>
        </div>
        <div className="ask__hello" role="status">
          {picked && (
            <>
              <p className="ask__k">
                {dayPart(new Date().getHours())} · {ASK.hello.opening[picked]}
              </p>
              <p className="ask__q">
                <Words text={ASK.hello.title} />
              </p>
              <p className="ask__sub">{ASK.hello.sub}</p>
            </>
          )}
        </div>
        <ul className="ask__opts">
          {ASK.options.map(([id, label, desc], i) => {
            const Icon = ICONS[id];
            return (
              <li key={id}>
                <button type="button" className="ask__opt" data-id={id} onClick={() => finish(id)}>
                  <span className="ask__opt-top" aria-hidden="true">
                    <Icon />
                    <span>Sheet 0{i + 1}</span>
                  </span>
                  <b>{label}</b>
                  <span className="ask__desc">{desc}</span>
                  <ArrowRight className="ask__go" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" className="ask__skip" onClick={() => finish(null)}>
          {ASK.skip} <kbd>Esc</kbd>
        </button>
      </div>
    </div>,
    document.body
  );
}

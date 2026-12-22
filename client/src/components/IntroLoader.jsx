import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { createActor, emptyBox, land } from './intro/actor.js';
import spotlight from './intro/spotlight.js';
import './IntroLoader.css';

/** Fired on window as the page is revealed (hero entrance waits for it). `detail.heroLanding`: the hero is on his way into the card. */
export const INTRO_DONE_EVENT = 'portfolio:intro-done';

const MAX_WAIT = 2.5; // never wait longer than this for fonts and the hero image (s)
const FAILSAFE_MS = 10_000;

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Intro, played once per session (lib/intro.js) and again from "Replay intro". A spotlight searches a dark stage while fonts
 * and the hero image load (intro/spotlight.js), finds him and opens up to reveal the page; the hero then jumps
 * into the empty hero card, sinks in to the waist (intro/actor.js) and says hi (sections/Hero.jsx).
 * Click, Enter, Space or Esc skips it: the page shows straight away with him already in the card.
 * `force` (replay) scrolls to the top first. Reduced motion: a plain fade, no hero flight.
 */
export default function IntroLoader({ force = false }) {
  const [visible, setVisible] = useState(true);
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    if (!visible) return undefined;
    const root = rootRef.current;
    const stage = root.querySelector('.intro__stage');
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    const page = [document.getElementById('main'), document.querySelector('.site-chrome'), document.querySelector('footer')].filter(Boolean);
    const reduced = reducedMotion();
    let state = 'loading'; // → 'leaving'
    let cancelled = false;
    let actor = null;
    let show = null;

    html.style.overflow = 'hidden';
    if (force) window.scrollTo({ top: 0, behavior: 'instant' });

    const reveal = (heroLanding) => {
      gsap.set(page, { opacity: 1 });
      html.style.overflow = prevOverflow;
      if (heroLanding) emptyBox(); // in case the hero section mounted after the intro started
      window.dispatchEvent(new CustomEvent(INTRO_DONE_EVENT, { detail: { heroLanding } }));
    };
    const finish = () => !cancelled && setVisible(false);

    const ctx = gsap.context((self) => {
      gsap.set(page, { opacity: 0 });
      if (!reduced) {
        emptyBox();
        actor = createActor(root); // on the intro layer, not in the stage: each intro writes its stage's HTML
        show = spotlight({ root, stage, actor });
      }
      const entered = show ? show.enter().then() : Promise.resolve();
      const assets = Promise.race([Promise.all([document.fonts?.ready, actor?.ready()]), new Promise((r) => setTimeout(r, MAX_WAIT * 1000))]);

      self.add('leave', (skip) => {
        if (state !== 'loading' || cancelled) return;
        state = 'leaving';
        if (reduced || skip || !show) {
          show?.stop();
          actor?.remove();
          reveal(false);
          document.querySelector('#home .hr__card')?.classList.remove('is-empty');
          gsap.to(root, { opacity: 0, duration: 0.3, ease: 'none', onComplete: finish });
          return;
        }
        root.classList.add('is-leaving');
        show
          .leave(() => reveal(true))
          .then(() => {
            if (cancelled) return;
            gsap.set(root, { visibility: 'hidden' }); // gone from view; stays mounted until he lands (others wait on .intro)
            return self.land();
          });
      });
      self.add('land', () => land(actor, show.landing).then(finish));

      Promise.all([entered, assets]).then(() => self.leave(false));
    }, root);

    // never leave a visitor behind the overlay, whatever happens inside the animation
    const failsafe = setTimeout(() => {
      reveal(false);
      document.querySelector('#home .hr__card')?.classList.remove('is-empty');
      finish();
    }, FAILSAFE_MS);

    const skip = () => ctx.leave(true);
    const onKey = (e) => {
      if (e.code === 'Space' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        skip();
      }
    };
    window.addEventListener('keydown', onKey);
    root.addEventListener('click', skip);

    return () => {
      cancelled = true;
      clearTimeout(failsafe);
      window.removeEventListener('keydown', onKey);
      root.removeEventListener('click', skip);
      show?.stop();
      actor?.remove();
      ctx.revert();
      // revert() restores the page's opacity from GSAP's cache; when the "hide" and "reveal" sets land in
      // one tick Firefox replays them in the wrong order and leaves the whole page invisible
      for (const el of page) el.style.opacity = '';
      html.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, force]);

  if (!visible) return null;

  return (
    <div ref={rootRef} className="intro intro--spotlight" aria-label="Loading Shanmukha Aditya's portfolio" role="dialog" aria-modal="true">
      <div className="intro__stage" />
      {reducedMotion() && (
        <p className="intro__still" aria-hidden="true">
          Shanmukha Aditya<span>portfolio</span>
        </p>
      )}
      <button type="button" className="intro__skip">
        Skip intro <kbd>Enter</kbd>
      </button>
    </div>
  );
}

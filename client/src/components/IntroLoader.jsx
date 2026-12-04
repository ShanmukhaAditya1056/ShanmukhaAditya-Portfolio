import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import './IntroLoader.css';

/** Timings in seconds. Colours are the Hermes tokens from index.css. */
export const INTRO_TIMING = {
  mark: 0.8, // SA monogram strokes draw
  sign: 2.1, // signature is signed left to right
  count: 2.6, // progress arc runs to 99 %; the last 1 % waits for fonts + images
  maxWait: 4, // never wait longer than this for assets
  hold: 0.35, // pause once loaded
  lift: 0.45, // signature + monogram lift away (CSS fallback)
  roll: 1.5, // the curtain winds up onto its roll, bottom to top
  reducedFade: 0.3, // prefers-reduced-motion: plain fade
};
/** The short intro (links straight to the recruiter / HR summaries): the same sequence, about half as long. */
export const INTRO_TIMING_SHORT = { ...INTRO_TIMING, mark: 0.45, sign: 1, count: 1.2, maxWait: 2.5, hold: 0.15, lift: 0.35, roll: 1 };

/** Fired on window as the page is revealed (hero entrance waits for it). */
export const INTRO_DONE_EVENT = 'portfolio:intro-done';

const loadImage = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = img.onerror = resolve;
    img.src = src;
  });
// The hero portrait picks its own size from srcset, so wait on that element rather than fetching a copy.
const imgLoaded = (img) =>
  !img || img.complete
    ? Promise.resolve()
    : new Promise((resolve) => ['load', 'error'].forEach((t) => img.addEventListener(t, resolve, { once: true })));
const assetsReady = (maxWait) =>
  Promise.race([
    Promise.all([document.fonts?.ready, loadImage('/signature.png'), imgLoaded(document.querySelector('.bp__scan img'))]),
    new Promise((r) => setTimeout(r, maxWait * 1000)),
  ]);

/**
 * Intro, played on every page load (and again from "Replay intro").
 * The SA monogram draws itself, the signature is signed across the blue curtain while the logo's arc
 * fills as the progress bar. Then the pull cord is tugged (or the visitor pulls it) and the curtain
 * rolls up like a blind, bottom to top, onto a roll that climbs the screen and reveals the page.
 * Click, Enter, Space or Esc skips it; dragging the cord's tassel down opens it too. With reduced motion everything is shown still and fades out.
 * `force` (replay) scrolls to the top first; `short` plays it about twice as fast; `onComplete` fires as the page is revealed.
 */
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function IntroLoader({ onComplete, force = false, short = false }) {
  const [visible, setVisible] = useState(true);
  const rootRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useLayoutEffect(() => {
    if (!visible) return undefined;
    const root = rootRef.current;
    const q = (s) => root.querySelector(s);
    const stage = q('.intro__stage');
    const sign = q('.intro__sign');
    const nib = q('.intro__nib');
    const arc = q('.intro__arc-fill');
    const meter = q('.intro__meter');
    const curtain = q('.intro__curtain');
    const fabric = q('.intro__fabric');
    const roll = q('.intro__roll');
    const rail = q('.intro__rail');
    const cordCanvas = q('.intro__cord');
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    const main = document.getElementById('main');
    const page = [main, document.querySelector('.site-chrome'), document.querySelector('footer')].filter(Boolean);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const T = short ? INTRO_TIMING_SHORT : INTRO_TIMING;
    let exiting = false;
    let done = false;
    let cancelled = false;
    let tick = null; // per-frame uniform sync, removed on cleanup
    let cord = null; // pull cord (Verlet rope on a 2D canvas)
    let pulledByUser = false;
    let rollTop = Infinity; // top edge of the rising roll, the cord's floor
    let ink = null; // wet-ink shader (OGL); until it is ready (or if WebGL fails) the CSS mask signs

    html.style.overflow = 'hidden';
    if (force) window.scrollTo({ top: 0, behavior: 'instant' });

    const finish = () => {
      done = true;
      html.style.overflow = prevOverflow;
      html.style.overflowAnchor = '';
      setVisible(false);
    };

    const ctx = gsap.context((self) => {
      gsap.set(page, { opacity: 0 });
      const counter = { v: 0 };
      const render = () => {
        gsap.set(arc, { strokeDashoffset: 1 - counter.v / 100 });
        meter.setAttribute('aria-valuenow', String(Math.round(counter.v)));
      };

      // fx drives both renderers: progress 0 → 1 signs, → 1.2 lets the ink dry; sheen sweeps; dissolve exits.
      const fx = { progress: 0, sheen: -0.5, dissolve: 0 };
      const draw = () => {
        const w = sign.offsetWidth;
        const p = 1 - Math.min(1, fx.progress); // CSS mask: 1 hidden, 0 signed; soft edge at x = M·(1.25 − 1.5p)
        let x = Math.min(w, Math.max(0, w * (1.25 - 1.5 * p)));
        if (ink) {
          Object.assign(ink.uniforms.uProgress, { value: fx.progress });
          ink.uniforms.uSheen.value = fx.sheen;
          ink.uniforms.uDissolve.value = fx.dissolve;
          x = ink.front() * w;
        } else {
          const pos = `${(p * 100).toFixed(2)}% 0`;
          sign.style.maskPosition = sign.style.webkitMaskPosition = pos;
        }
        const y = sign.offsetHeight * (0.52 + Math.sin(Math.min(1, fx.progress) * Math.PI * 14) * 0.14);
        gsap.set(nib, { x, y });
      };
      if (!reduced) {
        const narrow = () => root.clientWidth < 700;
        import('../lib/cordRope.js')
          .then(({ createCord }) => {
            if (cancelled || done) return;
            cord = createCord(cordCanvas, {
              anchor: () => ({ x: root.clientWidth * (narrow() ? 0.86 : 0.82), y: rail.offsetHeight + gsap.getProperty(rail, 'y') }),
              length: () => Math.min(root.clientHeight * 0.34, 300),
              floor: () => rollTop,
              onPull: () => {
                pulledByUser = true;
                self.exit();
              },
            });
          })
          .catch(() => {});
        import('../lib/inkSignature.js')
          .then((m) => m.createInkSignature(sign))
          .then((c) => {
            if (!c) return;
            if (cancelled || done) return c.destroy();
            ink = c;
            sign.classList.add('has-ink');
            tick = draw;
            gsap.ticker.add(tick); // keeps uniforms in step even between tweens
          })
          .catch(() => {});
      }

      if (reduced) {
        sign.style.maskImage = sign.style.webkitMaskImage = 'none';
        gsap.set(nib, { opacity: 0 });
        counter.v = 100;
        render();
      } else {
        render();
        draw();
        gsap
          .timeline({ id: 'intro' })
          .fromTo('.intro__stroke', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: T.mark, ease: 'power2.inOut', stagger: 0.12 }, 0)
          .from('.intro__mark', { scale: 0.9, duration: T.mark + 0.3, ease: 'power3.out' }, 0)
          .to(nib, { opacity: 1, duration: 0.2 }, 0.45)
          .to(fx, { progress: 1, duration: T.sign, ease: 'power2.inOut', onUpdate: draw }, 0.5)
          .to(nib, { opacity: 0, scale: 0.4, duration: 0.3 }, 0.5 + T.sign - 0.2)
          .to(fx, { progress: 1.25, duration: 0.7, ease: 'power1.out' }, 0.5 + T.sign)
          .to(fx, { sheen: 1.4, duration: 1.1, ease: 'power2.inOut' }, 0.5 + T.sign + 0.1);
      }

      self.add('exit', () => {
        if (exiting || cancelled) return;
        exiting = true;
        gsap.getById('intro')?.kill();
        gsap.killTweensOf(counter);
        counter.v = 100;
        render();
        if (reduced) {
          (onCompleteRef.current?.(), window.dispatchEvent(new Event(INTRO_DONE_EVENT)));
          gsap.set(page, { opacity: 1 });
          gsap.to(root, { opacity: 0, duration: T.reducedFade, ease: 'none', onComplete: finish });
          return;
        }
        // The page scales 0.98 → 1 underneath; stop scroll anchoring from reading that as movement.
        html.style.overflowAnchor = 'none';
        sign.style.maskImage = sign.style.webkitMaskImage = 'none';
        const tl = gsap.timeline({ onComplete: finish });
        if (!pulledByUser) tl.add(() => cord?.tug(), 0.1);
        if (ink) {
          // the ink breaks up and drifts upward, then the rest of the stage follows
          fx.progress = Math.max(fx.progress, 1.25);
          tl.to(fx, { dissolve: 1, duration: 0.85, ease: 'power2.in' })
            .to(['.intro__mark', meter], { y: -16, opacity: 0, duration: 0.45, ease: 'power2.in' }, 0)
            .set(stage, { opacity: 0 });
        } else {
          tl.to(stage, { y: -28, opacity: 0, duration: T.lift, ease: 'power2.in' }).to(meter, { opacity: 0, duration: 0.25 }, 0);
        }
        // Roll-up, transforms only (compositor): the frame slides up while the fabric inside slides
        // down by the same amount, so the cloth stays still and its bottom edge rises; the roll rides
        // that edge and thickens as it winds.
        const wind = { r: 0 };
        const applyRoll = () => {
          const H = root.clientHeight;
          const lift = H * Math.min(1.1, wind.r);
          const h = 36 + 28 * Math.min(1, wind.r);
          gsap.set(curtain, { y: -lift });
          gsap.set(fabric, { y: lift });
          gsap.set(roll, { y: H - lift - h / 2, scaleY: h / 36, opacity: 1 });
          rollTop = H - lift - h / 2;
        };
        tl.add(() => (onCompleteRef.current?.(), window.dispatchEvent(new Event(INTRO_DONE_EVENT))))
          .set(page, { opacity: 1 })
          .to(wind, { r: 1.12, duration: T.roll, ease: 'power3.inOut', onStart: applyRoll, onUpdate: applyRoll })
          .to([rail, cordCanvas], { y: -40, opacity: 0, duration: 0.4, ease: 'power2.in' }, `>-0.35`);
      });

      const counted = reduced ? Promise.resolve() : gsap.to(counter, { v: 99, duration: T.count, ease: 'power1.inOut', onUpdate: render }).then();
      Promise.all([counted, assetsReady(T.maxWait)]).then(() => {
        if (exiting || done || cancelled) return;
        if (reduced) return self.exit();
        gsap.to(counter, { v: 100, duration: 0.15, ease: 'none', onUpdate: render, onComplete: () => gsap.delayedCall(T.hold, () => self.exit()) });
      });
    }, root);

    const exit = () => ctx.exit();
    // Tassel drag (pointer); a press anywhere else is a click-to-skip
    let dragging = false;
    let wasDrag = false;
    const local = (e) => {
      const r = root.getBoundingClientRect(); // cord physics works in intro (page) px
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const onDown = (e) => {
      if (!cord || !cord.hit(...local(e))) return;
      dragging = wasDrag = true;
      cord.grab();
      root.setPointerCapture?.(e.pointerId);
      root.classList.add('is-dragging');
      e.preventDefault();
    };
    const onMove = (e) => {
      if (dragging) cord.drag(...local(e));
      else if (cord) root.classList.toggle('is-over-cord', cord.hit(...local(e)));
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      cord.release();
      root.classList.remove('is-dragging');
    };
    const onClick = () => {
      if (wasDrag) {
        wasDrag = false;
        return;
      }
      exit();
    };
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);
    const onKey = (e) => {
      if (e.code === 'Space' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        exit();
      }
    };
    window.addEventListener('keydown', onKey);
    root.addEventListener('click', onClick);

    return () => {
      if (tick) gsap.ticker.remove(tick);
      ink?.destroy();
      cord?.destroy();
      window.removeEventListener('keydown', onKey);
      root.removeEventListener('click', onClick);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onUp);
      cancelled = true;
      ctx.revert();
      html.style.overflow = prevOverflow;
      html.style.overflowAnchor = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, force]);

  if (!visible) return null;

  return (
    <div ref={rootRef} className="intro" aria-label="Loading Shanmukha Aditya's portfolio" role="dialog" aria-modal="true">
      {/* The curtain (fabric), the roll it winds onto, the headrail and the pull cord */}
      <div className="intro__curtain">
        <div className="intro__fabric">
        <div className="intro__stage">
          <svg className="intro__mark" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path className="intro__stroke intro__stroke--arc" pathLength="1" d="M13 18 Q32 10.5 51 18" />
            <path className="intro__stroke" pathLength="1" d="M28.2 27 C26.9 24.1 24.3 22.6 21.3 22.6 C17.4 22.6 14.6 24.8 14.6 28.1 C14.6 35.4 28.6 32.6 28.6 40.4 C28.6 44 25.5 46.4 21.3 46.4 C17.9 46.4 15.4 45 13.9 42.4" />
            <path className="intro__stroke" pathLength="1" d="M34.2 46.6 L42.6 22.4 L51 46.6" />
            <path className="intro__stroke intro__stroke--bar" pathLength="1" d="M37.6 38.6 H47.6" />
          </svg>

          <div className="intro__sign">
            <img src="/signature.png" alt="Signature of Shanmukha Aditya" width="800" height="206" draggable={false} />
            <span className="intro__nib" aria-hidden="true" />
          </div>

          <svg className="intro__meter" viewBox="0 0 400 48" role="progressbar" aria-label="Loading" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
            <path className="intro__arc-track" d="M8 40 Q200 -4 392 40" />
            <path className="intro__arc-fill" pathLength="1" d="M8 40 Q200 -4 392 40" />
          </svg>
          {!reducedMotion() && (
            <p className="intro__hint" aria-hidden="true">
              Pull the cord to open
            </p>
          )}
        </div>

        <button type="button" className="intro__skip">
          Skip intro <kbd>Enter</kbd>
        </button>
        </div>
      </div>
      <div className="intro__roll" aria-hidden="true" />
      <div className="intro__rail" aria-hidden="true" />
      <canvas className="intro__cord" aria-hidden="true" />
    </div>
  );
}

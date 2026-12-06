import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { Download, X } from 'lucide-react';
import { profile } from '../../data/profile.js';
import './CertificateViewer.css';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Issuer marks for the stamp and seal (envelope.logo), drawn in the envelope's ink. */
const LOGOS = {
  oracle: (
    <svg className="cv__logo" viewBox="0 0 718 447">
      <rect x="45" y="45" width="628" height="357" rx="178.5" fill="none" stroke="currentColor" strokeWidth="90" />
    </svg>
  ),
  // segmented ring in two halves around an eight-petal flower
  nptel: (
    <svg className="cv__logo" viewBox="0 0 100 100" fill="none" stroke="currentColor">
      <path d="M46.34 8.16A42 42 0 0 0 46.34 91.84M60.87 9.43A42 42 0 0 1 53.66 91.84" strokeWidth="9" strokeDasharray="5 2.6" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <ellipse key={a} cx="50" cy="33" rx="4.5" ry="13" strokeWidth="3" transform={`rotate(${a} 50 50)`} />
      ))}
    </svg>
  ),
};
/** Largest w × h of aspect `a` that fits in maxW × maxH. */
const fit = (a, maxW, maxH) => {
  const w = Math.min(maxW, maxH * a);
  return { w, h: w / a };
};

/**
 * Certificate viewer. Opening: an envelope from the issuer slides in address side up, turns over, its monogram
 * seal cracks, the flap lifts and the certificate slides out and settles full size. Closing plays it backwards
 * (the certificate goes back in and the envelope is sealed again). Click or any key skips the opening; reduced
 * motion shows the certificate at once. `cert` needs `image` (what is shown) and `envelope` (see experienceData.js).
 */
export default function CertificateViewer({ cert, onClose }) {
  const rootRef = useRef(null);
  const tlRef = useRef(null);
  const closing = useRef(false);
  const [aspect, setAspect] = useState(null);
  const [ready, setReady] = useState(false);
  const env = cert.envelope;

  // The image's proportions decide how it fits in the envelope and on screen, so wait for it.
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.src = cert.image;
    img
      .decode()
      .then(() => img.naturalWidth / img.naturalHeight)
      .catch(() => Math.SQRT2)
      .then((a) => alive && setAspect(a));
    return () => {
      alive = false;
    };
  }, [cert.image]);

  // Scroll lock, focus return.
  useLayoutEffect(() => {
    const html = document.documentElement;
    const opener = document.activeElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = prevOverflow;
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, []);

  // Opening sequence, built once the image is in.
  useLayoutEffect(() => {
    if (!aspect) return undefined;
    const root = rootRef.current;
    const q = (s) => root.querySelector(s);
    const envEl = q('.cv__env');
    const inner = q('.cv__inner');
    const free = q('.cv__free');
    const flap = q('.cv__flap');
    const halves = root.querySelectorAll('.cv__seal-half');

    // the certificate inside, sized to the envelope and standing on its bottom fold
    const E = envEl.getBoundingClientRect();
    const { w, h } = fit(aspect, E.width * 0.88, E.height * 0.86);
    gsap.set(inner, { width: w, height: h, left: (E.width - w) / 2, top: E.height * 0.95 - h });
    const R0 = inner.getBoundingClientRect();

    // while it slides out the envelope sinks a little, so the certificate stays on screen
    const sink = E.height * 0.35;
    const rise = E.height * 0.95 + 6;
    const F = free.getBoundingClientRect();
    const from = {
      x: R0.left + w / 2 - (F.left + F.width / 2),
      y: R0.top + sink - rise + h / 2 - (F.top + F.height / 2),
      scale: w / F.width,
    };

    const finish = () => {
      setReady(true);
      q('.cv__close')?.focus({ preventScroll: true });
    };
    gsap.set(free, { autoAlpha: 0 });
    gsap.set(q('.cv__rear'), { autoAlpha: 0 });
    // Paper mode recolours the page with a filter on <html> that would turn the scan into a negative. Once the
    // opaque backdrop hides the page, that filter is lifted and only the viewer's drawing keeps it (CSS: cv-true).
    const html = document.documentElement;
    const tl = gsap.timeline({ onComplete: finish });
    tl.fromTo(q('.cv__backdrop'), { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power1.out' }, 0)
      .to({}, { duration: 0.01, onStart: () => html.classList.add('cv-true'), onReverseComplete: () => html.classList.remove('cv-true') }, 0.25)
      // delivered: slides up, address side first
      .fromTo(envEl, { y: window.innerHeight * 0.75, rotation: -7 }, { y: 0, rotation: 0, duration: 0.75, ease: 'power3.out' }, 0.05)
      // turned over to the sealed side
      .to(envEl, { scaleX: 0, duration: 0.18, ease: 'power1.in' }, 1.05)
      .set(q('.cv__front'), { autoAlpha: 0 })
      .set(q('.cv__rear'), { autoAlpha: 1 })
      .to(envEl, { scaleX: 1, duration: 0.2, ease: 'power1.out' })
      // the seal cracks in two
      .to(halves[0], { x: -9, y: 7, rotation: -24, autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 1.7)
      .to(halves[1], { x: 9, y: 5, rotation: 20, autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 1.7)
      // the flap lifts; past upright it falls behind the certificate
      .to(flap, { rotationX: 180, duration: 0.5, ease: 'power2.inOut' }, 1.95)
      .set(flap, { zIndex: 2, '--inside': 1 }, 2.2)
      // the certificate slides out
      .to(inner, { y: -rise, duration: 0.6, ease: 'power2.out' }, 2.4)
      .to(envEl, { y: sink, duration: 0.6, ease: 'power2.out' }, 2.4)
      // and settles full size while the envelope drops away
      .set(inner, { autoAlpha: 0 }, 3)
      .fromTo(free, { autoAlpha: 1, ...from }, { x: 0, y: 0, scale: 1, duration: 0.7, ease: 'power3.inOut', immediateRender: false }, 3)
      .to(envEl, { y: window.innerHeight * 0.8, autoAlpha: 0, duration: 0.55, ease: 'power2.in' }, 3)
      .fromTo(q('.cv__bar'), { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }, 3.4);
    tlRef.current = tl;
    if (reducedMotion()) tl.progress(1);
    return () => {
      tl.kill();
      html.classList.remove('cv-true');
    };
  }, [aspect]);

  const skip = () => {
    const tl = tlRef.current;
    if (tl && tl.isActive() && !tl.reversed()) tl.progress(1);
  };

  // Closing: the opening backwards, faster. The certificate goes back in and the envelope is sealed again.
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    const tl = tlRef.current;
    if (!tl || reducedMotion()) return onClose();
    setReady(false);
    tl.eventCallback('onComplete', null);
    tl.eventCallback('onReverseComplete', onClose);
    tl.timeScale(1.8).reverse();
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
      const tl = tlRef.current;
      if (tl?.isActive() && !tl.reversed()) {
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

  const mark = LOGOS[env.logo] ?? <b>{env.monogram}</b>;
  const seal = (
    <>
      <span className="cv__seal-ring" aria-hidden="true" />
      {mark}
    </>
  );

  return createPortal(
    <div
      ref={rootRef}
      className={`cv ${ready ? 'is-ready' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${cert.title} certificate`}
      style={aspect ? { '--a': aspect } : undefined}
      onPointerDown={skip}
    >
      <div className="cv__backdrop" aria-hidden="true" />

      <header className="cv__bar">
        <span className="cv__title">
          CERTIFICATE <b>· {cert.title}</b>
        </span>
        <div className="cv__acts">
          <a href={cert.file} download={cert.downloadName} className="cv__act" aria-label={`Download ${cert.title} certificate`}>
            <Download aria-hidden="true" /> <span>Download</span>
          </a>
          <button type="button" className="cv__act cv__close" onClick={close} aria-label="Close certificate">
            <X aria-hidden="true" /> <span>Close</span>
          </button>
        </div>
      </header>

      {aspect && (
        <div className="cv__stage">
          <div className="cv__env" aria-hidden="true">
            {/* address side */}
            <div className="cv__front">
              <div className="cv__front-in">
                <p className="cv__from">
                  <span>FROM</span>
                  <b>{env.from}</b>
                  {env.dept}
                </p>
                <span className="cv__stamp">
                  {mark}
                  <span>CERTIFIED</span>
                </span>
                <span className="cv__postmark">
                  <svg className="cv__waves" viewBox="0 0 120 36">
                    <path d="M0 6 q7.5 -5 15 0 t15 0 t15 0 t15 0 t15 0 t15 0 t15 0 t15 0" />
                    <path d="M0 18 q7.5 -5 15 0 t15 0 t15 0 t15 0 t15 0 t15 0 t15 0 t15 0" />
                    <path d="M0 30 q7.5 -5 15 0 t15 0 t15 0 t15 0 t15 0 t15 0 t15 0 t15 0" />
                  </svg>
                  <span className="cv__pm-ring">
                    <small>{env.from.split(' ')[0]}</small>
                    {env.postmark}
                  </span>
                </span>
                <p className="cv__to">
                  <span>TO</span>
                  <b>{profile.name}</b>
                  Certificate holder
                </p>
                {env.award && <span className="cv__award">{env.award}</span>}
              </div>
            </div>

            {/* sealed side */}
            <div className="cv__rear">
              <div className="cv__back" />
              <img className="cv__inner" src={cert.image} alt="" draggable="false" />
              <div className="cv__pocket" />
              <div className="cv__flap">
                <div className="cv__flap-paper" />
                <span className="cv__seal">
                  <span className="cv__seal-half cv__seal-half--l">{seal}</span>
                  <span className="cv__seal-half cv__seal-half--r">{seal}</span>
                </span>
              </div>
            </div>
          </div>

          <img className="cv__free" src={cert.image} alt={`${cert.title} certificate`} draggable="false" />
        </div>
      )}
    </div>,
    document.body
  );
}

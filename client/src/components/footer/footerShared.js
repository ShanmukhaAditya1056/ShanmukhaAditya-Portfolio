import { useEffect, useState } from 'react';
import { goToSection } from '../../lib/router.jsx';

/* Footer pieces: the home sections, which one is on screen, IST, scroll progress. */
export const SHEETS = [
  ['home', 'Home'],
  ['about', 'About'],
  ['skills', 'Skills'],
  ['experience', 'Experience'],
  ['projects', 'Projects'],
  ['contact', 'Contact'],
];
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Which home-page sheet is on screen (null on other routes). */
export function useActiveSheet() {
  const [active, setActive] = useState(null);
  useEffect(() => {
    const els = SHEETS.map(([id]) => document.getElementById(id)).filter(Boolean);
    if (!els.length) return undefined;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

/** IST clock for the title block. */
export function useIst() {
  const [t, setT] = useState('');
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setT(new Date(d.getTime() + (d.getTimezoneOffset() + 330) * 60000).toTimeString().slice(0, 5));
    };
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  return t;
}

/** Writes page scroll progress (0–1) to `--k` on the element in `ref`, for the back-to-top controls. */
export function useScrollProgress(ref) {
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const k = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      ref.current?.style.setProperty('--k', k.toFixed(3));
    };
    const onScroll = () => (raf ||= requestAnimationFrame(update));
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ref]);
}

export const toSheet = (id) => (e) => {
  e.preventDefault();
  goToSection(id);
};
export const toTop = () => window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });

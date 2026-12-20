import { useEffect, useState } from 'react';

/**
 * Minimal History-API router (the site has a handful of routes; no dependency needed).
 * Deployment: Vercel rewrites (vercel.json) and the Express server both serve index.html for unknown paths.
 */
const EVENT = 'portfolio:navigate';
let popped = null; // scroll position of the entry Back / Forward just returned to

export function navigate(to, { replace = false } = {}) {
  const url = new URL(to, window.location.href);
  if (url.origin !== window.location.origin) {
    window.location.assign(to);
    return;
  }
  // note where this entry was scrolled, so Back returns there
  window.history.scrollRestoration = 'manual';
  window.history.replaceState({ ...window.history.state, y: window.scrollY }, '');
  window.history[replace ? 'replaceState' : 'pushState'](null, '', `${url.pathname}${url.search}${url.hash}`);
  popped = null;
  window.dispatchEvent(new Event(EVENT));
}

export function useLocation() {
  const read = () => ({ path: window.location.pathname.replace(/\/+$/, '') || '/', hash: window.location.hash });
  const [loc, setLoc] = useState(read);
  useEffect(() => {
    const update = () => setLoc(read());
    window.addEventListener('popstate', update);
    window.addEventListener(EVENT, update);
    return () => {
      window.removeEventListener('popstate', update);
      window.removeEventListener(EVENT, update);
    };
  }, []);
  return loc;
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', (e) => (popped = e.state?.y ?? null));
}

/** Returns a function giving the saved scroll position of a Back / Forward move, once. */
export function useScrollRestore() {
  return () => {
    const y = popped;
    popped = null;
    return y;
  };
}

/** <a> that navigates client-side for same-origin paths; modified clicks and new tabs behave natively. */
const preloaders = {};
/** Heavy pages register their code loaders here, so a Link can start the download on hover or focus. */
export const registerPreload = (map) => Object.assign(preloaders, map);
export const preloadRoute = (to) => preloaders[to]?.();

export function Link({ to, onClick, target, ...props }) {
  return (
    <a
      href={to}
      target={target}
      onPointerEnter={() => preloadRoute(to)}
      onFocus={() => preloadRoute(to)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || target) return;
        e.preventDefault();
        navigate(to);
      }}
      {...props}
    />
  );
}

/** Go to a home-page section from anywhere: scrolls in place on "/", navigates to "/#id" elsewhere. */
export function goToSection(id) {
  if ((window.location.pathname.replace(/\/+$/, '') || '/') === '/') {
    document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    if (window.history.replaceState) window.history.replaceState(null, '', `#${id}`);
  } else {
    navigate(`/#${id}`);
  }
}

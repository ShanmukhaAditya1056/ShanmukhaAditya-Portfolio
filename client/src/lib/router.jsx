import { useEffect, useState } from 'react';

/**
 * Minimal History-API router (the site has a handful of routes; no dependency needed).
 * Deployment: Vercel rewrites (vercel.json) and the Express server both serve index.html for unknown paths.
 */
const EVENT = 'portfolio:navigate';

export function navigate(to, { replace = false } = {}) {
  const url = new URL(to, window.location.href);
  if (url.origin !== window.location.origin) {
    window.location.assign(to);
    return;
  }
  window.history[replace ? 'replaceState' : 'pushState'](null, '', `${url.pathname}${url.search}${url.hash}`);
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

/** <a> that navigates client-side for same-origin paths; modified clicks and new tabs behave natively. */
export function Link({ to, onClick, target, ...props }) {
  return (
    <a
      href={to}
      target={target}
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

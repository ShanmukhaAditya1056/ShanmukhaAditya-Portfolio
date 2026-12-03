import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/**
 * Lenis smooth scrolling, scoped to the page that calls it (the MuleGraph AI case study).
 * Native scrolling everywhere else. Skipped with prefers-reduced-motion. In-page anchor links
 * are eased by Lenis; keyboard scrolling stays native (Lenis follows the scroll position).
 */
export function useLenis(enabled = true) {
  useEffect(() => {
    if (!enabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const lenis = new Lenis({ autoRaf: true, anchors: { offset: -24 }, allowNestedScroll: true, lerp: 0.1 });
    document.documentElement.dataset.lenisPage = 'true';
    // Pause while a dialog or the menu locks scrolling.
    const html = document.documentElement;
    // Radix dialogs/sheets mark <body data-scroll-locked>; the site menu sets overflow: hidden.
    const sync = () =>
      html.style.overflow === 'hidden' || document.body.style.overflow === 'hidden' || document.body.hasAttribute('data-scroll-locked') ? lenis.stop() : lenis.start();
    const mo = new MutationObserver(sync);
    mo.observe(html, { attributes: true, attributeFilter: ['style'] });
    mo.observe(document.body, { attributes: true, attributeFilter: ['style', 'data-scroll-locked'] });
    return () => {
      mo.disconnect();
      lenis.destroy();
      delete document.documentElement.dataset.lenisPage;
    };
  }, [enabled]);
}

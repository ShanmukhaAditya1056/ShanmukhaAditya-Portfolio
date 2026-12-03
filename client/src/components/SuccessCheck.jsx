import { useEffect, useRef } from 'react';

/**
 * Lottie checkmark played after the contact form reports success. lottie-web (light SVG player) and the
 * animation JSON are loaded only at that moment. Decorative: the text confirmation beside it carries the
 * meaning. With reduced motion the final frame is shown without playing.
 */
export default function SuccessCheck({ size = 56 }) {
  const ref = useRef(null);
  useEffect(() => {
    let anim = null;
    let cancelled = false;
    Promise.all([import('lottie-web/build/player/lottie_light'), import('../assets/lottie/success-check.json')]).then(([lottie, data]) => {
      if (cancelled || !ref.current) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      anim = lottie.default.loadAnimation({
        container: ref.current,
        renderer: 'svg',
        loop: false,
        autoplay: !reduced,
        animationData: data.default,
      });
      if (reduced) anim.addEventListener('DOMLoaded', () => anim.goToAndStop(anim.totalFrames - 1, true));
    });
    return () => {
      cancelled = true;
      anim?.destroy();
    };
  }, []);
  return <span ref={ref} aria-hidden="true" data-lottie="success" className="inline-block shrink-0" style={{ width: size, height: size }} />;
}

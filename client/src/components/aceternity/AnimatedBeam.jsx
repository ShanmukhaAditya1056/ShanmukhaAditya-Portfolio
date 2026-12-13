import { useEffect, useId, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Animated Beam (copy-paste component in the Aceternity UI / Magic UI style, adapted).
 * Draws an SVG connection between two elements inside `containerRef`, recomputed on resize.
 * When `active`, a gold → pink gradient travels along the path; otherwise only the faint track shows.
 */
export default function AnimatedBeam({ containerRef, fromRef, toRef, active = false, curvature = 0, duration = 1.6 }) {
  const id = useId().replace(/:/g, '');
  const reduced = useReducedMotion();
  const [geo, setGeo] = useState(null);

  useEffect(() => {
    const update = () => {
      const c = containerRef.current;
      const a = fromRef.current;
      const b = toRef.current;
      if (!c || !a || !b) return;
      const cr = c.getBoundingClientRect();
      const ar = a.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      const vertical = Math.abs(br.top - ar.top) > Math.abs(br.left - ar.left);
      const sx = vertical ? ar.left + ar.width / 2 - cr.left : ar.right - cr.left;
      const sy = vertical ? ar.bottom - cr.top : ar.top + ar.height / 2 - cr.top;
      const ex = vertical ? br.left + br.width / 2 - cr.left : br.left - cr.left;
      const ey = vertical ? br.top - cr.top : br.top + br.height / 2 - cr.top;
      const cx = (sx + ex) / 2 + (vertical ? curvature : 0);
      const cy = (sy + ey) / 2 - (vertical ? 0 : curvature);
      setGeo({ w: cr.width, h: cr.height, d: `M ${sx},${sy} Q ${cx},${cy} ${ex},${ey}`, vertical });
    };
    update();
    const settle = setTimeout(update, 380); // re-measure after an opening dialog finishes its scale-in
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => {
      clearTimeout(settle);
      ro.disconnect();
    };
  }, [containerRef, fromRef, toRef, curvature]);

  if (!geo) return null;
  const gradient = geo.vertical
    ? { x1: ['0%', '0%'], x2: ['0%', '0%'], y1: ['-30%', '110%'], y2: ['0%', '140%'] }
    : { x1: ['-30%', '110%'], x2: ['0%', '140%'], y1: ['0%', '0%'], y2: ['0%', '0%'] };

  return (
    <svg aria-hidden="true" data-beam={active ? 'active' : 'idle'} className="pointer-events-none absolute left-0 top-0" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w} ${geo.h}`} fill="none">
      <path d={geo.d} stroke="rgb(var(--rgb-ink)/0.16)" strokeWidth={2} strokeLinecap="round" />
      {active && (
        <>
          <path d={geo.d} stroke={reduced ? 'rgb(var(--rgb-ink))' : `url(#${id})`} strokeWidth={3} strokeLinecap="round" />
          {!reduced && (
            <defs>
              <motion.linearGradient
                id={id}
                gradientUnits="userSpaceOnUse"
                initial={{ x1: '0%', x2: '0%', y1: '0%', y2: '0%' }}
                animate={gradient}
                transition={{ duration, ease: [0.16, 1, 0.3, 1], repeat: Infinity, repeatDelay: 0.2 }}
              >
                <stop stopColor="rgb(var(--rgb-ink))" stopOpacity="0" />
                <stop stopColor="rgb(var(--rgb-ink))" />
                <stop offset="32.5%" stopColor="rgb(var(--rgb-ink))" />
                <stop offset="100%" stopColor="rgb(var(--rgb-ink))" stopOpacity="0" />
              </motion.linearGradient>
            </defs>
          )}
        </>
      )}
    </svg>
  );
}

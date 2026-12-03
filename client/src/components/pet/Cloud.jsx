import { useLayoutEffect, useRef, useState } from 'react';

const O = 12; // room around the box for the bumps

/** A scalloped cloud outline around a w × h box: arcs bulging outwards, about 26px apart. */
function cloudPath(w, h) {
  const pts = [];
  const edge = (x0, y0, x1, y1) => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 26));
    for (let i = 0; i < n; i++) pts.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]);
  };
  edge(0, 0, w, 0);
  edge(w, 0, w, h);
  edge(w, h, 0, h);
  edge(0, h, 0, 0);
  const at = ([x, y]) => `${(x + O).toFixed(1)} ${(y + O).toFixed(1)}`;
  let d = `M${at(pts[0])}`;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const r = (Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.62).toFixed(1);
    d += ` A${r} ${r} 0 0 1 ${at(q)}`;
  });
  return `${d} Z`;
}

/**
 * Compass's speech cloud: the outline is redrawn to fit whatever is inside, with three puffs trailing down to
 * its head. Passive lines are decorative (aria-hidden); the menu and tour are labelled, non-modal dialogs.
 */
export default function Cloud({ kind, label, children }) {
  const ref = useRef(null);
  const [size, setSize] = useState(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const measure = () => setSize({ w: el.offsetWidth, h: el.offsetHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const interactive = kind !== 'say';
  return (
    <div className={`cloud cloud--${kind}`} role={interactive ? 'dialog' : undefined} aria-label={interactive ? label : undefined} aria-hidden={interactive ? undefined : true}>
      {size && (
        <svg className="cloud__shape" width={size.w + O * 2} height={size.h + O * 2} aria-hidden="true">
          <path d={cloudPath(size.w, size.h)} />
        </svg>
      )}
      <div ref={ref} className="cloud__body">
        {children}
      </div>
      <i className="cloud__puff cloud__puff--1" aria-hidden="true" />
      <i className="cloud__puff cloud__puff--2" aria-hidden="true" />
      <i className="cloud__puff cloud__puff--3" aria-hidden="true" />
    </div>
  );
}

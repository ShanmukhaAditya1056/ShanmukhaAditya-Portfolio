import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

/**
 * Spline slot. With VITE_SPLINE_SCENE_URL set (an exported Spline scene, .splinecode), the Spline runtime
 * is loaded on demand and renders it. No scene ships with this repo, so the shipped experience is the
 * local fallback below: a CSS 3D sculpture of stacked rings (drag, or use the arrow keys, to turn it).
 */
export const SPLINE_SCENE_URL = import.meta.env.VITE_SPLINE_SCENE_URL || '';

function SplineScene({ url, onError }) {
  const canvas = useRef(null);
  useEffect(() => {
    let app = null;
    let cancelled = false;
    import('@splinetool/runtime')
      .then(({ Application }) => {
        if (cancelled) return;
        app = new Application(canvas.current);
        return app.load(url);
      })
      .catch(() => !cancelled && onError());
    return () => {
      cancelled = true;
      app?.dispose?.();
    };
  }, [url, onError]);
  return <canvas ref={canvas} className="block h-full w-full" data-engine="spline" aria-label="Interactive Spline sculpture" />;
}

const LAYERS = [
  { c: 'rgb(var(--rgb-ink))', s: 1, t: 0 },
  { c: 'rgb(var(--rgb-red))', s: 0.86, t: 36 },
  { c: 'rgb(var(--rgb-red-text))', s: 0.72, t: 72 },
  { c: 'rgb(var(--rgb-ground))', s: 0.58, t: 108 },
  { c: 'rgb(var(--rgb-ground-2))', s: 0.44, t: 144 },
];

function LocalSculpture() {
  const [rot, setRot] = useState({ x: -18, y: 24 });
  const drag = useRef(null);
  const reset = () => setRot({ x: -18, y: 24 });
  return (
    <div className="flex h-full flex-col">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Sculpture rotation. Use arrow keys to turn it."
        aria-valuemin={-180}
        aria-valuemax={180}
        aria-valuenow={Math.round(rot.y)}
        aria-valuetext={`Turned ${Math.round(rot.y)} degrees, tilted ${Math.round(rot.x)} degrees`}
        className="sculpt-stage relative flex-1 touch-none"
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY, r: rot };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const d = drag.current;
          setRot({ x: Math.max(-70, Math.min(70, d.r.x - (e.clientY - d.y) * 0.4)), y: ((d.r.y + (e.clientX - d.x) * 0.5 + 540) % 360) - 180 });
        }}
        onPointerUp={() => (drag.current = null)}
        onKeyDown={(e) => {
          const step = { ArrowLeft: [0, -10], ArrowRight: [0, 10], ArrowUp: [10, 0], ArrowDown: [-10, 0] }[e.key];
          if (!step) return;
          e.preventDefault();
          setRot((r) => ({ x: Math.max(-70, Math.min(70, r.x + step[0])), y: r.y + step[1] }));
        }}
        data-engine="spline-fallback"
      >
        <div className="sculpt" style={{ transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)` }}>
          {LAYERS.map((l, i) => (
            <div key={i} className="sculpt__ring" style={{ '--c': l.c, '--s': l.s, transform: `rotateY(${l.t}deg) rotateX(${i * 14}deg) scale(${l.s})` }} />
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <div key={`p${i}`} className="sculpt__petal" style={{ transform: `rotateY(${i * 60}deg) translateZ(70px) rotateX(64deg)` }} />
          ))}
          <div className="sculpt__core" />
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" className="pg-btn" onClick={reset}>
          <RotateCcw className="size-4" aria-hidden="true" /> Reset view
        </button>
        <span className="text-[12px] text-ivory/75">Local fallback. No Spline scene is configured.</span>
      </div>
    </div>
  );
}

export default function SplineSculpture() {
  const [failed, setFailed] = useState(false);
  const onError = useCallback(() => setFailed(true), []);
  const useSpline = SPLINE_SCENE_URL && !failed;
  return <div className="h-[380px]">{useSpline ? <SplineScene url={SPLINE_SCENE_URL} onError={onError} /> : <LocalSculpture />}</div>;
}

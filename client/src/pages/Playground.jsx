import { lazy, Suspense, useRef, useState } from 'react';
import { ArrowLeft, Play, X } from 'lucide-react';
import ErrorBoundary from '../components/ErrorBoundary.jsx';
import { Link, navigate, preloadRoute } from '../lib/router.jsx';

/**
 * Playground: small, working creative-frontend experiments. Each engine is a separate chunk that
 * loads only when its Launch button is pressed. One experiment runs at a time: launching another
 * unmounts (and disposes) the current one; Close does the same and returns focus to Launch. Pointing at (or
 * focusing) a Launch button starts the download early.
 */
const loadNetwork = () => import('../playground/NetworkSculpture.jsx');
const loadSculpture = () => import('../playground/SplineSculpture.jsx');
const EXPERIMENTS = [
  {
    id: 'network',
    title: 'Network sculpture',
    tools: ['Three.js', 'React Three Fiber', 'Theatre.js'],
    about: 'A glass torus knot wrapped in a node network. Three.js supplies the geometry and physical materials, React Three Fiber renders the scene, and a Theatre.js sequence flies the camera.',
    controls: 'Play, pause and replay the camera sequence.',
    Component: lazy(loadNetwork),
    preload: loadNetwork,
  },
  {
    id: 'sculpture',
    title: 'Desktop sculpture',
    tools: ['Spline (slot)', 'CSS 3D fallback'],
    about: 'A slot for an interactive Spline scene. No Spline scene ships with this site yet, so it runs a local sculpture of stacked rings you can turn by dragging or with the arrow keys.',
    controls: 'Drag or arrow keys to rotate, reset view.',
    Component: lazy(loadSculpture),
    preload: loadSculpture,
  },
  {
    id: 'gallery',
    title: '3D project gallery',
    tools: ['Babylon.js'],
    about: 'A separately loaded Babylon.js room with three project stations. Orbit the floor, pick a station, then exit back to the portfolio.',
    controls: 'Opens on its own page with station buttons and an exit link.',
    route: '/gallery',
    preload: () => preloadRoute('/gallery'),
  },
];

function Experiment({ exp, active, onLaunch, onClose }) {
  const launchRef = useRef(null);
  const Component = exp.Component;
  return (
    <article className={`surface flex flex-col p-5 sm:p-6 ${active ? 'md:col-span-2' : ''}`} aria-labelledby={`exp-${exp.id}`} id={`exp-card-${exp.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`exp-${exp.id}`} className="type-h3">
            {exp.title}
          </h2>
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Tools">
            {exp.tools.map((t) => (
              <li key={t} className="tag">
                {t}
              </li>
            ))}
          </ul>
        </div>
        {active ? (
          <button
            type="button"
            className="pg-btn"
            onClick={() => {
              onClose();
              setTimeout(() => launchRef.current?.focus(), 50);
            }}
          >
            <X className="size-4" aria-hidden="true" /> Close demo
          </button>
        ) : (
          <button
            ref={launchRef}
            type="button"
            className="btn-cyan rounded-full px-4 py-2 text-[14px]"
            onPointerEnter={exp.preload}
            onFocus={exp.preload}
            onClick={() => (exp.route ? navigate(exp.route) : onLaunch(exp.id))}
          >
            <Play className="size-4" aria-hidden="true" /> {exp.route ? 'Enter gallery' : 'Launch'}
            <span className="sr-only"> {exp.title}</span>
          </button>
        )}
      </div>
      <p className="type-body mt-3 text-[14.5px]">{exp.about}</p>
      <p className="mt-1.5 text-[13px] text-ivory/75">Controls: {exp.controls}</p>
      {active && Component && (
        <div className="mt-4" aria-live="polite">
          <ErrorBoundary name={exp.id} title="This experiment could not start.">
            <Suspense
              fallback={
                <div className="grid aspect-[16/10] place-items-center rounded-xl border border-white/12 bg-av-cream" role="status">
                  <span className="font-mono text-[12px] uppercase tracking-[0.2em] text-ivory/75">Loading {exp.tools[0]}…</span>
                </div>
              }
            >
              <Component />
            </Suspense>
          </ErrorBoundary>
        </div>
      )}
    </article>
  );
}

export default function Playground() {
  const [active, setActive] = useState(null);
  return (
    <section className="page page--flow" aria-labelledby="playground-title">
      <div className="flow">
        <Link to="/" className="text-link inline-flex items-center gap-1.5 text-[14px] font-semibold">
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to the portfolio
        </Link>
        <header className="mt-6 max-w-[760px]">
          <p className="type-eyebrow">Playground</p>
          <h1 id="playground-title" tabIndex={-1} className="type-h1 mt-3 outline-none">
            Creative frontend experiments
          </h1>
          <p className="type-lead mt-4">Small, working demos of the rendering and animation tools I like to use. Nothing loads until you launch it, and only one runs at a time.</p>
        </header>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {EXPERIMENTS.map((exp) => (
            <Experiment key={exp.id} exp={exp} active={active === exp.id} onLaunch={setActive} onClose={() => setActive(null)} />
          ))}
        </div>
      </div>
    </section>
  );
}

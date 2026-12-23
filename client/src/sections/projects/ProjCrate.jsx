import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProjectMedia from '../../components/projects/ProjectMedia.jsx';
import { CASE_STUDY_PATH } from '../../data/caseStudies.js';
import usePortfolioProjects from '../../hooks/usePortfolioProjects.js';
import { Link } from '../../lib/router.jsx';
import ErrorBoundary from '../../components/ErrorBoundary.jsx';
import { ProjHead, ProjectActions, cats, fine, ordered, reduced, shortTitle, useProjectDialogs } from './projShared.jsx';
import GithubActivity from './GithubActivity.jsx';
import './ProjCrate.css';

gsap.registerPlugin(Draggable);

/*
 * Projects: the projects are records in a crate. Flip through them (drag sideways, horizontal scroll, the arrow keys
 * or the index), peek at the ones behind, and pull one out (button, Enter, or lift it up out of the crate with the
 * mouse). It goes on the turntable: the tonearm drops or lifts the needle, the record can be scratched, and the
 * stack is its track list: pick a track and the needle moves to that groove.
 */
const TONES = ['coral', 'yellow', 'cream', 'ink'];
const LIFT_TO_PULL = 80; // px the front sleeve has to be lifted before it comes out
// tonearm angles (deg): resting beside the record, and the outer and inner grooves it plays between
const ARM_REST = 0;
const ARM_OUTER = 18;
const ARM_INNER = 34;

/** The record on the platter. Spins while the needle is down; with a mouse it can be scratched. */
function Disc({ label, playing }) {
  const ref = useRef(null);
  const [scratching, setScratching] = useState(false);
  useEffect(() => {
    if (reduced() || !fine()) return undefined;
    const [d] = Draggable.create(ref.current, {
      type: 'rotation',
      onPress: () => setScratching(true),
      onRelease: () => setScratching(false),
    });
    return () => d.kill();
  }, []);
  return (
    <span className="cr__vinyl" aria-hidden="true">
      <span ref={ref} className="cr__disc">
        <span className={`cr__grooves${playing && !scratching ? '' : ' is-paused'}`}>
          <span className="cr__vlabel">{label}</span>
        </span>
      </span>
    </span>
  );
}

export default function ProjCrate() {
  const projects = ordered(usePortfolioProjects());
  const [cur, setCur] = useState(0);
  const [pulled, setPulled] = useState(() => projects[0]?.id ?? null);
  const [playing, setPlaying] = useState(true);
  const [track, setTrack] = useState(0);
  const bin = useRef(null);
  const drag = useRef(null);
  const justDragged = useRef(false);
  const reduce = useReducedMotion();
  const last = projects.length - 1;
  const go = (i) => setCur(Math.max(0, Math.min(last, i)));
  const step = (s) => setCur((c) => Math.max(0, Math.min(last, c + s)));
  const pull = (id) => {
    setPulled(id);
    setTrack(0);
    setPlaying(true);
  };
  const project = projects.find((p) => p.id === pulled);
  const { openArch, openDemo, dialogs } = useProjectDialogs(projects, (id) => {
    const i = projects.findIndex((p) => p.id === id);
    if (i >= 0) setCur(i);
    if (id !== pulled) pull(id);
  });

  // flip with a horizontal trackpad swipe over the crate (vertical scrolling stays with the page)
  useEffect(() => {
    const el = bin.current;
    let lock = 0;
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) < 12 || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (performance.now() < lock) return;
      lock = performance.now() + 380;
      setCur((c) => Math.max(0, Math.min(last, c + Math.sign(e.deltaX))));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [last]);

  // drag across the crate to flip (left for the next record), or, with a mouse or pen, lift the front sleeve
  // straight up and out of it
  const onDown = (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    drag.current = { x0: e.clientX, y0: e.clientY, x: e.clientX, mode: null, lift: 0, touch: e.pointerType === 'touch' };
  };
  const onMove = (e) => {
    const g = drag.current;
    if (!g) return;
    const dx = e.clientX - g.x0;
    const dy = e.clientY - g.y0;
    if (!g.mode) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      g.mode = !g.touch && !reduce && -dy > Math.abs(dx) ? 'lift' : 'flip';
      bin.current.setPointerCapture?.(e.pointerId);
      if (g.mode === 'lift') bin.current.classList.add('is-lifting');
    }
    if (g.mode === 'lift') {
      g.lift = Math.max(0, Math.min(150, -dy));
      bin.current.style.setProperty('--lift', `${g.lift}px`);
      bin.current.classList.toggle('is-ready', g.lift > LIFT_TO_PULL);
    } else if (Math.abs(e.clientX - g.x) > 50) {
      step(e.clientX < g.x ? 1 : -1);
      g.x = e.clientX;
    }
  };
  const onUp = () => {
    const g = drag.current;
    drag.current = null;
    if (!g?.mode) return;
    if (g.mode === 'lift') {
      bin.current.classList.remove('is-lifting', 'is-ready');
      bin.current.style.setProperty('--lift', '0px');
      if (g.lift > LIFT_TO_PULL && projects[cur]) pull(projects[cur].id);
    }
    justDragged.current = true;
    setTimeout(() => (justDragged.current = false), 0);
  };
  const onKey = (e) => {
    const map = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 0, End: last };
    if (e.key in map) {
      e.preventDefault();
      go(map[e.key]);
    } else if ((e.key === 'Enter' || e.key === ' ') && e.target === bin.current) {
      e.preventDefault();
      pull(projects[cur].id);
    }
  };

  const front = projects[cur];
  const stack = project?.stack ?? [];
  const half = Math.ceil(stack.length / 2);
  const armAngle = playing ? ARM_OUTER + ((ARM_INNER - ARM_OUTER) * track) / Math.max(stack.length - 1, 1) : ARM_REST;
  const playTrack = (i) => {
    setTrack(i);
    setPlaying(true);
  };
  const trackItem = (s, i) => (
    <li key={s}>
      <button type="button" className={`cr__track${i === track ? ' is-on' : ''}`} onClick={() => playTrack(i)} aria-pressed={playing && i === track}>
        <span>{s}</span>
        {playing && i === track && (
          <span className="cr__eq" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
      </button>
    </li>
  );

  return (
    <section id="projects" aria-labelledby="projects-title" className="ps cr">
      <div className="ps__wrap">
        <ProjHead title="Crate digging." lead={`${projects.length} records in the crate. Flip through them, pull one out and drop the needle.`} />

        <div className="cr__room">
          <div className="cr__left">
            <div
              ref={bin}
              className="cr__bin"
              data-tour="projects"
              tabIndex={0}
              role="region"
              aria-roledescription="record crate"
              aria-label={front ? `Record ${cur + 1} of ${projects.length}: ${front.title}. Left and right arrows flip, Enter pulls it out.` : 'Empty crate'}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onKeyDown={onKey}
            >
              <div className="cr__records">
                {projects.map((p, i) => {
                  const d = i - cur;
                  return (
                    <div
                      key={p.id}
                      className={`cr__sleeve cr__sleeve--${TONES[i % TONES.length]}${d === 0 ? ' is-front' : ''}`}
                      style={{ '--d': d, zIndex: 50 - Math.abs(d) - (d < 0 ? 20 : 0) }}
                      data-d={Math.sign(d)}
                      aria-hidden={d !== 0}
                      onClick={() => !justDragged.current && (d === 0 ? pull(p.id) : go(i))}
                    >
                      <span className="cr__cover-k">{cats(p).join(' · ')}</span>
                      <b className={`cr__cover-t${shortTitle(p.title).length > 22 ? ' is-long' : ''}`}>{shortTitle(p.title)}</b>
                      {p.featured && <span className="cr__sticker">★ Featured</span>}
                      <span className="cr__cover-n">No. {String(i + 1).padStart(2, '0')}</span>
                      {pulled === p.id && <span className="cr__playing">On the player</span>}
                    </div>
                  );
                })}
              </div>
              <div className="cr__front" aria-hidden="true">
                <span>Projects · {projects.length}</span>
              </div>
            </div>

            <div className="cr__controls">
              <button type="button" className="cr__btn" onClick={() => go(cur - 1)} disabled={cur === 0} aria-label="Previous record">
                <ChevronLeft aria-hidden="true" />
              </button>
              <button type="button" className="cr__pull" onClick={() => front && pull(front.id)} disabled={!front || pulled === front.id}>
                {front && pulled === front.id ? 'On the player' : 'Pull it out'}
              </button>
              <button type="button" className="cr__btn" onClick={() => go(cur + 1)} disabled={cur === last} aria-label="Next record">
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
            <nav className="cr__direct" aria-label="Open a project directly">
              <span>Straight to a project:</span>
              {projects.map((p) =>
                CASE_STUDY_PATH[p.id] ? (
                  <Link key={p.id} to={CASE_STUDY_PATH[p.id]}>
                    {shortTitle(p.title)}
                  </Link>
                ) : p.repoUrl ? (
                  <a key={p.id} href={p.repoUrl} target="_blank" rel="noopener noreferrer">
                    {shortTitle(p.title)}
                    <span className="sr-only"> on GitHub (opens in a new tab)</span>
                  </a>
                ) : null
              )}
            </nav>
            <ol className="cr__index" aria-label="Records in the crate">
              {projects.map((p, i) => (
                <li key={p.id}>
                  <button type="button" className={`cr__spine${i === cur ? ' is-on' : ''}`} onClick={() => go(i)} aria-current={i === cur ? 'true' : undefined}>
                    <b>{String(i + 1).padStart(2, '0')}</b> {shortTitle(p.title)}
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div className="cr__player">
            <AnimatePresence mode="wait" initial={false}>
              {project && (
                <motion.article
                  key={project.id}
                  className="cr__deck"
                  aria-labelledby="cr-title"
                  initial={reduce ? false : { opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="cr__out">
                    <Disc label={shortTitle(project.title).slice(0, 2).toUpperCase()} playing={playing} />
                    <div className="cr__jacket">
                      <ProjectMedia project={project} />
                    </div>
                    <span className="cr__pivot" aria-hidden="true" />
                    <button
                      type="button"
                      className="cr__arm"
                      style={{ '--a': `${armAngle}deg` }}
                      onClick={() => setPlaying((v) => !v)}
                      aria-pressed={playing}
                      aria-label="Needle on the record"
                      title={playing ? 'Lift the needle' : 'Drop the needle'}
                    />
                  </div>
                  <div className="cr__notes">
                    <p className="cr__k">
                      {playing ? 'Now playing' : 'Paused'} · {cats(project).join(' · ')}
                      {project.featured ? ' · ★ Featured' : ''}
                    </p>
                    <h3 id="cr-title" className="cr__h">
                      {project.title}
                    </h3>
                    <p className="cr__p">{project.outcome}</p>
                    <div className="cr__sides">
                      <div>
                        <p className="cr__side">Side A</p>
                        <ol>
                          {stack.slice(0, half).map((s, i) => (
                            trackItem(s, i)
                          ))}
                        </ol>
                      </div>
                      {stack.length > half && (
                        <div>
                          <p className="cr__side">Side B</p>
                          <ol start={half + 1}>
                            {stack.slice(half).map((s, i) => (
                              trackItem(s, half + i)
                            ))}
                          </ol>
                        </div>
                      )}
                    </div>
                    <ProjectActions project={project} openArch={openArch} openDemo={openDemo} />
                  </div>
                </motion.article>
              )}
            </AnimatePresence>
          </div>
        </div>

        <ErrorBoundary name="github-activity" fallback={null}>
          <GithubActivity />
        </ErrorBoundary>

        {/* print: every record's notes, one after another (print.css) */}
        <ol className="cr__print">
          {projects.map((p) => (
            <li key={p.id}>
              <b>{p.title}</b> · {cats(p).join(' · ')}
              <br />
              {p.outcome}
              <br />
              {p.stack.join(' · ')}
            </li>
          ))}
        </ol>
      </div>
      {dialogs}
    </section>
  );
}

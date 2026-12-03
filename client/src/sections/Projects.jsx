import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowLeft, ArrowRight, BookOpen, ExternalLink, Layers, Network, Route } from 'lucide-react';
import ArchitectureModal from '../components/ArchitectureModal.jsx';
import { OPEN_ARCHITECTURE_EVENT } from '../components/CommandPalette.jsx';
import { GitHubIcon } from '../components/BrandIcons.jsx';
import ProjectMedia from '../components/projects/ProjectMedia.jsx';
import { ToggleGroup, ToggleGroupItem } from '../components/ui/toggle-group.jsx';
import { Link } from '../lib/router.jsx';
import TransferExplorer from '../components/projects/TransferExplorer.jsx';
import Traceability from '../components/projects/Traceability.jsx';
import { projectArchitecture } from '../data/projectArchitectureData.js';
import usePortfolioProjects from '../hooks/usePortfolioProjects.js';
import './About.css'; // shared blueprint sheet styles (panels, heading)
import './Projects.css';
import HalftoneFigure from '../components/HalftoneFigure.jsx';

gsap.registerPlugin(ScrollTrigger);

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'fullstack', label: 'Full-Stack' },
  { id: 'cyber', label: 'Cybersecurity' },
];
const CATEGORY_LABEL = { fullstack: 'Full-Stack', cyber: 'Security' };

/** Shareable case study pages, one per project. */
export const CASE_STUDY_PATH = {
  'mulegraph-ai': '/projects/mulegraph-ai',
  'devtrack-se-platform': '/projects/devtrack',
  'cyberguard-ai': '/projects/cyberguard-ai',
  'multi-college-library': '/projects/multi-college-library',
  'hybrid-crypto-framework': '/projects/hybrid-crypto-framework',
};

/** Interactive previews: the featured sheet's primary action. */
const PREVIEWS = {
  'transfer-explorer': { label: 'Try Transfer Explorer', icon: Network, Dialog: TransferExplorer },
  traceability: { label: 'Trace a Requirement', icon: Route, Dialog: Traceability },
};

const inFilter = (project, filter) => filter === 'all' || (project.categories ?? ['fullstack']).includes(filter);
const pad = (n) => String(n).padStart(2, '0');
const shortTitle = (t) => t.split(/\s+[—–-]\s+/)[0];
const statusOf = (p) => (p.demoUrl ? 'LIVE' : CASE_STUDY_PATH[p.id] ? 'CASE STUDY' : p.repoUrl ? 'REPO' : 'ARCHIVE');

/** Lower-weight links: case study, GitHub, Architecture, Live Demo — only those that exist. */
function SecondaryLinks({ project, onArchitecture, tabIndex }) {
  const hasArch = Boolean(projectArchitecture[project.id]);
  const caseStudy = CASE_STUDY_PATH[project.id];
  return (
    <>
      {caseStudy && (
        <Link to={caseStudy} className="pj__btn" tabIndex={tabIndex}>
          <BookOpen aria-hidden="true" />
          Case study
          <span className="sr-only"> for {project.title}</span>
        </Link>
      )}
      {project.repoUrl && (
        <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="pj__btn" tabIndex={tabIndex}>
          <GitHubIcon aria-hidden="true" />
          GitHub
          <span className="sr-only"> repository for {project.title} (opens in a new tab)</span>
        </a>
      )}
      {hasArch && (
        <button type="button" className="pj__btn" aria-haspopup="dialog" tabIndex={tabIndex} onClick={(e) => onArchitecture(project.id, e.currentTarget)}>
          <Layers aria-hidden="true" />
          Architecture
          <span className="sr-only"> of {project.title}</span>
        </button>
      )}
      {project.demoUrl && (
        <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className="pj__btn" tabIndex={tabIndex}>
          <ExternalLink aria-hidden="true" />
          Live Demo
          <span className="sr-only"> of {project.title} (opens in a new tab)</span>
        </a>
      )}
    </>
  );
}

/** One drawing sheet in the chest. Only the front sheet is interactive; the others are click targets. */
function Sheet({ project, n, total, d, peek, onPick, onPreview, onArchitecture }) {
  const on = d === 0;
  const ad = Math.abs(d);
  const preview = PREVIEWS[project.preview];
  const Icon = preview?.icon;
  const cats = project.categories ?? ['fullstack'];
  const tab = on ? undefined : -1;
  return (
    <article
      className={`pj__sheet ${on ? 'is-on' : ''} ${peek ? 'is-peek' : ''} ${ad > 2 ? 'is-far' : ''}`}
      style={{ '--d': d, '--ad': ad, '--sgn': Math.sign(d), zIndex: on ? 20 : peek ? 19 : 18 - ad }}
      aria-labelledby={`project-${project.id}`}
      aria-hidden={on ? undefined : true}
      data-d={d}
      onClick={on ? undefined : () => onPick()}
    >
      <div className="pj__tilt">
        <div className="pj__art">
          <span className="pj__no">
            DWG {pad(n)} / {pad(total)}
          </span>
          <span className="pj__scale">SCALE 1:1</span>
          <div className="pj__media">
            <ProjectMedia project={project} />
            <i className="pj__pen" aria-hidden="true" />
          </div>
          <span className="pj__dim" aria-hidden="true">
            16 : 10 · {project.media?.type === 'screenshot' ? 'LIVE DEMO' : 'INTERFACE PREVIEW'}
          </span>
          {project.featured && (
            <span className="pj__stamp" aria-hidden="true">
              FEATURED
            </span>
          )}
        </div>

        <div className="pj__info">
          <p className="ab__k">
            {cats.map((c) => CATEGORY_LABEL[c]?.toUpperCase()).join(' · ')}
            {project.featured ? ' · ★ FEATURED' : ''}
          </p>
          <h3 id={`project-${project.id}`} className="pj__title">
            {project.title}
          </h3>
          <p className="pj__desc">{project.outcome}</p>
          <ul className="ab__tags" aria-label={`${project.title} tech stack`}>
            {project.stack.slice(0, 6).map((t) => (
              <li key={t}>{t}</li>
            ))}
            {project.stack.length > 6 && <li title={project.stack.slice(6).join(', ')}>+{project.stack.length - 6}</li>}
          </ul>
          <div className="pj__actions">
            {preview && (
              <button type="button" className="pj__btn pj__btn--solid" aria-haspopup="dialog" tabIndex={tab} onClick={(e) => onPreview(project.id, e.currentTarget)}>
                <Icon aria-hidden="true" />
                {preview.label}
              </button>
            )}
            <SecondaryLinks project={project} onArchitecture={onArchitecture} tabIndex={tab} />
          </div>
          <dl className="pj__tb">
            <div>
              <dt>PROJECT</dt>
              <dd>PRJ-{pad(n)}</dd>
            </div>
            <div>
              <dt>STACK</dt>
              <dd>{project.stack.length} PARTS</dd>
            </div>
            <div>
              <dt>STATUS</dt>
              <dd>{statusOf(project)}</dd>
            </div>
          </dl>
        </div>
        <i className="pj__glare" aria-hidden="true" />
      </div>
    </article>
  );
}

export default function Projects() {
  const root = useRef(null);
  const deckRef = useRef(null);
  const projects = usePortfolioProjects();
  const [filter, setFilter] = useState('all');
  const [cur, setCur] = useState(0);
  const [peek, setPeek] = useState(null);
  // { id, open }: the id is kept after closing so the dialog can play its exit animation.
  const [arch, setArch] = useState({ id: null, open: false });
  const [preview, setPreview] = useState({ id: null, open: false });

  const openArchitecture = useCallback((id) => setArch({ id, open: true }), []);
  const openPreview = useCallback((id) => setPreview({ id, open: true }), []);
  const closeArchitecture = useCallback(() => setArch((a) => ({ ...a, open: false })), []);
  const closePreview = useCallback(() => setPreview((p) => ({ ...p, open: false })), []);

  // featured drawings sit on top of the set
  const ordered = [...projects.filter((p) => p.featured), ...projects.filter((p) => !p.featured)];
  const deck = ordered.filter((p) => inFilter(p, filter));
  const counts = Object.fromEntries(FILTERS.map((f) => [f.id, projects.filter((p) => inFilter(p, f.id)).length]));
  const last = deck.length - 1;
  const idx = Math.min(cur, Math.max(0, last));
  const go = useCallback((i) => setCur(Math.max(0, Math.min(last, i))), [last]);
  const orderedRef = useRef(ordered);
  orderedRef.current = ordered;

  // Command palette "Inspect … Architecture": show every sheet, bring that one to the front, open the dialog.
  useEffect(() => {
    const onOpen = (e) => {
      const id = e.detail?.id;
      if (!projectArchitecture[id]) return;
      setFilter('all');
      setCur(Math.max(0, orderedRef.current.findIndex((p) => p.id === id)));
      setArch({ id, open: true });
    };
    window.addEventListener(OPEN_ARCHITECTURE_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_ARCHITECTURE_EVENT, onOpen);
  }, []);

  /* ----- drag / flick the set (pointer), trackpad swipe (horizontal wheel), keys ----- */
  const drag = useRef(null);
  const onDown = (e) => {
    if (e.button !== 0 || e.target.closest('a, button')) return;
    drag.current = { x: e.clientX, t: performance.now(), v: 0, moved: false, id: e.pointerId };
  };
  const onMove = (e) => {
    const g = drag.current;
    if (!g) return;
    let dx = e.clientX - g.x;
    if (!g.moved && Math.abs(dx) < 6) return;
    if (!g.moved) {
      g.moved = true;
      deckRef.current.setPointerCapture(g.id);
      deckRef.current.classList.add('is-dragging');
    }
    if ((idx === 0 && dx > 0) || (idx === last && dx < 0)) dx *= 0.35; // rubber band at the ends
    const t = performance.now();
    g.v = (dx - (g.dx || 0)) / Math.max(1, t - g.t);
    g.t = t;
    g.dx = dx;
    deckRef.current.style.setProperty('--drag', `${dx}px`);
    deckRef.current.style.setProperty('--drag-r', `${dx * 0.012}deg`);
  };
  const onUp = () => {
    const g = drag.current;
    drag.current = null;
    if (!g?.moved) return;
    const el = deckRef.current;
    el.classList.remove('is-dragging');
    el.style.setProperty('--drag', '0px');
    el.style.setProperty('--drag-r', '0deg');
    if (g.dx < -80 || g.v < -0.5) go(idx + 1);
    else if (g.dx > 80 || g.v > 0.5) go(idx - 1);
    // swallow the click that ends a drag so it does not pick a sheet
    const stop = (ev) => ev.stopPropagation();
    el.addEventListener('click', stop, { capture: true, once: true });
    setTimeout(() => el.removeEventListener('click', stop, { capture: true }), 0);
  };
  const onKey = (e) => {
    const map = { ArrowRight: idx + 1, ArrowLeft: idx - 1, Home: 0, End: last };
    if (!(e.key in map) || e.target.closest('a, button')) return;
    e.preventDefault();
    go(map[e.key]);
  };
  useEffect(() => {
    const el = deckRef.current;
    let lock = 0;
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) < 12 || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return; // vertical scrolling stays with the page
      e.preventDefault();
      const now = performance.now();
      if (now < lock) return;
      lock = now + 450;
      setCur((c) => Math.max(0, Math.min(last, c + Math.sign(e.deltaX))));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [last]);

  /* ----- front sheet tilts toward the cursor, with a moving glare ----- */
  const onHover = (e) => {
    if (drag.current?.moved) return;
    const sheet = e.target.closest?.('.pj__sheet.is-on');
    const tilt = deckRef.current.querySelector('.pj__sheet.is-on .pj__tilt');
    if (!tilt) return;
    if (!sheet) return tilt.style.removeProperty('--rx'), tilt.style.removeProperty('--ry');
    const r = sheet.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    tilt.style.setProperty('--rx', `${(0.5 - py) * 5}deg`);
    tilt.style.setProperty('--ry', `${(px - 0.5) * 6}deg`);
    tilt.style.setProperty('--gx', `${px * 100}%`);
    tilt.style.setProperty('--gy', `${py * 100}%`);
  };
  const onLeave = () => {
    const tilt = deckRef.current.querySelector('.pj__sheet.is-on .pj__tilt');
    tilt?.style.removeProperty('--rx');
    tilt?.style.removeProperty('--ry');
    setPeek(null);
  };

  /* ----- heading + chest entrance, cursor lens (same as the other sheets) ----- */
  useLayoutEffect(() => {
    const el = root.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const q = gsap.utils.selector(el);
    const setX = gsap.quickTo(el, '--mx', { duration: 0.5, ease: 'power3' });
    const setY = gsap.quickTo(el, '--my', { duration: 0.5, ease: 'power3' });
    const onPointer = (e) => {
      const r = el.getBoundingClientRect();
      setX(e.clientX - r.left);
      setY(e.clientY - r.top);
    };
    el.addEventListener('pointermove', onPointer);
    const ctx = gsap.context(() => {
      gsap
        .timeline({ scrollTrigger: { trigger: q('.ab__head')[0], start: 'top 80%', toggleActions: 'play none none none' } })
        .from(q('.ab__char'), { yPercent: 110, duration: 0.9, ease: 'expo.out', stagger: 0.05 })
        .fromTo(q('.ab__outline text'), { strokeDashoffset: 1000, fillOpacity: 0 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, 0.2)
        .to(q('.ab__outline text'), { fillOpacity: 0.12, duration: 0.5 }, 1.6)
        .from(q('.ab__meta > *, .pj__filter'), { autoAlpha: 0, x: -12, duration: 0.6, stagger: 0.08 }, 0.1)
        .from(q('.ab__rule'), { scaleX: 0, transformOrigin: '0 50%', duration: 1.2, ease: 'power3.inOut' }, 0.2);
      // the drawing set slides out of the chest
      gsap
        .timeline({ scrollTrigger: { trigger: q('.pj__chest')[0], start: 'top 80%', toggleActions: 'play none none none' } })
        .fromTo(q('.pj__chest'), { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power3.inOut', clearProps: 'clipPath' })
        .from(q('.pj__deck'), { y: 70, autoAlpha: 0, duration: 0.9, ease: 'expo.out' }, 0.45)
        .from(q('.pj__tab'), { autoAlpha: 0, y: -10, duration: 0.4, stagger: 0.06 }, 0.5);
    }, el);
    return () => {
      el.removeEventListener('pointermove', onPointer);
      ctx.revert();
    };
  }, []);

  const archProject = projects.find((p) => p.id === arch.id);
  const previewProject = projects.find((p) => p.id === preview.id);
  const PreviewDialog = previewProject && PREVIEWS[previewProject.preview]?.Dialog;
  const front = deck[idx];

  return (
    <section id="projects" aria-labelledby="projects-title" className="ab pj" ref={root}>
      <HalftoneFigure kind="iso" />
      <div className="ab__wrap">
        <header className="ab__head">
          <div className="ab__meta">
            <span>// 05 — PROJECTS</span>
            <span>SHEET 05 / 06</span>
            <span>
              {projects.length} DRAWINGS · {projects.filter((p) => p.featured).length} FEATURED
            </span>
          </div>
          <h2 id="projects-title" className="ab__title">
            <span className="ab__line" aria-hidden="true">
              {[...'PROJECTS'].map((c, i) => (
                <span key={i} className="ab__char">
                  {c}
                </span>
              ))}
            </span>
            <svg className="ab__outline" viewBox="0 0 640 96" aria-hidden="true">
              <text x="3" y="84" textLength="630" lengthAdjust="spacingAndGlyphs">
                THE DRAWING SET
              </text>
            </svg>
            <span className="sr-only">Projects</span>
          </h2>
          <div className="ab__rule" aria-hidden="true" />
          <ToggleGroup
            type="single"
            value={filter}
            onValueChange={(v) => {
              if (!v) return;
              setFilter(v);
              setCur(0);
            }}
            aria-label="Filter projects"
            className="pj__filter"
          >
            {FILTERS.map((f) => (
              <ToggleGroupItem key={f.id} value={f.id} className="pj__filter-item">
                {f.label}
                <span className="pj__count" aria-label={`${counts[f.id]} projects`}>
                  {counts[f.id]}
                </span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </header>

        <section className="ab__panel pj__chest" aria-label="Project drawing set">
          <i className="ab__corner ab__corner--tl" aria-hidden="true" />
          <i className="ab__corner ab__corner--tr" aria-hidden="true" />
          <i className="ab__corner ab__corner--bl" aria-hidden="true" />
          <i className="ab__corner ab__corner--br" aria-hidden="true" />
          <header className="ab__bar">
            <span>DRAWING SET — PLAN CHEST</span>
            <span className="ab__bar-meta">DRAG · CLICK · ← →</span>
          </header>

          {/* drawer index: hover lifts a sheet, click pulls it out */}
          <div className="pj__tabs" role="group" aria-label="Choose a drawing" onPointerLeave={() => setPeek(null)}>
            {deck.map((p, i) => (
              <button
                key={p.id}
                type="button"
                className={`pj__tab ${i === idx ? 'is-on' : ''}`}
                aria-pressed={i === idx}
                onClick={() => go(i)}
                onPointerEnter={() => setPeek(i)}
                onFocus={() => setPeek(i)}
                onBlur={() => setPeek(null)}
              >
                <b>{pad(ordered.indexOf(p) + 1)}</b>
                <span>{shortTitle(p.title)}</span>
              </button>
            ))}
          </div>

          <div
            ref={deckRef}
            className="pj__deck"
            tabIndex={0}
            role="region"
            aria-roledescription="carousel"
            aria-label={front ? `Drawing ${idx + 1} of ${deck.length}: ${front.title}. Use left and right arrow keys to change.` : 'No drawings'}
            onPointerDown={onDown}
            onPointerMove={(e) => {
              onMove(e);
              onHover(e);
            }}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onPointerLeave={onLeave}
            onKeyDown={onKey}
          >
            {deck.map((p, i) => (
              <Sheet
                key={p.id}
                project={p}
                n={ordered.indexOf(p) + 1}
                total={projects.length}
                d={i - idx}
                peek={peek === i}
                onPick={() => go(i)}
                onPreview={openPreview}
                onArchitecture={openArchitecture}
              />
            ))}
            {deck.length === 0 && <p className="pj__empty">No projects in this category yet.</p>}
          </div>

          <footer className="pj__nav">
            <button type="button" className="pj__btn" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label="Previous drawing">
              <ArrowLeft aria-hidden="true" /> Prev
            </button>
            <div className="pj__progress" aria-hidden="true">
              <span>
                SHEET {pad(idx + 1)} / {pad(deck.length)}
              </span>
              <span className="pj__dots">
                {deck.map((p, i) => (
                  <i key={p.id} className={i === idx ? 'is-on' : i < idx ? 'is-past' : ''} />
                ))}
              </span>
            </div>
            <button type="button" className="pj__btn" onClick={() => go(idx + 1)} disabled={idx === last} aria-label="Next drawing">
              Next <ArrowRight aria-hidden="true" />
            </button>
          </footer>
          <p className="sr-only" aria-live="polite">
            {front ? `Showing ${front.title}, drawing ${idx + 1} of ${deck.length}` : ''}
          </p>
        </section>
      </div>

      {archProject && <ArchitectureModal open={arch.open} onClose={closeArchitecture} project={archProject} data={projectArchitecture[archProject.id]} />}
      {PreviewDialog && <PreviewDialog open={preview.open} onClose={closePreview} project={previewProject} />}
    </section>
  );
}

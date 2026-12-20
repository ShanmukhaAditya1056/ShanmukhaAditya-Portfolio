import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import projects from '../../../../shared/projects.json';
import { CASE_STUDY_PATH } from '../../data/caseStudies.js';
import { CATS, SHORT, TOOLKIT, TOTAL, levelOf, skillGroups, usedIn } from './skillsData.js';
import EvidenceLink from './Evidence.jsx';
import { Link } from '../../lib/router.jsx';
import './SkillsPegboard.css';

gsap.registerPlugin(Draggable);

/*
 * Skills: the workshop wall next to the desk. Each skill is a tag hanging on a hook in its group's zone; the
 * creative toolkit is a cabinet of drawers underneath. Four interactions, each switchable for comparison with
 * `?peg=drag,breeze,spotlight,drawers` (all on without the parameter):
 *   drag       pull a tag off its hook (GSAP Draggable); drop it on the label card to read it, or let go and it
 *              springs back and swings
 *   breeze     tags sway as the cursor or a finger passes, and settle with a swing
 *   spotlight  a shelf of the projects; hover or tap one and the tags it used light up
 *   drawers    tools pop out of an opened drawer as cards that flip to show where they run
 */

const FEATURES = ['drag', 'breeze', 'spotlight', 'drawers'];
function readFeatures() {
  if (typeof window === 'undefined') return new Set(FEATURES);
  const p = new URLSearchParams(window.location.search).get('peg');
  return new Set(p ? p.split(',').filter((f) => FEATURES.includes(f)) : FEATURES);
}
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const tone = (group) => SHORT[group].toLowerCase();
const DRAWERS = CATS.filter((c) => c !== 'All');
const SKILLS = skillGroups.flatMap((g) => g.skills);
const TILT = [-4, 3, -2, 5, -3, 2, -5];

/** The skills each project used, from the same evidence as the label card (case study links and stacks). */
const PROJECT_SKILLS = Object.fromEntries(
  projects.map((p) => {
    const path = CASE_STUDY_PATH[p.id];
    return [p.id, SKILLS.filter((s) => usedIn(s).some((u) => u.where === p.title || u.arch === p.id || (path && u.to?.split('#')[0] === path)))];
  })
);
const shortTitle = (t) => t.split(/\s[—–-]\s/)[0];

function ToolLink({ t, className }) {
  const body = (
    <>
      <span>{t.where}</span>
      <ArrowUpRight aria-hidden="true" />
    </>
  );
  return t.to ? (
    <Link to={t.to} className={className}>
      {body}
    </Link>
  ) : (
    <a href={t.href} className={className}>
      {body}
    </a>
  );
}

/** A tool popped out of its drawer: the front names it, the back says where it runs on this site. */
function ToolCard({ t }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <li className={`pb__tcard${flipped ? ' is-flipped' : ''}`}>
      <div className="pb__tcard-in">
        <button type="button" className="pb__tface pb__tface--front" onClick={() => setFlipped(true)} aria-hidden={flipped} tabIndex={flipped ? -1 : 0}>
          <b>{t.name}</b>
          <span className="pb__tflip">tap to flip</span>
        </button>
        <div className="pb__tface pb__tface--back" aria-hidden={!flipped}>
          <span className="pb__tcat">Runs in</span>
          <ToolLink t={t} className="pb__link" />
          <button type="button" className="pb__tback" onClick={() => setFlipped(false)} tabIndex={flipped ? 0 : -1} aria-label={`Flip ${t.name} back`}>
            <RotateCcw aria-hidden="true" />
          </button>
        </div>
      </div>
    </li>
  );
}

export default function SkillsPegboard() {
  const root = useRef(null);
  const [features] = useState(readFeatures);
  const has = (f) => features.has(f);
  // dragging is for mouse and pen; on touch screens a drag would fight the page scroll
  const [canDrag] = useState(() => has('drag') && !reduced() && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const [picked, setPicked] = useState(null);
  const [drawer, setDrawer] = useState(null);
  const [pinned, setPinned] = useState(null); // a project, from the shelf
  const [peek, setPeek] = useState(null); // the project under the cursor
  const lit = has('spotlight') ? (peek ?? pinned) : null;
  const litSkills = lit ? PROJECT_SKILLS[lit] : null;

  const group = picked && skillGroups.find((g) => g.skills.includes(picked));
  const uses = picked ? usedIn(picked) : [];
  const project = !picked && pinned && projects.find((p) => p.id === pinned);

  const pick = (s) => {
    setPicked(s);
    // phones: the label card is under the board, bring it into view
    if (window.matchMedia('(max-width: 899px)').matches)
      requestAnimationFrame(() => root.current?.querySelector('.pb__note')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  };

  // a tag swings on its hook from a push and settles like a real one (the tag itself; breeze moves its wrapper)
  const swing = (el, push = 12) => !reduced() && gsap.fromTo(el, { rotation: push }, { rotation: 0, duration: 1.6, ease: 'elastic.out(1, 0.25)' });

  /* ---------- breeze: tags near the cursor (or a finger) sway with its speed ---------- */
  useEffect(() => {
    if (!has('breeze') || reduced()) return undefined;
    const board = root.current.querySelector('.pb__board');
    const sways = [...board.querySelectorAll('.pb__sway')];
    const to = sways.map((el) => gsap.quickTo(el, 'rotation', { duration: 1.1, ease: 'elastic.out(1, 0.3)' }));
    const settle = sways.map(() => 0);
    let last = null;
    let raf = 0;
    const gust = (x, y) => {
      if (last) {
        const vx = x - last.x;
        sways.forEach((el, i) => {
          const r = el.getBoundingClientRect();
          const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
          if (d > 150 || Math.abs(vx) < 1) return;
          to[i](gsap.utils.clamp(-16, 16, vx * 0.8 * (1 - d / 150)));
          clearTimeout(settle[i]);
          settle[i] = setTimeout(() => to[i](0), 140);
        });
      }
      last = { x, y };
    };
    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => gust(e.clientX, e.clientY));
    };
    const onTouch = (e) => {
      const t = e.touches[0];
      if (t) gust(t.clientX, t.clientY);
    };
    const reset = () => (last = null);
    board.addEventListener('pointermove', onMove);
    board.addEventListener('pointerleave', reset);
    board.addEventListener('touchstart', reset, { passive: true });
    board.addEventListener('touchmove', onTouch, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      settle.forEach(clearTimeout);
      board.removeEventListener('pointermove', onMove);
      board.removeEventListener('pointerleave', reset);
      board.removeEventListener('touchstart', reset);
      board.removeEventListener('touchmove', onTouch);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- set up once

  /* ---------- drag: pull a tag off the wall and drop it on the label card ---------- */
  useEffect(() => {
    if (!canDrag) return undefined;
    const note = root.current.querySelector('.pb__note');
    const drags = [...root.current.querySelectorAll('.pb__tag')].map((tag) => {
      const peg = tag.closest('.pb__peg');
      return Draggable.create(tag, {
        type: 'x,y',
        dragClickables: true,
        minimumMovement: 6,
        bounds: root.current,
        onPress() {
          peg.classList.add('is-held');
        },
        onDrag() {
          note.classList.toggle('is-target', this.hitTest(note, '15%'));
          gsap.to(tag, { rotation: gsap.utils.clamp(-28, 28, this.deltaX * 2.5), duration: 0.35, overwrite: 'auto' });
        },
        onRelease() {
          if (!this.isDragging) peg.classList.remove('is-held');
        },
        onDragEnd() {
          const dropped = this.hitTest(note, '15%');
          note.classList.remove('is-target');
          if (dropped) pick(tag.dataset.skill);
          gsap.to(tag, {
            x: 0,
            y: 0,
            rotation: 0,
            duration: 0.7,
            ease: 'back.out(1.4)',
            onComplete: () => {
              peg.classList.remove('is-held');
              swing(tag, 14);
            },
          });
        },
      })[0];
    });
    return () => drags.forEach((d) => d.kill());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- set up once

  /* ---------- spotlight: the lit tags swing once when their project is chosen ---------- */
  useEffect(() => {
    if (!litSkills) return;
    root.current.querySelectorAll('.pb__tag').forEach((el) => litSkills.includes(el.dataset.skill) && swing(el, 10));
  }, [lit]); // eslint-disable-line react-hooks/exhaustive-deps -- only when the project changes

  /* ---------- drawers: the tools pop out of the opened drawer ---------- */
  useLayoutEffect(() => {
    if (!drawer || !has('drawers') || reduced()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.pb__tcard', { y: -36, scale: 0.7, opacity: 0, rotation: () => gsap.utils.random(-14, 14), duration: 0.55, stagger: 0.07, ease: 'back.out(1.8)' });
    }, root.current.querySelector('.pb__tray'));
    return () => ctx.revert();
  }, [drawer]); // eslint-disable-line react-hooks/exhaustive-deps -- per drawer

  const pinProject = (id) => {
    setPinned((p) => (p === id ? null : id));
    setPicked(null);
  };

  return (
    <section id="skills" aria-labelledby="skills-title" className={`pb${has('breeze') ? ' pb--breeze' : ''}${canDrag ? ' pb--drag' : ''}`} ref={root}>
      <div className="pb__wrap">
        <header className="pb__head">
          <p className="pb__eyebrow">Skills</p>
          <h2 id="skills-title" className="pb__title">
            The workshop wall.
          </h2>
          <p className="pb__lead">
            {TOTAL} skills hanging on the board, {TOOLKIT.length} creative tools in the drawers. {canDrag ? 'Pull a tag off its hook, or click it,' : 'Tap a tag'} to see where I used it. Dashed tags are ones I have used in projects or am still learning.
          </p>
        </header>

        {has('spotlight') && (
          <div className="pb__shelf">
            <p className="pb__shelf-k">Projects shelf · pick one to light up what it was built with</p>
            <ul className="pb__boxes">
              {projects.map((p, i) => (
                <li key={p.id} className="pb__box-wrap" style={{ '--r': `${[-2, 1.5, -1, 2, -1.5][i % 5]}deg` }}>
                  <button
                    type="button"
                    className={`pb__box${pinned === p.id ? ' is-on' : ''}`}
                    onClick={() => pinProject(p.id)}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setPeek(p.id)}
                    onPointerLeave={() => setPeek(null)}
                    onFocus={() => setPeek(p.id)}
                    onBlur={() => setPeek(null)}
                    aria-pressed={pinned === p.id}
                  >
                    <b>{shortTitle(p.title)}</b>
                    <span>{PROJECT_SKILLS[p.id].length} skills on the wall</span>
                  </button>
                </li>
              ))}
            </ul>
            <span className="pb__plank" aria-hidden="true" />
          </div>
        )}

        <div className="pb__room">
          <div className="pb__board" data-tour="skills">
            {skillGroups.map((g) => (
              <div key={g.title} className={`pb__zone pb__zone--${tone(g.title)}`} role="group" aria-label={g.title}>
                <p className="pb__label">
                  {SHORT[g.title]} <span>{g.skills.length}</span>
                </p>
                <ul className="pb__tags">
                  {g.skills.map((s, i) => {
                    const state = litSkills ? (litSkills.includes(s) ? ' is-lit' : ' is-dim') : '';
                    return (
                      <li key={s} className="pb__peg" style={{ '--r': `${TILT[i % TILT.length]}deg` }}>
                        <span className="pb__hook" aria-hidden="true" />
                        <span className="pb__sway" data-skill={s}>
                          <button type="button" data-skill={s} className={`pb__tag${picked === s ? ' is-on' : ''}${state}${levelOf(s) ? ' is-light' : ''}`} title={levelOf(s) || undefined} onClick={() => pick(s)} aria-pressed={picked === s}>
                            <span className="pb__eyelet" aria-hidden="true" />
                            {s}
                          </button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          <aside className={`pb__note${picked || project ? ' is-on' : ''}`} aria-live="polite">
            {picked ? (
              <>
                <p className={`pb__k pb__k--${tone(group.title)}`}>{SHORT[group.title]}</p>
                <h3 className="pb__h">{picked}</h3>
                {levelOf(picked) && <p className="pb__level">{levelOf(picked)}</p>}
                {uses.length ? (
                  <ul className="pb__uses">
                    {uses.map((u, i) => (
                      <li key={i}>
                        <EvidenceLink item={u} className="pb__link" showSkill={false} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="pb__blurb">{group.blurb}</p>
                )}
              </>
            ) : project ? (
              <>
                <p className="pb__k">Project</p>
                <h3 className="pb__h">{shortTitle(project.title)}</h3>
                <p className="pb__blurb">Built with {PROJECT_SKILLS[project.id].join(', ')}.</p>
                <p className="pb__uses">
                  {CASE_STUDY_PATH[project.id] ? (
                    <Link to={CASE_STUDY_PATH[project.id]} className="pb__link">
                      Read the case study
                    </Link>
                  ) : (
                    <a href="#projects" className="pb__link">
                      See it in Projects
                    </a>
                  )}
                </p>
              </>
            ) : (
              <>
                <p className="pb__k">Workshop rule</p>
                <p className="pb__blurb">
                  {canDrag ? 'Every tag on this wall comes off. Drag one here, or click it, to see the projects and work it was used in.' : 'Every tag on this wall comes off. Pick one to see the projects and work it was used in.'}
                </p>
              </>
            )}
          </aside>
        </div>

        <div className="pb__cabinet">
          <div className="pb__drawers" role="group" aria-label="Creative toolkit drawers">
            {DRAWERS.map((c) => {
              const n = TOOLKIT.filter((t) => t.cat === c).length;
              return (
                <button key={c} type="button" className={`pb__drawer${drawer === c ? ' is-open' : ''}`} onClick={() => setDrawer((d) => (d === c ? null : c))} aria-expanded={drawer === c} aria-controls="pb-tray">
                  <span className="pb__card-label">
                    {c} <span>{n}</span>
                  </span>
                  <span className="pb__handle" aria-hidden="true" />
                </button>
              );
            })}
          </div>
          <div id="pb-tray" className={`pb__tray${drawer ? ' is-open' : ''}`}>
            <div className="pb__tray-in">
              {drawer && (
                <ul className={has('drawers') ? 'pb__tcards' : 'pb__tools'} aria-label={`${drawer} tools`}>
                  {TOOLKIT.filter((t) => t.cat === drawer).map((t) =>
                    has('drawers') ? (
                      <ToolCard key={t.name} t={t} />
                    ) : (
                      <li key={t.name}>
                        <b className="pb__tool-name">{t.name}</b>
                        <ToolLink t={t} className="pb__link" />
                      </li>
                    )
                  )}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

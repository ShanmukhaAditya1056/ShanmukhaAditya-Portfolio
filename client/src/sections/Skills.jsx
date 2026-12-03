import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { animate as anime, stagger as aStagger } from 'animejs';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import SpotlightCard from '../components/reactbits/SpotlightCard.jsx';
import { ToggleGroup, ToggleGroupItem } from '../components/ui/toggle-group.jsx';
import { LogoMark } from '../components/Logo.jsx';
import { OPEN_ARCHITECTURE_EVENT } from '../components/CommandPalette.jsx';
import { skillGroups } from '../data/profile.js';
import { Link } from '../lib/router.jsx';
import './About.css'; // shared blueprint sheet styles (panels, heading)
import './Skills.css';
import HalftoneFigure from '../components/HalftoneFigure.jsx';

gsap.registerPlugin(ScrollTrigger);

/**
 * Where each skill shows up in the repository's own content (projects.json stacks,
 * projectArchitectureData.js, experienceData.js). Kinds: case study page, architecture dialog, timeline.
 */
const EVIDENCE = {
  Frontend: [
    { skill: 'React.js', where: 'MuleGraph AI graph canvas', to: '/projects/mulegraph-ai' },
    { skill: 'Tailwind CSS', where: 'DevTrack dashboard', to: '/projects/devtrack' },
    { skill: 'React.js', where: 'Library System client with Axios interceptor', arch: 'multi-college-library' },
  ],
  'Backend & APIs': [
    { skill: 'JWT & RBAC Auth', where: 'MuleGraph AI investigator / analyst / admin roles', to: '/projects/mulegraph-ai#decision' },
    { skill: 'Axios Interceptors', where: 'Library System silent token rotation', arch: 'multi-college-library' },
    { skill: 'MongoDB', where: 'MuleGraph AI $graphLookup cycle detection', to: '/projects/mulegraph-ai#decision' },
  ],
  'Cybersecurity & Tools': [
    { skill: 'Wireshark', where: 'Packet-capture analysis at CareCs', href: '#experience' },
    { skill: 'Network Traffic Analysis', where: 'CareCs cybersecurity internship', href: '#experience' },
    { skill: 'Linux (Kali/Ubuntu)', where: 'Kali Linux tooling during the CareCs internship', href: '#experience' },
  ],
};

/** The creative-development toolkit; every entry links to where it runs in this portfolio. */
const TOOLKIT = [
  { name: 'Three.js', cat: '3D', where: 'Network sculpture', to: '/playground#exp-card-network' },
  { name: 'React Three Fiber', cat: '3D', where: 'Network sculpture', to: '/playground#exp-card-network' },
  { name: 'Spline', cat: '3D', where: 'Desktop sculpture', to: '/playground#exp-card-sculpture' },
  { name: 'Babylon.js', cat: '3D', where: '3D project gallery', to: '/gallery' },
  { name: 'WebGL', cat: 'Graphics', where: 'Hero blueprint grid', href: '#home' },
  { name: 'GLSL Shaders', cat: 'Graphics', where: 'Intro ink signature', href: '#home' },
  { name: 'OGL', cat: 'Graphics', where: 'Hero grid · intro ink', href: '#home' },
  { name: 'PixiJS', cat: 'Graphics', where: 'Library transfer simulator', href: '#projects' },
  { name: 'GSAP', cat: 'Motion', where: 'Intro curtain · hero timeline', href: '#home' },
  { name: 'Motion', cat: 'Motion', where: 'Clearance ID springs', href: '#about' },
  { name: 'Anime.js', cat: 'Motion', where: 'Evidence counters', href: '#about' },
  { name: 'Theatre.js', cat: 'Motion', where: 'Sculpture camera sequence', to: '/playground#exp-card-network' },
  { name: 'Lenis', cat: 'Motion', where: 'Case-study smooth scroll', to: '/projects/mulegraph-ai' },
  { name: 'Lottie', cat: 'Motion', where: 'Contact success check', href: '#contact' },
  { name: 'React Bits', cat: 'UI', where: 'Spotlight panels', href: '#about' },
  { name: 'Aceternity UI', cat: 'UI', where: 'Tracing beam · animated beams', href: '#about' },
  { name: 'Magic UI', cat: 'UI', where: 'Border beam · circuit pulses', href: '#skills' },
  { name: 'shadcn/ui', cat: 'UI', where: 'Tabs · toggle groups · dialogs', href: '#about' },
];
const CATS = ['All', '3D', 'Graphics', 'Motion', 'UI'];

const SHORT = { Frontend: 'FRONTEND', 'Backend & APIs': 'BACKEND', 'Cybersecurity & Tools': 'SECURITY' };
const TOTAL = skillGroups.reduce((n, g) => n + g.skills.length, 0);

/* ---------- circuit geometry (viewBox 1200 × 720) ---------- */
const VIEW = { x: -8, y: -4.8, w: 1216, h: 729.6 }; // 1200 × 720 drawing + a margin so edge strokes aren't clipped (5:3)
const NODE_H = 40;
const SIDE_W = 244; // fits the longest side label at 16px mono
const CORE = { x: 600, y: 280, w: 190, h: 140 };
const CHIPS = {
  Frontend: { x: 380, y: 280, w: 150, h: 220, side: 'left' },
  'Backend & APIs': { x: 820, y: 280, w: 150, h: 220, side: 'right' },
  'Cybersecurity & Tools': { x: 600, y: 520, w: 280, h: 70, side: 'bottom' },
};
/** Click-to-zoom framing per system (same 5:3 aspect as the full drawing). */
const ZOOM = {
  Frontend: { x: -20, y: 40, w: 800, h: 480 },
  'Backend & APIs': { x: 420, y: 40, w: 800, h: 480 },
  'Cybersecurity & Tools': { x: 120, y: 150, w: 960, h: 576 },
};

function useCircuit() {
  return useMemo(() => {
    const nodes = [];
    const traces = []; // { d, group, skill }
    for (const g of skillGroups) {
      const c = CHIPS[g.title];
      const n = g.skills.length;
      g.skills.forEach((skill, i) => {
        if (c.side === 'bottom') {
          const span = 900;
          const nx = 600 - span / 2 + (span / (n - 1)) * i;
          const ny = 670;
          const pinX = c.x - c.w / 2 + ((i + 1) * c.w) / (n + 1);
          const jy = 610 + Math.abs(i - (n - 1) / 2) * 8;
          nodes.push({ skill, group: g.title, x: nx, y: ny, w: Math.max(140, skill.length * 9.8 + 28) });
          traces.push({ group: g.title, skill, d: `M${nx} ${ny - NODE_H / 2} V${jy} H${pinX} V${c.y + c.h / 2}` });
        } else {
          const left = c.side === 'left';
          const nx = left ? SIDE_W / 2 : 1200 - SIDE_W / 2;
          const ny = 60 + (420 / (n - 1)) * i;
          const pinY = c.y - c.h / 2 + ((i + 1) * c.h) / (n + 1);
          const jx = left ? 258 + i * 6 : 942 - i * 6;
          const edge = left ? SIDE_W : 1200 - SIDE_W;
          const chipEdge = left ? c.x - c.w / 2 : c.x + c.w / 2;
          nodes.push({ skill, group: g.title, x: nx, y: ny, w: SIDE_W });
          traces.push({ group: g.title, skill, d: `M${edge} ${ny} H${jx} V${pinY} H${chipEdge}` });
        }
      });
      // chip → core bus (three parallel lines)
      for (const o of [-24, 0, 24]) {
        let d;
        if (c.side === 'left') d = `M${c.x + c.w / 2} ${c.y + o} H${CORE.x - CORE.w / 2}`;
        else if (c.side === 'right') d = `M${c.x - c.w / 2} ${c.y + o} H${CORE.x + CORE.w / 2}`;
        else d = `M${c.x + o} ${c.y - c.h / 2} V${CORE.y + CORE.h / 2}`;
        traces.push({ group: g.title, skill: null, d, bus: true });
      }
    }
    return { nodes, traces };
  }, []);
}

function EvidenceLink({ item }) {
  const text = (
    <>
      <b>{item.skill}</b>
      <span> → {item.where}</span>
      <ArrowUpRight aria-hidden="true" />
    </>
  );
  if (item.to)
    return (
      <Link to={item.to} className="sk__ev">
        {text}
      </Link>
    );
  if (item.href)
    return (
      <a href={item.href} className="sk__ev">
        {text}
      </a>
    );
  return (
    <button type="button" aria-haspopup="dialog" className="sk__ev" onClick={() => window.dispatchEvent(new CustomEvent(OPEN_ARCHITECTURE_EVENT, { detail: { id: item.arch } }))}>
      {text}
      <span className="sr-only"> (opens the architecture dialog)</span>
    </button>
  );
}

function Panel({ code, title, meta, className = '', children }) {
  return (
    <SpotlightCard as="section" className={`ab__panel sk__panel ${className}`} aria-label={title}>
      <i className="ab__corner ab__corner--tl" aria-hidden="true" />
      <i className="ab__corner ab__corner--tr" aria-hidden="true" />
      <i className="ab__corner ab__corner--bl" aria-hidden="true" />
      <i className="ab__corner ab__corner--br" aria-hidden="true" />
      <header className="ab__bar">
        <span>
          {code} — {title}
        </span>
        {meta && <span className="ab__bar-meta">{meta}</span>}
      </header>
      <div className="ab__panel-body">{children}</div>
    </SpotlightCard>
  );
}

/**
 * Schematic A: every skill is a component wired to its group chip, every chip to the core.
 * Hover inspects; click a chip or skill to zoom into its system; drag to pan while zoomed;
 * Esc, the zoom-out button, a click on empty board or on the same chip again zooms back out.
 */
function Circuit({ selected, onSelect }) {
  const { nodes, traces } = useCircuit();
  const svg = useRef(null);
  const view = useRef({ ...VIEW });
  const drag = useRef(null);
  const panned = useRef(false); // true right after a pan, so the click that ends it is ignored
  const [zoom, setZoom] = useState(null); // group title or null
  const isOn = (t) => selected && t.group === selected.group && (t.bus || !selected.skill || t.skill === selected.skill);

  const apply = () => {
    const v = view.current;
    svg.current?.setAttribute('viewBox', `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.w.toFixed(1)} ${v.h.toFixed(1)}`);
  };
  const zoomTo = (group) => {
    const target = group ? ZOOM[group] : VIEW;
    setZoom(group);
    gsap.killTweensOf(view.current);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      Object.assign(view.current, target);
      apply();
    } else gsap.to(view.current, { ...target, duration: 0.85, ease: 'power3.inOut', onUpdate: apply });
  };

  // Esc zooms back out
  useEffect(() => {
    if (!zoom) return undefined;
    const onKey = (e) => e.key === 'Escape' && zoomTo(null);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom]);
  useEffect(() => () => gsap.killTweensOf(view.current), []);

  // drag to pan (only while zoomed); a press without movement on empty board zooms out
  const onPointerDown = (e) => {
    panned.current = false;
    if (!zoom || e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, vx: view.current.x, vy: view.current.y, moved: false, onBoard: e.target === svg.current || e.target.closest('.sk__traces') };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    if (!d.moved) svg.current.setPointerCapture?.(e.pointerId);
    d.moved = true;
    panned.current = true;
    const k = view.current.w / svg.current.clientWidth; // screen px → drawing units
    const v = view.current;
    v.x = Math.min(VIEW.w - v.w + 40, Math.max(-40, d.vx - dx * k));
    v.y = Math.min(VIEW.h - v.h + 40, Math.max(-40, d.vy - dy * k));
    apply();
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved && d.onBoard) zoomTo(null);
  };
  // swallow the click that ends a pan, so it doesn't select / zoom
  const guard = (fn) => (e) => {
    if (panned.current) return;
    fn(e);
  };

  return (
    <div className={`sk__board ${zoom ? 'is-zoomed' : ''}`}>
      <div className="sk__hud" aria-live="polite">
        {zoom ? (
          <>
            <span>
              ZOOM {+(1200 / ZOOM[zoom].w).toFixed(2)}× · U{skillGroups.findIndex((g) => g.title === zoom) + 1} {SHORT[zoom]}
            </span>
            <span className="sk__hud-hint">DRAG TO PAN · ESC</span>
            <button type="button" className="sk__hud-btn" onClick={() => zoomTo(null)}>
              − Zoom out
            </button>
          </>
        ) : (
          <span className="sk__hud-hint">CLICK A CHIP OR PART TO ZOOM IN</span>
        )}
      </div>
      <svg
        ref={svg}
        className={`sk__circuit ${selected ? 'has-sel' : ''}`}
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
        role="group"
        aria-label="Skills circuit: choose a component to inspect it, click to zoom into its system"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (drag.current = null)}
      >
        {/* traces: base (draws in) + pulse (Magic UI-style beam) */}
        <g className="sk__traces" aria-hidden="true">
          {traces.map((t, i) => (
            <g key={i} className={`sk__trace ${isOn(t) ? 'is-on' : ''} ${zoom && t.group !== zoom ? 'is-far' : ''}`}>
              <path className="sk__base" d={t.d} pathLength="1" />
              <path className="sk__pulse" d={t.d} pathLength="100" style={{ animationDelay: `${(i * 0.37) % 3}s` }} />
              <circle className="sk__via" r="4" cx={t.d.match(/^M([\d.]+)/)[1]} cy={t.d.match(/^M[\d.]+ ([\d.]+)/)[1]} />
            </g>
          ))}
        </g>

        {/* core */}
        <g className="sk__core" aria-hidden="true">
          <rect x={CORE.x - CORE.w / 2} y={CORE.y - CORE.h / 2} width={CORE.w} height={CORE.h} />
          <rect className="sk__core-in" x={CORE.x - CORE.w / 2 + 10} y={CORE.y - CORE.h / 2 + 10} width={CORE.w - 20} height={CORE.h - 20} />
          <foreignObject x={CORE.x - 32} y={CORE.y - 50} width="64" height="64">
            <LogoMark size={64} tile={false} />
          </foreignObject>
          <text x={CORE.x} y={CORE.y + 42} textAnchor="middle" className="sk__chip-k">
            CORE · {TOTAL} PINS
          </text>
        </g>

        {/* group chips */}
        {skillGroups.map((g) => {
          const c = CHIPS[g.title];
          const on = selected?.group === g.title;
          const pins = [];
          const n = 6;
          for (let i = 1; i <= n; i++) {
            if (c.side === 'bottom') {
              const px = c.x - c.w / 2 + (i * c.w) / (n + 1);
              pins.push(`M${px} ${c.y - c.h / 2 - 8} V${c.y - c.h / 2} M${px} ${c.y + c.h / 2} V${c.y + c.h / 2 + 8}`);
            } else {
              const py = c.y - c.h / 2 + (i * c.h) / (n + 1);
              pins.push(`M${c.x - c.w / 2 - 8} ${py} H${c.x - c.w / 2} M${c.x + c.w / 2} ${py} H${c.x + c.w / 2 + 8}`);
            }
          }
          return (
            <g
              key={g.title}
              className={`sk__chip ${on ? 'is-on' : ''} ${zoom === g.title ? 'is-zoom' : ''} ${zoom && zoom !== g.title ? 'is-far' : ''}`}
              tabIndex={0}
              role="button"
              aria-pressed={zoom === g.title}
              aria-label={`${SHORT[g.title]} U${skillGroups.indexOf(g) + 1} · ${g.skills.length} PINS: ${g.title}, ${g.skills.length} skills. ${zoom === g.title ? 'Zoom out' : 'Zoom in'}`}
              onPointerEnter={() => onSelect({ group: g.title, skill: null })}
              onFocus={() => onSelect({ group: g.title, skill: null })}
              onClick={guard(() => zoomTo(zoom === g.title ? null : g.title))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  zoomTo(zoom === g.title ? null : g.title);
                }
              }}
            >
              <path className="sk__pins" d={pins.join(' ')} />
              <rect x={c.x - c.w / 2} y={c.y - c.h / 2} width={c.w} height={c.h} />
              <circle cx={c.x - c.w / 2 + 12} cy={c.y - c.h / 2 + 12} r="4" className="sk__notch" />
              <text x={c.x} y={c.y - 4} textAnchor="middle" className="sk__chip-t">
                {SHORT[g.title]}{' '}
              </text>
              <text x={c.x} y={c.y + 18} textAnchor="middle" className="sk__chip-k">
                U{skillGroups.indexOf(g) + 1} · {g.skills.length} PINS
              </text>
            </g>
          );
        })}

        {/* skill components */}
        {nodes.map((n) => {
          const on = selected?.skill === n.skill;
          return (
            <g
              key={n.skill}
              className={`sk__node ${on ? 'is-on' : ''} ${selected?.group === n.group ? 'in-group' : ''} ${zoom && zoom !== n.group ? 'is-far' : ''}`}
              tabIndex={0}
              role="button"
              aria-pressed={on}
              aria-label={`${n.skill} (${n.group})`}
              onPointerEnter={() => onSelect({ group: n.group, skill: n.skill })}
              onFocus={() => onSelect({ group: n.group, skill: n.skill })}
              onClick={guard(() => {
                onSelect({ group: n.group, skill: n.skill });
                if (zoom !== n.group) zoomTo(n.group);
              })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (zoom !== n.group) zoomTo(n.group);
                }
              }}
            >
              <rect x={n.x - n.w / 2} y={n.y - NODE_H / 2} width={n.w} height={NODE_H} />
              <text x={n.x} y={n.y + 5.5} textAnchor="middle">
                {n.skill}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function Inspector({ selected }) {
  const group = skillGroups.find((g) => g.title === selected.group);
  const all = EVIDENCE[group.title] ?? [];
  const own = selected.skill ? all.filter((e) => e.skill === selected.skill) : [];
  const list = own.length ? own : all;
  return (
    <div className="sk__inspect" aria-live="polite">
      <div className="sk__inspect-head">
        <span className="ab__k">Inspector // {SHORT[group.title]}</span>
        <h3>{selected.skill ?? group.title}</h3>
        <p>{group.blurb}</p>
      </div>
      <div>
        <span className="ab__k">{own.length ? 'Where I used it' : selected.skill ? `Used across ${group.title.toLowerCase()}` : 'Where I used it'}</span>
        <ul className="sk__evlist">
          {list.map((item, i) => (
            <li key={i}>
              <EvidenceLink item={item} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function Skills() {
  const root = useRef(null);
  const [selected, setSelected] = useState({ group: 'Frontend', skill: 'React.js' });
  const [cat, setCat] = useState('All');
  const [hover, setHover] = useState(null);
  const tools = cat === 'All' ? TOOLKIT : TOOLKIT.filter((t) => t.cat === cat);

  useLayoutEffect(() => {
    const el = root.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.classList.add('is-live');
      return undefined;
    }
    const q = gsap.utils.selector(el);
    const setX = gsap.quickTo(el, '--mx', { duration: 0.5, ease: 'power3' });
    const setY = gsap.quickTo(el, '--my', { duration: 0.5, ease: 'power3' });
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      setX(e.clientX - r.left);
      setY(e.clientY - r.top);
    };
    el.addEventListener('pointermove', onMove);

    const ctx = gsap.context(() => {
      gsap
        .timeline({ scrollTrigger: { trigger: q('.ab__head')[0], start: 'top 80%', toggleActions: 'play none none none' } })
        .from(q('.ab__char'), { yPercent: 110, duration: 0.9, ease: 'expo.out', stagger: 0.05 })
        .fromTo(q('.ab__outline text'), { strokeDashoffset: 1000, fillOpacity: 0 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, 0.2)
        .to(q('.ab__outline text'), { fillOpacity: 0.12, duration: 0.5 }, 1.6)
        .from(q('.ab__meta > *'), { autoAlpha: 0, x: -12, duration: 0.6, stagger: 0.08 }, 0.1)
        .from(q('.ab__rule'), { scaleX: 0, transformOrigin: '0 50%', duration: 1.2, ease: 'power3.inOut' }, 0.2);

      q('.sk__panel').forEach((p) => {
        gsap.fromTo(p, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power3.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: p, start: 'top 85%', toggleActions: 'play none none none' } });
      });

      // Circuit: components pop in, traces draw from each component to the core, then pulses go live
      gsap
        .timeline({ scrollTrigger: { trigger: q('.sk__circuit')[0], start: 'top 75%', toggleActions: 'play none none none' }, onComplete: () => el.classList.add('is-live') })
        .from(q('.sk__core, .sk__chip'), { autoAlpha: 0, scale: 0.6, transformOrigin: '50% 50%', duration: 0.6, ease: 'back.out(1.8)', stagger: 0.1 })
        .from(q('.sk__node'), { autoAlpha: 0, duration: 0.4, stagger: 0.03 }, 0.2)
        .fromTo(q('.sk__base'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', stagger: 0.015 }, 0.4);

      // Toolkit grid: Anime.js stagger rippling out from the centre of the 5 × 4 grid
      ScrollTrigger.create({
        trigger: q('.sk__tools')[0],
        start: 'top 80%',
        onEnter: (st) => !st.vars.fired && (st.vars.fired = true) && anime(q('.sk__tool-link'), { opacity: [0, 1], scale: [0.85, 1], duration: 700, ease: 'outExpo', delay: aStagger(45, { grid: [5, 4], from: 'center' }) }),
      });
    }, el);

    return () => {
      el.removeEventListener('pointermove', onMove);
      ctx.revert();
    };
  }, []);

  return (
    <section id="skills" aria-labelledby="skills-title" className="ab sk" ref={root}>
      <HalftoneFigure kind="chip" />
      <div className="ab__wrap">
        <header className="ab__head">
          <div className="ab__meta">
            <span>// 03 — SKILLS</span>
            <span>SHEET 03 / 06</span>
            <span>
              {skillGroups.length} SYSTEMS · {TOTAL} COMPONENTS · {TOOLKIT.length} INSTRUMENTS
            </span>
          </div>
          <h2 id="skills-title" className="ab__title">
            <span className="ab__line" aria-hidden="true">
              {[...'SKILLS'].map((c, i) => (
                <span key={i} className="ab__char">
                  {c}
                </span>
              ))}
            </span>
            <svg className="ab__outline" viewBox="0 0 600 96" aria-hidden="true">
              <text x="3" y="84" textLength="590" lengthAdjust="spacingAndGlyphs">
                THE TOOLKIT
              </text>
            </svg>
            <span className="sr-only">Skills</span>
          </h2>
          <div className="ab__rule" aria-hidden="true" />
        </header>

        <div className="sk__grid">
          {/* A — circuit schematic */}
          <Panel code="SCHEMATIC A" title="Stack circuit" meta="HOVER TO INSPECT · CLICK TO ZOOM" className="sk__panel--circuit">
            <div className="sk__circuit-wrap">
              <Circuit selected={selected} onSelect={setSelected} />
            </div>
            <Inspector selected={selected} />

            {/* Phones: the same data as stacked lists */}
            <div className="sk__mobile">
              {skillGroups.map((g) => (
                <div key={g.title} className="sk__mgroup">
                  <h3>
                    <span className="ab__k">{SHORT[g.title]}</span> {g.title}
                  </h3>
                  <p>{g.blurb}</p>
                  <ul className="ab__tags">
                    {g.skills.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                  <ul className="sk__evlist">
                    {(EVIDENCE[g.title] ?? []).map((item, i) => (
                      <li key={i}>
                        <EvidenceLink item={item} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Panel>

          {/* B — creative toolkit (shadcn/ui toggle group + Motion layout) */}
          <Panel code="INSTRUMENTS B" title="Creative dev toolkit" meta={`${TOOLKIT.length} TOOLS · ALL RUNNING ON THIS SITE`} className="sk__panel--tools">
            <ToggleGroup type="single" value={cat} onValueChange={(v) => v && setCat(v)} className="sk__filter" aria-label="Filter tools by category">
              {CATS.map((c) => (
                <ToggleGroupItem key={c} value={c} className="sk__filter-item">
                  {c}
                  <span className="sk__count">{c === 'All' ? TOOLKIT.length : TOOLKIT.filter((t) => t.cat === c).length}</span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>

            <motion.ul layout className="sk__tools" onPointerLeave={() => setHover(null)}>
              <AnimatePresence mode="popLayout" initial={false}>
                {tools.map((t) => {
                  const i = TOOLKIT.indexOf(t);
                  const body = (
                    <>
                      <span className="sk__tool-top">
                        <span className="ab__k">B.{String(i + 1).padStart(2, '0')}</span>
                        <span className={`sk__cat sk__cat--${t.cat.toLowerCase()}`}>{t.cat}</span>
                      </span>
                      <b>{t.name}</b>
                      <span className="sk__where">
                        {t.where} <ArrowUpRight aria-hidden="true" />
                      </span>
                    </>
                  );
                  return (
                    <motion.li
                      key={t.name}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="sk__tool"
                      onPointerEnter={() => setHover(t.name)}
                    >
                      {hover === t.name && <motion.span layoutId="sk-hover" className="sk__tool-hl" transition={{ type: 'spring', stiffness: 420, damping: 34 }} aria-hidden="true" />}
                      {t.to ? (
                        <Link to={t.to} className="sk__tool-link">
                          {body}
                        </Link>
                      ) : (
                        <a href={t.href} className="sk__tool-link">
                          {body}
                        </a>
                      )}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </motion.ul>
          </Panel>
        </div>
      </div>
    </section>
  );
}

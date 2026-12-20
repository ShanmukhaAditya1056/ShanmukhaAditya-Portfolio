import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { motion, useAnimationFrame, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { RotateCcw, ScanLine } from 'lucide-react';
import { LogoMark } from '../Logo.jsx';
import { profile, skillGroups } from '../../data/profile.js';
import './HoloID.css';

/**
 * Holographic security ID for the About sheet (Fig B).
 * - tilts toward the pointer on springs (Motion); a holo foil + glare follow the tilt
 * - layers sit at different depths, so the seal and monogram float above the card
 * - drag it: it swings on its lanyard and settles back (under-damped spring)
 * - click / Enter: flips to the back (authorised systems, signature strip)
 * - Scan: a beam sweeps the card and stamps ACCESS GRANTED (GSAP); also runs once on first view
 * Idle sway when untouched. prefers-reduced-motion: no sway/tilt/swing, flip + scan are instant.
 */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*';

/** Guilloche rosette (banknote / passport security pattern): braided closed curves around a centre. */
function useRosette() {
  return useMemo(() => {
    const paths = [];
    for (let j = 0; j < 16; j++) {
      let d = '';
      for (let i = 0; i <= 360; i++) {
        const t = (i / 360) * Math.PI * 2;
        const r = 58 + 9 * Math.sin(9 * t + j * 0.39) + 4 * Math.sin(3 * t - j * 0.2);
        d += `${i ? 'L' : 'M'}${(100 + r * Math.cos(t)).toFixed(2)} ${(100 + r * Math.sin(t)).toFixed(2)}`;
      }
      paths.push(d + 'Z');
    }
    return paths;
  }, []);
}

const BACK_GROUPS = skillGroups.map((g) => ({ title: g.title, skills: g.skills.slice(0, 4) }));

export default function HoloID({ reduced = false }) {
  const stage = useRef(null);
  const card = useRef(null);
  const statusRef = useRef(null); // text written imperatively (decode effect), never by React
  const scanTl = useRef(null);
  const rosette = useRosette();
  const [flipped, setFlipped] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [granted, setGranted] = useState(false);
  const [log, setLog] = useState(['> standby']);

  // Targets (raw) → springs
  const tx = useMotionValue(0); // -0.5..0.5 pointer x on card
  const ty = useMotionValue(0);
  const swing = useMotionValue(0); // deg
  const flip = useMotionValue(0);
  const soft = { stiffness: 170, damping: 18, mass: 0.6 };
  const sx = useSpring(tx, soft);
  const sy = useSpring(ty, soft);
  const sz = useSpring(swing, { stiffness: 90, damping: 6, mass: 0.9 }); // under-damped: swings and settles
  const sf = useSpring(flip, { stiffness: 120, damping: 16 });

  const rotY = useTransform([sx, sf], ([x, f]) => x * 36 + f);
  const rotX = useTransform(sy, (y) => -y * 28);
  const transform = useMotionTemplate`rotateZ(${sz}deg) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
  const hx = useTransform(sx, (x) => `${50 + x * 110}%`);
  const hy = useTransform(sy, (y) => `${50 + y * 110}%`);
  const gx = useTransform(sx, (x) => `${50 + x * 130}%`);
  const gy = useTransform(sy, (y) => `${35 + y * 130}%`);
  const seal = useTransform([sx, sy], ([x, y]) => `${x * 40 + y * 25}deg`);

  const hover = useRef(false);
  const drag = useRef(null);
  const moved = useRef(false);
  const t0 = useRef(0);

  // Idle sway while nobody is touching it
  useAnimationFrame((t) => {
    if (reduced || hover.current || drag.current) return;
    const k = (t - t0.current) / 1000;
    tx.set(Math.sin(k * 0.7) * 0.22);
    ty.set(Math.sin(k * 0.5 + 1) * 0.1);
  });

  const local = (e) => {
    const r = card.current.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5];
  };
  const onMove = (e) => {
    if (reduced) return;
    hover.current = true;
    const [x, y] = local(e);
    tx.set(Math.max(-0.6, Math.min(0.6, x)));
    ty.set(Math.max(-0.6, Math.min(0.6, y)));
    if (drag.current) {
      const dx = e.clientX - drag.current.x;
      if (Math.abs(dx) + Math.abs(e.clientY - drag.current.y) > 6) moved.current = true;
      swing.set(Math.max(-32, Math.min(32, dx * 0.22)));
    }
  };
  const onLeave = () => {
    hover.current = false;
    t0.current = performance.now();
  };
  const onDown = (e) => {
    moved.current = false;
    if (reduced) return;
    drag.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    swing.set(0); // the soft spring overshoots: it swings back and settles
  };
  const doFlip = () => {
    if (moved.current) return; // that was a drag, not a click
    const next = !flipped;
    setFlipped(next);
    if (reduced) {
      sf.jump(next ? 180 : 0);
      flip.set(next ? 180 : 0);
    } else flip.set(next ? 180 : 0);
  };

  const scan = () => {
    if (scanning) return;
    setScanning(true);
    setGranted(false);
    const time = () => new Date().toLocaleTimeString('en-GB');
    setLog((l) => [...l, `[${time()}] scanning ID SA-0611…`].slice(-3));
    const status = statusRef.current;
    const finish = () => {
      setScanning(false);
      setGranted(true);
      setLog((l) => [...l, `[${time()}] clearance: ALL · ACCESS GRANTED`].slice(-3));
    };
    if (reduced) {
      status.textContent = 'ACCESS GRANTED';
      return finish();
    }
    if (flipped) {
      setFlipped(false);
      flip.set(0);
    }
    const o = { p: 0 };
    const target = 'ACCESS GRANTED';
    scanTl.current = gsap
      .timeline({ onComplete: finish })
      .fromTo(stage.current.querySelector('.hid__beam'), { top: '0%', autoAlpha: 1 }, { top: '100%', duration: 1.1, ease: 'power2.inOut' })
      .to(stage.current.querySelector('.hid__beam'), { autoAlpha: 0, duration: 0.2 })
      .to(
        o,
        {
          p: 1,
          duration: 0.7,
          ease: 'none',
          onUpdate: () => {
            const n = Math.floor(o.p * target.length);
            status.textContent = [...target].map((c, i) => (i < n || c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
          },
        },
        0.4
      );
  };

  // Scan once the first time the card is seen
  useEffect(() => {
    statusRef.current.textContent = 'STANDBY';
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        timer = setTimeout(scan, 700);
      },
      { threshold: 0.6 }
    );
    io.observe(stage.current);
    return () => {
      io.disconnect();
      clearTimeout(timer);
      scanTl.current?.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="hid" ref={stage}>
      <div className="hid__scene" onPointerMove={onMove} onPointerLeave={onLeave} onPointerUp={onUp} onPointerCancel={onUp}>
        <motion.div className="hid__strap" style={{ rotate: sz, transformOrigin: '50% 0%' }} aria-hidden="true" />
        {/* Pointer-only: the Flip button below is the keyboard and screen-reader control, so the card is decorative. */}
        <motion.div
          ref={card}
          className={`hid__card ${granted ? 'is-granted' : ''} ${scanning ? 'is-scanning' : ''}`}
          style={{ transform, '--hx': hx, '--hy': hy, '--gx': gx, '--gy': gy, '--seal': seal }}
          onPointerDown={onDown}
          onClick={doFlip}
          aria-hidden="true"
        >
          {/* FRONT */}
          <span className="hid__face hid__front" aria-hidden={flipped}>
            <span className="hid__slot" />
            <span className="hid__head">
              <LogoMark size={22} tile={false} />
              <span>
                CLEARANCE CARD
                <small>ID // SA-0611</small>
              </span>
            </span>
            <span className="hid__seal">
              <svg viewBox="0 0 200 200" className="hid__rosette">
                {rosette.map((d, i) => (
                  <path key={i} d={d} />
                ))}
                <circle cx="100" cy="100" r="40" />
                <circle cx="100" cy="100" r="78" strokeDasharray="1 4" />
              </svg>
              <span className="hid__mono">
                <LogoMark size={70} tile={false} />
              </span>
            </span>
            <span className="hid__name">
              <b>{profile.name}</b>
              <small>Full-Stack · Security</small>
            </span>
            <span className="hid__fields">
              <span>
                <small>Issued</small>2026
              </span>
              <span>
                <small>Level</small>★ ALL
              </span>
              <span>
                <small>Stack</small>MERN
              </span>
              <span>
                <small>Auth</small>JWT · RBAC
              </span>
            </span>
            <span className="hid__row">
              <span className="hid__chip" />
              <img className="hid__sig" src={profile.signature} alt="" draggable="false" />
            </span>
            <span className="hid__bars" />
            <span className="hid__stamp">ACCESS GRANTED</span>
          </span>

          {/* BACK */}
          <span className="hid__face hid__back" aria-hidden={!flipped}>
            <span className="hid__stripe" />
            <span className="hid__back-title">Authorised systems</span>
            {BACK_GROUPS.map((g, i) => (
              <span key={g.title} className="hid__group" style={{ top: 106 + i * 50 }}>
                <small>{g.title}</small>
                {g.skills.join(' · ')}
              </span>
            ))}
            <span className="hid__sigstrip">
              <img src={profile.signature} alt="" draggable="false" />
            </span>
            <span className="hid__micro">
              PROPERTY OF S. ADITYA · IF FOUND, RETURN TO THE PORTFOLIO · VALID WHERE GOOD CODE IS WRITTEN
            </span>
          </span>

          <span className="hid__holo" aria-hidden="true" />
          <span className="hid__glare" aria-hidden="true" />
          <span className="hid__beam" aria-hidden="true" />
        </motion.div>
      </div>

      <div className="hid__console">
        <p className="hid__status" aria-live="polite">
          STATUS // <span className="hid__status-v" ref={statusRef} />
        </p>
        <ol className="hid__log" aria-hidden="true">
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ol>
        <div className="hid__actions">
          <button type="button" className="hid__btn hid__btn--solid" onClick={scan} disabled={scanning}>
            <ScanLine aria-hidden="true" /> {scanning ? 'Scanning…' : 'Scan ID'}
          </button>
          <button type="button" className="hid__btn" onClick={() => ((moved.current = false), doFlip())}>
            <RotateCcw aria-hidden="true" /> Flip
          </button>
        </div>
      </div>
    </div>
  );
}

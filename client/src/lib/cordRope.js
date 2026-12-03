/**
 * Pull cord for the intro curtain: a Verlet rope (position-based dynamics) drawn on a 2D canvas.
 * - hangs from `anchor()` and sways in a light breeze
 * - the tassel can be grabbed and pulled; `onPull` fires once it is pulled far enough
 * - `tug()` pulls it programmatically (auto-open)
 * - `floor()` is the top of the rising roll: points below it are pushed up, so the cord bunches on the roll
 * Hermes palette: #F2F2F2 thread, #2828E9 twist, #000091 shadow.
 */
const SEGMENTS = 22;
const ITERATIONS = 10;
const GRAVITY = 1400; // px/s²
const DAMPING = 0.985;
const STRIP = 280; // the canvas is a narrow strip centred on the anchor (cheap to clear + composite)

export function createCord(canvas, { anchor, length, floor = () => Infinity, onPull = () => {} }) {
  const ctx = canvas.getContext('2d');
  let dpr = 1;
  const seg = () => length() / SEGMENTS;
  const a0 = anchor();
  const pts = Array.from({ length: SEGMENTS + 1 }, (_, i) => {
    const y = a0.y + i * seg();
    return { x: a0.x, y, px: a0.x, py: y };
  });
  const tassel = pts[SEGMENTS];
  let grabbed = false;
  let pulled = false;
  let tug = null; // { t, dur, depth }
  let raf = 0;
  let last = performance.now();
  let time = 0;

  let ox = 0; // strip's left edge in page px
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    ox = Math.round(anchor().x - STRIP / 2);
    canvas.style.width = `${STRIP}px`;
    canvas.style.left = `${ox}px`;
    canvas.width = Math.round(STRIP * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
  };
  resize();
  window.addEventListener('resize', resize);

  const restY = () => anchor().y + length();
  const checkPull = () => {
    if (!pulled && tassel.y - restY() > Math.min(90, length() * 0.35)) {
      pulled = true;
      onPull();
    }
  };

  const step = (dt) => {
    time += dt;
    const a = anchor();
    const wind = Math.sin(time * 1.3) * 26 + Math.sin(time * 3.1 + 1.7) * 9;
    for (let i = 1; i <= SEGMENTS; i++) {
      const p = pts[i];
      if (p === tassel && (grabbed || tug)) continue;
      const vx = (p.x - p.px) * DAMPING;
      const vy = (p.y - p.py) * DAMPING;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + wind * (i / SEGMENTS) * dt * dt;
      p.y += vy + GRAVITY * dt * dt;
    }
    if (tug) {
      tug.t += dt;
      const k = Math.min(1, tug.t / tug.dur);
      const ease = Math.sin(k * Math.PI); // down and back up
      tassel.px = tassel.x;
      tassel.py = tassel.y;
      tassel.x = a.x;
      tassel.y = restY() + ease * tug.depth;
      if (k >= 1) tug = null;
    }
    pts[0].x = pts[0].px = a.x;
    pts[0].y = pts[0].py = a.y;
    const L = seg();
    const top = floor() - 5;
    for (let n = 0; n < ITERATIONS; n++) {
      for (let i = 0; i < SEGMENTS; i++) {
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        const diff = (d - L) / d;
        const pin1 = i === 0;
        const pin2 = p2 === tassel && (grabbed || tug);
        if (pin1 && pin2) continue;
        if (pin1) {
          p2.x -= dx * diff;
          p2.y -= dy * diff;
        } else if (pin2) {
          p1.x += dx * diff;
          p1.y += dy * diff;
        } else {
          p1.x += dx * diff * 0.5;
          p1.y += dy * diff * 0.5;
          p2.x -= dx * diff * 0.5;
          p2.y -= dy * diff * 0.5;
        }
      }
      // the rising roll pushes the cord up; it bunches and slides sideways a little
      for (let i = 1; i <= SEGMENTS; i++) {
        const p = pts[i];
        if (p.y > top) {
          p.y = top;
          p.x += (i % 2 ? 1 : -1) * 0.6;
        }
      }
    }
  };

  const draw = () => {
    const w = canvas.width;
    const h = canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(dpr, 0, 0, dpr, -ox * dpr, 0);
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < SEGMENTS; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2;
        const my = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      ctx.lineTo(tassel.x, tassel.y);
    };
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // shadow, thread, twist
    ctx.save();
    ctx.translate(3, 4);
    path();
    ctx.strokeStyle = 'rgb(0 0 145 / 0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    path();
    ctx.strokeStyle = '#F2F2F2';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    path();
    ctx.setLineDash([2.5, 4]);
    ctx.lineDashOffset = -time * 6;
    ctx.strokeStyle = '#2828E9';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.setLineDash([]);

    // tassel: bead + fringe, angled with the last segment
    const prev = pts[SEGMENTS - 1];
    const ang = Math.atan2(tassel.y - prev.y, tassel.x - prev.x) - Math.PI / 2;
    ctx.save();
    ctx.translate(tassel.x, tassel.y);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgb(0 0 145 / 0.45)';
    ctx.beginPath();
    ctx.ellipse(3, 10, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2F2F2';
    ctx.beginPath();
    ctx.ellipse(0, 6, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2828E9';
    ctx.fillRect(-7, 9, 14, 2.4);
    ctx.strokeStyle = '#F2F2F2';
    ctx.lineWidth = 1.2;
    for (let f = -5; f <= 5; f += 1.25) {
      const sway = Math.sin(time * 4 + f) * 1.4;
      ctx.beginPath();
      ctx.moveTo(f * 0.9, 13);
      ctx.quadraticCurveTo(f * 1.05 + sway * 0.5, 22, f * 1.2 + sway, 31);
      ctx.stroke();
    }
    ctx.restore();
  };

  const loop = (now) => {
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    // two substeps for a stiffer, steadier rope
    step(dt / 2);
    step(dt / 2);
    draw();
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return {
    /** true when (x, y) in canvas CSS px is on the tassel */
    hit: (x, y) => Math.hypot(x - tassel.x, y - (tassel.y + 12)) < 34,
    grab() {
      grabbed = true;
      tug = null;
    },
    drag(x, y) {
      if (!grabbed) return;
      const a = anchor();
      // keep it on a leash: never stretched more than ~45 % past its length
      const max = length() * 1.45;
      const dx = x - a.x;
      const dy = y - a.y;
      const d = Math.hypot(dx, dy);
      const k = d > max ? max / d : 1;
      tassel.x = tassel.px = a.x + dx * k;
      tassel.y = tassel.py = a.y + dy * k;
      checkPull();
    },
    release() {
      grabbed = false;
    },
    tug(depth = 80, dur = 0.42) {
      if (grabbed) return;
      tug = { t: 0, dur, depth };
    },
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    },
  };
}

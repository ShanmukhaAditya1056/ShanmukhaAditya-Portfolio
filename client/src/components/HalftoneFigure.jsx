import { useEffect, useRef } from 'react';

/**
 * Halftone figure: a technical drawing generated in code, redrawn as a field of #F2F2F2 dots
 * (bigger dot = brighter pixel) behind a sheet's content. One figure per sheet:
 *   fingerprint (About) · microchip (Skills) · compass (Experience) · isometric block (Projects) · globe (Contact).
 * Dots scan in the first time the sheet arrives and swell around the cursor. Decorative (aria-hidden).
 */
const S = 600; // source drawings are S × S, white on transparent

const FIGURES = {
  fingerprint: { side: 'right', width: 0.42, draw: drawFingerprint },
  chip: { side: 'right', width: 0.44, draw: drawChip },
  compass: { side: 'right', width: 0.42, draw: drawCompass },
  iso: { side: 'right', width: 0.44, draw: drawIso },
  globe: { side: 'right', width: 0.42, draw: drawGlobe },
};

const sources = new Map();
function source(kind) {
  if (!sources.has(kind)) {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    FIGURES[kind].draw(c.getContext('2d'));
    sources.set(kind, c);
  }
  return sources.get(kind);
}

const grey = (v) => `rgba(255,255,255,${v})`;

/** Soft elliptical fade so a figure dissolves into the paper instead of ending on a hard edge. */
function fadeEdges(g, rx = 0.5, ry = 0.5) {
  g.save();
  g.globalCompositeOperation = 'destination-in';
  g.translate(S / 2, S / 2);
  g.scale(rx * 2, ry * 2);
  const grad = g.createRadialGradient(0, 0, S * 0.2, 0, 0, S * 0.5);
  grad.addColorStop(0, '#000');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(-S, -S, S * 2, S * 2);
  g.restore();
}

/** About: a whorl fingerprint with broken ridges. */
function drawFingerprint(g) {
  g.strokeStyle = '#fff';
  g.lineCap = 'round';
  g.lineWidth = 12;
  const cx = S / 2;
  const cy = S * 0.54;
  for (let k = 1; k <= 11; k++) {
    const base = k * 25;
    g.setLineDash([90 + ((k * 37) % 140), 16 + ((k * 13) % 14)]);
    g.lineDashOffset = k * 23;
    g.beginPath();
    for (let t = 0; t <= Math.PI * 2 + 0.02; t += 0.02) {
      const wob = 1 + 0.06 * Math.sin(3 * t + k * 0.35) + 0.03 * Math.sin(7 * t - k * 0.2);
      const x = cx + base * 0.8 * wob * Math.cos(t);
      const y = cy - k * 3.2 + base * 1.05 * wob * Math.sin(t);
      if (t === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  g.setLineDash([]);
  fadeEdges(g, 0.42, 0.5);
}

/** Skills: a chip die with shaded logic blocks, pins and fan-out traces. */
function drawChip(g) {
  const hash = (i, j) => {
    const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  // traces + pads first, under the package
  g.strokeStyle = grey(0.75);
  g.fillStyle = grey(0.95);
  g.lineWidth = 9;
  for (let side = 0; side < 4; side++) {
    for (let p = 0; p < 5; p++) {
      const along = 190 + p * 55;
      const len = 40 + ((p * 47) % 90);
      const bend = ((p % 3) - 1) * 26;
      g.save();
      g.translate(S / 2, S / 2);
      g.rotate((side * Math.PI) / 2);
      g.translate(-S / 2, -S / 2);
      g.beginPath();
      g.moveTo(along, 150);
      g.lineTo(along, 150 - len);
      g.lineTo(along + bend, 150 - len - 26);
      g.stroke();
      g.beginPath();
      g.arc(along + bend, 150 - len - 26, 12, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
  // package + pins
  g.fillStyle = grey(0.3);
  g.fillRect(160, 160, 280, 280);
  g.strokeStyle = '#fff';
  g.lineWidth = 6;
  g.strokeRect(160, 160, 280, 280);
  g.fillStyle = grey(0.95);
  for (let p = 0; p < 5; p++) {
    const a = 184 + p * 55;
    g.fillRect(a, 138, 14, 22);
    g.fillRect(a, 440, 14, 22);
    g.fillRect(138, a, 22, 14);
    g.fillRect(440, a, 22, 14);
  }
  // logic blocks
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      g.fillStyle = grey(i === 1 && j === 1 ? 1 : 0.2 + 0.6 * hash(i, j)); // bright core in the middle
      g.fillRect(188 + i * 78, 188 + j * 78, 64, 64);
    }
  }
  fadeEdges(g, 0.5, 0.5);
}

/** Experience: a compass rose with ticked bezel; each point shaded light/dark like an engraving. */
function drawCompass(g) {
  const c = S / 2;
  g.strokeStyle = '#fff';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(c, c, 262, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  g.arc(c, c, 236, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 4;
  g.beginPath();
  g.arc(c, c, 150, 0, Math.PI * 2);
  g.stroke();
  for (let d = 0; d < 360; d += 5) {
    const a = (d * Math.PI) / 180;
    const long = d % 30 === 0;
    g.lineWidth = long ? 5 : 2.5;
    g.beginPath();
    g.moveTo(c + Math.cos(a) * (long ? 214 : 238), c + Math.sin(a) * (long ? 214 : 238));
    g.lineTo(c + Math.cos(a) * 260, c + Math.sin(a) * 260);
    g.stroke();
  }
  const point = (angle, len, half, light, dark) => {
    const a = angle - Math.PI / 2;
    const tip = [c + Math.cos(a) * len, c + Math.sin(a) * len];
    const l = [c + Math.cos(a - Math.PI / 2) * half, c + Math.sin(a - Math.PI / 2) * half];
    const r = [c + Math.cos(a + Math.PI / 2) * half, c + Math.sin(a + Math.PI / 2) * half];
    g.fillStyle = grey(light);
    g.beginPath();
    g.moveTo(c, c);
    g.lineTo(...l);
    g.lineTo(...tip);
    g.fill();
    g.fillStyle = grey(dark);
    g.beginPath();
    g.moveTo(c, c);
    g.lineTo(...r);
    g.lineTo(...tip);
    g.fill();
  };
  for (let i = 0; i < 4; i++) point((i * Math.PI) / 2 + Math.PI / 4, 150, 22, 0.75, 0.22);
  for (let i = 0; i < 4; i++) point((i * Math.PI) / 2, 232, 34, 1, 0.32);
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(c, c, 12, 0, Math.PI * 2);
  g.fill();
  g.font = '800 46px Montserrat, system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('N', c, 52);
}

/** Projects: an isometric stack of blocks, faces shaded top/left/right like a technical render. */
function drawIso(g) {
  const s = 30;
  const ox = S / 2;
  const oy = S * 0.36;
  const P = (x, y, z) => [ox + (x - y) * s * 0.866, oy + (x + y) * s * 0.5 - z * s];
  // opaque greys (the dot size reads the red channel), so front blocks fully cover the ones behind
  const shade = (v) => `rgb(${Math.round(v * 255)},${Math.round(v * 255)},${Math.round(v * 255)})`;
  const face = (pts, v) => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.closePath();
    g.fillStyle = shade(v);
    g.fill();
    // cut the outline out of the drawing, so each block reads as a separate solid in dots
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.lineWidth = 7;
    g.lineJoin = 'round';
    g.stroke();
    g.restore();
  };
  const box = (x, y, w, d, h) => {
    face([P(x, y + d, 0), P(x + w, y + d, 0), P(x + w, y + d, h), P(x, y + d, h)], 0.5); // left face
    face([P(x + w, y, 0), P(x + w, y + d, 0), P(x + w, y + d, h), P(x + w, y, h)], 0.14); // right face
    face([P(x, y, h), P(x + w, y, h), P(x + w, y + d, h), P(x, y + d, h)], 1); // top
  };
  box(0, 0, 7, 7, 0.6);
  // back to front
  [
    [0.5, 0.5, 2.2, 2.2, 5.2],
    [3.2, 0.5, 3.2, 2.2, 3],
    [0.5, 3.2, 2.2, 3.2, 2.2],
    [3.2, 3.2, 1.4, 1.4, 6.4],
    [5, 3.2, 1.4, 3.2, 1.6],
    [3.2, 5, 1.4, 1.4, 3.8],
  ].forEach((b) => box(...b));
  // dimension line along the base
  g.strokeStyle = '#fff';
  g.lineWidth = 6;
  g.setLineDash([14, 10]);
  g.beginPath();
  g.moveTo(...P(0, 8.2, 0));
  g.lineTo(...P(7, 8.2, 0));
  g.stroke();
  g.setLineDash([]);
}

/** Contact: an orthographic globe centred on India, Hyderabad pinned, lit by the real sun right now. */
function drawGlobe(g) {
  const R = 270;
  const c = S / 2;
  const rad = Math.PI / 180;
  const phi0 = 17 * rad;
  const lam0 = 78.5 * rad;
  const now = new Date();
  const day = (now - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5;
  const dec = -23.44 * rad * Math.cos(((2 * Math.PI) / 365) * (day + 10));
  const sunLon = (12 - (now.getUTCHours() + now.getUTCMinutes() / 60)) * 15 * rad;
  const pinLat = 17.385 * rad;
  const pinLon = 78.487 * rad;
  const img = g.createImageData(S, S);
  for (let py = 0; py < S; py++) {
    for (let px = 0; px < S; px++) {
      const nx = (px - c) / R;
      const ny = -(py - c) / R;
      const rho = Math.hypot(nx, ny);
      if (rho > 1) continue;
      const cz = Math.asin(rho);
      let lat = phi0;
      let lon = lam0;
      if (rho > 1e-6) {
        lat = Math.asin(Math.cos(cz) * Math.sin(phi0) + (ny * Math.sin(cz) * Math.cos(phi0)) / rho);
        lon = lam0 + Math.atan2(nx * Math.sin(cz), rho * Math.cos(cz) * Math.cos(phi0) - ny * Math.sin(cz) * Math.sin(phi0));
      }
      const sun = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(lon - sunLon);
      const lit = Math.min(1, Math.max(0, (sun + 0.08) / 0.35));
      const limb = 0.55 + 0.45 * Math.sqrt(1 - rho * rho);
      let v = (0.12 + 0.46 * lit) * limb;
      const latD = lat / rad;
      const lonD = (((lon / rad) % 15) + 15) % 15;
      const latM = ((latD % 15) + 15) % 15;
      if (lonD < 0.9 || lonD > 14.1 || latM < 0.9 || latM > 14.1) v = Math.max(v, 0.45 + 0.5 * lit);
      // pin: dot + ring around Hyderabad
      const dist = Math.acos(Math.min(1, Math.sin(lat) * Math.sin(pinLat) + Math.cos(lat) * Math.cos(pinLat) * Math.cos(lon - pinLon))) / rad;
      if (dist < 3 || (dist > 6 && dist < 7.6)) v = 1;
      else if (dist < 6) v = 0; // clear gap so the pin reads as a target
      const i = (py * S + px) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(255 * Math.min(1, v));
    }
  }
  g.putImageData(img, 0, 0);
  g.strokeStyle = '#fff';
  g.lineWidth = 5;
  g.beginPath();
  g.arc(c, c, R, 0, Math.PI * 2);
  g.stroke();
}

export default function HalftoneFigure({ kind = 'fingerprint' }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const { side, width } = FIGURES[kind] ?? FIGURES.fingerprint;

  useEffect(() => {
    const box = wrap.current;
    const cv = canvas.current;
    const ctx = cv.getContext('2d');
    const sheet = box.closest('section') ?? box.parentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;
    let cells = null; // Float32Array of [x, y, r] per dot
    let w = 0;
    let h = 0;
    let gap = 8;
    let visible = false;
    let reveal = reduced ? 1 : 0; // 0 → 1 scan-in progress
    let revealStart = 0;
    let px = -1e4;
    let py = -1e4;
    let raf = 0;
    let near = false; // within a viewport of the screen; drawings are sampled only then, not at page load
    let pending = true;

    // Sample the drawing onto the dot grid (object-fit: contain, hugging the sheet's edge).
    const layout = () => {
      if (!near) return void (pending = true);
      pending = false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = box.clientWidth;
      h = box.clientHeight;
      if (!w || !h) return;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = w < 500 ? 6 : 8;
      const cols = Math.ceil(w / gap);
      const rows = Math.ceil(h / gap);
      const size = Math.min(cols, rows);
      const dx = side === 'right' ? cols - size : 0;
      const dy = (rows - size) / 2;
      const off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      const octx = off.getContext('2d', { willReadFrequently: true });
      octx.drawImage(source(kind), dx, dy, size, size);
      const data = octx.getImageData(0, 0, cols, rows).data;
      const out = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4;
          const v = (data[i + 3] / 255) * (data[i] / 255);
          if (v < 0.05) continue;
          out.push(x * gap + gap / 2, y * gap + gap / 2, (gap / 2) * Math.pow(v, 0.85));
        }
      }
      cells = Float32Array.from(out);
      draw();
    };

    const draw = () => {
      raf = 0;
      if (!cells) return;
      if (reveal < 1 && revealStart) reveal = Math.min(1, (performance.now() - revealStart) / 1600);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#F2F2F2';
      ctx.beginPath();
      const R = 150;
      const front = reveal * (w + 120); // scan line sweeps in from the sheet's outer edge
      for (let k = 0; k < cells.length; k += 3) {
        const x = cells[k];
        const y = cells[k + 1];
        let r = cells[k + 2];
        if (reveal < 1) {
          const t = Math.min(1, Math.max(0, (front - (side === 'right' ? w - x : x)) / 120));
          if (t <= 0) continue;
          r *= t;
        }
        const ddx = x - px;
        const ddy = y - py;
        const d2 = ddx * ddx + ddy * ddy;
        if (d2 < R * R) {
          const f = 1 - Math.sqrt(d2) / R;
          r = Math.min(gap * 0.62, r * (1 + 1.1 * f * f) + 0.8 * f);
        }
        if (r < 0.35) continue;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
      if (reveal < 1 && visible) raf = requestAnimationFrame(draw);
    };
    const schedule = () => {
      if (!raf && visible) raf = requestAnimationFrame(draw);
    };
    const onMove = (e) => {
      const r = box.getBoundingClientRect();
      px = e.clientX - r.left;
      py = e.clientY - r.top;
      schedule();
    };
    const onLeave = () => {
      px = py = -1e4;
      schedule();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !revealStart && !reduced) revealStart = performance.now();
        if (visible) schedule();
      },
      { rootMargin: '100px 0px' }
    );
    const nearIo = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        if (near && pending) layout();
      },
      { rootMargin: '100% 0px' }
    );
    const ro = new ResizeObserver(layout);
    io.observe(box);
    nearIo.observe(box);
    ro.observe(box);
    if (fine && !reduced) {
      sheet.addEventListener('pointermove', onMove);
      sheet.addEventListener('pointerleave', onLeave);
    }
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      nearIo.disconnect();
      ro.disconnect();
      sheet.removeEventListener('pointermove', onMove);
      sheet.removeEventListener('pointerleave', onLeave);
    };
  }, [kind, side]);

  return (
    <div ref={wrap} className={`ht ht--${side}`} style={{ '--ht-w': `${width * 100}%` }} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}

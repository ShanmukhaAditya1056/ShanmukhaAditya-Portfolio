/**
 * Crumpled-paper sheet on a 2D canvas. A jittered grid of triangles is blended between a crumpled ball and
 * the flat sheet `rect`; each facet is flat-shaded from its tilt, so the creases read as light and shadow.
 * At p = 1 every facet is level and the canvas shows plain paper exactly where the real sheet sits.
 * Colours are the palette's paper (cream) and ink, read when the sheet is created; shadows are ink mixed into paper.
 */
import { rgb } from './palette.js';

const L = (() => {
  const v = [-0.45, -0.55, 0.7];
  const n = Math.hypot(...v);
  return v.map((c) => c / n);
})();

const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const SPREAD = 0.4; // how much later the corners open than the centre
const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);

export function createCrumple(canvas, rect) {
  const PAPER = rgb('ink', canvas); // the sheet's scoped colours (ResumeViewer.css)
  const INK = rgb('cream', canvas);
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cols = W < 600 ? 9 : 14;
  const rows = Math.max(8, Math.min(22, Math.round((cols * rect.h) / rect.w)));
  const cell = rect.w / cols;
  const cx = rect.x + rect.w / 2;
  const cy = H / 2;
  const R = Math.max(46, Math.min(rect.w, H) * 0.11); // ball radius

  // vertices: flat position, crumpled position (relative to the ball centre), wrinkle depth, unfold delay
  const verts = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const edgeU = i === 0 || i === cols;
      const edgeV = j === 0 || j === rows;
      const u = (i + (edgeU ? 0 : (Math.random() - 0.5) * 0.7)) / cols;
      const v = (j + (edgeV ? 0 : (Math.random() - 0.5) * 0.7)) / rows;
      // wrap the sheet round a lumpy ball: longitude from u, latitude from v, plus a twist and noise
      const lon = u * Math.PI * 2.4 + v * 1.7 + (Math.random() - 0.5) * 0.6;
      const lat = (v - 0.5) * Math.PI * 0.95 + (Math.random() - 0.5) * 0.35;
      const r = R * (0.7 + Math.random() * 0.4);
      verts.push({
        fx: rect.x + u * rect.w,
        fy: rect.y + v * rect.h,
        bx: Math.cos(lat) * Math.sin(lon) * r,
        by: Math.sin(lat) * r,
        bz: Math.cos(lat) * Math.cos(lon) * r,
        wz: (Math.random() - 0.5) * cell * 1.2, // wrinkles while it opens out
        delay: SPREAD * Math.hypot(u - 0.5, v - 0.5) * Math.SQRT2, // centre opens first, corners last
        x: 0,
        y: 0,
        z: 0,
      });
    }
  }
  const tris = [];
  const at = (i, j) => j * (cols + 1) + i;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = at(i, j);
      const b = at(i + 1, j);
      const c = at(i, j + 1);
      const d = at(i + 1, j + 1);
      const t = Math.random() < 0.5 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]];
      for (const f of t) tris.push(Object.assign(f, { w: 0.15 + 0.85 * Math.random() ** 2 })); // crease strength
    }
  }

  /**
   * p: 0 = crumpled ball, 1 = flat sheet. pose moves and spins the ball (fades out as it opens).
   * creases: once flat, the paper keeps faint wrinkles and fold lines (it remembers being crumpled).
   */
  function render(p, pose = { x: 0, y: 0, rot: 0 }, creases = 0) {
    ctx.clearRect(0, 0, W, H);
    const cos = Math.cos(pose.rot);
    const sin = Math.sin(pose.rot);
    for (const v of verts) {
      const e = ease(clamp01((p - v.delay) / (1 - SPREAD)));
      // ball position (rotated, then carried by the pose) blended into the flat position
      const bx = cx + pose.x + v.bx * cos - v.by * sin;
      const by = cy + pose.y + v.bx * sin + v.by * cos;
      v.x = bx + (v.fx - bx) * e;
      v.y = by + (v.fy - by) * e;
      v.z = v.bz * (1 - e) + v.wz * Math.max(Math.sin(Math.PI * e), creases * 0.12 * e);
      v.e = e;
    }
    // painter's order: deepest facets first
    const order = tris
      .map((t) => ({ t, z: verts[t[0]].z + verts[t[1]].z + verts[t[2]].z }))
      .sort((m, n) => m.z - n.z);
    for (const { t } of order) {
      const a = verts[t[0]];
      const b = verts[t[1]];
      const c = verts[t[2]];
      const ux = b.x - a.x;
      const uy = b.y - a.y;
      const uz = b.z - a.z;
      const wx = c.x - a.x;
      const wy = c.y - a.y;
      const wz = c.z - a.z;
      let nx = uy * wz - uz * wy;
      let ny = uz * wx - ux * wz;
      let nz = ux * wy - uy * wx;
      const len = Math.hypot(nx, ny, nz) || 1;
      if (nz < 0) [nx, ny, nz] = [-nx, -ny, -nz];
      const lit = (nx * L[0] + ny * L[1] + nz * L[2]) / len / L[2]; // 1 when level
      const open = (a.e + b.e + c.e) / 3;
      const dark = Math.min(0.7, Math.max(0, 1 - lit));
      const col = `rgb(${PAPER.map((pc, k) => Math.round(pc + (INK[k] - pc) * dark)).join(',')})`;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = col; // hides hairline seams between facets
      ctx.lineWidth = 0.8;
      ctx.stroke();
      const crease = Math.max(creases, (1 - open) * 0.5);
      if (crease > 0.01) {
        ctx.strokeStyle = `rgb(${INK.join(' ')} / ${(0.25 * crease * t.w).toFixed(3)})`;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    }
  }

  return { render, center: { x: cx, y: cy }, radius: R };
}

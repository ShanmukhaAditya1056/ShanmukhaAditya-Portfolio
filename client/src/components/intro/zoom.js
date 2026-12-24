/*
 * The intro: one dive with no cut. His face → a lens of his glasses → the desk reflected in it → the laptop on
 * the desk → its code → a small browser window, which is a hole in the canvas: behind it the real page (#main) is
 * scaled to fit the window, so the last thing we fly into is the live site.
 */
import gsap from 'gsap';
import { HERO_HELLO, HERO_LANDED_EVENT } from '../../lib/heroFigure.js';
import './zoom.css';

const LENS = { x: 0.525, y: 0.276 * 1.5, r: 0.062 }; // his left lens in the picture, in picture widths
const SCREEN = { x: 310, y: 330, w: 380, h: 253 }; // the laptop's screen on the 1000 × 1000 desk
const CODE = { w: 1200, h: 799 };
const WIN = 170; // height of the browser window in the code

const LINES = [
  ['#f08a6e', 'import { curiosity, coffee } from "life";'],
  ['#8a7f73', '// the developer behind this page'],
  ['#fff4cf', 'const aditya = {'],
  ['#f7d55f', '  role: "Full-stack developer",'],
  ['#f7d55f', '  security: ["JWT", "RBAC", "AES-256"],'],
  ['#f7d55f', '  stack: ["React", "Node", "MongoDB"],'],
  ['#fff4cf', '};'],
  ['#fff4cf', ''],
  ['#fff4cf', 'function portfolio() {'],
  ['#f08a6e', '  const ideas = curiosity.map(build);'],
  ['#fff4cf', '  return <Site by={aditya} ideas={ideas} />;'],
  ['#fff4cf', '}'],
  ['#8a7f73', '// keep going, you are nearly there'],
  ['#f08a6e', 'open(portfolio());'],
];

function drawDesk(c) {
  const box = (fill, x, y, w, h, r = 0) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
    c.stroke();
  };
  c.fillStyle = '#ffe27a';
  c.fillRect(0, 0, 1000, 1000);
  c.strokeStyle = '#1e1712';
  c.lineWidth = 7;
  c.lineJoin = 'round';
  box('#fff4cf', 120, 150, 170, 210, 6); // window
  c.beginPath();
  c.moveTo(205, 150);
  c.lineTo(205, 360);
  c.moveTo(120, 255);
  c.lineTo(290, 255);
  c.stroke();
  box('#fffaf0', 720, 190, 150, 110, 6); // pegboard
  c.fillStyle = '#1e1712';
  for (let i = 0; i < 15; i += 1) c.fillRect(744 + (i % 5) * 25, 216 + Math.floor(i / 5) * 26, 7, 7);
  box('#f08a6e', -40, 640, 1080, 400); // desk
  box('#bf3a2f', 145, 540, 92, 100, 12); // mug
  c.beginPath();
  c.arc(145, 588, 26, Math.PI / 2, Math.PI * 1.5);
  c.stroke();
  box('#fff4cf', 762, 560, 110, 80, 10); // plant
  for (const [dx, a] of [[-26, -0.5], [0, 0], [26, 0.5]]) {
    c.save();
    c.translate(817 + dx, 560);
    c.rotate(a);
    c.beginPath();
    c.ellipse(0, -52, 21, 56, 0, 0, 7);
    c.fillStyle = '#f7d55f';
    c.fill();
    c.stroke();
    c.restore();
  }
  box('#1e1712', SCREEN.x - 16, SCREEN.y - 16, SCREEN.w + 32, SCREEN.h + 32, 14); // laptop
  c.beginPath();
  c.moveTo(294, 600);
  c.lineTo(706, 600);
  c.lineTo(766, 690);
  c.lineTo(234, 690);
  c.closePath();
  c.fillStyle = '#fffaf0';
  c.fill();
  c.stroke();
  box('#1e1712', 330, 616, 340, 34, 6);
}

/** The page has arrived: the hero card bumps, and Hero.jsx makes him say hi. */
function arrive() {
  const box = document.querySelector('#home .hr__card');
  if (!box) return;
  box.classList.remove('is-hit');
  void box.offsetWidth; // restart the bump
  box.classList.add('is-hit');
  window.dispatchEvent(new Event(HERO_LANDED_EVENT));
}

export default function zoom({ root, stage }) {
  stage.innerHTML = '<canvas class="iz__view" aria-hidden="true"></canvas>';
  const canvas = stage.firstChild;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const vw = root.clientWidth;
  const vh = root.clientHeight;
  canvas.width = vw * dpr;
  canvas.height = vh * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr); // drawn in CSS px
  const picture = new Image();
  picture.src = HERO_HELLO.poster;
  const main = document.getElementById('main');

  // Every level in picture widths (the picture is 1 × 1.5), one inside the other.
  const desk = { x: LENS.x - LENS.r, y: LENS.y - LENS.r, k: (LENS.r * 2) / 1000 };
  const text = { x: desk.x + SCREEN.x * desk.k, y: desk.y + SCREEN.y * desk.k, k: (SCREEN.w * desk.k) / CODE.w };
  const ww = (WIN * vw) / vh;
  const win = { x: text.x + ((CODE.w - ww) / 2) * text.k, y: text.y + ((CODE.h - WIN) / 2) * text.k, w: ww * text.k };

  // The view: picture widths → screen px, from the whole portrait to the window filling the screen
  const s0 = Math.min(vh * 0.62, vw * 0.95);
  const a = { s: s0, x: (vw - s0) / 2, y: Math.max(vh - s0 * 1.5, vh * 0.12) };
  const s1 = vw / win.w;
  const b = { s: s1, x: -win.x * s1, y: -win.y * s1 };
  const view = { t: 0 };
  let live = false; // the page shows through the window

  let soft = null; // the portrait, its edges melting into the yellow
  const portrait = () => {
    if (soft || !picture.complete || !picture.naturalWidth) return;
    soft = document.createElement('canvas');
    soft.width = 520;
    soft.height = 780;
    const c = soft.getContext('2d');
    c.drawImage(picture, 0, 0, 520, 780);
    c.globalCompositeOperation = 'destination-out';
    for (const [x0, x1] of [[0, 60], [520, 460]]) {
      const g = c.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, '#000');
      g.addColorStop(1, 'transparent');
      c.fillStyle = g;
      c.fillRect(Math.min(x0, x1), 0, 60, 780);
    }
    const g = c.createLinearGradient(0, 0, 0, 50);
    g.addColorStop(0, '#000');
    g.addColorStop(1, 'transparent');
    c.fillStyle = g;
    c.fillRect(0, 0, 520, 50);
  };

  const draw = () => {
    const s = a.s * (b.s / a.s) ** view.t;
    const f = (s - a.s) / (b.s - a.s); // zooming about one fixed point keeps the dive straight
    const x = a.x + (b.x - a.x) * f;
    const y = a.y + (b.y - a.y) * f;
    const grown = s / a.s;
    ctx.save();
    ctx.fillStyle = '#f7d647';
    ctx.fillRect(0, 0, vw, vh);
    portrait();
    // skip whatever the next level already hides
    const lens = { x: x + LENS.x * s, y: y + LENS.y * s, r: LENS.r * s };
    const far = Math.hypot(Math.max(lens.x, vw - lens.x), Math.max(lens.y, vh - lens.y));
    const inLens = far < lens.r * 0.93;
    const tx = x + text.x * s;
    const ty = y + text.y * s;
    const inText = tx < 0 && ty < 0 && tx + CODE.w * text.k * s > vw && ty + CODE.h * text.k * s > vh;
    if (soft && !inLens) ctx.drawImage(soft, x, y, s, s * 1.5);

    // the reflection in his lens
    const inside = Math.min(1, Math.max(0, (grown - 1.25) / 1.6));
    if (inside > 0 && soft) {
      ctx.globalAlpha = inside;
      if (!inText) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(lens.x, lens.y, lens.r, 0, 7);
        ctx.clip();
        ctx.translate(x + desk.x * s, y + desk.y * s);
        ctx.scale(desk.k * s, desk.k * s);
        drawDesk(ctx);
        ctx.restore();
        ctx.lineWidth = lens.r * 0.13;
        ctx.strokeStyle = '#1e1712';
        ctx.beginPath();
        ctx.arc(lens.x, lens.y, lens.r, 0, 7);
        ctx.stroke();
      }

      // the laptop's screen
      const k = text.k * s;
      ctx.translate(tx, ty);
      ctx.scale(k, k);
      ctx.beginPath();
      ctx.rect(0, 0, CODE.w, CODE.h);
      ctx.clip();
      ctx.fillStyle = '#1e1712';
      ctx.fillRect(0, 0, CODE.w, CODE.h);
      ctx.font = "600 27px 'JetBrains Mono', ui-monospace, monospace";
      LINES.forEach(([colour, line], i) => {
        ctx.fillStyle = '#5c5249';
        ctx.fillText(String(i + 1).padStart(2), 40, 76 + i * 52);
        ctx.fillStyle = colour;
        ctx.fillText(line, 110, 76 + i * 52);
      });
      // the browser window
      const wx = (CODE.w - ww) / 2;
      const wy = (CODE.h - WIN) / 2;
      ctx.fillStyle = '#fff4cf';
      ctx.beginPath();
      ctx.roundRect(wx - 5, wy - 23, ww + 10, WIN + 28, 9);
      ctx.fill();
      ['#bf3a2f', '#f7d55f', '#f08a6e'].forEach((colour, i) => {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(wx + 8 + i * 13, wy - 11, 4, 0, 7);
        ctx.fill();
      });
      if (live) ctx.clearRect(wx, wy, ww, WIN);
      else {
        ctx.fillStyle = '#f7d55f';
        ctx.fillRect(wx, wy, ww, WIN);
      }
    }
    ctx.restore();
    if (live) {
      const k = (win.w * s) / vw;
      main.style.transformOrigin = '0 0';
      main.style.transform = `translate(${x + win.x * s}px, ${y + win.y * s}px) scale(${k})`;
    }
  };
  gsap.ticker.add(draw);

  /** The page back to normal; safe to call at any time. */
  const release = () => {
    if (live) document.documentElement.style.overflow = '';
    live = false;
    gsap.ticker.remove(draw);
    document.documentElement.classList.remove('iz-live');
    main.style.transform = '';
    main.style.transformOrigin = '';
  };

  let tl;
  return {
    ready: () => picture.decode().catch(() => {}),
    enter() {
      tl = gsap.timeline().from(canvas, { opacity: 0, duration: 0.18, ease: 'none' }).to(view, { t: 0.035, duration: 0.55, ease: 'sine.in' }, 0);
      return tl;
    },
    leave(reveal) {
      tl = gsap
        .timeline()
        .to(view, { t: 1, duration: 1.75, ease: 'power1.inOut' })
        .add(() => {
          // early, while the window is still tiny: the page's own entrance has played by the time we can see it
          reveal();
          document.documentElement.style.overflow = 'hidden'; // still covered: no scrolling yet
          live = true;
          document.documentElement.classList.add('iz-live');
        }, 0.4)
        .add(() => {
          release();
          canvas.style.display = 'none';
        });
      return tl;
    },
    land() {
      tl = gsap.timeline().add(arrive, 0.15);
      return tl;
    },
    stop() {
      tl?.kill();
      release();
    },
  };
}

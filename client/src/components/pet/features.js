/* Compass's extras. Each install*(api) wires one feature to the engine and returns its cleanup. */
import { readStore, writeStore } from './engine.js';
import { COPY_LINE, FESTIVE, HOVER_LINES, measureLine, MOOD_LINES, PAGE_LINES, SECTION_LINES, YAWN_LINE } from './lines.js';

const SVG = 'http://www.w3.org/2000/svg';
const typing = (el) => el?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

/* ---------- section and page comments: once per visit, only when nothing else is going on ---------- */
const SEEN_KEY = 'sa-pet-seen';
const seen = () => new Set(JSON.parse(readStore('sessionStorage', SEEN_KEY) || '[]'));
/** Marks a section or page as talked about (the tour calls this too, so the two never repeat each other). */
export function markSeen(id) {
  const s = seen();
  s.add(id);
  writeStore('sessionStorage', SEEN_KEY, JSON.stringify([...s]));
}

export function installSectionLines(api) {
  let frame = 0;
  const check = () => {
    frame = 0;
    if (window.location.pathname !== '/' || !api.quiet()) return;
    const done = seen();
    const mid = window.innerHeight / 2;
    for (const [id, line] of Object.entries(SECTION_LINES)) {
      if (done.has(id)) continue;
      const r = document.getElementById(id)?.getBoundingClientRect();
      if (r && r.top < mid && r.bottom > mid) {
        if (api.say(line, 3800)) markSeen(id);
        return;
      }
    }
  };
  const onScroll = () => (frame ||= requestAnimationFrame(check));
  const onPath = (path) => {
    const key = path.startsWith('/projects/') ? 'case' : path === '/playground' ? 'playground' : null;
    if (!key || seen().has(path)) return;
    api.later(() => api.say(PAGE_LINES[key], 4000) && markSeen(path), 1500);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  const offPath = api.on('path', onPath); // Compass emits the current path on mount and on every route change
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', onScroll);
    offPath();
  };
}

/* ---------- pointing at things ---------- */
export function installHoverLines(api) {
  const used = new Set();
  let lastAt = 0;
  const onOver = (e) => {
    if (Date.now() - lastAt < 12000 || !api.quiet() || e.target.closest?.('.pet')) return;
    for (const [sel, line] of HOVER_LINES) {
      if (used.has(sel) || !e.target.closest?.(sel)) continue;
      if (api.say(line, 2800)) {
        used.add(sel);
        lastAt = Date.now();
      }
      return;
    }
  };
  // copy buttons (CopyButton.jsx labels them "Copy …")
  const onClick = (e) => e.target.closest?.('button[aria-label^="Copy"]') && api.later(() => api.say(COPY_LINE, 2600, true), 150);
  document.addEventListener('pointerover', onOver);
  document.addEventListener('click', onClick);
  return () => {
    document.removeEventListener('pointerover', onOver);
    document.removeEventListener('click', onClick);
  };
}

/* ---------- easter eggs: type "hey", or the Konami code (5 quick clicks is in the engine) ---------- */
const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];

function bigCircle() {
  const svg = svgEl('svg', { class: 'pet-ring', 'aria-hidden': 'true' });
  const r = Math.min(window.innerWidth, window.innerHeight) * 0.42;
  svg.append(svgEl('circle', { cx: window.innerWidth / 2, cy: window.innerHeight / 2, r, pathLength: 1 }));
  document.body.append(svg);
  setTimeout(() => svg.remove(), 3400);
}

export function installEasterEggs(api) {
  let keys = [];
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
    keys = keys.concat(e.key.toLowerCase()).slice(-KONAMI.length);
    if (keys.slice(-3).join('') === 'hey') {
      keys = [];
      api.react('wave', 2400);
      api.say(MOOD_LINES.hey, 2600, true);
    } else if (keys.join() === KONAMI.join()) {
      keys = [];
      api.react('dance', 3200);
      if (!api.reduced) bigCircle();
    }
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}

/* ---------- time of day: nightcap late at night, a party hat on special days, a yawn on long visits ---------- */
const YAWN_EVERY = 6 * 60 * 1000;

export function installClock(api, el) {
  const start = Date.now();
  let lastYawn = start;
  let yawned = false;
  const update = () => {
    const now = new Date();
    const h = now.getHours();
    el.classList.toggle('is-night', h >= 22 || h < 5);
    el.classList.toggle('is-party', !!FESTIVE[`${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`]);
    const t = Date.now();
    if (t - lastYawn >= YAWN_EVERY && api.quiet() && !api.asleep()) {
      lastYawn = t;
      api.react('yawn', 2400);
      if (!yawned) api.say(YAWN_LINE, 3400, true);
      yawned = true;
    }
  };
  update();
  const id = setInterval(update, 30000);
  return () => clearInterval(id);
}

/* ---------- Shift + drag: a blueprint dimension box with the real pixel size ---------- */
export function installMeasure(api) {
  let start = null;
  let box = null;
  let suppressClick = false;

  const draw = () => {
    const svg = svgEl('svg', { class: 'pet-measure', 'aria-hidden': 'true' });
    const parts = {
      rect: svgEl('rect', { class: 'pet-measure__box' }),
      w: svgEl('path', { class: 'pet-measure__dim' }),
      h: svgEl('path', { class: 'pet-measure__dim' }),
      wt: svgEl('text', { class: 'pet-measure__label', 'text-anchor': 'middle' }),
      ht: svgEl('text', { class: 'pet-measure__label' }),
    };
    svg.append(...Object.values(parts));
    document.body.append(svg);
    return { svg, ...parts, size: { w: 0, h: 0 } };
  };
  const update = (b, a, p) => {
    const x = Math.min(a.x, p.x);
    const y = Math.min(a.y, p.y);
    const w = Math.round(Math.abs(p.x - a.x));
    const h = Math.round(Math.abs(p.y - a.y));
    b.size = { w, h };
    Object.entries({ x, y, width: w, height: h }).forEach(([k, v]) => b.rect.setAttribute(k, v));
    const ty = y > 34 ? y - 16 : y + h + 16; // width line above the box, or below near the top edge
    b.w.setAttribute('d', `M${x} ${ty} H${x + w} M${x} ${ty - 6} V${ty + 6} M${x + w} ${ty - 6} V${ty + 6}`);
    b.wt.setAttribute('x', x + w / 2);
    b.wt.setAttribute('y', ty - 8);
    b.wt.textContent = `W ${w}`;
    const right = x + w + 70 < window.innerWidth;
    const rx = right ? x + w + 16 : x - 16; // height line on the right, or the left near the edge
    b.h.setAttribute('d', `M${rx} ${y} V${y + h} M${rx - 6} ${y} H${rx + 6} M${rx - 6} ${y + h} H${rx + 6}`);
    b.ht.setAttribute('x', right ? rx + 10 : rx - 10);
    b.ht.setAttribute('y', y + h / 2 + 4);
    b.ht.setAttribute('text-anchor', right ? 'start' : 'end');
    b.ht.textContent = `H ${h}`;
  };

  const onDown = (e) => {
    if (!e.shiftKey || e.button !== 0 || e.pointerType === 'touch' || typing(e.target) || e.target.closest?.('.pet')) return;
    start = { x: e.clientX, y: e.clientY };
  };
  const onMove = (e) => {
    if (!start) return;
    if (!box) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
      box = draw();
      document.documentElement.classList.add('is-measuring');
    }
    window.getSelection()?.removeAllRanges();
    update(box, start, { x: e.clientX, y: e.clientY });
  };
  const onUp = () => {
    if (!start) return;
    start = null;
    if (!box) return;
    document.documentElement.classList.remove('is-measuring');
    const done = box;
    box = null;
    done.svg.classList.add('is-done');
    setTimeout(() => done.svg.remove(), 2600);
    suppressClick = true; // a shift-click on a link at the end of the drag would open a new window
    setTimeout(() => (suppressClick = false), 300);
    api.say(measureLine(done.size.w, done.size.h), 3000, true);
  };
  const onClick = (e) => {
    if (!suppressClick) return;
    suppressClick = false;
    e.preventDefault();
    e.stopPropagation();
  };
  window.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointermove', onMove, true);
  window.addEventListener('pointerup', onUp, true);
  window.addEventListener('click', onClick, true);
  return () => {
    window.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('pointermove', onMove, true);
    window.removeEventListener('pointerup', onUp, true);
    window.removeEventListener('click', onClick, true);
    box?.svg.remove();
    document.documentElement.classList.remove('is-measuring');
  };
}

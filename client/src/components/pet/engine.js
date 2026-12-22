import { OPEN_RESUME_EVENT } from '../../lib/resume.js';
import { PET_EVENT } from '../../lib/pet.js';
import { greetingLines, MOOD_LINES, TIPS } from './lines.js';

export const W = 168; // drawing size in px (viewBox 180 × 156)
export const H = 146;
export const SMALL = 0.55; // phones, tablets and narrow windows draw it at this scale (Compass.css matches)
const compact = window.matchMedia('(max-width: 760px), (hover: none)');
const hoverPointer = window.matchMedia('(hover: hover) and (pointer: fine)'); // only a real cursor gets walked to
const k = () => (compact.matches ? SMALL : 1);
const pw = () => W * k();
const ph = () => H * k();
const EYE_X = 84; // eye centre, from the pet's left edge
const EYE_UP = 100; // eye centre, from the pet's bottom edge
const SLEEP_MS = 30000; // no pointer, key or scroll activity → asleep
const DRAW_MS = 25000; // idle → spins on its needle and draws a circle
const NEAR = 280; // walks over when the cursor is this close (px, horizontally)
const LANE = 90; // and never strays further than this from its spot
const SPEED = 1.6; // px per frame
const EDGE_Y = 12; // standing on the bottom edge
const CORNER = 120; // within this many px of a bottom corner counts as "in the corner"
const RETURN_MS = 30000; // left anywhere else, it walks to the nearest bottom corner after this long
const LINE_MS = 2800; // how long each greeting line stays up
const MOODS = ['draw', 'celebrate', 'confused', 'peek', 'wave', 'dizzy', 'dance', 'yawn'].map((m) => `is-${m}`);

const POS_KEY = 'sa-pet-pos';
const GREETED_KEY = 'sa-pet-greeted'; // sessionStorage: once per visit
const MET_KEY = 'sa-pet-met'; // localStorage: has this browser been here before?

/** Storage that never throws (blocked storage just means "not remembered"). */
export function readStore(area, key) {
  try {
    return window[area].getItem(key);
  } catch {
    return null;
  }
}
export function writeStore(area, key, value) {
  try {
    window[area].setItem(key, value);
  } catch {
    /* blocked: lasts this visit only */
  }
}

const clampHome = (p) => ({
  x: Math.min(Math.max(0, p.x), Math.max(0, window.innerWidth - pw())),
  y: Math.min(Math.max(0, p.y), Math.max(0, window.innerHeight - ph() - 200)), // leave room for the cloud
});
function loadHome() {
  try {
    const p = JSON.parse(readStore('localStorage', POS_KEY));
    if (Number.isFinite(p?.x) && Number.isFinite(p?.y)) return clampHome(p);
  } catch {
    /* no saved spot */
  }
  return clampHome({ x: 16, y: EDGE_Y });
}

/** The hello happened on the "who's viewing?" stage (pet/AskStage.jsx): count it, so no small one follows. */
export function markGreeted() {
  writeStore('sessionStorage', GREETED_KEY, '1');
  writeStore('localStorage', MET_KEY, '1');
}

function welcomeLines() {
  if (readStore('sessionStorage', GREETED_KEY)) return null;
  writeStore('sessionStorage', GREETED_KEY, '1');
  const met = readStore('localStorage', MET_KEY) === '1';
  writeStore('localStorage', MET_KEY, '1');
  return greetingLines({ met });
}

/**
 * The compass's behaviour, outside React: walking, eyes, moods, sleep, dragging (and walking back to a corner),
 * the reading ruler and what the cloud shows. `setCloud` hands the cloud to React: null, { kind: 'say', text }, { kind: 'menu' } or
 * { kind: 'tour', … }. Features (pet/features.js, pet/tour.js) drive it through the returned api.
 */
export function createEngine({ el, body, eyes, ruler, rulerMark, setCloud }) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let home = loadHome();
  let off = 0; // walking offset from home, towards the cursor
  let pointer = null;
  let drag = null;
  let peekLook = false;
  let last = Date.now(); // last activity
  let still = Date.now(); // last step
  let lastDraw = Date.now();
  let busyUntil = 0;
  let rulerUntil = 0;
  let cloud = null;
  let greeting = []; // pending greeting line timers
  let clicks = [];
  let tipIndex = 0;
  let parkedAt = 0; // when it was left outside a corner (0 = it's in one)
  let returnTo = null; // the corner it's walking to
  let hurry = false; // sent to the corner by a scroll: walk faster
  let raf, sayTimer, moodTimer, peekTimer, greetTimer;
  const subs = {};
  const timers = new Set();

  const has = (c) => el.classList.contains(c);
  const asleep = () => has('is-asleep');
  const interactive = () => !!cloud && cloud.kind !== 'say';
  const corners = () => [16, Math.max(16, window.innerWidth - pw() - 16)]; // bottom-left, bottom-right
  const inCorner = () => home.y <= 40 && corners().some((x) => Math.abs(home.x - x) <= CORNER);
  const scrollMax = () => document.documentElement.scrollHeight - window.innerHeight;
  const longPage = () => scrollMax() > window.innerHeight * 0.5;
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };

  const show = (c) => {
    cloud = c;
    setCloud(c);
  };
  const place = () => {
    el.style.left = `${home.x}px`;
    el.style.bottom = `${home.y}px`;
    if (!interactive()) el.classList.toggle('pet--right', home.x > window.innerWidth / 2);
  };
  const wake = () => {
    last = Date.now();
    el.classList.remove('is-asleep');
  };
  const stopGreeting = () => {
    greeting.forEach(clearTimeout);
    greeting = [];
  };

  const api = {
    reduced,
    on(type, fn) {
      (subs[type] ||= []).push(fn);
      return () => (subs[type] = subs[type].filter((f) => f !== fn));
    },
    emit: (type, ...args) => (subs[type] || []).forEach((f) => f(...args)),
    asleep,
    /** Nothing going on: no cloud, no greeting, no reaction, not being dragged. */
    quiet: () => !cloud && !greeting.length && Date.now() > busyUntil && !drag && !returnTo,
    cloud: () => cloud,
    /** A passive line. Never covers a menu or the tour; without `force` it waits its turn (returns false). */
    say(text, ms = 3400, force = false) {
      if (interactive() || (!force && !api.quiet())) return false;
      wake();
      show({ kind: 'say', text, key: Date.now() });
      clearTimeout(sayTimer);
      sayTimer = setTimeout(() => cloud?.kind === 'say' && show(null), ms);
      return true;
    },
    /** Opens the menu or the tour; ends any greeting or chatter. */
    open(c) {
      stopGreeting();
      clearTimeout(sayTimer);
      el.classList.remove('is-wave');
      busyUntil = 0;
      wake();
      show(c);
    },
    close: () => cloud && show(null),
    toggleMenu() {
      if (cloud?.kind === 'menu') api.close();
      else if (cloud?.kind !== 'tour') api.open({ kind: 'menu' });
    },
    tip: () => api.say(TIPS[tipIndex++ % TIPS.length], 3800, true),
    react(mood, ms = 2400) {
      if (mood !== 'draw' && mood !== 'yawn') {
        wake();
        stopGreeting();
      }
      el.classList.remove(...MOODS);
      void el.offsetWidth; // restart the animation
      el.classList.add(`is-${mood}`);
      peekLook = mood === 'peek';
      busyUntil = Date.now() + ms;
      clearTimeout(moodTimer);
      moodTimer = setTimeout(() => {
        el.classList.remove(`is-${mood}`);
        peekLook = false;
      }, ms);
      if (MOOD_LINES[mood]) api.say(MOOD_LINES[mood], Math.max(ms, 2600), true);
    },
    /** The hello, once per visit, once the tab is actually on screen. */
    greet() {
      const go = () => {
        if (document.visibilityState !== 'visible') return;
        document.removeEventListener('visibilitychange', go);
        greetTimer = later(() => {
          const hello = welcomeLines();
          if (!hello) return;
          api.react('wave', hello.length * LINE_MS);
          greeting = hello.map((text, i) =>
            setTimeout(() => {
              const lastLine = i === hello.length - 1;
              if (lastLine) greeting = [];
              api.say(text, lastLine ? LINE_MS + 800 : LINE_MS, true);
            }, i * LINE_MS)
          );
        }, 500);
      };
      document.addEventListener('visibilitychange', go);
      go();
      subs.destroy = [...(subs.destroy || []), () => document.removeEventListener('visibilitychange', go)];
    },
    later,
  };

  /** A click (or Enter / Space on the button): the menu, unless it's the fifth click in two seconds. */
  const click = () => {
    const now = Date.now();
    clicks = clicks.filter((t) => now - t < 2000).concat(now);
    if (clicks.length >= 5) {
      clicks = [];
      api.close();
      api.react('dizzy', 2800);
      return;
    }
    api.toggleMenu();
  };

  const tick = () => {
    const now = Date.now();
    let walking = false;

    // reading ruler along the bottom edge while scrolling (Compass itself stays in its corner)
    const ruling = now < rulerUntil && longPage(); // cheap test first: longPage() reads scrollHeight, which forces layout
    if (ruling) {
      const p = Math.min(1, Math.max(0, window.scrollY / scrollMax()));
      rulerMark.style.transform = `translateX(${(p * window.innerWidth).toFixed(1)}px)`;
      const pct = `${Math.round(p * 100)}%`;
      if (rulerMark.dataset.pct !== pct) rulerMark.dataset.pct = pct;
    }
    ruler.classList.toggle('is-on', ruling);

    // left in the middle of the page for 30s: walk to the nearest bottom corner and stand there, out of the
    // way (waits while its menu or the tour is open)
    if (parkedAt && !returnTo && !drag && !interactive() && now - parkedAt > RETURN_MS) {
      const [left, right] = corners();
      returnTo = { x: Math.abs(home.x - left) <= Math.abs(home.x - right) ? left : right, y: EDGE_Y };
      wake();
    }
    if (returnTo) {
      const dx = returnTo.x - home.x;
      const dy = returnTo.y - home.y;
      const dist = Math.hypot(dx, dy);
      const step = reduced ? dist : Math.min(dist, SPEED * (hurry ? 3.5 : 1.8));
      if (dist <= step + 0.5) {
        home = returnTo;
        returnTo = null;
        parkedAt = 0;
        hurry = false;
        writeStore('localStorage', POS_KEY, JSON.stringify(home));
      } else {
        home = { x: home.x + (dx / dist) * step, y: home.y + (dy / dist) * step };
        walking = !reduced;
      }
      off = 0;
      place();
    }

    // a few steps towards a nearby cursor, back home when it leaves
    if (!reduced && hoverPointer.matches && !drag && !returnTo && pointer && now > busyUntil && !asleep() && !interactive()) {
      const near = Math.abs(pointer.x - (home.x + EYE_X)) < NEAR && window.innerHeight - pointer.y - home.y < 260;
      const lo = Math.max(-LANE, -home.x);
      const hi = Math.min(LANE, window.innerWidth - pw() - home.x);
      const target = near ? Math.min(hi, Math.max(lo, pointer.x - home.x - EYE_X)) : 0;
      const d = target - off;
      if (Math.abs(d) > (near ? 30 : 1)) {
        off += Math.sign(d) * Math.min(SPEED, Math.abs(d));
        walking = true;
      }
    }
    if (walking) still = now;
    el.classList.toggle('is-walking', walking);
    el.style.transform = `translateX(${off}px)`;

    let ex = 0;
    let ey = 0;
    if (peekLook) [ex, ey] = [3, -2.5];
    else if (pointer && !asleep()) {
      const vx = pointer.x - (home.x + off + EYE_X * k());
      const vy = pointer.y - (window.innerHeight - home.y - EYE_UP * k());
      const dist = Math.hypot(vx, vy) || 1;
      const m = Math.min(1, dist / 160) * 3;
      ex = (vx / dist) * m;
      ey = (vy / dist) * m;
    }
    eyes.style.transform = `translate(${ex}px, ${ey}px)`;

    if (!asleep() && api.quiet() && now - last > SLEEP_MS) el.classList.add('is-asleep');
    if (!reduced && !asleep() && api.quiet() && now - still > 3000 && now - lastDraw > DRAW_MS) {
      lastDraw = now;
      api.react('draw', 1800);
    }
    raf = requestAnimationFrame(tick);
  };

  const onActivity = () => (asleep() ? wake() : (last = Date.now()));
  const onMove = (e) => {
    pointer = { x: e.clientX, y: e.clientY };
    onActivity();
  };
  const onScroll = () => {
    rulerUntil = Date.now() + 1500;
    // parked mid-page and the visitor scrolls on: don't wait out the 30s, head for the corner now
    if (parkedAt && !returnTo && !drag) {
      parkedAt = 1;
      hurry = true;
    }
    onActivity();
  };
  const onPet = (e) => api.react(e.detail, e.detail === 'celebrate' ? 1800 : 2400);
  const onResume = () => {
    clearTimeout(peekTimer);
    peekTimer = setTimeout(() => api.react('peek'), 600);
  };
  const onResize = () => {
    home = clampHome(home);
    off = 0;
    place();
    if (!inCorner() && !parkedAt) parkedAt = Date.now(); // a narrower window can leave it mid-page
  };
  const onOutside = (e) => cloud?.kind === 'menu' && !el.contains(e.target) && api.close();

  // drag to move; a click without movement opens the menu
  const onDown = (e) => {
    if (e.button !== 0) return;
    drag = { sx: e.clientX, sy: e.clientY, x: home.x + off, y: home.y, moved: false };
    returnTo = null;
    body.setPointerCapture(e.pointerId);
  };
  const onDragMove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.sx;
    const dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    if (!drag.moved && cloud?.kind === 'menu') api.close();
    drag.moved = true;
    el.classList.add('is-held');
    off = 0;
    home = clampHome({ x: drag.x + dx, y: drag.y - dy });
    place();
  };
  const onUp = () => {
    if (!drag) return;
    const { moved } = drag;
    drag = null;
    el.classList.remove('is-held');
    wake();
    if (!moved) return click();
    if (home.y <= 30) {
      home.y = EDGE_Y; // dropped near the bottom edge: stand on it
      place();
    }
    parkedAt = inCorner() ? 0 : Date.now(); // a corner is fine; anywhere else, the 30s countdown starts
    writeStore('localStorage', POS_KEY, JSON.stringify(home));
  };
  const onKeyClick = (e) => e.detail === 0 && click(); // Enter / Space (mouse clicks go through onUp)

  place();
  if (!inCorner()) parkedAt = Date.now(); // reloaded with a saved spot mid-page
  raf = requestAnimationFrame(tick);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('keydown', onActivity);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  window.addEventListener(PET_EVENT, onPet);
  window.addEventListener(OPEN_RESUME_EVENT, onResume);
  document.addEventListener('pointerdown', onOutside, true);
  body.addEventListener('pointerdown', onDown);
  body.addEventListener('pointermove', onDragMove);
  body.addEventListener('pointerup', onUp);
  body.addEventListener('pointercancel', onUp);
  body.addEventListener('click', onKeyClick);

  api.destroy = () => {
    cancelAnimationFrame(raf);
    [sayTimer, moodTimer, peekTimer, greetTimer, ...timers].forEach(clearTimeout);
    stopGreeting();
    (subs.destroy || []).forEach((f) => f());
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('keydown', onActivity);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    window.removeEventListener(PET_EVENT, onPet);
    window.removeEventListener(OPEN_RESUME_EVENT, onResume);
    document.removeEventListener('pointerdown', onOutside, true);
    body.removeEventListener('pointerdown', onDown);
    body.removeEventListener('pointermove', onDragMove);
    body.removeEventListener('pointerup', onUp);
    body.removeEventListener('pointercancel', onUp);
    body.removeEventListener('click', onKeyClick);
  };
  return api;
}

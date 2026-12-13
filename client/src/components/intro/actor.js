/*
 * The intro's hero: one fixed image of him, placed by his feet. The intro (spotlight.js) moves him around its stage;
 * land() then jumps him from wherever he is into the empty hero card: he drops in to the waist, his legs hidden
 * behind the card's bottom rim, onto the exact spot of the card's own figure, so the hand-over doesn't show.
 */
import gsap from 'gsap';
import { HERO_H, HERO_LANDED_EVENT, HERO_SRC, HERO_W } from '../../lib/heroFigure.js';

const card = () => document.querySelector('#home .hr__card');
const TILT = -2; // the card's CSS tilt (Hero.css .hr__card rotate), degrees
const BORDER = 3; // the card's border (Hero.css), px

/** The hero card waits empty while he's on his way (Hero.css .is-empty). */
export const emptyBox = () => card()?.classList.add('is-empty');

export function createActor(parent) {
  const el = document.createElement('img');
  Object.assign(el, { src: HERO_SRC, alt: '', width: HERO_W, height: HERO_H, draggable: false, className: 'intro-actor' });
  el.setAttribute('aria-hidden', 'true');
  parent.appendChild(el);
  const p = { x: -9999, y: 0, s: 1 }; // feet (viewport px) and scale; tween these, then render()
  const render = () => gsap.set(el, { x: p.x - el.offsetWidth / 2, y: p.y - el.offsetHeight, scale: p.s });
  gsap.set(el, { transformOrigin: '50% 100%' });
  render();
  return {
    el,
    p,
    render,
    ready: () => (el.decode ? el.decode().catch(() => {}) : Promise.resolve()),
    size: () => ({ w: el.offsetWidth * p.s, h: el.offsetHeight * p.s }),
    /** Out of the intro layer onto the page, same spot and size (before the intro layer moves or fades). */
    detach() {
      if (el.parentNode === document.body) return;
      el.style.height = `${el.offsetHeight}px`;
      el.classList.add('is-free');
      document.body.appendChild(el);
    },
    remove() {
      gsap.killTweensOf([el, p]);
      el.remove();
    },
  };
}

/**
 * Where he ends up in the card, measured live (the card may still be popping in): `feet` is where the card's figure
 * frame has his feet (below the card, hidden), `s` his scale there, and `below(x, y)` how far a point is under the
 * card's inner bottom edge (the rim), along the card's tilted vertical.
 */
function cardSpot(box, fig, actor) {
  const t = (TILT * Math.PI) / 180;
  const u = { x: -Math.sin(t), y: Math.cos(t) }; // the card's "down"
  const c = box.getBoundingClientRect();
  const f = fig.getBoundingClientRect();
  const fh = fig.offsetHeight / 2;
  const cx = c.left + c.width / 2;
  const cy = c.top + c.height / 2;
  const rim = box.offsetHeight / 2 - BORDER;
  return {
    feet: { x: f.left + f.width / 2 + u.x * fh, y: f.top + f.height / 2 + u.y * fh },
    s: fig.offsetHeight / actor.el.offsetHeight,
    below: (x, y) => (x - cx) * u.x + (y - cy) * u.y - rim,
  };
}

/**
 * Jump into the hero card (or, on pages without one, off the bottom of the screen). Into the card, he arcs up over
 * the rim and drops in to the waist: below the rim he's clipped away, and he never grows so tall that his head
 * leaves the screen. `onUpdate` runs each frame, `onLand` just before the card's own figure takes over.
 */
export function land(actor, { duration = 0.85, arc = 170, ease = 'power1.inOut', spin = 10, onUpdate, onLand } = {}) {
  const box = card();
  const fig = box?.querySelector('.hr__figure');
  const from = { ...actor.p, r: gsap.getProperty(actor.el, 'rotation') };
  const h0 = actor.el.offsetHeight;
  if (fig) {
    // high enough that his feet clear the rim at the top of the jump
    const { feet, below } = cardSpot(box, fig, actor);
    const mx = (from.x + feet.x) / 2;
    const my = (from.y + feet.y) / 2;
    arc = Math.max(arc, below(mx, my) + box.offsetHeight * 0.12);
  }
  const target = () => {
    if (!fig) return { x: from.x + 120, y: window.innerHeight + actor.size().h * 1.3, s: from.s, r: 20 };
    const { feet, s } = cardSpot(box, fig, actor);
    return { x: feet.x, y: feet.y, s, r: TILT };
  };
  const t = { k: 0 };
  return gsap
    .timeline()
    .to(t, {
      k: 1,
      duration,
      ease,
      onUpdate() {
        const to = target();
        const k = t.k;
        const p = actor.p;
        p.x = from.x + (to.x - from.x) * k;
        p.y = from.y + (to.y - from.y) * k - Math.sin(Math.PI * k) * arc;
        p.s = from.s + (to.s - from.s) * k;
        if (fig) {
          p.s = Math.min(p.s, Math.max(from.s, (p.y - 12) / h0)); // head stays on screen
          const sunk = k > 0.5 ? Math.max(0, cardSpot(box, fig, actor).below(p.x, p.y)) : 0;
          actor.el.style.clipPath = `inset(0 0 ${sunk / p.s}px 0)`; // legs behind the rim
        }
        actor.render();
        gsap.set(actor.el, { rotation: from.r + (to.r - from.r) * k - Math.sin(Math.PI * k) * spin * Math.sign(to.x - from.x || 1) });
        onUpdate?.();
      },
    })
    .add(() => {
      onLand?.();
      if (fig) {
        box.classList.remove('is-empty', 'is-hit');
        void box.offsetWidth; // restart the bump
        box.classList.add('is-hit');
        window.dispatchEvent(new Event(HERO_LANDED_EVENT));
      }
      actor.remove();
    });
}

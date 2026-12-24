/*
 * The hero, from his Intro video (1280 × 720): every box below is in that video's pixels.
 * The hero card shows the video's region VIEW (waist-up, 2 : 3): the namaskara clip, then a still of his rest pose
 * whose eyes follow the cursor (the still has its eye openings cut out, over the irises, over the eye whites).
 */

/** The part of the video the card shows. */
export const HERO_VIEW = { x: 525, y: 40, w: 260, h: 390 };

/** Namaskara: plays when he says hi; its last frame is the rest still. A replay skips the first moment. */
export const HERO_HELLO = { src: '/avatar/hero-hello.mp4', poster: '/avatar/hero-hello.webp', replayFrom: 0.3 };
export const HERO_REST = '/avatar/hero-rest.webp';
export const HERO_WHITES = { src: '/avatar/hero-eyes.webp', x: 614, y: 139, w: 58, h: 18 };
export const HERO_IRISES = [
  { src: '/avatar/hero-iris-l.webp', x: 618.5, y: 143, w: 14, h: 14.5 },
  { src: '/avatar/hero-iris-r.webp', x: 653, y: 141, w: 14.5, h: 14.5 },
];
export const HERO_GAZE = { x: 1.75, y: 1.25 }; // how far the irises can move

/** Fired on window when the intro has landed on the page (components/intro/zoom.js → sections/Hero.jsx). */
export const HERO_LANDED_EVENT = 'portfolio:hero-landed';

/*
 * Intro "spotlight": a dark stage; a spotlight sweeps around looking for someone while the page loads. It finds him
 * standing centre stage, he hops, and the spot opens up wide enough to show the whole site; then he jumps into the
 * hero card. The dark is a layer with a round hole (CSS mask) over a lit floor, so the hole works in both themes.
 */
import gsap from 'gsap';

export default function spotlight({ root, stage, actor, k }) {
  stage.innerHTML = `
    <i class="is__floor"></i>
    <i class="is__dark"></i>
    <p class="is__line" aria-hidden="true">Looking for the developer<span>…</span></p>`;
  const floor = stage.querySelector('.is__floor');
  const dark = stage.querySelector('.is__dark');
  const line = stage.querySelector('.is__line');
  const vw = () => root.clientWidth;
  const vh = () => root.clientHeight;

  const spot = { x: vw() * 0.12, y: vh() * 0.22, r: Math.min(vw(), vh()) * 0.15 };
  const draw = () => {
    const m = `radial-gradient(circle at ${spot.x}px ${spot.y}px, transparent ${spot.r}px, #000 ${spot.r + 24}px)`;
    dark.style.maskImage = dark.style.webkitMaskImage = m;
  };
  draw();
  gsap.set(actor.el, { opacity: 1 });
  actor.p.x = vw() * 0.5;
  actor.p.y = vh() * 0.86;
  actor.render();

  let tl;
  return {
    enter() {
      // a wandering search round the edges of the stage (he stands in the middle, so it keeps missing him)
      const stops = [
        [0.5, 0.15],
        [0.86, 0.2],
        [0.86, 0.72],
      ];
      tl = gsap.timeline();
      stops.forEach(([x, y]) => tl.to(spot, { x: () => vw() * x, y: () => vh() * y, duration: 0.85 * k, ease: 'sine.inOut', onUpdate: draw }));
      return tl;
    },
    leave(reveal) {
      const { h } = actor.size();
      tl = gsap
        .timeline()
        // found him
        .to(spot, { x: actor.p.x, y: actor.p.y - h * 0.5, r: h * 0.62, duration: 0.6 * k, ease: 'power3.out', onUpdate: draw })
        .add(() => (line.innerHTML = 'Found him.'))
        .to(actor.p, { y: `-=${h * 0.12}`, duration: 0.2 * k, ease: 'power2.out', yoyo: true, repeat: 1, onUpdate: actor.render }, '+=0.15')
        // the spot opens up over the whole page
        .add(() => {
          actor.detach();
          reveal();
        }, '+=0.2')
        .to(line, { opacity: 0, duration: 0.25 })
        .to(spot, { r: () => Math.hypot(vw(), vh()), duration: 0.9 * k, ease: 'power2.in', onUpdate: draw }, '<')
        .to(floor, { opacity: 0, duration: 0.6 * k, ease: 'power1.in' }, '<0.2');
      return tl;
    },
    landing: { duration: 0.9 * k, arc: 200 },
    stop: () => tl?.kill(),
  };
}

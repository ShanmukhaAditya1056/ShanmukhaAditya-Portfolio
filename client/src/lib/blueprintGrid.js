import { Mesh, Program, Renderer, Triangle } from 'ogl';

/**
 * Interactive blueprint grid for the hero (OGL + GLSL).
 * - minor (24px) + major (120px) lines that draw outward from the centre as `reveal` goes 0 → 1
 * - a soft lens that brightens the grid around the cursor
 * - blinking "data" points on major intersections
 * - a ripple ring wherever the visitor clicks
 * Hermes palette only. Returns null when WebGL is unavailable (the CSS grid stays as fallback).
 */
const vertex = /* glsl */ `
  attribute vec2 position;
  void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform vec2 uRes;      // canvas size in CSS px
  uniform float uDpr;
  uniform float uTime;
  uniform float uReveal;
  uniform vec2 uMouse;    // CSS px, top-left origin; -1e4 when away
  uniform vec3 uClick;    // xy CSS px, z = time of click

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  float lines(vec2 p, float cell, float w) {
    vec2 g = abs(fract(p / cell + 0.5) - 0.5) * cell; // distance to nearest line, px
    float d = min(g.x, g.y);
    return 1.0 - smoothstep(0.0, w, d);
  }

  void main() {
    vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr; // CSS px, top-left origin
    vec3 bg = vec3(0.0, 0.0, 0.761);   // #0000C2
    vec3 deep = vec3(0.0, 0.0, 0.569); // #000091
    vec3 tert = vec3(0.157, 0.157, 0.914);
    vec3 ink = vec3(0.949);

    // vignette toward the edges
    vec2 uv = p / uRes;
    vec3 col = mix(bg, deep, smoothstep(0.35, 1.1, length((uv - vec2(0.62, 0.45)) * vec2(1.2, 1.0))));

    // reveal: lines grow out from the centre
    float rad = length(p - uRes * 0.5) / length(uRes * 0.5);
    float shown = smoothstep(rad - 0.08, rad, uReveal * 1.15);

    // cursor lens
    float md = length(p - uMouse);
    float lens = exp(-md * md / (2.0 * 170.0 * 170.0));

    float minor = lines(p, 24.0, 0.9) * (0.05 + lens * 0.12);
    float major = lines(p, 120.0, 1.1) * (0.11 + lens * 0.3);

    // blinking points on major intersections
    vec2 cellId = floor(p / 120.0 + 0.5);
    vec2 toNode = p - cellId * 120.0;
    float blink = step(0.86, hash(cellId)) * (0.5 + 0.5 * sin(uTime * 2.0 + hash(cellId + 3.1) * 6.28));
    float node = (1.0 - smoothstep(1.5, 3.0, length(toNode))) * (0.15 + blink * 0.65 + lens * 0.4);

    // click ripple
    float age = uTime - uClick.z;
    float ring = 0.0;
    if (age > 0.0 && age < 1.6) {
      float r = age * 520.0;
      float dd = abs(length(p - uClick.xy) - r);
      ring = (1.0 - smoothstep(0.0, 2.5, dd)) * (1.0 - age / 1.6) * 0.55;
      major += lines(p, 120.0, 1.1) * exp(-dd * dd / 900.0) * (1.0 - age / 1.6) * 0.6;
    }

    float a = (minor + major + node) * shown + ring;
    col = mix(col, tert, lens * 0.18);
    col = mix(col, ink, clamp(a, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createBlueprintGrid(host, { reducedMotion = false } = {}) {
  let renderer;
  try {
    renderer = new Renderer({ dpr: Math.min(window.devicePixelRatio || 1, 1.5), alpha: false, antialias: false });
  } catch {
    return null;
  }
  const { gl } = renderer;
  if (!gl) return null;
  const canvas = gl.canvas;
  canvas.className = 'bp__grid-gl';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.engine = 'ogl-grid';

  const uniforms = {
    uRes: { value: [1, 1] },
    uDpr: { value: renderer.dpr },
    uTime: { value: 0 },
    uReveal: { value: reducedMotion ? 1 : 0 },
    uMouse: { value: [-1e4, -1e4] },
    uClick: { value: [0, 0, -10] },
  };
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program: new Program(gl, { vertex, fragment, uniforms }) });

  const resize = () => {
    renderer.setSize(host.clientWidth, host.clientHeight);
    uniforms.uRes.value = [host.clientWidth, host.clientHeight];
  };
  resize();
  host.prepend(canvas);
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  // Smoothed cursor, in host-local px
  const target = [-1e4, -1e4];
  const onMove = (e) => {
    const r = host.getBoundingClientRect();
    target[0] = e.clientX - r.left;
    target[1] = e.clientY - r.top;
    if (uniforms.uMouse.value[0] < -1e3) uniforms.uMouse.value = [...target];
  };
  const onLeave = () => {
    target[0] = target[1] = -1e4;
    uniforms.uMouse.value = [-1e4, -1e4];
  };
  const onDown = (e) => {
    const r = host.getBoundingClientRect();
    uniforms.uClick.value = [e.clientX - r.left, e.clientY - r.top, uniforms.uTime.value];
  };
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerleave', onLeave);
  host.addEventListener('pointerdown', onDown);

  // Render only while the hero is on screen
  let visible = true;
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(loop);
  });
  io.observe(host);

  let raf = 0;
  const start = performance.now();
  function loop(t) {
    raf = 0;
    if (!visible) return;
    uniforms.uTime.value = (t - start) / 1000;
    const m = uniforms.uMouse.value;
    if (target[0] > -1e3) uniforms.uMouse.value = [m[0] + (target[0] - m[0]) * 0.12, m[1] + (target[1] - m[1]) * 0.12];
    renderer.render({ scene: mesh });
    if (!reducedMotion) raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    canvas,
    uniforms,
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown);
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

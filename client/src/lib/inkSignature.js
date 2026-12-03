import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';

/**
 * Wet-ink signature for the intro (OGL + GLSL).
 * The signature PNG is used only as an alpha mask; the shader paints it in palette ink:
 *  - progress: a noise-ragged writing front moves left → right
 *  - fresh ink is wet (blue-tinted, with a bleed halo) and dries to #F2F2F2 behind the front
 *  - sheen: a soft highlight band that sweeps across once the signature is complete
 *  - dissolve: the ink breaks up along noise and drifts upward (exit)
 * Resolves to null when WebGL is unavailable, so the caller keeps its CSS fallback.
 */
const PAD = 0.08; // canvas padding around the signature (fraction of the canvas), room for bleed + drift

const vertex = /* glsl */ `
  attribute vec2 uv;
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform sampler2D tMap;
  uniform float uTime;
  uniform float uProgress;
  uniform float uSheen;
  uniform float uDissolve;
  uniform float uPad;
  uniform float uAspect;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
  float ink(vec2 suv) {
    vec2 inside = step(vec2(0.0), suv) * step(suv, vec2(1.0));
    return texture2D(tMap, suv).a * inside.x * inside.y;
  }

  void main() {
    vec2 p = vUv * vec2(uAspect, 1.0);

    // Exit: ink lifts and breaks up along noise
    float dn = fbm(p * 7.0 + 3.1);
    vec2 uv = vUv;
    uv.y -= uDissolve * uDissolve * (0.25 + dn * 0.35);
    uv.x += (dn - 0.5) * 0.04 * uDissolve;

    vec2 suv = (uv - uPad) / (1.0 - 2.0 * uPad);
    float a = ink(suv);

    // Wet bleed: alpha gathered from a small, noise-rotated ring around the pixel
    float n = fbm(p * 5.0 + uTime * 0.15);
    float bleed = 0.0;
    for (int i = 0; i < 8; i++) {
      float ang = float(i) * 0.7854 + n * 6.2831;
      bleed += ink(suv + vec2(cos(ang), sin(ang) * uAspect) * 0.013 * (0.5 + n));
    }
    bleed /= 8.0;

    // Writing front (in signature x), ragged by noise so the edge feels like ink soaking in
    float front = uProgress * 1.3 - 0.15;
    float d = front - suv.x + (fbm(p * vec2(4.0, 9.0) + uTime * 0.3) - 0.5) * 0.09;
    float written = smoothstep(0.0, 0.02, d);
    float wet = (1.0 - smoothstep(0.0, 0.3, d)) * written; // 1 right behind the front, 0 once dry

    // Spatter: sparse droplets flicked off the pen near the strokes, drying away with the ink
    vec2 cell = floor(suv * vec2(140.0, 140.0 / uAspect));
    float r = hash(cell);
    vec2 cuv = fract(suv * vec2(140.0, 140.0 / uAspect)) - 0.5;
    float drop = step(0.982, r) * smoothstep(0.32, 0.08, length(cuv) / (0.4 + r * 0.6));
    float spatter = drop * smoothstep(0.0, 0.08, bleed) * (1.0 - smoothstep(0.0, 0.05, bleed - 0.9)) * wet;

    float alpha = a * written + bleed * wet * 0.85 + spatter * 0.8;

    // Dissolve threshold with a bright edge
    float keep = smoothstep(uDissolve - 0.04, uDissolve + 0.04, dn + 0.08 - uDissolve * 0.1);
    float edge = (1.0 - abs(keep * 2.0 - 1.0)) * step(0.001, uDissolve);
    alpha *= mix(keep, 1.0, 1.0 - step(0.001, uDissolve));

    vec3 dry = vec3(0.949);                 // #F2F2F2
    vec3 wetInk = vec3(0.157, 0.157, 0.914); // #2828E9
    vec3 col = mix(dry, mix(dry, wetInk, 0.75), wet);

    float sheen = exp(-pow((suv.x - suv.y * 0.35 - uSheen) * 7.0, 2.0));
    col = mix(col, vec3(1.0), sheen * 0.35 + edge * 0.6);

    alpha = clamp(alpha, 0.0, 1.0);
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/** Mounts the ink canvas over `host` (the signature box). Returns a controller, or null on failure. */
export async function createInkSignature(host, src = '/signature.png') {
  let renderer;
  let image;
  try {
    image = await loadImage(src);
    renderer = new Renderer({ dpr: Math.min(window.devicePixelRatio || 1, 2), alpha: true, premultipliedAlpha: true, antialias: true });
  } catch {
    return null;
  }
  const { gl } = renderer;
  if (!gl) return null;
  const canvas = gl.canvas;
  canvas.className = 'intro__ink';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.engine = 'ogl-ink';

  const texture = new Texture(gl, { image, generateMipmaps: false });
  const uniforms = {
    tMap: { value: texture },
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uSheen: { value: -0.5 },
    uDissolve: { value: 0 },
    uPad: { value: PAD },
    uAspect: { value: 1 },
  };
  const program = new Program(gl, { vertex, fragment, uniforms, transparent: true });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });

  const resize = () => {
    const w = host.offsetWidth / (1 - 2 * PAD);
    const h = host.offsetHeight / (1 - 2 * PAD);
    renderer.setSize(w, h);
    Object.assign(canvas.style, { width: `${w}px`, height: `${h}px`, left: `${-PAD * w}px`, top: `${-PAD * h}px` });
    uniforms.uAspect.value = w / h;
  };
  resize();
  host.appendChild(canvas);
  window.addEventListener('resize', resize);

  let raf = 0;
  const start = performance.now();
  const loop = (t) => {
    uniforms.uTime.value = (t - start) / 1000;
    renderer.render({ scene: mesh });
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return {
    canvas,
    uniforms,
    /** writing front in signature x (0..1), for placing the pen nib */
    front: () => Math.min(1, Math.max(0, uniforms.uProgress.value * 1.3 - 0.15)),
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

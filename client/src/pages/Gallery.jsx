import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Box } from 'lucide-react';
import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { Color3, Color4, Vector3 } from '@babylonjs/core/Maths/math';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateDisc } from '@babylonjs/core/Meshes/Builders/discBuilder';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { PointerEventTypes } from '@babylonjs/core/Events/pointerEvents';
import { Animation } from '@babylonjs/core/Animations/animation';
import '@babylonjs/core/Culling/ray'; // mesh picking
import '@babylonjs/core/Animations/animatable'; // scene.beginAnimation
import projects from '../../../shared/projects.json';
import { css, hex, useThemeVersion } from '../lib/palette.js';
import { Link } from '../lib/router.jsx';
import { hasWebGL } from '../lib/webgl.js';

/** Three stations, laid out on a circle. Content comes from shared/projects.json; tone is a palette name (lib/palette.js). */
const STATIONS = [
  { id: 'mulegraph-ai', path: '/projects/mulegraph-ai', tone: 'red' },
  { id: 'devtrack-se-platform', path: '/projects/devtrack', tone: 'ink' },
  { id: 'cyberguard-ai', path: '/projects/cyberguard-ai', tone: 'red-text' },
].map((s, i) => ({ ...s, angle: (i / 3) * Math.PI * 2 - Math.PI / 2, project: projects.find((p) => p.id === s.id) }));

/** Station panel art: title + first words of the summary, drawn into a DynamicTexture. */
function drawPanel(tex, station) {
  const ctx = tex.getContext();
  const { width: w, height: h } = tex.getSize();
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, hex('ground-2'));
  g.addColorStop(1, hex('cream'));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = hex(station.tone);
  ctx.fillRect(0, 0, w, 10);
  ctx.fillStyle = hex('ink');
  ctx.font = 'bold 54px Montserrat, sans-serif';
  ctx.fillText(station.project.title.split(' — ')[0], 40, 110);
  ctx.font = '30px Montserrat, sans-serif';
  ctx.fillStyle = css('ink', 0.8);
  const words = station.project.outcome.split(' ');
  let line = '';
  let y = 180;
  for (const word of words) {
    if (ctx.measureText(`${line}${word} `).width > w - 80) {
      ctx.fillText(line, 40, y);
      line = '';
      y += 44;
      if (y > h - 90) break;
    }
    line += `${word} `;
  }
  if (y <= h - 90) ctx.fillText(line, 40, y);
  ctx.font = '26px JetBrains Mono, monospace';
  ctx.fillStyle = hex(station.tone);
  ctx.fillText(station.project.stack.slice(0, 3).join(' · '), 40, h - 40);
  tex.update();
}

/**
 * Babylon.js 3D gallery: a separately loaded route (own chunk) with three project stations around
 * a yellow disc floor. Click a station (or use the HTML station buttons) to glide the camera to it;
 * the HTML panel carries the same information as the 3D labels. Engine disposed on leave.
 */
export default function Gallery() {
  const canvas = useRef(null);
  const api = useRef(null);
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState(() => !hasWebGL());
  const [lost, setLost] = useState(false);
  const theme = useThemeVersion(); // day/night: rebuild the scene in the new colours

  useEffect(() => {
    if (failed) return undefined;
    let engine;
    try {
      engine = new Engine(canvas.current, true, { preserveDrawingBuffer: false, stencil: true });
    } catch {
      setFailed(true);
      return undefined;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new Scene(engine);
    scene.clearColor = Color4.FromHexString(`${hex('cream')}FF`);

    const camera = new ArcRotateCamera('cam', STATIONS[0].angle + Math.PI, 1.15, 11, new Vector3(0, 1.2, 0), scene);
    camera.lowerRadiusLimit = 6;
    camera.upperRadiusLimit = 16;
    camera.upperBetaLimit = 1.45;
    camera.wheelDeltaPercentage = 0.01;
    camera.attachControl(canvas.current, true);

    new HemisphericLight('sky', new Vector3(0, 1, 0), scene).intensity = 0.9;
    const glow = new PointLight('glow', new Vector3(0, 4, 0), scene);
    glow.diffuse = Color3.FromHexString(hex('red'));
    glow.intensity = 0.6;

    const floor = CreateDisc('floor', { radius: 9, tessellation: 96 }, scene);
    floor.rotation.x = Math.PI / 2;
    const floorMat = new StandardMaterial('floorMat', scene);
    floorMat.diffuseColor = Color3.FromHexString(hex('ground'));
    floorMat.specularColor = Color3.Black();
    floorMat.alpha = 0.92;
    floor.material = floorMat;

    const ring = CreateTorus('ring', { diameter: 9, thickness: 0.05, tessellation: 96 }, scene);
    const ringMat = new StandardMaterial('ringMat', scene);
    ringMat.emissiveColor = Color3.FromHexString(hex('ink'));
    ring.material = ringMat;

    const pickables = new Map();
    STATIONS.forEach((s, i) => {
      const x = Math.cos(s.angle) * 4.5;
      const z = Math.sin(s.angle) * 4.5;
      const plinth = CreateCylinder(`plinth${i}`, { height: 0.6, diameter: 1.6, tessellation: 48 }, scene);
      plinth.position.set(x, 0.3, z);
      const pm = new StandardMaterial(`pm${i}`, scene);
      pm.diffuseColor = Color3.FromHexString(hex('ground-2'));
      pm.emissiveColor = Color3.FromHexString(hex(s.tone)).scale(0.25);
      plinth.material = pm;

      const panel = CreatePlane(`panel${i}`, { width: 3.2, height: 2, sideOrientation: 2 }, scene);
      panel.position.set(x, 1.9, z);
      panel.billboardMode = 2; // Mesh.BILLBOARDMODE_Y: turns to face the camera so the text always reads
      const tex = new DynamicTexture(`tex${i}`, { width: 1024, height: 640 }, scene, true);
      drawPanel(tex, s);
      const mat = new StandardMaterial(`panelMat${i}`, scene);
      mat.diffuseTexture = tex;
      mat.emissiveTexture = tex;
      mat.specularColor = Color3.Black();
      mat.backFaceCulling = false;
      panel.material = mat;
      pickables.set(plinth.name, i);
      pickables.set(panel.name, i);
    });

    const focus = (i) => {
      const target = STATIONS[i].angle;
      // shortest rotation to face the station from outside
      let alpha = target;
      while (alpha - camera.alpha > Math.PI) alpha -= Math.PI * 2;
      while (camera.alpha - alpha > Math.PI) alpha += Math.PI * 2;
      if (reduced) {
        camera.alpha = alpha;
        camera.radius = 9;
        return;
      }
      Animation.CreateAndStartAnimation('a', camera, 'alpha', 60, 50, camera.alpha, alpha, Animation.ANIMATIONLOOPMODE_CONSTANT);
      Animation.CreateAndStartAnimation('r', camera, 'radius', 60, 50, camera.radius, 9, Animation.ANIMATIONLOOPMODE_CONSTANT);
    };
    scene.onPointerObservable.add((info) => {
      if (info.type !== PointerEventTypes.POINTERTAP) return;
      const i = pickables.get(info.pickInfo?.pickedMesh?.name);
      if (i !== undefined) setActive(i);
    });

    if (!reduced) scene.registerBeforeRender(() => (ring.rotation.y += 0.002));
    engine.runRenderLoop(() => scene.render());
    // Babylon rebuilds its GPU resources itself; this only tells the visitor what is happening
    engine.onContextLostObservable.add(() => setLost(true));
    engine.onContextRestoredObservable.add(() => setLost(false));
    const onResize = () => engine.resize();
    window.addEventListener('resize', onResize);
    api.current = { focus };
    focus(0);

    return () => {
      window.removeEventListener('resize', onResize);
      api.current = null;
      scene.dispose();
      engine.dispose();
    };
  }, [theme, failed]);

  useEffect(() => api.current?.focus(active), [active]);

  const station = STATIONS[active];
  return (
    <section className="relative" aria-labelledby="gallery-title">
      <div className="relative h-[calc(100dvh-0px)] w-full overflow-hidden bg-av-cream">
        {!failed && <canvas ref={canvas} className="block h-full w-full touch-none outline-none" data-engine="babylon" aria-label="3D gallery with three project stations. Use the station buttons to move between them." />}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 pt-20 sm:p-6 sm:pt-24">
          <div className="pointer-events-auto flex flex-wrap items-center gap-3">
            <Link to="/#projects" className="btn-glass rounded-full px-4 py-2 text-[14px]">
              <ArrowLeft className="size-4" aria-hidden="true" /> Exit gallery
            </Link>
            <h1 id="gallery-title" tabIndex={-1} className="flex items-center gap-2 text-[18px] font-bold text-ivory outline-none">
              <Box className="size-5 text-gold-soft" aria-hidden="true" /> 3D Project Gallery
            </h1>
          </div>
          <div className="pointer-events-auto surface max-w-[460px] p-5">
            <p className="type-eyebrow">Station {active + 1} of {STATIONS.length}</p>
            <h2 className="type-h3 mt-1.5">{station.project.title.split(' — ')[0]}</h2>
            <p className="type-body mt-2 text-[14px]">{station.project.outcome}</p>
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Stations">
              {STATIONS.map((s, i) => (
                <button key={s.id} type="button" aria-pressed={active === i} onClick={() => setActive(i)} className={`pg-chip ${active === i ? 'is-on' : ''}`}>
                  {s.project.title.split(' — ')[0]}
                </button>
              ))}
            </div>
            <Link to={station.path} className="text-link mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold">
              <BookOpen className="size-4" aria-hidden="true" /> {station.path.startsWith('/projects') ? 'Read the case study' : 'See it in Projects'}
            </Link>
            {failed && (
              <p className="mt-3 text-[13px] text-blossom-soft" role="status">
                3D is unavailable in this browser; the stations are listed above.
              </p>
            )}
            {lost && (
              <p className="mt-3 text-[13px] text-blossom-soft" role="status">
                The graphics context was lost. The room returns when the browser restores it.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { getProject, types } from '@theatre/core';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { hex, useThemeVersion } from '../lib/palette.js';

/**
 * Network sculpture: Three.js geometry + materials, rendered through React Three Fiber, with a
 * Theatre.js camera sequence (play / pause / replay). The Theatre keyframes live in THEATRE_STATE
 * (the same JSON shape Theatre Studio exports), so no studio UI ships to visitors.
 */
const SEQ_LENGTH = 9;
const kf = (id, position, value, last = false) => ({ id, position, value, connectedRight: !last, handles: [0.5, 1, 0.5, 0], type: 'bezier' });
const THEATRE_STATE = {
  sheetsById: {
    Orbit: {
      staticOverrides: { byObject: {} },
      sequence: {
        type: 'PositionalSequence',
        length: SEQ_LENGTH,
        subUnitsPerUnit: 30,
        tracksByObject: {
          Camera: {
            trackIdByPropPath: { '["position","x"]': 'cx', '["position","y"]': 'cy', '["position","z"]': 'cz' },
            trackData: {
              cx: { type: 'BasicKeyframedTrack', keyframes: [kf('x0', 0, 0), kf('x1', 3, 6.5), kf('x2', 6, -5.5), kf('x3', SEQ_LENGTH, 0, true)] },
              cy: { type: 'BasicKeyframedTrack', keyframes: [kf('y0', 0, 1.5), kf('y1', 3, 3.5), kf('y2', 6, -2.5), kf('y3', SEQ_LENGTH, 1.5, true)] },
              cz: { type: 'BasicKeyframedTrack', keyframes: [kf('z0', 0, 9), kf('z1', 3, 4.5), kf('z2', 6, 5.5), kf('z3', SEQ_LENGTH, 9, true)] },
            },
          },
        },
      },
    },
  },
  definitionVersion: '0.4.0',
  revisionHistory: ['portfolio-network-sculpture'],
};

/** Nodes on a distorted shell, linked to their nearest neighbours. */
function useNetwork(count = 140, radius = 2.6) {
  return useMemo(() => {
    const rnd = (() => {
      let s = 7;
      return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    })();
    const pts = Array.from({ length: count }, () => {
      const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize();
      return v.multiplyScalar(radius * (0.8 + rnd() * 0.35));
    });
    const seg = [];
    pts.forEach((p, i) => {
      pts
        .map((q, j) => [j, p.distanceTo(q)])
        .filter(([j]) => j > i)
        .sort((a, b) => a[1] - b[1])
        .slice(0, 2)
        .forEach(([j]) => seg.push(p, pts[j]));
    });
    return { pts, lines: new THREE.BufferGeometry().setFromPoints(seg) };
  }, [count, radius]);
}

function Sculpture({ reduced }) {
  const group = useRef();
  const nodes = useRef();
  const { pts, lines } = useNetwork();
  useEffect(() => {
    const m = new THREE.Matrix4();
    pts.forEach((p, i) => nodes.current.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
    nodes.current.instanceMatrix.needsUpdate = true;
    pts.forEach((_, i) => nodes.current.setColorAt(i, new THREE.Color(i % 5 === 0 ? hex('ink') : hex('red'))));
    nodes.current.instanceColor.needsUpdate = true;
  }, [pts]);
  useFrame((_, dt) => {
    if (!reduced) group.current.rotation.y += dt * 0.12;
  });
  return (
    <group ref={group}>
      <mesh>
        <torusKnotGeometry args={[1.05, 0.32, 220, 32]} />
        <meshPhysicalMaterial color={hex('red')} roughness={0.12} metalness={0.1} transmission={0.85} thickness={1.2} ior={1.35} clearcoat={1} />
      </mesh>
      <instancedMesh ref={nodes} args={[undefined, undefined, pts.length]}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshStandardMaterial emissive={hex('ink')} emissiveIntensity={0.6} roughness={0.35} metalness={0.6} />
      </instancedMesh>
      <lineSegments geometry={lines}>
        <lineBasicMaterial color={hex('ink')} transparent opacity={0.28} />
      </lineSegments>
    </group>
  );
}

/** Drives the R3F camera from the Theatre.js object. */
function TheatreCamera({ sheet }) {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    const obj = sheet.object('Camera', { position: { x: types.number(0), y: types.number(1.5), z: types.number(9) } });
    const unsubscribe = obj.onValuesChange((v) => {
      camera.position.set(v.position.x, v.position.y, v.position.z);
      camera.lookAt(0, 0, 0);
    });
    return () => {
      unsubscribe();
      sheet.detachObject('Camera');
    };
  }, [sheet, camera]);
  return null;
}

let projectSingleton = null;
const theatreProject = () => (projectSingleton ??= getProject('Portfolio Network Sculpture', { state: THEATRE_STATE }));

export default function NetworkSculpture() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sheet = useMemo(() => theatreProject().sheet('Orbit'), []);
  const [playing, setPlaying] = useState(false);
  const theme = useThemeVersion(); // day/night: remount the scene in the new colours
  const [position, setPosition] = useState(0);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setPosition(sheet.sequence.position);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    theatreProject().ready.then(() => {
      if (!reduced) play();
    });
    return () => {
      cancelAnimationFrame(raf);
      sheet.sequence.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet]);

  const play = () => {
    if (sheet.sequence.position >= SEQ_LENGTH - 0.01) sheet.sequence.position = 0;
    setPlaying(true);
    sheet.sequence.play({ range: [0, SEQ_LENGTH] }).then(() => setPlaying(false));
  };
  const pause = () => {
    sheet.sequence.pause();
    setPlaying(false);
  };
  const replay = () => {
    sheet.sequence.pause();
    sheet.sequence.position = 0;
    play();
  };

  return (
    <div>
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/12 bg-av-cream">
        <Canvas key={theme} dpr={[1, 1.5]} camera={{ position: [0, 1.5, 9], fov: 45 }} gl={{ antialias: true }} data-engine="r3f" aria-hidden="true">
          <color attach="background" args={[hex('cream')]} />
          <ambientLight intensity={0.4} />
          <directionalLight position={[4, 6, 5]} intensity={2.2} color={hex('ink')} />
          <pointLight position={[-4, -2, 3]} intensity={30} color={hex('red')} />
          <Sculpture reduced={reduced} />
          <TheatreCamera sheet={sheet} />
        </Canvas>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {playing ? (
          <button type="button" onClick={pause} className="pg-btn">
            <Pause className="size-4" aria-hidden="true" /> Pause camera
          </button>
        ) : (
          <button type="button" onClick={play} className="pg-btn">
            <Play className="size-4" aria-hidden="true" /> Play camera
          </button>
        )}
        <button type="button" onClick={replay} className="pg-btn">
          <RotateCcw className="size-4" aria-hidden="true" /> Replay
        </button>
        <span className="ml-1 font-mono text-[12px] text-ivory/75" data-theatre-position={position.toFixed(2)}>
          Sequence {position.toFixed(1)}s / {SEQ_LENGTH}s
        </span>
      </div>
    </div>
  );
}

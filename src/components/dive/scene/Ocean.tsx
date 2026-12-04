'use client';

// Ocean environment: depth-graded water colour and light, the surface seen from below,
// light shafts, a cliff wall with rock shelves, the seafloor and a few distant silhouettes.

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BackSide,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  FogExp2,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
} from 'three';
import { dive, isReducedMotion } from '../journey/store';
import { BEACON, CAPSULES, LOG_STATIONS, SKILL_STATION, SURFACE_STATION } from '../journey/world';
import { portfolio } from '@/content/portfolio';
import { gradientTexture, materials, surfaceTexture } from './materials';
import { fbm, seeded } from './noise';

const SHALLOW = new Color('#0e4352');
const DEEP = new Color('#030B15');
const TOP_SHALLOW = new Color('#5fb3bf');
const TOP_DEEP = new Color('#0a2a3a');

/** Updates fog, background, sky dome and global light from the camera depth. */
function DepthLighting({ dome }: { dome: React.RefObject<Mesh | null> }) {
  const hemi = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const work = useRef({ fog: new Color(), top: new Color() });

  useFrame(({ camera, scene }) => {
    const depth = Math.max(0, -camera.position.y);
    const f = Math.min(1, depth / 72);
    const w = work.current;
    w.fog.copy(SHALLOW).lerp(DEEP, Math.pow(f, 0.55));
    w.top.copy(TOP_SHALLOW).lerp(TOP_DEEP, Math.pow(f, 0.7));
    if (scene.fog instanceof FogExp2) {
      scene.fog.color.copy(w.fog);
      scene.fog.density = 0.044 + f * 0.008;
    }
    scene.environmentIntensity = 0.9 - f * 0.6;
    if (hemi.current) hemi.current.intensity = 1.5 - f * 1.15;
    if (sun.current) {
      sun.current.intensity = 2.4 * (1 - f) + 0.12;
      sun.current.position.set(camera.position.x + 6, camera.position.y + 30, camera.position.z + 4);
      sun.current.target.position.set(camera.position.x, camera.position.y - 10, camera.position.z - 6);
      sun.current.target.updateMatrixWorld();
    }
    const d = dome.current;
    if (d) {
      d.position.copy(camera.position);
      const mat = d.material as ShaderMaterial;
      mat.uniforms.uFog.value.copy(w.fog);
      mat.uniforms.uTop.value.copy(w.top);
    }
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={['#5aa7b4', '#02060c', 1.5]} />
      <directionalLight ref={sun} color="#cfefff" intensity={2.4} />
    </>
  );
}

function SkyDome({ domeRef }: { domeRef: React.RefObject<Mesh | null> }) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { uFog: { value: new Color() }, uTop: { value: new Color() } },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uFog;
          uniform vec3 uTop;
          varying vec3 vDir;
          void main() {
            float up = smoothstep(0.05, 0.95, vDir.y);
            gl_FragColor = vec4(mix(uFog, uTop, up * up), 1.0);
          }`,
      }),
    [],
  );
  const geometry = useMemo(() => new SphereGeometry(180, 32, 16), []);
  return <mesh ref={domeRef} geometry={geometry} material={material} renderOrder={-1} frustumCulled={false} />;
}

function Surface() {
  const ref = useRef<Mesh>(null);
  const material = useMemo(() => {
    const tex = surfaceTexture();
    return new MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.85, side: DoubleSide, depthWrite: false });
  }, []);
  useFrame((state, delta) => {
    const mesh = ref.current;
    if (!mesh || isReducedMotion(dive.get())) return;
    const map = (mesh.material as MeshBasicMaterial).map;
    if (map) {
      map.offset.x += delta * 0.006;
      map.offset.y += delta * 0.004;
    }
  });
  return (
    <mesh ref={ref} material={material} position={[0, 0, -20]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[260, 260]} />
    </mesh>
  );
}

function LightShafts({ count }: { count: number }) {
  const group = useRef<Group>(null);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        map: gradientTexture(),
        color: '#9fe3ef',
        transparent: true,
        opacity: 0.11,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      }),
    [],
  );
  const shafts = useMemo(() => {
    const rnd = seeded(42);
    return Array.from({ length: count }, (_, i) => ({
      x: -14 + (i / Math.max(count - 1, 1)) * 26 + (rnd() - 0.5) * 4,
      z: -14 + rnd() * 16,
      w: 1.4 + rnd() * 2.4,
      tilt: 0.18 + rnd() * 0.12,
      phase: rnd() * Math.PI * 2,
    }));
  }, [count]);
  useFrame((state) => {
    if (!group.current || isReducedMotion(dive.get())) return;
    const t = state.clock.elapsedTime;
    group.current.children.forEach((c, i) => {
      c.scale.x = 1 + Math.sin(t * 0.25 + shafts[i]?.phase) * 0.25;
    });
  });
  return (
    <group ref={group}>
      {shafts.map((s, i) => (
        <group key={i} position={[s.x, -15, s.z]} rotation={[0, 0, s.tilt]}>
          <mesh material={material}>
            <planeGeometry args={[s.w, 32]} />
          </mesh>
          <mesh material={material} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[s.w, 32]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function rockGeometry(radius: number, height: number, seed: number, taper = 0.85) {
  const g = new CylinderGeometry(radius * taper, radius * 1.15, height, 14, 5);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = fbm(x * 0.6 + seed, y * 0.6, z * 0.6 - seed, 3);
    const top = y > height / 2 - 0.01;
    const k = 1 + n * 0.35;
    pos.setXYZ(i, x * k, top ? y + n * 0.25 : y + n * 0.2, z * k);
  }
  g.translate(0, -height / 2, 0);
  g.computeVertexNormals();
  return g;
}

/** Rock with its top at the given position. */
export function Rock({
  position,
  radius,
  height,
  seed,
  taper,
  scale,
  dark,
}: {
  position: [number, number, number];
  radius: number;
  height: number;
  seed: number;
  taper?: number;
  scale?: [number, number, number];
  dark?: boolean;
}) {
  const geometry = useMemo(() => rockGeometry(radius, height, seed, taper), [radius, height, seed, taper]);
  const m = materials();
  return <mesh geometry={geometry} material={dark ? m.rockDark : m.rock} position={position} scale={scale} />;
}

function CliffWall() {
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(130, 92, 90, 64);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      let y = pos.getY(i);
      // Ragged, receding upper edge so the wall never reads as a straight horizon.
      const band = Math.max(0, (y - 30) / 16);
      y += band * (fbm(x * 0.07, 3, 1) * 16 - 6);
      const bulge = fbm(x * 0.045, y * 0.045, 2) * 7 + fbm(x * 0.18, y * 0.18, 5) * 1.6;
      const curve = Math.pow(x / 55, 2) * 14;
      pos.setXYZ(i, x, y, bulge + curve - band * band * 14);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={geometry} material={materials().rockDark} position={[0, -60, -19]} />;
}

function Seafloor() {
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(150, 110, 70, 50);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = fbm(x * 0.08, 0, z * 0.08) * 1.8 + Math.max(0, -z - 6) * 0.25;
      pos.setY(i, y);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={geometry} material={materials().rock} position={[0, -73.4, -10]} />;
}

/** A slow, distant whale-like silhouette near the upper water column. */
function DistantSilhouette() {
  const ref = useRef<Group>(null);
  const m = materials();
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const reduced = isReducedMotion(dive.get());
    const t = reduced ? 20 : state.clock.elapsedTime;
    g.position.set(-70 + ((t * 0.9) % 140), -9 + Math.sin(t * 0.05) * 1.5, -48);
    g.rotation.z = Math.sin(t * 0.3) * 0.04;
  });
  return (
    <group ref={ref}>
      <mesh material={m.rockDark} scale={[7, 1.5, 1.7]}>
        <sphereGeometry args={[1, 16, 10]} />
      </mesh>
      <mesh material={m.rockDark} position={[-7.4, 0.2, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1.6, 0.6, 0.25]}>
        <coneGeometry args={[1, 2.4, 3]} />
      </mesh>
      <mesh material={m.rockDark} position={[1.5, -1.2, 0.8]} rotation={[0.4, 0, -0.5]} scale={[1.8, 0.15, 0.5]}>
        <sphereGeometry args={[1, 8, 6]} />
      </mesh>
    </group>
  );
}

export function Ocean({ lowEffects }: { lowEffects: boolean }) {
  const dome = useRef<Mesh>(null);
  return (
    <>
      <DepthLighting dome={dome} />
      <SkyDome domeRef={dome} />
      <Surface />
      <LightShafts count={lowEffects ? 3 : 7} />
      <CliffWall />
      <Seafloor />
      <DistantSilhouette />

      {/* Distant pinnacles: a few silhouettes, not a skyline */}
      <Rock position={[-34, -18, -40]} radius={4} height={60} seed={3} taper={0.18} dark />
      <Rock position={[38, -26, -44]} radius={5} height={52} seed={8} taper={0.22} dark />
      <Rock position={[24, -44, -24]} radius={3} height={32} seed={13} taper={0.3} dark />

      {/* Shelves and pedestals under each area */}
      <Rock position={[SURFACE_STATION.cage[0] + 3, -12, -14]} radius={5} height={10} seed={21} taper={0.5} dark />
      <Rock position={[-1.4, -26.6, -9.2]} radius={7.5} height={4} seed={1} scale={[1, 1, 0.62]} />
      {CAPSULES.map((c, i) => (
        <Rock key={i} position={c.position} radius={1.25} height={2.6} seed={5 + i} taper={0.92} />
      ))}
      <Rock position={[7.6, -42.4, -6]} radius={6.5} height={4} seed={9} scale={[1, 1, 0.75]} />
      {LOG_STATIONS.slice(0, portfolio.experience.length).map((l, i) => (
        <Rock key={i} position={[l.position[0], l.position[1] + 0.02, l.position[2]]} radius={0.95} height={2.2} seed={30 + i} />
      ))}
      <Rock position={[SKILL_STATION.position[0], SKILL_STATION.position[1], SKILL_STATION.position[2]]} radius={4.6} height={3.2} seed={17} scale={[1, 1, 0.8]} taper={0.95} />
      <Rock position={[BEACON.position[0], BEACON.position[1] + 0.05, BEACON.position[2]]} radius={2.2} height={1.6} seed={27} taper={0.9} />
    </>
  );
}

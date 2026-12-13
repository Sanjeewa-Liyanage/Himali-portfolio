'use client';

// Bathypelagic (midnight) zone, 1,000–4,000 m: no sunlight, only bioluminescence and marine
// snow. Anglerfish dangling glowing lures, a gulper eel, a giant squid in the gloom, Atolla
// jellyfish flashing their "burglar alarm", and red crabs on the rock shelf.

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  LineBasicMaterial,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  Points,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  TorusGeometry,
} from 'three';
import { glowMaterial, limb, photophore, skin, swim, v3 } from './anatomy';
import { glowCloud, lifeTime, orbit, School, shown, type Path } from './motion';
import { anglerfish, crab, giantSquid, gulperEel } from './species';
import type { Quality } from './Sunlight';

export function MidnightLife({ q }: { q: Quality }) {
  return (
    <>
      <Anglerfish position={[3.4, -37.3, -2.2]} yaw={Math.PI / 2 - 0.45} scale={1} light={q.level > 0} />
      <Anglerfish position={[13.6, -43.6, -9.2]} yaw={-Math.PI / 2 + 0.4} scale={0.65} light={false} />
      <GulperEel />
      <GiantSquid />
      <Atolla position={[10.4, -36.2, -2.4]} size={0.32} phase={0} />
      <Atolla position={[1.5, -45.2, -8.4]} size={0.26} phase={2.6} />
      {q.level > 0 && <Atolla position={[-4.2, -33.5, -6]} size={0.3} phase={4.1} />}
      <Crabs />
    </>
  );
}

// ---------------------------------------------------------------------------
// Anglerfish
// ---------------------------------------------------------------------------

function Anglerfish({ position, yaw, scale, light }: { position: [number, number, number]; yaw: number; scale: number; light: boolean }) {
  const group = useRef<Group>(null);
  const halo = useRef<Sprite>(null);
  const lamp = useRef<PointLight>(null);
  const geometry = useMemo(() => anglerfish(), []);
  const material = useMemo(() => {
    const o = { length: 0.7, amp: 0.025, freq: 8, speed: 3.2, rigid: 0.5 };
    return [swim(skin({ roughness: 0.85, metalness: 0.05, emissive: '#120c0a', emissiveIntensity: 1 }), o), swim(photophore('#9ff6ff'), o)];
  }, []);
  const haloMat = useMemo(() => glowMaterial('#7ff0ff', 0.9), []);
  const esca = useMemo(() => v3(0, 0.3, 0.35), []);

  useFrame((state) => {
    const g = group.current;
    if (!g || !shown(g)) return;
    const t = lifeTime(state.clock.elapsedTime);
    const ph = position[0];
    g.position.set(position[0] + Math.sin(t * 0.1 + ph) * 0.5, position[1] + Math.sin(t * 0.27 + ph) * 0.14, position[2] + Math.cos(t * 0.08 + ph) * 0.3);
    g.rotation.set(Math.sin(t * 0.3 + ph) * 0.05, yaw + Math.sin(t * 0.1 + ph) * 0.35, Math.sin(t * 0.21) * 0.04);
    // The esca glows steadily with a slow, uneven breathing.
    const k = 0.75 + 0.25 * Math.sin(t * 1.3 + ph) * Math.sin(t * 0.37);
    if (halo.current) halo.current.scale.setScalar(0.42 * k);
    if (lamp.current) lamp.current.intensity = 0.35 * k;
  });

  return (
    <group ref={group} position={position} scale={scale}>
      <mesh geometry={geometry} material={material} />
      <sprite ref={halo} material={haloMat} position={esca} />
      {light && <pointLight ref={lamp} color="#8ff2ff" distance={2.4} decay={2} intensity={0.35} position={[0, 0.3, 0.42]} />}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Gulper eel and giant squid
// ---------------------------------------------------------------------------

function GulperEel() {
  const geometry = useMemo(() => gulperEel(), []);
  const material = useMemo(() => {
    const o = { length: 2.0, amp: 0.13, freq: 4, speed: 3.2, rigid: 0.1, instanced: true };
    return [swim(skin({ roughness: 0.7, emissive: '#0d0809', emissiveIntensity: 1 }), o), swim(photophore('#ff5d86'), o)];
  }, []);
  const glow = material[1] as MeshBasicMaterial;
  const base = useMemo(() => new Color('#ff5d86'), []);
  const path = useMemo(() => orbit([11.8, -34.8, -9.4], 3.6, 2.1, 0.09, 0, 0.6), []);
  useFrame((state) => {
    const t = lifeTime(state.clock.elapsedTime);
    glow.color.copy(base).multiplyScalar(0.5 + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.2), 3));
  });
  return <School geometry={geometry} material={material} count={1} seed={51} path={path} lead={0.5} />;
}

function GiantSquid() {
  const geometry = useMemo(() => giantSquid(), []);
  const material = useMemo(
    () => swim(skin({ roughness: 0.5, metalness: 0.05, emissive: '#1a0603', emissiveIntensity: 1 }), { length: 6.2, amp: 0.16, freq: 1.4, speed: 1.6, rigid: 0.32, instanced: true }),
    [],
  );
  const path: Path = (_i, t, _o, out) => {
    const a = t * 0.035;
    out.set(-7 + Math.cos(a) * 5, -42.5 + Math.sin(t * 0.06) * 1.2, -15 + Math.sin(a) * 2.4);
  };
  return <School geometry={geometry} material={material} count={1} seed={53} path={path} lead={1} />;
}

// ---------------------------------------------------------------------------
// Atolla jellyfish
// ---------------------------------------------------------------------------

const RIM = 14;

function Atolla({ position, size, phase }: { position: [number, number, number]; size: number; phase: number }) {
  const group = useRef<Group>(null);
  const bellGroup = useRef<Group>(null);
  const rim = useRef<Points>(null);
  const parts = useMemo(() => {
    const bell = new SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    bell.scale(1, 0.42, 1);
    const bellMat = new MeshStandardMaterial({
      color: '#7a1222',
      emissive: '#2c040b',
      emissiveIntensity: 1,
      roughness: 0.35,
      side: DoubleSide,
    });
    const groove = new TorusGeometry(0.62, 0.035, 6, 40);
    groove.rotateX(Math.PI / 2);
    groove.translate(0, 0.33, 0);
    const lines: number[] = [];
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2;
      lines.push(Math.cos(a), 0, Math.sin(a), Math.cos(a) * 1.25, -0.5, Math.sin(a) * 1.25);
    }
    const tentacles = new BufferGeometry();
    tentacles.setAttribute('position', new BufferAttribute(new Float32Array(lines), 3));
    const tentMat = new LineBasicMaterial({ color: '#a23142', transparent: true, opacity: 0.55 });
    // Atolla's single long trailing tentacle.
    const long = limb([v3(0.9, 0, 0), v3(1.3, -1.2, 0.2), v3(1.1, -2.6, -0.3), v3(1.6, -4.2, 0.1)], 0.03, 0.008, 5);
    // One point cloud for the whole rim of light organs, sized in world units.
    const lights = glowCloud(RIM, { color: '#4aa6ff', size: 0.6 * size, strength: 1.2 }, 61);
    const pos = lights.geometry.attributes.position as BufferAttribute;
    for (let k = 0; k < RIM; k++) {
      const a = (k / RIM) * Math.PI * 2;
      pos.setXYZ(k, Math.cos(a) * 0.98, 0.02, Math.sin(a) * 0.98);
    }
    return { bell, bellMat, groove, tentacles, tentMat, long, lights };
  }, [size]);

  useFrame((state) => {
    const g = group.current;
    if (!g || !shown(g)) return;
    const t = lifeTime(state.clock.elapsedTime) + phase;
    const pulse = Math.sin(t * 1.1);
    if (bellGroup.current) bellGroup.current.scale.set(1 - pulse * 0.06, 1 + pulse * 0.1, 1 - pulse * 0.06);
    g.position.set(position[0] + Math.sin(t * 0.07) * 0.5, position[1] + Math.sin(t * 0.13) * 0.35, position[2] + Math.cos(t * 0.06) * 0.4);
    g.rotation.set(Math.sin(t * 0.17) * 0.12, t * 0.04, Math.cos(t * 0.2) * 0.1);
    // Bursts of light chasing around the rim: the "burglar alarm" display.
    const cycle = t % 7;
    const env = Math.min(1, cycle / 0.3) * (1 - Math.min(1, Math.max(0, (cycle - 2.8) / 0.5)));
    const pts = rim.current;
    if (pts) {
      const level = pts.geometry.attributes.aLevel as BufferAttribute;
      for (let k = 0; k < RIM; k++) {
        const wave = Math.pow(0.5 + 0.5 * Math.sin(t * 7 - (k / RIM) * Math.PI * 2), 6);
        level.setX(k, 0.08 + env * wave);
      }
      level.needsUpdate = true;
      (pts.material as ShaderMaterial).uniforms.uH.value = state.size.height * state.gl.getPixelRatio();
    }
  });

  return (
    <group ref={group} position={position} scale={size}>
      <group ref={bellGroup}>
        <mesh geometry={parts.bell} material={parts.bellMat} />
        <mesh geometry={parts.groove} material={parts.bellMat} />
      </group>
      <lineSegments geometry={parts.tentacles} material={parts.tentMat} />
      <mesh geometry={parts.long} material={parts.bellMat} />
      <points ref={rim} geometry={parts.lights.geometry} material={parts.lights.material} frustumCulled={false} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Deep-sea red crabs on the log shelf
// ---------------------------------------------------------------------------

const CRABS: { p: [number, number, number]; yaw: number }[] = [
  { p: [8.3, -42.32, -3.4], yaw: 0.6 },
  { p: [6.3, -42.3, -8.3], yaw: 2.4 },
  { p: [10.8, -42.36, -3.9], yaw: -1.2 },
  { p: [7.6, -42.3, -5.6], yaw: -2.6 },
];

function Crabs() {
  const geometry = useMemo(() => crab(), []);
  const material = useMemo(() => skin({ roughness: 0.55, metalness: 0.05 }), []);
  const refs = useRef<(Group | null)[]>([]);
  useFrame((state) => {
    if (!shown(refs.current[0] ?? null)) return;
    const t = lifeTime(state.clock.elapsedTime);
    CRABS.forEach((c, i) => {
      const g = refs.current[i];
      if (!g) return;
      // Slow sideways shuffles with pauses.
      const step = Math.sin(t * 0.25 + i * 2) * 0.35;
      g.position.set(c.p[0] + Math.cos(c.yaw) * step, c.p[1] + Math.abs(Math.sin(t * 3 + i)) * 0.008, c.p[2] - Math.sin(c.yaw) * step);
      g.rotation.y = c.yaw + Math.sin(t * 0.12 + i) * 0.25;
    });
  });
  return (
    <>
      {CRABS.map((c, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)} position={c.p} scale={0.55}>
          <mesh geometry={geometry} material={material} />
        </group>
      ))}
    </>
  );
}

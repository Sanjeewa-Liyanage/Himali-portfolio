'use client';

// Hadopelagic (hadal) zone, 6,000–10,935 m: trench floor. Pale Mariana snailfish cruise
// above a "food fall" (a sunken carcass) swarmed by hadal amphipods; red shrimp drift
// overhead and sea cucumbers plough the sediment.

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Color, Group, Vector3 } from 'three';
import { seafloorY } from '../Ocean';
import { paint, skin, swim } from './anatomy';
import { drift, lifeTime, orbit, School, shown, type Path } from './motion';
import { amphipod, redShrimp, seaPig, snailfish, tuna } from './species';
import { count, type Quality } from './Sunlight';

const FALL = new Vector3(-2.2, 0, -7.4);
FALL.y = seafloorY(FALL.x, FALL.z);

export function HadalLife({ q }: { q: Quality }) {
  return (
    <>
      <FoodFall />
      <Snailfish />
      <HadalAmphipods q={q} />
      <Shrimp q={q} />
      <SeaCucumbers />
    </>
  );
}

/** Keeps a swimming path above the trench floor. */
function aboveFloor(path: Path, clearance: number): Path {
  return (i, t, o, out) => {
    path(i, t, o, out);
    out.y = Math.max(out.y, seafloorY(out.x, out.z) + clearance);
  };
}

/** A sunken fish carcass, partly stripped to pale bone by scavengers. */
function FoodFall() {
  const geometry = useMemo(() => {
    const bone = new Color('#d3ccbf');
    const flesh = new Color('#7d6560');
    return paint(tuna(), (p) => flesh.clone().lerp(bone, Math.pow(0.5 + 0.5 * Math.sin(p.z * 42), 3)));
  }, []);
  const material = useMemo(() => skin({ roughness: 0.85 }), []);
  return <mesh geometry={geometry} material={material} position={[FALL.x, FALL.y + 0.1, FALL.z]} rotation={[0, 0.7, Math.PI / 2]} scale={1.5} />;
}

function Snailfish() {
  const geometry = useMemo(() => snailfish(), []);
  const material = useMemo(
    () => swim(skin({ roughness: 0.35, opacity: 0.86, emissive: '#3c2626', emissiveIntensity: 1 }), { length: 0.5, amp: 0.022, freq: 12, speed: 6.5, rigid: 0.4, instanced: true }),
    [],
  );
  const path = useMemo(() => aboveFloor(orbit([FALL.x + 1.2, FALL.y + 1.0, FALL.z - 0.4], 2.8, 1.7, 0.13, 0.6, 1.0), 0.35), []);
  return <School geometry={geometry} material={material} count={7} seed={91} path={path} scale={[0.8, 1.25]} lead={0.25} />;
}

function HadalAmphipods({ q }: { q: Quality }) {
  const n = count(q, 120);
  const geometry = useMemo(() => amphipod('#f1e8d8'), []);
  const material = useMemo(() => swim(skin({ roughness: 0.55, opacity: 0.92, emissive: '#1c1814', emissiveIntensity: 1 }), { length: 0.08, amp: 0.003, freq: 60, speed: 30, instanced: true }), []);
  // A scavenging frenzy over the carcass.
  const path = useMemo(() => aboveFloor(drift([FALL.x, FALL.y + 0.3, FALL.z], [0.9, 0.32, 0.6], 0.9), 0.03), []);
  return <School geometry={geometry} material={material} count={n} seed={93} path={path} scale={[1.1, 1.8]} lead={0.1} />;
}

function Shrimp({ q }: { q: Quality }) {
  const n = count(q, 12);
  const geometry = useMemo(() => redShrimp(), []);
  const material = useMemo(() => swim(skin({ roughness: 0.45, emissive: '#1e0503', emissiveIntensity: 1 }), { length: 0.18, amp: 0.004, freq: 30, speed: 12, instanced: true }), []);
  const path = useMemo(() => drift([2, -69.6, -7], [5, 1.4, 3], 0.07), []);
  return <School geometry={geometry} material={material} count={n} seed={95} path={path} scale={[0.9, 1.3]} lead={0.4} />;
}

const CUKES: { x: number; z: number; yaw: number }[] = [
  { x: 4.6, z: -4.2, yaw: 0.6 },
  { x: -5.4, z: -9.2, yaw: 2.1 },
  { x: 6.2, z: -11.2, yaw: -1.3 },
  { x: -1.2, z: -2.4, yaw: -2.6 },
];

function SeaCucumbers() {
  const geometry = useMemo(() => seaPig(), []);
  const material = useMemo(() => skin({ roughness: 0.45, opacity: 0.9, emissive: '#24120f', emissiveIntensity: 1 }), []);
  const refs = useRef<(Group | null)[]>([]);
  useFrame((state) => {
    if (!shown(refs.current[0] ?? null)) return;
    const t = lifeTime(state.clock.elapsedTime);
    CUKES.forEach((c, i) => {
      const g = refs.current[i];
      if (!g) return;
      const walk = Math.sin(t * 0.05 + i * 1.7) * 0.5;
      const x = c.x + Math.sin(c.yaw) * walk;
      const z = c.z + Math.cos(c.yaw) * walk;
      g.position.set(x, seafloorY(x, z) - 0.01, z);
    });
  });
  return (
    <>
      {CUKES.map((c, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)} position={[c.x, seafloorY(c.x, c.z), c.z]} rotation={[0, c.yaw, 0]} scale={1.2}>
          <mesh geometry={geometry} material={material} />
        </group>
      ))}
    </>
  );
}

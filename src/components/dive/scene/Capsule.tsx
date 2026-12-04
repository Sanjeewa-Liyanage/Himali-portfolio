'use client';

// Archive capsule: pedestal, rubber seals, glass cylinder, protective panels that retract,
// and an exhibit that rises into the drone's light when the capsule is opened.

import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import type { CapsuleSlot, ExhibitKind } from '@/content/types';
import { PLACEHOLDER } from '@/content/portfolio';
import { dive, isReducedMotion, rt, targetKey, useDive } from '../journey/store';
import { CAPSULES, stopCamera } from '../journey/world';
import { SceneLabel, useSelectable } from './interactive';
import { materials, screenTexture } from './materials';
import { Rod } from './parts';

const R = 0.8;

function PhoneExhibit() {
  const m = materials();
  const screen = useMemo(() => new MeshBasicMaterial({ map: screenTexture('phone'), toneMapped: false, color: '#b9d6dc' }), []);
  return (
    <group rotation={[-0.12, 0, 0]}>
      <RoundedBox args={[0.44, 0.86, 0.05]} radius={0.045} smoothness={3} material={m.darkMetal} />
      <mesh material={screen} position={[0, 0, 0.027]}>
        <planeGeometry args={[0.38, 0.76]} />
      </mesh>
      <mesh material={m.lens} position={[0.12, 0.33, -0.03]}>
        <cylinderGeometry args={[0.035, 0.035, 0.02, 12]} />
      </mesh>
      <Rod from={[0, -0.43, -0.02]} to={[0, -0.62, -0.05]} radius={0.02} material={m.brushed} />
    </group>
  );
}

function ConsoleExhibit() {
  const m = materials();
  const screen = useMemo(() => new MeshBasicMaterial({ map: screenTexture('console'), toneMapped: false, color: '#b9d6dc' }), []);
  return (
    <group position={[0, -0.12, 0]}>
      <group position={[0, 0.2, 0]} rotation={[-0.18, 0, 0]}>
        <RoundedBox args={[0.96, 0.62, 0.05]} radius={0.03} smoothness={3} material={m.darkMetal} />
        <mesh material={screen} position={[0, 0, 0.027]}>
          <planeGeometry args={[0.88, 0.55]} />
        </mesh>
      </group>
      <Rod from={[0, -0.12, -0.05]} to={[0, -0.42, -0.05]} radius={0.03} material={m.brushed} />
      <RoundedBox args={[0.8, 0.05, 0.36]} radius={0.02} smoothness={2} material={m.weathered} position={[0, -0.44, 0.1]} />
      <mesh material={m.amberLight} position={[0.33, -0.41, 0.24]}>
        <boxGeometry args={[0.05, 0.012, 0.02]} />
      </mesh>
    </group>
  );
}

const NODES: [number, number, number][] = [
  [0, 0.05, 0],
  [-0.38, -0.3, 0.08],
  [0.38, -0.28, 0.02],
  [-0.24, 0.42, -0.06],
  [0.28, 0.4, 0.08],
];
const LINKS: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [3, 4],
  [1, 2],
];

function ArchitectureExhibit() {
  const m = materials();
  const pulses = useRef<(Mesh | null)[]>([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    pulses.current.forEach((p, i) => {
      if (!p) return;
      const [a, b] = LINKS[i];
      const f = (t * 0.45 + i * 0.27) % 1;
      const A = NODES[a];
      const B = NODES[b];
      p.position.set(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f);
    });
  });
  return (
    <group>
      <RoundedBox args={[0.26, 0.26, 0.26]} radius={0.03} position={NODES[0]} material={m.brushed} />
      <mesh position={NODES[1]} material={m.darkMetal}>
        <cylinderGeometry args={[0.12, 0.12, 0.2, 16]} />
      </mesh>
      <mesh position={NODES[2]} material={m.weathered}>
        <sphereGeometry args={[0.12, 16, 12]} />
      </mesh>
      <RoundedBox args={[0.16, 0.12, 0.16]} radius={0.02} position={NODES[3]} material={m.darkMetal} />
      <RoundedBox args={[0.16, 0.12, 0.16]} radius={0.02} position={NODES[4]} material={m.darkMetal} />
      {NODES.map((n, i) => (
        <mesh key={i} material={i === 0 ? m.amberLight : m.tealLight} position={[n[0], n[1] + 0.15, n[2] + 0.05]}>
          <sphereGeometry args={[0.018, 8, 6]} />
        </mesh>
      ))}
      {LINKS.map(([a, b], i) => (
        <Rod key={i} from={NODES[a]} to={NODES[b]} radius={0.012} material={m.cable} />
      ))}
      {LINKS.map((_, i) => (
        <mesh key={i} ref={(el) => (pulses.current[i] = el)} material={m.tealLight}>
          <sphereGeometry args={[0.022, 8, 6]} />
        </mesh>
      ))}
    </group>
  );
}

function Exhibit({ kind }: { kind: ExhibitKind }) {
  if (kind === 'phone') return <PhoneExhibit />;
  if (kind === 'console') return <ConsoleExhibit />;
  return <ArchitectureExhibit />;
}

export function Capsule({ slot, index }: { slot: CapsuleSlot; index: number }) {
  const m = materials();
  const target = useMemo(() => ({ kind: 'capsule' as const, index }), [index]);
  const key = targetKey(target)!;
  const handlers = useSelectable(target);
  const visited = useDive((s) => s.visited.includes(key));
  const { position } = CAPSULES[index];
  const yaw = useMemo(() => {
    const cam = stopCamera(1);
    return Math.atan2(cam.x - position[0], cam.z - position[2]);
  }, [position]);

  const shellL = useRef<Group>(null);
  const shellR = useRef<Group>(null);
  const exhibit = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const anim = useRef({ open: 0, rise: 0, glow: 0.3, spin: 0 });
  const ringMaterial = useMemo(
    () => new MeshStandardMaterial({ color: '#1b3a40', emissive: '#4fd6c8', emissiveIntensity: 0.3, roughness: 0.4 }),
    [],
  );
  const shellMaterial = useMemo(() => {
    const mat = m.weathered.clone();
    mat.side = DoubleSide;
    return mat;
  }, [m]);

  useFrame((state, delta) => {
    const d = dive.get();
    const a = anim.current;
    const dt = Math.min(delta, 0.1);
    const focused = d.mode !== 'exploring' && d.target?.kind === 'capsule' && d.target.index === index;
    const reduced = isReducedMotion(d);
    const goalOpen = focused && (reduced || rt.focusTime > 0.35 || d.mode === 'reading') ? 1 : 0;
    const goalRise = focused && (reduced || a.open > 0.55) ? 1 : 0;
    const k = reduced ? 1 : 1 - Math.exp(-3.2 * dt);
    a.open += (goalOpen - a.open) * k;
    a.rise += (goalRise - a.rise) * (reduced ? 1 : 1 - Math.exp(-2.6 * dt));
    const swing = a.open * (Math.PI / 2 + 0.12);
    if (shellL.current) shellL.current.rotation.y = -swing;
    if (shellR.current) shellR.current.rotation.y = swing;
    if (exhibit.current) {
      exhibit.current.position.y = 0.95 + a.rise * 0.42;
      if (!reduced) a.spin += dt * (0.12 + a.rise * 0.25);
      exhibit.current.rotation.y = reduced ? 0 : Math.sin(a.spin) * 0.5;
      const s = 0.82 + a.rise * 0.18;
      exhibit.current.scale.setScalar(s);
    }
    const hot = d.highlight === key || focused;
    a.glow += ((hot ? 2.2 : 0.35) - a.glow) * Math.min(1, dt * 5);
    if (ring.current) (ring.current.material as MeshStandardMaterial).emissiveIntensity = a.glow;
  });

  const title = slot.project?.title ?? PLACEHOLDER.emptyCapsule;

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* Generous invisible hit volume: no precise aiming needed */}
      <mesh {...handlers} position={[0, 1.3, 0]} visible={false}>
        <cylinderGeometry args={[1.15, 1.15, 2.9, 12]} />
      </mesh>

      {/* Pedestal and seals */}
      <mesh material={m.darkMetal} position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.95, 1.02, 0.32, 28]} />
      </mesh>
      <mesh material={m.rubber} position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R + 0.02, 0.035, 8, 32]} />
      </mesh>
      <mesh ref={ring} material={ringMaterial} position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.03, 0.022, 6, 40]} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const ang = (i / 3) * Math.PI * 2 + Math.PI / 3;
        return (
          <mesh key={i} material={m.brushed} position={[Math.sin(ang) * 1.02, 0.1, Math.cos(ang) * 1.02]} rotation={[0, ang, 0]}>
            <boxGeometry args={[0.22, 0.3, 0.14]} />
          </mesh>
        );
      })}
      <mesh material={m.weathered} position={[0, 0.37, 0]}>
        <cylinderGeometry args={[0.72, 0.72, 0.04, 24]} />
      </mesh>

      {/* Glass */}
      <mesh material={m.glass} position={[0, 1.29, 0]} renderOrder={3}>
        <cylinderGeometry args={[R, R, 1.9, 32, 1, true]} />
      </mesh>

      {/* Protective rails */}
      {[0.25, 0.75, 1.25, 1.75].map((f) => {
        const ang = f * Math.PI;
        const x = Math.sin(ang) * 0.93;
        const z = Math.cos(ang) * 0.93;
        return <Rod key={f} from={[x, 0.32, z]} to={[x, 2.24, z]} radius={0.022} />;
      })}

      {/* Cap */}
      <mesh material={m.darkMetal} position={[0, 2.35, 0]}>
        <cylinderGeometry args={[0.9, 0.96, 0.24, 28]} />
      </mesh>
      <mesh material={m.rubber} position={[0, 2.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R + 0.02, 0.035, 8, 32]} />
      </mesh>
      <mesh material={m.brushed} position={[0, 2.47, 0]} scale={[1, 0.35, 1]}>
        <sphereGeometry args={[0.55, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh material={m.brushed} position={[0, 2.68, 0]}>
        <torusGeometry args={[0.12, 0.02, 6, 16]} />
      </mesh>
      {/* Visited status light (stays lit after a capsule has been explored) */}
      <mesh material={visited ? m.tealLight : m.dimLight} position={[0.22, 2.36, 0.93]}>
        <sphereGeometry args={[0.035, 10, 8]} />
      </mesh>
      <mesh material={m.amberLight} position={[-0.22, 2.36, 0.93]}>
        <sphereGeometry args={[0.025, 8, 6]} />
      </mesh>

      {/* Protective panels: two front quarters retract behind the fixed back half */}
      <mesh material={shellMaterial} position={[0, 1.29, 0]}>
        <cylinderGeometry args={[0.86, 0.86, 1.84, 24, 1, true, Math.PI / 2, Math.PI]} />
      </mesh>
      <group ref={shellL} position={[0, 1.29, 0]}>
        <mesh material={shellMaterial}>
          <cylinderGeometry args={[0.89, 0.89, 1.84, 16, 1, true, -Math.PI / 2 + 0.02, Math.PI / 2 - 0.05]} />
        </mesh>
        <mesh material={m.brushed} position={[Math.sin(-Math.PI / 4) * 0.92, 0, Math.cos(-Math.PI / 4) * 0.92]} rotation={[0, -Math.PI / 4, 0]}>
          <boxGeometry args={[0.05, 1.2, 0.04]} />
        </mesh>
      </group>
      <group ref={shellR} position={[0, 1.29, 0]}>
        <mesh material={shellMaterial}>
          <cylinderGeometry args={[0.89, 0.89, 1.84, 16, 1, true, 0.03, Math.PI / 2 - 0.05]} />
        </mesh>
        <mesh material={m.brushed} position={[Math.sin(Math.PI / 4) * 0.92, 0, Math.cos(Math.PI / 4) * 0.92]} rotation={[0, Math.PI / 4, 0]}>
          <boxGeometry args={[0.05, 1.2, 0.04]} />
        </mesh>
      </group>

      {/* Exhibit */}
      <group ref={exhibit} position={[0, 0.95, 0]}>
        {slot.project ? (
          <Exhibit kind={slot.exhibit} />
        ) : (
          <mesh material={m.dimLight}>
            <boxGeometry args={[0.3, 0.3, 0.3]} />
          </mesh>
        )}
      </group>

      <SceneLabel position={[0, 3.05, 0]} zone={1} objectKey={key} code={slot.code} title={title} status={visited ? 'visited' : null} />
    </group>
  );
}

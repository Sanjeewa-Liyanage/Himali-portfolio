'use client';

// Pooled bubble system. Any scene object can call emitBubble(); one instanced mesh draws all.

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { InstancedMesh, MeshBasicMaterial, Object3D, SphereGeometry } from 'three';
import { dive, isReducedMotion } from '../journey/store';

const MAX = 70;
const pool = {
  x: new Float32Array(MAX),
  y: new Float32Array(MAX),
  z: new Float32Array(MAX),
  size: new Float32Array(MAX),
  life: new Float32Array(MAX),
  phase: new Float32Array(MAX),
  next: 0,
};

let seed = 11;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}

export function emitBubble(x: number, y: number, z: number, size = 0.03) {
  if (isReducedMotion(dive.get())) return;
  const i = pool.next;
  pool.next = (pool.next + 1) % MAX;
  pool.x[i] = x + (rand() - 0.5) * 0.08;
  pool.y[i] = y;
  pool.z[i] = z + (rand() - 0.5) * 0.08;
  pool.size[i] = size * (0.6 + rand() * 0.8);
  pool.life[i] = 4 + rand() * 3;
  pool.phase[i] = rand() * Math.PI * 2;
}

export function Bubbles() {
  const ref = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => new SphereGeometry(1, 8, 6), []);
  const material = useMemo(
    () => new MeshBasicMaterial({ color: '#cdeff7', transparent: true, opacity: 0.45, depthWrite: false }),
    [],
  );
  const dummy = useMemo(() => new Object3D(), []);

  useFrame((state, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    for (let i = 0; i < MAX; i++) {
      if (pool.life[i] > 0) {
        pool.life[i] -= dt;
        pool.y[i] += dt * (0.5 + pool.size[i] * 10);
        pool.x[i] += Math.sin(t * 3 + pool.phase[i]) * dt * 0.08;
        const s = pool.life[i] > 0 ? pool.size[i] * Math.min(1, pool.life[i]) : 0;
        dummy.position.set(pool.x[i], pool.y[i], pool.z[i]);
        dummy.scale.setScalar(s);
      } else {
        dummy.scale.setScalar(0);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[geometry, material, MAX]} frustumCulled={false} />;
}
